/* The website that sells the product to clinics */
let demoPrice = 500;
const DEMO_ROWS = ['Consultation','Follow-up visit','Blood test','ECG'].map((en,i)=>({name:TEMPLATES.find(x=>x.name.en===en).name,price:[500,300,450,350][i]}));
const salesWa = msg => waLink(CONFIG.salesWhatsApp, msg);
const OFFERS = [
 ['A website for your clinic','Fees, doctors, timings, map and patient rights on one fast page that works on any phone. You get your own link and QR code.','globe'],
 ['Fees in three languages','Patients switch between Marathi, Hindi and English with one tap. Change a price once and every language updates.','rupee'],
 ['Booking that ends in WhatsApp','Patients pick a doctor and a free time, then send the request to your WhatsApp. Two people can never get the same time.','cal'],
 ['A calm waiting room','Give tokens at the desk. Patients see their place in the queue on their phone or on your TV.','tv'],
 ['Itemised bills in seconds','Bills are built from your published fees, printed in the patient’s language, with a UPI code to pay. You’re warned before charging above the rate card.','bill'],
 ['Records and prescriptions','Each visit’s notes, medicines and next visit date in one place. Reception can’t open medical notes.','steth'],
 ['Follow-up reminders','See who is due for a follow-up and send a ready-written WhatsApp message in their language.','wa'],
 ['Clear reports','Collections, busiest services, missed visits, website visitors and bookings. Download them for your accountant.','chart'],
];
const FAQS = [
 ['Is a website now compulsory for clinics in Maharashtra?','We won’t tell you that it is. The Maharashtra Clinical Establishments Bill, 2026 was passed by both Houses in December 2026. It asks clinics to display fees in Marathi, Hindi and English and to publish them on their website. When this page was written, no start date had been found, and it wasn’t settled whether a clinic without a website must make one. Please check the official Gazette.'],
 ['We already have a website. Can we use this?','Yes. Link your fees and booking pages from your current site, or replace the old site with this one.'],
 ['Will this bring us more patients?','Nobody can promise that honestly, and we don’t. What it does is make your fees, timings and booking easy to find, and give your front desk a smoother day. You can also see how many people visit and book.'],
 ['What can a doctor’s website show?','Facts: names, qualifications, registration numbers, services, fees and timings. Your site has places for all of these. It has no sections for patient testimonials, before-and-after photos or offers, because the National Medical Commission’s October 2026 guidelines restrict them. Dentists and AYUSH doctors should check their own council’s rules.'],
 ['Do WhatsApp messages go out by themselves?','Messages are written for you, and your staff tap send. That costs nothing per message. Fully automatic messages need Meta’s paid WhatsApp Business service, patient consent and approved templates, and can be added as a separate project.'],
 ['Who owns our data?','You do. You can download your patients, bills and appointments at any time. Every clinic’s records are kept separate.'],
 ['Do we need new computers?','No. It opens in the browser on the phone, tablet or computer you already have.'],
];
const KINDS=['General clinic','Dental clinic','Child clinic','Eye clinic','Skin clinic','Physiotherapy','Diagnostic centre','Hospital','Other'];
const NEEDS=['Website with fees','Online booking','Full clinic software','Improve our current website','Automatic WhatsApp messages'];
function viewSales(){
  const plans=CONFIG.plans||PLANS;
  LANG = LANG||'mr';
  return `<div class="sales">
  <header class="shead"><button class="brandline" data-act="top">${logoMark({})}<b>${esc(CONFIG.productName)}</b></button><nav class="snav">${[['offers','What you get'],['demos','Live demos'],['plans','Plans'],['faq','Questions']].map(([a,b])=>`<button data-act="scroll" data-v="${a}">${b}</button>`).join('')}</nav><button class="btn small" data-act="go" data-v="admin">Sign in</button></header>
  <section class="hero"><div class="wrap herogrid"><div class="herotext"><h1>Your clinic’s fees, bookings and bills, in every patient’s language</h1>
    <p class="lead">A website your patients can read and software your front desk can run, made for clinics in Maharashtra.</p>
    <div class="row"><button class="btn big sun" data-act="scroll" data-v="enquire">Book a free demo</button><button class="btn big line" data-act="scroll" data-v="demos">Try it now</button></div></div>
    <div class="trial">${rateBoard(DEMO_ROWS.map((r,i)=>i?r:{...r,price:demoPrice}),'',{act:'demo-lang',limit:4})}
      <div class="desk"><label for="demo-price">Consultation fee, as your staff would change it</label><div><button type="button" data-act="demo-step" data-v="-50" aria-label="Lower by 50">−</button><input id="demo-price" inputmode="numeric" value="${demoPrice}" maxlength="6"><button type="button" data-act="demo-step" data-v="50" aria-label="Raise by 50">+</button></div></div></div>
  </div></section>
  <section class="band" id="offers"><div class="wrap"><h2>One system, from the first search to the paid bill</h2><div class="offers">${OFFERS.map(([a,b,i])=>`<article>${ic(i)}<h3>${a}</h3><p>${b}</p></article>`).join('')}</div></div></section>
  <section class="band sunband" id="demos"><div class="wrap"><h2>Open the real thing</h2><p class="lead">${LIVE?'These open live clinics.':'Both clinics below are samples. Everything works, and what you type stays in this browser.'}</p>
   <div class="demos">${(CONFIG.demoClinics||(LIVE?[]:[['pune-clinic','A family clinic’s website','See fees, switch language, book a visit','family'],['smile-dental','A dental clinic’s website','The same system in another clinic’s colours','dental']])).map(([s,a,b,pic])=>`<button data-act="open-site" data-v="${esc(s)}">${pic?`<img src="img/${esc(pic)}.jpg" alt="" width="1200" height="750" loading="lazy">`:''}<b>${esc(a)}</b><small>${esc(b)}</small></button>`).join('')}
   ${LIVE?'':`<button data-act="demo-enter" data-v="owner"><img src="img/screens.jpg" alt="" width="1200" height="750" loading="lazy"><b>The clinic’s own screens</b><small>Queue, fees, bills, records and reports</small></button>`}</div></div></section>
  <section class="band"><div class="wrap two"><div><h2>Set up with you, not handed to you</h2><p class="lead">Bring your current rate card, even a photo of it.</p></div>
   <ol class="steps"><li><b>We listen</b><span>A short call about your doctors, timings and services.</span></li><li><b>We set it up</b><span>Your fees in three languages, your colours, your doctors and your link.</span></li><li><b>Your team tries it</b><span>We train reception and the doctor on a normal day’s work.</span></li><li><b>We stay on</b><span>Fixes, updates and help on WhatsApp after you go live.</span></li></ol></div></section>
  <section class="band deep"><div class="wrap two"><div><h2>Get ready for the new fee display rules, calmly</h2><p>Maharashtra’s Clinical Establishments Bill, 2026 has been passed by both Houses. Check the official Gazette for its start date before you act on it.</p></div>
   <ul class="rights"><li>${ic('check')}Fees shown in Marathi, Hindi and English</li><li>${ic('check')}The same fees on your website and at reception</li><li>${ic('check')}A printed rate card, with a warning when it’s out of date</li><li>${ic('check')}Itemised bills and written estimates</li><li>${ic('check')}Reminders before registrations and certificates expire</li></ul></div></section>
  <section class="band" id="plans"><div class="wrap"><h2>Pick what your clinic needs</h2><div class="plans">${plans.map((p,i)=>`<article class="${i===1?'main':''}"><h3>${esc(p.name)}</h3><p class="price">${p.price?esc(p.price):'Ask for a quote'}</p><p>${esc(p.for)}</p><ul>${p.has.map(x=>`<li>${ic('check')}${esc(x)}</li>`).join('')}</ul><button class="btn ${i===1?'primary':''}" data-act="pick-plan" data-v="${esc(p.name)}">Ask about ${esc(p.name)}</button></article>`).join('')}</div><p class="muted">Your own web address, paid messaging services and taxes are charged separately.</p></div></section>
  <section class="band tint" id="faq"><div class="wrap two"><h2>Questions clinics ask</h2><div class="faq">${FAQS.map(([q,a])=>`<details><summary>${q}${ic('down')}</summary><p>${a}</p></details>`).join('')}</div></div></section>
  <section class="band sunband" id="enquire"><div class="wrap two"><div><h2>Book a free demo</h2><p class="lead">Tell us about your clinic. We’ll show you the system with your own fees in it.</p><h3>What you’ll see</h3><ul class="seen">${['Your rate card in Marathi, Hindi and English','A patient booking a visit from a phone','The queue moving, and a bill printed from it'].map(x=>`<li>${ic('check')}${x}</li>`).join('')}</ul></div>
   <form data-form="lead" class="leadform" novalidate><div class="grid2">${field('Your name','name','','id="l-name" autocomplete="name" maxlength="80"')}${field('WhatsApp number','phone','','id="l-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16"')}${field('Clinic name','clinic','','id="l-clinic" autocomplete="organization" maxlength="120"')}${field('City or area','city','','id="l-city" maxlength="80"')}
    <label class="f"><span>Type of clinic</span><select name="kind" id="l-kind">${opt(KINDS.map(x=>[x,x]))}</select></label><label class="f"><span>Number of doctors</span><select name="doctors" id="l-doctors">${opt(['1','2 to 5','6 or more'].map(x=>[x,x]))}</select></label>${field('Email (optional)','email','','id="l-email" type="email" autocomplete="email" maxlength="120"')}<label class="f"><span>Plan you have in mind</span><select name="budget" id="l-budget">${opt([...plans.map(p=>[p.name,p.name]),['Not decided yet','Not decided yet']],'Not decided yet')}</select></label></div>
    <fieldset><legend>What do you need?</legend><div class="ticks">${NEEDS.map((n,i)=>`<label><input type="checkbox" name="needs" value="${n}" id="l-need${i}"><span>${n}</span></label>`).join('')}</div></fieldset>
    <label class="f"><span>Anything else (optional)</span><textarea name="message" id="l-message" rows="3" maxlength="1000"></textarea></label>
    <label class="tick"><input type="checkbox" name="ok" id="l-ok"><span>You may contact me about this enquiry. <button type="button" class="textbtn" data-act="privacy">Privacy notice</button></span></label>
    <label class="tick"><input type="checkbox" name="wa_ok" id="l-wa"><span>You may also message me on WhatsApp. (optional)</span></label>
    <p class="formerr" role="alert"></p><button class="btn primary big">Send enquiry</button></form></div></section>
  <footer class="sfoot"><div class="wrap"><p><b>${esc(CONFIG.productName)}</b><br>Clinic websites and software</p><p><button class="textbtn" data-act="privacy">Privacy notice</button> <button class="textbtn" data-act="go" data-v="admin">Clinic sign in</button></p></div></footer></div>`;
}
/* Change names, prices and contents here, or set CONFIG.plans. An empty price shows "Ask for a quote". */
const PLANS=[
 {name:'Website',price:'',for:'For a clinic that needs its fees and booking online.',has:['Clinic website in three languages','Fees you can change yourself','Online booking and WhatsApp','QR code and printed rate card','Set-up and training']},
 {name:'Complete clinic',price:'',for:'For a clinic that wants the front desk and records on it too.',has:['Everything in Website','Token queue and waiting-room screen','Patient records and prescriptions','Itemised bills, estimates and UPI codes','Follow-up reminders, reports and readiness checklist']},
 {name:'Custom',price:'',for:'For hospitals, chains and special needs.',has:['Everything in Complete clinic','Your own web address','Automatic WhatsApp messages','Custom design and motion','Connection to your other systems']}];
function demoSet(v){ demoPrice=Math.max(0,Math.min(999999,+String(v).replace(/\D/g,'')||0)); const s=$('.trial .slat'); $$('.face b',s).forEach(b=>b.textContent=inr(demoPrice)); s.classList.remove('blink'); void s.offsetWidth; s.classList.add('blink'); }
Object.assign(ACT,{
  top:()=>scrollTo({top:0,behavior:'smooth'}),
  'demo-lang':e=>{ LANG=e.dataset.v; $$('[data-act=demo-lang]').forEach(b=>b.setAttribute('aria-pressed',b===e)); $('.board header b').textContent=t('rate_card'); turnBoards(); },
  'demo-step':e=>{ demoSet(Math.max(0,demoPrice+ +e.dataset.v)); $('#demo-price').value=demoPrice; },
  'open-site':e=>{ B.date=null; go('c-'+e.dataset.v); },
  'pick-plan':e=>{ $('#l-budget').value=e.dataset.v; $('#enquire').scrollIntoView({behavior:'smooth'}); },
  privacy:()=>modal(`${mHead('Privacy notice')}<div class="mbody prose"><p>This notice covers enquiries sent from this page.</p><h3>What we collect</h3><p>The name, phone number, clinic details and message you type in the form. The page sets no advertising cookies.</p><h3>Why</h3><p>Only to answer your enquiry and arrange a demo. We message you on WhatsApp only if you ticked that box.</p><h3>Who sees it</h3><p>Our own team. We don’t sell it or share it for marketing.</p><h3>Your choices</h3><p>Ask us at any time to show, correct or delete your details.</p></div>`),
});
FORM.lead = async (v,f) => { const err=m=>$('.formerr',f).textContent=m;
  if(!v.name.trim()){ f.elements.name.focus(); return err('Enter your name.'); } if(!okPhone(v.phone)){ f.phone.focus(); return err('Enter a 10-digit mobile number.'); } if(!v.ok) return err('Tick the box so we may contact you.');
  const needs=new FormData(f).getAll('needs'), p={name:v.name.trim(),clinic:v.clinic.trim(),phone:cleanPhone(v.phone),email:v.email.trim(),city:v.city.trim(),kind:v.kind,doctors:v.doctors,needs,budget:v.budget,message:v.message.trim(),wa_ok:!!v.wa_ok};
  try { await DB.lead(p); } catch(e){ return err('Your enquiry was not sent. Check your connection and try again.'); }
  f.outerHTML=`<div class="leadform sent" role="status">${ic('check')}<h3>Thank you, ${esc(p.name)}</h3><p>We have your details${LIVE?' and will contact you to arrange the demo':'. In this demo, the enquiry appears under My clinics'}.</p>${CONFIG.salesWhatsApp?`<a class="btn wa big" target="_blank" rel="noopener" href="${esc(salesWa(`Hello, I am ${p.name}${p.clinic?' from '+p.clinic:''}. I would like a demo.`))}">${ic('wa')}Message us on WhatsApp now</a>`:''}</div>`; };
