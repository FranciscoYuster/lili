import { net } from 'electron'
import { compareVersions, isValidVersion } from '../releases/updater-fallback'

export type NudgeConfig = {
  id: string
  minVersion?: string
  maxVersion?: string
}

// The fork has no nudge feed: upstream's campaigns must never prompt a 信心 user.
// Keep the parser and range logic so upstream merges stay clean; point this at a
// fork-owned JSON document to re-enable nudges.
const NUDGE_URL: string | null = null

export function parseNudgeConfig(json: unknown): NudgeConfig | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return null
  }

  const { id, minVersion, maxVersion } = json as Record<string, unknown>
  if (typeof id !== 'string' || !id.trim()) {
    return null
  }

  if (minVersion === undefined && maxVersion === undefined) {
    return null
  }

  if (minVersion !== undefined && typeof minVersion !== 'string') {
    return null
  }
  if (maxVersion !== undefined && typeof maxVersion !== 'string') {
    return null
  }
  if (minVersion !== undefined && !isValidVersion(minVersion)) {
    return null
  }
  if (maxVersion !== undefined && !isValidVersion(maxVersion)) {
    return null
  }
  if (
    minVersion !== undefined &&
    maxVersion !== undefined &&
    compareVersions(minVersion, maxVersion) > 0
  ) {
    return null
  }

  return {
    id: id.trim(),
    minVersion,
    maxVersion
  }
}

export async function fetchNudge(): Promise<NudgeConfig | null> {
  if (!NUDGE_URL) {
    return null
  }
  try {
    const res = await net.fetch(NUDGE_URL, {
      signal: AbortSignal.timeout(5000)
    })
    if (!res.ok) {
      return null
    }
    return parseNudgeConfig(await res.json())
  } catch {
    return null
  }
}

export function versionMatchesRange(
  appVersion: string,
  range: { minVersion?: string; maxVersion?: string }
): boolean {
  if (range.minVersion !== undefined && compareVersions(appVersion, range.minVersion) < 0) {
    return false
  }
  if (range.maxVersion !== undefined && compareVersions(appVersion, range.maxVersion) > 0) {
    return false
  }
  return true
}

export function shouldApplyNudge(args: {
  nudge: NudgeConfig
  appVersion: string
  pendingUpdateNudgeId: string | null
  dismissedUpdateNudgeId: string | null
}): boolean {
  const { nudge, appVersion, pendingUpdateNudgeId, dismissedUpdateNudgeId } = args

  if (nudge.id === pendingUpdateNudgeId || nudge.id === dismissedUpdateNudgeId) {
    return false
  }

  return versionMatchesRange(appVersion, nudge)
}
