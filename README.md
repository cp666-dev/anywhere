# Anywhere

Audition a stereo mix through five listening profiles in LUNA or desktop Chrome.

![Anywhere file picker](screenshot.png)

## Listening

Load a mono or stereo bounce. Every import starts with the Studio EQ bypassed. Press Space to play, swipe or use arrow keys to switch systems and press B to compare with Studio. Set cue captures a time. Click the gold timestamp to hear that point again on any system. The waveform uses elapsed time and the focused waveform’s arrow keys seek five seconds.

Each system has four listening prompts. Select a topic to see the question, what to try and when to stop. Where a plug-in could help, the guide includes its UA manual. If the hook cancels in mono, the phone guide explains how to revisit the mix instead. Audition any processing separately on a copy of the original bounce in your DAW.

Anywhere opens its own LUNA session. Save your project before switching. It replaces its two listening tracks when a new mix loads. Keep this session dedicated to Anywhere. Audio is decoded locally and copied into the engine session. Source media can remain in session storage. Long files need memory for decoding and two PCM copies.

## Signal path

Up to six bell filters on the master use the LUNA Channel EQ (in desktop LUNA, LUNA Channel's Equalizer module). Studio bypasses the insert. Mono duplicates (L + R) / 2 on both channels and persists when changing systems. It can change perceived loudness. The waveform shows the imported file and does not follow monitoring EQ. The 44.1 kHz, 16-bit listening copies use a fixed 0.65 gain multiplier for headroom. Avoid using these files as masters.

See [profiles, listening method and UA manuals](PROFILES.md) for sources and limitations.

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
