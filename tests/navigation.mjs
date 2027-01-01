import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.webm': 'video/webm', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const target = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!target.startsWith(root + path.sep)) throw Error('Outside site');
    const data = await readFile(target);
    res.writeHead(200, { 'content-type': mime[path.extname(target)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(path.join(tmpdir(), 'portfolio-nav-'));
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = spawn(chrome, ['--headless', '--disable-gpu', '--no-first-run', '--remote-debugging-pipe', '--user-data-dir=' + profile], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let buffer = '', id = 0, session;
const pending = new Map();
browser.stdio[4].on('data', chunk => {
  buffer += chunk.toString();
  let end;
  while ((end = buffer.indexOf('\0')) >= 0) {
    const message = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  }
});
function command(method, params = {}, sessionId = session) {
  return new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, message => message.error ? reject(Error(message.error.message)) : resolve(message.result));
    browser.stdio[3].write(JSON.stringify({ id: requestId, method, params, sessionId }) + '\0');
  });
}
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(expression) {
  for (let tries = 0; tries < 100; tries++) {
    if (await evaluate(expression)) return;
    await pause(50);
  }
  throw Error('Timed out waiting for ' + expression);
}
async function open(page) {
  await command('Page.navigate', { url: origin + '/' + page });
  await until(`document.readyState === 'complete' && location.pathname === '/${page}'`);
}
const timeout = setTimeout(() => { browser.kill(); process.exit(2); }, 60000);
try {
  const target = await command('Target.createTarget', { url: 'about:blank' });
  session = (await command('Target.attachToTarget', { targetId: target.targetId, flatten: true })).sessionId;
  await command('Runtime.enable');
  for (const page of ['index.html', 'projects.html', 'academix.html', 'tech-stack.html', 'gear.html', 'archive.html']) {
    await open(page);
    assert.equal(await evaluate("document.querySelectorAll('.site-header .sidebar-socials a').length"), 4, `${page} social links`);
    assert.equal(await evaluate("document.querySelectorAll('.hero-actions, .desktop-study').length"), 0, `${page} old hero elements`);
    if (['projects.html', 'tech-stack.html', 'gear.html', 'archive.html'].includes(page)) {
      assert.ok(await evaluate("document.querySelector('.page-head > .page-back')?.getAttribute('href') === 'index.html'"), `${page} links back to Overview`);
    }
    if (page === 'gear.html') {
      assert.deepEqual(await evaluate("[...document.querySelectorAll('.gear-card figcaption')].map(label => label.textContent)"), ['ASUS Vivobook 16', 'Attack Shark X66', 'Inphic F9', 'Tecno Pova Curve 2 5G']);
      assert.ok(await evaluate("document.querySelector('#site-nav a[href=\"gear.html\"]')?.getAttribute('aria-current') === 'page'"), 'direct Gear load selects Gear');
    }
    if (page === 'academix.html') {
      assert.ok(await evaluate("document.querySelector('.page-head > .project-back')?.getAttribute('href') === 'projects.html' && !document.querySelector('.page-head > .page-back')"), 'project detail keeps All projects as its only back link');
    }
    if (page === 'index.html') {
      assert.equal(await evaluate("document.querySelectorAll('.portrait-placeholder').length"), 0, 'portrait placeholder removed');
      assert.equal(await evaluate("document.querySelector('.display-name')?.innerText"), 'Jerick\nRefrea.', 'hero name stays on two lines');
      assert.equal(await evaluate("document.querySelector('.portrait-frame img')?.getAttribute('src')"), 'assets/media/pixel-portrait.png', 'hero portrait source');
      assert.equal(await evaluate("document.querySelector('.portrait-frame img')?.getAttribute('alt')"), 'Pixel portrait of Jerick Refrea', 'hero portrait alt text');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.portrait-frame img')).filter.includes('grayscale')"), true, 'hero portrait is black and white');
      assert.equal(await evaluate("document.querySelector('.hero-bubble .intro')?.textContent.trim()"), 'I build from the interface to the systems behind it, using creativity and AI to turn complex ideas into useful software.', 'hero intro speech bubble');
      assert.equal(await evaluate("document.querySelector('.hero-cta')?.getAttribute('href')"), 'assets/resume.pdf', 'resume link destination');
      assert.equal(await evaluate("document.querySelector('.hero-cta .icon')?.getAttribute('src')"), 'assets/icons/arrow-up-right.svg', 'resume link arrow icon');
      assert.equal(await evaluate("document.querySelector('.hero .eyebrow')"), null, 'hero role removed');

      await command('Emulation.setDeviceMetricsOverride', { width: 1200, height: 850, mobile: false, deviceScaleFactor: 1 });
      await evaluate("document.querySelector('#education .tile-icon').scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("document.querySelector('#education .tile-icon').classList.contains('is-centered')");
      await until("getComputedStyle(document.querySelector('#education .tile-icon img')).filter === 'none'");
      await evaluate("document.querySelector('#projects .academix-art').scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("getComputedStyle(document.querySelector('#education .tile-icon img')).filter === 'grayscale(1)'");

      await command('Emulation.setDeviceMetricsOverride', { width: 375, height: 850, mobile: true, deviceScaleFactor: 1 });
      await command('Emulation.setTouchEmulationEnabled', { enabled: true });
      await until("matchMedia('(hover: none)').matches");
      await evaluate("document.querySelector('#projects .academix-art').scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("getComputedStyle(document.querySelector('#projects .academix-art > img')).filter === 'brightness(0.72)'");
      await evaluate("document.querySelector('#certifications .certificate-grid').scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("[...document.querySelectorAll('#certifications .certificate-preview img')].every(image => getComputedStyle(image).filter === 'none')");
      await evaluate("document.querySelector('#education .tile-icon').scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("getComputedStyle(document.querySelector('#education .tile-icon img')).filter === 'none'");
      await until("[...document.querySelectorAll('#certifications .certificate-preview img')].every(image => getComputedStyle(image).filter === 'grayscale(1)')");
      await command('Emulation.setTouchEmulationEnabled', { enabled: false });
      await command('Emulation.setDeviceMetricsOverride', { width: 1200, height: 850, mobile: false, deviceScaleFactor: 1 });
      await until("matchMedia('(hover: hover)').matches");
      await evaluate("document.querySelector('#certifications .certificate-preview').scrollIntoView({ block: 'center', behavior: 'instant' })");
      const certificatePoint = await evaluate("(() => { const rect = document.querySelector('#certifications .certificate-preview').getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()");
      await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...certificatePoint });
      await until("getComputedStyle(document.querySelector('#certifications .certificate-preview img')).filter === 'none'");
      await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
      await until("getComputedStyle(document.querySelector('#certifications .certificate-preview img')).filter === 'grayscale(1)'");
      await evaluate("document.querySelector('#projects .academix-art').scrollIntoView({ block: 'center', behavior: 'instant' })");
      const projectPoint = await evaluate("(() => { const rect = document.querySelector('#projects .academix-art').getBoundingClientRect(); return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }; })()");
      await command('Input.dispatchMouseEvent', { type: 'mouseMoved', ...projectPoint });
      await until("getComputedStyle(document.querySelector('#projects .academix-art > img')).filter === 'brightness(0.72)'");
      await command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
      await command('Emulation.setDeviceMetricsOverride', { width: 375, height: 850, mobile: false, deviceScaleFactor: 1 });
      await until("!document.querySelector('.menu-toggle').hidden");
      await evaluate("document.documentElement.dataset.theme = 'light'; document.querySelector('.menu-toggle').click()");
      assert.ok(await evaluate("(() => { const style = getComputedStyle(document.querySelector('#mobile-menu nav a[aria-current]')); return style.backgroundColor === 'rgb(25, 25, 25)' && style.color === 'rgb(253, 253, 252)'; })()"), 'current mobile menu link is dark in light mode');
      await evaluate("document.documentElement.dataset.theme = 'dark'");
      assert.ok(await evaluate("(() => { const style = getComputedStyle(document.querySelector('#mobile-menu nav a[aria-current]')); return style.backgroundColor === 'rgb(243, 243, 240)' && style.color === 'rgb(11, 11, 11)'; })()"), 'current mobile menu link is light in dark mode');
      await evaluate("document.querySelector('.mobile-close').click(); document.documentElement.dataset.theme = 'light'");
      await command('Emulation.setDeviceMetricsOverride', { width: 1200, height: 850, mobile: false, deviceScaleFactor: 1 });
      console.log('Centered school, grouped certificates, and project color states passed');
    }
    if (page === 'academix.html') {
      assert.ok(await evaluate("!!document.querySelector('#site-nav a[href=\"projects.html\"][aria-current=\"page\"]')"), 'direct project load selects Projects');
    }
    if (page === 'projects.html') {
      await command('Emulation.setDeviceMetricsOverride', { width: 375, height: 850, mobile: true, deviceScaleFactor: 1 });
      await command('Emulation.setTouchEmulationEnabled', { enabled: true });
      await evaluate("document.querySelector('.project-detail .academix-art').scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("getComputedStyle(document.querySelector('.project-detail .academix-art > img')).filter === 'brightness(0.72)'");
      await command('Emulation.setTouchEmulationEnabled', { enabled: false });
      await command('Emulation.setDeviceMetricsOverride', { width: 1200, height: 850, mobile: false, deviceScaleFactor: 1 });
      await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await evaluate("document.querySelector('.project-detail').focus()");
      await until("document.querySelector('.project-detail').matches(':focus-visible') && getComputedStyle(document.querySelector('.project-detail .academix-art > img')).filter === 'brightness(0.72)'");
    }
    if (page === 'tech-stack.html') {
      await until("[...document.querySelectorAll('.stack-tile img')].every((image) => image.complete)");
      assert.ok(await evaluate("[...document.querySelectorAll('.stack-tile img')].every((image) => image.naturalWidth > 0)"), 'all Tech Stack logos load');
      const figmaSvg = await readFile(path.join(root, 'assets/tech/figma.svg'), 'utf8');
      for (const color of ['#F24E1E', '#FF7262', '#A259FF', '#1ABCFE', '#0ACF83']) {
        assert.ok(figmaSvg.includes(color), `Figma mark includes ${color}`);
      }
      await command('Emulation.setDeviceMetricsOverride', { width: 375, height: 850, mobile: false, deviceScaleFactor: 1 });
      await evaluate("document.querySelectorAll('.stack-section')[0].scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("document.querySelectorAll('.stack-section')[0].classList.contains('is-centered')");
      await until("getComputedStyle(document.querySelector('.stack-section img[src$=\"html5.svg\"]')).filter === 'none'");
      assert.ok(await evaluate("[...document.querySelectorAll('.stack-section')[0].querySelectorAll('img')].every((image) => getComputedStyle(image).filter === 'none')"), 'sourced Frontend colors appear together');
      await evaluate("document.querySelectorAll('.stack-section')[4].scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("document.querySelectorAll('.stack-section')[4].classList.contains('is-centered')");
      await until("getComputedStyle(document.querySelector('.stack-logo-kiro')).filter === 'none'");
      assert.ok(await evaluate("!document.querySelectorAll('.stack-section')[0].classList.contains('is-centered')"), 'distant tech category stays monochrome');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.stack-logo-kiro')).filter"), 'none', 'Kiro keeps its source color');
      await evaluate("document.documentElement.dataset.theme = 'dark'");
      assert.ok(await evaluate("getComputedStyle(document.querySelector('.stack-section.is-centered img[src$=\"openai.svg\"]')).filter.includes('invert')"), 'monochrome OpenAI mark stays readable in dark mode');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.stack-logo-capcut')).filter"), 'none', 'CapCut is not inverted in dark mode');
      await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.stack-logo-kiro')).transitionDuration"), '0s', 'reduced motion removes tech color transition');
      await command('Emulation.setEmulatedMedia', { features: [] });
      await evaluate("document.querySelectorAll('.stack-section')[6].scrollIntoView({ block: 'center', behavior: 'instant' })");
      await until("!document.querySelectorAll('.stack-section')[4].classList.contains('is-centered')");
      await until("getComputedStyle(document.querySelector('.stack-logo-kiro')).filter === 'grayscale(1)'");
    }
    for (const width of [320, 375, 688, 768, 864, 865, 1024, 1200, 1440, 1920]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 850, mobile: false, deviceScaleFactor: 1 });
      for (const theme of ['light', 'dark']) {
        await evaluate(`document.documentElement.dataset.theme = '${theme}'`);
        await pause(25);
        assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), `${page} ${width} ${theme} overflow`);
        if (page === 'academix.html') {
          assert.ok(await evaluate("getComputedStyle(document.querySelector('.project-stack-grid')).display === 'grid'"), 'project stack uses a responsive grid');
          assert.ok(await evaluate(`(() => { const strip = document.querySelector('.system-gallery-grid'); const style = getComputedStyle(strip); return style.gridAutoFlow === 'column' && style.gridTemplateRows.split(' ').length === ${width <= 688 ? 2 : 1} && style.overflowX === 'auto' && strip.scrollWidth > strip.clientWidth; })()`), `gallery row count and horizontal scroll at ${width}px`);
          assert.equal(await evaluate("getComputedStyle(document.querySelector('.gallery-controls')).display === 'none'"), width <= 688, `gallery buttons match screen size at ${width}px`);
          if (width > 688) assert.equal(await evaluate("getComputedStyle(document.querySelector('.gallery-preview img')).filter"), 'none', 'single-row gallery previews keep their color');
          assert.ok(await evaluate("document.querySelector('.system-gallery-grid figcaption').getBoundingClientRect().width <= 1"), 'gallery labels are visually hidden');
          assert.ok(await evaluate("parseFloat(getComputedStyle(document.querySelector('.project-hero > .meta')).fontSize) < 12"), 'capstone label is smaller than the shared meta size');
          assert.ok(await evaluate("getComputedStyle(document.querySelector('.project-gallery'), '::before').backgroundImage.includes('dither-clouds')"), 'gallery carries the cloud background');
          assert.equal(await evaluate("getComputedStyle(document.querySelector('.project-gallery'), '::before').pointerEvents"), 'none', 'gallery clouds do not capture input');
        }
        if (page === 'archive.html' && (width === 375 || width === 1200)) {
          const ratios = await evaluate("[...document.querySelectorAll('#gallery .bento figure')].slice(-3).map((figure) => { const image = figure.querySelector('img'); const bounds = image.getBoundingClientRect(); return { source: image.getAttribute('src'), displayed: bounds.width / bounds.height, expected: Number(image.getAttribute('width')) / Number(image.getAttribute('height')), height: bounds.height }; })");
          assert.ok(ratios.every(({ displayed, expected }) => Math.abs(displayed - expected) < .02), `last archive photos keep their source ratios at ${width}px: ${JSON.stringify(ratios)}`);
          assert.ok(await evaluate("(() => { const style = getComputedStyle(document.querySelector('#gallery')); return Math.abs(parseFloat(style.paddingBottom) - parseFloat(style.paddingTop)) < 1; })()"), `archive gallery has no extra bottom padding at ${width}px`);
        }
        if (page === 'index.html') {
          assert.ok(await evaluate("(()=>{const name=document.querySelector('.display-name');const lineHeight=parseFloat(getComputedStyle(name).lineHeight);return name.getBoundingClientRect().height <= lineHeight * 2 + 2})()"), `hero name remains on two lines at ${width}px`);
          assert.ok(await evaluate("parseFloat(getComputedStyle(document.querySelector('.display-name')).fontSize) <= 80"), `hero name is reduced at ${width}px`);
          if (width <= 688) {
            assert.ok(await evaluate("(()=>{const hero=document.querySelector('.hero');const columns=getComputedStyle(hero).gridTemplateColumns.trim().split(/\\s+/);const top=selector=>document.querySelector(selector).getBoundingClientRect().top;return columns.length===1 && top('.hero-copy')<top('.portrait-frame') && top('.portrait-frame')<top('.hero-bubble')})()"), `hero remains stacked in content order at ${width}px`);
          } else if (width >= 1200) {
            assert.ok(await evaluate("(()=>{const heroElement=document.querySelector('.hero');const hero=heroElement.getBoundingClientRect();const columns=getComputedStyle(heroElement).gridTemplateColumns.trim().split(/\\s+/).map(parseFloat);const gap=parseFloat(getComputedStyle(heroElement).columnGap);const left=document.querySelector('.hero-copy').getBoundingClientRect();const portrait=document.querySelector('.portrait-frame').getBoundingClientRect();const bubble=document.querySelector('.hero-bubble').getBoundingClientRect();const expectedCenter=hero.left+columns[0]+gap+columns[1]/2;const expectedTop=hero.top+parseFloat(getComputedStyle(heroElement).paddingTop);return columns.length===3 && left.right<portrait.left && portrait.right<bubble.left && left.width<bubble.width && Math.abs(portrait.left+portrait.width/2-expectedCenter)<2 && Math.abs(bubble.top-expectedTop)<1})()"), `hero uses ordered left, center, top-aligned bubble columns at ${width}px`);
          }
        }
        if (width >= 1200) {
          assert.ok(await evaluate("(()=>{const r=document.querySelector('.site-header').getBoundingClientRect();return r.left>0 && r.top>0 && r.bottom<innerHeight})()"), `${page} floating sidebar`);
          const shellGeometry = await evaluate("(()=>{const root=document.documentElement;const previous=root.dataset.sidebar;const positions=[];for(const state of ['expanded','collapsed']){root.dataset.sidebar=state;const sidebar=document.querySelector('.site-header').getBoundingClientRect();const content=document.querySelector('main.wrap').getBoundingClientRect();positions.push({state,left:sidebar.left,right:sidebar.right,mainLeft:content.left,mainRight:content.right,mainWidth:content.width,viewport:root.clientWidth});}root.dataset.sidebar=previous;return positions})()");
          assert.ok(shellGeometry.every(({left,right,mainLeft,mainRight,viewport}) => Math.abs(left-16)<2 && mainLeft>right && mainRight<=viewport), `${page} ${width} sidebar at left edge without covering content ${JSON.stringify(shellGeometry)}`);
          assert.ok(Math.abs(shellGeometry[0].mainWidth - shellGeometry[1].mainWidth) < 1 && Math.abs((shellGeometry[1].mainLeft + shellGeometry[1].mainRight) / 2 - (shellGeometry[1].viewport + shellGeometry[1].right + shellGeometry[1].left) / 2) < 1, `${page} ${width} collapsed main keeps its width and centers beside the sidebar ${JSON.stringify(shellGeometry)}`);
          if (page === 'index.html') {
            const bubbleGeometry = await evaluate("(()=>{const root=document.documentElement;const previous=root.dataset.sidebar;const sizes=['expanded','collapsed'].map(state=>{root.dataset.sidebar=state;const bubble=document.querySelector('.hero-bubble');return {width:bubble.getBoundingClientRect().width,fontSize:getComputedStyle(bubble.querySelector('.intro')).fontSize}});root.dataset.sidebar=previous;return sizes})()");
            assert.ok(Math.abs(bubbleGeometry[0].width - bubbleGeometry[1].width) < 1 && bubbleGeometry[0].fontSize === bubbleGeometry[1].fontSize, `hero bubble keeps its size when sidebar collapses ${JSON.stringify(bubbleGeometry)}`);
            assert.ok(await evaluate("Math.abs(document.querySelector('.portrait-frame').getBoundingClientRect().bottom - document.querySelector('.hero').getBoundingClientRect().bottom) < 1"), 'hero portrait reaches the bottom of its section');
            assert.ok(await evaluate("document.querySelector('.display-name').getBoundingClientRect().width > document.querySelector('.portrait-frame').getBoundingClientRect().width"), 'hero name has more width than portrait');
            assert.ok(await evaluate("document.querySelector('.hero-cta').getBoundingClientRect().bottom < document.querySelector('.hero').getBoundingClientRect().bottom - 47"), 'hero copy sits above the bottom edge');
          }
        }
      }
    }
  }
  console.log('Task 1: six pages, social links, hero portrait, floating sidebar, responsive geometry passed');
  await open('index.html');
  await evaluate("window.originalHeader = document.querySelector('.site-header'); document.querySelector('#site-nav a[href=\"projects.html\"]').click()");
  await until("location.pathname === '/projects.html' && document.querySelector('.page-head h1')?.textContent.includes('Projects')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"), 'sidebar remains mounted');
  assert.ok(await evaluate("document.title.includes('Projects') && !!document.querySelector('#site-nav a[aria-current=\"page\"][href=\"projects.html\"]')"), 'project title and active link');
  await evaluate("document.querySelector('#site-nav a[href=\"tech-stack.html\"]').click()");
  await until("location.pathname === '/tech-stack.html' && document.querySelector('.page-head h1')?.textContent.includes('Tech stack')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"));
  await evaluate("document.querySelectorAll('.stack-section')[6].scrollIntoView({ block: 'center', behavior: 'instant' })");
  await until("document.querySelectorAll('.stack-section')[6].classList.contains('is-centered')");
  await until("getComputedStyle(document.querySelector('.stack-section.is-centered img[src$=\"vscode.svg\"]')).filter === 'none'");
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.stack-section.is-centered img[src$=\"vscode.svg\"]')).filter"), 'none', 'mounted Tech Stack route reveals centered category color');
  await evaluate("document.querySelectorAll('.stack-section')[8].scrollIntoView({ block: 'center', behavior: 'instant' })");
  await until("document.querySelectorAll('.stack-section')[8].classList.contains('is-centered')");
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.stack-logo-capcut')).filter"), 'none', 'CapCut keeps the same artwork in both themes');
  await evaluate("window.scrollTo({ top: 0, behavior: 'instant' })");
  await evaluate("document.querySelector('#site-nav a[href=\"gear.html\"]').click()");
  await until("location.pathname === '/gear.html' && document.querySelector('.page-head h1')?.textContent.includes('Gear')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader && !!document.querySelector('#site-nav a[href=\"gear.html\"][aria-current=\"page\"]')"), 'Gear route keeps sidebar and active link');
  await evaluate("document.querySelector('#site-nav a[href=\"archive.html\"]').click()");
  await until("location.pathname === '/archive.html' && document.querySelector('.page-head h1')?.textContent.includes('Personal archive')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"));
  await evaluate("window.scrollTo({ top: 250, behavior: 'instant' })");
  await until('window.scrollY > 100');
  await until('history.state?.scrollY > 100');
  const archiveScroll = await evaluate('window.scrollY');
  await evaluate('history.back()');
  await until("location.pathname === '/gear.html' && document.querySelector('.page-head h1')?.textContent.includes('Gear')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"), 'Back keeps sidebar');
  assert.ok(await evaluate("document.activeElement?.id === 'main'"), 'Back focuses new main content');
  await evaluate('history.forward()');
  await until("location.pathname === '/archive.html' && document.querySelector('.page-head h1')?.textContent.includes('Personal archive')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"), 'Forward keeps sidebar');
  await pause(100);
  assert.ok(Math.abs((await evaluate('window.scrollY')) - archiveScroll) < 3, 'Forward restores scroll');
  await evaluate("document.querySelector('#site-nav a[href=\"index.html\"]').click()");
  await until("location.pathname === '/index.html' && !!document.querySelector('#projects')");
  await evaluate("document.querySelector('a[href=\"academix.html\"]').click()");
  await until("location.pathname === '/academix.html' && !!document.querySelector('#system-gallery')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader && !!document.querySelector('#site-nav a[href=\"projects.html\"][aria-current=\"page\"]')"), 'project detail keeps sidebar and Projects active');
  assert.ok(await evaluate("document.title.includes('AcadeMix') && document.querySelector('meta[name=\"description\"]').content.includes('AcadeMix')"), 'project detail metadata');
  await command('Emulation.setDeviceMetricsOverride', { width: 375, height: 850, mobile: false, deviceScaleFactor: 1 });
  await until("document.querySelector('.system-gallery-grid figure:first-child').classList.contains('is-past-midpoint')");
  await until("getComputedStyle(document.querySelector('.system-gallery-grid figure:first-child img')).filter === 'none'");
  await until("getComputedStyle(document.querySelector('.system-gallery-grid figure:nth-child(3) img')).filter === 'grayscale(1)'");
  assert.ok(await evaluate("[...document.querySelectorAll('.system-gallery-grid figure')].slice(0, 2).every((figure) => figure.classList.contains('is-past-midpoint'))"), 'first two-row column is colored together');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.system-gallery-grid figure:nth-child(3) img')).filter"), 'grayscale(1)', 'column to the right of midpoint is grayscale');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.system-gallery-grid figure:last-child img')).filter"), 'grayscale(1)', 'last image starts grayscale');
  await evaluate("document.querySelector('.system-gallery-grid').scrollLeft = 220");
  await until("document.querySelector('.system-gallery-grid figure:nth-child(3)').classList.contains('is-past-midpoint')");
  assert.ok(await evaluate("document.querySelector('.system-gallery-grid figure:nth-child(4)').classList.contains('is-past-midpoint') && !document.querySelector('.system-gallery-grid figure:nth-child(5)').classList.contains('is-past-midpoint')"), 'scrolling colors the next column together');
  await evaluate("document.querySelector('.system-gallery-grid').scrollLeft = 0");
  await until("!document.querySelector('.system-gallery-grid figure:nth-child(3)').classList.contains('is-past-midpoint')");
  assert.equal(await evaluate("document.querySelector('.gallery-progress').getAttribute('aria-valuenow')"), '0', 'gallery progress starts empty');
  await evaluate("(() => { const strip = document.querySelector('.system-gallery-grid'); strip.scrollLeft = (strip.scrollWidth - strip.clientWidth) / 2; })()");
  await until("Number(document.querySelector('.gallery-progress').getAttribute('aria-valuenow')) >= 45");
  assert.ok(await evaluate("Number(document.querySelector('.gallery-progress').getAttribute('aria-valuenow')) <= 55"), 'gallery progress follows the midpoint');
  await evaluate("(() => { const strip = document.querySelector('.system-gallery-grid'); strip.scrollLeft = strip.scrollWidth; })()");
  await until("document.querySelector('.gallery-progress').getAttribute('aria-valuenow') === '100'");
  assert.equal(await evaluate("document.querySelector('.gallery-progress span').style.width"), '100%', 'gallery progress fills at the end');
  await until("document.querySelector('.system-gallery-grid figure:last-child').classList.contains('is-past-midpoint')");
  await until("getComputedStyle(document.querySelector('.system-gallery-grid figure:last-child img')).filter === 'none'");
  await evaluate("document.querySelector('.system-gallery-grid').scrollLeft -= 50");
  await until("document.querySelector('.gallery-progress').getAttribute('aria-valuenow') !== '100'");
  await until("!document.querySelector('.system-gallery-grid figure:last-child').classList.contains('is-past-midpoint')");
  await until("getComputedStyle(document.querySelector('.system-gallery-grid figure:last-child img')).filter === 'grayscale(1)'");
  await command('Emulation.setDeviceMetricsOverride', { width: 1200, height: 850, mobile: false, deviceScaleFactor: 1 });
  await until("document.querySelector('.gallery-progress').getAttribute('aria-valuenow') !== '100'");
  assert.ok(await evaluate("Number(document.querySelector('.gallery-progress').getAttribute('aria-valuenow')) >= 0"), 'gallery progress updates after resize');
  await evaluate("document.querySelector('.system-gallery-grid').scrollLeft = 0");
  await until("document.querySelector('.gallery-prev').disabled && !document.querySelector('.gallery-next').disabled");
  await evaluate("document.querySelector('.gallery-next').click()");
  await until("document.querySelector('.system-gallery-grid').scrollLeft > 0 && !document.querySelector('.gallery-prev').disabled && Number(document.querySelector('.gallery-progress').getAttribute('aria-valuenow')) > 0");
  assert.ok(await evaluate("!document.querySelector('.gallery-prev').disabled && Number(document.querySelector('.gallery-progress').getAttribute('aria-valuenow')) > 0"), 'Next advances the desktop gallery');
  await evaluate("document.querySelector('.system-gallery-grid').scrollLeft = document.querySelector('.system-gallery-grid').scrollWidth");
  await until("document.querySelector('.gallery-next').disabled && document.querySelector('.gallery-progress').getAttribute('aria-valuenow') === '100'");
  await evaluate("document.querySelector('.gallery-prev').click()");
  await until("!document.querySelector('.gallery-next').disabled");
  assert.ok(await evaluate("document.querySelector('.system-gallery-grid').scrollLeft < document.querySelector('.system-gallery-grid').scrollWidth - document.querySelector('.system-gallery-grid').clientWidth"), 'Previous moves back from the end');
  await evaluate("document.querySelector('.system-gallery-grid .gallery-preview').focus()");
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await until("document.querySelector('#project-image-viewer').open");
  assert.ok(await evaluate("document.querySelector('#project-image-viewer').open && document.querySelector('#project-viewer-title').textContent === document.querySelector('.system-gallery-grid figcaption').textContent"), 'system screenshot viewer opens with matching caption');
  assert.equal(await evaluate("document.querySelector('#project-image-viewer .original-image')"), null, 'screenshot viewer has no original-image link');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('#project-image-viewer .viewer-image img')).objectFit"), 'contain', 'viewer shows entire screenshot');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('#project-image-viewer .viewer-image img')).filter"), 'none', 'viewer keeps screenshots in color');
  await evaluate("document.querySelector('#project-image-viewer .mobile-close').click()");
  await until("!document.querySelector('#project-image-viewer').open");
  assert.ok(await evaluate("document.activeElement === document.querySelector('.gallery-preview')"), 'close button restores focus to opening screenshot');
  await evaluate("document.querySelector('.gallery-preview').click()");
  await until("document.querySelector('#project-image-viewer').open");
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await until("!document.querySelector('#project-image-viewer').open");
  assert.ok(await evaluate("document.activeElement === document.querySelector('.gallery-preview')"), 'viewer restores focus to opening screenshot');
  await evaluate("document.querySelector('.gallery-preview[href$=\"ai-journal-evaluation.jpeg\"]').click()");
  await until("document.querySelector('#project-image-viewer .viewer-image img')?.naturalWidth > 0");
  assert.equal(await evaluate("document.querySelector('#project-viewer-title').textContent"), 'AI-assisted journal evaluation', 'journal screenshot opens at full size');
  await evaluate("document.querySelector('#project-image-viewer .mobile-close').click()");
  await until("!document.querySelector('#project-image-viewer').open");
  await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.project-hero'), '::before').animationName"), 'none', 'hero clouds stop for reduced motion');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.project-gallery'), '::before').animationName"), 'none', 'gallery clouds stop for reduced motion');
  await command('Emulation.setEmulatedMedia', { features: [] });
  await evaluate("document.querySelector('.project-back').click()");
  await until("location.pathname === '/projects.html' && !!document.querySelector('#academix')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"), 'return to Projects keeps sidebar');
  await open('index.html');
  await evaluate("window.originalHeader = document.querySelector('.site-header'); window.nativeFetch = window.fetch; window.fetch = (url, options) => String(url).includes('projects.html') ? new Promise(resolve => setTimeout(() => resolve(window.nativeFetch(url, options)), 250)) : window.nativeFetch(url, options); document.querySelector('#site-nav a[href=\"projects.html\"]').click(); document.querySelector('#site-nav a[href=\"tech-stack.html\"]').click()");
  await until("location.pathname === '/tech-stack.html'");
  await pause(350);
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader && location.pathname === '/tech-stack.html'"), 'latest rapid navigation wins');
  await evaluate("document.querySelector('#site-nav a[href=\"projects.html\"]').dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }))");
  assert.ok(await evaluate("location.pathname === '/tech-stack.html'"), 'modified click not intercepted');
  await evaluate("window.fetch = () => Promise.resolve(new Response('Unavailable', { status: 503 })); document.querySelector('#site-nav a[href=\"projects.html\"]').click()");
  await until("location.pathname === '/projects.html' && document.readyState === 'complete'");
  assert.ok(await evaluate("document.querySelector('.page-head h1')?.textContent.includes('Projects')"), 'failed fetch falls back to document load');
  console.log('Task 2: mounted header, project detail route, active links, titles, and history passed');
  await evaluate("window.nativeFetch = window.fetch; window.fetch = (url, options) => { if (String(url).includes('github-contributions-api')) { const end = new Date(); end.setUTCHours(0,0,0,0); const contributions = Array.from({ length: 370 }, (_, i) => ({ date: new Date(end.getTime() - (369 - i) * 86400000).toISOString().slice(0,10), count: 1, level: 1 })); return Promise.resolve(new Response(JSON.stringify({ contributions }), { status: 200 })); } return window.nativeFetch(url, options); }; document.querySelector('#site-nav a[href=\"index.html\"]').click()");
  await until("location.pathname === '/index.html' && !!document.querySelector('#github-contributions')");
  await until("document.querySelectorAll('.contribution-day').length > 350");
  assert.ok(await evaluate("document.querySelector('.contribution-status').textContent.includes('365 contributions')"), 'overview contribution data');
  await evaluate("document.querySelector('.certificate-preview').click()");
  assert.ok(await evaluate("document.querySelector('#certificate-viewer').open"), 'certificate opens after navigation');
  assert.equal(await evaluate("document.querySelector('#certificate-viewer .original-image')"), null, 'certificate viewer has no original-image link');
  await evaluate("document.querySelector('#certificate-viewer').close()");
  await evaluate("document.querySelector('.theme-toggle').click()");
  const savedTheme = await evaluate("document.documentElement.dataset.theme");
  await evaluate("document.querySelector('#site-nav a[href=\"archive.html\"]').click()");
  await until("location.pathname === '/archive.html' && !!document.querySelector('video')");
  assert.equal(await evaluate("document.documentElement.dataset.theme"), savedTheme, 'theme persists');
  await evaluate("window.archiveMain = document.querySelector('main#main'); window.archiveVideo = document.querySelector('video'); document.querySelector('.site-footer a[href=\"#top\"]').click()");
  await until("location.pathname === '/archive.html' && location.hash === '#top'");
  await evaluate('history.back()');
  await until("location.pathname === '/archive.html' && !location.hash");
  await pause(100);
  assert.ok(await evaluate("document.querySelector('main#main') === window.archiveMain && document.querySelector('video') === window.archiveVideo"), 'Back from same-page anchor keeps archive content mounted');
  console.log('Task 3: contributions, certificates, video, and theme after route swaps passed');
  await open('');
  await evaluate("window.originalHeader = document.querySelector('.site-header'); document.querySelector('#site-nav a[href=\"projects.html\"]').click()");
  await until("location.pathname === '/projects.html'");
  await evaluate('history.back()');
  await until("location.pathname === '/' && !!document.querySelector('#hero')");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"), 'root URL restores mounted overview');
  await evaluate("document.querySelector('#site-nav a[href=\"index.html\"]').click()");
  await until("location.pathname === '/index.html'");
  await evaluate("window.originalHeader = document.querySelector('.site-header'); document.querySelector('#site-nav a[href=\"index.html\"]').click()");
  await pause(100);
  assert.ok(await evaluate("document.querySelector('.site-header') === window.originalHeader"), 'clicking active nav preserves header');
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 720, mobile: false, deviceScaleFactor: 1 });
  await until("matchMedia('(max-width: 43rem)').matches && !document.querySelector('.menu-toggle').hidden");
  await evaluate("document.querySelector('.menu-toggle').click()");
  assert.ok(await evaluate("document.querySelector('#mobile-menu').open && document.querySelectorAll('#mobile-menu .sidebar-socials a').length === 4"), 'social links available in mobile menu');
  await evaluate("window.mobileHeader = document.querySelector('.site-header'); document.querySelector('#mobile-menu a[href=\"projects.html\"]').click()");
  await until("location.pathname === '/projects.html' && !document.querySelector('#mobile-menu').open");
  assert.ok(await evaluate("document.querySelector('.site-header') === window.mobileHeader && !!document.querySelector('#site-nav a[href=\"projects.html\"][aria-current=\"page\"]')"), 'mobile route click keeps header and closes menu');
  await command('Emulation.setDeviceMetricsOverride', { width: 1200, height: 850, mobile: false, deviceScaleFactor: 1 });
  await pause(50);
  await evaluate("document.querySelector('.sidebar-toggle').click()");
  assert.ok(await evaluate("document.documentElement.dataset.sidebar === 'collapsed' && document.querySelectorAll('.site-header .sidebar-socials a').length === 4"), 'collapsed sidebar keeps social links');
  await command('Emulation.setDeviceMetricsOverride', { width: 1200, height: 600, mobile: false, deviceScaleFactor: 1 });
  await pause(50);
  assert.ok(await evaluate("(() => { const bar = document.querySelector('.nav-bar'); return bar.scrollHeight <= bar.clientHeight || getComputedStyle(bar).overflowY === 'auto'; })()"), 'short collapsed sidebar can scroll to its controls');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.nav-bar')).overflowX"), 'hidden', 'collapsed sidebar hides horizontal overflow');
  console.log('Root URL and Back navigation passed');
} finally {
  clearTimeout(timeout);
  await command('Browser.close', {}, undefined).catch(() => {});
  browser.kill();
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 }).catch(() => {});
}
