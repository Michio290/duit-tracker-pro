/* ===== CANVAS ANIMATED BACKGROUND (BLUE THEME) ===== */
(function () {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  let W, H, orbs;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    orbs = [
      { x: W * 0.15, y: H * 0.2,  r: 380, dx:  0.18, dy:  0.10, color: 'rgba(59,130,246,',  alpha: 0.12 },
      { x: W * 0.75, y: H * 0.7,  r: 320, dx: -0.12, dy:  0.15, color: 'rgba(6,182,212,',   alpha: 0.10 },
      { x: W * 0.5,  y: H * 0.5,  r: 280, dx:  0.09, dy: -0.14, color: 'rgba(99,102,241,',  alpha: 0.08 },
      { x: W * 0.85, y: H * 0.15, r: 220, dx: -0.15, dy:  0.08, color: 'rgba(37,99,235,',   alpha: 0.07 },
    ];
  }
  resize(); window.addEventListener('resize', resize);

  function draw() {
    ctx.clearRect(0, 0, W, H);
    orbs.forEach(o => {
      o.x += o.dx; o.y += o.dy;
      if (o.x < -o.r || o.x > W + o.r) o.dx *= -1;
      if (o.y < -o.r || o.y > H + o.r) o.dy *= -1;
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      g.addColorStop(0, o.color + o.alpha + ')');
      g.addColorStop(1, o.color + '0)');
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    });
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ===== LOGIN LEFT PARTICLES ===== */
(function spawnParticles() {
  const left = document.querySelector('.login-left');
  if (!left) return;
  function makeParticle() {
    const p = document.createElement('div');
    const size = Math.random() * 4 + 2;
    const x = Math.random() * 100;
    const dur = Math.random() * 4 + 3;
    const delay = Math.random() * 5;
    p.style.cssText = `
      position:absolute;bottom:${Math.random()*30}%;left:${x}%;
      width:${size}px;height:${size}px;border-radius:50%;
      background:rgba(255,255,255,${Math.random()*0.3+0.1});
      pointer-events:none;z-index:1;
      animation:particleDrift ${dur}s ease-in ${delay}s infinite;
    `;
    left.appendChild(p);
    setTimeout(() => p.remove(), (dur + delay) * 1000 * 2);
  }
  for (let i = 0; i < 12; i++) makeParticle();
  setInterval(makeParticle, 800);
})();

/* ===== CONSTANTS ===== */
const MONTHS  = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
const CAT_OUT = ['🍜 Makanan','🚗 Transportasi','🛍 Belanja','🎮 Hiburan','❤️ Kesehatan','📋 Tagihan','🏠 Sewa','💡 Listrik/Air','📦 Lainnya'];
const CAT_IN  = ['💼 Gaji','💻 Freelance','📈 Investasi','🎁 Hadiah','📦 Lainnya'];
const CAT_EMOJI = {
  Makanan:'🍜', Transportasi:'🚗', Belanja:'🛍', Hiburan:'🎮', Kesehatan:'❤️', Tagihan:'📋', Sewa:'🏠', 'Listrik/Air':'💡', Gaji:'💼', Freelance:'💻', Investasi:'📈', Hadiah:'🎁', Lainnya:'📦'
};

/* ===== SINGLE-USER AUTH ===== */
const AUTH_KEY = 'dtp_auth';
const TX_KEY   = 'dtp_tx';
const SET_KEY  = 'dtp_settings';

function getUserAuth() { return JSON.parse(localStorage.getItem(AUTH_KEY) || '{"pin":"1234","name":"Pengguna","emoji":"👤"}'); }

function initLoginScreen() {
  const auth = getUserAuth();
  document.getElementById('login-name').textContent   = auth.name;
  document.getElementById('login-avatar').textContent = auth.emoji || '👤';
}

function doLogin() {
  const pin  = document.getElementById('pin-input').value;
  const auth = getUserAuth();
  if (pin === auth.pin) {
    const loginBtn = document.querySelector('.login-btn');
    loginBtn.textContent = '✓ Masuk...';
    loginBtn.style.background = 'linear-gradient(135deg,#10B981,#059669)';
    setTimeout(() => {
      loadUserData();
      document.getElementById('login-screen').classList.add('hidden');
      updateTopbarUser();
      renderDashboard();
      populateFilters();
    }, 400);
  } else {
    const err = document.getElementById('login-error');
    err.style.display = 'block'; err.textContent = '❌ PIN salah, coba lagi.';
    const pinInput = document.getElementById('pin-input');
    pinInput.value = '';
    // shake animation
    pinInput.style.animation = 'none';
    pinInput.offsetHeight; // reflow
    pinInput.style.animation = 'pinShake 0.4s cubic-bezier(.36,.07,.19,.97) both';
    setTimeout(() => { pinInput.style.animation = ''; pinInput.focus(); }, 450);
  }
}

function logout() {
  const auth = getUserAuth();
  if (!confirm('Keluar dari akun ' + auth.name + '?')) return;
  document.getElementById('pin-input').value = '';
  document.getElementById('login-error').style.display = 'none';
  initLoginScreen(); document.getElementById('login-screen').classList.remove('hidden');
}

function updateTopbarUser() {
  const auth = getUserAuth();
  document.getElementById('topbar-username').textContent = auth.name;
  document.getElementById('topbar-avatar').textContent   = auth.emoji || '👤';
}

/* ===== STATE ===== */
let transactions   = [];
let settings       = {};
let selectedSheets = { tx: true, summary: true, cat: true, ratio: true };
let chartCat       = null, chartTrend = null;

function loadUserData() {
  const savedTx = localStorage.getItem(TX_KEY);
  if (savedTx) {
    transactions = JSON.parse(savedTx);
  } else {
    // Injeksi data Gaji 1.2jt yang dibagi dua sesuai permintaan saat pertama kali dibuka
    const today = new Date().toISOString().split('T')[0];
    transactions = [
      { id: Date.now() - 1000, type: 'in', cat: 'Gaji', desc: 'Gaji Bulanan', amount: 1000000, date: today, ratio: 'in', wallet: 'mbanking' },
      { id: Date.now(), type: 'in', cat: 'Gaji', desc: 'Uang Saku', amount: 200000, date: today, ratio: 'in', wallet: 'dompet' }
    ];
    save();
  }
  settings = JSON.parse(localStorage.getItem(SET_KEY) || '{"budget":0,"reminders":{}}');
  settings.name = getUserAuth().name;
}

function save() {
  localStorage.setItem(TX_KEY,  JSON.stringify(transactions));
  localStorage.setItem(SET_KEY, JSON.stringify(settings));
}

/* ===== FORMATTERS ===== */
function fmt(n)      { return 'Rp ' + Math.round(n).toLocaleString('id-ID'); }
function fmtShort(n) {
  if (n >= 1000000) return 'Rp ' + (n / 1000000).toFixed(1) + 'jt';
  if (n >= 1000)    return 'Rp ' + (n / 1000).toFixed(0) + 'rb';
  return 'Rp ' + Math.round(n);
}
function formatInputRupiah(el) {
  let val = el.value.replace(/[^0-9]/g, '');
  if (val !== '') { el.value = parseInt(val, 10).toLocaleString('id-ID'); } else { el.value = ''; }
}

function updateDate() {
  const el = document.getElementById('topbar-date');
  if(!el) return;
  function renderTime() {
    const d    = new Date();
    const hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
    const bln  = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const tanggal = hari[d.getDay()] + ', ' + d.getDate() + ' ' + bln[d.getMonth()] + ' ' + d.getFullYear();
    const jam = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    el.innerHTML = tanggal + ' &nbsp;|&nbsp; <strong>' + jam + '</strong>';
  }
  renderTime(); setInterval(renderTime, 1000);
}

/* ===== NAVIGATION ===== */
function showPage(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  if (btn) btn.classList.add('active');
  if (id === 'dashboard')  renderDashboard();
  if (id === 'riwayat')    { populateFilters(); renderHistory(); }
  if (id === 'analisa')    renderAnalisa();
  if (id === 'ekspor')     { populateFilters(); renderExportStats(); }
  if (id === 'pengaturan') loadSettings();
}

/* ===== CATEGORIES ===== */
function updateCatOptions() {
  const type = document.getElementById('inp-type').value;
  document.getElementById('inp-cat').innerHTML = (type === 'out' ? CAT_OUT : CAT_IN).map(c => `<option value="${c.replace(/^.+?\s/, '')}">${c}</option>`).join('');
  document.getElementById('ratio-group').style.display = type === 'out' ? '' : 'none';
}

/* ===== ADD TRANSACTION ===== */
function addTransaction() {
  const type   = document.getElementById('inp-type').value;
  const wallet = document.getElementById('inp-wallet').value;
  const cat    = document.getElementById('inp-cat').value;
  const desc   = document.getElementById('inp-desc').value.trim();
  const amountRaw = document.getElementById('inp-amount').value.replace(/\./g, '');
  const amount = parseFloat(amountRaw);
  const date   = document.getElementById('inp-date').value;
  const ratio  = type === 'in' ? 'in' : document.getElementById('inp-ratio').value;

  if (!desc || !amount || !date || isNaN(amount) || amount <= 0) {
    showMsg('catat-msg', '⚠️ Lengkapi semua kolom!', 'error'); return;
  }
  transactions.unshift({ id: Date.now(), type, wallet, cat, desc, amount, date, ratio });
  save();
  document.getElementById('inp-desc').value   = '';
  document.getElementById('inp-amount').value = '';
  showMsg('catat-msg', '✅ Transaksi berhasil disimpan!', 'success');
  setTimeout(() => { document.getElementById('catat-msg').style.display = 'none'; }, 2000);
}

function showMsg(id, text, type) {
  const el = document.getElementById(id);
  el.textContent = text; el.className = 'msg ' + type; el.style.display = 'block';
}

/* ===== DASHBOARD ===== */
function renderDashboard() {
  const now  = new Date();
  const txM  = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  
  // Calculate total, mbanking, and dompet balances
  const income  = txM.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0);
  const expense = txM.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  const balMbanking = txM.filter(t => t.wallet === 'mbanking').reduce((s, t) => s + (t.type === 'in' ? t.amount : -t.amount), 0);
  const balDompet   = txM.filter(t => t.wallet === 'dompet').reduce((s, t) => s + (t.type === 'in' ? t.amount : -t.amount), 0);

  document.getElementById('metrics').innerHTML = [
    { icon:'💰', label:'Total Saldo',     val: fmtShort(Math.abs(balance)), color: balance >= 0 ? '#10B981' : '#EF4444', bg: balance >= 0 ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',   border: balance >= 0 ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)' },
    { icon:'🏦', label:'Saldo M-Banking', val: fmtShort(balMbanking),       color:'#3B82F6',                            bg:'rgba(59,130,246,0.08)',  border:'rgba(59,130,246,0.12)' },
    { icon:'👛', label:'Saldo Dompet',    val: fmtShort(balDompet),         color:'#F59E0B',                            bg:'rgba(245,158,11,0.08)',  border:'rgba(245,158,11,0.12)' },
    { icon:'📉', label:'Total Keluar',    val: fmtShort(expense),           color:'#EF4444',                            bg:'rgba(239,68,68,0.08)',   border:'rgba(239,68,68,0.12)' },
  ].map(m => `
    <div class="metric glass" style="border-color:${m.border}">
      <div class="metric-icon" style="background:${m.bg};border-color:${m.border}">${m.icon}</div>
      <div class="metric-label">${m.label}</div>
      <div class="metric-value" style="color:${m.color}">${m.val}</div>
    </div>`).join('');

  // Donut chart
  const catMap = {};
  txM.filter(t => t.type === 'out').forEach(t => { catMap[t.cat] = (catMap[t.cat] || 0) + t.amount; });
  const cats   = Object.keys(catMap);
  const colors = ['#3B82F6','#06B6D4','#6366F1','#EF4444','#F59E0B','#10B981','#8B5CF6','#EC4899','#14B8A6'];
  if (chartCat) chartCat.destroy();
  chartCat = new Chart(document.getElementById('chartCat'), {
    type: 'doughnut',
    data: { labels: cats.length ? cats : ['Belum ada data'], datasets: [{ data: cats.length ? cats.map(c => catMap[c]) : [1], backgroundColor: cats.length ? colors.slice(0, cats.length) : ['rgba(255,255,255,0.08)'], borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 11, family: 'Instrument Sans' }, boxWidth: 10, padding: 14 } } } }
  });

  // Bar chart tren 6 bulan
  const tL = [], tI = [], tO = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    tL.push(MONTHS[d.getMonth()] + ' ' + d.getFullYear());
    const txs = transactions.filter(t => { const td = new Date(t.date); return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear(); });
    tI.push(txs.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0));
    tO.push(txs.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0));
  }
  if (chartTrend) chartTrend.destroy();
  chartTrend = new Chart(document.getElementById('chartTrend'), {
    type: 'bar',
    data: { labels: tL, datasets: [ { label: 'Pemasukan', data: tI, backgroundColor: 'rgba(16,185,129,0.7)', borderRadius: 6, borderSkipped: false }, { label: 'Pengeluaran', data: tO, backgroundColor: 'rgba(239,68,68,0.7)', borderRadius: 6, borderSkipped: false } ]},
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { font: { size: 11, family: 'Instrument Sans' }, boxWidth: 10, padding: 14 } } }, scales: { x: { grid: { display: false } }, y: { ticks: { callback: v => fmtShort(v) }, grid: { color: 'rgba(255,255,255,0.04)' } } } }
  });

  // Ratio bar
  const needs = txM.filter(t => t.type === 'out' && t.ratio === 'needs').reduce((s, t) => s + t.amount, 0);
  const wants = txM.filter(t => t.type === 'out' && t.ratio === 'wants').reduce((s, t) => s + t.amount, 0);
  const svgs  = txM.filter(t => t.type === 'out' && t.ratio === 'savings').reduce((s, t) => s + t.amount, 0);
  const tot   = (needs + wants + svgs) || 1;
  const pN = Math.round(needs / tot * 100), pW = Math.round(wants / tot * 100), pS = 100 - pN - pW;
  document.getElementById('ratioBar').innerHTML = `<div class="ratio-seg" style="width:${pN}%;background:var(--primary)"></div><div class="ratio-seg" style="width:${pW}%;background:var(--amber)"></div><div class="ratio-seg" style="width:${pS}%;background:var(--green)"></div>`;
  document.getElementById('rl-needs').textContent   = `Kebutuhan ${pN}%`;
  document.getElementById('rl-wants').textContent   = `Keinginan ${pW}%`;
  document.getElementById('rl-savings').textContent = `Tabungan ${pS}%`;

  const tipEl = document.getElementById('ratio-tip');
  tipEl.textContent = pN > 50 ? '⚠️ Kebutuhan melebihi 50% — evaluasi pengeluaran rutin.' : pW > 30 ? '⚠️ Keinginan melebihi 30% — kurangi pengeluaran tidak wajib.' : pS >= 20 ? '✅ Rasio keuanganmu sudah ideal! Pertahankan terus.' : '💡 Tingkatkan porsi tabungan ke minimal 20%.';
  tipEl.style.display = 'block';

  document.getElementById('recent-list').innerHTML = transactions.slice(0, 5).length ? transactions.slice(0, 5).map(t => txRow(t)).join('') : '<div class="empty"><div class="empty-icon">📭</div><p>Belum ada transaksi</p></div>';
}

/* ===== TX ROW ===== */
function txRow(t) {
  const em  = CAT_EMOJI[t.cat] || '📦';
  const ibg = t.type === 'out' ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)';
  const rl  = t.ratio === 'needs' ? 'Kebutuhan' : t.ratio === 'wants' ? 'Keinginan' : t.ratio === 'savings' ? 'Tabungan' : 'Pemasukan';
  const wal = t.wallet === 'mbanking' ? '🏦 M-Banking' : '👛 Dompet';
  return `<div class="tx-item">
    <div class="tx-left">
      <div class="tx-icon" style="background:${ibg}">${em}</div>
      <div>
        <div class="tx-name">${t.desc} <span style="font-size:10px;color:var(--gray-mid);font-weight:normal">(${wal})</span></div>
        <div class="tx-meta">${t.cat} · ${t.date} · <span class="badge badge-${t.ratio}">${rl}</span></div>
      </div>
    </div>
    <div class="tx-right">
      <div class="tx-amt ${t.type}">${t.type === 'out' ? '-' : '+'}${fmt(t.amount)}</div>
      <button class="tx-del" onclick="deleteTx(${t.id})">🗑️</button>
    </div>
  </div>`;
}

function deleteTx(id) {
  if (!confirm('Hapus transaksi ini?')) return;
  transactions = transactions.filter(t => t.id !== id); save();
  const pg = document.querySelector('.page.active').id.replace('page-', '');
  if (pg === 'dashboard') renderDashboard();
  if (pg === 'riwayat')   renderHistory();
  if (pg === 'analisa')   renderAnalisa();
}

/* ===== FILTERS ===== */
function populateFilters() {
  ['fil-month-h', 'fil-month-e'].forEach(id => {
    const sel = document.getElementById(id); if (!sel) return;
    const seen = new Set();
    transactions.forEach(t => { const d = new Date(t.date); seen.add(d.getFullYear() + '-' + (d.getMonth() + 1)); });
    sel.innerHTML = '<option value="all">Semua bulan</option>';
    [...seen].sort().reverse().forEach(k => {
      const [y, m] = k.split('-'); const o = document.createElement('option');
      o.value = k; o.textContent = MONTHS[parseInt(m) - 1] + ' ' + y; sel.appendChild(o);
    });
  });
  const catSel = document.getElementById('fil-cat-h');
  if (catSel) {
    const cats = [...new Set(transactions.map(t => t.cat))].sort();
    catSel.innerHTML = '<option value="all">Semua kategori</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');
  }
}

function getFiltered(mId = 'fil-month-h', tId = 'fil-type-h', cId = 'fil-cat-h', wId = 'fil-wallet-h', search = '') {
  const m   = document.getElementById(mId)?.value || 'all';
  const tp  = document.getElementById(tId)?.value || 'all';
  const cat = cId ? (document.getElementById(cId)?.value || 'all') : 'all';
  const wal = wId ? (document.getElementById(wId)?.value || 'all') : 'all';
  return transactions.filter(t => {
    const d  = new Date(t.date), mk = d.getFullYear() + '-' + (d.getMonth() + 1);
    if (m   !== 'all' && mk     !== m)   return false;
    if (tp  !== 'all' && t.type !== tp)  return false;
    if (cat !== 'all' && t.cat  !== cat) return false;
    if (wal !== 'all' && t.wallet !== wal) return false;
    if (search && !t.desc.toLowerCase().includes(search.toLowerCase()) && !t.cat.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
}

function renderHistory() {
  const search = document.getElementById('search-input')?.value || '';
  const data   = getFiltered('fil-month-h', 'fil-type-h', 'fil-cat-h', 'fil-wallet-h', search);
  document.getElementById('history-list').innerHTML = data.length ? data.map(t => txRow(t)).join('') : '<div class="empty"><div class="empty-icon">🔍</div><p>Tidak ada transaksi yang cocok</p></div>';
  const out = data.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0);
  const inp = data.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0);
  document.getElementById('history-total').innerHTML = `<span style="color:var(--red)">Out: ${fmt(out)}</span> &nbsp;|&nbsp; <span style="color:var(--green)">In: ${fmt(inp)}</span> &nbsp;|&nbsp; ${data.length} transaksi`;
}

/* ===== ANALISA ===== */
function renderAnalisa() {
  const byMonth = {};
  transactions.forEach(t => {
    const d = new Date(t.date), key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    if (!byMonth[key]) byMonth[key] = { label: MONTHS[d.getMonth()] + ' ' + d.getFullYear(), in: 0, out: 0 };
    if (t.type === 'in') byMonth[key].in += t.amount; else byMonth[key].out += t.amount;
  });
  document.getElementById('monthly-tbody').innerHTML = Object.keys(byMonth).sort().reverse().map(k => {
    const b = byMonth[k], s = b.in - b.out, ok = s >= 0;
    return `<tr><td style="font-weight:600;color:#DDD">${b.label}</td><td style="color:var(--green)">${fmt(b.in)}</td><td style="color:var(--red)">${fmt(b.out)}</td><td style="color:${ok ? '#10B981' : '#EF4444'};font-weight:700">${fmt(Math.abs(s))}</td><td><span class="badge" style="background:${ok ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'};color:${ok ? '#10B981' : '#EF4444'}">${ok ? 'Surplus' : 'Defisit'}</span></td></tr>`;
  }).join('') || '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--gray-mid)">Belum ada data</td></tr>';

  const catMap = {}; transactions.filter(t => t.type === 'out').forEach(t => { catMap[t.cat] = (catMap[t.cat] || 0) + t.amount; });
  const tops = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 5); const maxV = tops[0]?.[1] || 1;
  document.getElementById('top-spending').innerHTML = tops.length ? tops.map(([cat, amt], i) => `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px"><span style="font-weight:600;color:#DDD">${i + 1}. ${CAT_EMOJI[cat] || '📦'} ${cat}</span><span style="color:var(--red)">${fmt(amt)}</span></div><div style="height:6px;background:rgba(255,255,255,0.05);border-radius:3px;overflow:hidden"><div style="height:100%;width:${Math.round(amt / maxV * 100)}%;background:linear-gradient(90deg,#EF4444,#F59E0B);border-radius:3px;transition:width 0.6s"></div></div></div>`).join('') : '<div class="empty"><p>Belum ada data</p></div>';

  const needs = transactions.filter(t => t.type === 'out' && t.ratio === 'needs').reduce((s, t) => s + t.amount, 0), wants = transactions.filter(t => t.type === 'out' && t.ratio === 'wants').reduce((s, t) => s + t.amount, 0), svgs  = transactions.filter(t => t.type === 'out' && t.ratio === 'savings').reduce((s, t) => s + t.amount, 0), tot   = (needs + wants + svgs) || 1;
  document.getElementById('ratio-analisa').innerHTML = [ { label: 'Kebutuhan', amt: needs, target: 50, color: '#3B82F6', ok: needs / tot * 100 <= 50 }, { label: 'Keinginan', amt: wants, target: 30, color: '#F59E0B', ok: wants / tot * 100 <= 30 }, { label: 'Tabungan',  amt: svgs,  target: 20, color: '#10B981', ok: svgs  / tot * 100 >= 20 } ].map(item => {
    const pct = Math.round(item.amt / tot * 100);
    return `<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:14px;padding:14px;margin-bottom:10px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-weight:600;color:${item.color};font-size:13px">${item.label}</span><span style="font-size:11px;font-weight:700;color:${item.ok ? '#10B981' : '#EF4444'}">${item.ok ? '✅ Aman' : '⚠️ Perlu perhatian'}</span></div><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--gray-mid);margin-bottom:7px"><span>Aktual: <strong style="color:#DDD">${pct}%</strong></span><span>Target: <strong style="color:#DDD">${item.target}%</strong></span></div><div style="height:6px;background:rgba(255,255,255,0.05);border-radius:3px;overflow:hidden"><div style="height:100%;width:${Math.min(pct, 100)}%;background:${item.color};border-radius:3px;transition:width 0.6s"></div></div></div>`;
  }).join('');
}

/* ===== EXPORT ===== */
function renderExportStats() {
  const m  = document.getElementById('fil-month-e')?.value || 'all'; const tp = document.getElementById('fil-type-e')?.value  || 'all';
  const data = transactions.filter(t => { const d = new Date(t.date), mk = d.getFullYear() + '-' + (d.getMonth() + 1); if (m !== 'all' && mk !== m) return false; if (tp !== 'all' && t.type !== tp) return false; return true; });
  const out = data.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0), inp = data.filter(t => t.type === 'in').reduce((s, t)  => s + t.amount, 0);
  document.getElementById('ekspor-stats').innerHTML = [ { label: 'Total transaksi', val: data.length, color: '#DDD' }, { label: 'Pengeluaran', val: fmtShort(out), color: 'var(--red)' }, { label: 'Pemasukan', val: fmtShort(inp), color: 'var(--green)' } ].map(s => `<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:10px;text-align:center"><div style="font-size:10px;color:var(--gray-mid);margin-bottom:5px;text-transform:uppercase;letter-spacing:0.05em">${s.label}</div><div style="font-size:16px;font-weight:700;color:${s.color}">${s.val}</div></div>`).join('');
  document.getElementById('fil-month-e').onchange = renderExportStats; document.getElementById('fil-type-e').onchange  = renderExportStats;
}

function toggleSheet(key, el) { selectedSheets[key] = !selectedSheets[key]; el.classList.toggle('selected', selectedSheets[key]); }

function doExport() {
  const m = document.getElementById('fil-month-e')?.value || 'all'; const tp = document.getElementById('fil-type-e')?.value || 'all';
  const data = transactions.filter(t => { const d = new Date(t.date), mk = d.getFullYear() + '-' + (d.getMonth() + 1); if (m !== 'all' && mk !== m) return false; if (tp !== 'all' && t.type !== tp) return false; return true; });
  if (!data.length) { showMsg('export-msg', '⚠️ Tidak ada data.', 'error'); return; }
  if (!Object.values(selectedSheets).some(Boolean)) { showMsg('export-msg', '⚠️ Pilih minimal satu sheet.', 'error'); return; }
  document.getElementById('btn-export').disabled = true; document.getElementById('export-progress').style.display = 'block';
  const fill = document.getElementById('exp-fill'); fill.style.width = '20%';
  setTimeout(() => {
    try {
      const wb = XLSX.utils.book_new();
      if (selectedSheets.tx) {
        const rows = [['No','Tanggal','Tipe','Dompet/Bank','Kategori','Keterangan','Jumlah (Rp)','Golongan']];
        data.forEach((t, i) => rows.push([i+1, t.date, t.type==='out'?'Pengeluaran':'Pemasukan', t.wallet==='mbanking'?'M-Banking':'Dompet', t.cat, t.desc, t.type==='out'?-t.amount:t.amount, t.ratio==='needs'?'Kebutuhan':t.ratio==='wants'?'Keinginan':t.ratio==='savings'?'Tabungan':'Pemasukan']));
        rows.push(['','','','','','Total','=SUM(G2:G'+data.length+')','']);
        const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = [{wch:5},{wch:12},{wch:14},{wch:14},{wch:14},{wch:30},{wch:18},{wch:12}];
        XLSX.utils.book_append_sheet(wb, ws, 'Riwayat Transaksi');
      }
      fill.style.width = '45%';
      if (selectedSheets.summary) {
        const bm = {}; data.forEach(t => { const d=new Date(t.date),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); if(!bm[k])bm[k]={label:MONTHS[d.getMonth()]+' '+d.getFullYear(),in:0,out:0}; if(t.type==='in')bm[k].in+=t.amount; else bm[k].out+=t.amount; });
        const rows = [['Bulan','Pemasukan','Pengeluaran','Saldo','Status']];
        Object.keys(bm).sort().forEach(k => { const b=bm[k],s=b.in-b.out; rows.push([b.label,b.in,b.out,s,s>=0?'Surplus':'Defisit']); });
        const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols']=[{wch:14},{wch:18},{wch:18},{wch:18},{wch:12}]; XLSX.utils.book_append_sheet(wb, ws, 'Ringkasan Bulanan');
      }
      fill.style.width = '65%';
      if (selectedSheets.cat) {
        const cm={}; data.filter(t=>t.type==='out').forEach(t=>{cm[t.cat]=(cm[t.cat]||0)+t.amount;}); const total=Object.values(cm).reduce((s,v)=>s+v,0)||1;
        const rows=[['Kategori','Total (Rp)','Persentase (%)','Jumlah Transaksi']];
        Object.entries(cm).sort((a,b)=>b[1]-a[1]).forEach(([cat,amt])=>rows.push([cat,amt,parseFloat((amt/total*100).toFixed(1)),data.filter(t=>t.type==='out'&&t.cat===cat).length]));
        const ws=XLSX.utils.aoa_to_sheet(rows); ws['!cols']=[{wch:16},{wch:18},{wch:16},{wch:18}]; XLSX.utils.book_append_sheet(wb, ws, 'Per Kategori');
      }
      fill.style.width = '82%';
      if (selectedSheets.ratio) {
        const n=data.filter(t=>t.type==='out'&&t.ratio==='needs').reduce((s,t)=>s+t.amount,0), w=data.filter(t=>t.type==='out'&&t.ratio==='wants').reduce((s,t)=>s+t.amount,0), sv=data.filter(t=>t.type==='out'&&t.ratio==='savings').reduce((s,t)=>s+t.amount,0), tt=(n+w+sv)||1;
        const rows=[['Golongan','Total (Rp)','Aktual (%)','Target (%)','Selisih (%)','Evaluasi'],['Kebutuhan',n,parseFloat((n/tt*100).toFixed(1)),50,parseFloat(((n/tt*100)-50).toFixed(1)),n/tt*100<=50?'Aman':'Melebihi'],['Keinginan',w,parseFloat((w/tt*100).toFixed(1)),30,parseFloat(((w/tt*100)-30).toFixed(1)),w/tt*100<=30?'Aman':'Melebihi'],['Tabungan',sv,parseFloat((sv/tt*100).toFixed(1)),20,parseFloat(((sv/tt*100)-20).toFixed(1)),sv/tt*100>=20?'Tercapai':'Kurang'],['TOTAL',n+w+sv,100,100,0,'']];
        const ws=XLSX.utils.aoa_to_sheet(rows); ws['!cols']=[{wch:14},{wch:16},{wch:12},{wch:10},{wch:10},{wch:14}]; XLSX.utils.book_append_sheet(wb, ws, 'Rasio 50-30-20');
      }
      fill.style.width = '97%';
      const now = new Date(), fn = `DuitTracker_${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}.xlsx`;
      XLSX.writeFile(wb, fn); fill.style.width = '100%';
      showMsg('export-msg', '✅ File berhasil diunduh!', 'success');
    } catch (e) { showMsg('export-msg', '❌ Gagal: ' + e.message, 'error'); }
    document.getElementById('btn-export').disabled = false;
    setTimeout(() => { document.getElementById('export-progress').style.display = 'none'; fill.style.width = '0%'; }, 1500);
  }, 300);
}

/* ===== SETTINGS ===== */
function loadSettings() {
  const auth = getUserAuth();
  if (settings.budget) { document.getElementById('inp-budget').value = parseInt(settings.budget, 10).toLocaleString('id-ID'); }
  document.getElementById('inp-name').value = auth.name || '';
  ['daily','weekly','budget'].forEach(k => { const el = document.getElementById('rem-' + k); if (el) el.checked = !!(settings.reminders?.[k]); });
  updateBudgetInfo();
}

function saveBudget(v) {
  const rawV = String(v).replace(/\./g, '');
  settings.budget = parseFloat(rawV) || 0;
  save(); updateBudgetInfo();
}

function saveName(v) {
  settings.name = v; const auth = getUserAuth(); auth.name = v;
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  updateTopbarUser(); initLoginScreen(); save();
}

function savePin() {
  const np = document.getElementById('inp-pin-new').value, cp = document.getElementById('inp-pin-confirm').value;
  if (np.length !== 4 || !/^\d{4}$/.test(np)) { showMsg('pin-msg', '⚠️ PIN harus 4 angka!', 'error'); return; }
  if (np !== cp) { showMsg('pin-msg', '⚠️ PIN tidak cocok!', 'error'); return; }
  const auth = getUserAuth(); auth.pin = np; localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  document.getElementById('inp-pin-new').value = ''; document.getElementById('inp-pin-confirm').value = '';
  showMsg('pin-msg', '✅ PIN berhasil diubah!', 'success');
  setTimeout(() => { document.getElementById('pin-msg').style.display = 'none'; }, 2500);
}

function updateBudgetInfo() {
  const el = document.getElementById('budget-info');
  if (!el || !settings.budget) { if (el) el.textContent = ''; return; }
  const now = new Date();
  const expense = transactions.filter(t => { const d = new Date(t.date); return t.type==='out' && d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear(); }).reduce((s, t) => s + t.amount, 0);
  const pct = Math.round(expense / settings.budget * 100);
  el.innerHTML = `Terpakai: <strong style="color:${pct>=80?'var(--red)':'var(--green)'}">${fmt(expense)}</strong> dari ${fmt(settings.budget)} (<strong>${pct}%</strong>)`;
}

function saveReminder(key, val) {
  if (!settings.reminders) settings.reminders = {};
  settings.reminders[key] = val; save();
  if (val && 'Notification' in window) {
    Notification.requestPermission().then(p => { showMsg('rem-msg', p==='granted' ? '✅ Reminder aktif!' : '⚠️ Izinkan notifikasi di browser.', p==='granted' ? 'success' : 'error'); });
  } else { showMsg('rem-msg', 'Reminder dinonaktifkan.', 'success'); }
  setTimeout(() => { document.getElementById('rem-msg').style.display = 'none'; }, 3000);
}

function confirmReset() {
  if (confirm('Yakin hapus SEMUA data?')) { transactions = []; save(); alert('Data berhasil dihapus.'); }
}

/* ===== INIT ===== */
const inpAmount = document.getElementById('inp-amount');
if (inpAmount) {
  inpAmount.setAttribute('type', 'text');
  inpAmount.addEventListener('input', function() { formatInputRupiah(this); });
}

const inpBudget = document.getElementById('inp-budget');
if (inpBudget) {
  inpBudget.setAttribute('type', 'text');
  inpBudget.addEventListener('input', function() { formatInputRupiah(this); saveBudget(this.value); });
}

updateDate();
initLoginScreen();
document.getElementById('inp-date').value = new Date().toISOString().split('T')[0];
updateCatOptions();