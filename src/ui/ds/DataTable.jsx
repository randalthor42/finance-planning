/**
 * @file DataTable (DESIGN_SYSTEM.md §8.25): a table of figures. Amounts are right-aligned with tabular digits, text
 * columns left; the header is a small-capitals line that stays in view while the table scrolls inside its box. A
 * column that can sort has a button in its title and says how it is sorted (aria-sort). A long table draws its first
 * rows and a "Show more" button. Which column is sorted, and how far the table is shown, is kept by the caller
 * (dataTable in components/dataTable.js).
 */
import { $t } from '../../core/i18n.js';
import { h } from '../dom.js';
import { Button } from './Button.jsx';

/**
 * The title cell of one column.
 * @param {{ column: Object, position: number, sort: ?{ column: number, descending: boolean },
 *   onSort?: function(number): void }} props
 * @returns {HTMLTableCellElement}
 */
function HeaderCell({ column, position, sort, onSort }) {
  const left = column.align === 'left' ? 'tl' : null;
  if (!column.value || !onSort) {
    return <th class={left}>{column.label}</th>;
  }
  const isSorted = Boolean(sort) && sort.column === position;
  let state = 'none';
  let arrow = ' ↕';
  if (isSorted) {
    state = sort.descending ? 'descending' : 'ascending';
    arrow = sort.descending ? ' ▼' : ' ▲';
  }
  return (
    <th class={left} aria-sort={state}>
      <button
        type="button"
        class="rw-table__sort"
        data-sorted={isSorted ? 'true' : null}
        title={$t('Sort by this column')}
        onclick={() => onSort(position)}
      >
        {column.label}
        <span class="rw-table__arrow" aria-hidden="true">
          {arrow}
        </span>
      </button>
    </th>
  );
}

/**
 * The head: one title cell per column.
 * @param {{ columns: Array<Object>, sort: ?{ column: number, descending: boolean }, onSort?: function(number): void }}
 *   props
 * @returns {HTMLTableSectionElement}
 */
function TableHead({ columns, sort, onSort }) {
  const cells = columns.map((column, position) => (
    <HeaderCell column={column} position={position} sort={sort} onSort={onSort} />
  ));
  return (
    <thead>
      <tr>{cells}</tr>
    </thead>
  );
}

/**
 * The totals line under the body.
 * @param {{ cells: Array<Node> }} props
 * @returns {HTMLTableSectionElement}
 */
function TableFoot({ cells }) {
  return (
    <tfoot>
      <tr>{cells}</tr>
    </tfoot>
  );
}

/**
 * One row of the body.
 * @param {{ row: *, columns: Array<Object>, rowProps?: function(*): Object }} props
 * @returns {HTMLTableRowElement}
 */
function BodyRow({ row, columns, rowProps }) {
  const cells = columns.map(column => {
    const content = column.cell(row);
    const props = { ...(column.cellProps ? column.cellProps(row) : null) };
    if (column.align === 'left') {
      props.class = ((props.class || '') + ' tl').trim();
    }
    return typeof content === 'string' ? h('td', { ...props, text: content }) : h('td', props, content);
  });
  return h('tr', rowProps ? rowProps(row) : null, cells);
}

/**
 * A table.
 * @param {{ rows: Array<*>, columns: Array<{ label: string, cell: function(*): (string|Node), value?: function(*): *,
 *   align?: 'left', cellProps?: function(*): Object }>, sort?: ?{ column: number, descending: boolean },
 *   onSort?: function(number): void, rowProps?: function(*): Object, foot?: Array<Node>, maxHeight?: string,
 *   more?: { shown: number, total: number, step: number, onMore: function(): void } }} props `rows` are drawn in the
 *   order given (sort them first). A column with `value` sorts when its title is clicked (`onSort` gets its
 *   position); one without (buttons) does not. `rowProps` gives each row's attributes (state words such as `dim`,
 *   `click`, `neg`). `more` adds "Show {step} more" under a table that is not drawn whole.
 * @returns {HTMLDivElement}
 */
export function DataTable({ rows, columns, sort = null, onSort, rowProps, foot, maxHeight, more }) {
  return (
    <div class="rw-table" style={maxHeight ? `max-height:${maxHeight}` : null}>
      <table class="rw-table__table">
        <TableHead columns={columns} sort={sort} onSort={onSort} />
        <tbody>
          {rows.map(row => (
            <BodyRow row={row} columns={columns} rowProps={rowProps} />
          ))}
        </tbody>
        {foot ? <TableFoot cells={foot} /> : null}
      </table>
      {more && more.total > more.shown ? (
        <div class="rw-table__more">
          <Button
            label={$t('Show {0} more', Math.min(more.total - more.shown, more.step))}
            variant="ghost"
            size="sm"
            onClick={more.onMore}
          />
          <span class="muted small">{$t('{0} of {1} rows', more.shown, more.total)}</span>
        </div>
      ) : null}
    </div>
  );
}
