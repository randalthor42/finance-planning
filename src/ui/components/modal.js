/**
 * @file Modal windows (the design system's Dialog, ui/ds/Dialog.jsx), the autosave helper used by editing windows,
 * and the confirmation window.
 */
import { $t } from '../../core/i18n.js';
import { uid } from '../../core/util.js';
import { Store } from '../../state/store.js';
import { h } from '../dom.js';
import { confirmDialog, openDialog } from '../ds/Dialog.jsx';

/**
 * Opens a window: the design system's Dialog (ui/ds/Dialog.jsx). See openDialog for the options.
 * @param {Object} options
 * @returns {HTMLDialogElement}
 */
export const modal = options => openDialog(options);

/**
 * Autosave helper shared by every editing modal. When the "save as I type" setting is on, save() runs shortly after each change
 * and all of a modal's saves count as ONE undo step. When it is off, nothing is saved until the Save button.
 */
export function autosaver(save, allow = true, getState = null) {
  const tag = 'm' + uid();
  const on = allow && Store.db.autosave;
  let timer = null;
  let dirty = false;
  // "Changed" means the values differ from when the window opened (or was last saved), not that a field was clicked.
  // Clicking into an input or switching a tab inside the window touches the form without changing anything.
  const snapshot = () => (getState ? JSON.stringify(getState()) : null);
  let cleanState = snapshot();
  const reallyChanged = () => (getState ? snapshot() !== cleanState : true);
  const run = () => {
    clearTimeout(timer);
    timer = null;
    Store.tag = tag;
    try {
      const ok = save();
      if (ok) {
        dirty = false;
        cleanState = snapshot();
      }
      return ok;
    } finally {
      Store.tag = null;
    }
  };
  return {
    on,
    get dirty() {
      return dirty && !on && reallyChanged();
    },
    touch() {
      dirty = true;
      // with autosave on, nothing is saved (and no undo step is made) unless a value really changed
      if (on && reallyChanged()) {
        clearTimeout(timer);
        timer = setTimeout(run, 450);
      }
    },
    submit: run,
    flush() {
      if (on && timer) {
        run();
      }
    },
    discard() {
      clearTimeout(timer);
      timer = null;
      if (Store.lastTag === tag) {
        Store.undo();
      }
    },
    foot: () => (on ? h('span', { class: 'tiny muted', text: $t('Saves as you type') }) : null),
  };
}

/**
 * A yes/no question (ConfirmDialog, ui/ds/Dialog.jsx). The yes button is red unless `yesClass` says otherwise.
 * @param {string} title
 * @param {string} text
 * @param {string} yes The label of the yes button.
 * @param {function(): void} fn What yes does.
 * @param {'danger'|'primary'} [yesClass] `primary` for a harmless action.
 * @returns {HTMLDialogElement}
 */
export function confirmModal(title, text, yes, fn, yesClass = 'danger') {
  return confirmDialog({
    title,
    text,
    confirmLabel: yes,
    onConfirm: fn,
    tone: yesClass === 'primary' ? 'primary' : 'danger',
  });
}
