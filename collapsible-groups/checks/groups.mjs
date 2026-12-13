// Drives the built Homer dashboard in headless Chrome with a fixed test config (served as
// /assets/config.yml by this script; nothing is written into the app) and clicks group titles
// the way a person does.
//
//   node groups.mjs collapse    clicking a group's title hides that group's services and only
//                               those; clicking again shows them; the state is kept after a
//                               reload; a group with `collapsed: true` starts collapsed; search
//                               still finds services of a collapsed group. Columns and list
//                               layouts.                                                (proof)
//   node groups.mjs unchanged   with no clicks and no `collapsed` key, the page (text, visible
//                               services, the boxes of every group title, service and group)
//                               equals stock v26.12.1 (checks/stock-baseline.json) in both
//                               layouts x three themes x light/dark, and in search results (guard)
//   node groups.mjs record      writes checks/stock-baseline.json from the current build
//
// Needs the app built into $MODJOLT_BUILD/app and Google Chrome or Chromium (CHROME= to override).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["collapse", "unchanged", "record"].includes(mode)) {
  console.error("usage: node groups.mjs collapse|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error(`no built app at ${ROOT} (run the build first)`);
  process.exit(2);
}
const CHECKS = process.env.MODJOLT_CHECKS || process.env.APEX_CHECKS || path.dirname(new URL(import.meta.url).pathname);
const BASELINE = path.join(CHECKS, "stock-baseline.json");

const findChrome = () => {
  const found = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean).find((c) => fs.existsSync(c));
  if (!found) {
    console.error("no Chrome/Chromium found; set CHROME");
    process.exit(2);
  }
  return found;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  cleanup();
  process.exit(1);
};

// ---- the test dashboard ------------------------------------------------------------------
const GROUPS = [
  { name: "Media", icon: "fas fa-film", items: ["Plex", "Jellyfin", "Sonarr"] },
  { name: "Network", icon: "fas fa-network-wired", items: ["Router", "Pi-hole"] },
  { name: "Tools", logo: "assets/tools/sample.png", items: ["Gitea", "Drone", "Wiki", "Notes"] },
  { name: "Admin", icon: "fas fa-lock", items: ["Backups", "Logs"] },
  { name: null, items: ["Status page"] },
];
const configYaml = ({ layout = "columns", theme = "default", color = "light", adminCollapsed = false } = {}) => {
  const lines = [
    `title: "Test dashboard"`,
    `subtitle: "Homer"`,
    `columns: 3`,
    `connectivityCheck: false`,
    `theme: ${theme}`,
    `defaults:`,
    `  layout: ${layout}`,
    `  colorTheme: ${color}`,
    `services:`,
  ];
  for (const g of GROUPS) {
    let first = true;
    const head = () => (first ? ((first = false), "  - ") : "    ");
    if (g.name) lines.push(`${head()}name: "${g.name}"`);
    if (g.icon) lines.push(`${head()}icon: "${g.icon}"`);
    if (g.logo) lines.push(`${head()}logo: "${g.logo}"`);
    if (adminCollapsed && g.name === "Admin") lines.push(`${head()}collapsed: true`);
    lines.push(`${head()}items:`);
    for (const it of g.items) {
      lines.push(`      - name: "${it}"`, `        subtitle: "${it} service"`, `        tag: "app"`, `        url: "#${it.replace(/\W/g, "")}"`);
    }
  }
  return lines.join("\n") + "\n";
};
let currentConfig = configYaml();

// ---- a tiny static server for the build ----------------------------------------------------
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff",
  ".ttf": "font/ttf", ".ico": "image/x-icon", ".yml": "text/yaml", ".webmanifest": "application/manifest+json",
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/__blank") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end("<!doctype html><title>blank</title>");
  }
  if (p === "/assets/config.yml") {
    res.writeHead(200, { "content-type": "text/yaml", "cache-control": "no-store" });
    return res.end(currentConfig);
  }
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- headless Chrome over the DevTools protocol --------------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "homer-chrome-"));
const chrome = spawn(
  findChrome(),
  [
    // --no-sandbox: the check already runs inside the operating-system sandbox, and Chrome
    // cannot start its own sandbox nested inside that one
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter",
    "--disable-breakpad", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--disable-background-networking", "--disable-sync",
    "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1280,900",
    `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 500_000);
chrome.on("exit", (code, sig) => {
  if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`);
});

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");

const connect = async (url) => {
  const ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let nextId = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    }
  };
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`no answer from Chrome to ${method}`)); }, 20_000);
      pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
};
const send = await connect(page.webSocketDebuggerUrl);
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 30_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(150);
  }
  fail(`waited ${ms / 1000}s for ${what}`);
};
const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await sleep(80);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(400);
};
const key = async (k, code, keyCode) => {
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: keyCode });
  if (k.length === 1) await send("Input.dispatchKeyEvent", { type: "char", key: k, text: k });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode });
  await sleep(300);
};

await send("Page.enable");
await send("Runtime.enable");
// Homer is a PWA: its service worker would answer later page loads from its cache
await send("Network.enable");
await send("Network.setBypassServiceWorker", { bypass: true });
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setFocusEmulationEnabled", { enabled: true });

// in-page helpers, found by visible text (group titles are h2 headings, services by name)
const HELPERS = `
  window.__t = (s) => (s || "").replace(/\\s+/g, " ").trim();
  window.__heading = (name) => [...document.querySelectorAll("h2")].find((h) => __t(h.textContent) === name);
  window.__service = (name) => {
    const p = [...document.querySelectorAll("#main-section p")].find((e) => __t(e.textContent) === name);
    return p ? p.closest(".card-wrapper")?.parentElement || p : null;
  };
  window.__shown = (el) => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0;
  window.__r = (el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 100) / 100); };
`;
await send("Page.addScriptToEvaluateOnNewDocument", { source: HELPERS });

const ready = async () => {
  await waitFor(`!!window.__heading && !!__heading("Media") && !!__service("Status page") && document.readyState === "complete"`, "the dashboard to show its groups");
  await evaluate(`document.fonts.ready.then(() => true)`);
  await evaluate(`Promise.all([...document.images].map((i) => i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; })))`);
  await sleep(700); // card transitions settle
};
const open = async (opts, { clear = true } = {}) => {
  currentConfig = configYaml(opts);
  if (clear) {
    await send("Page.navigate", { url: `${origin}/__blank` });
    await waitFor(`location.pathname === "/__blank" && document.readyState === "complete"`, "the blank page");
    await evaluate(`localStorage.clear(); sessionStorage.clear(); true`);
  }
  await send("Page.navigate", { url: `${origin}/` });
  await ready();
};
const reload = async () => {
  await send("Page.reload", { ignoreCache: true });
  await sleep(300);
  await ready();
};
const clickHeading = async (name) => {
  const box = await evaluate(`(() => { const h = __heading(${JSON.stringify(name)}); if (!h) return null;
    h.scrollIntoView({ block: "center" }); const r = h.getBoundingClientRect();
    return { x: r.x + Math.min(40, r.width / 2), y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`no group title "${name}" on the page`);
  await click(box.x, box.y);
  await sleep(300);
};
const shownMap = () => evaluate(`(${JSON.stringify(GROUPS)}).map((g) => [g.name, g.items.map((i) => __shown(__service(i)))])`);
const expectShown = async (want, when) => {
  const got = await shownMap();
  for (const [name, items] of got) {
    const exp = want[name ?? "(no name)"] ?? true;
    const groupItems = GROUPS.find((g) => g.name === name).items;
    items.forEach((s, i) => {
      if (s !== exp) fail(`${when}: service "${groupItems[i]}" of group "${name ?? "(no name)"}" is ${s ? "displayed" : "not displayed"}, expected ${exp ? "displayed" : "hidden"}`);
    });
  }
  // a hidden service's name must not be in the page text either
  const text = await evaluate(`__t(document.querySelector("#main-section").innerText)`);
  for (const g of GROUPS) {
    const exp = want[g.name ?? "(no name)"] ?? true;
    for (const i of g.items) if (!exp && text.includes(`${i} service`)) fail(`${when}: "${i} service" is still in the page text`);
  }
  // group titles always stay on the page
  for (const g of GROUPS) if (g.name && !(await evaluate(`__shown(__heading(${JSON.stringify(g.name)}))`))) fail(`${when}: the title of group "${g.name}" is not displayed`);
};

// ---- measure the page the way the guard compares it ----------------------------------------
const measure = () => evaluate(`(() => {
  const main = document.querySelector("#main-section");
  const groups = ${JSON.stringify(GROUPS)}.map((g) => {
    const h = g.name ? __heading(g.name) : null;
    const items = g.items.map((i) => __service(i));
    const boxes = [h, ...items].filter(__shown).map((e) => e.getBoundingClientRect());
    const box = boxes.length ? [Math.min(...boxes.map((b) => b.left)), Math.min(...boxes.map((b) => b.top)),
      Math.max(...boxes.map((b) => b.right)), Math.max(...boxes.map((b) => b.bottom))].map((v) => Math.round(v * 100) / 100) : null;
    const container = h && h.parentElement && h.parentElement.classList.contains("column") ? __r(h.parentElement) : null;
    return { name: g.name, title: h ? __r(h) : null, services: items.map((e) => (e && __shown(e) ? __r(e) : null)), box, container };
  });
  return {
    app: document.querySelector("#app").className,
    text: __t(main.innerText),
    services: [...main.querySelectorAll(".card")].filter(__shown).length,
    headings: [...main.querySelectorAll("h2")].filter(__shown).map((h) => __t(h.textContent)),
    groups,
    main: __r(main),
    page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
  };
})()`);
const MODES = [];
for (const layout of ["columns", "list"])
  for (const theme of ["default", "walkxcode", "neon"])
    for (const color of ["light", "dark"]) MODES.push({ layout, theme, color });

const searchMeasure = async () => {
  await evaluate(`document.querySelector("input[type=search]").focus(); true`);
  for (const ch of "o") await key(ch, `Key${ch.toUpperCase()}`, ch.toUpperCase().charCodeAt(0));
  await waitFor(`!!__heading("o")`, "the search results");
  await sleep(500);
  const m = await measure();
  await key("Escape", "Escape", 27);
  return m;
};

const recordAll = async () => {
  const out = {};
  for (const m of MODES) {
    await open(m);
    out[`${m.layout}/${m.theme}/${m.color}`] = await measure();
    if (m.theme === "default" && m.color === "light") out[`${m.layout}/search "o"`] = await searchMeasure();
  }
  return out;
};

if (mode === "record") {
  const data = await recordAll();
  fs.writeFileSync(BASELINE, JSON.stringify(data, null, 1) + "\n");
  console.log(`recorded ${Object.keys(data).length} page states into ${BASELINE}`);
  cleanup();
  process.exit(0);
}

if (mode === "unchanged") {
  if (!fs.existsSync(BASELINE)) fail(`no baseline at ${BASELINE}`);
  const want = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
  const got = await recordAll();
  const diff = (a, b, p = "") => {
    if (JSON.stringify(a) === JSON.stringify(b)) return null;
    if (a && b && typeof a === "object" && typeof b === "object") {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const d = diff(a[k], b[k], `${p}.${k}`);
        if (d) return d;
      }
    }
    return `${p}: stock ${JSON.stringify(a)?.slice(0, 200)}, now ${JSON.stringify(b)?.slice(0, 200)}`;
  };
  for (const k of Object.keys(want)) {
    const d = diff(want[k], got[k]);
    if (d) fail(`page differs from stock v26.12.1 in ${k}: ${d}`);
  }
  if (Object.keys(got).length !== Object.keys(want).length) fail("a different set of page states than the baseline");
  console.log(`OK: with no clicks and no \`collapsed\` key, ${Object.keys(want).length} page states (columns and list layouts x default, walkxcode, neon themes x light, dark; search results) equal stock v26.12.1: text, services, boxes of every group title, service and group`);
  cleanup();
  process.exit(0);
}

// ---- proof: collapse --------------------------------------------------------------------------
for (const layout of ["columns", "list"]) {
  const L = `${layout} layout`;
  await open({ layout, adminCollapsed: true });
  await expectShown({ Admin: false }, `${L}, first visit, Admin has \`collapsed: true\``);

  await clickHeading("Network");
  await expectShown({ Network: false, Admin: false }, `${L}, after clicking the "Network" title`);
  await clickHeading("Network");
  await expectShown({ Admin: false }, `${L}, after clicking the "Network" title again`);
  await clickHeading("Network");
  await expectShown({ Network: false, Admin: false }, `${L}, after a third click on "Network"`);
  await reload();
  await expectShown({ Network: false, Admin: false }, `${L}, after a reload (Network collapsed by a click)`);

  await clickHeading("Admin");
  await expectShown({ Network: false }, `${L}, after clicking the collapsed-by-config "Admin" title`);
  await reload();
  await expectShown({ Network: false }, `${L}, after a reload (Admin opened by a click)`);

  // keyboard: Enter on the focused title toggles it too
  await evaluate(`__heading("Media").focus(); true`);
  await key("Enter", "Enter", 13);
  await expectShown({ Media: false, Network: false }, `${L}, after Enter on the focused "Media" title`);
  await key("Enter", "Enter", 13);
  await expectShown({ Network: false }, `${L}, after Enter again on "Media"`);

  // search still finds services of a collapsed group
  await clickHeading("Admin");
  await expectShown({ Network: false, Admin: false }, `${L}, Admin collapsed again`);
  await evaluate(`document.querySelector("input[type=search]").focus(); true`);
  for (const ch of "back") await key(ch, `Key${ch.toUpperCase()}`, ch.toUpperCase().charCodeAt(0));
  await waitFor(`__shown(__service("Backups"))`, `${L}: search "back" to show "Backups" of the collapsed Admin group`, 5000);
  await key("Escape", "Escape", 27);
  await waitFor(`!!__heading("Admin")`, "the groups after closing the search");
  await sleep(500);
  await expectShown({ Network: false, Admin: false }, `${L}, after closing the search`);
  console.log(`ok: ${L}`);
}

// the state of one layout is the state of the other (same group, same page)
await open({ layout: "columns" });
await clickHeading("Tools");
await expectShown({ Tools: false }, "columns layout, Tools collapsed");
await open({ layout: "list" }, { clear: false });
await expectShown({ Tools: false }, "list layout after collapsing Tools in the columns layout");

console.log("OK: clicking a group title (or Enter on it) collapses only that group and clicking again expands it, in the columns and list layouts; the state is kept after a reload; `collapsed: true` starts a group collapsed until it is opened; search still finds services of a collapsed group");
cleanup();
process.exit(0);
