const assert = require('node:assert/strict');
const { countActualIncreases, parseRun, parseBike, formatPace } = require('../fitness-utils.js');

const fitness = (date, kg) => ({ type: 'fitness', date, exerciseId: 'bd', sets: [{ kg, reps: 10 }] });
assert.equal(countActualIncreases([
  fitness('2026-10-05', 20),
  fitness('2026-10-02', 15),
  fitness('2026-10-03', 20),
  fitness('2026-10-04', 18),
  fitness('2026-10-05', 22)
], 'bd'), 2, 'Repeated daily logs should be deduplicated');
assert.equal(countActualIncreases([], 'bd'), 0);
assert.equal(countActualIncreases([fitness('2026-10-02', 20)], 'bd'), 0);
assert.equal(parseRun({ distance: '0', minutes: 20 }).error !== undefined, true);
assert.equal(parseRun({ distance: '4', minutes: '20', pulse: '' }).pace, 5);
assert.equal(parseRun({ distance: 4, minutes: 20, pulse: '250' }).error !== undefined, true);
assert.equal(parseBike({ distance: 20, minutes: 40, speed: '' }).speed, 30);
assert.equal(parseBike({ distance: '', minutes: 30, speed: 20 }).distance, 10);
assert.equal(parseBike({ distance: 20, minutes: 30, speed: 10 }).error !== undefined, true);
assert.equal(parseBike({ distance: 0, minutes: 0, speed: 10 }).error !== undefined, true);
assert.equal(formatPace(4 + 59.9 / 60), '5:00');
console.log('All Flo Fitness regression tests passed.');

const { normalizeBackup } = require('../fitness-utils.js');
const backup = { logs: [{ id:'id1', type:'fitness', date:'2026-10-05', exerciseId:'bd', title:'Training', sets:[{kg:20,reps:10}], volume:1 }, { id:'id2',type:'bike',date:'2026-10-05',title:'Referenz',speed:32.3 }], draft:{bd:[{kg:20,reps:10}]}, progression:{bd:{markers:2,referenceWeight:20}}, setChecks:{date:'2026-10-05',items:{bd:[true,null,false]}} };
const normalized=normalizeBackup(backup,['bd']);
assert.equal(normalized.logs[0].volume,600);
assert.equal(normalized.logs[1].speed,32.3);
assert.equal(normalized.setChecks.items.bd[1],false);
assert.throws(()=>normalizeBackup({...backup,logs:[{...backup.logs[0],exerciseId:'__proto__'}]},['bd']),/unbekannte/);
assert.throws(()=>normalizeBackup({...backup,draft:JSON.parse('{"__proto__":[{"kg":1,"reps":1}]}')},['bd']),/Entwurfs/);
assert.throws(()=>normalizeBackup({...backup,logs:[{...backup.logs[0],sets:[{kg:-10,reps:10}]}]},['bd']),/Ungültiges/);
assert.throws(()=>normalizeBackup({...backup,logs:[{...backup.logs[0],sets:[null]}]},['bd']),/Ungültiges/);
assert.throws(()=>normalizeBackup({...backup,logs:[{...backup.logs[0],date:'2026-02-31'}]},['bd']),/Datum/);
assert.throws(()=>normalizeBackup({...backup,progression:{bd:{markers:4}}},['bd']),/markers/);
console.log('Backup validation tests passed.');

const { groupWorkoutExercises, choiceGroups } = require('../fitness-utils.js');
const unordered = ['bd','butterfly','shoulder','side','lat','reverse','row','biceps','cablecurl','triceps','abs','legcurl','legpress'].map(id=>({id}));
const grouped = groupWorkoutExercises(unordered,['legpress','legcurl']);
assert.equal(JSON.stringify(grouped.map(g=>g.map(e=>e.id))),JSON.stringify([['bd'],['butterfly'],['shoulder','side'],['lat'],['row','reverse'],['biceps','cablecurl'],['triceps'],['abs'],['legpress'],['legcurl']]));
assert.equal(grouped.flat().length,unordered.length);
assert.equal(grouped.slice(0,-2).length,8);
assert.equal(choiceGroups.length,4);
assert.equal(JSON.stringify(groupWorkoutExercises([{id:'reverse'}],[])),JSON.stringify([[{id:'reverse'}]]));
console.log('Exercise pairing regression tests passed.');

const { formatDateField } = require('../fitness-utils.js');
assert.equal(formatDateField('2026-12-02'),'02.12.2026');
assert.equal(formatDateField('2027-01-01'),'01.01.2027');
assert.equal(formatDateField('2024-02-29'),'29.02.2024');
assert.equal(formatDateField('2026-02-29'),'Datum wählen');
assert.equal(formatDateField(''),'Datum wählen');
assert.equal(formatDateField(null),'Datum wählen');
assert.equal(formatDateField('02.12.2026'),'Datum wählen');
console.log('Date display regression tests passed.');

const {migrateTricepsMachine20261203}=require('../fitness-utils.js');
const cableDefaults=[{kg:32,reps:12},{kg:32,reps:9},{kg:27,reps:10}];
const migratedState={
  logs:[
    {id:'today-triceps',type:'fitness',date:'2026-12-03',exerciseId:'triceps',title:'Trizeps',sets:[{kg:27,reps:12},{kg:27,reps:10}],volume:594,markersAtLog:2,confirmedIncrease:{from:25,to:27,source:'auto'}},
    {id:'prior-triceps',type:'fitness',date:'2026-12-01',exerciseId:'triceps',title:'Trizeps',sets:[{kg:25,reps:12}],volume:300},
    {id:'other',type:'fitness',date:'2026-12-03',exerciseId:'bd',title:'Bankdrücken',sets:[{kg:20,reps:10}],volume:200}
  ],
  draft:{triceps:[{kg:27,reps:12},{kg:27,reps:10}]},
  progression:{triceps:{referenceWeight:27,markers:0,confirmedIncreases:1,baseVolume:300,bestVolume:594,lastIncrease:{date:'2026-12-03',from:25,to:27}}},
  setChecks:{date:'2026-12-03',items:{triceps:[true,true]}}
};
const oldSets=JSON.stringify(migratedState.logs[0].sets);
const moved=migrateTricepsMachine20261203(migratedState,cableDefaults);
assert.equal(moved.moved,1);
assert.equal(migratedState.logs.length,3);
assert.equal(migratedState.logs[0].id,'today-triceps');
assert.equal(migratedState.logs[0].exerciseId,'triceps-machine');
assert.equal(migratedState.logs[0].title,'Trizepsmaschine');
assert.equal(JSON.stringify(migratedState.logs[0].sets),oldSets);
assert.equal(migratedState.logs[0].volume,594);
assert.equal(migratedState.logs[1].exerciseId,'triceps');
assert.equal(migratedState.logs[2].exerciseId,'bd');
assert.equal(migratedState.progression['triceps-machine'].referenceWeight,27);
assert.equal(migratedState.progression['triceps-machine'].confirmedIncreases,0);
assert.equal(migratedState.progression.triceps.referenceWeight,25);
assert.equal(migratedState.progression.triceps.bestVolume,300);
assert.equal(migratedState.progression.triceps.confirmedIncreases,0);
assert.equal(migratedState.logs[0].confirmedIncrease,undefined);
assert.equal(JSON.stringify(migratedState.setChecks.items['triceps-machine']),JSON.stringify([true,true]));
assert.equal(migratedState.setChecks.items.triceps,undefined);
assert.equal(JSON.stringify(migratedState.draft.triceps),JSON.stringify([{kg:25,reps:12}]));
assert.equal(migrateTricepsMachine20261203(migratedState,cableDefaults).changed,false);
assert.equal(normalizeBackup(migratedState,['triceps','triceps-machine','bd']).tricepsMachineMigration20261203,true);
const noLog={logs:[],progression:{},draft:{}};
assert.equal(migrateTricepsMachine20261203(noLog,cableDefaults).moved,0);
assert.equal(noLog.logs.length,0);
assert.equal(noLog.tricepsMachineMigration20261203,true);
const conflict={logs:[{type:'fitness',date:'2026-12-03',exerciseId:'triceps'},{type:'fitness',date:'2026-12-03',exerciseId:'triceps-machine'}],progression:{},draft:{}};
assert.equal(migrateTricepsMachine20261203(conflict,cableDefaults).conflict,true);
assert.equal(conflict.logs[0].exerciseId,'triceps');
assert.equal(conflict.logs.length,2);
assert.equal(JSON.stringify(groupWorkoutExercises([{id:'triceps-machine'},{id:'triceps'},{id:'abs'}],[]).map(g=>g.map(e=>e.id))),JSON.stringify([['triceps','triceps-machine'],['abs']]));
console.log('Triceps alternative and one-time migration tests passed.');

const {historyDateShift,historyWeekStart,historyOverview,historyTimeline,historySeries,historyVolume,historyIsReference}=require('../fitness-utils.js');
const hist=[
 {id:'a',type:'fitness',date:'2026-12-03',exerciseId:'bd',sets:[{kg:20,reps:10},{kg:22,reps:8}],volume:1},
 {id:'b',type:'fitness',date:'2026-12-03',exerciseId:'row',sets:[{kg:40,reps:10}],confirmedIncrease:{from:35,to:40}},
 {id:'c',type:'fitness',date:'2026-12-03',exerciseId:'legpress',sets:[{kg:100,reps:10}]},
 {id:'d',type:'run',date:'2026-12-02',distance:5,minutes:30},
 {id:'e',type:'bike',date:'2026-12-01',distance:20,minutes:40},
 {id:'f',type:'fitness',date:'2026-11-30',exerciseId:'bd',sets:[{kg:20,reps:10}]},
 {id:'g',type:'fitness',date:'2026-11-26',exerciseId:'bd',sets:[{kg:18,reps:10}]},
 {id:'h',type:'run',date:'2026-12-04',distance:4,minutes:34,note:'Aus deinem bisherigen Plan übernommen.'},
 {id:'i',type:'bike',date:'2026-12-03',speed:32.3,note:'Referenz-Speed aus deinem Plan.'},
 {id:'j',type:'fitness',date:'2026-12-05',exerciseId:'bd',sets:[{kg:100,reps:10}]},
 {id:'k',type:'run',date:'2026-12-03',distance:4,minutes:20},
 {id:'l',type:'run',date:'2026-12-03',distance:2,minutes:12},
 {id:'m',type:'fitness',date:'2026-12-03',exerciseId:'abs',sets:[{kg:0,reps:15},{kg:0,reps:0}]}
];
assert.equal(historyDateShift('2026-12-01',-1),'2026-11-30');
assert.equal(historyWeekStart('2027-01-01'),'2026-12-28');
assert.equal(historyDateShift('2024-02-28',1),'2024-02-29');
const immutable=JSON.stringify(hist);
const week=historyOverview(hist,'2026-12-04');
assert.equal(week.start,'2026-11-30');
assert.equal(week.activeDays,4);
assert.equal(week.streak,4);
assert.equal(week.volume,4387);
assert.equal(week.previousVolume,560);
assert.equal(week.runDistance,11);
assert.equal(week.bikeDistance,20);
assert.equal(week.increases,2); // Two logged bench records; the first row log is only a baseline.
assert.equal(week.days[4].types.length,0);
assert.equal(week.days[5].volume,0);
assert.equal(historyOverview([],'2026-12-04').volumeChange,null);
assert.equal(historyOverview([],'2026-12-04').streak,0);
assert.equal(historyIsReference(hist[7]),true);
assert.equal(historyVolume(hist[0]),1112);
const timeline=historyTimeline(hist,{sport:'fitness',period:'week',asOf:'2026-12-04',legIds:['legpress']});
assert.equal(timeline.length,3);
assert.equal(timeline[0].workout,'upper');
assert.equal(timeline[0].logs.length,3);
assert.equal(timeline[1].workout,'legs');
assert.equal(timeline[1].logs.length,1);
assert.equal(historyTimeline(hist,{sport:'run',period:'week',asOf:'2026-12-04'}).length,3);
assert.equal(historyTimeline(hist,{sport:'run',period:'all',asOf:'2026-12-04'}).length,4);
assert.equal(historyTimeline(hist,{sport:'fitness',period:'month',asOf:'2026-12-04',legIds:['legpress']}).length,2);
assert.equal(JSON.stringify(historySeries(hist,'bd','weight','2026-12-04')),JSON.stringify([{date:'2026-11-26',value:18},{date:'2026-11-30',value:20},{date:'2026-12-03',value:22}]));
assert.equal(historySeries(hist,'bd','volume','2026-12-04').at(-1).value,1112);
assert.equal(historySeries(hist,'run','pace','2026-12-04').at(-1).value,5);
assert.equal(historySeries(hist,'run','distance','2026-12-04').at(-1).value,6);
assert.equal(historySeries(hist,'bike','speed','2026-12-04').at(-1).value,30);
assert.equal(historySeries(hist,'abs','reps','2026-12-04').at(-1).value,15);
assert.equal(historySeries(hist,'abs','weight','2026-12-04').length,0);
assert.equal(historySeries([], 'bd','weight','2026-12-04').length,0);
assert.equal(JSON.stringify(hist),immutable);
console.log('History grouping, reference exclusion, period filters and trend tests passed.');

const {historyWeekSelection}=require('../fitness-utils.js');
assert.equal(week.sets,6);
assert.equal(week.previousSets,1);
assert.equal(week.days[3].sets,5);
assert.equal(week.days[1].sets,0);
assert.equal(week.days[4].sets,0);
const currentWeek=historyWeekSelection(hist,'2026-12-04');
assert.equal(currentWeek.start,'2026-11-30');
assert.equal(currentWeek.asOf,'2026-12-04');
assert.equal(currentWeek.canPrevious,true);
assert.equal(currentWeek.canNext,false);
const olderWeek=historyWeekSelection(hist,'2026-12-04','2026-11-23');
assert.equal(olderWeek.start,'2026-11-23');
assert.equal(olderWeek.asOf,'2026-11-29');
assert.equal(olderWeek.canPrevious,false);
assert.equal(olderWeek.canNext,true);
assert.equal(historyOverview(hist,olderWeek.asOf).sets,1);
assert.equal(historyOverview(hist,olderWeek.asOf).activeDays,1);
assert.equal(historyWeekSelection(hist,'2026-12-04','2026-01-01').start,'2026-11-23');
assert.equal(historyWeekSelection(hist,'2026-12-04','2027-01-01').start,'2026-11-30');
assert.equal(historyWeekSelection([],'2026-12-04').canPrevious,false);
assert.equal(historyWeekSelection([hist[7],hist[8]],'2026-12-04').canPrevious,false);
const oldFeed=historyTimeline(hist,{period:'week',asOf:'2026-12-04',weekAsOf:olderWeek.asOf,legIds:['legpress']});
assert.equal(oldFeed.length,1);
assert.equal(oldFeed[0].date,'2026-11-26');
const dayFeed=historyTimeline(hist,{period:'day',day:'2026-12-03',asOf:'2026-12-04',legIds:['legpress']});
assert.equal(dayFeed.length,4);
assert.equal(dayFeed.every(g=>g.date==='2026-12-03'&&!g.reference),true);
assert.equal(historyTimeline(hist,{period:'day',day:'2026-12-04',asOf:'2026-12-04'}).length,0);
assert.equal(JSON.stringify(hist),immutable);
console.log('Interactive calendar week, day detail and set count tests passed.');

const {historyVolumeComparison}=require('../fitness-utils.js');
const compared=historyVolumeComparison(week);
assert.equal(compared.current,4387);
assert.equal(compared.previous,560);
assert.equal(compared.percent,683.4);
assert.equal(compared.direction,'up');
assert.equal(compared.currentWidth,100);
assert.equal(Math.round(compared.previousWidth*10)/10,12.8);
assert.equal(historyVolumeComparison({volume:0,previousVolume:100}).percent,-100);
assert.equal(historyVolumeComparison({volume:50,previousVolume:100}).direction,'down');
assert.equal(historyVolumeComparison({volume:50,previousVolume:100}).currentWidth,50);
assert.equal(historyVolumeComparison({volume:50,previousVolume:100}).previousWidth,100);
assert.equal(historyVolumeComparison({volume:100,previousVolume:100}).direction,'equal');
assert.equal(historyVolumeComparison({volume:100,previousVolume:0}).percent,null);
assert.equal(historyVolumeComparison({volume:100,previousVolume:0}).direction,'unavailable');
assert.equal(historyVolumeComparison({volume:0,previousVolume:0}).currentWidth,0);
assert.equal(historyVolumeComparison({volume:0,previousVolume:0}).previousWidth,0);
assert.equal(JSON.stringify(hist),immutable);
console.log('Weekly workload comparison and zero-baseline display tests passed.');

const {VOLUME_WEIGHTS,volumeWeight,calculateTrainingVolume,recalculateVolumeFields}=require('../fitness-utils.js');
assert.equal(VOLUME_WEIGHTS.bicepsBar,7.5);
assert.equal(volumeWeight('bd',0),20);
assert.equal(volumeWeight('bd',15),50);
assert.equal(volumeWeight('bd',2.5),25);
assert.equal(volumeWeight('biceps',10),17.5);
assert.equal(volumeWeight('biceps',0),7.5);
assert.equal(volumeWeight('abs',0),85);
assert.equal(volumeWeight('abs',10),85);
assert.equal(volumeWeight('cablecurl',10),10);
assert.equal(volumeWeight('triceps-machine',27),27);
assert.equal(calculateTrainingVolume('bd',[{kg:15,reps:10},{kg:0,reps:12},{kg:20,reps:0}]),740);
assert.equal(calculateTrainingVolume('biceps',[{kg:10,reps:10},{kg:0,reps:2}]),190);
assert.equal(calculateTrainingVolume('abs',[{kg:0,reps:14},{kg:0,reps:16},{kg:0,reps:0}]),2550);
assert.equal(calculateTrainingVolume('row',[{kg:39,reps:14}]),546);
assert.equal(calculateTrainingVolume('bd',[]),0);
assert.equal(calculateTrainingVolume('abs',[{kg:0,reps:0},null]),0);
assert.equal(historySeries(hist,'abs','volume','2026-12-04').at(-1).value,1275);
assert.equal(historySeries(hist,'bd','weight','2026-12-04').at(-1).value,22);
const rawVolumeState={
 logs:[
  {id:'bench1',type:'fitness',date:'2026-12-01',exerciseId:'bd',title:'Bankdrücken',sets:[{kg:15,reps:10}],volume:150,markersAtLog:2,confirmedIncrease:{from:10,to:15,source:'manual'}},
  {id:'bench2',type:'fitness',date:'2026-11-28',exerciseId:'bd',title:'Bankdrücken',sets:[{kg:0,reps:12}],volume:0},
  {id:'curl1',type:'fitness',date:'2026-12-01',exerciseId:'biceps',title:'Bizeps',sets:[{kg:10,reps:10}],volume:100},
  {id:'abs1',type:'fitness',date:'2026-12-01',exerciseId:'abs',title:'Bauch',sets:[{kg:0,reps:20}],volume:0},
  {id:'row1',type:'fitness',date:'2026-12-01',exerciseId:'row',title:'Rudern',sets:[{kg:39,reps:10}],volume:390}
 ],
 progression:{bd:{markers:2,referenceWeight:15,confirmedIncreases:1,baseVolume:200,bestVolume:200},biceps:{referenceWeight:10,markers:1,baseVolume:100,bestVolume:100},abs:{markers:0,baseVolume:0,bestVolume:0},row:{markers:1,baseVolume:390,bestVolume:390}},
 draft:{bd:[{kg:15,reps:10}]},
 setChecks:{date:'2026-12-01',items:{bd:[true]}}
};
const rawPlan=[{id:'bd',sets:[{kg:10,reps:10}]},{id:'biceps',sets:[{kg:5,reps:10}]},{id:'abs',sets:[{kg:0,reps:14}]}];
const rawFields=state=>JSON.stringify({logs:state.logs.map(({volume,...rest})=>rest),draft:state.draft,setChecks:state.setChecks,progression:Object.fromEntries(Object.entries(state.progression).map(([id,{baseVolume,bestVolume,...rest}])=>[id,rest]))});
const beforeRaw=rawFields(rawVolumeState);
assert.equal(recalculateVolumeFields(rawVolumeState,rawPlan),true);
assert.equal(JSON.stringify(rawVolumeState.logs.map(l=>l.volume)),JSON.stringify([500,240,175,1700,390]));
assert.equal(rawVolumeState.progression.bd.baseVolume,400);
assert.equal(rawVolumeState.progression.bd.bestVolume,500);
assert.equal(rawVolumeState.progression.biceps.baseVolume,125);
assert.equal(rawVolumeState.progression.biceps.bestVolume,175);
assert.equal(rawVolumeState.progression.abs.baseVolume,1190);
assert.equal(rawVolumeState.progression.abs.bestVolume,1700);
assert.equal(rawVolumeState.progression.row.bestVolume,390);
assert.equal(rawFields(rawVolumeState),beforeRaw);
assert.equal(recalculateVolumeFields(rawVolumeState,rawPlan),false);
const correctedBackup=normalizeBackup(rawVolumeState,['bd','biceps','abs','row']);
assert.equal(JSON.stringify(correctedBackup.logs.map(l=>l.volume)),JSON.stringify([500,240,175,1700,390]));
assert.equal(correctedBackup.logs[0].sets[0].kg,15);
assert.equal(recalculateVolumeFields(correctedBackup,rawPlan),false);
rawVolumeState.logs[0].sets[0].reps=5;
assert.equal(recalculateVolumeFields(rawVolumeState,rawPlan,'bd'),true);
assert.equal(rawVolumeState.logs[0].volume,250);
assert.equal(rawVolumeState.progression.bd.bestVolume,400);
assert.equal(rawVolumeState.progression.abs.bestVolume,1700);
console.log('Exercise-specific volume, raw input preservation, historical migration and backup tests passed.');

const {normalizeExerciseLabels}=require('../fitness-utils.js');
const legacyLabels={logs:[
  {type:'fitness',exerciseId:'shoulder',title:'E Schultern',sets:[{kg:23,reps:12}],volume:276},
  {type:'fitness',exerciseId:'side',title:'O Seitheben'},
  {type:'fitness',exerciseId:'cablecurl',title:'O Kabelzug-Bizeps'},
  {type:'fitness',exerciseId:'bd',title:'BD'},
  {type:'fitness',exerciseId:'lat',title:'Lat'},
  {type:'fitness',exerciseId:'biceps',title:'Bizeps'},
  {type:'fitness',exerciseId:'side',title:'Meine eigene Bezeichnung'},
  {type:'run',title:'E Schultern'},
  {type:'fitness',exerciseId:'toString',title:'unchanged'}
]};
const labelsBefore=JSON.stringify(legacyLabels.logs.map(({title,...rest})=>rest));
assert.equal(normalizeExerciseLabels(legacyLabels),true);
assert.equal(JSON.stringify(legacyLabels.logs.map(l=>l.title)),JSON.stringify(['Schulterdrücken','Seitheben','Kabelzug-Bizeps','Bankdrücken','Latzug','Bizeps + Stange','Meine eigene Bezeichnung','E Schultern','unchanged']));
assert.equal(JSON.stringify(legacyLabels.logs.map(({title,...rest})=>rest)),labelsBefore);
assert.equal(normalizeExerciseLabels(legacyLabels),false);
assert.equal(normalizeExerciseLabels(null),false);
console.log('Exercise display label migration tests passed.');

const {exerciseRecommendation,trainingRecords,trainingYear,runDistanceBand}=require('../fitness-utils.js');
const testSets=(kg,reps)=>[{kg,reps},{kg,reps},{kg,reps}];
const coachLogs=['2026-11-25','2026-11-28','2026-12-02'].map((date,i)=>({id:'c'+i,type:'fitness',date,exerciseId:'bd',sets:testSets(15,12)}));
const coachOriginal=JSON.stringify(coachLogs);
assert.equal(exerciseRecommendation([], 'bd','2026-12-05').kind,'new');
assert.equal(exerciseRecommendation(coachLogs.slice(0,1),'bd','2026-12-05').kind,'hold');
assert.equal(exerciseRecommendation(coachLogs,'bd','2026-12-05').kind,'increase');
assert.equal(exerciseRecommendation(coachLogs,'bd','2026-12-05').weight,16);
assert.equal(exerciseRecommendation(coachLogs,'bd','2026-12-05',{referenceWeight:20}).kind,'hold');
const reducedCoach=coachLogs.map((l,i)=>i===2?{...l,sets:testSets(15,8)}:l);
assert.equal(exerciseRecommendation(reducedCoach,'bd','2026-12-05').kind,'hold');
assert.equal(exerciseRecommendation(reducedCoach,'bd','2026-12-05').minReps,9);
assert.equal(exerciseRecommendation([...coachLogs.slice(0,2),{...coachLogs[1]}],'bd','2026-12-05').sessions,2);
assert.equal(exerciseRecommendation(coachLogs,'bd','2026-11-29').sessions,2);
assert.equal(exerciseRecommendation([{type:'fitness',date:'2026-12-01',exerciseId:'abs',sets:testSets(0,14)}],'abs','2026-12-05').kind,'reps');
assert.equal(JSON.stringify(coachLogs),coachOriginal);
const recordLogs=[
 ...coachLogs,
 {type:'fitness',date:'2026-12-03',exerciseId:'bd',sets:testSets(17.5,12)},
 {type:'fitness',date:'2026-12-04',exerciseId:'bd',sets:testSets(17.5,12)},
 {type:'run',date:'2026-11-27',distance:5,minutes:32},
 {type:'run',date:'2026-12-01',distance:5,minutes:30},
 {type:'run',date:'2026-12-02',distance:2,minutes:8},
 {type:'run',date:'2026-12-03',distance:5,minutes:20,note:'Aus deinem bisherigen Plan übernommen.'},
 {type:'bike',date:'2026-12-01',distance:20,minutes:40},
 {type:'bike',date:'2026-12-02',distance:4,minutes:5},
 {type:'fitness',date:'2026-12-03',exerciseId:'legpress',sets:testSets(100,10)},
 {type:'fitness',date:'2026-12-03',exerciseId:'row',sets:testSets(40,10)},
 {type:'run',date:'2026-12-03',distance:6,minutes:36}
];
const records=trainingRecords(recordLogs,'2026-12-05');
assert.equal(records.best.find(r=>r.key==='bd:weight').value,17.5);
assert.equal(records.events.filter(r=>r.key==='bd:weight').length,1);
assert.equal(records.events.find(r=>r.key==='bd:weight').date,'2026-12-03');
assert.equal(records.best.find(r=>r.key==='bd:volume').value,1980);
assert.equal(records.best.find(r=>r.key==='run:pace:5-10').value,6);
assert.equal(records.events.filter(r=>r.key==='run:pace:5-10').length,1);
assert.equal(records.best.find(r=>r.key==='run:pace:short').value,4);
assert.equal(records.best.find(r=>r.key==='bike:speed').value,30);
assert.equal(trainingRecords([], '2026-12-05').best.length,0);
assert.equal(runDistanceBand(5).id,'5-10');
assert.equal(runDistanceBand(10).id,'10-20');
const yr=trainingYear(recordLogs,2026,'2026-12-05',['legpress']);
assert.equal(yr.days.length%7,0);
assert.equal(yr.days.filter(d=>d.inYear).length,365);
assert.equal(yr.days.find(d=>d.date==='2026-12-03').sessions,3);
assert.equal(yr.days.find(d=>d.date==='2026-12-03').sets,9);
assert.equal(yr.days.find(d=>d.date==='2026-12-03').runDistance,6);
assert.equal(yr.days.find(d=>d.date==='2026-12-06').future,true);
assert.equal(yr.months[11].activeDays,4);
assert.equal(yr.months[11].runDistance,13);
assert.equal(yr.months[11].bikeDistance,24);
assert.equal(trainingYear([],2024,'2026-12-05').days.filter(d=>d.inYear).length,366);
assert.equal(trainingYear([],2026,'2026-12-05').activeDays,0);
console.log('Coach, record detection and year calendar regression tests passed.');

const {parseTrainingInput,MUSCLE_GROUPS,muscleBalance,workoutDuration,workoutSummary,enduranceComparison}=require('../fitness-utils.js');
for(const [input,kind,expected] of [['12,25','kg',12.25],['12.25','kg',12.25],[',5','kg',.5],['','kg',0],['12,','kg',null],['12.2.5','kg',null],['-2','kg',null],['1e2','kg',null],['12','reps',12],['12.5','reps',null],['12,5','reps',null],['','reps',0],['100001','kg',null],['10001','reps',null]])assert.equal(parseTrainingInput(input,kind),expected);
const muscleLogs=[
 {id:'m1',type:'fitness',date:'2026-12-03',exerciseId:'bd',sets:[{kg:15,reps:10},{kg:0,reps:10},{kg:20,reps:0}]},
 {id:'m2',type:'fitness',date:'2026-12-04',exerciseId:'reverse',sets:[{kg:10,reps:10}]},
 {id:'m3',type:'fitness',date:'2026-12-04',exerciseId:'legpress',sets:[{kg:100,reps:10}]},
 {id:'m4',type:'fitness',date:'2026-11-20',exerciseId:'cablecurl',sets:[{kg:10,reps:10}]},
 {id:'m5',type:'fitness',date:'2026-12-06',exerciseId:'lat',sets:[{kg:10,reps:10}]},
 {id:'m6',type:'run',date:'2026-12-03',distance:5,minutes:30}
];
const muscleOriginal=JSON.stringify(muscleLogs),mb=muscleBalance(muscleLogs,'2026-12-05',7);
assert.equal(mb.total,4);assert.equal(mb.start,'2026-11-29');assert.equal(mb.activeDays,2);
assert.equal(mb.groups.find(g=>g.id==='chest').sets,2);assert.equal(mb.groups.find(g=>g.id==='shoulders').sets,1);
assert.equal(mb.groups.find(g=>g.id==='back').sets,0);assert.equal(mb.groups.find(g=>g.id==='quads').sets,1);
assert.equal(muscleBalance(muscleLogs,'2026-12-05',28).total,5);
assert.equal(muscleBalance(muscleLogs,'2026-12-05',28).groups.find(g=>g.id==='biceps').sets,1);
assert.equal(muscleBalance([], '2026-12-05').total,0);
assert.equal(new Set(MUSCLE_GROUPS.flatMap(g=>g.exercises)).size,MUSCLE_GROUPS.flatMap(g=>g.exercises).length);
assert.equal(JSON.stringify(muscleLogs),muscleOriginal);
assert.equal(workoutDuration(null),null);assert.equal(workoutDuration({start:1000000}),null);
assert.equal(workoutDuration({start:1000000,end:1060000}),60000);
assert.equal(workoutDuration({start:1000000},1060000),60000);
assert.equal(workoutDuration({start:1000000,end:999999}),null);
assert.equal(workoutDuration({start:1000000,end:1000000+86400001}),null);
const reportPlan=['bd','shoulder','side','legpress','abs'].map(id=>({id}));
const reportLogs=[
 {type:'fitness',date:'2026-12-03',exerciseId:'bd',sets:[{kg:15,reps:10}]},
 {type:'fitness',date:'2026-12-03',exerciseId:'side',sets:[{kg:10,reps:10}]},
 {type:'fitness',date:'2026-12-03',exerciseId:'abs',sets:[{kg:0,reps:10}]},
 {type:'fitness',date:'2026-12-05',exerciseId:'bd',sets:[{kg:15.25,reps:10}]},
 {type:'fitness',date:'2026-12-05',exerciseId:'side',sets:[{kg:10,reps:10}]},
 {type:'fitness',date:'2026-12-05',exerciseId:'abs',sets:[{kg:0,reps:10}]},
 {type:'fitness',date:'2026-12-05',exerciseId:'legpress',sets:[{kg:100,reps:10}]}
];
const report=workoutSummary(reportLogs,reportPlan,['legpress'],'upper','2026-12-05',{start:1000000,end:4600000});
assert.equal(report.completed,3);assert.equal(report.planned,3);assert.equal(report.sets,3);
assert.equal(report.volume,1455);assert.equal(report.previousVolume,1450);assert.equal(report.comparable,true);
assert.equal(report.records.length,2);assert.equal(report.durationMs,3600000);
assert.equal(workoutSummary(reportLogs.slice(0,4),reportPlan,['legpress'],'upper','2026-12-05').volumeChange,null);
assert.equal(workoutSummary(reportLogs,reportPlan,['legpress'],'legs','2026-12-05').volume,1000);
const cardioSamples=[
 {type:'run',date:'2026-12-05',title:'Zone 2',distance:5,minutes:30,pulse:150},
 {type:'run',date:'2026-12-04',title:'Intervall',distance:5,minutes:20,pulse:180},
 {type:'run',date:'2026-12-03',title:'zone 2 ',distance:8,minutes:48,pulse:150},
 {type:'run',date:'2026-12-02',title:'Zone 2',distance:5,minutes:30.5,pulse:155},
 {type:'run',date:'2026-12-01',title:'Zone 2',distance:5,minutes:35,pulse:160},
 {type:'run',date:'2026-11-30',title:'Zone 2',distance:5,minutes:30,pulse:160,note:'Aus deinem bisherigen Plan übernommen.'},
 {type:'bike',date:'2026-12-05',title:'Gym-Bike',distance:20,minutes:40},
 {type:'bike',date:'2026-12-03',title:'Gym-Bike',distance:20,minutes:42},
 {type:'bike',date:'2026-12-04',title:'Outdoor',distance:20,minutes:35}
];
const cardioOriginal=JSON.stringify(cardioSamples),endurance=enduranceComparison(cardioSamples,'run','2026-12-05');
assert.equal(endurance.latest.value,6);assert.equal(endurance.previous.date,'2026-12-02');assert.equal(endurance.points.length,3);
assert.equal(endurance.pulsePoints.length,2);assert.equal(endurance.pulsePrevious.date,'2026-12-02');assert.equal(endurance.pulseDelta,-5);
assert.equal(enduranceComparison(cardioSamples,'bike','2026-12-05').previous.date,'2026-12-03');
assert.equal(enduranceComparison([], 'run','2026-12-05').latest,null);
assert.equal(enduranceComparison(cardioSamples.slice(0,1),'run','2026-12-05').performanceDelta,null);
assert.equal(JSON.stringify(cardioSamples),cardioOriginal);
const timingBackup=normalizeBackup({...backup,workoutTiming:{'2026-12-05:upper':{start:1000000,end:1060000}}},['bd']);
assert.equal(timingBackup.workoutTiming['2026-12-05:upper'].end,1060000);
assert.equal(Object.keys(normalizeBackup(backup,['bd']).workoutTiming).length,0);
assert.throws(()=>normalizeBackup({...backup,workoutTiming:{'2026-12-05:upper':{start:1000000,end:999999}}},['bd']),/Trainingsdauer/);
assert.throws(()=>normalizeBackup({...backup,workoutTiming:JSON.parse('{"__proto__":{"start":1000000}}')},['bd']),/Trainingszeit/);
console.log('Decimal input, direct muscle balance, workout summary and comparable endurance regression tests passed.');

const {backfillWorkout20261210}=require('../fitness-utils.js');
const recoverPlan=['bd','butterfly','shoulder','side','lat','row','reverse','biceps','cablecurl','triceps','triceps-machine','abs','legpress'].map(id=>({id,name:id,sets:[{kg:999,reps:9}]}));
const recoverLegs=['legpress'];
const fixtureLog=(id,date,exerciseId,sets=[{kg:15,reps:10}])=>({id,type:'fitness',date,exerciseId,title:exerciseId,sets,volume:0,markersAtLog:3});
const recoverFixture={
 logs:[
  fixtureLog('saved-bd','2026-12-10','bd',[{kg:17.5,reps:9}]),
  fixtureLog('saved-side','2026-12-10','side',[{kg:36,reps:10}]),
  fixtureLog('prev-bd','2026-12-03','bd'),
  fixtureLog('prev-butterfly','2026-12-03','butterfly',[{kg:66,reps:11},{kg:59,reps:10}]),
  fixtureLog('prev-shoulder','2026-12-03','shoulder'),
  fixtureLog('prev-lat','2026-12-03','lat',[{kg:39,reps:15}]),
  fixtureLog('prev-reverse','2026-12-03','reverse',[{kg:41,reps:11}]),
  fixtureLog('prev-biceps','2026-12-03','biceps',[{kg:10,reps:10}]),
  {...fixtureLog('prev-triceps-machine','2026-12-03','triceps-machine',[{kg:27,reps:12},{kg:27,reps:0}]),confirmedIncrease:{from:25,to:27,source:'manual'}},
  fixtureLog('prev-abs','2026-12-03','abs',[{kg:0,reps:14}]),
  fixtureLog('prev-legs','2026-12-03','legpress',[{kg:100,reps:10}]),
  fixtureLog('earlier-rows','2026-12-01','row',[{kg:45,reps:13}]),
  {id:'run-target',type:'run',date:'2026-12-10',title:'Zone 2',distance:5,minutes:30}
 ],
 draft:{bd:[{kg:17.5,reps:9}]},progression:{bd:{markers:2,referenceWeight:17.5,confirmedIncreases:1}},
 setChecks:{date:'2026-12-10',items:{bd:[true]}},
 workoutTiming:{'2026-12-10:upper':{start:1796918400000}}
};
const originalRecovery=JSON.stringify(recoverFixture),recovered=JSON.parse(originalRecovery);
assert.equal(backfillWorkout20261210(JSON.parse(originalRecovery),recoverPlan,recoverLegs,'2026-12-09').changed,false);
const recoveredResult=backfillWorkout20261210(recovered,recoverPlan,recoverLegs,'2026-12-11');
assert.equal(recoveredResult.added,5);
assert.equal(recoveredResult.preserved,2);
assert.equal(recoveredResult.missing.length,0);
assert.equal(recovered.workoutBackfill20261210,true);
const addedRecovery=recovered.logs.filter(l=>l.id.startsWith('backfill-20261210-'));
assert.equal(JSON.stringify(addedRecovery.map(l=>l.exerciseId).sort()),JSON.stringify(['biceps','butterfly','lat','reverse','triceps-machine']));
assert.equal(addedRecovery.every(l=>l.date==='2026-12-10'&&l.note.includes('03.12.2026')&&!l.confirmedIncrease&&!Object.hasOwn(l,'markersAtLog')),true);
assert.equal(addedRecovery.find(l=>l.exerciseId==='biceps').volume,175);
assert.equal(addedRecovery.find(l=>l.exerciseId==='triceps-machine').volume,324);
assert.equal(JSON.stringify(addedRecovery.find(l=>l.exerciseId==='triceps-machine').sets),JSON.stringify([{kg:27,reps:12},{kg:27,reps:0}]));
const recoveryOriginalFields=JSON.parse(originalRecovery);
assert.equal(JSON.stringify(recovered.logs.slice(addedRecovery.length)),JSON.stringify(recoveryOriginalFields.logs));
for(const key of ['draft','progression','setChecks','workoutTiming'])assert.equal(JSON.stringify(recovered[key]),JSON.stringify(recoveryOriginalFields[key]));
assert.equal(recovered.logs.filter(l=>l.date==='2026-12-10'&&l.type==='fitness').length,7);
assert.equal(recovered.logs.some(l=>l.date==='2026-12-10'&&l.exerciseId==='abs'),false);
assert.equal(recovered.logs.some(l=>l.date==='2026-12-10'&&l.exerciseId==='legpress'),false);
assert.equal(backfillWorkout20261210(recovered,recoverPlan,recoverLegs,'2026-12-11').changed,false);
assert.equal(recovered.logs.filter(l=>l.id.startsWith('backfill-20261210-')).length,5);
const noSource={logs:[fixtureLog('elsewhere','2026-12-01','bd')]};
assert.equal(backfillWorkout20261210(noSource,recoverPlan,recoverLegs,'2026-12-11').changed,false);
assert.equal(noSource.logs.length,1);
const incomplete={logs:[fixtureLog('only-bd','2026-12-03','bd'),fixtureLog('empty-lat','2026-12-03','lat',[{kg:39,reps:0}]),fixtureLog('both1','2026-12-03','shoulder'),fixtureLog('both2','2026-12-03','side')]};
const partialResult=backfillWorkout20261210(incomplete,recoverPlan,recoverLegs,'2026-12-11');
assert.equal(partialResult.added,1);
assert.equal(partialResult.missing.length,6);
assert.equal(incomplete.logs[0].volume,500);
const backfillBackup=normalizeBackup({...recovered,tricepsMachineMigration20261203:true},recoverPlan.map(e=>e.id));
assert.equal(backfillBackup.workoutBackfill20261210,true);
assert.equal(backfillWorkout20261210(backfillBackup,recoverPlan,recoverLegs,'2026-12-11').changed,false);
assert.equal(normalizeBackup(backup,['bd']).workoutBackfill20261210,false);
console.log('Date-specific recovery: actual source logs, alternatives, no abdominal/leg additions, no progression copying, backup and idempotence tests passed.');

const {actualWeightIncreases}=require('../fitness-utils.js');
const increaseLog=(date,id,kg,reps=10,extra={})=>({id:'i-'+date+'-'+id+'-'+kg,type:'fitness',date,exerciseId:id,title:id,sets:[{kg,reps}],...extra});
const increaseFixture=[
  increaseLog('2026-12-01','bd',0),
  increaseLog('2026-12-03','bd',10),
  increaseLog('2026-12-05','bd',15.25),
  increaseLog('2026-12-05','bd',16.25),
  increaseLog('2026-12-05','bd',100,0),
  increaseLog('2026-12-07','bd',16.25,10,{confirmedIncrease:{from:15,to:16.25,source:'manual'}}),
  increaseLog('2026-12-08','bd',12),
  increaseLog('2026-12-09','bd',16.25),
  increaseLog('2026-12-10','bd',17.5),
  increaseLog('2026-12-11','bd',17.5,10,{note:'Nachgetragen: Satzwerte aus der gespeicherten Einheit vom 03.12.2026 übernommen.'}),
  increaseLog('2026-12-12','bd',18,10,{note:'Aus deinem bisherigen Plan übernommen.'}),
  increaseLog('2026-12-14','bd',19),
  increaseLog('2026-12-01','biceps',0),
  increaseLog('2026-12-09','biceps',5.25),
  increaseLog('2026-12-01','row',40),
  increaseLog('2026-12-08','row',40,10,{confirmedIncrease:{from:40,to:50,source:'manual'}}),
  increaseLog('2026-12-09','row',0),
  increaseLog('2026-12-10','row',45),
  increaseLog('2026-12-02','side',20),
  increaseLog('2026-12-10','shoulder',30),
  increaseLog('2026-12-02','abs',0),
  increaseLog('2026-12-10','abs',5),
  increaseLog('2026-02-30','bd',999),
  increaseLog('2026-12-13','bd',99,1.5)
];
const frozenIncreaseFixture=JSON.stringify(increaseFixture);
const increasesAll=actualWeightIncreases(increaseFixture,'2026-12-13');
assert.equal(increasesAll.length,5);
assert.equal(countActualIncreases(increaseFixture,'bd','2026-12-13'),3);
assert.equal(countActualIncreases(increaseFixture,'row','2026-12-13'),1);
assert.equal(countActualIncreases(increaseFixture,'biceps','2026-12-13'),1);
assert.equal(countActualIncreases(increaseFixture,'abs','2026-12-13'),0);
assert.equal(countActualIncreases(increaseFixture,'shoulder','2026-12-13'),0);
assert.equal(countActualIncreases(increaseFixture,'bd','2026-12-14'),4);
assert.equal(increasesAll.find(r=>r.exerciseId==='bd'&&r.date==='2026-12-05').value,16.25);
assert.equal(increasesAll.find(r=>r.exerciseId==='bd'&&r.date==='2026-12-03').previousValue,0);
assert.equal(increasesAll.find(r=>r.exerciseId==='bd'&&r.date==='2026-12-10').previousValue,16.25);
assert.equal(increasesAll.some(r=>r.date==='2026-12-07'||r.date==='2026-12-08'||r.date==='2026-12-11'||r.date==='2026-12-12'),false);
assert.equal(historyOverview(increaseFixture,'2026-12-06').increases,2);
assert.equal(historyOverview(increaseFixture,'2026-12-13').increases,3);
assert.equal(historyOverview(increaseFixture,'2026-12-09').increases,1);
assert.equal(historyOverview(increaseFixture,'2026-12-14').increases,1);
assert.equal(historySeries(increaseFixture,'bd','weight','2026-12-03')[0].value,0);
assert.equal(JSON.stringify(trainingRecords(increaseFixture,'2026-12-13').events.filter(r=>r.metric==='weight')),JSON.stringify(increasesAll));
const increaseFeed=historyTimeline(increaseFixture,{sport:'fitness',period:'day',day:'2026-12-10',asOf:'2026-12-13',legIds:[]});
assert.equal(increaseFeed[0].weightIncreases.length,2);
assert.equal(increaseFeed[0].weightIncreases.find(r=>r.exerciseId==='row').value,45);
assert.equal(historyTimeline(increaseFixture,{sport:'fitness',period:'day',day:'2026-12-08',asOf:'2026-12-13'})[0].weightIncreases.length,0);
assert.equal(workoutSummary(increaseFixture,recoverPlan,[],'upper','2026-12-10').records.filter(r=>r.metric==='weight').length,2);
const editedFixture=increaseFixture.filter(r=>r.id!=='i-2026-12-10-bd-17.5'&&r.id!=='i-2026-12-11-bd-17.5');
assert.equal(countActualIncreases(editedFixture,'bd','2026-12-13'),2);
assert.equal(JSON.stringify(increaseFixture),frozenIncreaseFixture);
console.log('Actual logged weight records: independent of dialog confirmation, chronological, deduplicated, shared by weekly totals, records and workout summaries.');

const {legRecoveryPreview,latestLegRecoveryDate}=require('../fitness-utils.js');
const legPlan=[{id:'legpress',name:'Beinpresse'},{id:'legcurl',name:'Beinbeuger'},{id:'calves',name:'Wadenpresse'},{id:'abs',name:'Bauch'}];
const legIds=['legpress','legcurl','calves'];
const legState={logs:[fixtureLog('existing','2026-12-19','legcurl',[{kg:52,reps:12}])],draft:{legpress:[{kg:107,reps:12},{kg:114,reps:10},{kg:114,reps:0}],legcurl:[{kg:59,reps:12}],calves:[{kg:0,reps:10}],abs:[{kg:0,reps:12}]},workoutTiming:{'2026-12-19:legs':{start:1},'2026-12-20:upper':{start:2}}};
const legBefore=JSON.stringify(legState);
assert.equal(latestLegRecoveryDate(legState,legIds,'2026-12-20'),'2026-12-19');
const legResult=legRecoveryPreview(legState,legPlan,legIds,'2026-12-19','2026-12-20');
assert.equal(legResult.entries.length,1);
assert.deepEqual(legResult.entries[0].sets,[{kg:107,reps:12},{kg:114,reps:10}]);
assert.equal(legResult.entries[0].volume,2424);
assert.deepEqual(legResult.preserved,['Beinbeuger']);
assert.deepEqual(legResult.missing,['Wadenpresse']);
assert.equal(JSON.stringify(legState),legBefore);
assert.ok(legRecoveryPreview(legState,legPlan,legIds,'2026-12-18','2026-12-20').error);
assert.ok(legRecoveryPreview(legState,legPlan,legIds,'2026-12-21','2026-12-20').error);
assert.ok(legRecoveryPreview(legState,legPlan,legIds,'2026-02-30','2026-12-20').error);
assert.equal(legRecoveryPreview({...legState,logs:[...legState.logs,...legResult.entries]},legPlan,legIds,'2026-12-19','2026-12-20').entries.length,0);
assert.equal(latestLegRecoveryDate({logs:[],draft:{}},legIds,'2026-12-20'),'');
console.log('Leg-day draft recovery: preview, validation, existing log preservation, date protection and idempotence passed.');
