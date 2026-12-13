const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1200, height: 840 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    await p.goto(process.env.TEST_URL || "http://localhost:8897/index.html");
    const settle = () => p.evaluate(() => chain);
    await settle();
    assert.equal(await p.evaluate(() => flag.bar), 3);
    assert.equal(
      await p.evaluate(() => offerLink().url),
      "https://universalaudio.pxf.io/c/6580323/3133407/39245?u=https%3A%2F%2Fwww.uaudio.com%2Fcart%3Fitem%3D39735974068313&subId1=com.cp.anywhere",
    );
    const test = await p.evaluate(async () => {
      const signal = context.createBuffer(1, 44100 * 6, 44100),
        data = signal.getChannelData(0);
      for (let i = 0; i < data.length; i++)
        data[i] =
          0.2 *
          Math.sin(
            (2 * Math.PI * (i >= 88200 && i < 176400 ? 55 : 500) * i) / 44100,
          );
      const bars = scan(await analyse(signal), 120);
      data.fill(0);
      return [bars.map((b) => b.bar), scan(await analyse(signal), 120).length];
    });
    assert.deepEqual(test, [[1], 0]);
    await p.click("#play");
    for (let i = 0; i < 6; i++) {
      await p.evaluate((i) => choose(i), i);
      await settle();
      const result = await p.evaluate(() => [
        session.transport.playing.value,
        profiles[selected][2].every(([freq, gain, q], i) =>
          ["freq", "gain", "q"].every(
            (key, j) =>
              Math.abs(
                param("b" + (i + 1) + "_" + key).real.value -
                  [freq, gain, q][j],
              ) < 0.02,
          ),
        ),
      ]);
      assert.deepEqual(result, [true, true]);
    }
    await p.click("#boost");
    await settle();
    assert.deepEqual(await p.evaluate(() => tracks.map((t) => t.mute.on)), [
      true,
      false,
    ]);
    await p.click("#flag");
    await settle();
    assert.equal(
      await p.evaluate(() => session.transport.playStart.value / ticks),
      0.375,
    );
    await p.click("#play");
    await settle();
    await p.evaluate(() => seek(0.5, false));
    assert.equal(
      await p.evaluate(() => session.transport.playStart.value / ticks),
      0.5,
    );
    await p.click("#spark");
    assert.equal(await p.isVisible("#cart"), true);
    await p.click("#close");
    await p.setInputFiles("#file", "demo.wav");
    await settle();
    assert.equal(await p.evaluate(() => session.visibleTracks.length), 2);
    assert.equal(await p.isVisible("#info"), false);
    await p.setViewportSize({ width: 390, height: 844 });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    assert.deepEqual(errors, []);
    console.log("Chrome WASM checks passed");
  } finally {
    await browser.close();
  }
})();
