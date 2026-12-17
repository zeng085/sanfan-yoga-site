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
