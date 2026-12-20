(() => {
  const STORE_KEY = 'flos-fitness:v4';
  const TIMER_KEY = 'flos-fitness-rest-timer-v13';
  const DONE_KEY = 'flos-fitness-rest-timer-done-v13';
  const TIMER_SECONDS = 120;
  const CHOICE_KEY = 'flos-fitness-eo-choice-v1';
  const WORKOUT_KEY = 'flos-fitness-workout-v1';
  const ALTERNATIVE_GROUPS = FlosFitnessUtils.choiceGroups;

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  let tickHandle = null;
  let dockScheduled = false;
  const openExercise = {upper:undefined,legs:undefined};

  function localToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function readState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function getDoneExerciseIds() {
    const state = readState();
    if (!state || !Array.isArray(state.logs)) return new Set();
    const validDates = new Set([localToday()]);
    return new Set(
      state.logs
        .filter((log) => log?.type === 'fitness' && validDates.has(log.date) && log.exerciseId)
        .map((log) => log.exerciseId)
    );
  }

  function getWorkoutType() {
    return localStorage.getItem(WORKOUT_KEY) === 'legs' ? 'legs' : 'upper';
  }

  function setWorkoutType(type) {
    const next = type === 'legs' ? 'legs' : 'upper';
    localStorage.setItem(WORKOUT_KEY, next);
    applyWorkoutFilter();
    restoreDoneState();
    applyChoiceUI();
    updateWorkoutProgress();
    scheduleTimerDock();
    document.dispatchEvent(new CustomEvent("fitness:workout-changed"));
  }

  function getVisibleCards() {
    const workout = getWorkoutType();
    return $$('.exercise-card').filter((card) => card.dataset.workout === workout && isExerciseActive(card.dataset.id));
  }

  function applyWorkoutFilter() {
    const workout = getWorkoutType();
    $$('.workout-type-button').forEach((button) => {
      const active = button.dataset.workoutType === workout;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $$('.exercise-group').forEach(group => { group.hidden = group.dataset.workout !== workout; });
    $$('.exercise-card').forEach((card) => {
      card.hidden = card.dataset.workout !== workout;
    });
    const heading = $('#workoutFocusBar h2');
    if (heading) heading.textContent = workout === 'legs' ? 'Leg Day' : 'Oberkörper';
    const sectionHeading = $('#fitnessView .section-heading h2');
    if (sectionHeading) sectionHeading.textContent = 'Deine Übungen';
    renumberVisibleCards();
  }

  function renumberVisibleCards() {
    getVisibleCards().forEach((card, index) => {
      const badge = card.querySelector('.exercise-number');
      if (badge) badge.textContent = String(index + 1).padStart(2, '0');
    });
  }

  function readChoices() {
    try {
      const raw = localStorage.getItem(CHOICE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function writeChoice(groupKey, exerciseId) {
    const choices = readChoices();
    choices[localToday()] = { ...(choices[localToday()] || {}), [groupKey]: exerciseId };
    localStorage.setItem(CHOICE_KEY, JSON.stringify(choices));
  }

  function getActiveChoice(group) {
    const doneIds = getDoneExerciseIds();
    const choice = readChoices()?.[localToday()]?.[group.key];
    const validChoice = choice === group.primary || choice === group.alternative ? choice : group.primary;
    if (doneIds.has(validChoice)) return validChoice;
    if (doneIds.has(group.primary)) return group.primary;
    if (doneIds.has(group.alternative)) return group.alternative;
    return validChoice;
  }

  function isExerciseActive(id) {
    const group = ALTERNATIVE_GROUPS.find((entry) => entry.primary === id || entry.alternative === id);
    if (!group) return true;
    return getActiveChoice(group) === id;
  }

  function applyChoiceUI() {
    const doneIds = getDoneExerciseIds();

    ALTERNATIVE_GROUPS.forEach((group) => {
      const activeId = getActiveChoice(group);
      [group.primary, group.alternative].forEach((id) => {
        const card = document.querySelector(`.exercise-card[data-id="${id}"]`);
        if (!card) return;

        const isPrimary = id === group.primary;
        const isActive = id === activeId;
        card.classList.toggle('choice-primary', isPrimary);
        card.classList.toggle('choice-alternative', !isPrimary);
        card.classList.toggle('choice-inactive', !isActive);
        card.dataset.choiceGroup = group.key;

        const title = card.querySelector('.exercise-name');
        if (title) {
          if (id === 'shoulder') title.textContent = 'Schulterdrücken';
          if (id === 'side') title.textContent = 'Seitheben';
          if (id === 'row') title.textContent = 'Rudern';
          if (id === 'reverse') title.textContent = 'Reverse Butterfly';
          if (id === 'biceps') title.textContent = 'Bizeps + Stange';
          if (id === 'cablecurl') title.textContent = 'Kabelzug-Bizeps';
          if (id === 'triceps') title.textContent = 'Trizeps (Kabelzug)';
          if (id === 'triceps-machine') title.textContent = 'Trizepsmaschine';
        }

        let badge = card.querySelector('.choice-badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'choice-badge';
          card.querySelector('.exercise-meta')?.before(badge);
        }
        badge.textContent = isPrimary ? 'Standard' : 'Alternative';

        let switcher = card.querySelector('.choice-switch');
        if (!switcher) {
          switcher = document.createElement('button');
          switcher.type = 'button';
          switcher.className = 'choice-switch soft-button';
          card.querySelector('.exercise-head')?.after(switcher);
        }

        if (isActive) {
          switcher.textContent = isPrimary ? 'Standard für heute' : 'Alternative aktiv';
          switcher.disabled = true;
        } else {
          const locked = doneIds.has(activeId);
          switcher.disabled = locked;
          switcher.textContent = locked ? 'Heute bereits gespeichert' : isPrimary ? 'Standard wählen' : 'Heute stattdessen';
        }

        if (doneIds.has(id)) card.classList.add('done');
      });
    });

    renumberVisibleCards();
    updateWorkoutProgress();
    applyAccordion();
  }

  function applyAccordion() {
    const workout=getWorkoutType(), active=getVisibleCards();
    if(openExercise[workout]===undefined || (openExercise[workout]!==null && !active.some(card=>card.dataset.id===openExercise[workout]))) {
      openExercise[workout]=(active.find(card=>!card.classList.contains('done'))||active[0])?.dataset.id||null;
    }
    const state=readState();
    const checks=state?.setChecks?.date===localToday()?state.setChecks.items||{}:{};
    $$('.exercise-card').forEach(card=>{
      const enabled=!card.classList.contains('choice-inactive') && card.dataset.workout===workout;
      const expanded=enabled&&card.dataset.id===openExercise[workout];
      card.classList.toggle('is-collapsed',!expanded);
      const button=card.querySelector('.exercise-toggle');
      if(button){button.disabled=!enabled;button.setAttribute('aria-expanded',String(expanded));}
      const count=Number(card.dataset.setCount)||0;
      const checked=Math.min(count,(Array.isArray(checks[card.dataset.id])?checks[card.dataset.id]:[]).filter(Boolean).length);
      const status=card.querySelector('.exercise-status');
      if(status) status.textContent=card.classList.contains('done')?'✓':card.classList.contains('choice-inactive')?'':checked>0?checked+'/'+count:count+' Sätze';
      const next=card.querySelector('.next-exercise-button');
      if(next)next.hidden=!card.classList.contains('done');
    });
    scheduleTimerDock();
  }
  function toggleExercise(card) {
    if(!card||card.classList.contains('choice-inactive'))return;
    const workout=getWorkoutType(), wasOpen=openExercise[workout]===card.dataset.id;
    openExercise[workout]=wasOpen?null:card.dataset.id;
    applyAccordion();
    if(!wasOpen)requestAnimationFrame(()=>card.scrollIntoView({block:'start',behavior:reducedMotion()?'auto':'smooth'}));
  }
  function reducedMotion(){return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
  function updateCardioPreview() {
    const distance=Number($('#runDistance')?.value),minutes=Number($('#runMinutes')?.value);
    $('#runPreview').textContent=distance>0&&minutes>0?FlosFitnessUtils.formatPace(minutes/distance):'–';
    const km=Number($('#bikeDistance')?.value),duration=Number($('#bikeMinutes')?.value),speed=Number($('#bikeSpeed')?.value);
    const value=km>0&&duration>0?km/duration*60:speed>0?speed:0;
    $('#bikePreview').textContent=value>0?value.toFixed(1).replace('.',','):'–';
  }

  function getTimerEnd() {
    const value = Number(localStorage.getItem(TIMER_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  function setTimer(seconds = TIMER_SECONDS) {
    const end = Date.now() + seconds * 1000;
    localStorage.setItem(TIMER_KEY, String(end));
    localStorage.removeItem(DONE_KEY);
    document.body.classList.add('timer-running');
    tickTimer();
    startTicking();
    scheduleTimerDock();
    toast((seconds/60)+' Minuten Pause gestartet.');
  }

  function updateTimerText(seconds) {
    const display = $('#globalTimer');
    if (!display) return;
    const value=Math.max(0,Math.ceil(seconds));
    display.textContent=Math.floor(value/60)+':'+String(value%60).padStart(2,'0');
    const fill=$('#timerProgress');
    if(fill)fill.style.width=Math.max(0,Math.min(100,100*value/TIMER_SECONDS))+'%';
  }

  function updateTimerButton(running,finished=false) {
    const button=$('#globalTimerButton');
    if(button)button.textContent=running?'Neu':'Start';
    $('#cancelRest').hidden=!running;
    $('#timerLabel').textContent=finished?'Nächster Satz':running?'Pause läuft':'Satzpause';
    document.body.classList.toggle('timer-running',running);
    document.body.classList.toggle('timer-finished',finished);
  }

  function stopTimer() {
    localStorage.removeItem(TIMER_KEY);localStorage.removeItem(DONE_KEY);tickTimer();
  }

  function tickTimer() {
    const end=getTimerEnd();
    if(!end){
      const finishedAt=Number(localStorage.getItem(DONE_KEY));
      const recentlyFinished=finishedAt>0&&Date.now()-finishedAt<5000;
      updateTimerText(recentlyFinished?0:TIMER_SECONDS);
      updateTimerButton(false,recentlyFinished);
      if(!recentlyFinished){document.title='Flos Fitness';if(tickHandle){clearInterval(tickHandle);tickHandle=null;}}
      return;
    }
    const remaining=Math.ceil((end-Date.now())/1000);
    if(remaining>0){
      updateTimerText(remaining);updateTimerButton(true);
      document.title=remaining+'s · Flos Fitness';
      return;
    }
    localStorage.removeItem(TIMER_KEY);
    updateTimerText(0);updateTimerButton(false,true);
    if(!localStorage.getItem(DONE_KEY)){localStorage.setItem(DONE_KEY,String(Date.now()));finishTimer();}
  }

  function finishTimer() {
    document.title = 'Pause vorbei · Flos Fitness';
    toast('Pause vorbei. Nächster Satz.', true);
    if ('vibrate' in navigator) {
      try { navigator.vibrate([180, 80, 180]); } catch (_) {}
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Pause vorbei', { body: 'Nächster Satz.' }); } catch (_) {}
    }
  }

  function startTicking() {
    if (tickHandle) window.clearInterval(tickHandle);
    if(getTimerEnd() || (Number(localStorage.getItem(DONE_KEY))>0 && Date.now()-Number(localStorage.getItem(DONE_KEY))<5000))tickHandle = window.setInterval(tickTimer, 250);
    else tickHandle=null;
  }

  function toast(message, important = false) {
    let box = $('#uxToast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'uxToast';
      box.className = 'ux-toast';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.append(box);
    }
    box.textContent = message;
    box.classList.toggle('important', important);
    box.classList.add('show');
    window.clearTimeout(box._hideTimer);
    box._hideTimer = window.setTimeout(() => box.classList.remove('show'), important ? 4200 : 2200);
  }

  function buildWorkoutFocus() {
    const fitnessView = $('#fitnessView');
    if (!fitnessView || $('#workoutFocusBar')) return;

    const bar = document.createElement('section');
    bar.id = 'workoutFocusBar';
    bar.className = 'workout-focus-bar';
    bar.innerHTML = `
      <div class="workout-hero-top">
        <div class="workout-focus-copy"><p class="eyebrow">Heute</p><h2>Workout</h2><p id="workoutNextLabel" class="workout-next-label">Dein nächster Satz.</p></div>
        <div class="workout-score" aria-label="Abgeschlossene Übungen"><span id="workoutDoneNumber">0</span><small id="workoutTotalNumber">/ 0</small><span class="score-caption">ÜBUNGEN</span></div>
      </div>
      <div class="workout-progress-track" aria-hidden="true"><i id="workoutProgressFill"></i></div>
      <div class="workout-progress-row"><span id="workoutProgressText">0 / 0 Übungen</span><span id="workoutPercent">0 %</span></div>
      <div class="focus-actions"><button id="focusNextExercise" class="primary-button">Training starten <span aria-hidden="true">→</span></button><button id="focusFirstExercise" class="soft-button">Erste Übung</button></div><p id="workoutTimingText" class="workout-timing-text"></p>`;
    const dayLabel = bar.querySelector('.eyebrow');
    if (dayLabel) dayLabel.textContent = 'Heute · ' + new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
    const workoutSwitch = $('.workout-type-switch');
    if (workoutSwitch) workoutSwitch.after(bar); else fitnessView.prepend(bar);

    $('#focusFirstExercise')?.addEventListener('click', () => focusExercise(0));
    $('#focusNextExercise')?.addEventListener('click',()=>{document.dispatchEvent(new CustomEvent("fitness:workout-start"));focusNextOpenExercise();});
    document.dispatchEvent(new CustomEvent("fitness:workout-ui-ready"));
  }

  function updateWorkoutProgress() {
    const cards = getVisibleCards();
    const done = cards.filter((card) => card.classList.contains('done')).length;
    const text = $('#workoutProgressText');
    const fill = $('#workoutProgressFill');
    if (text) text.textContent = `${done} / ${cards.length} Übungen`;
    const percent=cards.length?Math.round(done/cards.length*100):0;
    if(fill)fill.style.width=percent+'%';
    if($('#workoutDoneNumber'))$('#workoutDoneNumber').textContent=String(done);
    if($('#workoutTotalNumber'))$('#workoutTotalNumber').textContent='/ '+cards.length;
    if($('#workoutPercent'))$('#workoutPercent').textContent=percent+' %';
    const next=cards.find(card=>!card.classList.contains('done'));
    if($('#workoutNextLabel'))$('#workoutNextLabel').textContent=next?'Als Nächstes: '+(next.querySelector('.exercise-name')?.textContent||'Übung'):'Stark. Alles erledigt.';
    if($('#focusNextExercise'))$('#focusNextExercise').textContent=done===cards.length&&cards.length?'Training ansehen →':done?'Weiter trainieren →':'Training starten →';
  }

  function restoreDoneState() {
    const doneIds = getDoneExerciseIds();
    $$('.exercise-card').forEach((card) => {
      const isDone = doneIds.has(card.dataset.id);
      card.classList.toggle('done', isDone);
      const button = card.querySelector('.done-button');
      if (button) button.textContent = isDone ? 'Aktualisieren' : 'Speichern';
    });
    updateWorkoutProgress();
    applyAccordion();
  }

  function focusExercise(index) {
    const cards = getVisibleCards();
    if (!cards.length) return;
    const safeIndex = Math.min(Math.max(index, 0), cards.length - 1);
    cards.forEach((card) => card.classList.remove('focus-card'));
    cards[safeIndex].classList.add('focus-card');
    openExercise[getWorkoutType()]=cards[safeIndex].dataset.id;
    applyAccordion();
    requestAnimationFrame(()=>cards[safeIndex].scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'}));
  }

  function focusNextOpenExercise() {
    restoreDoneState();
    applyChoiceUI();
    const cards = getVisibleCards();
    const index = cards.findIndex((entry) => !entry.classList.contains('done'));
    focusExercise(index >= 0 ? index : 0);
  }

  function enhanceCards() {
    $$('.exercise-card').forEach((card, index) => {
      if (!card.querySelector('.exercise-number')) {
        const badge = document.createElement('span');
        badge.className = 'exercise-number';
        badge.textContent = String(index + 1).padStart(2, '0');
        card.querySelector('.exercise-head')?.prepend(badge);
      }
    });
    applyWorkoutFilter();
    applyChoiceUI();
  }

  function interceptTimerClicks() {
    document.addEventListener('click', (event) => {
      const target = event.target.closest('#globalTimerButton, .timer-button');
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setTimer(TIMER_SECONDS);
    }, true);
  }

  // The navigation and timer now share one sticky container. No reparenting.
  function setupTimerDocking() {
    const dock = $('.training-dock');
    if (!dock) return;
    if (typeof ResizeObserver === 'function') {
      const observer=new ResizeObserver(scheduleTimerDock);
      observer.observe(dock);
      const nav=$('.bottom-nav');
      if(nav)observer.observe(nav);
    }
    window.addEventListener('resize', scheduleTimerDock);
    scheduleTimerDock();
  }

  function scheduleTimerDock() {
    if (dockScheduled) return;
    dockScheduled = true;
    requestAnimationFrame(() => {
      dockScheduled = false;
      const height = $('.training-dock')?.getBoundingClientRect().height || 0;
      if (height > 0) document.documentElement.style.setProperty('--dock-height', height + 'px');
      const navHeight=$('.bottom-nav')?.getBoundingClientRect().height||0;
      if(navHeight>0)document.documentElement.style.setProperty('--bottom-nav-height',navHeight+'px');
    });
  }

  function syncModeAccessibility() {
    $$('.mode-card').forEach((card) => {
      const active = card.classList.contains('active');
      card.setAttribute('aria-pressed', String(active));
    });
  }

  function addInputGuards() {
    $$('input[type="number"]').forEach((input) => {
      if (!input.hasAttribute('min')) input.min = '0';
    });
  }

  function polishCopy() {
    const title = $('.topbar h1');
    if (title && !title.querySelector('span')) title.textContent = 'Flo Fitness';
    const installButton = $('#installButton');
    if (installButton) installButton.textContent = 'Installieren';
    const workoutButton = $('#finishWorkout');
    if (workoutButton && !workoutButton.querySelector('svg')) workoutButton.textContent = 'Abschließen';

    const labels = [['#trainingCount','Einträge'], ['#strengthGain','Volumen +Ø'], ['#readyToIncrease','Bereit für hoch']];
    labels.forEach(([selector,label]) => { const node=$(selector)?.parentElement?.querySelector('small'); if(node) node.textContent=label; });

    const boostEyebrow = $('.daily-boost .eyebrow');
    if (boostEyebrow) boostEyebrow.textContent = 'Heute';
  }

  function observeExerciseRenders() {
    const root = $('#exerciseCards');
    if (!root) return;
    const observer = new MutationObserver(() => {
      requestAnimationFrame(() => {
        enhanceCards();
        restoreDoneState();
        applyChoiceUI();
        addInputGuards();
      });
    });
    observer.observe(root, { childList: true });
  }

  function replaceBlockingAlerts() {
    window.alert = (message) => toast(String(message), true);
  }

  function refreshServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('service-worker.js?v=35').catch(() => {});
    }
  }

  function boot() {
    document.body.classList.remove('ux-v10','ux-v11','ux-v13','ux-v20');
    document.body.classList.add('ux-v24');
    buildWorkoutFocus();
    enhanceCards();
    applyWorkoutFilter();
    restoreDoneState();
    applyChoiceUI();
    polishCopy();
    addInputGuards();
    syncModeAccessibility();
    interceptTimerClicks();
    document.addEventListener('fitness:rest-start', () => setTimer(TIMER_SECONDS));
    document.addEventListener('fitness:sets-change',applyAccordion);
    document.addEventListener('fitness:exercise-saved',()=>{restoreDoneState();applyChoiceUI();});
    document.addEventListener('fitness:cardio-saved',updateCardioPreview);
    $('#cancelRest')?.addEventListener('click',stopTimer);
    ['#runForm','#bikeForm'].forEach(sel=>$(sel)?.addEventListener('input',updateCardioPreview));
    updateCardioPreview();
    // Keep the bottom bar out of the way when the mobile keyboard is open.
    const viewport=window.visualViewport;
    function keyboardState(){const input=document.activeElement;document.body.classList.toggle('keyboard-open',Boolean(viewport&&input?.matches('input:not([type=file])')&&window.innerHeight-viewport.height>120));}
    viewport?.addEventListener('resize',keyboardState);
    document.addEventListener('focusin',keyboardState);
    document.addEventListener('focusout',()=>requestAnimationFrame(keyboardState));
    window.addEventListener('storage',e=>{if(e.key===TIMER_KEY||e.key===DONE_KEY){tickTimer();startTicking();}});
    setupTimerDocking();
    observeExerciseRenders();
    replaceBlockingAlerts();
    startTicking();
    tickTimer();

    document.addEventListener('click', (event) => {
      if (event.target.closest('.mode-card')) setTimeout(syncModeAccessibility, 0);
      const toggle=event.target.closest('.exercise-toggle');
      if(toggle&&!toggle.disabled){toggleExercise(toggle.closest('.exercise-card'));return;}
      if(event.target.closest('.next-exercise-button')){focusNextOpenExercise();return;}

      const workoutButton = event.target.closest('.workout-type-button');
      if (workoutButton) {
        setWorkoutType(workoutButton.dataset.workoutType);
        toast(workoutButton.dataset.workoutType === 'legs' ? 'Leg Day aktiv.' : 'Oberkörper aktiv.');
      }

      const switcher = event.target.closest('.choice-switch');
      if (switcher) {
        const card = switcher.closest('.exercise-card');
        const group = ALTERNATIVE_GROUPS.find((entry) => entry.key === card?.dataset.choiceGroup);
        if (group && card && !switcher.disabled && !getDoneExerciseIds().has(getActiveChoice(group))) {
          writeChoice(group.key, card.dataset.id);
          openExercise[getWorkoutType()]=card.dataset.id;
          applyChoiceUI();
          requestAnimationFrame(()=>card.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'}));
          toast(card.dataset.id === group.alternative ? 'Alternative für heute gewählt.' : 'Standardübung wieder aktiv.');
        }
      }

      const doneButton = event.target.closest('.done-button');
      if (doneButton) {
        const card = doneButton.closest('.exercise-card');
        const group = ALTERNATIVE_GROUPS.find((entry) => entry.primary === card?.dataset.id || entry.alternative === card?.dataset.id);
        if (group && card && getDoneExerciseIds().has(card.dataset.id)) writeChoice(group.key, card.dataset.id);
        setTimeout(() => { restoreDoneState(); applyChoiceUI(); }, 30);
      }
    });
    document.addEventListener('fitness:authchange', () => scheduleTimerDock());
    $('#startTraining')?.addEventListener('click', () => scheduleTimerDock());
    window.addEventListener('focus', () => { tickTimer(); startTicking(); restoreDoneState(); scheduleTimerDock(); });
    document.addEventListener('visibilitychange', () => { tickTimer(); startTicking(); scheduleTimerDock(); });

    window.setTimeout(() => {
      buildWorkoutFocus();
      enhanceCards();
      applyWorkoutFilter();
      restoreDoneState();
      applyChoiceUI();
      polishCopy();
      addInputGuards();
      syncModeAccessibility();
      scheduleTimerDock();
    }, 500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
