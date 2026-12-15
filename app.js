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

let curD = new Date(), selDay = new Date().toISOString().slice(0, 10);
let pg = 'home', pm = 'month', flt = 'all', rm = 'week', ct = 'bar', pieLv = 'main', wt = 'invest', wMode = 'wealth';
let edId = null, tt = 'expense', tc = 'food', ts = '', curP = null, qrP = null, qrS = null, qrR = null, db = null, selBC = [];

const esc = s => String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmtRaw = n => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0)) + 'đ';
const fmt = n => S.hideAmt ? '••••••đ' : fmtRaw(n);
const td = () => new Date().toISOString().slice(0, 10);
const ym = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const sv = () => localStorage.setItem('cute_money_v3', JSON.stringify(S));
const gc = (t, id) => (S.cats[t] || []).find(c => c.id === id) || { icon: '💸', name: 'Khác', subs: [] };
const aCls = t => t.type === 'income' ? 'amt-in' : (t.amount < 100000 ? 'amt-low' : (t.amount <= 500000 ? 'amt-mid' : 'amt-hi'));

const rDB = indexedDB.open('cute_photos_db', 1);
rDB.onupgradeneeded = e => e.target.result.createObjectStore('photos');
rDB.onsuccess = e => { db = e.target.result; rAll(); };
const pPho = (id, u) => { if (!db) return; const o = db.transaction('photos', 'readwrite').objectStore('photos'); u ? o.put(u, id) : o.delete(id); };
const gPho = (id, cb) => { if (!db) return cb(null); const r = db.transaction('photos', 'readonly').objectStore('photos').get(id); r.onsuccess = () => cb(r.result || null); };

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
  return (w ? w.init : 0) + S.txs.reduce((s, t) => {
    if (t.type === 'transfer') return s + (t.toWallet === id ? t.amount : 0) - (t.wallet === id ? t.amount : 0);
    return t.wallet === id ? s + (t.type === 'income' ? t.amount : -t.amount) : s;
  }, 0);
}

function rAll() {
  applyStyle(); renderHome();
  if (pg === 'report') rRep();
  if (pg === 'wealth') rWealth();
  if (pg === 'budget') rBud();
  if (pg === 'account') rAcc();
}

function setPM(m, b) { pm = m; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); renderHome(); }
function shiftP(n) {
  if (pm === 'day') curD.setDate(curD.getDate() + n);
  else if (pm === 'week') curD.setDate(curD.getDate() + n * 7);
  else curD.setMonth(curD.getMonth() + n);
  selDay = curD.toISOString().slice(0, 10); renderHome();
}
function setF(f, b) { flt = f; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); renderHome(); }
function pickCal(ds) { selDay = ds; renderHome(); }

function openTransfer() {
  if (S.wallets.length < 2) return alert('Bạn cần tạo ít nhất 2 ví để chuyển tiền qua lại!');
  wMode = 'transfer';
  $('wMT').textContent = '⇄ Chuyển tiền giữa các ví';
  const opts = S.wallets.map(w => `<option value="${w.id}">${w.icon} ${esc(w.name)} (${fmtRaw(wBal(w.id))})</option>`).join('');
  $('wMB').innerHTML = `<div class="g2"><div class="fld"><span class="lbl">Từ ví</span><select id="trFrom">${opts}</select></div>
    <div class="fld"><span class="lbl">Sang ví</span><select id="trTo">${opts}</select></div></div>
    <div class="g2"><div class="fld"><span class="lbl">Số tiền (VNĐ)</span><input class="inp" id="trAmt" type="number" inputmode="numeric"/></div>
    <div class="fld"><span class="lbl">Ngày</span><input class="inp" id="trDate" type="date" value="${td()}"/></div></div>
    <div class="fld"><span class="lbl">Ghi chú</span><input class="inp" id="trNote" placeholder="VD: Rút tiền mặt, Nạp MoMo..."/></div>`;
  $('trTo').selectedIndex = 1;
  $('wM').classList.add('show');
}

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
    const ds = curD.toISOString().slice(0, 10); const [y, m, d] = ds.split('-');
    $('pLbl').textContent = `Ngày ${d}/${m}/${y}`; pTxs = S.txs.filter(t => t.date === ds);
  } else if (pm === 'week') {
    const day = (curD.getDay() + 6) % 7, mon = new Date(curD); mon.setDate(curD.getDate() - day);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const s1 = mon.toISOString().slice(0, 10), s2 = sun.toISOString().slice(0, 10);
    $('pLbl').textContent = `Tuần ${s1.slice(8)}/${s1.slice(5, 7)} - ${s2.slice(8)}/${s2.slice(5, 7)}`;
    pTxs = S.txs.filter(t => t.date >= s1 && t.date <= s2); days = 7;
  } else {
    const mk = ym(curD); $('pLbl').textContent = `Tháng ${curD.getMonth() + 1}/${curD.getFullYear()}`;
    pTxs = S.txs.filter(t => t.date.startsWith(mk));
    days = mk === ym(new Date()) ? new Date().getDate() : new Date(curD.getFullYear(), curD.getMonth() + 1, 0).getDate();
  }

  if (pm === 'cal') {
    $('calBox').style.display = 'block';
    const y = curD.getFullYear(), m = curD.getMonth(), f = (new Date(y, m, 1).getDay() + 6) % 7, tdy = new Date(y, m + 1, 0).getDate();
    let h = '<div class="cal">' + 'T2,T3,T4,T5,T6,T7,CN'.split(',').map(x => `<small class="sub"><b>${x}</b></small>`).join('') + '<div></div>'.repeat(f);
    for (let d = 1; d <= tdy; d++) {
      const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const o = S.txs.filter(t => t.date === ds && t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      h += `<div class="cd ${ds === selDay ? 'on' : ''}" onclick="pickCal('${ds}')">${d}${o ? `<small class="amt-hi">${S.hideAmt ? '••' : Math.round(o / 1e3) + 'k'}</small>` : ''}</div>`;
    }
    $('calBox').innerHTML = h + '</div>'; pTxs = S.txs.filter(t => t.date === selDay);
  } else $('calBox').style.display = 'none';

  const mi = pTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const mo = pTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  $('totW').textContent = fmt(S.wallets.reduce((s, w) => s + wBal(w.id), 0));
  $('mIn').textContent = '+' + fmt(mi); $('mOut').textContent = '-' + fmt(mo); $('mAvg').textContent = fmt(mo / Math.max(1, days));

  const trfCard = S.wallets.length >= 2 ? `<div class="wc" style="border-style:dashed;cursor:pointer;display:flex;flex-direction:column;justify-content:center;align-items:center" onclick="openTransfer()"><small style="color:var(--pri)">⇄ Chuyển ví</small><strong style="font-size:12px;color:var(--pri)">Từ TK → TK</strong></div>` : '';
  $('wStrip').innerHTML = S.wallets.length ? trfCard + S.wallets.map(w =>
    `<div class="wc"><small>${w.icon} ${esc(w.name)}</small><strong>${fmt(wBal(w.id))}</strong></div>`
  ).join('') : '<div class="wc"><small>Chưa có ví</small><strong style="color:var(--pri);cursor:pointer" onclick="addWal()">+ Thêm ví</strong></div>';

  const q = $('qSearch').value.trim().toLowerCase();
  const ls = pTxs.filter(t => (flt === 'all' || t.type === flt) &&
    (!q || (t.note || '').toLowerCase().includes(q) || (t.sub || '').toLowerCase().includes(q) || String(t.amount).includes(q) || (t.type === 'transfer' ? 'chuyển ví' : gc(t.type, t.cat).name.toLowerCase()).includes(q))
  ).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  $('txCnt').textContent = `(${ls.length})`;
  if (!ls.length) { $('txList').innerHTML = '<div class="empty">Chưa có giao dịch trong kỳ này.</div>'; return; }

  $('txList').innerHTML = ls.map(t => {
    const [, m, d] = t.date.split('-');
    if (t.type === 'transfer') {
      const w1 = S.wallets.find(x => x.id === t.wallet)?.name || 'Ví cũ', w2 = S.wallets.find(x => x.id === t.toWallet)?.name || 'Ví mới';
      return `<div class="tx" onclick="delTransfer(${t.id})"><div class="ico">⇄</div>
        <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:700">Chuyển ví <span class="tag">${esc(w1)} → ${esc(w2)}</span></div>
        <div class="sub">${d}/${m} ${t.note ? '• ' + esc(t.note) : ''}</div></div>
        <strong style="color:#6366f1;background:rgba(99,102,241,.11)">${fmt(t.amount)}</strong></div>`;
    }
    const c = gc(t.type, t.cat), w = S.wallets.find(x => x.id === t.wallet)?.name || 'Không ví';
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
function delTransfer(id) { if (!confirm('Xóa lệnh chuyển ví này?')) return; S.txs = S.txs.filter(x => x.id !== id); sv(); rAll(); }
// 2. BÁO CÁO (Cả Danh mục mẹ & Danh mục con + Biểu đồ Cột / Tròn)
function setRM(m, b) { rm = m; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); rRep(); }
function setCT(t, b) { ct = t; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); rRep(); }

function getRep() {
  const now = new Date(); let txs = [], cols = [];
  if (rm === 'week') {
    const d = (now.getDay() + 6) % 7, mon = new Date(now); mon.setDate(now.getDate() - d);
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach((l, i) => {
      const x = new Date(mon); x.setDate(mon.getDate() + i); const ds = x.toISOString().slice(0, 10);
      cols.push({ l, v: S.txs.filter(t => t.date === ds && t.type === 'expense').reduce((s, t) => s + t.amount, 0) });
    });
    const ed = new Date(mon); ed.setDate(mon.getDate() + 6);
    txs = S.txs.filter(t => t.date >= mon.toISOString().slice(0, 10) && t.date <= ed.toISOString().slice(0, 10));
  } else if (rm === 'month') {
    const mk = ym(curD); txs = S.txs.filter(t => t.date.startsWith(mk));
    for (let w = 0; w < 5; w++) {
      cols.push({ l: 'T' + (w + 1), v: txs.filter(t => t.type === 'expense' && Math.floor((Number(t.date.slice(8)) - 1) / 7) === w).reduce((s, t) => s + t.amount, 0) });
    }
  } else {
    const y = String(curD.getFullYear()); txs = S.txs.filter(t => t.date.startsWith(y));
    for (let m = 1; m <= 12; m++) {
      const mk = `${y}-${String(m).padStart(2, '0')}`;
      cols.push({ l: 'T' + m, v: txs.filter(t => t.type === 'expense' && t.date.startsWith(mk)).reduce((s, t) => s + t.amount, 0) });
    }
  }
  return { txs, cols };
}

function rRep() {
  const { txs, cols } = getRep();
  const inc = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const ex = txs.filter(t => t.type === 'expense'), tot = ex.reduce((s, t) => s + t.amount, 0);
  $('repIn').textContent = fmt(inc); $('repTot').textContent = fmt(tot); $('repNet').textContent = fmt(inc - tot);

  const bc = {}, subMap = {};
  ex.forEach(t => {
    bc[t.cat] = (bc[t.cat] || 0) + t.amount;
    const sKey = t.sub || 'Chung';
    subMap[t.cat] = subMap[t.cat] || {};
    subMap[t.cat][sKey] = (subMap[t.cat][sKey] || 0) + t.amount;
  });
  const ents = Object.entries(bc).sort((a, b) => b[1] - a[1]);

  if (ct === 'bar') {
    const mx = Math.max(1, ...cols.map(c => c.v));
    $('repCh').innerHTML = '<div class="chart">' + cols.map(c =>
      `<div class="bcol"><div style="font-size:9px;color:var(--muted)">${c.v ? (S.hideAmt ? '••' : (c.v >= 1e6 ? (c.v / 1e6).toFixed(1) + 'tr' : Math.round(c.v / 1e3) + 'k')) : ''}</div>
      <div class="bar" style="height:${Math.max(4, Math.round((c.v / mx) * 82))}px"></div><div style="font-size:10px;color:var(--muted);margin-top:3px">${c.l}</div></div>`
    ).join('') + '</div>';
  } else if (!tot) {
    $('repCh').innerHTML = '<div class="empty">Chưa có chi tiêu để vẽ biểu đồ tròn.</div>';
  } else {
    const lvBtn = `<div class="seg" style="margin-bottom:10px"><button class="${pieLv === 'main' ? 'active' : ''}" onclick="pieLv='main';rRep()">Theo Danh mục mẹ</button><button class="${pieLv === 'sub' ? 'active' : ''}" onclick="pieLv='sub';rRep()">Theo Danh mục con</button></div>`;
    let items = [];
    if (pieLv === 'main') {
      items = ents.map(([id, v]) => [gc('expense', id).name, v]);
    } else {
      const subTot = {};
      ex.forEach(t => { const k = gc('expense', t.cat).name + ' › ' + (t.sub || 'Chung'); subTot[k] = (subTot[k] || 0) + t.amount; });
      items = Object.entries(subTot).sort((a, b) => b[1] - a[1]);
    }
    let a = 0;
    const segs = items.map(([, v], i) => { const p = (v / tot) * 100, s = a; a += p; return `${PAL[i % PAL.length]} ${s.toFixed(1)}% ${a.toFixed(1)}%`; }).join(',');
    $('repCh').innerHTML = lvBtn + `<div class="btw" style="gap:12px"><div class="pie" style="background:conic-gradient(${segs})"><div class="pie-c"></div></div>
      <div style="flex:1;max-height:140px;overflow-y:auto">${items.map(([lbl, v], i) => `<div style="font-size:12px;margin-bottom:3px"><span style="color:${PAL[i % PAL.length]}">●</span> ${esc(lbl)} <b>${Math.round((v / tot) * 100)}%</b></div>`).join('')}</div></div>`;
  }

  $('repCat').innerHTML = ents.length ? ents.map(([id, v], i) => {
    const c = gc('expense', id), p = Math.round((v / Math.max(1, tot)) * 100), col = PAL[i % PAL.length];
    const subs = Object.entries(subMap[id] || {}).sort((a, b) => b[1] - a[1]);
    const showSubs = subs.length > 1 || (subs.length === 1 && subs[0][0] !== 'Chung');
    const subHtml = showSubs ? subs.map(([sn, sv]) => {
      const sp = Math.round((sv / Math.max(1, tot)) * 100);
      return `<div style="margin:6px 0 0 18px"><div class="btw sub" style="font-size:12px"><span>↳ ${esc(sn)} (${sp}%)</span><span>${fmt(sv)}</span></div>
        <div class="trk" style="height:5px;margin-top:3px"><div class="fil" style="width:${Math.round((sv / Math.max(1, v)) * 100)}%;background:${col};opacity:.55"></div></div></div>`;
    }).join('') : '';
    return `<div style="margin-bottom:12px"><div class="btw" style="font-size:13px"><span>${c.icon} <b>${esc(c.name)}</b> (${p}%)</span><strong>${fmt(v)}</strong></div>
      <div class="trk"><div class="fil" style="width:${p}%;background:${col}"></div></div>${subHtml}</div>`;
  }).join('') : '<div class="empty">Chưa có chi tiêu.</div>';

  const pt = txs.filter(t => t.hasPhoto); $('pCnt').textContent = pt.length + ' ảnh';
  $('gal').innerHTML = pt.length ? pt.map(t => `<div id="gl-${t.id}"></div>`).join('') : '<div class="empty" style="grid-column:1/-1">Chưa có ảnh hóa đơn.</div>';
  pt.forEach(t => gPho(t.id, u => { const e = $('gl-' + t.id); if (e && u) e.innerHTML = `<img src="${u}" onclick="zImg('${u}')"/>`; }));
}

// 3. TÀI SẢN (Đầu tư / Cho vay / Tiết kiệm) & LƯU CHUYỂN VÍ
function setWT(t, b) { wt = t; b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active'); rWealth(); }

function rWealth() {
  if (wt === 'invest') {
    const c = S.invests.reduce((s, x) => s + x.cost, 0), cur = S.invests.reduce((s, x) => s + x.cur, 0), p = cur - c;
    $('wSum').innerHTML = `<div class="btw"><div><small class="sub">Hiện tại</small><div style="font-size:20px;font-weight:800">${fmt(cur)}</div></div><div style="text-align:right"><small class="sub">Lời / Lỗ</small><strong class="${p >= 0 ? 'amt-low' : 'amt-hi'}">${p >= 0 ? '+' : ''}${fmt(p)}</strong></div></div>`;
    $('wList').innerHTML = S.invests.length ? S.invests.map(i => {
      const d = i.cur - i.cost;
      return `<div class="card"><div class="btw"><strong>📈 ${esc(i.name)} <span class="tag">${esc(i.kind)}</span></strong><button class="chip" onclick="updInv(${i.id})">Sửa giá</button></div>
        <div class="btw sub" style="margin-top:6px"><span>Vốn: ${fmt(i.cost)}</span><span>Hiện tại: <b>${fmt(i.cur)}</b></span><b class="${d >= 0 ? 'amt-low' : 'amt-hi'}">${d >= 0 ? '+' : ''}${fmt(d)}</b></div></div>`;
    }).join('') : '<div class="empty">Chưa có khoản đầu tư.</div>';
  } else if (wt === 'loan') {
    const l = S.loans.filter(x => x.kind === 'lend' && !x.done).reduce((s, x) => s + x.amt, 0);
    const b = S.loans.filter(x => x.kind === 'borrow' && !x.done).reduce((s, x) => s + x.amt, 0);
    $('wSum').innerHTML = `<div class="g2"><div><small class="sub">Cho vay</small><div class="amt-low" style="font-size:18px;font-weight:800">${fmt(l)}</div></div><div><small class="sub">Đi vay</small><div class="amt-hi" style="font-size:18px;font-weight:800">${fmt(b)}</div></div></div>`;
    $('wList').innerHTML = S.loans.length ? S.loans.map(x =>
      `<div class="card"><div class="btw"><strong>${x.kind === 'lend' ? '🤝 Cho vay' : '💳 Đi vay'}: ${esc(x.person)}</strong><button class="chip" onclick="togLoan(${x.id})">${x.done ? '✅ Đã xong' : 'Đánh dấu xong'}</button></div>
      <div class="btw sub" style="margin-top:6px"><span>Tiền: <b>${fmt(x.amt)}</b></span><span>Hẹn: ${x.due || 'Không'}</span><span onclick="delW('loans',${x.id})" style="color:#e11d48;cursor:pointer">Xóa</span></div></div>`
    ).join('') : '<div class="empty">Chưa có khoản vay/nợ.</div>';
  } else {
    const t = S.savings.reduce((s, x) => s + x.amt, 0), it = S.savings.reduce((s, x) => s + (x.amt * (x.rate / 100) * (x.months / 12)), 0);
    $('wSum').innerHTML = `<div class="btw"><div><small class="sub">Tổng gốc</small><div style="font-size:20px;font-weight:800">${fmt(t)}</div></div><div style="text-align:right"><small class="sub">Lãi dự kiến</small><strong class="amt-low">+${fmt(it)}</strong></div></div>`;
    $('wList').innerHTML = S.savings.length ? S.savings.map(s => {
      const ir = s.amt * (s.rate / 100) * (s.months / 12), d = new Date(s.start); d.setMonth(d.getMonth() + s.months);
      return `<div class="card"><div class="btw"><strong>🏦 ${esc(s.bank)} (${s.rate}%/năm)</strong><span onclick="delW('savings',${s.id})" class="sub" style="color:#e11d48;cursor:pointer">Xóa</span></div>
        <div class="btw sub" style="margin-top:6px"><span>Gốc: <b>${fmt(s.amt)}</b></span><span>${s.months} tháng</span><b class="amt-low">+${fmt(ir)}</b></div>
        <div class="sub">Đáo hạn: ${d.toISOString().slice(0, 10)} • Tổng nhận: <b>${fmt(s.amt + ir)}</b></div></div>`;
    }).join('') : '<div class="empty">Chưa có sổ gửi lãi.</div>';
  }
}

function updInv(id) { const i = S.invests.find(x => x.id === id), v = prompt('Giá trị hiện tại:', i.cur); if (v !== null && !isNaN(Number(v))) { i.cur = Number(v); sv(); rWealth(); } else if (confirm('Xóa khoản này?')) delW('invests', id); }
function togLoan(id) { const l = S.loans.find(x => x.id === id); l.done = !l.done; sv(); rWealth(); }
function delW(k, id) { if (!confirm('Xóa?')) return; S[k] = S[k].filter(x => x.id !== id); sv(); rWealth(); }

function openWM() {
  wMode = 'wealth';
  if (wt === 'invest') { $('wMT').textContent = 'Thêm đầu tư'; $('wMB').innerHTML = `<div class="fld"><span class="lbl">Tên</span><input class="inp" id="wiN"/></div><div class="fld"><span class="lbl">Loại</span><select id="wiK"><option>Chứng khoán</option><option>Vàng</option><option>Crypto</option><option>BĐS</option><option>Quỹ mở</option></select></div><div class="g2"><div class="fld"><span class="lbl">Vốn gốc</span><input class="inp" id="wiC" type="number"/></div><div class="fld"><span class="lbl">Hiện tại</span><input class="inp" id="wiV" type="number"/></div></div>`; }
  else if (wt === 'loan') { $('wMT').textContent = 'Thêm vay / cho vay'; $('wMB').innerHTML = `<div class="fld"><span class="lbl">Loại</span><select id="wlK"><option value="lend">Mình cho vay</option><option value="borrow">Mình đi vay</option></select></div><div class="fld"><span class="lbl">Tên người</span><input class="inp" id="wlP"/></div><div class="g2"><div class="fld"><span class="lbl">Số tiền</span><input class="inp" id="wlA" type="number"/></div><div class="fld"><span class="lbl">Ngày hẹn</span><input class="inp" id="wlD" type="date"/></div></div>`; }
  else { $('wMT').textContent = 'Thêm gửi lãi tiết kiệm'; $('wMB').innerHTML = `<div class="fld"><span class="lbl">Ngân hàng</span><input class="inp" id="wsB"/></div><div class="g2"><div class="fld"><span class="lbl">Tiền gốc</span><input class="inp" id="wsA" type="number"/></div><div class="fld"><span class="lbl">Lãi %/năm</span><input class="inp" id="wsR" type="number" step="0.1"/></div></div><div class="g2"><div class="fld"><span class="lbl">Kỳ hạn (tháng)</span><input class="inp" id="wsM" type="number" value="6"/></div><div class="fld"><span class="lbl">Ngày gửi</span><input class="inp" id="wsS" type="date" value="${td()}"/></div></div>`; }
  $('wM').classList.add('show');
}
function saveW() {
  if (wMode === 'transfer') {
    const f = $('trFrom').value, t = $('trTo').value, a = Number($('trAmt').value);
    if (!a || a <= 0) return alert('Nhập số tiền chuyển hợp lệ!');
    if (f === t) return alert('Ví nguồn và ví nhận phải khác nhau!');
    S.txs.push({ id: Date.now(), type: 'transfer', amount: a, wallet: f, toWallet: t, date: $('trDate').value || td(), note: $('trNote').value.trim() });
    sv(); clM('wM'); rAll(); return;
  }
  if (wt === 'invest') S.invests.push({ id: Date.now(), name: $('wiN').value || 'Đầu tư', kind: $('wiK').value, cost: Number($('wiC').value) || 0, cur: Number($('wiV').value) || Number($('wiC').value) || 0 });
  else if (wt === 'loan') S.loans.push({ id: Date.now(), kind: $('wlK').value, person: $('wlP').value || 'Ai đó', amt: Number($('wlA').value) || 0, due: $('wlD').value, done: false });
  else S.savings.push({ id: Date.now(), bank: $('wsB').value || 'Ngân hàng', amt: Number($('wsA').value) || 0, rate: Number($('wsR').value) || 0, months: Number($('wsM').value) || 1, start: $('wsS').value || td() });
  sv(); clM('wM'); rWealth();
}

// 4. NGÂN SÁCH & NHẮC HÓA ĐƠN
function rBud() {
  const mk = ym(curD), ex = S.txs.filter(t => t.date.startsWith(mk) && t.type === 'expense');
  $('bList').innerHTML = S.budgets.length ? S.budgets.map(b => {
    const spent = ex.filter(t => b.cats.includes(t.cat)).reduce((s, t) => s + t.amount, 0), ratio = b.limit ? spent / b.limit : 0, pct = Math.min(100, Math.round(ratio * 100));
    const col = ratio > 1 ? '#ef4444' : (ratio >= 0.6 ? '#eab308' : '#22c55e');
    const st = ratio > 1 ? '🔴 Quá hạn mức!' : (ratio >= 0.6 ? '🟡 Bình thường' : '🟢 Còn nhiều');
    return `<div class="card"><div class="btw"><strong>🎯 ${esc(b.name)}</strong><span style="font-size:12px;font-weight:700">${st} <span onclick="delBud(${b.id})" style="color:#e11d48;cursor:pointer;margin-left:6px">✕</span></span></div>
      <div class="sub" style="margin:4px 0">${b.cats.map(id => gc('expense', id).icon + gc('expense', id).name).join(', ')}</div>
      <div class="btw" style="font-size:13px"><span>Đã chi: <b>${fmt(spent)}</b></span><span>Hạn mức: <b>${fmt(b.limit)}</b></span></div>
      <div class="trk"><div class="fil" style="width:${pct}%;background:${col}"></div></div></div>`;
  }).join('') : '<div class="card empty">Chưa có nhóm ngân sách. Bấm <b>+ Nhóm ngân sách</b> để chọn danh mục & đặt hạn mức!</div>';

  const curYM = ym(new Date());
  $('billList').innerHTML = S.bills.length ? S.bills.map(b =>
    `<div class="btw" style="padding:8px 0;border-bottom:1px solid var(--bd)"><div><b>${esc(b.name)}</b><div class="sub">Ngày ${b.day} hàng tháng • ${fmt(b.amt)} ${b.paidYM === curYM ? '<span class="tag">✅ Đã trả tháng này</span>' : ''}</div></div>
    <div><button class="chip" onclick="payBill(${b.id})">Trả & Ghi</button> <span onclick="delBill(${b.id})" style="color:#e11d48;cursor:pointer">✕</span></div></div>`
  ).join('') : '<div class="empty">Chưa có nhắc thanh toán hóa đơn.</div>';
}
function openBM() { selBC = []; $('bName').value = ''; $('bLim').value = ''; $('bCats').innerHTML = S.cats.expense.map(c => `<button type="button" class="chip" onclick="togBC('${c.id}',this)">${c.icon} ${esc(c.name)}</button>`).join(''); $('bM').classList.add('show'); }
function togBC(id, btn) { if (selBC.includes(id)) { selBC = selBC.filter(x => x !== id); btn.style.background = ''; btn.style.color = ''; } else { selBC.push(id); btn.style.background = 'var(--pri)'; btn.style.color = '#fff'; } }
function saveB() { const n = $('bName').value.trim() || 'Ngân sách', l = Number($('bLim').value); if (!l || !selBC.length) return alert('Nhập hạn mức và chọn ít nhất 1 danh mục!'); S.budgets.push({ id: Date.now(), name: n, limit: l, cats: selBC }); sv(); clM('bM'); rBud(); }
function delBud(id) { S.budgets = S.budgets.filter(x => x.id !== id); sv(); rBud(); }
function openBillM() { $('blCat').innerHTML = S.cats.expense.map(c => `<option value="${c.id}">${c.icon} ${esc(c.name)}</option>`).join(''); $('billM').classList.add('show'); }
function saveBill() { const n = $('blName').value.trim(), a = Number($('blAmt').value) || 0, d = Math.min(31, Math.max(1, Number($('blDay').value) || 1)); if (!n) return alert('Nhập tên hóa đơn!'); S.bills.push({ id: Date.now(), name: n, amt: a, day: d, cat: $('blCat').value, paidYM: '' }); sv(); clM('billM'); rAll(); }
function payBill(id) { const b = S.bills.find(x => x.id === id); if (!b) return; b.paidYM = ym(new Date()); S.txs.push({ id: Date.now(), type: 'expense', amount: b.amt, cat: b.cat, sub: '', wallet: S.wallets[0]?.id || '', date: td(), note: 'Thanh toán: ' + b.name }); sv(); alert('Đã thanh toán & ghi vào sổ!'); rAll(); }
function delBill(id) { S.bills = S.bills.filter(x => x.id !== id); sv(); rAll(); }
// 5. TÀI KHOẢN, DANH MỤC CON & GIAO DỊCH
function rAcc() {
  $('aGIcon').value = S.profile.icon || '🌸';
  $('aGreet').value = S.profile.greet || 'Xin chào';
  $('aColor').value = S.profile.color || '#ff6b9d';
  $('aFont').value = S.profile.font || "'Nunito',sans-serif";
  $('aBank').value = S.profile.bank || 'mb';
  $('aDark').checked = !!S.profile.dark;
  $('pinBtn').textContent = S.profile.pin ? 'Đang bật (Đổi/Tắt)' : 'Chưa bật';

  $('aWals').innerHTML = S.wallets.length ? S.wallets.map(w =>
    `<div class="btw" style="padding:5px 0"><span>${w.icon} ${esc(w.name)} (<b>${fmt(wBal(w.id))}</b>)</span><span onclick="delWal('${w.id}')" style="color:#e11d48;cursor:pointer">Xóa</span></div>`
  ).join('') : '<div class="sub">Chưa có ví nào.</div>';

  $('aCats').innerHTML = S.cats.expense.map(c =>
    `<div style="padding:6px 0;border-bottom:1px solid var(--bd)"><div class="btw"><span>${c.icon} <b>${esc(c.name)}</b></span><div><button class="chip" onclick="addSub('${c.id}')">+ Con</button> <span onclick="delCat('${c.id}')" style="color:#e11d48;cursor:pointer">✕</span></div></div>
    <div class="sub" style="margin-top:3px">${(c.subs || []).map(s => `<span class="tag" style="margin-right:4px">${esc(s)} <b onclick="delSub('${c.id}','${esc(s)}')">×</b></span>`).join('') || 'Chưa có danh mục con'}</div></div>`
  ).join('');
}

function saveProf() {
  S.profile.icon = $('aGIcon').value || '🌸';
  S.profile.greet = $('aGreet').value || 'Xin chào';
  S.profile.font = $('aFont').value;
  S.profile.bank = $('aBank').value;
  S.profile.dark = $('aDark').checked;
  sv(); rAll();
}
function setCol(c) { S.profile.color = c; sv(); rAll(); }
function cfgPin() {
  const p = prompt('Nhập mã PIN 4 số (để trống để tắt):', S.profile.pin || '');
  if (p === null) return;
  if (p && !/^\d{4}$/.test(p)) return alert('PIN phải gồm đúng 4 chữ số!');
  S.profile.pin = p; sv(); rAcc();
}
function addWal() {
  const n = prompt('Tên ví mới (VD: Tiền mặt, Vietcombank, MoMo):'); if (!n) return;
  const ic = prompt('Icon ví:', '💳') || '💳';
  const i = Number(prompt('Số dư ban đầu (VNĐ):', '0')) || 0;
  S.wallets.push({ id: 'w' + Date.now(), name: n, icon: ic, init: i }); sv(); rAll();
}
function delWal(id) { if (!confirm('Xóa ví này?')) return; S.wallets = S.wallets.filter(x => x.id !== id); sv(); rAll(); }
function addCat() {
  const n = prompt('Tên danh mục chính:'); if (!n) return;
  const ic = prompt('Icon:', '🎀') || '🎀';
  S.cats.expense.push({ id: 'c' + Date.now(), name: n, icon: ic, subs: [] }); sv(); rAll();
}
function delCat(id) { if (!confirm('Xóa danh mục?')) return; S.cats.expense = S.cats.expense.filter(x => x.id !== id); sv(); rAll(); }
function addSub(cid) {
  const n = prompt('Tên danh mục con:'); if (!n) return;
  const c = S.cats.expense.find(x => x.id === cid);
  if (c) { c.subs = c.subs || []; c.subs.push(n); sv(); if (pg === 'account') rAcc(); else rSubs(); }
}
function delSub(cid, s) { const c = S.cats.expense.find(x => x.id === cid); if (c) { c.subs = c.subs.filter(x => x !== s); sv(); rAcc(); } }

function rCats() {
  $('fCats').innerHTML = S.cats[tt].map(c =>
    `<button type="button" class="cbtn ${c.id === tc ? 'active' : ''}" onclick="tc='${c.id}';ts='';rCats()"><span style="font-size:18px">${c.icon}</span><span>${esc(c.name)}</span></button>`
  ).join('');
  rSubs();
}
function rSubs() {
  const w = $('fSubWrap'); if (tt !== 'expense') { w.style.display = 'none'; return; }
  w.style.display = 'block'; const c = gc('expense', tc);
  $('fSubs').innerHTML = (c.subs || []).map(s =>
    `<button type="button" class="chip" style="${ts === s ? 'background:var(--pri);color:#fff' : ''}" onclick="ts=ts==='${esc(s)}'?'':'${esc(s)}';rSubs()">${esc(s)}</button>`
  ).join('');
}
function setTT(t) { tt = t; $('bExp').classList.toggle('active', t === 'expense'); $('bInc').classList.toggle('active', t === 'income'); tc = S.cats[t][0].id; ts = ''; rCats(); }
function qA(v) { $('fAmt').value = (Number($('fAmt').value) || 0) + v; }
function fillWalSel(val) {
  $('fWal').innerHTML = (S.wallets.length ? S.wallets.map(w => `<option value="${w.id}">${w.icon} ${esc(w.name)}</option>`).join('') : '') + '<option value="">Không chọn ví</option>';
  if (val !== undefined) $('fWal').value = val;
}
function openTx(pre = null) {
  edId = null; curP = null; qrP = pre?.qr || null;
  $('txT').textContent = qrP ? 'Xác nhận VietQR' : 'Ghi giao dịch';
  setTT(pre?.type || 'expense'); fillWalSel(S.wallets[0]?.id || '');
  $('fAmt').value = pre?.amount || ''; $('fDate').value = td(); $('fNote').value = pre?.note || '';
  $('bDel').style.display = 'none'; $('pPrev').style.display = 'none'; $('bOCR').disabled = true; $('ocrM').textContent = ''; $('rcptInp').value = '';
  if (qrP) {
    $('qrInf').style.display = 'block'; $('bPay').style.display = 'block';
    $('qrInf').innerHTML = `<div class="btw"><b>${qrP.bankName} - ${qrP.acc}</b><button class="chip" onclick="navigator.clipboard?.writeText('${qrP.acc}')">Copy STK</button></div>`;
  } else { $('qrInf').style.display = 'none'; $('bPay').style.display = 'none'; }
  $('txM').classList.add('show');
}
function openEd(id) {
  const t = S.txs.find(x => x.id === id); if (!t) return;
  edId = id; qrP = null; curP = null; $('txT').textContent = 'Sửa giao dịch';
  setTT(t.type); tc = t.cat; ts = t.sub || ''; rCats(); fillWalSel(t.wallet || '');
  $('fAmt').value = t.amount; $('fDate').value = t.date; $('fNote').value = t.note || '';
  $('qrInf').style.display = 'none'; $('bPay').style.display = 'none'; $('bDel').style.display = 'block'; $('pPrev').style.display = 'none'; $('bOCR').disabled = true;
  if (t.hasPhoto) gPho(t.id, u => { if (u) { curP = u; $('pPrev').src = u; $('pPrev').style.display = 'inline-block'; $('bOCR').disabled = false; } });
  $('txM').classList.add('show');
}
function saveTx() {
  const a = Number($('fAmt').value); if (!a || a <= 0) return alert('Nhập số tiền hợp lệ!');
  const item = { id: edId || Date.now(), type: tt, amount: a, cat: tc, sub: ts, wallet: $('fWal').value, date: $('fDate').value || td(), note: $('fNote').value.trim(), hasPhoto: !!curP, isQR: !!(qrP || (edId && S.txs.find(x => x.id === edId)?.isQR)) };
  if (edId) S.txs = S.txs.map(x => x.id === edId ? item : x); else S.txs.push(item);
  pPho(item.id, curP); sv(); clM('txM'); rAll(); return item;
}
function savePay() {
  const s = saveTx(); if (!s || !qrP) return;
  location.href = `https://dl.vietqr.io/pay?app=${S.profile.bank || 'mb'}&ba=${qrP.acc}@${qrP.bankId || qrP.bin}&am=${s.amount}&tn=${encodeURIComponent(s.note || 'Chuyen khoan')}`;
}
function delTx() { if (!confirm('Xóa giao dịch?')) return; S.txs = S.txs.filter(x => x.id !== edId); pPho(edId, null); sv(); clM('txM'); rAll(); }

// 6. ẢNH HÓA ĐƠN (OCR) & VIETQR
$('rcptInp').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, 700 / im.width), c = document.createElement('canvas');
      c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      curP = c.toDataURL('image/jpeg', .72); $('pPrev').src = curP; $('pPrev').style.display = 'inline-block'; $('bOCR').disabled = false;
    };
    im.src = ev.target.result;
  };
  r.readAsDataURL(f);
};
async function runOCR() {
  if (!curP) return; $('ocrM').textContent = '⏳ Đang đọc hóa đơn...';
  try {
    if (!window.Tesseract) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const { data: { text } } = await Tesseract.recognize(curP, 'eng');
    let ns = [];
    text.split('\n').forEach(l => (l.match(/\d{1,3}(?:[.,]\d{3})+(?!\d)|\d{4,8}/g) || []).forEach(m => { const v = Number(m.replace(/[.,]/g, '')); if (v >= 1000 && v <= 2e8) ns.push({ v, p: /total|tong|cong|thanh|tien|vnd/i.test(l) }); }));
    const best = (ns.filter(x => x.p).sort((a, b) => b.v - a.v)[0] || ns.sort((a, b) => b.v - a.v)[0])?.v || 0;
    if (best) { $('fAmt').value = best; $('ocrM').textContent = '✅ Đọc được: ' + fmtRaw(best); } else $('ocrM').textContent = '⚠️ Không rõ số tiền, nhập tay nhé.';
  } catch { $('ocrM').textContent = '❌ Lỗi đọc ảnh.'; }
}

function pTLV(s) { const o = {}; let i = 0; while (i + 4 <= s.length) { const k = s.slice(i, i + 2), l = parseInt(s.slice(i + 2, i + 4), 10); if (isNaN(l) || l <= 0 || i + 4 + l > s.length) break; o[k] = s.slice(i + 4, i + 4 + l); i += 4 + l; } return o; }
function decQR(raw) {
  const t = pTLV(raw); if (!t['38']) return null;
  const t38 = pTLV(t['38']), t01 = t38['01'] ? pTLV(t38['01']) : {}, bin = t01['00'] || '', acc = t01['01'] || '';
  if (!acc) return null;
  const t62 = t['62'] ? pTLV(t['62']) : {}, bk = BANKS[bin] || ['Bank ' + bin, ''];
  return { bin, bankName: bk[0], bankId: bk[1], acc, amount: t['54'] ? parseInt(t['54'], 10) : '', note: t62['08'] || t62['05'] || '' };
}
async function openQR() {
  $('qrM').classList.add('show');
  try {
    qrS = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    $('qrV').srcObject = qrS; await $('qrV').play();
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const tick = () => {
      if ($('qrV').readyState === 4) {
        c.width = $('qrV').videoWidth; c.height = $('qrV').videoHeight; x.drawImage($('qrV'), 0, 0);
        const cd = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        const p = cd ? decQR(cd.data) : null;
        if (p) { clQR(); return openTx({ type: 'expense', amount: p.amount, note: p.note || `CK ${p.bankName} ${p.acc}`, qr: p }); }
      }
      qrR = requestAnimationFrame(tick);
    };
    qrR = requestAnimationFrame(tick);
  } catch { $('qrMsg').textContent = 'Không mở được camera, hãy chọn ảnh QR bên dưới.'; }
}
function clQR() { if (qrR) cancelAnimationFrame(qrR); if (qrS) qrS.getTracks().forEach(t => t.stop()); qrS = null; clM('qrM'); }
function scanQRF(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const cd = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      const p = cd ? decQR(cd.data) : null;
      if (p) { clQR(); openTx({ type: 'expense', amount: p.amount, note: p.note || `CK ${p.bankName} ${p.acc}`, qr: p }); }
      else alert('Không thấy mã VietQR hợp lệ.');
    };
    im.src = ev.target.result;
  };
  r.readAsDataURL(f);
}

// 7. NHẬP / XUẤT EXCEL (.xlsx) & SAO LƯU
function dlSampleXLS() {
  const sample = [
    { Ngay: td(), Loai: 'Chi', DanhMuc: 'Ăn uống', DanhMucCon: 'Trà sữa', Vi: 'Tiền mặt', SoTien: 45000, GhiChu: 'Mua trà sữa' },
    { Ngay: td(), Loai: 'Chi', DanhMuc: 'Hóa đơn', DanhMucCon: 'Điện', Vi: 'Ngân hàng', SoTien: 650000, GhiChu: 'Tiền điện tháng' },
    { Ngay: td(), Loai: 'Thu', DanhMuc: 'Lương', DanhMucCon: '', Vi: 'Ngân hàng', SoTien: 15000000, GhiChu: 'Lương tháng' }
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sample), 'MauHoaDon');
  XLSX.writeFile(wb, 'mau-nhap-hoa-don.xlsx');
}
function parseXDate(v) {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}-${String(v.getDate()).padStart(2,'0')}`;
  const s = String(v || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}` : td();
}
function impXLS(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array', cellDates: true });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      let cnt = 0;
      rows.forEach((row, idx) => {
        const amt = Number(String(row.SoTien || row['Số tiền'] || 0).replace(/[.,đ\s]/g, ''));
        if (!amt) return;
        const loai = String(row.Loai || row['Loại'] || 'Chi').toLowerCase();
        const type = loai.includes('thu') ? 'income' : 'expense';
        const cName = String(row.DanhMuc || row['Danh mục'] || '').trim();
        let catObj = S.cats[type].find(c => c.name.toLowerCase() === cName.toLowerCase());
        const cat = catObj ? catObj.id : (type === 'expense' ? 'other' : 'oin');
        const sub = String(row.DanhMucCon || row['Danh mục con'] || '').trim();
        const wName = String(row.Vi || row['Ví'] || '').trim();
        let walId = '';
        if (wName) {
          let w = S.wallets.find(x => x.name.toLowerCase() === wName.toLowerCase());
          if (!w) { w = { id: 'w' + Date.now() + idx, name: wName, icon: '💳', init: 0 }; S.wallets.push(w); }
          walId = w.id;
        }
        S.txs.push({ id: Date.now() + idx, type, amount: amt, cat, sub, wallet: walId, date: parseXDate(row.Ngay || row['Ngày']), note: String(row.GhiChu || row['Ghi chú'] || '') });
        cnt++;
      });
      sv(); rAll(); alert(`Đã nhập thành công ${cnt} giao dịch từ Excel!`);
    } catch { alert('Không đọc được file Excel. Hãy tải "Excel mẫu" để xem đúng tên cột!'); }
    e.target.value = '';
  };
  r.readAsArrayBuffer(f);
}
function expTxXLS() {
  const rows = S.txs.map(t => {
    const w1 = S.wallets.find(w => w.id === t.wallet)?.name || '', w2 = S.wallets.find(w => w.id === t.toWallet)?.name || '';
    return {
      Ngay: t.date, Loai: t.type === 'transfer' ? 'Chuyển ví' : (t.type === 'expense' ? 'Chi' : 'Thu'),
      DanhMuc: t.type === 'transfer' ? 'Chuyển ví' : gc(t.type, t.cat).name, DanhMucCon: t.sub || '',
      Vi: t.type === 'transfer' ? `${w1} -> ${w2}` : w1, SoTien: t.amount, GhiChu: t.note || ''
    };
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'GiaoDich');
  XLSX.writeFile(wb, `giao-dich-${td()}.xlsx`);
}
function expRepXLS() {
  const { txs } = getRep(), ex = txs.filter(t => t.type === 'expense'), tot = ex.reduce((s, t) => s + t.amount, 0);
  const bc = {}, subBc = {};
  ex.forEach(t => {
    bc[t.cat] = (bc[t.cat] || 0) + t.amount;
    const sk = `${gc('expense', t.cat).name}|${t.sub || 'Chung'}`;
    subBc[sk] = (subBc[sk] || 0) + t.amount;
  });
  const mainRows = Object.entries(bc).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({ DanhMucMe: gc('expense', id).name, SoTien: v, TyLe: tot ? ((v / tot) * 100).toFixed(1) + '%' : '0%' }));
  const subRows = Object.entries(subBc).sort((a, b) => b[1] - a[1]).map(([k, v]) => { const [m, s] = k.split('|'); return { DanhMucMe: m, DanhMucCon: s, SoTien: v, TyLe: tot ? ((v / tot) * 100).toFixed(1) + '%' : '0%' }; });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mainRows), 'ThongKeMucMe');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(subRows), 'ThongKeMucCon');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txs.map(t => ({ Ngay: t.date, Loai: t.type, DanhMuc: gc(t.type, t.cat).name, DanhMucCon: t.sub || '', SoTien: t.amount, GhiChu: t.note || '' }))), 'ChiTiet');
  XLSX.writeFile(wb, `bao-cao-${td()}.xlsx`);
}
function bakJSON() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `so-chi-tieu-${td()}.json`; a.click(); }
function resJSON(e) { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = ev => { try { S = Object.assign({}, DEF, JSON.parse(ev.target.result)); sv(); rAll(); alert('Khôi phục thành công!'); } catch { alert('File lỗi!'); } }; r.readAsText(f); }
function clrAll() { if (!confirm('Xóa toàn bộ dữ liệu?')) return; localStorage.removeItem('cute_money_v3'); indexedDB.deleteDatabase('cute_photos_db'); location.reload(); }

rAll();
