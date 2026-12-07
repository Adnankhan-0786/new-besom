// Puts the rendered page and its CSS inside index.html, so the login screen
// paints from a single request, before React has downloaded.
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { render } from '../.ssr/entry-server.js'

const file = 'dist/index.html'
let html = readFileSync(file, 'utf8')
html = html.replace('<!--app-->', () => render())
let inlined = false
html = html.replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, href) => {
  inlined = true
  const css = readFileSync(`dist/${href}`, 'utf8')
  rmSync(`dist/${href}`) // now inside the page, the file is not needed
  return `<style>${css}</style>`
})
if (!inlined) throw new Error('prerender: stylesheet link not found in dist/index.html')
writeFileSync(file, html)
rmSync('.ssr', { recursive: true, force: true })
