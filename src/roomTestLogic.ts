export type Condition = 'Original' | 'Target'

export interface Round {
  code: string
  condition: Condition
}

const order: Condition[] = [
  'Original', 'Target', 'Target', 'Original',
  'Target', 'Original', 'Original', 'Target',
]

// Rename the digits rather than drawing each separately. Each size then gets
// every digit twice, with no repeated code or repeated digit in a round.
const patterns = ['5729', '6473', '8592', '6384', '3826', '7642', '3958', '9745']

export function makeRounds(random = Math.random): Round[] {
  const symbols = '23456789'.split('')
  for (let i = symbols.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const tmp = symbols[i]!
    symbols[i] = symbols[j]!
    symbols[j] = tmp
  }
  return patterns.map((pattern, i) => ({
    condition: order[i]!,
    code: pattern.replace(/\d/g, d => symbols[Number(d) - 2]!),
  }))
}

export function asCount(text: string, min: number, max: number): number | null {
  const n = Number(text)
  return /^\d+$/.test(text) && Number.isSafeInteger(n) && n >= min && n <= max ? n : null
}

export function scoreRounds(rounds: Round[], rawPeople: string, entries: string[]) {
  const people = asCount(rawPeople, 1, 9999)
  if (!people || entries.length !== rounds.length) return null

  const totals = { Original: 0, Target: 0 }
  const counts: number[] = []
  for (const [index, round] of rounds.entries()) {
    const correct = asCount(entries[index] ?? '', 0, people)
    if (correct === null) return null
    totals[round.condition] += correct
    counts.push(correct)
  }
  const attempts = rounds.length / 2 * people
  if (attempts === 0) return null
  return {
    people, totals, counts, attempts,
    delta: (totals.Target - totals.Original) / attempts * 100,
  }
}

function csvCell(value: string | number) {
  const text = String(value)
  // A shared room name may have been entered by a different person.
  const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text
  return '"' + safe.replace(/"/g, '""') + '"'
}

export function testCsv(
  room: string, row: string, rounds: Round[], sizes: Record<Condition, number>,
  result: NonNullable<ReturnType<typeof scoreRounds>>,
) {
  const records = [
    ['Room', 'Row', 'Round', 'Version', 'Height (%)', 'Digits', 'Correct', 'Attempts'],
    ...rounds.map(({ condition, code }, i) => [
      room, row, i + 1, condition, sizes[condition], code, result.counts[i]!, result.people,
    ]),
    ...(['Original', 'Target'] as const).map(condition => [
      room, row, 'Total', condition, sizes[condition], '', result.totals[condition], result.attempts,
    ]),
  ]
  return records.map(record => record.map(csvCell).join(',')).join('\r\n')
}
