(() => {
  'use strict';
  const {cities, moments, categories, seasonal} = window.CC;
  const chinaToday = () => {const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');};
  let today = chinaToday();
  const main = document.querySelector('main');
  const dialog = document.querySelector('#detail-dialog');
  let saved;
  try { const raw = JSON.parse(localStorage.getItem('ccchina-moments') || '[]'); saved = new Set(Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : []); } catch { saved = new Set(); }
  const state = { experience:null, city:'all', category:'all', year:Number(today.slice(0,4)), month:Number(today.slice(5,7))-1, selected:today, dailyDate:today, layout:matchMedia('(max-width:600px)').matches?'agenda':'month', weatherCity:'guangzhou', view:'discover' };
  const paths = {
    pin:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    cloud:'<path d="M7 18a5 5 0 1 1 1.3-9.8A6 6 0 0 1 20 10a4 4 0 0 1 0 8Z"/>',
    snow:'<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3m-6 16 3-3 3 3M3 11l4-1 1-4m8 12 1-4 4-1M3 13l4 1 1 4m8-12 1 4 4 1"/>',
    bookmark:'<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    left:'<path d="m15 5-7 7 7 7"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 3v18m6-18v18M3 15h18"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    leaf:'<path d="M20 3C10 3 3 6 4 13s10 9 14 1c2-4 2-11 2-11ZM6 18l9-10"/>',
    moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    book:'<path d="M12 5c-4-3-9-2-9-2v16s5-1 9 2c4-3 9-2 9-2V3s-5-1-9 2Zm0 0v16"/>'
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.compass}</svg>`;
  const escape = (value) => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch]));
  const dateObject = (value) => new Date(`${value}T12:00:00+08:00`);
  const dateLabel = (value, options={day:'numeric',month:'short'}) => dateObject(value).toLocaleDateString('en-GB',{...options,timeZone:'Asia/Shanghai'});
  const iso = (year,month,day) => `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  function lunar(value, long=false) {
    const converted = window.CC_LUNAR[value];
    if (!converted) return long ? 'Lunar date not available in this preview' : '';
    const [month,day] = converted;
    return long ? `Lunar month ${month}, day ${day}` : `${month}/${day}`;
  }

  const cityOptions = (selected='all',all=true) => `${all?'<option value="all">Anywhere in China</option>':''}${Object.entries(cities).map(([id,c])=>`<option value="${id}" ${id===selected?'selected':''}>${c.name}</option>`).join('')}`;
  const range = (m) => m.start===m.end ? dateLabel(m.start) : `${dateLabel(m.start)} – ${dateLabel(m.end)}`;
  const typeLabel = (m) => categories[m.type].label;
  const cityName = (id) => id==='all'?'Across China':cities[id]?.name || id;
  const matches = (m) => (state.city==='all'||m.city==='all'||m.city===state.city)&&(state.category==='all'||m.type===state.category);
  const monthItems = () => moments.filter(m=>matches(m)&&m.start<=iso(state.year,state.month,new Date(state.year,state.month+1,0).getDate())&&m.end>=iso(state.year,state.month,1)).sort((a,b)=>a.start.localeCompare(b.start));
  const dayItems = (day) => moments.filter(m=>matches(m)&&m.start<=day&&m.end>=day).sort((a,b)=>Number(Boolean(a.ongoing))-Number(Boolean(b.ongoing)));
  const saveButton = (id,photo=false) => `<button class="${photo?'photo-save':'button outline'} ${saved.has(id)?'saved':''}" data-save="${id}" aria-label="${saved.has(id)?'Remove from':'Add to'} saved moments" aria-pressed="${saved.has(id)}">${icon(saved.has(id)?'check':'bookmark')}${photo?'':saved.has(id)?'Saved':'Save moment'}</button>`;
  function syncSaved(){ document.querySelectorAll('.save-count').forEach(el=>el.textContent=saved.size); }
  function toast(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2500);}
  function toggleSave(id){
    const removing=saved.has(id); removing?saved.delete(id):saved.add(id);
    let persisted=true;
    try {localStorage.setItem('ccchina-moments',JSON.stringify([...saved]));} catch {persisted=false;}
    document.querySelectorAll('[data-save]').forEach(btn=>{if(btn.dataset.save===id){const isPhoto=btn.classList.contains('photo-save');btn.classList.toggle('saved',!removing);btn.setAttribute('aria-pressed',String(!removing));btn.setAttribute('aria-label',`${removing?'Add to':'Remove from'} saved moments`);btn.innerHTML=icon(removing?'bookmark':'check')+(isPhoto?'':removing?'Save moment':'Saved');}});
    syncSaved();toast(removing?'Removed from your moments':persisted?'Saved to My moments on this device':'Saved for this visit');
  }
  const chineseMonths=['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
  const chineseDays=['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
  const dailyNotes=[
    ['慢饮','A slow cup of tea.','匆忙','Rushing the day.'],
    ['闲逛','Taking the scenic route.','分心','Missing the little things.'],
    ['相聚','Making time for friends.','催促','Watching the clock.'],
    ['尝鲜','Trying a new flavour.','将就','The same old routine.'],
    ['静心','A moment of quiet.','多虑','Overthinking the small things.'],
    ['远眺','Looking a little further.','久坐','Staying in all day.'],
    ['读书','A few unhurried pages.','熬夜','One more late night.']
  ];
  // Both formats share one photograph, date, and editorial context.
  const calendarPhoto={src:'assets/dali.jpg',alt:'Clouds above the mountains and open water of Erhai Lake, Dali',city:'Dali',region:'Yunnan',chinese:'大理',place:'Erhai Lake',weather:'Cool days, crisp evenings',season:'Winter climate · Not a forecast'};
  const calendarViewport=matchMedia('(min-width:860px) and (min-aspect-ratio:6/5)');
  const formatParam=new URLSearchParams(location.search).get('layout');
  const requestedFormat=['spread','portrait'].includes(formatParam)?formatParam:null;
  const calendarFormat=()=>requestedFormat||'portrait';
  calendarViewport.addEventListener('change',()=>{if(state.view!=='calendar'&&!state.experience&&!requestedFormat)renderHome();});
  function renderSpreadHome(){
    const value=state.dailyDate,dt=dateObject(value),day=Number(value.slice(-2)),format=calendarFormat();
    const ld=window.CC_LUNAR[value];
    const lunarChinese=ld?chineseMonths[ld[0]-1]+chineseDays[ld[1]-1]:'农历';
    const weekChinese=['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][dt.getUTCDay()];
    const note=dailyNotes[(day+1)%dailyNotes.length],photo=calendarPhoto;
    const term=({'2026-12-07':['大雪','Heavy Snow'],'2026-12-22':['冬至','Winter Solstice'],'2027-02-06':['春节','Chinese New Year'],'2027-02-20':['元宵','Lantern Festival']})[value];
    const heading=`<header class="printed-heading"><div class="printed-month"><span>${value.slice(0,4)}</span><strong>${dateLabel(value,{month:'long'})}</strong></div><div class="printed-month-zh" lang="zh-CN">${['一','二','三','四','五','六','七','八','九','十','十一','十二'][Number(value.slice(5,7))-1]}月</div></header>`;
    const date=`<div class="date-reading"><div class="printed-date"><h1><span class="sr-only">${dateLabel(value,{day:'numeric',month:'long',year:'numeric'})}</span><span aria-hidden="true">${String(day).padStart(2,'0')}</span></h1><span class="printed-seal" lang="zh-CN">${value===today?'今<br>日':'此<br>日'}</span></div><div class="printed-weekday"><span>${dateLabel(value,{weekday:'long'})}</span><span lang="zh-CN">${weekChinese}</span></div><button class="printed-lunar" data-action="calendar-story"><span lang="zh-CN">${lunarChinese}</span><span>${lunar(value,true)}</span></button></div>`;
    const rituals=`<div class="printed-rituals"><div><span class="printed-symbol yi" lang="zh-CN">宜</span><div><strong lang="zh-CN">${note[0]}</strong><span>${note[1]}</span></div></div><div><span class="printed-symbol ji" lang="zh-CN">忌</span><div><strong lang="zh-CN">${note[2]}</strong><span>${note[3]}</span></div></div></div><div class="printed-footnote"><button data-action="daily-notes">Almanac-inspired daily notes</button>${term?`<span class="printed-term"><span lang="zh-CN">${term[0]}</span> · ${term[1]}</span>`:''}</div>`;
    const colophon=`<footer class="printed-colophon"><button data-action="about" aria-label="About CCChina">ccchina<span class="colophon-dot">.</span></button><span>SEE SEE CHINA</span></footer>`;
    const place=`<button class="printed-place" data-city-detail="dali"><span lang="zh-CN">${photo.chinese}</span><span>${photo.city}, ${photo.region}<small>${photo.place}</small></span></button>`;
    const weather=`<div class="printed-weather">${icon('sun')}<span>${photo.weather}<small>${photo.season}</small></span></div>`;
    const image=`<img class="calendar-landscape" src="${photo.src}" alt="${photo.alt}" fetchpriority="high" width="1800" height="1200">`;
    const pages=format==='spread'?`<div class="date-leaf"><div class="leaf-inner">${heading}${date}<div class="paper-notes">${rituals}${colophon}</div></div></div><div class="scene-leaf"><div class="leaf-inner"><div class="scene-kicker">A LITTLE CHINA, EVERY DAY</div><figure class="landscape-print">${image}<figcaption>${place}<span class="landscape-caption" lang="zh-CN">山水之间</span></figcaption></figure><p class="scene-line">Leave a little room<br>for the lake.</p>${weather}<div class="scene-colophon"><span>日有所见。</span><button data-action="credits">Photography</button></div></div></div>`:`<div class="date-leaf"><div class="leaf-inner"><div class="portrait-face"><div class="portrait-landscape">${image}</div>${heading}${date}<div class="portrait-place">${place}${weather}</div></div><div class="paper-notes">${rituals}${colophon}</div></div></div>`;
    main.innerHTML=`<div class="desk-scene ${format}-scene"><section class="desk-calendar ${format}" aria-label="${format==='spread'?'Open spread':'Photo'} Chinese desk calendar"><div class="calendar-paper">${pages}<button class="paper-edge previous" data-day-step="-1" aria-label="Previous day" ${value<='2026-01-01'?'disabled':''}><span></span></button><button class="paper-edge next" data-day-step="1" aria-label="Next day" ${value>='2027-12-31'?'disabled':''}><span></span></button></div>${value!==today?'<button class="return-to-today" data-action="today">Back to today</button>':''}</section></div>`;
  }
  const dailyCollection=Object.values(window.CC_DAILY);
  const featureParam=new URLSearchParams(location.search).get('moment');
  const featureForDate=value=>Object.hasOwn(window.CC_DAILY,featureParam)?window.CC_DAILY[featureParam]:window.CC_DAILY[['porcelain','erhai','strawberries'][Number(value.slice(-2))%3]];
  const motionPreference=matchMedia('(prefers-reduced-motion:reduce)');
  let motionPaused=false;
  try{motionPaused=localStorage.getItem('ccchina-still')==='true';}catch{}
  function syncMotion(){
    const paused=motionPaused||motionPreference.matches;
    document.body.classList.toggle('motion-paused',paused);
    const button=main.querySelector('[data-action="motion"]');
    if(button){button.textContent=paused?'Still':'Pause motion';button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',paused?'Resume ambient motion':'Pause ambient motion');button.disabled=motionPreference.matches;}
  }
  motionPreference.addEventListener('change',syncMotion);
  function renderHome(){
    window.CCMoon.unmount();window.CCIncense.unmount();
    if(state.experience){
      const experience=state.experience==='moon'?window.CCMoon:window.CCIncense;
      main.innerHTML=experience.render(state.dailyDate);
      experience.mount(main,{onBack:()=>{location.hash='today';}});
      syncMotion();
      return;
    }
    if(calendarFormat()==='spread'){renderSpreadHome();return;}
    const value=state.dailyDate,dt=dateObject(value),day=Number(value.slice(-2)),entry=featureForDate(value),note=entry.note,focus=window.CCIncense.summary();
    const ld=window.CC_LUNAR[value];
    const lunarChinese=ld?chineseMonths[ld[0]-1]+chineseDays[ld[1]-1]:'农历';
    const weekChinese=['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][dt.getUTCDay()];
    const term=({'2026-12-07':['大雪','Heavy Snow'],'2026-12-22':['冬至','Winter Solstice'],'2027-02-06':['春节','Chinese New Year'],'2027-02-20':['元宵','Lantern Festival']})[value];
    main.innerHTML=`<div class="living-scene"><div class="ambient-light" aria-hidden="true"><div class="ambient-sunbeam"></div><div class="ambient-window"></div><div class="ambient-branch">${'<i></i>'.repeat(6)}</div></div>
      <section class="living-calendar" aria-label="Daily Chinese calendar"><div class="living-paper calendar-paper">
        <header class="living-datebar"><button class="living-month" data-action="calendar" aria-label="Browse ${dateLabel(value,{month:'long',year:'numeric'})}"><span>${value.slice(0,4)}</span><strong>${dateLabel(value,{month:'long'})}</strong></button><span class="living-month-zh" lang="zh-CN">${['一','二','三','四','五','六','七','八','九','十','十一','十二'][Number(value.slice(5,7))-1]}月</span></header>
        <div class="living-date-reading"><div class="living-number"><h1><span class="sr-only">${dateLabel(value,{day:'numeric',month:'long',year:'numeric'})}</span><span aria-hidden="true">${String(day).padStart(2,'0')}</span></h1><span class="living-seal" lang="zh-CN">${value===today?'今日':'此日'}</span></div><div class="living-weekday"><span>${dateLabel(value,{weekday:'long'})}</span><span lang="zh-CN">${weekChinese}</span></div><button class="living-lunar" data-action="moon" aria-label="Explore the lunar month">${window.CCMoon.mini(value)}<span lang="zh-CN">${lunarChinese}</span><span>${ld?`Lunar ${ld[0]} / ${ld[1]}`:'Lunar date unavailable'}</span></button></div>
        <figure class="living-feature ${entry.kind}"><button class="living-visual ${entry.kind==='place'?'living-place-visual':''}" data-daily-feature="${entry.id}" aria-label="Discover ${entry.title}"><img class="${entry.kind==='place'?'living-place-image':'living-object-image'}" src="${entry.image}" alt="${entry.alt}" ${entry.kind==='place'?'width="1800" height="1200"':'width="1254" height="1254"'} fetchpriority="high">${entry.kind==='object'?'<span class="tea-steam" aria-hidden="true"><i></i><i></i><i></i></span>':''}</button><figcaption class="living-caption"><button data-daily-feature="${entry.id}"><span lang="zh-CN">${entry.locationZh}</span><span class="feature-location">${entry.location}</span></button><p>${entry.line}</p></figcaption></figure>
        <div class="living-notes"><div class="living-rituals"><div><span class="living-symbol" lang="zh-CN">宜</span><button class="living-focus-entry" data-action="focus" aria-label="${focus.active?'Return to your incense timer':'Start an incense timer'}"><strong lang="zh-CN">${focus.active?'续香':'专注'}</strong><small>${focus.active?'Return to your timer.':'A quiet moment.'}</small></button></div><div><span class="living-symbol ji" lang="zh-CN">忌</span><div><strong lang="zh-CN">${note[2]}</strong><small>${note[3]}</small></div></div></div><div class="living-note-context"><button data-action="daily-notes">Almanac-inspired daily notes</button>${term?`<span class="living-term"><span lang="zh-CN">${term[0]}</span> · ${term[1]}</span>`:''}</div></div>
        <footer class="living-colophon"><button class="living-brand" data-action="about">ccchina<span>.</span></button><div class="living-links"><button class="living-still" data-action="motion" aria-pressed="false">Pause motion</button><a class="living-still" href="desk/"><span lang="zh-CN">摆台</span>Desk</a></div><span>SEE SEE CHINA</span></footer>${value!==today?'<div class="living-controls"><button data-action="today">Back to today</button></div>':''}
        <button class="living-day-edge previous" data-day-step="-1" aria-label="Previous day" ${value<='2026-01-01'?'disabled':''}><span></span></button><button class="living-day-edge next" data-day-step="1" aria-label="Next day" ${value>='2027-12-31'?'disabled':''}><span></span></button>
      </div></section></div>`;
    syncMotion();
  }
  function showDailyFeature(id){
    const entry=dailyCollection.find(item=>item.id===id);if(!entry)return;
    const p=entry.product;
    const product=p&&typeof p.url==='string'&&p.url.startsWith('https://')?`<section class="product-connection"><div class="eyebrow">A CLOSER LOOK</div><h3>${escape(p.title)}</h3><p>${escape(p.merchant)}</p><a class="button" href="${escape(p.url)}" target="_blank" rel="noopener noreferrer">View at ${escape(p.merchant)}</a>${p.relationship==='affiliate'?'<p class="detail-disclosure">We may earn a commission if you purchase through this link.</p>':''}</section>`:'';
    showDialog(`<div class="daily-detail-image ${entry.kind}"><img src="${entry.image}" alt="${entry.alt}"></div><div class="dialog-body"><div class="eyebrow">${entry.kind==='food'?'A TASTE OF THE SEASON':entry.kind==='object'?'AN EVERYDAY OBJECT':'A PLACE TO PAUSE'}</div><h2 id="dialog-title">${entry.title}</h2><p class="detail-subline">${entry.location}</p><p class="detail-story">${entry.story}</p>${entry.kind==='food'?foodStory():''}${entry.city?`<p class="detail-subline">${cities[entry.city].weather} · Winter climate guidance<br>${cities[entry.city].pack}</p>`:''}<div class="dialog-buttons">${saveButton(entry.id)}${entry.city?`<button class="button outline" data-go-city="${entry.city}">See Dali dates</button>`:''}</div><button class="detail-quiet-button" data-action="saved">My saved moments</button>${product}<br><a class="detail-source" href="${entry.source}" target="_blank" rel="noopener noreferrer">${entry.sourceName}</a><p class="detail-disclosure">${entry.imageDisclosure}</p></div>`);
    dialog.classList.add('living-detail');
  }
  function foodStory(){
    return `<div class="food-season-note"><span lang="zh-CN">不时不食</span><p>Every harvest has a place.</p><dl><div><dt>This harvest</dt><dd>Late November 2026–April 2027</dd></div><div><dt>Where</dt><dd>Zhangmutou, Dongguan · Guangdong</dd></div></dl><p class="detail-subline">A local picking-season estimate, not a nationwide calendar. Variety, weather and growing methods change the window. Winter strawberries are not necessarily an outdoor-grown crop.</p></div><details class="food-notebook"><summary>A year of seasonal tastes</summary><div class="food-season-row"><h3>Winter strawberries</h3><p>Dongguan · Winter into spring</p><a href="https://www.dg.gov.cn/zmt/ywdt/zcxw/content/post_4613074.html" target="_blank" rel="noopener noreferrer">Local harvest report · December 2026</a></div><div class="food-season-row"><h3>Fresh crayfish</h3><p>Hubei · Late spring into early summer</p><p class="detail-subline">Wuhan's agriculture bureau describes a local supply peak from mid-May to mid-June. Regional and farming calendars vary.</p><a href="https://nyncj.wuhan.gov.cn/xwzx_25/whsn/202506/t20250606_2592089.html" target="_blank" rel="noopener noreferrer">Regional season guide · June 2025</a></div><div class="food-season-row"><h3>Hairy crab</h3><p>Yangcheng Lake, Suzhou · Autumn</p><p class="detail-subline">The 2026 harvest opened on 28 September. The opening is announced each year; it is not a fixed annual date.</p><a href="https://nyncj.suzhou.gov.cn/nlj/tpxw/202609/91d9aa276cae4925a9a2971a8a8f8c37.shtml" target="_blank" rel="noopener noreferrer">Harvest opening · September 2026</a></div></details><details class="food-notebook"><summary>Before choosing a seasonal harvest</summary><p>Look for a named farm or region, the variety and growing method, harvest or dispatch dates, and delivery coverage. Freshness depends on the actual batch and its journey to you.</p><p>A local farm visit, a seasonal dish, or a harvest delivered to your door can each be a way to discover the season.</p><a href="https://nyncj.beijing.gov.cn/nyj/zwgk/ztgk/dywxjjy/743900644/index.html" target="_blank" rel="noopener noreferrer">How greenhouse growing extends the season · Beijing agriculture bureau</a></details>`;
  }
  function renderMonthGrid(){
    const start=new Date(Date.UTC(state.year,state.month,1));
    const offset=(start.getUTCDay()+6)%7;
    const days=new Date(Date.UTC(state.year,state.month+1,0)).getUTCDate();
    const total=Math.ceil((offset+days)/7)*7;
    let html='<div class="calendar-grid" aria-label="Monthly calendar">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="weekday">${d}</div>`).join('');
    for(let i=0;i<total;i++){
      const dt=new Date(Date.UTC(state.year,state.month,i-offset+1));
      const value=iso(dt.getUTCFullYear(),dt.getUTCMonth(),dt.getUTCDate());
      const outside=dt.getUTCMonth()!==state.month;
      const items=dayItems(value).filter(m=>!m.ongoing||dt.getUTCDay()===0||dt.getUTCDate()===1);
      const working=['2027-01-31','2027-02-14'].includes(value);
      html+=`<button class="day-cell ${outside?'outside':''} ${state.selected===value?'selected':''}" data-date="${value}" aria-label="${dateLabel(value,{day:'numeric',month:'long',year:'numeric'})}${items.length?', '+items.map(m=>m.title).join(', '):''}${working?', adjusted working day':''}" aria-pressed="${state.selected===value}" ${value<'2026-01-01'||value>'2027-12-31'?'disabled':''}><span class="day-top"><span class="day-number ${value===today?'is-today':''}">${dt.getUTCDate()}</span><span class="lunar-label">${lunar(value)}</span></span>${working?'<span class="day-more">Workday</span>':''}${items.slice(0,2).map(m=>`<span class="event-pill ${categories[m.type].color}">${m.short}</span>`).join('')}${items.length>2?`<span class="day-more">+${items.length-2} more</span>`:''}</button>`;
    }
    return html+'</div>';
  }
  function renderAgenda(){
    const items=monthItems();
    return `<div class="agenda-list">${items.map(m=>`<article class="agenda-item"><div class="date-tile"><strong>${dateLabel(m.start,{day:'numeric'})}</strong><span>${dateLabel(m.start,{month:'short'}).toUpperCase()}</span></div><div><span class="event-category">${typeLabel(m)}${m.ongoing?' · Ongoing':''}</span><h3>${m.title}</h3><p>${range(m)} · ${cityName(m.city)}</p></div><button class="button outline" data-moment="${m.id}">See details</button></article>`).join('')}</div>`;
  }
  function renderDayPanel(){
    const items=dayItems(state.selected);
    const c=cities[state.weatherCity];
    return `<aside class="day-panel" aria-label="Selected date details"><div class="eyebrow">${dateLabel(state.selected,{weekday:'long'})} · YOUR WINDOW INTO CHINA</div><h2>${dateLabel(state.selected,{day:'numeric',month:'long'})}</h2><div class="lunar-detail">${lunar(state.selected,true)}</div>
      ${items.length?items.slice(0,1).map(m=>`<article class="panel-event"><span class="event-category">${categories[m.type].short}</span><h3>${m.title}</h3><div class="panel-location">${icon('pin')}${cityName(m.city)}${m.ongoing?' · Ongoing exhibition':''}</div><p>${m.description}</p><p><span class="status-label">${icon('check')}${m.status}</span></p><button class="button" data-moment="${m.id}">Explore this moment</button></article>`).join(''):`<div class="day-panel-empty"><h3>A little space<br>to wander.</h3><p>No dated moments match these filters today. Browse the seasonal ideas below, or explore another date.</p>${state.category!=='all'?'<button class="text-button" data-action="clear-filters">Show all moments</button>':'<button class="text-button" data-action="next-moment">Find the next moment</button>'}</div>`}
      ${items.length>1?`<div class="panel-more"><span>ALSO ON THIS DAY</span>${items.slice(1).map(m=>`<button data-moment="${m.id}">${m.title}<small>${cityName(m.city)}${m.ongoing?" · Ongoing":""}</small></button>`).join("")}</div>`:""}
      <div class="panel-weather"><div class="panel-weather-head"><span>THE SEASON IN</span><label><span class="sr-only">Weather city</span><select id="weather-city" aria-label="Weather city">${cityOptions(state.weatherCity,false)}</select></label></div><div class="weather-line">${icon(c.icon)}<strong>${c.weather}</strong></div><p>${c.pack}</p><a class="weather-source" href="${c.climate}" target="_blank" rel="noopener noreferrer">Winter climate guide · Not a forecast</a></div>
    </aside>`;
  }
  function renderCalendar(){
    window.CCMoon.unmount();window.CCIncense.unmount();
    const active = document.activeElement;
    const focusAttrs = ['data-date','data-category','data-layout','data-month-step','data-action'];
    const focusAttr = focusAttrs.find(key=>active?.hasAttribute?.(key));
    const focusSelector = active?.id ? `#${CSS.escape(active.id)}` : focusAttr ? `[${focusAttr}="${CSS.escape(active.getAttribute(focusAttr))}"]` : null;
    const items=monthItems();
    const seasonalItems=seasonal.filter(s=>s.months.includes(state.month)&&(state.city==='all'||s.city===state.city));
    const monthName=new Date(state.year,state.month,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'});
    const ongoing=items.find(m=>m.ongoing);
    main.innerHTML=`<div class="container calendar-page"><section class="calendar-intro"><div><div class="eyebrow">一月一会 · THE MONTHLY CALENDAR</div><h1>The month, at a glance.</h1><p>Traditions, small discoveries, and days worth noticing.</p></div><div class="intro-mark" aria-hidden="true">${icon('compass')}</div></section>
      <div class="filter-bar"><label class="city-filter">${icon('pin')}<span class="sr-only">Filter by city</span><select id="calendar-city" aria-label="Filter by city">${cityOptions(state.city)}</select></label><span class="filter-divider"></span><div class="filter-chips" aria-label="Filter by interest">${[['all','All moments'],['festival','Festivals & traditions'],['event','Arts & events'],['expo','Exhibitions'],['holiday','Public holidays']].map(([id,label])=>`<button class="filter-chip ${state.category===id?'active':''}" data-category="${id}" aria-pressed="${state.category===id}">${label}</button>`).join('')}</div></div>
      <div class="calendar-layout"><section class="calendar-main" aria-label="Browse dates"><div class="month-toolbar"><div class="month-title"><h2>${monthName}</h2><div class="month-controls"><button data-month-step="-1" aria-label="Previous month" ${state.year===2026&&state.month===0?'disabled':''}>${icon('left')}</button><button data-month-step="1" aria-label="Next month" ${state.year===2027&&state.month===11?'disabled':''}>${icon('chevron')}</button></div></div><div class="calendar-actions"><button class="today-button" data-action="this-month">This month</button><div class="view-toggle" aria-label="Calendar display"><button data-layout="month" class="${state.layout==='month'?'active':''}" aria-label="Month view" aria-pressed="${state.layout==='month'}">${icon('grid')}</button><button data-layout="agenda" class="${state.layout==='agenda'?'active':''}" aria-label="List view" aria-pressed="${state.layout==='agenda'}">${icon('list')}</button></div></div></div>
      ${!items.length?`<div class="month-empty"><h3>No published dates in this selection yet.</h3><p>Try another city or interest. Flexible seasonal ideas are still waiting below.</p><button class="text-button" data-action="clear-filters">Clear filters</button></div>`:''}
      ${state.layout==='month'?renderMonthGrid():renderAgenda()}
      <div class="calendar-legend">${Object.values(categories).map(c=>`<span><i class="legend-swatch ${c.color}"></i>${c.short}</span>`).join('')}<span>Small dates: lunar calendar</span></div><p class="calendar-help">Published dates checked ${CC.checked}. Confirm venue opening hours and admission before booking.</p>
      ${ongoing?`<div class="ongoing-note">${icon('calendar')}<span>Also running this month: <button data-moment="${ongoing.id}">${ongoing.title}</button>. Shown weekly on the grid; venue opening days vary.</span></div>`:''}
      </section>${renderDayPanel()}</div>
      <section class="seasonal-strip"><div class="seasonal-strip-head"><div><h2>Good all season.</h2><p>Flexible ideas to fit around your dates. These aren’t scheduled events.</p></div><span class="tag">THE WINTER EDIT</span></div><div class="seasonal-list">${seasonalItems.slice(0,state.city==='all'?3:5).map(s=>{const c=cities[s.city];return `<button class="seasonal-item" data-seasonal="${s.id}">${c.image&&s.city!=='shenzhen'?`<img src="assets/${c.image}" alt="" loading="lazy">`:icon(c.icon)}<div><span>${c.name} · Seasonal idea</span><strong>${s.title}</strong><small>${c.weather}</small></div></button>`}).join('')}</div></section>
      </div>`;
    document.querySelector('#calendar-city').addEventListener('change',event=>{state.city=event.target.value;if(state.city!=='all')state.weatherCity=state.city;renderCalendar();});
    document.querySelector('#weather-city').addEventListener('change',event=>{state.weatherCity=event.target.value;renderCalendar();});
    if (focusSelector) {
      const target = main.querySelector(focusSelector);
      if (target && !target.disabled) target.focus({preventScroll:true});
      else { const title = main.querySelector('.month-title h2'); title.tabIndex=-1; title.focus({preventScroll:true}); }
    }

  }
  function showDialog(content){dialog.classList.remove('living-detail');document.body.classList.add('detail-open');document.querySelector('#dialog-content').innerHTML=`<button class="dialog-close" data-action="close" aria-label="Close details">${icon('close')}</button>${content}`;if(!dialog.open)dialog.showModal();document.body.style.overflow='hidden';}
  function closeDialog(){dialog.close();document.body.style.overflow='';document.body.classList.remove('detail-open');}
  function showMoment(id){
    const m=moments.find(m=>m.id===id);if(!m)return;
    showDialog(`${m.image?`<img class="dialog-image" src="assets/${m.image}" alt="${m.city==='all'?'Red lanterns, a view of Chinese cultural decoration':cities[m.city].name+' city view'}">`:`<div class="dialog-art">${icon('snow')}</div>`}<div class="dialog-body"><div class="eyebrow">${typeLabel(m)} · ${m.status}</div><h2 id="dialog-title">${m.title}</h2><p>${m.description}</p><div class="detail-facts"><span>${icon('calendar')}${range(m)}</span><span>${icon('pin')}${cityName(m.city)}</span></div><p>${m.venue}</p><div class="practical-box"><strong>Before you go</strong><p>${m.practical}</p></div><div class="dialog-buttons">${saveButton(m.id)}<button class="button" data-add-calendar="${m.id}">${icon('download')}Add to calendar</button></div><a class="source-link" href="${m.source}" target="_blank" rel="noopener noreferrer">${m.sourceName}</a><p class="source-note">Checked ${CC.checked}. Photography is illustrative of the destination or culture, not the event itself.</p><a class="booking-link" href="https://www.trip.com/hotels/" target="_blank" rel="noopener noreferrer">Browse stays on Trip.com</a><p class="source-note">Opens the booking provider. No affiliate tracking is active in this preview.</p></div>`);
  }
  function showCity(id){
    const c=cities[id];if(!c)return;
    const local=moments.filter(m=>m.city===id&&m.end>=today);
    showDialog(`${c.image&&id!=='shenzhen'?`<img class="dialog-image" src="assets/${id==='shanghai'?'shanghai-wide.jpg':c.image}" alt="${c.name} landscape">`:`<div class="dialog-art">${icon(c.icon)}</div>`}<div class="dialog-body"><div class="eyebrow">${c.region} · THE WINTER EDIT</div><h2 id="dialog-title">${c.name}, at your pace.</h2><p>${c.reason}</p><div class="practical-box"><strong>${c.weather} · Seasonal guidance</strong><p>${c.pack}</p></div><p>${local.length?`${local.length} published cultural moment${local.length>1?'s':''} in our winter collection.`:'Start with a flexible seasonal idea, then see which cultural dates overlap your visit.'}</p><div class="dialog-buttons"><button class="button" data-go-city="${id}">Explore ${c.name} dates</button>${saveButton('city-'+id)}</div><a class="source-link" href="${c.climate}" target="_blank" rel="noopener noreferrer">Read the climate reference</a><p class="source-note">An editorial seasonal guide, not a live weather forecast.</p></div>`);
  }
  function showSeasonal(id){const s=seasonal.find(s=>s.id===id);if(!s)return;const c=cities[s.city];showDialog(`<div class="dialog-art">${icon(c.icon)}</div><div class="dialog-body"><div class="eyebrow">${c.name} · FLEXIBLE WINTER IDEA</div><h2 id="dialog-title">${s.title}</h2><p>${s.text}</p><div class="practical-box"><strong>Pick a day that works for you</strong><p>This is a seasonal recommendation, not a ticketed event. Check local opening hours and the weather forecast closer to your visit.</p></div><p>${c.pack}</p><div class="dialog-buttons">${saveButton(s.id)}<button class="button" data-go-city="${s.city}">See ${c.name} dates</button></div></div>`);}
  function showSaved(){
    const valid=[...saved].map(id=>{const daily=dailyCollection.find(item=>item.id===id);if(daily)return{id,title:daily.title,sub:daily.location,attr:`data-daily-feature="${daily.id}"`};if(id.startsWith('city-')){const city=id.slice(5);return cities[city]?{id,title:cities[city].name+' · Winter inspiration',sub:'City guide',attr:`data-city-detail="${city}"`}:null;}const m=moments.find(m=>m.id===id);if(m)return{id,title:m.title,sub:range(m)+' · '+cityName(m.city),attr:`data-moment="${id}"`};const s=seasonal.find(s=>s.id===id);return s?{id,title:s.title,sub:'Seasonal idea · '+cityName(s.city),attr:`data-seasonal="${id}"`}:null;}).filter(Boolean);
    showDialog(`<div class="dialog-body"><div class="eyebrow">YOUR LITTLE COLLECTION</div><h2 id="dialog-title">My moments.</h2><p>Places to see. Days to remember.<br>Saved in this browser, ready when you are.</p>${valid.length?valid.map(s=>`<div class="saved-item"><div><h3>${s.title}</h3><p>${s.sub}</p></div><button class="button outline" ${s.attr}>View</button><button class="round-button" data-remove-saved="${s.id}" aria-label="Remove ${s.title}">${icon('close')}</button></div>`).join(''):`<div class="saved-empty">${icon('bookmark')}<p>Your next China moment is waiting.<br>Tap a bookmark to keep it here.</p><button class="button" data-action="browse-saved-empty">Explore the calendar</button></div>`}</div>`);
  }
  function showCalendarStory(){showDialog(`<div class="dialog-art">${icon('moon')}</div><div class="dialog-body dialog-article"><div class="eyebrow">A LITTLE CULTURE · THE CALENDAR</div><h2 id="dialog-title">Two ways to count the days.</h2><p>China uses the Gregorian calendar for everyday schedules. Its traditional calendar adds another layer: festivals, family customs and a way of noticing the seasons.</p><h3>Following the moon, keeping the seasons.</h3><p>The traditional Chinese calendar is lunisolar. Its months follow the moon, while leap months help keep the year aligned with the seasons. That’s why a festival can keep its lunar date but move on the Gregorian calendar.</p><h3>A festival isn’t always a day off.</h3><p>A traditional date, an official holiday period and a local celebration can all be different. We label them separately so you can plan with a little more confidence.</p><h3>Small dates, a bigger story.</h3><p>The small dates in our month view show the lunar month and day. Select a date to read both calendars together.</p><div class="dialog-buttons"><button class="button" data-action="browse-saved-empty">Explore the calendar</button></div><a class="source-link" href="https://www.hko.gov.hk/en/gts/time/calendarinfo.htm" target="_blank" rel="noopener noreferrer">Learn more with the Hong Kong Observatory</a></div>`);}
  function showCultureStory(){showDialog(`<img class="dialog-image" src="assets/lanterns.jpg" alt="Red lanterns in Yangshuo"><div class="dialog-body dialog-article"><div class="eyebrow">A LITTLE CULTURE · BEYOND THE DATE</div><h2 id="dialog-title">A day is more than a date.</h2><p>A calendar can tell you when. A story helps you understand why it matters.</p><h3>Start with a small question.</h3><p>Why share sweet rice balls at Dongzhi? Why do some families celebrate a lunar birthday? What do the 24 solar terms notice about the year?</p><h3>Leave room for local differences.</h3><p>Customs vary between places, communities and families. Treat a tradition as an invitation to ask and discover, rather than a rule everyone follows.</p><h3>And the auspicious days?</h3><p>Traditional almanacs and feng shui offer cultural stories about auspicious timing and surroundings. We present these as beliefs and traditions, separate from weather forecasts and practical travel advice.</p><div class="dialog-buttons"><button class="button" data-moment="dongzhi">Discover Dongzhi</button><button class="button outline" data-action="calendar-story">Explore the lunar calendar</button></div></div>`);}
  function addToCalendar(id){
    const m=moments.find(m=>m.id===id);if(!m)return;
    const next=dateObject(m.end);next.setUTCDate(next.getUTCDate()+1);const end=next.toISOString().slice(0,10).replaceAll('-','');
    const clean=s=>s.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
    const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CCChina//See See China//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${m.id}@ccchina.design`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').split('.')[0]}Z`,`DTSTART;VALUE=DATE:${m.start.replaceAll('-','')}`,`DTEND;VALUE=DATE:${end}`,`SUMMARY:${clean(m.title)}`,`DESCRIPTION:${clean(m.description+' '+m.practical+' Source: '+m.source)}`,`LOCATION:${clean(m.venue)}`,`URL:${m.source}`,'END:VEVENT','END:VCALENDAR',''].join('\r\n');
    const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`ccchina-${id}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Calendar file downloaded. Confirm venue details before you go.');
  }
  async function showCredits(){
    let content='';try{const data=await fetch('assets/sources.json').then(r=>r.json());const records=Array.isArray(data)?data:Array.isArray(data.images)?data.images:Object.values(data).filter(x=>x&&typeof x==='object');content=records.map(r=>`<div class="credit-item"><strong>${escape(r.location||r.place||r.title||r.filename||r.file||'China photography')}</strong><p>${escape(r.photographer||r.author||r.credit||'Photo via Unsplash')}</p>${r.source_url||r.sourceUrl||r.page_url||r.url?`<a href="${escape(r.source_url||r.sourceUrl||r.page_url||r.url)}" target="_blank" rel="noopener noreferrer">Original photograph & licence</a>`:''}</div>`).join('');}catch{content='<p>Photographs sourced from Unsplash. The source manifest is included with this preview.</p>';}
    showDialog(`<div class="dialog-body"><div class="eyebrow">A CLEAR VIEW</div><h2 id="dialog-title">Photography & sources.</h2><p>Destination photos show the named places. They are not live views or photographs of the listed events. The porcelain cup and strawberry still life are AI-generated concept illustrations, not items listed for sale.</p>${content}<div class="dialog-buttons"><a class="button outline" href="assets/sources.json" target="_blank">Full photography credits</a></div><p>Each dated moment includes its own official source. Calendar references: Hong Kong Observatory and the State Council. Weather notes describe seasonal climate.</p></div>`);
  }
  function goCalendar(){if(state.view!=='calendar'){state.selected=state.dailyDate;state.year=Number(state.dailyDate.slice(0,4));state.month=Number(state.dailyDate.slice(5,7))-1;}if(location.hash==='#calendar'){state.view='calendar';renderCalendar();window.scrollTo(0,0);}else location.hash='calendar';}
  function route(){
    const hash=location.hash.replace('#','')||'today';state.experience=['moon','focus'].includes(hash)?hash:null;if(dialog.open)closeDialog();if(hash==='today'||hash==='discover')state.dailyDate=today;state.view=hash==='calendar'?'calendar':'discover';
    document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===hash||((hash==='today'||hash==='discover')&&a.dataset.nav==='today');a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    document.body.classList.toggle('desk-mode',state.view!=='calendar');if(state.view==='calendar')renderCalendar();else renderHome();syncSaved();
    if(hash==='culture')showCultureStory();window.scrollTo(0,0);
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('.skip-link')){event.preventDefault();main.focus({preventScroll:true});main.scrollIntoView({block:'start'});return;}
    const nav=event.target.closest('[data-nav],a.brand');
    if(nav){const hash=nav.getAttribute('href');if(hash==='#today'){event.preventDefault();state.dailyDate=today;if(location.hash==='#today')route();else location.hash='today';return;}if(hash==='#calendar'){event.preventDefault();goCalendar();return;}if(hash==='#culture'&&location.hash==='#culture'){event.preventDefault();showCultureStory();return;}}
    const el=event.target.closest('button');if(!el)return;
    if(el.dataset.dailyFeature){showDailyFeature(el.dataset.dailyFeature);return;}
    if(el.dataset.save){toggleSave(el.dataset.save);return;}
    if(el.dataset.moment){showMoment(el.dataset.moment);return;}
    if(el.dataset.cityDetail){showCity(el.dataset.cityDetail);return;}
    if(el.dataset.seasonal){showSeasonal(el.dataset.seasonal);return;}
    if(el.dataset.removeSaved){toggleSave(el.dataset.removeSaved);showSaved();return;}
    if(el.dataset.goCity){state.city=el.dataset.goCity;state.weatherCity=state.city;state.category='all';closeDialog();goCalendar();return;}
    if(el.dataset.addCalendar){addToCalendar(el.dataset.addCalendar);return;}
    if(el.dataset.dayStep){const next=dateObject(state.dailyDate);next.setUTCDate(next.getUTCDate()+Number(el.dataset.dayStep));state.dailyDate=next.toISOString().slice(0,10);renderHome();main.querySelector('.calendar-paper').classList.add(Number(el.dataset.dayStep)>0?'turn-forward':'turn-back');main.querySelector(`[data-day-step="${el.dataset.dayStep}"]`).focus({preventScroll:true});return;}
    if(el.dataset.date){state.selected=el.dataset.date;const [y,m]=state.selected.split('-').map(Number);state.year=y;state.month=m-1;renderCalendar();if(matchMedia('(max-width:600px)').matches)document.querySelector('.day-panel').scrollIntoView({behavior:'smooth',block:'start'});return;}
    if(el.dataset.category){state.category=el.dataset.category;renderCalendar();return;}
    if(el.dataset.layout){state.layout=el.dataset.layout;renderCalendar();return;}
    if(el.dataset.monthStep){const next=new Date(state.year,state.month+Number(el.dataset.monthStep),1);state.year=next.getFullYear();state.month=next.getMonth();state.selected=iso(state.year,state.month,1);renderCalendar();return;}
    switch(el.dataset.action){
      case 'moon':location.hash='moon';break;
      case 'focus':location.hash='focus';break;
      case 'motion':motionPaused=!motionPaused;try{localStorage.setItem('ccchina-still',String(motionPaused));}catch{}syncMotion();break;
      case 'calendar':goCalendar();break;
      case 'saved':showSaved();break;
      case 'close':closeDialog();break;
      case 'this-month':state.year=Number(today.slice(0,4));state.month=Number(today.slice(5,7))-1;state.selected=today;renderCalendar();break;
      case 'today':state.dailyDate=today;renderHome();main.focus({preventScroll:true});break;
      case 'daily-notes':showDialog(`<div class="dialog-body dialog-article"><div class="eyebrow">宜与忌 · A LITTLE CONTEXT</div><h2 id="dialog-title">A gentle note for the day.</h2><p>Chinese tear-off calendars often pair a large date with 宜 (favourable activities) and 忌 (activities to avoid), drawn from traditional almanac practices.</p><p>Our daily notes borrow that familiar format for small, everyday reminders. They are written by CCChina, not taken from a traditional almanac and not predictions of good or bad fortune.</p><p>Read them as an invitation to slow down, notice something new, and see a little China.</p><button class="button outline" data-action="close">Back to the day</button></div>`);break;
      case 'clear-filters':state.city='all';state.category='all';renderCalendar();break;
      case 'calendar-story':showCalendarStory();break;
      case 'culture-story':showCultureStory();break;
      case 'credits':showCredits();break;
      case 'browse-saved-empty':closeDialog();goCalendar();break;
      case 'next-moment':{const upcoming=moments.filter(m=>matches(m)&&m.start>=state.selected).sort((a,b)=>a.start.localeCompare(b.start))[0];if(upcoming){state.selected=upcoming.start;const [y,m]=upcoming.start.split('-').map(Number);state.year=y;state.month=m-1;renderCalendar();}else toast('No later published dates in this preview. Try another interest.');break;}
      case 'about':showDialog(`<div class="dialog-body"><div class="eyebrow">SEE SEE CHINA</div><h2 id="dialog-title">One day.<br>A little China.</h2><p>CCChina is a daily calendar inspired by Chinese tear-off calendars. Open it for today’s date, a little cultural context and a small window into China.</p><p>This design preview includes lunar dates for 2026–2027 and selected events for December 2026–February 2027. The daily page rotates three sample moments: porcelain, Erhai scenery and seasonal strawberries. Tap the lunar date to explore a month, or 宜 to start an incense-inspired timer. Its lighting is an artistic atmosphere, not live local weather. The current date follows China Standard Time. Its collection is selective, not a comprehensive events listing. Weather is seasonal guidance rather than a live forecast. Saved moments stay on this device.</p><p>Event sources are linked individually. Reservations, entry rules and venue schedules should always be checked with the organiser. Booking links are ordinary external links; affiliate tracking is not enabled.</p><button class="button" data-action="browse-saved-empty">Explore the calendar</button></div>`);break;
    }
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog();}});
  dialog.addEventListener('close',()=>{document.body.style.overflow='';document.body.classList.remove('detail-open');if(location.hash==='#culture'){history.replaceState(null,'','#today');route();}});
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  document.addEventListener('keydown',event=>{if(state.view==='calendar'||state.experience||dialog.open||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||/INPUT|SELECT|TEXTAREA/.test(event.target.tagName))return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){const btn=main.querySelector(`[data-day-step="${event.key==='ArrowRight'?1:-1}"]`);if(btn&&!btn.disabled){event.preventDefault();btn.click();}}});
  window.addEventListener('hashchange',route);
  const refreshToday=()=>{const next=chinaToday();if(next!==today){const following=state.dailyDate===today;const selectedToday=state.selected===today;today=next;if(following)state.dailyDate=today;if(state.view==='calendar'){if(selectedToday){state.selected=today;state.year=Number(today.slice(0,4));state.month=Number(today.slice(5,7))-1;}renderCalendar();}else if(following)renderHome();}};
  document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('page-hidden',document.hidden);if(!document.hidden)refreshToday();});
  setInterval(refreshToday,60000);
  route();
})();
