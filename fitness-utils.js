/* Pure training calculations, shared by the app and the Node regression tests. */
(function (root) {
  'use strict';

  function positiveNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
  }

  // A single, derived definition for weight records across the entire app.
  // The highest actually lifted input weight per exercise and day establishes
  // a record only when it exceeds all earlier logged training days. No
  // reference weight, manual confirmation, or unfinished set is evidence.
  function weightRecordSeries(logs,asOf,exerciseId) {
    const daily=new Map();
    for(const log of historyRecords(logs,asOf)){
      const id=log.exerciseId;
      if(log.type!=='fitness'||historyIsReference(log)||typeof id!=='string'||!id||id==='abs'||(exerciseId!==undefined&&id!==exerciseId))continue;
      const sets=historySets(log).filter(s=>s.kg!=null&&s.kg!==''&&Number.isInteger(Number(s.reps)));
      if(!sets.length)continue;
      const weight=Math.max(...sets.map(s=>Number(s.kg)));
      // Zero plates on the bench or EZ bar still represent a lifted bar.
      if(weight===0&&id!=='bd'&&id!=='biceps')continue;
      if(!daily.has(id))daily.set(id,new Map());
      const dates=daily.get(id),previous=dates.get(log.date);
      if(previous===undefined||weight>previous)dates.set(log.date,weight);
    }
    const best=[],events=[];
    for(const [id,dates] of daily){
      let previous=null;
      for(const [date,value] of [...dates].sort(([a],[b])=>a.localeCompare(b))){
        if(previous!==null&&value<=previous.value+1e-8)continue;
        const record={key:id+':weight',sport:'fitness',exerciseId:id,metric:'weight',label:'Höchstes Eingabegewicht',unit:'kg',direction:'max',date,value,previousValue:previous?.value??null,baseline:previous===null};
        if(previous!==null)events.push(record);
        previous=record;
      }
      if(previous)best.push(previous);
    }
    const sort=(a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key);
    return {best:best.sort(sort),events:events.sort(sort)};
  }
  function actualWeightIncreases(logs,asOf,exerciseId) {
    return weightRecordSeries(logs,asOf,exerciseId).events;
  }
  function countActualIncreases(logs,exerciseId,asOf) {
    return actualWeightIncreases(logs,asOf,exerciseId).length;
  }

  function parseRun({ distance, minutes, pulse }) {
    const km = positiveNumber(distance);
    const duration = positiveNumber(minutes);
    if (!km || !duration) return { error: 'Bitte Distanz und Zeit größer als 0 eintragen.' };

    const rawPulse = String(pulse ?? '').trim();
    const bpm = rawPulse ? Number(rawPulse) : null;
    if (bpm !== null && (!Number.isFinite(bpm) || bpm < 30 || bpm > 230)) {
      return { error: 'Bitte einen plausiblen Puls zwischen 30 und 230 eingeben.' };
    }
    return { distance: km, minutes: duration, pulse: bpm, pace: duration / km };
  }

  function parseBike({ distance, minutes, speed }) {
    const duration = positiveNumber(minutes);
    const km = positiveNumber(distance);
    const kmh = positiveNumber(speed);
    if (!duration || (!km && !kmh)) {
      return { error: 'Bitte eine Zeit und entweder Distanz oder Geschwindigkeit eintragen.' };
    }
    if (String(distance ?? '').trim() && !km) return { error: 'Die Distanz muss größer als 0 sein.' };
    if (String(speed ?? '').trim() && !kmh) return { error: 'Die Geschwindigkeit muss größer als 0 sein.' };

    const computedSpeed = km ? (km * 60) / duration : kmh;
    if (kmh && km && Math.abs(kmh - computedSpeed) / computedSpeed > 0.15) {
      return { error: 'Distanz, Zeit und Geschwindigkeit passen nicht zusammen. Bitte prüfen.' };
    }
    return {
      distance: km || (kmh * duration) / 60,
      minutes: duration,
      speed: kmh || computedSpeed
    };
  }

  function formatPace(minutesPerKm) {
    if (!Number.isFinite(minutesPerKm) || minutesPerKm <= 0) return '–';
    const totalSeconds = Math.round(minutesPerKm * 60);
    return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
  }

  function normalizeBackup(input, allowedIds) {
    const ids=new Set(allowedIds);
    const record=value=>value!==null && typeof value==='object' && !Array.isArray(value);
    function fail(field){throw new Error('Ungültiges Backup: '+field);}
    function number(value,field,max=1e12,integer=false){
      if(typeof value==='string' && /^\d+(\.\d+)?$/.test(value))value=Number(value);
      if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>max||(integer&&!Number.isInteger(value)))fail(field);
      return value;
    }
    function text(value,field,max=4096){
      if(typeof value!=='string'||value.length>max)fail(field);
      return value;
    }
    function date(value,field){
      if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail(field);
      const parsed=new Date(value+'T00:00:00Z');
      if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==value)fail(field);
      return value;
    }
    function sets(value,field){
      if(!Array.isArray(value)||value.length>100)fail(field);
      return value.map((s,i)=>{
        if(!record(s))fail(field);
        return {kg:number(s.kg,field+' kg',100000),reps:number(s.reps,field+' Wdh.',10000,true)};
      });
    }
    function increase(value,field,withDate=false){
      if(!record(value))fail(field);
      const out={from:value.from==null?null:number(value.from,field+' von',100000),to:number(value.to,field+' auf',100000),source:value.source==='manual'?'manual':'auto'};
      if(withDate)out.date=date(value.date,field+' Datum');
      return out;
    }
    if(!record(input)||!Array.isArray(input.logs)||!record(input.draft)||!record(input.progression))fail('Grundstruktur');
    if(input.logs.length>20000)fail('zu viele Einträge');
    const logs=input.logs.map(log=>{
      if(!record(log)||!['fitness','run','bike'].includes(log.type))fail('Log-Typ');
      const out={id:text(log.id,'Log-ID',256),type:log.type,date:date(log.date,'Log-Datum'),title:text(log.title,'Titel',500)};
      if(log.note!=null)out.note=text(log.note,'Notiz');
      if(log.type==='fitness'){
        if(!ids.has(log.exerciseId))fail('unbekannte Übungs-ID');
        out.exerciseId=log.exerciseId;
        out.sets=sets(log.sets,'Sätze');
        out.volume=calculateTrainingVolume(out.exerciseId,out.sets);
        if(log.markersAtLog!=null)out.markersAtLog=number(log.markersAtLog,'Hoch-Marker',3,true);
        if(log.confirmedIncrease!=null)out.confirmedIncrease=increase(log.confirmedIncrease,'Steigerung');
      }else{
        // Historical seed logs can intentionally omit distance or duration.
        for(const field of ['distance','minutes','pace','pulse','speed']){
          if(log[field]===null){out[field]=null;continue;}
          if(log[field]!==undefined)out[field]=number(log[field],field,10000000);
        }
      }
      return out;
    });
    const progression=Object.create(null),draft=Object.create(null);
    for(const [id,p] of Object.entries(input.progression)){
      if(!ids.has(id)||!record(p))fail('Progressions-ID');
      const entry={};
      for(const field of ['markers','increases','confirmedIncreases','baseVolume','bestVolume','referenceWeight']){
        if(p[field]!==undefined)entry[field]=number(p[field],field,field==='markers'?3:1e12,['markers','increases','confirmedIncreases'].includes(field));
      }
      if(p.lastIncrease!=null)entry.lastIncrease=increase(p.lastIncrease,'letzte Steigerung',true);
      progression[id]=entry;
    }
    for(const [id,value] of Object.entries(input.draft)){
      if(!ids.has(id))fail('Entwurfs-ID');
      draft[id]=sets(value,'Entwurf');
    }
    let setChecks=null;
    if(input.setChecks!=null){
      if(!record(input.setChecks)||!record(input.setChecks.items))fail('Satzstatus');
      const items=Object.create(null);
      for(const [id,value] of Object.entries(input.setChecks.items)){
        if(!ids.has(id)||!Array.isArray(value)||value.length>100||value.some(v=>v!==null&&typeof v!=='boolean'))fail('Satzstatus');
        items[id]=value.map(Boolean);
      }
      setChecks={date:date(input.setChecks.date,'Satzstatus-Datum'),items};
    }
    const workoutTiming=Object.create(null);
    if(input.workoutTiming!=null){
      if(!record(input.workoutTiming)||Object.keys(input.workoutTiming).length>20000)fail('Trainingszeit');
      for(const [key,value] of Object.entries(input.workoutTiming)){
        const match=/^(\d{4}-\d{2}-\d{2}):(upper|legs)$/.exec(key);
        if(!match||!record(value))fail('Trainingszeit');
        date(match[1],'Trainingsdatum');
        const start=number(value.start,'Trainingsbeginn',8640000000000000,true);
        if(start<=0)fail('Trainingsbeginn');
        const entry={start};
        if(value.end!=null){entry.end=number(value.end,'Trainingsende',8640000000000000,true);if(workoutDuration(entry)===null)fail('Trainingsdauer');}
        workoutTiming[key]=entry;
      }
    }
    return {logs,progression,draft,setChecks,workoutTiming,tricepsMachineMigration20261203:input.tricepsMachineMigration20261203===true,workoutBackfill20261210:input.workoutBackfill20261210===true};
  }

  // Primary/alternative pairs are shared by rendering and progress selection.
  const choiceGroups = Object.freeze([
    Object.freeze({key:'shoulders',primary:'shoulder',alternative:'side'}),
    Object.freeze({key:'back',primary:'row',alternative:'reverse'}),
    Object.freeze({key:'biceps',primary:'biceps',alternative:'cablecurl'}),
    Object.freeze({key:'triceps',primary:'triceps',alternative:'triceps-machine'})
  ]);

  function groupWorkoutExercises(exercises, legOrder) {
    const byId = new Map(exercises.map(exercise => [exercise.id, exercise]));
    const legs = new Set(legOrder);
    const used = new Set();
    const groups = [];
    for (const exercise of exercises) {
      if (legs.has(exercise.id) || used.has(exercise.id)) continue;
      const parent = choiceGroups.find(pair => pair.alternative === exercise.id);
      if (parent && byId.has(parent.primary) && !legs.has(parent.primary)) continue;
      const group = [exercise];
      used.add(exercise.id);
      const pair = choiceGroups.find(entry => entry.primary === exercise.id);
      const alternative = pair && byId.get(pair.alternative);
      if (alternative && !legs.has(alternative.id) && !used.has(alternative.id)) {
        group.push(alternative);
        used.add(alternative.id);
      }
      groups.push(group);
    }
    for (const id of legOrder) {
      if (byId.has(id) && !used.has(id)) {
        groups.push([byId.get(id)]);
        used.add(id);
      }
    }
    return groups;
  }

  function formatDateField(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!match) return "Datum wählen";
    const parsed = new Date(match[0] + "T00:00:00Z");
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== match[0]) return "Datum wählen";
    return match[3] + "." + match[2] + "." + match[1];
  }

  // One-time correction requested by the owner: 2026-12-03 was a machine session.
  // Never infer any additional completed sets or move sessions on other dates.
  function migrateTricepsMachine20261203(state, cableDefaults) {
    const date='2026-12-03', cable='triceps', machine='triceps-machine';
    if (!state || !Array.isArray(state.logs) || state.tricepsMachineMigration20261203===true) return {changed:false,moved:0,conflict:false};
    const source=state.logs.filter(log=>log?.type==='fitness'&&log.date===date&&log.exerciseId===cable);
    const destination=state.logs.some(log=>log?.type==='fitness'&&log.date===date&&log.exerciseId===machine);
    state.tricepsMachineMigration20261203=true;
    if (!source.length || destination) return {changed:true,moved:0,conflict:source.length>0&&destination};
    const cloneSets=sets=>Array.isArray(sets)?sets.map(s=>({...s})):[];
    const validLogs=state.logs.filter(log=>log?.type==='fitness'&&log.exerciseId===cable&&log.date!==date);
    const latest=validLogs.filter(log=>Array.isArray(log.sets)).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
    const volume=log=>Number.isFinite(Number(log?.volume))?Math.max(0,Number(log.volume)):0;
    const cableProgress=state.progression[cable];
    const machineProgress=state.progression[machine]||{markers:0,increases:0,confirmedIncreases:0,referenceWeight:27,baseVolume:0,bestVolume:0};
    for (const log of source) {
      // A confirmation based on the cable's reference is not a machine weight increase.
      // Keep that historical information as a note rather than treating it as comparable progression.
      if(log.confirmedIncrease){
        const {from,to}=log.confirmedIncrease;
        const note='Vor der Umbuchung bestätigte Gewichtsänderung (alte Kabelzug-Referenz): '+String(from??'unbekannt')+' → '+String(to)+' kg.';
        log.note=log.note?String(log.note)+' · '+note:note;
        delete log.confirmedIncrease;
      }
      log.exerciseId=machine;
      log.title='Trizepsmaschine';
      // Preserve id, date, all set weights/repetitions, volume and other log data.
    }
    const newest=source[0];
    state.draft[machine]=cloneSets(newest.sets);
    state.draft[cable]=cloneSets(latest?.sets||cableDefaults);
    machineProgress.referenceWeight=27;
    if(!Number(machineProgress.baseVolume))machineProgress.baseVolume=volume(newest);
    machineProgress.bestVolume=Math.max(Number(machineProgress.bestVolume)||0,...source.map(volume));
    machineProgress.increases=countActualIncreases(state.logs,machine);
    state.progression[machine]=machineProgress;
    if(cableProgress){
      // Remove only progression changes known to originate on this corrected date.
      if(cableProgress.lastIncrease?.date===date){
        const previous=Number(cableProgress.lastIncrease.from);
        if(Number.isFinite(previous)&&previous>0)cableProgress.referenceWeight=previous;
        else delete cableProgress.referenceWeight;
        cableProgress.confirmedIncreases=Math.max(0,(Number(cableProgress.confirmedIncreases)||0)-1);
        delete cableProgress.lastIncrease;
        const priorMarkers=Number(newest.markersAtLog);
        if(Number.isFinite(priorMarkers))cableProgress.markers=Math.min(3,Math.max(0,priorMarkers));
      }
      const baseline=Number(cableProgress.baseVolume)||0;
      cableProgress.bestVolume=Math.max(baseline,...validLogs.map(volume));
      cableProgress.increases=countActualIncreases(state.logs,cable);
    }
    if(state.setChecks?.date===date&&state.setChecks.items){
      const checks=state.setChecks.items;
      if(Array.isArray(checks[cable]))checks[machine]=checks[cable].slice();
      delete checks[cable];
    }
    return {changed:true,moved:source.length,conflict:false};
  }


  // History calculations never change the stored training records.
  function historyDateShift(date, days) {
    if(formatDateField(date)==='Datum wählen')return null;
    const value=new Date(date+'T00:00:00Z');
    value.setUTCDate(value.getUTCDate()+days);
    return value.toISOString().slice(0,10);
  }
  function historyWeekStart(date) {
    if(formatDateField(date)==='Datum wählen')return null;
    return historyDateShift(date,-((new Date(date+'T00:00:00Z').getUTCDay()+6)%7));
  }
  function historyIsReference(log) {
    return log?.note==='Aus deinem bisherigen Plan übernommen.'||log?.note==='Referenz-Speed aus deinem Plan.';
  }
  function historyRecords(logs, asOf) {
    return (Array.isArray(logs)?logs:[]).filter(log=>log&&['fitness','run','bike'].includes(log.type)&&typeof log.date==='string'&&formatDateField(log.date)!=='Datum wählen'&&(!asOf||log.date<=asOf));
  }
  function historySets(log) {
    return (Array.isArray(log?.sets)?log.sets:[]).filter(s=>s&&Number.isFinite(Number(s.kg))&&Number(s.kg)>=0&&Number.isFinite(Number(s.reps))&&Number(s.reps)>0);
  }
  // Entered weights remain unchanged. Only derived training volume uses these conventions.
  // EZ/short bar mass is provisional until the actual equipment weight is confirmed.
  const VOLUME_WEIGHTS=Object.freeze({benchBar:20,bicepsBar:7.5,absBodyWeight:85});
  const SPECIAL_VOLUME_IDS=Object.freeze(['bd','biceps','abs']);
  function volumeWeight(exerciseId,enteredKg) {
    const kg=Number(enteredKg);
    if(!Number.isFinite(kg)||kg<0)return 0;
    if(exerciseId==='bd')return VOLUME_WEIGHTS.benchBar+2*kg;
    if(exerciseId==='biceps')return VOLUME_WEIGHTS.bicepsBar+kg;
    if(exerciseId==='abs')return VOLUME_WEIGHTS.absBodyWeight;
    return kg;
  }
  function calculateTrainingVolume(exerciseId,sets) {
    return historySets({sets}).reduce((sum,set)=>sum+volumeWeight(exerciseId,set.kg)*Number(set.reps),0);
  }
  function historyVolume(log) {
    return calculateTrainingVolume(log?.exerciseId,log?.sets);
  }
  // Derived values can be reconstructed from the unmodified raw sets every time.
  // Re-running is idempotent and also handles older backups or future bar-weight corrections.
  function recalculateVolumeFields(state,plan,onlyId=null) {
    if(!state||!Array.isArray(state.logs)||!Array.isArray(plan))return false;
    const ids=SPECIAL_VOLUME_IDS.filter(id=>!onlyId||id===onlyId);
    let changed=false;
    for(const id of ids){
      const logs=state.logs.filter(log=>log?.type==='fitness'&&log.exerciseId===id&&Array.isArray(log.sets));
      for(const log of logs){
        const volume=calculateTrainingVolume(id,log.sets);
        if(log.volume!==volume){log.volume=volume;changed=true;}
      }
      const progression=state.progression?.[id];
      if(!progression||typeof progression!=='object')continue;
      const exercise=plan.find(item=>item.id===id);
      const planned=calculateTrainingVolume(id,exercise?.sets);
      const earliest=logs.slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))).find(log=>log.volume>0);
      // The app originally initializes baseVolume from the plan; rederive that reference.
      const base=planned>0?planned:earliest?.volume||0;
      const best=logs.reduce((maximum,log)=>Math.max(maximum,log.volume),base);
      if(progression.baseVolume!==base){progression.baseVolume=base;changed=true;}
      if(progression.bestVolume!==best){progression.bestVolume=best;changed=true;}
    }
    return changed;
  }
  function historyDistance(log) {
    const distance=positiveNumber(log?.distance);
    if(distance)return distance;
    if(log?.type==='bike'&&positiveNumber(log.speed)&&positiveNumber(log.minutes))return Number(log.speed)*Number(log.minutes)/60;
    return 0;
  }
  function historyPace(log) {
    const distance=historyDistance(log), minutes=positiveNumber(log?.minutes);
    return distance&&minutes?minutes/distance:positiveNumber(log?.pace);
  }
  function historySpeed(log) {
    const distance=historyDistance(log), minutes=positiveNumber(log?.minutes);
    return distance&&minutes?60*distance/minutes:positiveNumber(log?.speed);
  }
  function historyOverview(logs, asOf) {
    const actual=historyRecords(logs,asOf).filter(log=>!historyIsReference(log));
    const start=historyWeekStart(asOf);
    if(!start)throw Error('Invalid history date');
    const days=Array.from({length:7},(_,i)=>({date:historyDateShift(start,i),volume:0,sets:0,types:[]}));
    const prevStart=historyDateShift(start,-7),prevEnd=historyDateShift(asOf,-7);
    let volume=0,previousVolume=0,sets=0,previousSets=0,runDistance=0,bikeDistance=0;
    const increases=actualWeightIncreases(logs,asOf).filter(record=>record.date>=start).length;
    const index=new Map(days.map(d=>[d.date,d]));
    const allDays=new Set();
    for(const log of actual) {
      allDays.add(log.date);
      if(log.date>=prevStart&&log.date<=prevEnd&&log.type==='fitness'){
        previousVolume+=historyVolume(log);previousSets+=historySets(log).length;
      }
      const day=index.get(log.date);
      if(!day)continue;
      if(!day.types.includes(log.type))day.types.push(log.type);
      if(log.type==='fitness'){
        const v=historyVolume(log),count=historySets(log).length;
        day.volume+=v;volume+=v;day.sets+=count;sets+=count;
      }else if(log.type==='run')runDistance+=historyDistance(log);
      else if(log.type==='bike')bikeDistance+=historyDistance(log);
    }
    let cursor=allDays.has(asOf)?asOf:historyDateShift(asOf,-1),streak=0;
    while(allDays.has(cursor)){streak++;cursor=historyDateShift(cursor,-1);}
    return {start,end:historyDateShift(start,6),days,activeDays:days.filter(d=>d.types.length).length,sets,previousSets,volume,previousVolume,volumeChange:previousVolume>0?100*(volume-previousVolume)/previousVolume:null,runDistance,bikeDistance,increases,streak,totalDays:allDays.size};
  }
  // A relative workload comparison, not a measure of strength gain.
  function historyVolumeComparison(overview) {
    const current=Math.max(0,Number(overview?.volume)||0);
    const previous=Math.max(0,Number(overview?.previousVolume)||0);
    const maximum=Math.max(current,previous,1);
    const hasBaseline=previous>0;
    const percent=hasBaseline?Math.round((current-previous)/previous*1000)/10:null;
    return {
      current,previous,percent,
      direction:percent===null?'unavailable':percent>0?'up':percent<0?'down':'equal',
      currentWidth:100*current/maximum,previousWidth:100*previous/maximum
    };
  }
  function historyWeekSelection(logs,today,requestedStart=null) {
    const current=historyWeekStart(today);
    if(!current)throw Error('Invalid history date');
    const actual=historyRecords(logs,today).filter(log=>!historyIsReference(log));
    const earliest=actual.reduce((first,log)=>log.date<first?log.date:first,today);
    const first=historyWeekStart(earliest);
    const requested=historyWeekStart(requestedStart)||current;
    const start=requested<first?first:requested>current?current:requested;
    const end=historyDateShift(start,6);
    return {start,end,asOf:end<today?end:today,current,first,isCurrent:start===current,canPrevious:start>first,canNext:start<current};
  }
  function historyTimeline(logs,{sport='all',period='all',asOf,legIds=[],weekAsOf,day}={}) {
    const legs=new Set(legIds);
    const cutoff=period==='week'?(weekAsOf||asOf):asOf;
    const start=period==='week'?historyWeekStart(cutoff):period==='month'?asOf.slice(0,7)+'-01':period==='day'?day:null;
    const end=period==='day'?day:cutoff;
    const result=[],groups=new Map();
    const recordMap=new Map();
    for(const record of actualWeightIncreases(logs,cutoff)){
      const key=record.date+':'+(legs.has(record.exerciseId)?'legs':'upper');
      if(!recordMap.has(key))recordMap.set(key,[]);
      recordMap.get(key).push(record);
    }
    const records=historyRecords(logs).filter(log=>(sport==='all'||sport===log.type)&&(!start||(!historyIsReference(log)&&log.date>=start&&log.date<=end))).slice().sort((a,b)=>b.date.localeCompare(a.date));
    for(const log of records) {
      const reference=historyIsReference(log);
      if(log.type==='fitness'&&!reference){
        const workout=legs.has(log.exerciseId)?'legs':'upper',key=log.date+':'+workout;
        let group=groups.get(key);
        if(!group){group={date:log.date,type:'fitness',workout,logs:[],weightIncreases:recordMap.get(key)||[]};groups.set(key,group);result.push(group);}
        group.logs.push(log);
      }else result.push({date:log.date,type:log.type,reference,logs:[log]});
    }
    return result;
  }
  function historySeries(logs,id,metric,asOf,limit=8) {
    const byDate=new Map();
    for(const log of historyRecords(logs,asOf)){
      if(historyIsReference(log))continue;
      let value=0, combine='max';
      if(id==='run'||id==='bike'){
        if(log.type!==id)continue;
        if(metric==='distance'){value=historyDistance(log);combine='sum';}
        else if(id==='run'&&metric==='pace'){value=historyPace(log);combine='min';}
        else if(id==='bike'&&metric==='speed')value=historySpeed(log);
        else continue;
      }else{
        if(log.type!=='fitness'||log.exerciseId!==id)continue;
        const sets=historySets(log);
        if(metric==='weight')value=sets.reduce((max,s)=>Math.max(max,Number(s.kg)),0);
        else if(metric==='volume'){value=historyVolume(log);combine='sum';}
        else if(metric==='reps'){value=sets.reduce((sum,s)=>sum+Number(s.reps),0);combine='sum';}
        else continue;
      }
      const barOnly=metric==='weight'&&(id==='bd'||id==='biceps')&&log.type==='fitness'&&historySets(log).length>0&&value===0;
      if(!Number.isFinite(value)||(value<=0&&!barOnly))continue;
      const previous=byDate.get(log.date);
      byDate.set(log.date,previous===undefined?value:combine==='sum'?previous+value:combine==='min'?Math.min(previous,value):Math.max(previous,value));
    }
    return [...byDate].sort(([a],[b])=>a.localeCompare(b)).slice(-limit).map(([date,value])=>({date,value}));
  }

  // Update only known legacy display labels; keep identifiers and performance data.
  function normalizeExerciseLabels(state) {
    const labels={
      bd:['BD','Bankdrücken'],
      shoulder:['E Schultern','Schulterdrücken'],
      side:['O Seitheben','Seitheben'],
      lat:['Lat','Latzug'],
      biceps:['Bizeps','Bizeps + Stange'],
      cablecurl:['O Kabelzug-Bizeps','Kabelzug-Bizeps']
    };
    let changed=false;
    for(const log of Array.isArray(state?.logs)?state.logs:[]){
      if(log?.type!=='fitness'||!Object.hasOwn(labels,log.exerciseId))continue;
      const [oldLabel,newLabel]=labels[log.exerciseId];
      if(log.title===oldLabel){log.title=newLabel;changed=true;}
    }
    return changed;
  }


  // v32: conservative, explainable recommendations. No draft or marker is changed.
  function exerciseRecommendation(logs,id,asOf,progression={}) {
    const dates=new Map();
    for(const log of historyRecords(logs,asOf)){
      if(log.type!=='fitness'||log.exerciseId!==id||historyIsReference(log))continue;
      const sets=historySets(log);
      if(!sets.length)continue;
      if(!dates.has(log.date))dates.set(log.date,sets);
    }
    const sessions=[...dates].sort(([a],[b])=>b.localeCompare(a)).slice(0,3).map(([date,sets])=>({date,sets}));
    if(!sessions.length)return {kind:'new',sessions:0};
    const latest=sessions[0].sets;
    if(id==='abs'){
      const minimum=Math.min(...latest.map(s=>Number(s.reps)));
      const goal=Math.min(25,Math.max(1,minimum+(sessions.length>=2?1:0)));
      return {kind:'reps',sessions:sessions.length,weight:null,minReps:goal,maxReps:Math.min(30,goal+2)};
    }
    // A representative working weight must have at least two recorded sets.
    const weights=new Map();
    latest.forEach(s=>weights.set(Number(s.kg),(weights.get(Number(s.kg))||0)+1));
    const repeated=[...weights].filter(([,n])=>n>=2).sort((a,b)=>b[0]-a[0]);
    const weight=repeated.length?repeated[0][0]:Number(latest[0].kg);
    const valid=sessions.map(session=>session.sets.filter(s=>Number(s.kg)===weight));
    const sameWeight=valid.every(sets=>sets.length>=2);
    const allReady=sessions.length===3&&sameWeight&&valid.every(sets=>sets.every(s=>Number(s.reps)>=12));
    // Keep an increase under 5% of the effective weight whenever possible.
    // 0.5 kg is the minimum step supported by the current input. For machines
    // the suggested numerical target is conditional on availability.
    const effective=volumeWeight(id,weight);
    const ratio=id==='bd'?2:1;
    const maxStep=Math.floor((effective*.05/ratio)*2+1e-8)/2;
    const step=Math.min(2.5,maxStep);
    if(allReady&&step>=.5&&Number(progression?.referenceWeight||0)<=weight){
      return {kind:'increase',sessions:3,weight:Math.round((weight+step)*2)/2,previousWeight:weight,minReps:10,maxReps:12};
    }
    const latestWorking=valid[0];
    const min=Math.min(...latestWorking.map(s=>Number(s.reps)));
    const low=min<8?Math.max(1,min):min<10?Math.min(10,min+1):10;
    const high=min<10?Math.min(12,low+2):12;
    return {kind:'hold',sessions:sessions.length,weight,minReps:low,maxReps:high,readyMarker:Number(progression?.markers)>=3};
  }

  function runDistanceBand(distance) {
    if(distance<=0)return null;
    if(distance<3)return {id:'short',label:'unter 3 km'};
    if(distance<5)return {id:'3-5',label:'3 bis unter 5 km'};
    if(distance<10)return {id:'5-10',label:'5 bis unter 10 km'};
    if(distance<20)return {id:'10-20',label:'10 bis unter 20 km'};
    return {id:'20plus',label:'ab 20 km'};
  }
  // Records are computed from real logs, with separate date buckets. The first
  // measurement establishes a baseline, and ties never create a new record.
  function trainingRecords(logs,asOf) {
    const actual=historyRecords(logs,asOf).filter(l=>!historyIsReference(l));
    const series=new Map();
    function point(key,sport,exerciseId,metric,label,unit,direction,date,value){
      if(!Number.isFinite(value)||value<=0)return;
      if(!series.has(key))series.set(key,{key,sport,exerciseId,metric,label,unit,direction,days:new Map()});
      const s=series.get(key),old=s.days.get(date);
      if(old===undefined||(direction==='min'?value<old:value>old))s.days.set(date,value);
    }
    for(const l of actual){
      if(l.type==='fitness'){
        const sets=historySets(l),id=l.exerciseId;
        if(!sets.length||typeof id!=='string')continue;
        point(id+':volume','fitness',id,'volume','Übungsvolumen','kg','max',l.date,historyVolume(l));
        if(id==='abs')point(id+':reps','fitness',id,'reps','Wiederholungen gesamt','Wdh.','max',l.date,sets.reduce((n,s)=>n+Number(s.reps),0));
      }else if(l.type==='run'){
        const distance=historyDistance(l),band=runDistanceBand(distance);
        point('run:distance','run',null,'distance','Längster Lauf','km','max',l.date,distance);
        if(band&&positiveNumber(l.minutes))point('run:pace:'+band.id,'run',null,'pace','Beste Pace · '+band.label,'min/km','min',l.date,historyPace(l));
      }else if(l.type==='bike'){
        point('bike:distance','bike',null,'distance','Längste Fahrt','km','max',l.date,historyDistance(l));
        // Exclude incomplete reference-speed entries and very short bursts.
        if(Number(l.minutes)>=10)point('bike:speed','bike',null,'speed','Bestes Ø-Tempo · ab 10 min','km/h','max',l.date,historySpeed(l));
      }
    }
    const {best,events}=weightRecordSeries(logs,asOf);
    for(const {days,...meta} of series.values()){
      let previous=null;
      for(const [date,value] of [...days].sort(([a],[b])=>a.localeCompare(b))){
        const better=previous===null||(meta.direction==='min'?value<previous.value-1e-8:value>previous.value+1e-8);
        if(!better)continue;
        const record={...meta,date,value,previousValue:previous?.value??null,baseline:previous===null};
        if(previous!==null)events.push(record);
        previous=record;
      }
      if(previous)best.push(previous);
    }
    const sort=(a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key);
    best.sort(sort);events.sort(sort);
    return {best,events,trainingDays:new Set(actual.map(l=>l.date)).size};
  }
  // The heatmap encodes logged sessions, not physiological effort. A strength
  // workout group counts once per day; every cardio log counts individually.
  function trainingYear(logs,year,asOf,legIds=[]) {
    const y=Number(year);
    if(!Number.isInteger(y)||y<1900||y>9998)throw Error('Invalid calendar year');
    const start=String(y).padStart(4,'0')+'-01-01',end=String(y).padStart(4,'0')+'-12-31';
    const first=historyWeekStart(start),last=historyDateShift(historyWeekStart(end),6);
    const byDate=new Map(),legs=new Set(legIds);
    for(const log of historyRecords(logs,asOf)){
      if(historyIsReference(log)||log.date<start||log.date>end)continue;
      let d=byDate.get(log.date);
      if(!d){d={date:log.date,groups:new Set(),types:new Set(),sets:0,runDistance:0,bikeDistance:0};byDate.set(log.date,d);}
      d.types.add(log.type);
      if(log.type==='fitness'){
        d.groups.add(legs.has(log.exerciseId)?'legs':'upper');d.sets+=historySets(log).length;
      }else{
        // A log is one cardio session, even if another log has the same date.
        d.groups.add(log.type+':'+d.groups.size);
        if(log.type==='run')d.runDistance+=historyDistance(log);
        else d.bikeDistance+=historyDistance(log);
      }
    }
    const days=[],months=Array.from({length:12},(_,i)=>({month:i+1,activeDays:0,sessions:0,sets:0,runDistance:0,bikeDistance:0}));
    for(let date=first;date<=last;date=historyDateShift(date,1)){
      const inYear=date>=start&&date<=end,source=byDate.get(date);
      const day={date,inYear,future:date>asOf,sessions:source?.groups.size||0,types:source?[...source.types]:[],sets:source?.sets||0,runDistance:source?.runDistance||0,bikeDistance:source?.bikeDistance||0};
      days.push(day);
      if(inYear&&day.sessions){
        const m=months[Number(date.slice(5,7))-1];m.activeDays++;m.sessions+=day.sessions;m.sets+=day.sets;m.runDistance+=day.runDistance;m.bikeDistance+=day.bikeDistance;
      }
    }
    return {year:y,days,months,activeDays:months.reduce((sum,m)=>sum+m.activeDays,0),sessions:months.reduce((sum,m)=>sum+m.sessions,0)};
  }


  // Locale-aware input. Never silently round or replace invalid values.
  function parseTrainingInput(value,kind) {
    const raw=String(value??'').trim();
    if(raw==='')return 0;
    if(!(kind==='reps'?/^\d+$/:/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/).test(raw))return null;
    const n=Number(raw.replace(',','.'));
    return Number.isFinite(n)&&n>=0&&n<=(kind==='reps'?10000:100000)?n:null;
  }
  const MUSCLE_GROUPS=Object.freeze([
    ['chest','Brust',['bd','butterfly']],['back','Rücken',['lat','row']],
    ['shoulders','Schultern',['shoulder','side','reverse']],['biceps','Bizeps',['biceps','cablecurl']],
    ['triceps','Trizeps',['triceps','triceps-machine']],['core','Bauch',['abs']],
    ['quads','Quadrizeps',['legpress','legextension']],['hamstrings','Beinbeuger',['legcurl']],
    ['abductors','Abduktoren',['abductors']],['adductors','Adduktoren',['adductors']],['calves','Waden',['calves']]
  ].map(([id,label,exercises])=>Object.freeze({id,label,exercises:Object.freeze(exercises)})));
  function muscleBalance(logs,asOf,days=7) {
    const length=days===28?28:7,start=historyDateShift(asOf,1-length);
    const groups=MUSCLE_GROUPS.map(g=>({id:g.id,label:g.label,sets:0,exercises:g.exercises.map(id=>({id,sets:0}))}));
    const lookup=new Map();
    for(const g of groups)for(const e of g.exercises)lookup.set(e.id,{group:g,exercise:e});
    const active=new Set();let unassigned=0;
    for(const log of historyRecords(logs,asOf)){
      if(log.type!=='fitness'||historyIsReference(log)||log.date<start)continue;
      const count=historySets(log).length;
      if(!count)continue;
      active.add(log.date);
      const entry=lookup.get(log.exerciseId);
      if(entry){entry.group.sets+=count;entry.exercise.sets+=count;}
      else unassigned+=count;
    }
    return {start,end:asOf,days:length,activeDays:active.size,total:groups.reduce((sum,g)=>sum+g.sets,0)+unassigned,unassigned,groups};
  }
  function workoutDuration(timing,now=null) {
    const start=Number(timing?.start),end=Number(timing?.end??now);
    return Number.isFinite(start)&&Number.isFinite(end)&&start>0&&end>=start&&end-start<=86400000?end-start:null;
  }
  function workoutSummary(logs,plan,legIds,workout,date,timing=null) {
    const legs=new Set(legIds),isLegs=workout==='legs';
    const relevant=historyRecords(logs,date).filter(l=>l.type==='fitness'&&!historyIsReference(l)&&legs.has(l.exerciseId)===isLegs&&historySets(l).length>0);
    const current=relevant.filter(l=>l.date===date),ids=new Set(current.map(l=>l.exerciseId));
    const groups=groupWorkoutExercises(plan,legIds).filter(group=>legs.has(group[0].id)===isLegs);
    const volume=current.reduce((sum,l)=>sum+historyVolume(l),0);
    const prevDate=relevant.reduce((latest,l)=>l.date<date&&(!latest||l.date>latest)?l.date:latest,null);
    const previous=prevDate?relevant.filter(l=>l.date===prevDate):[],previousIds=new Set(previous.map(l=>l.exerciseId));
    const previousVolume=previous.reduce((sum,l)=>sum+historyVolume(l),0);
    const comparable=Boolean(prevDate)&&ids.size===previousIds.size&&[...ids].every(id=>previousIds.has(id));
    return {workout,date,completed:groups.filter(g=>g.some(e=>ids.has(e.id))).length,planned:groups.length,exerciseCount:ids.size,
      sets:current.reduce((sum,l)=>sum+historySets(l).length,0),volume,previousDate:prevDate,previousVolume,comparable,
      volumeChange:comparable&&previousVolume>0?100*(volume-previousVolume)/previousVolume:null,
      records:trainingRecords(logs,date).events.filter(r=>r.sport==='fitness'&&r.date===date&&ids.has(r.exerciseId)),durationMs:workoutDuration(timing)};
  }
  function enduranceComparison(logs,sport,asOf) {
    const empty={latest:null,previous:null,points:[],pulsePoints:[],pulsePrevious:null};
    if(sport!=='run'&&sport!=='bike')return empty;
    const actual=historyRecords(logs,asOf).filter(l=>l.type===sport&&!historyIsReference(l)).map((l,index)=>{
      const title=String(l.title||(sport==='run'?'Laufen':'Radfahren'));
      const pulse=Number(l.pulse);
      return {id:l.id,date:l.date,title,kind:title.trim().toLocaleLowerCase('de-DE').replace(/\s+/g,' '),distance:historyDistance(l),minutes:positiveNumber(l.minutes),
        value:sport==='run'?historyPace(l):historySpeed(l),pulse:sport==='run'&&Number.isFinite(pulse)&&pulse>=30&&pulse<=230?pulse:null,index};
    }).filter(p=>p.distance>0&&p.minutes>0&&p.value>0&&Number.isFinite(p.value)).sort((a,b)=>b.date.localeCompare(a.date)||a.index-b.index);
    const latest=actual[0];if(!latest)return empty;
    const distinct=[],seen=new Set();
    for(const p of actual){
      if(p.kind!==latest.kind||Math.abs(p.distance-latest.distance)/latest.distance>.15+1e-8||seen.has(p.date))continue;
      seen.add(p.date);distinct.push(p);
    }
    const previous=distinct[1]||null;
    const points=distinct.slice(0,8).reverse().map(p=>({date:p.date,value:p.value,distance:p.distance,pulse:p.pulse}));
    const pulseMatches=sport==='run'&&latest.pulse!==null?distinct.filter(p=>p.pulse!==null&&Math.abs(p.value-latest.value)/latest.value<=.05+1e-8):[];
    const pulsePrevious=pulseMatches.find(p=>p.date!==latest.date)||null;
    return {latest,previous,points,pulsePoints:pulseMatches.slice(0,8).reverse().map(p=>({date:p.date,value:p.pulse})),pulsePrevious,
      performanceDelta:previous?latest.value-previous.value:null,pulseDelta:pulsePrevious?latest.pulse-pulsePrevious.pulse:null};
  }

  // One requested, date-specific recovery. Copy only real prior-week logs into
  // missing workout groups; never copy a planned/default set or an increase.
  function backfillWorkout20261210(state,plan,legIds,asOf) {
    const sourceDate='2026-12-03',targetDate='2026-12-10';
    const result={changed:false,added:0,missing:[],preserved:0};
    if(!state||!Array.isArray(state.logs)||!Array.isArray(plan)||state.workoutBackfill20261210===true||typeof asOf!=='string'||asOf<targetDate)return result;
    const validLog=l=>l?.type==='fitness'&&!historyIsReference(l)&&Array.isArray(l.sets)&&l.sets.length>0&&l.sets.length<=100&&l.sets.every(s=>s&&s.kg!=null&&s.reps!=null&&Number.isFinite(Number(s.kg))&&Number(s.kg)>=0&&Number.isInteger(Number(s.reps))&&Number(s.reps)>=0)&&historySets(l).length>0;
    const legs=new Set(legIds);
    const groups=groupWorkoutExercises(plan,legIds).filter(g=>!legs.has(g[0].id)&&!g.some(e=>e.id==='abs'));
    const upperIds=new Set(groups.flatMap(g=>g.map(e=>e.id)));
    const source=state.logs.filter(l=>l?.date===sourceDate&&upperIds.has(l.exerciseId)&&validLog(l));
    // No suitable source means nothing is invented, and an older valid backup
    // can still be imported later.
    if(!source.length)return result;
    const target=state.logs.filter(l=>l?.type==='fitness'&&l.date===targetDate);
    const usedIds=new Set(state.logs.map(l=>l?.id)),additions=[];
    for(const group of groups){
      const ids=new Set(group.map(e=>e.id));
      // The saved alternative and saved sets always take precedence.
      if(target.some(l=>ids.has(l.exerciseId))){result.preserved++;continue;}
      const matches=source.filter(l=>ids.has(l.exerciseId));
      if(matches.length!==1){result.missing.push(group.map(e=>e.name||e.id).join(' / '));continue;}
      const prior=matches[0],exercise=group.find(e=>e.id===prior.exerciseId);
      const sets=prior.sets.map(s=>({kg:Number(s.kg),reps:Number(s.reps)}));
      let id='backfill-20261210-'+exercise.id;
      for(let suffix=2;usedIds.has(id);suffix++)id='backfill-20261210-'+exercise.id+'-'+suffix;
      usedIds.add(id);
      additions.push({id,type:'fitness',date:targetDate,exerciseId:exercise.id,title:exercise.name||prior.title||exercise.id,sets,
        volume:calculateTrainingVolume(exercise.id,sets),
        note:'Nachgetragen: Satzwerte aus der gespeicherten Einheit vom 03.12.2026 übernommen.'});
    }
    state.logs.unshift(...additions);
    state.workoutBackfill20261210=true;
    result.changed=true;result.added=additions.length;
    return result;
  }

  // Explicit recovery: draft values are not date-stamped. Preview them before
  // writing, and never replace an existing exercise or copy a plan as a log.
  function legRecoveryPreview(state,plan,legIds,date,asOf) {
    const result={entries:[],preserved:[],missing:[],error:null};
    if(formatDateField(date)==='Datum wählen'||typeof asOf!=='string'||date>asOf){result.error='Bitte ein gültiges Trainingsdatum bis heute wählen.';return result;}
    const ids=new Set(legIds),logs=Array.isArray(state?.logs)?state.logs:[];
    const existing=logs.filter(l=>l?.type==='fitness'&&ids.has(l.exerciseId));
    if(existing.some(l=>!historyIsReference(l)&&l.date>date)){result.error='Es gibt bereits einen neueren Leg Day. Der aktuelle Entwurf kann nicht sicher einem älteren Training zugeordnet werden.';return result;}
    for(const exercise of plan.filter(e=>ids.has(e.id))){
      if(existing.some(l=>l.date===date&&l.exerciseId===exercise.id)){result.preserved.push(exercise.name);continue;}
      const draft=state?.draft?.[exercise.id];
      if(!Array.isArray(draft)||!draft.length||draft.length>100||draft.some(s=>!s||typeof s.kg!=='number'||typeof s.reps!=='number'||!Number.isFinite(s.kg)||s.kg<0||!Number.isInteger(s.reps)||s.reps<0||(s.reps>0&&s.kg===0))){result.missing.push(exercise.name);continue;}
      const sets=draft.filter(s=>s.reps>0).map(s=>({kg:s.kg,reps:s.reps}));
      if(!sets.length){result.missing.push(exercise.name);continue;}
      result.entries.push({type:'fitness',date,exerciseId:exercise.id,title:exercise.name,sets,volume:calculateTrainingVolume(exercise.id,sets),note:'Nachgetragen: bestätigte Satzwerte aus dem lokalen Trainingsentwurf.'});
    }
    return result;
  }

  function latestLegRecoveryDate(state,legIds,asOf) {
    const ids=new Set(legIds);
    const dates=Object.keys(state?.workoutTiming||{}).filter(key=>key.endsWith(':legs')&&Number(state.workoutTiming[key]?.start)>0).map(key=>key.slice(0,10));
    for(const log of state?.logs||[])if(log.type==='fitness'&&ids.has(log.exerciseId)&&!historyIsReference(log))dates.push(log.date);
    const checks=state?.setChecks;
    if(checks&&[...ids].some(id=>checks.items?.[id]?.some(Boolean)))dates.push(checks.date);
    return dates.filter(date=>typeof date==='string'&&date<=asOf&&formatDateField(date)!=='Datum wählen').sort().at(-1)||'';
  }

  const utils = Object.freeze({ legRecoveryPreview, latestLegRecoveryDate, actualWeightIncreases, backfillWorkout20261210, parseTrainingInput, MUSCLE_GROUPS, muscleBalance, workoutDuration, workoutSummary, enduranceComparison, exerciseRecommendation, runDistanceBand, trainingRecords, trainingYear, normalizeExerciseLabels, countActualIncreases, parseRun, parseBike, formatPace, normalizeBackup, choiceGroups, groupWorkoutExercises, formatDateField, migrateTricepsMachine20261203, historyDateShift, historyWeekStart, historyIsReference, historyRecords, historySets, VOLUME_WEIGHTS, volumeWeight, calculateTrainingVolume, recalculateVolumeFields, historyVolume, historyDistance, historyPace, historySpeed, historyOverview, historyVolumeComparison, historyWeekSelection, historyTimeline, historySeries });
  root.FlosFitnessUtils = utils;
  if (typeof module !== 'undefined' && module.exports) module.exports = utils;
})(typeof window !== 'undefined' ? window : globalThis);
