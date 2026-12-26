/* Decides which screen to show, and passes clicks and forms to the right place */
const ADMIN_PAGES = new Set(['today','appointments','patients','bills','fees','doctors','reports','ready','settings','platform']);
function route(){
  let h = decodeURIComponent(location.hash.slice(1)); const q = new URLSearchParams(location.search).get('c');
  if(h.startsWith('c-')){ return {page:'site',slug:h.slice(2)}; }
  if(h.startsWith('b=')) return {page:'booking',id:h.slice(2),slug:q||SLUG};
  if(h==='book'||h==='display'||h==='site') return {page:h,slug:q||SLUG||store.get('nirog.slug')};
  if(h==='admin'||ADMIN_PAGES.has(h)) return {page:h};
  if(h.includes('access_token')||h.includes('type=recovery')) return {page:'admin'};
  return h!=='home'&&q ? {page:'site',slug:q} : {page:'home'};
}
const go = h => { if(location.hash.slice(1)===h) render(); else location.hash=h; };
let drawing=0, recovering=false;
async function render(){
  const r=route(), n=++drawing, app=$('#app'); closeModal(); $('.adm')?.classList.remove('open');
  document.body.className=ADMIN_PAGES.has(r.page)||r.page==='admin'?'is-admin':r.page;
  try{
    if(r.page==='home'){ setBrand('#153E90'); document.title=`${CONFIG.productName}: clinic websites and software`; document.documentElement.lang='en'; app.innerHTML=viewSales(); return scrollTo(0,0); }
    if(r.page==='admin'||ADMIN_PAGES.has(r.page)){
      document.documentElement.lang='en'; document.title=`${CONFIG.productName}`;
      if(!me){ await loadAdmin(); if(n!==drawing) return; }
      if(recovering){ setBrand('#153E90'); app.innerHTML=viewLogin('new'); return; }
      if(!me){ setBrand('#153E90'); app.innerHTML=viewLogin(); return; }
      if(!me.clinic_id){ setBrand('#153E90'); app.innerHTML=me.is_admin?`<div class="adm solo"><div class="main"><main id="view">${VIEWS.platform()}<p><button class="textbtn" data-act="logout">Sign out</button></p></main></div></div>`:`<main class="login"><section><h1>No clinic is linked yet</h1><p>Your sign-in works, but ${esc(me.email||'this email')} hasn’t been added to a clinic. Ask the clinic’s owner to add it.</p><button class="btn" data-act="logout">Sign out</button></section></main>`; return; }
      setBrand(clinic().color); if(r.page==='admin') return go('today');
      if(!me.is_admin&&r.page==='platform') return go('today');
      draw(); return scrollTo(0,0);
    }
    const slug=String(r.slug||'').toLowerCase();
    if(!P||SLUG!==slug||r.page==='site'){ const fresh=SLUG!==slug, x=slug&&await DB.site(slug); if(n!==drawing) return; if(!x){ P=null; app.innerHTML=`<main class="login"><section>${langSwitch()}<h1>${t('not_found')}</h1></section></main>`; return; } P=x; SLUG=slug; store.set('nirog.slug',slug); if(fresh){ siteState.q=''; siteState.cat='all'; LANG=store.get('nirog.lang')||P.clinic.default_lang; if(r.page!=='display') DB.hit(slug,'view'); } }
    setBrand(P.clinic.color); document.documentElement.lang=LANG; siteMeta();
    if(r.page==='booking'){ K=await DB.booking(r.id); if(n!==drawing) return; if(K&&K.slug!==SLUG){ SLUG=K.slug; P=await DB.site(SLUG); setBrand(P.clinic.color); } app.innerHTML=K?viewBooking():`<main class="login"><section><h1>${t('not_found')}</h1></section></main>`; }
    else if(r.page==='display'){ Q=await DB.board(SLUG); app.innerHTML=viewDisplay(); }
    else if(r.page==='book'){ B.taken=null; app.innerHTML=viewBook(); }
    else app.innerHTML=viewSite();
    scrollTo(0,0);
  }catch(e){ console.error(e); app.innerHTML=`<main class="login"><section><h1>This page did not load</h1><p>Check your internet connection, then try again.</p><button class="btn primary" data-act="reload">Try again</button></section></main>`; }
}
/* Helps search engines understand the clinic's page */
function siteMeta(){ const c=P.clinic; document.title=`${L(c.name)} | ${t('services_fees')}`; const set=(n,v)=>{ let m=$(`meta[name="${n}"]`); if(!m){ m=document.createElement('meta'); m.name=n; document.head.append(m); } m.content=v; }; set('description',`${L(c.tagline)} ${L(c.address)}`.trim()); set('theme-color',c.color);
  let s=$('#ld'); if(!s){ s=document.createElement('script'); s.id='ld'; s.type='application/ld+json'; document.head.append(s); } s.textContent=JSON.stringify({'@context':'https://schema.org','@type':'MedicalClinic',name:L(c.name,'en'),telephone:c.phone,address:L(c.address,'en'),url:siteLink(c.slug),openingHoursSpecification:Object.entries(clinicHours(P.doctors)).flatMap(([d,w])=>w.map(([a,b])=>({'@type':'OpeningHoursSpecification',dayOfWeek:DAYS.en[d],opens:toHM(a),closes:toHM(b)})))}); }
ACT.lang=e=>{ LANG=e.dataset.v; store.set('nirog.lang',LANG); document.documentElement.lang=LANG; const pg=route().page;
  if(pg==='book'){ redrawBook(); siteMeta(); return; } if(pg==='booking'){ $('#app').innerHTML=viewBooking(); return; }
  if(pg==='display'){ $('#app').innerHTML=viewDisplay(); return; } if(!P) return render();
  /* Turn the board first, then change the words around it */
  turnBoards(); $$('.langs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===LANG)); const still=matchMedia('(prefers-reduced-motion: reduce)').matches; clearTimeout(ACT.lang.t); ACT.lang.t=setTimeout(()=>{ if(route().page!=='site') return; const y=scrollY; $('#app').innerHTML=viewSite(); scrollTo(0,y); siteMeta(); },still?0:760); };
ACT.go=e=>go(e.dataset.v); ACT.close=()=>closeModal(); ACT.reload=()=>render();
ACT.scroll=e=>$('#'+e.dataset.v)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});

document.addEventListener('click',e=>{ const h=e.target.closest('[data-hit]'); if(h&&SLUG) DB.hit(SLUG,h.dataset.hit); const b=e.target.closest('[data-act]'); if(!b||b.disabled) return; const f=ACT[b.dataset.act]; if(f){ if(b.tagName!=='A') e.preventDefault(); if(b.dataset.act==='close'&&b.tagName==='A') setTimeout(closeModal,50); else f(b,e); } });
document.addEventListener('submit',async e=>{ e.preventDefault(); const f=e.target, h=FORM[f.dataset.form]; if(!h||f.dataset.busy) return; f.dataset.busy=1; const btn=e.submitter; if(btn) btn.disabled=true; try{ await h(formData(f),f,btn?.value); }finally{ delete f.dataset.busy; if(btn) btn.disabled=false; } });
document.addEventListener('input',e=>{ const i=e.target.id, v=e.target.value;
  if(i==='svc-q'){ siteState.q=v; $('#feelist').innerHTML=feeList(); } else if(i==='pat-q'){ V.q=v; $('#patlist').innerHTML=patList(); }
  else if(i==='fee-q'){ V.feeQ=v; const p=e.target.selectionStart; draw(); const n=$('#fee-q'); n.focus(); n.setSelectionRange(p,p); } else if(i==='demo-price') demoSet(v);
  else if(i==='n-name'&&!$('#n-slug').dataset.own) $('#n-slug').value=v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40); else if(i==='n-slug') e.target.dataset.own=1; });
addEventListener('hashchange',render);

/* Keep queues fresh. A small question every 15 seconds, only while the page is in view. */
setInterval(async()=>{ if(document.hidden) return; const pg=route().page;
  try{
    if(pg==='display'&&P){ const l=LANGS.findIndex(x=>x[0]===LANG); Q=await DB.board(SLUG); LANG=LANGS[(l+1)%3][0]; turnBoards(); setTimeout(()=>{ if(route().page==='display') $('#app').innerHTML=viewDisplay(); },760); }
    else if(pg==='booking'&&K&&!$('dialog[open]')&&['requested','confirmed','arrived','in_consult'].includes(K.status)){ const x=await DB.booking(K.id); if(JSON.stringify(x)!==JSON.stringify(K)&&route().page==='booking'){ K=x; $('#app').innerHTML=viewBooking(); } }
    else if(D&&ADMIN_PAGES.has(pg)){ if(!LIVE){ const s=store.get(Demo.key); if(s) Demo.s=s; } const list=await DB.day(); if(!D) return; const had=new Set(D.clinic_appointments.map(a=>a.id)), fresh=list.filter(a=>!had.has(a.id)&&a.status==='requested'), key=x=>JSON.stringify(x.map(a=>[a.id,a.status,a.time,a.date,a.token_no,a.doctor_id]).sort()); const same=key(D.clinic_appointments.filter(a=>a.date>=today()))===key(list); D.clinic_appointments=[...D.clinic_appointments.filter(a=>a.date<today()),...list]; if(fresh.length) toast(`New booking request from ${fresh[0].name}`); if(!same&&['today','appointments'].includes(route().page)&&!$('dialog[open]')&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) draw(); }
  }catch(e){ /* offline for a moment: the next check will catch up */ }
},15000);

DB.init();
if(LIVE) DB.sb.auth.onAuthStateChange(ev=>{ if(ev==='PASSWORD_RECOVERY'){ recovering=true; setTimeout(render); } if(ev==='SIGNED_OUT'){ me=D=null; } });
render();
