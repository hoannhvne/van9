{
// Nghe đọc bài: dùng giọng đọc tiếng Việt có sẵn trên máy (Web Speech API).
const synth = window.speechSynthesis;
const app = document.getElementById('app');
const KEY = 'van9.tts';
let cfg = {g: 'nu', v: '', r: 1};
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

// Tên giọng đã biết là giọng miền Bắc và giới tính của nó
const KNOWN = [
  [/hoaimy|hoài my/i, 'nu', 'Hoài My (nữ, miền Bắc)'],
  [/namminh|nam minh/i, 'nam', 'Nam Minh (nam, miền Bắc)'],
  [/microsoft an\b/i, 'nam', 'An (nam, miền Bắc)'],
  [/linh/i, 'nu', 'Linh (nữ, miền Bắc)'],
  [/google/i, 'nu', 'Google Tiếng Việt (nữ)']
];
const info = v => { for (const [re, g, label] of KNOWN) if (re.test(v.name)) return {g, label}; return {g: '', label: v.name}; };
let voices = [];
const loadVoices = () => {
  if (!synth) return;
  voices = synth.getVoices().filter(v => /^vi/i.test(v.lang) || /vietnam|tiếng việt/i.test(v.name));
  // giọng tự nhiên (Natural/Online) lên trước
  voices.sort((a, b) => (/natural|online/i.test(b.name) - /natural|online/i.test(a.name)));
  document.querySelectorAll('.reader').forEach(fill);
};
if (synth) { loadVoices(); synth.addEventListener && synth.addEventListener('voiceschanged', loadVoices); }

const pick = () => {
  if (!voices.length) return null;
  if (cfg.v) { const v = voices.find(x => x.voiceURI === cfg.v); if (v) return v; }
  return voices.find(v => info(v).g === cfg.g) || voices[0];
};

function fill(bar) {
  const sel = bar.querySelector('#tts-voice'); const note = bar.querySelector('.tts-note');
  if (!synth) { bar.querySelector('.tts-ctl').hidden = true; note.textContent = 'Trình duyệt này không có chức năng đọc. Hãy mở bằng Chrome, Edge hoặc Safari bản mới.'; return; }
  const none = !voices.length;
  ['#tts-play', '#tts-nu', '#tts-nam'].forEach(q => bar.querySelector(q).disabled = none);
  if (none) { if (playing) stop(); sel.innerHTML = '<option>Chưa có giọng tiếng Việt</option>'; sel.disabled = true;
    note.textContent = /Windows/.test(navigator.userAgent) && !/Edg\//.test(navigator.userAgent)
      ? 'Máy này chưa có giọng đọc tiếng Việt cho Chrome. Cách nhanh nhất: mở file này bằng Microsoft Edge (có giọng nữ Hoài My và nam Nam Minh miền Bắc). Hoặc thêm giọng tiếng Việt cho Windows: Cài đặt › Thời gian và ngôn ngữ › Giọng nói › Thêm giọng nói › Tiếng Việt, rồi tắt hẳn Chrome và mở lại (Windows chỉ có giọng nam An).'
      : 'Máy này chưa cài giọng đọc tiếng Việt. Trên máy tính, mở trang bằng Microsoft Edge để có giọng Hoài My (nữ) và Nam Minh (nam) miền Bắc. Trên điện thoại Android, cài dữ liệu giọng tiếng Việt trong Cài đặt › Chuyển văn bản thành giọng nói.'; return; }
  sel.disabled = false;
  const cur = pick();
  sel.innerHTML = voices.map(v => `<option value="${v.voiceURI.replace(/"/g, '&quot;')}" ${cur && v.voiceURI === cur.voiceURI ? 'selected' : ''}>${info(v).label.replace(/</g, '&lt;')}</option>`).join('');
  const hasNu = voices.some(v => info(v).g === 'nu'), hasNam = voices.some(v => info(v).g === 'nam');
  bar.querySelector('#tts-nu').disabled = !hasNu; bar.querySelector('#tts-nam').disabled = !hasNam;
  bar.querySelector('#tts-nu').classList.toggle('pri', cur && info(cur).g === 'nu');
  bar.querySelector('#tts-nam').classList.toggle('pri', cur && info(cur).g === 'nam');
  note.textContent = (!hasNu || !hasNam) ? `Máy này chỉ có giọng ${hasNu ? 'nữ' : hasNam ? 'nam' : 'chưa rõ giới tính'}. Mở bằng Microsoft Edge trên máy tính để có cả giọng nam và nữ miền Bắc.` : '';
}

// Lấy các khối chữ trong bài để đọc lần lượt
const SKIP = '.audio,.qz,.pick,.nextprev,.done,.reader,textarea,details:not([open]),.kick,.chk-list';
function blocks(root) {
  const all = [...root.querySelectorAll('h2,h3,p,li,tr,.poem,.box,.passage>b')].filter(e => !e.closest(SKIP));
  return all.filter(e => !all.some(o => o !== e && o.contains(e)));
}
const clean = t => t.replace(/\bNLVH\b/g, 'nghị luận văn học').replace(/\bNLXH\b/g, 'nghị luận xã hội').replace(/\bVD\b/g, 'ví dụ')
  .replace(/[→›]/g, ', ').replace(/–/g, ', ').replace(/\s+/g, ' ').trim();
const chunks = t => { const out = []; (t.match(/[^.!?…;:\n]+[.!?…;:]*/g) || [t]).forEach(s => { s = s.trim(); if (!s) return;
  while (s.length > 200) { let i = s.lastIndexOf(',', 200); if (i < 60) i = 200; out.push(s.slice(0, i + 1)); s = s.slice(i + 1).trim(); } if (s) out.push(s); }); return out; };

let queue = [], idx = 0, playing = false, curEl = null, gen = 0;
const mark = el => { if (curEl) curEl.classList.remove('tts-on'); curEl = el; if (el) { el.classList.add('tts-on'); el.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); } };
function speakNext() {
  if (!playing) return;
  if (idx >= queue.length) { stop(); return; }
  const {el, text} = queue[idx++];
  if (el !== curEl) mark(el);
  const u = new SpeechSynthesisUtterance(text); const v = pick();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'vi-VN';
  const my = gen; u.rate = cfg.r; u.onend = u.onerror = () => { if (my === gen) speakNext(); };
  synth.speak(u);
}
function start(fromEl) {
  const art = app.querySelector('.les'); if (!art || !synth || !voices.length) return;
  gen++; synth.cancel(); queue = [];
  let bl = blocks(art); if (fromEl) { const i = bl.indexOf(fromEl); if (i > 0) bl = bl.slice(i); }
  const txt = el => el.tagName === 'TR' ? [...el.cells].map(c => (c.innerText || c.textContent).trim()).filter(Boolean).join('. ') : (el.innerText || el.textContent);
  bl.filter(el => !el.closest('thead')).forEach(el => chunks(clean(txt(el))).forEach(text => queue.push({el, text})));
  idx = 0; playing = true; setBtns(); speakNext();
}
function restartChunk() { if (!playing) return; gen++; idx = Math.max(0, idx - 1); synth.cancel(); speakNext(); }
function stop() { playing = false; gen++; if (synth) synth.cancel(); mark(null); setBtns(); }
function setBtns() {
  const p = document.getElementById('tts-play'), s = document.getElementById('tts-pause');
  if (!p) return;
  p.textContent = playing ? 'Đọc lại từ đầu' : 'Nghe bài';
  s.hidden = !playing; s.textContent = synth && synth.paused ? 'Đọc tiếp' : 'Tạm dừng';
  document.getElementById('tts-stop').hidden = !playing;
}

const BAR = `<div class="reader box" role="group" aria-label="Nghe đọc bài">
  <div class="tts-ctl">
    <button id="tts-play" class="pri">Nghe bài</button>
    <button id="tts-pause" hidden>Tạm dừng</button>
    <button id="tts-stop" class="red" hidden>Dừng</button>
    <span class="tts-g"><button id="tts-nu">Giọng nữ</button><button id="tts-nam">Giọng nam</button></span>
    <label>Giọng <select id="tts-voice"></select></label>
    <label>Tốc độ <select id="tts-rate"><option value="0.8">Chậm</option><option value="1">Vừa</option><option value="1.2">Nhanh</option></select></label>
  </div>
  <p class="tts-note"></p>
  <p class="tts-hint">Mẹo: bấm vào một đoạn bất kỳ trong bài khi đang nghe để đọc từ đoạn đó.</p>
</div>`;
function ensureBar() {
  const art = app.querySelector('.les'); if (!art || art.querySelector('.reader')) return;
  if (!art.querySelector('h2')) return;
  art.querySelector('h2').insertAdjacentHTML('afterend', BAR);
  const bar = art.querySelector('.reader');
  bar.querySelector('#tts-rate').value = String(cfg.r);
  fill(bar); setBtns();
}
new MutationObserver(() => { if (playing && !app.contains(curEl)) stop(); ensureBar(); }).observe(app, {childList: true});
ensureBar();

app.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && b.id === 'tts-play') start();
  else if (b && b.id === 'tts-pause') { if (synth.paused) synth.resume(); else synth.pause(); setTimeout(setBtns, 50); }
  else if (b && b.id === 'tts-stop') stop();
  else if (b && (b.id === 'tts-nu' || b.id === 'tts-nam')) { cfg.g = b.id === 'tts-nu' ? 'nu' : 'nam'; cfg.v = ''; const v = voices.find(x => info(x).g === cfg.g); if (v) cfg.v = v.voiceURI; saveCfg(); fill(b.closest('.reader')); restartChunk(); }
  else if (playing && !e.target.closest('a,button,input,select,textarea,label,summary')) {
    const art = app.querySelector('.les'); const el = blocks(art).find(x => x.contains(e.target)); if (el) start(el);
  }
});
app.addEventListener('change', e => {
  if (e.target.id === 'tts-voice') { cfg.v = e.target.value; const v = voices.find(x => x.voiceURI === cfg.v); if (v && info(v).g) cfg.g = info(v).g; saveCfg(); fill(e.target.closest('.reader')); restartChunk(); }
  if (e.target.id === 'tts-rate') { cfg.r = +e.target.value; saveCfg(); restartChunk(); }
});
addEventListener('beforeunload', () => synth && synth.cancel());
}
