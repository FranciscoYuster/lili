import { describe, expect, it } from 'vitest'
import { buildHarnessPluginRows, countPluginSkills, mergeSettingsPlugins } from './harness-plugins'

type SkillFixture = {
  sourceKind: string
  sourceLabel: string
  installed: boolean
  providers: string[]
}

const skill = (over: Partial<SkillFixture> = {}): SkillFixture => ({
  sourceKind: 'plugin',
  sourceLabel: 'task-router',
  installed: true,
  providers: ['claude'],
  ...over
})

describe('buildHarnessPluginRows', () => {
  it('groups a plugin’s skills into one row', () => {
    const rows = buildHarnessPluginRows([skill(), skill(), skill({ sourceLabel: 'harness' })])
    expect(rows.map((row) => [row.label, row.skillCount])).toEqual([
      ['task-router', 2],
      ['harness', 1]
    ])
  })

  it('ignores skills that did not come from a plugin', () => {
    expect(
      buildHarnessPluginRows([skill({ sourceKind: 'repo' }), skill({ sourceKind: 'home' })])
    ).toEqual([])
  })

  it('keeps a plugin whose skills are present but not installed', () => {
    const rows = buildHarnessPluginRows([skill({ installed: false })])
    expect(rows[0]?.anyInstalled).toBe(false)
  })

  it('marks installed when any one of its skills is', () => {
    const rows = buildHarnessPluginRows([skill({ installed: false }), skill()])
    expect(rows[0]?.anyInstalled).toBe(true)
  })

  it('unions the agents a plugin reaches, without repeating one', () => {
    const rows = buildHarnessPluginRows([
      skill({ providers: ['claude'] }),
      skill({ providers: ['claude', 'codex'] })
    ])
    expect(rows[0]?.providers).toEqual(['claude', 'codex'])
  })

  it('drops a blank label rather than grouping under an empty name', () => {
    expect(buildHarnessPluginRows([skill({ sourceLabel: '   ' })])).toEqual([])
  })

  it('returns nothing for an empty or absent list', () => {
    expect(buildHarnessPluginRows([])).toEqual([])
    expect(buildHarnessPluginRows(null)).toEqual([])
  })
})

describe('countPluginSkills', () => {
  it('totals the skills across plugins', () => {
    expect(
      countPluginSkills(buildHarnessPluginRows([skill(), skill({ sourceLabel: 'harness' })]))
    ).toBe(2)
  })
})

describe('mergeSettingsPlugins', () => {
  const cached = (over: Partial<SkillFixture & { rootPath: string }> = {}) => ({
    ...skill(over),
    rootPath: '/home/u/.claude/plugins/cache/koder/task-router/1.0.0/skills'
  })

  it('lists a plugin that settings enable but discovery never saw', () => {
    const rows = mergeSettingsPlugins([], [], ['mcp-only@koder'])
    expect(rows).toEqual([
      {
        label: 'mcp-only@koder',
        skillCount: 0,
        anyInstalled: false,
        providers: [],
        reference: 'mcp-only@koder',
        settingsOnly: true
      }
    ])
  })

  it('does not duplicate a plugin both sources know', () => {
    const skills = [cached()]
    const rows = mergeSettingsPlugins(buildHarnessPluginRows(skills), skills, ['task-router@koder'])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ reference: 'task-router@koder', skillCount: 1 })
    expect(rows[0]?.settingsOnly).toBeUndefined()
  })

  it('leaves discovery untouched when settings enable nothing', () => {
    const skills = [cached()]
    const base = buildHarnessPluginRows(skills)
    expect(mergeSettingsPlugins(base, skills, []).map((row) => row.label)).toEqual(['task-router'])
  })

  it('collapses a reference repeated in settings and keeps settings-only rows last', () => {
    const skills = [cached()]
    const rows = mergeSettingsPlugins(buildHarnessPluginRows(skills), skills, [
      'b@koder',
      'a@koder',
      'b@koder'
    ])
    expect(rows.map((row) => row.label)).toEqual(['task-router', 'a@koder', 'b@koder'])
  })
})
