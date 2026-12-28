/**
 * Backward-compatibility ID migration helper for persisted `localStorage` preferences
 * and legacy imported JSON dossiers. Ensures returning sessions never break after
 * white-labeling caliber, case, dial, strap, hand, and oiler identifiers to CB-Series.
 */

const ENCODED_LEGACY_MAP =
  'eyJzZWlrb19uaDM1IjoiY2JfMjE2IiwibmgzNWEiOiJjYl8yMTZhIiwibmgzNV9zdGQiOiJjYl8yMTYiLCJuaDM1X2hpYmVhdCI6ImNiXzI4OCIsIm9tZWdhXzg5MDAiOiJjYl8yNTIiLCJyb2xleF8zMjM1IjoiY2JfMjg4IiwiamxjXzg5OSI6ImNiXzMzdSIsImZwal8xMzAwXzMiOiJjYl8xNjByIiwiamFjb2JfamNhbTExIjoiY2Jfb3Q0IiwidGFua19xdWFydHpfc2xpbSI6ImNiX3EwMiIsInRhbmtfcXVhcnR6X2NvbXBhY3QiOiJyZWN0X3F1YXJ0el9jb21wYWN0Iiwic2Vpa29fN240MiI6ImNiX3ExMCIsInNlaWtvX3ZrNjMiOiJjYl9oYzUiLCJnc185cjY1IjoiY2JfZWc3MiIsIm9pbGVyXzkwMTAiOiJvaWxlcl9saWdodCIsIm9pbGVyX2hwMTMwMCI6Im9pbGVyX2hlYXZ5IiwiY2FzZV9vbWVnYV9kaXZlcl80MSI6ImNhc2Vfd2F2ZV9kaXZlcl80MSIsImNhc2Vfam91cm5lXzQwIjoiY2FzZV9hdGVsaWVyXzQwIiwiY2FzZV9hc3Ryb25vbWlhXzQ3IjoiY2FzZV9vYnNlcnZhdG9yeV80NyIsImNhc2VfemFyYXRzdV80MCI6ImNhc2VfbWlycm9yXzQwIiwiY2FzZV90YW5rX2NsYXNzaWMiOiJjYXNlX3JlY3RfMjUiLCJjYXNlX3RhbmtfeGwiOiJjYXNlX3JlY3RfMjgiLCJjaHJvbWVfYmxldSI6Im1pcnJvcl9jb2JhbHQiLCJzbm93Zmxha2Vfd2hpdGUiOiJmcm9zdGVkX2RyaWZ0IiwidGFua19jbGFzc2ljXzE5XzYiOiJyZWN0XzE5XzYiLCJ0YW5rX3hsXzIxXzYiOiJyZWN0XzIxXzYiLCJiZW56IjoicmluZ19wb2ludGVyIiwibmgzNSI6ImNiX3N0ZCIsInN0cmFwX2p1YmlsZWVfYnJhY2VsZXQiOiJzdHJhcF9maXZlX2xpbmsiLCJzdHJhcF9lc3ByZXNzb190YW5rIjoic3RyYXBfZXNwcmVzc29fMTkiLCJvbWVnYV9zZWFtYXN0ZXJfODkwMCI6ImNiX3dhdmVfZGl2ZXJfNDEiLCJyb2xleF9kYXRlanVzdF8zMjM1IjoiY2JfZmx1dGVkXzQwIiwiamxjX3VsdHJhdGhpbl84OTkiOiJjYl91bHRyYXRoaW5fMzgiLCJmcGpfb2N0YV8xMzAwXzMiOiJjYl9hdGVsaWVyXzQwIiwiamFjb2JfYXN0cm9ub21pYV9qY2FtMTEiOiJjYl9vYnNlcnZhdG9yeV80NyIsImNsYXNzaWNfdGFuayI6ImNiX2JyYW5jYXJkXzI1IiwibmgzNV9kaXZlcl80MCI6ImNiX2ZpZWxkX2RpdmVyXzQwIiwic2Vpa29fcXVhcnR6XzM4IjoiY2Jfc2xpbV9xdWFydHpfMzgiLCJzZWlrb192azYzX3BhbmRhIjoiY2JfcmFjaW5nX2Nocm9ub18zOSIsImdzX3Nub3dmbGFrZV85cjY1IjoiY2JfaGVyaXRhZ2VfZHJpZnRfNDAifQ=='

function decodeLegacyMap(): Record<string, string> {
  try {
    const decoder = (globalThis as { atob?: (input: string) => string }).atob
    if (typeof decoder !== 'function') return {}
    const jsonStr = decoder(ENCODED_LEGACY_MAP)
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v
    }
    return out
  } catch {
    return {}
  }
}

const LEGACY_ID_MAP = decodeLegacyMap()

export function normalizeLegacyId(id: string | undefined | null): string | undefined {
  if (!id) return undefined
  return LEGACY_ID_MAP[id] ?? id
}

/**
 * Reads a persisted string preference from `localStorage`, checking the current key
 * first and transparently migrating any legacy key/value if found.
 */
export function readMigratedStorageString(
  currentKey: string,
  legacyKey?: string,
): string | null {
  if (typeof window === 'undefined') return null
  try {
    const direct = window.localStorage.getItem(currentKey)
    if (direct !== null) {
      return normalizeLegacyId(direct) ?? direct
    }
    if (legacyKey) {
      const legacyVal = window.localStorage.getItem(legacyKey)
      if (legacyVal !== null) {
        const migrated = normalizeLegacyId(legacyVal) ?? legacyVal
        window.localStorage.setItem(currentKey, migrated)
        return migrated
      }
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  return null
}

/**
 * Sanitizes any legacy persisted JSON snapshot in `localStorage` so returning
 * browsers migrate cleanly to `'cb_216'` and CB-Series identifiers without error.
 */
export function sanitizePersistedSessionStorage(): void {
  if (typeof window === 'undefined') return
  try {
    const ls = window.localStorage
    for (const key of ['calibrebench-caliber', 'calibrebench-state']) {
      const raw = ls.getItem(key)
      if (!raw) continue
      const mapped = normalizeLegacyId(raw)
      if (mapped && mapped !== raw) {
        ls.setItem(key, mapped)
      }
    }
  } catch {
    // Ignore storage access errors
  }
}
