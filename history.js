(() => {
  'use strict';
  const U=window.FlosFitnessUtils;
  const number=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
  const integer=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0});
  const preciseKg=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:12,useGrouping:false}).format(n)+' kg';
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
    if(metric==='weight')return preciseKg(value);
    return format(value,({weight:'kg',volume:'kg',reps:'Wdh.',speed:'km/h',distance:'km',pulse:'bpm'})[metric],metric==='volume'||metric==='reps');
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
      if(reference>0)add(meta,'span','',preciseKg(reference)+' Referenz');
      add(meta,'span','',Math.min(3,Math.max(0,Number(p.markers)||0))+'/3 Hoch');
      if(chartId!=='abs'){
        const increases=U.actualWeightIncreases(logs,today,chartId);
        add(meta,'span','',increases.length+' '+(increases.length===1?'Gewichtsrekord':'Gewichtsrekorde'));
        const last=increases[0];
        if(last)add(meta,'span','','Letzter Gewichtsrekord: '+fullDate(last.date)+' auf '+preciseKg(last.value));
      }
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
    const increases=group.weightIncreases||[];
    const alt=new Set(U.choiceGroups.map(g=>g.alternative));
    const labels=[];
    if(increases.length)labels.push(increases.length+' '+(increases.length===1?'Gewichtsrekord':'Gewichtsrekorde'));
    if(group.logs.some(l=>alt.has(l.exerciseId)))labels.push('Alternative genutzt');
    if(group.logs.some(l=>l.note?.startsWith('Nachgetragen: Satzwerte aus der gespeicherten Einheit vom 03.12.2026')))labels.push('Satzwerte nachgetragen');
    tags(summary,labels);
    const detail=add(card,'div','session-details');
    const shownIncreases=new Set();
    group.logs.forEach(log=>{
      const entry=add(detail,'article','session-exercise');
      const heading=add(entry,'div','session-exercise-head');
      add(heading,'strong','',exerciseName(log.exerciseId,plan,log.title));
      add(heading,'span','',format(U.historyVolume(log),'kg',true));
      const sets=U.historySets(log);
      const line=add(entry,'p','session-set-values',sets.length?sets.map(s=>(Number(s.kg)>0?preciseKg(Number(s.kg))+' × ':'')+format(Number(s.reps),'Wdh.',true)).join(' · '):'Keine vollständigen Satzwerte');
      const increase=increases.find(r=>r.exerciseId===log.exerciseId&&sets.some(s=>Number(s.kg)===r.value&&Number.isInteger(Number(s.reps))));
      if(increase&&!shownIncreases.has(log.exerciseId)){
        add(entry,'p','session-increase','↑ '+preciseKg(increase.previousValue)+' → '+preciseKg(increase.value)+' · Gewichtsrekord');
        shownIncreases.add(log.exerciseId);
      }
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

  // Best performances and year view are rendered from local data only.
  let recordFilter='all',recordLimit=6,recordMode='latest';
  let heatYear=null,heatMonth=null,heatDay=null,heatScrollPending=true;
  const monthNames=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  const milestones=[10,25,50,100,150,200,300,365,500,750,1000,1500,2000];
  function recordValue(record){
    if(record.metric==='pace')return U.formatPace(record.value)+' min/km';
    if(record.metric==='weight')return preciseKg(record.value);
    return format(record.value,record.unit,record.metric==='volume'||record.metric==='reps');
  }
  function recordTitle(record,plan){
    return record.sport==='fitness'?exerciseName(record.exerciseId,plan):record.sport==='run'?'Laufen':'Radfahren';
  }
  function renderRecords(logs,plan,today){
    const result=U.trainingRecords(logs,today);
    const list=document.getElementById('historyRecords');list.replaceChildren();
    const filtered=(recordMode==='latest'?result.events:result.best).filter(r=>recordFilter==='all'||r.sport===recordFilter);
    set('historyRecordCount',filtered.length+' '+(recordMode==='latest'?'Verbesserungen':'Bestwerte'));
    for(const record of filtered.slice(0,recordLimit)){
      const card=add(list,'article','record-card '+record.sport);
      const top=add(card,'div','record-top');
      add(top,'span','record-type',recordTitle(record,plan));
      add(top,'span','record-date',shortDate(record.date)+record.date.slice(0,4));
      add(card,'strong','record-value',recordValue(record));
      add(card,'p','record-label',record.label);
      if(record.previousValue!==null){
        const diff=record.value-record.previousValue;
        const delta=record.metric==='pace'?'−'+Math.round(Math.abs(diff)*60)+' Sek./km':(diff>0?'+':'−')+format(Math.abs(diff),record.unit,record.metric==='volume'||record.metric==='reps');
        add(card,'span','record-delta',delta+' zum vorherigen Rekord');
      }else add(card,'span','record-baseline','Erster erfasster Bestwert');
    }
    if(!filtered.length)add(list,'p','empty-state',recordMode==='latest'?'Noch keine neuen Rekorde in dieser Auswahl. Unter Bestwerte findest du deine bisherigen Referenzen.':'Noch keine gespeicherten Bestwerte in dieser Auswahl.');
    const more=document.getElementById('historyRecordsMore');more.hidden=filtered.length<=recordLimit;
    const count=result.trainingDays,next=milestones.find(n=>n>count)||Math.ceil((count+1)/500)*500;
    const achieved=milestones.filter(n=>n<=count).at(-1)||0;
    set('historyMilestoneDays',format(count,'',true));
    set('historyMilestoneText',achieved?achieved+' Trainingstage erreicht · nächstes Ziel '+next: 'Nächstes Ziel: '+next+' Trainingstage');
    document.getElementById('historyMilestoneFill').style.width=Math.min(100,count/next*100)+'%';
    set('historyMilestoneRemaining',Math.max(0,next-count)+' bis zum nächsten Meilenstein');
  }

  function renderHeatDetail(logs,plan,today,legs){
    const panel=document.getElementById('heatDayDetail');panel.hidden=!heatDay;
    if(!heatDay)return;
    set('heatDayTitle',new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(heatDay+'T00:00:00Z')));
    const list=document.getElementById('heatDaySessions');list.replaceChildren();
    const groups=U.historyTimeline(logs,{sport:'all',period:'day',day:heatDay,asOf:today,legIds:legs});
    if(!groups.length)add(list,'p','day-empty','An diesem Tag ist kein Training gespeichert.');
    else groups.forEach(group=>list.append(group.type==='fitness'?strengthCard(group,plan):cardioCard(group,plan)));
  }
  function renderHeatmap(logs,plan,today,legs){
    const nowYear=Number(today.slice(0,4)),nowMonth=Number(today.slice(5,7));
    const actual=U.historyRecords(logs,today).filter(l=>!U.historyIsReference(l));
    const firstYear=actual.reduce((earliest,l)=>Math.min(earliest,Number(l.date.slice(0,4))),nowYear);
    const year=Math.min(nowYear,Math.max(firstYear,heatYear||nowYear));
    heatYear=year===nowYear?null:year;
    if(heatMonth===null)heatMonth=year===nowYear?nowMonth:12;
    heatMonth=Math.min(12,Math.max(1,heatMonth));
    if(year===nowYear)heatMonth=Math.min(nowMonth,heatMonth);
    if(heatDay&&Number(heatDay.slice(0,4))!==year)heatDay=null;
    const calendar=U.trainingYear(logs,year,today,legs);
    set('heatYear',String(year));
    set('heatYearSummary',calendar.activeDays+' aktive '+(calendar.activeDays===1?'Tag':'Tage')+' · '+calendar.sessions+' Einheiten');
    document.getElementById('heatPrev').disabled=year<=firstYear;
    document.getElementById('heatNext').disabled=year>=nowYear;
    const select=document.getElementById('heatMonth');
    if(!select.options.length)monthNames.forEach((name,i)=>{const option=add(select,'option','',name);option.value=String(i+1);});
    Array.from(select.options).forEach((option,i)=>option.disabled=year===nowYear&&i+1>nowMonth);
    select.value=String(heatMonth);
    const container=document.getElementById('heatScroll'),grid=document.getElementById('heatGrid');
    const oldScroll=container.scrollLeft;
    grid.replaceChildren();
    grid.style.setProperty('--heat-weeks',String(calendar.days.length/7));
    calendar.days.forEach((day,i)=>{
      const cell=add(grid,'button','heat-cell');
      cell.type='button';
      cell.dataset.date=day.date;cell.dataset.level=String(Math.min(day.sessions,3));
      cell.disabled=!day.inYear||day.future;
      if(!day.inYear)cell.classList.add('out-year');
      if(day.future)cell.classList.add('future');
      if(day.date===today)cell.classList.add('today');
      if(day.date===heatDay)cell.classList.add('selected');
      cell.setAttribute('aria-pressed',String(day.date===heatDay));
      const sportNames=day.types.map(t=>({fitness:'Kraft',run:'Laufen',bike:'Rad'})[t]);
      const label=fullDate(day.date)+': '+(day.sessions?day.sessions+' '+(day.sessions===1?'Einheit':'Einheiten')+', '+sportNames.join(', '):'kein Training');
      cell.setAttribute('aria-label',label);
      cell.title=label;
      // Month starts are marked with a short month name in the row above.
      if(day.inYear&&day.date.endsWith('-01')){
        const month=Number(day.date.slice(5,7)),column=Math.floor(i/7)+1;
        cell.dataset.monthStart=String(month);
      }
    });
    const monthRow=document.getElementById('heatMonthRow');monthRow.replaceChildren();
    monthRow.style.setProperty('--heat-weeks',String(calendar.days.length/7));
    calendar.days.forEach((day,i)=>{
      if(day.inYear&&day.date.endsWith('-01')){
        const m=Number(day.date.slice(5,7));
        const label=add(monthRow,'span','heat-month-label',monthNames[m-1].slice(0,3)+'.');
        label.style.gridColumn=String(Math.floor(i/7)+1)+' / span 3';
      }
    });
    const stats=calendar.months[heatMonth-1];
    set('heatMonthTitle',monthNames[heatMonth-1]+' '+year);
    set('heatMonthActive',String(stats.activeDays));
    set('heatMonthSets',String(stats.sets));
    set('heatMonthRun',format(stats.runDistance,'km'));
    set('heatMonthBike',format(stats.bikeDistance,'km'));
    if(heatScrollPending){
      requestAnimationFrame(()=>{
        const first=grid.querySelector('[data-month-start="'+heatMonth+'"]');
        if(first){
          const box=first.getBoundingClientRect(),scrollBox=container.getBoundingClientRect();
          container.scrollLeft=Math.max(0,container.scrollLeft+box.left-scrollBox.left-4);
        }
      });
      // If the history page is not visible yet, keep the pending jump.
      if(container.clientWidth>0)heatScrollPending=false;
    }else container.scrollLeft=oldScroll;
    renderHeatDetail(logs,plan,today,legs);
  }


  let muscleDays=7,enduranceSport='run';
  function renderMuscles(logs,plan,today){
    const balance=U.muscleBalance(logs,today,muscleDays);
    set('muscleRange',shortDate(balance.start)+' – '+shortDate(balance.end));
    set('muscleTotal',format(balance.total,'',true));set('muscleDays',balance.activeDays+' Krafttrainingstage');
    const list=document.getElementById('muscleBars');list.replaceChildren();
    const maximum=Math.max(1,...balance.groups.map(g=>g.sets));
    for(const group of balance.groups){
      const row=add(list,'details','muscle-row'+(group.sets?' active':''));
      const summary=add(row,'summary','muscle-summary');add(summary,'span','muscle-name',group.label);
      const fill=add(add(summary,'span','muscle-track'),'i','muscle-fill');fill.style.width=100*group.sets/maximum+'%';
      add(summary,'strong','muscle-value',String(group.sets));
      add(summary,'span','muscle-caret','').setAttribute('aria-hidden','true');
      const detail=add(row,'div','muscle-detail');
      group.exercises.filter(e=>e.sets>0).forEach(e=>{
        const item=add(detail,'div','muscle-exercise');add(item,'span','',exerciseName(e.id,plan));add(item,'strong','',e.sets+' Sätze');
      });
      if(!group.sets)add(detail,'p','muscle-empty','Keine direkt zugeordneten Sätze im Zeitraum.');
    }
    if(balance.unassigned)add(list,'p','history-footnote',balance.unassigned+' Sätze ohne Muskelgruppen-Zuordnung.');
  }
  function enduranceDelta(value,metric){
    if(value===null||value===undefined)return 'Noch kein vergleichbarer früherer Trainingstag';
    if(Math.abs(value)<1e-8)return 'Unverändert';
    const sign=value>0?'+':'−';
    if(metric==='pace')return sign+Math.round(Math.abs(value)*60)+' Sek./km';
    return sign+format(Math.abs(value),metric==='pulse'?'bpm':'km/h',metric==='pulse');
  }
  function renderEndurance(logs,today){
    const result=U.enduranceComparison(logs,enduranceSport,today),run=enduranceSport==='run';
    const body=document.getElementById('enduranceResults');body.replaceChildren();
    if(!result.latest){add(body,'p','empty-state','Noch keine vollständige '+(run?'Lauf-':'Radfahr-')+'Einheit gespeichert.');return;}
    const latest=result.latest,previous=result.previous;
    const heading=add(body,'div','endurance-latest');
    add(heading,'strong','',latest.title);add(heading,'span','',fullDate(latest.date)+' · '+format(latest.distance,'km')+' · '+format(latest.minutes,'min'));
    const stats=add(body,'div','endurance-stat-grid'),pace=add(stats,'div','endurance-stat');
    add(pace,'small','',run?'Ø Pace':'Ø Tempo');
    add(pace,'strong','',run?U.formatPace(latest.value)+' min/km':format(latest.value,'km/h'));
    const performance=add(pace,'span','endurance-change',enduranceDelta(result.performanceDelta,run?'pace':'speed'));
    if(result.performanceDelta!==null&&Math.abs(result.performanceDelta)>1e-8)performance.classList.add((run?result.performanceDelta<0:result.performanceDelta>0)?'improved':'changed');
    if(run){
      const pulse=add(stats,'div','endurance-stat');
      add(pulse,'small','','Ø Puls');add(pulse,'strong','',latest.pulse!==null?format(latest.pulse,'bpm',true):'–');
      const delta=add(pulse,'span','endurance-change',latest.pulse===null?'Puls nicht erfasst':enduranceDelta(result.pulseDelta,'pulse'));
      if(result.pulseDelta!==null&&result.pulseDelta<0)delta.classList.add('improved');
    }
    if(previous)add(body,'p','endurance-context','Tempo-Vergleich: '+fullDate(previous.date)+' · '+format(previous.distance,'km')+' · '+(run?U.formatPace(previous.value)+' min/km':format(previous.value,'km/h')));
    if(run&&result.pulsePrevious)add(body,'p','endurance-context','Pulsvergleich: '+fullDate(result.pulsePrevious.date)+' · '+format(result.pulsePrevious.pulse,'bpm',true)+' · '+U.formatPace(result.pulsePrevious.value)+' min/km');
    const trend=add(body,'div','endurance-trend');add(trend,'h3','',run?'Pace-Verlauf':'Tempo-Verlauf');add(trend,'p','history-footnote','Bis zu 8 vergleichbare Trainingstage');
    chart(add(trend,'div','history-trend-chart'),result.points,run?'pace':'speed');
    if(run&&latest.pulse!==null){
      const pulseTrend=add(body,'div','endurance-trend');add(pulseTrend,'h3','','Puls bei ähnlicher Pace');
      if(result.pulsePoints.length<2)add(pulseTrend,'p','endurance-context','Für einen Pulsvergleich fehlen noch vergleichbare Läufe mit erfasstem Puls.');
      else chart(add(pulseTrend,'div','history-trend-chart'),result.pulsePoints,'pulse');
    }
    const details=add(body,'details','endurance-detail');add(details,'summary','','Vergleichswerte ansehen');
    for(const point of result.points.slice().reverse()){
      const row=add(details,'div','trend-data-row');add(row,'span','',fullDate(point.date)+' · '+format(point.distance,'km'));add(row,'strong','',run?U.formatPace(point.value)+' min/km':format(point.value,'km/h'));
    }
  }

  function mount(getState,plan,getToday,legs){
    const data=()=>getState();
    const renderOverview=()=>{overview(data().logs,data().progression,plan,getToday(),legs);renderRecords(data().logs,plan,getToday());renderHeatmap(data().logs,plan,getToday(),legs);renderMuscles(data().logs,plan,getToday());renderEndurance(data().logs,getToday());};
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
    document.getElementById('musclePeriods').addEventListener('click',event=>{
      const b=event.target.closest('button[data-days]');if(!b||!['7','28'].includes(b.dataset.days))return;
      muscleDays=Number(b.dataset.days);
      document.querySelectorAll('#musclePeriods button').forEach(button=>{button.classList.toggle('active',button===b);button.setAttribute('aria-pressed',String(button===b));});
      renderMuscles(data().logs,plan,getToday());
    });
    document.getElementById('enduranceSports').addEventListener('click',event=>{
      const b=event.target.closest('button[data-sport]');if(!b||!['run','bike'].includes(b.dataset.sport))return;
      enduranceSport=b.dataset.sport;
      document.querySelectorAll('#enduranceSports button').forEach(button=>{button.classList.toggle('active',button===b);button.setAttribute('aria-pressed',String(button===b));});
      renderEndurance(data().logs,getToday());
    });
    function records(){renderRecords(data().logs,plan,getToday());}
    function heat(){renderHeatmap(data().logs,plan,getToday(),legs);}
    document.getElementById('historyRecordFilters').addEventListener('click',event=>{
      const button=event.target.closest('button[data-record-sport]');
      if(!button||!['all','fitness','run','bike'].includes(button.dataset.recordSport))return;
      recordFilter=button.dataset.recordSport;recordLimit=6;
      document.querySelectorAll('#historyRecordFilters button').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});
      records();
    });
    document.getElementById('historyRecordMode').addEventListener('click',event=>{
      const button=event.target.closest('button[data-record-mode]');
      if(!button||!['latest','best'].includes(button.dataset.recordMode))return;
      recordMode=button.dataset.recordMode;recordLimit=6;
      document.querySelectorAll('#historyRecordMode button').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});
      records();
    });
    document.getElementById('historyRecordsMore').addEventListener('click',()=>{recordLimit+=6;records();});
    function moveYear(delta){
      const year=heatYear||Number(getToday().slice(0,4));
      heatYear=year+delta;heatDay=null;heatScrollPending=true;heatMonth=null;heat();
    }
    document.getElementById('heatPrev').addEventListener('click',()=>moveYear(-1));
    document.getElementById('heatNext').addEventListener('click',()=>moveYear(1));
    document.getElementById('heatMonth').addEventListener('change',event=>{
      heatMonth=Number(event.target.value);heatDay=null;heatScrollPending=true;heat();
    });
    function updateHeatDay(){
      document.querySelectorAll('#heatGrid button').forEach(b=>{const active=b.dataset.date===heatDay;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});
      renderHeatDetail(data().logs,plan,getToday(),legs);
    }
    document.getElementById('heatGrid').addEventListener('click',event=>{
      const button=event.target.closest('button[data-date]');
      if(!button||button.disabled)return;
      heatDay=heatDay===button.dataset.date?null:button.dataset.date;
      if(heatDay){
        const month=Number(heatDay.slice(5,7));
        if(month!==heatMonth){heatMonth=month;heat();return;}
      }
      updateHeatDay();
    });
    document.getElementById('heatDayClose').addEventListener('click',()=>{heatDay=null;updateHeatDay();});
    return {renderOverview,renderInsights,renderLogs};
  }
  window.FlosFitnessHistory=Object.freeze({mount});
})();
