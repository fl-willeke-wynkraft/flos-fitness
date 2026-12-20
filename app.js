(() => {
  const STORE_KEY = "flos-fitness:v4";
  const today = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const quotes = [
    "Comfort never made history.",
    "Get up bro, it's time to show them your prime.",
    "Never give up brother, life's tough but God is with us.",
    "Ein Satz mehr als gestern.",
    "Heute wird geliefert."
  ];
  const imageGradients = [
    "linear-gradient(145deg, rgba(3,7,18,.15), rgba(3,7,18,.55)), radial-gradient(circle at 50% 15%, #7dd3fc, #1f2937 52%, #050505)",
    "linear-gradient(145deg, rgba(0,0,0,.1), rgba(0,0,0,.7)), radial-gradient(circle at 35% 45%, #facc15, #14532d 35%, #020617 70%)",
    "linear-gradient(145deg, rgba(0,0,0,.1), rgba(0,0,0,.7)), radial-gradient(circle at 55% 55%, #fde68a, #334155 40%, #0f172a 72%)",
    "linear-gradient(145deg, rgba(0,0,0,.1), rgba(0,0,0,.75)), radial-gradient(circle at 60% 35%, #f97316, #7f1d1d 42%, #050505 75%)"
  ];
  const plan = [
    { id: "bd", name: "Bankdrücken", fullName: "Brustdrücken / Bankdrücken", icon: "🏋️", target: "20 kg extra", note: "hoch?", sets: [{ kg: 15, reps: 13 }, { kg: 15, reps: 7 }, { kg: 10, reps: 10 }] },
    { id: "butterfly", name: "Butterfly", fullName: "Butterfly Maschine", icon: "🦋", target: "107 kg", note: "hoch?", sets: [{ kg: 66, reps: 11 }, { kg: 66, reps: 9 }, { kg: 59, reps: 10 }] },
    { id: "shoulder", name: "Schulterdrücken", fullName: "Schulterdrücken Maschine", icon: "💪", target: "50 kg", note: "hoch?!!", sets: [{ kg: 18, reps: 16 }, { kg: 23, reps: 12 }, { kg: 23, reps: 11 }] },
    { id: "side", name: "Seitheben", fullName: "Seitheben", icon: "🪽", target: "32 kg", note: "", sets: [{ kg: 0, reps: 14 }, { kg: 36, reps: 12 }, { kg: 41, reps: 11 }] },
    { id: "lat", name: "Latzug", fullName: "Latzug", icon: "🔽", target: "66 kg", note: "hoch?", sets: [{ kg: 39, reps: 15 }, { kg: 45, reps: 13 }, { kg: 45, reps: 11 }] },
    { id: "reverse", name: "Reverse Butterfly", fullName: "Reverse Butterfly", icon: "🧲", target: "45 kg", note: "", sets: [{ kg: 0, reps: 0 }, { kg: 0, reps: 0 }, { kg: 0, reps: 0 }] },
    { id: "row", name: "Rudern", fullName: "Rudern Maschine", icon: "🚣", target: "73 kg", note: "hoch?", sets: [{ kg: 39, reps: 14 }, { kg: 39, reps: 15 }, { kg: 43, reps: 13 }] },
    { id: "biceps", name: "Bizeps + Stange", fullName: "Bizeps + Stange", icon: "💪", target: "20 kg + Stange", note: "hoch?", coaching: "Runter mit den Armen du Sau!", sets: [{ kg: 10, reps: 10 }, { kg: 10, reps: 12 }, { kg: 10, reps: 5 }] },
    { id: "cablecurl", name: "Kabelzug-Bizeps", fullName: "Kabelzug-Bizeps", icon: "🪢", target: "14 kg", note: "hoch?", sets: [{ kg: 14, reps: 12 }, { kg: 14, reps: 11 }, { kg: 14, reps: 10 }] },
    { id: "triceps", name: "Trizeps (Kabelzug)", fullName: "Trizepsdrücken am Kabelzug", icon: "🔱", target: "45 kg", note: "hoch?", sets: [{ kg: 32, reps: 12 }, { kg: 32, reps: 9 }, { kg: 27, reps: 10 }] },
    { id: "triceps-machine", name: "Trizepsmaschine", fullName: "Trizepsmaschine", icon: "TM", target: "27 kg", note: "", sets: [{ kg: 27, reps: 0 }, { kg: 27, reps: 0 }, { kg: 27, reps: 0 }] },
    { id: "abs", name: "Bauch", fullName: "Hanging Sit-Ups", icon: "🔥", target: "Körpergewicht", note: "", sets: [{ kg: 0, reps: 14 }, { kg: 0, reps: 16 }, { kg: 0, reps: 0 }] },
    { id: "legpress", name: "Beinpresse", fullName: "Beinpresse", icon: "LP", target: "100 kg", note: "hoch?", sets: [{ kg: 107, reps: 12 }, { kg: 107, reps: 12 }, { kg: 107, reps: 16 }] },
    { id: "legcurl", name: "Beinbeuger", fullName: "Beinbeuger Maschine", icon: "BC", target: "50 kg", note: "hoch?", sets: [{ kg: 52, reps: 12 }, { kg: 52, reps: 16 }, { kg: 59, reps: 12 }] },
    { id: "legextension", name: "Beinstrecker", fullName: "Beinstrecker Maschine", icon: "BE", target: "66 kg", note: "hoch?", sets: [{ kg: 66, reps: 12 }, { kg: 66, reps: 13 }, { kg: 0, reps: 0 }] },
    { id: "calves", name: "Wadenpresse", fullName: "Wadenpresse", icon: "WP", target: "52 kg", note: "hoch?", sets: [{ kg: 66, reps: 12 }, { kg: 73, reps: 14 }, { kg: 73, reps: 10 }] },
    { id: "abductors", name: "Abduktor", fullName: "Abduktoren Maschine", icon: "ABD", target: "52 kg", note: "hoch?!!", sets: [{ kg: 52, reps: 15 }, { kg: 59, reps: 12 }, { kg: 59, reps: 13 }] },
    { id: "adductors", name: "Adduktor", fullName: "Adduktoren Maschine", icon: "ADD", target: "66 kg", note: "hoch?", sets: [{ kg: 52, reps: 15 }, { kg: 59, reps: 12 }, { kg: 52, reps: 6 }] }
  ];
  const LEG_EXERCISE_IDS = new Set(["legpress", "legcurl", "legextension", "calves", "abductors", "adductors"]);
  const seedLogs = [
    { id: cryptoId(), type: "run", date: today(), title: "Laufen Zone 2", distance: 4, minutes: 34, note: "Aus deinem bisherigen Plan übernommen." },
    { id: cryptoId(), type: "run", date: today(), title: "Laufen Zone 2", distance: 4.1, minutes: 26, note: "Aus deinem bisherigen Plan übernommen." },
    { id: cryptoId(), type: "bike", date: today(), title: "Fahrrad Gym", speed: 32.3, note: "Referenz-Speed aus deinem Plan." }
  ];
  function correctTricepsClassification(data) {
    return FlosFitnessUtils.migrateTricepsMachine20261203(data,plan.find(e=>e.id==="triceps").sets);
  }
  const state = loadState();
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const els = { installButton: $("#installButton"), modeCards: $$(".mode-card"), views: { fitness: $("#fitnessView"), run: $("#runView"), bike: $("#bikeView"), history: $("#historyView") }, exerciseCards: $("#exerciseCards"), finishWorkout: $("#finishWorkout"), trainingCount: $("#trainingCount"), strengthGain: $("#strengthGain"), readyToIncrease: $("#readyToIncrease"), globalTimer: $("#globalTimer"), globalTimerButton: $("#globalTimerButton"), runForm: $("#runForm"), bikeForm: $("#bikeForm"), insights: $("#insights"), logList: $("#logList"), exportJson: $("#exportJson"), importJson: $("#importJson"), resetData: $("#resetData"), exerciseTemplate: $("#exerciseTemplate"), motivationModal: $("#motivationModal"), motivationImage: $("#motivationImage"), motivationQuote: $("#motivationQuote"), startTraining: $("#startTraining"), dailyBoostImage: $("#dailyBoostImage"), dailyBoostText: $("#dailyBoostText") };
  const historyView = FlosFitnessHistory.mount(()=>state,plan,today,[...LEG_EXERCISE_IDS]);
  init();
  function init() {
    $("#runDate").value = today();
    $("#bikeDate").value = today();
    bindEvents();
    bindDateFields();
    bindWorkoutReport();
    bindLegRecovery();
    render();
    registerServiceWorker();
  }
  function syncDateFields() {
    for(const prefix of ["run","bike"]){
      const input=$("#"+prefix+"Date");
      const display=$("#"+prefix+"DateDisplay");
      if(input&&display)display.textContent=FlosFitnessUtils.formatDateField(input.value);
    }
  }
  function bindDateFields() {
    for(const prefix of ["run","bike"]){
      const input=$("#"+prefix+"Date");
      input.addEventListener("input",syncDateFields);
      input.addEventListener("change",syncDateFields);
      $("#"+prefix+"Form").addEventListener("reset",()=>requestAnimationFrame(syncDateFields));
    }
    window.addEventListener("pageshow",syncDateFields);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncDateFields();});
    syncDateFields();
  }
  function loadState() { try { const raw = localStorage.getItem(STORE_KEY); if (raw) { const stored = JSON.parse(raw); if (stored && Array.isArray(stored.logs) && stored.progression && typeof stored.progression === 'object' && stored.draft && typeof stored.draft === 'object') { const correction=correctTricepsClassification(stored); const recovery=FlosFitnessUtils.backfillWorkout20261210(stored,plan,[...LEG_EXERCISE_IDS],today()); let increasesUpdated=false; for (const exercise of plan) { if (!Array.isArray(stored.draft[exercise.id]) || (LEG_EXERCISE_IDS.has(exercise.id) && stored.draft[exercise.id].every(set => Number(set?.kg) === 0) && !stored.logs.some(log => log.type === "fitness" && log.exerciseId === exercise.id))) stored.draft[exercise.id] = exercise.sets.map(set => ({ ...set })); if (!stored.progression[exercise.id]) stored.progression[exercise.id] = { markers: countExclamationMarks(exercise.note), confirmedIncreases: 0, referenceWeight: getPlanReferenceWeight(exercise), baseVolume: getPlannedVolume(exercise), bestVolume: getPlannedVolume(exercise) }; const actualCount=FlosFitnessUtils.countActualIncreases(stored.logs,exercise.id,today()); if(stored.progression[exercise.id].increases!==actualCount){stored.progression[exercise.id].increases=actualCount;increasesUpdated=true;} if (!Number.isFinite(Number(stored.progression[exercise.id].confirmedIncreases))) stored.progression[exercise.id].confirmedIncreases = Number(stored.progression[exercise.id].increases) || 0; if (!Number.isFinite(Number(stored.progression[exercise.id].referenceWeight)) || Number(stored.progression[exercise.id].referenceWeight) <= 0) { const historicWeight = getLatestWorkingWeight(stored.logs, exercise.id); const plannedWeight = getPlanReferenceWeight(exercise); if (historicWeight > 0) stored.progression[exercise.id].referenceWeight = historicWeight; else if (plannedWeight > 0) stored.progression[exercise.id].referenceWeight = plannedWeight; } } const volumeUpdated=FlosFitnessUtils.recalculateVolumeFields(stored,plan); const labelsUpdated=FlosFitnessUtils.normalizeExerciseLabels(stored); if(correction.changed||volumeUpdated||labelsUpdated||recovery.changed||increasesUpdated){try{localStorage.setItem(STORE_KEY,JSON.stringify(stored));}catch(error){console.warn("Abgeleitete Trainingsdaten konnten noch nicht dauerhaft gespeichert werden",error);}} return stored; } } } catch (error) { console.warn("State konnte nicht geladen werden", error); } return { logs: seedLogs, tricepsMachineMigration20261203:true, progression: Object.fromEntries(plan.map((exercise) => [exercise.id, { markers: countExclamationMarks(exercise.note), increases: 0, confirmedIncreases: 0, referenceWeight: getPlanReferenceWeight(exercise), baseVolume: getPlannedVolume(exercise), bestVolume: getPlannedVolume(exercise) }])), draft: Object.fromEntries(plan.map((exercise) => [exercise.id, exercise.sets.map((set) => ({ ...set }))])) }; }
  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (error) { console.error('Speichern fehlgeschlagen', error); showMessage('Speichern fehlgeschlagen. Bitte Speicherplatz prüfen und Backup exportieren.'); } }
  function bindEvents() { els.modeCards.forEach((card) => card.addEventListener("click", () => switchMode(card.dataset.mode))); els.finishWorkout.addEventListener("click", finishWorkout); els.runForm.addEventListener("submit", saveRun); els.bikeForm.addEventListener("submit", saveBike); els.exportJson.addEventListener("click", exportJson); els.importJson.addEventListener("change", importJson); els.resetData.addEventListener("click", resetData);
    let deferredInstallPrompt = null; window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); deferredInstallPrompt = event; els.installButton.hidden = false; }); els.installButton.addEventListener("click", async () => { if (!deferredInstallPrompt) return; deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt = null; els.installButton.hidden = true; }); }
  function switchMode(mode) {
    if (!els.views[mode]) return;
    const changed = document.body.dataset.mode !== mode;
    document.body.dataset.mode = mode;
    els.modeCards.forEach(card => {
      const active = card.dataset.mode === mode;
      card.classList.toggle("active", active);
      card.setAttribute("aria-pressed", String(active));
    });
    Object.entries(els.views).forEach(([key,view]) => view.classList.toggle("active-view", key === mode));
    if (changed) { document.activeElement?.blur?.(); window.scrollTo({top:0,behavior:"auto"}); }
    if(mode==="history"){renderDashboard();renderInsights();renderLogs();}
  }
  function render() { renderExercises(); renderDashboard(); renderInsights(); renderLogs(); }
  function setChecks(id) {
    if (!state.setChecks || state.setChecks.date !== today()) state.setChecks = { date: today(), items: {} };
    if (!state.setChecks.items || typeof state.setChecks.items !== "object") state.setChecks.items = {};
    if (!Array.isArray(state.setChecks.items[id])) state.setChecks.items[id] = [];
    return state.setChecks.items[id];
  }

  function renderCoach(card,exercise,progression) {
    const advice=FlosFitnessUtils.exerciseRecommendation(state.logs,exercise.id,today(),progression);
    const panel=document.createElement('aside');panel.className='coach-panel';
    panel.dataset.kind=advice.kind;
    const label=document.createElement('span');label.className='coach-kicker';label.textContent='NÄCHSTE EINHEIT';
    const title=document.createElement('strong');title.className='coach-target';
    const detail=document.createElement('p');detail.className='coach-description';
    if(advice.kind==='new'){
      title.textContent='Erst eine Basis aufbauen';
      detail.textContent='Erfasse deine erste Einheit. Danach erhältst du einen Vorschlag aus deinen eigenen Satzwerten.';
    }else if(advice.kind==='reps'){
      title.textContent=advice.minReps+'–'+advice.maxReps+' Wdh. pro Satz';
      detail.textContent='Orientierung an deinen letzten Trainingstagen. Technik und kontrollierte Wiederholungen zuerst.';
    }else{
      title.textContent=formatKg(advice.weight)+' kg · '+advice.minReps+'–'+advice.maxReps+' Wdh.';
      if(advice.kind==='increase'){
        detail.textContent='Drei vergleichbare Trainingstage mit mindestens zwei Sätzen à 12 Wdh. oder mehr. Nur erhöhen, wenn die nächste kleine Gewichtsstufe verfügbar ist und die Technik stimmt; sonst bisheriges Gewicht halten.';
      }else if(advice.sessions<3){
        detail.textContent='Noch '+(3-advice.sessions)+' vergleichbare '+(3-advice.sessions===1?'Einheit':'Einheiten')+' für einen belastbareren Steigerungsvorschlag. Gewicht zunächst halten.';
      }else{
        detail.textContent='Gewicht zunächst halten und Wiederholungen kontrolliert steigern. Für einen Erhöhungsvorschlag müssen drei vergleichbare Tage stabil sein.';
      }
      if(advice.readyMarker&&advice.kind==='hold')detail.textContent+=' Deine Hoch-Marker bleiben unabhängig davon erhalten.';
    }
    const count=document.createElement('span');count.className='coach-basis';count.textContent=advice.sessions+' / 3 Trainingstage als Basis · unverbindlich';
    panel.append(label,title,detail,count);
    card.querySelector('.progression-box').before(panel);
  }
  function progressionCountText(id,progression){
    const markers=(Number(progression.markers)||0)+"/3";
    if(id==='abs')return markers;
    const count=FlosFitnessUtils.countActualIncreases(state.logs,id,today());
    return markers+" · "+count+" "+(count===1?"Gewichtsrekord":"Gewichtsrekorde");
  }
  function refreshCoach(id){
    const card=document.querySelector('.exercise-card[data-id="'+id+'"]');
    const exercise=plan.find(item=>item.id===id);
    if(!card||!exercise)return;
    card.querySelector('.coach-panel')?.remove();
    const progression=getProgression(id);
    renderCoach(card,exercise,progression);
    const count=card.querySelector('.progress-count');
    if(count)count.textContent=progressionCountText(id,progression);
  }

  function renderExercises() {
    els.exerciseCards.textContent = "";
    const workout = localStorage.getItem("flos-fitness-workout-v1") === "legs" ? "legs" : "upper";
    const groups = FlosFitnessUtils.groupWorkoutExercises(plan, ["legpress","abductors","adductors","legcurl","legextension","calves"]);
    groups.forEach(exercises => {
      const group = document.createElement("section");
      group.className = "exercise-group" + (exercises.length > 1 ? " has-alternative" : "");
      group.dataset.workout = LEG_EXERCISE_IDS.has(exercises[0].id) ? "legs" : "upper";
      group.hidden = group.dataset.workout !== workout;
      exercises.forEach(exercise => {
      const card = els.exerciseTemplate.content.firstElementChild.cloneNode(true);
      const progression = getProgression(exercise.id);
      card.dataset.id = exercise.id;
      card.dataset.workout = LEG_EXERCISE_IDS.has(exercise.id) ? "legs" : "upper";
      card.hidden = card.dataset.workout !== workout;
      card.querySelector(".exercise-image").textContent = exercise.icon;
      card.querySelector(".exercise-name").textContent = ({bd:"Bankdrücken",lat:"Latzug"})[exercise.id] || exercise.name;
      card.querySelector(".exercise-meta").textContent = exercise.fullName === exercise.name ? "Referenz: " + exercise.target : exercise.fullName + " · " + exercise.target;
      const ready = progression.markers >= 3;
      const refWeight = Number(progression.referenceWeight) || getLatestWorkingWeight(state.logs, exercise.id);
      const progress = card.querySelector(".progression-box");
      const summary = document.createElement("div");
      summary.className = "progress-summary";
      const heading = document.createElement("strong");
      heading.textContent = ready ? "Bereit zum Erhöhen" : "Progression";
      const markers = document.createElement("span");
      markers.className="progress-count";
      markers.textContent = progressionCountText(exercise.id,progression);
      const weight = document.createElement("span");
      weight.textContent = refWeight > 0 ? "Arbeitsgewicht: " + formatKg(refWeight) + " kg" : "";
      const action = document.createElement("button");
      action.type = "button";
      action.className = "increase-button soft-button";
      action.textContent = "Gewicht erhöht";
      action.addEventListener("click", () => manualIncrease(exercise.id));
      const markerTrack = document.createElement("div");
      markerTrack.className = "marker-track";
      markerTrack.setAttribute("aria-hidden", "true");
      for (let i=0; i<3; i++) {
        const part = document.createElement("i");
        part.classList.toggle("filled", i < Number(progression.markers || 0));
        markerTrack.append(part);
      }
      summary.append(heading, markerTrack, markers);
      if (refWeight > 0) summary.append(weight);
      if (exercise.coaching) { const note=document.createElement("span"); note.className="coaching-note"; note.textContent=exercise.coaching; summary.append(note); }
      progress.append(summary, action);
      progress.classList.toggle("ready", ready);
      renderCoach(card,exercise,progression);
      const sets = card.querySelector(".sets");
      const last = state.logs.filter(log => log.type === "fitness" && log.exerciseId === exercise.id && log.date < today() && Array.isArray(log.sets)).sort((a,b) => String(b.date).localeCompare(String(a.date)))[0];
      const draftSets = Array.isArray(state.draft[exercise.id]) ? state.draft[exercise.id] : exercise.sets;
      if (!Array.isArray(state.draft[exercise.id])) state.draft[exercise.id] = draftSets.map(s => ({...s}));
      const tableHead=document.createElement("div");
      tableHead.className="set-table-head";
      ["Satz",last ? "Zuletzt" : "Referenz","kg","Wdh.","✓"].forEach(t => { const span=document.createElement("span"); span.textContent=t; tableHead.append(span); });
      sets.append(tableHead);
      const checks = setChecks(exercise.id);
      card.dataset.setCount=String(draftSets.length);
      draftSets.forEach((set,index) => {
        const row=document.createElement("div"); row.className="set-row";
        const number=document.createElement("span"); number.className="set-number"; number.textContent=String(index+1);
        const previous=document.createElement("span"); previous.className="previous-set";
        const p=last ? last.sets[index] : exercise.sets[index];
        previous.textContent=p && Number(p.reps)>0 ? formatKg(Number(p.kg)||0)+" × "+Number(p.reps) : "–";
        const kgInput=document.createElement("input"); kgInput.type="text"; kgInput.inputMode="decimal"; kgInput.autocomplete="off"; kgInput.dataset.trainingInput="kg"; kgInput.value=Number(set.kg)>0?formatKg(set.kg):""; kgInput.placeholder="0"; kgInput.setAttribute("aria-label","Gewicht Satz "+(index+1));
        const repsInput=document.createElement("input"); repsInput.type="text"; repsInput.inputMode="numeric"; repsInput.autocomplete="off"; repsInput.dataset.trainingInput="reps"; repsInput.value=Number(set.reps)>0?String(Number(set.reps)):""; repsInput.placeholder="–"; repsInput.setAttribute("aria-label","Wiederholungen Satz "+(index+1));
        kgInput.addEventListener("focus",()=>{try{kgInput.select();}catch(_){}});
        repsInput.addEventListener("focus",()=>{try{repsInput.select();}catch(_){}});
        kgInput.addEventListener("input",()=>syncTrainingInput(kgInput,exercise.id,index,"kg"));
        repsInput.addEventListener("input",()=>syncTrainingInput(repsInput,exercise.id,index,"reps"));
        const check=document.createElement("button"); check.type="button"; check.className="set-check"; check.textContent="✓";
        function syncCheck(){ const active=Boolean(checks[index]); row.classList.toggle("set-complete",active); check.setAttribute("aria-pressed",String(active)); check.setAttribute("aria-label","Satz "+(index+1)+(active?" abwählen":" abschließen und Pause starten")); }
        check.addEventListener("click",()=>{
          if (!checks[index] && (!(FlosFitnessUtils.parseTrainingInput(repsInput.value,"reps")>0) || !repsInput.checkValidity() || !kgInput.checkValidity())) { showMessage("Bitte gültige Satzwerte eintragen."); return; }
          checks[index]=!checks[index]; syncCheck(); saveState();
          document.dispatchEvent(new CustomEvent("fitness:sets-change",{detail:{id:exercise.id}}));
          if(checks[index]) document.dispatchEvent(new CustomEvent("fitness:rest-start"));
        });
        row.append(number,previous,kgInput,repsInput,check);
        sets.append(row);
        syncCheck();
      });
      const setTools=document.createElement("div");setTools.className="set-tools";
      const hint=document.createElement("p");hint.className="set-hint";hint.textContent="✓ startet die Pause. Speichern übernimmt eingetragene Sätze.";
      const addSet=document.createElement("button");addSet.type="button";addSet.className="text-button add-set";addSet.textContent="+ Satz";
      addSet.disabled=draftSets.length>=20;
      addSet.addEventListener("click",()=>{if(draftSets.length>=20)return;draftSets.push({kg:Number(draftSets.at(-1)?.kg)||0,reps:0});checks[draftSets.length-1]=false;saveState();renderExercises();});
      const removeSet=document.createElement("button");removeSet.type="button";removeSet.className="text-button remove-set";removeSet.textContent="− Satz";
      removeSet.disabled=draftSets.length<=1;
      removeSet.addEventListener("click",()=>{
        if(draftSets.length<=1)return;
        if((Number(draftSets.at(-1)?.reps)>0||checks[draftSets.length-1])&&!confirm("Letzten Satz aus dem Entwurf entfernen? Gespeicherte Einträge bleiben unverändert."))return;
        draftSets.pop();checks.splice(draftSets.length);saveState();renderExercises();
      });
      const controls=document.createElement("div");controls.className="set-tool-buttons";controls.append(removeSet,addSet);
      setTools.append(hint,controls);sets.append(setTools);
      card.querySelector(".hoch-button").addEventListener("click",()=>markHoch(exercise.id));
      card.querySelector(".done-button").addEventListener("click",()=>logExercise(exercise.id));
      group.append(card);
      });
      els.exerciseCards.append(group);
    });
  }
  function syncTrainingInput(input,id,index,key) {
    const value=FlosFitnessUtils.parseTrainingInput(input.value,key);
    input.setCustomValidity(value===null?(key==="reps"?"Nur ganze, nichtnegative Wiederholungszahlen.":"Gültiges Gewicht mit Komma oder Punkt eingeben."):"");
    input.setAttribute("aria-invalid",String(value===null));
    if(value===null)return;
    if(!state.draft[id])state.draft[id]=[];
    if(!state.draft[id][index])state.draft[id][index]={kg:0,reps:0};
    state.draft[id][index][key]=value;saveState();
  }
  function markHoch(id) { const progression = getProgression(id); progression.markers = Math.min(3, (progression.markers || 0) + 1); showMessage(progression.markers >= 3 ? "Bereit für eine Gewichtssteigerung. Erhöhe das Gewicht beim nächsten Training." : `Hoch-Marker gespeichert: ${progression.markers}/3.`); saveState(); render(); }
  function logExercise(id) {
    const exercise = plan.find((entry) => entry.id === id);
    for(const input of document.querySelectorAll('.exercise-card[data-id="'+id+'"] [data-training-input]')){
      if(!input.checkValidity()||FlosFitnessUtils.parseTrainingInput(input.value,input.dataset.trainingInput)===null){
        input.focus();input.reportValidity();showMessage("Bitte gültige Gewichte und ganze Wiederholungszahlen eingeben.");return;
      }
    }
    const sets = (state.draft[id] || exercise.sets).map((set) => ({ kg: Number(set.kg) || 0, reps: Number(set.reps) || 0 }));
    if (!sets.some(set => set.reps > 0) || sets.some(set => !Number.isFinite(set.kg) || set.kg < 0 || !Number.isInteger(set.reps) || set.reps < 0)) { showMessage("Bitte gültige Satzwerte eintragen."); return; }
    const volume = FlosFitnessUtils.calculateTrainingVolume(id,sets);
    const progression = getProgression(id);
    const currentWeight = getWorkingWeight(sets);
    const previousWeight = getPreviousWorkingWeight(id);
    const baseline = Number(progression.referenceWeight) || previousWeight;

    if (!Number(progression.baseVolume) && volume > 0) progression.baseVolume = volume;
    progression.bestVolume = Math.max(progression.bestVolume || 0, volume);
    if (!Number(progression.referenceWeight) && previousWeight > 0) progression.referenceWeight = previousWeight;
    if (!Number(progression.referenceWeight) && previousWeight <= 0 && currentWeight > 0) progression.referenceWeight = currentWeight;

    const existing = state.logs.find(log => log.type === "fitness" && log.date === today() && log.exerciseId === id);
    if (existing) {
      Object.assign(existing, { title: exercise.name, sets, volume, markersAtLog: progression.markers });
    } else {
      state.logs.unshift({ id: cryptoId(), type: "fitness", date: today(), exerciseId: id, title: exercise.name, sets, volume, markersAtLog: progression.markers });
    }

    progression.increases = FlosFitnessUtils.countActualIncreases(state.logs,id,today());
    FlosFitnessUtils.recalculateVolumeFields(state,plan,id);
    saveState();

    const card = document.querySelector(`[data-id="${id}"]`);
    if (card) card.classList.add("done");
    refreshCoach(id);
    renderDashboard();
    renderInsights();
    renderLogs();
    document.dispatchEvent(new CustomEvent("fitness:exercise-saved",{detail:{id}}));
    showMessage("Übung gespeichert.");
    if (currentWeight > 0 && baseline > 0 && currentWeight > baseline + 0.001 && !wasIncreaseConfirmedToday(id, currentWeight)) {
      requestAnimationFrame(() => showIncreaseDialog(id, baseline, currentWeight, false));
    }
  }
  function workoutType() {return localStorage.getItem("flos-fitness-workout-v1")==="legs"?"legs":"upper";}
  function timingKey(workout=workoutType()){return today()+":"+workout;}
  function durationLabel(ms){
    if(ms===null)return "Nicht erfasst";
    const mins=Math.floor(ms/60000);
    return mins===0?"Unter 1 min":mins>=60?Math.floor(mins/60)+" h "+(mins%60)+" min":mins+" min";
  }
  function updateWorkoutTiming(){
    const node=$("#workoutTimingText");if(!node)return;
    const timing=state.workoutTiming?.[timingKey()],elapsed=FlosFitnessUtils.workoutDuration(timing,Date.now());
    node.textContent=!timing||elapsed===null?"Trainingszeit wird ab „Training starten“ erfasst.":(timing.end?"Abgeschlossen · ":"Training läuft · ")+durationLabel(elapsed);
  }
  function startWorkoutTiming(){
    const key=timingKey();
    if(!state.workoutTiming||typeof state.workoutTiming!=="object")state.workoutTiming={};
    if(!state.workoutTiming[key]){state.workoutTiming[key]={start:Date.now()};saveState();}
    updateWorkoutTiming();
  }
  function finishWorkout(){
    const workout=workoutType(),date=today(),label=workout==="legs"?"Leg Day":"Oberkörper";
    const timing=state.workoutTiming?.[timingKey(workout)];
    const summary=FlosFitnessUtils.workoutSummary(state.logs,plan,[...LEG_EXERCISE_IDS],workout,date,timing);
    if(!summary.exerciseCount){showMessage("Im "+label+" noch keine Übung gespeichert.");return;}
    if(timing&&!timing.end&&FlosFitnessUtils.workoutDuration(timing,Date.now())!==null){timing.end=Date.now();summary.durationMs=FlosFitnessUtils.workoutDuration(timing);saveState();}
    updateWorkoutTiming();
    const dialog=$("#workoutReport"),num=new Intl.NumberFormat("de-DE",{maximumFractionDigits:0});
    const set=(selector,text)=>{dialog.querySelector(selector).textContent=text;};
    set("#reportTitle",summary.completed===summary.planned?"Stark abgeliefert.":"Dein Training.");
    set("#reportWorkout",label.toUpperCase()+" · "+formatDate(date));
    set("#reportCompletion",summary.completed+" / "+summary.planned+" Übungen gespeichert");
    dialog.querySelector("#reportProgress").style.width=(summary.planned?100*summary.completed/summary.planned:0)+"%";
    set("#reportDuration",durationLabel(summary.durationMs));set("#reportSets",num.format(summary.sets));
    set("#reportVolume",num.format(summary.volume)+" kg");set("#reportRecords",num.format(summary.records.length));
    const delta=summary.volumeChange;
    if(delta!==null){
      set("#reportComparison",(delta>0?"+":delta<0?"−":"")+new Intl.NumberFormat("de-DE",{maximumFractionDigits:1}).format(Math.abs(delta))+" % Volumen zum letzten "+label+"-Training");
      set("#reportPrevious",formatDate(summary.previousDate)+" · "+num.format(summary.previousVolume)+" kg · gleiche Übungsauswahl");
    }else{
      set("#reportComparison",summary.previousDate?"Vorheriges "+label+"-Training":"Erster erfasster Trainingstag");
      set("#reportPrevious",summary.previousDate?formatDate(summary.previousDate)+" · "+num.format(summary.previousVolume)+" kg"+(summary.comparable?" · kein positives Vergleichsvolumen":" · andere Übungsauswahl, kein Prozentvergleich"):"Ein Vergleich erscheint, sobald eine passende frühere Einheit vorliegt.");
    }
    set("#reportTimingNote",summary.durationMs===null?"Ohne erfassten Startzeitpunkt keine geschätzte Dauer.":"Zeit von deinem Start bis zum Abschluss, inklusive Pausen.");
    const recordList=$("#reportRecordList");recordList.replaceChildren();
    for(const record of summary.records){
      const row=document.createElement("li"),name=plan.find(e=>e.id===record.exerciseId)?.name||"Übung";
      row.textContent=name+" · "+record.label+": "+(record.metric==="weight"?formatKg(record.value):num.format(record.value))+" "+record.unit;recordList.append(row);
    }
    $("#reportRecordSection").hidden=!summary.records.length;
    if(!dialog.open){dialog.showModal();document.body.classList.add("workout-report-open");}
  }
  function bindLegRecovery(){
    const dialog=$("#legRecoveryDialog"),date=$("#legRecoveryDate"),preview=$("#legRecoveryPreview"),submit=$("#legRecoverySave");
    function currentPreview(){
      return FlosFitnessUtils.legRecoveryPreview(state,plan,[...LEG_EXERCISE_IDS],date.value,today());
    }
    function refresh(){
      const result=currentPreview();
      preview.replaceChildren();
      function line(value){const p=document.createElement("p");p.textContent=value;preview.append(p);}
      if(result.error)line(result.error);
      else {
        for(const entry of result.entries)line(entry.title+": "+entry.sets.map(s=>formatKg(s.kg)+" kg × "+s.reps).join(" · "));
        if(result.preserved.length)line("Bereits gespeichert: "+result.preserved.join(", ")+".");
        if(result.missing.length)line("Keine gültigen Satzwerte: "+result.missing.join(", ")+".");
        if(!result.entries.length&&!result.missing.length)line("Alle Übungen sind bereits gespeichert.");
      }
      submit.disabled=Boolean(result.error||!result.entries.length);
      submit.textContent=result.entries.length?result.entries.length+" Übungen nachtragen":"Nachtragen";
    }
    $("#legRecoveryOpen").addEventListener("click",()=>{
      if(!localStorage.getItem(STORE_KEY)){showMessage("Auf diesem Gerät ist noch kein Trainingsentwurf gespeichert.");return;}
      date.max=today();
      date.value=FlosFitnessUtils.latestLegRecoveryDate(state,[...LEG_EXERCISE_IDS],today());
      refresh();dialog.showModal();
    });
    date.addEventListener("input",refresh);
    date.addEventListener("change",refresh);
    $("#legRecoveryCancel").addEventListener("click",()=>dialog.close());
    document.addEventListener("fitness:authchange",event=>{if(event.detail?.locked&&dialog.open)dialog.close();});
    $("#legRecoveryForm").addEventListener("submit",event=>{
      event.preventDefault();
      const result=currentPreview();
      if(result.error||!result.entries.length){refresh();return;}
      // Preserve current state if saving fails. Drafts and previous logs remain intact.
      try {
        const persisted=JSON.parse(localStorage.getItem(STORE_KEY)||"null");
        if(!persisted||JSON.stringify(persisted.logs)!==JSON.stringify(state.logs)||JSON.stringify(persisted.draft)!==JSON.stringify(state.draft)){
          showMessage("Trainingsdaten wurden geändert. Bitte App neu öffnen und erneut prüfen.");return;
        }
        const updated=JSON.parse(JSON.stringify(state));
        updated.logs.unshift(...result.entries.map(entry=>({...entry,id:cryptoId()})));
        for(const exercise of plan.filter(e=>LEG_EXERCISE_IDS.has(e.id))){
          const p=updated.progression[exercise.id]||(updated.progression[exercise.id]={markers:0});
          p.increases=FlosFitnessUtils.countActualIncreases(updated.logs,exercise.id,today());
          const volumes=updated.logs.filter(l=>l.type==="fitness"&&l.exerciseId===exercise.id&&!FlosFitnessUtils.historyIsReference(l)).map(l=>FlosFitnessUtils.historyVolume(l));
          if(!p.baseVolume&&volumes.length)p.baseVolume=volumes.at(-1);
          p.bestVolume=Math.max(Number(p.bestVolume)||0,...volumes);
        }
        localStorage.setItem(STORE_KEY,JSON.stringify(updated));
        Object.assign(state,updated);
      }catch(error){showMessage("Nachtragen fehlgeschlagen. Die bisherigen Einträge bleiben unverändert.");return;}
      dialog.close();render();document.dispatchEvent(new CustomEvent("fitness:exercise-saved"));
      showMessage(result.entries.length+" Übungen für den "+formatDate(date.value)+" nachgetragen.");
    });
  }
  function bindWorkoutReport(){
    const dialog=$("#workoutReport");
    $("#reportClose").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("close",()=>document.body.classList.remove("workout-report-open"));
    document.addEventListener("fitness:authchange",event=>{if(event.detail?.locked&&dialog.open)dialog.close();});
    document.addEventListener("fitness:workout-start",startWorkoutTiming);
    document.addEventListener("fitness:workout-ui-ready",updateWorkoutTiming);
    document.addEventListener("fitness:workout-changed",updateWorkoutTiming);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)updateWorkoutTiming();});
    window.setInterval(()=>{if(!document.hidden&&document.body.dataset.mode==="fitness")updateWorkoutTiming();},15000);
  }
  function saveRun(event) { event.preventDefault(); const parsed = FlosFitnessUtils.parseRun({ distance: $("#runDistance").value, minutes: $("#runMinutes").value, pulse: $("#runPulse").value }); if (parsed.error) { showMessage(parsed.error); return; } state.logs.unshift({ id: cryptoId(), type: "run", date: $("#runDate").value || today(), title: $("#runType").value.trim() || "Laufen", ...parsed, note: $("#runNote").value.trim() }); saveState(); event.target.reset(); $("#runDate").value = today(); syncDateFields(); $("#runType").value = "Zone 2"; render(); document.dispatchEvent(new CustomEvent("fitness:cardio-saved")); showMessage("Lauf gespeichert."); }
  function saveBike(event) { event.preventDefault(); const parsed = FlosFitnessUtils.parseBike({ distance: $("#bikeDistance").value, minutes: $("#bikeMinutes").value, speed: $("#bikeSpeed").value }); if (parsed.error) { showMessage(parsed.error); return; } state.logs.unshift({ id: cryptoId(), type: "bike", date: $("#bikeDate").value || today(), title: $("#bikeType").value.trim() || "Fahrrad", ...parsed, note: $("#bikeNote").value.trim() }); saveState(); event.target.reset(); $("#bikeDate").value = today(); syncDateFields(); $("#bikeType").value = "Gym-Bike"; render(); document.dispatchEvent(new CustomEvent("fitness:cardio-saved")); showMessage("Fahrt gespeichert."); }
  function renderDashboard() { historyView.renderOverview(); }
  function renderInsights() { historyView.renderInsights(); }
  function renderLogs() { historyView.renderLogs(); }
  function getWorkingWeight(sets) {
    if (!Array.isArray(sets)) return 0;
    const valid = sets
      .map((set) => ({ kg: Number(set?.kg) || 0, reps: Number(set?.reps) || 0 }))
      .filter((set) => set.kg > 0 && set.reps > 0);
    if (!valid.length) return 0;
    const workingSets = valid.filter((set) => set.reps >= 5);
    return Math.max(...(workingSets.length ? workingSets : valid).map((set) => set.kg));
  }

  function getLatestWorkingWeight(logs, exerciseId) {
    if (!Array.isArray(logs)) return 0;
    const relevant = logs
      .filter((log) => log?.type === "fitness" && log.exerciseId === exerciseId && Array.isArray(log.sets))
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    return relevant.length ? getWorkingWeight(relevant[0].sets) : 0;
  }

  function getPreviousWorkingWeight(id) {
    const previousLogs = state.logs
      .filter((log) => log?.type === "fitness" && log.exerciseId === id && log.date !== today() && Array.isArray(log.sets))
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    return previousLogs.length ? getWorkingWeight(previousLogs[0].sets) : 0;
  }

  function wasIncreaseConfirmedToday(id, weight) {
    const last = getProgression(id).lastIncrease;
    return Boolean(last && last.date === today() && Number(last.to) === Number(weight));
  }

  function confirmIncrease(id, fromWeight, toWeight, source = "auto") {
    const exercise = plan.find((entry) => entry.id === id);
    const progression = getProgression(id);
    const nextWeight = Number(toWeight);
    const previous = Number(fromWeight) || Number(progression.referenceWeight) || getPreviousWorkingWeight(id);

    if (!Number.isFinite(nextWeight) || nextWeight <= 0) {
      showMessage("Bitte ein gültiges neues Arbeitsgewicht eingeben.");
      return false;
    }
    if (previous > 0 && nextWeight <= previous) {
      showMessage(`Das neue Arbeitsgewicht muss über ${formatKg(previous)} kg liegen.`);
      return false;
    }

    if (!wasIncreaseConfirmedToday(id, nextWeight)) {
      progression.confirmedIncreases = Math.max(0, Number(progression.confirmedIncreases) || 0) + 1;
    }
    progression.referenceWeight = nextWeight;
    progression.markers = 0;
    progression.lastIncrease = { date: today(), from: previous || null, to: nextWeight, source };

    const log = state.logs.find((entry) => entry.type === "fitness" && entry.date === today() && entry.exerciseId === id);
    if (log) log.confirmedIncrease = { from: previous || null, to: nextWeight, source };

    saveState();
    render();
    showMessage(`${exercise?.name || "Übung"}: ${formatKg(nextWeight)} kg als neues Arbeitsgewicht übernommen. Hoch-Marker wieder 0/3.`);
    return true;
  }

  function manualIncrease(id) {
    const exercise = plan.find((entry) => entry.id === id);
    const progression = getProgression(id);
    const current = getWorkingWeight(state.draft[id] || exercise?.sets || []);
    const baseline = Number(progression.referenceWeight) || getPreviousWorkingWeight(id) || current;
    showIncreaseDialog(id, baseline, current > baseline ? current : baseline, true);
  }

  function showIncreaseDialog(id, fromWeight, suggestedWeight, manual) {
    const exercise = plan.find((entry) => entry.id === id);
    document.querySelector("#increaseDialog")?.remove();

    const overlay = document.createElement("div");
    overlay.id = "increaseDialog";
    overlay.className = "increase-dialog-overlay";
    overlay.innerHTML = `
      <section class="increase-dialog" role="dialog" aria-modal="true" aria-labelledby="increaseDialogTitle">
        <p class="eyebrow">${manual ? "Manuell" : "Steigerung erkannt"}</p>
        <h2 id="increaseDialogTitle">${escapeHtml(exercise?.name || "Übung")}</h2>
        <p class="increase-dialog-copy">${manual ? "Trag dein neues Arbeitsgewicht ein." : `${formatKg(fromWeight)} → ${formatKg(suggestedWeight)} kg erkannt. Als neue Referenz übernehmen?`}</p>
        <label>Neues Arbeitsgewicht
          <div class="increase-weight-input"><input id="increaseWeightInput" type="text" inputmode="decimal" autocomplete="off" value="${formatInputKg(suggestedWeight)}"><span>kg</span></div>
        </label>
        <div class="increase-dialog-actions">
          <button type="button" class="soft-button" id="increaseCancel">${manual ? "Abbrechen" : "Nur loggen"}</button>
          <button type="button" class="primary-button" id="increaseConfirm">Übernehmen</button>
        </div>
      </section>`;

    document.body.append(overlay);
    const input = overlay.querySelector("#increaseWeightInput");
    const close = () => overlay.remove();
    overlay.querySelector("#increaseCancel")?.addEventListener("click", close);
    overlay.addEventListener("click", (event) => { if (event.target === overlay) close(); });
    overlay.querySelector("#increaseConfirm")?.addEventListener("click", () => {
      const value = FlosFitnessUtils.parseTrainingInput(input?.value,"kg");
      if (value===null||value<=0) { showMessage("Bitte ein gültiges neues Arbeitsgewicht eingeben.");return; }
      if (confirmIncrease(id, fromWeight, value, manual ? "manual" : "auto")) close();
    });
    input?.focus();
    try { input?.select(); } catch (_) {}
  }

  function formatKg(value) {
    const number = Number(value);
    return Number.isFinite(number)?number.toLocaleString("de-DE",{useGrouping:false,maximumFractionDigits:12}):"–";
  }

  function formatInputKg(value) {
    const number = Number(value);
    return Number.isFinite(number) ? formatKg(number) : "";
  }

  function getProgression(id) { if (!plan.some(exercise=>exercise.id===id)) return {markers:0,increases:0,confirmedIncreases:0,baseVolume:0,bestVolume:0}; if (!Object.hasOwn(state.progression,id) || !state.progression[id]) state.progression[id] = { markers: 0, increases: 0, confirmedIncreases: 0, baseVolume: 0, bestVolume: 0 }; return state.progression[id]; }
  function getStrengthGain(id) { const p = getProgression(id); return p.baseVolume ? ((p.bestVolume - p.baseVolume) / p.baseVolume) * 100 : 0; }
  function getPlanReferenceWeight(exercise) {
    if (!exercise || (!LEG_EXERCISE_IDS.has(exercise.id) && exercise.id!=="triceps-machine")) return 0;
    const match = String(exercise.target || "").match(/([0-9]+(?:[.,][0-9]+)?)/);
    return match ? Number(match[1].replace(",", ".")) : 0;
  }
  function getPlannedVolume(exercise) { return FlosFitnessUtils.calculateTrainingVolume(exercise.id,exercise.sets); }
  function countExclamationMarks(value = "") { return (value.match(/!/g) || []).length; }
  function formatDate(value) { const date = new Date(String(value) + 'T12:00:00'); return Number.isNaN(date.getTime()) ? 'Datum unbekannt' : new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(date); }
  function formatPace(value) { return FlosFitnessUtils.formatPace(value); }
  function labelForType(type) { return type === "fitness" ? "Fitness" : type === "run" ? "Laufen" : "Fahrrad"; }
  function cryptoId() { return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`; }
  function escapeHtml(value = "") { return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[char])); }
  function showMessage(message) { window.alert(message); }
  function exportJson() { const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `flos-fitness-${today()}.json`; link.click(); URL.revokeObjectURL(url); }
  async function importJson(event) {
    const file=event.target.files?.[0];
    if(!file)return;
    try {
      if(file.size>5*1024*1024)throw Error('Backup größer als 5 MB.');
      const imported=FlosFitnessUtils.normalizeBackup(JSON.parse(await file.text()),plan.map(e=>e.id));
      correctTricepsClassification(imported);
      FlosFitnessUtils.backfillWorkout20261210(imported,plan,[...LEG_EXERCISE_IDS],today());
      for(const exercise of plan){
        if(!imported.draft[exercise.id])imported.draft[exercise.id]=exercise.sets.map(set=>({...set}));
        const p=imported.progression[exercise.id]||(imported.progression[exercise.id]={markers:0,baseVolume:getPlannedVolume(exercise),bestVolume:getPlannedVolume(exercise)});
        p.markers=Number(p.markers)||0;
        p.increases=FlosFitnessUtils.countActualIncreases(imported.logs,exercise.id,today());
        if(p.confirmedIncreases===undefined)p.confirmedIncreases=p.increases;
        if(!p.referenceWeight)p.referenceWeight=getLatestWorkingWeight(imported.logs,exercise.id)||getPlanReferenceWeight(exercise);
      }
      FlosFitnessUtils.recalculateVolumeFields(imported,plan);
      FlosFitnessUtils.normalizeExerciseLabels(imported);
      if(!confirm('Geprüftes Backup mit '+imported.logs.length+' Einträgen importieren? Deine bisherigen lokalen Daten werden ersetzt. Exportiere sie vorher, falls du sie behalten möchtest.'))return;
      // localStorage.setItem is atomic on failure. Persist first, mutate live state only after success.
      localStorage.setItem(STORE_KEY,JSON.stringify(imported));
      Object.assign(state,imported);
      updateWorkoutTiming();
      render();
      showMessage('Backup importiert.');
    }catch(error){showMessage('Import abgebrochen: '+error.message+' Bisherige Daten wurden nicht durch ein ungültiges Backup ersetzt.');}
    finally{event.target.value='';}
  }
  function resetData() { if (!confirm("Alle lokalen Daten zurücksetzen?")) return; localStorage.removeItem(STORE_KEY); location.reload(); }
  function registerServiceWorker() { if ("serviceWorker" in navigator) { navigator.serviceWorker.register("service-worker.js?v=36").catch((error) => console.warn("Service Worker konnte nicht registriert werden.", error)); } }
})();
