# Anywhere

Audition a stereo mix through five listening profiles in LUNA or desktop Chrome.

![Anywhere file picker](screenshot.png)

## Listening

Choose your own mix or drop it into the window. Playback controls appear after import. Press Space to play, swipe or use the arrow keys to change devices, and press B to compare with Studio. Choose a listening check and click its gold bar and time marker to hear the passage through the indicated profile. Toggle Harmonics to audition a parallel saturation layer.

Use a mono or stereo file. WAV is recommended. Set the BPM in the transport. The grid assumes constant tempo, 4/4 and a bar-one start.

Anywhere opens its own LUNA session. Save your project before switching. It replaces its two listening tracks when a new mix loads. Keep this session dedicated to Anywhere. Audio is decoded locally and copied into the engine session. Source media can remain in session storage. Long files need memory for offline rendering and two PCM copies.

## Signal path

Up to six bell filters on the master use Qi EQ or the Equalizer module in LUNA Channel. Studio bypasses the insert. See [listening profiles and analysis](PROFILES.md) for references, gain choices, selection thresholds and limitations.

Available checks cover bass audibility, low-end balance and short-term dynamics. The optional Harmonics preview adds a filtered saturation layer and leaves the original file alone.

The desktop catalog check follows Vocal Doctor. Detected licences for supported plug-ins suppress the offer. These signals cannot establish subscription status. Web users with an available check can open the Golden Ears Impact cart link with subId1=com.cp.anywhere. The preview uses built-in processing and does not require Spark.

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
