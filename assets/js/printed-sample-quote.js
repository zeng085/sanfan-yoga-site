(() => {
  'use strict';

  const button = document.getElementById('print-quote-copy');
  const address = document.getElementById('print-quote-email');
  const status = document.getElementById('print-quote-status');
  if (!button || !address || !status) return;

  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      status.textContent = 'Email address copied.';
      if (typeof window.gtag === 'function') window.gtag('event','contact_click',{channel:'copy_email',page_path:location.pathname});
    } catch {
      status.textContent = 'Could not copy automatically. Select the email address above and copy it manually.';
    }
  });
})();

// Keep the original email workflow available when scripts or forms are unavailable.
(() => {
  'use strict';
  const form = document.getElementById('pu-request');
  if (!form) return;
  const field = name => form.elements.namedItem(name);
  const button = form.querySelector('button[type=submit]');
  const status = form.querySelector('.pu-status');
  const summary = form.querySelector('.pu-summary');
  const project = field('project_type');
  const qty = field('qty');
  const brief = () => {
    const n = qty.valueAsNumber;
    const label = project.selectedOptions[0].textContent;
    return label + ' · ' + (qty.validity.valid ? n + (n === 1 ? ' mat' : ' mats') : 'Check quantity') +
      ' · ' + (field('destination').value.trim() || 'Destination pending') +
      '. Please quote production and shipping separately and confirm the print method.';
  };
  const update = () => { summary.textContent = brief(); };
  const track = event => {
    if (typeof window.gtag !== 'function') return;
    try {
      window.gtag('event', event, {form_name:'pu_print_quote', product_interest:'printed_pu',
        page_path:location.pathname, project_type:project.value});
    } catch { /* An analytics error must not turn a sent enquiry into a retry. */ }
  };
  // Only a small set of campaign labels is allowed. Never forward the full URL or referrer.
  function channel() {
    if (typeof window.gtag !== 'function') return '';
    const p = new URLSearchParams(location.search);
    const tagged = (p.get('utm_source') || '').toLowerCase();
    const known = ['pinterest','linkedin','youtube','chatgpt.com','chatgpt','google'];
    if (known.includes(tagged)) return 'tag / ' + tagged;
    if (tagged || !document.referrer) return '';
    try {
      const host = new URL(document.referrer).hostname;
      const ref = ['chatgpt.com','chat.openai.com','pinterest.com','linkedin.com','youtube.com','google.com']
        .find(d => host === d || host.endsWith('.' + d));
      return ref ? 'referral / ' + ref : '';
    } catch { return ''; }
  }
  function notice(text, error = false) {
    status.textContent = text;
    status.toggleAttribute('data-error', error);
    status.focus();
  }
  let started = false;
  form.addEventListener('input', () => {
    if (!started) { started = true; track('inquiry_start'); }
    if (!button.disabled) status.textContent = '';
    update();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || field('_gotcha').value) return;
    const destination = field('destination');
    const artwork = field('artwork_link');
    if (!destination.value.trim()) { notice('Please enter your delivery country or region.',true); destination.focus(); return; }
    if (artwork.value) {
      let link;
      try { link = new URL(artwork.value); } catch { /* show validation below */ }
      if (!link || link.protocol !== 'https:' || link.username || link.password) {
        notice('Use an HTTPS link without a username or password, or leave the artwork field blank.',true);
        artwork.focus(); return;
      }
    }
    if (location.protocol !== 'https:' || !['fjsanfan.com','www.fjsanfan.com'].includes(location.hostname)) {
      notice('Preview only. No enquiry was sent.'); return;
    }
    const data = new FormData(form);
    data.set('message', brief() + '\n' + field('notes').value.trim());
    const hint = channel();
    if (hint) data.set('page_channel_hint', hint);
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = '';
    const controls = [...form.querySelectorAll('input,textarea,select')];
    controls.forEach(el => el.disabled = true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(form.action, {method:'POST', body:data, headers:{Accept:'application/json'},
        signal:controller.signal, redirect:'error', referrerPolicy:'origin'});
      if (!res.ok) throw new Error('Submission failed');
      track('generate_lead');
      form.reset();
      started = false;
      notice('Request received. We’ll reply by email. To add artwork, email sales@fjsanfan.com from the same address.');
    } catch {
      track('inquiry_error');
      notice('We could not confirm delivery. Your details are still here. Check your connection or email sales@fjsanfan.com.', true);
    } finally {
      clearTimeout(timer);
      controls.forEach(el => el.disabled = false);
      button.disabled = false;
      button.textContent = 'Ask for a quote';
      update();
    }
  });
  update();
  form.hidden = false;
})();
