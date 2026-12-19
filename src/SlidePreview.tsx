import { useLayoutEffect, useRef } from 'react'
import type { Heatmap } from './heatmap'
import { HeatRows } from './SeatHeatmap'

export function Preview({ image }: { image: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    ref.current?.getContext('2d')?.drawImage(image, 0, 0)
  }, [image])
  return <canvas ref={ref} width={image.width} height={image.height} aria-label="Current slide preview" />
}

type PreviewProps = { slide: HTMLCanvasElement; distanceRatio: number; map?: Heatmap }

export function FlatPreview({ slide, distanceRatio, map }: PreviewProps) {
  if(map)return <div className="flat-view"><HeatRows map={map}/></div>
  return <div className="flat-view">
    <div style={{ width: Math.min(86, 100 / (1 + .2 * distanceRatio)) + '%' }}>
      <Preview image={slide} />
    </div>
    <p role="status">2D preview · 3D unavailable</p>
  </div>
}
