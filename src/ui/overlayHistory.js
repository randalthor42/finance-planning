/**
 * @file Back closes what is open before it leaves the page. Every window, bottom sheet and phone menu that opens adds
 * one step to the browser's history (same address, so the page does not change); Back (the browser's button, a mouse's
 * back button, or Android's back button) takes that step and closes the thing on top. Closing it with its own button
 * takes the step back out, so the history never fills with steps that close nothing.
 *
 * The windows and the sheet call opened() and closed(); ui/router.js calls onPop() for every history step.
 * Steps are only added when something opens after a click: Chrome's Back button skips steps a page adds by itself.
 */

/** What is open, oldest first: { close(), entry } where entry says whether its history step is still there. */
const stack = [];
/** History steps this file took back itself (a window closed by its own button): their pops are not Back presses. */
let ownPops = 0;
/** Steps of things that closed in this task, still to be taken back: a page change in the same task reuses them. */
let pendingSteps = 0;

/** Takes back the steps of what closed, once the task that closed it is over (see takeOverSteps). */
function flush() {
  if (pendingSteps > 0) {
    const steps = pendingSteps;
    pendingSteps = 0;
    ownPops++;
    history.go(-steps);
  }
}

/**
 * A page change is about to add its own step (ui/router.js): the steps of things that just closed are not taken
 * back, the new page's address replaces the top one instead. Without this, "close the window, open a page" in one
 * click would go back after the new page was added, and land on the old page again.
 * @returns {number} how many steps were handed over (0: the page change adds a step as usual)
 */
export function takeOverSteps() {
  const steps = pendingSteps;
  pendingSteps = 0;
  return steps;
}

/** Adds a history step for the top thing; false when the browser refuses (it then simply has none). */
function pushStep(item) {
  try {
    history.pushState({ runwayOverlay: stack.length }, '');
    item.entry = true;
  } catch (e) {
    item.entry = false;
  }
}

/**
 * Something opened that Back should close.
 * @param {() => void} close closes it the way its own close button does (a window with unsaved changes may ask)
 * @returns {object} the token to pass to closed()
 */
export function opened(close) {
  const item = { close, entry: false, open: true };
  stack.push(item);
  pushStep(item);
  return item;
}

/**
 * It closed (by its own button, Esc, a tap outside, or Back): its history step goes too, when it is still the top one.
 * @param {?object} item the token from opened()
 * @returns {void}
 */
export function closed(item) {
  if (!item || !item.open) {
    return;
  }
  item.open = false;
  const index = stack.indexOf(item);
  if (index < 0) {
    return;
  }
  const wasTop = index === stack.length - 1;
  stack.splice(index, 1);
  if (item.entry && wasTop && history.state && history.state.runwayOverlay) {
    pendingSteps++;
    setTimeout(flush, 0);
  }
}

/** Whether a window, sheet or menu is open. */
export const anyOpen = () => stack.length > 0;

/**
 * The page changes under what is open (Back pressed twice quickly, Forward): everything is asked to close, top first.
 * Their steps are already behind the new page, so none is taken back. A window with unsaved changes still asks.
 * @returns {void}
 */
export function closeAll() {
  for (const item of [...stack].reverse()) {
    item.entry = false;
    if (item.open) {
      item.close();
    }
  }
}

/**
 * A history step was taken (popstate). Returns true when it was about something open here, so the page must not
 * change: a step this file took itself, or Back closing the thing on top.
 * @param {PopStateEvent} event
 * @returns {boolean}
 */
export function onPop(event) {
  if (ownPops > 0) {
    ownPops--;
    return true;
  }
  const top = stack[stack.length - 1];
  if (top) {
    // Back took its step: close it. A window that asks first ("Discard your changes?") stays open without a step
    // of its own; adding one back here would be an entry made without a click, which Chrome's Back button skips.
    top.entry = false;
    setTimeout(() => top.open && top.close(), 0);
    return true;
  }
  // a step left behind by something that closed while it was not on top: skip it
  if (event.state && event.state.runwayOverlay) {
    history.back();
    return true;
  }
  return false;
}
