// Bell centres in Hz, gain in dB, Q. Creative listening references, not measured IRs.
const profiles = [
  [
    "Phone speaker",
    0,
    [
      [36, -17, 0.65],
      [78, -17, 0.7],
      [155, -14, 0.8],
      [320, -5, 1],
      [2600, 4, 1],
      [13000, -9, 0.65],
    ],
  ],
  [
    "AirPods",
    1,
    [
      [45, 3, 0.8],
      [110, 2, 1],
      [450, -2, 0.9],
      [2800, 2, 1],
      [6400, -3, 2],
      [11000, 2, 1],
    ],
  ],
  [
    "Car stereo",
    2,
    [
      [38, 3, 0.9],
      [82, 6, 1.3],
      [175, -4, 2],
      [400, 2, 1],
      [2400, -3, 0.7],
      [9500, -3, 0.7],
    ],
  ],
  [
    "Club rig",
    3,
    [
      [32, 4, 1],
      [60, 7, 1],
      [115, 3, 1],
      [370, -3, 0.85],
      [3000, 2, 1],
      [11000, 2, 0.8],
    ],
  ],
  [
    "Laptop",
    4,
    [
      [38, -16, 0.65],
      [84, -14, 0.8],
      [150, -8, 1],
      [480, 3, 1],
      [3200, 3, 1],
      [12000, -5, 0.8],
    ],
  ],
  ["Studio", 5, []],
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
  const bins = [];
  for (let i = 0; i < length; i += Math.round(sampleRate / 50)) {
    let sub = 0,
      bass = 0,
      phone = 0;
    const end = Math.min(length, i + Math.round(sampleRate / 50));
    for (let k = i; k < end; k++) {
      sub += channels[0][k] ** 2;
      bass += channels[1][k] ** 2;
      phone += channels[2][k] ** 2;
    }
    bins.push({
      sub: sub / sampleRate,
      bass: bass / sampleRate,
      phone: phone / sampleRate,
    });
  }
  return bins;
}
function scan(bins, bpm) {
  const bars = [];
  bins.forEach(({ sub, bass, phone }, i) => {
    const bar = Math.floor((i * bpm) / 12000);
    const b = (bars[bar] ??= { bar, sub: 0, bass: 0, phone: 0, duration: 0 });
    b.sub += sub;
    b.bass += bass;
    b.phone += phone;
    b.duration += 0.02;
  });
  const max = bars.reduce((m, b) => Math.max(m, b.sub / b.duration), 0);
  return bars
    .map((b) => ({
      ...b,
      loss: 10 * Math.log10((b.bass + 1e-12) / (b.phone + 1e-12)),
    }))
    .filter(
      (b) =>
        b.duration >= 0.25 &&
        b.sub / b.duration > Math.max(0.00001, max * 0.1) &&
        b.loss >= 12,
    )
    .sort((a, b) => b.loss - a.loss);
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
