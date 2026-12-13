# Listening profiles

Use these broad EQ perspectives to choose passages to check on real systems. The table identifies the reference and the design judgement separately. The gain and Q values in [audio.js](audio.js) are hand-tuned listening settings. None are manufacturer presets or exact transfer functions.

| Profile | Evidence and interpretation |
| --- | --- |
| Phone speaker | [Notebookcheck iPhone 15 speaker measurements](https://www.notebookcheck.net/Apple-iPhone-15-smartphone-in-review-The-Apple-phone-finally-zooms-in-closer.762555.0.html) show a marked fall below 500 Hz and softer upper treble. The 125 and 250 Hz pink-noise bands sit about 26 and 19 dB below 1 kHz. We preserve the broad trend at reduced strength for mix checks. The model is about 7.1 and 5.8 dB below its own 1 kHz level at those frequencies. |
| Laptop | [Notebookcheck MacBook Air M2 speaker measurements](https://www.notebookcheck.net/Apple-MacBook-Air-M2-review-The-faster-10-core-GPU-isn-t-worth-it.640427.0.html) put the 125 and 250 Hz bands roughly 11 and 8 dB below 1 kHz. The gentler cuts reflect that smaller difference and retain low-mid detail. |
| AirPods Pro 2 | [SoundGuys response comparison](https://www.soundguys.com/apple-airpods-pro-2nd-generation-review-78938/) shows bass and mids close to its headphone target with a softer upper octave. A small bass lift and a bell above 8 kHz approximate this balance. A raw ear-simulator curve would also include the measurement fixture response. Fit, playback level and processing matter. |
| Car stereo | [Audiofrog in-car tuning targets](https://www.audiofrog.com/a-note-about-target-curves/) inform the bass rise and downward tilt. This is a tuning target. Seat position, road noise and cabin resonances vary. |
| Club rig | [d&b V-SUB specifications](https://www.dbaudio.com/global/en/products/series/v-series/v-sub/) give a 37–115 Hz operating range at the stated −5 dB points. A broad 65 Hz lift tests the middle of that range. Its +3.5 dB gain is a deliberate audition setting. The spec alone cannot predict a venue's balance. |
| Studio | Master listening EQ bypassed. The imported level includes the same headroom allowance as all other profiles. |

**Profile reference** in the app shows the nominal summed Web Audio bell responses before output trim. Qi EQ or LUNA Channel handles playback. Filter implementations may differ. Loudness is uncalibrated. The physical playback chain, distortion, room, stereo geometry and device limiters are outside the model.

## Listening method

1. Choose a representative passage in Studio and set a cue. Listen at a comfortable level. Compare against a [reference at similar perceived loudness](https://www.izotope.com/en/learn/13-tips-for-using-references-while-mixing). The profiles have headroom trims but no automatic loudness matching.
2. Use the cue to compare the same phrase on another system. Check a contrasting passage before choosing a global change. Mono is an independent fold-down. Changes in level, panning and phase relationships can all affect the result.
3. The listener decides whether the issue exists. The app makes no automated diagnosis. The settings in listening.js are suggested audition starting points. The manuals document control behaviour. They do not prescribe settings for a particular mix.
4. Work on a copy of the original stereo file with headroom. Compare one adjustment at a time with host bypass at matched loudness. Keep the original if the change hurts the other systems or sections. Check the final render with an independent true-peak meter and the intended delivery requirements.

## Sources for Spark recommendations

[Universal Audio’s Spark Studio catalogue](https://help.uaudio.com/hc/en-us/articles/5230697410836-Which-UAD-Plug-Ins-Are-Available-Natively-and-in-UAD-Spark-Studio) identifies available products. Each listening card links to a relevant manual. The Pultec collection manual covers both the MEQ-5 and the EQP-1A.

- [Capitol Mastering Compressor](https://help.uaudio.com/hc/en-us/articles/15388033304724-Capitol-Mastering-Compressor-Manual)
- [API 2500](https://help.uaudio.com/hc/en-us/articles/4419505673620-API-2500-Bus-Compressor-Manual)
- [SSL 4000 G Bus Compressor](https://help.uaudio.com/hc/en-us/articles/30847649785748-SSL-4000-G-Bus-Compressor-Manual)
- [Hitsville Mastering EQ](https://help.uaudio.com/hc/en-us/articles/5912073858836-Hitsville-EQ-Collection-Manual)
- [Manley Massive Passive](https://help.uaudio.com/hc/en-us/articles/18739889642388-Manley-Massive-Passive-EQ-Manual)
- [Pultec EQP-1A](https://help.uaudio.com/hc/en-us/articles/7183176266260-Pultec-Passive-EQ-Collection-Manual)
- [Manley Variable Mu](https://help.uaudio.com/hc/en-us/articles/18737967080340-Manley-Variable-Mu-Manual)
- [A-Type Multiband Enhancer](https://help.uaudio.com/hc/en-us/articles/34757792026004-A-Type-Multiband-Enhancer-Manual)
- [Ampex ATR-102](https://help.uaudio.com/hc/en-us/articles/28281608779540-Ampex-ATR-102-Master-Tape-Recorder-Manual)
