// Make the volunteer rehearsal cards from the same phrase order and sprites
// as the actual board. No names, pre-filled responses or tracking links.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const source = JSON.parse(readFileSync('src/phrases.json', 'utf8'))
const wanted = ['pillow', 'stay', 'blanket', 'repeat']
const cards = wanted.map((id) => {
  for (const group of ['needs', 'people']) {
    const index = source[group].findIndex((c) => c.id === id)
    if (index !== -1) {
      const { en, hi } = source[group][index]
      return { en: en[0], hi: hi[0], index, group }
    }
  }
  throw Error('Unknown practice card ' + id)
})
const font = (family, name, range) => {
  const path =
    'node_modules/@fontsource-variable/' + name + '/files/' + name + '-' + range + '-wght-normal.woff2'
  return (
    '@font-face{font-family:' +
    family +
    ';font-weight:100 900;src:url(data:font/woff2;base64,' +
    readFileSync(path).toString('base64') +
    ')}'
  )
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage()
  await page.emulateMedia({ media: 'print' })
  await page.goto(new URL('./try-together.html', import.meta.url).href)
  await page.addStyleTag({
    content: font('DM', 'dm-sans', 'latin') + font('HI', 'noto-sans-devanagari', 'devanagari'),
  })
  const art = Object.fromEntries(
    ['needs', 'people', 'pair'].map((k) => [
      k,
      'data:image/webp;base64,' + readFileSync('public/art/' + k + '.webp').toString('base64'),
    ]),
  )
  const free = await page.evaluate(
    async ({ cards, art }) => {
      document.querySelector('.lead img').src = art.pair
      for (const { en, hi, group, index } of cards) {
        const card = document.createElement('div')
        card.className = 'card'
        const icon = document.createElement('div')
        icon.className = 'art'
        const img = new Image()
        img.alt = ''
        img.src = art[group]
        img.style.left = -(index % 3) * 100 + '%'
        img.style.top = -Math.floor(index / 3) * 100 + '%'
        icon.append(img)
        const label = document.createElement('b')
        const hindi = document.createElement('span')
        label.textContent = en
        hindi.textContent = hi
        hindi.lang = 'hi'
        label.append(hindi)
        card.append(icon, label)
        document.querySelector('.cards').append(card)
      }
      const body = document.querySelector('tbody')
      for (let i = 0; i < 4; i++) {
        const row = body.insertRow()
        for (let j = 0; j < 6; j++) row.insertCell()
      }
      await Promise.all([...document.images].map((img) => img.decode()))
      // Keep image resolution appropriate for the printed sizes.
      const small = new Map()
      for (const img of document.querySelectorAll('.art img,.lead img')) {
        if (!small.has(img.src)) {
          const canvas = document.createElement('canvas')
          canvas.width = 828
          canvas.height = 552
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = 'white'
          ctx.fillRect(0, 0, 828, 552)
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, 0, 0, 828, 552)
          small.set(img.src, canvas.toDataURL('image/jpeg', 0.92))
        }
        img.src = small.get(img.src)
        await img.decode()
      }
      await document.fonts.ready
      return [...document.querySelectorAll('footer')].map((e) =>
        Math.floor(
          e.getBoundingClientRect().top - e.previousElementSibling.getBoundingClientRect().bottom,
        ),
      )
    },
    { cards, art },
  )
  console.log('Free space before each footer in CSS pixels', free)
  assert.ok(
    free.every((x) => x >= 6),
    'Leave space around the safety message.',
  )
  const bytes = await page.pdf({
    path: 'docs/try-together.pdf',
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
  })
  assert.equal((bytes.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 2)
  console.log('Two bilingual practice sheets, ' + bytes.length + ' bytes')
} finally {
  await browser.close()
}
