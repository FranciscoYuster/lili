/**
 * Harness: what this project actually hands its agents.
 *
 * Skills, MCP servers and the lockfile already exist in a project as four
 * separate files in three directories. Nobody — including the person who wrote
 * them — can open a workspace and say in one look which skills are loaded,
 * which MCP servers are declared, and whether any of it is pinned. This panel
 * is that look.
 *
 * Deliberately not in the status bar: these values change with the project, not
 * with the second, and a bar that re-renders counters while you work is noise.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw, Wand2 } from 'lucide-react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/utils'
import { extractIpcErrorMessage } from '@/lib/ipc-error'
import { useActiveSkillDiscoveryRuntimeTarget } from '@/hooks/use-active-skill-discovery-runtime-target'
import { discoverSkillsForRuntimeTarget } from '@/runtime/skills/configuration/runtime-skills-client'
import { loadMcpConfigInspections } from '@/runtime/mcp/configuration/mcp-config-inspection'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import type { DiscoveredSkill } from '../../../../shared/skills'
import {
  buildHarnessSkillRows,
  countGlobalSkills,
  countLockedSkills,
  parseSkillsLock,
  projectSkillRows,
  SKILLS_LOCK_FILENAME,
  type HarnessSkillRow
} from './harness-lock'
import {
  buildHarnessPluginRows,
  mergeSettingsPlugins,
  type HarnessPluginRow
} from './harness-plugins'
import { PROJECT_SETTINGS_FILE, readProjectPlugins } from './harness-project-plugins'
import { readHarnessFile } from './harness-generate'
import { HarnessGeneratorDialog } from './HarnessGeneratorDialog'
import type { HarnessGeneratorSection } from './harness-generator-focus'
import { HarnessSection } from './HarnessSection'
import { McpRowItem, PluginRowItem, SkillRowItem, type McpRow } from './harness-panel-rows'
import {
  loadHarnessSectionState,
  saveHarnessSectionState,
  type HarnessSectionKey
} from './harness-section-state'
import { basename } from '@/lib/path'

type HarnessData = {
  /** Plugins that put skills in front of this project's agents, plus any the settings file enables. */
  plugins: HarnessPluginRow[]
  /** Why `.claude/settings.json` could not be read, when it exists but is not usable JSON. */
  pluginsIssue: string | null
  /** Every installed skill, project and global; the panel splits them for display. */
  skills: HarnessSkillRow[]
  /** The raw discovery, kept so the generator can name plugins without re-reading. */
  discovered: DiscoveredSkill[]
  mcp: McpRow[]
  hasLock: boolean
}

const EMPTY_DATA: HarnessData = {
  plugins: [],
  pluginsIssue: null,
  skills: [],
  discovered: [],
  mcp: [],
  hasLock: false
}

export default function HarnessPanel(): React.JSX.Element {
  const t = useTranslate()
  const runtimeTarget = useActiveSkillDiscoveryRuntimeTarget()
  const activeWorktreeId = useAppStore((state) => state.activeWorktreeId)
  const activeWorktree = useAppStore((state) =>
    state.activeWorktreeId ? (state.getKnownWorktreeById(state.activeWorktreeId) ?? null) : null
  )
  const worktreePath = activeWorktree?.path ?? null

  const [data, setData] = useState<HarnessData>(EMPTY_DATA)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [generatorOpen, setGeneratorOpen] = useState(false)
  // Null for the wand: it opens the generator at the top, as it always did.
  const [generatorSection, setGeneratorSection] = useState<HarnessGeneratorSection | null>(null)
  // Kept here, not in the app store: it is a per-device habit with one reader.
  const [openSections, setOpenSections] = useState(loadHarnessSectionState)
  const requestRef = useRef(0)

  const fileContext = useMemo((): RuntimeFileOperationArgs | null => {
    if (!runtimeTarget || !worktreePath) {
      return null
    }
    return { target: runtimeTarget, worktreeId: activeWorktreeId, worktreePath }
  }, [activeWorktreeId, runtimeTarget, worktreePath])

  const load = useCallback(
    async (refresh: boolean) => {
      if (!runtimeTarget || !worktreePath || !fileContext) {
        setData(EMPTY_DATA)
        return
      }
      const generation = ++requestRef.current
      setLoading(true)
      setError(null)
      try {
        // Each source fails on its own terms; one unreadable file must not blank the panel.
        const readTarget = { target: runtimeTarget, worktreeId: activeWorktreeId }
        const [discovery, inspections, lockText, settingsText] = await Promise.all([
          discoverSkillsForRuntimeTarget(runtimeTarget, {
            cwd: worktreePath,
            worktreeId: activeWorktreeId,
            ...(refresh ? { refresh: true } : {})
          }).catch(() => null),
          loadMcpConfigInspections(worktreePath, fileContext).catch(() => []),
          readHarnessFile(readTarget, worktreePath, SKILLS_LOCK_FILENAME),
          readHarnessFile(readTarget, worktreePath, PROJECT_SETTINGS_FILE)
        ])
        if (generation !== requestRef.current) {
          return
        }
        const lock = parseSkillsLock(lockText)
        const projectPlugins = readProjectPlugins(settingsText)
        const found = discovery?.skills ?? []
        setData({
          plugins: mergeSettingsPlugins(
            buildHarnessPluginRows(found),
            found,
            projectPlugins.enabled
          ),
          // Non-fatal: the discovered plugins still show, the line says what is missing.
          pluginsIssue: projectPlugins.readable
            ? null
            : t(
                'koder.harness.settingsUnreadable',
                'No se pudo leer .claude/settings.json: solo se listan los plugins con skills descubiertas.'
              ),
          skills: buildHarnessSkillRows(found, lock, worktreePath),
          discovered: found,
          mcp: inspections
            .filter((inspection) => inspection.exists)
            .flatMap((inspection) =>
              inspection.servers.map((server) => ({
                ...server,
                configLabel: inspection.candidate.relativePath
              }))
            ),
          hasLock: lock !== null
        })
        if (!discovery) {
          setError(t('koder.harness.skillsUnavailable', 'No se pudieron leer las skills.'))
        }
      } catch (caught) {
        if (generation === requestRef.current) {
          setError(extractIpcErrorMessage(caught, 'No se pudo leer el harness.'))
        }
      } finally {
        if (generation === requestRef.current) {
          setLoading(false)
        }
      }
    },
    [activeWorktreeId, fileContext, runtimeTarget, t, worktreePath]
  )

  useEffect(() => {
    void load(false)
  }, [load])

  const projectSkills = useMemo(() => projectSkillRows(data.skills), [data.skills])
  const globalSkillCount = useMemo(() => countGlobalSkills(data.skills), [data.skills])
  const lockedCount = useMemo(() => countLockedSkills(projectSkills), [projectSkills])

  const setSectionOpen = (key: HarnessSectionKey, open: boolean): void => {
    const next = { ...openSections, [key]: open }
    setOpenSections(next)
    saveHarnessSectionState(next)
  }

  // Every `+` goes through the generator's read, plan, confirm, write flow; none
  // writes a file itself, because a stray write into an existing AGENTS.md or
  // .mcp.json is exactly what that flow exists to prevent.
  const openGenerator = (section: HarnessGeneratorSection | 'skills' | null): void => {
    // The generator has no skills section (it scaffolds the folder, asks nothing
    // about skills), so the Skills `+` opens it with no target.
    setGeneratorSection(section === 'skills' ? null : section)
    setGeneratorOpen(true)
  }

  if (!worktreePath) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {t('koder.harness.noWorkspace', 'Selecciona un espacio de trabajo para ver su harness.')}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border/60 px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-foreground">
            {t('koder.harness.title', 'Harness')}
          </p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {t(
              'koder.harness.counts',
              'Skills {skills} · MCP {mcp} · Plugins {plugins} · Lock {lock}'
            )
              .replace('{plugins}', String(data.plugins.length))
              .replace('{skills}', String(projectSkills.length))
              .replace('{mcp}', String(data.mcp.length))
              // Why always a fraction: "—" reads as "no data", but zero pinned out of
              // twenty-six is the most actionable number this panel can show.
              .replace('{lock}', `${lockedCount}/${projectSkills.length}`)}
          </p>
        </div>
        {/* Creating the harness belongs next to reading it: the panel that says
            a project has no skills-lock is where you decide to give it one. */}
        <button
          type="button"
          className="rounded p-1 text-muted-foreground/70 transition-colors hover:text-foreground disabled:opacity-40"
          disabled={!fileContext}
          onClick={() => openGenerator(null)}
          aria-label={t('koder.harness.generate.open', 'Crear el harness')}
        >
          <Wand2 className="size-3.5" />
        </button>
        <button
          type="button"
          className="rounded p-1 text-muted-foreground/70 transition-colors hover:text-foreground"
          onClick={() => void load(true)}
          aria-label={t('koder.harness.refresh', 'Volver a leer')}
        >
          <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
        </button>
      </div>

      {error ? <p className="px-3 py-2 text-[11px] text-rose-400">{error}</p> : null}

      <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto">
        {/* Plugins first: they are the thing that installs skills, so reading
            them after the skills they shipped inverts cause and effect. */}
        <HarnessSection
          label={t('koder.harness.plugins', 'Plugins')}
          count={data.plugins.length}
          open={openSections.plugins}
          onOpenChange={(open) => setSectionOpen('plugins', open)}
          addLabel={t('koder.harness.addPlugin', 'Añadir un plugin')}
          onAdd={() => openGenerator('plugins')}
          addDisabled={!fileContext}
          issue={data.pluginsIssue}
        >
          {data.plugins.map((plugin) => (
            <PluginRowItem
              key={`${plugin.settingsOnly ? 'settings' : 'found'}:${plugin.label}`}
              plugin={plugin}
            />
          ))}
        </HarnessSection>

        <HarnessSection
          label={t('koder.harness.skills', 'Skills del proyecto')}
          count={projectSkills.length}
          open={openSections.skills}
          onOpenChange={(open) => setSectionOpen('skills', open)}
          addLabel={t('koder.harness.addSkill', 'Añadir una skill')}
          onAdd={() => openGenerator('skills')}
          addDisabled={!fileContext}
        >
          {projectSkills.map((row) => (
            <SkillRowItem key={row.key} row={row} />
          ))}
        </HarnessSection>

        <HarnessSection
          label={t('koder.harness.mcp', 'MCP')}
          count={data.mcp.length}
          open={openSections.mcp}
          onOpenChange={(open) => setSectionOpen('mcp', open)}
          addLabel={t('koder.harness.addMcp', 'Añadir un servidor MCP')}
          onAdd={() => openGenerator('mcp')}
          addDisabled={!fileContext}
        >
          {data.mcp.map((server) => (
            <McpRowItem key={`${server.configLabel}:${server.name}`} server={server} />
          ))}
        </HarnessSection>
      </div>

      {/* The machine's own skills reach every project, so they are a footnote here, not a list. */}
      {globalSkillCount > 0 ? (
        <p className="px-3 py-1.5 text-[11px] text-muted-foreground">
          {t('koder.harness.global', '+{count} skills globales de este equipo').replace(
            '{count}',
            String(globalSkillCount)
          )}
        </p>
      ) : null}

      {/* Why spelled out: "locked" here means declared in the lock, not re-hashed.
          And a missing lockfile has to be named, or 0/26 reads as a failed check. */}
      <p className="border-t border-border/60 px-3 py-1.5 text-[10px] text-muted-foreground/70">
        {data.hasLock
          ? t(
              'koder.harness.footnote',
              'El lock se lee declarado; el hash todavía no se recalcula.'
            )
          : t('koder.harness.noLock', 'Este proyecto no tiene skills-lock.json: nada está fijado.')}
      </p>

      {fileContext ? (
        <HarnessGeneratorDialog
          open={generatorOpen}
          onOpenChange={setGeneratorOpen}
          initialSection={generatorSection}
          context={fileContext}
          worktreePath={worktreePath}
          defaultProjectName={basename(worktreePath)}
          skills={data.discovered}
          onWritten={() => void load(true)}
        />
      ) : null}
    </div>
  )
}
