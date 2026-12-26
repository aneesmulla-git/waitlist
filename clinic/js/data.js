/* Ready-made services with checked names in three languages: [category, English, Hindi, Marathi, can be booked] */
const TEMPLATES = [
 ['consult','Consultation','परामर्श','तपासणी शुल्क',1],['consult','Follow-up visit','पुनः जाँच','पुनर्तपासणी',1],
 ['consult','Specialist consultation','विशेषज्ञ परामर्श','तज्ज्ञ डॉक्टरांचा सल्ला',1],['consult','Emergency consultation','आपातकालीन परामर्श','आपत्कालीन तपासणी'],
 ['consult','Home visit','घर पर जाँच','घरी भेट'],['consult','Video consultation','वीडियो परामर्श','व्हिडिओ सल्ला',1],['consult','Child consultation','बाल रोग परामर्श','बालरोग तपासणी',1],
 ['consult','Pregnancy check-up','गर्भावस्था जाँच','गरोदरपण तपासणी',1],
 ['test','Blood test','रक्त जाँच','रक्त तपासणी',1],['test','Complete blood count (CBC)','संपूर्ण रक्त गणना (CBC)','संपूर्ण रक्त गणना (CBC)'],['test','Blood sugar','ब्लड शुगर जाँच','रक्तातील साखर तपासणी',1],
 ['test','HbA1c','HbA1c जाँच','HbA1c तपासणी'],['test','Thyroid profile','थायरॉइड जाँच','थायरॉइड तपासणी'],['test','Lipid profile','लिपिड प्रोफ़ाइल','लिपिड प्रोफाइल'],
 ['test','Urine test','मूत्र जाँच','लघवी तपासणी'],['test','ECG','ईसीजी','ईसीजी',1],['test','X-ray','एक्स-रे','एक्स-रे'],['test','Sonography','सोनोग्राफ़ी','सोनोग्राफी'],
 ['test','Dengue test','डेंगू जाँच','डेंग्यू तपासणी'],['test','Malaria test','मलेरिया जाँच','मलेरिया तपासणी'],['test','Eye test','आँखों की जाँच','डोळ्यांची तपासणी',1],['test','Hearing test','श्रवण जाँच','श्रवण तपासणी',1],
 ['procedure','Injection','इंजेक्शन','इंजेक्शन'],['procedure','IV drip','सलाइन','सलाईन'],['procedure','Dressing (small)','ड्रेसिंग (छोटी)','ड्रेसिंग (लहान)'],['procedure','Dressing (large)','ड्रेसिंग (बड़ी)','ड्रेसिंग (मोठी)'],
 ['procedure','Stitches','टाँके लगाना','टाके घालणे'],['procedure','Stitch removal','टाँके निकालना','टाके काढणे'],['procedure','Nebulisation','नेबुलाइज़ेशन','नेब्युलायझेशन'],['procedure','Plaster','प्लास्टर','प्लास्टर'],
 ['procedure','Ear cleaning','कान की सफ़ाई','कान साफ करणे'],['procedure','Day-care bed (per hour)','डे-केयर बेड (प्रति घंटा)','डे-केअर बेड (प्रति तास)'],
 ['dental','Dental check-up','दाँतों की जाँच','दातांची तपासणी',1],['dental','Teeth cleaning','दाँतों की सफ़ाई','दातांची स्वच्छता',1],['dental','Tooth filling','दाँत में फ़िलिंग','दातात फिलिंग',1],
 ['dental','Tooth removal','दाँत निकालना','दात काढणे'],['dental','Root canal treatment','रूट कैनाल उपचार','रूट कॅनॉल उपचार',1],['dental','Dental crown','दाँत की कैप','दाताची कॅप'],['dental','Dental implant','डेंटल इम्प्लांट','डेंटल इम्प्लांट'],
 ['dental','Braces','दाँतों के ब्रेसेस','दातांचे ब्रेसेस',1],['dental','Teeth whitening','दाँत चमकाना','दात उजळवणे',1],['dental','Dental X-ray','दाँत का एक्स-रे','दाताचा एक्स-रे'],
 ['vaccine','Flu vaccine','फ़्लू का टीका','फ्लूची लस',1],['vaccine','Tetanus injection','टिटनेस का इंजेक्शन','धनुर्वाताचे इंजेक्शन'],['vaccine','Hepatitis B vaccine','हेपेटाइटिस बी का टीका','हिपॅटायटिस बी लस',1],['vaccine','Typhoid vaccine','टाइफ़ॉइड का टीका','टायफॉइडची लस',1],
 ['physio','Physiotherapy session','फ़िज़ियोथेरेपी सत्र','फिजिओथेरपी सत्र',1],
 ['other','Medical certificate','चिकित्सा प्रमाणपत्र','वैद्यकीय प्रमाणपत्र'],['other','Fitness certificate','फ़िटनेस प्रमाणपत्र','फिटनेस प्रमाणपत्र'],['other','Copy of medical records','मेडिकल रिकॉर्ड की प्रति','वैद्यकीय नोंदींची प्रत'],
].map(([category,en,hi,mr,b])=>({category,name:{en,hi,mr},bookable:!!b}));

/* Things a clinic keeps ready. "auto" ones are checked by the app itself. */
const CHECKS = [
 ['rates3','Every published fee is named in Marathi, Hindi and English','auto'],
 ['web','Fees are live on your clinic website','auto'],
 ['printed','The printed rate card at reception matches today’s fees','printed'],
 ['reg','Registration number is shown and not expired','auto'],
 ['docs','Each doctor’s qualification and registration number is shown','auto'],
 ['itemised','Bills list every item with its rate','auto'],
 ['charter','Patient rights charter is displayed at the clinic','manual'],
 ['cert','Registration certificate is displayed at the clinic','manual'],
 ['consent','Consent forms are kept for tests and procedures','manual'],
 ['bmw','Bio-medical waste authorisation','expiry'],
 ['fire','Fire safety certificate, if it applies to you','expiry'],
 ['emergency','Emergency and referral steps are written down for staff','manual'],
];

/* ---------- Sample data for demo mode ---------- */
function demoSeed(){
  const id = () => uuid(), day = n => addDays(today(), n);
  const iso = (d,h,m=0) => new Date(Date.parse(d+'T00:00:00Z') - 330*60000 + (h*60+m)*60000).toISOString();
  const pick = en => TEMPLATES.find(x=>x.name.en===en);
  const mk = (cid,list) => list.map(([en,price],i)=>({id:id(),clinic_id:cid,...structuredClone(pick(en)),price,published:true,sort:i,updated_at:iso(day(-20),11)}));
  const A = id(), B = id();
  const S = {'1':[['10:00','13:00'],['17:30','20:30']]}; for(const d of [2,3,4,5,6]) S[d]=S[1];
  const S2 = {'1':[['11:00','14:00']],'3':[['11:00','14:00']],'5':[['11:00','14:00'],['18:00','20:00']],'0':[['10:00','12:00']],'6':[['11:00','14:00'],['18:00','20:00']]};
  const S3 = {}; for(const d of [1,2,3,4,5,6]) S3[d]=[['10:00','14:00'],['16:00','20:00']];
  const base = {logo:null,cover:null,gstin:'',default_lang:'mr',auto_confirm:false,booking_on:true,booking_days:14,notice:{},active:true,map_url:'',email:''};
  const clinics = [
   {...base,id:A,slug:'pune-clinic',name:{en:'Sahyadri Family Clinic',hi:'सह्याद्रि फ़ैमिली क्लिनिक',mr:'सह्याद्री फॅमिली क्लिनिक'},
    tagline:{en:'Family medicine and child care, with every fee shown before you visit.',hi:'परिवार और बच्चों का इलाज। हर शुल्क आने से पहले ही देखें।',mr:'कुटुंब आणि बालकांसाठी उपचार. प्रत्येक शुल्क येण्याआधीच पाहा.'},
    about:{en:'A neighbourhood clinic for the whole family, from newborns to grandparents. We explain every treatment in plain words, show every fee in advance and keep your records safe for your next visit.',hi:'पूरे परिवार के लिए आपके मोहल्ले का क्लिनिक, नवजात शिशुओं से लेकर दादा-दादी तक। हम हर इलाज आसान शब्दों में समझाते हैं, हर शुल्क पहले से दिखाते हैं और आपके रिकॉर्ड सुरक्षित रखते हैं।',mr:'नवजात बाळांपासून आजी-आजोबांपर्यंत, संपूर्ण कुटुंबासाठी तुमच्या परिसरातील क्लिनिक. आम्ही प्रत्येक उपचार सोप्या शब्दांत समजावतो, प्रत्येक शुल्क आधीच दाखवतो आणि तुमच्या नोंदी सुरक्षित ठेवतो.'},address:{en:'Sample address, Karve Road, Kothrud, Pune 411038',hi:'नमूना पता, कर्वे रोड, कोथरूड, पुणे 411038',mr:'नमुना पत्ता, कर्वे रोड, कोथरूड, पुणे ४११०३८'},
    phone:'+91 00000 55501',whatsapp:'910000055501',color:'#0B5563',reg_no:'SAMPLE/PN/0142',reg_expiry:day(48),upi_id:'sample@upi',plan:'yearly',paid_until:day(210),
    compliance:{printed:{at:iso(day(-6),10)},charter:{done:true},cert:{done:true},bmw:{date:day(160)}},rates_changed_at:iso(day(-2),12),created_at:iso(day(-150),10)},
   {...base,id:B,slug:'smile-dental',name:{en:'Deccan Dental Studio',hi:'डेक्कन डेंटल स्टूडियो',mr:'डेक्कन डेंटल स्टुडिओ'},
    tagline:{en:'Gentle dental care for all ages, by appointment.',hi:'हर उम्र के लिए आरामदायक दंत उपचार, अपॉइंटमेंट पर।',mr:'सर्व वयोगटांसाठी सौम्य दंत उपचार, अपॉइंटमेंटनुसार.'},
    about:{en:'A dental clinic that works by appointment, so you are not kept waiting. We show you what we see, talk through the choices and give a written estimate before any treatment.',hi:'अपॉइंटमेंट पर चलने वाला दंत क्लिनिक, ताकि आपको इंतज़ार न करना पड़े। हम जाँच में जो दिखता है वह आपको दिखाते हैं, विकल्प समझाते हैं और इलाज से पहले लिखित अनुमान देते हैं।',mr:'अपॉइंटमेंटनुसार चालणारे दंत क्लिनिक, म्हणजे तुम्हाला वाट पाहावी लागत नाही. तपासणीत जे दिसते ते आम्ही तुम्हाला दाखवतो, पर्याय समजावतो आणि उपचारापूर्वी लेखी अंदाजपत्रक देतो.'},address:{en:'Sample address, FC Road, Shivajinagar, Pune 411005',hi:'नमूना पता, एफ़सी रोड, शिवाजीनगर, पुणे 411005',mr:'नमुना पत्ता, एफसी रोड, शिवाजीनगर, पुणे ४११००५'},
    phone:'+91 00000 55502',whatsapp:'910000055502',color:'#6A2C70',reg_no:'SAMPLE/PN/0377',reg_expiry:day(400),upi_id:'sample@upi',plan:'trial',paid_until:day(9),compliance:{},rates_changed_at:iso(day(-12),12),created_at:iso(day(-12),10)}];
  const doc = (cid,sort,en,hi,mr,sen,shi,smr,q,r,schedule,slot_minutes,leaves=[]) => ({id:id(),clinic_id:cid,sort,name:{en,hi,mr},speciality:{en:sen,hi:shi,mr:smr},qualification:q,reg_no:r,schedule,slot_minutes,leaves,active:true,photo:null});
  const doctors = [
   doc(A,0,'Dr. Anjali Deshpande','डॉ. अंजलि देशपांडे','डॉ. अंजली देशपांडे','Family physician','फ़ैमिली फ़िज़िशियन','फॅमिली फिजिशियन','MBBS, MD (Medicine)','SAMPLE-10421',{...S,'0':[['10:00','12:00']]},15),
   doc(A,1,'Dr. Rohan Kulkarni','डॉ. रोहन कुलकर्णी','डॉ. रोहन कुलकर्णी','Child specialist','बाल रोग विशेषज्ञ','बालरोग तज्ज्ञ','MBBS, DCH','SAMPLE-11873',{...S2,'2':S2[1],'4':S2[1]},20,[day(4)]),
   doc(B,0,'Dr. Meera Joshi','डॉ. मीरा जोशी','डॉ. मीरा जोशी','Dentist','दंत चिकित्सक','दंतवैद्य','BDS, MDS','SAMPLE-20316',S3,30)];
  const services = [...mk(A,[['Consultation',500],['Follow-up visit',300],['Child consultation',600],['Home visit',1200],['Blood test',450],['Blood sugar',100],['HbA1c',550],['Thyroid profile',600],['ECG',350],['Urine test',150],['Injection',100],['Dressing (small)',200],['Nebulisation',250],['Stitches',900],['Flu vaccine',1800],['Tetanus injection',150],['Medical certificate',200],['Copy of medical records',50]]),
   ...mk(B,[['Dental check-up',400],['Teeth cleaning',1500],['Tooth filling',1200],['Root canal treatment',5500],['Tooth removal',1000],['Dental crown',6000],['Braces',45000],['Dental X-ray',200]])];
  const sv = en => services.find(s=>s.clinic_id===A&&s.name.en===en);
  const names = [['Sunita Pawar','F',1968],['Imran Shaikh','M',1985],['Kavya Nair','F',2019],['Ganesh Jadhav','M',1959],['Pooja Bhosale','F',1992],['Aarav Mehta','M',2021],['Farida Khan','F',1974],['Vikas Shinde','M',1980],['Lata Gokhale','F',1951],['Rahul Verma','M',1996],['Sneha Patil','F',2017],['Dilip More','M',1963],['Neha Agarwal','F',1989],['Suresh Kamble','M',1971],['Anita D’Souza','F',1983],['Omkar Sawant','M',2015]];
  const patients = names.map(([name,sex,birth_year],i)=>({id:id(),clinic_id:A,patient_no:i+1,name,sex,birth_year,phone:'9100000555'+String(10+i),address:'',lang:['mr','hi','en','mr'][i%4],follow_up:i===3?day(0):i===8?day(1):i===11?day(-1):i===6?day(5):null,created_at:iso(day(-90+i*5),11)}));
  const appointments=[], bills=[], visits=[]; let no=0;
  const bill=(p,items,d,h,mode,doctor,paidPart=1,x={})=>{ const its=items.map(en=>({service_id:sv(en).id,name:sv(en).name,qty:1,price:sv(en).price,listed:sv(en).price})); const total=its.reduce((s,i)=>s+i.price,0), paid=Math.round(total*paidPart);
    bills.push({id:id(),clinic_id:A,kind:'bill',bill_no:++no,patient_id:p.id,patient_name:p.name,phone:p.phone,doctor_id:doctor.id,items:its,discount:0,total,paid,payments:paid?[{amount:paid,mode,at:iso(d,h)}]:[],void:false,consent_note:'',lang:p.lang,created_at:iso(d,h),...x}); };
  const mixes=[['Consultation'],['Follow-up visit'],['Consultation','Blood sugar'],['Child consultation'],['Consultation','ECG'],['Consultation','Injection'],['Child consultation','Nebulisation'],['Follow-up visit','HbA1c'],['Consultation','Blood test'],['Flu vaccine'],['Dressing (small)'],['Consultation','Thyroid profile']];
  const modes=['UPI','Cash','UPI','Card','UPI','Cash'];
  for(let d=-29; d<0; d++){ const wd=dow(day(d)), n=wd===0?3:6+((d*7+wd*3)%5+5)%5;
    for(let i=0;i<n;i++){ const k=Math.abs(d*5+i*3), p=patients[k%patients.length], mix=mixes[(k*7+i)%mixes.length], dr=mix[0].startsWith('Child')?doctors[1]:doctors[0], h=10+(i*2)%10;
      bill(p,mix,day(d),h,modes[k%6],dr);
      appointments.push({id:id(),clinic_id:A,doctor_id:dr.id,service_id:sv(mix[0]).id,patient_id:p.id,name:p.name,phone:p.phone,date:day(d),time:null,status:i===4&&d%3===0?'no_show':'done',token_no:i+1,source:i%3?'desk':'web',lang:p.lang,note:'',created_at:iso(day(d),9)}); } }
  const D=doctors[0],C=doctors[1];
  /* Today: always mid-morning busy, whatever the real time is */
  const tslots=daySlots(D,day(0)).length?daySlots(D,day(0)):['10:00','10:15','10:30','10:45','11:00','11:15','11:30','11:45'];
  const tslotsC=daySlots(C,day(0)).length?daySlots(C,day(0)):['11:00','11:20','11:40','12:00'];
  [[0,D,0,'done',1,'Consultation'],[1,D,1,'done',2,'Follow-up visit'],[3,D,2,'in_consult',3,'Follow-up visit'],[4,D,3,'arrived',4,'Consultation'],[7,D,4,'arrived',5,'Consultation'],[2,C,0,'arrived',1,'Child consultation'],[8,D,6,'confirmed',null,'Consultation'],[5,C,1,'confirmed',null,'Child consultation'],[12,D,7,'requested',null,'Consultation','Fever for two days'],[10,C,2,'requested',null,'Child consultation','School vaccination record']]
   .forEach(([pi,dr,sl,status,token_no,s,note])=>{const p=patients[pi];appointments.push({id:id(),clinic_id:A,doctor_id:dr.id,service_id:sv(s).id,patient_id:status==='requested'?null:p.id,name:p.name,phone:p.phone,date:day(0),time:(dr===D?tslots:tslotsC)[sl]||null,status,token_no,source:status==='requested'?'web':'desk',lang:p.lang,note:note||'',created_at:iso(day(0),8,sl*3)});});
  [[13,D,1,2,'confirmed','Consultation'],[14,D,1,5,'requested','Consultation'],[15,C,2,1,'confirmed','Child consultation'],[9,D,3,3,'confirmed','Follow-up visit']].forEach(([pi,dr,dd,sl,status,s])=>{const p=patients[pi];let x=dd;while(!daySlots(dr,day(x)).length)x++;appointments.push({id:id(),clinic_id:A,doctor_id:dr.id,service_id:sv(s).id,patient_id:p.id,name:p.name,phone:p.phone,date:day(x),time:daySlots(dr,day(x))[sl],status,token_no:null,source:'web',lang:p.lang,note:'',created_at:iso(day(0),8)});});
  bill(patients[0],['Consultation','Blood sugar'],day(0),10,'UPI',D); bill(patients[1],['Follow-up visit','HbA1c'],day(0),10,'Cash',D,.6);
  const md=(name,dose,days,when)=>({name,dose,days,when});
  const visit=(pi,d,vitals,complaint,diagnosis,medicines,advice,follow_up=null,allergies='')=>visits.push({id:id(),clinic_id:A,patient_id:patients[pi].id,doctor_id:D.id,appointment_id:null,date:day(d),vitals,complaint,diagnosis,medicines,advice,follow_up,allergies,created_at:iso(day(d),11)});
  visit(3,-60,{bp:'158/96',pulse:'82',weight:'74'},'Headache in the morning, tired','High blood pressure',[md('Sample medicine A 5 mg','1-0-0','30','after_food')],'Less salt. Walk 30 minutes a day.',day(-30),'None known');
  visit(3,-30,{bp:'144/90',pulse:'78',weight:'73'},'Feeling better','High blood pressure, improving',[md('Sample medicine A 5 mg','1-0-0','30','after_food')],'Continue. Bring home readings.',day(0),'None known');
  visit(8,-21,{bp:'132/84',weight:'58'},'Knee pain on stairs','Osteoarthritis, right knee',[md('Sample medicine B 500 mg','1-0-1','5','after_food')],'Knee exercises twice a day.',day(1),'Penicillin (sample)');
  const price_log=[{id:1,clinic_id:A,service_id:sv('Consultation').id,name:sv('Consultation').name,old_price:450,new_price:500,changed_at:iso(day(-2),12)},{id:2,clinic_id:A,service_id:sv('ECG').id,name:sv('ECG').name,old_price:300,new_price:350,changed_at:iso(day(-20),11)}];
  const staff=[{id:id(),clinic_id:A,email:'owner@example.com',role:'owner',user_id:'demo'},{id:id(),clinic_id:A,email:'reception@example.com',role:'reception',user_id:'x'},{id:id(),clinic_id:A,email:'doctor@example.com',role:'doctor',user_id:null},{id:id(),clinic_id:B,email:'owner2@example.com',role:'owner',user_id:null}];
  return {day:today(),clinics,clinic_doctors:doctors,clinic_services:services,clinic_patients:patients,clinic_appointments:appointments,clinic_bills:bills,clinic_visits:visits,clinic_price_log:price_log,clinic_staff:staff};
}
