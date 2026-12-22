/* Staging-only QA diagnostics: no notes, emails, tokens, or user content captured. */
(() => {
  function init() {
    const controls = document.querySelector('#playerView .controls');
    const next = document.getElementById('nextBtn');
    if (!controls || !next || document.getElementById('ksPlayerQaDiagnostic')) return;
    const panel = document.createElement('div');
    panel.id = 'ksPlayerQaDiagnostic';
    panel.setAttribute('role', 'status');
    panel.setAttribute('aria-live', 'polite');
    panel.style.cssText = 'grid-column:1/-1;width:100%;border:1px dashed #87989d;padding:8px 10px;border-radius:10px;font:12px/1.5 system-ui;background:var(--panel,#26343d);color:var(--text,#fff);overflow-wrap:anywhere';
    panel.textContent = 'STAGING QA · Player progression monitor ready';
    controls.after(panel);
    let lastError = '';
    window.addEventListener('error', event => {
      lastError = String(event.message || 'Unknown script error').slice(0, 130);
      panel.textContent = 'STAGING QA · Player script error: ' + lastError;
    });
    function snapshot() {
      try {
        const count = typeof getActiveItems === 'function' ? getActiveItems().length : -1;
        const expected = typeof activeCircuit === 'object' && activeCircuit ? (activeCircuit.items || []).length : -1;
        const cursor = typeof currentExercise === 'number' ? currentExercise + 1 : -1;
        const counter = document.getElementById('exerciseMetric')?.textContent?.trim() || '—';
        const intermission = document.body.classList.contains('player-intermission-active');
        const setRest = document.body.classList.contains('player-set-rest-active');
        return 'position=' + cursor + ', playable=' + count + ', saved=' + expected + ', display=' + counter + ', roundEnd=' + intermission + ', setRest=' + setRest;
      } catch (err) { return 'snapshot error: ' + String(err?.message || err).slice(0,100); }
    }
    next.addEventListener('click', () => {
      const before = snapshot();
      lastError = '';
      setTimeout(() => {
        panel.textContent = 'STAGING QA · NEXT click received | before: ' + before + ' | after: ' + snapshot() + (lastError ? ' | ERROR: ' + lastError : '');
      }, 300);
    }, {capture:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
