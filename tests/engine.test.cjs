// The engine decision: hosted pages boot the web engine; LUNA, local and ejected pages don't.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");

const source = readFileSync(require.resolve("../engine.js"), "utf8");
const hosted =
  "https://universe-sites.stage.uaudio.com/sites/com.cp.anywhere/index.html";
function page(url = hosted, { meta = false, latest } = {}) {
  const calls = [];
  const env = vm.createContext({
    URLSearchParams,
    AbortSignal,
    location: new URL(url),
    document: { querySelector: () => meta },
    Luna: { connect: async (opts) => (calls.push(opts), { engine: opts?.engine ?? "luna" }) },
    fetch: async (path) => {
      calls.push(path);
      if (latest instanceof Error) throw latest;
      return { ok: true, json: async () => latest ?? { latest: { 1: "1_0_0_17" } } };
    },
  });
  vm.runInContext(source + ";this.api={engineChoice,latestEngineUrl,connectEngine};", env);
  return { api: env.api, calls };
}
const at = (url) => new URL(url);

test("hosted HTTPS chooses the web engine", () => {
  const { api } = page();
  assert.deepEqual({ ...api.engineChoice(at(hosted)) }, { engine: "wasm" });
  assert.deepEqual({ ...api.engineChoice(at("https://example.com/x/index.html?theme=dark")) }, { engine: "wasm" });
});

for (const url of [
  "ua-content://com.cp.anywhere/index.html?port=4718&target=app",
  hosted + "?port=4718",
  hosted + "?engine=mock",
  "http://localhost:8897/index.html",
  "https://localhost:8897/index.html",
  "http://127.0.0.1:8820/index.html",
  "https://machine.local/index.html",
  "http://example.com/index.html",
])
  test("leaves " + url + " to Luna.connect", () => {
    assert.equal(page().api.engineChoice(at(url)), null);
  });

test("an ejected page keeps its own engine tags", () => {
  assert.equal(page().api.engineChoice(at(hosted), { hasEngineMeta: true }), null);
});

test("takes the host's latest engine 1, and falls back to the tested one", async () => {
  const { api } = page();
  assert.equal(await api.latestEngineUrl(async () => ({ schema: 1, latest: { 1: "1_0_0_18" } })), "/apps/luna/wasm/1_0_0_18/");
  for (const reply of [
    async () => { throw new Error("403"); },
    async () => ({ latest: { 2: "2_0_0_1" } }),
    async () => ({ latest: { 1: "../../evil" } }),
    async () => null,
  ])
    assert.equal(await api.latestEngineUrl(reply), "/apps/luna/wasm/1_0_0_17/");
});

test("hosted connect fetches latest.json and boots that engine", async () => {
  const { api, calls } = page(hosted, { latest: { latest: { 1: "1_0_0_18" } } });
  const luna = await api.connectEngine();
  assert.equal(luna.engine, "wasm");
  assert.equal(calls[0], "/apps/luna/wasm/latest.json");
  assert.deepEqual({ ...calls[1] }, { engine: "wasm", engineUrl: "/apps/luna/wasm/1_0_0_18/" });
});

test("hosted connect still boots the web engine when latest.json fails", async () => {
  const { api, calls } = page(hosted, { latest: new Error("offline") });
  await api.connectEngine();
  assert.deepEqual({ ...calls[1] }, { engine: "wasm", engineUrl: "/apps/luna/wasm/1_0_0_17/" });
});

test("inside LUNA connect is the plain call", async () => {
  const { api, calls } = page("ua-content://com.cp.anywhere/index.html?port=4718");
  await api.connectEngine();
  assert.deepEqual(calls, [undefined]);
});
