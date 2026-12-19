import { expect, test } from 'vitest'
import { presets, targetFor } from './room'
import { meetsTarget, rowCount, rowCoverage, seatPosition, seatsPerRow } from './heatmap'

test('the lecture hall goes from four rows above the cutoff to all nine with the sample crop', () => {
  const original = rowCoverage(presets[0], 20 * 100 / 1080)
  expect(original.bands.map(row => row.distance)).toEqual([3,4,5,6,7,8,9,10,11])
  expect(original.bands.map(row => row.target)).toEqual([.75,1,1.5,1.5,2,2,2.5,2.5,3])
  expect(original.covered).toBe(4)
  expect(original.seats).toBe(56)
  expect(rowCoverage(presets[0], 5.97).seats).toBe(126)
})

test('nonuniform spacing preserves all three entered distances and labels estimates', () => {
  const room = {name:'Studio', height:2, distances:[2,4,18] as [number,number,number]}
  const {bands} = rowCoverage(room, 1)
  expect(bands.filter(b=>b.anchor).map(b=>b.anchor)).toEqual(['Front','Middle','Back'])
  expect(bands.map(b=>b.distance)).toEqual([2,2.5,3,3.5,4,7.5,11,14.5,18])
  for (const band of bands) expect(band.target).toBe(targetFor(band.distance, room.height))
  expect(bands[4].pass).toBe(true)
  expect(bands[5].pass).toBe(false)
})

test('coverage uses unrounded measurements and includes exact boundaries', () => {
  expect(rowCoverage(presets[0], 0.74999).seats).toBe(0)
  expect(rowCoverage(presets[0], 3).covered).toBe(rowCount)
  expect(meetsTarget(2.9999,3)).toBe(false)
  expect(rowCoverage({name:'Limits',height:1,distances:[.8,1,10]}, 5).covered).toBe(rowCount)
})

test('each chair maps to one modeled row with a mirrored seat across the aisle', () => {
  for (let i=0;i<rowCount;i++) {
    const positions=Array.from({length:seatsPerRow},(_,col)=>seatPosition(i,col))
    expect(new Set(positions.map(p=>p.x)).size).toBe(seatsPerRow)
    positions.forEach(({x,y,z},col)=>expect(positions[seatsPerRow-col-1]).toEqual({x:-x,y,z}))
  }
})
