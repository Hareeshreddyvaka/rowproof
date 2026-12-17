export type Room = { name: string; height: number; distances: [number, number, number] }
export const presets: Room[] = [
  { name:'Lecture hall', height:2, distances:[3, 7, 11] },
  { name:'Classroom', height:1.5, distances:[2, 4.5, 7.5] },
  { name:'Auditorium', height:3, distances:[6, 13, 23] },
]
export const rows = ['Front', 'Middle', 'Back'] as const
export type Row = 0 | 1 | 2

// Basic viewing bands. At a shared endpoint use the smallest band that contains it.
// Farthest distance / active image height must be in the published table.
export function targetFor(distance: number, height: number) {
  const ratio = distance / height
  // Decimal metres such as 2.1 / 0.7 can land one floating-point step above a band.
  const tolerance = 2 * Number.EPSILON * Math.max(1, ratio)
  if (!Number.isFinite(ratio) || ratio < 0.8 - tolerance || height <= 0) return null
  const upper = [1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(v => ratio <= v + tolerance)
  return upper === undefined ? null : upper * 0.5
}

export function roomError(room: Room) {
  const [front, middle, back] = room.distances
  if (!room.name.trim() || room.name.length > 48) return 'Enter a room name of up to 48 characters.'
  if (![room.height, ...room.distances].every(n => Number.isFinite(n) && n >= .1 && n <= 300)) return 'Enter measurements between 0.1 and 300 m.'
  if (!(front < middle && middle < back)) return 'Each row must be farther away than the one before.'
  if (!room.distances.every(d => targetFor(d, room.height))) return 'Row distances must be between 0.8 and 10 times the projected image height.'
  return ''
}

export function roomHash(room: Room) {
  return '#' + new URLSearchParams({ room: room.name, h: String(room.height), rows: room.distances.join(',') })
}

export function parseRoom(hash: string): Room | null {
  const settings = new URLSearchParams(hash.replace(/^#/, ''))
  const nums = settings.get('rows')?.split(',').map(Number)
  if (!nums || nums.length !== 3) return null
  const room: Room = { name: settings.get('room') ?? '', height: Number(settings.get('h')), distances: [nums[0],nums[1],nums[2]] }
  return roomError(room) ? null : room
}
export const pct = (n: number) => Number(n.toFixed(2)) + '%'
