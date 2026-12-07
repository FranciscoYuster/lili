/**
 * One foldable block of the Harness panel.
 *
 * The count lives in the trigger, so a folded section still answers "how many"
 * without being opened. The `+` is a sibling of the trigger rather than a child:
 * a button inside a button is invalid markup, and as a sibling its click can
 * never reach the trigger and toggle the fold.
 */

import { ChevronRight, Plus } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'

export function HarnessSection({
  label,
  count,
  open,
  onOpenChange,
  addLabel,
  onAdd,
  addDisabled,
  issue,
  children
}: {
  label: string
  count: number
  open: boolean
  onOpenChange: (open: boolean) => void
  addLabel: string
  onAdd: () => void
  /** Mirrors the wand: no runtime to read through means no generator to open. */
  addDisabled?: boolean
  /** A non-fatal problem with this section's source, shown even when the list is empty. */
  issue?: string | null
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Collapsible asChild open={open} onOpenChange={onOpenChange}>
      <section className="py-1">
        <div className="flex items-center pr-2">
          <CollapsibleTrigger className="flex min-w-0 flex-1 items-center gap-1 rounded px-3 py-1 text-left outline-none focus-visible:ring-1 focus-visible:ring-ring">
            <ChevronRight
              className={cn(
                'size-3 shrink-0 text-muted-foreground/70 transition-transform motion-reduce:transition-none',
                open && 'rotate-90'
              )}
            />
            <span className="truncate text-[10px] font-medium tracking-wide text-muted-foreground/70 uppercase">
              {label} · {count}
            </span>
          </CollapsibleTrigger>
          <button
            type="button"
            className="rounded p-1 text-muted-foreground/70 transition-colors hover:text-foreground disabled:opacity-40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
            disabled={addDisabled}
            onClick={onAdd}
            aria-label={addLabel}
          >
            <Plus className="size-3.5" />
          </button>
        </div>
        <CollapsibleContent animation="height">
          {issue ? <p className="px-3 py-1 text-[10px] text-rose-400">{issue}</p> : null}
          {count === 0 ? (
            <p className="px-3 py-1.5 text-[11px] text-muted-foreground">—</p>
          ) : (
            children
          )}
        </CollapsibleContent>
      </section>
    </Collapsible>
  )
}
