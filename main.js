const $ = (id) => document.getElementById(id);
let peaks = [],
  peakScale = 1;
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
  db.forEach((v, i) => c.lineTo((w * i) / 400, h * (0.36 - v / 24)));
  c.stroke();
}
profiles.forEach(([name, sprite], i) => {
  const pic = document.createElement("button"),
    dot = document.createElement("button");
  for (const btn of [pic, dot]) {
    btn.title = name;
    btn.setAttribute("aria-label", name);
    if (btn === dot) btn.onclick = () => choose(i);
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
let down, pressed;
$("deck").onpointerdown = (e) => {
  pressed = Array.from($("deck").children).indexOf(e.target);
  down = e.clientX;
  $("deck").setPointerCapture(e.pointerId);
};
$("deck").onpointerup = (e) => {
  const dx = e.clientX - down;
  if (Math.abs(dx) > 30) choose(selected - Math.sign(dx));
  else if (pressed >= 0 && pressed !== selected) choose(pressed);
};
let mode = 0,
  groups = [];
const guides = [
  {
    name: "Bass audibility",
    device: 0,
    title: "Can you follow the bass line?",
    metric: (b) =>
      "Modelled change in 35–330 Hz energy with phone EQ · −" +
      b.loss.toFixed(1) +
      " dB. Compare note definition with Studio.",
    tool: "Neve 1073",
    advice:
      "First check whether the kick masks the bass. Try a small level ride or shorten the overlap. If pitch is still hard to follow, audition Harmonics. For a similar approach, drive a parallel bass track gently through the 1073 and match output level.",
  },
  {
    name: "Low-end balance",
    device: 3,
    title: "Do the kick and bass stay distinct?",
    metric: (b) =>
      "Highest 35–115 Hz RMS among bars with substantial bass. Compare the club profile with Studio at the same listening level.",
    tool: "Pultec EQP-1A",
    advice:
      "Check bass sustain against the next kick. If both compete, shorten one part first. For persistent weight, try a small attenuation at 60 or 100 Hz on the competing track with the Pultec. Bypass it to check that the groove still has weight.",
  },
  {
    name: "Dynamics",
    device: 5,
    title: "Does the attack sit in the mix?",
    metric: (b) =>
      "The loudest 20 ms window is " +
      b.contrast.toFixed(1) +
      " dB above this bar’s RMS. Listen for an intentional accent or a distracting jump.",
    tool: "1176",
    advice:
      "Ride isolated peaks with clip gain. If the same source repeatedly jumps out, try the 1176 at 4:1 with a slower attack. Increase attack speed only if the leading edge still sticks out. Match the output before comparing.",
  },
];
function selectCheck(index) {
  mode = index;
  const g = guides[mode];
  flag = groups[mode][0];
  $("checks").replaceChildren();
  guides.forEach((item, i) => {
    if (!groups[i].length) return;
    const btn = document.createElement("button");
    btn.textContent = item.name;
    btn.setAttribute("aria-pressed", mode === i);
    btn.onclick = () => selectCheck(i);
    $("checks").append(btn);
  });
  $("issue").textContent = flag ? g.title : "No passage singled out";
  $("observation").textContent = flag
    ? g.metric(flag)
    : "Compare the device profiles by ear.";
  $("pin").hidden = !flag;
  $("boost").hidden = !flag || (mode !== 0 && !enhanced);
  $("caption").textContent = "Listening checks";
  if (flag) {
    const second = (flag.bar * 240) / bpm;
    const label =
      "Bar " +
      (flag.bar + 1) +
      " · " +
      time(second) +
      "." +
      (Math.floor((second + 1e-7) * 10) % 10);
    $("caption").textContent = "▶  " + label + "  ·  " + profiles[g.device][0];
    $("pin").textContent = "▶ " + label;
    $("pin").style.left =
      Math.max(
        0,
        Math.min(
          $("wave").clientWidth - $("pin").offsetWidth,
          (second / duration) * $("wave").clientWidth -
            $("pin").offsetWidth / 2,
        ),
      ) + "px";
  }
  $("pin").title =
    "Play this passage · Bar numbers assume " +
    bpm +
    " BPM, 4/4 and a downbeat at 0:00";
  $("flag").disabled = !flag;
  $("spark").textContent = sparkCheck().licensed
    ? "Mix notes"
    : "✦  Spark tools";
  wave();
}
function rescan() {
  bpm = Math.min(300, Math.max(30, +$("bpm").value || 100));
  $("bpm").value = bpm;
  groups = checks(bins, bpm);
  selectCheck(
    groups[mode].length
      ? mode
      : Math.max(
          0,
          groups.findIndex((list) => list.length),
        ),
  );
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
    let peak = 0,
      count = 0;
    for (
      let j = Math.floor((x / w) * peaks.length);
      j < Math.min(peaks.length, ((x + 4) / w) * peaks.length);
      j++
    ) {
      peak += peaks[j] ** 2;
      count++;
    }
    c.fillStyle = x < w * position ? "#ff6036" : "#999ca6";
    const size = Math.max(
      2,
      (Math.sqrt(peak / Math.max(1, count)) / peakScale) * h * 0.94,
    );
    c.fillRect(x, (h - size) / 2, 2.5, size);
  }
  if (flag) {
    const x = flag.bar * barWidth;
    c.fillStyle = "#ffd28344";
    c.fillRect(x, 0, Math.max(4, barWidth), h);
    c.strokeStyle = "#ffd283";
    c.lineWidth = 2;
    c.strokeRect(x + 1, 1, Math.max(3, Math.min(w - x, barWidth) - 2), h - 2);
  }
  c.fillStyle = "#fff";
  c.fillRect(w * position, 0, 2, h);
  $("wave").setAttribute("aria-valuenow", Math.round(100 * position));
}
function time(sec) {
  return (
    Math.floor((sec + 1e-7) / 60) +
    ":" +
    String(Math.floor((sec + 1e-7) % 60)).padStart(2, "0")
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
$("pin").onclick = $("flag").onclick = () => {
  if (!ready || !flag) return;
  choose(guides[mode].device);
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
  const raw = buffer.getChannelData(0),
    right = buffer.getChannelData(buffer.numberOfChannels - 1);
  peaks = Array.from({ length: 2048 }, (_, i) => {
    let rms = 0;
    const start = Math.floor((i * raw.length) / 2048),
      end = Math.floor(((i + 1) * raw.length) / 2048);
    for (let k = start; k < end; k++) rms += (raw[k] ** 2 + right[k] ** 2) / 2;
    return Math.sqrt(rms / Math.max(1, end - start));
  });
  peakScale = peaks.reduce((m, x) => Math.max(m, x), 1e-6);
  mode = 0;
  bins = stats;
  duration = buffer.duration;
  position = 0;
  enhanced = false;
  $("boost").setAttribute("aria-pressed", false);
  $("track").textContent = file.name;
  $("source").textContent = "VERIFY BPM  ·  4/4";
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
    "Drop in a mono or stereo bounce starting on beat one. Set its BPM for a 4/4 grid. Swipe or use the arrows to switch. Press B for the studio reference.\n\nSelect a check and click its gold marker to play that bar through the named profile. Bar numbers depend on BPM. The timestamp is measured from the file start.\n\nBass checks use the original mono sum, including kick. The phone estimate compares filtered energy before and after EQ, excluding output trim. Dynamics compares stereo RMS over 20 ms with the bar average. Checks highlight contrasts, not faults.\n\nHarmonics adds a filtered saturation layer for comparison. It does not edit your original file. Imported audio stays in the Anywhere session.",
  );
$("basis").onclick = () => {
  const points = [63, 125, 250, 1000, 4000, 8000];
  const db = response(context, profiles[selected][2], points);
  show(
    "PROFILE REFERENCE",
    profiles[selected][0],
    references[selected] +
      "\n\nEQ relative to bypass, before output trim\n" +
      points
        .map(
          (f, i) =>
            f + " Hz   " + (db[i] > 0 ? "+" : "") + db[i].toFixed(1) + " dB",
        )
        .join("\n") +
      "\n\nBroad tonal approximations. Speaker direction, distortion and room acoustics are excluded. Check on physical devices before signing off.",
  );
};
$("spark").onclick = () => {
  const access = sparkCheck();
  const ordered = [mode, ...guides.map((_, i) => i).filter((i) => i !== mode)];
  show(
    access.licensed ? "MIX NOTES" : "UAD SPARK  /  MIX NOTES",
    "Listening notes",
    ordered
      .map((i) => {
        const g = guides[i],
          b = groups[i][0];
        return (
          g.name +
          "  ·  " +
          g.tool +
          (b ? "  ·  Bar " + (b.bar + 1) : "  ·  General tip") +
          "\n" +
          g.advice
        );
      })
      .join("\n\n") +
      "\n\nKeep intentional contrasts. These are suggestions for your source tracks. Only the built-in Harmonics preview processes this bounce beyond the listening EQ.",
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
