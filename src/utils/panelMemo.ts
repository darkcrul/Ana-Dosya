/**
 * Shallow comparator for React.memo on heavy management panels.
 * Compares all non-function props by reference equality and ignores
 * inline callback props recreated on each App combat tick.
 */
export function arePanelDataPropsEqual<T extends object>(prev: T, next: T): boolean {
  const prevRec = prev as Record<string, unknown>;
  const nextRec = next as Record<string, unknown>;
  const keys = Object.keys(prevRec);
  if (Object.keys(nextRec).length !== keys.length) return false;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const pv = prevRec[k];
    const nv = nextRec[k];
    if (typeof pv === 'function' && typeof nv === 'function') continue;
    if (!Object.is(pv, nv)) return false;
  }
  return true;
}
