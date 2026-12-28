/**
 * Syncs `--wl-slider-pct` on `<input type="range">` controls so custom CSS
 * slider tracks show live brass progress across all tabs and themes without
 * changing individual React slider props.
 */
function updateRangeElement(el: HTMLInputElement) {
  const min = el.min !== '' ? Number(el.min) : 0
  const max = el.max !== '' ? Number(el.max) : 100
  const val = Number(el.value)
  const span = max - min
  const pct =
    span > 0 && Number.isFinite(val)
      ? Math.max(0, Math.min(100, ((val - min) / span) * 100))
      : 0
  const formatted = `${pct.toFixed(2)}%`
  if (el.style.getPropertyValue('--wl-slider-pct') !== formatted) {
    el.style.setProperty('--wl-slider-pct', formatted)
  }
}

export function syncAllRangeSliders() {
  const inputs = document.querySelectorAll<HTMLInputElement>('input[type="range"]')
  inputs.forEach(updateRangeElement)
}

export function initRangeSliderSync(): () => void {
  let rafId = 0

  const scheduleSync = () => {
    if (rafId) return
    rafId = window.requestAnimationFrame(() => {
      rafId = 0
      syncAllRangeSliders()
    })
  }

  const handleInput = (ev: Event) => {
    const target = ev.target
    if (target instanceof HTMLInputElement && target.type === 'range') {
      updateRangeElement(target)
    }
  }

  document.addEventListener('input', handleInput, true)
  document.addEventListener('change', scheduleSync, true)
  document.addEventListener('click', scheduleSync, true)

  const observer = new MutationObserver(scheduleSync)
  const root = document.getElementById('root') ?? document.body
  if (root) {
    observer.observe(root, { childList: true, subtree: true })
  }

  scheduleSync()

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId)
    document.removeEventListener('input', handleInput, true)
    document.removeEventListener('change', scheduleSync, true)
    document.removeEventListener('click', scheduleSync, true)
    observer.disconnect()
  }
}
