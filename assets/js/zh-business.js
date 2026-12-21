// WeChat-only contact and local buying tools for the /zh/ pages.
(() => {
  const $ = q => document.querySelector(q);
  const wx = 'sanfan_999';
  const dialog = $('#cn-wx');
  const form = $('[data-cn-local]');
  const params = new URLSearchParams(location.search);
  const presets = {
    dropship: ['预计日单量', '如 20 单', '抖音或私域、款式、开播日期、分寄或集货', '请确认聚水潭对接方式、云仓可发款式与库存、代发价和运费，以及发货时效、单号回传与退换安排。'],
    bulk: ['采购数量', '如 每色 300 张', '材质、尺寸、颜色、标志、包装和到货时间', '请按每款每色核对起订量、阶梯报价、打样费、包装费、含税条件与交货时间。'],
    export: ['首单或补单数量', '如 1,000 张', '目的国、平台或商超、包装标签、验货要求、交货条款', '请分别确认样品费、交货报价、装箱数、外箱尺寸、毛重、贴标、检测资料和交期。'],
    custom: ['数量', '如 1 张', '尺寸、印花图案、印刷位置或其他要求', '请帮我确认来图要求、打样方式、费用和寄出时间。']
  };
  function track(channel) {
    if (typeof window.gtag === 'function') window.gtag('event','contact_click',{channel, page_path:location.pathname});
  }
  const inquiry = $('.cn-feature a[href*="contact.html?"]');
  const summary = $('[data-cn-summary]');
  if (inquiry) summary.href = inquiry.href;
  if (location.pathname.endsWith('/custom-printed-pu-yoga-mat.html')) {
    summary.href = '/zh/contact.html?service=custom&item=PU印花瑜伽垫';
  }
  if (!form && (inquiry || location.pathname.endsWith('/custom-printed-pu-yoga-mat.html'))) {
    $('.nav-actions a.btn').href = summary.href;
  }
  if (form) {
    summary.remove();
    form.hidden = false;
    form.addEventListener('submit', e => e.preventDefault());
    const field = key => form.elements.namedItem(key);
    const product = field('product'), service = field('service');
    if ([...product.options].some(o => o.value === params.get('product'))) product.value = params.get('product');
    const item = (params.get('item') || '').replace(/[\r\n]/g,' ').slice(0,100);
    if (item) field('message').value = item;
    const model = params.get('model') || '';
    if (/^[A-Za-z0-9][A-Za-z0-9 .+()-]{0,59}$/.test(model)) field('model').value = model;
    const key = params.get('service');
    service.value = Object.hasOwn(presets,key) ? key :
      product.value === 'pilates' ? 'bulk' : item.includes('印花') ? 'custom' : 'dropship';
    function render() {
      const [label, hint, text] = presets[service.value];
      field('channel').placeholder = {
        dropship:'如 抖音小店、私域团购', bulk:'如 品牌、经销商、瑜伽馆',
        export:'如 亚马逊美国站、德国商超', custom:'如 个人、品牌打样'
      }[service.value];
      $('label[for="inq-qty"]').textContent = label;
      field('qty').placeholder = hint;
      field('message').placeholder = text;
      $('[data-pilates-field]').hidden = product.value !== 'pilates';
    }
    product.addEventListener('change',render);
    service.addEventListener('change',render);
    render();
    if (location.hash === '#inquiry-form') form.scrollIntoView({behavior:'instant'});
  }
  function compose() {
    const f = form.elements;
    const service = f.namedItem('service'), product = f.namedItem('product');
    const parts = ['你好，三梵！我想咨询' + service.selectedOptions[0].text.split(' · ')[0] + '。',
      '产品：' + product.selectedOptions[0].text];
    for (const name of ['channel','model','qty','destination','message','name','company']) {
      if (name === 'model' && product.value !== 'pilates') continue;
      const field = f.namedItem(name);
      if (field.value.trim()) parts.push(field.labels[0].textContent + '：' + field.value.trim());
    }
    parts.push(presets[service.value][3]);
    return parts.join('\n');
  }
  const open = $('[data-cn-open]');
  if (dialog.showModal) {
    open.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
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
      const id = btn.dataset.cnCopy === 'wx';
      const text = id ? wx : compose();
      try {
        await navigator.clipboard.writeText(text);
        note.textContent = id ? '已复制，请到微信添加朋友' : '已复制，请到微信粘贴发送';
        track(id ? 'copy_wechat_id' : 'copy_wechat_inquiry');
      } catch {
        const area = document.createElement('textarea');
        area.readOnly = true;
        area.value = text;
        area.rows = id ? 1 : 5;
        area.setAttribute('aria-label','长按复制');
        note.replaceChildren('请长按下方文字复制', area);
        area.select();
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
