"""Build the mono dice.wav sample bank. See README.md for recording credits."""

from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, sosfilt, resample_poly, find_peaks

RATE = 32000
source = Path(sys.argv[1])  # Folder containing the three original recordings


def decode(name):
    pcm = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", source / name, "-ac", "1", "-ar", str(RATE),
        "-f", "f32le", "-",
    ])
    return np.frombuffer(pcm, dtype="<f4")


def normal(samples):
    return samples / np.max(abs(samples))


def cut(audio, start, length):
    # Offsets and lengths in milliseconds.
    part = audio[start * 32:(start + length) * 32]
    assert len(part) == length * 32
    return sosfilt(butter(2, 75, "highpass", fs=RATE, output="sos"), part)


def lowpass(part, hz):
    return sosfilt(butter(3, hz, fs=RATE, output="sos"), part)


def finish(part, fade=1, tail=18):
    part[:fade * 32] *= np.linspace(0, 1, fade * 32)
    part[-tail * 32:] *= np.linspace(1, 0, tail * 32)
    return np.tanh(1.25 * normal(part))


def landing(part, rail=False):
    # Felt absorbs the high click on each landing. Keep the short, low
    # vibration of the tabletop and let more of the edge through on a rail.
    knock = lowpass(part, 2800 if rail else 1650)
    body = lowpass(part, 800 if rail else 540)
    return finish(normal(knock) + normal(body) * (.72 if rail else 1.35))


shuffle = decode("744989.mp3")
die = decode("347807.mp3")
wood = decode("wood-3.flac")
hits = [cut(die, t, 100) for t in [562, 5368, 7624, 11622, 16490]]


def rattle(start, length, index):
    # The handheld recording is almost entirely treble. Pair its strongest
    # clacks with a short, pitched-down tap from the real close-miked die.
    hand = cut(shuffle, start, length)
    taps = np.zeros_like(hand)
    envelope = abs(hand.reshape(-1, 32)).max(axis=1)
    times, _ = find_peaks(envelope, height=.18 * max(envelope), distance=32)
    for j, t in enumerate(times):
        knock = normal(lowpass(hits[(index+j) % len(hits)], 1550))
        knock = resample_poly(knock, 5, 4)[:32*40]
        knock *= np.linspace(1, 0, len(knock))**2
        pos = max(0, t*32 - np.argmax(abs(knock)))
        n = min(len(knock), len(taps)-pos)
        taps[pos:pos+n] += knock[:n] * envelope[t]
    sound = normal(lowpass(hand, 3650))*.59 + normal(taps)
    return finish(sound, 10, 40) if length > 60 else finish(sound)


# Keep slot sizes and order in sync with sound.mjs.
bank = [
    *(rattle(t, 400, i) for i, t in enumerate([394, 1034, 1980])),
    *(rattle(t, 60, i) for i, t in enumerate([185, 657, 767, 3301, 3460])),
    *(landing(hit) for hit in hits),
    *(landing(cut(wood, t, 100), rail=True) for t in [155, 256, 408, 696]),
    *(landing(cut(die, t, 400)) for t in [560, 3138, 9646, 13956]),
]
samples = np.concatenate(bank)
assert np.isfinite(samples).all()
write(Path(__file__).with_name("dice.wav"), RATE, np.rint(samples * 32767).astype("<i2"))
