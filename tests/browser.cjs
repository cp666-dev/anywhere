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
    assert.equal(await p.isVisible("#upload"), true);
    assert.equal(await p.isVisible("#play"), false);
    assert.equal(await p.evaluate(() => tracks.length), 0);
    await p.waitForTimeout(700);
    await p.screenshot({ path: "screenshot.png" });
    const portrait = p.locator(".portrait").first();
    const start = await portrait.boundingBox();
    await portrait.hover();
    assert.match(
      await portrait.evaluate((el) => getComputedStyle(el).backgroundImage),
      /devices.png/,
    );
    await p.mouse.down();
    await p.waitForTimeout(550);
    assert.deepEqual(await portrait.boundingBox(), start);
    await p.mouse.up();
    assert.equal(await p.evaluate(() => selected), 0);
    const bytes = await p.evaluate(async () => {
      const buf = context.createBuffer(1, 44100 * 8, 44100),
        x = buf.getChannelData(0);
      for (let i = 0; i < x.length; i++)
        x[i] =
          0.2 *
          Math.sin(
            (2 * Math.PI * (i >= 105840 && i < 211680 ? 55 : 500) * i) / 44100,
          );
      return await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result.split(",")[1]);
        r.readAsDataURL(wav(buf));
      });
    });
    const file = {
      name: "check.wav",
      mimeType: "audio/wav",
      buffer: Buffer.from(bytes, "base64"),
    };
    const picker = p.waitForEvent("filechooser");
    await p.click("#upload");
    await (await picker).setFiles(file);
    await settle();
    assert.equal(await p.innerText("#track"), file.name);
    assert.equal(await p.evaluate(() => flag.bar), 1);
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
      const bars = checks(await analyse(signal), 120)[0];
      data.fill(0);
      return [
        bars.map((b) => b.bar),
        checks(await analyse(signal), 120)[0].length,
      ];
    });
    assert.deepEqual(test, [[1], 0]);
    const testLong = await p.evaluate(async () => {
      const signal = context.createBuffer(1, 120 * 16000, 16000),
        x = signal.getChannelData(0);
      for (let i = 0; i < x.length; i++) {
        const t = i / 16000;
        x[i] =
          (t >= 60 && t < 60.08 ? 0.9 : 0.12) *
          Math.sin(2 * Math.PI * (t >= 93.6 && t < 96 ? 55 : 600) * t);
      }
      const original = { bins, duration };
      const result = checks(await analyse(signal), 100);
      bins = await analyse(signal);
      duration = 120;
      $("listening").hidden = false;
      rescan();
      const marker = $("pin").textContent;
      bins = original.bins;
      duration = original.duration;
      rescan();
      return [result.map((a) => a[0]?.bar), marker];
    });
    assert.deepEqual(testLong, [[39, 39, 25], "▶ Bar 40 · 1:33.6"]);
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
    await p.getByText("Low-end balance", { exact: true }).click();
    assert.equal(await p.isVisible("#boost"), false);
    await p.getByText("Bass audibility", { exact: true }).click();
    await p.click("#boost");
    await settle();
    assert.deepEqual(await p.evaluate(() => tracks.map((t) => t.mute.on)), [
      true,
      false,
    ]);
    await p.click("#pin");
    await settle();
    assert.equal(
      await p.evaluate(() => session.transport.playStart.value / ticks),
      0.3,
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
    await p.setInputFiles("#file", file);
    await settle();
    assert.equal(await p.evaluate(() => session.visibleTracks.length), 2);
    assert.equal(await p.isVisible("#info"), false);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(550);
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
