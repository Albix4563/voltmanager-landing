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
function cubic(points, t) {
  const [a,b,c,d]=points, u=1-t;
  return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
}

// Each cable is an individually curved path from outside the stage to a terminal
// on the app window. The same geometry positions the travelling packets on it.
function currents(ctx, width, height, anchor, plan, time, pointer, colors) {
  ctx.clearRect(0,0,width,height);
  const x = anchor.x, y = anchor.y;
  for(let bank=0;bank<2;bank++) {
    const dir=bank?-1:1;
    const source=bank?width*1.07:-width*.06;
    for(let i=0;i<plan.lines;i++){
      const n=(i+.5)/plan.lines, spread=n-.5;
      const bend=Math.sin(n*Math.PI*1.35+.3);
      const px=[source,source+dir*width*(.23+.13*bend)+pointer.x, x-dir*width*(.32-.09*bend),x];
      const py=[height*(bank?(-.26+1.54*n):(1.26-1.6*n)),y+(bank?1:-1)*height*(spread*2.35+.11*bend)+pointer.y,
        y+(bank?-1:1)*height*(.35+.31*spread)*Math.sin(n*Math.PI*1.12+.2),y+spread*10];
      ctx.globalAlpha=plan.light*(.37+.53*bend*bend);
      ctx.strokeStyle=i%3===0?colors.bright:colors.wire;
      ctx.lineWidth=i%5===0?1.6:.85;
      ctx.beginPath();ctx.moveTo(px[0],py[0]);ctx.bezierCurveTo(px[1],py[1],px[2],py[2],px[3],py[3]);ctx.stroke();
      // A restrained bright front and tapering tail travel into the terminal.
      const t=(time*(.8+.28*(i%3))+i*.618+bank*.27)%1;
      if(t<.025) continue;
      ctx.globalAlpha=plan.light*(.68+.3*bend*bend);
      ctx.strokeStyle=colors.bright;ctx.lineWidth=1.65;
      ctx.beginPath();ctx.moveTo(cubic(px,t-.024),cubic(py,t-.024));ctx.lineTo(cubic(px,t-.012),cubic(py,t-.012));const headX=cubic(px,t),headY=cubic(py,t);ctx.lineTo(headX,headY);ctx.stroke();
      if(i%4===0){ctx.fillStyle=colors.bright;ctx.beginPath();ctx.arc(headX,headY,1.3,0,Math.PI*2);ctx.fill()}
    }
  }
  ctx.globalAlpha=1;
}

export function readPlan(picker){
  const radio=picker.querySelector('input:checked');
  return {key:radio.value,label:radio.parentElement.textContent.trim()};
}

function mount(hero){
  const picker=hero.querySelector('.plan-pick'), stateName=hero.querySelector('[data-state-name]');
  const field=hero.querySelector('.hero-field'),canvas=field.querySelector('canvas'),box=hero.querySelector('.demo-window');
  const button=hero.querySelector('.motion-button');
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');
  let ctx=getContext(canvas), inView=true, paused=false, planKey='balanced', time=.32;
  let width=0,height=0,anchor={x:0,y:0},colors={};
  const target={x:0,y:0},pointer={x:0,y:0};
  function palette(){
    const css=getComputedStyle(root);
    colors={wire:css.getPropertyValue('--primary').trim(),bright:css.getPropertyValue('--secondary').trim()};
  }
  function measure(){
    const r=field.getBoundingClientRect(),app=box.getBoundingClientRect();
    width=r.width;height=r.height;anchor={x:app.left-r.left+app.width*.50,y:app.top-r.top+app.height*.49};
    if(!ctx||!width||!height)return;
    const scale=pixelScale(devicePixelRatio,width,height),w=Math.max(1,Math.floor(width*scale)),h=Math.max(1,Math.floor(height*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.setTransform(w/width,0,0,h/height,0,0);
  }
  function paint(dt){
    if(!ctx || !width || !height)return;
    const p=plans[planKey];time=(time+dt*p.speed)%10000;
    pointer.x=mix(pointer.x,target.x,.14);pointer.y=mix(pointer.y,target.y,.14);
    currents(ctx,width,height,anchor,p,time,pointer,colors);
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
    else {clock.stop();hero.removeAttribute('data-canvas')}
  }
  function choose(){
    const selected=readPlan(picker);
    planKey=selected.key;
    hero.dataset.plan=planKey;root.dataset.energyPlan=planKey;
    stateName.textContent=selected.label;
    sync();
  }
  picker.hidden=false;
  picker.addEventListener('change',choose);
  button.addEventListener('click',()=>{paused=!paused;sync()});
  hero.addEventListener('pointermove',ev=>{
    if(ev.pointerType==='touch'||paused||reduced.matches)return;
    const r=field.getBoundingClientRect();
    target.x=Math.max(-8,Math.min(8,((ev.clientX-r.left)/r.width-.5)*12));
    target.y=Math.max(-8,Math.min(8,((ev.clientY-r.top)/r.height-.5)*12));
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
  palette();choose();
}

if(typeof document!=='undefined'){
  const hero=document.querySelector('.hero[data-plan]');if(hero)mount(hero);
}
