/** The place on this page that the end of its address names, like "#step-5". Null for one that nobody can read, like "#%". */
export function placeOf(hash: string): HTMLElement | null {
  try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return null; }
}
