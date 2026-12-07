/**
 * Which of the panel's sections the user folded away.
 *
 * Device-local, like the Jira view mode and list columns, rather than synced
 * through the app store: whether a person wants Skills folded is a habit of this
 * machine, not a property of the project. Only the collapsed keys are stored, so
 * a section added later opens by default instead of inheriting an old "closed".
 */

export const HARNESS_SECTION_KEYS = ['plugins', 'skills', 'mcp'] as const

export type HarnessSectionKey = (typeof HARNESS_SECTION_KEYS)[number]

export type HarnessSectionOpenState = Record<HarnessSectionKey, boolean>

const STORAGE_KEY = 'orca.harness.collapsed-sections.v1'

export function resolveHarnessSectionState(raw: unknown): HarnessSectionOpenState {
  const collapsed = new Set<unknown>(Array.isArray(raw) ? raw : [])
  return {
    plugins: !collapsed.has('plugins'),
    skills: !collapsed.has('skills'),
    mcp: !collapsed.has('mcp')
  }
}

export function loadHarnessSectionState(): HarnessSectionOpenState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return resolveHarnessSectionState(raw ? JSON.parse(raw) : undefined)
  } catch {
    return resolveHarnessSectionState(undefined)
  }
}

export function saveHarnessSectionState(state: HarnessSectionOpenState): void {
  try {
    const collapsed = HARNESS_SECTION_KEYS.filter((key) => !state[key])
    if (collapsed.length === 0) {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(collapsed))
    }
  } catch {
    // The live panel stays usable when browser storage is unavailable or full.
  }
}
