import { rows, targetFor, type Room } from './room'

// Match the physical layout drawn in auditorium.ts. The middle row is an anchor
// even when the front and back halves have different spacing.
export const rowCount = 9
export const seatsPerRow = 14
export const middleIndex = (rowCount - 1) / 2

export function seatPosition(row: number, column: number) {
  const offset = column - (seatsPerRow - 1) / 2
  const x = Math.sign(offset) * (Math.abs(offset) > 3.5 ? 1.12 : .48) + offset * .667
  return { x, y: row * .157, z: 3.56 + row * 1.05 - .013 * x * x }
}

export function meetsTarget(value: number, target: number) {
  return value + 1e-8 >= target
}

export function rowCoverage(room: Room, textHeight: number) {
  const distances = room.distances
  const bands = Array.from({length: rowCount}, (_, index) => {
    const half = index < middleIndex ? 0 : 1
    const fraction = index / middleIndex - half
    const anchor = index % middleIndex === 0 ? rows[index / middleIndex] : null
    const distance = anchor ? distances[index / middleIndex]
      : distances[half] + (distances[half + 1] - distances[half]) * fraction
    const target = targetFor(distance, room.height)
    if (target === null) throw new RangeError('Row distance is outside the supported viewing bands.')
    return { index, anchor, distance, target, pass: meetsTarget(textHeight, target) }
  })
  const covered = bands.filter(band => band.pass).length
  return { bands, covered, seats: covered * seatsPerRow }
}

export type Coverage = ReturnType<typeof rowCoverage>
export type Heatmap = { coverage: Coverage; selected: number; select: (index: number) => void }
