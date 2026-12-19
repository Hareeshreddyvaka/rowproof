import { useEffect, useRef, useState } from 'react'
import { CanvasTexture, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer, Mesh, InstancedMesh, Vector3 } from 'three'
import { auditorium } from './auditorium'
import type { Row } from './room'
import { FlatPreview } from './SlidePreview'
import { HeatRows, type ProjectedRow } from './SeatHeatmap'
import { seatPosition, seatsPerRow, type Heatmap } from './heatmap'

type Props = { slide: HTMLCanvasElement; row: Row; distanceRatio: number; reset: number; map?: Heatmap }
const clamp=(v:number,limit:number)=>Math.min(limit,Math.max(-limit,v))

function createView(canvas:HTMLCanvasElement, initial:Props, fallback:()=>void, project:(rows:ProjectedRow[])=>void){
  const renderer = new WebGLRenderer({canvas, antialias:true, powerPreference:'low-power'})
  const scene=new Scene()
  const {screen,paintSeats}=auditorium(scene)
  const camera=new PerspectiveCamera(50,1,.04,48)
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const pixelRatio=Math.min(window.devicePixelRatio,2)
  renderer.setPixelRatio(pixelRatio)
  let current=initial
  let pointer:{id:number;x:number;y:number}|null=null
  let yaw=0,pitch=0,frame=0
  const pose=(p:Props)=>{
    const z=[5.09,8.24,11.38][p.row]+clamp((p.distanceRatio-[1.5,3.5,5.5][p.row])*.6,.82)
    return {z,eye:1.72+(z-4.3)*.182,scale:Math.max(.65,Math.min(1.09,[1.5,3.5,5.5][p.row]/p.distanceRatio)),overview:p.map?1:0}
  }
  const p=pose(initial)
  const overhead=new PerspectiveCamera(50,1,.04,48)
  overhead.position.set(0,19,18.7)
  overhead.lookAt(0,1.7,6.6)
  overhead.updateMatrixWorld()
  let offset=0
  function frameMap(w:number,h:number) {
    // Fit the screen and the nearest chairs between the floating controls.
    const top=w<=620?52:66,bottom=w<=620?92:106
    const front=new Vector3(0,5.32,0).applyMatrix4(overhead.matrixWorldInverse)
    const back=new Vector3(5.85,1.18,12.64).applyMatrix4(overhead.matrixWorldInverse)
    const high=front.y/-front.z,low=back.y/-back.z
    const focal=Math.min(w*.485*(-back.z)/back.x,Math.max(100,h-top-bottom)/(high-low))
    overhead.fov=2*Math.atan(h*.5/focal)*180/Math.PI
    offset=((high+low)*focal+top-bottom)/h
  }
  function alignRows(){
    if(!current.map)return
    const {clientWidth:w,clientHeight:h}=canvas
    const point=(row:number,column:number)=>{
      const {x,y,z}=seatPosition(row,column)
      return new Vector3(x,y+.79,z+.15).project(camera)
    }
    project(current.map.coverage.bands.map(({index})=>{
      // Trace both curved edges through the gaps between adjacent rows. A
      // rectangular hit area picks the wrong chair near the side aisles.
      const center=seatsPerRow/2-1
      const middle=point(index,center),edge=point(index,0)
      const height=(point(index-.5,center).y-point(index+.5,center).y)*h*1.08
      const width=Math.min(w,-edge.x*w*1.12)
      const boundary=(row:number)=>Array.from({length:seatsPerRow},(_,col)=>{
        const pt=point(row,col)
        const left=col===0?0:col===seatsPerRow-1?100:50+pt.x*w*50/width
        return left+'% '+(50+(middle.y-pt.y)*h*50/height)+'%'
      })
      const polygon=boundary(index-.5).concat(boundary(index+.5).reverse())
      return {top:(1-middle.y)*h/2,height,width,clipPath:'polygon('+polygon.join(',')+')'}
    }))
  }
  function render(){
    const h=Math.min(10.6,Math.max(8.6,12.38/camera.aspect))
    const vspan=Math.max(h*p.z/11.38,7.4/camera.aspect,5.48)
    const fov=Math.atan(vspan*.5/p.z)*360/Math.PI
    const mix=p.overview
    camera.fov=fov+(overhead.fov-fov)*mix
    camera.position.set(0,p.eye,p.z).lerp(overhead.position,mix)
    const center=3.43-vspan*(.065+.065*(p.z-5.1)/6.28)
    camera.lookAt(0,center,0)
    camera.rotateY(yaw)
    camera.rotateX(pitch)
    camera.quaternion.slerp(overhead.quaternion,mix)
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9]=offset*mix
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const scale=Math.min(p.scale,vspan*.207,vspan*camera.aspect*.139)
    screen.scale.setScalar(scale+(1-scale)*mix)
    renderer.render(scene,camera)
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w || !h)return
    camera.aspect=w/h
    frameMap(w,h)
    renderer.setSize(w,h,false)
    render()
    alignRows()
  }
  function update(props:Props,first=false){
    const switching=Boolean(props.map)!==Boolean(current.map)
    const animate=first || switching || props.row!==current.row || props.distanceRatio!==current.distanceRatio || props.reset!==current.reset
    if(props.map!==current.map || (first&&props.map))paintSeats(props.map)
    if (first||current.slide!==props.slide){
      const tex=new CanvasTexture(props.slide)
      tex.colorSpace=SRGBColorSpace
      tex.anisotropy=4
      screen.material.map?.dispose()
      screen.material.map=tex
    }
    current=props
    if (!animate){ render(); return }
    cancelAnimationFrame(frame)
    const start=performance.now(),from={...p,yaw,pitch},target=pose(props)
    function tick(now:number) {
      const t=first||motion.matches ? 1 : Math.min(1,Math.max(0,(now-start)/780))
      const mix=t*t*(3-2*t)
      p.z=from.z+(target.z-from.z)*mix
      p.eye=from.eye+(target.eye-from.eye)*mix
      p.scale=from.scale+(target.scale-from.scale)*mix
      p.overview=from.overview+(target.overview-from.overview)*mix
      yaw=from.yaw*(1-mix);pitch=from.pitch*(1-mix)
      render()
      if(t<1)frame=requestAnimationFrame(tick)
      else if(current.map)alignRows()
    }
    tick(start)
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||current.map)return
    canvas.setPointerCapture(e.pointerId)
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=e=>{
    if(current.map||pointer?.id!==e.pointerId)return
    const speed=.95/Math.max(canvas.clientHeight,400)
    yaw=clamp(yaw+(e.clientX-pointer.x)*speed,.51)
    pitch=clamp(pitch+(e.clientY-pointer.y)*speed,.29)
    pointer.x=e.clientX;pointer.y=e.clientY;render()
  }
  canvas.onlostpointercapture=()=>{pointer=null}
  canvas.onkeydown=e=>{
    if(current.map)return
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home'].includes(e.key))return
    e.preventDefault()
    if (e.key==='Home') {yaw=0;pitch=0}
    yaw=clamp(yaw+(e.key==='ArrowRight'?-.06:e.key==='ArrowLeft'?.06:0),.51)
    pitch=clamp(pitch+(e.key==='ArrowDown'?-.05:e.key==='ArrowUp'?.05:0),.29)
    render()
  }
  canvas.addEventListener('webglcontextlost',fallback)
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  update(initial,true);resize()
  return {update, dispose(){
    observer.disconnect();cancelAnimationFrame(frame)
    canvas.onpointerdown=canvas.onpointermove=canvas.onkeydown=canvas.onlostpointercapture=null
    canvas.removeEventListener('webglcontextlost',fallback)
    scene.traverse(obj=>{
      if (obj instanceof Mesh){
        obj.geometry.dispose();obj.material.map?.dispose();obj.material.dispose()
        if(obj instanceof InstancedMesh)obj.dispose()
      }
    })
    renderer.dispose()
  }}
}

export default function RoomView(props:Props) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const view=useRef<ReturnType<typeof createView>|null>(null)
  const [flat,setFlat]=useState(false)
  const [projection,project]=useState<ProjectedRow[]>([])
  const latest=useRef(props)
  latest.current=props
  useEffect(()=>{
    if(flat)return
    try {view.current=createView(canvas.current!,latest.current,()=>setFlat(true),project)}
    catch {setFlat(true)}
    return ()=>{view.current?.dispose();view.current=null}
  },[flat])
  useEffect(()=>{
    if(!props.map)project(previous=>previous.length?[]:previous)
    view.current?.update(props)
  },[props])
  if(flat) return <FlatPreview {...props}/>
  return <>
    <canvas className="stage" ref={canvas} tabIndex={props.map?-1:0}
      aria-label={props.map?'3D seat heatmap':'3D auditorium. Drag or use arrow keys to look around. Home resets the view.'}/>
    {props.map&&projection.length>0&&<HeatRows map={props.map} projection={projection}/>}
  </>
}
