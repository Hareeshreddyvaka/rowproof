import { describe, expect, it } from 'vitest'
import { asCount, makeRounds, scoreRounds, testCsv } from './roomTestLogic'

describe('room test', () => {
  const rounds = makeRounds(() => 0.25)

  it('uses unique codes with balanced digit frequencies at each size', () => {
    expect(new Set(rounds.map(r => r.code)).size).toBe(8)
    expect(rounds.every(r => new Set(r.code).size === 4)).toBe(true)
    for (const size of ['Original', 'Target']) {
      const codes = rounds.filter(r => r.condition === size)
      expect(codes.map(r => r.code).join('').split('').sort().join('')).toBe('2233445566778899')
    }
    expect(makeRounds(() => 0.98)).not.toEqual(rounds)
  })

  it('rejects missing, fractional and out of range answers', () => {
    for (const value of ['', ' ', '-1', '1.2', '3e2', '11']) {
      expect(asCount(value, 0, 10)).toBeNull()
    }
    expect(asCount('0', 0, 1)).toBe(0)
    expect(scoreRounds(rounds, '0', Array(8).fill('0'))).toBeNull()
    expect(scoreRounds(rounds, '2', Array(8).fill('3'))).toBeNull()
    expect(scoreRounds(rounds, '2', ['1'])).toBeNull()
  })

  it('uses four attempts per participant per size and allows a negative result', () => {
    const score = scoreRounds(rounds, '3', ['3','1','0','2','3','3','1','2'])
    expect(score?.attempts).toBe(12)
    expect(score?.totals).toEqual({ Original: 9, Target: 6 })
    expect(score?.delta).toBe(-25)
  })

  it('protects a user-supplied name in exported results', () => {
    const score = scoreRounds(rounds, '4', Array(8).fill('1'))!
    const csv = testCsv('=ROOM("A")', 'Back', rounds, { Original: 1.5, Target: 3 }, score)
    expect(csv.split('\r\n')).toHaveLength(11)
    expect(csv).toContain(`"'=ROOM(""A"")"`)
    expect(csv.endsWith('"4","16"')).toBe(true)
  })
})
