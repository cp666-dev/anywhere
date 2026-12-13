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
// Render sub and audible bass bands before and after the phone curve.
// Compare 35–330 Hz energy and reject passages with little sub content.
async function analyse(buffer) {
  const { length, sampleRate } = buffer,
    ctx = new OfflineAudioContext(3, length, sampleRate);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const merger = ctx.createChannelMerger(3);
  merger.connect(ctx.destination);
  function measure(start, high, i) {
    let out = start;
    for (const [type, frequency] of [
      ["highpass", 35],
      ["lowpass", high],
      ["lowpass", high],
    ]) {
      out = out.connect(
        new BiquadFilterNode(ctx, { type, frequency, Q: 0.707 }),
      );
    }
    out.connect(merger, 0, i);
  }
  measure(source, 115, 0);
  measure(source, 330, 1);
  measure(
    filters(ctx, profiles[0][2]).reduce((a, b) => a.connect(b), source),
    330,
    2,
  );
  source.start();
  const result = await ctx.startRendering();
  const channels = [0, 1, 2].map((i) => result.getChannelData(i));
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(buffer.numberOfChannels - 1);
  const bins = [];
  for (let i = 0; i < length; i += Math.round(sampleRate / 50)) {
    let sub = 0,
      bass = 0,
      phone = 0,
      total = 0;
    const end = Math.min(length, i + Math.round(sampleRate / 50));
    for (let k = i; k < end; k++) {
      total += (left[k] ** 2 + right[k] ** 2) / 2;
      sub += channels[0][k] ** 2;
      bass += channels[1][k] ** 2;
      phone += channels[2][k] ** 2;
    }
    bins.push({
      total: total / sampleRate,
      seconds: (end - i) / sampleRate,
      sub: sub / sampleRate,
      bass: bass / sampleRate,
      phone: phone / sampleRate,
    });
  }
  return bins;
}

function measureBars(bins, bpm) {
  const bars = [];
  bins.forEach(({ sub, bass, phone, total, seconds }, i) => {
    const bar = Math.floor((i * bpm) / 12000);
    const b = (bars[bar] ??= {
      bar,
      sub: 0,
      bass: 0,
      phone: 0,
      total: 0,
      peak: 0,
      duration: 0,
    });
    b.sub += sub;
    b.bass += bass;
    b.phone += phone;
    b.total += total;
    b.duration += seconds;
    if (seconds >= 0.019) b.peak = Math.max(b.peak, total / seconds);
  });
  return bars
    .filter((b) => b.duration >= Math.min(0.25, 180 / bpm))
    .map((b) => ({
      ...b,
      loss: 10 * Math.log10((b.bass + 1e-12) / (b.phone + 1e-12)),
      low: b.sub / b.duration,
      level: b.total / b.duration,
      contrast:
        10 * Math.log10((b.peak + 1e-12) / (b.total / b.duration + 1e-12)),
    }));
}
function checks(bins, bpm) {
  const bars = measureBars(bins, bpm);
  const loudest = bars.reduce((v, b) => Math.max(v, b.level), 0);
  const active = bars.filter((b) => b.level > Math.max(1e-7, loudest * 0.063));
  const low = active.reduce((v, b) => Math.max(v, b.low), 0);
  const bass = active.filter(
    (b) => b.low > Math.max(1e-5, low * 0.1, b.level * 0.02),
  );
  const phone = bass.filter((b) => b.loss >= 4).sort((a, b) => b.loss - a.loss);
  const club = bass.slice().sort((a, b) => b.low - a.low);
  const attack = active
    .filter((b) => b.contrast >= 4)
    .sort((a, b) => b.contrast - a.contrast);
  return [phone, club, attack];
}
// Parallel, band-limited odd harmonics for a quick translation check.
async function harmonics(buffer) {
  const ctx = new OfflineAudioContext(1, buffer.length, buffer.sampleRate);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  let out = source;
  for (let i = 0; i < 2; i++)
    out = out.connect(
      new BiquadFilterNode(ctx, { type: "lowpass", frequency: 110, Q: 0.707 }),
    );
  const curve = Float32Array.from(
    { length: 4097 },
    (_, i) => 0.19 * Math.tanh(14 * (i / 2048 - 1)),
  );
  out = out.connect(new WaveShaperNode(ctx, { curve, oversample: "2x" }));
  for (let i = 0; i < 2; i++)
    out = out.connect(
      new BiquadFilterNode(ctx, { type: "highpass", frequency: 190, Q: 0.707 }),
    );
  out.connect(ctx.destination);
  source.start();
  return (await ctx.startRendering()).getChannelData(0);
}
function wav(buffer, extra = null) {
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
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(
      Math.min(c, buffer.numberOfChannels - 1),
    );
    for (let i = 0; i < n; i++)
      v.setInt16(
        44 + 4 * i + 2 * c,
        Math.max(-1, Math.min(1, 0.65 * (data[i] + (extra?.[i] || 0)))) * 32767,
        true,
      );
  }
  return new File([bytes], extra ? "harmonics.wav" : "mix.wav", {
    type: "audio/wav",
  });
}
