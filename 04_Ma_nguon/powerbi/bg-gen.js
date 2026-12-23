// Draws one 1280x720 background per report page (sidebar, cards, icons, headings) as HTML,
// then renders each to PNG at 2x with headless Chrome.  node bg-gen.js <outdir>
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
require('./report-gen.js');
const out = path.resolve(process.argv[2] || 'bg');
fs.mkdirSync(out, { recursive: true });
const { SB, L, nav, pages } = KVR.layout();

const ICON = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  box: '<path d="M12 2.8 20.2 7.4v9.2L12 21.2 3.8 16.6V7.4Z"/><path d="M3.8 7.4 12 12l8.2-4.6M12 12v9.2"/>',
  download: '<path d="M12 3v11m0 0-4.5-4.5M12 14l4.5-4.5"/><path d="M4 14.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4.5"/>',
  upload: '<path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M4 14.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4.5"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.6 17.1a1.6 1.6 0 0 0 2.3 2.3l5.7-5.7a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.3-.5-.5-2.3Z"/>',
  bars: '<path d="M4 20.5h16.5M6.5 17V11M10.5 17V6.5M14.5 17v-8M18.5 17V4"/>',
  clock: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 4.5v3.8h3.8M12 7.5V12l3 2"/>',
  chart: '<path d="M3.5 3.5v17h17"/><path d="M7.5 17v-5M11.5 17V8M15.5 17v-7M19.5 17V6"/>',
  waterfall: '<path d="M3.5 20.5h17"/><rect x="4" y="8" width="3.2" height="12.5" rx=".6"/><rect x="8.6" y="5" width="3.2" height="3" rx=".6"/><rect x="13.2" y="5" width="3.2" height="6" rx=".6"/><rect x="17.8" y="11" width="3.2" height="9.5" rx=".6"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.1"/><circle cx="4.5" cy="12" r="1.1"/><circle cx="4.5" cy="18" r="1.1"/>',
  layers: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M12 3.5v17M12 11h8.5M3.5 14H12"/>',
  warehouse: '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8M7 17h10"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.7 6.7a1.4 1.4 0 0 1-2 0Z"/><circle cx="8" cy="8" r="1.4"/>',
  factory: '<path d="M3 21V11l5 3V11l5 3V7l8 4v10Z"/><path d="M7 18h2M12 18h2M17 18h2"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  building: '<path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19"/><path d="M8 8h3M8 12h3M8 16h3"/>',
  flame: '<path d="M12 21c4 0 6.5-2.6 6.5-6.2 0-3.4-2.3-5.6-3.9-7.8-.4 2-1.4 3.2-2.6 3.7.3-3.2-1-6-3.4-7.7.2 3-1.9 4.9-3.2 6.9C4.4 11.6 5 13.4 5 14.8 5 18.4 8 21 12 21Z"/>',
  alert: '<path d="M12 3.5 2.8 19.5h18.4Z"/><path d="M12 10v4.5M12 17.2h.01"/>',
  coins: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V6"/><path d="M5 12v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  pie: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12Z"/><path d="M14.5 2.8v6.7h6.7a6.7 6.7 0 0 0-6.7-6.7Z"/>',
  swap: '<path d="M7 4v16M7 4 3.5 7.5M7 4l3.5 3.5M17 20V4M17 20l-3.5-3.5M17 20l3.5-3.5"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10.5h14V9M10 13h4"/>',
  percent: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M19 5 5 19"/>',
  scatter: '<path d="M3.5 3.5v17h17"/><circle cx="8.5" cy="14.5" r="1.4"/><circle cx="12.5" cy="9.5" r="1.4"/><circle cx="16.5" cy="12.5" r="1.4"/><circle cx="18" cy="6.5" r="1.4"/>',
};
const ART = '<path d="M20 98 98 58l100 46-78 42Z"/><path d="M20 98v38l100 46v-38M198 104v38l-78 42"/><path d="M20 98 60 58l38 0M60 58l100 46"/><path d="M32 92l66-34M44 86l66-34M56 80l66-34M68 74l66-34" opacity=".7"/><path d="M36 108v30l26 12v-30Z"/><path d="M36 116l26 12M36 124l26 12M36 132l26 12" opacity=".7"/><path d="M70 124v26l24 11v-26Z"/><path d="M136 150l18-9 14 7-18 9Z"/><path d="M136 150v12l14 7v-12M168 148v12l-18 9"/><path d="M150 136l14-7 12 6-14 7Z"/><path d="M150 136v10l12 6M176 135v10l-14 7"/><path d="M0 160 60 130M10 168l70-36M110 170l90-46M140 170l80-41" opacity=".5"/>';

const svg = (name, size, stroke, sw = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ''}</svg>`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const box = (r, extra = '') => `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;${extra}`;

function html(P) {
  const navHtml = nav.map((n) => n.sec
    ? `<div class="sec" style="top:${n.y - 7}px">${n.sec}</div>`
    : `<div class="nav${n.id === P.id ? ' on' : ''}" style="top:${n.y - 17}px">${svg(n.icon, 18, n.id === P.id ? '#1F5AA6' : '#DCE8F8')}<span>${esc(n.t)}</span></div>`).join('');
  const band = P.kpis.length ? { x: P.kpis[0].x, y: P.kpis[0].y, w: P.kpis.reduce((s, k) => s + k.w, 0), h: P.kpis[0].h } : null;
  const kpis = P.kpis.map((k, i) => {
    if (k.hero) return `<div class="hero" style="${box(k)}"><div class="chip hchip">${svg(k.icon, 18, '#FFFFFF')}</div><div class="kl hl">${esc(k.label)}</div></div>`;
    return `${i > 1 ? `<div class="div" style="left:${k.x}px;top:${k.y + 16}px;height:${k.h - 32}px"></div>` : ''}<div class="chip" style="left:${k.x + 14}px;top:${k.y + 12}px;background:${k.chip[0]}">${svg(k.icon, 18, k.chip[1])}</div><div class="kl" style="left:${k.x + 52}px;top:${k.y + 18}px">${esc(k.label)}</div>`;
  }).join('');
  const cards = P.cards.map((c) => `<div class="card" style="${box(c)}"></div>
    <div class="chip" style="left:${c.x + 12}px;top:${c.y + 11}px;background:${c.chip[0]}">${svg(c.icon, 18, c.chip[1])}</div>
    <div class="ct" style="left:${c.x + 52}px;top:${c.y + 10}px;width:${c.w - 64}px">${esc(c.title)}</div>
    <div class="cs" style="left:${c.x + 52}px;top:${c.y + 30}px;width:${c.w - 64}px">${esc(c.sub)}</div>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1280px;height:720px;overflow:hidden;position:relative;font-family:"Segoe UI","Helvetica Neue",Arial,sans-serif;
    background:radial-gradient(1200px 500px at 100% 0,#E4EEFA 0,rgba(228,238,250,0) 60%),#EEF3F9}
  body>*{position:absolute}
  .side{left:0;top:0;width:${SB}px;height:720px;background:linear-gradient(170deg,#1D58A3 0%,#123E75 55%,#0B284E 100%);overflow:hidden}
  .side>*{position:absolute}
  .brand{left:20px;top:22px;display:flex;align-items:center;gap:10px;color:#fff}
  .brand b{display:block;font-size:17px;font-weight:700;letter-spacing:.2px}.brand small{display:block;font-size:9px;letter-spacing:1.4px;opacity:.8;margin-top:2px}
  .sec{left:22px;font-size:9.5px;font-weight:700;letter-spacing:1.3px;color:#9FC0EA}
  .nav{left:12px;width:${SB - 24}px;height:34px;border-radius:9px;display:flex;align-items:center;gap:11px;padding-left:12px;color:#E6EFFB;font-size:13px}
  .nav.on{background:#fff;color:#1F5AA6;font-weight:700;box-shadow:0 4px 12px rgba(4,20,45,.25)}
  .art{left:-6px;bottom:40px;opacity:.22}
  .foot{left:22px;bottom:16px;font-size:10px;color:#B9D1F0}
  .glow{right:-60px;top:-60px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.06)}
  .h1{left:${L.m}px;top:14px;display:flex;align-items:center;gap:12px}
  .h1 .chip{position:static;width:40px;height:40px;border-radius:11px;background:linear-gradient(135deg,#2E6FC2,#123E75);box-shadow:0 4px 10px rgba(18,62,117,.25)}
  .h1 b{display:block;font-size:24px;font-weight:700;color:#123E75;line-height:1.05}.h1 small{display:block;font-size:11.5px;color:#6B7785;margin-top:4px}
  .card,.band{background:#fff;border-radius:14px;box-shadow:0 1px 2px rgba(16,42,80,.06),0 6px 18px rgba(16,42,80,.07);border:1px solid #E1E9F3}
  .hero{border-radius:14px;background:linear-gradient(135deg,#2F74CC 0%,#1F5AA6 45%,#123E75 100%);box-shadow:0 8px 18px rgba(18,62,117,.28);overflow:hidden}
  .hero:after{content:"";position:absolute;right:-30px;bottom:-50px;width:140px;height:140px;border-radius:50%;background:rgba(255,255,255,.08)}
  .hero>*{position:absolute}
  .chip{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center}
  .hchip{left:14px;top:12px;background:rgba(255,255,255,.18)}
  .kl{font-size:12px;font-weight:700;color:#3A4656}.hl{left:52px;top:18px;color:#fff}
  .div{width:1px;background:#E3EAF3}
  .ct{font-size:13.5px;font-weight:700;color:#1F2A37;white-space:nowrap}
  .cs{font-size:10.5px;color:#7A8594;white-space:nowrap}
  .slot{border-radius:10px;background:#fff;border:1px solid #D7E3F2;box-shadow:0 2px 6px rgba(16,42,80,.06)}
  </style>
  <div class="side"><div class="glow"></div>
    <div class="brand"><svg width="34" height="34" viewBox="0 0 48 48"><path d="M24 4 42 14v20L24 44 6 34V14Z" fill="#fff"/><path d="M6 14l18 10 18-10M24 24v20" fill="none" stroke="#1F5AA6" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 9l18 10v7" fill="none" stroke="#1F5AA6" stroke-width="2.4" stroke-linejoin="round"/></svg><div><b>Kho vật tư</b><small>BÁO CÁO TUẦN</small></div></div>
    ${navHtml}
    <svg class="art" width="214" height="166" viewBox="0 0 220 170" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round">${ART}</svg>
    <div class="foot">Dữ liệu giả lập</div>
  </div>
  <div class="h1"><div class="chip">${svg(P.icon, 22, '#FFFFFF', 1.9)}</div><div><b>${esc(P.title)}</b><small>${esc(P.note)}</small></div></div>
  ${band ? `<div class="band" style="${box(band)}"></div>` : ''}
  ${kpis}${cards}</html>`;
}

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const prof = path.join(out, '.chrome');
for (const P of pages) {
  const f = path.join(out, P.id + '.html');
  fs.writeFileSync(f, html(P));
  if (process.argv.includes('--html')) continue;
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--user-data-dir=' + prof,
    '--force-device-scale-factor=2', '--window-size=1280,720', '--screenshot=' + path.join(out, P.image), 'file://' + f], { stdio: 'ignore', timeout: 60000 });
  console.log(P.image, fs.statSync(path.join(out, P.image)).size);
}
