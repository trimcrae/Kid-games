# Yahtzee audio

Christmas Parlor pairs two public-domain melodies, *Deck the Halls* (the
traditional Welsh tune *Nos Galan*) and *Jingle Bells* (James Lord Pierpont,
1857). This arrangement for piano, celesta, strings and sleigh bells was made
for the game. The other six rooms use original compositions.

All seven stereo scores and their ambient sounds are synthesized without
samples or third-party recordings. Run `python cozy.py`, `python gardens.py` and `python neon.py` with
NumPy, SciPy and FFmpeg (libmp3lame) to render the MP3 loops. The game decodes
only the selected room.

## Dice recordings

`dice.wav` contains 21 short clips from the following recordings.

- [dice-shuffling by aalorv](https://freesound.org/people/aalorv/sounds/744989/) under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  [Source MP3](https://cdn.freesound.org/previews/744/744989_15865291-hq.mp3) saved as `744989.mp3`.
- [Dice_Rolls_15cm.wav by andresix](https://freesound.org/people/andresix/sounds/347807/) under
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
  [Source MP3](https://cdn.freesound.org/previews/347/347807_2999169-hq.mp3) saved as `347807.mp3`.
- [Wooden dice on wodden table roll by Wuzzy](https://opengameart.org/content/wooden-dice-on-wodden-table-roll)
  under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
  [Third recording](https://opengameart.org/sites/default/files/Holzw%C3%BCrfel_auf_Holztisch_3.flac) saved as `wood-3.flac`.

Run `python dice.py /path/to/recordings` to trim, filter, fade, level and resample
the clips into a 32 kHz mono WAV. A layer of low tabletop resonance from the
die recording gives the landings weight. The felt absorbs more high frequencies
than the rail. Short taps from the same recording reinforce individual clacks
in the shuffle. The game varies gain, stereo position and playback speed at
each contact.
