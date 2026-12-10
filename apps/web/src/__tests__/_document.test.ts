import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'

// Regression: ISSUE-001 — _document.tsx shipped an unconditional
// <script src="http://localhost:8400/live.js"> (impeccable design-session
// live-reload leftover) that ran in every environment, including production,
// and failed with net::ERR_CONNECTION_REFUSED whenever that dev server wasn't up.
// Found by /qa on 2026-07-01
// Report: .gstack/qa-reports/qa-report-localhost-2026-07-01.md
describe('_document.tsx', () => {
  it('does not inject the impeccable live-reload script', () => {
    const source = readFileSync(join(__dirname, '..', 'pages', '_document.tsx'), 'utf-8')
    expect(source).not.toContain('localhost:8400/live.js')
    expect(source).not.toContain('impeccable-live-start')
  })
})
