/**
 * Runs Playwright, one run at a time on this machine: the globe renders in software WebGL
 * (SwiftShader), so parallel runs from other checkouts of the repo slow each other down until
 * tests time out. A second run waits for the first.
 *
 *   npm run e2e                       → the tests the branch's changes need (scripts/e2eScope.ts)
 *   npm run e2e -- --all              → every test
 *   npm run e2e -- e2e/turn.e2e.ts …  → other arguments go to `playwright test` as they are
 *
 * Changes are counted from where the branch left origin/main, uncommitted and new files included.
 */
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { selectTests } from './e2eScope.ts'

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

/** Files changed on this branch, committed or not. */
function changedFiles(): string[] {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean)
  const [base] = git('merge-base', 'origin/main', 'HEAD')
  // Without rename detection a moved file counts under its old name too.
  return [...git('diff', '--name-only', '--no-renames', base), ...git('ls-files', '--others', '--exclude-standard')]
}

let args = process.argv.slice(2)
if (args.includes('--all')) {
  args = args.filter((a) => a !== '--all')
} else if (args.length === 0) {
  const { args: selected, reason } = selectTests(changedFiles())
  console.log(`e2e: ${reason}`)
  if (!selected) process.exit(0)
  args = selected
}

await acquire()
const child = spawn('npx', ['playwright', 'test', ...args], { stdio: 'inherit' })
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => child.kill(signal))
}
child.on('exit', (code, signal) => {
  release()
  process.exit(code ?? (signal ? 1 : 0))
})
