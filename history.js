(() => {
  'use strict';
  const U=window.FlosFitnessUtils;
  const number=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
  const integer=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0});
  const format=(n,unit='',round=false)=>(round?integer:number).format(n)+(unit?' '+unit:'');
  const shortDate=date=>date.slice(8,10)+'.'+date.slice(5,7)+'.';
  const fullDate=date=>U.formatDateField(date);
  const names={bd:'Bankdrücken',lat:'Latzug',shoulder:'Schulterdrücken',side:'Seitheben',biceps:'Bizeps + Stange',cablecurl:'Kabelzug-Bizeps',triceps:'Trizeps (Kabelzug)','triceps-machine':'Trizepsmaschine'};
  function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=String(text);return el;}
  function add(parent,tag,cls,text){const el=node(tag,cls,text);parent.append(el);return el;}
  function set(id,value){const el=document.getElementById(id);if(el)el.textContent=value;}
  function exerciseName(id,plan,fallback){return names[id]||plan.find(e=>e.id===id)?.name||fallback||'Übung';}
  function stat(parent,value,label){
    const block=add(parent,'div','history-stat');
    add(block,'strong','history-stat-number',value);
    add(block,'small','history-stat-label',label);
    return block;
  }
  function tags(parent,labels){
    if(!labels.length)return;
    const row=add(parent,'div','history-tags');
    labels.forEach(label=>add(row,'span','history-tag',label));
  }
  let selectedWeekStart=null,selectedDay=null;
  function overview(logs,progression,plan,today,legs){
    const selected=U.historyWeekSelection(logs,today,selectedWeekStart);
    selectedWeekStart=selected.isCurrent?null:selected.start;
    if(selectedDay&&(selectedDay<selected.start||selectedDay>selected.asOf))selectedDay=null;
    const info=U.historyOverview(logs,selected.asOf);
    const rangeText=shortDate(info.start)+' – '+shortDate(info.end)+' '+info.end.slice(0,4);
    set('historyWeekRange',rangeText);
    set('historyWeekLabel',selected.isCurrent?'Diese Woche':'Vergangene Woche');
    set('historyActiveDays',String(info.activeDays));
    set('historyActivityLabel',selected.isCurrent?'Diese Woche aktiv':'In dieser Woche aktiv');
    set('historyStreak',selected.isCurrent?(info.streak?info.streak+' '+(info.streak===1?'Tag':'Tage')+' in Folge':'Dein nächstes Training zählt.'):(info.activeDays?info.activeDays+' aktive '+(info.activeDays===1?'Tag':'Tage')+' in dieser Woche':'Keine erfasste Einheit in dieser Woche'));
    document.getElementById('historyWeekPrevious').disabled=!selected.canPrevious;
    document.getElementById('historyWeekNext').disabled=!selected.canNext;
    document.getElementById('historyWeekCurrent').hidden=selected.isCurrent;
    const week=document.getElementById('historyWeek');
    week.replaceChildren();
    const maxSets=Math.max(1,...info.days.map(d=>d.sets));
    info.days.forEach((day,i)=>{
      const cell=add(week,'button','week-day'+(day.date===today?' is-today':'')+(day.date>today?' is-future':'')+(day.date===selectedDay?' is-selected':'')+(day.types.length?' has-training':''));
      cell.type='button';cell.dataset.date=day.date;cell.disabled=day.date>today;
      cell.setAttribute('aria-pressed',String(day.date===selectedDay));
      const label=['Mo','Di','Mi','Do','Fr','Sa','So'][i];
      const types=day.types.map(t=>({fitness:'Kraft',run:'Laufen',bike:'Rad'})[t]);
      cell.setAttribute('aria-label',label+' '+fullDate(day.date)+': '+(types.length?types.join(', '):'kein Training')+(day.sets?', '+day.sets+' erfasste Kraftsätze':''));
      const track=add(cell,'span','week-bar-track');
      if(day.sets>0){
        const bar=add(track,'span','week-bar');bar.style.height=(100*day.sets/maxSets)+'%';
      }
      const dots=add(cell,'span','week-dots');
      ['fitness','run','bike'].filter(type=>day.types.includes(type)).forEach(type=>{const dot=add(dots,'i','week-dot '+type+' active');dot.setAttribute('aria-hidden','true');});
      add(cell,'span','week-label',label);
      add(cell,'span','week-date',day.date.slice(8,10)+'.');
    });
    const comparison=U.historyVolumeComparison(info);
    set('historyWeekSets',format(info.sets,'',true));
    set('historyWeekVolume',format(comparison.current,'kg',true));
    set('historyPreviousVolume',comparison.previous>0?'Vorwoche: '+format(comparison.previous,'kg',true):'Kein Vergleichsvolumen');
    set('historyVolumeDelta',comparison.percent===null?'–':(comparison.percent>0?'+':comparison.percent<0?'−':'')+format(Math.abs(comparison.percent),'%'));
    const weekday=['So','Mo','Di','Mi','Do','Fr','Sa'][new Date(selected.asOf+'T00:00:00Z').getUTCDay()];
    const comparableDays=weekday==='Mo'?'Montag':'Mo–'+weekday;
    set('historyVolumeContext',comparison.percent===null?'Noch kein vergleichbares Kraftvolumen in der Vorwoche':'Kraftvolumen zur Vorwoche · '+comparableDays);
    const volumeCard=document.getElementById('historyVolumeCard');
    volumeCard.dataset.direction=comparison.direction;
    set('historyVolumeDirection',({up:'↑',down:'↓',equal:'→',unavailable:'–'})[comparison.direction]);
    const bars=document.getElementById('historyVolumeBars');
    bars.hidden=comparison.previous===0&&comparison.current===0;
    document.getElementById('historyVolumeCurrentBar').style.width=comparison.currentWidth+'%';
    document.getElementById('historyVolumePreviousBar').style.width=comparison.previousWidth+'%';
    bars.setAttribute('aria-label','Gewählte Woche: '+format(comparison.current,'kg',true)+'; vergleichbare Vorwoche: '+format(comparison.previous,'kg',true));
    const setChange=info.sets-info.previousSets;
    set('historySetsDelta',info.previousSets>0?(setChange>0?'+':setChange<0?'−':'')+format(Math.abs(setChange),'',true)+' zur Vorwoche':'Erfasste Kraftsätze');
    set('historyWeekRun',format(info.runDistance,'km'));
    set('historyWeekBike',format(info.bikeDistance,'km'));
    set('historyWeekIncreases',String(info.increases));
    renderSelectedDay(logs,plan,today,legs);
    const ready=plan.filter(e=>Number(progression?.[e.id]?.markers)>=3);
    const next=document.getElementById('historyReady');
    next.replaceChildren();
    if(ready.length){
      add(next,'strong','',ready.length+' '+(ready.length===1?'Übung bereit zum Erhöhen':'Übungen bereit zum Erhöhen'));
      add(next,'p','',ready.map(e=>exerciseName(e.id,plan)).join(' · '));
    }else{
      add(next,'strong','','Nächste Steigerung');
      add(next,'p','','Deine Hoch-Marker sammeln sich weiter.');
    }
  }
  const metricsFor=id=>id==='run'?[['pace','Beste Pace'],['distance','Distanz']]:id==='bike'?[['speed','Bestes Ø-Tempo'],['distance','Distanz']]:id==='abs'?[['reps','Wiederholungen'],['volume','Trainingsvolumen'],['weight','Höchstes Satzgewicht']]:[['weight','Höchstes Satzgewicht'],['volume','Trainingsvolumen'],['reps','Wiederholungen']];
  function formatMetric(value,metric){
    if(metric==='pace')return U.formatPace(value)+' min/km';
    return format(value,({weight:'kg',volume:'kg',reps:'Wdh.',speed:'km/h',distance:'km'})[metric],metric==='volume'||metric==='reps');
  }
  function svgNode(tag,attrs={}){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));
    return el;
  }
  function chart(root,points,metric){
    root.replaceChildren();
    if(!points.length){add(root,'div','history-chart-empty','Noch keine gespeicherten Werte für diese Kennzahl.');return;}
    if(points.length===1){add(root,'div','history-chart-empty single','Erster Wert erfasst. Ab dem zweiten Trainingstag entsteht dein Verlauf.');return;}
    const vals=points.map(p=>p.value),min=Math.min(...vals),max=Math.max(...vals),pad=Math.max((max-min)*.16,Math.abs(max)*.025,.01);
    const low=Math.max(0,min-pad),high=max+pad, w=320,h=112,l=9,r=311,t=9,b=100;
    const coords=points.map((p,i)=>[l+(r-l)*i/(points.length-1),b-(b-t)*(p.value-low)/(high-low)]);
    const svg=svgNode('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':points.map(p=>fullDate(p.date)+': '+formatMetric(p.value,metric)).join('; ')});
    [t,(t+b)/2,b].forEach(y=>svg.append(svgNode('line',{x1:l,x2:r,y1:y,y2:y,class:'trend-grid'})));
    const line=coords.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ');
    svg.append(svgNode('path',{d:line+' L'+r+' '+b+' L'+l+' '+b+' Z',class:'trend-area'}));
    svg.append(svgNode('path',{d:line,class:'trend-line'}));
    coords.forEach(([x,y],i)=>{
      const point=svgNode('circle',{cx:x,cy:y,r:i===coords.length-1?4.5:3,class:'trend-point'+(i===coords.length-1?' last':'')});
      const title=svgNode('title');title.textContent=fullDate(points[i].date)+': '+formatMetric(points[i].value,metric);point.append(title);svg.append(point);
    });
    root.append(svg);
    const dates=add(root,'div','trend-dates');
    add(dates,'span','',shortDate(points[0].date));add(dates,'span','',shortDate(points.at(-1).date));
  }
  let chartId='',chartMetric='';
  function renderTrend(logs,progression,plan,today){
    const exercise=document.getElementById('historyExercise'), metric=document.getElementById('historyMetric');
    if(!exercise.options.length){
      const actual=U.historyRecords(logs,today).filter(l=>!U.historyIsReference(l)).slice().sort((a,b)=>b.date.localeCompare(a.date));
      const ids=new Set(plan.map(e=>e.id));
      chartId=actual.find(l=>l.type==='fitness'&&ids.has(l.exerciseId))?.exerciseId||actual.find(l=>l.type==='run'||l.type==='bike')?.type||plan[0]?.id||'run';
      const options=add(exercise,'optgroup','');options.label='Krafttraining';
      plan.forEach(e=>{const option=add(options,'option','',exerciseName(e.id,plan));option.value=e.id;});
      const cardio=add(exercise,'optgroup','');cardio.label='Ausdauer';
      [['run','Laufen'],['bike','Radfahren']].forEach(([id,label])=>{const option=add(cardio,'option','',label);option.value=id;});
      exercise.value=chartId;
    }
    if(!chartId||exercise.value!==chartId){chartId=exercise.value;chartMetric='';}
    const available=metricsFor(chartId);
    if(!available.some(([id])=>id===chartMetric))chartMetric=available[0][0];
    const currentOptions=Array.from(metric.options).map(o=>o.value).join(',');
    if(currentOptions!==available.map(x=>x[0]).join(',')){
      metric.replaceChildren();
      available.forEach(([id,label])=>{const option=add(metric,'option','',label);option.value=id;});
    }
    metric.value=chartMetric;
    const points=U.historySeries(logs,chartId,chartMetric,today);
    const latest=points.at(-1),previous=points.at(-2);
    set('historyTrendValue',latest?formatMetric(latest.value,chartMetric):'–');
    const sub=document.getElementById('historyTrendDelta');
    sub.classList.remove('positive','negative');
    if(latest&&previous){
      const diff=latest.value-previous.value;
      const better=chartMetric==='pace'?-diff:diff;
      if(Math.abs(diff)<1e-8)sub.textContent='Unverändert zum vorherigen Trainingstag';
      else if(chartMetric==='pace'){
        sub.textContent=(diff<0?'−':'+')+Math.round(Math.abs(diff)*60)+' Sek./km zum letzten Trainingstag';
        sub.classList.add(better>0?'positive':'negative');
      }else{
        sub.textContent=(diff>0?'+':'−')+formatMetric(Math.abs(diff),chartMetric)+' zum letzten Trainingstag';
        sub.classList.add(better>0?'positive':'negative');
      }
    }else sub.textContent=latest?'Erfasst am '+fullDate(latest.date):'Noch keine Messwerte';
    const meta=document.getElementById('historyTrendMeta');meta.replaceChildren();
    if(chartId!=='run'&&chartId!=='bike'){
      const p=progression?.[chartId]||{};
      const reference=Number(p.referenceWeight)||0;
      if(reference>0)add(meta,'span','',format(reference,'kg')+' Referenz');
      add(meta,'span','',Math.min(3,Math.max(0,Number(p.markers)||0))+'/3 Hoch');
      add(meta,'span','',(Number(p.confirmedIncreases)||0)+' bestätigte Steigerungen');
      if(p.lastIncrease?.date&&Number(p.lastIncrease.to)>0)add(meta,'span','', 'Zuletzt erhöht: '+fullDate(p.lastIncrease.date)+' auf '+format(Number(p.lastIncrease.to),'kg'));
    }else add(meta,'span','','Je Trainingstag: '+(chartMetric==='distance'?'Gesamtdistanz':chartId==='run'?'schnellste erfasste Pace':'höchstes erfasstes Ø-Tempo'));
    chart(document.getElementById('historyTrendChart'),points,chartMetric);
    const list=document.getElementById('historyTrendData');list.replaceChildren();
    if(points.length){
      points.slice().reverse().forEach(p=>{const row=add(list,'div','trend-data-row');add(row,'span','',fullDate(p.date));add(row,'strong','',formatMetric(p.value,chartMetric));});
    }else add(list,'p','empty-state','Keine Werte vorhanden.');
  }
  function strengthCard(group,plan){
    const card=node('details','session-card strength-session');
    const summary=add(card,'summary','session-summary');
    const header=add(summary,'div','session-head');
    const label=add(header,'div','session-title');
    add(label,'p','session-kicker','KRAFTTRAINING');
    add(label,'h3','',group.workout==='legs'?'Leg Day':'Oberkörper');
    const chevron=add(header,'span','session-chevron','');chevron.setAttribute('aria-hidden','true');
    const allSets=group.logs.flatMap(U.historySets),vol=group.logs.reduce((sum,l)=>sum+U.historyVolume(l),0);
    const metrics=add(summary,'div','session-stats');
    stat(metrics,new Set(group.logs.map(l=>l.exerciseId)).size,'Übungen');
    stat(metrics,allSets.length,'Sätze');
    stat(metrics,format(vol,'kg',true),'Volumen');
    const increases=group.logs.filter(l=>l.confirmedIncrease).length;
    const alt=new Set(U.choiceGroups.map(g=>g.alternative));
    const labels=[];
    if(increases)labels.push(increases+' '+(increases===1?'Steigerung':'Steigerungen'));
    if(group.logs.some(l=>alt.has(l.exerciseId)))labels.push('Alternative genutzt');
    tags(summary,labels);
    const detail=add(card,'div','session-details');
    group.logs.forEach(log=>{
      const entry=add(detail,'article','session-exercise');
      const heading=add(entry,'div','session-exercise-head');
      add(heading,'strong','',exerciseName(log.exerciseId,plan,log.title));
      add(heading,'span','',format(U.historyVolume(log),'kg',true));
      const sets=U.historySets(log);
      const line=add(entry,'p','session-set-values',sets.length?sets.map(s=>(Number(s.kg)>0?format(Number(s.kg),'kg')+' × ':'')+format(Number(s.reps),'Wdh.',true)).join(' · '):'Keine vollständigen Satzwerte');
      if(log.confirmedIncrease)add(entry,'p','session-increase','↑ '+format(Number(log.confirmedIncrease.from)||0,'kg')+' → '+format(Number(log.confirmedIncrease.to)||0,'kg'));
      if(log.note)add(entry,'p','session-note',log.note);
    });
    return card;
  }
  function cardioCard(group,plan){
    const log=group.logs[0],run=group.type==='run';
    const card=node('article','session-card cardio-session '+(run?'run-session':'bike-session'));
    const header=add(card,'div','session-head');
    const label=add(header,'div','session-title');
    add(label,'p','session-kicker',group.reference?'PLAN-REFERENZ':run?'LAUFEN':'RADFAHREN');
    add(label,'h3','',log.title||(run?'Laufen':'Radfahren'));
    const distance=U.historyDistance(log),minutes=Number(log.minutes)>0?Number(log.minutes):0,performance=run?U.historyPace(log):U.historySpeed(log);
    const metrics=add(card,'div','session-stats');
    stat(metrics,distance>0?format(distance,'km'):'–','Distanz');
    stat(metrics,minutes>0?format(minutes,'min'):'–','Dauer');
    stat(metrics,performance>0?(run?U.formatPace(performance):format(performance)):'–',run?'min/km':'km/h');
    if(run&&Number(log.pulse)>0)add(card,'p','session-note','Ø Puls: '+format(Number(log.pulse),'bpm',true));
    if(log.note)add(card,'p','session-note',log.note);
    if(group.reference)add(card,'p','reference-note','Historischer Referenzwert · nicht in Wochenstatistik oder Trend enthalten.');
    return card;
  }
  function renderSelectedDay(logs,plan,today,legs){
    const panel=document.getElementById('historyDayDetail');
    panel.hidden=!selectedDay;
    if(!selectedDay)return;
    const groups=U.historyTimeline(logs,{sport:'all',period:'day',day:selectedDay,asOf:today,legIds:legs});
    set('historyDayTitle',selectedDay===today?'Heute':new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(selectedDay+'T00:00:00Z')));
    set('historyDaySubtitle',groups.length?groups.length+' '+(groups.length===1?'Trainingsgruppe':'Trainingsgruppen'):'Keine erfasste Einheit');
    const list=document.getElementById('historyDaySessions');list.replaceChildren();
    if(!groups.length){
      add(list,'p','day-empty','An diesem Tag ist kein Training gespeichert.');
      return;
    }
    groups.forEach(group=>list.append(group.type==='fitness'?strengthCard(group,plan):cardioCard(group,plan)));
  }
  let sport='all',period='all',limit=12;
  function timeline(logs,plan,today,legs){
    const week=U.historyWeekSelection(logs,today,selectedWeekStart);
    const groups=U.historyTimeline(logs,{sport,period,asOf:today,weekAsOf:week.asOf,legIds:legs});
    set('historyCount',groups.length+' '+(groups.length===1?'Gruppe':'Gruppen'));
    const more=document.getElementById('historyMore');more.hidden=groups.length<=limit;
    const list=document.getElementById('logList');list.replaceChildren();
    if(!groups.length){add(list,'div','empty-state','Keine Trainingseinträge für diese Auswahl.');return;}
    let date=null;
    for(const group of groups.slice(0,limit)){
      if(group.date!==date){
        date=group.date;
        const day=add(list,'div','history-date-row');
        add(day,'h3','',date===today?'Heute':date===U.historyDateShift(today,-1)?'Gestern':fullDate(date));
        if(date===today||date===U.historyDateShift(today,-1))add(day,'span','',fullDate(date));
      }
      if(group.type==='fitness')list.append(strengthCard(group,plan));
      else list.append(cardioCard(group,plan));
    }
  }
  function mount(getState,plan,getToday,legs){
    const data=()=>getState();
    const renderOverview=()=>overview(data().logs,data().progression,plan,getToday(),legs);
    const renderInsights=()=>renderTrend(data().logs,data().progression,plan,getToday());
    const renderLogs=()=>timeline(data().logs,plan,getToday(),legs);
    function wireFilter(id,attr,valid,update){
      const root=document.getElementById(id);
      root.addEventListener('click',event=>{
        const button=event.target.closest('button[data-'+attr+']');
        if(!button||!valid.includes(button.dataset[attr]))return;
        update(button.dataset[attr]);limit=12;
        root.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});
        renderLogs();
      });
    }
    wireFilter('historyFilters','filter',['all','fitness','run','bike'],v=>{sport=v;});
    wireFilter('historyPeriods','period',['all','week','month'],v=>{period=v;});
    function updatePeriod(value){
      period=value;limit=12;
      document.querySelectorAll('#historyPeriods button').forEach(button=>{
        const active=button.dataset.period===value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
      });
    }
    function navigateWeek(direction){
      const selection=U.historyWeekSelection(data().logs,getToday(),selectedWeekStart);
      if(direction<0&&!selection.canPrevious||direction>0&&!selection.canNext)return;
      selectedWeekStart=direction===0?null:U.historyDateShift(selection.start,7*direction);
      selectedDay=null;
      updatePeriod('week');renderOverview();renderLogs();
    }
    document.getElementById('historyWeekPrevious').addEventListener('click',()=>navigateWeek(-1));
    document.getElementById('historyWeekNext').addEventListener('click',()=>navigateWeek(1));
    document.getElementById('historyWeekCurrent').addEventListener('click',()=>navigateWeek(0));
    const calendar=document.getElementById('historyWeek');
    function updateDaySelection(){
      calendar.querySelectorAll('[data-date]').forEach(button=>{
        const active=button.dataset.date===selectedDay;
        button.classList.toggle('is-selected',active);button.setAttribute('aria-pressed',String(active));
      });
      renderSelectedDay(data().logs,plan,getToday(),legs);
    }
    calendar.addEventListener('click',event=>{
      const button=event.target.closest('button[data-date]');
      if(!button||button.disabled)return;
      selectedDay=selectedDay===button.dataset.date?null:button.dataset.date;
      updateDaySelection();
    });
    document.getElementById('historyDayClose').addEventListener('click',()=>{
      const previous=selectedDay;selectedDay=null;updateDaySelection();
      Array.from(calendar.querySelectorAll('[data-date]')).find(button=>button.dataset.date===previous)?.focus({preventScroll:true});
    });
    document.getElementById('historyMore').addEventListener('click',()=>{limit+=12;renderLogs();});
    document.getElementById('historyExercise').addEventListener('change',()=>{chartMetric='';renderInsights();});
    document.getElementById('historyMetric').addEventListener('change',event=>{chartMetric=event.target.value;renderInsights();});
    return {renderOverview,renderInsights,renderLogs};
  }
  window.FlosFitnessHistory=Object.freeze({mount});
})();
