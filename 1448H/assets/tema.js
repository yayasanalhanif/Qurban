// Dimuat paling awal supaya warna langsung benar tanpa berkedip. Pilihan tersimpan di HP masing-masing.
const TEMA = { biru: ['Biru Al-Hanif', '#1b2282'], hijau: ['Hijau', '#0e4030'], marun: ['Marun', '#651729'], cokelat: ['Cokelat', '#553517'], gelap: ['Gelap', '#161a38'] };
function pasangTema(t) {
  if (!Object.prototype.hasOwnProperty.call(TEMA, t)) t = 'biru';
  document.documentElement.dataset.tema = t;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = TEMA[t][1];
  return t;
}
pasangTema((() => { try { return localStorage.getItem('qurban-tema'); } catch (e) { return ''; } })());
