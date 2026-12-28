/**
 * Runs Playwright, one run at a time on this machine: the globe renders in software WebGL
 * (SwiftShader), so parallel runs from other checkouts of the repo slow each other down until
 * tests time out. A second run waits for the first. Arguments go on to `playwright test`.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const LOCK = join(tmpdir(), 'eingekreist-e2e.lock')
const OWNER = join(LOCK, 'owner')
const POLL_MS = 2000

/** Whether the process that holds the lock still runs. */
function holderAlive(): boolean {
  let pid: number
  try {
    pid = Number(readFileSync(OWNER, 'utf8').split('\n')[0])
  } catch {
    // Just created, owner not written yet.
    return true
  }
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM'
  }
}

async function acquire() {
  let told = false
  for (;;) {
    try {
      mkdirSync(LOCK)
      writeFileSync(OWNER, `${process.pid}\n${process.cwd()}\n`)
      return
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
    }
    if (!holderAlive()) {
      rmSync(LOCK, { recursive: true, force: true })
      continue
    }
    if (!told) {
      const where = (() => {
        try {
          return readFileSync(OWNER, 'utf8').split('\n')[1]
        } catch {
          return 'another checkout'
        }
      })()
      console.log(`Waiting for the e2e run in ${where} to finish …`)
      told = true
    }
    await new Promise((r) => setTimeout(r, POLL_MS))
  }
}

function release() {
  try {
    if (Number(readFileSync(OWNER, 'utf8').split('\n')[0]) === process.pid) rmSync(LOCK, { recursive: true, force: true })
  } catch {
    // Already gone.
  }
}

await acquire()
const child = spawn('npx', ['playwright', 'test', ...process.argv.slice(2)], { stdio: 'inherit' })
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => child.kill(signal))
}
child.on('exit', (code, signal) => {
  release()
  process.exit(code ?? (signal ? 1 : 0))
})
