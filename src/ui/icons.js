/**
 * @file Inline SVG icons. icon(name) returns an <svg> element; paths live in ICONS.
 */
import { sv } from './dom.js';

const ICONS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  agenda: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3v3H8z',
  repeat: 'M4 10V8a2 2 0 012-2h12l-3-3M20 14v2a2 2 0 01-2 2H6l3 3',
  tag: 'M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01',
  plane: 'M3 11l18-7-6 17-3-7-9-3z',
  bank: 'M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
  target: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8z',
  table: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  plus: 'M12 5v14M5 12h14',
  undo: 'M8 5L3 10l5 5M3 10h11a5 5 0 010 10h-3',
  redo: 'M16 5l5 5-5 5M21 10H10a5 5 0 000 10h3',
  x: 'M6 6l12 12M18 6L6 18',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  check: 'M5 12l5 5 9-10',
  search: 'M10.5 17a6.5 6.5 0 110-13 6.5 6.5 0 010 13zM20 20l-4.8-4.8',
  sort: 'M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4',
  edit: 'M4 20h4L19 9l-4-4L4 16v4z',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  alert: 'M12 4l9 16H3L12 4zM12 10v4M12 17h.01',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8h.01',
  copy: 'M8 8h11v12H8zM5 16V4h11',
  menu: 'M4 6h16M4 12h16M4 18h16',
  /* "more actions" on a row or card: three dots, so it never looks like the page menu */
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  star: 'M12 3l2.7 5.6 6.3.9-4.5 4.4 1 6.1L12 17.2 6.5 20l1-6.1L3 9.5l6.3-.9z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
  cloud: 'M7 19h10.5a4 4 0 00.6-7.95A6 6 0 006.3 9.6 4.7 4.7 0 007 19z',
  cloudOff: 'M7 19h10.5a4 4 0 00.6-7.95A6 6 0 006.3 9.6 4.7 4.7 0 007 19zM3 3l18 18',
  refresh: 'M20 11a8 8 0 00-14.9-3M4 4v4h4M4 13a8 8 0 0014.9 3M20 20v-4h-4',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 19h2M19 14h1',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  eyeoff:
    'M3 3l18 18M10.6 6.1A9.7 9.7 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.1 3.8M6.6 6.6C3.7 8.4 2 12 2 12s3.6 6 10 6c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 004.2 4.2',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 018 0v3',
};
/** Every icon's name, for the check in `Icon` (ui/ds/Icon.jsx) and the catalogue. */
export const ICON_NAMES = Object.freeze(Object.keys(ICONS));
export const icon = n =>
  sv(
    'svg',
    {
      class: 'ico',
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
      'stroke-width': n === 'grip' || n === 'more' ? 2.6 : null,
    },
    sv('path', { d: ICONS[n] }),
  );
