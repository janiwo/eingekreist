/**
 * Bottom edge of the game bar (header), in viewport pixels. A landmark's unfolded info lies over
 * the globe and moves nothing (spec §2, reveal), so its height is left out.
 */
export function gameBarBottom(header: HTMLElement): number {
  const bottom = header.getBoundingClientRect().bottom
  const info = header.querySelector<HTMLElement>('.prompt__info:not([hidden])')
  const prompt = info?.parentElement
  if (!info || !prompt) return bottom
  const others = [...header.children].filter((c) => c !== prompt).map((c) => c.getBoundingClientRect().bottom)
  const infoHeight = info.getBoundingClientRect().height + parseFloat(getComputedStyle(info).marginTop)
  return Math.max(prompt.getBoundingClientRect().bottom - infoHeight, ...others)
}
