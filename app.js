// Toàn bộ giao diện. boot.js gọi VAN9_START khi dữ liệu bài học đã sẵn sàng.
window.VAN9_START = function () {
let S = window.SECTIONS || [];
let DE = window.DE || [];
let QUIZ = window.QUIZ || [];
let ROAD = window.ROAD || [];
const app = document.getElementById('app');
const AU = () => window.VAN9_AUTH || {locked: () => false};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---- state: localStorage + hot reload snapshot ----
const KEY = 'van9.v1';
let st = {done:{}, buoi:{}, ans:{}, chk:{}};
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch(e) {}
const hot = window.claude && window.claude.hot;
if (hot && hot.data && hot.data.st) Object.assign(st, hot.data.st);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e) {} };
if (hot && hot.snapshot) hot.snapshot(() => ({st}));

// ---- index of lessons ----
const LES = {};
const indexLes = () => { Object.keys(LES).forEach(k => delete LES[k]); S.forEach(sec => sec.groups.forEach(g => g.items.forEach(it => { LES[it.id] = {sec, g, it}; }))); };
indexLes();
// Bản GitHub: sau khi đăng nhập và giải mã, nạp nội dung đầy đủ rồi vẽ lại trang.
window.VAN9_SETDATA = o => {
  ['SECTIONS', 'DE', 'QUIZ', 'ROAD', 'AUDIO', 'PDFS'].forEach(k => { if (o[k] !== undefined) window[k] = o[k]; });
  S = window.SECTIONS || []; DE = window.DE || []; QUIZ = window.QUIZ || []; ROAD = window.ROAD || [];
  indexLes(); run = null; render();
};
const flat = sec => sec.groups.flatMap(g => g.items);

// ---- hero exam frames ----
const KHUNG = [
  {k:'A', t:'4 + 2 + 4 (phổ biến)', note:'Đa số đề các Sở và đề cấu trúc chung. Ngữ liệu đọc hiểu thường là thơ hoặc truyện; đoạn văn nghị luận văn học bàn về chính ngữ liệu đó.',
   b:[['Phần I · Đọc hiểu','5 câu: nhận biết, thông hiểu, vận dụng. Câu cuối viết 5–7 dòng.',4,'doc-hieu',''],['Phần II.1 · Đoạn văn nghị luận văn học','Khoảng 200 chữ, bàn về một khía cạnh của ngữ liệu đọc hiểu.',2,'nlvh','v'],['Phần II.2 · Bài văn nghị luận xã hội','Khoảng 600 chữ, vấn đề gợi từ ngữ liệu hoặc từ đời sống.',4,'nlxh','x']]},
  {k:'B', t:'4 + 2 + 4 (đảo vai)', note:'Gặp ở Bắc Ninh, Quảng Ninh và một số đề cấu trúc chung. Đọc hiểu là văn bản nghị luận hoặc thông tin, nên đoạn văn ngắn là nghị luận xã hội, còn bài văn dài phân tích một bài thơ hoặc truyện mới.',
   b:[['Phần I · Đọc hiểu','Văn bản nghị luận hoặc văn bản thông tin.',4,'doc-hieu',''],['Phần II.1 · Đoạn văn nghị luận xã hội','Khoảng 200 chữ, vấn đề rút ra từ ngữ liệu.',2,'nlxh','x'],['Phần II.2 · Bài văn nghị luận văn học','Khoảng 600 chữ về một bài thơ hoặc truyện ngắn cho sẵn trong đề.',4,'nlvh','v']]},
  {k:'C', t:'6 + 4', note:'Gặp ở Đồng Nai và buổi 20 của khóa. Phần đọc hiểu nặng hơn: 6 câu, hai câu cuối mỗi câu 1,5 điểm, viết 7–9 dòng.',
   b:[['Phần I · Đọc hiểu','6 câu; hai câu cuối 1,5 điểm, viết đoạn 7–9 dòng.',6,'doc-hieu',''],['Phần II · Một bài văn','Khoảng 600 chữ: nghị luận xã hội hoặc nghị luận văn học.',4,'nlxh','x']]},
  {k:'D', t:'5 + 5 (TP. Hồ Chí Minh)', note:'Đề chia hai phần, mỗi phần có đọc hiểu và viết đi liền nhau.',
   b:[['Phần I · Đọc hiểu văn bản văn học','Thường là truyện, 3 điểm.',3,'doc-hieu',''],['Phần I · Đoạn văn nghị luận văn học','Về nhân vật hoặc chi tiết trong truyện vừa đọc, 2 điểm.',2,'nlvh','v'],['Phần II · Đọc hiểu văn bản nghị luận','1 điểm.',1,'doc-hieu',''],['Phần II · Bài văn nghị luận xã hội','Vấn đề gợi từ văn bản nghị luận, 4 điểm.',4,'nlxh','x']]}
];
let kh = 0;
const sheet = () => {
  const K = KHUNG[kh];
  return `<div class="sheet" aria-label="Tờ đề minh họa">
    <div class="score">10</div>
    <div class="hd">ĐỀ THI TUYỂN SINH LỚP 10 · MÔN NGỮ VĂN</div>
    <div class="sub">Thời gian làm bài 120 phút · Khung ${esc(K.t)}</div>
    ${K.b.map(b => `<a class="blk ${b[4]}" href="#${b[3]}" style="min-height:${36 + b[2]*15}px"><i>${String(b[2]).replace('.',',')} đ</i><b>${esc(b[0])}</b><span>${esc(b[1])}</span></a>`).join('')}
  </div>`;
};
const totalLes = () => Object.keys(LES).length;
const doneCount = ids => ids.filter(i => st.done[i]).length;

function home() {
  const secCards = S.map(sec => { const ids = flat(sec).map(x => x.id); const d = doneCount(ids);
    return `<a class="card" href="#${sec.id}"><b>${esc(sec.t)}</b><small>${esc(sec.short)}</small><small> · ${d}/${ids.length} bài đã học</small><div class="bar"><div style="width:${ids.length? d/ids.length*100:0}%"></div></div></a>`; }).join('');
  const bd = Object.values(st.buoi).filter(Boolean).length;
  return `<section class="band hero"><div>
      <h1>Ôn thi Ngữ văn vào lớp 10</h1>
      <p class="lead">Mỗi đề thi có ba việc: đọc hiểu một văn bản lạ, viết về văn học và viết về một vấn đề đời sống. Chọn khung đề của tỉnh mình để xem từng phần được bao nhiêu điểm, rồi bấm vào phần đó để học.</p>
      <div class="chips" role="group" aria-label="Chọn khung đề">${KHUNG.map((k,i) => `<button id="kh-${k.k}" data-kh="${i}" class="${i===kh?'on':''}">${esc(k.t)}</button>`).join('')}</div>
      <p class="note" id="khnote">${esc(KHUNG[kh].note)}</p>
    </div><div id="sheetbox">${sheet()}</div></section>
    <section class="band"><div class="wrap">
      <h2>Học theo phần</h2>
      <div class="cards">${secCards}
        <a class="card" href="#luyen-de"><b>Đề luyện</b><small>${DE.length} đề đủ ba phần, có gợi ý đáp án và bảng tự chấm.</small></a>
        <a class="card" href="#kiem-tra"><b>Kiểm tra nhanh</b><small>${QUIZ.length} câu trắc nghiệm kiến thức tiếng Việt và kiểu văn bản, mỗi lượt 10 câu.</small></a>
        <a class="card" href="#lo-trinh"><b>Học cấp tốc</b><small>33 buổi ôn theo thứ tự · ${bd}/${ROAD.length} buổi đã xong</small><div class="bar"><div style="width:${ROAD.length? bd/ROAD.length*100:0}%"></div></div></a>
      </div>
      <h2 style="margin-top:40px">Bốn thói quen làm bài được điểm cao</h2>
      <div class="steps">
        <div><b>Đọc câu hỏi trước</b>Đọc hết câu hỏi rồi mới đọc ngữ liệu, để biết cần tìm gì.</div>
        <div><b>Hỏi gì trả lời nấy</b>Câu nhận biết chỉ cần gọi tên đúng, không phân tích dài.</div>
        <div><b>Phân tích đề viết</b>Gạch chân vấn đề, thao tác và phạm vi trước khi lập dàn ý.</div>
        <div><b>Chia thời gian</b>Khoảng 35 phút đọc hiểu, 25 phút đoạn văn, 50 phút bài văn, 10 phút soát lỗi.</div>
      </div>
    </div></section>`;
}

function section(sec, lid) {
  const items = flat(sec); const cur = lid ? LES[lid].it : items[0];
  const idx = items.indexOf(cur); const prev = items[idx-1], next = items[idx+1];
  const side = sec.groups.map(g => `<h4>${esc(g.t)}</h4>` + g.items.map(it => `<a href="#${it.id}" class="${it===cur?'on':''}"><span>${esc(it.t)}</span>${st.done[it.id]?'<span class="tick">✓</span>':''}</a>`).join('')).join('');
  const pick = `<select id="pick" aria-label="Chọn bài">${sec.groups.map(g => `<optgroup label="${esc(g.t)}">${g.items.map(it => `<option value="${it.id}" ${it===cur?'selected':''}>${esc(it.t)}${st.done[it.id]?' ✓':''}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const g = LES[cur.id].g;
  const qs = (cur.q||[]).map((q,i) => qzHtml(q, cur.id+'-'+i)).join('');
  return `<section class="band"><div class="sec">
    <aside class="side"><a href="#${sec.id}" style="font-weight:700">${esc(sec.t)}</a>${side}</aside>
    <article class="les">
      <div class="pick">${pick}</div>
      <div class="kick">${esc(sec.t)} · ${esc(g.t)}</div>
      <h2>${esc(cur.t)}</h2>
      ${AU().locked() ? AU().box() : `${audioBox(cur.id)}
      ${cur.b}
      ${qs ? `<h3>Tự kiểm tra</h3>${qs}` : ''}
      <div class="done"><button id="mark" class="${st.done[cur.id]?'':'pri'}" data-id="${cur.id}">${st.done[cur.id]?'Đã học xong bài này ✓':'Đánh dấu đã học xong'}</button></div>`}
      <div class="nextprev">${prev?`<a href="#${prev.id}">← ${esc(prev.t)}</a>`:'<span></span>'}${next?`<a href="#${next.id}">${esc(next.t)} →</a>`:''}</div>
    </article></div></section>`;
}

function audioBox(id) {
  const A = (window.AUDIO || {})[id]; if (!A || !A.length) return '';
  const ok = A.filter(f => /^[A-Za-z0-9_-]{20,60}$/.test(f));
  const row = (f, i) => { const n = ok.length > 1 ? ' phần ' + (i + 1) : '';
    return `<div class="arow"><button class="abtn" data-play="${f}">Nghe tại trang${n}</button><a class="alink" href="https://drive.google.com/file/d/${f}/view" target="_blank" rel="noopener">Mở trên Drive${n}</a></div>`; };
  return `<div class="box audio"><h5>Nghe bài giảng của cô</h5>${ok.map(row).join('')}<div class="aplayer" id="aplayer-${id}"></div><p class="anote">Cần đăng nhập Gmail đã được cấp quyền mới nghe được. Nếu khung phát báo không có quyền dù đã đăng nhập đúng Gmail, bấm "Mở trên Drive" để nghe ở thẻ mới.</p></div>`;
}
function qzHtml(q, id) {
  return `<div class="qz" id="qz-${id}" data-a="${q.a}"><div class="qq">${q.q}</div>${q.o.map((o,j) => `<label><input type="radio" name="r-${id}" value="${j}"><span>${o}</span></label>`).join('')}<div class="why">${q.g||''}</div></div>`;
}
function gradeQz(box) {
  const a = +box.dataset.a; const sel = box.querySelector('input:checked');
  box.classList.add('chk');
  box.querySelectorAll('label').forEach((l,j) => { l.classList.toggle('r', j===a); l.classList.toggle('w', sel && +sel.value===j && j!==a); });
  return sel && +sel.value === a;
}

// ---- quick test ----
let run = null;
function quiz() {
  const cats = [...new Set(QUIZ.map(q => q.c))];
  if (!run) return `<section class="band"><div class="wrap les">
    <h2>Kiểm tra nhanh</h2><p>Mỗi lượt 10 câu rút ngẫu nhiên. Chọn đáp án rồi bấm Chấm bài để xem giải thích.</p>
    <p><label for="qcat">Chủ đề </label><select id="qcat"><option value="">Tất cả (${QUIZ.length} câu)</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></p>
    <button class="pri" id="qstart">Bắt đầu 10 câu</button>
    ${st.last ? `<p style="margin-top:20px">Lần gần nhất: <b>${st.last.s}/${st.last.n}</b> câu đúng (${esc(st.last.c||'tất cả')}).</p>`:''}
  </div></section>`;
  return `<section class="band"><div class="wrap les"><h2>Kiểm tra nhanh${run.c?' · '+esc(run.c):''}</h2>
    ${run.items.map((q,i) => qzHtml({...q, q:`Câu ${i+1}. ${q.q}`}, 'k'+i)).join('')}
    <div id="qres"></div>
    <div class="done"><button class="pri" id="qgrade">Chấm bài</button><button id="qagain">Làm lượt khác</button></div></div></section>`;
}

// ---- đề luyện ----
function deList() {
  return `<section class="band"><div class="wrap">
    <h2>Đề luyện</h2>
    <p class="les">Mỗi đề đủ ba phần như đề thật. Con làm bài vào ô kẻ dòng (bài được lưu trên máy), rồi mở gợi ý và tự chấm theo các ý trong bảng. Ngữ liệu do Claude viết riêng để luyện, nên con chưa gặp ở đâu, giống tình huống trong phòng thi.</p>
    <div class="cards">${DE.map(d => { const n = d.parts.flatMap(p=>p.qs).length; const w = d.parts.flatMap(p=>p.qs).filter(q => (st.ans[d.id+'-'+q.n]||'').trim()).length;
      return `<a class="card" href="#${d.id}"><b>${esc(d.t)}</b><small>${esc(d.khung)} · ${esc(d.sum)}</small><small> · đã làm ${w}/${n} câu</small><div class="bar"><div style="width:${w/n*100}%"></div></div></a>`; }).join('')}</div>
  </div></section>`;
}
function deView(d) {
  const i = DE.indexOf(d);
  return `<section class="band"><div class="wrap les">
    <div class="kick">Đề luyện · ${esc(d.khung)} · 120 phút</div><h2>${esc(d.t)}</h2>
    <p><a href="#luyen-de">← Tất cả đề</a></p>
    ${d.parts.map(p => `${p.h?`<h3>${esc(p.h)}</h3>`:''}${p.intro||''}
      ${p.passage ? `<div class="passage"><b>${esc(p.passage.title)}</b><div class="${p.passage.poem?'poem':'prose'}" style="font-family:'Noto Serif',serif">${p.passage.text}</div><div class="src">${esc(p.passage.src)}</div></div>` : ''}
      ${p.qs.map(q => { const k = d.id+'-'+q.n; return `<div class="de-q"><p><b>Câu ${esc(q.n)}</b> <span class="pt">(${esc(q.pt)} điểm)</span> ${q.q}</p>
        <textarea id="ans-${k}" data-k="${k}" aria-label="Bài làm câu ${esc(q.n)}" style="min-height:${q.long?260:110}px" placeholder="Viết câu trả lời của con ở đây">${esc(st.ans[k]||'')}</textarea>
        <details><summary>Gợi ý đáp án và cách chấm</summary>${q.g}${q.check?`<div class="chk-list"><p><b>Tự chấm:</b> tích vào ý con đã có.</p>${q.check.map((c,j) => `<label><input type="checkbox" id="c-${k}-${j}" data-c="${k}-${j}" ${st.chk[k+'-'+j]?'checked':''}><span>${c}</span></label>`).join('')}</div>`:''}</details></div>`; }).join('')}`).join('')}
    <div class="nextprev">${DE[i-1]?`<a href="#${DE[i-1].id}">← ${esc(DE[i-1].t)}</a>`:'<span></span>'}${DE[i+1]?`<a href="#${DE[i+1].id}">${esc(DE[i+1].t)} →</a>`:''}</div>
  </div></section>`;
}

// ---- tài liệu PDF từng buổi ----
const okId = f => /^[A-Za-z0-9_-]{20,60}$/.test(f);
const buoiNums = n => { const m = String(n).match(/^(\d+)\s*[–-]\s*(\d+)$/); if (!m) return [String(n)]; const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(String(i)); return a; };
function pdfCell(n) {
  const P = window.PDFS || {}; const nums = P[n] ? [String(n)] : buoiNums(n);
  const list = nums.flatMap(k => (P[k] || []).map(x => [k, x[0], x[1]])).filter(x => okId(x[1]));
  if (!list.length) return '<span class="mute">Chưa có</span>';
  if (AU().locked()) return `<span class="mute">${list.length} tài liệu · cần đăng nhập</span>`;
  return list.map(x => `<button class="tag pdfbtn" type="button" data-pdf="${x[1]}" data-pt="${esc((nums.length > 1 ? 'Buổi ' + x[0] + ': ' : '') + x[2])}">${esc((nums.length > 1 ? 'B' + x[0] + ' · ' : '') + x[2])}</button>`).join('');
}

// ---- lộ trình ----
function road() {
  const chang = [...new Set(ROAD.map(r => r.ch))];
  return `<section class="band"><div class="wrap">
    <h2>Học cấp tốc</h2>
    <p class="les">33 buổi theo đúng thứ tự khóa Học cấp tốc. Mỗi buổi: xem video của buổi trong khóa, mở tài liệu PDF của buổi để làm đề, rồi học lại các bài lý thuyết được gợi ý ở cột cuối. Tích ô khi xong buổi.</p>
    ${chang.map(c => `<h3>${esc(c)}</h3><div class="tw"><table class="stack"><thead><tr><th>Xong</th><th>Buổi</th><th>Nội dung</th><th>Tài liệu PDF của buổi</th><th>Học kèm trên trang này</th></tr></thead><tbody>
      ${ROAD.filter(r => r.ch===c).map(r => `<tr><td><input type="checkbox" id="b-${r.n}" data-b="${r.n}" aria-label="Xong buổi ${esc(r.n)}" ${st.buoi[r.n]?'checked':''} style="width:22px;height:22px"></td><td><b>${esc(r.n)}</b></td><td>${esc(r.t)}</td><td>${pdfCell(r.n)}</td><td>${r.l.map(id => LES[id] ? `<a href="#${id}" class="tag">${esc(LES[id].it.t)}</a>` : (DE.find(d=>d.id===id)?`<a href="#${id}" class="tag">${esc(DE.find(d=>d.id===id).t)}</a>`:'')).join('')}</td></tr>`).join('')}
    </tbody></table></div>`).join('')}
  </div></section>`;
}

// ---- router ----
function render() {
  const h = (location.hash || '#trang-chu').slice(1);
  let html, s = 'trang-chu';
  const sec = S.find(x => x.id === h);
  if (sec) { html = section(sec); s = sec.id; }
  else if (LES[h]) { html = section(LES[h].sec, h); s = LES[h].sec.id; }
  else if (h === 'luyen-de') { html = deList(); s = h; }
  else if (DE.find(d => d.id === h)) { const d = DE.find(x => x.id === h); html = AU().locked() ? lockPage(d.t, '<p><a href="#luyen-de">← Tất cả đề</a></p>') : deView(d); s = 'luyen-de'; }
  else if (h === 'kiem-tra') { html = AU().locked() ? lockPage('Kiểm tra nhanh', '') : quiz(); s = h; }
  else if (h === 'lo-trinh') { html = road(); s = h; }
  else html = home();
  app.innerHTML = html;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.s === s));
  const on = document.querySelector('#nav a.on'); if (on) on.scrollIntoView({block:'nearest', inline:'nearest'});
}
window.VAN9_RENDER = render;
function lockPage(t, extra) { return `<section class="band"><div class="wrap les"><h2>${esc(t)}</h2>${extra}${AU().box()}</div></section>`; }
let lastH = null;
function go() { const h = location.hash; render(); if (h !== lastH) { window.scrollTo(0,0); lastH = h; } }
window.addEventListener('hashchange', go);

app.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pdf) { const f = t.dataset.pdf; if (!okId(f)) return; const tr = t.closest('tr'); const nx = tr.nextElementSibling;
    if (nx && nx.classList.contains('pdfrow') && nx.dataset.f === f) { nx.remove(); t.classList.remove('on'); return; }
    if (nx && nx.classList.contains('pdfrow')) nx.remove();
    tr.querySelectorAll('[data-pdf]').forEach(b => b.classList.toggle('on', b === t));
    const row = document.createElement('tr'); row.className = 'pdfrow'; row.dataset.f = f;
    row.innerHTML = `<td colspan="5"><div class="pdfbox"><div class="pdfhd"><b>${t.dataset.pt}</b><a class="alink" href="https://drive.google.com/file/d/${f}/view" target="_blank" rel="noopener">Mở trên Drive</a></div><iframe class="pdfframe" src="https://drive.google.com/file/d/${f}/preview" title="Tài liệu PDF" loading="lazy"></iframe><p class="anote">Cần đăng nhập Gmail đã được cấp quyền mới xem được. Nếu khung báo không có quyền, bấm "Mở trên Drive".</p></div></td>`;
    tr.after(row); return; }
  if (t.dataset.play) { const f = t.dataset.play; if (!/^[A-Za-z0-9_-]{20,60}$/.test(f)) return; const box = t.closest('.audio').querySelector('.aplayer');
    box.innerHTML = ''; const fr = document.createElement('iframe'); fr.src = 'https://drive.google.com/file/d/' + f + '/preview'; fr.title = 'Bài giảng'; fr.allow = 'autoplay'; fr.loading = 'lazy'; fr.className = 'aframe'; box.appendChild(fr);
    t.closest('.audio').querySelectorAll('[data-play]').forEach(b => b.classList.toggle('on', b === t)); return; }
  if (t.dataset.kh !== undefined) { kh = +t.dataset.kh; document.getElementById('sheetbox').innerHTML = sheet(); document.getElementById('khnote').textContent = KHUNG[kh].note; document.querySelectorAll('[data-kh]').forEach(b => b.classList.toggle('on', +b.dataset.kh === kh)); }
  else if (t.id === 'mark') { st.done[t.dataset.id] = !st.done[t.dataset.id]; save(); render(); }
  else if (t.id === 'qstart') { const c = document.getElementById('qcat').value; const pool = QUIZ.filter(q => !c || q.c === c).slice().sort(() => Math.random() - .5).slice(0, 10); run = {c, items: pool}; render(); window.scrollTo(0,0); }
  else if (t.id === 'qgrade') { let ok = 0; document.querySelectorAll('.qz').forEach(b => { if (gradeQz(b)) ok++; }); const n = run.items.length; st.last = {s: ok, n, c: run.c}; save();
    document.getElementById('qres').innerHTML = `<div class="box"><span class="big">${ok}/${n}</span> câu đúng. ${ok===n?'Rất chắc kiến thức!':ok>=n*.7?'Khá tốt, đọc lại giải thích ở các câu sai.':'Nên học lại các bài lý thuyết liên quan rồi làm lượt khác.'}</div>`; }
  else if (t.id === 'qagain') { run = null; render(); }
});
app.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pick') location.hash = t.value;
  else if (t.type === 'radio' && t.closest('.sec')) { const b = t.closest('.qz'); if (b) gradeQz(b); }
  else if (t.dataset.b) { st.buoi[t.dataset.b] = t.checked; save(); }
  else if (t.dataset.c) { st.chk[t.dataset.c] = t.checked; save(); }
});
app.addEventListener('input', e => { const t = e.target; if (t.dataset.k) { st.ans[t.dataset.k] = t.value; save(); if (hot && hot.snapshot) hot.snapshot(() => ({st})); } });

const boot = () => go();
if (hot && hot.ready) hot.ready(d => { if (d && d.st) Object.assign(st, d.st); boot(); }); else boot();
};
