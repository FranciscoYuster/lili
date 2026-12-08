import { MAIN_RELEASE_REPO } from '../../../shared/release-channel'

// URLs for the repository 信心 updates from, derived from MAIN_RELEASE_REPO.
export const RELEASE_REPO_SLUG = MAIN_RELEASE_REPO
export const RELEASE_REPO_URL = `https://github.com/${RELEASE_REPO_SLUG}`

export const RELEASE_LATEST_DOWNLOAD_URL = `${RELEASE_REPO_URL}/releases/latest/download`
export const RELEASE_DOWNLOAD_BASE_URL = `${RELEASE_REPO_URL}/releases/download`
export const RELEASE_LATEST_URL = `${RELEASE_REPO_URL}/releases/latest`
export const RELEASES_ATOM_URL = `${RELEASE_REPO_URL}/releases.atom`
export const RELEASES_PAGE_URL = `${RELEASE_REPO_URL}/releases`

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
