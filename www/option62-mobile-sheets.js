/* Option 6.2 mobile Builder sheets: relocate existing live nodes; do not clone IDs/state. */
(() => {
  const BREAKPOINT = '(max-width: 760px)';
  function init() {
    const builder = document.getElementById('builderView');
    const library = builder?.querySelector('.builder-grid > .panel:first-child');
    const selectedPanel = builder?.querySelector('.builder-grid > div:nth-child(2) > .panel:first-child');
    const rounds = selectedPanel?.querySelector('.current-circuit-rounds-stack');
    if (!builder || !library || !selectedPanel || !rounds || document.getElementById('ksMobileBuilderActions')) return;

    const selectedHome = document.createComment('Option 6.2 selected panel home');
    const roundsHome = document.createComment('Option 6.2 rounds/rest home');
    selectedPanel.before(selectedHome);
    rounds.before(roundsHome);

    const actions = document.createElement('div');
    actions.id = 'ksMobileBuilderActions';
    actions.className = 'ks-mobile-builder-actions';
    const roundsButton = document.createElement('button');
    roundsButton.type = 'button';
    roundsButton.className = 'btn secondary';
    roundsButton.textContent = 'Rounds & Rest';
    const selectedButton = document.createElement('button');
    selectedButton.type = 'button';
    selectedButton.className = 'btn primary';
    selectedButton.textContent = 'View Selected';
    actions.append(roundsButton, selectedButton);
    library.append(actions);

    function sheet(title, labelledBy) {
      const dialog = document.createElement('dialog');
      dialog.className = 'ks-mobile-builder-sheet';
      dialog.setAttribute('aria-labelledby', labelledBy);
      const head = document.createElement('div');
      head.className = 'ks-mobile-sheet-header';
      const heading = document.createElement('h2');
      heading.id = labelledBy;
      heading.textContent = title;
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'btn secondary';
      close.textContent = 'Done';
      close.setAttribute('aria-label', 'Close ' + title);
      close.addEventListener('click', () => dialog.close());
      head.append(heading, close);
      const body = document.createElement('div');
      body.className = 'ks-mobile-sheet-body';
      dialog.append(head, body);
      builder.append(dialog);
      dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
      return {dialog, body};
    }
    const roundSheet = sheet('Rounds & Rest', 'ksRoundSheetTitle');
    const selectedSheet = sheet('Your Circuit', 'ksSelectedSheetTitle');
    const viewport = window.matchMedia(BREAKPOINT);
    let activeTrigger = null;
    [roundSheet.dialog, selectedSheet.dialog].forEach(dialog => {
      dialog.addEventListener('close', () => {
        if (activeTrigger?.isConnected) activeTrigger.focus({preventScroll: true});
        activeTrigger = null;
      });
    });
    function reconcile() {
      if (!viewport.matches) {
        if (roundSheet.dialog.open) roundSheet.dialog.close();
        if (selectedSheet.dialog.open) selectedSheet.dialog.close();
        selectedHome.after(selectedPanel);
        roundsHome.after(rounds);
      } else {
        roundSheet.body.append(rounds);
        selectedSheet.body.append(selectedPanel);
      }
      actions.hidden = !viewport.matches;
    }
    function open(target, trigger) {
      if (!viewport.matches) return;
      const other = target === roundSheet.dialog ? selectedSheet.dialog : roundSheet.dialog;
      if (other.open) other.close();
      activeTrigger = trigger;
      if (!target.open) target.showModal();
    }
    // Launching from the selected sheet navigates away from Builder.
    // Close the modal first so its top layer cannot obscure the Player.
    selectedPanel.querySelector('#launchCircuit')?.addEventListener('click', () => {
      if (selectedSheet.dialog.open) selectedSheet.dialog.close();
    }, {capture: true});
    roundsButton.addEventListener('click', () => open(roundSheet.dialog, roundsButton));
    selectedButton.addEventListener('click', () => open(selectedSheet.dialog, selectedButton));
    viewport.addEventListener('change', reconcile);
    reconcile();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
