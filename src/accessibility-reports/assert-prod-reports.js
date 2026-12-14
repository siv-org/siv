#!/usr/bin/env node
// Fail if staged Lighthouse HTML reports were captured against localhost.
// Usage: node src/accessibility-reports/assert-prod-reports.js

const { execSync } = require('child_process')
const { readFileSync } = require('fs')
const { join } = require('path')

const root = join(__dirname, '../..')

// Which reports to check
const staged = execSync('git diff --cached --name-only -- public/accessibility-reports/*.html', {
  cwd: root,
  encoding: 'utf8',
})
  .trim()
  .split('\n')
  .filter(Boolean)

// Are any of the reports captured against localhost?
const localUrl = /"(?:requestedUrl|finalUrl|finalDisplayedUrl|mainDocumentUrl)":"https?:\/\/(?:localhost|127\.0\.0\.1)/
const bad = staged.filter((f) => localUrl.test(readFileSync(join(root, f), 'utf8')))
if (!bad.length) process.exit(0)

// Report errors
console.error('Accessibility reports must be against siv.org, not localhost:')
for (const f of bad) console.error(' ', f)
console.error('Regenerate: bash src/accessibility-reports/generate-reports.sh')
process.exit(1)
