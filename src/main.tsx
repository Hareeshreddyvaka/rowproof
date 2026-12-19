import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Box, CheckCircle2, ChevronDown, CircleHelp, Columns2, Download, Expand, Focus, Info, Maximize,
  Minimize, Mouse, MoveHorizontal, Presentation, RotateCcw, ScanLine, Share2, SlidersHorizontal,
  TriangleAlert, Upload, X, Armchair, Ruler, MonitorPlay, ArrowLeft, Image as ImageIcon, Grid3X3,
} from 'lucide-react'
import { example } from './art'
import { parseRoom, pct, presets, roomHash, rows, targetFor, type Room, type Row } from './room'
import { downloadCanvas, makeCloseUp, type Slide } from './slides'
import { Help, Modal, RoomForm, Sharing } from './Dialogs'
import { SlideEditor } from './SlideEditor'
import { FlatPreview, Preview } from './SlidePreview'
import { meetsTarget, middleIndex, rowCoverage, rowCount } from './heatmap'
import { HeatControls, CoverageSummary } from './SeatHeatmap'
import { SlideComparison } from './SlideComparison'
import { RoomTest } from './RoomTest'
import '@fontsource-variable/inter'
import './style.css'

// Keep editing and export available even if a cached page requests a retired 3D bundle.
// Opening a dialog leaves the camera and screen unchanged. Avoid a new WebGL draw.
const RoomView=memo(lazy<typeof import('./RoomView').default>(()=>
  import('./RoomView').catch(()=>({default:FlatPreview}))
))
const sample=example()
type Panel='Room setup'|'Room test'|'How it works'|'Share room'|'Upload slide'|'Edit measurement'|'Slide preview'|'Compare slides'

function Simulator(){
  const [room,setRoom]=useState<Room>(()=>parseRoom(location.hash)??presets[0])
  const [row,setRow]=useState<Row>(2)
  const [slide,setSlide]=useState<Slide>(sample)
  const [panel,setPanel]=useState<Panel>()
  const [cropTarget,setCropTarget]=useState<number>()
  const zoom=cropTarget!==undefined
  const [overview,setOverview]=useState(false)
  const [selected,select]=useState(rowCount-1)
  const [reset,setReset]=useState(0)
  const [wide,setWide]=useState(false)
  const [invalid,setInvalid]=useState(()=>!!location.hash&&!parseRoom(location.hash))
  const stage=useRef<HTMLElement>(null)
  const close=()=>setPanel(undefined)
  const distance=room.distances[row]
  const target=targetFor(distance,room.height)!
  // Changing seats should test the same crop that would be exported.
  const image=useMemo(()=>cropTarget===undefined?slide:makeCloseUp(slide,cropTarget),[slide,cropTarget])
  const base=slide.glyphPx*100/slide.canvas.height
  const value=image.glyphPx*100/image.canvas.height
  const pass=meetsTarget(value,target)
  const map=useMemo(()=>overview?{coverage:rowCoverage(room,value),selected,select}:undefined,[overview,room,value,selected])
  const fullTarget=targetFor(room.distances[2],room.height)!
  const needsCrop=!zoom&&!(map?meetsTarget(value,fullTarget):pass)
  function toggleMap(){
    if(!overview)select(row*middleIndex)
    setOverview(!overview)
  }
  const warning='warning' in image?image.warning:undefined
  const range=Math.max(4,target*1.33,value*1.18)
  const showWide=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(wide) setWide(false)
      else await stage.current?.requestFullscreen()
    }catch { setWide(!wide) }
  }
  useEffect(()=>{
    const fs=()=>setWide(document.fullscreenElement===stage.current)
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'&&!document.fullscreenElement)setWide(false)
    }
    const change=()=>{
      const next=parseRoom(location.hash)
      setPanel(undefined)
      setOverview(false)
      setInvalid(!!location.hash&&!next)
      setRoom(next??presets[0]);setCropTarget(undefined);setRow(2)
    }
    document.addEventListener('fullscreenchange',fs)
    document.addEventListener('keydown',key)
    window.addEventListener('hashchange',change)
    return ()=>{
      document.removeEventListener('fullscreenchange',fs)
      document.removeEventListener('keydown',key)
      window.removeEventListener('hashchange',change)
    }
  },[])
  function applyRoom(next:Room) {
    window.history.replaceState(null,'',location.pathname+roomHash(next))
    setInvalid(false);setRoom(next);setCropTarget(undefined);setReset(n=>n+1);close()
  }
  function applySlide(next:Slide){setSlide(next);setCropTarget(undefined);close()}
  return <>
    <header className="mast">
      <h1><img src="/rowproof.svg" alt="" width="34" height="34"/>RowProof</h1>
      <nav aria-label="Workspace">
        <button className="selected" aria-current="page" onClick={()=>{setOverview(false);setReset(n=>n+1)}}><Box/> Simulator</button>
        <button onClick={()=>setPanel('Room setup')}><SlidersHorizontal/> Room setup</button>
        <button onClick={()=>setPanel('Room test')}><MonitorPlay/> Room test</button>
      </nav>
      <div className="utilities">
        <button className="icon-btn" aria-label="How it works" title="How it works" onClick={()=>setPanel('How it works')}><CircleHelp/></button>
        <button className="line-btn share" onClick={()=>setPanel('Share room')}><Share2/>Share room</button>
      </div>
    </header>
    <main className="workspace">
      <section className={'view'+(wide?' wide':'')+(map?' heat-view':'')} ref={stage} aria-label="Auditorium simulator">
        <Suspense fallback={<div className="loading">Preparing auditorium…</div>}>
          <RoomView slide={image.canvas} row={row} reset={reset} distanceRatio={distance/room.height} map={map}/>
        </Suspense>
        <div className="vignette"/>
        <div className="hud">
          {!wide&&<button className="venue glass" title="Change room" onClick={()=>setPanel('Room setup')}><Presentation/><span>{room.name}</span><ChevronDown/></button>}
          <button className="heat-toggle glass" aria-label={map?'Seat view':'Seat heatmap'} onClick={toggleMap}>
            {map?<><Armchair/>Seat view</>:<><Grid3X3/>Heatmap</>}
          </button>
          <div className="tools glass">
            {!map&&<button className="reset" aria-label="Reset camera" title="Reset camera" onClick={()=>setReset(n=>n+1)}><RotateCcw/></button>}
            <button aria-label={wide?'Exit fullscreen':'Fullscreen'} title={wide?'Exit fullscreen':'Fullscreen'} onClick={showWide}>{wide?<Minimize/>:<Maximize/>}</button>
          </div>
        </div>
        {invalid&&<div className="invalid" role="alert">Invalid room link. Showing the lecture hall.<button aria-label="Dismiss" onClick={()=>setInvalid(false)}><X/></button></div>}
        {map?<HeatControls map={map}/>:<div className="camera-controls">
          <div className="seat-picker glass" role="group" aria-label="Select a viewing row">
            {rows.map((name,i)=><button key={name} aria-pressed={row===i} onClick={()=>{
              setRow(i as Row);setReset(n=>n+1)
            }} title={name+' row · '+room.distances[i]+' m'}><Armchair/>{name}<span>{Number(room.distances[i].toFixed(2))} m</span></button>)}
          </div>
          <div className="drag-hint"><Mouse/><span>Drag to look around</span></div>
        </div>}
      </section>
      <aside className="inspector" aria-label="Slide inspector">
        <div className="source">
          <div className="inline"><h2>{zoom?'Close-up':'Your slide'}</h2>
            {slide===sample?<span className="subtle">Sample</span>:
              <button className="minor" onClick={()=>applySlide(sample)}>Use sample</button>}
          </div>
          <button className="preview" aria-label="Enlarge slide" title="Enlarge slide" onClick={()=>setPanel('Slide preview')}>
            <Preview image={image.canvas}/><span><Expand/></span>
          </button>
          <div className="slide-buttons">
            <button className="line-btn" onClick={()=>setPanel('Upload slide')}><Upload/>Upload slide</button>
            <button className="line-btn" aria-label="Edit measurement" title="Edit measurement" onClick={()=>setPanel('Edit measurement')}><ScanLine/></button>
          </div>
        </div>
        <div className="results">
          <div className="inline"><h2>{map?'Seat heatmap':'Readability'}</h2>
            <button className="info" aria-label="About readability" onClick={()=>setPanel('How it works')}><Info/></button>
          </div>
          {map?<CoverageSummary map={map} original={rowCoverage(room,base).covered} zoom={zoom}/>:<div className={'result '+(pass?'pass':'')} aria-live="polite">
            <div className="result-title">{pass?<CheckCircle2/>:<TriangleAlert/>}{pass?'Meets target':'Text too small'}</div>
            <p>{warning||(pass?'The measured detail meets the size target for the '+rows[row].toLowerCase()+' row.':'The measured detail may be hard to read from the '+rows[row].toLowerCase()+' row.')}</p>
          </div>}
          {map&&warning&&<p className="map-warning">{warning}</p>}
          <div className="metrics">
            <div><div className="metric-label"><Ruler/>Text height</div><strong>{pct(value)}</strong></div>
            <div><div className="metric-label"><Focus/>{map?'Back row target':'Target'}</div><strong>{pct(map?fullTarget:target)}</strong></div>
          </div>
          {map?<p className="map-minimum">For all rows, aim for at least <strong>{Math.ceil(fullTarget*slide.canvas.height/100)} px</strong> per letter.</p>:
          <div className="gauge" aria-hidden="true"><span className={pass?'good':''} style={{width:value/range*100+'%'}}/><i style={{left:target/range*100+'%'}}/></div>}
          <button className="minor measure" onClick={()=>setPanel('Edit measurement')}><MoveHorizontal/>{slide.glyphPx} px {zoom?'source ':''}measurement <span>Edit</span></button>
        </div>
        <div className="actions">
          {zoom&&<div className="slide-views">
            <button className="compare" onClick={()=>setCropTarget(undefined)}><ArrowLeft/>View original</button>
            <button className="compare" onClick={()=>setPanel('Compare slides')}><Columns2/>Compare slides</button>
          </div>}
          {needsCrop?<button className="action" onClick={()=>{setCropTarget(map?fullTarget:target);setReset(n=>n+1)}}><Focus/>Create close-up</button>:
            <button className="action" onClick={()=>downloadCanvas(image.canvas,zoom?'RowProof-close-up.png':'RowProof-slide.png')}><Download/>{zoom?'Download close-up':'Download slide'}</button>}
          <div className="private"><svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="4" y="8" width="12" height="10" rx="2"/><path d="M6 8V6a4 4 0 1 1 8 0v2"/></svg>Slides stay on your device</div>
        </div>
      </aside>
    </main>
    {panel&&<Modal title={panel} close={close} cls={panel==='Compare slides'?'comparison-dialog':panel==='Room test'?'test-dialog':panel==='Slide preview'?'large-dialog':panel==='Upload slide'||panel==='Edit measurement'?'editor-dialog':''}>
      {panel==='Compare slides'&&<SlideComparison original={slide.canvas} closeUp={image.canvas} before={base} after={value}
        target={map?.coverage.bands[selected].target??target} row={map?'Row '+(selected+1):rows[row]+' row'} close={close}/>}
      {panel==='Room setup'&&<RoomForm room={room} apply={applyRoom} close={close}/>}
      {panel==='Room test'&&<RoomTest room={room} startRow={row} basePercent={base} onClose={close}/>}
      {panel==='Share room'&&<Sharing room={room} close={close}/>}
      {panel==='How it works'&&<Help close={close}/>}
      {(panel==='Upload slide'||panel==='Edit measurement')&&<SlideEditor initial={panel==='Edit measurement'?slide:undefined} onClose={close} onApply={applySlide}/>}
      {panel==='Slide preview'&&<div className="big-preview"><div className="dialog-head"><h2><ImageIcon/>{slide.name}</h2><button className="icon-btn" onClick={close} aria-label="Close"><X/></button></div><Preview image={image.canvas}/></div>}
    </Modal>}
  </>
}
createRoot(document.getElementById('root')!).render(<Simulator/>)
