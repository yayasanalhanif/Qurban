const isi = $('#isi'), dlg = $('#dlg');
let saya, data = { pesanan: [], kelas: [] }, tab = 'pesanan', orang = [], batas = 25;
const saring = { cari: '', kelas: '', status: '', kelola: '', sales: '' };
const punya = (...r) => saya.peran.some(x => r.includes(x));
window.keluar = () => { Sesi.simpan(''); if (dlg.open) dlg.close(); $('#akun').hidden = true; $('#siapa').textContent = 'Panel panitia dan sales'; layarMasuk(); };
$('#btnKeluar').onclick = () => keluar(); $('#btnPin').onclick = () => dialogPin();

function dialog(judul, ...badan) {
  dlg.replaceChildren(h('div.isi', null, h('div.judul', null, h('h2', null, judul), h('button.tutup', { type: 'button', 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×')), ...badan.filter(Boolean)));
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
function formulir(judul, tombol, kirim, ...badan) {
  const b = h('button.tbl', null, tombol), f = h('form', { style: 'display:grid;gap:14px', onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Menyimpan…', () => kirim(isian(f), f)); } }, ...badan, b);
  dialog(judul, f); return f;
}
async function selesai(teks) { if (dlg.open) dlg.close(); pesan(teks); await muat(); }

function layarMasuk() {
  isi.className = 'sempit'; const b = h('button.tbl', null, 'Masuk');
  const f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Memeriksa…', async () => { const r = await panggil('masuk', isian(f)); Sesi.simpan(r.token); saya = r.profil; await mulai(); }); } },
    h('h1', null, 'Masuk'), bidang('Username', h('input', { name: 'username', required: true, autocomplete: 'username', autocapitalize: 'none' })),
    bidang('PIN', h('input', { name: 'pin', type: 'password', required: true, autocomplete: 'current-password' })), b);
  isi.replaceChildren(f);
}
async function mulai() {
  $('#akun').hidden = false; $('#siapa').textContent = saya.nama + ' · ' + saya.peran.join(', ');
  tab = punya('keuangan') && !punya('admin', 'sales') ? 'periksa' : 'pesanan';
  isi.className = 'lebar'; isi.replaceChildren(h('p.kosong', null, 'Memuat data…')); await muat();
}
async function muat() { data = await panggil('daftar'); if (punya('admin')) orang = await panggil('daftarPengguna'); gambar(); }

function gambar() {
  const antre = data.pesanan.filter(p => p.menunggu && p.status !== 'batal').length;
  const izin = data.pesanan.filter(mintaTunggu).length;
  const t = [['pesanan', 'Pesanan'], punya('admin', 'panitia') && ['izin', 'Persetujuan' + (izin ? ' (' + izin + ')' : '')], punya('admin', 'keuangan') && ['periksa', 'Periksa pembayaran' + (antre ? ' (' + antre + ')' : '')], ['statistik', 'Statistik'], punya('admin', 'panitia') && ['stok', 'Harga dan stok'], punya('admin') && ['pengguna', 'Pengguna']].filter(Boolean);
  isi.replaceChildren(h('div.tabs', { role: 'tablist' }, t.map(([k, n]) => h('button', { role: 'tab', 'aria-selected': String(k === tab), onclick: () => { tab = k; gambar(); } }, n))),
    ...{ pesanan: tabPesanan, periksa: tabPeriksa, izin: tabIzin, statistik: tabStatistik, stok: tabStok, pengguna: tabPengguna }[tab]());
}
const tabel = (kepala, baris, kosong) => baris.length ? h('div.bingkai.tumpuk', null, h('table', null, h('thead', null, h('tr', null, kepala.map(k => h('th' + (k[0] === '#' ? '.angka' : ''), null, k.replace('#', ''))))), h('tbody', null, baris))) : h('div.kartu.kosong', null, kosong);
const tanda = p => p.status === 'batal' ? h('span.tanda.batal', null, 'Batal') : h('span.tanda.' + p.status_bayar.split(' ')[0], null, p.status_bayar);

function tabPesanan() {
  const wadah = h('div', { style: 'display:grid;gap:12px' });
  const ubah = k => ev => { saring[k] = ev.target.value; batas = 25; isiTabel(); };
  const namaSales = [...new Map(data.pesanan.map(p => [p.sales, p.nama_sales]))];
  function isiTabel() {
    const c = saring.cari.trim().toLowerCase();
    const l = data.pesanan.filter(p => (!c || p.id === c || Number(p.id) === Number(c) || (p.nama_pequrban + ' ' + p.nama_pendek + ' ' + p.no_hp + ' ' + p.grup).toLowerCase().includes(c)) && (!saring.kelas || p.kelas === saring.kelas) && (!saring.kelola || p.pengelolaan === saring.kelola) && (!saring.sales || p.sales === saring.sales) &&
      (saring.status === 'batal' ? p.status === 'batal' : p.status !== 'batal' && (!saring.status || p.status_bayar === saring.status))).reverse();
    wadah.replaceChildren(h('small', null, l.length + ' pesanan'), tabel(['No.', 'Pekurban', 'Hewan', 'Pengelolaan', '#Sisa', 'Status', 'Sales', ''], l.slice(0, batas).map(p => h('tr' + (p.status === 'batal' ? '.mati' : ''), null,
      h('td', { 'data-l': 'No.' }, p.id), h('td', { 'data-l': 'Pekurban' }, h('span', null, h('b', null, p.sebutan + ' ' + p.nama_pequrban), h('small', null, p.no_hp))),
      h('td', { 'data-l': 'Hewan' }, h('span', null, p.kelas, h('small', null, p.jumlah))), h('td', { 'data-l': 'Pengelolaan' }, h('span', null, KELOLA[p.pengelolaan], (p.pengelolaan === 'kirim' ? p.alamat_kirim : p.request_daging) && h('small', null, p.pengelolaan === 'kirim' ? p.alamat_kirim : p.request_daging))),
      h('td.angka', { 'data-l': 'Sisa tagihan' }, rp(p.sisa)), h('td', { 'data-l': 'Status' }, tanda(p)), h('td', { 'data-l': 'Sales' }, p.nama_sales), h('td', null, h('button.tbl.polos.kecil', { onclick: () => detail(p) }, 'Buka')))),
      data.pesanan.length ? 'Tidak ada pesanan yang cocok dengan pencarian ini.' : 'Belum ada pesanan. Bagikan link form Anda, atau tekan Pesanan baru.'),
      ...(l.length > batas ? [h('button.tbl.polos', { onclick: () => { batas += 50; isiTabel(); } }, 'Tampilkan lebih banyak')] : []));
  }
  isiTabel();
  const link = saya.kode_sales ? new URL('../?s=' + saya.kode_sales, saya.url_web || location.href).href : '';
  return [link && h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', { style: 'min-width:0' }, h('b', null, 'Link form untuk pekurban Anda'), h('div', { style: 'overflow-wrap:anywhere' }, link)), h('button.tbl.polos.kecil', { onclick: () => salin(link) }, 'Salin link'))),
    h('div.saring', null, h('input', { type: 'search', placeholder: 'Cari nomor, nama, atau HP', 'aria-label': 'Cari pesanan', value: saring.cari, oninput: ubah('cari') }),
      pilihan('', [['', 'Semua hewan'], ...data.kelas.map(k => k.kelas)], saring.kelas, { 'aria-label': 'Hewan', onchange: ubah('kelas') }),
      pilihan('', [['', 'Semua status'], 'Belum bayar', 'Menunggu verifikasi', 'Dicicil', 'Lunas', ['batal', 'Dibatalkan']], saring.status, { 'aria-label': 'Status', onchange: ubah('status') }),
      pilihan('', [['', 'Semua kelola'], ...Object.entries(KELOLA)], saring.kelola, { 'aria-label': 'Pengelolaan', onchange: ubah('kelola') }),
      punya('admin', 'panitia', 'keuangan') && pilihan('', [['', 'Semua sales'], ...namaSales], saring.sales, { 'aria-label': 'Sales', onchange: ubah('sales') }),
      punya('admin', 'panitia', 'sales') && h('button.tbl', { onclick: () => formPesanan() }, 'Pesanan baru')), wadah].filter(Boolean);
}
async function salin(t) { try { await navigator.clipboard.writeText(t); pesan('Link disalin'); } catch (e) { prompt('Salin link ini:', t); } }

function detail(p) {
  const aktif = p.status !== 'batal', tulis = punya('admin', 'panitia', 'sales');
  const wa = 'Assalamu\'alaikum ' + p.sebutan + ' ' + (p.nama_pendek || p.nama_pequrban) + ',\n\nPesanan qurban no. ' + p.id + ' (' + p.kelas + ', ' + p.jumlah + ').\nTagihan: ' + rp(p.tagihan) + '\n' + (p.sisa > 0 ? 'Sisa: ' + rp(p.sisa) : 'Status: LUNAS') + (p.link ? '\n\nPantau pesanan di sini:\n' + p.link : '');
  const maps = urlAman(p.link_maps);
  dialog('Pesanan no. ' + p.id, h('div.baris', null, tanda(p), p.id_hewan && h('span.tanda', null, 'Hewan ' + p.id_hewan), p.waktu_label && h('span.tanda.Dicicil', null, 'Sudah dikalungi')),
    p.permintaan && ['menunggu', 'ditolak'].includes(p.permintaan.status) && h('div.info' + (p.permintaan.status === 'ditolak' ? '.salah' : ''), null, p.permintaan.status === 'menunggu' ? 'Penggantian ke ' + p.permintaan.kelas + ' menunggu persetujuan panitia.' : 'Penggantian ke ' + p.permintaan.kelas + ' ditolak: ' + p.permintaan.alasan_tolak),
    h('dl.rinci', null, [['Pekurban', p.sebutan + ' ' + p.nama_pequrban], ['Panggilan', p.nama_pendek], ['WhatsApp', p.no_hp], ['WhatsApp notifikasi', p.no_hp_notifikasi], ['Hewan', p.kelas + ', ' + p.jumlah], ['Pengelolaan', KELOLA[p.pengelolaan]], ['Alamat singkat', p.alamat_singkat], ['Alamat kirim', p.alamat_kirim], ['Peta', maps && h('a', { href: maps, target: '_blank', rel: 'noopener noreferrer' }, 'Buka peta')], ['Waktu kirim', p.tgl_kirim], ['Permintaan daging', p.request_daging], ['Digabung dengan', p.grup], ['Catatan', p.catatan], ['Sales', p.nama_sales], ['Dipesan', tgl(p.waktu, 1)], ['Harga', rp(p.harga)], p.ongkir && ['Ongkir', rp(p.ongkir)], ['Sudah diterima', rp(p.terbayar)], ['Sisa', rp(p.sisa)]].filter(x => x && x[1]).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    p.pembayaran.length && h('div', { style: 'display:grid;gap:10px' }, h('h2', null, 'Pembayaran'), p.pembayaran.map(b => h('div.baris', { style: 'justify-content:space-between' }, h('span', null, rp(b.nominal) + ' · ' + tgl(b.tgl_transfer || b.waktu_unggah) + (b.bank ? ' · ' + b.bank : ''), b.alasan_tolak && h('small', { style: 'display:block' }, 'Ditolak: ' + b.alasan_tolak)), h('span.baris', null, h('span.tanda.' + b.status, null, b.status), b.ada_bukti && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', () => bukaBukti(b, () => detail(p))) }, 'Bukti'))))),
    h('div.baris', null,
      aktif && h('button.tbl', { onclick: () => formBayar(p) }, 'Unggah bukti bayar'),
      h('a.tbl.polos', { href: 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + '?text=' + encodeURIComponent(wa), target: '_blank', rel: 'noopener' }, 'Kirim WA'),
      p.link && h('button.tbl.polos', { onclick: () => salin(p.link) }, 'Salin link pekurban'),
      aktif && tulis && h('button.tbl.polos', { onclick: () => formPesanan(p) }, 'Ubah data'), aktif && tulis && !mintaTunggu(p) && h('button.tbl.polos', { onclick: () => formJenis(p) }, 'Ganti jenis hewan'),
      aktif && punya('admin', 'panitia') && h('button.tbl.polos', { onclick: ev => sibuk(ev.target, 'Menyimpan…', async () => { await panggil('tandaiLabel', { id: p.id, label: !p.waktu_label }); await selesai(p.waktu_label ? 'Tanda kalung dilepas' : 'Ditandai sudah dikalungi'); }) }, p.waktu_label ? 'Lepas tanda kalung' : 'Tandai sudah dikalungi'), aktif && tulis && h('button.tbl.bahaya', { onclick: () => formBatal(p) }, 'Batalkan')));
}
async function ambilBukti(b) {
  const f = await panggil('lihatBukti', { id_bayar: b.id_bayar });
  const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime }));
  return f.mime === 'application/pdf' ? h('a.tbl.polos', { href: url, target: '_blank' }, 'Buka PDF') : h('img.bukti', { src: url, alt: 'Bukti transfer ' + rp(b.nominal) });
}
async function bukaBukti(b, kembali) { const el = await ambilBukti(b); dialog('Bukti transfer ' + rp(b.nominal), el, h('button.tbl.polos', { onclick: kembali }, 'Kembali')); }

const opsiHewan = (nilai) => [['', 'Pilih'], ...data.kelas.filter(k => k.aktif).map(k => { const n = k.slot_per_ekor > 1 ? k.sisa_slot + ' bagian' : k.sisa_ekor; return [k.kelas, k.kelas + ' (sisa ' + n + ')', !k.sisa_slot && k.kelas !== nilai]; })];
function pilihHewan(kelas, jumlah, sendiri) {
  const jml = h('div'), sel = pilihan('kelas', opsiHewan(kelas), kelas, { required: true });
  const atur = () => { const k = data.kelas.find(x => x.kelas === sel.value); jml.replaceChildren(k && k.slot_per_ekor > 1 ? bidang('Jumlah', pilihan('jumlah', [['slot', 'Patungan 1/7 - ' + rp(k.harga_per_slot)], ['utuh', '1 ekor utuh - ' + rp(k.harga_utuh), !k.sisa_ekor && !(sendiri && k.kelas === kelas)]], jumlah || 'slot')) : k ? bidang('Harga', h('input', { value: rp(k.harga_utuh), disabled: true })) : ''); };
  sel.onchange = atur; atur(); return h('div.dua', null, bidang('Jenis hewan', sel), jml);
}
function formPesanan(p) {
  const kunci = p && (p.id_hewan || p.waktu_label) && !punya('admin', 'panitia'), v = p || {}, ref = acak();
  const alamat = h('div', { style: 'display:grid;gap:14px' }, bidang('Alamat kirim', h('textarea', { name: 'alamat_kirim', maxlength: 400 }, v.alamat_kirim)), h('div.dua', null, bidang('Link Google Maps', h('input', { name: 'link_maps', value: v.link_maps || '' })), bidang('Waktu kirim', pilihan('tgl_kirim', [['', 'Belum ditentukan'], 'H-1', 'H-2'], v.tgl_kirim, { disabled: kunci }))));
  const kelola = pilihan('pengelolaan', [['', 'Pilih'], ...Object.entries(KELOLA)], v.pengelolaan, { required: true, disabled: kunci });
  const saran = h('datalist', { id: 'saranDaging' });
  const atur = () => {
    const f = dlg.querySelector('form').elements, k = data.kelas.find(x => x.kelas === (p ? p.kelas : f.kelas.value)), sapi = !!k && k.slot_per_ekor > 1;
    const opsi = bolehKelola(sapi, p ? !p.utuh : sapi && f.jumlah.value === 'slot'), tanda = opsi.map(o => o[0]).join(), lama = kelola.value;
    if (kelola.dataset.o !== tanda) { kelola.replaceChildren(...pilihan('', [['', 'Pilih'], ...opsi], opsi.some(o => o[0] === lama) ? lama : '').children); kelola.value = opsi.some(o => o[0] === lama) ? lama : ''; kelola.dataset.o = tanda; }
    saran.replaceChildren(...(k ? k.daging.pilihan : []).map(x => h('option', { value: x })));
    alamat.hidden = kelola.value !== 'kirim'; alamat.querySelector('textarea').required = !alamat.hidden;
  };
  const inp = (n, atr) => h('input', Object.assign({ name: n, value: v[n] || '', disabled: kunci }, atr));
  const milik = !p && punya('admin', 'panitia') && orang.length ? bidang('Atas nama sales', pilihan('sales', orang.filter(o => o.aktif).map(o => [o.username, o.nama]), saya.username)) : null;
  formulir(p ? 'Ubah pesanan no. ' + p.id : 'Pesanan baru', 'Simpan', async d => {
    if (p) await panggil('ubahPesanan', Object.assign(d, { id: p.id })); else await panggil('tambahPesanan', Object.assign(d, { ref_klien: ref }));
    await selesai(p ? 'Perubahan tersimpan' : 'Pesanan tersimpan');
  }, ...[kunci && h('div.info', null, 'Hewan sudah dipasangkan. Yang bisa diubah: alamat, catatan daging, dan nomor HP.'), milik,
    h('div.dua', null, bidang('Sebutan', pilihan('sebutan', [['', 'Pilih'], 'Bpk', 'Ibu', 'Sdr', 'Sdri'], v.sebutan, { required: true, disabled: kunci })), bidang('Nama lengkap', inp('nama_pequrban', { required: true, maxlength: 120 }))),
    h('div.dua', null, bidang('Nama panggilan', inp('nama_pendek', { maxlength: 40 })), bidang('WhatsApp', inp('no_hp', { type: 'tel', required: true, disabled: false }))),
    bidang('Alamat singkat', inp('alamat_singkat', { maxlength: 120, disabled: false })), !p && pilihHewan(), h('div.dua', null, bidang('Pengelolaan', kelola), bidang('Ongkir', inp('ongkir', { type: 'number', min: 0, value: v.ongkir || 0 }))), alamat,
    saran, bidang('Permintaan daging', inp('request_daging', { disabled: false, maxlength: 200, list: 'saranDaging', placeholder: 'Pilih atau ketik' }), 'Untuk hewan yang dikelola Al-Hanif.'),
    h('div.dua', null, bidang('Digabung dengan', inp('grup', { maxlength: 80 }), 'Isi nama grup yang sama untuk pekurban yang minta satu sapi.'), bidang('WhatsApp notifikasi', inp('no_hp_notifikasi', { type: 'tel', disabled: false }), 'Isi bila kabar dikirim ke nomor lain.')),
    bidang('Keterangan lain', h('textarea', { name: 'catatan', maxlength: 500, disabled: kunci }, v.catatan), 'Tampil juga di bukti pesanan pekurban.')].filter(Boolean)); dlg.querySelector('form').addEventListener('change', atur); atur();
}
function formJenis(p) {
  const ajukan = p.waktu_label && !punya('admin', 'panitia');
  formulir('Ganti jenis hewan no. ' + p.id, ajukan ? 'Ajukan ke panitia' : 'Ganti jenis', async d => { const r = await panggil('gantiJenis', Object.assign(d, { id: p.id })); await selesai(r.menunggu ? 'Permintaan dikirim ke panitia' : 'Jenis hewan diganti'); }, ...[
    ajukan && h('div.info', null, 'Hewan sudah diberi kalung, jadi penggantian perlu persetujuan panitia.'),
    h('p', null, 'Sekarang: ' + p.kelas + ', ' + p.jumlah + ', ' + rp(p.harga) + '. Harga mengikuti jenis yang baru.'), pilihHewan(p.kelas, p.utuh ? 'utuh' : 'slot', true),
    bidang('Alasan', pilihan('alasan', [['', 'Pilih'], 'Hewan sakit', 'Hewan mati', 'Upgrade', ...(p.waktu_label ? [] : ['Salah input'])], '', { required: true })), bidang('Keterangan', h('textarea', { name: 'keterangan', maxlength: 300 }))].filter(Boolean));
}
function formBatal(p) { formulir('Batalkan pesanan no. ' + p.id, 'Batalkan pesanan', async d => { await panggil('batalkan', Object.assign(d, { id: p.id })); await selesai('Pesanan dibatalkan'); }, h('p', null, p.sebutan + ' ' + p.nama_pequrban + ', ' + p.kelas + '. Stok akan dikembalikan.'), bidang('Alasan', h('textarea', { name: 'alasan', required: true, maxlength: 300 }))); }
function formBayar(p) {
  const ref = acak();
  formulir('Bukti bayar no. ' + p.id, 'Kirim ke admin keuangan', async (d, f) => { const berkas = await siapkanBerkas(f.elements.foto.files[0]); await panggil('unggahBukti', { id: p.id, nominal: d.nominal, bank: d.bank, tgl_transfer: d.tgl_transfer, berkas, ref_klien: ref }); await selesai('Bukti terkirim, menunggu verifikasi'); },
    h('p', null, p.sebutan + ' ' + p.nama_pequrban + '. Sisa tagihan ' + rp(p.sisa) + '.'), bidang('Nominal transfer', h('input', { name: 'nominal', type: 'number', min: 1, required: true, inputmode: 'numeric', value: p.sisa > 0 ? p.sisa : '' }), 'Ubah sesuai jumlah yang ditransfer bila dicicil.'),
    h('div.dua', null, bidang('Bank', h('input', { name: 'bank', maxlength: 40, placeholder: 'BSI, BCA, Mandiri, tunai' })), bidang('Waktu transfer', h('input', { name: 'tgl_transfer', type: 'datetime-local' }))), bidang('Foto bukti', h('input', { name: 'foto', type: 'file', accept: 'image/*,application/pdf', required: true })));
}
const mintaTunggu = p => p.status !== 'batal' && p.permintaan && p.permintaan.status === 'menunggu';
const jumlahMinta = m => /^Sapi/i.test(m.kelas) && m.jumlah === 'slot' ? '1/7 bagian' : '1 ekor';
function tabIzin() {
  return [h('p', null, 'Hewan yang sudah diberi kalung hanya boleh diganti jenisnya dengan persetujuan panitia.'), tabel(['Pekurban', 'Sekarang', 'Diganti menjadi', 'Alasan', 'Diajukan', ''], data.pesanan.filter(mintaTunggu).map(p => { const m = p.permintaan; return h('tr', null,
    h('td', { 'data-l': 'Pekurban' }, h('span', null, h('b', null, p.nama_pequrban), h('small', null, 'No. ' + p.id))), h('td', { 'data-l': 'Sekarang' }, p.kelas + ', ' + p.jumlah), h('td', { 'data-l': 'Diganti menjadi' }, m.kelas + ', ' + jumlahMinta(m)),
    h('td', { 'data-l': 'Alasan' }, h('span', null, m.alasan, m.keterangan && h('small', null, m.keterangan))), h('td', { 'data-l': 'Diajukan' }, h('span', null, m.diminta_oleh, h('small', null, tgl(m.waktu, 1)))), h('td', null, h('button.tbl.kecil', { onclick: () => putuskan(p) }, 'Putuskan'))); }), 'Tidak ada permintaan yang menunggu.')];
}
function putuskan(p) {
  const m = p.permintaan, k = data.kelas.find(x => x.kelas === m.kelas) || {}, baru = jumlahMinta(m) === '1 ekor' ? k.harga_utuh : k.harga_per_slot, al = h('input', { maxlength: 200 });
  const kirim = (setuju, teks) => ev => sibuk(ev.target, 'Menyimpan…', async () => { await panggil('putuskanJenis', { id_permintaan: m.id_permintaan, setuju, alasan: al.value }); await selesai(teks); });
  dialog('Ganti jenis hewan no. ' + p.id, h('dl.rinci', null, [['Pekurban', p.sebutan + ' ' + p.nama_pequrban], ['Sekarang', p.kelas + ', ' + p.jumlah + '\n' + rp(p.harga)], ['Diganti menjadi', m.kelas + ', ' + jumlahMinta(m) + '\n' + rp(baru)], ['Alasan', m.alasan], ['Keterangan', m.keterangan]].filter(x => x[1]).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    h('p', null, 'Setelah disetujui, tagihan mengikuti harga baru dan hewan pengganti perlu diberi kalung baru.'), h('button.tbl', { onclick: kirim(true, 'Penggantian disetujui') }, 'Setujui'), bidang('Alasan bila ditolak', al), h('button.tbl.bahaya', { onclick: kirim(false, 'Permintaan ditolak') }, 'Tolak'));
}
function tabPeriksa() {
  const l = data.pesanan.flatMap(p => p.pembayaran.filter(b => b.status === 'menunggu').map(b => [p, b])).sort((a, b) => new Date(a[1].waktu_unggah) - new Date(b[1].waktu_unggah));
  return [h('p', null, 'Cocokkan setiap bukti dengan mutasi rekening. Yang paling lama menunggu ada di atas.'), tabel(['Transfer', 'Pekurban', '#Nominal', 'Bank', 'Sales', ''], l.map(([p, b]) => h('tr', null, h('td', { 'data-l': 'Transfer' }, tgl(b.tgl_transfer || b.waktu_unggah, 1)), h('td', { 'data-l': 'Pekurban' }, h('span', null, h('b', null, p.nama_pequrban), h('small', null, 'No. ' + p.id + ' · sisa ' + rp(p.sisa)))), h('td.angka', { 'data-l': 'Nominal' }, rp(b.nominal)), h('td', { 'data-l': 'Bank' }, b.bank || '-'), h('td', { 'data-l': 'Sales' }, p.nama_sales), h('td', null, h('button.tbl.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', () => periksa(p, b)) }, 'Periksa')))), 'Tidak ada pembayaran yang menunggu.')];
}
async function periksa(p, b) {
  const gbr = await ambilBukti(b), nom = h('input', { type: 'number', value: b.nominal, inputmode: 'numeric' }), al = h('input', { maxlength: 200, placeholder: 'Contoh: belum ada di mutasi' });
  const kirim = (terima, t) => ev => sibuk(ev.target, 'Menyimpan…', async () => { await panggil('periksaBayar', { id_bayar: b.id_bayar, terima, nominal: nom.value, alasan: al.value }); await selesai(t); });
  dialog('Periksa pembayaran no. ' + p.id, h('p', null, p.nama_pequrban + ' · ' + (b.bank || 'bank tidak diisi') + ' · ' + tgl(b.tgl_transfer || b.waktu_unggah, 1)), gbr, bidang('Nominal yang masuk di mutasi', nom), h('button.tbl', { onclick: kirim(true, 'Pembayaran diterima') }, 'Terima'), bidang('Alasan bila ditolak', al), h('button.tbl.bahaya', { onclick: kirim(false, 'Pembayaran ditolak') }, 'Tolak'));
}
function tabStatistik() {
  const l = data.pesanan.filter(p => p.status !== 'batal'), jml = f => l.reduce((t, p) => t + f(p), 0);
  if (!l.length) return [h('div.kartu.kosong', null, 'Statistik muncul setelah ada pesanan.')];
  const batang = (judul, kunci) => { const m = {}; l.forEach(p => { const k = kunci(p); m[k] = (m[k] || 0) + 1; }); const u = Object.entries(m).sort((a, b) => b[1] - a[1]), x = u[0][1]; return h('section.kartu', null, h('h2', null, judul), u.map(([k, n]) => h('div.batang', null, h('span', null, k), h('span', null, h('i', { style: 'width:' + n / x * 100 + '%' })), h('b', null, n)))); };
  return [h('div.angka3', null, [['Pesanan aktif', l.length], ['Total tagihan', rp(jml(p => p.tagihan))], ['Sudah diterima', rp(jml(p => p.terbayar))], ['Belum diterima', rp(jml(p => Math.max(0, p.sisa)))]].map(([a, b]) => h('div.kartu', null, h('small', null, a), h('div.besar', { style: 'font-size:1.35rem' }, b)))),
    batang('Pesanan per jenis hewan', p => p.kelas), batang('Status pembayaran', p => p.status_bayar), punya('admin', 'panitia', 'keuangan') && batang('Pesanan per sales', p => p.nama_sales)].filter(Boolean);
}
function tabStok() {
  return [h('p', null, 'Stok dihitung per ekor. Jenis dengan stok 0 tampil "Habis" di form pekurban.'), tabel(['Jenis', '#Harga utuh', '#Per orang', '#Stok', '#Terjual', '#Sisa', ''], data.kelas.map(k => { const s = k.slot_per_ekor > 1; return h('tr' + (k.aktif ? '' : '.mati'), null, h('td', { 'data-l': 'Jenis' }, h('span', null, h('b', null, k.kelas), h('small', null, k.berat + (k.aktif ? '' : ' · disembunyikan')))), h('td.angka', { 'data-l': 'Harga utuh' }, rp(k.harga_utuh)), h('td.angka', { 'data-l': 'Per orang' }, s ? rp(k.harga_per_slot) : '-'), h('td.angka', { 'data-l': 'Stok' }, k.stok + ' ekor'), h('td.angka', { 'data-l': 'Terjual' }, k.terjual_slot + (s ? ' bagian' : ' ekor')), h('td.angka', { 'data-l': 'Sisa' }, s ? k.sisa_slot + ' bagian' : k.sisa_ekor + ' ekor'),
    h('td', null, h('button.tbl.polos.kecil', { onclick: () => formulir(k.kelas, 'Simpan', async (d, f) => { await panggil('ubahKelas', { kelas: k.kelas, harga_utuh: d.harga_utuh, harga_per_slot: d.harga_per_slot || d.harga_utuh, stok: d.stok, aktif: f.elements.aktif.checked }); await selesai('Harga dan stok tersimpan'); }, h('p', null, 'Harga baru hanya berlaku untuk pesanan berikutnya.'), h('div.dua', null, bidang('Harga 1 ekor', h('input', { name: 'harga_utuh', type: 'number', min: 0, required: true, value: k.harga_utuh })), s && bidang('Harga per orang (1/7)', h('input', { name: 'harga_per_slot', type: 'number', min: 0, required: true, value: k.harga_per_slot }))), bidang('Stok (ekor)', h('input', { name: 'stok', type: 'number', min: 0, required: true, value: String(k.stok) })), h('label.cek', null, h('input', { type: 'checkbox', name: 'aktif', checked: k.aktif }), 'Tampilkan di form pesanan')) }, 'Ubah'))); }), '')];
}
function tabPengguna() {
  const f = o => formulir(o ? 'Ubah ' + o.nama : 'Pengguna baru', 'Simpan', async (d, el) => {
    const r = await panggil('simpanPengguna', { baru: !o, username: o ? o.username : d.username, nama: d.nama, no_wa: d.no_wa, kode_sales: d.kode_sales, peran: [...el.querySelectorAll('[name=peran]:checked')].map(x => x.value).join(','), aktif: !o || el.elements.aktif.checked, reset_pin: !!(o && el.elements.reset.checked) });
    await selesai('Pengguna tersimpan'); if (r.pin) dialog('PIN baru', h('p', null, 'Berikan kepada yang bersangkutan. PIN ini hanya tampil sekali.'), h('div.besar', { style: 'font-family:ui-monospace,monospace' }, r.pin), h('p', null, 'Minta ia segera menggantinya lewat tombol Ganti PIN.'));
  }, h('div.dua', null, bidang('Nama', h('input', { name: 'nama', required: true, value: o ? o.nama : '' })), bidang('Username', h('input', { name: 'username', required: true, disabled: !!o, value: o ? o.username : '', autocapitalize: 'none' }))), h('div.dua', null, bidang('Kode sales', h('input', { name: 'kode_sales', value: o ? o.kode_sales : '' }), 'Dipakai di link form, contoh: ZAW'), bidang('WhatsApp', h('input', { name: 'no_wa', type: 'tel', value: o ? o.no_wa : '' }))),
    h('div', { style: 'display:grid;gap:8px' }, h('b', null, 'Peran'), ['sales', 'keuangan', 'panitia', 'admin'].map(r => h('label.cek', null, h('input', { type: 'checkbox', name: 'peran', value: r, checked: o && o.peran.split(',').includes(r) }), r))), ...(o ? [h('label.cek', null, h('input', { type: 'checkbox', name: 'aktif', checked: o.aktif }), 'Akun aktif'), h('label.cek', null, h('input', { type: 'checkbox', name: 'reset' }), 'Buat PIN baru')] : []));
  return [h('div', null, h('button.tbl', { onclick: () => f() }, 'Tambah pengguna')), tabel(['Nama', 'Username', 'Peran', 'Kode sales', 'Status', ''], orang.map(o => h('tr', null, h('td', { 'data-l': 'Nama' }, o.nama), h('td', { 'data-l': 'Username' }, o.username), h('td', { 'data-l': 'Peran' }, o.peran.replace(/,/g, ', ')), h('td', { 'data-l': 'Kode sales' }, o.kode_sales || '-'), h('td', { 'data-l': 'Status' }, o.aktif ? 'Aktif' : 'Nonaktif'), h('td', null, h('button.tbl.polos.kecil', { onclick: () => f(o) }, 'Ubah')))), '')];
}
function dialogPin() { formulir('Ganti PIN', 'Simpan PIN', async d => { if (d.baru !== d.ulang) throw new Error('PIN baru dan pengulangannya tidak sama.'); const r = await panggil('gantiPin', { lama: d.lama, baru: d.baru }); Sesi.simpan(r.token); dlg.close(); pesan('PIN sudah diganti'); }, bidang('PIN lama', h('input', { name: 'lama', type: 'password', required: true, autocomplete: 'current-password' })), bidang('PIN baru', h('input', { name: 'baru', type: 'password', minlength: 6, required: true, autocomplete: 'new-password' }), 'Minimal 6 karakter.'), bidang('Ulangi PIN baru', h('input', { name: 'ulang', type: 'password', required: true, autocomplete: 'new-password' }))); }

(async () => {
  if (!Sesi.ambil()) return layarMasuk();
  isi.replaceChildren(h('p.kosong', null, 'Memuat data…'));
  try { saya = await panggil('saya'); await mulai(); } catch (e) { if (e.kode === 'SESI') return keluar(); isi.replaceChildren(h('div.info.salah', null, e.message), h('button.tbl.polos', { onclick: () => location.reload() }, 'Coba lagi')); }
})();
siapkanPasang();
