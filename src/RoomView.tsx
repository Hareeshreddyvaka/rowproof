import { useEffect, useRef, useState } from 'react'
import { CanvasTexture, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer, Mesh, InstancedMesh } from 'three'
import { auditorium } from './auditorium'
import type { Row } from './room'
import { FlatPreview } from './SlidePreview'

type Props = { slide: HTMLCanvasElement; row: Row; distanceRatio: number; reset: number }
const clamp=(v:number,limit:number)=>Math.min(limit,Math.max(-limit,v))

function createView(canvas:HTMLCanvasElement, initial:Props, fallback:()=>void){
  const renderer = new WebGLRenderer({canvas, antialias:true, powerPreference:'low-power'})
  const scene=new Scene()
  const screen=auditorium(scene)
  const camera=new PerspectiveCamera(50,1,.04,28)
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const pixelRatio=Math.min(window.devicePixelRatio,2)
  renderer.setPixelRatio(pixelRatio)
  let current=initial
  let pointer:{id:number;x:number;y:number}|null=null
  let yaw=0,pitch=0,frame=0
  const pose=(p:Props)=>{
    const z=[5.09,8.24,11.38][p.row]+clamp((p.distanceRatio-[1.5,3.5,5.5][p.row])*.6,.82)
    return {z,eye:1.72+(z-4.3)*.182,scale:Math.max(.65,Math.min(1.09,[1.5,3.5,5.5][p.row]/p.distanceRatio))}
  }
  const p=pose(initial)
  function render(){
    const h=Math.min(10.6,Math.max(8.6,12.38/camera.aspect))
    const vspan=Math.max(h*p.z/11.38,7.4/camera.aspect,5.48)
    const fov=Math.atan(vspan*.5/p.z)*360/Math.PI
    camera.fov=fov
    camera.position.set(0,p.eye,p.z)
    const center=3.43-vspan*(.065+.065*(p.z-5.1)/6.28)
    camera.lookAt(0,center,0)
    camera.rotateY(yaw)
    camera.rotateX(pitch)
    camera.updateProjectionMatrix()
    screen.scale.setScalar(Math.min(p.scale,vspan*.207,vspan*camera.aspect*.139))
    renderer.render(scene,camera)
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w || !h)return
    camera.aspect=w/h
    renderer.setSize(w,h,false)
    render()
  }
  function update(props:Props,first=false){
    const animate=first || props.row!==current.row || props.distanceRatio!==current.distanceRatio || props.reset!==current.reset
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
      yaw=from.yaw*(1-mix);pitch=from.pitch*(1-mix)
      render()
      if(t<1)frame=requestAnimationFrame(tick)
    }
    tick(start)
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=e=>{
    if(pointer?.id!==e.pointerId)return
    const speed=.95/Math.max(canvas.clientHeight,400)
    yaw=clamp(yaw+(e.clientX-pointer.x)*speed,.51)
    pitch=clamp(pitch+(e.clientY-pointer.y)*speed,.29)
    pointer.x=e.clientX;pointer.y=e.clientY;render()
  }
  canvas.onlostpointercapture=()=>{pointer=null}
  canvas.onkeydown=e=>{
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
  const latest=useRef(props)
  latest.current=props
  useEffect(()=>{
    if(flat)return
    try {view.current=createView(canvas.current!,latest.current,()=>setFlat(true))}
    catch {setFlat(true)}
    return ()=>{view.current?.dispose();view.current=null}
  },[flat])
  useEffect(()=>{view.current?.update(props)},[props])
  if(flat) return <FlatPreview {...props}/>
  return <canvas className="stage" ref={canvas} tabIndex={0} aria-label="3D auditorium. Drag or use arrow keys to look around. Home resets the view."/>
}
