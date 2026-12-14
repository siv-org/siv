#!/usr/bin/env node
//
// Fail if push includes Lighthouse HTML reports captured against localhost.
//
// Usage: node src/accessibility-reports/assert-prod-reports.js

const { execSync } = require('child_process')
const { readFileSync } = require('fs')
const { join } = require('path')

const root = join(__dirname, '../..')
const git = (args) => execSync(`git ${args}`, { cwd: root, encoding: 'utf8' }).trim()

// Which reports are in this push?
const files = git('diff --name-only origin/main...HEAD -- public/accessibility-reports/*.html')
  .split('\n')
  .filter(Boolean)
if (!files.length) process.exit(0)

// Are any of the reports captured against localhost?
const localUrl = /"(?:requestedUrl|finalUrl|finalDisplayedUrl|mainDocumentUrl)":"https?:\/\/(?:localhost|127\.0\.0\.1)/
const bad = files.filter((f) => localUrl.test(readFileSync(join(root, f), 'utf8')))
if (!bad.length) process.exit(0)

// Report errors
console.error('Accessibility reports must be against siv.org, not localhost:')
for (const f of bad) console.error(' ', f)
console.error('Regenerate: bash src/accessibility-reports/generate-reports.sh')
process.exit(1)
