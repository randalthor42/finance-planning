/**
 * @file "Add", from anywhere: one menu of everything that can be created, so nobody has to know which page a thing
 * lives on to add one (a subscription without finding Income and bills › Subscriptions first). It opens the same
 * editing windows as each page's own Add button. In the side menu on wide screens, the top bar on phones (ui/app.js).
 */
import { D } from '../core/dates.js';
import { $t } from '../core/i18n.js';
import { Store } from '../state/store.js';
import { ctxMenu } from './components/popover.js';
import { accountModal } from './modals/account.js';
import { appointmentModal } from './modals/appointment.js';
import { goalModal } from './modals/goal.js';
import { itemModal, logPurchase } from './modals/item.js';
import { loanModal } from './modals/loan.js';
import { recModal } from './modals/recurring.js';
import { tripModal } from './modals/trip.js';
import { wishModal } from './modals/wish.js';
import { curK, monthAt } from './state.js';

/**
 * Opens the menu at the button that was pressed (or the pointer).
 * @param {Event} event
 * @returns {void}
 */
export function addMenu(event) {
  const month = monthAt(curK());
  ctxMenu(event, [
    $t('Money'),
    // the same words as the Spent / Received switch of the window each one opens
    [$t('Money spent'), () => logPurchase(month)],
    [$t('Money received'), () => itemModal(null, { month: month.key, kind: 'in', cat: 'other' })],
    [$t('Regular income'), () => recModal('incomes', null)],
    [$t('Bill'), () => recModal('bills', null)],
    [$t('Subscription'), () => recModal('bills', null, { cat: 'subs' })],
    [$t('Budget'), () => recModal('bills', null, { budget: true })],
    [$t('Account'), () => accountModal()],
    '-',
    $t('Plans and goals'),
    [$t('Trip or event'), () => tripModal()],
    [$t('Wish'), () => wishModal()],
    [$t('Savings goal'), () => goalModal()],
    [$t('Loan'), () => loanModal()],
    [$t('Appointment'), () => appointmentModal(null, { date: D.key(Store.day) })],
  ]);
}
