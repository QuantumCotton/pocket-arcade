// STACKER acceptance test: headless Chrome + EmulatorJS (snes9x), real GL-frame grabs + live SNES RAM tracing.
// Keyboard via EmulatorJS defaults: arrows = D-pad, Enter = Start, 'z' = SNES A (rotate), 'x' = SNES B (hard drop).
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { md5 } from "./pnglib.mjs";

const URL0 = process.argv[2] || "http://127.0.0.1:8799/test/test_nothreads.html";
const OUT = process.argv[3] || "C:/Users/rigagent/.hermes/games/rom-lab/out/screenshots";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9393;
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) { const p = path.join(OUT, f); if (fs.statSync(p).isFile()) fs.unlinkSync(p); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "stacker-acc-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, "--window-size=800,780", "--no-first-run",
  "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find((t) => t.type === "page"); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(500); } throw new Error("no target"); }
const ws = new WebSocket(await getWs()); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let nextId = 1; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
const send = (method, params = {}) => new Promise((res, rej) => { const id = nextId++; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const frames = () => evaluate("(() => EJS_emulator.gameManager.Module._get_current_frame_count())()");
const SYM = { state: 0x28b4, frame: 0x28b7, cur_id: 0x28b9, cur_rot: 0x28ba, cur_x: 0x28bb, cur_y: 0x28bc, next_id: 0x28bd, score: 0x28c6, lines: 0x28ca, level: 0x28cc, grav_speed: 0x28ce, lock_timer: 0x28d2, grounded: 0x28d4, flash_timer: 0x28d7, n_clear: 0x28d8, clear_rows: 0x28d9, pad: 0x28dd, pdown: 0x28df };
let BASE = -1;
const rd = (off, n) => evaluate(`(() => { const H = EJS_emulator.gameManager.Module.HEAPU8; let s = 0; for (let i = 0; i < ${n}; i++) s += H[${BASE} + ${off} + i] * Math.pow(256, i); return s; })()`);
const boardArr = () => evaluate(`(() => { const H = EJS_emulator.gameManager.Module.HEAPU8; const b = []; for (let y = 0; y < 18; y++) { const r = []; for (let x = 0; x < 10; x++) r.push(H[${BASE} + 0x2800 + y*10 + x]); b.push(r); } return b; })()`);
const log = [];
const say = (m) => { log.push(m); console.log(m); };
const row = async () => `emu=${await frames()} frame=${await rd(SYM.frame, 2)} state=${await rd(SYM.state, 1)} piece=${await rd(SYM.cur_id, 1)} rot=${await rd(SYM.cur_rot, 1)} x=${await rd(SYM.cur_x, 1)} y=${await rd(SYM.cur_y, 1)} next=${await rd(SYM.next_id, 1)} score=${await rd(SYM.score, 4)} lines=${await rd(SYM.lines, 2)} level=${await rd(SYM.level, 2)} grav=${await rd(SYM.grav_speed, 2)} flash=${await rd(SYM.flash_timer, 1)} nclear=${await rd(SYM.n_clear, 1)} pad=0x${(await rd(SYM.pad, 2)).toString(16)}`;
async function key(name, code, vk, hold = 90, after = 220) {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(hold);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(after);
}
const A = () => key("z", "KeyZ", 90);           // SNES A: rotate
const B = () => key("x", "KeyX", 88);           // SNES B: hard drop
const LEFT = () => key("ArrowLeft", "ArrowLeft", 37, 70, 150);
const RIGHT = () => key("ArrowRight", "ArrowRight", 39, 70, 150);
const START = () => key("Enter", "Enter", 13, 120, 600);

// ---- piece geometry (same data as tools/gen_tiles.py) ----
const BASE_CELLS = [[[0,1],[1,1],[2,1],[3,1]], [[1,0],[2,0],[1,1],[2,1]], [[0,0],[1,0],[2,0],[1,1]], [[1,0],[2,0],[0,1],[1,1]], [[0,0],[1,0],[1,1],[2,1]], [[0,0],[0,1],[1,1],[2,1]], [[2,0],[0,1],[1,1],[2,1]]];
const ROT = BASE_CELLS.map((c, id) => { const size = id === 0 ? 4 : 3; const out = []; let cur = c.map(p => [...p]); for (let r = 0; r < 4; r++) { out.push(cur); cur = cur.map(([x, y]) => [size - 1 - y, x]); } return out; });
function fits(board, id, rot, px, py) { for (const [cx, cy] of ROT[id][rot]) { const nx = px + cx, ny = py + cy; if (nx < 0 || nx >= 10 || ny < 0 || ny >= 18) return false; if (board[ny][nx]) return false; } return true; }
function landY(board, id, rot, px) { let y = 0; while (fits(board, id, rot, px, y + 1)) y++; return fits(board, id, rot, px, 0) ? y : -1; }
function evaluatePlacement(board, id, rot, px) {
  const y = landY(board, id, rot, px); if (y < 0) return null;
  const b = board.map(r => r.slice());
  for (const [cx, cy] of ROT[id][rot]) b[y + cy][px + cx] = id + 1;
  let cleared = 0; for (let r = 0; r < 18; r++) if (b[r].every(v => v)) cleared++;
  const nb = b.filter(r => !r.every(v => v)); while (nb.length < 18) nb.unshift(Array(10).fill(0));
  let holes = 0, agg = 0, maxH = 0;
  for (let x = 0; x < 10; x++) { let h = 0; while (h < 18 && nb[h][x] === 0) h++; const height = 18 - h; agg += height; maxH = Math.max(maxH, height); for (let yy = h; yy < 18; yy++) if (nb[yy][x] === 0) holes++; }
  return { y, cleared, score: cleared * 1000 - holes * 20 - agg - maxH * 2 };
}
function bestPlacement(board, id) {
  let best = null;
  for (let rot = 0; rot < 4; rot++) for (let x = -2; x < 10; x++) { const e = evaluatePlacement(board, id, rot, x); if (e && (!best || e.score > best.score)) best = { rot, x, ...e }; }
  return best;
}

let grabSeq = 0;
async function grab(name) {
  // Force the compositor to emit a fresh frame (headless Chrome otherwise reuses a stale WebGL frame), then capture the page.
  let b = null, prev = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    await evaluate("window.__nudge = (window.__nudge || 0) + 1; document.body.style.background = (window.__nudge & 1) ? '#111111' : '#101010'; document.querySelector('canvas.ejs_canvas').style.marginLeft = (window.__nudge & 1) ? '0px' : '1px'; 1");
    await send("Emulation.setDeviceMetricsOverride", { width: 801, height: 781, deviceScaleFactor: 1, mobile: false }); await sleep(150);
    await send("Emulation.setDeviceMetricsOverride", { width: 800, height: 780, deviceScaleFactor: 1, mobile: false }); await sleep(250);
    const r = await send("Page.captureScreenshot", { format: "png" });
    b = Buffer.from(r.data, "base64");
    const h = md5(b);
    if (prev !== null && h !== prev) break;   // got a frame that differs from the previous attempt -> compositor is live
    prev = h;
  }
  fs.writeFileSync(path.join(OUT, name), b);
  return { md5: md5(b), width: 800, height: 780, size: b.length };
}
async function snap(name) { const g = await grab(name); say(`${name} md5=${g.md5} ${g.width}x${g.height} | ${await row()}`); }
async function placePiece() {
  const id = await rd(SYM.cur_id, 1); const board = await boardArr();
  const best = bestPlacement(board, id); if (!best) return;
  for (let i = 0; i < 8; i++) { const r = await rd(SYM.cur_rot, 1); if (r === best.rot) break; await A(); }
  for (let i = 0; i < 12; i++) { const cx = await rd(SYM.cur_x, 1); if (cx === best.x) break; if (cx > best.x) await LEFT(); else await RIGHT(); }
  await B();
  return best;
}
async function waitState(pred, ms = 6000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(60); } return false; }

try {
  await send("Page.enable"); await send("Page.navigate", { url: URL0 + "?r=" + Date.now() });
  for (let i = 0; i < 90; i++) { await sleep(1000); if (await evaluate("(() => { try { return (typeof EJS_emulator === 'object' && !!EJS_emulator.gameManager && !!EJS_emulator.gameManager.Module.HEAPU8) ? 1 : 0; } catch (e) { return 0; } })()").catch(() => 0)) break; }
  await sleep(2500);
  if (await frames() <= 10) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 384, y: 300 });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 384, y: 300, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 384, y: 300, button: "left", clickCount: 1 });
    await sleep(1500);
  }
  say(`core running: emu_frames=${await frames()} visibility=${await evaluate("document.visibilityState")}`);
  await evaluate("window.__snap = () => { window.__s1 = EJS_emulator.gameManager.Module.HEAPU8.slice(); }");
  const fa = await frames(); await evaluate("window.__snap()"); await sleep(1000); const fb = await frames();
  BASE = await evaluate(`(() => { const H = EJS_emulator.gameManager.Module.HEAPU8, S = window.__s1; const dt = ${fb - fa};
    for (let i = 0; i < H.length - 1; i++) { if (H[i] === S[i] && H[i+1] === S[i+1]) continue; const d = (H[i] + H[i+1]*256) - (S[i] + S[i+1]*256); if (d >= dt - 5 && d <= dt + 5) { const b = i - ${SYM.frame}; const m = b + 0x2000 + 27*32*2; if (H[m] === 2 && H[m+1] === 4 && H[m+2] === 2 && H[m+3] === 8) return b; } } return -1; })()`);
  say(`SNES WRAM located inside the running emulator: ${BASE >= 0}`);
  // keep the page continuously "dirty" so headless Chrome's compositor keeps emitting frames for the WebGL canvas
  await evaluate("(() => { let t = 0; window.__tick = setInterval(() => { t++; document.body.style.background = (t & 1) ? '#111111' : '#101010'; }, 30); return 1; })()");
  await evaluate("document.querySelector('canvas.ejs_canvas').focus(); 1");

  await snap("01_title.png");
  await START();
  await snap("02_play_start.png");
  await LEFT();                      await snap("03_after_left.png");
  await RIGHT(); await RIGHT();      await snap("04_after_right_x2.png");
  await A();                         await snap("05_after_rotate_A.png");
  await key("ArrowDown", "ArrowDown", 40, 500, 350); await snap("06_after_softdrop_down.png");
  await B();                         await snap("07_after_harddrop_B.png");
  // pause / resume
  await START(); await snap("07b_pause.png"); say(`pause -> state=${await rd(SYM.state, 1)}`);
  await sleep(700); await snap("07c_pause_blink.png");
  await START(); await snap("07d_unpaused.png"); say(`resume -> state=${await rd(SYM.state, 1)}`);

  // Play with a simple placement bot until the first line clear (proves flash + clear + scoring).
  let cleared = false;
  for (let i = 0; i < 12 && !cleared; i++) {
    await waitState(async () => (await rd(SYM.state, 1)) === 1, 8000);
    const best = await placePiece();
    say(`bot placed piece ${await rd(SYM.cur_id, 1)} -> rot ${best.rot} x ${best.x} (predicted clears ${best.cleared})`);
    if (await waitState(async () => (await rd(SYM.state, 1)) === 2, 700)) { await snap("08_line_clear_flash.png"); await waitState(async () => (await rd(SYM.state, 1)) !== 2, 3000); cleared = (await rd(SYM.lines, 2)) > 0; await snap("08b_after_line_clear.png"); }
  }
  say(`line clear demonstrated: ${cleared} | ${await row()}`);

  // 60 s soak without input: picture grabbed every 20 s, RAM traced (frame counter must keep advancing).
  const f0 = await frames();
  for (let i = 1; i <= 3; i++) { await sleep(20000); await snap(`09_soak_${20 * i}s.png`); }
  say(`60 s soak: emu_frames ${f0} -> ${await frames()}`);
  let st = await rd(SYM.state, 1);
  if (st === 3) { await START(); st = await rd(SYM.state, 1); }
  // drive to game over by stacking in the middle (hard drops, no steering)
  let drops = 0;
  while (drops < 80 && (await rd(SYM.state, 1)) !== 4) { const s = await rd(SYM.state, 1); if (s === 2) { await sleep(900); continue; } if (s === 3) { await START(); continue; } await B(); drops++; }
  say(`game over reached after ${drops} hard drops | ${await row()}`);
  await snap("12_gameover.png");
  await sleep(1300); await snap("12b_gameover_blink.png");
  // restart from game over
  await START(); await sleep(300);
  say(`restart: state=${await rd(SYM.state, 1)} score=${await rd(SYM.score, 4)} lines=${await rd(SYM.lines, 2)} level=${await rd(SYM.level, 2)}`);
  await snap("13_restarted.png");
  say("board after restart (18 rows):" + JSON.stringify(await boardArr()));
} catch (e) { say(`ERROR: ${e.stack || e}`); } finally {
  fs.writeFileSync(path.join(OUT, "run_log.txt"), log.join("\n"));
  ws.close(); chrome.kill(); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(0);
}
