/* Small shared helpers */
const $ = (s,r=document) => r.querySelector(s), $$ = (s,r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16)});
const mem = {};
const store = {
  get(k){ try { const v = localStorage.getItem(k); return v == null ? (mem[k] ?? null) : JSON.parse(v); } catch(e){ return mem[k] ?? null; } },
  set(k,v){ mem[k] = v; try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};

/* Dates are plain "2026-12-31" strings in India time */
const istNow = () => new Date(Date.now() + 330*60000).toISOString();
const today = () => istNow().slice(0,10);
const nowTime = () => istNow().slice(11,16);
const istDate = iso => new Date(Date.parse(iso) + 330*60000).toISOString().slice(0,10);
const addDays = (d,n) => new Date(Date.parse(d+'T00:00:00Z') + n*864e5).toISOString().slice(0,10);
const dow = d => new Date(d+'T00:00:00Z').getUTCDay();
const LOC = {en:'en-IN',hi:'hi-IN-u-nu-latn',mr:'mr-IN-u-nu-latn'};
const fmtDate = (d,l='en',o={day:'numeric',month:'short',year:'numeric'}) => !d ? '' : new Intl.DateTimeFormat(LOC[l],{...o,timeZone:'UTC'}).format(new Date(d.slice(0,10)+'T00:00:00Z'));
const fmtStamp = iso => new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date(iso));
const toMin = t => +t.slice(0,2)*60 + +t.slice(3,5);
const toHM = m => String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const fmtTime = t => { if(!t) return ''; const [h,m]=t.split(':').map(Number); return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' am':' pm'); };
const inr = n => '₹' + Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const age = y => y ? new Date().getFullYear() - y : null;
const daySlots = (doc,d) => { if(!doc || (doc.leaves||[]).includes(d)) return []; const out=[]; for(const [a,b] of (doc.schedule||{})[dow(d)]||[]) for(let m=toMin(a); m+doc.slot_minutes<=toMin(b); m+=doc.slot_minutes) out.push(toHM(m)); return out; };

/* Phones: keep digits, add 91 to a 10-digit number */
const cleanPhone = p => { let d=String(p||'').replace(/\D/g,''); if(d.length===11&&d[0]==='0') d=d.slice(1); return d.length===10 ? '91'+d : d; };
const okPhone = p => /^(91[0-9]{10}|(?!91)[1-9][0-9]{10,14})$/.test(cleanPhone(p));
const showPhone = p => { const d=cleanPhone(p); return d.startsWith('91')&&d.length===12 ? '+91 '+d.slice(2,7)+' '+d.slice(7) : '+'+d; };
const waLink = (p,text) => 'https://wa.me/'+cleanPhone(p)+'?text='+encodeURIComponent(text);

const base = () => CONFIG.publicBaseUrl || location.href.split(/[?#]/)[0];
const siteLink = slug => base()+'?c='+slug;
const bookingLink = (slug,id) => siteLink(slug)+'#b='+id;
const qrSvg = text => { const q=qrcode(0,'M'); q.addData(text); q.make(); const n=q.getModuleCount(); let p=''; for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(q.isDark(r,c)) p+=`M${c} ${r}h1v1h-1z`; return `<svg class="qr" viewBox="-2 -2 ${n+4} ${n+4}" role="img" aria-label="QR code"><path fill="#fff" d="M-2-2h${n+4}v${n+4}h-${n+4}z"/><path d="${p}"/></svg>`; };

/* Clinic colour, with readable text on top and a safe dark version for text on white */
const lum = h => { const c=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}); return .2126*c[0]+.7152*c[1]+.0722*c[2]; };
const darken = (h,f) => '#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
function setBrand(h){ if(!/^#[0-9a-f]{6}$/i.test(h||'')) h='#1C4037'; let ink=h; while(lum(ink)>.16) ink=darken(ink,.88); const s=document.documentElement.style; s.setProperty('--brand',ink); s.setProperty('--brand-deep',darken(ink,.62)); }

const ICONS = {
 upright:'M7 17L17 7M9 7h8v8', plus:'M12 5v14M5 12h14',check:'M5 12.5l4.5 4.5L19 7.5',x:'M6 6l12 12M18 6L6 18',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',
 cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',users:'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.4-3.6 3-5.5 6.5-5.500s6.1 1.9 6.5 5.500M16 4.500a3.5 3.5 0 010 6.300M18 14.800c2 .7 3.2 2.5 3.5 5.2',
 rupee:'M7 5h10M7 9h10M7 5h3.500a4 4 0 010 8H7l7 7',bill:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',chart:'M4 20h16M7 20v-7M12 20V5M17 20v-10',
 shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',gear:'M12 15.500a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM12 2.500v3M12 18.500v3M2.5 12h3M18.5 12h3M5.3 5.300l2.1 2.100M16.6 16.600l2.1 2.100M5.3 18.700l2.1-2.100M16.6 7.400l2.1-2.1',
 steth:'M6 3v5a4 4 0 008 0V3M10 12v3a5 5 0 0010 0v-2M20 13a2 2 0 100-4 2 2 0 000 4',globe:'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',phone:'M5 4h4l1.5 5-2.5 1.500a12 12 0 005.5 5.500L15 13.500l5 1.500v4c0 1-1 1.5-2 1.500C10.5 20 4 13.5 3.5 6 3.5 5 4 4 5 4z',
 pin:'M12 21c4-5 6.5-8 6.5-11.500a6.5 6.5 0 10-13 0C5.5 13 8 16 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',clock:'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2',search:'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l4.5 4.5',print:'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z',
 trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',edit:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',out:'M10 4H4v16h6M9 12h11M16 8l4 4-4 4',tv:'M3 5h18v12H3zM8 21h8',link:'M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1',menu:'M4 7h16M4 12h16M4 17h16',alert:'M12 4l9 16H3zM12 10v4M12 17v.500',
 wa:'M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1.100zM9 8.500c0 4 2.5 6.5 6.5 6.500l.5-2-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2z',star:'M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.6-.8z'};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]||''}"/></svg>`;

function toast(msg,bad){ let e=$('#toast'); if(!e){ e=document.createElement('div'); e.id='toast'; e.setAttribute('role','status'); document.body.append(e); } const open=$('dialog[open]'); (open||document.body).append(e); e.textContent=msg; e.className='on'+(bad?' bad':''); clearTimeout(toast.t); toast.t=setTimeout(()=>e.className='',3800); }
function modal(html,cls=''){ closeModal(); const d=document.createElement('dialog'); d.className='modal '+cls; d.innerHTML=html; document.body.append(d); d.addEventListener('close',()=>d.remove()); d.addEventListener('mousedown',e=>{ if(e.target===d && !d.querySelector('form')) d.close(); }); d.showModal(); return d; }
const closeModal = () => $$('dialog.modal').forEach(d=>{ d.open?d.close():d.remove(); });
const mHead = (title,sub='') => `<header class="mhead"><div><h2>${title}</h2>${sub?`<p class="muted">${sub}</p>`:''}</div><button type="button" class="iconbtn" data-act="close" aria-label="Close">${ic('x')}</button></header>`;
/* Asks before anything that can't be undone. Page dialogs, because browser pop-ups are blocked in some places. */
const ask = (title,text,yes,no='Go back') => new Promise(res=>{ const d=document.createElement('dialog'); d.className='modal small'; d.innerHTML=`<div class="mbody"><h2>${esc(title)}</h2><p class="muted">${esc(text)}</p></div><footer class="mfoot"><button type="button" class="btn" data-no>${esc(no)}</button><button type="button" class="btn danger" data-yes>${esc(yes)}</button></footer>`; document.body.append(d); let r=false; d.querySelector('[data-yes]').onclick=()=>{r=true;d.close()}; d.querySelector('[data-no]').onclick=()=>d.close(); d.addEventListener('close',()=>{d.remove();res(r)}); d.showModal(); });
const formData = f => Object.fromEntries(new FormData(f).entries());
const opt = (list,sel) => list.map(([v,l])=>`<option value="${esc(v)}"${String(v)===String(sel??'')?' selected':''}>${esc(l)}</option>`).join('');
const field = (label,name,val='',attrs='',hint='') => `<label class="f"><span>${label}</span><input name="${name}" value="${esc(val)}" ${attrs}>${hint?`<small>${hint}</small>`:''}</label>`;
const langSwitch = act => `<div class="langs" role="group" aria-label="Language">${LANGS.map(([k,n])=>`<button type="button" data-act="${act||'lang'}" data-v="${k}" lang="${k}" aria-pressed="${LANG===k}">${n}</button>`).join('')}</div>`;
const logoMark = c => c.logo ? `<img class="logo" src="${esc(c.logo)}" alt="">` : `<span class="logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 5h4v5h5v4h-5v5h-4v-5H5v-4h5z"/></svg></span>`;
/* Shrinks a chosen picture so it can be stored with the clinic */
const shrink = (file,size=320) => new Promise((ok,no)=>{ const img=new Image(); img.onload=()=>{ const k=Math.min(1,size/Math.max(img.width,img.height)), c=document.createElement('canvas'); c.width=img.width*k; c.height=img.height*k; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg',.82)); }; img.onerror=no; img.src=URL.createObjectURL(file); });
function csv(name,rows){ const safe=v=>{ v=String(v??''); if(/^[=+\-@\t]/.test(v)&&isNaN(v)) v="'"+v; return '"'+v.replace(/"/g,'""')+'"'; }; const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv'})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }
/* On phones, tables become cards. This gives each cell its column's name. */
new MutationObserver(()=>{ for(const c of $$('.stack td:not([data-l])')) c.dataset.l=c.closest('table').tHead?.rows[0].cells[c.cellIndex]?.textContent||''; }).observe(document,{childList:true,subtree:true});
