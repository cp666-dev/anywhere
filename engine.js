const OWN_SESSION = "4d168a025afe4cb187568031ff6507cb",
  SESSION_NAME = "Anywhere";
const EQS = [
  { id: "uaudio_qi_eq", prefix: "", module: null },
  {
    id: "uaudio_luna_channel",
    prefix: "eq_",
    module: { slot: "slot_1", power: "slot_1_power", name: "Equalizer" },
  },
];
async function ownSession(luna) {
  await luna.sessions.ready();
  const current = luna.sessions.current();
  if (current) await current.ready();
  if (current?.sessionPackageUid.value === OWN_SESSION) return current;
  const row = (await luna.workspace.query()).find((r) => r.uid === OWN_SESSION);
  const session = row?.online
    ? await luna.sessions.openOrFocus(OWN_SESSION)
    : await luna.sessions.create({
        name: SESSION_NAME,
        sessionPackageUid: OWN_SESSION,
      });
  await session.ready();
  return session;
}
function pickEq(plugins) {
  const ids = new Set((plugins?.items ?? []).map((p) => p.id));
  return EQS.find((e) => ids.has(e.id)) ?? EQS[0];
}

/** Step a discrete control to the choice with this label, as LUNA Channel's slots take. */
async function stepTo(control, label) {
  const steps = control.displayValues?.value ?? [];
  const at = steps.indexOf(label);
  if (at < 0)
    throw new Error(`${control.id} has no "${label}" (${steps.join(", ")})`);
  await control.normalized.set(steps.length > 1 ? at / (steps.length - 1) : 0);
}
const SPARK = {
  ADD_ON_ID: "com.cp.anywhere",
  CART_URL: "https://www.uaudio.com/cart?item=39735974068313",
  PARTNER_LINK:
    "https://universalaudio.pxf.io/c/6580323/3133407/39245?u=" +
    encodeURIComponent("https://www.uaudio.com/cart?item=39735974068313"),
};

/**
 * The address the offer opens: https only. An Impact link (any host but uaudio.com) gets
 * subId1 set to this Add On's id unless it has one, so Impact reports which Add On earned it.
 */
function offerLink(link = SPARK.PARTNER_LINK, subId = SPARK.ADD_ON_ID) {
  let url;
  try {
    url = new URL(String(link ?? "").trim());
  } catch {
    return { url: null, error: "Not a link." };
  }
  if (url.protocol !== "https:")
    return { url: null, error: "The link must start with https://" };
  const store =
    url.hostname === "uaudio.com" || url.hostname.endsWith(".uaudio.com");
  if (!store && !url.searchParams.has("subId1"))
    url.searchParams.set("subId1", subId);
  return { url: url.toString(), error: null, impact: !store };
}

/** Open the offer in the user's own browser: LUNA's openUrl on the desktop, a new tab on the web. */
async function openOffer(luna, url) {
  const available =
    luna?.engine === "luna" &&
    (await Promise.resolve(luna.gui?.available?.()).catch(() => false));
  if (available) {
    await luna.gui.openUrl(url);
    return "luna";
  }
  globalThis.open?.(url, "_blank", "noopener");
  return "tab";
}
let luna,
  session,
  slot,
  eq,
  tracks = [],
  ticks;
// Universe hosts the raw Add On without the engine meta tags eject-wasm adds, so a hosted
// page picks the web engine published beside it instead of waiting for desktop LUNA.
const WASM_ROOT = "/apps/luna/wasm/",
  WASM_FALLBACK = "1_0_0_17";
function engineChoice(loc, { hasEngineMeta = false } = {}) {
  const params = new URLSearchParams(loc.search ?? "");
  if (params.has("port") || params.has("engine") || hasEngineMeta) return null;
  const host = (loc.hostname ?? "").toLowerCase();
  if (
    !host ||
    ["localhost", "127.0.0.1", "[::1]"].includes(host) ||
    host.endsWith(".local")
  )
    return null;
  if (loc.protocol !== "https:") return null;
  return { engine: "wasm" };
}
/** The newest engine 1 the host publishes, from its latest.json; the tested one if not. */
async function latestEngineUrl(fetchJson) {
  try {
    const v = (await fetchJson(WASM_ROOT + "latest.json"))?.latest?.["1"];
    if (typeof v === "string" && /^1_\d+_\d+_\d+$/.test(v))
      return WASM_ROOT + v + "/";
  } catch {
    // fall through to the tested engine
  }
  return WASM_ROOT + WASM_FALLBACK + "/";
}
async function connectEngine() {
  const choice = engineChoice(location, {
    hasEngineMeta: !!document.querySelector('meta[name="luna-engine"]'),
  });
  if (!choice) return Luna.connect();
  const engineUrl = await latestEngineUrl(async (url) => {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw Error(url + ": " + res.status);
    return res.json();
  });
  return Luna.connect({ ...choice, engineUrl });
}
async function connect() {
  luna = await connectEngine();
  session = await ownSession(luna);
  await luna.plugins.load();
  await session.master.loadStrip();
  eq = pickEq(luna.plugins);
  slot =
    session.master.loadedEffects.find((e) => e.pluginId.value === eq.id) ??
    (await session.master.insert(eq.id));
  await slot.controls.load();
  if (eq.module) {
    const ctl = param(eq.module.slot);
    if (ctl.display.value !== eq.module.name) await stepTo(ctl, eq.module.name);
    await param(eq.module.power).real.set(true);
  }
}
function param(id) {
  const p = slot.params.find((p) => p.id === id);
  if (!p) throw Error("Unavailable EQ control: " + id);
  return p;
}
async function audition(index) {
  const bands = profiles[index][2];
  if (!bands.length) return slot.setBypassed(true);
  await session.transaction("Anywhere • " + profiles[index][0], async () => {
    const writes = [];
    for (let i = 0; i < 8; i++) {
      const set = (name, x) => {
        const ctl = param(eq.prefix + "b" + (i + 1) + "_" + name);
        if (ctl.real.value !== x) writes.push(ctl.real.set(x));
      };
      const b = bands[i];
      set("on", !!b);
      if (!b) continue;
      set("type", 0);
      set("freq", b[0]);
      set("gain", b[1]);
      set("q", b[2]);
    }
    await Promise.all(writes);
    await param("output").real.set(
      -Math.max(0, ...bands.map((b) => b[1])) * 0.65,
    );
  });
  await slot.setBypassed(false);
}
async function mix(buffer) {
  const t = session.transport;
  if (t.playing.value) await t.stop();
  const names = ["Anywhere • Mix", "Anywhere • Preview"];
  const previous = session.visibleTracks.filter((x) =>
    names.includes(x.name.value),
  );
  const next = [];
  ticks = Math.round(buffer.duration * 2 * Luna.TICKS_PER_BEAT);
  for (let i = 0; i < 2; i++) {
    const source = await session.uploadFile({
      bytes: wav(buffer, i === 1),
      name: i ? "mono.wav" : "mix.wav",
    });
    const [track] = await session.newTrack({
      name: names[i],
      trackType: "audio",
      stemFormat: "stereo",
    });
    await track.loadStrip();
    await track.mute.real.set(!!i);
    await session.insertClip({
      trackUid: track.id,
      sourceUid: source.id,
      startTick: 0,
      stopTick: ticks,
      sourceStopNs: source.length.value,
    });
    next.push(track);
  }
  if (previous.length) await session.deleteTracks(previous.map((x) => x.id));
  tracks = next;
  await t.setLoop(0, ticks);
  await t.looping.set(true);
  await t.setPlayStart(0, {});
}
async function setMono(on) {
  await session.transaction("Anywhere • Mono", async () => {
    await tracks[0].mute.real.set(on);
    await tracks[1].mute.real.set(!on);
  });
}

// Like Vocal Doctor, inspect local plug-in entitlements. A license may also
// come from a perpetual purchase, so never infer a subscription from it.
function sparkCheck(catalog = luna.plugins, engine = luna.engine) {
  const ids = [
    "neve_1073",
    "ssl_e_channel_strip",
    "pultec_eqp-1a",
    "teletronix_la-2a_silver",
    "teletronix_la-2a_gray",
    "ua_1176ln_rev_e",
    "manley_voxbox",
    "a_type_multiband",
    "pure_plate",
    "emt_140",
    "lexicon_224",
  ];
  const found =
    engine === "luna"
      ? ids.filter((id) => {
          const p = catalog.byId?.("uaudio_" + id);
          return p?.installed?.value !== false && p?.authorized?.value === true;
        })
      : [];
  return { licensed: found.length, neve: found.includes("neve_1073") };
}
