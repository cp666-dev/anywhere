const $ = (id) => document.getElementById(id);
let peaks = [],
  peakScale = 1;
let selected = 5,
  last = 0,
  duration = 0,
  ready = false,
  position = 0,
  mono = false,
  cue = null;
const topics = Array(6).fill(0);
const context = new OfflineAudioContext(2, 1, 44100);
let chain = Promise.resolve();
function enqueue(fn) {
  chain = chain.then(fn).catch((error) => {
    console.error(error);
    $("status").textContent = "";
    show("Couldn’t complete that action", error.message);
  });
  return chain;
}
function show(title, body, offer = false) {
  $("heading").textContent = title;
  $("detail").replaceChildren(
    ...body.split("\n\n").map((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      return p;
    }),
  );
  if (offer) {
    $("copy").textContent = "Copy link";
    $("notice").textContent =
      "Partner link. Opens Universal Audio’s cart with Spark Monthly selected.";
  }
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
  if (selected === 5) return;
  const db = response(
    context,
    profiles[selected][2],
    Array.from({ length: 401 }, (_, i) => 20 * 1000 ** (i / 400)),
  );
  const g = c.createLinearGradient(0, 0, w, 0);
  for (const [stop, color] of [
    [0, "transparent"],
    [0.18, "#ff805533"],
    [0.5, "#ff80550a"],
    [0.82, "#ff805533"],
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
  dot.textContent = ["Phone", "AirPods", "Car", "Club", "Laptop", "Studio"][i];
  pic.className = "portrait";
  pic.style.backgroundPosition =
    (sprite % 3) * 50 + "% " + Math.floor(sprite / 3) * 100 + "%";
  $("deck").append(pic);
  if (i === 5) $("dots").prepend(dot);
  else $("dots").append(dot);
});
function choose(i, apply = true) {
  const previous = selected;
  selected = (i + 6) % 6;
  if (previous !== selected) renderGuide();
  if (selected !== 5) last = selected;
  $("device").textContent = profiles[selected][0];
  $("flat").querySelector("span").textContent =
    selected === 5
      ? "Compare with " + ["phone", "AirPods", "car", "club", "laptop"][last]
      : "Hear Studio";
  $("flat").title =
    "Switch to " + profiles[selected === 5 ? last : 5][0] + " (B)";
  Array.from($("deck").children).forEach((el, j) => {
    let d = ((j - selected + 9) % 6) - 3;
    const visible = d === 0;
    el.style.cssText =
      "background-position:" +
      el.style.backgroundPosition +
      ";--offset:" +
      d * $("deck").clientWidth * 0.49 +
      "px;--scale:" +
      (d ? 0.75 : 0.94) +
      ";--opacity:" +
      (visible ? 1 : 0) +
      ";--gray:" +
      (d ? 0.45 : 0) +
      ";z-index:" +
      (d ? 1 : 2) +
      ";pointer-events:" +
      (visible ? "auto" : "none");
    el.tabIndex = -1;
    el.setAttribute("aria-hidden", "true");
    $("dots").children[(j + 1) % 6].setAttribute(
      "aria-pressed",
      selected === j,
    );
  });
  curve();
  const wanted = selected;
  if (ready && apply)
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
};

function renderGuide() {
  const rows = lessons[selected],
    current = topics[selected];
  $("checks").replaceChildren();
  rows.forEach(([name], i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.setAttribute("aria-pressed", i === current);
    b.onclick = () => {
      topics[selected] = i;
      renderGuide();
      $("checks").children[i].focus({ preventScroll: true });
    };
    $("checks").append(b);
  });
  const [, question, prompt, condition, tool, action, limit] = rows[current];

  $("issue").textContent = question;
  const monoFile =
    $("mono").disabled &&
    (question.includes("mono") ||
      prompt.includes("Mono") ||
      (tool === "API 2500" && selected === 1));
  $("observation").textContent = monoFile
    ? "This file is already mono. Open the original stereo mix to compare the two versions."
    : prompt;
  $("solution").hidden = monoFile;
  $("condition").textContent = condition;
  $("tool").textContent = tool || "";
  $("manual").onclick = async () => {
    try {
      await openOffer(luna, manuals[tool]);
    } catch {
      show(tool, manuals[tool]);
    }
  };
  $("action").replaceChildren();
  if (tool) {
    const strong = document.createElement("strong");
    strong.textContent = tool + ". ";
    $("action").append(strong);
  }
  $("action").append(action);
  $("limit").textContent = limit;
  $("resources").hidden = !tool;
  $("explore").hidden = !tool || !!(luna && sparkCheck().licensed);
}
function timeline() {
  const width = $("wave").clientWidth;
  $("ruler").replaceChildren();
  const step =
    [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(
      (n) => (n * width) / duration >= 62,
    ) || Math.ceil(duration / Math.max(1, Math.floor(width / 62)));
  for (
    let t = 0;
    t < duration && (t * width) / duration < width - 32;
    t += step
  ) {
    const label = document.createElement("span");
    label.style.left = (100 * t) / duration + "%";
    label.textContent = time(t);
    $("ruler").append(label);
  }
  $("pin").hidden = cue === null;
  if (cue !== null) {
    $("pin").textContent =
      "▶  " +
      time(cue * duration) +
      "." +
      (Math.floor(cue * duration * 10 + 1e-6) % 10);
    $("pin").style.left =
      Math.max(
        0,
        Math.min(
          width - $("pin").offsetWidth,
          cue * width - $("pin").offsetWidth / 2,
        ),
      ) + "px";
  }
  wave();
}
function wave() {
  const { c, w, h } = canvas("wave");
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
  if (cue !== null) {
    c.fillStyle = "#ffd283";
    c.fillRect(cue * w, 0, 3, h);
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
  $("play").classList.toggle("playing", playing);
  $("play").setAttribute("aria-label", playing ? "Pause" : "Play");
  if (playing) position = ((t.location.value?.tick || 0) % ticks) / ticks;
  $("elapsed").textContent = time(position * duration);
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
$("mark").onclick = () => {
  cue = position;
  timeline();
};
$("pin").onclick = () => {
  if (ready && cue !== null) enqueue(() => seek(cue, true));
};
$("mono").onclick = () => {
  if (ready)
    enqueue(async () => {
      await setMono(!mono);
      mono = !mono;
      $("mono").setAttribute("aria-pressed", mono);
      $("mono").querySelector("span").textContent = mono ? "Mono on" : "Mono";
    });
};
window.onresize = () => {
  choose(selected, false);
  if (ready) timeline();
};
window.onkeydown = (e) => {
  if ($("info").open || e.target.matches("input") || e.metaKey || e.ctrlKey)
    return;
  if (
    ready &&
    e.code === "Space" &&
    !e.target.matches("button:focus-visible")
  ) {
    e.preventDefault();
    $("play").click();
  }
  if (e.key === "b" || e.key === "B") $("flat").click();
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    const dir = e.key === "ArrowLeft" ? -1 : 1;
    if (e.target === $("wave") && ready)
      enqueue(() =>
        seek(position + (dir * 5) / duration, session.transport.playing.value),
      );
    else choose(selected + dir);
  }
};
async function load(file) {
  $("status").textContent = "Loading…";
  const data = await file.arrayBuffer();
  const buffer = await context.decodeAudioData(data);
  if (buffer.numberOfChannels > 2)
    throw Error("Choose a mono or stereo bounce.");
  ready = false;
  $("play").disabled = true;
  if (!slot) await connect();
  await mix(buffer);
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
  cue = null;
  topics.fill(0);
  last = 0;
  duration = buffer.duration;
  position = 0;
  mono = false;
  $("mono").disabled = buffer.numberOfChannels === 1;
  $("mono").setAttribute("aria-pressed", false);
  $("track").textContent = file.name.replace(/\.[^.]+$/, "") || file.name;
  $("track").title = file.name;
  $("length").textContent = time(duration);
  $("elapsed").textContent = "0:00";
  $("mono").querySelector("span").textContent =
    buffer.numberOfChannels === 1 ? "Mono file" : "Mono";
  $("status").textContent = "";
  $("welcome").hidden = true;
  document.querySelector(".panel").hidden = false;
  $("upload").hidden = true;
  $("listening").hidden = false;
  $("importer").hidden = false;
  choose(5, false);
  renderGuide();
  timeline();
  ready = true;
  $("play").disabled = false;
  await audition(selected);
}
$("upload").onclick = $("importer").onclick = () => $("file").click();
function importFile(file) {
  if (!file) return;
  enqueue(async () => {
    const prompt = $("upload").querySelector("strong");
    prompt.textContent = "Loading your mix…";
    $("upload").disabled = true;
    try {
      await load(file);
    } finally {
      $("upload").disabled = false;
      prompt.textContent = "Choose a mix";
      $("status").textContent = "";
    }
  });
}
$("file").onchange = (e) => {
  importFile(e.target.files[0]);
  e.target.value = "";
};
window.ondragover = (e) => {
  e.preventDefault();
  document.body.classList.add("drag");
};
window.ondragleave = (e) => {
  if (!e.relatedTarget) document.body.classList.remove("drag");
};
window.ondrop = (e) => {
  e.preventDefault();
  document.body.classList.remove("drag");
  importFile(e.dataTransfer.files[0]);
};
$("help").onclick = () =>
  show(
    "Listen across devices",
    "Open a mix and press Space to play. Studio plays the original balance. Select a device or use the arrow keys to hear an approximation of its tone. Press B to compare with Studio.\n\nClick the waveform to find a passage. Set cue saves the current time. Click the gold timestamp to replay it on any device. Mono combines the two channels and stays on until you switch it off.\n\nChoose a topic and listen for the difference described. If you hear it, try the suggestion in your DAW on a copy with headroom. Match loudness, link stereo controls and check true peaks before exporting.\n\nYour audio stays in the local Anywhere session. The preview uses 44.1 kHz, 16-bit copies. No Spark plug-in is applied here.",
  );
$("basis").onclick = () => {
  const points = [63, 125, 250, 1000, 4000, 8000];
  const db = response(context, profiles[selected][2], points);
  show(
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
$("explore").onclick = () =>
  show(
    $("tool").textContent,
    "You can use this plug-in in your DAW with a Spark subscription. Review the monthly price and terms in the UA cart before subscribing.",

    true,
  );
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
choose(5);
renderGuide();
