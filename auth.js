(() => {
  const LOCK_KEY = 'flos-fitness-local-lock-v2';
  const SESSION_KEY = 'flos-fitness-local-unlocked-v2';
  const LEGACY_KEY = 'flos-fitness-auth-v1';
  const ITERATIONS = 600000;
  const overlay = document.querySelector('#loginOverlay');
  const form = document.querySelector('#loginForm');
  const title = document.querySelector('#loginTitle');
  const explanation = document.querySelector('#loginExplanation');
  const confirmLabel = document.querySelector('#loginConfirmLabel');
  const confirmInput = document.querySelector('#loginConfirm');
  const submitButton = form.querySelector('button[type="submit"]');
  const passwordInput = document.querySelector('#loginPassword');
  const errorBox = document.querySelector('#loginError');
  const logoutButton = document.querySelector('#logoutButton');
  const resetButton = document.querySelector('#resetPassphrase');
  const resetHint = document.querySelector('#resetPassphraseHint');
  const visibilityButton = document.querySelector('#togglePassphrase');
  function hidePassphrase() {
    passwordInput.type='password';confirmInput.type='password';
    visibilityButton.textContent='Passphrase anzeigen';visibilityButton.setAttribute('aria-pressed','false');
  }
  visibilityButton.addEventListener('click',()=>{
    const visible=passwordInput.type==='password';
    passwordInput.type=visible?'text':'password';confirmInput.type=visible?'text':'password';
    visibilityButton.textContent=visible?'Passphrase ausblenden':'Passphrase anzeigen';
    visibilityButton.setAttribute('aria-pressed',String(visible));
  });

  function toHex(bytes) { return Array.from(bytes, b=>b.toString(16).padStart(2,'0')).join(''); }
  function fromHex(value) { return Uint8Array.from(value.match(/.{2}/g), v=>parseInt(v,16)); }
  function readLock() {
    const raw=localStorage.getItem(LOCK_KEY);
    if(raw===null)return null;
    const lock=JSON.parse(raw);
    if (!lock || !/^[0-9a-f]{32}$/.test(lock.salt) || !/^[0-9a-f]{64}$/.test(lock.verifier)) throw Error('Gerätesperre ungültig.');
    return lock;
  }
  async function derive(passphrase,salt) {
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(passphrase),'PBKDF2',false,['deriveBits']);
    return toHex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:fromHex(salt),iterations:ITERATIONS},key,256)));
  }
  function configureForm(setup) {
    hidePassphrase();
    title.textContent=setup?'Gerätesperre einrichten':'App entsperren';
    explanation.textContent=setup?'Lege eine neue, nur auf diesem Gerät verwendete Passphrase fest. Mindestens 12 Zeichen. Kein Online-Konto.':'Gib deine lokale Passphrase ein. Deine Trainingsdaten bleiben auf diesem Gerät.';
    confirmLabel.hidden=!setup;
    confirmInput.required=setup;
    passwordInput.autocomplete=setup?'new-password':'current-password';
    passwordInput.minLength=setup?12:0;
    submitButton.textContent=setup?'Sperre einrichten':'Entsperren';
    resetButton.hidden=setup;
    resetHint.hidden=setup;
  }

  function syncViewport() {
    if (!document.body.classList.contains('auth-locked')) return;
    const viewport = window.visualViewport;
    document.documentElement.style.setProperty('--login-vh', (viewport?.height || window.innerHeight) + 'px');
    document.documentElement.style.setProperty('--login-top', (viewport?.offsetTop || 0) + 'px');
  }
  function setAppHidden(locked) {
    document.documentElement.classList.toggle('auth-locked', locked);
    document.body.classList.toggle('auth-locked', locked);
    document.querySelectorAll('body > header, body > main, #motivationModal').forEach(el => { el.inert = locked; });
    if (overlay) {
      overlay.hidden = !locked;
      overlay.classList.toggle('is-hidden', !locked);
      overlay.style.display = locked ? 'grid' : 'none';
    }
    if (locked) { window.scrollTo(0, 0); syncViewport(); }
    else { document.documentElement.style.removeProperty('--login-vh'); document.documentElement.style.removeProperty('--login-top'); }
    document.dispatchEvent(new CustomEvent('fitness:authchange', {detail:{locked}}));
  }
  function lock() { setAppHidden(true); }
  function unlock() {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setAppHidden(false);
    window.scrollTo(0,0);
  }
  window.visualViewport?.addEventListener('resize', syncViewport);
  window.visualViewport?.addEventListener('scroll', syncViewport);
  window.addEventListener('resize', syncViewport);

  let credential;
  let storageOk=true;
  let busy=false;
  try {
    credential=readLock();
    configureForm(!credential);
    // The historical shared verifier is no longer accepted by this version.
    localStorage.removeItem(LEGACY_KEY);
    if(credential && sessionStorage.getItem(SESSION_KEY)===credential.salt)unlock();
    else lock();
  } catch(e) {
    storageOk=false;
    lock();
    errorBox.textContent='Gerätesperre konnte nicht gelesen werden. Du kannst sie unten zurücksetzen, ohne deine Trainingsdaten zu löschen.';
    submitButton.disabled=true;
    resetButton.hidden=false;
    resetHint.hidden=false;
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy||!storageOk)return;
    const pass=passwordInput.value;
    if(!credential && (pass.length<12 || pass!==confirmInput.value)){
      errorBox.textContent=pass.length<12?'Mindestens 12 Zeichen verwenden.':'Die Passphrasen stimmen nicht überein.';
      return;
    }
    busy=true; submitButton.disabled=true; resetButton.disabled=true; errorBox.textContent='';
    try {
      if(!window.isSecureContext || !crypto.subtle)throw Error('HTTPS erforderlich.');
      if(!credential){
        const salt=toHex(crypto.getRandomValues(new Uint8Array(16)));
        const verifier=await derive(pass,salt);
        const next={salt,verifier};
        localStorage.setItem(LOCK_KEY,JSON.stringify(next));
        credential=next;
      }else if(await derive(pass,credential.salt)!==credential.verifier){
        errorBox.textContent='Passphrase stimmt nicht.';
        return;
      }
      sessionStorage.setItem(SESSION_KEY,credential.salt);
      configureForm(false);
      unlock();
    }catch(e){errorBox.textContent='Entsperren fehlgeschlagen. Prüfe den lokalen Speicher und HTTPS.';}
    finally{passwordInput.value='';confirmInput.value='';hidePassphrase();busy=false;submitButton.disabled=!storageOk;resetButton.disabled=false;}
  });
  resetButton?.addEventListener('click',()=>{
    if(busy)return;
    if(!window.confirm('Nur die lokale Passphrase zurücksetzen? Deine Trainingshistorie bleibt erhalten. Du musst anschließend eine neue Passphrase einrichten.'))return;
    try {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LEGACY_KEY);
      localStorage.removeItem(LOCK_KEY);
      credential=null;
      storageOk=true;
      passwordInput.value='';
      confirmInput.value='';
      submitButton.disabled=false;
      configureForm(true);
      lock();
      errorBox.textContent='';
    } catch(e) {
      errorBox.textContent='Zurücksetzen fehlgeschlagen. Bitte lösche nicht deine gesamten Website-Daten.';
    }
  });
  // Keep the lock in sync if this browser has multiple tabs open.
  window.addEventListener('storage',event=>{
    if(event.key!==LOCK_KEY)return;
    if(busy)return;
    try {
      credential=readLock();
      sessionStorage.removeItem(SESSION_KEY);
      storageOk=true;
      submitButton.disabled=false;
      passwordInput.value='';
      confirmInput.value='';
      errorBox.textContent='';
      configureForm(!credential);
      lock();
    } catch(e) {
      storageOk=false;
      submitButton.disabled=true;
      resetButton.hidden=false;
      resetHint.hidden=false;
      lock();
      errorBox.textContent='Gerätesperre konnte nicht gelesen werden. Du kannst sie zurücksetzen.';
    }
  });
  logoutButton?.addEventListener('click',()=>{
    sessionStorage.removeItem(SESSION_KEY);
    passwordInput.value='';confirmInput.value='';errorBox.textContent='';
    configureForm(!credential);
    lock();
  });
})();
