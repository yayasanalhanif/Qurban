// Alat bantu bersama. Semua teks dari server dipasang lewat textContent, bukan innerHTML.
const KUNCI_SESI = 'qurban-' + CFG.TAHUN;
const Sesi = {
  ambil() { try { return localStorage.getItem(KUNCI_SESI) || ''; } catch (e) { return Sesi.t || ''; } },
  simpan(t) { Sesi.t = t; try { t ? localStorage.setItem(KUNCI_SESI, t) : localStorage.removeItem(KUNCI_SESI); } catch (e) {} }
};
async function panggil(aksi, data) {
  if (!/^(https:\/\/|\/)/.test(CFG.API_URL)) throw new Error('config.js belum diisi alamat Web App.');
  let r;
  try {
    const res = await fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify({ aksi, data, token: Sesi.ambil() }) });
    r = await res.json();
  } catch (e) { throw new Error('Tidak tersambung ke server. Periksa internet, lalu coba lagi.'); }
  if (!r.ok) { const e = new Error(r.pesan); e.kode = r.kode; throw e; }
  return r.data;
}
function h(tag, atr, ...anak) {
  const [nama, ...kls] = tag.split('.'), el = document.createElement(nama || 'div');
  if (kls.length) el.className = kls.join(' ');
  for (const [k, v] of Object.entries(atr || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else el.setAttribute(k, v === true ? '' : v);
  }
  anak.flat(9).forEach(a => { if (a !== null && a !== undefined && a !== false) el.append(a.nodeType ? a : String(a)); });
  return el;
}
const $ = s => document.querySelector(s);
const rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const tgl = (s, jam) => s ? new Date(s).toLocaleString('id-ID', Object.assign({ day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }, jam ? { hour: '2-digit', minute: '2-digit' } : {})) : '-';
const acak = () => crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
const urlAman = u => /^https?:\/\//i.test(u || '') ? u : null;
const KELOLA = { panitia: 'Dikelola Al-Hanif, disembelih panitia', sendiri: 'Dikelola Al-Hanif, disembelih sendiri', kirim: 'Dikirim hidup', ambil: 'Diambil sendiri di kandang' };
const dikelola = k => k === 'panitia' || k === 'sendiri';
// Pilihan pengelolaan yang boleh untuk hewan ini.
const bolehKelola = (sapi, patungan) => Object.entries(KELOLA).filter(([k]) => dikelola(k) || (k === 'kirim' ? !patungan : !sapi));
function pesan(teks, jenis) {
  document.querySelectorAll('.toast').forEach(e => e.remove());
  const el = h('div.toast' + (jenis ? '.' + jenis : ''), { role: 'status' }, teks);
  ($('dialog[open]') || document.body).append(el); setTimeout(() => el.remove(), 4500);
}
// Mencegah tombol tertekan dua kali; tombol selalu kembali normal walaupun gagal.
async function sibuk(btn, teks, fn) {
  const asli = btn.textContent; btn.disabled = true; btn.textContent = teks;
  try { return await fn(); } catch (e) { if (e.kode === 'SESI' && window.keluar) keluar(); pesan(e.message, 'salah'); }
  finally { btn.disabled = false; btn.textContent = asli; }
}
function bidang(label, isi, bantuan) { return h('label.bidang', null, h('span', null, label), isi, bantuan && h('small', null, bantuan)); }
function pilihan(name, opsi, nilai, atr) {
  return h('select', Object.assign({ name }, atr), opsi.map(o => { const [v, t, mati] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, disabled: mati, selected: String(v) === String(nilai ?? '') }, t); }));
}
const isian = form => Object.fromEntries(new FormData(form));
// Foto dikecilkan di HP sebelum diunggah; PDF dikirim apa adanya.
async function siapkanBerkas(f) {
  if (!f || !f.size) throw new Error('Pilih foto bukti transfer.');
  let b = f;
  if (f.type !== 'application/pdf') {
    let img; try { img = await createImageBitmap(f); } catch (e) { throw new Error('Foto tidak bisa dibaca. Coba JPG, PNG, atau PDF.'); }
    const s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = h('canvas', { width: Math.round(img.width * s), height: Math.round(img.height * s) });
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
  }
  if (b.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.');
  return { base64: await new Promise((r, x) => { const d = new FileReader(); d.onload = () => r(d.result.split(',')[1]); d.onerror = x; d.readAsDataURL(b); }) };
}
document.querySelectorAll('[data-tahun]').forEach(e => { e.textContent = CFG.TAHUN; });

/* ===== PWA: pasang di HP dan tanda offline ===== */
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const terpasang = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let tawaran = null;
const tombolPasang = [];
function siapkanPasang() {
  const b = $('#btnPasang'); if (b && !tombolPasang.includes(b)) tombolPasang.push(b);
  tombolPasang.forEach(t => { t.hidden = terpasang || !(tawaran || iPhone); t.onclick = pasangAplikasi; });
}
async function pasangAplikasi() {
  if (tawaran) { const t = tawaran; tawaran = null; t.prompt(); await t.userChoice; siapkanPasang(); }
  else pesan('Tekan tombol Bagikan di Safari, lalu pilih "Tambah ke Layar Utama".');
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); tawaran = e; siapkanPasang(); });
addEventListener('appinstalled', () => { tawaran = null; siapkanPasang(); pesan('Aplikasi sudah terpasang'); });
const tandaOffline = h('div.offline', { role: 'status', hidden: navigator.onLine }, 'Tidak ada internet. Data belum bisa dimuat atau disimpan.');
document.querySelector('.kop').after(tandaOffline);
addEventListener('offline', () => { tandaOffline.hidden = false; }); addEventListener('online', () => { tandaOffline.hidden = true; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ===== Menu di kepala halaman, dengan submenu tema ===== */
(() => {
  const panel = !!$('#siapa'), butir = (teks, atr, ...isi) => h('button.butir', Object.assign({ type: 'button' }, atr), h('span', null, teks), ...isi);
  const sub = h('div.sub', { role: 'radiogroup', 'aria-label': 'Tema', hidden: true }), nama = h('small');
  const gambar = () => { const kini = document.documentElement.dataset.tema; nama.textContent = TEMA[kini][0];
    sub.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.t === kini))); };
  Object.entries(TEMA).forEach(([k, [n, w]]) => { const b = h('button.butir', { type: 'button', role: 'radio', 'data-t': k, onclick: () => { try { localStorage.setItem('qurban-tema', pasangTema(k)); } catch (e) { pasangTema(k); } gambar(); } }, h('i.contoh', { style: 'background:' + w }), h('span', null, n)); sub.append(b); });
  const tTema = butir('Tema', { 'aria-expanded': 'false', onclick: () => { sub.hidden = !sub.hidden; tTema.setAttribute('aria-expanded', String(!sub.hidden)); } }, nama);
  const kotak = h('div.kotak', { hidden: true }, tTema, sub);
  if (document.querySelector('link[rel=manifest]')) { const p = butir('Pasang aplikasi', { hidden: true }); tombolPasang.push(p); kotak.append(p); }
  if (panel) kotak.append(h('div', { id: 'akun', hidden: true }, h('hr'), butir('Ganti PIN', { id: 'btnPin' }), butir('Keluar', { id: 'btnKeluar' })));
  const buka = h('button.tbl.kecil', { type: 'button', 'aria-expanded': 'false', onclick: () => atur(kotak.hidden) }, 'Menu');
  const atur = ya => { kotak.hidden = !ya; buka.setAttribute('aria-expanded', String(ya)); if (!ya) { sub.hidden = true; tTema.setAttribute('aria-expanded', 'false'); } };
  const menu = h('div.menu', null, buka, kotak); document.querySelector('.kop>div').append(menu);
  addEventListener('click', e => { if (!menu.contains(e.target) || e.target.closest('#akun')) atur(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !kotak.hidden) { atur(false); buka.focus(); } });
  gambar(); siapkanPasang();
})();
