/**
 * @file The small "i" button that opens an explanation, and linkify, which turns http(s) URLs in notes into safe links.
 */
import { $t } from '../../core/i18n.js';
import { POP, closePop, popover } from './popover.js';
import { h } from '../dom.js';

/**
 * Small "i" button: hover shows the text as a tooltip, click opens it as a pop-up (works on touch).
 * @param {string} text The explanation (links in it become clickable).
 * @returns {HTMLButtonElement}
 */
export function info(text) {
  const open = event => {
    event.preventDefault();
    event.stopPropagation();
    if (POP && POP.anchor === button) {
      return closePop();
    }
    popover(button, $t('Information'), pop => {
      pop.classList.add('tipbox');
      pop.append(<p text={text} />);
    });
  };
  const button = (
    <button type="button" class="tipbtn" aria-label={$t('More information')} title={text} onclick={open}>
      i
    </button>
  );
  return button;
}

/**
 * A link that opens outside the app, its text shortened to the address without "https://www.".
 * @param {{ url: string }} props An http(s) address.
 * @returns {HTMLAnchorElement}
 */
const ExternalLink = ({ url }) => (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    text={url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}
    onclick={event => event.stopPropagation()}
  />
);

/**
 * Turns plain text into text with clickable http(s) links. Nothing else in the text can become markup.
 * @param {string} text
 * @returns {Array<string|HTMLAnchorElement>} Text pieces and links, in order, for `h()` children.
 */
export function linkify(text) {
  return String(text)
    .split(/(https?:\/\/[^\s<>"']+)/g)
    .map((part, index) => (index % 2 ? <ExternalLink url={part} /> : part));
}
