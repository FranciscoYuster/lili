/**
 * The three kinds of row the Harness panel lists, kept out of the panel so that
 * file stays about loading and layout.
 */

import { Puzzle, Server, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/utils'
import type { McpServerSummary } from '../../../../shared/mcp-config'
import { shortHash, type HarnessSkillRow, type HarnessSkillStatus } from './harness-lock'
import type { HarnessPluginRow } from './harness-plugins'

export type McpRow = McpServerSummary & { configLabel: string }

const STATUS_ICON: Record<HarnessSkillStatus, typeof ShieldCheck> = {
  locked: ShieldCheck,
  unlocked: ShieldAlert,
  missing: ShieldX
}

const STATUS_CLASS: Record<HarnessSkillStatus, string> = {
  locked: 'text-emerald-500',
  unlocked: 'text-amber-500',
  missing: 'text-rose-500'
}

export function PluginRowItem({ plugin }: { plugin: HarnessPluginRow }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex items-start gap-2 px-3 py-1.5">
      <Puzzle
        className={cn(
          'mt-0.5 size-3.5 shrink-0',
          plugin.settingsOnly
            ? 'text-amber-500'
            : plugin.anyInstalled
              ? 'text-emerald-500'
              : 'text-muted-foreground'
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-foreground">{plugin.label}</p>
        <p className="truncate font-mono text-[10px] text-muted-foreground">
          {plugin.settingsOnly ? (
            // Why not "0 skills · sin instalar": that reads as a plugin discovery saw and
            // found empty, when in truth only the project's settings file knows it exists.
            t(
              'koder.harness.pluginSettingsOnly',
              'habilitado en settings.json · sin skills descubiertas'
            )
          ) : (
            <>
              {`${plugin.skillCount} skills`}
              {plugin.providers.length > 0 ? ` · ${plugin.providers.join(', ')}` : ''}
              {plugin.anyInstalled
                ? ''
                : ` · ${t('koder.harness.pluginNotInstalled', 'sin instalar')}`}
            </>
          )}
        </p>
      </div>
    </div>
  )
}

export function SkillRowItem({ row }: { row: HarnessSkillRow }): React.JSX.Element {
  const t = useTranslate()
  const Icon = STATUS_ICON[row.status]
  const hash = shortHash(row.hash)
  return (
    <div className="flex items-start gap-2 px-3 py-1.5">
      <Icon className={cn('mt-0.5 size-3.5 shrink-0', STATUS_CLASS[row.status])} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-foreground">{row.name}</p>
        <p className="truncate font-mono text-[10px] text-muted-foreground">
          {row.origin ?? '—'}
          {hash ? ` · ${hash}` : ''}
          {row.status === 'missing'
            ? ` · ${t('koder.harness.absent', 'en lock, no instalada')}`
            : row.status === 'unlocked'
              ? ` · ${t('koder.harness.unpinned', 'sin lock')}`
              : ''}
        </p>
      </div>
    </div>
  )
}

export function McpRowItem({ server }: { server: McpRow }): React.JSX.Element {
  return (
    <div className="flex items-start gap-2 px-3 py-1.5">
      <Server
        className={cn(
          'mt-0.5 size-3.5 shrink-0',
          server.status === 'invalid'
            ? 'text-rose-500'
            : server.status === 'disabled'
              ? 'text-muted-foreground'
              : 'text-emerald-500'
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-foreground">{server.name}</p>
        <p className="truncate font-mono text-[10px] text-muted-foreground">
          {server.transport} · {server.url ?? server.command ?? server.configLabel}
        </p>
        {server.issue ? <p className="truncate text-[10px] text-rose-400">{server.issue}</p> : null}
      </div>
    </div>
  )
}
