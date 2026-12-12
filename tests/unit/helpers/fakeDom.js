/**
 * @file Just enough of the DOM for h(), sv() and the design system's components in Node: elements with attributes,
 * listeners, text and children. Installed on globalThis.document by installFakeDom().
 */

/** An element of the fake document. */
export class FakeElement {
  /**
   * @param {string} tag
   * @param {?string} [namespace] Set for SVG elements.
   */
  constructor(tag, namespace = null) {
    this.tagName = namespace ? tag : tag.toUpperCase();
    this.namespaceURI = namespace;
    this.attributes = {};
    this.listeners = {};
    this.childNodes = [];
    this.className = '';
    this.textContent = '';
  }

  /**
   * @param {string} name
   * @param {*} value Stored as text, as the browser does.
   * @returns {void}
   */
  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  /**
   * @param {string} name
   * @returns {?string}
   */
  getAttribute(name) {
    return name in this.attributes ? this.attributes[name] : null;
  }

  /**
   * @param {string} name
   * @returns {void}
   */
  removeAttribute(name) {
    delete this.attributes[name];
  }

  /**
   * @param {string} name
   * @param {boolean} [force] Sets the attribute when true, removes it when false; flips it when left out.
   * @returns {boolean} Whether the attribute is there now.
   */
  toggleAttribute(name, force) {
    const on = force === undefined ? !(name in this.attributes) : Boolean(force);
    if (on) {
      this.attributes[name] = '';
    } else {
      delete this.attributes[name];
    }
    return on;
  }

  /**
   * @param {string} type
   * @param {Function} fn
   * @returns {void}
   */
  addEventListener(type, fn) {
    this.listeners[type] = fn;
  }

  /**
   * @param {...*} children
   * @returns {void}
   */
  append(...children) {
    this.childNodes.push(...children);
  }
}

/**
 * Puts the fake document on globalThis, for modules that create elements.
 * @returns {void}
 */
export function installFakeDom() {
  globalThis.document = {
    createElement: tag => new FakeElement(tag),
    createElementNS: (namespace, tag) => new FakeElement(tag, namespace),
  };
}
