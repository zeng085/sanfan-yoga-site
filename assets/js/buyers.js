// Optional buyer tools. Keep every original URL usable without storage or JavaScript.
(() => {
  'use strict';
  const $ = (q, parent = document) => parent.querySelector(q);
  const all = (q, parent = document) => Array.from(parent.querySelectorAll(q));
  const pendingKey = 'sf-quote-intent-v1';
  const emit = (event, props = {}) => {
    // The shared consent gate creates gtag only after opt-in.
    if (typeof window.gtag === 'function') window.gtag('event', event, {page_path: location.pathname, ...props});
  };
  const node = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const directBrief = document.getElementById('quote-checklist');
  if (directBrief && location.hash === '#quote-checklist') directBrief.open=true;
  const spec = $('[data-item][data-group]');
  const tool = $('#reformer-compare');
  const form = $('#inquiry-form');
  const chosen = () => tool ? all('select', tool).map(el => el.value).filter(Boolean) : [];
  const quantity = () => $('[data-spec="Quantity"]')?.value.trim() || '';
  const models = new Map();
  const selection = () => {
    if (tool) return chosen().map(key => {
      const [line, material, a, b, weight] = models.get(key);
      return key + ' (' + line + ', ' + material + ') — packing ' + [a,b].filter(v => v && v !== '—').join(' + ') + ', gross weight ' + weight;
    }).join('\n') + '\nPlease confirm the assembled footprint, working clearance, carriage travel and delivery requirements.';
    if (!spec) return '';
    return [spec.dataset.item, ...all('[data-spec]', spec)
      .filter(el => el.dataset.spec !== 'Quantity' && el.value.trim())
      .map(el => el.dataset.spec + ' — ' + el.value.trim())].join('\n');
  };
  if (spec) {
    spec.hidden = false;
    spec.addEventListener('change', () => emit('select_specification', {product_group:spec.dataset.group}));
  }
  if (tool) {
    for (const cell of all('#spec-all td.model')) {
      const name = cell.firstChild.textContent.trim();
      const fields = Array.from(cell.parentElement.cells).slice(1).map(c => c.textContent.trim());
      models.set(name, fields);
    }
    const choices = $('#sf-choices');
    const output = $('#sf-comparison');
    const fields = ['Series', 'Material', 'Packing A', 'Packing B', 'Gross weight'];
    const buttons = $('.sf-buttons',tool);
    const refresh = () => {
      const names = chosen();
      for (const select of all('select',choices)) {
        for (const option of select.options) option.disabled = names.includes(option.value) && !option.selected;
      }
      buttons.hidden = !names.length;
      $('[role=status]',buttons).textContent = '';
      output.replaceChildren();
      if (!names.length) return;
      const table = document.createElement('table');
      table.setAttribute('aria-label','Selected reformers');
      table.style.setProperty('--models', names.length);
      const head = table.createTHead().insertRow();
      for (const text of ['Model',...names]) head.append(node('th',text));
      const body = table.createTBody();
      fields.forEach((title,i) => {
        const row = body.insertRow();
        row.append(node('th',title));
        for (const n of names) {
          const v = models.get(n)[i];
          row.append(node('td', v && v !== '—' ? v : 'Confirm with us'));
        }
      });
      output.append(table);
    };
    for (let slot = 1; slot <= 3; slot++) {
      const label = node('label','Model '+slot);
      const select = document.createElement('select');
      select.add(new Option('Select a model',''));
      for (const [key, row] of models) select.add(new Option(key + ' · ' + row[1],key));
      label.append(select);
      choices.append(label);
      select.addEventListener('change', () => {
        refresh();
        if (chosen().length >= 2) emit('compare_reformers',{item_count:chosen().length});
      });
    }
    $('[data-empty]',tool).onclick = () => {
      all('select',tool).forEach(el => el.value='');
      refresh();
      $('select',choices).focus();
    };
    refresh();
    tool.hidden = models.size === 0;
  }

  // No contact details, artwork, referral query or free-form message goes to analytics.
  for (const button of all('[data-copy]')) {
    button.hidden = false;
    button.addEventListener('click', async () => {
      const region = button.closest('.sf-tool, .sf-brief');
      const status = $('[role=status]',region);
      const template = $('[data-template]',region);
      const text = template ? template.value : [
        'Please quote the following for me.',selection(),
        'Quantity — '+(quantity() || 'please advise on minimum order'),
        'Delivery destination — ','Please confirm sample and bulk pricing separately.'
      ].join('\n');
      if (!text.trim()) {status.textContent='Enter a request first.'; return;}
      $('.sf-fallback',region)?.remove();
      try {
        await navigator.clipboard.writeText(text);
        status.textContent='Copied. Paste into your email or chat.';
        emit('copy_enquiry');
      } catch {
        const area = template || document.createElement('textarea');
        if (!template) {
          area.className='sf-fallback';
          area.setAttribute('aria-label','Enquiry to copy');
          region.append(area);
          area.value=text;
        }
        area.select();
        status.textContent='Select and copy this text manually.';
      }
    });
  }

  // Carry intent only on the existing deliberate quote link, once, within this tab.
  if (spec || tool) {
    // A cancelled navigation must never fill an unrelated visit.
    const forget = () => { try { sessionStorage.removeItem(pendingKey); } catch {} };
    forget();
    window.addEventListener('pageshow', e => { if (e.persisted) forget(); });
    for (const link of all('[data-forward], a[data-i18n="pd.quote"]')) {
      link.addEventListener('click', e => {
        if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        try {
          sessionStorage.setItem(pendingKey, JSON.stringify({
            time:Date.now(), path:location.pathname, target:link.pathname+link.search,
            group:tool ? 'pilates' : spec.dataset.group, item:selection(), qty:quantity(),
            models:chosen().join(', ')
          }));
          setTimeout(forget,300000);
        } catch { /* Plain contact link remains available. */ }
      });
    }
  }

  if (!form) return;
  const field = name => form.elements.namedItem(name);
  const product = field('product');
  const context = $('#sf-context');
  const query = new URLSearchParams(location.search);
  const update = () => product.dispatchEvent(new Event('change',{bubbles:true}));
  const plans = {
    print:['yoga','One printed mat','Send your design by email or describe its placement below. Include the destination country.'],
    bulk:['yoga','Private label or bulk','Share quantities per design, target dimensions and packaging.'],
    studio:['pilates','Pilates equipment','Include your preferred models, room size and delivery access.'],
    help:['other','Help choosing','Tell us how you plan to use the product and where it needs to go.']
  };
  const prompt = $('.sf-plan-tip');
  const project = field('project_type');
  function clearSelection() {
    context.hidden = true;
    for (const name of ['requested_spec','item_source']) {
      field(name).value='';
      field(name).disabled=true;
    }
    if (field('qty').dataset.autofill === field('qty').value) field('qty').value='';
    if (field('model').dataset.autofill === field('model').value) field('model').value='';
  }
  function highlight(plan) {
    for (const btn of all('[data-plan]')) btn.setAttribute('aria-pressed', String(plan===btn.dataset.plan));
    project.disabled = !plan;
    project.value = plan ? plans[plan][1] : '';
    prompt.textContent = plan ? plans[plan][2] : '';
  }
  $('.sf-choices').hidden=false;
  $('[data-clear]').onclick=() => {clearSelection(); highlight(''); field('name').focus();};
  for (const btn of all('[data-plan]')) {
    btn.onclick = () => {
      const key=btn.dataset.plan;
      const keepFamily=key==='bulk' && !['pilates','other'].includes(product.value);
      if (!keepFamily && (product.value!==plans[key][0] || key==='print')) {
        clearSelection();
        product.value=plans[key][0];
        update();
      }
      if (key==='print' && !field('qty').value) field('qty').value=field('qty').dataset.autofill='1';
      if (key!=='print' && project.value===plans.print[1] && field('qty').dataset.autofill==='1' && field('qty').value==='1') field('qty').value='';
      if (key!=='studio') field('customization').value=key==='help'?'not-sure':'full-custom';
      highlight(key);
      emit('select_project',{project:key});
      if (matchMedia('(max-width: 780px)').matches) form.scrollIntoView({block:'start'});
    };
  }
  product.addEventListener('change',()=>{clearSelection();highlight('');});
  if (query.get('product')==='pilates') highlight('studio');
  try {
    const raw = sessionStorage.getItem(pendingKey);
    sessionStorage.removeItem(pendingKey);
    const data = raw && JSON.parse(raw);
    const referrer = document.referrer && new URL(document.referrer);
    if (data && !query.has('model') && !query.has('use') &&
        data.target===location.pathname+location.search && referrer.origin===location.origin &&
        data.path===referrer.pathname && Date.now()-data.time < 300000 &&
        Array.from(product.options).some(o=>o.value===data.group)) {
      product.value=data.group;
      update();
      if (data.models) {
        field('model').value=field('model').dataset.autofill=data.models;
        highlight('studio');
      } else field('customization').value='not-sure';
      field('qty').value=field('qty').dataset.autofill=data.qty;
      context.hidden=false;
      field('requested_spec').disabled=field('item_source').disabled=false;
      field('requested_spec').value=data.item;
      field('item_source').value=data.path;
      if (!location.hash) form.scrollIntoView({block:'start'});
    }
  } catch { /* Referrer or storage may be unavailable. */ }
  // Discard hidden model and source data if a visitor explicitly switches projects.
  product.addEventListener('change',()=>{
    if (product.value!=='pilates') {
      field('model').value='';
      field('source_page').value='';
      field('inquiry_use').value='';
    }
  });
  let started=false;
  form.addEventListener('input',()=>{if (!started) {emit('inquiry_start');started=true;}});
  form.addEventListener('reset',()=>queueMicrotask(()=>{started=false;clearSelection();highlight('');}));
})();
