"""Render three original, sample-free room loops. Run with Python 3, NumPy, SciPy and ffmpeg.

Each score supplies its own environment, instrumentation and tempo. Events and
reverb tails wrap round the bar line, including those that begin before beat 1.
"""
from functools import lru_cache
from math import pi
from pathlib import Path
import re
import subprocess

import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

SR = 22050
TAU = 2 * pi
OUT = Path(__file__).resolve().parent


def timebase(seconds):
    return np.arange(round(seconds * SR)) / SR


def band(samples, low, high):
    return sosfilt(butter(2, (low, high), btype="bandpass", fs=SR, output="sos"), samples)


def envelope(t, attack, decay):
    return (1 - np.exp(-t/attack)) * np.exp(-t/decay)


@lru_cache(maxsize=180)
def instrument(voice, midi):
    """Decaying partials of wood, steel and glass, plus bowed ensemble."""
    f = 440 * 2**((midi-69)/12)
    if voice == "felt":
        # A soft hammer excites a pair of slightly detuned strings. The
        # strings' stiffness shifts upper partials sharp of exact multiples.
        t = timebase(6)
        out = np.zeros_like(t)
        rng = np.random.default_rng(midi)
        stretch = .00019 + .00031 * (f/600)**2
        for k, level in enumerate([1, .55, .27, .19, .11, .066, .061, .03, .022, .013], 1):
            partial = k*f*np.sqrt(1+stretch*k*k)
            phase = TAU*partial*t + rng.uniform(-pi, pi)
            strings = np.sin(phase)+.54*np.sin(phase+TAU*partial*.0017*t)
            length = 1.54 * (330/f)**.16/k**.72
            out += level * strings * (.67*envelope(t,.004,length)
                                     +.33*envelope(t,.0015,length*.18))
        hammer = band(rng.normal(size=len(t)), 200, 2350)
        out += hammer * envelope(t,.001,.031)*.17
        return out * np.minimum(1, (6-t)/.8)
    if voice == "reed":
        # A round, lightly vibrato pulse lead with a soft release.
        t = timebase(1.05)
        phase = TAU*f*t + .18*np.sin(TAU*5.4*t)*np.minimum(1,t/.28)
        y = np.sin(phase)+.19*np.sin(3*phase)+.086*np.sin(5*phase)+.032*np.sin(7*phase)
        return y*envelope(t,.019,.34)*np.minimum(1,(t[-1]-t)/.25)
    if voice == "strings":
        t = timebase(6)
        y = np.zeros_like(t)
        for k, drift in enumerate([-.004, -.001, .0018, .003]):
            # Each desk enters independently and has a slightly different vibrato.
            a = TAU*f*(1+drift)*t + .15*np.sin(TAU*(4.4+.2*k)*t+midi+k)
            y += np.sin(a+k) + .30*np.sin(2*a+2*k) + .14*np.sin(3*a-k) + .06*np.sin(4*a)
        return y*.46*envelope(t, .54, 2.15) * np.minimum(1, (6-t)/2)
    attack, decay, partials = {
        "wood": (.005, .34, [(1,1), (2,.14), (3.99,.31), (9.3,.14)]),
        "bass": (.015, .53, [(1,1), (2,.37), (3,.18), (4,.07), (5.1,.04)]),
        "pluck": (.008, .28, [(1,1), (2,.47), (3.01,.24), (4.03,.13), (5,.08)]),
        "tines": (.008, .75, [(1,1), (2,.09), (3.1,.12), (5.88,.17), (8.95,.06)]),
        "harp": (.009, .93, [(1,1), (2,.28), (3,.27), (4,.11), (5,.07), (7,.04)]),
        "glass": (.027, 1.38, [(1,1), (1.003,.44), (2.01,.09), (2.76,.18), (4.06,.04)]),
    }[voice]
    t = timebase(min(5.5, 7*decay))
    y = np.zeros_like(t)
    for ratio, level in partials:
        if f*ratio < 9500:
            a = TAU*f*ratio*t - .14*np.exp(-t/.019)
            y += level*np.sin(a)*envelope(t, attack, decay/ratio**.72)
    return y*np.minimum(1, (t[-1]-t)/.17)


class Room:
    def __init__(self, seed, tempo, beats):
        self.random = np.random.default_rng(seed)
        self.beat = 60/tempo
        self.frames = round(SR*self.beat*beats)
        self.stereo = np.zeros((self.frames, 2))

    def mix(self, seconds, samples, pan):
        start = round(SR*seconds) % self.frames
        n = min(self.frames-start, len(samples))
        for ch, gain in enumerate((np.sqrt((1-pan)/2), np.sqrt((1+pan)/2))):
            self.stereo[start:start+n, ch] += gain*samples[:n]
            if n < len(samples):
                self.stereo[:len(samples)-n, ch] += gain*samples[n:]

    def note(self, beat, instrument_name, pitch, volume, pan=0):
        if pitch:
            jitter = self.random.uniform(-.012,.012)
            gain = self.random.uniform(.91,1.07)*volume
            self.mix(beat*self.beat+jitter, gain*instrument(instrument_name,pitch), pan)

    def air(self, low, high, level, gusts):
        """Circulating air with a steady underlying bed and distant swells."""
        for pan in (-.8,.8):
            n = self.frames
            noise = self.random.normal(size=n)
            y = band(np.r_[noise[-SR:],noise],low,high)[SR:]
            phase = TAU*np.arange(n)/n
            breeze = .74+.22*np.sin(gusts*phase+pan)+.12*np.sin((gusts+2)*phase)
            self.mix(0,y*(level/np.std(y))*breeze,pan)

    def bird(self, when, pan, base):
        for i in range(3):
            d = [.22, .107, .134][i]
            t = timebase(d)
            a = t/d
            f = base*(.95+.14*np.sin(4.5*a+i)+.046*np.sin(13*a+i))
            phase = TAU*np.cumsum(f)/SR
            y = (np.sin(phase)+.16*np.sin(phase*2))*np.sin(pi*a)**2
            self.mix(when+[0,.246,.46][i],y*.031,pan)

    def hall(self, length, amount):
        """Stereo early reflections and a diffuse, progressively darker tail."""
        dry = self.stereo.mean(axis=1)
        t = timebase(length)
        for ch in range(2):
            noise = self.random.normal(size=len(t))
            ir = (band(noise,170,6500)*np.exp(-10*t/length)
                  + band(noise,140,2000)*np.exp(-6*t/length))
            ir *= np.clip((t-.026)/.053,0,1)
            ir /= np.linalg.norm(ir)
            for lag,gain in [(.023,.20),(.041,.15),(.068,.14)]:
                ir[round(SR*(lag+.009*ch))] += gain
            wet = fftconvolve(dry,ir)
            self.stereo[:,ch] += amount*wet[:self.frames]
            self.stereo[:len(wet)-self.frames,ch] += amount*wet[self.frames:]

    def write(self, name):
        # Soft headroom for overlapping notes. Circular interpolation keeps
        # the final samples contiguous with the start of the next play.
        wave = resample_poly(np.tanh(self.stereo*.66),2,1,axis=0,padtype='wrap')
        # Place the MP3 seam on a quiet stereo zero crossing immediately
        # before the downbeat. A sub-millisecond taper removes encoder clicks.
        search = wave[-4410:]
        score = (search**2).sum(axis=1)
        seam = np.argmin(np.convolve(score, np.hanning(33),mode="valid"))+16
        wave = np.roll(wave, len(search)-seam, axis=0)
        taper = np.sin(np.linspace(0, pi/2, 24))[:,None]**2
        wave[:24] *= taper
        wave[-24:] *= taper[::-1]
        raw = wave.astype('<f4').tobytes()
        cmd = ['ffmpeg','-hide_banner','-f','f32le','-ar','44100','-ac','2','-i','-']
        report = subprocess.run(cmd+['-af','ebur128=peak=true','-f','null','-'],
                                input=raw,stderr=subprocess.PIPE,check=True).stderr.decode()
        lufs = float(re.findall(r'I:\s+([-\d.]+) LUFS',report)[-1])
        gain = 10**((-20-lufs)/20)
        assert np.max(abs(wave))*gain < .75, 'Insufficient peak headroom'
        subprocess.run(cmd+['-loglevel','error','-y','-af',f'volume={gain:.8f}',
                            '-codec:a','libmp3lame','-b:a','96k',str(OUT/(name+'.mp3'))],
                       input=raw,check=True)


def garden():
    # 20 bars of lightly swung game music. The pulse lead and chimes
    # trade the melody, then leave the last two bars open for the birds.
    room = Room(519,99,80)
    c = (36,52,57,62)
    d = (38,53,57,60)
    e = (40,55,59,62)
    f = (41,53,57,64)
    g = (43,53,57,59)
    a = (33,52,55,60)
    harmony = [c,d,e,g,c,f,d,g, c,e,f,g,a,f,d,g, f,e,d,g]
    # Note slots are swung eighths, with zero for a rest.
    theme = [
        [0,0,72,76,79,0,0,76], [74,0,0,0,69,0,72], [71,0,74,76,0,79,0,0], [0,0,69,0,71],
        [72,0,0,0,76,0,79,81], [0,79,0,76,0,0,72], [74,0,69,0,65,0,69], [67],
        [0,0,0,0,67,0,69,72], [71,0,0,74,0,0,76], [0,76,77,0,81,0,79], [74,0,0,0,71],
        [72,0,76,0,0,79,0,81], [0,0,79,76,0,0,0,72], [69,0,0,0,65,69,74], [0,72,0,0,71],
        [69,0,72,76,0,0,72], [71,0,67,0,0,0,64], [], [0,0,0,0,0,0,67],
    ]
    for i,(root,*voicing) in enumerate(harmony):
        b = i*4
        room.note(b,"bass",root,.38,-.1)
        if i%4!=3:
            room.note(b+2.56,"bass",root+7,.22,-.1)
        for j,n in enumerate(voicing):
            room.note(b+.58+j*.052,"pluck",n,.164,-.32)
            room.note(b+2.98+j*.037,"pluck",n,.115,.25)
            if i%2==0:
                room.note(b+.02*j,"strings",n,.074,.1)
        for j,n in enumerate(theme[i]):
            pos = b+j//2+.56*(j%2)
            accented = j%2==0
            room.note(pos,"reed",n,.226 if accented else .172,.09)
            room.note(pos,"wood",n,.125,-.13)
            if j==0 or i%4==3:
                room.note(pos+.03,"tines",n+12,.069,.38)
        if i not in (7, 15, 18, 19):
            for j in (0,1,2,3):
                room.note(b+j+.52,"pluck",voicing[(j+i)%3]+12,.058,-.45)
        if i%4==3 and i<19:
            for j,n in enumerate(reversed(voicing)):
                room.note(b+2.7+.36*j,"glass",n+12,.081,.4)
    room.air(450,3700,.0045,7)
    for when,pan,pitch in [(2.1,-.5,2250),(21,.68,1850),(45.2,-.5,2130),(46.1,.66,2600)]:
        room.bird(when,pan,pitch)
    room.hall(1.6,.35)
    room.write('pokemon')


def meadow():
    room = Room(214,65,64)
    d = (38,50,57,64,66)
    b = (35,54,57,62,66)
    g = (31,50,55,59,66)
    a = (33,52,57,62,69)
    e = (40,52,55,59,66)
    fs = (42,49,57,61,64)
    harmony = [d,b,g,a, d,fs,g,e, b,a,g,d, e,g,a,a]
    # Leave the ends of phrases to the wind and the decaying piano strings.
    tune = [[(1,74),(2.5,69)],[(.5,66),(3,62)],[],[(2,64),(3,69)],
            [(0,66),(2.5,64),(3,62)],[(1.5,61)],[(.5,62),(2,71)],[(1,67)],
            [(0,71),(1.5,74),(3,78)],[(2,76)],[(1,74),(2.5,71)],[],
            [(1.5,66),(2,67)],[(0,71),(2.5,69)],[(1,64),(3,61)],[]]
    for i,(root,*notes) in enumerate(harmony):
        beat = 4*i
        if i not in (2, 7, 11, 15):
            room.note(beat,'felt',root,.185,-.21)
        for j,n in enumerate(notes):
            room.note(beat+.036*j,'strings',n,.041 if i<8 else .062,(-1)**j*.36)
        if i not in (2,5,11,15):
            for j,index in enumerate(([0,1,3],[0,2],[0,2,1,3],[1])[i%4]):
                room.note(beat+[.10,.7,1.52,2.42][j],'felt',notes[index],.093,-.13)
        for pos,n in tune[i]:
            room.note(beat+pos,'felt',n,.198,.14)
            if i in (4,8,10,14):
                room.note(beat+pos+.04,'glass',n,.047,.48)
    room.air(170,1080,.010,4)
    room.air(650,3950,.005,8)
    room.bird(12.6,-.55,1730)
    room.bird(39.2,.58,1940)
    room.hall(3.4,.50)
    room.write('minecraft')


def lanterns():
    # Twenty-four bars in three. Glass chimes return above the same harp
    # figure with a different bass note on the second pass.
    room = Room(914,78,72)
    gm = (31,50,58,62,69)
    eb = (39,51,58,62,67)
    cm = (36,51,55,62,70)
    d = (38,50,57,60,66)
    bb = (34,53,58,62,69)
    f = (41,53,57,60,67)
    harmony = [gm,eb,cm,d, gm,bb,f,d, eb,cm,bb,f, gm,eb,cm,d, bb,f,gm,eb, cm,eb,d,d]
    chimes = [74,0,75,69,70,74,72,0, 79,77,74,72, 0,70,67,66, 74,72,70,67, 63,0,69,0]
    for i,(root,*notes) in enumerate(harmony):
        beat = i*3
        room.note(beat-.35,'strings',root,.23)
        for j,n in enumerate(notes):
            room.note(beat-.16+.023*j,'strings',n,.143 if j<3 else .086,(-1)**j*.44)
        steps = [[0,1,2,3,2],[1,0,1,2],[0,1,2,1,3,2],[0,2,1]][i%4]
        for j,index in enumerate(steps):
            room.note(beat+.5*j,'harp',notes[index]+(12 if j==4 else 0),
                      .136 if j==0 else .089,.33 if i%2 else -.33)
        room.note(beat+(0 if i%2==0 else 1),'glass',chimes[i],.108,-.16)
    room.air(72,480,.009,5)
    room.hall(4.76,.63)
    room.write('hogwarts')


if __name__ == "__main__":
    for render in (garden,meadow,lanterns):
        instrument.cache_clear()
        render()
