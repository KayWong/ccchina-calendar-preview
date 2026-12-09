/* HKO calendar dates; the paired views explain phases, not precise ephemerides. */
(() => {
  'use strict';
  const monthNames=['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
  const dayNames=['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
  const months=[];
  let group=null;
  for(const date of Object.keys(window.CC_LUNAR||{}).sort()){
    const [month,day]=window.CC_LUNAR[date];
    if(day===1){
      if(group&&[29,30].includes(group.dates.length))months.push(group);
      group={number:month,dates:[]};
    }
    if(group)group.dates.push(date);
  }
  // Only use complete months bounded by the following new-month date.
  let monthIndex=0,dayIndex=0,initialDate='',root=null,cleanup=null,serial=0;
  let surfacePromise=null,surface=null,paintFrame=0,mountId=0;
  const TAU=Math.PI*2,DISC=420;
  const dateLabel=date=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Shanghai'}).format(new Date(`${date}T12:00:00+08:00`));
  const phaseFor=(day,length)=>Math.max(0,Math.min(.999,(day-1)/length));
  const current=()=>{
    const m=months[monthIndex],day=dayIndex+1;
    return {m,day,date:m.dates[dayIndex],phase:phaseFor(day,m.dates.length)};
  };
  function miniature(phase){
    const cosine=Math.cos(TAU*phase),radius=Math.abs(cosine)*84;
    return `<svg class="moon-mini" viewBox="0 0 200 200" width="18" height="18" aria-hidden="true"><circle cx="100" cy="100" r="84" fill="#5a6852"/><path d="M100 16 A84 84 0 0 ${phase<.5?1:0} 100 184 L100 16Z" fill="#b7beae"/><ellipse cx="100" cy="100" rx="${radius.toFixed(4)}" ry="84" fill="${cosine>=0?'#5a6852':'#b7beae'}"/></svg>`;
  }
  function mini(date){
    const converted=window.CC_LUNAR?.[date];
    if(!converted)return '';
    const m=months.find(item=>item.dates.includes(date));
    return miniature(phaseFor(converted[1],m?.dates.length||29.5306));
  }
  function choose(date){
    initialDate=date;
    const exact=months.findIndex(item=>item.dates.includes(date));
    if(exact>=0){monthIndex=exact;dayIndex=months[exact].dates.indexOf(date);}
    else{
      const before=date<months[0]?.dates[0];
      monthIndex=before?0:Math.max(0,months.length-1);
      dayIndex=before?0:Math.max(0,(months[monthIndex]?.dates.length||1)-1);
    }
  }
  function phaseWords(phase){
    if(phase<.025)return {name:'New moon',reason:'The sunlit half faces away from us.',zh:'新月'};
    if(phase<.21)return {name:'Waxing crescent',reason:'A little more of the sunlit half turns into view.',zh:'娥眉月'};
    if(phase<.3)return {name:'First quarter',reason:'We see half of the Moon’s sunlit side.',zh:'上弦月'};
    if(phase<.44)return {name:'Waxing gibbous',reason:'Most of the sunlit half now faces us.',zh:'盈凸月'};
    if(Math.abs(phase-.5)<.001)return {name:'Full moon',reason:'The sunlit half faces directly towards us.',zh:'满月'};
    if(phase<.57)return {name:'Near full moon',reason:'The sunlit half faces almost directly towards us.',zh:'近满月'};
    if(phase<.71)return {name:'Waning gibbous',reason:'The sunlit half begins to turn out of view.',zh:'亏凸月'};
    if(phase<.8)return {name:'Last quarter',reason:'We see the other half of the sunlit side.',zh:'下弦月'};
    if(phase>.9)return {name:'Almost new moon',reason:'The last thin crescent fades towards a new moon.',zh:'近新月'};
    return {name:'Waning crescent',reason:'Only a sliver of the sunlit half still faces us.',zh:'残月'};
  }
  function orbitMarkup(){
    const id=`moon-orbit-${++serial}`;
    return `<svg class="moon-orbit" viewBox="0 0 340 170" role="img" aria-label="View from above: sunlight comes from the left; the Moon orbits Earth. The side facing the Sun stays lit.">
      <defs><radialGradient id="${id}-sun"><stop stop-color="#f2d69b"/><stop offset=".7" stop-color="#e5b875"/><stop offset="1" stop-color="#cc9964"/></radialGradient><linearGradient id="${id}-earth"><stop stop-color="#91a9a5"/><stop offset=".5" stop-color="#6c8c88"/><stop offset=".51" stop-color="#364945"/><stop offset="1" stop-color="#263935"/></linearGradient><linearGradient id="${id}-moon"><stop stop-color="#ded9c9"/><stop offset=".49" stop-color="#c4c2b6"/><stop offset=".51" stop-color="#424940"/><stop offset="1" stop-color="#252d27"/></linearGradient><marker id="${id}-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1 5 3 1 5" fill="none" stroke="#c3a97e" stroke-width=".8"/></marker></defs>
      <circle cx="25" cy="80" r="20" fill="url(#${id}-sun)"/>
      <g fill="none" stroke="#c3a97e" stroke-width="1" opacity=".8" marker-end="url(#${id}-arrow)"><path d="M55 43H111"/><path d="M58 80H112"/><path d="M55 117H111"/></g>
      <text class="moon-diagram-label" x="25" y="120" text-anchor="middle">Sun</text><text class="moon-diagram-small" x="84" y="27" text-anchor="middle">Sunlight</text>
      <circle cx="218" cy="80" r="49" fill="none" stroke="#c7cbbf" stroke-width=".8"/>
      <path d="M218 80L169 80" fill="none" stroke="#a0503b" stroke-width="1" stroke-dasharray="2 4" opacity=".6" data-moon-sightline/>
      <circle cx="218" cy="80" r="16" fill="url(#${id}-earth)"/>
      <path d="M207 71l7-4 4 6-3 5 4 6-6 6-5-2-3-9Z" fill="#b5bba3" opacity=".62"/>
      <circle cx="218" cy="80" r="2" fill="#f4ecdd"/>
      <text class="moon-diagram-label" x="218" y="113" text-anchor="middle">Earth</text>
      <g data-moon-orbiter transform="translate(169 80)"><circle r="10" fill="url(#${id}-moon)"/><circle cx="-4" cy="-3" r="2.5" fill="#707668" opacity=".22"/><circle cx="-3" cy="4" r="1.3" fill="#707668" opacity=".2"/></g>
      <text class="moon-diagram-label" data-moon-orbit-label x="144" y="84" text-anchor="middle">Moon</text>
    </svg>`;
  }
  function render(date){
    choose(date);
    if(!months.length)return '<div class="moon-scene"><section class="moon-leaf"><button class="moon-back" data-moon-back>Back to the day</button><h1>The lunar dates are not available yet.</h1></section></div>';
    const {m,day}=current();
    return `<div class="moon-scene"><section class="moon-leaf" aria-label="Understanding the Moon">
      <header class="moon-top"><button class="moon-back" data-moon-back><span aria-hidden="true">←</span> Back to the day</button><span lang="zh-CN">看月 · 知时</span></header>
      <div class="moon-intro"><p class="moon-kicker">ONE MOON, TWO VIEWS <span lang="zh-CN">月相</span></p><h1>The Sun lights half.<br><em>Our view changes.</em></h1></div>
      <div class="moon-two-views">
        <figure class="moon-above"><figcaption><span class="moon-view-number">01</span> Looking from above</figcaption>${orbitMarkup()}<p class="moon-orbit-note">The side facing the Sun stays lit.</p></figure>
        <figure class="moon-earth-view"><figcaption><span class="moon-view-number">02</span> What we see from Earth</figcaption><div class="moon-disc-wrap"><canvas class="moon-real-disc" data-moon-canvas width="${DISC}" height="${DISC}" role="img" aria-label="Moon surface as seen from Earth"></canvas></div><p class="moon-phase-name" data-moon-phase></p><p class="moon-reason" data-moon-reason></p></figure>
      </div>
      <div class="moon-controls">
        <div class="moon-presets" role="group" aria-label="Compare three phases"><span>Try a view</span><button data-moon-preset="0" aria-pressed="false">New</button><button data-moon-preset=".25" aria-pressed="false">Half</button><button data-moon-preset=".5" aria-pressed="false">Full</button></div>
        <div class="moon-reading"><p class="moon-chinese" data-moon-chinese lang="zh-CN"></p><p class="moon-solar" data-moon-solar></p></div>
        <div class="moon-slider"><label for="moon-day-range">Move through the month <span data-moon-day-count></span></label><input id="moon-day-range" type="range" min="1" max="${m.dates.length}" value="${day}" step="1"><div class="moon-range-ends" aria-hidden="true"><span>New moon · day 1</span><span data-moon-range-end></span></div></div>
        <p class="moon-small-insight">A changing view of sunlight — not Earth’s shadow.</p>
        <details class="moon-explanation moon-month-explorer"><summary>Explore another month</summary><div><nav class="moon-month-nav" aria-label="Browse lunar months"><button data-moon-step="-1">← Previous</button><span data-moon-month-label></span><button data-moon-step="1">Next →</button></nav><p class="moon-month-span" data-moon-month-span></p><p class="moon-boundary-note" data-moon-boundary hidden></p></div></details>
        <details class="moon-explanation"><summary>Why 29 or 30 days?</summary><div><p>One new moon to the next takes about 29½ days. A Chinese lunar month starts on the calendar date of a new moon, so it contains either 29 or 30 whole days.</p><p>Twelve lunar months are shorter than a solar year. An extra month is added in some years to keep the calendar in step with the seasons. The 24 solar terms help keep that connection to the Sun.</p><p>Dates below the Moon come from the Hong Kong Observatory. This teaching model moves evenly through each month; it does not calculate exact lunar positions. A full moon does not always fall on day 15.</p><a href="https://www.hko.gov.hk/en/gts/time/calendarinfo.htm" target="_blank" rel="noopener noreferrer">The Chinese calendar · HKO ↗</a><a href="https://science.nasa.gov/moon/moon-phases/" target="_blank" rel="noopener noreferrer">How moon phases work · NASA ↗</a></div></details>
      </div>
      <footer class="moon-footnote">Illustrative orbit, not to scale · Northern sky view<br>HKO dates, China time · <a href="https://svs.gsfc.nasa.gov/4720/" target="_blank" rel="noopener noreferrer">Lunar surface: NASA / LRO</a></footer>
      <p class="moon-sr-only" data-moon-announcement aria-live="polite" aria-atomic="true"></p>
    </section></div>`;
  }
  function loadSurface(){
    if(surfacePromise)return surfacePromise;
    surfacePromise=new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>{
        try{
          const source=document.createElement('canvas');
          source.width=image.naturalWidth;source.height=image.naturalHeight;
          const ctx=source.getContext('2d',{willReadFrequently:true});
          ctx.drawImage(image,0,0);
          const pixels=ctx.getImageData(0,0,source.width,source.height).data;
          const count=DISC*DISC,geometry=new Float32Array(count*4),colors=new Uint8ClampedArray(count*3);
          const radius=DISC/2-2;
          for(let y=0;y<DISC;y++)for(let x=0;x<DISC;x++){
            const index=y*DISC+x,nx=(x+.5-DISC/2)/radius,ny=(y+.5-DISC/2)/radius,r2=nx*nx+ny*ny;
            if(r2>1)continue;
            const nz=Math.sqrt(1-r2),longitude=Math.atan2(nx,nz),latitude=Math.asin(-ny);
            const sx=Math.max(0,Math.min(source.width-1,Math.round((.5+longitude/TAU)*(source.width-1))));
            const sy=Math.max(0,Math.min(source.height-1,Math.round((.5-latitude/Math.PI)*(source.height-1))));
            const sample=(sy*source.width+sx)*4;
            geometry[index*4]=nx;geometry[index*4+1]=ny;geometry[index*4+2]=nz;
            geometry[index*4+3]=Math.min(1,(1-Math.sqrt(r2))*radius);
            colors[index*3]=pixels[sample];colors[index*3+1]=pixels[sample+1];colors[index*3+2]=pixels[sample+2];
          }
          surface={geometry,colors};resolve(surface);
        }catch{resolve(null);}
      };
      image.onerror=()=>resolve(null);
      image.src=new URL('assets/moon-surface.jpg',document.baseURI).href;
    });
    return surfacePromise;
  }
  function paintMoon(phase){
    const canvas=root?.querySelector('[data-moon-canvas]');
    if(!canvas)return;
    const context=canvas.getContext('2d');
    if(!context)return;
    const frame=context.createImageData(DISC,DISC),out=frame.data;
    const lx=Math.sin(TAU*phase),lz=-Math.cos(TAU*phase),radius=DISC/2-2;
    for(let y=0;y<DISC;y++)for(let x=0;x<DISC;x++){
      const i=y*DISC+x,j=i*4;
      let nx,nz,alpha;
      if(surface){nx=surface.geometry[j];nz=surface.geometry[j+2];alpha=surface.geometry[j+3];}
      else{
        nx=(x+.5-DISC/2)/radius;const ny=(y+.5-DISC/2)/radius,r2=nx*nx+ny*ny;
        if(r2>1)continue;
        nz=Math.sqrt(1-r2);alpha=Math.min(1,(1-Math.sqrt(r2))*radius);
      }
      if(!alpha)continue;
      const incidence=Math.max(0,nx*lx+nz*lz);
      // Lunar regolith scatters light back: this keeps a full Moon from looking
      // like a plastic Lambert sphere while preserving the moving terminator.
      const reflected=incidence>0?Math.min(1.16,1.9*incidence/(incidence+nz+.035)):0;
      const gain=.035+reflected*.965;
      const r=surface?surface.colors[i*3]:170,g=surface?surface.colors[i*3+1]:168,b=surface?surface.colors[i*3+2]:160;
      out[j]=r*gain;out[j+1]=g*gain;out[j+2]=b*gain;out[j+3]=Math.round(255*alpha);
    }
    context.putImageData(frame,0,0);
    canvas.dataset.surface=surface?'nasa-lro':'illustration';
    const words=phaseWords(phase);
    canvas.setAttribute('aria-label',`${words.name}. ${words.reason} ${surface?'NASA lunar surface texture with illustrative lighting.':'Illustrative phase lighting.'}`);
  }
  function schedulePaint(phase){
    cancelAnimationFrame(paintFrame);
    paintFrame=requestAnimationFrame(()=>{paintFrame=0;paintMoon(phase);});
  }
  function update(announce=false){
    if(!root||!months.length)return;
    const {m,day,date,phase}=current(),words=phaseWords(phase),angle=TAU*phase;
    const moonX=218-49*Math.cos(angle),moonY=80+49*Math.sin(angle);
    root.querySelector('[data-moon-orbiter]').setAttribute('transform',`translate(${moonX.toFixed(3)} ${moonY.toFixed(3)})`);
    root.querySelector('[data-moon-sightline]').setAttribute('d',`M218 80L${moonX.toFixed(3)} ${moonY.toFixed(3)}`);
    const orbitLabel=root.querySelector('[data-moon-orbit-label]');
    orbitLabel.setAttribute('x',(218-74*Math.cos(angle)).toFixed(2));
    orbitLabel.setAttribute('y',(84+74*Math.sin(angle)).toFixed(2));
    root.querySelector('[data-moon-chinese]').textContent=`${monthNames[m.number-1]}${dayNames[dayIndex]}`;
    root.querySelector('[data-moon-solar]').textContent=dateLabel(date);
    root.querySelector('[data-moon-phase]').textContent=words.name;
    root.querySelector('[data-moon-reason]').textContent=words.reason;
    root.querySelector('[data-moon-day-count]').textContent=`Day ${day} of ${m.dates.length}`;
    root.querySelector('[data-moon-range-end]').textContent=`Day ${m.dates.length}`;
    root.querySelector('[data-moon-month-label]').textContent=`${monthNames[m.number-1]} · ${m.dates.length} days`;
    root.querySelector('[data-moon-month-span]').textContent=`${dateLabel(m.dates[0])} – ${dateLabel(m.dates.at(-1))}`;
    root.querySelector('[data-moon-canvas]').setAttribute('aria-label',`${words.name}. ${words.reason}`);
    const slider=root.querySelector('#moon-day-range');
    slider.max=m.dates.length;slider.value=day;
    slider.setAttribute('aria-valuetext',`Lunar month ${m.number}, day ${day}; ${dateLabel(date)}; ${words.name}`);
    slider.style.setProperty('--moon-progress',`${dayIndex/(m.dates.length-1)*100}%`);
    root.querySelectorAll('[data-moon-preset]').forEach(button=>{
      const index=Math.round(Number(button.dataset.moonPreset)*m.dates.length);
      button.setAttribute('aria-pressed',String(dayIndex===index));
    });
    root.querySelector('[data-moon-step="-1"]').disabled=monthIndex===0;
    root.querySelector('[data-moon-step="1"]').disabled=monthIndex===months.length-1;
    const note=root.querySelector('[data-moon-boundary]');
    const outside=initialDate<months[0].dates[0]||initialDate>months[months.length-1].dates.at(-1);
    note.hidden=!outside;
    note.textContent=outside?'Showing a complete lunar month within the 2026–2027 preview.':'';
    if(announce)root.querySelector('[data-moon-announcement]').textContent=`${dateLabel(date)}. Lunar month ${m.number}, day ${day}. ${words.name}. ${words.reason}`;
    schedulePaint(phase);
  }
  function mount(container,{onBack}={}){
    unmount();root=container;const session=++mountId;
    const click=e=>{
      if(e.target.closest('[data-moon-back]')){onBack?.();return;}
      if(!months.length)return;
      const preset=e.target.closest('[data-moon-preset]');
      if(preset){dayIndex=Math.round(Number(preset.dataset.moonPreset)*months[monthIndex].dates.length);update(true);return;}
      const button=e.target.closest('[data-moon-step]');
      if(!button||button.disabled)return;
      monthIndex=Math.max(0,Math.min(months.length-1,monthIndex+Number(button.dataset.moonStep)));
      dayIndex=Math.min(dayIndex,months[monthIndex].dates.length-1);update(true);
    };
    const input=e=>{
      if(e.target.id!=='moon-day-range'||!months.length)return;
      dayIndex=Math.max(0,Math.min(months[monthIndex].dates.length-1,Number(e.target.value)-1));update();
    };
    const change=e=>{if(e.target.id==='moon-day-range')update(true);};
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();onBack?.();}};
    container.addEventListener('click',click);container.addEventListener('input',input);container.addEventListener('change',change);container.addEventListener('keydown',key);
    cleanup=()=>{container.removeEventListener('click',click);container.removeEventListener('input',input);container.removeEventListener('change',change);container.removeEventListener('keydown',key);};
    update();
    if(months.length)loadSurface().then(()=>{if(root===container&&mountId===session)schedulePaint(current().phase);});
  }
  function unmount(){cleanup?.();cleanup=null;root=null;mountId++;cancelAnimationFrame(paintFrame);paintFrame=0;}
  window.CCMoon={render,mount,unmount,mini};
})();
