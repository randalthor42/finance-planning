/**
 * @file Dialog and ConfirmDialog (DESIGN_SYSTEM.md §8.29): a window over the page, built on <dialog>: a title and a
 * close button, a body that scrolls, an error line and a footer of buttons. On a phone it is a bottom sheet as tall
 * as its form (a long form nearly fills the screen, with a strip of the page above it), held by a grab bar and
 * closed by a swipe down. A window with changes that are not saved asks before it closes, however it is closed: the
 * close button, Esc, a click on the dimmed page, Back, or the swipe.
 */
import { $t } from '../../core/i18n.js';
import { uid } from '../../core/util.js';
import { h } from '../dom.js';
import { closed, opened } from '../overlayHistory.js';
import { assertVariant } from './assert.js';
import { Button, IconButton } from './Button.jsx';
import { POP, closePop } from './Popover.jsx';

/** The widths of a dialog: `md` (a form), `wide` (a form beside a preview, a long table), `narrow` (a question). */
export const DIALOG_SIZES = Object.freeze(['md', 'wide', 'narrow']);

/** Where a dialog sits on a phone: a bottom sheet, or docked at the top. */
export const DIALOG_PLACES = Object.freeze(['bottom', 'top']);

/** How far (px) a swipe down on the head has to pull the sheet before it closes when let go. */
const SWIPE_CLOSE = 90;

/** How fast (px per ms, down) a flick on the head closes the sheet, however short. */
const FLICK_CLOSE = 0.6;

/**
 * The window's element, not yet shown.
 * @param {{ title: string, titleId: string, size?: 'md'|'wide'|'narrow', place?: 'bottom'|'top', body?: *,
 *   footer?: *, error?: *, onClose: function(): void }} props `onClose` is what the close button does (it may ask
 *   first). `place: 'top'` docks it at the top of a phone's screen instead of the bottom (search: the keyboard is at
 *   the bottom and its results grow downwards).
 * @returns {HTMLDialogElement}
 */
export function Dialog({ title, titleId, size = 'md', place = 'bottom', body, footer, error, onClose }) {
  assertVariant('Dialog', 'size', size, DIALOG_SIZES);
  assertVariant('Dialog', 'place', place, DIALOG_PLACES);
  return (
    <dialog
      class="rw-dialog"
      data-size={size === 'md' ? null : size}
      data-place={place === 'bottom' ? null : place}
      aria-labelledby={titleId}
    >
      <div class="rw-dialog__in">
        <div class="rw-dialog__head">
          <i class="rw-dialog__handle" aria-hidden="true" />
          <h2 id={titleId}>{title}</h2>
          <IconButton icon="x" label={$t('Close')} variant="ghost" onClick={onClose} />
        </div>
        <div class="rw-dialog__body">{body}</div>
        {error ? <div class="rw-dialog__error">{error}</div> : null}
        {footer ? <div class="rw-dialog__foot">{footer}</div> : null}
      </div>
    </dialog>
  );
}

/**
 * Lets a finger on the head pull a phone's bottom sheet down: let go far enough or fast enough and the window closes
 * (asking first when it has changes); otherwise it settles back. Only while the window is drawn as a sheet.
 * @param {HTMLDialogElement} dialog
 * @param {function(): void} tryClose
 * @returns {void}
 */
function swipeToClose(dialog, tryClose) {
  const head = dialog.querySelector('.rw-dialog__head');
  head.addEventListener('pointerdown', down => {
    if (down.pointerType === 'mouse' || !matchMedia('(max-width: 56.25em)').matches || down.target.closest('button')) {
      return;
    }
    const startY = down.clientY;
    const startTime = performance.now();
    let pulled = 0;
    const move = event => {
      if (event.pointerId !== down.pointerId) {
        return;
      }
      pulled = Math.max(0, event.clientY - startY);
      dialog.setAttribute('data-moving', 'true');
      dialog.style.transform = pulled ? `translateY(${pulled}px)` : '';
    };
    const up = event => {
      if (event.pointerId !== down.pointerId) {
        return;
      }
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      dialog.removeAttribute('data-moving');
      const speed = pulled / Math.max(1, performance.now() - startTime);
      dialog.style.transform = '';
      if (pulled > SWIPE_CLOSE || (pulled > 24 && speed > FLICK_CLOSE)) {
        tryClose();
      }
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
}

/**
 * Opens a window. Any pop-up still open closes first.
 * @param {{ title: string, body?: *, foot?: *, wide?: boolean, size?: 'md'|'wide'|'narrow', place?: 'bottom'|'top',
 *   onClose?: function(): void, guard?: function(): boolean, err?: * }} options `foot` is the footer's content (a spacer `span.sp`, then the
 *   buttons); `guard` says whether the window has changes that are not saved, so closing asks first; `onClose` runs
 *   once it is closed, however that happened; `err` is the error line.
 * @returns {HTMLDialogElement} The open dialog; `close()` closes it without asking.
 */
export function openDialog({ title, body, foot, wide, size, place = 'bottom', onClose, guard, err }) {
  closePop();
  const ask = () => {
    const question = openDialog({
      title: $t('Discard your changes?'),
      size: 'narrow',
      body: <p class="muted">{$t('This window has changes that are not saved yet.')}</p>,
      foot: [
        <span class="sp" />,
        <Button label={$t('Keep editing')} onClick={() => question.close()} />,
        <Button
          label={$t('Discard changes')}
          danger
          onClick={() => {
            question.close();
            dialog.close();
          }}
        />,
      ],
    });
  };
  const tryClose = () => (guard && guard() ? ask() : dialog.close());
  const dialog = h(Dialog, {
    title,
    titleId: 'dlg-' + uid(),
    size: size || (wide ? 'wide' : 'md'),
    place,
    body,
    footer: foot,
    error: err,
    onClose: tryClose,
  });
  dialog.addEventListener('cancel', event => {
    if (POP) {
      event.preventDefault();
      closePop();
    } else if (guard && guard()) {
      event.preventDefault();
      ask();
    }
  });
  dialog.addEventListener('mousedown', event => {
    if (event.target === dialog) {
      tryClose();
    }
  });
  dialog.addEventListener('close', () => {
    closed(step);
    closePop();
    if (onClose) {
      onClose();
    }
    dialog.remove();
  });
  if (place === 'bottom') {
    swipeToClose(dialog, tryClose);
  }
  document.body.append(dialog);
  dialog.showModal();
  /** Back closes the window as its close button does (a window with unsaved changes asks first). */
  const step = opened(tryClose);
  return dialog;
}

/**
 * Asks a yes/no question. The yes button is red unless `tone` says otherwise.
 * @param {{ title: string, text: string, confirmLabel: string, onConfirm: function(): void,
 *   tone?: 'danger'|'primary' }} props `primary` for a harmless action.
 * @returns {HTMLDialogElement}
 */
export function confirmDialog({ title, text, confirmLabel, onConfirm, tone = 'danger' }) {
  const dialog = openDialog({
    title,
    body: <p class="muted">{text}</p>,
    foot: [
      <span class="sp" />,
      <Button label={$t('Cancel')} variant="ghost" onClick={() => dialog.close()} />,
      <Button
        label={confirmLabel}
        variant={tone === 'primary' ? 'primary' : 'default'}
        danger={tone === 'danger'}
        onClick={() => {
          dialog.close();
          onConfirm();
        }}
      />,
    ],
  });
  return dialog;
}
