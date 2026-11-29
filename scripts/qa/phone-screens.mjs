/* Records real app screens at phone size (390x844, 3x) for putting into the hand-held phone photos.
 * Demo data only (the demo box: Jordan → Sam, made up).   node scripts/qa/phone-screens.mjs <out dir> */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const OUT = process.argv[2]
fs.mkdirSync(OUT, { recursive: true })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'] })
const page = async () => {
  const p = await b.newPage()
  await p.setBypassServiceWorker(true)
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument(() => { localStorage.clear(); for (const k of ['wya_seen_demo', 'wya_film_demo', 'wya_hint_demo']) localStorage.setItem(k, 'true') })
  return p
}
// 1. their letter box, the path of letters
let p = await page()
await p.goto('http://localhost:5173/b/demo', { waitUntil: 'networkidle0' }); await wait(900)
await p.screenshot({ path: `${OUT}/screen-box.png` })
// 2. "Open when you can't sleep", opened
await p.evaluate(() => [...document.querySelectorAll('button, a')].find((x) => /can.t sleep/i.test(x.innerText))?.click()); await wait(1000)
await p.screenshot({ path: `${OUT}/screen-sleep.png` })
await p.close()
console.log('screens saved')
await b.close()
