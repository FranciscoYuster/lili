/**
 * Landing the generator on one section when the panel's `+` opened it.
 *
 * Only sections the form actually has are listed. There is deliberately no
 * 'skills' entry: the generator scaffolds the skills folder but asks nothing
 * about skills, so there is nothing to land on.
 */

export type HarnessGeneratorSection = 'mcp' | 'plugins'

const FIRST_CONTROL =
  'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])'

/** True when there was a section to land on, so the caller knows to skip Radix's own focus. */
export function focusGeneratorSection(container: HTMLElement | null): boolean {
  if (!container) {
    return false
  }
  container.scrollIntoView({ block: 'start' })
  // preventScroll: the line above already positioned it; focus must not re-scroll to the field's edge.
  container.querySelector<HTMLElement>(FIRST_CONTROL)?.focus({ preventScroll: true })
  return true
}
