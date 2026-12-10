import { describe, expect, it } from 'vitest'
import { fonts } from './typography'

describe('typography fonts', () => {
  it('usa a CSS var do Geist sans para body e heading', () => {
    expect(fonts.body).toContain('--font-geist-sans')
    expect(fonts.heading).toContain('--font-geist-sans')
  })

  it('usa a CSS var do Geist mono', () => {
    expect(fonts.mono).toContain('--font-geist-mono')
  })

  it('nao referencia mais Inter nem JetBrains', () => {
    const all = `${fonts.body} ${fonts.heading} ${fonts.mono}`
    expect(all).not.toContain('Inter')
    expect(all).not.toContain('JetBrains')
  })
})
