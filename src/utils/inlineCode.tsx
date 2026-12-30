import type { ReactNode } from 'react'

/**
 * Safely renders inline markdown backtick tokens (`token`) as crisp styled <code> pills
 * without rendering literal backtick characters in JSX prose.
 */
export function renderInlineCode(text: string): ReactNode {
  if (!text.includes('`')) return text
  const segments = text.split(/(`[^`]+`)/g)
  return segments.map((seg, idx) => {
    if (seg.length >= 2 && seg.startsWith('`') && seg.endsWith('`')) {
      return (
        <code
          key={idx}
          className="mx-0.5 inline-block rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-1 py-0.2 font-mono text-[0.9em] text-[var(--wl-accent-tech)] normal-case"
        >
          {seg.slice(1, -1)}
        </code>
      )
    }
    return seg
  })
}
