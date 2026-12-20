const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const port=18732,driverPort=18733;
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.jpeg':'image/jpeg'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+path.sep))throw Error('path');
    const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
  }catch{res.writeHead(404);res.end();}
});
const driver=spawn(process.env.CHROMEDRIVER||'chromedriver',['--port='+driverPort,'--allowed-ips=127.0.0.1'],{stdio:['ignore','ignore','inherit']});
let driverError=null;driver.on('error',e=>driverError=e);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(method,endpoint,body){
  const response=await fetch('http://127.0.0.1:'+driverPort+endpoint,{method,headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const result=await response.json();
  if(!response.ok||result.value?.error)throw Error(JSON.stringify(result.value));
  return result.value;
}
async function waitFor(fn,message,tries=80){
  let error;
  for(let i=0;i<tries;i++){try{const result=await fn();if(result)return result;}catch(e){error=e;}await sleep(100);}
  throw Error(message+(error?' '+error.message:''));
}
async function testWidth(width){
  const options={args:['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-notifications'],mobileEmulation:{deviceMetrics:{width,height:852,pixelRatio:3,touch:true,mobile:true}}};
  if(process.env.CHROME_BIN)options.binary=process.env.CHROME_BIN;
  const session=await api('POST','/session',{capabilities:{alwaysMatch:{browserName:'chrome','goog:chromeOptions':options,'goog:loggingPrefs':{browser:'ALL'}}}});
  const id=session.sessionId,base='/session/'+id;
  const exec=(script,args=[])=>api('POST',base+'/execute/sync',{script,args});
  const click=async selector=>{
    // A native driver may scroll an element to the bottom edge behind the
    // fixed navigation. Center it in the actual usable viewport first.
    await exec("const e=document.querySelector(arguments[0]);if(e&&!e.closest('.bottom-nav'))e.scrollIntoView({block:'center',inline:'center',behavior:'instant'})",[selector]);
    await waitFor(()=>exec("const e=document.querySelector(arguments[0]);if(!e)return false;const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!hit&&(hit===e||e.contains(hit))",[selector]),'Target obscured: '+selector);
    const el=await api('POST',base+'/element',{using:'css selector',value:selector});
    await api('POST',base+'/element/'+el['element-6066-11e4-a52e-4f735466cecf']+'/click',{});
  };
  const page=async()=>api('POST',base+'/url',{url:'http://127.0.0.1:'+port+'/'});
  try{
    await page();
    await waitFor(()=>exec("return !!window.FlosFitnessHistory&&!!document.querySelector('.exercise-card')"),'App did not initialize');
    // Real fixture state, unrelated to user data. Authenticate through normal form.
    await exec("const today=new Date();const day=n=>{const d=new Date(today);d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};const logs=[-12,-8,-4].map((n,i)=>({id:'b'+i,type:'fitness',date:day(n),exerciseId:'bd',title:'Bankdrücken',sets:[{kg:15,reps:12},{kg:15,reps:12},{kg:15,reps:12}],volume:0}));logs.push({id:'p0',type:'fitness',date:day(-6),exerciseId:'legpress',title:'Beinpresse',sets:[{kg:100,reps:10}],volume:0},{id:'p1',type:'fitness',date:day(-2),exerciseId:'legpress',title:'Beinpresse',sets:[{kg:107,reps:10}],volume:0},{id:'r',type:'run',date:day(-1),title:'Zone 2',distance:5,minutes:30,pulse:150},{id:'r-old',type:'run',date:day(-8),title:'Zone 2',distance:5,minutes:30.5,pulse:155},{id:'ride',type:'bike',date:day(-3),title:'Gym-Bike',distance:20,minutes:40});localStorage.setItem('flos-fitness:v4',JSON.stringify({logs,progression:{bd:{markers:2,referenceWeight:15}},draft:{bd:[{kg:15,reps:12},{kg:15,reps:12},{kg:15,reps:12}]},tricepsMachineMigration20261203:true,workoutBackfill20261210:true}));localStorage.setItem('flos-fitness-motivation-seen-v13',day(0));");
    await page();
    await waitFor(()=>exec("return !!document.querySelector('.coach-panel')"),'Coach missing');
    await exec("document.querySelector('#loginPassword').value='fixture-only-long-passphrase';document.querySelector('#loginConfirm').value='fixture-only-long-passphrase';document.querySelector('#loginForm').requestSubmit()");
    await waitFor(()=>exec("return !document.body.classList.contains('auth-locked')"),'Passphrase setup failed');
    await waitFor(()=>exec("return document.querySelector('.exercise-card[data-id=bd] .coach-panel')?.dataset.kind==='increase'"),'Coach did not calculate suggestion');
    assert.match(await exec("return document.querySelector('.exercise-card[data-id=bd] .coach-target').textContent"),/16 kg/);
    // Every timer entry point uses two minutes; the end timestamp survives reload.
    assert.equal(await exec("return document.querySelector('#globalTimer').textContent"),'2:00');
    assert.equal(await exec("return document.querySelector('.timer-button').textContent"),'2 min');
    await click('#globalTimerButton');
    const end=await exec("return Number(localStorage.getItem('flos-fitness-rest-timer-v13'))");
    assert.ok(await exec("return arguments[0]-Date.now()>117000&&arguments[0]-Date.now()<=120000",[end]),'Global timer must start at 120 s');
    await page();
    await waitFor(()=>exec("return document.body.classList.contains('timer-running')"),'Timer did not survive reload');
    assert.equal(await exec("return Number(localStorage.getItem('flos-fitness-rest-timer-v13'))"),end);
    await exec("document.dispatchEvent(new CustomEvent('fitness:rest-start'))");
    assert.ok(await exec("const ms=Number(localStorage.getItem('flos-fitness-rest-timer-v13'))-Date.now();return ms>117000&&ms<=120000"),'Set timer must start at 120 s');
    await exec("document.querySelector('.timer-button').click()");
    assert.ok(await exec("const ms=Number(localStorage.getItem('flos-fitness-rest-timer-v13'))-Date.now();return ms>117000&&ms<=120000"),'Exercise timer must start at 120 s');
    await click('#cancelRest');
    assert.equal(await exec("return document.querySelector('#globalTimer').textContent"),'2:00');
    const rawBefore=await exec("return localStorage.getItem('flos-fitness:v4')");
    await click('.mode-card[data-mode=history]');
    await waitFor(()=>exec("return document.querySelector('#historyView').classList.contains('active-view')&&document.querySelectorAll('#heatGrid button').length>=364"),'History did not initialize');
    assert.ok(await exec("return document.querySelectorAll('#historyRecords .record-card').length>=2"));
    assert.equal(await exec("return document.querySelector('#muscleTotal').textContent"),'5');
    await click('#musclePeriods button[data-days="28"]');
    assert.equal(await exec("return document.querySelector('#muscleTotal').textContent"),'11');
    await click('#muscleBars .muscle-row:first-child summary');
    assert.equal(await exec("return document.querySelector('#muscleBars .muscle-row:first-child').open"),true);
    assert.ok(await exec("return document.querySelector('#muscleBars .muscle-row:first-child .muscle-detail').textContent.includes('Bankdrücken')"));
    assert.ok(await exec("return document.querySelector('#enduranceResults').textContent.includes('−5 bpm')"));
    await click('#enduranceSports button[data-sport=bike]');
    assert.ok(await exec("return document.querySelector('#enduranceResults').textContent.includes('30 km/h')"));
    await click('#enduranceSports button[data-sport=run]');
    await click('#historyRecordMode button[data-record-mode=best]');
    await click('#historyRecordFilters button[data-record-sport=run]');
    assert.equal(await exec("return document.querySelectorAll('#historyRecords .record-card.run').length"),2);
    await click('#historyRecordFilters button[data-record-sport=all]');
    const activeDate=await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).logs.find(l=>l.id==='r').date");
    // Select the month first so the target lies within the horizontal calendar viewport.
    await exec("const s=document.querySelector('#heatMonth');s.value=String(Number(arguments[0].slice(5,7)));s.dispatchEvent(new Event('change',{bubbles:true}));",[activeDate]);
    await waitFor(()=>exec("return document.querySelector('#heatGrid button[data-date=\"'+arguments[0]+'\"]')?.dataset.level==='1'",[activeDate]),'Heatmap session count incorrect');
    await exec("document.querySelector('#heatGrid button[data-date=\"'+arguments[0]+'\"]').scrollIntoView({block:'center',inline:'center'})",[activeDate]);
    await click('#heatGrid button[data-date="'+activeDate+'"]');
    await waitFor(()=>exec("return !document.querySelector('#heatDayDetail').hidden&&document.querySelector('#heatDaySessions').textContent.includes('Zone 2')"),'Heatmap day detail failed');
    await click('#heatDayClose');
    assert.equal(await exec("return document.querySelector('#heatDayDetail').hidden"),true);
    if(await exec("return !document.querySelector('#historyWeekPrevious').disabled")){
      await click('#historyWeekPrevious');
      assert.equal(await exec("return document.querySelector('#historyWeekLabel').textContent"),'Vergangene Woche');
      await click('#historyWeekNext');
    }
    assert.equal(await exec("return localStorage.getItem('flos-fitness:v4')"),rawBefore,'Browsing history must not change raw storage');
    assert.equal(await exec("return document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"),true,'Horizontal document overflow in history at '+width);
    assert.ok(await exec("return document.documentElement.clientWidth"),'Invalid viewport');
    assert.equal(await exec("window.scrollTo(0,document.documentElement.scrollHeight);return true"),true);
    await waitFor(()=>exec("const el=document.querySelector('.daily-boost'),nav=document.querySelector('.bottom-nav');return !el||el.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top+1"),'Bottom content obscured by navigation');
    await click('.mode-card[data-mode=run]');
    const centered=await exec("const f=document.querySelector('#runDate').parentElement.getBoundingClientRect(),v=document.querySelector('#runDateDisplay').getBoundingClientRect();return Math.abs(f.y+f.height/2-v.y-v.height/2)<1&&Math.abs(f.x+f.width/2-v.x-v.width/2)<1");
    assert.equal(centered,true,'Run date centering at '+width);
    await click('.mode-card[data-mode=bike]');
    assert.equal(await exec("const f=document.querySelector('#bikeDate').parentElement.getBoundingClientRect(),v=document.querySelector('#bikeDateDisplay').getBoundingClientRect();return Math.abs(f.y+f.height/2-v.y-v.height/2)<1&&Math.abs(f.x+f.width/2-v.x-v.width/2)<1"),true);
    await click('.mode-card[data-mode=fitness]');
    assert.equal(await exec("return document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"),true,'Horizontal fitness overflow at '+width);
    await click('#focusNextExercise');
    await waitFor(()=>exec("return document.querySelector('#workoutTimingText').textContent.includes('Training läuft')"),'Workout clock did not start');
    await exec("const c=document.querySelector('.exercise-card[data-id=bd]');if(c.classList.contains('is-collapsed'))c.querySelector('.exercise-toggle').click()");
    const setValue=async(kind,value)=>exec("const e=document.querySelector('.exercise-card[data-id=bd] [data-training-input='+arguments[0]+']');e.value=arguments[1];e.dispatchEvent(new Event('input',{bubbles:true}));return e.checkValidity()",[kind,value]);
    assert.equal(await setValue('kg','15,25'),true);
    assert.equal(await setValue('reps','12,5'),false);
    await click('.exercise-card[data-id=bd] .done-button');
    assert.equal(await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).logs.filter(l=>l.exerciseId==='bd').length"),3,'Invalid reps must not save');
    assert.equal(await setValue('reps','12'),true);
    await click('.exercise-card[data-id=bd] .done-button');
    await waitFor(()=>exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).logs.some(l=>l.exerciseId==='bd'&&l.sets[0].kg===15.25&&l.volume===1806)"),'Decimal exercise save / volume incorrect');
    await waitFor(()=>exec("return !!document.querySelector('#increaseDialog')"),'Increase dialog missing');
    await click('#increaseCancel');
    // "Nur loggen" must count the actual record immediately without confirming.
    assert.ok(await exec("return document.querySelector('.exercise-card[data-id=bd] .progress-count').textContent.includes('1 Gewichtsrekord')"));
    assert.equal(await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).progression.bd.increases"),1);
    assert.equal(await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).logs.find(l=>l.exerciseId==='bd'&&l.sets[0].kg===15.25).confirmedIncrease===undefined"),true);
    await click('.mode-card[data-mode=history]');
    await waitFor(()=>exec("return document.querySelector('#historyView').classList.contains('active-view')"),'History did not open after logged increase');
    assert.equal(await exec("const s=JSON.parse(localStorage.getItem('flos-fitness:v4'));const d=new Date();const day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return Number(document.querySelector('#historyWeekIncreases').textContent)===FlosFitnessUtils.historyOverview(s.logs,day).increases"),true);
    assert.ok(await exec("return Number(document.querySelector('#historyWeekIncreases').textContent)>=1"));
    await exec("const e=document.querySelector('#historyExercise');e.value='bd';e.dispatchEvent(new Event('change',{bubbles:true}));");
    assert.ok(await exec("return document.querySelector('#historyTrendMeta').textContent.includes('1 Gewichtsrekord')"));
    await click('.mode-card[data-mode=fitness]');
    await click('#finishWorkout');
    await waitFor(()=>exec("return document.querySelector('#workoutReport').open"),'Completion report did not open');
    assert.equal(await exec("return document.querySelector('#reportSets').textContent"),'3');
    assert.match(await exec("return document.querySelector('#reportVolume').textContent"),/1\.806 kg/);
    assert.ok(await exec("return document.querySelector('#reportDuration').textContent!=='Nicht erfasst'"));
    assert.equal(await exec("return document.querySelector('#reportCompletion').textContent"),'1 / 8 Übungen gespeichert');
    assert.equal(await exec("const d=document.querySelector('#workoutReport').getBoundingClientRect();return d.left>=0&&d.right<=document.documentElement.clientWidth+1"),true);
    await click('#reportClose');
    await waitFor(()=>exec("return !document.querySelector('#workoutReport').open"),'Report close failed');
    assert.equal(await exec("return document.querySelector('#workoutTimingText').textContent.startsWith('Abgeschlossen')"),true);
    await click('.exercise-card[data-id=bd] .increase-button');
    await waitFor(()=>exec("return !!document.querySelector('#increaseWeightInput')"),'Manual increase dialog missing');
    await exec("document.querySelector('#increaseWeightInput').value='16,25'");
    await click('#increaseConfirm');
    await waitFor(()=>exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).progression.bd.referenceWeight===16.25"),'Manual decimal weight not saved');
    // Confirming a new reference without a heavier logged set cannot add a record.
    assert.ok(await exec("return document.querySelector('.exercise-card[data-id=bd] .progress-count').textContent.includes('1 Gewichtsrekord')"));
    // A fixed-date history fixture verifies past weeks and stale manual metadata.
    await exec("const l=(id,date,exerciseId,kg,reps=10,extra={})=>({id,type:'fitness',date,exerciseId,title:exerciseId,sets:[{kg,reps}],volume:0,...extra});const logs=[l('baseline','2026-12-03','bd',15),l('real','2026-12-08','bd',17.5),l('same','2026-12-10','bd',17.5,10,{confirmedIncrease:{from:17.5,to:20,source:'manual'}}),l('row1','2026-12-03','row',40),l('row2','2026-12-09','row',45),l('row-future','2026-12-20','row',60)];localStorage.setItem('flos-fitness:v4',JSON.stringify({logs,progression:{bd:{markers:2,referenceWeight:20,increases:99,confirmedIncreases:99}},draft:{bd:[{kg:17.5,reps:10}]},tricepsMachineMigration20261203:true,workoutBackfill20261210:true}));");
    // The test changes the calendar date: mark the daily motivation as already
    // seen on that fixture date, just as on the initial real-date fixture.
    await exec("localStorage.setItem('flos-fitness-motivation-seen-v13','2026-12-11')");
    await api('POST',base+'/goog/cdp/execute',{cmd:'Page.addScriptToEvaluateOnNewDocument',params:{source:"{const OriginalDate=Date;const fixed=new OriginalDate('2026-12-11T12:00:00Z').getTime();class TestDate extends OriginalDate{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}}window.Date=TestDate;}"}});
    await page();
    await waitFor(()=>exec("return !!document.querySelector('.exercise-card')&&!document.body.classList.contains('auth-locked')"),'Historical record fixture did not initialize');
    assert.equal(await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).progression.bd.increases"),1);
    assert.equal(await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).progression.bd.confirmedIncreases"),99);
    await click('.mode-card[data-mode=history]');
    assert.equal(await exec("return document.querySelector('#historyWeekIncreases').textContent"),'2');
    assert.ok(await exec("return document.querySelector('#logList').textContent.includes('15 kg → 17,5 kg · Gewichtsrekord')"));
    assert.ok(await exec("return !document.querySelector('#logList').textContent.includes('17,5 kg → 20 kg')"));
    await click('#historyWeekPrevious');
    assert.equal(await exec("return document.querySelector('#historyWeekIncreases').textContent"),'0');
    await click('#historyWeekNext');
    assert.equal(await exec("return document.querySelector('#historyWeekIncreases').textContent"),'2');
    // Separate actual storage recovery fixture. No user training data is used.
    await exec("const l=(id,date,exerciseId,kg,reps)=>({id,type:'fitness',date,exerciseId,title:exerciseId,sets:[{kg,reps}],volume:0});const logs=[l('existing','2026-12-10','side',36,10),l('prior-side','2026-12-03','shoulder',23,12),l('prior-bd','2026-12-03','bd',15.25,10),l('prior-abs','2026-12-03','abs',0,14),l('prior-machine','2026-12-03','triceps-machine',27,12),l('prior-legs','2026-12-03','legpress',107,12)];localStorage.setItem('flos-fitness:v4',JSON.stringify({logs,progression:{},draft:{bd:[{kg:16.25,reps:8}]},tricepsMachineMigration20261203:true}));");
    // Date is already fixed by the preceding historical fixture.
    await page();
    await waitFor(()=>exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).workoutBackfill20261210===true"),'Recovery was not persisted');
    const recovered=await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4'))");
    const target=recovered.logs.filter(l=>l.date==='2026-12-10');
    assert.deepEqual(target.map(l=>l.exerciseId).sort(),['bd','side','triceps-machine']);
    assert.equal(target.find(l=>l.exerciseId==='bd').sets[0].kg,15.25);
    assert.equal(target.find(l=>l.exerciseId==='bd').volume,505);
    assert.equal(target.find(l=>l.exerciseId==='side').sets[0].kg,36);
    assert.equal(recovered.draft.bd[0].kg,16.25);
    assert.ok(target.find(l=>l.exerciseId==='triceps-machine').note.includes('03.12.2026'));
    await page();
    await waitFor(()=>exec("return !!document.querySelector('.exercise-card')&&!document.body.classList.contains('auth-locked')"),'Reload after recovery failed');
    assert.equal(await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).logs.filter(l=>l.date==='2026-12-10').length"),3,'Recovery duplicated logs');
    await click('.mode-card[data-mode=history]');
    assert.ok(await exec("return document.querySelector('#logList').textContent.includes('Satzwerte nachgetragen')"));
    assert.ok(await exec("return document.querySelector('#logList').textContent.includes('Nachgetragen: Satzwerte aus der gespeicherten Einheit vom 03.12.2026')"));
    // Recover the latest leg-day draft only after explicit confirmation.
    await exec("const l=(id,date,exerciseId,kg,reps)=>({id,type:'fitness',date,exerciseId,title:exerciseId,sets:[{kg,reps}],volume:kg*reps});const logs=[l('prior-leg','2026-12-03','legpress',100,12),l('already','2026-12-10','legcurl',52,12)];const draft=Object.fromEntries(['legpress','legcurl','legextension','calves','abductors','adductors'].map(id=>[id,[{kg:107,reps:12},{kg:114,reps:0}]]));localStorage.setItem('flos-fitness:v4',JSON.stringify({logs,progression:{},draft,workoutTiming:{'2026-12-10:legs':{start:Date.parse('2026-12-10T12:00:00Z')}},tricepsMachineMigration20261203:true,workoutBackfill20261210:true}));");
    await page();
    await waitFor(()=>exec("return !!document.querySelector('.exercise-card')&&!document.body.classList.contains('auth-locked')"),'Leg draft fixture did not initialize');
    await click('.mode-card[data-mode=history]');
    await click('#legRecoveryOpen');
    assert.equal(await exec("return document.querySelector('#legRecoveryDate').value"),'2026-12-10');
    assert.equal(await exec("return document.querySelector('#legRecoverySave').textContent"),'5 Übungen nachtragen');
    await click('#legRecoveryCancel');
    assert.equal(await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).logs.length"),2);
    await click('#legRecoveryOpen');
    await click('#legRecoverySave');
    await waitFor(()=>exec("return JSON.parse(localStorage.getItem('flos-fitness:v4')).logs.filter(l=>l.date==='2026-12-10').length===6"),'Leg draft was not saved');
    assert.ok(await exec("return document.querySelector('.ux-toast')?.textContent.includes('5 Übungen')"));
    const legs=await exec("return JSON.parse(localStorage.getItem('flos-fitness:v4'))");
    assert.equal(legs.logs.filter(l=>l.date==='2026-12-10').length,6);
    assert.deepEqual(legs.logs.find(l=>l.id==='already').sets,[{kg:52,reps:12}]);
    assert.deepEqual(legs.logs.find(l=>l.date==='2026-12-10'&&l.exerciseId==='legpress').sets,[{kg:107,reps:12}]);
    assert.equal(legs.progression.legpress.increases,1);
    await click('#legRecoveryOpen');
    assert.equal(await exec("return document.querySelector('#legRecoverySave').disabled"),true);
    await click('#legRecoveryCancel');
    const logs=await api('POST',base+'/log',{type:'browser'});
    const errors=logs.filter(l=>l.level==='SEVERE'&&!/favicon.ico|Failed to load resource.*404/.test(l.message));
    assert.deepEqual(errors,[],'Browser console errors');
    console.log('PASS mobile Chromium '+width+'px: login, coach, records, year heatmap, date geometry, history navigation, muscle balance, endurance, decimal validation, workout report, actual logged weight records, one-time historical recovery and raw data retention');
  }finally{await api('DELETE',base).catch(()=>{});}
}
(async()=>{
  await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));
  try{
    await waitFor(async()=>{if(driverError)throw driverError;const result=await api('GET','/status');return result.ready;},'ChromeDriver unavailable');
    for(const width of [320,393,430])await testWidth(width);
  }finally{server.close();driver.kill();}
})().catch(err=>{console.error(err);process.exitCode=1;});
