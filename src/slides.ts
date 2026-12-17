export type Region = { x: number; y: number; width: number; height: number }

export type Slide = {
  canvas: HTMLCanvasElement
  name: string
  /** Visible letter height in source pixels, excluding line spacing. */
  glyphPx: number
  region: Region
}

type CropInput = Pick<Slide, 'region' | 'glyphPx'> & { width: number; height: number }
type CropPlan = Region & { glyphPx: number; zoom: number; warning?: string }

/** Fit the entire selected detail, then move the frame inward at the edges. */
export function frameRegion(width: number, height: number, region: Region, zoom: number): Region {
  const w = width / zoom
  const h = height / zoom
  return {
    x: Math.min(width - w, Math.max(0, region.x + (region.width - w) / 2)),
    y: Math.min(height - h, Math.max(0, region.y + (region.height - h) / 2)),
    width: w,
    height: h,
  }
}

/** targetPercent uses percentage points (3 means 3%). No DOM is required. */
export function planCrop({ width, height, glyphPx, region }: CropInput, targetPercent: number, frameDetail = false): CropPlan {
  if (![width, height, glyphPx, region.width, region.height, targetPercent].every(
    value => Number.isFinite(value) && value > 0,
  ) || glyphPx > height || targetPercent > 100) {
    throw new RangeError('Check the image size, letter height and target percentage.')
  }
  if (!Number.isFinite(region.x) || !Number.isFinite(region.y)
    || region.x < 0 || region.y < 0 || region.x + region.width > width
    || region.y + region.height > height) {
    throw new RangeError('Choose a focus area inside the slide.')
  }

  const needed = (height * targetPercent) / (glyphPx * 100)
  const fit = Math.min(width / region.width, height / region.height)
  // On an exported detail slide, fill about three quarters of the frame
  // with the chosen region to keep nearby, unrelated content out of the crop.
  const preferred = frameDetail && needed > 1 ? fit * .74 : 1
  const zoom = Math.min(fit, 8, Math.max(1, preferred, Math.ceil(needed * 10 - 1e-9) / 10))
  const crop = frameRegion(width, height, region, zoom)
  const plan: CropPlan = { ...crop, glyphPx: glyphPx * zoom, zoom }
  if (zoom + 1e-9 < needed) {
    plan.warning = fit < 8
      ? 'This area is too wide or tall to reach the target. Select a smaller detail or split the slide.'
      : 'This letter needs more than 8× magnification. Enlarge it in the original slide.'
  } else if (glyphPx < 8 && zoom > 1) {
    plan.warning = 'The original letters have very few pixels. Try a higher-resolution slide for sharper text.'
  }
  return plan
}

export function makeCloseUp(slide: Slide, targetPercent: number): {
  canvas: HTMLCanvasElement
  glyphPx: number
  warning?: string
} {
  const { canvas: source, glyphPx, region } = slide
  const { width, height } = source
  const crop = planCrop({ width, height, glyphPx, region }, targetPercent, true)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Unable to create the close-up. Try a smaller slide.')
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height)
  return crop.warning
    ? { canvas, glyphPx: crop.glyphPx, warning: crop.warning }
    : { canvas, glyphPx: crop.glyphPx }
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob(blob => {
    const link = document.createElement('a')
    link.href = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png')
    link.download = /\.png$/i.test(filename) ? filename : filename + '.png'
    document.body.append(link)
    link.click()
    link.remove()
    if (blob) window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
  }, 'image/png')
}
