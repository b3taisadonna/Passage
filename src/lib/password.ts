import { randomBytes, randomId } from './crypto'

export interface GeneratorOptions {
  length: number
  uppercase: boolean
  lowercase: boolean
  digits: boolean
  symbols: boolean
  avoidAmbiguous: boolean
}

export const DEFAULT_GENERATOR_OPTIONS: GeneratorOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  digits: true,
  symbols: true,
  avoidAmbiguous: false,
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const DIGITS = '0123456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?'
const AMBIGUOUS = new Set(['O', '0', 'l', '1', 'I', '|', '`', "'", '"'])

function charset(options: GeneratorOptions): string {
  let chars = ''
  if (options.lowercase) chars += LOWER
  if (options.uppercase) chars += UPPER
  if (options.digits) chars += DIGITS
  if (options.symbols) chars += SYMBOLS
  if (options.avoidAmbiguous) chars = [...chars].filter((c) => !AMBIGUOUS.has(c)).join('')
  return chars || LOWER
}

function pick(chars: string, exclude: string[] = []): string {
  let candidate = ''
  do {
    candidate = chars[randomBytes(1)[0] % chars.length]
  } while (exclude.includes(candidate) && exclude.length < chars.length)
  return candidate
}

export function generatePassword(options: GeneratorOptions): string {
  const chars = charset(options)
  const required: string[] = []
  if (options.lowercase) required.push(pick(chars.replace(/[^a-z]/g, '') || chars))
  if (options.uppercase) required.push(pick(chars.replace(/[^A-Z]/g, '') || chars))
  if (options.digits) required.push(pick(chars.replace(/[^0-9]/g, '') || chars))
  if (options.symbols) required.push(pick(chars.replace(/[^!@#$%^&*()\-_=+\[\]{};:,.\?]/g, '') || chars))

  const length = Math.max(4, Math.min(128, options.length))
  const result = [...required]
  while (result.length < length) result.push(pick(chars))
  // Fisher-Yates shuffle using cryptographically random values.
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomBytes(1)[0] % (i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result.join('')
}

export function generateAlias(): string {
  return `${randomId().slice(0, 10).toLowerCase()}@alias.passage.me`
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  color: string
  entropy: number
}

const COMMON_PASSWORDS = [
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', 'letmein',
  'admin', 'welcome', 'password1', '123456789', 'iloveyou', '000000', 'passwort',
]

export function estimateStrength(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, label: 'Leer', color: '#8b8a97', entropy: 0 }
  }
  const lower = password.toLowerCase()
  if (COMMON_PASSWORDS.some((common) => lower.includes(common))) {
    return { score: 0, label: 'Sehr schwach', color: '#e5484d', entropy: 8 }
  }

  let pool = 0
  if (/[a-z]/.test(password)) pool += 26
  if (/[A-Z]/.test(password)) pool += 26
  if (/[0-9]/.test(password)) pool += 10
  if (/[^a-zA-Z0-9]/.test(password)) pool += 32
  if (pool === 0) pool = 10

  let entropy = password.length * Math.log2(pool)

  // Penalise simple sequences and repeated characters.
  if (/(.)\1{2,}/.test(password)) entropy -= 12
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|qwer)/i.test(password)) entropy -= 15
  if (/^\d+$/.test(password)) entropy -= 10
  entropy = Math.max(0, entropy)

  const score: PasswordStrength['score'] = entropy < 35 ? 1 : entropy < 60 ? 2 : entropy < 95 ? 3 : 4
  const labels = ['Sehr schwach', 'Schwach', 'Mittel', 'Stark', 'Sehr stark']
  const colors = ['#e5484d', '#e5484d', '#f5a524', '#46a758', '#1a9e5c']
  return { score, label: labels[score], color: colors[score], entropy: Math.round(entropy) }
}
