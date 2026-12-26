/* What patients see: the clinic's website, booking, booking status, and the waiting-room screen */
let P = null;            // {clinic, services, doctors} for the clinic being shown
let SLUG = null;
const B = {};            // the booking being filled in
const siteState = {q:'',cat:'all'};

/* The rate board: each row is a three-sided slat, one language per side, like a turning signboard */
function rateBoard(services, name, {act='lang',limit=6}={}){
  const f = LANGS.findIndex(x=>x[0]===LANG);
  return `<section class="board" aria-label="${esc(t('rate_card'))}">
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

/* Pictures made for these sites in Blender. The object follows the kind of clinic, the tint follows its colour. */
const hue = h => { const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), m=Math.max(r,g,b), d=m-Math.min(r,g,b); return !d?210:(60*(m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)+360)%360; };
const tint = c => { const h=hue(c.color||'#1D5C96'); return h>=250||h<30?'p':h>=70&&h<180?'g':'b'; };
const heroArt = c => `img/${/dent|tooth|teeth|smile|ortho/i.test(L(c.name,'en'))?'tooth':'plus'}-${tint(c)}.webp`;
const roomArt = c => `img/room-${tint(c)}.webp`;
const tag = k => `<p class="tag">${t(k)}</p>`;
const heading = k => { const [a,b]=HEADS[k][LI[LANG]]; return `<h2>${a} <span>${b}</span></h2>`; };
/* A clinic's name, with its last word in the clinic's colour */
const nameTitle = n => { const w=n.trim().split(/\s+/), l=w.length>1?w.pop():''; return `<h1${n.length>28?' class="long"':''}>${esc(w.join(' '))}${l?` <span>${esc(l)}</span>`:''}</h1>`; };
const bookPill = () => P.clinic.booking_on&&P.doctors.length?`<button class="btn primary go" data-act="go" data-v="book">${t('book')}</button>`:'';
/* Lets people move between the samples. Never shown on a real clinic's website. */
const demoBar = () => LIVE ? '' : `<div class="demobar"><span>Sample website by ${esc(CONFIG.madeBy)}</span>${[['pune-clinic','Family clinic'],['smile-dental','Dental clinic']].map(([s,n])=>`<button data-act="open-site" data-v="${s}"${s===SLUG?' aria-current="page"':''}>${n}</button>`).join('')}<button data-act="go" data-v="admin">Clinic’s admin panel</button></div>`;
ACT['open-site']=e=>{ B.date=null; go('c-'+e.dataset.v); };
const madeBy = () => CONFIG.madeBy ? `${t('made_by')} ${CONFIG.madeByLink?`<a href="${esc(CONFIG.madeByLink)}" target="_blank" rel="noopener">${esc(CONFIG.madeBy)}</a>`:esc(CONFIG.madeBy)}` : '';

function viewSite(){
  const c=P.clinic, o=openState(), h=clinicHours(P.doctors), cats=[...new Set(P.services.map(s=>s.category))];
  const canBook=c.booking_on&&P.doctors.length, main=[...P.services].sort((a,b)=>a.sort-b.sort), name=L(c.name);
  const wa=c.whatsapp?esc(waLink(c.whatsapp,waHello())):'', tel=c.phone?esc(c.phone.replace(/[^+\d]/g,'')):'';
  const map=L(c.address)?esc(c.map_url||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(L(c.name,'en')+', '+L(c.address,'en'))):'';
  const nav=[L(c.about)&&['about','about'],main.length&&['fees','services_fees'],P.doctors.length&&['doctors','doctors'],['visit','visit_us'],['rights','rights']].filter(Boolean).map(([id,k])=>`<button data-act="scroll" data-v="${id}">${t(k)}</button>`).join('');
  const free=P.doctors.map(d=>nextFree(d)).find(Boolean), hrs=h[dow(today())];
  return `<div class="site">${demoBar()}
  ${siteHead(`<nav class="snav">${nav}</nav>${langSwitch()}${bookPill()}`)}
  ${L(c.notice)?`<p class="notice">${ic('alert')}<span>${esc(L(c.notice))}</span></p>`:''}
  <section class="hero"><div class="heroart"><img src="${heroArt(c)}" alt="" fetchpriority="high"></div><div class="wrap herotext">
    <p class="tag openstate ${o.open?'on':''}"><i></i>${t(o.open?'open_now':'closed_now')}${o.text?`, ${esc(o.text)}`:''}</p>
    ${nameTitle(name)}
    <p class="lead">${esc(L(c.tagline))}</p><div class="row">${canBook?`<button class="btn big primary" data-act="go" data-v="book">${ic('cal')}${t('book')}</button>`:''}${main.length?`<button class="btn big light" data-act="scroll" data-v="fees">${t('see_fees')}</button>`:''}</div></div></section>
  <dl class="wrap facts"><div><dt>${t('today')}</dt><dd>${hrs.length?hrs.map(([a,b])=>`${fmtTime(toHM(a))} – ${fmtTime(toHM(b))}`).join('<br>'):t('closed')}</dd></div>${canBook&&free?`<div><dt>${t('next_free')}</dt><dd>${free}</dd></div>`:''}${main.length?`<div><dt>${esc(L(main[0].name))}</dt><dd>${inr(main[0].price)}</dd></div>`:''}</dl>
  ${L(c.about)?`<section class="band" id="about"><div class="wrap two about"><img src="${esc(c.cover||roomArt(c))}" alt="${c.cover?esc(name):''}" loading="lazy"><div>${tag('about')}${heading('about')}<p>${esc(L(c.about))}</p></div></div></section>`:''}
  ${main.length?`<section class="band panelband"><div class="wrap two"><div>${tag('rate_card')}${heading('board')}</div>${rateBoard(main,`<button data-act="scroll" data-v="fees">${t('see_all_fees')}${ic('right')}</button>`)}</div></section>
  <section class="band" id="fees"><div class="wrap">
    ${tag('services_fees')}<div class="feehead">${heading('fees')}${c.rates_changed_at?`<p class="muted">${t('rates_updated')} ${fmtDate(istDate(c.rates_changed_at),LANG)}</p>`:''}</div>
    <div class="filters"><label class="searchbox">${ic('search')}<input id="svc-q" type="search" placeholder="${t('search_service')}" aria-label="${t('search_service')}" value="${esc(siteState.q)}"></label>
    ${cats.length>1?`<div class="chips">${['all',...cats].map(k=>`<button data-act="site-cat" data-v="${k}" aria-pressed="${siteState.cat===k}">${k==='all'?t('all'):esc(cat(k))}</button>`).join('')}</div>`:''}</div>
    <div class="feegrid"><div class="dial" aria-hidden="true">${ic('rupee')}<div><span>${esc(L(main[0].name))}</span><b>${inr(main[0].price)}</b></div></div>
    <div><div id="feelist">${feeList()}</div><p class="fineprint">${ic('bill')}<span>${t('itemised')}</span></p></div></div></div></section>`:''}
  ${P.doctors.length?`<section class="band tint" id="doctors"><div class="wrap">${tag('doctors')}${heading('doctors')}<div class="docs">${P.doctors.map(d=>{ const free=nextFree(d); return `<article class="doc"><div class="face0">${d.photo?`<img src="${esc(d.photo)}" alt="">`:ic('steth')}</div>
     <div class="docinfo"><h3>${esc(L(d.name))}</h3><p class="sp">${esc(L(d.speciality))}</p>
     <dl>${d.qualification?`<div><dt>${t('qualification')}</dt><dd>${esc(d.qualification)}</dd></div>`:''}${d.reg_no?`<div><dt>${t('reg_no')}</dt><dd>${esc(d.reg_no)}</dd></div>`:''}${free?`<div><dt>${t('next_free')}</dt><dd>${free}</dd></div>`:''}</dl>
     ${canBook?`<button class="btn primary" data-act="book-doc" data-v="${d.id}">${t('book')}</button>`:''}</div></article>`; }).join('')}</div></div></section>`:''}
  ${canBook?`<section class="band"><div class="wrap">${tag('how')}${heading('how')}<ol class="steps">${STEPS.map(([a,b],i)=>`<li><i>${ic(['cal','wa','clock','bill'][i])}</i><b>${a[LI[LANG]]}</b><span>${b[LI[LANG]]}</span></li>`).join('')}</ol></div></section>`:''}
  <section class="band" id="visit"${canBook?' style="padding-top:0"':''}><div class="wrap">${tag('visit_us')}${heading('visit')}<div class="two"><div><address>${esc(L(c.address))}</address><div class="contact">
      ${tel?`<a href="tel:${tel}" data-hit="call">${ic('phone')}${esc(c.phone)}</a>`:''}${wa?`<a data-hit="whatsapp" target="_blank" rel="noopener" href="${wa}">${ic('wa')}${t('whatsapp')}</a>`:''}
      ${map?`<a target="_blank" rel="noopener" href="${map}">${ic('pin')}${t('directions')}</a>`:''}${c.email?`<a href="mailto:${esc(c.email)}">${ic('bill')}${esc(c.email)}</a>`:''}</div></div>
    <div class="hourcard"><table class="hours" aria-label="${t('timings')}">${[1,2,3,4,5,6,0].map(d=>`<tr class="${d===dow(today())?'now':''}"><th scope="row">${DAYS[LANG][d]}</th><td>${h[d].length?h[d].map(([a,b])=>`<span>${fmtTime(toHM(a))} – ${fmtTime(toHM(b))}</span>`).join(' '):t('closed')}</td></tr>`).join('')}</table></div></div></div></section>
  <section class="band tint" id="faq"><div class="wrap two"><div>${tag('questions')}${heading('questions')}<p class="notice">${ic('alert')}<span>${t('emergency')}</span></p></div><div class="faq">${QUESTIONS.filter((x,i)=>canBook||(i!==0&&i!==3)).map(([q,a])=>`<details><summary>${q[LI[LANG]]}${ic('plus')}</summary><p>${a[LI[LANG]]}</p></details>`).join('')}</div></div></section>
  <section class="band" id="rights"><div class="wrap two"><div>${tag('rights')}${heading('rights')}</div><ul class="rights">${RIGHTS.map(r=>`<li>${ic('check')}${r[LI[LANG]]}</li>`).join('')}</ul></div></section>
  ${canBook?`<section class="panelband callout"><div class="wrap"><h2 class="big">${HEADS.book[LI[LANG]].join(' ')}</h2><button class="btn big primary" data-act="go" data-v="book">${ic('cal')}${t('book')}</button></div></section>`:''}
  <footer class="sfoot"><div class="wrap"><div class="footcols"><div><span class="brandline">${logoMark(c)}<b>${esc(name)}</b></span><p>${esc(L(c.address))}${c.reg_no?`<br>${t('reg_no')} ${esc(c.reg_no)}`:''}</p></div><div><p>${t('explore')}</p>${nav}</div>
    <div><p>${t('contact')}</p>${tel?`<a href="tel:${tel}" data-hit="call">${esc(c.phone)}</a>`:''}${wa?`<a data-hit="whatsapp" target="_blank" rel="noopener" href="${wa}">${t('whatsapp')}</a>`:''}${map?`<a target="_blank" rel="noopener" href="${map}">${t('directions')}</a>`:''}</div>
    <div><p>${t('staff')}</p><button data-act="go" data-v="admin">${t('staff_login')}</button></div></div>
    <div class="footend"><p>© ${today().slice(0,4)} ${esc(name)}</p><p>${madeBy()}</p></div></div></footer>
  ${wa?`<a class="wafab" data-hit="whatsapp" target="_blank" rel="noopener" aria-label="${t('whatsapp')}" href="${wa}">${ic('wa')}</a>`:''}
  <div class="mobar">${canBook?`<button class="btn primary" data-act="go" data-v="book">${ic('cal')}${t('book_short')}</button>`:''}${wa?`<a class="btn" data-hit="whatsapp" target="_blank" rel="noopener" href="${wa}">${ic('wa')}${t('whatsapp')}</a>`:''}${tel?`<a class="btn" data-hit="call" href="tel:${tel}">${ic('phone')}${t('call')}</a>`:''}</div></div>`;
}
/* The card beside the list shows whichever fee is being pointed at; the opening picture leans a little with the pointer */
document.addEventListener('pointerover',e=>{ const li=e.target.closest?.('#feelist li'), d=$('.dial'); if(!li||!d) return; $('b',d).textContent=$('b',li).textContent; $('span',d).textContent=$('span',li).textContent; });
document.addEventListener('pointermove',e=>{ const a=$('.heroart'); if(!a||e.pointerType!=='mouse'||scrollY>innerHeight||matchMedia('(prefers-reduced-motion: reduce)').matches) return; a.style.setProperty('--px',(.5-e.clientX/innerWidth)*22); a.style.setProperty('--py',(.5-e.clientY/innerHeight)*14); },{passive:true});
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
