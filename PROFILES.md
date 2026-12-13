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

## Selecting passages

- The analysis uses 20 ms windows and constant-tempo 4/4 bars from the start of the file. Verify the BPM. Bars more than about 12 dB below the loudest bar by RMS are excluded, with an additional silence floor.
- Bass checks filter the mono sum. Cancellation is possible and kick and bass are analysed together. Low-band power must exceed 2% of stereo mean power, be within 10 dB of the strongest active low band and pass an absolute floor.
- Bass audibility ranks changes to nominal 35–330 Hz energy from the phone EQ alone. The 4 dB selection threshold is a display heuristic. It does not establish audible masking or predict how much a particular phone will attenuate the bass instrument.
- Low-end balance selects the highest qualifying 35–115 Hz RMS in the original. Compare its sustain through the club profile.
- Dynamics compares the loudest full 20 ms stereo window with that bar’s RMS, highlighting contrasts of at least 4 dB. This is neither true peak nor a loudness compliance reading.
- Guidance references the [UA Spark plug-in catalogue](https://help.uaudio.com/hc/en-us/articles/5230697410836-Which-UAD-Plug-Ins-Are-Available-Natively-and-in-UAD-Spark-Studio). The app suggests source-track experiments. It does not insert the recommended commercial plug-ins.
