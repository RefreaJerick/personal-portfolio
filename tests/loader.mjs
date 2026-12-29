import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';

const script = await readFile(new URL('../loader.js', import.meta.url), 'utf8');
const pages = ['index.html', 'projects.html', 'academix.html', 'tech-stack.html', 'archive.html'];

function runLoader({ seen = false, blockedStorage = false, reducedMotion = false } = {}) {
  const values = new Map(seen ? [['portfolio-first-visit-loaded', '1']] : []);
  const attributes = new Set();
  const listeners = new Map();
  const timeout = [];
  const context = {
    document: { documentElement: {
      setAttribute: name => attributes.add(name),
      removeAttribute: name => attributes.delete(name),
    } },
    sessionStorage: {
      getItem: key => {
        if (blockedStorage) throw Error('Storage blocked');
        return values.get(key) ?? null;
      },
      setItem: (key, value) => {
        if (blockedStorage) throw Error('Storage blocked');
        values.set(key, value);
      },
    },
    window: {
      addEventListener: (name, callback) => listeners.set(name, callback),
      matchMedia: () => ({ matches: reducedMotion }),
    },
    setTimeout: (callback, delay) => { timeout.push({ callback, delay }); return timeout.length; },
    clearTimeout: id => { if (timeout[id - 1]) timeout[id - 1].cleared = true; },
  };
  vm.runInNewContext(script, context);
  return { attributes, listeners, values, timeout };
}

test('first visit stays visible for two seconds and saves the visit', () => {
  const page = runLoader();
  assert.ok(page.attributes.has('data-first-visit-loading'));
  assert.equal(page.timeout.find(timer => timer.delay === 2000)?.delay, 2000);
  page.listeners.get('load')();
  assert.ok(page.attributes.has('data-first-visit-loading'));
  page.timeout.find(timer => timer.delay === 2000).callback();
  assert.ok(page.attributes.has('data-loader-exiting'));
  assert.ok(page.attributes.has('data-first-visit-loading'));
  page.timeout.find(timer => timer.delay === 550).callback();
  assert.ok(!page.attributes.has('data-first-visit-loading'));
  assert.ok(!page.attributes.has('data-loader-exiting'));
  assert.equal(page.values.get('portfolio-first-visit-loaded'), '1');
});

test('later loads in the same tab skip the loader', () => {
  const page = runLoader({ seen: true });
  assert.ok(!page.attributes.has('data-first-visit-loading'));
  assert.ok(!page.listeners.has('load'));
});

test('slow load waits for readiness after the two-second minimum', () => {
  const page = runLoader();
  page.timeout.find(timer => timer.delay === 2000).callback();
  assert.ok(page.attributes.has('data-first-visit-loading'));
  page.listeners.get('load')();
  page.timeout.find(timer => timer.delay === 550).callback();
  assert.ok(!page.attributes.has('data-first-visit-loading'));
});

test('blocked storage and stalled loading still release the page', () => {
  const page = runLoader({ blockedStorage: true });
  assert.ok(page.attributes.has('data-first-visit-loading'));
  page.timeout.find(timer => timer.delay === 5000).callback();
  page.timeout.find(timer => timer.delay === 550).callback();
  assert.ok(!page.attributes.has('data-first-visit-loading'));
});

test('reduced motion reveals the page without a slide', () => {
  const page = runLoader({ reducedMotion: true });
  page.listeners.get('load')();
  page.timeout.find(timer => timer.delay === 2000).callback();
  assert.ok(!page.attributes.has('data-first-visit-loading'));
  assert.ok(!page.timeout.some(timer => timer.delay === 550));
});

test('all entry pages use the same first-visit loader', async () => {
  for (const name of pages) {
    const html = await readFile(new URL(`../${name}`, import.meta.url), 'utf8');
    assert.ok(html.includes('<script src="loader.js"></script>'), `${name} early script`);
    assert.ok(html.includes('class="first-visit-loader" role="status"'), `${name} loader status`);
    assert.ok(html.includes('LOADING...'), `${name} loader label`);
  }
});

test('reduced motion stops block animation', async () => {
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.first-visit-loader \{ transition: none;/);
  assert.match(css, /\.loader-bar span \{ animation: none; opacity: 1; \}/);
});
