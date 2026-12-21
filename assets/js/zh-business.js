// WeChat-only contact and local buying tools for the /zh/ pages.
(() => {
  const $ = q => document.querySelector(q);
  const wx = 'sanfan_999';
  const dialog = $('#cn-wx');
  const topic = $('[data-cn-topic]');
  const summary = $('[data-cn-summary]');
  const inquiry = $('.cn-feature a[href*="contact.html?"]');
  function showTopic(url, el) {
    const params = url.searchParams;
    const service = {dropship:'一件代发', bulk:'批量采购', export:'外贸供货', custom:'来图定制'};
    const key = params.get('service');
    const label = params.get('model') || params.get('item') || (Object.hasOwn(service,key) && service[key]);
    el.hidden = !label;
    el.textContent = label ? '正在咨询 · ' + label.slice(0, 80) : '';
  }
  if (topic) {
    showTopic(new URL(location.href), topic);
    summary.hidden = true;
  }
  const context = document.createElement('p');
  context.className = 'cn-topic';
  $('#cn-wx-label').after(context);
  function track(channel) {
    if (typeof window.gtag === 'function') window.gtag('event','contact_click',{channel, page_path:location.pathname});
  }
  // Keep anchors functional without JS and for users opening a new tab.
  if (dialog.showModal) {
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href^="/zh/contact.html"]');
      if (!link || link === summary || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const url = new URL(link.search ? link.href : inquiry?.href || (topic && location.href) || link.href);
      if (!url.search && location.pathname.endsWith('/custom-printed-pu-yoga-mat.html')) {
        url.searchParams.set('item','PU印花瑜伽垫');
      }
      summary.href = url.href;
      showTopic(url, context);
      dialog.showModal();
      track('wechat_qr');
    });
    $('.cn-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click', e => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
    });
  }
  document.querySelectorAll('[data-cn-copy]').forEach(btn => {
    btn.hidden = false;
    const note = document.createElement('div');
    note.className = 'cn-response';
    note.setAttribute('role','status');
    btn.after(note);
    btn.addEventListener('click',async () => {
      try {
        await navigator.clipboard.writeText(wx);
        note.textContent = '已复制，请到微信添加朋友';
        track('copy_wechat_id');
      } catch {
        note.textContent = '请长按或选中微信号复制';
      }
    });
  });
  const calc = $('.cn-calculator');
  if (calc) {
    calc.hidden = false;
    const fields = [...calc.querySelectorAll('input')];
    const out = calc.querySelector('output');
    calc.addEventListener('input',()=>{
      if (fields.some(f=>!f.validity.valid || Number(f.value)>100000000)) {
        out.textContent = '请输入销售额和供货价，金额范围为 0 至 1 亿元，最多两位小数';
        return;
      }
      const [sales,...costs] = fields.map(f=>Math.round(Number(f.value)*100));
      const left = sales-costs.reduce((a,b)=>a+b,0);
      out.textContent = '每单结余　' + (left/100).toFixed(2) + ' 元';
    });
  }
})();
