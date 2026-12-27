(() => {
  const copy=document.querySelector('[data-wb-copy]');
  if (!copy) return;
  copy.hidden=false;
  copy.onclick=async()=>{
    const status=copy.closest('.wb-cn-note').querySelector('[role=status]');
    const p=document.querySelector('[data-wb-text]');
    try {await navigator.clipboard.writeText(p.textContent);status.textContent='已复制，可粘贴到微信后补充需求。';}
    catch {const r=document.createRange();r.selectNodeContents(p);const s=window.getSelection();s.removeAllRanges();s.addRange(r);status.textContent='内容已选中，请手动复制。';}
  };
})();
