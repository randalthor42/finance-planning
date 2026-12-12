/**
 * @file A table whose columns sort when you click their title, like a data table. One arrow shows the sorted column.
 *
 * Usage:
 *   dataTable({
 *     id: 'trips',                       // remembers the sort for this table while the page is open
 *     rows: trips,
 *     columns: [
 *       { label: $t('Name'), value: trip => trip.name, cell: trip => h('b', { text: trip.name }) },
 *       { label: $t('Cost'), value: trip => trip.total, cell: trip => money(trip.total) },
 *       { label: '', cell: trip => buttons(trip) },   // no `value`: this column does not sort
 *     ],
 *     rowProps: trip => ({ class: trip.on ? '' : 'dim' }),
 *     foot: [...cells],                   // optional totals row
 *   })
 * Cells are right-aligned (amounts) except the first column; `align: 'left'` on a column left-aligns a text column.
 * `pageSize: 200` draws only the first 200 rows (after sorting) with a "Show {0} more" button: long ledgers stay fast.
 */
import { compareValues } from '../../logic/listQuery.js';
import { App } from '../app.js';
import { h } from '../dom.js';
import { UI } from '../state.js';
import { DataTable } from '../ds/DataTable.jsx';

/**
 * The rows in the order chosen for this table. Pure: the input array is not changed.
 * @param {Array<*>} rows
 * @param {Array<Object>} columns
 * @param {?{ column: number, descending: boolean }} sort
 * @returns {Array<*>}
 */
export function sortRows(rows, columns, sort) {
  const column = sort ? columns[sort.column] : null;
  if (!column || !column.value) {
    return rows;
  }
  const direction = sort.descending ? -1 : 1;
  return rows
    .map((row, position) => ({ row, position }))
    .sort((a, b) => {
      const order = compareValues(column.value(a.row), column.value(b.row));
      return order === 0 ? a.position - b.position : order * direction;
    })
    .map(item => item.row);
}

/**
 * A table whose columns sort when their title is clicked: first click ascending, second descending, third back to
 * the order given. The sort, and how many rows a long table shows, are kept per table for this visit (UI.sort,
 * UI.tableLimit). Drawn by the design system's DataTable (ui/ds/DataTable.jsx).
 * @param {{ id: string, rows: Array<*>, columns: Array<Object>, rowProps?: function(*): Object, foot?: Array<Node>,
 *   maxHeight?: string, pageSize?: number }} options See the usage at the top of this file.
 * @returns {HTMLDivElement}
 */
export function dataTable({ id, rows, columns, rowProps, foot, maxHeight, pageSize }) {
  const sort = UI.sort[id] || null;
  const allRows = sortRows(rows, columns, sort);
  const limit = pageSize ? UI.tableLimit[id] || pageSize : Infinity;
  const shownRows = allRows.length > limit ? allRows.slice(0, limit) : allRows;
  const onSort = position => {
    const isSorted = sort && sort.column === position;
    if (!isSorted) {
      UI.sort[id] = { column: position, descending: false };
    } else if (!sort.descending) {
      UI.sort[id] = { column: position, descending: true };
    } else {
      delete UI.sort[id];
    }
    App.render();
  };
  const more = pageSize
    ? {
        shown: shownRows.length,
        total: allRows.length,
        step: pageSize,
        onMore: () => {
          UI.tableLimit[id] = limit + pageSize;
          App.render();
        },
      }
    : null;
  return h(DataTable, { rows: shownRows, columns, sort, onSort, rowProps, foot, maxHeight, more });
}
