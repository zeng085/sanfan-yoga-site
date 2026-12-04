(() => {
  'use strict';

  const form = document.getElementById('printed-sample-form');
  if (!form) return;
  const status = document.getElementById('print-quote-status');
  const submit = form.querySelector('button[type="submit"]');
  const initialLabel = submit.textContent;
  let pending = false;
  const report = (message, error = false) => {
    status.dataset.error = String(error);
    status.textContent = message;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    const data = new FormData(form);
    if (data.get('_gotcha')) return;
    const country = form.elements.namedItem('destination');
    country.value = country.value.trim();
    if (!country.reportValidity()) return;
    data.set('destination', country.value);
    const artwork = form.elements.namedItem('artwork_link');
    if (artwork.value && !/^https?:\/\//i.test(artwork.value)) {
      report('Please use an http or https artwork link, or leave the field blank.', true);
      artwork.focus();
      return;
    }

    pending = true;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    report('');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error('Submission was not accepted');
    } catch {
      report('We could not confirm your submission. Your entries are still here. Please try again or email sales@fjsanfan.com.', true);
      return;
    } finally {
      pending = false;
      submit.disabled = false;
      submit.textContent = initialLabel;
    }

    form.reset();
    report('Thanks! We received your printed sample enquiry and will reply by email.');
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'generate_lead', {
        form_name: 'printed_sample_quote',
        product_interest: 'custom_printed_pu_mat',
        page_language: 'en',
        page_path: location.pathname
      });
    }
  });
})();
