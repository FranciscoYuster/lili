import { beforeEach, describe, expect, it, vi } from 'vitest'

const { netFetchMock } = vi.hoisted(() => ({
  netFetchMock: vi.fn()
}))

vi.mock('electron', () => ({
  net: { fetch: netFetchMock }
}))

import { fetchNudge, parseNudgeConfig, versionMatchesRange } from './nudge-campaign'

describe('updater-nudge', () => {
  beforeEach(() => {
    netFetchMock.mockReset()
  })

  describe('parseNudgeConfig', () => {
    it('returns null for a null response', () => {
      expect(parseNudgeConfig(null)).toBeNull()
    })

    it('returns null when id is missing', () => {
      expect(parseNudgeConfig({ minVersion: '1.0.0' })).toBeNull()
    })

    it('returns null when neither version endpoint is present', () => {
      expect(parseNudgeConfig({ id: 'campaign-1' })).toBeNull()
    })

    it('returns null when minVersion is invalid', () => {
      expect(parseNudgeConfig({ id: 'campaign-1', minVersion: 'not-a-version' })).toBeNull()
    })

    it('returns null when the configured range is inverted', () => {
      expect(
        parseNudgeConfig({
          id: 'campaign-1',
          minVersion: '1.2.0',
          maxVersion: '1.1.0'
        })
      ).toBeNull()
    })

    it('accepts a well-formed campaign', () => {
      expect(parseNudgeConfig({ id: ' campaign-1 ', minVersion: '1.0.0' })).toEqual({
        id: 'campaign-1',
        minVersion: '1.0.0',
        maxVersion: undefined
      })
    })
  })

  describe('fetchNudge', () => {
    it('never contacts a remote feed in the fork', async () => {
      await expect(fetchNudge()).resolves.toBeNull()
      expect(netFetchMock).not.toHaveBeenCalled()
    })
  })

  describe('versionMatchesRange', () => {
    it('bounded range match', () => {
      expect(versionMatchesRange('1.1.5', { minVersion: '1.1.0', maxVersion: '1.1.19' })).toBe(true)
      expect(versionMatchesRange('1.1.0', { minVersion: '1.1.0', maxVersion: '1.1.19' })).toBe(true)
      expect(versionMatchesRange('1.1.19', { minVersion: '1.1.0', maxVersion: '1.1.19' })).toBe(
        true
      )
      expect(versionMatchesRange('1.0.9', { minVersion: '1.1.0', maxVersion: '1.1.19' })).toBe(
        false
      )
      expect(versionMatchesRange('1.2.0', { minVersion: '1.1.0', maxVersion: '1.1.19' })).toBe(
        false
      )
    })
  })
})
