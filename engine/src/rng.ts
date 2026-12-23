export function mix(h: number): number {
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}

export function u(seed: number, path: number, stream: number, k: number): number {
  let h = mix(seed ^ 0x9e3779b9)
  h = mix(Math.imul(h ^ path, 0x9e3779b1))
  h = mix(Math.imul(h ^ stream, 0x85ebca77))
  h = mix(Math.imul(h ^ k, 0xc2b2ae3d))
  return (h + 0.5) / 4294967296
}

// Peter J. Acklam's inverse normal approximation, without Halley refinement.
export function z(p: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError('Expected a probability in (0,1)')
  if (p < 0.02425 || p > 1 - 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p))
    const num = (((((-7.784894002430293e-3 * q - 3.223964580411365e-1) * q
      - 2.400758277161838) * q - 2.549732539343734) * q + 4.374664141464968) * q
      + 2.938163982698783)
    const den = ((((7.784695709041462e-3 * q + 3.224671290700398e-1) * q
      + 2.445134137142996) * q + 3.754408661907416) * q + 1)
    return (p < 0.5 ? num : -num) / den
  }
  const q = p - 0.5, r = q * q
  const num = (((((-3.969683028665376e1 * r + 2.209460984245205e2) * r
    - 2.759285104469687e2) * r + 1.383577518672690e2) * r
    - 3.066479806614716e1) * r + 2.506628277459239) * q
  const den = (((((-5.447609879822406e1 * r + 1.615858368580409e2) * r
    - 1.556989798598866e2) * r + 6.680131188771972e1) * r
    - 1.328068155288572e1) * r + 1)
  return num / den
}
