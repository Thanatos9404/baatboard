import { stamp } from './paper-lock.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import path from 'node:path'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  await page.goto(origin)
  await page.emulateMedia({ media: 'print' })
  await page.waitForSelector('.paper')
  await page.evaluate(async () => {
    await Promise.all([...document.querySelectorAll('.paper img')].map((img) => img.decode()))
    // 240 px per 20 mm symbol is just over 300 dots per inch.
    // Embed three print-size JPEGs once, not three full-size RGBA atlases.
    const resized = new Map()
    for (const img of document.querySelectorAll('.paper .picture img')) {
      const origin = img.src
      if (!resized.has(origin)) {
        const canvas = document.createElement('canvas')
        canvas.width = 720
        canvas.height = 480
        const context = canvas.getContext('2d')
        context.fillStyle = '#fff'
        context.fillRect(0, 0, 720, 480)
        context.imageSmoothingQuality = 'high'
        context.drawImage(img, 0, 0, 720, 480)
        resized.set(origin, canvas.toDataURL('image/jpeg', 0.93))
      }
      img.src = resized.get(origin)
      await img.decode()
    }
    await document.fonts.ready
  })
  assert.equal(await page.locator('.paper-cards>div').count(), 18)
  assert.equal(await page.locator('.paper-quick>div').count(), 5)
  assert.equal(await page.locator('.app').isVisible(), false)
  const pdf = await page.pdf({
    path: path.resolve(process.argv[2] || 'public/board.pdf'),
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
  })
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length
  assert.equal(pages, 1, 'A4 overflow. Keep both languages on one sheet.')
  if (!process.argv[2]) stamp(process.cwd())
  console.log('Printed one bilingual A4 sheet, ' + pdf.length + ' bytes')
} finally {
  await browser.close()
  await server.close()
}
