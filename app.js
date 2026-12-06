const $ = id => document.getElementById(id);

const DEF = {
  profile: { greet: 'Xin chào', icon: '🌸', color: '#ff6b9d', font: "'Nunito',sans-serif", bank: 'mb', dark: false, pin: '' },
  wallets: [],
  cats: {
    expense: [
      { id: 'food', name: 'Ăn uống', icon: '🍜', subs: ['Cơm trưa', 'Trà sữa', 'Ăn vặt'] },
      { id: 'move', name: 'Di chuyển', icon: '🛵', subs: ['Xăng xe', 'Grab'] },
      { id: 'shop', name: 'Mua sắm', icon: '🛍️', subs: ['Quần áo', 'Mỹ phẩm'] },
      { id: 'bill', name: 'Hóa đơn', icon: '🧾', subs: ['Điện', 'Nước', 'Internet'] },
      { id: 'home', name: 'Nhà cửa', icon: '🏠', subs: [] },
      { id: 'health', name: 'Sức khỏe', icon: '💊', subs: [] },
      { id: 'other', name: 'Khác', icon: '📌', subs: [] }
    ],
    income: [
      { id: 'salary', name: 'Lương', icon: '💰', subs: [] },
      { id: 'bonus', name: 'Thưởng', icon: '🎁', subs: [] },
      { id: 'side', name: 'Thu phụ', icon: '📈', subs: [] },
      { id: 'oin', name: 'Khác', icon: '✨', subs: [] }
    ]
  },
  txs: [], budgets: [], bills: [], invests: [], loans: [], savings: [], hideAmt: false
};

const BANKS = {
  '970422':['MB','mb'],'970436':['VCB','vcb'],'970407':['TCB','tcb'],'970415':['VietinBank','icb'],
  '970418':['BIDV','bidv'],'970416':['ACB','acb'],'970423':['TPBank','tpb'],'970432':['VPBank','vpb'],
  '970403':['Sacombank','stb'],'970441':['VIB','vib'],'970448':['OCB','ocb'],'970426':['MSB','msb'],
  '970454':['Timo','timo'],'546034':['Cake','cake']
};
const PAL = ['#ff6b9d','#8b5cf6','#0ea5e9','#10b981','#f59e0b','#ec4899','#14b8a6','#6366f1'];

let S = JSON.parse(localStorage.getItem('cute_money_v3') || 'null') || JSON.parse(JSON.stringify(DEF));
if (S.profile.pin && prompt('🔒 Nhập mã PIN (4 số) để mở sổ:') !== S.profile.pin) {
  document.body.innerHTML = '<h3 style="text-align:center;margin-top:40vh">🔒 Sai mã PIN. Tải lại trang để thử lại.</h3>';
  throw new Error('PIN');
}

let curD = new Date(), selDay = new Date().toISOString().slice(0,10);
let pg = 'home', pm = 'month', flt = 'all', rm = 'week', ct = 'bar', wt = 'invest';
let edId = null, tt = 'expense', tc = 'food', ts = '', curP = null, qrP = null, qrS = null, qrR = null, db = null, selBC = [];

const esc = s => String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmtRaw = n => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + 'đ';
const fmt = n => S.hideAmt ? '••••••đ' : fmtRaw(n);
const td = () => new Date().toISOString().slice(0,10);
const ym = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
const sv = () => localStorage.setItem('cute_money_v3', JSON.stringify(S));
const gc = (t, id) => (S.cats[t] || []).find(c => c.id === id) || { icon:'💸', name:'Khác', subs:[] };
const aCls = t => t.type === 'income' ? 'amt-in' : (t.amount < 100000 ? 'amt-low' : (t.amount <= 500000 ? 'amt-mid' : 'amt-hi'));

const rDB = indexedDB.open('cute_photos_db', 1);
rDB.onupgradeneeded = e => e.target.result.createObjectStore('photos');
rDB.onsuccess = e => { db = e.target.result; rAll(); };
const pPho = (id, u) => { if (!db) return; const o = db.transaction('photos','readwrite').objectStore('photos'); u ? o.put(u, id) : o.delete(id); };
const gPho = (id, cb) => { if (!db) return cb(null); const r = db.transaction('photos','readonly').objectStore('photos').get(id); r.onsuccess = () => cb(r.result || null); };

function applyStyle() {
  document.documentElement.setAttribute('data-theme', S.profile.dark ? 'dark' : 'light');
  document.documentElement.style.setProperty('--pri', S.profile.color || '#ff6b9d');
  document.documentElement.style.setProperty('--ps', (S.profile.color || '#ff6b9d') + '22');
  document.documentElement.style.setProperty('--font', S.profile.font || "'Nunito',sans-serif");
}
function go(p, b) {
  pg = p;
  document.querySelectorAll('.page').forEach(x => x.classList.remove('active'));
  $('p-' + p).classList.add('active');
  document.querySelectorAll('.nb').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  rAll();
}
function clM(id) { $(id).classList.remove('show'); }
function zImg(u) { $('lbI').src = u; $('lb').classList.add('show'); }
function editGreet() {
  const i = prompt('Icon chào:', S.profile.icon); if (i !== null) S.profile.icon = i || '🌸';
  const g = prompt('Câu chào:', S.profile.greet); if (g !== null) S.profile.greet = g || 'Xin chào';
  sv(); rAll();
}
function toggleHide() { S.hideAmt = !S.hideAmt; sv(); rAll(); }
function wBal(id) {
  const w = S.wallets.find(x => x.id === id);
  return (w ? w.init : 0) + S.txs.filter(t => t.wallet === id).reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
}
function rAll() {
  applyStyle(); renderHome();
  if (pg === 'report') rRep();
  if (pg === 'wealth') rWealth();
  if (pg === 'budget') rBud();
  if (pg === 'account') rAcc();
}

// 1. TRANG CHỦ (Ngày / Tuần / Tháng / Lịch)
function setPM(m, b) { pm = m; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); renderHome(); }
function shiftP(n) {
  if (pm === 'day') curD.setDate(curD.getDate() + n);
  else if (pm === 'week') curD.setDate(curD.getDate() + n * 7);
  else curD.setMonth(curD.getMonth() + n);
  selDay = curD.toISOString().slice(0,10); renderHome();
}
function setF(f, b) { flt = f; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); renderHome(); }
function pickCal(ds) { selDay = ds; renderHome(); }

function renderHome() {
  $('gIco').textContent = S.profile.icon || '🌸';
  $('gTxt').textContent = S.profile.greet || 'Xin chào';
  $('eyeBtn').textContent = S.hideAmt ? '🙈' : '👁️';

  const curYM = ym(new Date()), todayD = new Date().getDate();
  $('remBox').innerHTML = S.bills.filter(b => b.paidYM !== curYM && b.day <= todayD + 3).map(b =>
    `<div class="rem btw"><span>🔔 Sắp/đến hạn: <b>${esc(b.name)}</b> (Ngày ${b.day} • ${fmt(b.amt)})</span><button class="chip" onclick="payBill(${b.id})">Trả</button></div>`
  ).join('');

  let pTxs = [], days = 1;
  if (pm === 'day') {
    const ds = curD.toISOString().slice(0,10); const [y,m,d] = ds.split('-');
    $('pLbl').textContent = `Ngày ${d}/${m}/${y}`;
    pTxs = S.txs.filter(t => t.date === ds);
  } else if (pm === 'week') {
    const day = (curD.getDay() + 6) % 7, mon = new Date(curD); mon.setDate(curD.getDate() - day);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const s1 = mon.toISOString().slice(0,10), s2 = sun.toISOString().slice(0,10);
    $('pLbl').textContent = `Tuần ${s1.slice(8)}/${s1.slice(5,7)} - ${s2.slice(8)}/${s2.slice(5,7)}`;
    pTxs = S.txs.filter(t => t.date >= s1 && t.date <= s2); days = 7;
  } else {
    const mk = ym(curD); $('pLbl').textContent = `Tháng ${curD.getMonth()+1}/${curD.getFullYear()}`;
    pTxs = S.txs.filter(t => t.date.startsWith(mk));
    days = mk === ym(new Date()) ? new Date().getDate() : new Date(curD.getFullYear(), curD.getMonth()+1, 0).getDate();
  }

  if (pm === 'cal') {
    $('calBox').style.display = 'block';
    const y = curD.getFullYear(), m = curD.getMonth(), f = (new Date(y,m,1).getDay() + 6) % 7, tdy = new Date(y,m+1,0).getDate();
    let h = '<div class="cal">' + 'T2,T3,T4,T5,T6,T7,CN'.split(',').map(x => `<small class="sub"><b>${x}</b></small>`).join('') + '<div></div>'.repeat(f);
    for (let d = 1; d <= tdy; d++) {
      const ds = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const o = S.txs.filter(t => t.date === ds && t.type === 'expense').reduce((s,t) => s + t.amount, 0);
      h += `<div class="cd ${ds === selDay ? 'on' : ''}" onclick="pickCal('${ds}')">${d}${o ? `<small class="amt-hi">${S.hideAmt ? '••' : Math.round(o/1e3)+'k'}</small>` : ''}</div>`;
    }
    $('calBox').innerHTML = h + '</div>';
    pTxs = S.txs.filter(t => t.date === selDay);
  } else $('calBox').style.display = 'none';

  const mi = pTxs.filter(t => t.type === 'income').reduce((s,t) => s + t.amount, 0);
  const mo = pTxs.filter(t => t.type === 'expense').reduce((s,t) => s + t.amount, 0);
  $('totW').textContent = fmt(S.wallets.reduce((s,w) => s + wBal(w.id), 0));
  $('mIn').textContent = '+' + fmt(mi); $('mOut').textContent = '-' + fmt(mo); $('mAvg').textContent = fmt(mo / Math.max(1, days));

  $('wStrip').innerHTML = S.wallets.length ? S.wallets.map(w =>
    `<div class="wc"><small>${w.icon} ${esc(w.name)}</small><strong>${fmt(wBal(w.id))}</strong></div>`
  ).join('') : '<div class="wc"><small>Chưa có ví</small><strong style="color:var(--pri);cursor:pointer" onclick="addWal()">+ Thêm ví</strong></div>';

  const q = $('qSearch').value.trim().toLowerCase();
  const ls = pTxs.filter(t => (flt === 'all' || t.type === flt) &&
    (!q || (t.note||'').toLowerCase().includes(q) || (t.sub||'').toLowerCase().includes(q) || String(t.amount).includes(q) || gc(t.type,t.cat).name.toLowerCase().includes(q))
  ).sort((a,b) => b.date.localeCompare(a.date) || b.id - a.id);

  $('txCnt').textContent = `(${ls.length})`;
  if (!ls.length) { $('txList').innerHTML = '<div class="empty">Chưa có giao dịch trong kỳ này.</div>'; return; }

  $('txList').innerHTML = ls.map(t => {
    const c = gc(t.type, t.cat), w = S.wallets.find(x => x.id === t.wallet)?.name || 'Không ví', [,m,d] = t.date.split('-');
    return `<div class="tx" onclick="openEd(${t.id})"><div class="ico" id="ic-${t.id}">${c.icon}</div>
      <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:700">${esc(c.name)} ${t.sub ? `<span class="tag">${esc(t.sub)}</span>` : ''} ${t.isQR ? '<span class="tag">QR</span>' : ''}</div>
      <div class="sub">${d}/${m} • ${esc(w)} ${t.note ? '• ' + esc(t.note) : ''}</div></div>
      <strong class="${aCls(t)}">${t.type === 'expense' ? '-' : '+'}${fmt(t.amount)}</strong></div>`;
  }).join('');

  ls.filter(t => t.hasPhoto).forEach(t => gPho(t.id, u => {
    const e = $('ic-' + t.id);
    if (e && u) { e.innerHTML = `<img src="${u}" class="stk"/>`; e.onclick = ev => { ev.stopPropagation(); zImg(u); }; }
  }));
}

// 2. BÁO CÁO
function setRM(m, b) { rm = m; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); rRep(); }
function setCT(t, b) { ct = t; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); rRep(); }
function getRep() {
  const now = new Date(); let txs = [], cols = [];
  if (rm === 'week') {
    const d = (now.getDay() + 6) % 7, mon = new Date(now); mon.setDate(now.getDate() - d);
    ['T2','T3','T4','T5','T6','T7','CN'].forEach((l,i) => {
      const x = new Date(mon); x.setDate(mon.getDate() + i); const ds = x.toISOString().slice(0,10);
      cols.push({ l, v: S.txs.filter(t => t.date === ds && t.type === 'expense').reduce((s,t) => s + t.amount, 0) });
    });
    const ed = new Date(mon); ed.setDate(mon.getDate() + 6);
    txs = S.txs.filter(t => t.date >= mon.toISOString().slice(0,10) && t.date <= ed.toISOString().slice(0,10));
  } else if (rm === 'month') {
    const mk = ym(curD); txs = S.txs.filter(t => t.date.startsWith(mk));
    for (let w = 0; w < 5; w++) cols.push({ l: 'T'+(w+1), v: txs.filter(t => t.type === 'expense' && Math.floor((Number(t.date.slice(8))-1)/7) === w).reduce((s,t) => s + t.amount, 0) });
  } else {
    const y = String(curD.getFullYear()); txs = S.txs.filter(t => t.date.startsWith(y));
    for (let m = 1; m <= 12; m++) { const mk = `${y}-${String(m).padStart(2,'0')}`; cols.push({ l: 'T'+m, v: txs.filter(t => t.type === 'expense' && t.date.startsWith(mk)).reduce((s,t) => s + t.amount, 0) }); }
  }
  return { txs, cols };
}
function rRep() {
  const { txs, cols } = getRep(), inc = txs.filter(t => t.type === 'income').reduce((s,t) => s + t.amount, 0);
  const ex = txs.filter(t => t.type === 'expense'), tot = ex.reduce((s,t) => s + t.amount, 0);
  $('repIn').textContent = fmt(inc); $('repTot').textContent = fmt(tot); $('repNet').textContent = fmt(inc - tot);
  const bc = {}; ex.forEach(t => bc[t.cat] = (bc[t.cat] || 0) + t.amount);
  const ents = Object.entries(bc).sort((a,b) => b[1] - a[1]);

  if (ct === 'bar') {
    const mx = Math.max(1, ...cols.map(c => c.v));
    $('repCh').innerHTML = '<div class="chart">' + cols.map(c =>
      `<div class="bcol"><div style="font-size:9px;color:var(--muted)">${c.v ? (S.hideAmt ? '••' : (c.v >= 1e6 ? (c.v/1e6).toFixed(1)+'tr' : Math.round(c.v/1e3)+'k')) : ''}</div>
      <div class="bar" style="height:${Math.max(4, Math.round((c.v/mx)*82))}px"></div><div style="font-size:10px;color:var(--muted);margin-top:3px">${c.l}</div></div>`
    ).join('') + '</div>';
  } else if (!tot) {
    $('repCh').innerHTML = '<div class="empty">Chưa có chi tiêu.</div>';
  } else {
    let a = 0; const segs = ents.map(([,v], i) => { const p = (v/tot)*100, s = a; a += p; return `${PAL[i%PAL.length]} ${s.toFixed(1)}% ${a.toFixed(1)}%`; }).join(',');
    $('repCh').innerHTML = `<div class="btw" style="gap:12px"><div class="pie" style="background:conic-gradient(${segs})"><div class="pie-c"></div></div>
      <div style="flex:1">${ents.map(([id,v], i) => `<div style="font-size:12px;margin-bottom:3px"><span style="color:${PAL[i%PAL.length]}">●</span> ${esc(gc('expense',id).name)} <b>${Math.round((v/tot)*100)}%</b></div>`).join('')}</div></div>`;
  }

  $('repCat').innerHTML = ents.length ? ents.map(([id,v], i) => {
    const c = gc('expense', id), p = Math.round((v / Math.max(1, tot)) * 100);
    return `<div style="margin-bottom:9px"><div class="btw" style="font-size:13px"><span>${c.icon} ${esc(c.name)} (${p}%)</span><strong>${fmt(v)}</strong></div>
      <div class="trk"><div class="fil" style="width:${p}%;background:${PAL[i%PAL.length]}"></div></div></div>`;
  }).join('') : '<div class="empty">Chưa có chi tiêu.</div>';

  const pt = txs.filter(t => t.hasPhoto); $('pCnt').textContent = pt.length + ' ảnh';
  $('gal').innerHTML = pt.length ? pt.map(t => `<div id="gl-${t.id}"></div>`).join('') : '<div class="empty" style="grid-column:1/-1">Chưa có ảnh hóa đơn.</div>';
  pt.forEach(t => gPho(t.id, u => { const e = $('gl-' + t.id); if (e && u) e.innerHTML = `<img src="${u}" onclick="zImg('${u}')"/>`; }));
}

// 3. TÀI SẢN (Đầu tư / Cho vay / Tiết kiệm)
function setWT(t, b) { wt = t; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); rWealth(); }
function rWealth() {
  if (wt === 'invest') {
    const c = S.invests.reduce((s,x) => s + x.cost, 0), cur = S.invests.reduce((s,x) => s + x.cur, 0), p = cur - c;
    $('wSum').innerHTML = `<div class="btw"><div><small class="sub">Hiện tại</small><div style="font-size:20px;font-weight:800">${fmt(cur)}</div></div><div style="text-align:right"><small class="sub">Lời / Lỗ</small><strong class="${p>=0?'amt-low':'amt-hi'}">${p>=0?'+':''}${fmt(p)}</strong></div></div>`;
    $('wList').innerHTML = S.invests.length ? S.invests.map(i => {
      const d = i.cur - i.cost;
      return `<div class="card"><div class="btw"><strong>📈 ${esc(i.name)} <span class="tag">${esc(i.kind)}</span></strong><
