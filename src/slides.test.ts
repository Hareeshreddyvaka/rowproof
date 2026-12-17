import { describe, expect, it } from 'vitest'
import { planCrop } from './slides'

const source = {
  width: 1920,
  height: 1080,
  glyphPx: 18,
  region: { x: 740, y: 400, width: 440, height: 280 },
}

describe('close-up framing', () => {
  it('isolates the workshop code from the sample headline on export', () => {
    const region = { x:115, y:791, width:441, height:88 }
    const crop = planCrop({ ...source, region, glyphPx:20 }, 3, true)
    expect(crop.y).toBeGreaterThan(645)
    expect(crop.y + crop.height).toBeGreaterThan(879)
    expect(crop.glyphPx / source.height * 100).toBeGreaterThanOrEqual(3)
  })
  it('meets a 3% target with a centered 1.8× crop and preserves the input', () => {
    const result = planCrop(source, 3)
    expect(result.zoom).toBe(1.8)
    expect(result.glyphPx).toBeCloseTo(32.4)
    expect(result.x + result.width / 2).toBeCloseTo(960)
    expect(result.y + result.height / 2).toBeCloseTo(540)
    expect(result.warning).toBeUndefined()
    expect(source.glyphPx).toBe(18)
  })

  it('rounds magnification up to the next tenth, never below the target', () => {
    const result = planCrop({ ...source, glyphPx: 19 }, 3)
    expect(result.zoom).toBe(1.8)
    expect(result.glyphPx / source.height * 100).toBeGreaterThanOrEqual(3)
  })

  it('keeps the original when the target is already met', () => {
    expect(planCrop(source, 1)).toEqual({
      x: 0, y: 0, width: 1920, height: 1080, glyphPx: 18, zoom: 1,
    })
  })

  it('retains the entire selection at edges without sampling outside the slide', () => {
    for (const x of [0, 10, 870, 1719, 1720]) {
      for (const y of [0, 1, 300, 899, 900]) {
        const region = { x, y, width: 200, height: 180 }
        const crop = planCrop({ ...source, region }, 4.3)
        expect(crop.width / crop.height).toBeCloseTo(16 / 9)
        expect(crop.x).toBeGreaterThanOrEqual(0)
        expect(crop.x).toBeLessThanOrEqual(x)
        expect(crop.y).toBeGreaterThanOrEqual(0)
        expect(crop.y).toBeLessThanOrEqual(y)
        expect(crop.x + crop.width).toBeGreaterThanOrEqual(x + 200)
        expect(crop.x + crop.width).toBeLessThanOrEqual(1920)
        expect(crop.y + crop.height).toBeGreaterThanOrEqual(y + 180)
        expect(crop.y + crop.height).toBeLessThanOrEqual(1080)
      }
    }
  })

  it('stops at the limiting dimension and explains a shortfall', () => {
    const region = { x: 600, y: 20, width: 160, height: 720 }
    const crop = planCrop({ ...source, region }, 3)
    expect(crop.height).toBe(720)
    expect(crop.zoom).toBe(1.5)
    expect(crop.warning).toMatch(/smaller detail/)
  })

  it('limits enlargement even for a tiny selection', () => {
    const region = { x: 0, y: 0, width: 12, height: 20 }
    const crop = planCrop({ ...source, glyphPx: 3, region }, 3)
    expect(crop.zoom).toBe(8)
    expect(crop.warning).toMatch(/8×/)
  })

  it('rejects impossible sizes, out-of-bounds selections and invalid targets', () => {
    for (const n of [0, -1, Infinity, NaN]) {
      expect(() => planCrop({ ...source, glyphPx: n }, 3)).toThrow(RangeError)
      expect(() => planCrop(source, n)).toThrow(RangeError)
    }
    for (const x of [-1, 1600, NaN]) {
      const region = { ...source.region, x }
      expect(() => planCrop({ ...source, region }, 3)).toThrow(RangeError)
    }
  })
})
