export const MORSE_CODE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  0: '-----',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
}

const MORSE_TO_CHARACTER = Object.fromEntries(
  Object.entries(MORSE_CODE).map(([character, code]) => [code, character]),
) as Record<string, string>

export type SignalState = 'on' | 'off'
export type SignalStepKind = 'dot' | 'dash' | 'symbol-gap' | 'letter-gap' | 'word-gap'

export interface SignalStep {
  id: string
  state: SignalState
  units: number
  kind: SignalStepKind
  character: string
  characterIndex: number
  symbol?: '.' | '-'
  revealAfter?: string
}

export interface BinarySample {
  id: string
  state: SignalState
  stepIndex: number
  kind: SignalStepKind
}

export interface NormalizedMessage {
  normalized: string
  invalidCharacters: string[]
  wasTruncated: boolean
}

export function normalizeMessage(raw: string, maximumLength = 24): NormalizedMessage {
  const upper = raw.toUpperCase()
  const invalidCharacters = Array.from(
    new Set(Array.from(upper).filter((character) => !/[A-Z0-9 ]/.test(character))),
  )
  const valid = upper.replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim()

  return {
    normalized: valid.slice(0, maximumLength),
    invalidCharacters,
    wasTruncated: valid.length > maximumLength,
  }
}

export function encodeCharacter(character: string): string {
  return MORSE_CODE[character.toUpperCase()] ?? ''
}

export function decodeMorse(symbols: string): string {
  return MORSE_TO_CHARACTER[symbols] ?? '?'
}

export function classifyPress(durationMs: number, unitMs: number): '.' | '-' {
  return durationMs < unitMs * 2 ? '.' : '-'
}

export function buildSignalSteps(message: string): SignalStep[] {
  const { normalized } = normalizeMessage(message)
  if (!normalized) return []

  const words = normalized.split(' ')
  const steps: SignalStep[] = []
  let characterIndex = 0

  words.forEach((word, wordIndex) => {
    Array.from(word).forEach((character, characterInWordIndex) => {
      const code = encodeCharacter(character)
      const symbols = Array.from(code) as Array<'.' | '-'>
      const isLastCharacterInWord = characterInWordIndex === word.length - 1
      const isLastWord = wordIndex === words.length - 1

      symbols.forEach((symbol, symbolIndex) => {
        const isLastSymbol = symbolIndex === symbols.length - 1
        const isFinalCharacter = isLastCharacterInWord && isLastWord

        steps.push({
          id: `char-${characterIndex}-symbol-${symbolIndex}`,
          state: 'on',
          units: symbol === '.' ? 1 : 3,
          kind: symbol === '.' ? 'dot' : 'dash',
          character,
          characterIndex,
          symbol,
          revealAfter: isLastSymbol && isFinalCharacter ? character : undefined,
        })

        if (!isLastSymbol) {
          steps.push({
            id: `char-${characterIndex}-symbol-gap-${symbolIndex}`,
            state: 'off',
            units: 1,
            kind: 'symbol-gap',
            character,
            characterIndex,
          })
        }
      })

      if (!isLastCharacterInWord) {
        steps.push({
          id: `char-${characterIndex}-letter-gap`,
          state: 'off',
          units: 3,
          kind: 'letter-gap',
          character,
          characterIndex,
          revealAfter: character,
        })
      } else if (!isLastWord) {
        steps.push({
          id: `char-${characterIndex}-word-gap`,
          state: 'off',
          units: 7,
          kind: 'word-gap',
          character,
          characterIndex,
          revealAfter: `${character} `,
        })
      }

      characterIndex += 1
    })
  })

  return steps
}

export function buildBinarySamples(steps: SignalStep[]): BinarySample[] {
  return steps.flatMap((step, stepIndex) =>
    Array.from({ length: step.units }, (_, unitIndex) => ({
      id: `${step.id}-unit-${unitIndex}`,
      state: step.state,
      stepIndex,
      kind: step.kind,
    })),
  )
}
