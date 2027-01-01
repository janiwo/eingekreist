/**
 * Room codes: four characters, case-insensitive, without characters that are easy to mix up
 * (0/O, 1/I/L, 5/S, 8/B, 2/Z). 25 characters give about 390,000 codes.
 */
export const CODE_ALPHABET = 'ACDEFGHJKMNPQRTUVWXY34679'
export const CODE_LENGTH = 4

/** A random room code; `random` returns floats in [0, 1). */
export function randomCode(random: () => number = Math.random): string {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]
  return code
}

/** The code as typed, in its canonical form (upper case, no spaces), or `null` if it can't be one. */
export function normalizeCode(typed: string): string | null {
  const code = typed.replace(/[\s-]/g, '').toUpperCase()
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : null
}
