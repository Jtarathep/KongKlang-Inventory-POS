(() => {
  const picker = document.getElementById('kk-scale');
  const key = 'kk.displaySize';
  function apply(value) {
    const percent = [85, 100, 115, 125, 150].includes(Number(value)) ? Number(value) : 100;
    document.documentElement.style.setProperty('--kk-scale', percent / 100);
    if (picker) picker.value = String(percent);
  }
  try { apply(localStorage.getItem(key)); } catch { apply(100); }
  picker?.addEventListener('change', () => {
    apply(picker.value);
    try { localStorage.setItem(key, picker.value); } catch {}
    window.dispatchEvent(new Event('resize'));
  });
  window.addEventListener('storage', event => {
    if (event.key === key) apply(event.newValue);
  });
})();
