import { expect, test } from 'vitest'
import { parseRoom, presets, roomError, roomHash, targetFor } from './room'
test('matches the sizing example and band boundaries', () => {
  expect(targetFor(11,2)).toBe(3)
  expect(targetFor(1.5,1)).toBe(.75)
  expect(targetFor(10,1)).toBe(5)
  expect(targetFor(2,0)).toBeNull()
  expect(targetFor(10.1,1)).toBeNull()
})
test('keeps decimal measurements on the correct side of a shared boundary', () => {
  expect(targetFor(2.1, 0.7)).toBe(1.5)
  expect(targetFor(4.2, 1.4)).toBe(1.5)
  expect(targetFor(4.200001, 1.4)).toBe(2)
  expect(targetFor(0.12, 0.15)).toBe(0.5)
  expect(targetFor(0.119999, 0.15)).toBeNull()
  expect(targetFor(10.000001, 1)).toBeNull()
  expect(targetFor(Infinity, 1)).toBeNull()
  expect(targetFor(NaN, 1)).toBeNull()
})
test('shares dimensions without files', () => {
  for (const room of [...presets, {...presets[0],name:'A & B #2'}]) {
    expect(parseRoom(roomHash(room))).toEqual(room)
  }
  expect(parseRoom('#h=2&room=X&rows=7,4,13')).toBeNull()
  expect(roomError({...presets[0], distances:[0,1,3]})).toBeTruthy()
})
