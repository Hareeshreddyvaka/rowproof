import { ArrowDown, ArrowUp, Check, Minus, CircleCheck, CircleAlert } from 'lucide-react'
import { pct } from './room'
import { rowCount, seatsPerRow, type Heatmap } from './heatmap'
import './heatmap.css'

export type ProjectedRow = {top:number; height:number; width:number; clipPath:string}

function metres(distance:number){
  return Number(distance.toFixed(3))+' m'
}

// Native buttons keep all nine rows available to keyboards and screen readers,
// even when the GPU is unavailable or the 3D bundle fails to load.
export function HeatRows({map,projection}:{map:Heatmap;projection?:ProjectedRow[]}) {
  return <div className={projection?'heat-targets':'heat-plan'} role="group" aria-label="Modeled rows">
    {!projection&&<div className="plan-stage">Screen</div>}
    {map.coverage.bands.map(({index,anchor,pass,distance,target})=>{
      const label=['Row '+(index+1),anchor??'Estimated',metres(distance),pct(target)+' target',pass?'Meets target':'Below target'].join(', ')
      const selected=map.selected===index
      return <button key={index} className={pass?'covered':'below'} aria-label={label} title={label}
        style={projection?.[index]} aria-pressed={selected} tabIndex={selected?0:-1}
        onClick={()=>map.select(index)}
        onKeyDown={event=>{
          const next=({ArrowUp:index-1,ArrowDown:index+1,Home:0,End:rowCount-1} as Record<string,number>)[event.key]
          if(next===undefined)return
          event.preventDefault()
          if(next<0||next>=rowCount)return
          map.select(next)
          event.currentTarget.parentElement?.querySelectorAll('button')[next].focus({preventScroll:true})
        }}>
        {!projection&&<span className="plan-seats" aria-hidden="true">{Array.from({length:seatsPerRow},(_,i)=><i key={i}/>)}</span>}
        <span className="row-number" data-compact={projection&&projection[index].height<44}>{index+1}</span>
      </button>
    })}
    {!projection&&<small>2D seat map</small>}
  </div>
}

export function HeatControls({map}:{map:Heatmap}) {
  const {coverage,selected,select}=map
  const {anchor,distance,target,pass}=coverage.bands[selected]
  return <div className="heat-controls">
    <div className="heat-selection glass">
      <button aria-label="Previous row" disabled={selected===0} onClick={()=>select(selected-1)}><ArrowUp/></button>
      <div className="heat-readout" role="status">
        <strong>Row {selected+1} · {anchor??'Estimated'}</strong>
        <span>{metres(distance)} · {pct(target)} target</span>
        <span className={pass?'covered':'below'}>{pass?<CircleCheck/>:<CircleAlert/>}{pass?'Meets target':'Below target'}</span>
      </div>
      <button aria-label="Next row" disabled={selected===rowCount-1} onClick={()=>select(selected+1)}><ArrowDown/></button>
    </div>
    <div className="heat-legend">
      <span><Check className="covered"/>Meets target</span><span><Minus className="below"/>Below target</span>
    </div>
  </div>
}

export function CoverageSummary({map,original,zoom}:{map:Heatmap;original:number;zoom:boolean}){
  const {covered,seats,bands}=map.coverage
  return <div className="coverage">
    <p role="status"><strong>{covered} of {rowCount}</strong> rows meet target</p>
    <div className="coverage-strip" aria-hidden="true">{bands.map(band=>
      <span key={band.index} className={band.pass?'covered':'below'}>{band.pass?<Check/>:<Minus/>}</span>)}
    </div>
    <p>{seats} of {rowCount*seatsPerRow} model seats{zoom&&(covered===original?' · No change':' · '+(covered-original)+' more '+(covered-original===1?'row':'rows'))}</p>
    <p className="coverage-note">Rows 1, 5 and 9 use room settings. Other distances are estimated between them.</p>
  </div>
}
