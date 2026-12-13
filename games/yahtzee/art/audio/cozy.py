"""Two original room scores. Run 'python cozy.py' with NumPy, SciPy and ffmpeg.

The voices and ambiences are synthesized here, with no samples or soundfonts.
Everything from the individual note tails to the stereo room impulse wraps
around the loop. Timing in the scores is in eighth notes or swung quarters.
"""

import json
import math
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy import signal

SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng()
uniform = rng.uniform


def clock(seconds):
    return np.arange(round(SR * seconds), dtype=np.float32) / SR


def band(x, low, high):
    filt = signal.butter(2, (low, high), 'bandpass', fs=SR, output='sos')
    return signal.sosfilt(filt, x).astype(np.float32)


def noise(n, low, high):
    wave = band(rng.standard_normal(n, dtype=np.float32), low, high)
    return wave / np.sqrt(np.mean(wave * wave) + 1e-10)


def envelope(t, attack, fall):
    return -np.expm1(-t/attack) * np.exp(-t/fall)


def add(bus, at, mono, pan):
    first = round(at * SR) % len(bus)
    count = min(len(bus)-first, len(mono))
    angle = (pan+1) * np.pi / 4
    for channel, weight in enumerate((math.cos(angle), math.sin(angle))):
        bus[first:first+count, channel] += mono[:count] * weight
        if count < len(mono):
            bus[:len(mono)-count, channel] += mono[count:] * weight


def pitch(note):
    key = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[note[0]]
    step = key + note.count('#') - note.count('b') + 12*(int(note[-1])-4)
    return 440 * 2**((step-9)/12)


def play(bus, at, note, velocity, pan, kind='felt', sustain=1.8):
    """Modal instruments with faster damping of upper partials."""
    f = pitch(note)
    t = clock(sustain + 1.2)
    w = TAU*f*t
    vel = velocity * uniform(.91, 1.08)
    if kind == 'celesta':
        y = np.zeros_like(t)
        for ratio, gain, fall in [(1,1,.87),(2.005,.19,.42),(3.01,.095,.15),
                                  (3.982,.18,.30),(5.62,.068,.14),(8.13,.03,.057)]:
            y += gain * np.sin(w*ratio) * envelope(t,.003,fall)
        y += .32*np.sin(w*1.0016)*envelope(t,.004,.60)
        y += .08*noise(len(t),400,2800)*envelope(t,.001,.014)
        y *= (650 / f)**.57
    elif kind == 'strings':
        y = np.zeros_like(t)
        for _ in range(5):
            u = w*uniform(.995,1.005) + uniform(0,TAU)
            u += .11*np.sin(TAU*uniform(4,5.5)*t+uniform(0,TAU))
            y += .38*(np.sin(u) + .23*np.sin(2*u) + .095*np.sin(3*u) + .05*np.sin(4*u))
        y *= np.sqrt(np.clip(t/.74,0,1))*np.clip((sustain+.94-t)/1.13,0,1)
        y *= .88 + .12*np.sin(2.3*t)
    elif kind == 'bass':
        u = w + .25*(1-np.exp(-36*t))
        y = (np.sin(u)+.72*np.sin(2*u)+.35*np.sin(3*u)+.13*np.sin(4*u))*envelope(t,.012,.54)
        y += .2*noise(len(t),85,670)*envelope(t,.004,.026)
    elif kind == 'keys':
        # A soft electric tine with a brief inharmonic hammer transient.
        u = w + .004*np.sin(29*t)
        mod = .56*np.exp(-6*t)*np.sin(2.004*u) + .19*np.exp(-16*t)*np.sin(4.995*u)
        y = np.sin(u+mod)*envelope(t,.008,1.02)
        y += .18*np.sin(2*u)*envelope(t,.01,.42)
        y += .085*np.sin(5.93*u)*envelope(t,.003,.14)
        y *= .95+.05*np.sin(TAU*3.5*(t+at))
    else:
        # Piano: detuned paired strings, bridge resonance and felt hammer.
        y = np.zeros_like(t)
        for k, gain in enumerate((1,.55,.31,.09,.102,.053,.026,.026,.015,.009),1):
            u = w*k*math.sqrt(1+.00021*k*k)
            fall = 1.06*(220/f)**.32/k**.76
            y += gain*(np.sin(u) + .54*np.sin(u*1.0019))*envelope(t,.005,fall)
        y += .18*noise(len(t),100,1600)*envelope(t,.001,.016)
        y *= (230/f)**.25
    if kind != 'strings':
        y *= np.exp(-np.maximum(t-sustain,0)*9)
    y *= np.clip((t[-1]-t)/.04,0,1)
    add(bus, at+uniform(-.011,.011), y*vel, pan)


def space(mix, decay):
    """Early wood reflections and two diffuse, independently filtered tails."""
    t = clock(decay*1.2)
    room = mix.copy()
    sends = np.mean(mix,axis=1)
    for ch in range(2):
        ir = noise(len(t),125,4300)*np.exp(-6.91*t/decay)
        ir *= np.clip((t-.027)/.053,0,1)
        ir *= .39/np.linalg.norm(ir)
        for ms, gain in [(23,.14),(46,-.13),(79,.105),(117,.072)]:
            ir[int((ms+uniform(-4,4))*.001*SR)] += gain
        wet = signal.oaconvolve(sends,ir)
        room[:,ch] += wet[:len(mix)]
        room[:len(wet)-len(mix),ch] += wet[len(mix):]
    return room


def weather(mix, fire):
    """A bed of ember roar or rain on leaves, with distinct small transients."""
    n = len(mix)
    for ch in range(2):
        # Extend and crossfade the continuous filtered noise at the seam.
        t = clock(n/SR+1)
        amp = .88+.1*np.sin(.92*t+ch)+.12*np.sin(.35*t+ch)
        if fire:
            bg = .019*noise(len(t),64,306)+.003*noise(len(t),630,2900)
        else:
            bg = .007*noise(len(t),230,2730)+.0027*noise(len(t),2300,7900)
        bg *= amp
        r = np.arange(SR)/SR
        bg[:SR] = bg[:SR]*r + bg[n:]*(1-r)
        mix[:,ch] += bg[:n]
    for _ in range(int(n/SR*(6 if fire else 29))):
        start = uniform(0,n/SR)
        pan = uniform(-.87,.87)
        if fire:
            t = clock(.075)
            dur = uniform(.001,.009)
            wave = noise(len(t),410,uniform(1700,5800))*envelope(t,.00028,dur)
            wave += .56*np.sin(TAU*uniform(170,560)*t)*envelope(t,.001,dur*1.8)
            add(mix,start,wave*uniform(.011,.087),pan)
            if rng.random() < .4:
                add(mix,start+uniform(.008,.047),wave*.02,pan)
        else:
            t = clock(.055)
            wave = noise(len(t),870,4800)*envelope(t,.0007,.006)
            wave += .49*np.sin(TAU*uniform(630,1900)*t*(1+t*7))*envelope(t,.001,.007)
            add(mix,start,wave*uniform(.003,.018),pan)


def christmas():
    """'Hearthlight' — two eight-bar phrases in a rocking 6/8."""
    beat = .55
    music = np.zeros((round(96*beat*SR),2),dtype=np.float32)
    bars = [
        ('D2 A2 F#3 E4 A3', '1:F#5 2:A5 3.5:F#5 4:E5'),
        ('C#3 E3 A3 B3 E4', '0:B4 2:E5 4:C#5'),
        ('B2 F#3 A3 D4 F#4', '0:D5 1.5:A5 2.5:F#5 4:B4'),
        ('A2 E3 F#3 C#4 A3', '1:C#5 3:E5'),
        ('G2 D3 B3 F#4 A3', '0:B4 1:D5 2:F#5 4:A5 5:G5'),
        ('F#2 A2 D3 E4 A3', '0:F#5 1.5:E5 3:D5'),
        ('E2 B2 G3 D4 B3', '1:B4 2:G4 3:D5 5:E5'),
        ('A2 E3 G3 D4 C#4', '0:F#5 1:E5 4:C#5'),
        ('D2 A2 F#3 B3 E4', '0:D5 2:F#5 3:B5 4.5:A5'),
        ('C#3 E3 A3 B3 E4', '0:E5 1.5:C#5 2.5:B4 4:A4'),
        ('B2 F#3 D4 A3 E4', '1:D5 2:F#5 4:C#6 5:B5'),
        ('A2 E3 C#4 F#3 A3', '0:A5 3:E5 4:F#5'),
        ('G2 D3 A3 B3 F#4', '0:G5 2:D5 3:B4 4.5:A4'),
        ('E2 B2 G3 D4 F#4', '0:G4 2:B4 3:D5 5:F#5'),
        ('A2 E3 A3 D4 G3', '0:E5 1:D5 3:A4'),
        ('A2 E3 G3 C#4 E4', '1:B4 2:C#5 4:A4')
    ]
    for i,(chord,melody) in enumerate(bars):
        tones = chord.split()
        start = i*beat*6
        for j,(where,gain) in enumerate([(0,.28),(1,.174),(2,.16),(3,.20),(4.5,.128)]):
            play(music,start+where*beat,tones[j],gain,-.26+.11*j,'felt',2.4-.26*j)
        for j in (1,2):
            play(music,start,tones[j],.113 if i>=7 else .083,(-1)**j*.54,'strings',2.95)
        for event in melody.split():
            where,note = event.split(':')
            gain = .39 if float(where)%3==0 else .32
            play(music,start+float(where)*beat,note,gain,.12,'celesta',1.6)
        if i in (2,6,8,12,15):
            play(music,start+5.06*beat,('D6','B5','F#6','B5','E6')[(2,6,8,12,15).index(i)],
                 .16,-.48,'celesta',2)
    mix = space(music,2.95)
    weather(mix,True)
    return mix


def walnut():
    """'Through the Glass' — a rainy, lightly swung nocturne in E-flat."""
    beat = .875
    music = np.zeros((round(64*beat*SR),2),dtype=np.float32)
    # Root, answer on bass, compact right-hand voicing, melody.
    bars = [
        ('Eb2 Bb1 G3 Bb3 D4 F4', '0.67:G4 1:Bb4 2.67:F4 3:D4'),
        ('G2 D2 F3 Bb3 D4 A3', '0:D5 1.67:C5 2:Bb4'),
        ('F2 C2 Ab3 C4 Eb4 G4', '0.67:C5 1:Ab4 3:G4'),
        ('Bb1 D2 Ab3 C4 D4 G4', '0:F4 2.67:D4 3:G4 3.67:F4'),
        ('G2 D2 Bb3 D4 Eb4 G4', '0:Eb4 1.67:Bb4 3:D5'),
        ('C2 G1 Bb3 D4 Eb4 G4', '0:C5 2:Bb4 2.67:G4'),
        ('Ab1 Eb2 G3 C4 Eb4 Bb3', '0:Eb4 1:G4 1.67:Bb4 2:C5'),
        ('Db2 Ab1 F3 B3 Eb4 Ab3', '0.67:Ab4 2:Eb4'),
        ('G2 D2 F3 Bb3 D4 A3', '0:D4 1:Bb4 2.67:A4 3:F4'),
        ('C2 G1 E3 Bb3 D4 G3', '0:G4 1.67:D5 2:C5 3.67:Bb4'),
        ('F2 C2 Ab3 C4 Eb4 G4', '0:Ab4 1:G4 1.67:Eb4 3:C4'),
        ('Eb2 Bb1 G3 Bb3 C4 F4', '0.67:F4 2:G4'),
        ('Ab1 Eb2 G3 Bb3 C4 Eb4', '0:C5 1.67:Bb4 2:Eb5 3.67:D5'),
        ('G2 D2 F3 Bb3 D4 A3', '0:Bb4 2:D4 2.67:G4'),
        ('F2 C2 Ab3 C4 Eb4 G4', '0:Ab4 1:G4 2:Eb4 3.67:C4'),
        ('Bb1 F2 Ab3 C4 D4 F4', '0:D4 2:F4')
    ]
    for i,(chord,melody) in enumerate(bars):
        root,fifth,*voicing = chord.split()
        start = i*beat*4
        play(music,start,root,.56,-.03,'bass',1.4)
        play(music,start+beat*(2.67 if i%4==1 else 2),fifth,.34,-.03,'bass',.84)
        for j,tone in enumerate(voicing):
            play(music,start+.019*j+(.66*beat if i%4==2 else 0),tone,.16,-.42+.11*j,'keys',1.29)
            if i%3!=1 and j in (0,2):
                play(music,start+beat*(2.66 if i%2 else 2.01)+.014*j,tone,.108,-.12,'keys',.54)
        for event in melody.split():
            where,note = event.split(':')
            play(music,start+float(where)*beat+.036,note,.26,.21,'felt',.96)
        for j in range(4):
            # Soft brushes in a circular sweep with a light offbeat.
            t = clock(.63)
            brush = noise(len(t),2700,7600)*envelope(t,.045,.116)
            add(music,start+beat*j,brush*(.035 if j%2 else .015),-.36)
            add(music,start+beat*(j+.667),brush*.012,.32)
    mix = space(music,1.87)
    weather(mix,False)
    return mix


def encode(name, samples):
    """Single-pass gain, retaining the dynamics and the exact loop length."""
    pcm = ['ffmpeg','-loglevel','info','-f','f32le','-ar',str(SR),'-ac','2','-i','-']
    meter = ['-af','loudnorm=I=-20:TP=-2:LRA=10:print_format=json','-f','null','-']
    audio = samples.tobytes()
    log = subprocess.run(pcm+meter,input=audio,stderr=subprocess.PIPE,check=True).stderr.decode()
    stats = json.loads(log[log.rfind('{'):log.rfind('}')+1])
    db = min(-20-float(stats['input_i']),-2.5-float(stats['input_tp']))
    output = Path(__file__).with_name(name+'.mp3')
    subprocess.run(pcm+['-af',f'volume={db}dB','-c:a','libmp3lame','-b:a','96k','-y',str(output)],
                   input=audio,stderr=subprocess.PIPE,check=True)
    print(name,stats['input_i'],stats['input_tp'],db)


if __name__ == '__main__':
    for seed,score in enumerate((christmas,walnut),start=1225):
        if len(sys.argv)>1 and score.__name__ not in sys.argv[1:]:
            continue
        rng = np.random.default_rng(seed)
        uniform = rng.uniform
        encode(score.__name__,score())
