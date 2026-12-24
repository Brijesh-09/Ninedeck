(() => {
  /* Copy buttons */
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const code = b.previousElementSibling;
    try { await navigator.clipboard.writeText(code.textContent); b.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(code); b.textContent = 'Selected'; }
    setTimeout(() => b.textContent = 'Copy', 1600);
  }));

  /* Open the troubleshooting answer a link points at */
  const openTarget = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') t.open = true; };
  addEventListener('hashchange', openTarget); openTarget();
})();
