import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, Check, Copy, Ruler, X } from 'lucide-react'
import { presets, roomError, roomHash, rows, type Room } from './room'

export function Modal({title,cls='',close,children}:{title:string;cls?:string;close:()=>void;children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog className={'dialog '+cls} aria-label={title} ref={dialog}
    onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===dialog.current)close()}}><div>{children}</div></dialog>
}
type Base={close:()=>void}
function Heading({title,close}:Base & {title:string}){
  return <div className="dialog-head"><h2>{title}</h2><button type="button" className="icon-btn" onClick={close} aria-label="Close"><X/></button></div>
}

export function RoomForm({room,apply,close}:Base & {room:Room;apply:(room:Room)=>void}){
  const [draft,set]=useState(room)
  const [error,setError]=useState('')
  return <form className="dialog-body" onSubmit={e=>{
    e.preventDefault()
    if (roomError(draft))return setError(roomError(draft))
    apply({...draft,name:draft.name.trim()})
  }}>
    <Heading title="Room setup" close={close}/>
    <p>Choose a starting point or measure your space. Use the height of the projected image, excluding black bars.</p>
    <div className="preset-row">{presets.map(r=><button type="button" key={r.name} aria-pressed={r.name===draft.name}
      onClick={()=>{set(r);setError('')}}>{r.name}</button>)}</div>
    <label>Room name<input value={draft.name} maxLength={48} required onChange={e=>set({...draft,name:e.target.value})}/></label>
    <label>Projected image height (m)<input type="number" step="any" min=".1" max="300" value={draft.height||''} required onChange={e=>set({...draft,height:Number(e.target.value)})}/></label>
    <h3>Distance from screen (m)</h3>
    <div className="numbers">{rows.map((row,i)=><label key={row}>{row} row
      <input type="number" step="any" min=".1" max="300" value={draft.distances[i]||''} required onChange={e=>{
        const distances=structuredClone(draft.distances)
        distances[i]=Number(e.target.value)
        set({...draft,distances})
      }}/></label>)}</div>
    {error&&<p role="alert">{error}</p>}
    <button className="action" type="submit"><Check/>Apply room</button>
  </form>
}

export function Sharing({room,close}:Base & {room:Room}){
  const [message,set]=useState('')
  const field=useRef<HTMLInputElement>(null)
  const url=location.origin+location.pathname+roomHash(room)
  return <div className="dialog-body">
    <Heading title="Share room" close={close}/>
    <p>Send speakers a copy of your room settings. Their slides and test results stay on their devices.</p>
    <h3>{room.name}</h3>
    <p>{room.height} m image height · {room.distances.join(' / ')} m row distances</p>
    <label>Room link<input ref={field} readOnly value={url} onFocus={e=>e.target.select()}/></label>
    {['localhost','127.0.0.1'].includes(location.hostname)&&<p className="hint">This preview link only works on this computer.</p>}
    <button className="action" onClick={async()=>{
      try { await navigator.clipboard.writeText(url);set('Copied') }
      catch {field.current?.select();set('Selected. Copy the link to share.')}
    }}>{message==='Copied'?<Check/>:<Copy/>}<span role="status">{message||'Copy room link'}</span></button>
  </div>
}
export function Help({close}:Base){
  return <section className="dialog-body help">
    <Heading title="How RowProof works" close={close}/>
    <h3>1. Set the room</h3><p>Choose a preset or enter the active image height and distances in metres. Try the front, middle and back rows. Drag to look around, or use the arrow keys and Home.</p>
    <h3>2. Check one detail</h3><p>Upload a PNG, JPEG or WebP slide. Mark a region and measure a capital letter or digit. The sample checks the digits in the workshop code.</p>
    <h3>Explore the heatmap</h3><p>Select Heatmap and choose a row. Rows 1, 5 and 9 use your front, middle and back distances. The six rows between them assume equal spacing within each section. Each row uses one distance for all 14 model seats. The colors show whether the measured letter meets the size target. Viewing angles and individual eyesight can affect what people read.</p>
    <h3>3. Make a close-up</h3><p>If the text falls below the row’s target, create a close-up. Choose Compare slides and drag the divider to check the change. Export the crop as an extra slide to keep the original for context.</p>
    <h3>4. Test with people</h3><p>The view is illustrative. The estimate uses the basic viewing bands and cannot predict individual vision, glare or contrast. Project the room test for a real comparison.</p>
    <a href="https://www.avixa.org/resources/display-image-size-calculators/learn-more-about-display-size" target="_blank" rel="noreferrer">AVIXA sizing reference <ArrowUpRight/></a>
    <h3>Hosting costs</h3>
    <p>RowProof runs on AWS Amplify Basic at $0 per month. On December 18, 2026, AWS showed no separate Amplify charge. December billing is provisional.</p>
    <a href="https://github.com/Hareeshreddyvaka/rowproof/blob/main/HOSTING.md" target="_blank" rel="noreferrer">View usage and cost record <ArrowUpRight/></a>
    <button onClick={close} className="action"><Ruler/>Back to simulator</button>
  </section>
}
