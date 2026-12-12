/**
 * @file EmptyState (DESIGN_SYSTEM.md §8.21): what goes here and how to add the first one.
 */
import { h } from '../dom.js';
import { Button } from './Button.jsx';

/**
 * An empty state.
 * @param {{ title: string, text?: string|Node, action?: { label: string, onClick: function(MouseEvent): void,
 *   icon?: string } }} props Always say what goes here and how to add the first one.
 * @returns {HTMLDivElement}
 */
export function EmptyState({ title, text, action }) {
  return (
    <div class="rw-empty">
      <b>{title}</b>
      {text}
      {action ? (
        <div>
          <Button label={action.label} onClick={action.onClick} variant="primary" icon={action.icon || 'plus'} />
        </div>
      ) : null}
    </div>
  );
}
