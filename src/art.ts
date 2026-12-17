import type { Slide } from './slides'

export function noise(seed = 117) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
}

export function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', { willReadFrequently: true })!
}

// A deterministic, full-resolution sample. All pixels, including the landscape,
// are generated here, so it also works with no photo hosts or external fonts.
export function example(): Slide {
  const ctx = surface(1920,1080)
  const random = noise()
  const sky = ctx.createRadialGradient(1390,464,50,1390,450,1540)
  ;['#ffdda0','#ff9b56','#e25e39','#923d38','#342234'].forEach((s,i) => sky.addColorStop(i/4,s))
  ctx.fillStyle = sky
  ctx.fillRect(0,0,1920,1080)
  ctx.fillStyle = '#fff1c8'
  ctx.beginPath()
  ctx.arc(1390,424,205,0,Math.PI*2)
  ctx.fill()
  for (let i=0;i<165;i++) {
    ctx.fillStyle = 'rgba(255,205,162,' + random() * .12 + ')'
    ctx.beginPath()
    ctx.ellipse(random()*1920,random()*450+110,random()*164+10,random()*4,-.034,0,2*Math.PI)
    ctx.fill()
  }
  const layers = [
    ['#e88050','#ffb362'], ['#cf5531','#ff9961'], ['#9a3530','#ea6e42'],
    ['#662432','#bf4740'], ['#3a2130','#893036'], ['#1e1b2d','#492034'], ['#100f20','#141427'],
  ]
  layers.forEach(([a,b],i)=>{
    const path = Array.from({length:1921},()=>0)
    for (let span=500;span>1;span=Math.floor(span/2)) {
      let start = random()-.5
      for (let j=0;j<1921;j+=span) {
        const end = random()-.5
        for (let k=j;k<Math.min(j+span,1921);k++) {
          path[k]+=(start+(end-start)*(k-j)/span)*Math.pow(span,.76)*1.16
        }
        start=end
      }
    }
    const grad=ctx.createLinearGradient(0,295+i*86,0,620+i*86)
    grad.addColorStop(0,a)
    grad.addColorStop(1,b)
    ctx.fillStyle=grad
    ctx.beginPath()
    ctx.moveTo(0,1080)
    for(let x=0;x<=1920;x++){
      const y=340+i*100+path[x]+Math.sin((x/260)+i*2)*62+Math.sin((x/505)-1)*79 - Math.abs(x-1150)*.08
      ctx.lineTo(x,y)
      if (i>=4 && random()>.67) {
        const h=random()*(i-3)**2*4
        ctx.lineTo(x+1,y-h)
        ctx.lineTo(x+3,y+2)
      }
    }
    ctx.lineTo(1920,1080);ctx.fill()
  })
  const shade = ctx.createLinearGradient(0,490,1360,300)
  shade.addColorStop(0,'#12101ed9')
  shade.addColorStop(.6,'#23121c69')
  shade.addColorStop(1,'#180b1100')
  ctx.fillStyle=shade
  ctx.fillRect(0,0,1920,1080)
  const img = ctx.getImageData(0,0,1920,1080)
  for(let i=0;i<img.data.length;i+=4) {
    const d=(random()-.5)*17
    for(let k=0;k<3;k++) img.data[i+k]+=d
  }
  ctx.putImageData(img,0,0)
  ctx.fillStyle = '#fff7e9'
  ctx.font='bold 26px Arial'
  ctx.letterSpacing='7px'
  ctx.fillRect(132,218,83,4)
  ctx.fillText('FIELD NOTES    /    01',246,229)
  ctx.font='normal 174px Georgia, serif'
  ctx.letterSpacing='-7px'
  ctx.fillText('Beyond the',118,469)
  ctx.fillText('Horizon',118,642)
  ctx.letterSpacing='0px'
  ctx.font='bold 27px Arial'
  const glyphPx=Math.round(ctx.measureText('7').actualBoundingBoxAscent)
  ctx.fillText('Workshop code     /     7264',134,844)
  return { canvas:ctx.canvas, name:'Beyond the Horizon',glyphPx, region:{ x:115, y:791, width:441, height:88 } }
}
