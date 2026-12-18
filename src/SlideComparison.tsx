import { useState } from 'react'
import { Columns2, MoveHorizontal, X } from 'lucide-react'
import { Preview } from './SlidePreview'
import { pct } from './room'
import './comparison.css'

type ComparisonProps = {
  original: HTMLCanvasElement
  closeUp: HTMLCanvasElement
  before: number
  after: number
  target: number
  row: string
  close: () => void
}

export function SlideComparison({original, closeUp, before, after, target, row, close}: ComparisonProps) {
  const [split, setSplit] = useState(50)
  return <div className="comparison">
    <div className="dialog-head">
      <div>
        <h2><Columns2/>Compare slides</h2>
        <p>{row} row · {pct(target)} target text height</p>
      </div>
      <button className="icon-btn" onClick={close} aria-label="Close comparison"><X/></button>
    </div>
    <div className="comparison-stage">
      <div aria-hidden="true">
        <Preview image={closeUp}/>
        <div className="comparison-original" style={{clipPath:'inset(0 '+(100-split)+'% 0 0)'}}>
          <Preview image={original}/>
        </div>
        {split>0 && split<100 && <div className="comparison-line" style={{left:split+'%'}}>
          <span><MoveHorizontal size={20}/></span>
        </div>}
      </div>
      <input type="range" min="0" max="100" step="1" value={split}
        aria-label="Slide comparison divider" aria-describedby="comparison-hint"
        aria-valuetext={split+'% original, '+(100-split)+'% close-up'}
        onChange={e=>setSplit(e.currentTarget.valueAsNumber)}/>
    </div>
    <div className="comparison-options" role="group" aria-label="Comparison views">
      <button aria-pressed={split===100} onClick={()=>setSplit(100)}>Original <strong>{pct(before)}</strong></button>
      <button aria-pressed={split>0 && split<100} onClick={()=>setSplit(50)} title="Center divider"><Columns2/>Split</button>
      <button aria-pressed={split===0} onClick={()=>setSplit(0)}>Close-up <strong>{pct(after)}</strong></button>
    </div>
    <p id="comparison-hint">Drag across the slide or use the arrow keys. Choose a version to see it in full.</p>
  </div>
}
