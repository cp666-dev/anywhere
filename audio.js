// Broad, reduced-strength listening curves. See PROFILES.md for references.
// [centre frequency in Hz, gain in dB, Q]
const profiles = [
  [
    "Phone speaker",
    0,
    [
      [40, -5, 0.6],
      [100, -5, 0.75],
      [230, -4, 0.85],
      [390, -1.6, 1.2],
      [9000, -1, 0.8],
      [16000, -3, 1.2],
    ],
  ],
  [
    "AirPods Pro 2",
    1,
    [
      [62, 1, 0.55],
      [11200, -1.8, 1.15],
    ],
  ],
  [
    "Car stereo",
    2,
    [
      [42, 2.5, 0.65],
      [94, 2, 0.8],
      [8500, -1, 0.55],
    ],
  ],
  [
    "Club rig",
    3,
    [
      [25, -2, 1],
      [65, 3.5, 0.84],
    ],
  ],
  [
    "Laptop",
    4,
    [
      [43, -4, 0.6],
      [100, -3.5, 0.8],
      [185, -2.4, 1],
      [3000, 0.6, 0.85],
    ],
  ],
  ["Studio", 5, []],
];
const references = [
  "iPhone 15 · Notebookcheck pink-noise measurements. Reduced bass and a gentle top-end roll-off.",
  "AirPods Pro 2 · SoundGuys measurements relative to their preference target. Slight low lift and softer treble. Fit, volume and ANC vary.",
  "Car · Audiofrog in-car tuning target. A low shelf approximated with bells and a gentle downward tilt.",
  "Club · A sub-forward system with a lift centred in the d&b V-SUB’s 37–115 Hz passband. The amount is a listening choice.",
  "MacBook Air M2 · Notebookcheck pink-noise measurements. Lighter low-frequency reduction than the phone.",
  "Studio · Master EQ bypassed. Your monitoring chain still colours playback.",
];
function filters(ctx, bands) {
  return bands.map(
    ([frequency, gain, Q]) =>
      new BiquadFilterNode(ctx, { type: "peaking", frequency, gain, Q }),
  );
}
function response(ctx, bands, hz) {
  const freq = new Float32Array(hz),
    mag = new Float32Array(hz.length),
    phase = mag.slice(),
    db = mag.slice();
  for (const node of filters(ctx, bands)) {
    node.getFrequencyResponse(freq, mag, phase);
    mag.forEach((v, i) => (db[i] += 20 * Math.log10(v)));
  }
  return db;
}
function wav(buffer, mono = false) {
  const n = buffer.length,
    bytes = new ArrayBuffer(44 + 4 * n),
    v = new DataView(bytes);
  function tag(offset, s) {
    [...s].forEach((c, i) => v.setUint8(offset + i, c.charCodeAt(0)));
  }
  tag(0, "RIFF");
  tag(8, "WAVEfmt ");
  tag(36, "data");
  for (const [i, x] of [
    [4, 36 + 4 * n],
    [16, 16],
    [24, buffer.sampleRate],
    [28, 4 * buffer.sampleRate],
    [40, 4 * n],
  ])
    v.setUint32(i, x, true);
  for (const [i, x] of [
    [20, 1],
    [22, 2],
    [32, 4],
    [34, 16],
  ])
    v.setUint16(i, x, true);
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(buffer.numberOfChannels - 1);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(
      Math.min(c, buffer.numberOfChannels - 1),
    );
    for (let i = 0; i < n; i++)
      v.setInt16(
        44 + 4 * i + 2 * c,
        Math.max(
          -1,
          Math.min(1, 0.65 * (mono ? (left[i] + right[i]) / 2 : data[i])),
        ) * 32767,
        true,
      );
  }
  return new File([bytes], mono ? "mono.wav" : "mix.wav", {
    type: "audio/wav",
  });
}
