/* QA (needs npm run dev): letters before we meet. In the demo box the offer shows the replies and the three days; starting
 * opens the editor with "Before we meet again"; a letter written there shows, with the replies, in the preview.
 *   node scripts/qa/before-meet.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
for (const w of [375, 320]) {
  const p = await b.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 140)))
  await p.setBypassServiceWorker(true)
  await p.setViewport({ width: w, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('qa')) return; sessionStorage.setItem('qa', '1'); localStorage.clear(); for (const k of ['wya_seen_demo', 'wya_film_demo', 'wya_hint_demo']) localStorage.setItem(k, 'true') })
  await p.setRequestInterception(true)
  p.on('request', (q) => (q.url().includes('/api/') && !q.url().includes('/api/box') ? q.respond({ status: 204, body: '' }) : q.continue()))
  await p.goto('http://localhost:5173/b/demo', { waitUntil: 'networkidle0' }); await wait(800)
  // the offer lives with the box's story
  await p.evaluate(() => [...document.querySelectorAll('.la-tab, button')].find((x) => /Until/.test(x.innerText))?.click()); await wait(600)
  const offer = await p.evaluate(() => { const s = document.querySelector('.wb-before'); s?.scrollIntoView({ block: 'start' }); return s ? { title: s.querySelector('h2')?.innerText, replies: s.querySelector('.wb-before-replies-sub')?.innerText || '(none)', days: [...s.querySelectorAll('.wb-before-when li')].map((li) => li.innerText.replace(/\s+/g, ' ')) } : null })
  await wait(300)
  await p.screenshot({ path: `${OUT}/offer-${w}.jpg`, type: 'jpeg', quality: 76 })
  if (!offer) { console.log(w, 'NO OFFER', errs.join(' | ')); await p.close(); continue }
  await p.evaluate(() => [...document.querySelectorAll('.wb-before button')].find((x) => /Start writing/.test(x.innerText))?.click()); await wait(1200)
  const editor = await p.evaluate(() => ({ url: location.pathname, title: document.querySelector('#we-occasions')?.innerText, blurb: document.querySelector('#we-occasions')?.parentElement?.querySelector('.wf-note')?.innerText, rows: [...document.querySelectorAll('.we-section')].find((s) => s.querySelector('#we-occasions'))?.querySelectorAll('.we-row').length }))
  await p.evaluate(() => document.querySelector('#we-occasions')?.scrollIntoView({ block: 'start' })); await wait(300)
  await p.screenshot({ path: `${OUT}/editor-${w}.jpg`, type: 'jpeg', quality: 76 })
  // write the first one, then see the box as the sender of the first box will, on the last day
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('lbs_draft')); const id = d.plan.occasions[0].id; d.capsuleData = { ...(d.capsuleData || {}), [id]: { letter: 'One more week. I kept the porch light on.' } }; localStorage.setItem('lbs_draft', JSON.stringify(d)) })
  await p.goto('http://localhost:5173/preview', { waitUntil: 'networkidle0' }); await wait(800)
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Open your letter box/.test(x.getAttribute('aria-label') || x.innerText))?.click()); await wait(1000)
  await p.evaluate(() => { const r = document.querySelector('.wp-day input[type=range]'); if (!r) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(r, r.max); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })) }); await wait(700)
  await p.evaluate(() => [...document.querySelectorAll('.la-tab, button')].find((x) => /Until/.test(x.innerText))?.click()); await wait(600)
  const back = await p.evaluate(() => { const s = document.querySelector('.wb-backreplies'); s?.scrollIntoView({ block: 'start' }); return s ? { title: s.querySelector('h2')?.innerText, n: s.querySelectorAll('li').length } : null })
  await wait(300)
  await p.screenshot({ path: `${OUT}/sender-${w}.jpg`, type: 'jpeg', quality: 76 })
  const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log(w, '| offer:', JSON.stringify(offer), '| editor:', JSON.stringify(editor), '| sender sees:', JSON.stringify(back), '| overflow', over, errs.join(' | '))
  await p.close()
}
await b.close()
