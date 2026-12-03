// Opens pages in a hidden Chrome, saves screenshots and reports sideways scrolling.
// See headless-browser.md. Needs Node 22+ and Google Chrome, no packages.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = process.env.BASE_URL ?? 'http://localhost:3000'
const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const args = process.argv.slice(2)
const paths = args.filter((arg) => arg.startsWith('/'))
const widths = args.filter((arg) => /^\d+$/.test(arg)).map(Number)
if (!paths.length) paths.push('/')
if (!widths.length) widths.push(1400, 1020, 390, 320)

const output = join(import.meta.dirname, 'screenshots')
const profile = mkdtempSync(join(tmpdir(), 'headless-'))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function until(check, what) {
  for (let i = 0; i < 75; i++) {
    const result = await Promise.resolve().then(check).catch(() => null)
    if (result) return result
    await sleep(200)
  }
  throw new Error(`Timed out waiting for ${what}`)
}

// Port 0 lets Chrome pick a free port, which it writes to a file in its profile.
const chrome = spawn(
  chromePath,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
  { stdio: 'ignore' },
)
const exited = new Promise((resolve) => chrome.once('exit', resolve).once('error', resolve))

try {
  const port = await until(() => readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0], 'Chrome')
  const tab = await until(async () => {
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
    return tabs.find(({ type }) => type === 'page')
  }, 'a tab')

  // Chrome DevTools Protocol: numbered JSON commands over a WebSocket.
  const socket = new WebSocket(tab.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }))
  const waiting = new Map()
  let lastId = 0
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.method === 'Runtime.exceptionThrown') {
      const { text, exception } = message.params.exceptionDetails
      console.log('  page error:', exception?.description ?? text)
      process.exitCode = 1
    }
    const reply = waiting.get(message.id)
    if (!reply) return
    waiting.delete(message.id)
    if (message.error) reply.reject(new Error(message.error.message))
    else reply.resolve(message.result)
  }
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++lastId, { resolve, reject })
      socket.send(JSON.stringify({ id: lastId, method, params }))
    })

  /** Runs JavaScript in the page and returns its result. */
  async function run(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  async function open(path) {
    const { errorText } = await send('Page.navigate', { url: base + path })
    if (errorText) throw new Error(`${base + path}: ${errorText}. Is the site running?`)
    await until(() => run(`document.readyState === 'complete'`), path)
    await sleep(1500) // lets React start and data load
  }

  await send('Page.enable')
  await send('Runtime.enable')

  if (paths.some((path) => path.startsWith('/admin'))) {
    const password = process.env.ADMIN_PASSWORD
    if (!password) throw new Error('Set ADMIN_PASSWORD to open /admin pages, for example with --env-file=.env')
    await open('/login')
    await run(`document.querySelector('input[type=password]').focus()`)
    await send('Input.insertText', { text: password })
    await run(`document.querySelector('input[type=password]').form.requestSubmit()`)
    await until(() => run(`location.pathname.startsWith('/admin')`), 'the login. Is the password right?')
  }

  mkdirSync(output, { recursive: true })
  for (const path of paths) {
    for (const width of widths) {
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height: 900,
        deviceScaleFactor: 1,
        mobile: width < 600,
      })
      await open(path)
      // Compare with the width we asked for: on phones, innerWidth grows with the overflow.
      const extra = (await run('document.documentElement.scrollWidth')) - width
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      const file = join(output, `${path.slice(1).replaceAll(/[^\w-]+/g, '-') || 'home'}-${width}.png`)
      writeFileSync(file, Buffer.from(data, 'base64'))
      console.log(`${path} at ${width}px: ${extra > 0 ? `${extra}px TOO WIDE` : 'fits'}  ${file}`)
      if (extra > 0) process.exitCode = 1
    }
  }
  socket.close()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  chrome.kill()
  await exited
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
}
