(() => {
  const STORE_KEY = 'flos-fitness:v4';
  const TIMER_KEY = 'flos-fitness-rest-timer-v13';
  const DONE_KEY = 'flos-fitness-rest-timer-done-v13';
  const TIMER_SECONDS = 90;
  const CHOICE_KEY = 'flos-fitness-eo-choice-v1';
  const WORKOUT_KEY = 'flos-fitness-workout-v1';
  const ALTERNATIVE_GROUPS = FlosFitnessUtils.choiceGroups;

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  let tickHandle = null;
  let dockScheduled = false;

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

        const title = card.querySelector('h3');
        if (title) {
          if (id === 'shoulder') title.textContent = 'Schulterdrücken';
          if (id === 'side') title.textContent = 'Seitheben';
          if (id === 'row') title.textContent = 'Rudern';
          if (id === 'reverse') title.textContent = 'Reverse Butterfly';
          if (id === 'biceps') title.textContent = 'Bizeps + Stange';
          if (id === 'cablecurl') title.textContent = 'Kabelzug-Bizeps';
        }

        let badge = card.querySelector('.choice-badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'choice-badge';
          card.querySelector('.exercise-meta')?.before(badge);
        }
        badge.textContent = isPrimary ? 'Entweder · Standard' : 'Oder · Alternative';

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
          switcher.textContent = locked ? 'Heute bereits gespeichert' : isPrimary ? 'Zurück zu Entweder' : 'Heute stattdessen';
        }

        if (doneIds.has(id)) card.classList.add('done');
      });
    });

    renumberVisibleCards();
    updateWorkoutProgress();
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
    toast('90 Sekunden Pause gestartet.');
  }

  function updateTimerText(seconds) {
    const display = $('#globalTimer');
    if (!display) return;
    display.textContent = String(Math.max(0, Math.ceil(seconds)));
  }

  function updateTimerButton(running) {
    const button = $('#globalTimerButton');
    if (!button) return;
    button.textContent = running ? 'Neu starten' : '90s starten';
  }

  function tickTimer() {
    const end = getTimerEnd();

    if (!end) {
      document.body.classList.remove('timer-running');
      const finishedAt = Number(localStorage.getItem(DONE_KEY));
      const recentlyFinished = Number.isFinite(finishedAt) && Date.now() - finishedAt < 5000;
      updateTimerText(recentlyFinished ? 0 : TIMER_SECONDS);
      updateTimerButton(false);
      if (!recentlyFinished) document.title = 'Flos Fitness';
      return;
    }

    const remainingSeconds = Math.ceil((end - Date.now()) / 1000);

    if (remainingSeconds > 0) {
      document.body.classList.add('timer-running');
      updateTimerText(remainingSeconds);
      updateTimerButton(true);
      document.title = `${remainingSeconds}s · Flos Fitness`;
      return;
    }

    updateTimerText(0);
    updateTimerButton(false);
    localStorage.removeItem(TIMER_KEY);
    document.body.classList.remove('timer-running');

    if (!localStorage.getItem(DONE_KEY)) {
      localStorage.setItem(DONE_KEY, String(Date.now()));
      finishTimer();
    }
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
    tickHandle = window.setInterval(tickTimer, 250);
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
      <div class="workout-focus-copy">
        <p class="eyebrow">Heute</p>
        <h2>Workout</h2>
        <div class="workout-progress-row">
          <span id="workoutProgressText">0 / 0 Übungen</span>
          <div class="workout-progress-track" aria-hidden="true"><i id="workoutProgressFill"></i></div>
        </div>
      </div>
      <div class="focus-actions">
        <button id="focusFirstExercise" class="primary-button">Start</button>
        <button id="focusNextExercise" class="soft-button">Nächste offene</button>
      </div>`;
    const dayLabel = bar.querySelector('.eyebrow');
    if (dayLabel) dayLabel.textContent = 'Heute · ' + new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
    const workoutSwitch = $('.workout-type-switch');
    if (workoutSwitch) workoutSwitch.after(bar); else fitnessView.prepend(bar);

    $('#focusFirstExercise')?.addEventListener('click', () => focusExercise(0));
    $('#focusNextExercise')?.addEventListener('click', focusNextOpenExercise);
  }

  function updateWorkoutProgress() {
    const cards = getVisibleCards();
    const done = cards.filter((card) => card.classList.contains('done')).length;
    const text = $('#workoutProgressText');
    const fill = $('#workoutProgressFill');
    if (text) text.textContent = `${done} / ${cards.length} Übungen`;
    if (fill) fill.style.width = `${cards.length ? (done / cards.length) * 100 : 0}%`;
  }

  function restoreDoneState() {
    const doneIds = getDoneExerciseIds();
    $$('.exercise-card').forEach((card) => {
      const isDone = doneIds.has(card.dataset.id);
      card.classList.toggle('done', isDone);
      const button = card.querySelector('.done-button');
      if (button) button.textContent = isDone ? 'Änderungen speichern' : 'Übung speichern';
    });
    updateWorkoutProgress();
  }

  function focusExercise(index) {
    const cards = getVisibleCards();
    if (!cards.length) return;
    const safeIndex = Math.min(Math.max(index, 0), cards.length - 1);
    cards.forEach((card) => card.classList.remove('focus-card'));
    cards[safeIndex].classList.add('focus-card');
    cards[safeIndex].scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    applyChoiceUI();
    applyWorkoutFilter();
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
    if (typeof ResizeObserver === 'function') new ResizeObserver(scheduleTimerDock).observe(dock);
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
    if (title) title.textContent = 'Flo Fitness';
    const installButton = $('#installButton');
    if (installButton) installButton.textContent = 'Installieren';
    const workoutButton = $('#finishWorkout');
    if (workoutButton) workoutButton.textContent = 'Abschließen';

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
      navigator.serviceWorker.register('service-worker.js?v=23').catch(() => {});
    }
  }

  function boot() {
    document.body.classList.remove('ux-v10','ux-v11','ux-v13','ux-v20');
    document.body.classList.add('ux-v22');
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
    setupTimerDocking();
    observeExerciseRenders();
    replaceBlockingAlerts();
    startTicking();
    tickTimer();

    document.addEventListener('click', (event) => {
      if (event.target.closest('.mode-card')) setTimeout(syncModeAccessibility, 0);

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
          applyChoiceUI();
          toast(card.dataset.id === group.alternative ? 'Alternative für heute gewählt.' : 'Entweder ist wieder aktiv.');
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
    window.addEventListener('focus', () => { tickTimer(); restoreDoneState(); scheduleTimerDock(); });
    document.addEventListener('visibilitychange', () => { tickTimer(); scheduleTimerDock(); });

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
