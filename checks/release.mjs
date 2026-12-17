import assert from 'node:assert/strict'
import { readFile, readdir, lstat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

// Run on the finished site, including assets copied verbatim from public/.
const config = JSON.parse(await readFile('amplify.jsonc', 'utf8'))
assert.ok(typeof config.name === 'string' && config.name.trim(), 'Set the Amplify app name')
assert.equal(config.spa_fallback, '/index.html')
assert.equal(config.deploy.install, 'npm ci')
assert.equal(config.deploy.build, 'npm run build')
const root = config.deploy.output_directory
assert.equal(root, 'build')

const files = []
async function inspect(dir) {
  for (const entry of await readdir(dir)) {
    const file = join(dir, entry)
    const name = relative(root, file).split(sep).join('/')
    const stat = await lstat(file)
    if (stat.isDirectory() && name === 'assets') {
      await inspect(file)
      continue
    }
    assert.ok(stat.isFile() && stat.size > 0, 'Unexpected or empty output: ' + name)
    assert.match(name, /^(index\.html|THIRD-PARTY-NOTICES\.txt|rowproof\.svg|assets\/[\w-]+\.(js|css|woff2))$/)
    if (!name.endsWith('.woff2')) {
      const text = await readFile(file, 'utf8')
      const secret = /(?:AKIA|ASIA)[A-Z0-9]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|aws_secret_access_key\s*=/i
      assert.ok(!secret.test(text), 'Review possible credential in ' + name)
    }
    files.push(name)
  }
}
await inspect(root)
for (const name of ['index.html', 'THIRD-PARTY-NOTICES.txt', 'rowproof.svg']) assert.ok(files.includes(name), name)
for (const prefix of ['RoomView-', 'renderer-']) {
  assert.ok(files.some(file => file.startsWith('assets/' + prefix) && file.endsWith('.js')), prefix)
}
const html = await readFile(join(root, 'index.html'), 'utf8')
assert.match(html.replaceAll('&#39;', "'"), /connect-src 'none'/)
assert.match(html, /<script type="module"/)
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  assert.ok(url.startsWith('/') && files.includes(url.slice(1)), 'Unresolved asset: ' + url)
}
console.log('PASS Amplify configuration, entry point, 3D bundles and', files.length, 'public files')
