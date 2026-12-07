/**
 * Which plugins this project's agents are actually loading.
 *
 * Derived from the skill discovery the panel already runs, not from a second
 * source: a discovered skill carries `sourceKind: 'plugin'` and the label of the
 * plugin that installed it, so grouping by that label is the whole join.
 *
 * The honest limit, and the panel says it out loud: discovery finds plugins that
 * ship skills. A plugin that contributes only an MCP server, a command or a
 * panel installs nothing under a skills root and cannot appear from it. So the
 * project's own `enabledPlugins` is joined in (`mergeSettingsPlugins`): a plugin
 * the repository turns on is listed even when discovery sees nothing of it,
 * marked as such rather than passed off as one that ships skills.
 */

import { installedPluginRows } from './harness-plugin-identity'

export type HarnessPluginRow = {
  /** The plugin's label as discovery reported it; also the group key. */
  label: string
  /** Skills this plugin put in front of the agents. */
  skillCount: number
  /** False when every skill it ships is present but not installed. */
  anyInstalled: boolean
  /** Agent roots it reached, so a Codex-only plugin is visible as such. */
  providers: string[]
  /** `plugin@marketplace`, set by `mergeSettingsPlugins` when it could be recovered. */
  reference?: string
  /** True when only `enabledPlugins` names it: enabled on paper, no skills seen. */
  settingsOnly?: boolean
}

type PluginSkillLike = {
  sourceKind: string
  sourceLabel: string
  installed: boolean
  providers?: readonly string[]
}

export function buildHarnessPluginRows(
  skills: readonly PluginSkillLike[] | null | undefined
): HarnessPluginRow[] {
  const byLabel = new Map<string, HarnessPluginRow>()
  for (const skill of skills ?? []) {
    if (skill.sourceKind !== 'plugin') {
      continue
    }
    const label = skill.sourceLabel.trim()
    if (!label) {
      continue
    }
    const existing = byLabel.get(label)
    if (existing) {
      existing.skillCount += 1
      existing.anyInstalled = existing.anyInstalled || skill.installed
      for (const provider of skill.providers ?? []) {
        if (!existing.providers.includes(provider)) {
          existing.providers.push(provider)
        }
      }
      continue
    }
    byLabel.set(label, {
      label,
      skillCount: 1,
      anyInstalled: skill.installed,
      providers: [...new Set(skill.providers ?? [])]
    })
  }
  return [...byLabel.values()].sort(
    (left, right) => right.skillCount - left.skillCount || left.label.localeCompare(right.label)
  )
}

/**
 * Discovery rows plus the plugins `.claude/settings.json` enables that
 * discovery never saw. Both sources are matched on the `plugin@marketplace`
 * reference, which is the key `enabledPlugins` uses, so a plugin present in
 * both is one row, not two.
 *
 * The join is exact on purpose: a discovered plugin whose path does not run
 * through a plugin cache has no recoverable reference, and guessing one from its
 * label would hide a real settings-only plugin behind a lookalike.
 */
export function mergeSettingsPlugins(
  rows: readonly HarnessPluginRow[],
  skills: Parameters<typeof installedPluginRows>[0],
  enabled: readonly string[]
): HarnessPluginRow[] {
  const installed = installedPluginRows(skills)
  const seen = new Set(installed.map((row) => row.reference))
  const referenceByLabel = new Map<string, string>()
  for (const row of installed) {
    // First wins: two marketplaces can share a label, and `rows` holds one per label.
    if (!referenceByLabel.has(row.label)) {
      referenceByLabel.set(row.label, row.reference)
    }
  }
  const discovered = rows.map((row) => {
    const reference = referenceByLabel.get(row.label)
    return reference ? { ...row, reference } : row
  })
  const settingsOnly = [...new Set(enabled)]
    .filter((reference) => !seen.has(reference))
    .sort((left, right) => left.localeCompare(right))
    .map((reference): HarnessPluginRow => ({
      label: reference,
      skillCount: 0,
      anyInstalled: false,
      providers: [],
      reference,
      settingsOnly: true
    }))
  return [...discovered, ...settingsOnly]
}

export function countPluginSkills(rows: readonly HarnessPluginRow[]): number {
  return rows.reduce((total, row) => total + row.skillCount, 0)
}
