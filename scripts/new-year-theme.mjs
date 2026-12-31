/**
 * Adds the New Year theme script to every page that is served to visitors.
 *
 * Runs after the page generators and before `vite build`, so a regenerated
 * page never ships without it. Idempotent: running it twice changes nothing.
 * The script itself switches off on its own after 10 January 2027.
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../public', import.meta.url))
const TAG = '<script src="/assets/new-year.js"></script>'

function htmlFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) htmlFiles(full, out)
    else if (name.endsWith('.html')) out.push(full)
  }
  return out
}

let added = 0, already = 0, skipped = 0
for (const file of htmlFiles(ROOT)) {
  const html = readFileSync(file, 'utf8')
  if (!html.includes('</head>')) { skipped++; continue }
  if (html.includes('/assets/new-year.js')) { already++; continue }
  writeFileSync(file, html.replace('</head>', `  ${TAG}\n  </head>`))
  added++
}

console.log(`[new-year] ${added} page(s) updated, ${already} already had it, ${skipped} without a <head> skipped (${relative(process.cwd(), ROOT) || '.'}/)`)
