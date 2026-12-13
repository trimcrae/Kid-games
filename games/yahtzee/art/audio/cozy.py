"""Two synthesized room scores. Run 'python cozy.py' with NumPy, SciPy and ffmpeg.

The voices and ambiences are synthesized here, with no samples or soundfonts.
Everything from the individual note tails to the stereo room impulse wraps
around the loop. Timing in the scores is in quarters.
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


def sleigh(music, at, gain, pan):
    """A shake of brass bells. Each pellet bounces on its own timing."""
    t = clock(.37)
    for hz in (1870, 2350, 2660, 3210, 3440, 3710):
        strike = at + uniform(-.018, .038)
        phase = TAU * hz * uniform(.987, 1.013) * t
        ring = (np.sin(phase) + .66*np.sin(phase*1.026) + .38*np.sin(phase*1.81))
        ring *= envelope(t, .0008, uniform(.031, .057))
        ring += 1.3*noise(len(t), 3100, 9800)*envelope(t, .0009, .009)
        level = gain * uniform(.5, 1.1)
        add(music, strike, level*ring, pan)
        add(music, strike + uniform(.016, .051), .41*level*ring, pan)


def christmas():
    """Hearthlight, a new instrumental setting of two public-domain melodies.

    Deck the Halls (traditional Welsh tune Nos Galan) and Jingle Bells
    (James Lord Pierpont, 1857). Only the tunes are borrowed. The transitions,
    accompaniment, voicings and performances were made for this room.
    """
    # Bass, left hand, two inner parts and the top note of the broken chord.
    chords = {
        'D':  'D2 A2 F#3 A3 D4',
        'D9': 'D2 A2 F#3 E4 A3',
        'DF': 'F#2 A2 D3 A3 D4',
        'DA': 'A2 D3 F#3 A3 D4',
        'G':  'G2 D3 B3 D4 G4',
        'GB': 'B2 D3 G3 B3 D4',
        'G6': 'G2 D3 B3 E4 G4',
        'Em': 'E2 B2 G3 B3 D4',
        'Bm': 'B2 F#3 A3 D4 F#4',
        'A':  'A2 E3 G3 C#4 E4',
        'As': 'A2 E3 G3 D4 E4',
        'AC': 'C#3 E3 A3 C#4 E4',
        'E':  'E2 B2 G#3 D4 E4',
    }
    # Onsets in quarter notes. The lead passes from celesta to piano.
    holly = [
        '0:A4 1.5:G4 2:F#4 3:E4',
        '0:D4 1:E4 2:F#4 3:D4',
        '0:E4 .5:F#4 1:G4 1.5:E4 2:F#4 3.5:E4',
        '0:D4 1:C#4 2:D4',
    ]
    deck = holly * 2 + [
        '0:E4 1.5:F#4 2:G4 3:E4',
        '0:F#4 1.5:G4 2:A4 3:E4',
        '0:F#4 .5:G#4 1:A4 2:B4 2.5:C#5 3:D5',
        '0:C#5 1:B4 2:A4',
        *holly[:2],
        '0:B4 .5:B4 1:B4 1.5:B4 2:A4 3.5:G4',
        '0:F#4 1:E4 2:D4',
        '0:F#4 1:D4 2:B3 3:D4',
        '0:E4 2:A3 2.5:C#4 3:E4 3.5:A4',
    ]
    bells = [
        '0:F#4 1:F#4 2:F#4',
        '0:F#4 1:F#4 2:F#4',
        '0:F#4 1:A4 2:D4 3:E4',
        '0:F#4',
        '0:G4 1:G4 2:G4 3:G4',
        '0:G4 1:F#4 2:F#4 3:F#4 3.5:F#4',
    ]
    jingle = bells + [
        '0:F#4 1:E4 2:E4 3:F#4',
        '0:E4 2:A4',
    ] + bells + [
        '0:A4 1:A4 2:G4 3:E4',
        '0:D4',
        '0:B3 1:D4 2:G4 3:B4',
        '0:A4 1:E4 2:C#4',
    ]
    harmony = (
        'D9 DF G6 DA D AC Em DA G6 D E A Bm DF G D9 Bm A '
        'D DF D9 Bm G DF Em A D Bm DA D GB DA A D9 G A'
    ).split()
    tempo = [96, 98, 98, 92, 98, 98, 99, 95, 99, 99, 101, 94, 97, 98, 97, 87,
             92, 104, 108, 109, 109, 108, 110, 110, 110, 106, 109, 111, 111, 110,
             108, 105, 99, 87, 84, 84]
    lengths = 240 / np.array(tempo)
    starts = np.cumsum([0, *lengths])
    music = np.zeros((round(starts[-1]*SR), 2), dtype=np.float32)
    for i, melody in enumerate(deck + jingle):
        start, beat = starts[i], lengths[i] / 4
        tones = chords[harmony[i]].split()
        flow = (.92, .86, 1.03, .92, .76, 1., 1.09, .84, .72)[i//4]
        # Rolling piano in the first carol gives way to lilting offbeats.
        if 18 <= i < 33:
            pattern = [(0, 0, .238), (1, 2, .118), (1.03, 3, .092),
                       (2, 1, .174), (3, 2, .103), (3.04, 4, .089)]
        else:
            pattern = [(0, 0, .238), (.69, 1, .126), (1.5, 2, .127),
                       (2, 3, .109), (3, 4, .113), (3.5, 2, .084)]
        for offset, j, gain in pattern:
            play(music, start + offset*beat, tones[j], gain*flow,
                 -.32 + .112*j, 'felt', (3.7 if not j else 1.94)*beat)
        for j in (1, 2, 3):
            if j == 3 and (i < 8 or 16 <= i < 26):
                continue
            play(music, start-.12, tones[j], (.091 if j < 3 else .068)*flow,
                 (-.47, .52, -.28)[j-1], 'strings', 3.87*beat)
        notes = [(float(x), note) for x, note in
                 (item.split(':') for item in melody.split())]
        piano_lead = 4 <= i < 12 or 18 <= i < 26 or i >= 34
        for k, (offset, note) in enumerate(notes):
            end = notes[k+1][0] if k+1 < len(notes) else 4
            at = start + offset*beat
            emphasis = 1 if offset == 0 else .91 if offset % 1 == 0 else .77
            level = emphasis * flow
            sustain = (end-offset)*beat*.91
            play(music, at, note, (.316 if piano_lead else .196)*level,
                 -.09, 'felt', sustain)
            high = note[:-1] + str(int(note[-1])+1)
            play(music, at + .009, high, (.176 if piano_lead else .415)*level,
                 .16, 'celesta', sustain + .19)
        # Little high answers in the spaces between phrases.
        fills = {3: 'F#5 A5', 7: 'A5 F#5', 11: 'E6 C#6', 15: 'D5 A5',
                 19: 'A5 D6', 21: 'D5 F#5 A5 B5', 25: 'E5 A5', 29: 'A5 F#5',
                 33: 'F#5 A5 D6 A5', 35: 'E5'}
        echo = fills.get(i, '').split()
        for j, note in enumerate(echo):
            play(music, start + (3.87-.5*(len(echo)-j))*beat, note,
                 .163-.019*j, -.49, 'celesta', 1.34)
        if i < 3 or 8 <= i < 15 or 17 <= i < 33:
            for offset in (0, 1, 2, 3) if i >= 17 else (0, 2):
                sleigh(music, start + offset*beat, .009 if offset%2 else .014, .39)
    mix = space(music, 2.95)
    weather(mix, True)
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
