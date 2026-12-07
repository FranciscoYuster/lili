import { describe, expect, it } from 'vitest'
import { resolveHarnessSectionState } from './harness-section-state'

describe('resolveHarnessSectionState', () => {
  it('opens every section when nothing is stored', () => {
    expect(resolveHarnessSectionState(undefined)).toEqual({
      plugins: true,
      skills: true,
      mcp: true
    })
  })

  it('closes only the sections stored as collapsed', () => {
    expect(resolveHarnessSectionState(['skills'])).toEqual({
      plugins: true,
      skills: false,
      mcp: true
    })
  })

  it('ignores a stored value that is not a list, and keys it does not know', () => {
    expect(resolveHarnessSectionState('skills')).toEqual({
      plugins: true,
      skills: true,
      mcp: true
    })
    expect(resolveHarnessSectionState(['nope'])).toEqual({
      plugins: true,
      skills: true,
      mcp: true
    })
  })
})
