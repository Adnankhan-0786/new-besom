// `npm run sample`: the frontend with SAMPLE figures and no database, to look at the pages anywhere.
// Runs backend/sample_api.py (port 8010, made-up numbers) and the frontend (Vite on 5173) together.
// Ctrl + C stops both. For real data use `npm start`.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const win = process.platform === 'win32'
const python = join(root, '.venv', win ? 'Scripts/python.exe' : 'bin/python')
const vite = join(root, 'node_modules', '.bin', win ? 'vite.cmd' : 'vite')

if (!existsSync(python)) {
  console.error('\nThe backend is not set up yet. Run these two lines once, then npm start again:\n')
  console.error('    python -m venv .venv')
  console.error(`    ${win ? '.venv\\Scripts\\python' : '.venv/bin/python'} -m pip install -r backend${win ? '\\' : '/'}requirements.txt\n`)
  process.exit(1)
}
if (!existsSync(vite)) {
  console.error('\nThe frontend is not set up yet. Run npm install once, then npm start again.\n')
  process.exit(1)
}

const parts = [
  { name: 'sample  ', color: 33, cmd: python, args: ['-m', 'uvicorn', 'backend.sample_api:app', '--port', '8010'] },
  { name: 'frontend', color: 35, cmd: vite, args: [] },
]

let frontendElsewhere = null // set when the frontend is already running in another terminal

const children = parts.map(({ name, color, cmd, args }) => {
  const child = spawn(cmd, args, { cwd: root, shell: win && cmd.endsWith('.cmd'), env: { ...process.env, FORCE_COLOR: '1', MDM_API: 'http://127.0.0.1:8010', VITE_SAMPLE: '1' } })
  const tag = `\x1b[${color}m[${name}]\x1b[0m `
  const print = (stream) => (data) => {
    for (const line of data.toString().split(/\r?\n/)) {
      const other = line.match(/Found another Vite dev process for this project at (\S+?)\/? /)
      if (other) frontendElsewhere = other[1]
      if (line.trim() && !frontendElsewhere) stream.write(tag + line + '\n')
    }
  }
  child.stdout.on('data', print(process.stdout))
  child.stderr.on('data', print(process.stderr))
  child.on('exit', (code) => {
    if (name === 'frontend' && frontendElsewhere) {
      console.log(`${tag}already running at ${frontendElsewhere}, so only the sample server was started. Stop that one first, so the pages read the sample.`)
      return
    }
    console.log(`${tag}stopped${code ? ` (exit code ${code})` : ''}`)
    stopAll()
  })
  return child
})

let stopping = false
function stopAll() {
  if (stopping) return
  stopping = true
  for (const c of children) if (c.exitCode === null) c.kill()
  setTimeout(() => process.exit(0), 500)
}
process.on('SIGINT', stopAll)
process.on('SIGTERM', stopAll)

console.log('[33m[sample  ][0m SAMPLE figures, no database. Open http://localhost:5173 (sign in as usual).')
