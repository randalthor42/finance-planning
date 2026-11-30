/**
 * @file The address bar and Back. Each page, month, menu tab and planner layout has an address (core/route.js); going
 * somewhere with App.go adds it to the history, so the browser's Back and Forward, a mouse's back button and Android's
 * back button move between pages instead of leaving the app. What is open (a window, the bottom sheet, the phone menu)
 * closes first (ui/overlayHistory.js).
 *
 * Only the hash changes, which works from a file on disk as well as on a site. In the Android app the back button
 * goes back the same way and closes the app only from the first page (the App plugin's backButton event, called
 * through Capacitor's bridge like services/nativeBiometric.js: nothing of the plugin is bundled).
 */
import { readRoute, routeOf } from '../core/route.js';
import { UI } from './state.js';
import { V } from './views/registry.js';
import { closeAll, onPop, takeOverSteps } from './overlayHistory.js';

let app = null;
let started = false;
/** App.go asked for a new history step at the next draw. */
let pushNext = false;
/** The page is changing because of Back or Forward: the address is already right, nothing is added. */
let fromHistory = false;

const isView = view => view !== 'welcome' && typeof V[view] === 'function';
const current = () => routeOf(UI);

/** Puts the address of the page on screen in the bar: a new history step after App.go, else in place. */
export function syncRoute() {
  if (!started) {
    return;
  }
  const route = current();
  // a window that closed in this same click leaves its step to the new page, which then replaces it
  const handedOver = pushNext ? takeOverSteps() : 0;
  const push = pushNext && !fromHistory && !handedOver;
  pushNext = false;
  if (location.hash === route) {
    return;
  }
  if (push) {
    location.hash = route;
  } else {
    location.replace(route);
  }
}

/** App.go calls this before it draws the new page: the draw adds a history step. */
export function willNavigate() {
  pushNext = true;
}

/** Back or Forward reached another address: show that page (the menus and windows were closed first). */
function onHashChange() {
  const route = readRoute(location.hash, isView);
  if (!route || location.hash === current()) {
    return;
  }
  // Back pressed again before a window finished closing, or Forward: what is open closes, the page changes anyway
  closeAll();
  const { view, ...rest } = route;
  fromHistory = true;
  try {
    app.go(view, rest);
  } finally {
    fromHistory = false;
  }
  // a page that asks before it is left (My calendar's drafts) may have kept the old page: the bar says so
  syncRoute();
}

/** Android's back button: back through the history; from the first page, the Overview first, then the app closes. */
function listenToAndroidBack() {
  const cap = globalThis.Capacitor;
  const native = cap && typeof cap.addListener === 'function' && cap.isNativePlatform && cap.isNativePlatform();
  const headers = native && Array.isArray(cap.PluginHeaders) ? cap.PluginHeaders : [];
  if (!headers.some(plugin => plugin && plugin.name === 'App')) {
    return;
  }
  cap.addListener('App', 'backButton', data => {
    if (data && data.canGoBack) {
      history.back();
    } else if (UI.view !== 'overview') {
      fromHistory = true;
      try {
        app.go('overview');
      } finally {
        fromHistory = false;
      }
      syncRoute();
    } else {
      cap.nativeCallback('App', 'exitApp', {});
    }
  });
}

/**
 * Starts following the address. Called once, at the first draw of a plan: the address the page was opened with
 * (a bookmark, a reload) is shown instead of the Overview.
 * @param {{go: (view: string, options?: object) => void}} appRef the App object (passed in: app.js imports this file)
 * @returns {void}
 */
export function startRouter(appRef) {
  if (started) {
    return;
  }
  started = true;
  app = appRef;
  const route = readRoute(location.hash, isView);
  if (route) {
    Object.assign(UI, route);
  }
  addEventListener('popstate', onPop);
  addEventListener('hashchange', onHashChange);
  listenToAndroidBack();
}
