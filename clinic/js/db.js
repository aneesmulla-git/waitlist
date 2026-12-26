/* One set of functions, two places to keep data: Supabase (live) or this browser (demo) */
const LIVE = !!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);
const PUBLIC_CLINIC = ['id','slug','name','tagline','about','address','phone','whatsapp','email','map_url','color','logo','reg_no','reg_expiry','gstin','upi_id','default_lang','booking_on','booking_days','notice','rates_changed_at'];
const OPEN = a => !['cancelled','no_show'].includes(a.status);
const TABLES = ['clinic_doctors','clinic_services','clinic_patients','clinic_appointments','clinic_bills','clinic_price_log','clinic_staff','clinic_visits','clinic_stats'];

const Live = {
  sb:null,
  init(){ this.sb = supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey); },
  async ok(q){ const {data,error} = await q; if(error) throw error; return data; },
  rpc(f,a){ return this.ok(this.sb.rpc(f,a)); },
  async me(){ const {data:{session}} = await this.sb.auth.getSession(); return session ? this.rpc('clinic_me') : null; },
  async login(email,password){ await this.ok(this.sb.auth.signInWithPassword({email,password})); return this.me(); },
  async signup(email,password){ const d = await this.ok(this.sb.auth.signUp({email,password,options:{emailRedirectTo:base()+'#admin'}})); return !!d.session; },
  async reset(email){ await this.ok(this.sb.auth.resetPasswordForEmail(email,{redirectTo:base()+'#admin'})); },
  async setPassword(password){ await this.ok(this.sb.auth.updateUser({password})); },
  async logout(){ await this.sb.auth.signOut(); },
  /* Supabase returns at most 1,000 rows a time, so ask for pages */
  async all(table,f=q=>q,order='id'){ const out=[]; for(let i=0;;i+=1000){ const d=await this.ok(f(this.sb.from(table).select('*')).order(order).range(i,i+999)); out.push(...d); if(d.length<1000) return out; } },
  async load(me){
    const since=addDays(today(),-370), r={}, stamp=since+'T00:00:00Z';
    const jobs = {clinics:this.all('clinics'), clinic_doctors:this.all('clinic_doctors'), clinic_services:this.all('clinic_services'), clinic_patients:this.all('clinic_patients'),
      clinic_appointments:this.all('clinic_appointments',q=>q.gte('date',addDays(today(),-120))), clinic_bills:this.all('clinic_bills',q=>q.gte('created_at',stamp)),
      clinic_price_log:this.all('clinic_price_log'), clinic_staff:me.role==='owner'?this.all('clinic_staff'):[], clinic_stats:this.all('clinic_stats',q=>q.gte('day',since),'day'), clinic_visits:[]};
    await Promise.all(Object.entries(jobs).map(async([k,p])=>r[k]=await p)); return r;
  },
  day(){ return this.all('clinic_appointments',q=>q.gte('date',today())); },
  visits(pid){ return this.all('clinic_visits',q=>q.eq('patient_id',pid)); },
  patientBills(pid){ return this.all('clinic_bills',q=>q.eq('patient_id',pid)); },
  insert(t,row){ return this.ok(this.sb.from(t).insert(row).select().single()); },
  update(t,id,row){ return this.ok(this.sb.from(t).update(row).eq('id',id).select().single()); },
  remove(t,id){ return this.ok(this.sb.from(t).delete().eq('id',id)); },
  site(slug){ return this.rpc('clinic_site',{p_slug:slug}); },
  taken(slug,d,date){ return this.rpc('clinic_taken',{p_slug:slug,p_doctor:d,p_date:date}); },
  book(slug,b){ return this.rpc('clinic_book',{p_slug:slug,p_doctor:b.doctor_id,p_service:b.service_id||null,p_date:b.date,p_time:b.time,p_name:b.name,p_phone:b.phone,p_note:b.note||'',p_lang:LANG}); },
  booking(id){ return this.rpc('clinic_booking',{p_id:id}); },
  cancel(id){ return this.rpc('clinic_cancel',{p_id:id}); },
  board(slug){ return this.rpc('clinic_board',{p_slug:slug}); },
  hit(slug,kind){ this.rpc('clinic_hit',{p_slug:slug,p_kind:kind}).catch(()=>{}); },
  lead(p){ return this.rpc('clinic_lead',{p}); },
  leads(){ return this.all('clinic_leads',q=>q,'created_at'); },
  adminList(){ return this.rpc('clinic_admin_list'); },
  adminCreate(b){ return this.rpc('clinic_admin_create',{p_slug:b.slug,p_name:b.name,p_email:b.email,p_color:b.color,p_plan:b.plan,p_paid_until:b.paid_until||null}); },
  adminUpdate(id,b){ return this.rpc('clinic_admin_update',{p_id:id,p_active:b.active,p_plan:b.plan,p_paid_until:b.paid_until||null}); },
};

const Demo = {
  key:'nirog.demo.v1', s:null, who:null,
  init(){ this.s = store.get(this.key); if(!this.s || this.s.day!==today()) this.reset(); this.who = store.get('nirog.who'); },
  /* Sample days move with the calendar, so the demo never looks stale */
  reset(){ this.s = demoSeed(); const c=this.s.clinics; const st=this.s.clinic_stats=[]; for(let d=-29;d<=0;d++){ const v=26+((d*d*7+d*3)%23+23)%23; st.push({clinic_id:c[0].id,day:addDays(today(),d),views:v,whatsapp:v>>3,calls:v>>4}); }
    this.s.clinic_leads=[{id:uuid(),name:'Dr. Sample Rane',clinic:'Rane Eye Clinic',phone:'910000055521',email:'',city:'Nashik',kind:'Eye clinic',doctors:'1',needs:['Website with fees','Online booking'],budget:'Not decided yet',message:'We have no website today.',wa_ok:true,status:'new',created_at:new Date(Date.now()-7.2e6).toISOString()},{id:uuid(),name:'Dr. Sample Kothari',clinic:'Kothari Children’s Clinic',phone:'910000055522',email:'',city:'Pune',kind:'General clinic',doctors:'2 to 5',needs:['Full clinic software'],budget:'Yearly plan',message:'',wa_ok:true,status:'demo',created_at:new Date(Date.now()-2.6e8).toISOString()}];
    this.save(); },
  save(){ store.set(this.key,this.s); },
  clinic(slug){ return this.s.clinics.find(c=>c.slug===String(slug).toLowerCase()); },
  async me(){ return this.who; },
  enter(role){ this.who = {clinic_id:this.s.clinics[0].id, role, is_admin:role==='owner', email:role+'@example.com'}; store.set('nirog.who',this.who); return this.who; },
  openClinic(id){ this.who={...this.who,clinic_id:id}; store.set('nirog.who',this.who); },
  async logout(){ this.who=null; store.set('nirog.who',null); },
  async load(me){ const r={clinics:this.s.clinics.filter(c=>c.id===me.clinic_id)}; for(const t of TABLES) r[t]=(this.s[t]||[]).filter(x=>x.clinic_id===me.clinic_id); r.clinic_visits=[]; return structuredClone(r); },
  async day(){ return structuredClone(this.s.clinic_appointments.filter(a=>a.clinic_id===this.who.clinic_id&&a.date>=today())); },
  async visits(pid){ return this.who.role==='reception'?[]:structuredClone(this.s.clinic_visits.filter(v=>v.patient_id===pid)); },
  async patientBills(pid){ return structuredClone(this.s.clinic_bills.filter(v=>v.patient_id===pid)); },
  slotBusy(a){ return a.time && OPEN(a) && this.s.clinic_appointments.some(x=>x.id!==a.id&&x.doctor_id===a.doctor_id&&x.date===a.date&&x.time===a.time&&OPEN(x)); },
  token(a){ if(['arrived','in_consult'].includes(a.status)&&!a.token_no) a.token_no=Math.max(0,...this.s.clinic_appointments.filter(x=>x.doctor_id===a.doctor_id&&x.date===a.date).map(x=>x.token_no||0))+1; },
  rate(cid,s,old,now){ if(old!==now) this.s.clinic_price_log.push({id:Date.now()+Math.random(),clinic_id:cid,service_id:s.id,name:s.name,old_price:old,new_price:now,changed_at:new Date().toISOString()}); this.s.clinics.find(c=>c.id===cid).rates_changed_at=new Date().toISOString(); },
  async insert(t,row){
    const cid=this.who?.clinic_id, x={id:uuid(),clinic_id:cid,created_at:new Date().toISOString(),...row}, mine=this.s[t].filter(r=>r.clinic_id===x.clinic_id);
    if(t==='clinic_patients') x.patient_no=Math.max(0,...mine.map(r=>r.patient_no))+1;
    if(t==='clinic_bills') x.bill_no=Math.max(0,...mine.filter(r=>r.kind===x.kind).map(r=>r.bill_no))+1;
    if(t==='clinic_appointments'){ if(this.slotBusy(x)) throw {code:'23505'}; this.token(x); }
    if(t==='clinic_staff'&&this.s[t].some(r=>r.email===x.email)) throw {code:'23505'};
    if(t==='clinic_services') this.rate(cid,x,null,+x.price);
    this.s[t].push(x); this.save(); return structuredClone(x);
  },
  async update(t,id,row){
    const x=this.s[t].find(r=>r.id===id), old={...x};
    if(t==='clinic_appointments'&&this.slotBusy({...x,...row})) throw {code:'23505'};
    Object.assign(x,row); if(t==='clinic_appointments') this.token(x);
    if(t==='clinic_services'&&(+old.price!==+x.price||old.published!==x.published||JSON.stringify(old.name)!==JSON.stringify(x.name))) this.rate(x.clinic_id,x,+old.price,+x.price);
    this.save(); return structuredClone(x);
  },
  async remove(t,id){ const x=this.s[t].find(r=>r.id===id); if(t==='clinic_services') this.rate(x.clinic_id,x,+x.price,null); this.s[t]=this.s[t].filter(r=>r.id!==id);
    if(t==='clinic_patients'){ this.s.clinic_visits=this.s.clinic_visits.filter(v=>v.patient_id!==id); for(const k of ['clinic_bills','clinic_appointments']) this.s[k].forEach(r=>{ if(r.patient_id===id) r.patient_id=null; }); }
    if(t==='clinic_doctors') this.s.clinic_appointments=this.s.clinic_appointments.filter(r=>r.doctor_id!==id);
    this.save(); },
  async site(slug){ const c=this.clinic(slug); if(!c||!c.active) return null; const f=t=>this.s[t].filter(x=>x.clinic_id===c.id);
    return structuredClone({clinic:Object.fromEntries(PUBLIC_CLINIC.map(k=>[k,c[k]])),services:f('clinic_services').filter(s=>s.published).sort((a,b)=>a.sort-b.sort),doctors:f('clinic_doctors').filter(d=>d.active).sort((a,b)=>a.sort-b.sort)}); },
  async taken(slug,d,date){ return this.s.clinic_appointments.filter(a=>a.doctor_id===d&&a.date===date&&a.time&&OPEN(a)).map(a=>a.time); },
  async book(slug,b){ const c=this.clinic(slug); if(this.s.clinic_appointments.filter(a=>a.clinic_id===c.id&&a.phone===b.phone&&a.date>=today()&&['requested','confirmed'].includes(a.status)).length>=3) throw {message:'too_many'};
    const x={...b,id:uuid(),clinic_id:c.id,service_id:b.service_id||null,patient_id:null,status:c.auto_confirm?'confirmed':'requested',token_no:null,source:'web',lang:LANG,created_at:new Date().toISOString()};
    if(this.slotBusy(x)) throw {message:'slot_taken'}; this.s.clinic_appointments.push(x); this.save(); return x.id; },
  async booking(id){ const a=this.s.clinic_appointments.find(x=>x.id===id); if(!a) return null; const q=this.s.clinic_appointments.filter(x=>x.doctor_id===a.doctor_id&&x.date===a.date);
    return {...a,first_name:a.name.split(' ')[0],slug:this.s.clinics.find(c=>c.id===a.clinic_id).slug,serving:Math.max(0,...q.filter(x=>x.status==='in_consult').map(x=>x.token_no))||null,ahead:q.filter(x=>x.status==='arrived'&&x.token_no<a.token_no).length}; },
  async cancel(id){ const a=this.s.clinic_appointments.find(x=>x.id===id); if(['requested','confirmed'].includes(a.status)) a.status='cancelled'; this.save(); },
  async board(slug){ const c=this.clinic(slug); return this.s.clinic_appointments.filter(a=>a.clinic_id===c.id&&a.date===today()&&['arrived','in_consult'].includes(a.status)).sort((a,b)=>a.token_no-b.token_no); },
  hit(slug,kind){ const c=this.clinic(slug); let r=this.s.clinic_stats.find(x=>x.clinic_id===c.id&&x.day===today()); if(!r) this.s.clinic_stats.push(r={clinic_id:c.id,day:today(),views:0,whatsapp:0,calls:0}); r[{view:'views',whatsapp:'whatsapp',call:'calls'}[kind]]++; this.save(); },
  async lead(p){ this.s.clinic_leads.push({...p,id:uuid(),status:'new',created_at:new Date().toISOString()}); this.save(); },
  async leads(){ return structuredClone(this.s.clinic_leads); },
  async adminList(){ return this.s.clinics.map(c=>({...c,owner:this.s.clinic_staff.find(s=>s.clinic_id===c.id&&s.role==='owner')?.email,joined:!!this.s.clinic_staff.find(s=>s.clinic_id===c.id&&s.role==='owner')?.user_id,services:this.s.clinic_services.filter(s=>s.clinic_id===c.id&&s.published).length,appts_30:this.s.clinic_appointments.filter(a=>a.clinic_id===c.id&&a.created_at>new Date(Date.now()-2592e6).toISOString()).length})); },
  async adminCreate(b){ if(this.clinic(b.slug)||this.s.clinic_staff.some(s=>s.email===b.email)) throw {code:'23505'}; const id=uuid(); this.s.clinics.push({id,slug:b.slug,name:{en:b.name},tagline:{},about:{},address:{},notice:{},compliance:{},color:b.color,default_lang:'mr',auto_confirm:false,booking_on:true,booking_days:14,active:true,plan:b.plan,paid_until:b.paid_until||null,rates_changed_at:null,created_at:new Date().toISOString()}); this.s.clinic_staff.push({id:uuid(),clinic_id:id,email:b.email,role:'owner',user_id:null}); this.save(); return id; },
  async adminUpdate(id,b){ Object.assign(this.s.clinics.find(c=>c.id===id),b); this.save(); },
};
const DB = LIVE ? Live : Demo;
