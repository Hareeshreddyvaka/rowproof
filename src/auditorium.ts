import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { surface, noise } from './art'
import { rowCount, seatPosition, seatsPerRow, type Heatmap } from './heatmap'

type Ctx = CanvasRenderingContext2D
const PI = Math.PI
function glow(ctx: Ctx, x:number,y:number,w:number,h:number,color:string) {
  ctx.save()
  ctx.translate(x,y);ctx.scale(w,h)
  const fade = ctx.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,color+'f8');fade.addColorStop(.3,color+'75')
  fade.addColorStop(.65,color+'29');fade.addColorStop(1,color+'00')
  ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);ctx.restore()
}

function texture(ctx:Ctx,grain=0) {
  if (grain) {
    const rand=noise(),{width,height}=ctx.canvas
    const d=ctx.getImageData(0,0,width,height)
    for(let i=0;i<d.data.length;i+=4) {
      const m=1+(rand()-.5)*grain
      d.data[i]*=m;d.data[i+1]*=m;d.data[i+2]*=m
    }
    ctx.putImageData(d,0,0)
  }
  const tex=new T.CanvasTexture(ctx.canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

function frontWall(){
  const c=surface(2048,1024)
  c.fillStyle='#1b1414';c.fillRect(0,0,2048,1024)
  glow(c,1024,470,980,620,'#733e28')
  for(const x of [308,1740]) {
    glow(c,x,940,330,820,'#bd5622')
    glow(c,x,56,340,550,'#824728')
    glow(c,x,887,100,200,'#fd9838')
  }
  const rand=noise(402)
  for(let x=0;x<2048;x+=13) {
    c.fillStyle='#0c090bd9';c.fillRect(x,0,5,1024)
    c.fillStyle='#ffa26129';c.fillRect(x+5,0,1.5,1024)
    c.fillStyle='rgba(0,0,0,'+(rand()*.32)+')';c.fillRect(x+6,0,7,1024)
  }
  const v=c.createLinearGradient(0,0,0,1024)
  v.addColorStop(0,'#040308e8');v.addColorStop(.32,'#07040635')
  v.addColorStop(.82,'#01010402');v.addColorStop(1,'#030207f8')
  c.fillStyle=v;c.fillRect(0,0,2048,1024)
  c.shadowColor='#080508';c.shadowBlur=60;c.shadowOffsetY=28
  c.fillStyle='#0f0c0b';c.fillRect(461,183,1126,590)
  return texture(c,.22)
}

function sideWall(){
  const c=surface(3072,1344)
  c.fillStyle='#1a1312';c.fillRect(0,0,3072,1344)
  for(let i=0;i<7;i++){
    const x=i*460+195
    const panel=c.createLinearGradient(x-225,0,x+225,0)
    panel.addColorStop(0,'#0f0f15');panel.addColorStop(.1,'#29211f');panel.addColorStop(1,'#18131a')
    c.fillStyle=panel;c.fillRect(x-225,0,450,1344)
    glow(c,x,603,226,448,'#95431b')
    for(const s of [-1,1]){
      c.save()
      c.translate(x,612);c.scale(1,s)
      const g=c.createLinearGradient(0,60,0,533)
      g.addColorStop(0,'#ffd284ec');g.addColorStop(.25,'#ee802382')
      g.addColorStop(.72,'#f5862723');g.addColorStop(1,'#da751300')
      c.filter='blur(19px)'
      c.beginPath();c.moveTo(-19,46);c.lineTo(19,46);c.lineTo(158,535);c.lineTo(-158,535)
      c.fillStyle=g;c.fill();c.restore()
    }
    c.fillStyle='#080709';c.fillRect(x-17,564,34,98)
    c.fillStyle='#ffb55d';c.fillRect(x-14,568,28,4);c.fillRect(x-14,656,28,4)
    c.fillStyle='#b6835033';c.fillRect(x-225,0,4,1344)
  }
  for(let x=1;x<3072;x+=6){c.fillStyle='#08060844';c.fillRect(x,0,1.3,1344)}
  return texture(c,.28)
}

function ceiling(){
  const c=surface(2048,2048)
  c.fillStyle='#171417';c.fillRect(0,0,2048,2048)
  for(let i=0;i<18;i++){
    c.fillStyle='#080609';c.fillRect(0,i*128,2048,7)
    c.fillStyle='#35221a';c.fillRect(0,i*128+7,2048,2)
  }
  for(let x=0;x<2048;x+=256){c.fillStyle='#080609';c.fillRect(x,0,3,2048)}
  for(const x of [60,1988])glow(c,x,640,136,1800,'#935423')
  for(let y=64;y<2048;y+=384){
    for(const x of [195,640,1408,1853]){
      glow(c,x,y,110,99,'#69391b')
      glow(c,x,y,54,48,'#be7630')
      c.beginPath();c.arc(x,y,12,0,2*PI);c.fillStyle='#ffdc99';c.fill()
    }
  }
  return texture(c,.19)
}

// Static layers use baked light, leaving each camera move inexpensive on integrated GPUs.
export function auditorium(scene:T.Scene) {
  const batch:T.BufferGeometry[]=[]
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string) {
    const geo=new T.BoxGeometry(w,h,d)
    const rgb = new T.Color(color)
    const colors = []
    for(let i=0;i<24;i++){
      const f=[.64,.64,1.32,.42,1,.52][Math.floor(i/4)]
      colors.push(rgb.r*f,rgb.g*f,rgb.b*f)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    batch.push(geo.translate(x,y,z))
  }
  function panel(x:number,y:number,z:number,w:number,h:number,map:T.Texture,spin=0,tilt=0){
    const ob=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    ob.position.set(x,y,z);ob.rotation.set(tilt,spin,0)
    scene.add(ob)
    return ob
  }
  scene.background=new T.Color('#100d11')
  panel(0,3.2,-.24,11.8,6.4,frontWall())
  const side=sideWall()
  panel(-5.88,3.2,6.75,14.1,6.4,side,PI/2)
  panel(5.88,3.2,6.75,14.1,6.4,side,-PI/2)
  panel(0,6.36,6.7,11.8,14,ceiling(),0,PI/2)
  box(0,3.43,-.113,6.39,3.67,.19,'#080608')
  box(0,3.43,-.014,6.17,3.51,.02,'#19181b')
  const screen=panel(0,3.43,0,6.08,3.42,new T.Texture())
  const floor=surface(2048,384)
  floor.fillStyle='#281715';floor.fillRect(0,0,2048,384)
  for(const x of [310,1024,1738])glow(floor,x,95,490,391,'#c37b4f')
  const rand=noise(53)
  for(let i=0;i<4500;i++){
    floor.fillStyle='rgba(25,8,5,'+rand()*.18+')'
    floor.fillRect(rand()*2048,rand()*384,rand()*450,1)
  }
  for(let y=0;y<384;y+=32){floor.fillStyle='#23110d88';floor.fillRect(0,y,2048,2)}
  panel(0,.57,1.08,11.75,2.65,texture(floor,.15),0,-PI/2)
  box(0,.281,1.05,11.8,.56,2.69,'#231615')
  box(0,.536,2.42,11.8,.036,.08,'#884a2b')
  for(const s of [-1,1]){
    box(s*5.77,6.18,6.6,.24,.36,14,'#100d10')
    box(s*5.70,5.98,6.6,.036,.042,14,'#ffbf78')
    box(s*5.46,2.84,-.11,.12,5.9,.11,'#55311f')
    box(s*5.35,2.84,-.08,.014,5.8,.05,'#f89840')
    box(s*4.28,.42,2.43,3.18,.029,.05,'#ff9c47')
    for(let j=0;j<3;j++) {
      box(s*3.25,.074+j*.135,3.11-j*.26,1.14,.147,.37,'#351f18')
      box(s*3.25,.114+j*.135,3.31-j*.26,1.13,.017,.02,'#ffad53')
    }
    // Recessed column loudspeakers
    box(s*3.67,3.22,.02,.32,1.48,.29,'#100e10')
    for(let i=0;i<6;i++)box(s*3.67,2.63+i*.238,.172,.262,.222,.06,'#211b1a')
    for(let i=0;i<6;i++){
      const x=s*(.52+i*.956)
      box(x,5.75,.16,.154,.21,.345,'#100d0d')
      box(x,5.672,.34,.115,.026,.024,'#ffddb8')
    }
  }
  box(0,5.86,.10,10.4,.046,.04,'#37251b')
  box(0,0,7,11.8,.038,13.95,'#1b1517')
  box(0,.42,2.43,5.37,.029,.05,'#ffad55')
  for(let j=0;j<10;j++){
    const rise=j*.157, z=3.51+j*1.05
    box(0,rise-.103,z,11.76,.22,1.07,'#251a1c')
    box(0,rise+.016,z,.94,.018,1.05,'#3b2724')
    for(const s of [1,-1]) {
      box(s*.422,rise+.037,z-.03,.034,.04,.57,'#ffba66')
      box(s*.419,rise+.031,z-.03,.094,.014,.66,'#995628')
      box(s*.29,rise+.034,z+.502,.32,.013,.032,'#cd8649')
      box(s*3.25,rise+.019,z-.516,1.09,.023,.058,'#b67444')
      box(s*3.25,rise-.04,z-.54,.77,.038,.012,'#ffc370')
      box(s*3.25,rise+.016,z-.396,1.09,.007,.19,'#784327')
    }
  }
  scene.add(new T.Mesh(mergeGeometries(batch),new T.MeshBasicMaterial({vertexColors:true})))
  batch.forEach(g=>g.dispose())
  const paintSeats=addChairs(scene)
  return {screen,paintSeats}
}

function addChairs(scene:T.Scene){
  const cloth=surface(128,128),rnd=noise(857)
  cloth.fillStyle='#dfdbdc';cloth.fillRect(0,0,128,128)
  for(let i=0;i<128;i+=2){cloth.fillStyle='#4a190d26';cloth.fillRect(0,i,128,1)}
  const weave=texture(cloth,.38)
  weave.wrapS=weave.wrapT=T.RepeatWrapping; weave.repeat.set(3,4)
  const mat=new T.MeshBasicMaterial({map:weave,vertexColors:true})
  const cushion:T.BufferGeometry[]=[]
  const mapShading:number[]=[]
  function pad(w:number,h:number,d:number,x:number,y:number,z:number,r:number,base:string,light:string,back=false){
    const geo=new RoundedBoxGeometry(w,h,d,2,r)
    const vert=geo.attributes.position,normal=geo.attributes.normal
    const colors:number[]=[]
    for(let i=0;i<vert.count;i++){
      const vx=vert.getX(i),vy=vert.getY(i),vz=vert.getZ(i)
      const ny=normal.getY(i),nx=normal.getX(i),nz=normal.getZ(i)
      const pos=vy/h+.5
      const edge=Math.max(0,ny)*.95 + Math.abs(nx)*.14 + Math.max(0,-nz)*.6
      const grad=(.3+.7*pos)*Math.min(1,edge)
      const rgb=new T.Color(base).lerp(new T.Color(light),grad)
      rgb.multiplyScalar((.09+.91*pos**1.8)*(.84+.16*Math.cos(vx/w*5)))
      colors.push(rgb.r,rgb.g,rgb.b)
      // Keep the upholstery highlights and dark armrests when applying row colors.
      const fabric=w>.5
      const shade=fabric ? (.14+.61*pos**1.6+.83*grad)*(.86+.14*Math.cos(vx/w*5)) : .018+.07*grad
      mapShading.push(shade,shade,shade)
      if(back)vert.setXYZ(i,vx*(.94+.06*pos),vy-.038*(vx/w*2)**4,vz-.045*(vx/w*2)**2+vy*.124)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.translate(x,y,z)
    cushion.push(geo)
  }
  pad(.43,.5,.33,0,.27,0,.05,'#181012','#412426')
  pad(.586,.16,.513,0,.478,-.113,.065,'#571912','#ff7436')
  pad(.626,.826,.166,0,.728,.17,.081,'#a3331d','#ff8a39',true)
  pad(.598,.788,.119,0,.732,.201,.056,'#682118','#e35729',true)
  pad(.553,.749,.099,0,.719,.223,.049,'#78271c','#d65f30',true)
  for(const s of [-1,1]){
    pad(.072,.402,.41,s*.328,.40,-.057,.033,'#0b090b','#442426')
    pad(.086,.095,.524,s*.328,.644,-.105,.038,'#1a0d0f','#aa6849')
  }
  const geo=mergeGeometries(cushion)
  cushion.forEach(g=>g.dispose())
  const seats=new T.InstancedMesh(geo,mat,rowCount*seatsPerRow)
  const temp=new T.Object3D()
  let n=0
  for(let row=0;row<rowCount;row++){
    for(let i=0;i<seatsPerRow;i++){
      const {x,y,z}=seatPosition(row,i)
      temp.position.set(x,y,z)
      temp.rotation.y=x*.026
      temp.updateMatrix()
      seats.setMatrixAt(n,temp.matrix)
      const light=(1-.082*row)*(.7+.25*rnd())*(Math.abs(x)>3.5?.69:1)
      seats.setColorAt(n++,new T.Color(light,light*.82,light*.84))
    }
  }
  scene.add(seats)
  const originalColors=geo.getAttribute('color').array.slice()
  const neutral=new Float32Array(mapShading)
  const lighting=seats.instanceColor!.array.slice()
  let colored=false
  return (map: Heatmap | undefined)=>{
    // Reuse the buffers so toggling views never allocates another GPU mesh.
    if(colored!==Boolean(map)){
      colored=Boolean(map)
      const color=geo.getAttribute('color')
      color.array.set(map ? neutral : originalColors)
      color.needsUpdate=true
    }
    if(map) {
      for(const band of map.coverage.bands) {
        const tint=new T.Color(band.pass?'#48e5b7':'#ff7955')
        if(band.index===map.selected)tint.multiplyScalar(1.65)
        for(let i=0;i<seatsPerRow;i++)seats.setColorAt(band.index*seatsPerRow+i,tint)
      }
    } else seats.instanceColor!.array.set(lighting)
    seats.instanceColor!.needsUpdate=true
  }
}
