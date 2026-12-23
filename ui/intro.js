(() => {
  const screen = document.getElementById('intro')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = screen.querySelector('canvas')
  const ctx = canvas.getContext('2d', {alpha:false})
  if (!ctx || reduced.matches) { screen.remove(); return }

  const skip = screen.querySelector('button')
  const mark = screen.querySelector('.boot-mark')
  const labels = {pt:'Pular',en:'Skip',es:'Saltar',fr:'Passer',ar:'تخطي'}
  const events = new AbortController()
  const options = {signal:events.signal}
  let frame, timeout, done=false, start, lastLang
  const finish = () => {
    if(done)return
    done=true
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    events.abort()
    document.body.classList.remove('booting')
    screen.remove()
  }
  screen.addEventListener('click',finish,options)
  document.addEventListener('keydown',event=>{
    if(['Escape','Enter',' '].includes(event.key)){
      event.preventDefault()
      event.stopPropagation()
      finish()
    }
  },{...options,capture:true})
  reduced.addEventListener('change',finish,options)
  timeout=setTimeout(finish,5200)
  document.body.classList.add('booting')


  // A moving camera looks along the open central aisle of a field of prisms.
  let w,h,f,x0,y0,sky
  function resize(){
    const scale=Math.min(devicePixelRatio||1,1920/innerWidth,1200/innerHeight)
    w=canvas.width=Math.round(innerWidth*scale)
    h=canvas.height=Math.round(innerHeight*scale)
    f=Math.min(w*.76,h*1.27)
    ctx.fillStyle="#010719"
    ctx.fillRect(0,0,w,h)
    x0=w*.5
    y0=h*.49
    sky=ctx.createRadialGradient(x0,y0,0,x0,y0,w*.64)
    ;['#194bad','#092965','#041338','#010719','#00030b'].forEach((color,i)=>sky.addColorStop([0,.14,.32,.64,1][i],color))
  }
  resize()
  window.addEventListener('resize',resize,options)
  const clamp=x=>Math.max(0,Math.min(1,x))
  const ease=x=>clamp(x)**2*(3-2*clamp(x))
  let seed=812
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const towers=[]
  for(let z=58;z>=3;z-=2.4){
    for(let i=7;i>=1;i--) for(const side of [-1,1]){
      towers.push({x:side*(i*2.3+rand()*.5),z:z+rand()*.55,
        top:1.1+rand()*5.6,half:.38+rand()*.34,tint:rand()})
    }
  }
  const dust=Array.from({length:470},()=>[rand()*42-21,rand()*19-9,rand()*55,rand()])
  function quad(a,b,c,d,fill,line){
    ctx.beginPath()
    ctx.moveTo(...a)
    for(const point of [b,c,d])ctx.lineTo(...point)
    ctx.closePath()
    ctx.fillStyle=fill
    ctx.fill()
    ctx.strokeStyle=line
    ctx.stroke()
  }
  function paint(ms){
    start??=ms
    const time=(ms-start)/1000
    if(time>=4.15){finish();return}
    if(lastLang!==document.documentElement.lang){
      lastLang=document.documentElement.lang
      skip.textContent=(labels[lastLang]||labels.en)+'  ·  Esc'
    }
    const glide=1-(1-clamp(time/3.65))**2
    const camZ=glide*22
    const camY=7.6-glide*4.1
    const camX=.8*Math.sin(glide*Math.PI*2)
    const fade=ease(time/.42)*(1-.77*ease((time-1.55)/1.15))
    ctx.fillStyle=sky
    ctx.fillRect(0,0,w,h)
    ctx.save()
    ctx.translate(x0,y0)
    ctx.rotate(.085*(1-glide))
    ctx.lineWidth=Math.max(.55,w/1900)
    for(const tower of towers){
      const {x,z,top,half,tint}=tower
      const depth=z-camZ
      if(depth<1.3||Math.abs(x-camX)-half>(depth+half)*w/(2*f))continue
      const project=(dx,y,dz)=>[(x+dx-camX)*f/(depth+dz),(camY-y)*f/(depth+dz)]
      const a=project(-half,top,-half),b=project(half,top,-half)
      const c=project(half,top,half),d=project(-half,top,half)
      const l=project(-half,-2,-half),r=project(half,-2,-half)
      ctx.globalAlpha=fade*clamp(1-depth/62)*.93
      const light=tint>.77?'#71f3ff':'#559bff'
      const fill=ctx.createLinearGradient(0,a[1],0,l[1])
      fill.addColorStop(0,tint>.77?'#126fbd':'#143c9b')
      fill.addColorStop(.32,'#071f58')
      fill.addColorStop(1,'#010921')
      quad(a,b,r,l,fill,'#2055a8')
      if(x>camX)quad(a,d,project(-half,-2,half),l,'#082869',light)
      else quad(b,c,project(half,-2,half),r,'#173d87',light)
      if(top<camY)quad(a,b,c,d,'#3271d8',light)
      ctx.fillStyle=light
      ctx.fillRect(a[0],a[1],b[0]-a[0],Math.max(1,8/depth))
    }
    ctx.globalCompositeOperation='lighter'
    for(const [x,y,z,k] of dust){
      const depth=(z-camZ+55)%55
      if(depth<1)continue
      const px=(x-camX)*f/depth, py=(y-time*k*.48)*f/depth
      const radius=Math.min(4,.4+23*k/depth)
      ctx.globalAlpha=clamp(1-depth/56)*(.45+.33*Math.sin(time*2+k*26))
      ctx.fillStyle=k>.6?'#abefff':'#498cff'
      ctx.beginPath()
      ctx.arc(px,py,radius,0,2*Math.PI)
      ctx.fill()
    }
    const reveal=ease((time-1.28)/.84)
    ctx.scale(1,.06+.32*reveal)
    const glow=ctx.createRadialGradient(0,0,0,0,0,f*.56)
    glow.addColorStop(0,'#d7ffff')
    glow.addColorStop(.16,'#329aff')
    glow.addColorStop(1,'#005aff00')
    ctx.globalAlpha=.15+.85*Math.sin(reveal*Math.PI)
    ctx.fillStyle=glow
    ctx.fillRect(-f,-f,2*f,2*f)
    ctx.restore()
    mark.style.opacity=reveal
    mark.style.transform='scale('+(.79+.21*reveal+.035*ease((time-2)/2))+')'
    screen.style.opacity=1-ease((time-3.45)/.7)
    frame=requestAnimationFrame(paint)
  }
  frame=requestAnimationFrame(paint)
})()
