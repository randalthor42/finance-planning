/**
 * @file Toast (DESIGN_SYSTEM.md §8.31): a short notice of what was just done, with a coloured edge and icon by tone,
 * an optional action (Undo) and a close button. The region that holds toasts, and how long one stays, are in
 * components/toast.js.
 */
import { $t } from '../../core/i18n.js';
import { h } from '../dom.js';
import { assertVariant } from './assert.js';
import { Icon } from './Icon.jsx';

/** The tones of a toast: done (good), something that can be undone (accent), a failure (bad). */
export const TOAST_TONES = Object.freeze(['good', 'accent', 'bad']);

/** The icon of each tone. */
const TONE_ICON = Object.freeze({ good: 'check', accent: 'undo', bad: 'alert' });

/**
 * A toast.
 * @param {{ text: string, tone?: 'good'|'accent'|'bad', action?: { label: string, onClick: function(): void },
 *   onDismiss: function(): void }} props A failure is announced at once (role="alert"); the others politely
 *   (role="status").
 * @returns {HTMLDivElement}
 */
export function Toast({ text, tone = 'good', action, onDismiss }) {
  assertVariant('Toast', 'tone', tone, TOAST_TONES);
  return (
    <div class="rw-toast" data-tone={tone === 'good' ? null : tone} role={tone === 'bad' ? 'alert' : 'status'}>
      <Icon name={TONE_ICON[tone]} />
      <span>{text}</span>
      {action ? (
        <button type="button" class="rw-toast__action" onclick={action.onClick}>
          {action.label}
        </button>
      ) : null}
      <button type="button" class="rw-toast__close" aria-label={$t('Dismiss')} onclick={onDismiss}>
        ×
      </button>
    </div>
  );
}
