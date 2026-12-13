"""Two original, continuously looping room scores for Yahtzee.

Run python neon.py with NumPy, SciPy, and FFmpeg (libmp3lame).
Scores use MIDI note numbers. All sound sources are synthesized here.
"""

import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from scipy import signal
from scipy.io.wavfile import write

SR = 44100
TAU = 2 * np.pi
sin = np.sin


def time(seconds):
    return np.arange(round(seconds * SR), dtype=np.float32) / SR


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def envelope(t, attack, hold, release):
    a = np.minimum(1, t / attack)
    return a * a * (3 - 2 * a) * np.exp(-np.maximum(t - hold, 0) / release)


def band(x, low, high):
    # Use the end as filter history to keep the join inaudible.
    sos = signal.butter(2, [low, high], 'bandpass', fs=SR, output='sos')
    y = signal.sosfilt(sos, np.r_[x[-4096:], x])[-len(x):].astype(np.float32)
    return y / np.std(y)


class Room:
    def __init__(self, bpm, seed):
        self.rng = np.random.default_rng(seed)
        # Snap the whole bar to a frame so all 16 bars wrap precisely.
        self.beat = round(SR * 240 / bpm) / (4 * SR)
        self.n = round(SR * self.beat * 64)
        self.dry = np.zeros((self.n, 2), np.float32)
        self.send = np.zeros_like(self.dry)

    def place(self, beat, sound, level, pan=0, space=.28):
        start = round(beat * self.beat * SR) % self.n
        gain = level * np.sqrt([.5 - pan / 2, .5 + pan / 2]).astype(np.float32)
        stereo = sound[:, None] * gain
        count = min(len(sound), self.n - start)
        for track, volume in ((self.dry, 1), (self.send, space)):
            if volume:
                track[start:start + count] += stereo[:count] * volume
                track[:len(sound) - count] += stereo[count:] * volume

    def key(self, beat, note, beats, level, pan, glass=False):
        # Model the decaying overtones of a struck tine. The warmer voice
        # has a little stereo tremolo, the glass voice rings at higher ratios.
        hold = self.beat * beats
        t = time(hold + 1.6)
        x = TAU * hz(note + self.rng.normal(0, .019)) * t
        ring = .4 * sin(2.009 * x) * np.exp(-t * 4.2)
        if glass:
            ring += .26 * sin(3.012 * x) * np.exp(-t * 7)
            tone = sin(x + ring) + .12 * sin(4.004 * x) * np.exp(-t * 3)
            contour = envelope(t, .014, hold, .19) * np.exp(-t * 1.92)
        else:
            tone = sin(x + ring) + .19 * sin(x * 2.002) * np.exp(-t * 1.6)
            tone += .086 * sin(x * 5.047) * np.exp(-t * 14)
            contour = envelope(t, .009, hold, .14) * np.exp(-t * .87)
            contour *= .95 + .05 * sin(TAU * 3.72 * t)
        self.place(beat, tone * contour, level, pan, .6 if glass else .34)

    def bass(self, beat, note, beats, level, pluck=False):
        length = beats * self.beat
        t = time(length + 1.4)
        x = TAU * hz(note) * t
        if pluck:
            x += .42 * (1 - np.exp(-t * 30))
            tone = sin(x) + .43 * sin(x * 2.002) + .16 * sin(x * 3) * np.exp(-t * 8)
            contour = envelope(t, .017, length, .165) * np.exp(-t * .81)
        else:
            tone = sin(x) + .34 * sin(x * 2) + .16 * sin(x * 3) + .064 * sin(x * 4.003)
            contour = envelope(t, .095, length, .17) * (.58 + .42 * np.exp(-2 * t))
        self.place(beat, tone * contour, level, space=.08)

    def pad(self, beat, chord, level):
        # Individual oscillators drift independently on either side. Start
        # the swell before the bar so the release bridges the next harmony.
        t = time(4 * self.beat + 4)
        contour = envelope(t, 1.32, self.beat * 4, .56)
        for i, note in enumerate(chord):
            x = TAU * hz(note) * t
            for side in (-1, 1):
                wobble = TAU * self.rng.uniform(.14, .34) * t + self.rng.uniform(0, TAU)
                p = x * (1 + side * .0019) + .36 * sin(wobble)
                tone = sin(p) + .35 * sin(2 * p) + .15 * sin(3 * p) + .066 * sin(4 * p)
                tone *= (.85 + .15 * sin(wobble * 2)) * contour
                self.place(beat - .78 + .055 * i, tone, level, side * .67, .62)

    def atmosphere(self, rain):
        t = time(self.n / SR)
        bar = t * TAU * 16 / t[-1]
        for speaker in range(2):
            noise = self.rng.standard_normal(self.n, dtype=np.float32)
            wind = band(noise, 115, 465)
            air = band(noise, 800, 4250)
            sparkle = band(noise, 3000, 9600)
            swell = 1 + .17 * sin(bar / 8 + speaker) + .1 * sin(bar * 5 / 16)
            if rain:
                bed = .024 * wind + .016 * air + .007 * sparkle
            else:
                bed = .013 * wind + .003 * air
            self.dry[:, speaker] += bed * swell
        if rain:
            # Rain striking the awning, plus individual drops in puddles.
            for i in range(1700):
                d = time(self.rng.uniform(.018, .091))
                f = self.rng.uniform(900, 4100)
                shape = sin(TAU * f * d * (1 + 1.24 * d))
                shape += .42 * self.rng.standard_normal(len(d), dtype=np.float32)
                drop = shape * envelope(d, .001, .001, d[-1] / 7)
                self.place(self.rng.uniform(0, 64), drop, self.rng.uniform(.005, .055),
                           self.rng.uniform(-1, 1), .12)
            # Three distant electric vehicles passing the alley.
            for start, direction in [(5, 1), (29, -1), (51, 1)]:
                t = time(6)
                hiss = band(self.rng.standard_normal(len(t)), 100, 930)
                motor = sin(TAU * t * (168 - 5.5 * t))
                car = (hiss + .34 * motor) * np.exp(-((t - 3) / 1.25)**2)
                for side in (-1, 1):
                    self.place(start, car * (1 + side * direction * (t - 3) / 3),
                               .023, side, .35)

    def finish(self, name, echo, decay):
        # Crossfeed a few tape delays and a diffuse return. Wrap every tail,
        # including the last chord's entire room response, into the downbeat.
        for side in (0, 1):
            for repeat, amount in enumerate(echo, 1):
                bus = self.send[:, (side + repeat) % 2]
                self.dry[:, side] += np.roll(bus, round(.75 * self.beat * SR * repeat)) * amount
        mono = self.send.mean(axis=1)
        for side in (0, 1):
            t = time(decay * 1.3)
            ir = band(self.rng.standard_normal(len(t)), 180, 5200)
            ir *= (1 - np.exp(-t * 65)) * np.exp(-6.908 * t / decay)
            ir /= np.linalg.norm(ir)
            room = signal.oaconvolve(mono, ir)
            self.dry[:, side] += .21 * room[:self.n]
            self.dry[:len(ir)-1, side] += .21 * room[self.n:]
        self.dry = np.tanh(self.dry * .91)
        # A very short interpolation keeps the decoded stream endpoints
        # continuous even on decoders that add silence for encoder padding.
        n = int(.008 * SR)
        fade = np.sin(np.linspace(0, np.pi/2, n))[:, None]
        self.dry[:n] *= fade
        self.dry[-n:] *= fade[::-1]
        with tempfile.TemporaryDirectory() as temp:
            wave = Path(temp) / 'mix.wav'
            write(wave, SR, self.dry)
            destination = Path(__file__).with_name(name + '.mp3')
            loudness, peak = measure(wave)
            gain = min(-20 - loudness, -2.5 - peak)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wave, '-af',
                            f'volume={gain:.3f}dB', '-c:a', 'libmp3lame', '-b:a', '96k',
                            '-threads', '1', destination], check=True)
            loudness, peak = measure(destination)
            print(name, round(self.n / SR, 3), 'seconds', loudness, 'LUFS', peak, 'dBTP', flush=True)


def measure(path):
    info = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path,
                           '-af', 'loudnorm=I=-20:TP=-2:print_format=json',
                           '-f', 'null', '-'], capture_output=True, text=True, check=True)
    result = json.loads(info.stderr[info.stderr.rfind('{'):info.stderr.rfind('}')+1])
    return float(result['input_i']), float(result['input_tp'])


def alley():
    s = Room(68, 319789)
    s.atmosphere(True)
    # Bass, close right-hand voicing, then a little answer (beat, pitch).
    changes = [
        (36, [55,58,62,63], [(1.67,67),(2.5,70),(3.64,67)]),
        (41, [57,62,63,67], [(2.62,65)]),
        (46, [53,57,60,62], [(.64,65),(1.66,69),(2.62,67)]),
        (38, [53,55,60,62], [(2.52,60)]),
        (39, [55,58,62,65], [(1.57,67),(2.63,70),(3.06,74)]),
        (41, [57,60,62,67], [(1.05,72),(2.61,69)]),
        (43, [53,57,58,62], [(.62,65),(1.65,62),(2.54,58)]),
        (43, [53,59,63,65], [(3.62,62)]),
        (36, [55,58,62,63], [(.62,67),(1.67,70),(2.56,74)]),
        (41, [56,60,63,67], [(1.09,72),(2.64,70)]),
        (38, [53,57,60,62], [(.56,69),(1.66,65),(3.55,62)]),
        (43, [53,57,58,62], [(2.18,65)]),
        (39, [55,58,62,65], [(.56,67),(1.61,70),(3.05,74)]),
        (39, [54,58,60,65], [(1.08,72),(2.61,66)]),
        (38, [53,60,64,69], [(1.62,67),(2.54,65)]),
        (43, [53,59,62,69], [(.62,67),(2.04,62),(3.63,58)])
    ]
    for bar, (root, chord, answer) in enumerate(changes):
        start = bar * 4
        s.bass(start, root, 2.04, .355, True)
        if bar % 4 in (0, 2):
            s.bass(start + 2.61, root + 7, .81, .16, True)
        s.pad(start, chord[:3], .045)
        offset = [.025, -.33, .017, .56][bar % 4]
        for i, note in enumerate(chord):
            s.key(start + offset + i * .028, note, 1.58 + i * .14,
                  .14 + .019 * i, -.5 + .26 * i)
        for i, (at, note) in enumerate(answer):
            s.key(start + at + s.rng.uniform(-.024,.024), note,
                  .62 if i + 1 < len(answer) else 1.27, s.rng.uniform(.203, .285), .08)
    s.finish('cyberpunk', [.14, .065], 2.4)


def station():
    s = Room(74, 719637)
    s.atmosphere(False)
    # A sustained D pedal opens into a brighter, ascending second half.
    changes = [
        (38, [54,57,61,64], 69), (38, [56,59,61,64], 71),
        (47, [54,57,62,64], 73), (43, [54,57,59,62], 69),
        (42, [57,61,62,64], 66), (45, [55,59,62,64], 67),
        (43, [54,57,59,62], 71), (45, [57,59,61,64], 73),
        (38, [54,57,62,64], 76), (38, [56,59,64,66], 78),
        (42, [57,61,64,68], 76), (47, [57,61,62,66], 73),
        (40, [55,59,62,66], 71), (43, [57,59,62,66], 69),
        (45, [54,57,62,64], 66), (45, [57,59,61,64], 64)
    ]
    for bar, (root, chord, beacon) in enumerate(changes):
        start = bar * 4
        s.bass(start, root, 3.44, .263)
        s.pad(start, chord, .071)
        pattern = [
            [(0,0),(1,2),(1.5,3),(2.5,1),(3.5,2)],
            [(.5,0),(1,1),(2,3),(3,2)],
            [(0,0),(.5,2),(1.5,1),(2.5,3),(3.5,2)],
            [(.5,1),(1.5,2),(2,0)]
        ][bar % 4]
        for at, i in pattern:
            s.key(start + at, chord[i] + 12, .58, .085 + .016 * i,
                  .44 * sin(1.45 * (at + bar)), True)
        if bar % 4 != 3:
            s.key(start + .04, beacon, 1.66, .16, .16)
        if bar in (1,5,9,11,13):
            s.key(start + 2.52, beacon + 12, .76, .108, -.33, True)
    s.finish('tron', [.37, .21, .11, .054], 3.9)


if __name__ == '__main__':
    alley()
    station()
