# THREADBOUND — music credits

All third-party music below is by **Scott Buckley**, released under **Creative Commons Attribution 4.0 International (CC BY 4.0)** —
https://creativecommons.org/licenses/by/4.0/ — free for any use, including commercial, with attribution; adaptations allowed.
The licence was checked on each track's own page (each says "This work is licensed under a Creative Commons Attribution 4.0
International License", linking to `creativecommons.org/licenses/by/4.0/`; no NC/ND terms). The composer's requested credit format
(https://www.scottbuckley.com.au/library/using-this-music/): *"[Track Title] by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au"*.
The same lines are exposed to the game as `TBMusic.credits` (in-game credits roll).

| Game file | Used for | Title | Author | Source page | Licence |
|---|---|---|---|---|---|
| `audio/forest.mp3` | Chapter II — Luminous Forest | Echoes Of Home | Scott Buckley | https://www.scottbuckley.com.au/library/echoes-of-home/ | CC BY 4.0 |
| `audio/sky.mp3` | Chapter III — Frozen Sky | Permafrost | Scott Buckley | https://www.scottbuckley.com.au/library/permafrost/ | CC BY 4.0 |
| `audio/city.mp3` | Chapter IV — City Above the Clouds | Passage of Time | Scott Buckley | https://www.scottbuckley.com.au/library/passage-of-time/ | CC BY 4.0 |
| `audio/source.mp3` | Chapter V — The Source | Hymn to the Dawn | Scott Buckley | https://www.scottbuckley.com.au/library/hymn-to-the-dawn/ | CC BY 4.0 |
| `audio/finale.mp3` | chapter-complete screens, endings, credits | Amberlight | Scott Buckley | https://www.scottbuckley.com.au/library/amberlight/ | CC BY 4.0 |

## Changes made (all five tracks)

Excerpted, faded and re-encoded with ffmpeg (original full mixes are 4.5–7 min):

| File | Excerpt of the original | Length | Fades in / out | Integrated loudness | True peak |
|---|---|---|---|---|---|
| forest.mp3 | 0:54.25 – 3:20.50 | 2:26 | 2.5 s / 4 s | −18.4 LUFS | −5.1 dBFS |
| sky.mp3 | 0:20.25 – 2:31.75 | 2:12 | 3.5 s / 5 s | −18.4 LUFS | −4.4 dBFS |
| city.mp3 | 2:23.75 – 4:16.25 | 1:53 | 2 s / 5 s | −18.4 LUFS | −5.2 dBFS |
| source.mp3 | 3:35.00 – 5:48.50 | 2:14 | 3 s / 5 s | −18.4 LUFS | −6.7 dBFS |
| finale.mp3 | 1:48.75 – 3:48.00 | 1:59 | 2.5 s / 5 s | −18.4 LUFS | −4.5 dBFS |

- cut points placed at local energy minima (phrase gaps), quarter-sine fades so the player's loop crossfade is seamless;
- two-pass EBU R128 normalisation (`loudnorm I=-18 TP=-1.5 LRA=11`, linear) to match the existing tracks (≈ −17.6 LUFS);
- stereo, 44.1 kHz, MP3 96 kbps (libmp3lame), metadata stripped. Total ≈ 7.4 MB.

## Other music

- `audio/cave.mp3`, `audio/menu.mp3`, `audio/memory.mp3` — original score for this game made with ElevenLabs Music (see CHANGELOG).
- Chapters without a loadable track fall back to the game's own generative WebAudio score (`src/08_audio.js`).
- Hero voices and all sound effects are synthesized in code (no samples).
