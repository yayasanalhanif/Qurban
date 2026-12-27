(async () => {
  const isi = $('#isi'), kode = new URLSearchParams(location.search).get('s') || '', ref = acak();
  let info;
  try { info = await panggil('infoForm', { kode_sales: kode }); } catch (e) { return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); }
  if (!info.dibuka) return isi.replaceChildren(h('div.info', null, 'Form pesanan sedang ditutup. Silakan hubungi ' + info.sales.nama + '.'));

  const hewan = h('div.hewan', { role: 'radiogroup', 'aria-label': 'Jenis hewan' }), jumlah = h('div'), alamat = h('div.kartu', { hidden: true }), daging = h('div.kartu', { hidden: true }), ketKelola = h('small');
  [...new Set(info.kelas.map(k => k.jenis))].forEach(j => {
    hewan.append(h('h3', null, j));
    info.kelas.filter(k => k.jenis === j).forEach(k => {
      const habis = !k.bisa_slot && !k.bisa_utuh, sapi = k.slot_per_ekor > 1;
      hewan.append(h('label.opsi' + (habis ? '.habis' : ''), null, h('input', { type: 'radio', name: 'kelas', value: k.kelas, required: true, disabled: habis }),
        h('span', null, h('b', null, k.kelas), h('small', null, k.berat)),
        h('span.hrg', null, habis ? 'Habis' : rp(sapi ? k.harga_per_slot : k.harga_utuh), !habis && sapi && h('small', null, 'per orang'))));
    });
  });
  const atur = () => {
    const k = info.kelas.find(x => x.kelas === (form.elements.kelas.value)), kelola = form.elements.pengelolaan.value;
    const lama = jumlah.querySelector('select');
    if (!k || k.slot_per_ekor === 1) jumlah.replaceChildren();
    else if (!lama || lama.dataset.k !== k.kelas) jumlah.replaceChildren(bidang('Jumlah', pilihan('jumlah', [['slot', 'Patungan 1/7 - ' + rp(k.harga_per_slot), !k.bisa_slot], ['utuh', '1 ekor utuh - ' + rp(k.harga_utuh), !k.bisa_utuh]], k.bisa_slot ? 'slot' : 'utuh', { 'data-k': k.kelas })));
    const sapi = !!k && k.slot_per_ekor > 1, patungan = sapi && jumlah.querySelector('select').value === 'slot', sel = form.elements.pengelolaan;
    const opsi = bolehKelola(sapi, patungan), tanda = opsi.map(o => o[0]).join();
    if (sel.dataset.o !== tanda) { sel.replaceChildren(...pilihan('', [['', 'Pilih'], ...opsi], opsi.some(o => o[0] === kelola) ? kelola : '').children); sel.value = opsi.some(o => o[0] === kelola) ? kelola : ''; sel.dataset.o = tanda; }
    ketKelola.textContent = patungan ? 'Sapi patungan selalu dikelola Al-Hanif.' : { kirim: 'Hewan dikirim H-1 dalam keadaan hidup untuk disembelih sendiri.', ambil: 'Hewan hidup diambil sendiri di kandang.' }[sel.value] || '';
    alamat.hidden = sel.value !== 'kirim'; alamat.querySelectorAll('textarea,input').forEach(e => { e.disabled = alamat.hidden; });
    const jatah = k && dikelola(sel.value) ? k.daging : null, kunci = jatah ? jatah.pilihan.join() : '';
    if (daging.dataset.o !== kunci) {
      daging.dataset.o = kunci;
      const lain = h('input', { name: 'daging_lain', maxlength: 200, 'aria-label': 'Permintaan lain', placeholder: 'Tulis permintaan', disabled: true });
      daging.replaceChildren(...(jatah ? [h('h2', null, 'Bagian daging untuk pekurban'), h('p', null, 'Boleh diambil, boleh juga disedekahkan semua. ' + jatah.info), h('small', null, '1 bungkus kupon berisi 1/2 kg daging campur (daging, jeroan, tetelan).'),
        h('div.hewan', { role: 'radiogroup', 'aria-label': 'Bagian daging' }, [...jatah.pilihan.map(x => [x, x]), ...(jatah.lain ? [['lain', 'Yang lain']] : [])].map(([v, t]) => h('label.opsi', null, h('input', { type: 'radio', name: 'request_daging', value: v, required: true }), h('span', null, t)))), jatah.lain && lain].filter(Boolean) : []));
    }
    daging.hidden = !jatah;
    const lain = daging.querySelector('[name=daging_lain]'); if (lain) { lain.hidden = lain.disabled = form.elements.request_daging.value !== 'lain'; lain.required = !lain.disabled; }
  };
  alamat.append(h('h2', null, 'Pengiriman'), bidang('Alamat kirim', h('textarea', { name: 'alamat_kirim', maxlength: 400, required: true })),
    bidang('Link Google Maps', h('input', { name: 'link_maps', inputmode: 'url' }), 'Boleh dikosongkan. Memudahkan relawan menemukan lokasi.'));
  const tombol = h('button.tbl', null, 'Kirim pesanan');
  const form = h('form', { onchange: atur, onsubmit: ev => {
    ev.preventDefault();
    sibuk(tombol, 'Mengirim…', async () => {
      const d = isian(form); if (d.request_daging === 'lain') d.request_daging = d.daging_lain; delete d.daging_lain;
      const r = await panggil('pesanPublik', Object.assign(d, { kode_sales: kode, ref_klien: ref }));
      const link = 'pesanan.html?k=' + r.kode;
      isi.replaceChildren(h('div.kartu', null, h('h1', null, 'Pesanan no. ' + r.id + ' sudah diterima'), h('p', null, 'Simpan link bukti pesanan ini. Di sana Anda bisa memantau pembayaran dan status hewan qurban.'),
        h('a.tbl', { href: link }, 'Buka bukti pesanan'), h('button.tbl.polos', { onclick: async () => { const u = new URL(link, location.href).href; try { await navigator.clipboard.writeText(u); pesan('Link disalin'); } catch (e) { prompt('Salin link ini:', u); } } }, 'Salin link')));
      scrollTo(0, 0);
    });
  } }, h('div.sempit', { style: 'padding:0' },
    h('div.kartu', null, h('h2', null, 'Data pekurban'),
      bidang('Sebutan', pilihan('sebutan', [['', 'Pilih'], 'Bpk', 'Ibu', 'Sdr', 'Sdri'], '', { required: true })),
      bidang('Nama lengkap', h('input', { name: 'nama_pequrban', required: true, maxlength: 120, autocomplete: 'name' }), 'Boleh menyertakan bin/binti.'),
      bidang('Nama panggilan', h('input', { name: 'nama_pendek', required: true, maxlength: 40 })),
      bidang('Nomor WhatsApp', h('input', { name: 'no_hp', type: 'tel', required: true, placeholder: '081234567890', autocomplete: 'tel' }), 'Kabar pesanan dikirim ke nomor ini.'),
      bidang('Alamat singkat', h('input', { name: 'alamat_singkat', required: true, maxlength: 120 }))),
    h('div.kartu', null, h('h2', null, 'Hewan qurban'), hewan, jumlah),
    h('div.kartu', null, h('h2', null, 'Pengelolaan'), bidang('Hewan akan', pilihan('pengelolaan', [['', 'Pilih']], '', { required: true })), ketKelola),
    daging, alamat,
    h('div.kartu', null, bidang('Catatan', h('textarea', { name: 'catatan', maxlength: 500, placeholder: 'Contoh: mohon digabung dengan keluarga Pak Ahmad' }), 'Boleh dikosongkan.')),
    h('input.perangkap', { name: 'situs_web', tabindex: -1, autocomplete: 'off', 'aria-hidden': 'true' }), tombol));
  isi.replaceChildren(h('div', null, h('h1', null, 'Form pesanan qurban ' + info.tahun), h('p', null, 'Dilayani oleh ' + info.sales.nama)), form);
  atur();
})();
