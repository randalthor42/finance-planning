/**
 * @file Page (DESIGN_SYSTEM.md §7.1): the frame of one screen. Its head (title, subtitle, actions, tabs) and then its
 * children, in reading order. While the app shell still owns the content width and padding (`main`, until Phase 6),
 * Page returns its parts without a wrapper, so the page looks the same as before it existed.
 */
import { h, Fragment } from '../dom.js';

/**
 * The head of a page: the title and subtitle, the buttons that act on the page, and its tabs (DESIGN_SYSTEM.md
 * §8.33). Exported for a screen that is not a page (the lock screen, the welcome page).
 * @param {{ title: string, subtitle?: string, actions?: *, tabs?: Node }} props
 * @returns {HTMLElement}
 */
export function PageHeader({ title, subtitle, actions, tabs }) {
  return (
    <div class="rw-page__head" data-tabs={tabs ? 'true' : null}>
      <div class="rw-page__title">
        <h1>{title}</h1>
        {subtitle ? <p class="rw-page__subtitle">{subtitle}</p> : null}
      </div>
      <div class="rw-page__actions">{actions}</div>
      {tabs}
    </div>
  );
}

/**
 * One screen.
 * @param {{ title: string, subtitle?: string, actions?: *, tabs?: Node, children?: Array<Node> }} props `actions` are
 *   buttons at the top right (on phones they wrap under the title); `tabs` a row of tabs under the title (on phones
 *   before the actions, which act on the chosen tab).
 * @returns {Array<Node>} The head, then the children.
 */
export function Page({ title, subtitle, actions, tabs, children }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} actions={actions} tabs={tabs} />
      {children}
    </>
  );
}
