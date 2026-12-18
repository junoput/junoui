import { icon } from './catalogue.js';

const TOAST_ICON = {
  nominal: 'check-circle',
  active: 'info',
  target: 'check-circle',
  caution: 'warning',
  warning: 'warning-circle',
};
export function showToast(stack, role, msg) {
  const t = document.createElement('div');
  t.className = `juno-toast juno--${role}`;
  t.setAttribute('role', 'status');
  t.innerHTML =
    `<span class="juno-toast__icon">${icon(TOAST_ICON[role] || 'info')}</span>` +
    `<span class="juno-toast__text"></span>` +
    `<button class="juno-toast__close" aria-label="Dismiss">${icon('x', 'juno-icon--sm')}</button>`;
  t.querySelector('.juno-toast__text').textContent = msg;
  while (stack.children.length >= 3) stack.firstElementChild.remove();
  stack.appendChild(t);
  let gone = false;
  const remove = () => {
    if (gone) return;
    gone = true;
    t.classList.add('juno-toast--leaving');
    t.addEventListener('transitionend', () => t.remove(), { once: true });
    setTimeout(() => t.remove(), 400);
  };
  t.querySelector('.juno-toast__close').addEventListener('click', remove);
  let timer;
  const pause = () => clearTimeout(timer);
  const resume = () => {
    pause();
    if (!t.matches(':hover, :focus-within')) timer = setTimeout(remove, 4000);
  };
  t.addEventListener('pointerenter', pause);
  t.addEventListener('pointerleave', resume);
  t.addEventListener('focusin', pause);
  t.addEventListener('focusout', () => setTimeout(resume));
  resume();
}

export function notify(message, role = 'nominal') {
  showToast(document.getElementById('toast-stack'), role, message);
}

export async function copy(text, message = 'Link copied') {
  try {
    await navigator.clipboard.writeText(text);
    notify(message);
    return true;
  } catch {
    notify('Select the text and copy it manually.', 'caution');
    return false;
  }
}

// An insecure LAN preview or a restricted clipboard can still expose the
// exact same snippet for a keyboard or long-press copy.
export async function copyOrSelect(text, message) {
  if (await copy(text, message)) return true;
  const dialog = document.createElement('dialog');
  dialog.className = 'juno-modal';
  dialog.setAttribute('aria-label', 'Copy manually');
  dialog.innerHTML =
    '<form class="juno-modal__body juno-stack" method="dialog"><label class="juno-field__label" for="manual-copy">Select and copy the text</label><textarea id="manual-copy" class="juno-input juno-mono" readonly></textarea><button class="juno-btn">Done</button></form>';
  const area = dialog.querySelector('textarea');
  area.value = text;
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.appendChild(dialog);
  dialog.showModal();
  area.select();
  return false;
}
