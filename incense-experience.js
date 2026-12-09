/* The clock is exact; the incense is an art-directed digital material study. */
(() => {
  'use strict';
  const KEY='ccchina-incense-v2', PREVIEW=45000;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const durationFor=(diameter,length)=>Math.round(25*(length/100)*Math.pow(diameter/1.6,1.35))*60000;
  const fresh=(diameterMm=1.6,lengthMm=100)=>({version:2,status:'idle',diameterMm,lengthMm,durationMs:durationFor(diameterMm,lengthMm),remainingMs:durationFor(diameterMm,lengthMm),deadline:0,preview:false});
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  let state=fresh(),closeup=true,mounted=null,controller=null,interval=null,scene=null,mountId=0,completionPending=false;
  const media=matchMedia('(prefers-reduced-motion:reduce)');
  try {
    const v=JSON.parse(localStorage.getItem(KEY)||'null');
    if(v&&v.version===2&&['idle','running','paused','complete'].includes(v.status)&&finite(v.diameterMm)&&v.diameterMm>=1.2&&v.diameterMm<=2.4&&finite(v.lengthMm)&&v.lengthMm>=70&&v.lengthMm<=140&&finite(v.durationMs)&&v.durationMs>=15000&&v.durationMs<=7200000&&finite(v.remainingMs)&&v.remainingMs>=0&&v.remainingMs<=v.durationMs&&finite(v.deadline)&&v.deadline>=0&&(v.status!=='running'||v.deadline<=Date.now()+v.durationMs+1000))state={...v,preview:!!v.preview};
    else if(!v){
      const old=JSON.parse(localStorage.getItem('ccchina-incense-v1')||'null');
      if(old&&['running','paused'].includes(old.status)&&[15000,900000,1500000,2700000].includes(old.durationMs)&&finite(old.remainingMs)&&old.remainingMs>=0&&old.remainingMs<=old.durationMs&&finite(old.deadline)&&old.deadline>=0&&old.deadline<=Date.now()+old.durationMs+1000)state={...fresh(),status:old.status,durationMs:old.durationMs,remainingMs:old.remainingMs,deadline:old.deadline,preview:old.durationMs===15000};
    }
    if(state.status==='idle')state=fresh(state.diameterMm,state.lengthMm);
    if(state.status==='complete'){state.remainingMs=0;state.deadline=0;}
  }catch{}
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}}
  const remaining=()=>state.status==='running'?clamp(state.deadline-Date.now(),0,state.durationMs):state.remainingMs;
  function settle(){if(state.status==='running'&&remaining()===0){state.status='complete';state.remainingMs=0;state.deadline=0;completionPending=true;persist();return true;}return false;}
  const clock=ms=>{const s=Math.ceil(ms/1000);return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;};
  function summary(){settle();const active=['running','paused'].includes(state.status);return {active,running:state.status==='running',remainingMs:remaining(),label:active?`${clock(remaining())} · ${state.status==='paused'?'paused':'remaining'}`:'A moment of focus'};}
  function visualState(){settle();const left=remaining();return {progress:clamp(1-left/state.durationMs,0,1),status:state.status,diameterMm:state.diameterMm,lengthMm:state.lengthMm,durationMs:state.durationMs,elapsedMs:state.durationMs-left,preview:state.preview,closeup,reducedMotion:media.matches||document.body.classList.contains('motion-paused')};}
  function caption(){
    if(state.status==='complete')return 'The incense rests. Your moment is complete.';
    if(state.status==='paused')return 'Paused. Take your time.';
    if(state.status==='running')return state.preview?`Accelerated study · ${state.durationMs/1000} seconds`:'A quiet moment, unfolding.';
    return 'Choose the shape of your time.';
  }
  function render(){
    settle();
    return `<div class="incense-scene" data-incense-scene data-status="${state.status}"><section class="incense-leaf" aria-labelledby="incense-title"><header class="incense-top"><button type="button" data-incense-back>Back to today</button><span lang="zh-CN">一炷香</span></header><div class="incense-heading"><h1 id="incense-title">A little time.</h1><p>Let it take its own shape.</p></div><div class="incense-art"><div class="incense-render-host" data-incense-render role="img" aria-label="A detailed incense study: embers, an ash column and falling ash"><img class="incense-loading-still" src="assets/incense-macro-v1.png" alt="Macro concept of a smouldering incense tip"></div><button class="incense-view" type="button" data-incense-view aria-pressed="${!closeup}">${closeup?'See the whole stick':'Look closer'}</button><span class="incense-render-note" data-incense-render-note>Preparing the incense…</span></div><div class="incense-readout"><output data-incense-clock role="timer" aria-live="off" aria-label="Time remaining">${clock(remaining())}</output><p data-incense-line>${caption()}</p></div><fieldset class="incense-shape" data-incense-shape><legend class="sr-only">Shape your digital incense</legend><label for="incense-thickness"><span>Thickness <output data-thickness-value>${state.diameterMm.toFixed(1)} mm</output></span><input id="incense-thickness" type="range" min="1.2" max="2.4" step="0.2" value="${state.diameterMm}"></label><label for="incense-length"><span>Length <output data-length-value>${state.lengthMm} mm</output></span><input id="incense-length" type="range" min="70" max="140" step="10" value="${state.lengthMm}"></label></fieldset><p class="incense-shape-summary" data-incense-shape-summary hidden></p><div class="incense-actions"><button class="incense-primary" type="button" data-incense-toggle>Light the incense</button><button class="incense-reset" type="button" data-incense-reset hidden>Reset</button><button class="incense-preview" type="button" data-incense-preview>Watch a burn · 45s</button></div><details class="incense-footnote"><summary>How shape becomes time</summary><p>For this digital incense, a longer or thicker stick gives you more time. The displayed duration is a design calibration for your focus session. A real stick also depends on its ingredients, moisture and airflow.</p><p>The accelerated study shows ash forming, bending, falling and remaining on the dish. Normal sessions follow the real clock.</p></details><p class="sr-only" data-incense-announcement role="status" aria-live="polite"></p></section></div>`;
  }
  function announce(text){const el=mounted?.querySelector('[data-incense-announcement]');if(el)el.textContent=text;}
  function paint(){
    settle();if(!mounted)return;
    const active=['running','paused'].includes(state.status);
    mounted.querySelector('[data-incense-scene]').dataset.status=state.status;
    mounted.querySelector('[data-incense-clock]').textContent=clock(remaining());
    mounted.querySelector('[data-incense-line]').textContent=caption();
    mounted.querySelector('[data-thickness-value]').textContent=state.diameterMm.toFixed(1)+' mm';
    mounted.querySelector('[data-length-value]').textContent=state.lengthMm+' mm';
    mounted.querySelector('[data-incense-shape]').hidden=active;
    const info=mounted.querySelector('[data-incense-shape-summary]');info.hidden=!active;info.textContent=`${state.diameterMm.toFixed(1)} mm · ${state.lengthMm} mm${state.preview?' · accelerated study':''}`;
    mounted.querySelector('[data-incense-toggle]').textContent=state.status==='running'?'Pause':state.status==='paused'?'Continue':state.status==='complete'?'Light another':'Light the incense';
    mounted.querySelector('[data-incense-reset]').hidden=state.status==='idle';
    mounted.querySelector('[data-incense-preview]').hidden=active;
    const view=mounted.querySelector('[data-incense-view]');view.textContent=closeup?'See the whole stick':'Look closer';view.setAttribute('aria-pressed',String(!closeup));
    if(completionPending){completionPending=false;announce('Your moment is complete.');}
  }
  function start(preview){completionPending=false;state.durationMs=preview?PREVIEW:durationFor(state.diameterMm,state.lengthMm);state.remainingMs=state.durationMs;state.deadline=Date.now()+state.durationMs;state.preview=preview;state.status='running';persist();paint();announce(preview?'Accelerated 45-second burn study started.':`${state.durationMs/60000}-minute timer started.`);}
  function unmount(){mountId++;controller?.abort();controller=null;if(interval!==null)clearInterval(interval);interval=null;scene?.dispose();scene=null;mounted=null;}
  function mount(root,{onBack}={}){
    unmount();mounted=root;controller=new AbortController();const {signal}=controller,id=mountId;
    root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
      if(b.hasAttribute('data-incense-back')){onBack?.();return;}
      if(b.hasAttribute('data-incense-view')){closeup=!closeup;paint();return;}
      if(b.hasAttribute('data-incense-toggle')){settle();if(state.status==='running'){state.remainingMs=remaining();state.deadline=0;state.status='paused';persist();paint();announce('Timer paused.');}else if(state.status==='paused'){state.deadline=Date.now()+state.remainingMs;state.status='running';persist();paint();announce('Timer continued.');}else start(false);}
      if(b.hasAttribute('data-incense-preview'))start(true);
      if(b.hasAttribute('data-incense-reset')){completionPending=false;state=fresh(state.diameterMm,state.lengthMm);persist();paint();announce('Timer reset.');}
    },{signal});
    root.addEventListener('input',e=>{if(summary().active)return;if(e.target.id==='incense-thickness'||e.target.id==='incense-length'){const d=Number(root.querySelector('#incense-thickness').value),l=Number(root.querySelector('#incense-length').value);state=fresh(clamp(d,1.2,2.4),clamp(l,70,140));persist();paint();}},{signal});
    root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();onBack?.();}},{signal});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint();},{signal});window.addEventListener('pageshow',paint,{signal});
    paint();interval=setInterval(()=>{if(!document.hidden)paint();},250);
    const host=root.querySelector('[data-incense-render]');
    Promise.resolve().then(()=>window.CCIncenseScene.create(host,visualState)).then(value=>{if(id!==mountId){value.dispose();return;}scene=value;root.querySelector('.incense-loading-still')?.remove();root.querySelector('[data-incense-render-note]').hidden=true;}).catch(()=>{if(id!==mountId)return;host.dataset.renderer='still';root.querySelector('[data-incense-render-note]').textContent='Still view on this device · the timer remains available';});
  }
  window.CCIncense=Object.freeze({render,mount,unmount,summary});
})();
