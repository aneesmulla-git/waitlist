/* What patients see: the clinic's website, booking, booking status, and the waiting-room screen */
let P = null;            // {clinic, services, doctors} for the clinic being shown
let SLUG = null;
const B = {};            // the booking being filled in
const siteState = {q:'',cat:'all'};

/* The rate board: each row is a three-sided slat, one language per side, like a turning signboard */
function rateBoard(services, name, {act='lang',limit=6}={}){
  const f = LANGS.findIndex(x=>x[0]===LANG);
  return `<section class="board" aria-label="${esc(t('rate_card'))}">
    <i class="screw"></i><i class="screw"></i><i class="screw"></i><i class="screw"></i>
    <header><b>${esc(t('rate_card'))}</b>${langSwitch(act)}</header>
    <div class="slats" data-face="${f}">${services.slice(0,limit).map((s,i)=>`<div class="slat" style="--i:${i}"><div class="prism">${LANGS.map(([l],k)=>`<div class="face f${k}" lang="${l}" ${l===LANG?'':'aria-hidden="true"'}><span>${esc(L(s.name,l))}</span><b>${inr(s.price)}</b></div>`).join('')}</div></div>`).join('')}</div>
    ${name?`<footer>${name}</footer>`:''}</section>`;
}
/* Turns the slats without redrawing the page */
function turnBoards(){ const f=LANGS.findIndex(x=>x[0]===LANG); $$('.slats').forEach(s=>{ s.dataset.face=f; $$('.face',s).forEach(e=>e.lang===LANG?e.removeAttribute('aria-hidden'):e.setAttribute('aria-hidden','true')); }); }

function clinicHours(doctors){ const h={}; for(let d=0;d<7;d++){ const w=doctors.flatMap(x=>(x.schedule||{})[d]||[]).map(([a,b])=>[toMin(a),toMin(b)]).sort((a,b)=>a[0]-b[0]), out=[]; for(const x of w){ const l=out.at(-1); if(l&&x[0]<=l[1]) l[1]=Math.max(l[1],x[1]); else out.push([...x]); } h[d]=out; } return h; }
function openState(){ const h=clinicHours(P.doctors), n=toMin(nowTime()), w=h[dow(today())], cur=w.find(([a,b])=>n>=a&&n<b); if(cur) return {open:true,text:`${t('until')} ${fmtTime(toHM(cur[1]))}`}; for(let i=0;i<7;i++){ const d=addDays(today(),i), x=h[dow(d)].find(([a])=>i||a>n); if(x) return {open:false,text:`${t('opens_at')} ${i===0?'':i===1?t('tomorrow'):DAYS[LANG][dow(d)]} ${fmtTime(toHM(x[0]))}`}; } return {open:false,text:''}; }

const waHello = () => ({en:`Hello, I would like to know more about ${L(P.clinic.name,'en')}.`,hi:`नमस्ते, मुझे ${L(P.clinic.name,'hi')} के बारे में जानकारी चाहिए।`,mr:`नमस्कार, मला ${L(P.clinic.name,'mr')} बद्दल माहिती हवी आहे.`})[LANG];
const siteHead = (inner='') => { const c=P.clinic; return `<header class="shead"><button class="brandline" data-act="go" data-v="site">${logoMark(c)}<b>${esc(L(c.name))}</b></button>${inner}</header>`; };

/* Shown until the clinic adds its own photo: a drawing of a clinic front, with its real name on the sign */
const clinicFront = name => `<svg viewBox="0 0 600 400" role="img" aria-label="${esc(name)}"><path fill="#DCEBEF" d="M0 0h600v400H0z"/><circle cx="505" cy="70" r="34" fill="#FFC329"/><path fill="#C3D8DD" d="M0 150h95v190H0zM500 120h100v220H500z"/><path fill="#A9C4CB" d="M18 172h22v28H18zM56 172h22v28H56zM18 222h22v28H18zM56 222h22v28H56zM520 146h24v30h-24zM560 146h24v30h-24zM560 200h24v30h-24z"/>
 <path fill="#fff" d="M80 84h440v256H80z"/><path fill="#E6ECEE" d="M470 84h50v256h-50z"/><path fill="var(--brand)" d="M66 70h468v74H66z"/><path fill="var(--brand-deep)" d="M66 144h468v9H66z"/><rect x="82" y="84" width="46" height="46" rx="9" fill="#fff"/><path fill="var(--brand)" d="M100 91h10v11h11v10h-11v11h-10v-11H89v-10h11z"/><foreignObject x="140" y="74" width="384" height="66"><div xmlns="http://www.w3.org/1999/xhtml" style="height:66px;display:flex;align-items:center;color:#fff;font:400 ${name.length>22?25:31}px/1.15 var(--serif)">${esc(name)}</div></foreignObject>
 <path fill="var(--sun)" d="M100 172h210v26H100z"/><path fill="#fff" d="M126 172h26v26h-26zM178 172h26v26h-26zM230 172h26v26h-26zM282 172h26v26h-26z"/><path fill="#B7D6DD" d="M108 198h194v96H108z"/><path fill="#D3E7EB" d="M108 198h70l-60 96h-10z"/><path fill="none" stroke="var(--brand-deep)" stroke-width="6" d="M108 198h194v96H108zM205 198v96"/>
 <path fill="var(--brand-deep)" d="M340 180h96v160h-96z"/><path fill="#B7D6DD" d="M350 190h34v150h-34zM392 190h34v150h-34z"/><path fill="#D3E7EB" d="M350 190h34l-34 70zM392 190h34l-34 70z"/><path stroke="#fff" stroke-width="4" stroke-linecap="round" d="M379 258v26M397 258v26"/><rect x="452" y="196" width="52" height="66" rx="4" fill="#fff" stroke="var(--brand)" stroke-width="4"/><path stroke="var(--brand)" stroke-width="4" d="M461 212h34M461 225h34M461 238h22"/>
 <path fill="#AEBBC0" d="M0 340h600v60H0z"/><path fill="#C9D2D6" d="M0 340h600v12H0zM322 340h132l12 14H310z"/><path fill="#8C5A3C" d="M124 316h40l-6 30h-28z"/><path fill="#2E6B3E" d="M144 318c-34-8-34-40-26-50 14 6 22 18 26 34 2-24 12-40 26-46 8 22 0 52-26 62z"/><path fill="none" stroke="#3E4E57" stroke-width="7" stroke-linecap="round" d="M200 326h96M210 326v22M286 326v22"/></svg>`;
/* Lets people move between the samples. Never shown on a real clinic's website. */
const demoBar = () => LIVE ? '' : `<div class="demobar"><span>Sample website by ${esc(CONFIG.madeBy)}</span>${[['pune-clinic','Family clinic'],['smile-dental','Dental clinic']].map(([s,n])=>`<button data-act="open-site" data-v="${s}"${s===SLUG?' aria-current="page"':''}>${n}</button>`).join('')}<button data-act="go" data-v="admin">Clinic’s admin panel</button></div>`;
ACT['open-site']=e=>{ B.date=null; go('c-'+e.dataset.v); };
const madeBy = () => CONFIG.madeBy ? `${t('made_by')} ${CONFIG.madeByLink?`<a href="${esc(CONFIG.madeByLink)}" target="_blank" rel="noopener">${esc(CONFIG.madeBy)}</a>`:esc(CONFIG.madeBy)}` : '';

function viewSite(){
  const c=P.clinic, o=openState(), h=clinicHours(P.doctors), cats=[...new Set(P.services.map(s=>s.category))];
  const canBook=c.booking_on&&P.doctors.length;
  const main=[...P.services].sort((a,b)=>a.sort-b.sort);
  return `<div class="site">${demoBar()}
  ${siteHead(`<nav class="snav">${[['about','about'],['fees','services_fees'],['doctors','doctors'],['visit','visit_us'],['rights','rights']].map(([id,k])=>`<button data-act="scroll" data-v="${id}">${t(k)}</button>`).join('')}</nav>${langSwitch()}`)}
  ${L(c.notice)?`<p class="notice">${ic('alert')}<span>${esc(L(c.notice))}</span></p>`:''}
  <section class="hero"><div class="wrap herogrid">
    <div class="herotext"><p class="openstate ${o.open?'on':''}"><i></i>${t(o.open?'open_now':'closed_now')}${o.text?`, ${esc(o.text)}`:''}</p>
      <h1>${esc(L(c.name))}</h1><p class="lead">${esc(L(c.tagline))}</p>
      <div class="row">${canBook?`<button class="btn big light" data-act="go" data-v="book">${ic('cal')}${t('book')}</button>`:''}${c.whatsapp?`<a class="btn big line" data-hit="whatsapp" target="_blank" rel="noopener" href="${esc(waLink(c.whatsapp,waHello()))}">${ic('wa')}${t('whatsapp')}</a>`:''}</div></div>
    ${main.length?rateBoard(main,`<button data-act="scroll" data-v="fees">${t('see_all_fees')}${ic('right')}</button>`):''}
  </div></section>
  ${L(c.about)?`<section class="band" id="about"><div class="wrap two about">${c.cover?`<img src="${esc(c.cover)}" alt="${esc(L(c.name))}">`:clinicFront(L(c.name))}<div><h2>${t('about')}</h2><p>${esc(L(c.about))}</p></div></div></section>`:''}
  <section class="band tint" id="fees"><div class="wrap">
    <div class="sechead"><h2>${t('services_fees')}</h2>${c.rates_changed_at?`<p class="muted">${t('rates_updated')} ${fmtDate(istDate(c.rates_changed_at),LANG)}</p>`:''}</div>
    <div class="filters"><label class="searchbox">${ic('search')}<input id="svc-q" type="search" placeholder="${t('search_service')}" aria-label="${t('search_service')}" value="${esc(siteState.q)}"></label>
    ${cats.length>1?`<div class="chips">${['all',...cats].map(k=>`<button data-act="site-cat" data-v="${k}" aria-pressed="${siteState.cat===k}">${k==='all'?t('all'):esc(cat(k))}</button>`).join('')}</div>`:''}</div>
    <div id="feelist">${feeList()}</div>
    <p class="fineprint">${ic('bill')}<span>${t('itemised')}</span></p></div></section>
  ${P.doctors.length?`<section class="band" id="doctors"><div class="wrap"><h2>${t('doctors')}</h2><div class="docs">${P.doctors.map(d=>`<article class="doc">${d.photo?`<img src="${esc(d.photo)}" alt="">`:`<span class="avatar" aria-hidden="true">${ic('steth')}</span>`}
     <div><h3>${esc(L(d.name))}</h3><p>${esc(L(d.speciality))}</p><p class="muted">${esc(d.qualification||'')}${d.reg_no?`<br>${t('reg_no')} ${esc(d.reg_no)}`:''}</p>
     <p class="muted">${nextFree(d)}</p>${canBook?`<button class="btn" data-act="book-doc" data-v="${d.id}">${t('book')}</button>`:''}</div></article>`).join('')}</div></div></section>`:''}
  ${canBook?`<section class="band tint"><div class="wrap"><h2>${t('how')}</h2><ol class="steps">${STEPS.map(([a,b])=>`<li><b>${a[LI[LANG]]}</b><span>${b[LI[LANG]]}</span></li>`).join('')}</ol></div></section>`:''}
  <section class="band" id="visit"><div class="wrap two"><div><h2>${t('timings')}</h2><table class="hours">${[1,2,3,4,5,6,0].map(d=>`<tr class="${d===dow(today())?'now':''}"><th scope="row">${DAYS[LANG][d]}</th><td>${h[d].length?h[d].map(([a,b])=>`<span>${fmtTime(toHM(a))} – ${fmtTime(toHM(b))}</span>`).join(' '):t('closed')}</td></tr>`).join('')}</table></div>
    <div><h2>${t('visit_us')}</h2><address>${esc(L(c.address))}</address><div class="contact">
      ${c.phone?`<a href="tel:${esc(c.phone.replace(/[^+\d]/g,''))}" data-hit="call">${ic('phone')}${esc(c.phone)}</a>`:''}${c.whatsapp?`<a data-hit="whatsapp" target="_blank" rel="noopener" href="${esc(waLink(c.whatsapp,waHello()))}">${ic('wa')}${t('whatsapp')}</a>`:''}
      ${L(c.address)?`<a target="_blank" rel="noopener" href="${esc(c.map_url||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(L(c.name,'en')+', '+L(c.address,'en')))}">${ic('pin')}${t('directions')}</a>`:''}${c.email?`<a href="mailto:${esc(c.email)}">${ic('bill')}${esc(c.email)}</a>`:''}</div></div></div></section>
  <section class="band tint" id="faq"><div class="wrap two"><div><h2>${t('questions')}</h2><p class="notice">${ic('alert')}<span>${t('emergency')}</span></p></div><div class="faq">${QUESTIONS.filter((x,i)=>canBook||(i!==0&&i!==3)).map(([q,a])=>`<details><summary>${q[LI[LANG]]}${ic('down')}</summary><p>${a[LI[LANG]]}</p></details>`).join('')}</div></div></section>
  <section class="band deep" id="rights"><div class="wrap two"><h2>${t('rights')}</h2><ul class="rights">${RIGHTS.map(r=>`<li>${ic('check')}${r[LI[LANG]]}</li>`).join('')}</ul></div></section>
  <footer class="sfoot"><div class="wrap"><p><b>${esc(L(c.name))}</b>${c.reg_no?`<br>${t('reg_no')} ${esc(c.reg_no)}`:''}</p><p>${madeBy()} <button class="textbtn" data-act="go" data-v="admin">${t('staff_login')}</button></p></div></footer>
  <div class="mobar">${canBook?`<button class="btn primary" data-act="go" data-v="book">${ic('cal')}${t('book_short')}</button>`:''}${c.whatsapp?`<a class="btn" data-hit="whatsapp" target="_blank" rel="noopener" href="${esc(waLink(c.whatsapp,waHello()))}">${ic('wa')}${t('whatsapp')}</a>`:''}${c.phone?`<a class="btn" data-hit="call" href="tel:${esc(c.phone.replace(/[^+\d]/g,''))}">${ic('phone')}${t('call')}</a>`:''}</div></div>`;
}
function nextFree(d){ for(let i=0;i<=P.clinic.booking_days;i++){ const x=addDays(today(),i), s=daySlots(d,x).filter(m=>i||m>nowTime()); if(s.length) return `${ic('clock')}${i===0?t('today'):i===1?t('tomorrow'):DAYS[LANG][dow(x)]}, ${fmtTime(s[0])} – ${fmtTime(toHM(toMin(s.at(-1))+d.slot_minutes))}`; } return ''; }
function feeList(){
  const q=siteState.q.trim().toLowerCase();
  const list=P.services.filter(s=>(siteState.cat==='all'||s.category===siteState.cat)&&(!q||Object.values(s.name).some(n=>String(n).toLowerCase().includes(q))));
  if(!list.length) return `<p class="empty">${t('no_match')}</p>`;
  return [...new Set(list.map(s=>s.category))].map(k=>`<div class="feegroup"><h3>${esc(cat(k))}</h3><ul>${list.filter(s=>s.category===k).map(s=>`<li><span>${esc(L(s.name))}</span><i></i><b>${inr(s.price)}</b>${s.bookable&&P.clinic.booking_on&&P.doctors.length?`<button class="btn small" data-act="book-svc" data-v="${s.id}" aria-label="${esc(t('book')+': '+L(s.name))}">${t('book_short')}</button>`:'<em></em>'}</li>`).join('')}</ul></div>`).join('');
}

/* ---------- Booking ---------- */
function viewBook(){
  const c=P.clinic;
  if(!c.booking_on||!P.doctors.length) return `<div class="site">${siteHead(langSwitch())}<main class="wrap narrow"><p class="empty">${t('booking_off')}</p><p>${c.phone?`<a class="btn primary" href="tel:${esc(c.phone)}">${ic('phone')}${esc(c.phone)}</a>`:''}</p></main></div>`;
  const svcs=P.services.filter(s=>s.bookable);
  if(!B.doctor_id||!P.doctors.some(d=>d.id===B.doctor_id)) B.doctor_id=P.doctors[0].id;
  const d=P.doctors.find(x=>x.id===B.doctor_id);
  const days=[]; for(let i=0;i<=c.booking_days;i++){ const x=addDays(today(),i); if(daySlots(d,x).some(s=>i||s>nowTime())) days.push(x); }
  if(!days.includes(B.date)){ B.date=days[0]; B.time=null; }
  const s=P.services.find(x=>x.id===B.service_id);
  return `<div class="site">${siteHead(langSwitch())}<main class="wrap booking"><form data-form="book" novalidate>
   <h1>${t('book')}</h1>
   ${svcs.length?`<fieldset><legend>${t('choose_service')}</legend><div class="opts">${svcs.map(x=>`<button type="button" data-act="b-svc" data-v="${x.id}" aria-pressed="${B.service_id===x.id}"><span>${esc(L(x.name))}</span><b>${inr(x.price)}</b></button>`).join('')}</div></fieldset>`:''}
   ${P.doctors.length>1?`<fieldset><legend>${t('choose_doctor')}</legend><div class="opts">${P.doctors.map(x=>`<button type="button" data-act="b-doc" data-v="${x.id}" aria-pressed="${B.doctor_id===x.id}"><span>${esc(L(x.name))}<small>${esc(L(x.speciality))}</small></span></button>`).join('')}</div></fieldset>`:''}
   <fieldset><legend>${t('choose_day')}</legend><div class="days">${days.map(x=>`<button type="button" data-act="b-day" data-v="${x}" aria-pressed="${B.date===x}"><small>${x===today()?t('today'):x===addDays(today(),1)?t('tomorrow'):fmtDate(x,LANG,{weekday:'short'})}</small><b>${+x.slice(8)}</b><small>${fmtDate(x,LANG,{month:'short'})}</small></button>`).join('')||`<p class="empty">${t('no_slots')}</p>`}</div></fieldset>
   <fieldset><legend>${t('choose_time')}</legend><div id="slots">${slotPicker(d)}</div></fieldset>
   <fieldset><legend>${t('your_details')}</legend><div class="grid2">${field(t('full_name'),'name',B.name,'id="b-name" autocomplete="name" maxlength="80"')}${field(t('mobile'),'phone',B.phone,'id="b-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16"')}</div>${field(t('reason'),'note',B.note,'id="b-note" maxlength="300"')}
   <label class="tick"><input type="checkbox" name="ok" id="b-ok"${B.ok?' checked':''}><span>${t('consent')}</span></label></fieldset>
   <p class="formerr" role="alert"></p>
   <button class="btn primary big">${t('confirm_booking')}</button></form>
   <aside class="summary"><h2>${esc(L(c.name))}</h2>${s?`<p><b>${esc(L(s.name))}</b> <span>${inr(s.price)}</span></p>`:''}<p>${esc(L(d.name))}</p><p>${B.date?fmtDate(B.date,LANG,{weekday:'long',day:'numeric',month:'long'}):''}${B.time?`, ${fmtTime(B.time)}`:''}</p><address>${esc(L(c.address))}</address></aside></main></div>`;
}
function slotPicker(d){
  if(!B.date) return `<p class="empty">${t('no_slots')}</p>`;
  if(!B.taken||B.takenFor!==d.id+B.date){ loadTaken(d.id,B.date); return '<div class="skeleton"></div>'; }
  const free=daySlots(d,B.date).filter(s=>(B.date!==today()||s>nowTime())&&!B.taken.includes(s));
  if(!free.length) return `<p class="empty">${t('no_slots')}</p>`;
  return [['morning',0,720],['afternoon',720,1020],['evening',1020,1440]].map(([k,a,b])=>{ const x=free.filter(s=>toMin(s)>=a&&toMin(s)<b); return x.length?`<div class="slotgroup"><small>${t(k)}</small><div>${x.map(s=>`<button type="button" data-act="b-time" data-v="${s}" aria-pressed="${B.time===s}">${fmtTime(s)}</button>`).join('')}</div></div>`:''; }).join('');
}
async function loadTaken(d,date){ try { const x=await DB.taken(SLUG,d,date); if(B.doctor_id!==d||B.date!==date) return; B.taken=x; B.takenFor=d+date; if(x.includes(B.time)) B.time=null; } catch(e){ const el=$('#slots'); if(el) el.innerHTML=`<p class="empty">${t('err_generic')}</p>`; return; } redrawBook(); }
function keepBook(){ const f=$('form[data-form=book]'); if(f) Object.assign(B,{name:f.name.value,phone:f.phone.value,note:f.note.value,ok:f.ok.checked}); }
function redrawBook(){ if(route().page!=='book') return; keepBook(); const y=scrollY, dx=$('.days')?.scrollLeft; $('#app').innerHTML=viewBook(); scrollTo(0,y); if(dx) $('.days').scrollLeft=dx; }
Object.assign(ACT,{
  'site-cat':e=>{ siteState.cat=e.dataset.v; $$('[data-act=site-cat]').forEach(b=>b.setAttribute('aria-pressed',b===e)); $('#feelist').innerHTML=feeList(); },
  'book-doc':e=>{ B.doctor_id=e.dataset.v; B.date=null; go('book'); },
  'book-svc':e=>{ B.service_id=e.dataset.v; go('book'); },
  'b-svc':e=>{ B.service_id=B.service_id===e.dataset.v?null:e.dataset.v; redrawBook(); },
  'b-doc':e=>{ B.doctor_id=e.dataset.v; B.time=null; redrawBook(); },
  'b-day':e=>{ B.date=e.dataset.v; B.time=null; redrawBook(); },
  'b-time':e=>{ B.time=e.dataset.v; redrawBook(); },
});
FORM.book = async (v,f) => {
  const err=m=>{ $('.formerr',f).textContent=m; };
  if(!B.time) return err(t('choose_time'));
  if(!v.name.trim()){ f.name.focus(); return err(t('err_name')); }
  if(!okPhone(v.phone)){ f.phone.focus(); return err(t('err_phone')); }
  if(!v.ok) return err(t('err_consent'));
  try { const id=await DB.book(SLUG,{doctor_id:B.doctor_id,service_id:B.service_id,date:B.date,time:B.time,name:v.name.trim(),phone:cleanPhone(v.phone),note:v.note.trim()});
    for(const k in B) delete B[k]; go('b='+id); }
  catch(e){ const m=String(e.message||''); keepBook(); if(m.includes('slot_taken')||m.includes('bad_slot')){ B.taken=null; B.time=null; redrawBook(); $('.formerr').textContent=t('err_taken'); } else err(t(m.includes('too_many')?'err_many':m.includes('booking_off')?'booking_off':'err_generic')); }
};

/* ---------- A patient's booking page ---------- */
let K=null;
const bookingText = (l=LANG) => { const d=P.doctors.find(x=>x.id===K.doctor_id), s=P.services.find(x=>x.id===K.service_id), when=`${fmtDate(K.date,l,{weekday:'long',day:'numeric',month:'long'})}${K.time?', '+fmtTime(K.time):''}`;
  return {en:`Hello, I have requested an appointment.\nName: ${K.first_name}\nDoctor: ${L(d?.name,l)}\n${s?`Service: ${L(s.name,l)} (${inr(s.price)})\n`:''}Time: ${when}\n${bookingLink(SLUG,K.id)}`,
   hi:`नमस्ते, मैंने अपॉइंटमेंट का अनुरोध किया है।\nनाम: ${K.first_name}\nडॉक्टर: ${L(d?.name,l)}\n${s?`सेवा: ${L(s.name,l)} (${inr(s.price)})\n`:''}समय: ${when}\n${bookingLink(SLUG,K.id)}`,
   mr:`नमस्कार, मी अपॉइंटमेंटची विनंती केली आहे.\nनाव: ${K.first_name}\nडॉक्टर: ${L(d?.name,l)}\n${s?`सेवा: ${L(s.name,l)} (${inr(s.price)})\n`:''}वेळ: ${when}\n${bookingLink(SLUG,K.id)}`}[l]; };
function viewBooking(){
  const c=P.clinic, d=P.doctors.find(x=>x.id===K.doctor_id), s=P.services.find(x=>x.id===K.service_id), st=K.status, live=['arrived','in_consult'].includes(st);
  const g=K.time&&K.date.replace(/-/g,'')+'T'+K.time.replace(':','')+'00', ge=K.time&&K.date.replace(/-/g,'')+'T'+toHM(toMin(K.time)+(d?.slot_minutes||15)).replace(':','')+'00';
  return `<div class="site">${siteHead(langSwitch())}<main class="wrap narrow"><section class="ticket ${st}">
    <p class="tstate">${ic(st==='requested'?'clock':['cancelled','no_show'].includes(st)?'x':'check')}${t('st_'+st)}</p>
    ${live?`<div class="tokens"><div><small>${t('token')}</small><b>${K.token_no}</b></div><div><small>${t('serving')}</small><b>${K.serving||'–'}</b></div><div><small>${t('ahead')}</small><b>${st==='in_consult'?0:K.ahead}</b></div></div>`:''}
    <h1>${K.time?fmtTime(K.time):''}</h1><p class="big">${fmtDate(K.date,LANG,{weekday:'long',day:'numeric',month:'long'})}</p>
    <dl><dt>${t('patient')}</dt><dd>${esc(K.first_name)}</dd><dt>${t('doctor')}</dt><dd>${esc(L(d?.name))}</dd>${s?`<dt>${t('service')}</dt><dd>${esc(L(s.name))}, ${inr(s.price)}</dd>`:''}</dl>
    ${st==='requested'||st==='confirmed'?`<p>${t('hint_'+st)}</p>`:''}
    <div class="col">${c.whatsapp&&st==='requested'?`<a class="btn wa big" target="_blank" rel="noopener" href="${esc(waLink(c.whatsapp,bookingText()))}">${ic('wa')}${t('send_wa')}</a>`:''}
    ${['requested','confirmed'].includes(st)?`${g?`<a class="btn" target="_blank" rel="noopener" href="${esc(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(L(c.name)+', '+L(d?.name))}&dates=${g}/${ge}&ctz=Asia/Kolkata&location=${encodeURIComponent(L(c.address))}`)}">${ic('cal')}${t('add_calendar')}</a>`:''}<button class="btn quiet" data-act="cancel-booking">${t('cancel_appt')}</button>`:`<button class="btn" data-act="go" data-v="book">${t('book_another')}</button>`}</div></section>
    <p class="center"><button class="textbtn" data-act="go" data-v="site">${t('back_site')}</button></p></main></div>`;
}
ACT['cancel-booking']=async()=>{ if(!await ask(t('cancel_sure'),fmtDate(K.date,LANG)+(K.time?', '+fmtTime(K.time):''),t('yes_cancel'),t('keep'))) return; try { await DB.cancel(K.id); K=await DB.booking(K.id); $('#app').innerHTML=viewBooking(); } catch(e){ toast(t('err_generic'),1); } };

/* ---------- Waiting-room screen (put it on a TV) ---------- */
let Q=[];
function viewDisplay(){
  const c=P.clinic;
  return `<div class="tv"><header>${logoMark(c)}<b>${esc(L(c.name))}</b><time>${fmtTime(nowTime())}</time></header>
   <main><section class="tvq">${P.doctors.map(d=>{ const q=Q.filter(a=>a.doctor_id===d.id), n=q.filter(a=>a.status==='in_consult').at(-1), w=q.filter(a=>a.status==='arrived'); return `<article><h2>${esc(L(d.name))}</h2><div><small>${t('now_serving')}</small><strong>${n?n.token_no:'–'}</strong></div><p>${w.length?`${t('waiting')}: ${w.map(a=>`<b>${a.token_no}</b>`).join(' ')}`:t('no_wait')}</p></article>`; }).join('')}</section>
   <aside>${rateBoard(P.services,'',{limit:8})}<div class="tvqr">${qrSvg(siteLink(SLUG))}<p>${t('scan_book')}</p></div></aside></main></div>`;
}
