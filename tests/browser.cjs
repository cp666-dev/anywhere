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
    assert.equal(await p.innerText("#device"), "Studio");
    assert.equal(
      await p.evaluate(() =>
        lessons
          .flat()
          .every(
            (row) =>
              !row[4] ||
              manuals[row[4]]?.startsWith("https://help.uaudio.com/"),
          ),
      ),
      true,
    );
    assert.equal(
      await p.getAttribute("#dots button:first-child", "aria-pressed"),
      "true",
    );
    const portrait = p.locator(".portrait").last();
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
    assert.equal(await p.evaluate(() => selected), 5);
    const bytes = await p.evaluate(async () => {
      const buf = context.createBuffer(2, 44100 * 8, 44100),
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
    assert.equal(await p.getAttribute("#track", "title"), file.name);
    assert.equal(await p.innerText("#device"), "Studio");
    assert.equal(await p.locator("#bpm").count(), 0);
    assert.equal(
      await p.evaluate(async () => {
        const b = context.createBuffer(2, 3, 44100);
        b.getChannelData(0).set([0.5, 1, 1]);
        b.getChannelData(1).set([-0.5, 0, 1]);
        const v = new DataView(await wav(b, true).arrayBuffer());
        return [0, 1, 2].every(
          (i) =>
            v.getInt16(44 + i * 4, true) === v.getInt16(46 + i * 4, true) &&
            Math.abs(v.getInt16(44 + i * 4, true) - i * 0.5 * 0.65 * 32767) < 1,
        );
      }),
      true,
    );
    assert.equal(
      await p.evaluate(() => offerLink().url),
      "https://universalaudio.pxf.io/c/6580323/3133407/39245?u=https%3A%2F%2Fwww.uaudio.com%2Fcart%3Fitem%3D39735974068313&subId1=com.cp.anywhere",
    );
    await p.waitForTimeout(550);
    await p.screenshot({ path: "/tmp/aw-listening.png", fullPage: true });
    for (let i = 0; i < 6; i++) {
      await p.evaluate((i) => choose(i), i);
      await settle();
      for (let j = 0; j < 4; j++) {
        await p.locator("#checks button").nth(j).click();
        assert.ok((await p.innerText("#issue")).length > 10);

        assert.ok((await p.innerText("#action")).length > 50);
        assert.ok(await p.isVisible("#solution"));
        if (i === 0 && j === 3) {
          assert.equal(await p.isVisible("#explore"), false);
          assert.equal(await p.isVisible("#manual"), false);
          assert.doesNotMatch(
            await p.innerText("#listening"),
            /club|capitol|spark/i,
          );
          await p.waitForTimeout(500);
          await p.screenshot({ path: "/tmp/phoneaw.png", fullPage: true });
        }
      }
    }
    await p.evaluate(() => seek(0.3, false));
    await p.click("#mark");
    await p.click("#next");
    await settle();
    await p.click("#pin");
    await settle();
    assert.ok(
      Math.abs(
        (await p.evaluate(() => session.transport.playStart.value / ticks)) -
          0.3,
      ) < 0.0001,
    );
    await p.waitForFunction(() => session.transport.playing.value);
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
    await p.click("#mono");
    await settle();
    assert.deepEqual(await p.evaluate(() => tracks.map((t) => t.mute.on)), [
      true,
      false,
    ]);
    await p.click("#flat");
    await settle();
    assert.equal(await p.getAttribute("#mono", "aria-pressed"), "true");
    await p.click("#play");
    await settle();
    await p.evaluate(() => seek(0.5, false));
    assert.equal(
      await p.evaluate(() => session.transport.playStart.value / ticks),
      0.5,
    );

    await p.click("#explore");
    assert.equal(await p.isVisible("#cart"), true);
    await p.screenshot({ path: "/tmp/offeraw.png" });
    await p.click("#close");
    await p.setInputFiles("#file", file);
    await settle();
    assert.equal(await p.evaluate(() => session.visibleTracks.length), 2);
    assert.equal(await p.isVisible("#info"), false);
    assert.equal(await p.innerText("#device"), "Studio");
    assert.equal(await p.getAttribute("#mono", "aria-pressed"), "false");
    assert.equal(await p.isVisible("#pin"), false);
    await p.evaluate(
      () =>
        (document.querySelector("#track").textContent = "Long filename ".repeat(
          35,
        )),
    );
    for (const width of [1920, 1366, 1024, 768, 390, 320]) {
      await p.setViewportSize({ width, height: width === 1920 ? 1080 : 800 });
      await p.waitForTimeout(width === 1920 ? 550 : 130);
      const sizes = await p.evaluate(() => [
        document.documentElement.scrollWidth,
        document.querySelector(".panel").clientWidth,
      ]);
      assert.deepEqual(sizes, [width, width]);
      if (width === 1920) await p.screenshot({ path: "/tmp/awwide.png" });
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(550);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await p.screenshot({ path: "/tmp/aw-mobile.png", fullPage: true });
    assert.deepEqual(errors, []);
    console.log("Chrome WASM checks passed");
  } finally {
    await browser.close();
  }
})();
