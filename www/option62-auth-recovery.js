/* Staging-first password recovery for Kinetosphere's existing Supabase client.
 * Keeps passwords in the browser/Supabase only; never logs them.
 */
(() => {
  function init() {
    const email = document.getElementById('cloudEmail');
    const actions = document.querySelector('#cloudSignIn')?.parentElement;
    if (!email || !actions || document.getElementById('ksForgotPassword')) return;
    if (typeof supabaseClient === 'undefined' || !supabaseClient?.auth) return;

    const forgot = document.createElement('button');
    forgot.id = 'ksForgotPassword';
    forgot.type = 'button';
    forgot.className = 'btn secondary';
    forgot.textContent = 'Forgot password?';
    actions.append(forgot);

    const form = document.createElement('form');
    form.id = 'ksRecoveryRequest';
    form.className = 'ks-auth-recovery hidden';
    form.setAttribute('aria-label', 'Request password reset');
    const text = document.createElement('p');
    text.textContent = 'Enter your staging account email to receive a reset link.';
    const address = document.createElement('input');
    address.type = 'email';
    address.required = true;
    address.autocomplete = 'email';
    address.setAttribute('aria-label','Account email');
    const send = document.createElement('button');
    send.type = 'submit';
    send.className = 'btn primary';
    send.textContent = 'Send reset link';
    const message = document.createElement('div');
    message.className = 'ks-recovery-status';
    message.setAttribute('role', 'status');
    message.setAttribute('aria-live', 'polite');
    form.append(text, address, send, message);
    actions.after(form);

    forgot.addEventListener('click', () => {
      form.classList.toggle('hidden');
      if (!form.classList.contains('hidden')) {
        address.value = email.value.trim();
        address.focus();
      }
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!address.reportValidity()) return;
      send.disabled = true;
      message.textContent = 'Requesting reset email…';
      try {
        const {error} = await supabaseClient.auth.resetPasswordForEmail(address.value.trim(), {
          redirectTo: window.location.origin + window.location.pathname
        });
        if (error) throw error;
        message.textContent = 'If this email has an account, check its inbox for a password reset link.';
      } catch (error) {
        message.textContent = 'Reset request failed: ' + (error?.message || 'Please try again.');
      } finally {
        send.disabled = false;
      }
    });

    const dialog = document.createElement('dialog');
    dialog.id = 'ksRecoveryDialog';
    dialog.className = 'ks-recovery-dialog';
    const update = document.createElement('form');
    update.method = 'dialog';
    update.innerHTML = '<h2>Set a new password</h2><p>Enter a new password for your Kinetosphere account.</p>';
    const password = document.createElement('input');
    password.type = 'password';
    password.required = true;
    password.minLength = 8;
    password.autocomplete = 'new-password';
    password.placeholder = 'New password (at least 8 characters)';
    password.setAttribute('aria-label', 'New password');
    const confirm = document.createElement('input');
    confirm.type = 'password';
    confirm.required = true;
    confirm.minLength = 8;
    confirm.autocomplete = 'new-password';
    confirm.placeholder = 'Confirm new password';
    confirm.setAttribute('aria-label', 'Confirm new password');
    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'btn primary';
    save.textContent = 'Update password';
    const result = document.createElement('div');
    result.setAttribute('role', 'status');
    result.setAttribute('aria-live', 'polite');
    update.append(password, confirm, save, result);
    dialog.append(update);
    document.body.append(dialog);

    update.addEventListener('submit', async event => {
      event.preventDefault();
      if (password.value !== confirm.value) {
        result.textContent = 'The passwords do not match.';
        return;
      }
      if (!password.reportValidity() || !confirm.reportValidity()) return;
      save.disabled = true;
      result.textContent = 'Updating password…';
      try {
        const {error} = await supabaseClient.auth.updateUser({password: password.value});
        if (error) throw error;
        password.value = '';
        confirm.value = '';
        dialog.close();
        form.classList.add('hidden');
        const status = document.getElementById('cloudStatus');
        if (status) status.textContent = 'Password updated. You can now sign in with your new password.';
        // End the temporary recovery session; do not leave a recovery link signed in.
        await supabaseClient.auth.signOut();
        if (window.location.hash.includes('access_token') || window.location.hash.includes('type=recovery')) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } catch (error) {
        result.textContent = 'Password update failed: ' + (error?.message || 'Try again.');
      } finally {
        save.disabled = false;
      }
    });
    supabaseClient.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setTimeout(() => { if (!dialog.open) dialog.showModal(); }, 0);
      }
    });
    // Handle a recovery link returning before the subscription is initialized.
    if (new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery') {
      supabaseClient.auth.getSession().then(({data, error}) => {
        if (!error && data?.session && !dialog.open) dialog.showModal();
      }).catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
