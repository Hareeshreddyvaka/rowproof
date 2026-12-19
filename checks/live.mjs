import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const url = new URL(process.argv[2] || '')
assert.equal(url.protocol, 'https:')
assert.ok(!url.username && !url.password && !url.hash && !url.search && url.pathname === '/')
const browser = await chromium.launch({
  executablePath: process.env.ROWPROOF_CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  page.on('request', request => {
    if (request.method() !== 'GET' || (request.url().startsWith('http') && new URL(request.url()).origin !== url.origin)) {
      errors.push(request.method() + ' ' + request.url())
    }
  })
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const visible = text => page.getByText(text, { exact: true }).first().waitFor()
  const response = await page.goto(url.href)
  assert.equal(response.status(), 200)
  assert.equal(new URL(page.url()).origin, url.origin)
  await page.locator('canvas.stage').waitFor()
  await page.waitForFunction(() => document.querySelector('canvas.stage')?.width > 300)
  await visible('Text too small')
  await page.evaluate(() => document.fonts.ready)
  await mkdir('.local', { recursive: true })
  await page.screenshot({ path: '.local/live-desktop.png' })
  await click('How it works')
  await visible('Hosting costs')
  await page.getByRole('link', { name: 'View usage and cost record' }).waitFor()
  await click('Back to simulator')
  await page.locator('.seat-picker button').first().click()
  await visible('Meets target')
  await page.locator('.seat-picker button').last().click()
  await click('Seat heatmap')
  await visible('4 of 9')
  await page.getByRole('button', { name: /Row 4, Estimated/ }).click()
  await visible('Row 4 · Estimated')
  await page.screenshot({ path: '.local/live-heatmap.png' })
  await click('Create close-up')
  await visible('9 of 9')
  await click('Seat view')
  await visible('Meets target')
  await click('Compare slides')
  const slider = page.getByRole('slider', { name: 'Slide comparison divider' })
  await slider.press('ArrowRight')
  assert.equal(await slider.inputValue(), '51')
  await click('Close comparison')
  const download = page.waitForEvent('download')
  await click('Download close-up')
  const png = await readFile(await (await download).path())
  assert.equal(png.readUInt32BE(16), 1920)
  assert.equal(png.readUInt32BE(20), 1080)
  await click('Share room')
  const shared = new URL(await page.getByLabel('Room link').inputValue())
  assert.equal(shared.origin, url.origin)
  assert.ok(shared.hash.includes('room='))
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(shared.href)
  await page.reload()
  await visible('Lecture hall')
  await visible('Text too small')
  await page.locator('canvas.stage').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await click('Room test')
  await click('Start test')
  await visible('Round 1 / 8')
  await click('Close room test')
  assert.deepEqual(errors, [])
  console.log('PASS', url.origin, 'signed-out 3D, hosting note, rows, heatmap, comparison, 1920x1080 PNG, shared link, mobile layout and room test')
} finally {
  await browser.close()
}
