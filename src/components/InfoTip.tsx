/**
 * Inline Micro-Glossary Tooltip (`?`) that opens a viewport-clamped plain-English card
 * with quick analogy and deep-link straight into the matching `Guide` lesson.
 */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, HelpCircle, X } from 'lucide-react'
import { findGlossaryEntry, GLOSSARY_CATEGORY_META } from '../data/glossary'
import { useWatchStore } from '../store/watchStore'
import { renderInlineCode } from '../utils/inlineCode'

export function InfoTip({
  termId,
  label,
  showInlineTerm = false,
  className = '',
}: {
  termId: string
  label?: string
  showInlineTerm?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  })
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const openGuideLesson = useWatchStore((s) => s.openGuideLesson)
  const theme = useWatchStore((s) => s.theme)

  const entry = findGlossaryEntry(termId)
  const catMeta = GLOSSARY_CATEGORY_META[entry.category]

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || typeof window === 'undefined') return
    const rect = triggerRef.current.getBoundingClientRect()
    const popW = Math.min(268, window.innerWidth - 20)
    const estH = 175
    let left = rect.left + rect.width / 2 - popW / 2
    left = Math.max(10, Math.min(window.innerWidth - popW - 10, left))

    let top = rect.bottom + 8
    if (top + estH > window.innerHeight - 12 && rect.top - estH - 8 > 10) {
      top = rect.top - estH - 8
    }
    setCoords({ top, left })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (ev: PointerEvent) => {
      const target = ev.target as Node | null
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return
      }
      setOpen(false)
    }
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const popoverNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            data-theme={theme}
            role="dialog"
            aria-label={`Glossary: ${entry.term}`}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: 'min(268px, calc(100vw - 20px))',
            }}
            className="wl-pop-in fixed z-[100] rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-3 text-xs shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className="inline-block rounded px-1.5 py-0.2 font-mono text-[9px] font-semibold uppercase tracking-wider"
                  style={{
                    backgroundColor: `${catMeta.colorHex}20`,
                    color: catMeta.colorHex,
                  }}
                >
                  {catMeta.label}
                </span>
                <h4 className="mt-1 font-bold text-[var(--wl-text)] leading-tight">
                  {entry.term}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close tooltip"
                className="rounded p-0.5 text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-text)]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>

            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--wl-text)]">
              {renderInlineCode(entry.shortDef)}
            </p>

            {entry.typicalRange && (
              <p className="mt-1 font-mono text-[10px] text-[var(--wl-accent-tech)]">
                Range: {renderInlineCode(entry.typicalRange)}
              </p>
            )}

            {entry.analogy && (
              <p className="mt-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-1.5 text-[10.5px] leading-snug text-[var(--wl-text-muted)]">
                <strong className="text-[var(--wl-accent-text)]">Analogy:</strong>{' '}
                {renderInlineCode(entry.analogy)}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setOpen(false)
                openGuideLesson(entry.relatedLessonId)
              }}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--wl-accent-tech)] hover:underline"
            >
              <span>Read lesson</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>,
          document.body,
        )
      : null

  return (
    <span className={`inline-flex items-center align-middle ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={(ev) => {
          ev.stopPropagation()
          setOpen((v) => !v)
        }}
        title={`${entry.term}: ${entry.shortDef}`}
        aria-label={`Explain ${entry.term}`}
        className={`inline-flex items-center gap-1 transition ${
          showInlineTerm
            ? 'border-b border-dotted border-[var(--wl-accent-tech)] text-[var(--wl-text)] hover:text-[var(--wl-accent-tech)]'
            : 'rounded-full p-0.5 text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-accent-tech)]'
        }`}
      >
        {showInlineTerm && <span>{label ?? entry.term}</span>}
        <HelpCircle className="h-3 w-3 shrink-0" />
      </button>
      {popoverNode}
    </span>
  )
}
