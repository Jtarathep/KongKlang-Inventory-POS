(() => {
  const key = 'kk.displaySize';
  const root = document.documentElement;
  const options = document.querySelectorAll('input[name="displaySize"]');
  const status = document.getElementById('size-status');
  let percent = 100;

  function apply(value) {
    percent = [85, 100, 115, 125, 150].includes(Number(value)) ? Number(value) : 100;
    root.style.setProperty('--kk-scale', percent / 100);
    root.style.zoom = String(percent / 100);
    for (const option of options) option.checked = Number(option.value) === percent;
    if (status) status.textContent = `ขนาดที่ใช้อยู่ ${percent}%`;
    window.dispatchEvent(new Event('resize'));
  }

  function save(value) {
    apply(value);
    try {
      localStorage.setItem(key, String(percent));
      status.textContent = `บันทึกขนาด ${percent}% แล้ว`;
    } catch {
      status.textContent = 'ใช้ขนาดนี้ได้ชั่วคราว กรุณาเปิดการจัดเก็บข้อมูลเพื่อจำค่านี้';
    }
  }

  try { apply(localStorage.getItem(key)); } catch { apply(100); }
  for (const option of options) option.addEventListener('change', () => save(option.value));
  document.getElementById('reset-size')?.addEventListener('click', () => save(100));
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      try { apply(localStorage.getItem(key)); } catch {}
    }
  });
  window.addEventListener('beforeprint', () => { root.style.zoom = '1'; });
  window.addEventListener('afterprint', () => { root.style.zoom = String(percent / 100); });
})();
