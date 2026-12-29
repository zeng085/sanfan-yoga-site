// Calculations and drafting happen on this device. No order details are transmitted.
(() => {
  for (const box of document.querySelectorAll('[data-sf-cost]')) {
    const inputs = [...box.querySelectorAll('input')];
    const output = box.querySelector('output');
    const reset = box.querySelector('button');
    const zh = document.documentElement.lang.startsWith('zh');
    const format = new Intl.NumberFormat(zh ? 'zh-CN' : 'en-US', { style:'currency', currency:zh?'CNY':'USD' });
    const money = cents => format.format(cents / 100);
    function update() {
      if (!inputs.every(field => field.validity.valid && Number.isFinite(field.valueAsNumber))) {
        output.textContent = zh ? '请填写全部费用，金额最多两位小数，托盘日为正整数。' : 'Check all four entries. Use non-negative costs to two decimals and a positive whole number of pallet-days.';
        return;
      }
      const [setup, storage, extra] = inputs.slice(0,3).map(field => Math.round(field.valueAsNumber * 100));
      const days = inputs[3].valueAsNumber;
      const monthly = setup * 3;
      const single = setup + storage * days + extra;
      const delta = monthly - single;
      const saving = money(Math.abs(delta));
      const result = zh ? (delta===0?'两种方式费用相同。':delta>0?'合并生产节省 '+saving+'。':'逐月生产节省 '+saving+'。')
        : (delta===0?'Both cost the same.':delta>0?'One run saves '+saving+'.':'Monthly runs save '+saving+'.');
      output.textContent = (zh ? '逐月生产 '+money(monthly)+'，合并生产 '+money(single)+'。' : 'Three runs cost '+money(monthly)+'. One run costs '+money(single)+'. ') + result;
    }
    reset.hidden=false;
    reset.addEventListener('click', () => { inputs.forEach(f=>{f.value=f.defaultValue}); update(); });
    box.addEventListener('input',update);
    update();
  }
  for (const button of document.querySelectorAll('[data-sf-copy]')) {
    const message = button.closest('.sf-case').querySelector('.sf-message');
    const status = button.nextElementSibling;
    if (!message || !navigator.clipboard) continue;
    button.hidden=false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(message.textContent.trim());
        status.textContent = '已复制，可粘贴到微信后修改数量。';
      } catch {
        status.textContent = '请长按或选中上方文字复制。';
      }
    });
  }
})();
