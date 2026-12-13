"""Build the mono dice.wav sample bank. See README.md for recording credits."""

from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, sosfilt

RATE = 32000
source = Path(sys.argv[1])  # Folder containing the three original recordings


def decode(name):
    pcm = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", source / name, "-ac", "1", "-ar", str(RATE),
        "-f", "f32le", "-",
    ])
    return np.frombuffer(pcm, dtype="<f4")


def cut(audio, start, length, bandwidth, fade=1, tail=14):
    # Times in ms. Remove handling rumble and soften the very top for felt.
    part = audio[start * 32:(start + length) * 32]
    assert len(part) == length * 32
    part = sosfilt(butter(2, [115, bandwidth], "bandpass", fs=RATE, output="sos"), part)
    part[:fade * 32] *= np.linspace(0, 1, fade * 32)
    part[-tail * 32:] *= np.linspace(1, 0, tail * 32)
    # Tame very close transients while preserving the quieter rebound sounds.
    return np.tanh(1.65 * part / np.max(abs(part)))


shuffle = decode("744989.mp3")
die = decode("347807.mp3")
wood = decode("wood-3.flac")
# Keep slot sizes and order in sync with sound.mjs.
bank = [
    *(cut(shuffle, t, 400, 11800, 18, 55) for t in [394, 1034, 1980]),
    *(cut(shuffle, t, 60, 14000) for t in [185, 657, 767, 3301, 3460]),
    *(cut(die, t, 100, 6100) for t in [562, 5368, 7624, 11622, 16490]),
    *(cut(wood, t, 100, 11500) for t in [155, 256, 408, 696]),
    *(cut(die, t, 400, 9100, 2, 48) for t in [560, 3138, 9646, 13956]),
]
samples = np.concatenate(bank)
write(Path(__file__).with_name("dice.wav"), RATE, np.rint(samples * 32767).astype("<i2"))
