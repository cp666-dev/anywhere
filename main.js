const $ = (id) => document.getElementById(id);
let peaks = [];
let selected = 0,
  last = 0,
  bins = [],
  duration = 0,
  flag,
  bpm = 100,
  ready = false,
  position = 0,
  enhanced = false;
const context = new OfflineAudioContext(2, 1, 44100);
let chain = Promise.resolve();
function enqueue(fn) {
  chain = chain.then(fn).catch((error) => {
    console.error(error);
    $("status").textContent = "Audio unavailable";
    show("Audio", "Couldn’t complete that action", error.message);
  });
  return chain;
}
function show(label, title, body, offer = false) {
  $("eyebrow").textContent = label;
  $("heading").textContent = title;
  $("detail").textContent = body;
  $("offer").hidden = !offer;
  $("info").showModal();
}
$("close").onclick = () => $("info").close();
function canvas(id) {
  const el = $(id),
    w = el.clientWidth,
    h = el.clientHeight,
    r = devicePixelRatio;
  if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) {
    el.width = w * r;
    el.height = h * r;
  }
  const c = el.getContext("2d");
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  return { c, w, h };
}
function curve() {
  const { c, w, h } = canvas("curve");
  c.fillStyle = "#ffffff18";
  for (let x = 0; x < w; x += 12)
    for (let y = 0; y < h; y += 12) c.fillRect(x, y, 1, 1);
  const db = response(
    context,
    profiles[selected][2],
    Array.from({ length: 401 }, (_, i) => 20 * 1000 ** (i / 400)),
  );
  const g = c.createLinearGradient(0, 0, w, 0);
  for (const [stop, color] of [
    [0, "transparent"],
    [0.18, "#ff653baa"],
    [0.5, "#ff653b33"],
    [0.82, "#ff653baa"],
    [1, "transparent"],
  ])
    g.addColorStop(stop, color);
  c.strokeStyle = g;
  c.beginPath();
  db.forEach((v, i) => c.lineTo((w * i) / 400, h * (0.36 - v / 65)));
  c.stroke();
}
profiles.forEach(([name, sprite], i) => {
  const pic = document.createElement("button"),
    dot = document.createElement("button");
  for (const btn of [pic, dot]) {
    btn.title = name;
    btn.setAttribute("aria-label", name);
    btn.onclick = () => choose(i);
  }
  pic.className = "portrait";
  pic.style.backgroundPosition =
    (sprite % 3) * 50 + "% " + Math.floor(sprite / 3) * 100 + "%";
  $("deck").append(pic);
  $("dots").append(dot);
});
function choose(i) {
  selected = (i + 6) % 6;
  if (selected !== 5) last = selected;
  $("device").textContent = profiles[selected][0];
  $("count").textContent =
    "0" +
    (selected + 1) +
    " / 06   ·   " +
    (selected === 5 ? "BYPASS" : "DEVICE EQ");
  $("flat").textContent =
    selected === 5 ? "⇄  " + profiles[last][0] : "⇄  Studio A/B";
  Array.from($("deck").children).forEach((el, j) => {
    let d = ((j - selected + 9) % 6) - 3;
    const visible = Math.abs(d) <= 1;
    el.style.cssText =
      "background-position:" +
      el.style.backgroundPosition +
      ";--offset:" +
      d * $("deck").clientWidth * 0.36 +
      "px;--scale:" +
      (d ? 0.52 : 0.85) +
      ";--opacity:" +
      (visible ? (d ? 0.46 : 1) : 0) +
      ";--gray:" +
      (d ? 0.45 : 0) +
      ";z-index:" +
      (d ? 1 : 2) +
      ";pointer-events:" +
      (visible ? "auto" : "none");
    el.tabIndex = -1;
    el.setAttribute("aria-hidden", "true");
    $("dots").children[j].setAttribute("aria-pressed", selected === j);
  });
  curve();
  const wanted = selected;
  if (ready)
    enqueue(async () => {
      if (wanted === selected) await audition(wanted);
    });
}
$("next").onclick = () => choose(selected + 1);
$("prev").onclick = () => choose(selected - 1);
$("flat").onclick = () => choose(selected === 5 ? last : 5);
let down;
$("deck").onpointerdown = (e) => {
  down = e.clientX;
  $("deck").setPointerCapture(e.pointerId);
};
$("deck").onpointerup = (e) => {
  const dx = e.clientX - down;
  if (Math.abs(dx) > 30) choose(selected - Math.sign(dx));
  else {
    const x =
      (e.clientX - $("deck").getBoundingClientRect().left) /
      $("deck").clientWidth;
    if (x < 0.31 || x > 0.69) choose(selected + (x > 0.5 ? 1 : -1));
  }
};
function rescan() {
  bpm = Math.min(300, Math.max(30, +$("bpm").value || 100));
  $("bpm").value = bpm;
  flag = scan(bins, bpm)[0];
  $("issue").textContent = flag
    ? "Bass drops " + Math.round(flag.loss) + " dB on phone ↗"
    : "No major bass loss detected";
  $("caption").textContent = flag
    ? "BAR " + (flag.bar + 1) + "  ·  BIGGEST ESTIMATED LOSS"
    : "PHONE CHECK";
  $("flag").disabled = !flag;
  $("spark").textContent = licensed()
    ? "✦  1073 tips"
    : sparkCheck().licensed
      ? "✦  Mixing tips"
      : flag
        ? "✦  Fix with Spark"
        : "✦  Mixing tips";
  const bars = (duration * bpm) / 240,
    step = Math.max(1, Math.ceil((bars * 40) / $("wave").clientWidth));
  $("ruler").replaceChildren();
  for (let i = 0; i < bars - 0.01; i += step) {
    const label = document.createElement("span");
    label.style.left = (100 * i) / bars + "%";
    label.textContent = i + 1;
    $("ruler").append(label);
  }
  wave();
}
function wave() {
  const { c, w, h } = canvas("wave");
  const barWidth = (w * 240) / bpm / duration;
  if (flag) {
    c.fillStyle = "#ff60361f";
    c.fillRect(flag.bar * barWidth, 0, barWidth, h);
    c.fillStyle = "#ff6036";
    c.fillRect(flag.bar * barWidth, 0, Math.max(2, barWidth), 2);
  }
  for (let x = 0; x < w; x += 4) {
    let peak = 0;
    for (
      let j = Math.floor((x / w) * peaks.length);
      j < Math.min(peaks.length, ((x + 4) / w) * peaks.length);
      j++
    )
      peak = Math.max(peak, peaks[j]);
    c.fillStyle = x < w * position ? "#ff6036" : "#999ca6";
    const size = Math.max(2, Math.min(1, peak * 2.5) * h * 0.94);
    c.fillRect(x, (h - size) / 2, 2.5, size);
  }
  c.fillStyle = "#fff";
  c.fillRect(w * position, 0, 2, h);
  $("wave").setAttribute("aria-valuenow", Math.round(100 * position));
}
function time(sec) {
  return (
    Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0")
  );
}
setInterval(() => {
  if (!ready) return;
  const t = session.transport,
    playing = t.playing.value;
  $("play").textContent = playing ? "Ⅱ" : "▶";
  $("play").setAttribute("aria-label", playing ? "Pause" : "Play");
  if (playing) position = ((t.location.value?.tick || 0) % ticks) / ticks;
  $("clock").textContent = time(position * duration) + " / " + time(duration);
  wave();
}, 50);
async function seek(p, play) {
  const t = session.transport;
  if (t.playing.value && !play) await t.stop();
  position = Math.max(0, Math.min(0.9999, p));
  await t.setPlayStart(Math.round(position * ticks), {});
  if (play && !t.playing.value) await t.play();
}
$("wave").onclick = (e) => {
  if (ready)
    enqueue(() =>
      seek(e.offsetX / $("wave").clientWidth, session.transport.playing.value),
    );
};
$("play").onclick = () =>
  enqueue(async () => {
    const t = session.transport;
    if (t.playing.value) {
      await t.stop();
      await t.setPlayStart(Math.round(position * ticks), {});
    } else await t.play();
  });
$("flag").onclick = () => {
  if (!ready || !flag) return;
  choose(0);
  const p = (flag.bar * 240) / bpm / duration;
  enqueue(() => seek(p, true));
};
$("boost").onclick = () => {
  if (ready)
    enqueue(async () => {
      await preview(!enhanced);
      enhanced = !enhanced;
      $("boost").setAttribute("aria-pressed", enhanced);
    });
};
$("bpm").onchange = () => {
  if (ready) rescan();
};
window.onresize = () => {
  choose(selected);
  if (ready) rescan();
};
window.onkeydown = (e) => {
  if ($("info").open || e.target.matches("input") || e.metaKey || e.ctrlKey)
    return;
  if (ready && e.code === "Space") {
    e.preventDefault();
    $("play").click();
  }
  if (e.key === "b" || e.key === "B") $("flat").click();
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    const dir = e.key === "ArrowLeft" ? -1 : 1;
    if (e.target === $("wave") && ready)
      enqueue(() =>
        seek(
          position + (dir * 240) / bpm / duration,
          session.transport.playing.value,
        ),
      );
    else choose(selected + dir);
  }
};
async function load(file) {
  $("status").textContent = "Analysing…";
  const data = await file.arrayBuffer();
  const buffer = await context.decodeAudioData(data);
  if (buffer.numberOfChannels > 2)
    throw Error("Choose a mono or stereo bounce.");
  const stats = await analyse(buffer),
    extra = await harmonics(buffer);
  ready = false;
  $("play").disabled = true;
  if (!slot) await connect();
  await mix(buffer, extra);
  const raw = buffer.getChannelData(0);
  peaks = Array.from({ length: 2048 }, (_, i) => {
    let rms = 0;
    const start = Math.floor((i * raw.length) / 2048),
      end = Math.floor(((i + 1) * raw.length) / 2048);
    for (let k = start; k < end; k++) rms += raw[k] * raw[k];
    return Math.sqrt(rms / Math.max(1, end - start));
  });
  bins = stats;
  duration = buffer.duration;
  position = 0;
  enhanced = false;
  $("boost").setAttribute("aria-pressed", false);
  $("track").textContent = file.name;
  $("source").textContent = "SET BPM  ·  4/4";
  $("status").textContent = eq.prefix ? "LUNA Channel" : "Qi EQ";
  $("upload").hidden = true;
  $("listening").hidden = false;
  $("importer").hidden = false;
  ready = true;
  rescan();
  $("play").disabled = false;
  await audition(selected);
}
$("upload").onclick = $("importer").onclick = () => $("file").click();
function importFile(file) {
  if (!file) return;
  enqueue(async () => {
    const prompt = $("upload").querySelector("strong");
    prompt.textContent = "Analysing your mix…";
    $("upload").disabled = true;
    try {
      await load(file);
    } finally {
      $("upload").disabled = false;
      prompt.textContent = "Drop your mix here";
    }
  });
}
$("file").onchange = (e) => {
  importFile(e.target.files[0]);
  e.target.value = "";
};
window.ondragover = (e) => e.preventDefault();
window.ondrop = (e) => {
  e.preventDefault();
  importFile(e.dataTransfer.files[0]);
};
$("help").onclick = () =>
  show(
    "ANYWHERE  /  01",
    "Listen across devices",
    "Drop in a mono or stereo bounce starting on beat one. Set its BPM for a 4/4 grid. Swipe or use the arrows to switch. Press B for the studio reference.\n\nThese are illustrative EQ curves. The phone check compares 35–330 Hz energy before and after filtering the original mono sum. Click the warning to audition the worst bar.\n\nHarmonics adds a filtered saturation layer for comparison. It does not edit your original file. Imported audio stays in the Anywhere session.",
  );
$("spark").onclick = () => {
  const access = luna ? sparkCheck() : {},
    has = access.neve;
  show(
    "TRANSLATION  /  " +
      (has
        ? "1073 LICENSE DETECTED"
        : access.licensed
          ? "CHECK YOUR 1073 ACCESS"
          : "UAD SPARK"),
    flag ? "Make the bass audible" : "Check the balance",
    (flag
      ? "At bar " +
        (flag.bar + 1) +
        ", switch Harmonics on and off through the phone. Listen for the pitch of each note, even when the fundamental disappears."
      : "No strong phone warning here. Compare the low end on the car and studio before adding saturation.") +
      "\n\n" +
      (has ? "Use your Neve 1073" : "Try the Neve 1073 preamp in UAD Spark") +
      " on a parallel bass track. Raise input gain gradually, trim the output to match and blend underneath the clean bass. The preview uses built-in saturation.",
    !!flag && !access.licensed,
  );
};
$("cart").onclick = async () => {
  try {
    await openOffer(luna, offerLink().url);
  } catch {
    $("notice").textContent = offerLink().url;
  }
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(offerLink().url);
    $("copy").textContent = "Copied";
  } catch {
    $("notice").textContent = offerLink().url;
  }
};
choose(0);
