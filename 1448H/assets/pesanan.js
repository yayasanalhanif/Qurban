// Kode terakhir diingat di HP ini supaya ikon yang terpasang langsung membuka pesanan yang sama.
function kodePesanan() {
  const k = new URLSearchParams(location.search).get('k') || '';
  try { if (/^[a-z0-9]{12}$/.test(k)) localStorage.setItem('qurban-pesanan-' + CFG.TAHUN, k); return k || localStorage.getItem('qurban-pesanan-' + CFG.TAHUN) || ''; } catch (e) { return k; }
}
(async () => {
  const isi = $('#isi'), dlg = $('#dlg'), kode = kodePesanan(); let p;
  // Di iPhone, tanpa manifest ikon akan membuka alamat halaman ini lengkap dengan kodenya.
  if (iPhone) document.querySelector('link[rel=manifest]')?.remove();
  try { p = await panggil('buktiPesanan', { kode }); } catch (e) { return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); }
  const rinci = b => h('dl.rinci', null, b.filter(x => x && x[1]).map(([a, c]) => [h('dt', null, a), h('dd', null, c)]));
  const antara = { style: 'justify-content:space-between;flex-wrap:nowrap' };
  const st = { menunggu: 'Menunggu verifikasi', terverifikasi: 'Diterima', ditolak: 'Belum cocok' }, maps = urlAman(p.link_maps);
  const lihat = b => ev => sibuk(ev.target, 'Membuka…', async () => {
    const f = await panggil('buktiBayarPublik', { kode, id_bayar: b.id_bayar });
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime }));
    dlg.replaceChildren(h('div.isi', null, h('div.judul', null, h('h2', null, 'Bukti bayar ' + rp(b.nominal)), h('button.tutup', { 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×')),
      f.mime === 'application/pdf' ? h('a.tbl.polos', { href: url, target: '_blank' }, 'Buka PDF') : h('img.bukti', { src: url, alt: 'Bukti bayar ' + rp(b.nominal) }))); dlg.showModal();
  });
  // Urutan foto mengikuti cara pengelolaan. Tautan foto diisi server pada tahap berikutnya.
  const tahap = p.kelola === 'sendiri' ? [['kandang', 'Foto di kandang'], ['hari_h', 'Foto hari H'], ['sembelih', 'Foto sembelih']] : { panitia: [['kandang', 'Foto di kandang'], ['hari_h', 'Foto hari H'], ['sembelih', 'Foto sembelih']], kirim: [['kandang', 'Foto di kandang'], ['kirim', 'Foto pengiriman']], ambil: [['kandang', 'Foto di kandang']] }[p.kelola] || [];
  const foto = Object.fromEntries((p.foto || []).map(f => [f.tahap, f]));

  isi.replaceChildren(...[
    p.batal && h('div.info.salah', null, 'Pesanan ini sudah dibatalkan.'),
    h('section.kartu', null, h('div.baris', antara, h('span', null, h('small', null, 'ID qurban'), h('div.besar', null, '#' + p.id)), h('span', { style: 'text-align:right' }, h('small', null, 'Tanggal pesan'), h('div', null, h('b', null, tgl(p.waktu, 1))))),
      h('div', null, h('small', null, 'Nama pekurban'), h('h1', null, p.sebutan + ' ' + p.nama), h('small', null, 'WhatsApp ' + p.no_hp)), rinci([['Petugas sales', p.sales.nama]])),
    h('section.kartu', null, h('h2', null, 'Hewan qurban'), rinci([['Jenis hewan', p.kelas], ['Jumlah', p.jumlah], ['Pengelolaan', p.pengelolaan], p.kelola === 'kirim' && ['Alamat kirim', p.alamat_kirim], p.kelola === 'kirim' && ['Waktu kirim', p.tgl_kirim], ['Permintaan daging', p.request_daging], ['Keterangan lain', p.catatan]]),
      p.kelola === 'kirim' && maps && h('a.tbl.polos.kecil', { href: maps, target: '_blank', rel: 'noopener noreferrer' }, 'Buka Google Maps')),
    h('section.kartu', null, h('div.baris', antara, h('h2', null, 'Pembayaran'), h('span.tanda.' + p.status_bayar.split(' ')[0], null, p.status_bayar)),
      p.sisa > 0 && h('div', null, h('small', null, 'Sisa tagihan'), h('div.besar', null, rp(p.sisa))),
      rinci([['Harga', rp(p.harga)], p.ongkir && ['Ongkir', rp(p.ongkir)], p.ongkir && ['Total', rp(p.tagihan)], ['Sudah diterima', rp(p.terbayar)]]),
      p.sisa < 0 && h('p', null, 'Kelebihan bayar ' + rp(-p.sisa) + '. Silakan hubungi sales.'),
      p.pembayaran.map(b => h('div.baris.garis', antara, h('span', null, h('b', null, rp(b.nominal)), h('small', { style: 'display:block' }, tgl(b.tgl, 1) + (b.bank ? ' · ' + b.bank : '')), h('span.tanda.' + b.status, null, st[b.status])), b.ada_bukti && h('button.tbl.polos.kecil', { onclick: lihat(b) }, 'Lihat bukti'))),
      p.sisa > 0 && !p.batal && p.info_rekening && h('div.info', { style: 'white-space:pre-line' }, p.info_rekening)),
    !p.batal && h('section.kartu', null, h('h2', null, 'Dokumentasi qurban'), tahap.map(([k, n]) => { const f = foto[k]; return h('div.baris.garis', antara, h('span', null, h('b', null, n), f && h('small', { style: 'display:block' }, tgl(f.waktu, 1))), f ? h('a.tbl.polos.kecil', { href: urlAman(f.url), target: '_blank' }, 'Lihat') : h('small', null, 'Belum ada')); })),
    !p.batal && h('section.kartu', null, h('div.baris', antara, h('h2', null, 'Sertifikat'), urlAman(p.sertifikat) ? h('a.tbl.kecil', { href: p.sertifikat, target: '_blank' }, 'Lihat') : h('small', null, 'Belum terbit'))),
    p.sales.no_wa && h('a.tbl.polos', { href: 'https://wa.me/' + p.sales.no_wa + '?text=' + encodeURIComponent('Assalamu\'alaikum, saya ingin bertanya tentang pesanan qurban no. ' + p.id), target: '_blank', rel: 'noopener' }, 'Hubungi ' + p.sales.nama),
    h('button.tbl.polos', { id: 'btnPasang', hidden: true }, 'Pasang di layar utama HP'),
    h('p', { style: 'text-align:center' }, h('small', null, 'Qurban Bersama Al-Hanif (QuBAH) ' + p.tahun))
  ].filter(Boolean));
  siapkanPasang();
})();
