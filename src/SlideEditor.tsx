import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, FileImage, LockKeyhole, RotateCcw, Upload, X } from 'lucide-react'
import { frameRegion } from './slides'
import type { Slide } from './slides'
import './slide-editor.css'

type EditorProps = { initial?: Slide; onClose: () => void; onApply: (slide: Slide) => void }
type Point = { x: number; y: number }
type Step = 'focus' | 'measure'

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

async function readSlide(file: File): Promise<Slide> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a PNG, JPEG or WebP image. Export a single slide as an image first.')
  }
  if (file.size > 20 * 1024 * 1024) throw new Error('Choose a slide smaller than 20 MB.')
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('This image could not be read. Try exporting the slide as a PNG.')
  })
  try {
    if (image.width < 16 || image.height < 9) throw new Error('Choose a larger image.')
    // Preserve the entire image, including the edges of older 4:3 presentations.
    const unit = Math.min(240, Math.ceil(Math.max(image.width / 16, image.height / 9)))
    const canvas = document.createElement('canvas')
    const width = canvas.width = unit * 16
    const height = canvas.height = unit * 9
    const scale = Math.min(width / image.width, height / image.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('The image is too large for this device. Try a smaller slide.')
    const w = image.width * scale
    const h = image.height * scale
    ctx.fillStyle = '#101115'
    ctx.fillRect(0, 0, width, height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
    return {
      name: file.name,
      canvas,
      glyphPx: Math.max(1, Math.round(height / 60)),
      region: { x: width / 4, y: height / 4, width: width / 2, height: height / 2 },
    }
  } finally {
    image.close()
  }
}

function Selection({ slide, step, onChange }: {
  slide: Slide; step: Step; onChange: (slide: Slide) => void
}) {
  const { canvas, region, glyphPx } = slide
  const { width, height } = canvas
  const measuring = step === 'measure'
  const zoom = measuring ? Math.max(1, Math.min(12, width / region.width, height / region.height) * 0.9) : 1
  const view = frameRegion(width, height, region, zoom)
  const preview = useRef<HTMLCanvasElement>(null)
  const lens = useRef<HTMLCanvasElement>(null)
  const drag = useRef<(Point & { id: number }) | null>(null)
  const [cursor, setCursor] = useState<Point>()
  const [middle, setMiddle] = useState<Point>({
    x: region.x + region.width / 2, y: region.y + region.height / 2,
  })
  const markHeight = clamp(glyphPx, 1, region.height)
  const markTop = clamp(middle.y - markHeight / 2, region.y, region.y + region.height - markHeight)

  useLayoutEffect(() => {
    preview.current?.getContext('2d')?.drawImage(canvas, view.x, view.y, view.width, view.height, 0, 0, width, height)
  }, [canvas, view.x, view.y, view.width, view.height, width, height])

  useLayoutEffect(() => {
    if (!cursor || !measuring) return
    const ctx = lens.current?.getContext('2d')
    if (!ctx) return
    const side = Math.max(22, Math.min(height / 8, 2 * markHeight + 12))
    ctx.fillStyle = '#141414'
    ctx.fillRect(0, 0, 200, 200)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(canvas, cursor.x - side / 2, cursor.y - side / 2, side, side, 0, 0, 200, 200)
    ctx.fillStyle = '#ff703d'
    for (const y of [markTop, markTop + markHeight]) {
      ctx.fillRect(0, 100 + (y - cursor.y) * 200 / side - 1, 200, 2)
    }
  }, [canvas, cursor, height, markHeight, markTop, measuring])

  function point(e: PointerEvent<HTMLDivElement>): Point {
    const bounds = e.currentTarget.getBoundingClientRect()
    const x = Math.round(view.x + (e.clientX - bounds.left) / bounds.width * view.width)
    const y = Math.round(view.y + (e.clientY - bounds.top) / bounds.height * view.height)
    return measuring
      ? { x: clamp(x, region.x, region.x + region.width), y: clamp(y, region.y, region.y + region.height) }
      : { x: clamp(x, 0, width), y: clamp(y, 0, height) }
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || e.pointerId !== start.id) return
    const end = point(e)
    const w = Math.abs(end.x - start.x)
    const h = Math.abs(end.y - start.y)
    if (measuring) {
      setMiddle({ x: end.x, y: (end.y + start.y) / 2 })
      setCursor(end)
      if (h >= 1) onChange({ ...slide, glyphPx: h })
    } else if (w >= 2 && h >= 2) {
      onChange({ ...slide, region: {
        x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width: w, height: h,
      } })
    }
  }

  function key(e: KeyboardEvent<HTMLDivElement>) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!dx && !dy) return
    e.preventDefault()
    if (measuring) {
      setMiddle({
        x: clamp(middle.x + dx, region.x, region.x + region.width),
        y: clamp(middle.y + dy, region.y, region.y + region.height),
      })
      return
    }
    const stepPx = e.altKey ? 1 : Math.max(1, Math.round(width / 150))
    const next = e.shiftKey ? {
      ...region,
      width: clamp(region.width + dx * stepPx, 2, width - region.x),
      height: clamp(region.height + dy * stepPx, 2, height - region.y),
    } : {
      ...region,
      x: clamp(region.x + dx * stepPx, 0, width - region.width),
      y: clamp(region.y + dy * stepPx, 0, height - region.height),
    }
    onChange({ ...slide, region: next })
  }

  return (
    <div
      className="se-stage" role="group" aria-label={measuring ? 'Letter ruler' : 'Focus area'}
      aria-describedby="se-directions" tabIndex={0} onKeyDown={key}
      onPointerDown={e => {
        if (e.button !== 0 || drag.current) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { ...point(e), id: e.pointerId }
        if (measuring) move(e)
      }}
      onPointerMove={move}
      onPointerUp={move}
      onLostPointerCapture={() => { drag.current = null; setCursor(undefined) }}
    >
      <canvas ref={preview} width={width} height={height} />
      {measuring ? <>
        <div className="se-ruler" style={{
          left: (middle.x - view.x) / view.width * 100 + '%',
          top: (markTop - view.y) / view.height * 100 + '%',
          height: markHeight / view.height * 100 + '%',
        }} />
        {cursor && <canvas className="se-lens" width={200} height={200} ref={lens}
          style={cursor.x > view.x + view.width / 2 ? { left: 12 } : { right: 12 }} />}
      </> : <div className="se-selection" style={{
        left: region.x / width * 100 + '%', top: region.y / height * 100 + '%',
        width: region.width / width * 100 + '%', height: region.height / height * 100 + '%',
      }}><i /><i /><i /><i /></div>}
    </div>
  )
}

export function SlideEditor({ initial, onApply, onClose }: EditorProps) {
  const [source, setSource] = useState(initial)
  const [slide, setSlide] = useState(initial)
  const [step, setStep] = useState<Step>('focus')
  const [hover, setHover] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [measured, setMeasured] = useState(!!initial)
  const input = useRef<HTMLInputElement>(null)
  const pending = useRef(0)
  const measuring = step === 'measure'
  const valid = slide && Number.isInteger(slide.glyphPx) && slide.glyphPx >= 1 && slide.glyphPx <= slide.region.height

  const load = useCallback(async (file: File) => {
    const id = ++pending.current
    setLoading(true)
    setError('')
    try {
      const imported = await readSlide(file)
      if (id !== pending.current) return
      setSlide(imported)
      setSource(imported)
      setStep('focus')
      setMeasured(false)
    } catch (e) {
      if (id === pending.current) setError(e instanceof Error ? e.message : 'Try a different image.')
    } finally {
      if (id === pending.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    function paste(e: ClipboardEvent) {
      const file = e.clipboardData?.files[0]
      if (file) { e.preventDefault(); void load(file) }
    }
    window.addEventListener('paste', paste)
    return () => { pending.current++; window.removeEventListener('paste', paste) }
  }, [load])

  return <div className="rp-editor"
    onDragOver={e => { e.preventDefault(); setHover(true) }}
    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHover(false) }}
    onDrop={e => {
      e.preventDefault()
      setHover(false)
      const file = e.dataTransfer.files[0]
      if (file) void load(file)
    }}
  >
    <input type="file" hidden ref={input} accept="image/png,image/jpeg,image/webp" onChange={e => {
      const file = e.target.files?.[0]
      if (file) void load(file)
      e.target.value = ''
    }} />
    <div className="se-header">
      <h2 id="slide-editor-title">{!slide ? 'Add a slide' : measuring ? 'Measure a letter' : 'Frame the detail'}</h2>
      <button type="button" className="se-icon" aria-label="Close editor" onClick={onClose}><X size={20} /></button>
    </div>
    {!slide ? <>
      <button type="button" className={'se-drop' + (hover ? ' is-over' : '')}
        onClick={() => input.current?.click()} disabled={loading}>
        <span className="se-upload"><Upload size={25} strokeWidth={1.8} /></span>
        <strong>{loading ? 'Opening slide…' : 'Drop a slide here or paste an image'}</strong>
        <span>PNG, JPG or WebP up to 20 MB</span>
        <span className="se-action">Browse files</span>
      </button>
      <p className="se-private"><LockKeyhole size={14} />Your slide stays on this device.</p>
    </> : <>
      <p id="se-directions">{measuring
        ? 'Drag from the top to the bottom of a capital letter or digit, or enter its height in pixels.'
        : 'Drag a box around the detail to keep in the close-up. Arrow keys move it. Shift + arrows resize it.'}</p>
      <Selection key={step} slide={slide} step={step} onChange={next => {
        setSlide(next)
        setMeasured(measuring)
      }} />
      <div className="se-details">
        {measuring ? <>
          <label className="se-value">Letter height
            <input type="number" min="1" step="1" max={slide.region.height} inputMode="numeric"
              placeholder="px" value={measured ? slide.glyphPx || '' : ''} aria-invalid={measured && !valid}
              aria-describedby="measurement-status"
              onChange={e => {
                setSlide({ ...slide, glyphPx: Number(e.target.value) })
                setMeasured(true)
              }} /> px
          </label>
          <span className="se-info" id="measurement-status">{!measured ? 'Drag the ruler or enter a height'
            : !valid ? 'Use a whole number from 1 to ' + Math.floor(slide.region.height) + ' px'
            : (slide.glyphPx / slide.canvas.height * 100).toFixed(2) + '% of slide height'}</span>
        </> : <>
          <FileImage size={16} />
          <span className="se-filename" title={slide.name}>{slide.name}</span>
          <button type="button" className="se-reset" onClick={() => {
            setSlide(source); setMeasured(source === initial)
          }}><RotateCcw size={14} />Reset</button>
        </>}
      </div>
      <div className="se-actions">
        <button type="button" className="se-back" disabled={loading}
          onClick={() => measuring ? setStep('focus') : input.current?.click()}>
          {measuring ? <><ArrowLeft size={16} />Back</> : <><Upload size={15} />Replace</>}
        </button>
        <button type="button" className="se-action" disabled={loading || (measuring && (!measured || !valid))}
          onClick={() => {
            if (measuring) onApply(slide)
            else {
              if (!valid) {
                setSlide({ ...slide, glyphPx: Math.min(slide.region.height, Math.max(1, Math.round(slide.canvas.height / 60))) })
                setMeasured(false)
              }
              setStep('measure')
            }
          }}>
          {loading ? 'Opening…' : measuring ? <>Apply slide<Check size={17} /></> : <>Measure letter<ArrowRight size={16} /></>}
        </button>
      </div>
    </>}
    {error && <p className="se-error" role="alert">{error}</p>}
  </div>
}
