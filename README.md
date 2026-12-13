# Anywhere

Audition a stereo mix through five listening profiles in LUNA or desktop Chrome.

![Anywhere playing Midnight Drive](screenshot.png)

## Listening

Start with the included Midnight Drive demo from Golden Ears. Press Space to play, swipe or use the arrow keys to change devices, and press B to compare with Studio. Click the orange warning to jump to the most vulnerable bar on the phone. Toggle Harmonics to audition a parallel saturation layer.

Drop a mono or stereo file on the window or choose Load mix. WAV is recommended. Set the BPM in the transport. The grid assumes constant tempo, 4/4 and a bar-one start.

Anywhere opens its own LUNA session. Save your project before switching. It replaces its two listening tracks when a new mix loads or the app restarts. Keep this session dedicated to Anywhere. Audio is decoded locally and copied into the engine session. Source media can remain in session storage. Long files need memory for offline rendering and two PCM copies.

## Signal path

Six bell bands on the master use Qi EQ or the Equalizer module in LUNA Channel where standalone Qi is absent. Studio bypasses the insert. Output trim gives boosted profiles headroom. These are illustrative tonal references, without measured speaker responses, acoustic modelling or calibrated loudness matching.

The Web Audio analysis compares the original mono sum with the phone curve in a nominal 35–330 Hz band. It ranks bars with at least 12 dB loss and meaningful energy below 115 Hz. The warning estimates bass energy loss, which can include kick drums. The preview adds harmonics derived from a low-passed signal and leaves the original file alone.

The desktop catalog check follows Vocal Doctor. Licensed plug-ins suppress the offer and a licensed Neve 1073 gets specific guidance. These signals cannot establish subscription status. Web users with a warning can open the Golden Ears Impact cart link with subId1=com.cp.anywhere. The preview uses built-in processing and does not require Spark.

## Build

Use Node 22 and LUNA Builder SDK 3.1.3.93. From this checkout on macOS run

```sh
sdk="$HOME/Library/Application Support/LUNA Builder SDK/dist/cli.js"
node "$sdk" install
node "$sdk" pack --out ../Anywhere.lunaaddon
node "$sdk" eject-wasm --out ../Anywhere-Web
python3 ../Anywhere-Web/serve.py --port 8897 --no-browser
```

Launch from Add Ons > Apps in LUNA, or visit http://localhost:8897/index.html in desktop Chrome. The supplied server sets the cross-origin isolation headers needed by the engine. For hosting, use HTTPS with COOP same-origin and COEP require-corp.

To run integration checks against that server with Google Chrome installed

```sh
npm install --prefix /tmp/anywhere-tests playwright
NODE_PATH=/tmp/anywhere-tests/node_modules node tests/browser.cjs
```

Device artwork generated for Anywhere. The vendored LUNA runtime is from Universal Audio. See vendor for SDK notices.
