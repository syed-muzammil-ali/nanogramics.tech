const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createApi(open) {
  const timers = [];
  const window = {open, addEventListener() {}, dispatchEvent() {}, setTimeout(callback) { timers.push(callback); }};
  const context = vm.createContext({
    window,
    navigator: {onLine: true},
    localStorage: {getItem: () => null, setItem() {}},
    CustomEvent: class {},
    queueMicrotask() {},
    setInterval() {},
    console
  });
  const source = fs.readFileSync(path.join(__dirname, 'api.js'), 'utf8');
  vm.runInContext(source, context);
  return {api: window.API, timers};
}

test('print receipt closes its print window after the print dialog finishes', async () => {
  let afterPrint;
  let closed = false;
  const popup = {
    addEventListener(name, listener, options) {
      assert.equal(name, 'afterprint');
      assert.equal(options.once, true);
      afterPrint = listener;
    },
    document: {write(html) { assert.equal(html, '<p>receipt</p>'); }, close() {}},
    focus() {},
    print() {},
    close() { closed = true; }
  };
  const {api, timers} = createApi(() => popup);
  const result = await api.printHtml('<p>receipt</p>');
  assert.equal(result.success, true);
  assert.equal(result.browserPrint, true);
  assert.equal(closed, false, 'keep the print window open while the user is printing');
  afterPrint();
  assert.equal(closed, true, 'close the print window after printing');
  timers[0]();
  assert.equal(closed, true, 'fallback close is safe after the afterprint event');
});

test('print receipt closes after print() returns even when afterprint is not fired', async () => {
  let fallback;
  let closed = false;
  const popup = {
    addEventListener() {},
    document: {write() {}, close() {}},
    focus() {},
    print() {},
    close() { closed = true; }
  };
  const {api, timers} = createApi(() => popup);
  await api.printHtml('<p>receipt</p>');
  fallback = timers[0];
  assert.equal(closed, false, 'keep popup until the print call has returned');
  fallback();
  assert.equal(closed, true, 'fallback closes popup without an afterprint event');
});

test('print receipt reports a blocked popup without throwing', async () => {
  const {api} = createApi(() => null);
  const result = await api.printHtml('<p>receipt</p>');
  assert.equal(result.success, false);
  assert.equal(result.errorType, 'Pop-up blocked');
});
