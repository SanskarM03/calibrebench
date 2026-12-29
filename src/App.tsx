/**
 * CalibreBench — Unified application shell with header tabs and Dark/Light workbench theme.
 */

import { useEffect } from 'react'
import { Activity, BookOpen, Compass, Moon, Palette, Sun, Wrench } from 'lucide-react'
import { BuildWorkspace } from './components/BuildWorkspace'
import { CustomStudio } from './components/CustomStudio'
import { MovementLab } from './components/MovementLab'
import { TestSuite } from './components/TestSuite'
import { WatchGuide } from './components/WatchGuide'
import { findCaliber } from './data/calibers'
import { useWatchStore, type CalibreBenchMode } from './store/watchStore'
import { initRangeSliderSync } from './utils/sliderSync'

const NAV_TABS: Array<{
  id: CalibreBenchMode
  label: string
  badge?: string
  icon: typeof BookOpen
}> = [
  { id: 'guide', label: 'Guide', icon: BookOpen },
  { id: 'learn', label: 'Learn', icon: Compass },
  { id: 'build', label: 'Build', icon: Wrench },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'test', label: 'Test', icon: Activity },
]

export function App() {
  const activeTab = useWatchStore((s) => s.activeTab)
  const buildSubMode = useWatchStore((s) => s.buildSubMode)
  const activeNodeGraphTitle = useWatchStore((s) => s.activeNodeGraphTitle)
  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const theme = useWatchStore((s) => s.theme)
  const setActiveTab = useWatchStore((s) => s.setActiveTab)
  const openGuideSection = useWatchStore((s) => s.openGuideSection)
  const toggleTheme = useWatchStore((s) => s.toggleTheme)
  const activeCal = findCaliber(activeCaliberId)
  const headerContextLabel =
    activeTab === 'build' && buildSubMode === 'node_builder'
      ? `Node Builder · ${activeNodeGraphTitle || 'Custom Blueprint'}`
      : activeCal.shortName

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => initRangeSliderSync(), [])

  return (
    <div
      data-theme={theme}
      className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--wl-bg)] text-[var(--wl-text)] transition-colors duration-200"
    >
      {/* Top Studio Header */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 sm:px-5">
        <div className="wl-brand-trigger flex items-center gap-2.5 select-none">
          {theme === 'dark' ? (
            <div className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[6px] border border-[#C8A96A]/45 bg-[#121417] shadow-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 64 64"
                fill="none"
                className="wl-brand-emblem h-[22px] w-[22px]"
                aria-hidden="true"
              >
                <circle cx="32" cy="32" r="20" stroke="#C8A96A" strokeWidth="3.4" />
                <circle cx="32" cy="12" r="2.2" fill="#E2BE72" />
                <circle cx="32" cy="52" r="2.2" fill="#E2BE72" />
                <circle cx="12" cy="32" r="2.2" fill="#E2BE72" />
                <circle cx="52" cy="32" r="2.2" fill="#E2BE72" />
                <line x1="32" y1="13" x2="32" y2="27" stroke="#C8A96A" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="15.5" y1="41.5" x2="27.5" y2="34.5" stroke="#C8A96A" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="48.5" y1="41.5" x2="36.5" y2="34.5" stroke="#C8A96A" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="32" cy="32" r="10.5" stroke="#7CC4FA" strokeWidth="1.6" strokeDasharray="14 6" strokeLinecap="round" />
                <circle cx="32" cy="32" r="5" fill="#DA8C9C" />
                <circle cx="32" cy="32" r="2.2" fill="#9F1239" />
                <circle cx="30.6" cy="30.4" r="1" fill="#FFE4E6" fillOpacity="0.85" />
              </svg>
            </div>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 64 64"
              fill="none"
              className="wl-brand-emblem h-[26px] w-[26px] shrink-0"
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="20" stroke="#9A7B3E" strokeWidth="3.4" />
              <circle cx="32" cy="12" r="2.4" fill="#9A7B3E" />
              <circle cx="32" cy="52" r="2.4" fill="#9A7B3E" />
              <circle cx="12" cy="32" r="2.4" fill="#9A7B3E" />
              <circle cx="52" cy="32" r="2.4" fill="#9A7B3E" />
              <line x1="32" y1="13" x2="32" y2="27" stroke="#9A7B3E" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="15.5" y1="41.5" x2="27.5" y2="34.5" stroke="#9A7B3E" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="48.5" y1="41.5" x2="36.5" y2="34.5" stroke="#9A7B3E" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="32" cy="32" r="10.5" stroke="#2563EB" strokeWidth="1.6" strokeDasharray="14 6" strokeLinecap="round" />
              <circle cx="32" cy="32" r="5" fill="#DA8C9C" />
              <circle cx="32" cy="32" r="2.2" fill="#9F1239" />
              <circle cx="30.6" cy="30.4" r="1" fill="#FFE4E6" fillOpacity="0.85" />
            </svg>
          )}
          <div className="flex items-baseline gap-2.5">
            <span className="wl-brand-wordmark text-[19px] text-[var(--wl-text)]">
              CalibreBench
            </span>
            <span className="hidden md:inline text-[11px] font-medium text-[var(--wl-text-muted)]">
              {headerContextLabel} · Haute Horlogerie Simulator
            </span>
          </div>
        </div>

        {/* 5-Mode Navigation Tabs */}
        <nav aria-label="CalibreBench modes" className="flex max-w-full items-center gap-1 overflow-x-auto">
          {NAV_TABS.map(({ id, label, badge, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--wl-accent)]/15 text-[var(--wl-accent)] ring-1 ring-[var(--wl-accent)]/50'
                    : 'text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {badge && (
                  <span className="hidden sm:inline rounded bg-[var(--wl-surface-alt)] px-1 py-0.2 font-mono text-[9px] text-[var(--wl-text-muted)]">
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Dark / Light Workbench Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Dark and Light workbench theme"
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1 text-xs font-medium text-[var(--wl-text)] transition hover:border-[var(--wl-accent)]"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[var(--wl-accent)]" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[var(--wl-accent-tech)]" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </header>

      {/* Active Workspace View */}
      <main className="min-h-0 flex-1 overflow-hidden">
        <div key={activeTab} className="wl-view-enter h-full w-full">
          {activeTab === 'guide' && <WatchGuide />}
          {activeTab === 'learn' && <MovementLab />}
          {activeTab === 'build' && <BuildWorkspace />}
          {activeTab === 'design' && <CustomStudio />}
          {activeTab === 'test' && <TestSuite />}
        </div>
      </main>

      {/* Subtle Commercial Disclaimer Footer */}
      <footer className="shrink-0 border-t border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-1 text-center text-[10px] text-[var(--wl-text-muted)]">
        <span>
          CalibreBench — Independent interactive horology simulation. All movements, ratios, dimensions, and performance curves are original representative models for educational and design exploration.
        </span>{' '}
        <button
          type="button"
          onClick={() => openGuideSection('model_scope')}
          className="ml-1 font-medium text-[var(--wl-accent-tech)] underline decoration-dotted hover:brightness-110"
        >
          Model Scope
        </button>
      </footer>
    </div>
  )
}

export default App
