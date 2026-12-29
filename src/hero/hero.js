// The render budgets describe this illustration, not hardware measurements.
export const plans = Object.freeze({
  saver:       {lines:8,  speed:.051, light:.38, fps:12},
  balanced:    {lines:17, speed:.095, light:.66, fps:30},
  performance: {lines:29, speed:.175, light:.96, fps:60},
});

export const pixelScale = (dpr, w, h) => Math.min(dpr || 1, 1.5, Math.sqrt(2500000 / Math.max(1,w*h)));
export function getContext(canvas) {
  try {return canvas?.getContext?.('2d') || null;} catch {return null;}
}
export const motionAllowed = ({context,visible,inView,reduced,paused}) =>
  Boolean(context && visible && inView && !reduced && !paused);

// Low-rate plans sleep between frames rather than waking on every display refresh.
export function makeClock({now,raf,caf,later,clear,paint}) {
  let frame=null, timer=null, rate=0, previous=null, due=0;
  function stop(){
    if(frame!==null) caf(frame);
    if(timer!==null) clear(timer);
    frame=timer=null; previous=null; rate=0;
  }
  function tick(stamp){
    frame=null;
    if(!rate) return;
    if(stamp>=due-1 || previous===null){
      paint(previous===null?0:Math.min(.2,Math.max(0,(stamp-previous)/1000)));
      previous=stamp;
      due=Math.max(due+1000/rate,stamp+1000/rate*.4);
    }
    const delay=due-now()-12;
    if(delay>5) timer=later(()=>{timer=null;frame=raf(tick)},delay);
    else frame=raf(tick);
  }
  return {stop,start(fps){
    if(rate===fps) return;
    stop(); rate=fps; due=now(); frame=raf(tick);
  }};
}

const mix = (a,b,t)=>a+(b-a)*t;
const clamp = t=>Math.min(1,Math.max(0,t));
export const duration = 760;
export const transitionFrom = (from,to,start,immediate=false)=>({from,to,start,immediate});
export function sampleTransition({from,to,start,immediate},now){
  const u=immediate?1:clamp((now-start)/duration);
  if(u===1)return {...to,pulse:null};
  const t=u*u*(3-2*u);
  return {lines:mix(from.lines,to.lines,t),light:mix(from.light,to.light,t),
    speed:mix(from.speed,to.speed,t),fps:mix(from.fps,to.fps,t),pulse:u};
}

// Illustrative workload snapshots, never readings from the visitor's device or benchmarks.
export const samples=Object.freeze({
  saver:{cpu:9,gpu:5,ram:39,disk:3}, balanced:{cpu:24,gpu:17,ram:46,disk:8},
  performance:{cpu:58,gpu:73,ram:54,disk:12}
});
export function syncControls(radios,key){for(const radio of radios)radio.checked=radio.value===key}

function cubic([a,b,c,d],t){const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d}
function geometry(w,h,box){
  const {left:l,right:r,top:t,bottom:b}=box, bh=b-t,bw=r-l;
  const compact=w<720;
  const terminals=[
    [l+1,t+bh*.70],[l+bw*.24,t+1],[r-1,t+bh*.32],[r-bw*.16,b-1]
  ];
  const paths=[];
  for(let bank=0;bank<4;bank++){
    const [ex,ey]=terminals[bank];
    for(let i=0;i<plans.performance.lines;i++){
      const n=(.05+i*.61803398875)%1, s=n-.5;
      const xx=[
        [-.06*w,.29*w,l-(compact?.12:.17)*w,ex],
        [(-.17+.95*n)*w,.39*w+n*.08*w,ex-.14*w,ex],
        [1.035*w,1.04*w,r+.09*w,ex],
        [(.58+.62*n)*w,(.70+.29*n)*w,ex+.04*w,ex]
      ][bank];
      const yy=[
        [h*(.58+.46*n),h*(1.12-.32*n),ey+h*(.07+.33*n),ey+s*9],
        [-h*.045,h*(-.03+.23*n),ey-h*(.18+.23*n),ey],
        [h*(-.05+.47*n),ey-h*(.46-.18*n),ey+h*(.15-.21*n),ey+s*7],
        [h*1.04,h*(.89+.14*n),ey+h*(.06+.20*n),ey]
      ][bank];
      const path=new Path2D();path.moveTo(xx[0],yy[0]);path.bezierCurveTo(xx[1],yy[1],xx[2],yy[2],xx[3],yy[3]);
      paths.push({xx,yy,path,i,bank,near:(i%4===0||i%7===2),depth:.35+(1-n)*.65});
    }
  }
  return {paths,terminals};
}

function stroke(ctx,path,color,alpha,width){
  ctx.strokeStyle=color;ctx.globalAlpha=clamp(alpha);ctx.lineWidth=width;ctx.stroke(path);
}
function segment(ctx,x,y,t,length,color,alpha,width){
  const path=new Path2D(),a=Math.max(0,t-length),m=(a+t)/2;
  path.moveTo(cubic(x,a),cubic(y,a));path.lineTo(cubic(x,m),cubic(y,m));path.lineTo(cubic(x,t),cubic(y,t));
  stroke(ctx,path,color,alpha,width);
}
// Static geometry is cached at resize. Only visible near-field conductors receive
// a multi-width optical bloom; no full-frame blur or separate animation loop.
function currents(ctx,w,h,field,p,time,pointer,colors){
  ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(pointer.x,pointer.y);
  for(const {path,xx,yy,i,bank,near,depth} of field.paths){
    const opacity=clamp(p.lines-i)*p.light*depth;if(!opacity)continue;
    if(near){
      stroke(ctx,path,colors.wire,opacity*.065,11);
      stroke(ctx,path,colors.wire,opacity*.22,4);
    }
    stroke(ctx,path,near?colors.bright:colors.wire,opacity*(near?.95:.64),near?1.5:.85);
    const t=(time*(.74+.11*(i%4))+i*.173+bank*.21)%1;
    if(near){
      segment(ctx,xx,yy,t,.045,colors.bright,opacity*.22,5);
      segment(ctx,xx,yy,t,.028,colors.core,opacity*.92,1.65);
      if(p.pulse!==null){
        const q=clamp(p.pulse*1.13-(i%4)*.045);
        const intensity=opacity*Math.sin(Math.PI*p.pulse);
        segment(ctx,xx,yy,q,.095,colors.bright,intensity*.50,8);
        segment(ctx,xx,yy,q,.075,colors.core,intensity,2.4);
      }
    }
  }
  for(const [x,y] of field.terminals){
    const radius=7+22*p.light;
    const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
    glow.addColorStop(0,colors.core);glow.addColorStop(.14,colors.bright);glow.addColorStop(1,colors.fade);
    ctx.fillStyle=glow;ctx.globalAlpha=p.light*.62;ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
    ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,1.6+p.light*1.2,0,Math.PI*2);ctx.fillStyle=colors.core;ctx.fill();
  }
  ctx.restore();
}

export function readPlan(picker){
  const radio=picker.querySelector('input:checked');
  return {key:radio.value,label:radio.parentElement.textContent.trim()};
}

function mount(hero){
  const picker=hero.querySelector('.plan-pick'), stateName=hero.querySelector('[data-state-name]');
  const field=hero.querySelector('.hero-field'),canvas=field.querySelector('canvas'),box=hero.querySelector('.demo-window');
  const button=hero.querySelector('.motion-button'),inner=hero.querySelector('.inner-pick');
  const radios=hero.querySelectorAll('input[type="radio"]'), meters=hero.querySelectorAll('[data-reading]');
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');
  let ctx=getContext(canvas), inView=true, paused=false, planKey='balanced', time=.32;
  let width=0,height=0,fieldKey='',geometryCache,colors={};
  let transition=transitionFrom(plans.balanced,plans.balanced,0,true);
  const target={x:0,y:0},pointer={x:0,y:0};
  function palette(){
    const css=getComputedStyle(root),bright=css.getPropertyValue('--secondary').trim();
    colors={wire:css.getPropertyValue('--primary').trim(),bright,fade:bright+'00',
      core:root.dataset.theme==='white'?'#153DAC':'#CFEFFF'};
  }
  function measure(){
    const r=field.getBoundingClientRect(),app=box.getBoundingClientRect();
    width=r.width;height=r.height;
    if(!ctx||!width||!height)return;
    const scale=pixelScale(devicePixelRatio,width,height),w=Math.max(1,Math.floor(width*scale)),h=Math.max(1,Math.floor(height*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.setTransform(w/width,0,0,h/height,0,0);
    const bounds={left:app.left-r.left,right:app.right-r.left,top:app.top-r.top,bottom:app.bottom-r.top};
    const key=[width,height,...Object.values(bounds)].join(',');
    if(key!==fieldKey){fieldKey=key;geometryCache=geometry(width,height,bounds)}
  }
  function paint(dt){
    if(!ctx || !width || !height)return;
    const p=sampleTransition(transition,performance.now());time=(time+dt*p.speed)%10000;
    pointer.x=mix(pointer.x,target.x,.14);pointer.y=mix(pointer.y,target.y,.14);
    currents(ctx,width,height,geometryCache,p,time,pointer,colors);
  }
  const clock=makeClock({now:()=>performance.now(),raf:cb=>requestAnimationFrame(cb),caf:id=>cancelAnimationFrame(id),
    later:(cb,ms)=>setTimeout(cb,ms),clear:id=>clearTimeout(id),paint});
  function sync(){
    const staticMode=reduced.matches||forced.matches;
    const active=motionAllowed({context:ctx,visible:!document.hidden,inView,reduced:staticMode,paused});
    button.hidden=!ctx||staticMode;
    if(button.hidden && document.activeElement===button) picker.querySelector(':checked')?.focus();
    button.toggleAttribute('data-paused',paused);
    button.title=button.getAttribute(paused?'data-play':'data-pause');button.setAttribute('aria-label',button.title);
    if(active){measure();hero.setAttribute('data-canvas','');clock.start(plans[planKey].fps)}
    else {clock.stop();transition=transitionFrom(plans[planKey],plans[planKey],0,true);hero.removeAttribute('data-canvas')}
  }
  function choose(group){
    const selected=readPlan(group), key=selected.key;
    if(key!==planKey){
      const now=performance.now(),instant=reduced.matches||forced.matches||paused||!ctx||!inView||document.hidden;
      transition=transitionFrom(sampleTransition(transition,now),plans[key],now,instant);planKey=key;
    }
    syncControls(radios,key);
    hero.dataset.plan=key;root.dataset.energyPlan=key;
    stateName.textContent=selected.label;
    for(const meter of meters){
      const reading=samples[key][meter.dataset.reading];meter.textContent=reading;
      meter.closest('div').querySelector('i').style.setProperty('--level',reading+'%');
    }
    sync();
  }
  picker.hidden=inner.hidden=hero.querySelector('.awake').hidden=false;
  for(const group of [picker,inner])group.addEventListener('change',()=>choose(group));
  button.addEventListener('click',()=>{paused=!paused;sync()});
  hero.addEventListener('pointermove',ev=>{
    if(ev.pointerType==='touch'||paused||reduced.matches)return;
    const r=field.getBoundingClientRect();
    target.x=Math.max(-8,Math.min(8,((ev.clientX-r.left)/r.width-.5)*4));
    target.y=Math.max(-8,Math.min(8,((ev.clientY-r.top)/r.height-.5)*4));
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{target.x=target.y=0});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);forced.addEventListener('change',sync);
  canvas.addEventListener('contextlost',event=>{event.preventDefault();ctx=null;sync()});
  canvas.addEventListener('contextrestored',()=>{ctx=getContext(canvas);sync()});
  new MutationObserver(palette).observe(root,{attributes:true,attributeFilter:['data-theme']});
  if('ResizeObserver' in window){const obs=new ResizeObserver(measure);obs.observe(field);obs.observe(box)}
  else window.addEventListener('resize',measure);
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(hero);
  palette();choose(picker);
}

if(typeof document!=='undefined'){
  const hero=document.querySelector('.hero[data-plan]');if(hero)mount(hero);
}
