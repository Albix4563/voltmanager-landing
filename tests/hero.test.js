import test from 'node:test';
import assert from 'node:assert/strict';
import {plans, pixelScale, makeClock, getContext, motionAllowed} from '../src/hero/hero.js';

test('plans have increasing density, speed, brightness and genuinely different render budgets', () => {
  for (const key of ['lines','speed','light','fps']) {
    assert.ok(plans.saver[key] < plans.balanced[key], key);
    assert.ok(plans.balanced[key] < plans.performance[key], key);
  }
  assert.ok(plans.saver.fps <= plans.performance.fps / 2);
});
test('resolution is capped on dense and large displays', () => {
  assert.equal(pixelScale(4,390,500), 1.5);
  assert.ok(8000*4000*pixelScale(3,8000,4000)**2 <= 2500001);
});
test('unavailable canvas or failed native context does not break the demo', () => {
  for (const canvas of [null, {}, {getContext:()=>null}, {getContext:()=>{throw Error()}}])
    assert.equal(getContext(canvas), null);
  const c={}; assert.equal(getContext({getContext:()=>c}), c);
});
test('visibility, viewport, motion preference, manual pause and a working context all gate animation', () => {
  const base={context:true,visible:true,inView:true,reduced:false,paused:false};
  assert.equal(motionAllowed(base),true);
  for(const key of Object.keys(base)) assert.equal(motionAllowed({...base,[key]:!base[key]}),false,key);
});
test('clock renders fewer frames in saver, stops scheduling on pause and resumes without advancing through the pause', () => {
  function simulate(fps){
    let frame=null, pending=null, now=0, paints=[];
    const clock=makeClock({now:()=>now,raf:fn=>(frame=fn,1),caf:()=>{frame=null},
      later:(fn,delay)=>(pending={fn,at:now+delay},1),clear:()=>{pending=null},paint:dt=>paints.push(dt)});
    clock.start(fps); clock.start(fps);
    function step(){now+=1000/60; if(pending&&pending.at<=now){const {fn}=pending;pending=null;fn()} if(frame){const fn=frame;frame=null;fn(now)}}
    for(let i=0;i<120;i++) step();
    clock.stop(); assert.equal(frame,null);assert.equal(pending,null);
    const count=paints.length;now+=60000;clock.start(fps);step();assert.equal(paints.at(-1),0);
    clock.stop(); return count;
  }
  assert.ok(simulate(plans.saver.fps) < simulate(plans.performance.fps)/2);
});
test('the checked radio, not the first fieldset element, drives every localized replica state', async () => {
  const {readPlan}=await import('../src/hero/hero.js');
  const first={value:'saver'};
  for(const [key,label] of [['balanced','平衡'],['performance','Rendimiento'],['saver','Risparmio']]){
    const picker={elements:{'energy-plan':first},querySelector:selector=>{
      assert.equal(selector,'input:checked');
      return {value:key,parentElement:{textContent:'  '+label+' '}};
    }};
    assert.deepEqual(readPlan(picker),{key,label});
  }
});

test('plan transition is continuous across interruption and completes inside 600–900ms; static mode never pulses', async () => {
  const {transitionFrom, sampleTransition, duration} = await import('../src/hero/hero.js');
  assert.ok(duration>=600 && duration<=900);
  const a=transitionFrom(plans.saver,plans.performance,100);
  assert.equal(sampleTransition(a,100).lines,plans.saver.lines);
  const mid=sampleTransition(a,100+duration/2);
  assert.ok(mid.lines>plans.saver.lines && mid.lines<plans.performance.lines);
  assert.ok(mid.pulse>0 && mid.pulse<1);
  const b=transitionFrom(mid,plans.balanced,100+duration/2);
  assert.equal(sampleTransition(b,100+duration/2).lines,mid.lines);
  assert.deepEqual(sampleTransition(b,100+2*duration),{...plans.balanced,pulse:null});
  const staticChange=transitionFrom(mid,plans.saver,500,true);
  assert.deepEqual(sampleTransition(staticChange,500),{...plans.saver,pulse:null});
});

test('both pickers mirror the plan and all four clearly illustrative readings change per scene', async () => {
  const {syncControls, samples}=await import('../src/hero/hero.js');
  const controls=['saver','balanced','performance','saver','balanced','performance'].map(value=>({value,checked:false}));
  for(const plan of ['saver','performance','balanced']){
    syncControls(controls,plan);
    assert.deepEqual(controls.filter(it=>it.checked).map(it=>it.value),[plan,plan]);
    for(const key of ['cpu','gpu','ram','disk']){
      const values=Object.values(samples).map(sample=>sample[key]);
      assert.equal(new Set(values).size,3);
      assert.ok(samples[plan][key]>=0 && samples[plan][key]<=100);
    }
  }
});
