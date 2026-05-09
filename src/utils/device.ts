export function detectMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const small = window.innerWidth < 900;
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile|Silk|webOS|BlackBerry/i.test(ua);
  return mobileUa || (touch && small);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
