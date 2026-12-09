(() => {
  'use strict';
  const form = document.getElementById('saleForm');
  if (!form) return;
  const el = id => document.getElementById(id), message = el('checkout-message'), panel = el('checkout-pending');
  const keyInput = el('checkoutRequestKey'), retry = el('checkout-retry'), submit = el('sale-submit');
  const storageKey = `kk.checkout.${form.dataset.storeId}.${form.dataset.userId}`;
  let pending = null, busy = false, navigating = false, reviewed = null;
  const dialog = el('checkout-dialog');
  let step = 0;
  function displayStep(index) {
    step = index;
    dialog.querySelector('.sale-steps').hidden = index === 3;
    const titles = ['ตรวจสอบรายการขาย', 'ชำระเงิน', 'ขายสำเร็จ', 'ตรวจสอบบิลค้าง'];
    el('checkout-heading').textContent = titles[index];
    dialog.querySelectorAll('.sale-steps li').forEach((node, i) => {
      if (i === index) node.setAttribute('aria-current', 'step');
      else node.removeAttribute('aria-current');
    });
    el('sale-summary').hidden = index !== 0;
    el('sale-payment').hidden = index !== 1;
    el('checkout-next').hidden = index !== 0;
    submit.hidden = index !== 1;
    el('checkout-back').textContent = index === 0 ? 'กลับไปแก้ไข' : 'ย้อนกลับ';
    for (const id of ['checkout-back','checkout-close']) el(id).hidden = index >= 2;
    for (const id of ['sale-done','sale-receipt','sale-new']) el(id).hidden = index !== 2;
    message.hidden = true;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.sale-scroll').scrollTop = 0;
    el('checkout-heading').focus();
  }
  el('review-sale').addEventListener('click', () => {
    if (!cart.length || busy) return;
    el('unit-count').textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
    el('review-lines').replaceChildren(...cart.map(item => {
      const line = document.createElement('li');
      const amount = document.createElement('strong');
      amount.textContent = baht(item.subtotal);
      line.append(item.name + ' × ' + item.quantity, amount);
      return line;
    }));
    displayStep(0);
  });
  el('checkout-next').addEventListener('click', async () => {
    if (busy) return;
    displayStep(1);
    try {
      const current = basket();
      if (reviewed?.basket !== JSON.stringify(current)) {
        changed();
        await review(current);
      }
    } catch (error) { show(error.message); }
  });
  el('checkout-back').addEventListener('click', () => {
    if (step === 1) {
      el('paymentConfirmed').checked = false;
      displayStep(0);
    }
    else dialog.close();
  });
  el('checkout-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (busy || pending || step >= 2) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    el('paymentConfirmed').checked = false;
    el('productCode').focus();
  });
  try { pending = JSON.parse(sessionStorage.getItem(storageKey) || 'null'); } catch { show('ข้อมูลรายการค้างไม่ถูกต้อง กรุณาตรวจประวัติการขายก่อนเริ่มบิลใหม่'); busy = true; }
  function show(text) {
    if (!dialog.open || pending) {
      displayStep(3);
    }
    message.textContent = text; message.hidden = false; message.focus();
  }
  function remember(value) {
    if (value) sessionStorage.setItem(storageKey, JSON.stringify(value)); else sessionStorage.removeItem(storageKey);
    pending = value; panel.hidden = !value;
    if (value) el('checkout-pending-description').textContent = value.productCodes.map((code, i) => `${code} × ${value.quantities[i]}`).join(', ');
  }
  function setBusy(value) {
    busy = value;
    for (const id of ['checkout-back','checkout-close','checkout-next','sale-submit']) el(id).disabled = value;
    form.querySelectorAll('button,input,select,textarea').forEach(control => { control.disabled = value; });
    retry.disabled = value; retry.textContent = value ? 'กำลังตรวจสอบรายการเดิม…' : 'ตรวจสอบและส่งรายการเดิมอีกครั้ง';
  }
  function cents(value) {
    const text = String(value).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(text)) throw new Error('จำนวนเงินต้องเป็นศูนย์หรือมากกว่า และไม่เกินสองตำแหน่งทศนิยม');
    const [whole, fraction = ''] = text.split('.'), result = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    if (!Number.isSafeInteger(result) || result > 99999999999999) throw new Error('จำนวนเงินเกินขอบเขต');
    return result;
  }
  const decimal = value => (value / 100).toFixed(2);
  const baht = value => Number(value).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' บาท';
  function basket() {
    const fields = new FormData(form), productCodes = fields.getAll('productCodes').map(String), quantities = fields.getAll('quantities').map(Number);
    if (!productCodes.length || quantities.some(q => !Number.isSafeInteger(q) || q <= 0)) throw new Error('กรุณาระบุสินค้าและจำนวนที่ถูกต้อง');
    const type = el('discountType').value, value = type === 'NONE' ? '0.00' : decimal(cents(el('discountValue').value));
    return { productCodes, quantities, discount: { type, value } };
  }
  async function post(url, body) {
    const response = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': form.elements.namedItem('_csrf').value }, body: JSON.stringify(body) });
    let result;
    try { result = await response.json(); } catch { throw new Error('ยังยืนยันผลรายการไม่ได้ กรุณาตรวจสอบรายการเดิมก่อนเริ่มใหม่'); }
    return { response, result };
  }
  function paymentMode() {
    const method = el('paymentMethod').value;
    el('mixed-payments').hidden = method !== 'MIXED'; el('cash-received').hidden = !['CASH', 'MIXED'].includes(method);
    updateChange();
  }
  // This calculator only reads a quote. Its input is outside the sale form.
  let calculatorTotal = null, calculatorRevision = 0, calculatorTimer;
  function calculateChange() {
    const output = el('calculator-change');
    output.classList.remove('text-success', 'text-danger');
    if (calculatorTotal === null) { output.textContent = 'รอยอดสุทธิเพื่อคำนวณเงินทอน'; return; }
    const value = el('calculator-received').value.trim();
    if (!value) { output.textContent = 'กรอกจำนวนเงินเพื่อดูเงินทอน'; return; }
    try {
      const difference = cents(value) - calculatorTotal;
      output.textContent = difference >= 0 ? `เงินทอน ${baht(difference / 100)}` : `ยังขาด ${baht(-difference / 100)}`;
      output.classList.add(difference >= 0 ? 'text-success' : 'text-danger');
    } catch (error) { output.textContent = error.message; }
  }
  function refreshCalculator() {
    const revision = ++calculatorRevision;
    clearTimeout(calculatorTimer);
    calculatorTotal = null;
    calculateChange();
    let current;
    try { current = basket(); }
    catch (error) { el('calculator-total').textContent = error.message; return; }
    el('calculator-total').textContent = 'กำลังคำนวณ…';
    calculatorTimer = setTimeout(async () => {
      try {
        const { response, result } = await post('/api/sales/quote', current);
        if (revision !== calculatorRevision) return;
        if (!response.ok || result.pricing?.payable == null) throw new Error('คำนวณยอดไม่สำเร็จ ลองกดคำนวณใหม่');
        calculatorTotal = cents(Number(result.pricing.payable).toFixed(2));
        el('calculator-total').textContent = baht(calculatorTotal / 100);
        calculateChange();
      } catch (error) {
        if (revision === calculatorRevision) el('calculator-total').textContent = 'คำนวณยอดไม่สำเร็จ กรุณาลองใหม่';
      }
    }, 250);
  }
  el('calculator-received').addEventListener('input', calculateChange);
  el('calculator-refresh').addEventListener('click', refreshCalculator);
  el('calculator-clear').addEventListener('click', () => {
    el('calculator-received').value = '';
    calculateChange();
    el('calculator-received').focus();
  });
  el('discountType').addEventListener('change', refreshCalculator);
  el('discountValue').addEventListener('input', refreshCalculator);
  new MutationObserver(refreshCalculator).observe(el('hiddenInputs'), { childList: true, subtree: true, attributes: true });
  refreshCalculator();
  function updateChange() {
    if(!reviewed)return;
    try {
      const applied=el('paymentMethod').value==='MIXED'?cents(el('payCash').value):cents(Number(reviewed.quote.pricing.payable).toFixed(2));
      const received=cents(el('cashReceived').value);
      el('cash-change').textContent=received>=applied?`เงินทอน ${baht((received-applied)/100)}`:`เงินสดยังขาด ${baht((applied-received)/100)}`;
    }catch{el('cash-change').textContent='กรอกยอดรับเงินจริงเพื่อดูเงินทอน';}
  }
  function changed() { reviewed = null; el('payment-review').hidden = true; el('paymentConfirmed').checked = false; submit.textContent = 'ตรวจสอบยอดชำระ'; }
  el('discountType').addEventListener('change', changed); el('discountValue').addEventListener('input', changed);
  el('paymentMethod').addEventListener('change', () => { paymentMode(); el('paymentConfirmed').checked = false; });
  for(const id of ['cashReceived','payCash','payTransfer','payCard'])el(id).addEventListener('input',()=>{el('paymentConfirmed').checked=false;updateChange();});
  el('documentType').addEventListener('change', () => { el('tax-buyer').hidden = el('documentType').value !== 'TAX_INVOICE'; });
  async function review(current) {
    setBusy(true);
    try {
      const { response, result } = await post('/api/sales/quote', current);
      if (!response.ok) throw new Error(result.message || result.detail || 'ตรวจสอบยอดไม่สำเร็จ กรุณาลองอีกครั้ง');
      const q = result.pricing;
      if (!q || !Number.isSafeInteger(result.taxRevision)) throw new Error('ข้อมูลยอดชำระไม่ครบถ้วน');
      reviewed = { basket: JSON.stringify(current), quote: result };
      for (const [name, field] of [['listed','listedAmount'],['discount','discount'],['net','net'],['tax','tax'],['total','payable']]) el(`quote-${name}`).textContent = baht(q[field]);
      el('quote-net-label').textContent = q.rule.mode === 'NONE' ? 'ยอดหลังส่วนลด' : 'ยอดก่อนภาษี';
      el('quote-tax-label').textContent = q.rule.mode === 'NONE' ? 'ไม่ได้เรียกเก็บ VAT' : `VAT ${q.rule.rate}%`;
      el('tax-invoice-option').disabled = !result.taxInvoiceAvailable;
      if (!result.taxInvoiceAvailable) { el('documentType').value = 'RECEIPT'; el('tax-buyer').hidden = true; }
      el('payment-review').hidden = false; el('paymentConfirmed').checked = false;
      el('cashReceived').value = Number(q.payable).toFixed(2); el('payCash').value = Number(q.payable).toFixed(2); el('payTransfer').value = '0'; el('payCard').value = '0';
      paymentMode(); submit.textContent = 'บันทึกขายและรับชำระ'; message.hidden = true;
    } finally { setBusy(false); }
  }
  function terms() {
    const q = reviewed.quote, total = cents(Number(q.pricing.payable).toFixed(2)), method = el('paymentMethod').value;
    if (!el('paymentConfirmed').checked) throw new Error('กรุณาตรวจรับเงินจริงและเลือกช่องยืนยันก่อนบันทึก');
    const reference = el('paymentReference').value.trim();
    const amounts = method === 'MIXED' ? [['CASH', cents(el('payCash').value)], ['TRANSFER', cents(el('payTransfer').value)], ['CARD', cents(el('payCard').value)]] : [[method, total]];
    if (amounts.reduce((sum, row) => sum + row[1], 0) !== total) throw new Error('ยอดชำระเงินสด โอน และบัตรรวมกันต้องเท่ากับยอดสุทธิ');
    const payments = amounts.filter(([, amount]) => amount > 0).map(([name, amount]) => {
      const received = name === 'CASH' ? cents(el('cashReceived').value) : amount;
      if (received < amount) throw new Error('เงินสดที่รับจริงน้อยกว่ายอดเงินสดที่ใช้ชำระ');
      return { method: name, amount: decimal(amount), received: decimal(received), reference: name === 'CASH' ? '' : reference };
    });
    const documentType = el('documentType').value;
    const buyer = documentType === 'TAX_INVOICE' ? { name: el('buyerName').value.trim(), address: el('buyerAddress').value.trim(), taxId: el('buyerTaxId').value.trim(), branchCode: el('buyerBranch').value.trim() } : null;
    if (buyer && (!buyer.name || !buyer.address || !/^\d{13}$/.test(buyer.taxId) || !/^\d{5}$/.test(buyer.branchCode))) throw new Error('กรุณากรอกข้อมูลผู้ซื้อใบกำกับภาษีให้ครบถ้วน');
    return { discount: q.pricing.discountRule, payments, expectedTotal: decimal(total), confirmed: true, taxRevision: q.taxRevision, documentType, buyer };
  }
  async function send(original) {
    if (busy) return;
    setBusy(true);
    try {
      const { response, result } = await post('/api/sales', original);
      if (!response.ok) {
        if ([400, 422].includes(response.status)) {
          remember(null);
          if (step === 3) displayStep(0);
          keyInput.value = crypto.randomUUID(); changed(); }
        throw new Error(result.message || result.detail || 'ยังยืนยันผลการขายไม่ได้ กรุณาตรวจสอบสิทธิ์และลองรายการเดิมอีกครั้ง');
      }
      if (!Number.isSafeInteger(result.id) || result.id <= 0) throw new Error('ผลตอบกลับไม่มีเลขอ้างอิงบิล กรุณาตรวจสอบรายการเดิม');
      remember(null);
      navigating = true;
      el('sale-receipt').href = `/sales/${result.id}/invoice`;
      displayStep(2);
    } catch (error) {
      const detail = error instanceof TypeError ? 'การเชื่อมต่อขัดข้อง ยังยืนยันผลการขายไม่ได้' : error.message;
      show(pending ? `${detail} ข้อมูลและรหัสเดิมถูกเก็บไว้สำหรับตรวจสอบซ้ำ` : detail);
    } finally { if (!navigating) setBusy(false); }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (busy || !dialog.open || step !== 1) return;
    if (pending) { show('มีบิลที่ยังไม่ได้รับผลยืนยัน กรุณาตรวจสอบรายการเดิมก่อนเริ่มบิลใหม่'); return; }
    try {
      const current = basket();
      if (!reviewed || reviewed.basket !== JSON.stringify(current)) { await review(current); return; }
      const original = { requestKey: keyInput.value || crypto.randomUUID(), productCodes: current.productCodes, quantities: current.quantities, terms: terms() };
      try { remember(original); } catch { throw new Error('ไม่สามารถเก็บรหัสรายการในเบราว์เซอร์ได้ กรุณาเปิดการจัดเก็บข้อมูลก่อนขาย'); }
      await send(original);
    } catch (error) { show(error.message || 'ตรวจสอบรายการไม่สำเร็จ กรุณาลองอีกครั้ง'); }
  });
  retry.addEventListener('click', () => { if (pending) send(pending); });
  if (pending) {
    if (!Array.isArray(pending.productCodes) || !Array.isArray(pending.quantities) || pending.productCodes.length !== pending.quantities.length || !pending.requestKey) { show('ข้อมูลรายการค้างไม่ถูกต้อง กรุณาตรวจประวัติการขายก่อนเริ่มบิลใหม่'); setBusy(true); }
    else { remember(pending); show('มีบิลที่ยังไม่ได้รับผลยืนยันจากครั้งก่อน กรุณาตรวจสอบรายการเดิม'); }
  }
})();
