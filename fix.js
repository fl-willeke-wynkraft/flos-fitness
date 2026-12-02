(() => {
  const modal = document.querySelector('#motivationModal');
  const start = document.querySelector('#startTraining');
  const seenKey = 'flos-fitness-motivation-seen-v13';
  const date = new Date();
  const day = date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  const messages = ['Comfort never made history.','Get up bro, it is time to show them your prime.','Never give up brother.','Heute wird geliefert.'];
  const index = Number(day.replaceAll('-','')) % messages.length;
  const quote = messages[index];
  const path = './'+(index+1)+'.jpeg';
  function mountImage(containerId,textId) {
    const container=document.getElementById(containerId), text=document.getElementById(textId);
    if(!container) return;
    if(text) text.textContent=quote;
    container.replaceChildren();
    const img=document.createElement('img');
    img.alt='Motivation des Tages';
    img.decoding='async';
    img.addEventListener('load',()=>{ if(text) text.hidden=true; container.hidden=false; });
    img.addEventListener('error',()=>{ container.hidden=true; if(text) text.hidden=false; });
    container.append(img);
    img.src=path;
  }
  mountImage('motivationImage','motivationQuote');
  mountImage('dailyBoostImage','dailyBoostText');
  function close(remember) {
    if(remember) localStorage.setItem(seenKey,day);
    if(modal){ modal.hidden=true; modal.classList.add('is-hidden'); modal.style.display='none'; modal.setAttribute('aria-hidden','true'); }
    document.body.classList.remove('motivation-open');
  }
  function openIfNeeded() {
    if(!modal || document.body.classList.contains('auth-locked') || localStorage.getItem(seenKey)===day) {close(false);return;}
    modal.hidden=false; modal.classList.remove('is-hidden'); modal.style.display='grid'; modal.removeAttribute('aria-hidden'); document.body.classList.add('motivation-open');
  }
  start?.addEventListener('click',()=>close(true));
  modal?.addEventListener('click',e=>{if(e.target===modal)close(true);});
  document.addEventListener('fitness:authchange',e=>{if(e.detail.locked) close(false); else openIfNeeded();});
  openIfNeeded();
})();
