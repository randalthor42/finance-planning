/**
 * @file Short notifications (toasts) shown in a corner of the screen: the region, how long each stays, and Undo. One
 * toast is the design system's Toast (ui/ds/Toast.jsx).
 */
import { maskMoney } from '../../core/format.js';
import { $t } from '../../core/i18n.js';
import { Store } from '../../state/store.js';
import { $, h } from '../dom.js';
import { Toast } from '../ds/Toast.jsx';

/**
 * Shows a short notice that disappears on its own, above pop-ups too; at most four are kept.
 * @param {string} text What was just done. Amounts are hidden in it while amounts are hidden.
 * @param {{ kind?: 'undo'|'bad', undo?: boolean }} [o] `undo` adds an Undo button (and leaves it longer); `kind`
 *   gives the tone: `undo` (accent), `bad` (a failure), none (done).
 * @returns {void}
 */
export function toast(text, o) {
  o = o || {};
  const box = $('#toasts');
  let tone = 'good';
  if (o.kind === 'undo') {
    tone = 'accent';
  } else if (o.kind === 'bad') {
    tone = 'bad';
  }
  const t = h(Toast, {
    text: maskMoney(text),
    tone,
    action: o.undo
      ? {
          label: $t('Undo'),
          onClick: () => {
            t.remove();
            Store.undo();
          },
        }
      : null,
    onDismiss: () => t.remove(),
  });
  box.append(t);
  while (box.children.length > 4) {
    box.firstChild.remove();
  }
  try {
    if (box.showPopover) {
      if (box.matches(':popover-open')) {
        box.hidePopover();
      }
      box.showPopover();
    }
  } catch (x) {}
  autoDismiss(t, o.undo ? 7000 : 3600);
}
/** Removes a toast after `ms`. The countdown pauses while the pointer or keyboard focus is on it (time to read, or to reach Undo). */
function autoDismiss(toastBox, ms) {
  let remaining = ms;
  let startedAt = 0;
  let timer = 0;
  let running = false;
  const start = () => {
    if (running || toastBox.matches(':hover, :focus-within')) {
      return;
    }
    running = true;
    startedAt = Date.now();
    timer = setTimeout(() => toastBox.remove(), remaining);
  };
  const pause = () => {
    if (!running) {
      return;
    }
    running = false;
    clearTimeout(timer);
    remaining = Math.max(1200, remaining - (Date.now() - startedAt));
  };
  toastBox.addEventListener('mouseenter', pause);
  toastBox.addEventListener('focusin', pause);
  toastBox.addEventListener('mouseleave', start);
  toastBox.addEventListener('focusout', start);
  start();
}
