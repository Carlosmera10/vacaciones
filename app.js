'use strict';
/* Seguridad: la app no funciona dentro de otra página (protección contra clickjacking). */
if(window.top!==window.self){ document.documentElement.style.display='none'; throw new Error('Vacaciones no se puede abrir dentro de otra página.'); }
/* ================= Utilidades ================= */
const $=id=>document.getElementById(id);
/* Solo enlaces http, https o mailto */
function safeUrl(v){ try{ const u=new URL(String(v),location.href); return ['http:','https:','mailto:'].includes(u.protocol)?u.href:null; }catch(e){ return null; } }
/* Crea elementos. Todo el texto se inserta como texto (nunca como HTML). */
function h(tag,props,...kids){
  const e=document.createElement(tag); let val, chk;
  if(props) for(const [k,v] of Object.entries(props)){
    if(v==null||v===false) continue;
    if(k==='class') e.className=v; else if(k==='style') e.style.cssText=v;
    else if(k.startsWith('on')){ if(typeof v==='function') e.addEventListener(k.slice(2),v); }
    else if(k==='value') val=v; else if(k==='checked') chk=v;
    else if(k==='dataset') Object.assign(e.dataset,v);
    else if(k==='href'||k==='src'){ const u=safeUrl(v); if(u) e.setAttribute(k,u); }
    else e.setAttribute(k,v===true?'':v);
  }
  for(const c of kids.flat(9)){ if(c==null||c===false) continue; e.append(c instanceof Node?c:String(c)); }
  if(val!==undefined) e.value=val; if(chk!==undefined) e.checked=chk;
  return e;
}
const pad=n=>String(n).padStart(2,'0');
const D=s=>new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)));
const S=d=>d.toISOString().slice(0,10);
const add=(s,n)=>{ const d=D(s); d.setUTCDate(d.getUTCDate()+n); return S(d); };
const dow=s=>(D(s).getUTCDay()+6)%7; // 0 = lunes
const diff=(a,b)=>Math.round((D(b)-D(a))/864e5);
const today=()=>{ const n=new Date(); return n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate()); };
const yearOf=s=>+s.slice(0,4);
const lastDay=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const isoDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&S(D(s))===s;
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MESC=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const DIA=['lun','mar','mié','jue','vie','sáb','dom'], DIAL=['L','M','X','J','V','S','D'];
const fmt=s=>`${DIA[dow(s)]} ${+s.slice(8)} ${MESC[+s.slice(5,7)-1]}`;
const fmtY=s=>`${fmt(s)} ${s.slice(0,4)}`;
const fmtN=s=>`${s.slice(8)}/${s.slice(5,7)}/${s.slice(0,4)}`;
const fmtRange=(a,b)=>a===b?fmtY(a):(a.slice(0,4)===b.slice(0,4)?`${fmt(a)} – ${fmtY(b)}`:`${fmtY(a)} – ${fmtY(b)}`);
const nowIso=()=>new Date().toISOString();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o));
const pl=(n,a,b)=>`${n} ${n===1?a:b}`;
function easter(Y){const a=Y%19,b=Math.floor(Y/100),c=Y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),hh=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-hh-k)%7,m=Math.floor((a+11*hh+22*l)/451),mo=Math.floor((hh+l-7*m+114)/31),da=((hh+l-7*m+114)%31)+1;return `${Y}-${pad(mo)}-${pad(da)}`;}

/* ================= Tipos ================= */
const TYPES={
  vac:{name:'Vacaciones',short:'Vac',cv:'--vac',cvp:'--vacprev',code:'105'},
  adic:{name:'Vacaciones adicionales (antigüedad)',short:'Adic',cv:'--adic',cvp:'--adicprev',code:'190/191'},
  ap:{name:'Asuntos particulares (libre disposición)',short:'AP',cv:'--ap',cvp:'--approv',code:''},
  enf:{name:'Enfermedad sin baja',short:'Enf',cv:'--enf',cvp:'--enf',code:'120'},
  otro:{name:'Otro permiso',short:'Otro',cv:'--otro',cvp:'--otro',code:''}
};
const STATUS={plan:'Planificado',sol:'Solicitado',ok:'Concedido'};
const POOLS=['vac','adic','ap'];
const colorOf=e=>`var(${e.cargo&&e.cargo<yearOf(e.start)?TYPES[e.type].cvp:TYPES[e.type].cv})`;
const labelOf=e=>e.type==='otro'?(e.label||'Otro permiso'):TYPES[e.type].name;
const shortOf=e=>e.type==='otro'?(e.label||'Otro'):TYPES[e.type].short+(e.cargo&&e.cargo<yearOf(e.start)?' '+String(e.cargo).slice(2):'');

/* ================= Datos ================= */
const KEY='vacaciones_v1', UIKEY='vacaciones_v1_ui', SEED_TS='2026-12-11T00:00:00.000Z';
const FEST_MADRID={
  2026:[['01-01','Año Nuevo','nac'],['01-06','Epifanía del Señor','nac'],['04-02','Jueves Santo','aut'],['04-03','Viernes Santo','nac'],['05-01','Fiesta del Trabajo','nac'],['05-02','Fiesta de la Comunidad de Madrid','aut'],['05-15','San Isidro','loc'],['08-15','Asunción de la Virgen','nac'],['10-12','Fiesta Nacional de España','nac'],['11-02','Traslado de Todos los Santos','aut'],['11-09','Ntra. Sra. de la Almudena','loc'],['12-07','Traslado del Día de la Constitución','aut'],['12-08','Inmaculada Concepción','nac'],['12-25','Natividad del Señor','nac']],
  2027:[['01-01','Año Nuevo','nac'],['01-06','Epifanía del Señor','nac'],['03-19','San José','aut'],['03-25','Jueves Santo','aut'],['03-26','Viernes Santo','nac'],['05-01','Fiesta del Trabajo','nac'],['05-15','San Isidro','loc'],['08-16','Traslado de la Asunción','nac'],['10-12','Fiesta Nacional de España','nac'],['11-01','Todos los Santos','nac'],['11-09','Ntra. Sra. de la Almudena','loc'],['12-06','Día de la Constitución','nac'],['12-08','Inmaculada Concepción','nac'],['12-25','Natividad del Señor','nac']]
};
const festSeed=Y=>FEST_MADRID[Y].map(([md,name,t])=>({id:`f-${Y}-${md}`,date:`${Y}-${md}`,name,type:t,updatedAt:SEED_TS}));
function seedState(){
  const E=(id,type,start,end,cargo,note)=>({id,type,start,end,cargo,status:'ok',note:note||'',label:'',updatedAt:SEED_TS});
  return {
    settings:{antig:'',adicMode:'vac',plazos:{vac:'finfeb',ap:'finfeb',adic:'01-31'},updatedAt:SEED_TS},
    yearCfg:[{id:'y2026',year:2026,vac:23,adic:0,ap:7,updatedAt:SEED_TS}],
    entries:[
      E('s26-1','ap','2026-01-02','2026-01-02',2026),
      E('s26-2','vac','2026-03-31','2026-04-01',2026),
      E('s26-3','ap','2026-07-03','2026-07-03',2026),
      E('s26-4','vac','2026-07-21','2026-07-31',2026,'Playa'),
      E('s26-5','vac','2026-08-03','2026-08-14',2026,'Playa')
    ],
    festivos:[...festSeed(2026),...festSeed(2027)],
    ttRules:[{id:'tt-base',from:'2026-01-01',to:'',days:[0,4],updatedAt:SEED_TS}],
    ttOv:[]
  };
}
const COLS=['yearCfg','entries','festivos','ttRules','ttOv'];
const PLZ_RE=/^(finfeb|(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]))$/, PLZ_DEF={vac:'finfeb',ap:'finfeb',adic:'01-31'};
/* Seguridad: todo lo que entra (localStorage, copias importadas, datos sincronizados) se reconstruye
   campo a campo con tipos y longitudes conocidos; lo demás se descarta. */
const str=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const isoOr=(v,d)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&isoDate(v)?v:d;
const tsOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(v)?v:SEED_TS;
const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const intIn=(v,min,max)=>{ const n=typeof v==='number'?v:(typeof v==='string'&&/^-?\d+$/.test(v)?+v:NaN); return Number.isInteger(n)&&n>=min&&n<=max?n:null; };
function cleanRec(c,r){
  if(!r||typeof r!=='object'||Array.isArray(r)||!idOk(r.id)) return null;
  const base={id:r.id,updatedAt:tsOk(r.updatedAt)};
  if(r.deleted===true){ base.deleted=true; return base; }
  if(c==='entries'){ const start=isoOr(r.start,null), end=isoOr(r.end,null); if(!start||!end||end<start) return null; const type=Object.prototype.hasOwnProperty.call(TYPES,r.type)?r.type:'otro';
    return Object.assign(base,{type,start,end,status:Object.prototype.hasOwnProperty.call(STATUS,r.status)?r.status:'plan',cargo:POOLS.includes(type)?(intIn(r.cargo,1990,2200)??yearOf(start)):null,note:str(r.note,200),label:str(r.label,60)}); }
  if(c==='festivos'){ const date=isoOr(r.date,null); if(!date) return null; const o=Object.assign(base,{date,name:str(r.name,100)||'Festivo',type:['nac','aut','loc'].includes(r.type)?r.type:''}); if(r.auto===true) o.auto=true; return o; }
  if(c==='ttRules'){ const from=isoOr(r.from,null); if(!from) return null; return Object.assign(base,{from,to:isoOr(r.to,''),days:Array.isArray(r.days)?[...new Set(r.days.filter(d=>Number.isInteger(d)&&d>=0&&d<=6))]:[]}); }
  if(c==='ttOv'){ const date=isoOr(r.date,null); if(!date) return null; return Object.assign(base,{date,tt:r.tt===true}); }
  if(c==='yearCfg'){ const year=intIn(r.year,1990,2200); if(year==null) return null; const n=v=>v==null||v===''?null:intIn(v,0,60); return Object.assign(base,{year,vac:n(r.vac),adic:n(r.adic),ap:n(r.ap)}); }
  return null;
}
function normalize(o){
  if(!o||typeof o!=='object'||Array.isArray(o)) return null;
  const s=o.settings&&typeof o.settings==='object'?o.settings:{};
  const pz=s.plazos&&typeof s.plazos==='object'?s.plazos:{};
  const st={settings:{antig:isoOr(s.antig,''),adicMode:s.adicMode==='sep'?'sep':'vac',plazos:Object.fromEntries(POOLS.map(p=>[p,PLZ_RE.test(pz[p])?pz[p]:PLZ_DEF[p]])),autoFest:s.autoFest!==false,updatedAt:tsOk(s.updatedAt)}};
  for(const c of COLS){ const seen=new Set(); st[c]=(Array.isArray(o[c])?o[c]:[]).slice(0,20000).map(r=>cleanRec(c,r)).filter(r=>r&&!seen.has(r.id)&&seen.add(r.id)); }
  return st;
}
let state; try{ state=normalize(JSON.parse(localStorage.getItem(KEY))); }catch(e){ state=null; }
const firstRun=!state; if(!state) state=seedState();
/* Preferencias de pantalla: también se validan campo a campo */
let ui; try{ ui=JSON.parse(localStorage.getItem(UIKEY)); }catch(e){ ui=null; }
ui=(u=>{ u=u&&typeof u==='object'&&!Array.isArray(u)?u:{}; return {
  view:['home','year','month','plan','list','settings'].includes(u.view)?u.view:'home',
  year:intIn(u.year,1990,2200)??yearOf(today()), month:intIn(u.month,1,12)??+today().slice(5,7),
  theme:['auto','light','dark'].includes(u.theme)?u.theme:'auto', useTT:u.useTT!==false,
  simFrom:isoOr(u.simFrom,undefined), simTo:isoOr(u.simTo,undefined),
  fType:u.fType==='all'||Object.prototype.hasOwnProperty.call(TYPES,u.fType)?u.fType:'all' }; })(ui);
function saveUi(){ try{ localStorage.setItem(UIKEY,JSON.stringify(ui)); }catch(e){} }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(state)); }catch(e){ toast('⚠️ No se ha podido guardar en este dispositivo'); } dirty(); scheduleSync(); }
const live=a=>a.filter(r=>!r.deleted);
function upsert(col,rec){ rec.updatedAt=nowIso(); const a=state[col], i=a.findIndex(r=>r.id===rec.id); if(i>=0) a[i]=rec; else a.push(rec); save(); }
function remove(col,id){ const r=state[col].find(r=>r.id===id); if(r){ Object.keys(r).forEach(k=>{ if(!['id'].includes(k)) delete r[k]; }); r.deleted=true; r.updatedAt=nowIso(); save(); } }

/* ================= Motor de calendario ================= */
let IX=null; const CALC=new Map();
function dirty(){ IX=null; CALC.clear(); }
function ix(){
  if(IX) return IX;
  const fest=new Map(); live(state.festivos).forEach(f=>{ if(isoDate(f.date)) fest.set(f.date,f); });
  const ttOv=new Map(); live(state.ttOv).forEach(o=>ttOv.set(o.date,!!o.tt));
  const rules=live(state.ttRules).filter(r=>isoDate(r.from)).sort((a,b)=>a.from<b.from?-1:a.from>b.from?1:0);
  const ents=live(state.entries).filter(e=>isoDate(e.start)&&isoDate(e.end)&&e.end>=e.start&&diff(e.start,e.end)<400).sort((a,b)=>a.start<b.start?-1:1);
  const byDay=new Map();
  for(const e of ents) for(let d=e.start;d<=e.end;d=add(d,1)){ if(!byDay.has(d)) byDay.set(d,[]); byDay.get(d).push(e); }
  return IX={fest,ttOv,rules,ents,byDay};
}
const isWE=d=>dow(d)>=5;
const isCierre=d=>{ const md=d.slice(5); return md==='12-24'||md==='12-31'; };
function festOf(d){ const f=ix().fest.get(d); if(f) return f; if(isCierre(d)) return {date:d,name:d.slice(5)==='12-24'?'Nochebuena (oficinas cerradas)':'Nochevieja (oficinas cerradas)',type:'cierre'}; return null; }
const isHabil=d=>!isWE(d)&&!festOf(d);
function ttByRule(d){ let on=false; for(const r of ix().rules) if(r.from<=d&&(!r.to||d<=r.to)) on=(r.days||[]).includes(dow(d)); return on; }
function isTT(d){ if(!isHabil(d)) return false; const o=ix().ttOv.get(d); return o!==undefined?o:ttByRule(d); }
const entriesOn=d=>ix().byDay.get(d)||[];
function habilesOf(e){ const r=[]; for(let d=e.start;d<=e.end;d=add(d,1)) if(isHabil(d)) r.push(d); return r; }
function countHabiles(a,b){ let n=0; for(let d=a;d<=b;d=add(d,1)) if(isHabil(d)) n++; return n; }
function nextHabil(d){ for(let i=0;i<60;i++){ d=add(d,1); if(isHabil(d)) return d; } return null; }
function prevHabil(d){ for(let i=0;i<60;i++){ d=add(d,-1); if(isHabil(d)) return d; } return null; }
const offOffice=d=>!isHabil(d)||entriesOn(d).length>0||isTT(d);

/* ================= Normativa: saldos ================= */
function yearsDone(from,to){ let y=yearOf(to)-yearOf(from); if(to.slice(5)<from.slice(5)) y--; return y; }
const addYears=(s,n)=>`${yearOf(s)+n}${s.slice(4)}`;
function nationalFixed(Y){ return ['01-01','05-01','08-15','10-12','11-01','12-06','12-08','12-25'].map(md=>`${Y}-${md}`).concat(add(easter(Y),-2)).sort(); }
/* Plazo para disfrutar los días de un año en el año siguiente, por tipo: 'finfeb' (último día de febrero) o 'MM-DD' */
function plazoMd(type){ const p=(state.settings.plazos||{})[type]; return PLZ_RE.test(p)?p:(PLZ_DEF[type]||'01-31'); }
function deadline(Y,type='vac'){ const y=Y+1, md=plazoMd(type); if(md==='finfeb') return `${y}-02-${pad(lastDay(y,2))}`; const m=+md.slice(0,2), d=Math.min(+md.slice(3),lastDay(y,m)); return `${y}-${pad(m)}-${pad(d)}`; }
const lastDeadline=Y=>POOLS.map(p=>deadline(Y,p)).sort().pop();
function yearCfg(Y){ return live(state.yearCfg).find(c=>c.year===Y)||null; }
function allowance(Y){
  const s=state.settings, yc=yearCfg(Y)||{};
  let svc=null, adicCalc=0, adicFrom=null, tri=0, apTri=0, apTriFrom=null;
  if(isoDate(s.antig)&&s.antig<=`${Y}-12-31`){
    svc=yearsDone(s.antig,`${Y}-12-31`);
    const th=[30,25,20,15].find(t=>svc>=t);
    if(th){ adicCalc=[0,0,0,1,2,3,4][th/5]; const ann=addYears(s.antig,th); if(yearOf(ann)===Y) adicFrom=add(ann,1); }
    tri=Math.floor(svc/3); apTri=(tri>=6?2:0)+Math.max(0,tri-7);
    if(apTri>0){ const ann=addYears(s.antig,tri*3); if(yearOf(ann)===Y) apTriFrom=add(ann,1); }
  }
  const natSat=nationalFixed(Y).filter(d=>dow(d)===5), dic=dow(`${Y}-12-24`)>=5?2:0;
  const calc={vac:22+(s.adicMode==='vac'?adicCalc:0),adic:s.adicMode==='vac'?0:adicCalc,ap:6+apTri+(natSat.length?1:0)+dic};
  const num=(v,d)=>(v===''||v==null||isNaN(+v))?d:+v;
  const tot={vac:num(yc.vac,calc.vac),adic:num(yc.adic,calc.adic),ap:num(yc.ap,calc.ap)};
  return {calc,tot,svc,tri,apTri,apTriFrom,natSat,dic,adicCalc,adicFrom,over:{vac:yc.vac!=null&&yc.vac!=='',adic:yc.adic!=null&&yc.adic!=='',ap:yc.ap!=null&&yc.ap!==''}};
}
/* Agrupa días hábiles de vacaciones en cadenas consecutivas: ≥5 = periodo, <5 = días sueltos */
function classify(set){
  const days=[...set].sort(), chains=[]; let cur=null;
  for(const d of days){ if(cur&&nextHabil(cur.end)===d){ cur.end=d; cur.n++; cur.days.push(d); } else { cur={start:d,end:d,n:1,days:[d]}; chains.push(cur); } }
  const periodDays=new Set(); let sueltos=0;
  chains.forEach(c=>{ c.period=c.n>=5; if(c.period) c.days.forEach(d=>periodDays.add(d)); else sueltos+=c.n; });
  return {chains,periodDays,sueltos};
}
function calcYear(Y){
  if(CALC.has('y'+Y)) return CALC.get('y'+Y);
  const A=allowance(Y), dl=deadline(Y,'vac'), dls=Object.fromEntries(POOLS.map(p=>[p,deadline(Y,p)])), use={}, W=[];
  POOLS.forEach(p=>use[p]={ok:0,sol:0,plan:0});
  const vacAll=new Set(), vacFirm=new Set(), apDays=[];
  for(const e of ix().ents){
    if(!POOLS.includes(e.type)||e.cargo!==Y) continue;
    const hd=habilesOf(e); use[e.type][e.status]+=hd.length;
    if(e.type==='vac') hd.forEach(d=>{ vacAll.add(d); if(e.status!=='plan') vacFirm.add(d); });
    if(e.type==='ap') hd.forEach(d=>apDays.push({d,e}));
    if(e.end>dls[e.type]) W.push({lv:'error',id:e.id,t:`${labelOf(e)} (${fmtRange(e.start,e.end)}): con cargo a ${Y} hay que disfrutarlos como tarde el ${fmtN(dls[e.type])}.`});
    if(e.start<`${Y}-01-01`) W.push({lv:'error',id:e.id,t:`${labelOf(e)} (${fmtRange(e.start,e.end)}) empieza antes del año ${Y} al que se carga.`});
    if(e.type==='adic'&&A.adicFrom&&e.start<A.adicFrom) W.push({lv:'warn',id:e.id,t:`Los días adicionales por antigüedad de ${Y} se pueden disfrutar desde el ${fmtN(A.adicFrom)}.`});
  }
  const clsAll=classify(vacAll), clsFirm=classify(vacFirm);
  const free={}, freePlan={};
  POOLS.forEach(p=>{ free[p]=A.tot[p]-use[p].ok-use[p].sol; freePlan[p]=free[p]-use[p].plan; });
  const PN={vac:'vacaciones',adic:'días adicionales',ap:'asuntos particulares'};
  POOLS.forEach(p=>{
    if(free[p]<0) W.push({lv:'error',t:`${Y}: has pedido ${-free[p]} ${PN[p]} más de los que te corresponden (${A.tot[p]}).`});
    else if(freePlan[p]<0) W.push({lv:'warn',t:`${Y}: con lo planificado te pasas en ${-freePlan[p]} ${PN[p]} (tienes ${A.tot[p]}).`});
  });
  if(clsFirm.sueltos>5) W.push({lv:'error',t:`${Y}: tienes ${clsFirm.sueltos} días de vacaciones sueltos pedidos; el máximo es 5 al año (el resto, en periodos de 5 días hábiles seguidos).`});
  else if(clsAll.sueltos>5) W.push({lv:'warn',t:`${Y}: con lo planificado serían ${clsAll.sueltos} días de vacaciones sueltos; el máximo es 5 al año.`});
  // AP pegados a un periodo de vacaciones
  for(const {d,e} of apDays){
    const p=prevHabil(d), n=nextHabil(d);
    if((p&&clsAll.periodDays.has(p))||(n&&clsAll.periodDays.has(n))){ W.push({lv:'warn',id:e.id,t:`Asuntos particulares del ${fmtY(d)} pegados a un periodo de vacaciones: solo se pueden unir a días de vacaciones sueltos.`}); break; }
  }
  // Verano
  let summer=0; vacAll.forEach(d=>{ if(d>=`${Y}-06-16`&&d<=`${Y}-09-15`) summer++; });
  const halfNeed=Math.ceil(A.tot.vac/2);
  const r={Y,A,dl,dls,use,free,freePlan,clsAll,clsFirm,summer,halfNeed,W};
  CALC.set('y'+Y,r); return r;
}
/* Año natural: enfermedad, solapes */
function calcNatural(Y){
  if(CALC.has('n'+Y)) return CALC.get('n'+Y);
  const W=[], a=`${Y}-01-01`, b=`${Y}-12-31`; let enf=0; const enfDays=new Set(), enfList=[];
  for(const e of ix().ents){
    if(e.end<a||e.start>b) continue;
    if(e.type==='enf'){ const hd=habilesOf(e).filter(d=>d>=a&&d<=b); hd.forEach(d=>enfDays.add(d)); enfList.push(e); }
  }
  enf=enfDays.size;
  if(enf>4) W.push({lv:'error',t:`${Y}: ${enf} días de enfermedad sin baja; el máximo es 4 por año natural.`});
  const ch=classify(enfDays).chains.filter(c=>c.n>3);
  ch.forEach(c=>W.push({lv:'error',t:`Enfermedad sin baja ${fmtRange(c.start,c.end)}: ${c.n} días seguidos; el máximo es 3 consecutivos.`}));
  const seen=new Set();
  for(let d=a;d<=b;d=add(d,1)){ const es=entriesOn(d); if(es.length>1&&isHabil(d)){ const k=es.map(e=>e.id).sort().join(); if(!seen.has(k)){ seen.add(k); W.push({lv:'error',id:es[0].id,t:`Hay ${es.length} permisos el mismo día (${fmtY(d)}): ${es.map(labelOf).join(' y ')}.`}); } } }
  const r={enf,enfList,W}; CALC.set('n'+Y,r); return r;
}
function cargoDefault(type,start){
  const Y=yearOf(start);
  if(!POOLS.includes(type)) return Y;
  if(start<=deadline(Y-1,type)){ const c=calcYear(Y-1); if(c.freePlan[type]>0) return Y-1; }
  return Y;
}

/* ================= Planificación ================= */
function bridges(Y,useTT){
  const t=today(); let s=`${Y}-01-01`; if(s<t) s=t; const yEnd=`${Y}-12-31`, e=`${Y+1}-01-20`; if(s>yEnd) return [];
  const days=[]; for(let d=s;d<=e;d=add(d,1)) days.push(d);
  const n=days.length, F=days.map(d=>!isHabil(d)||entriesOn(d).length>0||(useTT&&isTT(d)));
  const all=[];
  for(let i=0;i<n;i++){
    if(i>0&&F[i-1]) continue;
    if(days[i]>yEnd) break;
    let cost=0, needs=[], fest=null;
    for(let j=i;j<n&&j<i+24;j++){
      if(!F[j]){ cost++; needs.push(days[j]); if(cost>5) break; }
      const f=festOf(days[j]); if(f&&!isWE(days[j])&&!fest) fest=days[j];
      if(cost>=1&&fest&&(j===n-1||!F[j+1])){ const len=j-i+1; if(len>=cost+2&&len/cost>=2) all.push({start:days[i],end:days[j],len,cost,needs:needs.slice(),fest}); }
    }
  }
  const groups=new Map();
  for(const o of all){ if(!groups.has(o.fest)) groups.set(o.fest,[]); groups.get(o.fest).push(o); }
  const out=[];
  for(const [fest,opts] of groups){
    opts.sort((a,b)=>a.cost-b.cost||b.len-a.len||(a.start<b.start?-1:1));
    const keep=[]; let best=0;
    for(const o of opts){ if(o.len>best){ keep.push(o); best=o.len; } }
    keep.forEach(o=>o.ratio=o.len/o.cost);
    const top=Math.max(...keep.map(o=>o.ratio)); keep.forEach(o=>o.best=o.ratio===top);
    out.push({fest,name:festOf(fest).name,opts:keep.slice(0,3)});
  }
  // unir grupos que comparten ventana (p. ej. dos festivos seguidos)
  const merged=[]; for(const g of out.sort((a,b)=>a.fest<b.fest?-1:1)){ const last=merged[merged.length-1]; if(last&&last.opts.some(o=>o.end>=g.fest)){ if(!last.name.includes(g.name)) last.name+=' + '+g.name; continue; } merged.push(g); }
  return merged;
}
function simulate(from,to,Y){
  const need=[]; for(let d=from;d<=to;d=add(d,1)) if(isHabil(d)&&!entriesOn(d).length&&!isTT(d)) need.push(d);
  const ttDays=[]; for(let d=from;d<=to;d=add(d,1)) if(isTT(d)&&!entriesOn(d).length) ttDays.push(d);
  return Object.assign(coverDays(need,Y),{from,to,ttDays,totalDays:diff(from,to)+1});
}
/* Dados los días de oficina que hay que librar, elige qué pedir (periodos, sueltos, asuntos particulares,
   adicionales) para gastar el mínimo de días cumpliendo: sueltos ≤ 5, periodos ≥ 5 hábiles, saldos. */
function coverDays(need,Y){
  const c=calcYear(Y);
  const budS=Math.max(0,5-c.clsAll.sueltos), budV=Math.max(0,c.freePlan.vac), budA=Math.max(0,c.freePlan.ap)+Math.max(0,c.freePlan.adic);
  const runs=[];
  for(const d of need){ const r=runs[runs.length-1]; if(r&&nextHabil(r.end)===d){ r.end=d; r.days.push(d); } else runs.push({start:d,end:d,days:[d]}); }
  runs.forEach(r=>{ r.len=r.days.length; const p=prevHabil(r.start), n=nextHabil(r.end); r.adjVac=[p,n].some(x=>x&&entriesOn(x).some(e=>e.type==='vac')); });
  const n=runs.length;
  function period(i,k){
    let a=runs[i].start, b=runs[k].end, hc=countHabiles(a,b);
    if(hc<5){
      const lim=k+1<n?prevHabil(runs[k+1].start):null;
      let d=b; while(hc<5){ const nd=nextHabil(d); if(!nd||entriesOn(nd).length||(lim&&nd>=lim)) break; d=nd; hc++; } b=d;
      const limB=i>0?nextHabil(runs[i-1].end):null;
      d=a; while(hc<5){ const pd=prevHabil(d); if(!pd||entriesOn(pd).length||(limB&&pd<=limB)) break; d=pd; hc++; } a=d;
    }
    return hc>=5?{start:a,end:b,cost:hc}:null;
  }
  const P=[]; for(let i=0;i<n;i++){ P[i]=[]; for(let k=i;k<n&&k<i+12;k++){ if(k>i&&diff(runs[i].start,runs[k].end)>70) break; P[i][k]=period(i,k); } }
  function solve(budS,budA,preferAP){
    const memo=new Map();
    const better=(x,y)=>{ if(!y) return true; if(x.cost!==y.cost) return x.cost<y.cost; if(x.ap!==y.ap) return preferAP?x.ap>y.ap:x.ap<y.ap; return x.per<y.per; };
    function go(k,s,a){
      if(k===n) return {cost:0,ap:0,per:0,ch:null};
      const key=k+'|'+s+'|'+a; if(memo.has(key)) return memo.get(key);
      let best=null; const L=runs[k].len;
      if(runs[k].adjVac){ const r=go(k+1,s,a); if(r){ const x={cost:r.cost+L,ap:r.ap,per:r.per,ch:{k,kind:'merge',next:r}}; if(better(x,best)) best=x; } }
      else if(L<=4){
        for(let p=0;p<=Math.min(L,budA-a);p++){ const v=L-p; if(v>0&&s+v>budS) continue; const r=go(k+1,s+v,a+p); if(!r) continue; const x={cost:r.cost+L,ap:r.ap+p,per:r.per,ch:{k,kind:'ind',v,p,next:r}}; if(better(x,best)) best=x; }
      }
      for(let m=k;m<n&&m<k+12;m++){ const o=P[k][m]; if(!o) continue; const r=go(m+1,s,a); if(!r) continue; const x={cost:r.cost+o.cost,ap:r.ap,per:r.per+1,ch:{k,m,kind:'per',o,next:r}}; if(better(x,best)) best=x; }
      memo.set(key,best); return best;
    }
    return go(0,0,0);
  }
  let sol=solve(budS,budA,false), constrained=true;
  if(sol&&sol.cost-sol.ap>budV){ const s2=solve(budS,budA,true); if(s2) sol=s2; }
  if(!sol){ sol=solve(99,99,false); constrained=false; }
  const blocks=[];
  for(let ch=sol&&sol.ch;ch;ch=ch.next&&ch.next.ch){
    const r=runs[ch.k];
    if(ch.kind==='per') blocks.push({kind:'per',start:ch.o.start,end:ch.o.end,days:ch.o.cost});
    else if(ch.kind==='merge') blocks.push({kind:'merge',start:r.start,end:r.end,days:r.len});
    else { if(ch.v) blocks.push({kind:'suelto',start:r.days[0],end:r.days[ch.v-1],days:ch.v}); if(ch.p) blocks.push({kind:'ap',start:r.days[ch.v],end:r.days[r.len-1],days:ch.p}); }
  }
  const vacUsed=sol?sol.cost-sol.ap:0, apUsed=sol?sol.ap:0;
  const allIn=n?Math.max(5,countHabiles(runs[0].start,runs[n-1].end)):0;
  return {Y,need,runs,blocks,cost:sol?sol.cost:0,vacUsed,apUsed,sueltosUsed:blocks.filter(b=>b.kind==='suelto').reduce((s,b)=>s+b.days,0),
    feasible:constrained&&vacUsed<=budV,budS,budV,budA,allIn};
}

/* ================= Interfaz ================= */
const VIEWS=[['home','Resumen','◎'],['year','Año','▦'],['month','Mes','▤'],['plan','Planificar','✦'],['list','Registros','☰'],['settings','Ajustes','⚙']];
function renderTabs(){ const t=$('tabs'); t.replaceChildren(...VIEWS.map(([k,l,ic])=>h('button',{class:ui.view===k?'on':'',onclick:()=>go(k)},h('span',{class:'ic'},ic),h('span',null,l)))); }
function go(v){ ui.view=v; saveUi(); render(); window.scrollTo(0,0); }
let sel=null; // selección de rango {a,b}
function render(){
  renderTabs(); $('yLbl').textContent=ui.year;
  const v=$('view'); v.replaceChildren();
  ({home:vHome,year:vYear,month:vMonth,plan:vPlan,list:vList,settings:vSettings})[ui.view](v);
}
$('yPrev').onclick=()=>{ ui.year--; saveUi(); render(); };
$('yNext').onclick=()=>{ ui.year++; saveUi(); render(); };
let toastT=null;
function toast(msg,act){ document.querySelectorAll('.toast').forEach(t=>t.remove()); const t=h('div',{class:'toast'},msg,act?h('button',{onclick:()=>{ act.fn(); t.remove(); }},act.label):null); document.body.append(t); clearTimeout(toastT); toastT=setTimeout(()=>t.remove(),act?7000:3500); }
const sw=c=>h('span',{class:'sw',style:`background:${c}`});
function legend(){ return h('div',{class:'legend'},
  h('span',null,sw('var(--vac)'),'Vacaciones'),h('span',null,sw('var(--vacprev)'),'Vac. año anterior'),h('span',null,sw('var(--adic)'),'Adicionales'),
  h('span',null,sw('var(--ap)'),'Asuntos part.'),h('span',null,sw('var(--approv)'),'AP año anterior'),h('span',null,sw('var(--enf)'),'Enfermedad'),
  h('span',null,sw('var(--otro)'),'Otro'),h('span',null,sw('var(--festbg)'),'Festivo'),h('span',null,h('span',{class:'sw',style:'background:var(--tt);height:4px'}),'Teletrabajo'),
  h('span',null,h('span',{class:'sw',style:'background:repeating-linear-gradient(45deg,#999 0 2px,transparent 2px 5px);border:1px dashed #888'}),'Planificado')); }

/* ---------- Resumen ---------- */
function poolCard(c,p,title){
  const T=c.A.tot[p], u=c.use[p], f=c.free[p], fp=c.freePlan[p];
  const w=x=>T>0?Math.max(0,Math.min(100,x/T*100)):0;
  return h('div',{class:'kpi',style:`--c:var(${TYPES[p].cv})`},
    h('span',{class:'l'},title),
    h('b',null,String(Math.max(0,fp)),h('span',{class:'small muted',style:'font-size:14px;font-weight:600'},` / ${T}`)),
    h('div',{class:'bar'},h('i',{style:`width:${w(u.ok)}%;background:var(${TYPES[p].cv})`}),h('i',{style:`width:${w(u.sol)}%;background:var(${TYPES[p].cv});opacity:.6`}),h('i',{class:'plan',style:`width:${w(u.plan)}%;background:var(${TYPES[p].cv});opacity:.45`})),
    h('span',{class:'s'},`${u.ok} concedidos · ${u.sol} solicitados · ${u.plan} planificados`),
    f!==fp?h('span',{class:'s',style:'display:block'},`Sin contar planes: ${f} libres`):null);
}
function alertsBox(W){
  if(!W.length) return h('div',{class:'alert info'},'✅ Todo cuadra con la normativa.');
  const ic={error:'⛔',warn:'⚠️',info:'ℹ️'};
  return h('div',{class:'alerts'},W.map(w=>h('div',{class:'alert '+w.lv,dataset:w.id?{id:w.id}:{},onclick:w.id?()=>editEntry(live(state.entries).find(e=>e.id===w.id)):null},h('span',null,ic[w.lv]),h('span',null,w.t))));
}
function offStats(Y){
  // días sin ir a la oficina y rachas
  const runs=[]; let cur=null; const cnt={we:0,fest:0,perm:0,tt:0};
  for(let d=`${Y}-01-01`;d<=`${Y}-12-31`;d=add(d,1)){
    const off=offOffice(d);
    if(off){ if(isWE(d)) cnt.we++; else if(festOf(d)) cnt.fest++; else if(entriesOn(d).length) cnt.perm++; else cnt.tt++; }
    const perm=entriesOn(d).length>0;
    if(off){ if(cur){ cur.end=d; cur.n++; if(perm) cur.perm++; } else { cur={start:d,end:d,n:1,perm:perm?1:0}; runs.push(cur); } } else cur=null;
  }
  return {cnt,top:runs.filter(r=>r.perm>0).sort((a,b)=>b.n-a.n).slice(0,4)};
}
function saldoStrip(Y,opts={}){
  const c=calcYear(Y), nat=calcNatural(Y), t=today();
  const card=(p,title)=>{ const T=c.A.tot[p], u=c.use[p], fp=c.freePlan[p], f=c.free[p];
    return h('div',{class:'sal'+(fp<0?' over':fp===0?' zero':''),style:`--c:var(${TYPES[p].cv})`},
      h('div',{class:'sal-l'},title),
      h('div',{class:'sal-n'},fp<0?`+${-fp}`:String(fp),h('small',null,fp<0?'te pasas':(fp===1?'disponible':'disponibles'))),
      h('div',{class:'sal-s'},'De ',h('b',null,String(T)),h('span',{class:'sal-det'},`: ${u.ok} concedidos`,u.sol?`, ${u.sol} solicitados`:'',u.plan?h('span',null,', ',h('b',null,`${u.plan} planificados`)):''),
        h('span',{class:'sal-mob'},u.plan?` · ${u.plan} plan.`:''),
        u.plan?h('div',{class:'sal-det'},`Sin contar lo planificado: ${f}`):null)); };
  const pools=[card('vac',`Vacaciones ${Y}`),card('ap',`Asuntos part. ${Y}`)];
  if(c.A.tot.adic>0||c.use.adic.ok+c.use.adic.sol+c.use.adic.plan>0) pools.push(card('adic',`Adicionales ${Y}`));
  // año anterior todavía en plazo
  const cp=calcYear(Y-1), prevOpen=t<=lastDeadline(Y-1)&&t>=`${Y}-01-01`;
  if(prevOpen&&POOLS.some(p=>cp.freePlan[p]!==0)){
    const fpv=POOLS.reduce((s,p)=>s+cp.freePlan[p],0);
    pools.push(h('div',{class:'sal'+(fpv<0?' over':''),style:'--c:var(--vacprev)'},h('div',{class:'sal-l'},`Del año ${Y-1}`),h('div',{class:'sal-n'},String(fpv),h('small',null,'disponibles')),
      h('div',{class:'sal-s'},POOLS.filter(p=>cp.freePlan[p]).map(p=>`${cp.freePlan[p]} ${({vac:'vac.',adic:'adic.',ap:'AP'})[p]} hasta ${fmtN(cp.dls[p]).slice(0,5)}`).join(' · '))));
  }
  // estado del plan
  const W=[...c.W,...nat.W].filter(w=>w.lv!=='info');
  const nPlan=c.use.vac.plan+c.use.ap.plan+c.use.adic.plan;
  const pills=[h('span',{class:'pill'+(c.clsAll.sueltos>5?' bad':'')},`Días sueltos ${c.clsAll.sueltos} / 5`),
    h('span',{class:'pill'+(c.summer>=c.halfNeed?' good':'')},`Verano ${c.summer} / mín. ${c.halfNeed}`),
    h('span',{class:'pill',title:`Plazo en ${Y+1}: vacaciones ${fmtN(c.dls.vac)}, asuntos particulares ${fmtN(c.dls.ap)}, adicionales ${fmtN(c.dls.adic)}`},`Plazo ${fmtN(c.dls.vac).slice(0,5)}${c.dls.ap!==c.dls.vac?' / AP '+fmtN(c.dls.ap).slice(0,5):''}`)];
  if(W.length) pills.unshift(h('span',{class:'pill bad'},`⚠ ${pl(W.length,'problema','problemas')}`,nPlan?h('button',{onclick:()=>openOptimizer(Y)},'Revisar plan'):h('button',{onclick:()=>go('home')},'Ver')));
  else if(nPlan) pills.unshift(h('span',{class:'pill good'},'✓ El plan cumple las reglas',h('button',{onclick:()=>openOptimizer(Y)},'Revisar y optimizar')));
  return h('div',null,h('div',{class:'saldo'},pools),h('div',{class:'salx'},pills));
}
function vHome(v){
  const Y=ui.year, c=calcYear(Y), nat=calcNatural(Y), t=today();
  const W=[...c.W,...nat.W];
  // Año anterior en plazo
  const cp=calcYear(Y-1), prevOpen=t<=lastDeadline(Y-1)&&t>=`${Y}-01-01`;
  if(false&&prevOpen){ const left=POOLS.reduce((s,p)=>s+Math.max(0,cp.freePlan[p]),0); if(left>0) W.unshift({lv:'warn',t:`De ${Y-1} te quedan ${left} días sin planificar (${['vac','adic','ap'].filter(p=>cp.freePlan[p]>0).map(p=>cp.freePlan[p]+' '+({vac:'vac.',adic:'adic.',ap:'AP'})[p]).join(', ')}). Plazo: ${fmtN(cp.dl)}.`}); }
  const leftY=POOLS.reduce((s,p)=>s+Math.max(0,c.freePlan[p]),0);
  if(leftY>0&&t>`${Y}-09-30`&&t<=lastDeadline(Y)) W.push({lv:'info',t:`Te quedan ${leftY} días de ${Y} sin planificar. Plazo: vacaciones hasta el ${fmtN(c.dls.vac)}, asuntos particulares hasta el ${fmtN(c.dls.ap)}.`});
  if(c.summer<c.halfNeed&&Y>=yearOf(t)) W.push({lv:'info',t:`Al menos la mitad de las vacaciones (${c.halfNeed} días) deben ir entre el 16 de junio y el 15 de septiembre, salvo que tu calendario laboral diga otra cosa. Llevas ${c.summer}.`});
  v.append(h('div',{class:'grid'},
    h('div',{class:'card'},
      h('div',{class:'row'},h('h2',{style:'margin:0'},`Saldo ${Y}`),h('span',{class:'spacer'}),h('button',{class:'btn pri sm',onclick:()=>editEntry(null,{start:t>=`${Y}-01-01`&&t<=`${Y}-12-31`?t:`${Y}-01-02`})},'+ Añadir permiso')),
      h('p',{class:'hint',style:'margin:4px 0 10px'},'El número grande es lo que te queda por planificar (ya descontado lo concedido, lo solicitado y lo planificado).'),
      saldoStrip(Y)),
    h('div',{class:'grid g2'},
      h('div',{class:'card'},h('h2',null,'Avisos'),alertsBox(W)),
      nextCard(Y)),
    h('div',{class:'grid g2'},enfCard(Y),offCard(Y)),
    monthChart(Y)
  ));
}
function nextCard(Y){
  const t=today(); let list=ix().ents.filter(e=>e.end>=t).slice(0,6), title='Próximas ausencias';
  if(!list.length){ list=ix().ents.filter(e=>yearOf(e.start)===Y).slice(-6); title=`Ausencias de ${Y}`; }
  return h('div',{class:'card'},h('h2',null,title),list.length?h('div',{class:'list'},list.map(entryItem)):h('div',{class:'empty'},'Nada anotado.'));
}
function entryItem(e){
  const hd=habilesOf(e).length, prev=e.cargo&&e.cargo<yearOf(e.start);
  return h('div',{class:'item',onclick:()=>editEntry(e)},
    h('span',{class:'sw',style:`background:${colorOf(e)};width:14px;height:34px`}),
    h('div',{class:'t'},h('b',null,fmtRange(e.start,e.end)),h('span',{class:'small muted'},`${labelOf(e)}${prev?' · cargo '+e.cargo:''} · ${pl(hd,'día hábil','días hábiles')}${e.note?' · '+e.note:''}`)),
    h('span',{class:'badge '+e.status},STATUS[e.status]));
}
function enfCard(Y){
  const years=new Set(); ix().ents.filter(e=>e.type==='enf').forEach(e=>{ for(let y=yearOf(e.start);y<=yearOf(e.end);y++) years.add(y); });
  [Y,Y-1,Y-2].forEach(y=>years.add(y));
  const rows=[...years].sort((a,b)=>b-a).map(y=>{ const n=calcNatural(y); return h('tr',null,h('td',null,h('b',null,String(y))),h('td',null,`${n.enf} / 4`),h('td',{class:'small'},n.enfList.length?n.enfList.map(e=>fmtRange(e.start,e.end)).join(' · '):h('span',{class:'muted'},'Sin registros'))); });
  const prev=[...years].filter(y=>y<Y&&calcNatural(y).enf>0);
  return h('div',{class:'card'},h('h2',null,'Enfermedad sin baja (código 120)'),
    h('p',{class:'small',style:'margin:0 0 8px'},prev.length?`Sí la has usado en años anteriores: ${prev.sort((a,b)=>b-a).map(y=>`${y} (${calcNatural(y).enf} d)`).join(', ')}.`:'No consta que la hayas usado en años anteriores (si la usaste, añádela en Registros).'),
    h('table',{class:'t'},h('tr',null,h('th',null,'Año'),h('th',null,'Días'),h('th',null,'Fechas')),rows),
    h('p',{class:'hint'},'Hasta 4 días por año natural, máximo 3 seguidos. Adjuntar justificante médico o declaración responsable.'));
}
function offCard(Y){
  const s=offStats(Y), tot=s.cnt.we+s.cnt.fest+s.cnt.perm+s.cnt.tt;
  return h('div',{class:'card'},h('h2',null,`Días sin ir a la oficina en ${Y}`),
    h('div',{class:'row',style:'gap:16px;margin-bottom:8px'},h('span',null,h('b',{style:'font-size:24px'},String(tot)),' días'),
      h('span',{class:'small muted'},`${s.cnt.we} fines de semana · ${s.cnt.fest} festivos · ${s.cnt.perm} de permiso · ${s.cnt.tt} de teletrabajo`)),
    h('h3',null,'Estancias más largas (con permiso)'),
    s.top.length?h('div',{class:'list'},s.top.map(r=>h('div',{class:'item',onclick:()=>{ ui.view='month'; ui.month=+r.start.slice(5,7); ui.year=yearOf(r.start); saveUi(); render(); }},
      h('div',{class:'t'},h('b',null,`${r.n} días seguidos`),h('span',{class:'small muted'},`${fmtRange(r.start,r.end)} · ${pl(r.perm,'día de permiso','días de permiso')}`))))):h('div',{class:'empty'},'Aún no hay estancias.'));
}
function monthChart(Y){
  const ks=['vac','adic','ap','enf','otro'], data=MES.map(()=>({vac:0,adic:0,ap:0,enf:0,otro:0,tt:0,fest:0}));
  for(let d=`${Y}-01-01`;d<=`${Y}-12-31`;d=add(d,1)){ const m=+d.slice(5,7)-1; if(!isHabil(d)){ if(!isWE(d)) data[m].fest++; continue; } const es=entriesOn(d); if(es.length) data[m][es[0].type]++; else if(isTT(d)) data[m].tt++; }
  const max=Math.max(8,...data.map(x=>ks.reduce((s,k)=>s+x[k],0)+x.tt+x.fest));
  return h('div',{class:'card'},h('h2',null,`Días laborables fuera de la oficina por mes (${Y})`),
    h('div',{class:'chart'},data.map(x=>{ const sum=ks.reduce((s,k)=>s+x[k],0)+x.tt+x.fest; return h('div',{class:'col'},
      ...ks.map(k=>x[k]?h('i',{style:`height:${x[k]/max*100}%;background:var(${TYPES[k].cv})`,title:`${TYPES[k].name}: ${x[k]}`}):null),
      x.fest?h('i',{style:`height:${x.fest/max*100}%;background:var(--fest)`,title:`Festivos: ${x.fest}`}):null,
      x.tt?h('i',{style:`height:${x.tt/max*100}%;background:var(--tt);opacity:.55`,title:`Teletrabajo: ${x.tt}`}):null,
      sum?h('span',{class:'v'},String(sum)):null); })),
    h('div',{class:'chart lbl',style:'height:auto'},MESC.map(m=>h('span',null,m))),
    h('div',{class:'legend',style:'margin-top:8px'},h('span',null,sw('var(--vac)'),'Vacaciones'),h('span',null,sw('var(--ap)'),'AP'),h('span',null,sw('var(--adic)'),'Adicionales'),h('span',null,sw('var(--enf)'),'Enfermedad'),h('span',null,sw('var(--fest)'),'Festivos entre semana'),h('span',null,h('span',{class:'sw',style:'background:var(--tt);opacity:.55'}),'Teletrabajo')));
}

/* ---------- Año ---------- */
function dayClasses(d){
  const cls=['d']; const es=entriesOn(d), f=festOf(d);
  if(isWE(d)) cls.push('we'); if(f&&!isWE(d)) cls.push('fest'); else if(f) cls.push('fest');
  if(isTT(d)&&!es.length) cls.push('tt');
  let style='';
  if(es.length&&(isHabil(d)||es.length)){ const e=es[0]; if(isHabil(d)){ cls.push('ent'); style=`background:${colorOf(e)}`; if(e.status==='plan') cls.push('plan'); if(e.status==='sol') cls.push('sol'); } }
  if(d===today()) cls.push('today');
  if(sel&&sel.a&&((sel.b&&d>=sel.a&&d<=sel.b)||d===sel.a)) cls.push('sel');
  return {cls:cls.join(' '),style};
}
function miniMonth(Y,m){
  const first=`${Y}-${pad(m)}-01`, n=lastDay(Y,m), off=dow(first);
  const g=h('div',{class:'mg'},DIAL.map(x=>h('span',{class:'hd'},x)));
  for(let i=0;i<off;i++) g.append(h('span',{class:'d blank'}));
  for(let i=1;i<=n;i++){ const d=`${Y}-${pad(m)}-${pad(i)}`, c=dayClasses(d), es=entriesOn(d), f=festOf(d);
    g.append(h('span',{class:c.cls,style:c.style,title:[f?f.name:'',...es.map(labelOf),isTT(d)&&!es.length?'Teletrabajo':''].filter(Boolean).join(' · '),onclick:()=>dayClick(d)},String(i))); }
  return h('div',{class:'mon'},h('h4',{onclick:()=>{ ui.view='month'; ui.month=m; saveUi(); render(); }},MES[m-1]),g);
}
function selBar(){
  if(!sel) return null;
  return h('div',{class:'selbar'},h('span',null,sel.a?`Desde el ${fmtY(sel.a)}. Ahora toca el último día que quieres estar fuera (o el mismo día si es solo uno).`:'Toca el primer día que quieres estar fuera.'),h('span',{class:'spacer'}),
    h('button',{class:'btn sm',onclick:()=>{ sel=null; render(); }},'Cancelar'));
}
function startSel(){ sel={a:null,b:null}; render(); }
function dayClick(d){
  if(sel){
    if(!sel.a||d<sel.a){ sel={a:d,b:null}; render(); return; }
    const a=sel.a; sel=null; render(); planRange(a,d); return;
  }
  daySheet(d);
}
/* Planificar un periodo elegido en el calendario: la app decide qué días pedir y de qué tipo */
function planRange(a,b){
  if(diff(a,b)>120){ toast('Elige un periodo de 4 meses como máximo'); return; }
  const r=simulate(a,b,yearOf(a));
  openDlg(h('h2',null,'Planificar periodo'),
    h('div',{class:'small muted',style:'margin-top:-6px'},`Del ${fmtY(a)} al ${fmtY(b)} · ${pl(diff(a,b)+1,'día','días')} fuera · cargo a ${r.Y}`),
    simView(r,true),
    h('div',{class:'row'},h('button',{class:'btn sm',onclick:()=>editEntry(null,{start:a,end:b})},'Prefiero elegir yo el tipo de permiso'),h('span',{class:'spacer'}),h('button',{class:'btn',onclick:closeDlg},'Cerrar')));
}
function vYear(v){
  const Y=ui.year;
  v.append(selBar()||'',saldoStrip(Y),h('div',{class:'row',style:'margin-bottom:10px'},h('h2',{style:'margin:0'},`Calendario ${Y}`),h('span',{class:'spacer'}),
    h('button',{class:'btn pri sm',onclick:startSel},'✦ Planificar periodo'),
    h('button',{class:'btn sm',onclick:()=>editEntry(null,{start:`${Y}-${pad(ui.month)}-01`})},'+ Permiso')),
    h('div',{class:'card',style:'margin-bottom:12px;padding:10px'},legend()),
    h('div',{class:'year'},Array.from({length:12},(_,i)=>miniMonth(Y,i+1))));
}
/* ---------- Mes ---------- */
function monthCard(Y,m,big){
  const first=`${Y}-${pad(m)}-01`, n=lastDay(Y,m), last=`${Y}-${pad(m)}-${pad(n)}`;
  const g=h('div',{class:'mbig'},DIA.map(x=>h('span',{class:'hd'},x)));
  const start=add(first,-dow(first)), endD=add(last,6-dow(last));
  const st={perm:0,tt:0,fest:0,office:0};
  for(let d=start;d<=endD;d=add(d,1)){
    const out=+d.slice(5,7)!==m, es=entriesOn(d), f=festOf(d), tt=isTT(d)&&!es.length;
    if(!out){ if(isHabil(d)){ if(es.length) st.perm++; else if(tt) st.tt++; else st.office++; } else if(f&&!isWE(d)) st.fest++; }
    const cls=['cell']; if(isWE(d)) cls.push('we'); if(f) cls.push('fest'); if(tt) cls.push('ttc'); if(out) cls.push('out'); if(d===today()) cls.push('today');
    if(sel&&sel.a&&((sel.b&&d>=sel.a&&d<=sel.b)||d===sel.a)) cls.push('sel');
    g.append(h('div',{class:cls.join(' '),onclick:()=>dayClick(d)},h('span',{class:'n'},String(+d.slice(8))),
      f&&!out?h('span',{class:'fl'},f.name):null,
      // Solo los días hábiles gastan: en festivos y fines de semana dentro de un permiso se ve una raya fina, sin etiqueta
      ...(out?[]:es.map(e=>isHabil(d)?h('span',{class:'lab'+(e.status==='plan'?' plan':''),style:`background:${colorOf(e)}`,title:labelOf(e)+' · '+STATUS[e.status]},shortOf(e)+(e.status==='sol'?' ⏳':e.status==='plan'?' ✎':''))
        :h('span',{class:'lab cont',style:`background:${colorOf(e)}`,title:`${labelOf(e)} · no gasta día (${isWE(d)?'fin de semana':'festivo'})`}))),
      tt&&!out?h('span',{class:'ttl',title:'Teletrabajo'},'⌂ TT'):null));
  }
  return h('div',{class:'card',style:'padding:10px'},h('div',{class:'mtitle'},`${MES[m-1]} ${Y}`),g,
    h('div',{class:'mstats'},h('span',null,'Oficina ',h('b',null,String(st.office))),h('span',null,'Teletrabajo ',h('b',null,String(st.tt))),h('span',null,'Permisos ',h('b',null,String(st.perm))),h('span',null,'Festivos ',h('b',null,String(st.fest)))));
}
const twoMonths=()=>window.innerWidth>=1100;
function vMonth(v){
  const Y=ui.year, m=ui.month, two=twoMonths();
  const nav=d=>{ let mm=ui.month+d, yy=ui.year; if(mm<1){ mm=12; yy--; } if(mm>12){ mm=1; yy++; } ui.month=mm; ui.year=yy; saveUi(); render(); };
  const m2=m===12?1:m+1, Y2=m===12?Y+1:Y;
  const title=two?`${MES[m-1]}${Y2!==Y?' '+Y:''} – ${MES[m2-1]} ${Y2}`:`${MES[m-1]} ${Y}`;
  v.append(selBar()||'',saldoStrip(Y),
    h('div',{class:'row',style:'margin-bottom:10px'},h('button',{class:'btn sm',onclick:()=>nav(-1),title:'Mes anterior'},'‹'),h('h2',{style:'margin:0;text-transform:capitalize;min-width:150px;text-align:center'},title),h('button',{class:'btn sm',onclick:()=>nav(1),title:'Mes siguiente'},'›'),
      h('button',{class:'btn sm',onclick:()=>{ ui.month=+today().slice(5,7); ui.year=yearOf(today()); saveUi(); render(); }},'Hoy'),
      h('span',{class:'spacer'}),h('button',{class:'btn pri sm',onclick:startSel},'✦ Planificar periodo'),h('button',{class:'btn sm',onclick:()=>editEntry(null,{start:`${Y}-${pad(m)}-01`})},'+ Permiso')),
    two?h('div',{class:'months2'},monthCard(Y,m),monthCard(Y2,m2)):monthCard(Y,m),
    h('div',{class:'card',style:'padding:10px;margin-top:12px'},legend()));
}
let rsT=null, wasTwo=twoMonths();
window.addEventListener('resize',()=>{ clearTimeout(rsT); rsT=setTimeout(()=>{ const t=twoMonths(); if(t!==wasTwo){ wasTwo=t; if(ui.view==='month'&&!$('dlg').open) render(); } },200); });
/* ---------- Ficha de día ---------- */
function openDlg(...kids){ const d=$('dlg'); d.replaceChildren(h('div',{class:'dlg'},...kids)); if(!d.open) d.showModal(); }
function closeDlg(){ const d=$('dlg'); if(d.open) d.close(); }
$('dlg').addEventListener('click',e=>{ if(e.target===$('dlg')) closeDlg(); });
function daySheet(d){
  const es=entriesOn(d), f=festOf(d), ov=ix().ttOv.get(d), rule=ttByRule(d), tt=isTT(d);
  const lines=[];
  if(isWE(d)) lines.push('Fin de semana');
  if(f) lines.push((f.type==='cierre'?'🔒 ':'🎉 ')+f.name);
  if(isHabil(d)) lines.push(tt?'⌂ Teletrabajo'+(ov!==undefined?' (cambiado solo este día)':''):'🏢 Día de oficina'+(ov!==undefined?' (cambiado solo este día)':''));
  openDlg(h('h2',null,fmtY(d)),h('div',{class:'calcbox'},lines.join(' · ')),
    es.length?h('div',{class:'list'},es.map(e=>entryItem(e))):null,
    h('div',{class:'row'},
      h('button',{class:'btn pri',onclick:()=>editEntry(null,{start:d})},'+ Permiso desde este día'),
      isHabil(d)?h('button',{class:'btn',onclick:()=>{ const ex=state.ttOv.find(o=>o.date===d&&!o.deleted); if(ex) remove('ttOv',ex.id); else upsert('ttOv',{id:'ov-'+d,date:d,tt:!rule}); closeDlg(); render(); toast(isTT(d)?'Marcado como teletrabajo':'Marcado como día de oficina'); }},ov!==undefined?'Volver al horario habitual':(tt?'Este día voy a la oficina':'Este día teletrabajo')):null,
      h('span',{class:'spacer'}),h('button',{class:'btn',onclick:closeDlg},'Cerrar')));
}
/* ---------- Formulario de permiso ---------- */
function editEntry(e,pre={}){
  const isNew=!e; const r=e?clone(e):{id:uid(),type:'vac',start:pre.start||today(),end:pre.end||pre.start||today(),status:'plan',note:'',label:'',cargo:null};
  if(isNew) r.cargo=cargoDefault(r.type,r.start);
  const fType=h('select',null,Object.entries(TYPES).map(([k,t])=>h('option',{value:k},t.name))); fType.value=r.type;
  const fStart=h('input',{type:'date',value:r.start}), fEnd=h('input',{type:'date',value:r.end});
  const fCargo=h('select'), fStatus=h('select',null,Object.entries(STATUS).map(([k,l])=>h('option',{value:k},l))); fStatus.value=r.status;
  const fLabel=h('input',{type:'text',value:r.label||'',placeholder:'Formación, mudanza, matrimonio…'}), fNote=h('input',{type:'text',value:r.note||'',placeholder:'Playa, viaje…'});
  const lblWrap=h('label',{class:'f full'},'Tipo de permiso (texto)',fLabel), cargoWrap=h('label',{class:'f'},'Con cargo al año',fCargo);
  const box=h('div',{class:'calcbox'}), err=h('div',{class:'err'}), issueBox=h('div');
  let cargoTouched=!isNew, issues=[];
  function fillCargo(){
    const Y=yearOf(fStart.value||r.start); const opts=[Y]; if(POOLS.includes(fType.value)&&(fStart.value||'')<=deadline(Y-1,fType.value)) opts.unshift(Y-1);
    const cur=+fCargo.value||r.cargo; fCargo.replaceChildren(...opts.map(y=>h('option',{value:y},y<Y?`${y} (año anterior)`:String(y))));
    fCargo.value=cargoTouched&&opts.includes(cur)?cur:cargoDefault(fType.value,fStart.value);
  }
  function upd(){
    err.textContent='';
    const t=fType.value; lblWrap.hidden=t!=='otro'; cargoWrap.hidden=!POOLS.includes(t);
    if(fEnd.value<fStart.value) fEnd.value=fStart.value;
    if(!isoDate(fStart.value)||!isoDate(fEnd.value)){ box.textContent='Indica las fechas.'; return; }
    fillCargo();
    // simular con este permiso
    const tmp=Object.assign({},r,{type:t,start:fStart.value,end:fEnd.value,status:fStatus.value,cargo:POOLS.includes(t)?+fCargo.value:null});
    const probs=()=>{ const ys=new Set([tmp.cargo||yearOf(tmp.start),yearOf(tmp.start),yearOf(tmp.end)]); const out=[]; ys.forEach(y=>{ [...calcYear(y).W,...calcNatural(y).W].forEach(w=>{ if(w.lv!=='info') out.push(w.t.replace(/\d+/g,'#')+'|'+w.t); }); }); return out; };
    const base=new Set(probs().map(x=>x.split('|')[0]));
    const bak=state.entries; state.entries=bak.filter(x=>x.id!==r.id).concat(tmp); dirty();
    const hd=habilesOf(tmp), lines=[h('div',null,h('b',null,pl(hd.length,'día hábil','días hábiles')),` · ${diff(tmp.start,tmp.end)+1} naturales`)];
    if(POOLS.includes(t)){ const c=calcYear(tmp.cargo); const T={vac:'vacaciones',adic:'adicionales',ap:'asuntos particulares'}[t];
      lines.push(h('div',null,`Te quedarían ${c.freePlan[t]} de ${c.A.tot[t]} ${T} de ${tmp.cargo} (contando planes).`));
      if(t==='vac'){ const ch=c.clsAll.chains.find(x=>x.days.includes(hd[0])); if(ch) lines.push(h('div',null,ch.period?`Forma parte de un periodo de ${ch.n} días hábiles seguidos.`:`Cuenta como días sueltos (${ch.n} hábiles seguidos < 5). Sueltos en ${tmp.cargo}: ${c.clsAll.sueltos} / 5.`)); }
      const W=c.W.filter(w=>w.id===tmp.id||!w.id); W.forEach(w=>lines.push(h('div',{style:`color:var(${w.lv==='error'?'--bad':'--warn'})`},(w.lv==='error'?'⛔ ':'⚠️ ')+w.t)));
    }
    if(t==='enf'){ const nat=calcNatural(yearOf(tmp.start)); lines.push(h('div',null,`Enfermedad en ${yearOf(tmp.start)}: ${nat.enf} / 4 días.`)); nat.W.filter(w=>/Enfermedad|enfermedad/.test(w.t)).forEach(w=>lines.push(h('div',{style:'color:var(--bad)'},'⛔ '+w.t))); }
    const ov=hd.filter(d=>entriesOn(d).length>1); if(ov.length) lines.push(h('div',{style:'color:var(--bad)'},`⛔ Se solapa con otro permiso (${fmt(ov[0])}).`));
    const ttn=hd.filter(d=>{ const o=ix().ttOv.get(d); return o!==undefined?o:ttByRule(d); }).length; if(ttn) lines.push(h('div',{class:'muted'},`Incluye ${pl(ttn,'día de teletrabajo','días de teletrabajo')}.`));
    issues=probs().filter(x=>!base.has(x.split('|')[0])).map(x=>x.split('|').slice(1).join('|'));
    if(ov.length) issues.push(`Se solapa con otro permiso (${fmtY(ov[0])}).`);
    state.entries=bak; dirty();
    box.replaceChildren(...lines); issueBox.replaceChildren();
  }
  fType.addEventListener('change',()=>{ cargoTouched=false; upd(); });
  fStart.addEventListener('change',()=>{ cargoTouched=false; if(fEnd.value<fStart.value) fEnd.value=fStart.value; upd(); });
  fEnd.addEventListener('change',upd); fStatus.addEventListener('change',upd);
  fCargo.addEventListener('change',()=>{ cargoTouched=true; upd(); });
  openDlg(h('h2',null,isNew?'Nuevo permiso':'Editar permiso'),
    h('div',{class:'fg'},h('label',{class:'f full'},'Tipo',fType),lblWrap,h('label',{class:'f'},'Desde',fStart),h('label',{class:'f'},'Hasta (incluido)',fEnd),cargoWrap,h('label',{class:'f'},'Estado',fStatus),h('label',{class:'f full'},'Nota',fNote)),
    box,err,issueBox,
    h('div',{class:'row'},h('button',{class:'btn pri',onclick:()=>{
      if(!isoDate(fStart.value)||!isoDate(fEnd.value)){ err.textContent='Fechas no válidas.'; return; }
      if(diff(fStart.value,fEnd.value)>366){ err.textContent='El permiso no puede durar más de un año.'; return; }
      const doSave=then=>{ Object.assign(r,{type:fType.value,start:fStart.value,end:fEnd.value,status:fStatus.value,note:fNote.value.trim(),label:fType.value==='otro'?fLabel.value.trim():'',cargo:POOLS.includes(fType.value)?+fCargo.value:null});
        upsert('entries',r); closeDlg(); render(); toast(isNew?'Permiso añadido':'Cambios guardados'); if(then) then(); };
      if(!issues.length) return doSave();
      const canOpt=POOLS.includes(fType.value)&&fStatus.value==='plan';
      issueBox.replaceChildren(h('div',{class:'issues'},h('b',null,'⚠ Con este permiso dejas de cumplir las reglas:'),h('ul',{style:'margin:0;padding-left:18px'},issues.map(x=>h('li',null,x))),
        h('div',{class:'row'},canOpt?h('button',{class:'btn pri sm',onclick:()=>doSave(()=>openOptimizer(+fCargo.value))},'Guardar y optimizar el plan'):null,
          h('button',{class:'btn sm',onclick:()=>doSave()},'Guardar igualmente'),h('button',{class:'btn sm',onclick:()=>issueBox.replaceChildren()},'Seguir editando')),
        canOpt?h('div',{class:'hint'},'«Optimizar» reparte tus días planificados entre vacaciones, asuntos particulares y adicionales para cumplir los límites, cambiando lo mínimo. No toca lo concedido ni lo solicitado.'):null));
      issueBox.scrollIntoView({block:'nearest'});
    }},'Guardar'),
    !isNew?h('button',{class:'btn danger',onclick:()=>{ const old=clone(e); remove('entries',e.id); closeDlg(); render(); toast('Permiso borrado',{label:'Deshacer',fn:()=>{ upsert('entries',old); render(); }}); }},'Borrar'):null,
    h('span',{class:'spacer'}),h('button',{class:'btn',onclick:closeDlg},'Cancelar')));
  upd();
}

/* ---------- Optimizador del plan ---------- */
function optimizePlan(Y){
  const c=calcYear(Y), A=c.A.tot, used=p=>c.use[p].ok+c.use[p].sol;
  const planE=ix().ents.filter(e=>POOLS.includes(e.type)&&e.cargo===Y&&e.status==='plan');
  if(!planE.length) return {empty:true};
  const firmVac=new Set(); ix().ents.filter(e=>e.type==='vac'&&e.cargo===Y&&e.status!=='plan').forEach(e=>habilesOf(e).forEach(d=>firmVac.add(d)));
  const fc=classify(firmVac), chainOf=new Map(); fc.chains.forEach(ch=>ch.days.forEach(d=>chainOf.set(d,ch)));
  const budV=A.vac-used('vac'), budA=A.ap-used('ap'), budD=A.adic-used('adic'), budS=5-fc.sueltos;
  const orig=new Map(), dropped=new Set();
  for(const e of planE) for(const d of habilesOf(e)){ if(entriesOn(d).some(x=>x.status!=='plan')){ dropped.add(d); continue; } if(!orig.has(d)) orig.set(d,{type:e.type,note:e.note||''}); }
  const days=[...orig.keys()].sort(), runs=[];
  for(const d of days){ const r=runs[runs.length-1]; if(r&&nextHabil(r.days[r.days.length-1])===d) r.days.push(d); else runs.push({days:[d]}); }
  const sd=(ch)=>ch&&!ch.period?ch.n:0;
  function options(run,ri){
    const D=run.days, L=D.length, chP=chainOf.get(prevHabil(D[0])), chN=chainOf.get(nextHabil(D[L-1])), out=[];
    const chgOf=segs=>segs.reduce((s,g)=>s+g.days.filter(d=>orig.get(d).type!==g.type).length,0);
    // todo vacaciones
    { const tot=L+(chP?chP.n:0)+(chN?chN.n:0); const ds=tot>=5?-(sd(chP)+sd(chN)):L; const segs=[{type:'vac',days:D}]; out.push({segs,ds,da:0,dd:0,dv:L,extra:0,chg:chgOf(segs)}); }
    // mezclas: un bloque de vacaciones y otro de AP/adicionales
    for(let q=1;q<=L;q++){
      const v=L-q;
      for(const first of (v?['vac','non']:['non'])){
        const vacDays=first==='vac'?D.slice(0,v):D.slice(q), non=first==='vac'?D.slice(v):D.slice(0,q);
        const chV=first==='vac'?chP:chN, chNon=first==='vac'?chN:chP;
        if(v===0&&((chP&&chP.period)||(chN&&chN.period))) continue;
        if(v>0&&chNon&&chNon.period) continue;
        const vTot=v+(chV?chV.n:0); if(v>0&&vTot>=5) continue; // el AP quedaría pegado a un periodo
        const ds=v>0?v:0;
        for(let a=0;a<=q;a++){ const d=q-a; if(a>budA||d>budD) continue;
          const segs=[]; if(first==='vac'&&v) segs.push({type:'vac',days:vacDays});
          if(a) segs.push({type:'ap',days:non.slice(0,a)}); if(d) segs.push({type:'adic',days:non.slice(a)});
          if(first==='non'&&v) segs.push({type:'vac',days:vacDays});
          out.push({segs,ds,da:a,dd:d,dv:v,extra:0,chg:chgOf(segs)}); }
      }
    }
    // alargar a un periodo de 5 días hábiles
    if(L<5&&!chP&&!chN){
      const free=d=>d&&!entriesOn(d).length&&!orig.has(d);
      let a=D[0], b=D[L-1], n=L, ok=true;
      while(n<5){ const nb=nextHabil(b); if(free(nb)&&!orig.has(nextHabil(nb))){ b=nb; n++; continue; } const pa=prevHabil(a); if(free(pa)&&!orig.has(prevHabil(pa))){ a=pa; n++; continue; } ok=false; break; }
      if(ok){ const all=[]; for(let d=a;d<=b;d=add(d,1)) if(isHabil(d)) all.push(d); const segs=[{type:'vac',days:all}]; out.push({segs,ds:0,da:0,dd:0,dv:all.length,extra:all.length-L,chg:D.filter(d=>orig.get(d).type!=='vac').length}); }
    }
    return out;
  }
  const OP=runs.map(options), memo=new Map();
  function go(k,s,a,d,v){
    if(a>budA||d>budD||v>budV) return null;
    if(k===runs.length) return s<=budS?{cost:0,extra:0,pick:[]}:null;
    const key=k+'|'+s+'|'+a+'|'+d+'|'+v; if(memo.has(key)) return memo.get(key);
    let best=null;
    for(const o of OP[k]){ const r=go(k+1,s+o.ds,a+o.da,d+o.dd,v+o.dv); if(!r) continue;
      const cost=r.cost+o.chg+o.extra*2, extra=r.extra+o.extra;
      if(!best||cost<best.cost||(cost===best.cost&&extra<best.extra)) best={cost,extra,pick:[o,...r.pick]}; }
    memo.set(key,best); return best;
  }
  const best=go(0,0,0,0,0);
  const res={Y,planE,dropped:[...dropped],budV,budA,budD,budS,total:days.length};
  if(!best){
    const cap=Math.max(0,budV)+Math.max(0,budA)+Math.max(0,budD);
    res.ok=false; res.msg=days.length>cap?`Has planificado ${days.length} días y solo te quedan ${cap} (${Math.max(0,budV)} de vacaciones, ${Math.max(0,budA)} de asuntos particulares${budD>0?', '+budD+' adicionales':''}). Quita ${days.length-cap} días planificados de ${Y}.`:'No hay forma de repartir los días cumpliendo el límite de 5 sueltos. Junta días hasta formar bloques de 5 días hábiles seguidos o quita alguno.';
    return res;
  }
  res.ok=true; res.extra=best.extra; res.changes=best.pick.reduce((s,o)=>s+o.chg,0);
  res.segs=best.pick.flatMap(o=>o.segs).filter(g=>g.days.length).map(g=>({type:g.type,start:g.days[0],end:g.days[g.days.length-1],n:g.days.length,note:(orig.get(g.days[0])||orig.get(g.days[g.days.length-1])||{note:''}).note}));
  return res;
}
/* Revisión de todo lo planificado en un año: dos propuestas que cumplen las reglas
   A) mismos días libres que has planificado (solo cambia el tipo de día y, si hace falta, completa periodos);
   B) trabajando desde fuera los días de teletrabajo: solo se piden los días de oficina, repartidos para gastar
      el mínimo en todo el año a la vez (por ejemplo, guarda los 5 sueltos para donde más ahorran). */
function reviewYear(Y){
  const planE=ix().ents.filter(e=>POOLS.includes(e.type)&&e.cargo===Y&&e.status==='plan');
  if(!planE.length) return {empty:true};
  const c=calcYear(Y), now={days:POOLS.reduce((s,p)=>s+c.use[p].plan,0),vac:c.use.vac.plan,ap:c.use.ap.plan,adic:c.use.adic.plan,sueltos:c.clsAll.sueltos,W:[...c.W,...calcNatural(Y).W].filter(w=>w.lv!=='info')};
  const A=optimizePlan(Y);
  if(A.ok) A.days=A.segs.reduce((s,g)=>s+countHabiles(g.start,g.end),0);
  const ids=new Set(planE.map(e=>e.id)), planDays=new Set(); planE.forEach(e=>habilesOf(e).forEach(d=>planDays.add(d)));
  const noteAt=d=>{ const e=planE.find(x=>x.start<=d&&x.end>=d)||planE[0]; return e?e.note:''; };
  const bak=state.entries; let B=null;
  state.entries=bak.filter(e=>!ids.has(e.id)); dirty();
  try{
    const need=[...planDays].filter(d=>!entriesOn(d).length&&!isTT(d)).sort();
    const ttFree=[...planDays].filter(d=>!entriesOn(d).length&&isTT(d)).sort();
    if(need.length){ B=coverDays(need,Y); B.ttFree=ttFree; B.days=B.cost; B.entries=blocksToEntries(Y,B.blocks,noteAt); }
    else B={empty:true,ttFree,days:0,cost:0,feasible:true,blocks:[],entries:[]};
  } finally { state.entries=bak; dirty(); }
  if(A.ok) A.entries=A.segs.map(g=>({id:uid(),type:g.type,start:g.start,end:g.end,status:'plan',cargo:Y,note:g.note||'',label:''}));
  return {Y,planE,now,A,B};
}
function applyPlan(Y,planE,entries,msg){
  const old=planE.map(clone), created=[];
  planE.forEach(e=>remove('entries',e.id));
  entries.forEach(e=>{ created.push(e.id); upsert('entries',e); });
  closeDlg(); render(); toast(msg,{label:'Deshacer',fn:()=>{ created.forEach(id=>remove('entries',id)); old.forEach(e=>upsert('entries',e)); render(); }});
}
function openOptimizer(Y){
  const r=reviewYear(Y);
  const segItem=(type,start,end)=>h('div',{class:'item',style:'cursor:default'},h('span',{class:'sw',style:`background:var(${TYPES[type].cv});width:12px;height:28px`}),h('div',{class:'t'},h('b',null,fmtRange(start,end)),h('span',{class:'small muted'},`${type==='ap'?'Asuntos particulares':TYPES[type].name} · ${pl(countHabiles(start,end),'día','días')}`)));
  const close=h('div',{class:'row'},h('span',{class:'spacer'}),h('button',{class:'btn',onclick:closeDlg},'Cerrar'));
  if(r.empty){ openDlg(h('h2',null,`Revisar el plan de ${Y}`),h('p',null,`No tienes días planificados con cargo a ${Y}. Planifica tus periodos (por ejemplo con «✦ Planificar periodo») y vuelve aquí: la revisión reorganiza todo lo planificado del año a la vez. Lo concedido y lo solicitado no se toca.`),close); return; }
  const n=r.now, A=r.A, B=r.B;
  const aSame=A.ok&&!A.changes&&!A.extra&&!A.dropped.length;
  const bSaves=B&&!B.empty&&B.feasible&&B.days<(A.ok?A.days:n.days);
  const bOnlyTT=B&&B.empty&&B.ttFree.length>0;
  let pick=bSaves||bOnlyTT?'B':'A';
  const body=h('div');
  const card=(key,title,lines,ok)=>h('label',{class:'opt',style:`cursor:${ok?'pointer':'default'};${pick===key?'border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 30%,transparent)':''}`},
    h('input',{type:'radio',name:'optpick',checked:pick===key,disabled:!ok,onchange:()=>{ pick=key; draw(); }}),
    h('div',{style:'flex:1;min-width:0'},h('b',null,title),...lines.map(l=>h('div',{class:'small muted'},l))));
  function draw(){
    const aLines=A.ok?[aSame?'Tu plan ya cumple las reglas: no hay que cambiar nada.':`${pl(A.days,'día','días')} · ${pl(A.changes,'día cambia','días cambian')} de tipo${A.extra?` · ${pl(A.extra,'día más','días más')} para completar un periodo de 5`:''}${A.dropped.length?` · se quitan ${A.dropped.length} que coinciden con permisos ya pedidos`:''}`]:[A.msg];
    const bLines=!B?['—']:B.empty?[B.ttFree.length?`No hace falta pedir nada: todos los días planificados son de teletrabajo (${B.ttFree.length}). Se quitarían del plan.`:'—']
      :B.feasible?[`${pl(B.days,'día','días')} (${B.vacUsed} de vacaciones, ${B.apUsed} de asuntos particulares/adicionales, ${B.sueltosUsed} sueltos)${bSaves?` · ahorras ${(A.ok?A.days:n.days)-B.days}`:''}`,`Dejas de pedir ${pl(B.ttFree.length,'día de teletrabajo','días de teletrabajo')} (los trabajas desde allí): ${B.ttFree.slice(0,10).map(fmt).join(', ')}${B.ttFree.length>10?'…':''}. Si en alguno no vas a poder trabajar, elige A.`]
      :[`No te llega el saldo ni trabajando los días de teletrabajo: harían falta ${B.cost} días.`];
    const sel=pick==='A'?(A.ok?A.entries:null):(B&&B.feasible?B.entries:null);
    body.replaceChildren(...[
      h('div',{class:'calcbox small'},h('b',null,'Ahora: '),`${pl(n.days,'día planificado','días planificados')} (${n.vac} vac., ${n.ap} AP${n.adic?', '+n.adic+' adic.':''}) · sueltos ${n.sueltos}/5 · `,
        n.W.length?h('span',{style:'color:var(--bad);font-weight:700'},pl(n.W.length,'problema','problemas')):h('span',{style:'color:var(--ok);font-weight:700'},'cumple las reglas')),
      n.W.length?h('details',null,h('summary',{class:'small'},'Ver problemas'),alertsBox(n.W)):null,
      card('A','A · Mismos días libres que has planificado',aLines,A.ok&&!aSame),
      card('B','B · Trabajando desde allí los días de teletrabajo',bLines,!!B&&(B.feasible||B.empty)&&(B.empty?bOnlyTT:true)),
      sel?h('div',{class:'chg'},
        h('div',null,h('h3',{style:'margin:4px 0'},'Ahora'),h('div',{class:'list'},r.planE.map(e=>segItem(e.type,e.start,e.end)))),
        h('div',null,h('h3',{style:'margin:4px 0'},'Propuesta'),h('div',{class:'list'},sel.length?sel.map(e=>segItem(e.type,e.start,e.end)):h('div',{class:'empty'},'Nada que pedir'))))
        :null,
      h('div',{class:'row'},h('button',{class:'btn pri',disabled:!sel||(pick==='A'&&aSame),onclick:()=>applyPlan(Y,r.planE,sel,'Plan del año optimizado')},'Aplicar esta propuesta'),h('span',{class:'spacer'}),h('button',{class:'btn',onclick:closeDlg},'Cerrar'))].filter(Boolean));
  }
  openDlg(h('h2',null,`Revisar el plan de ${Y}`),h('p',{class:'small muted',style:'margin:0'},'Revisa a la vez todo lo planificado del año (no toca lo concedido ni lo solicitado) y propone cómo pedirlo cumpliendo las reglas y gastando lo mínimo.'),body);
  draw();
}

/* ---------- Planificar ---------- */
function vPlan(v){
  const Y=ui.year, c=calcYear(Y);
  // Simulador de estancia
  const t=today(); let defFrom=ui.simFrom||`${Y}-07-01`, defTo=ui.simTo||`${Y}-08-31`;
  if(yearOf(defFrom)!==Y){ defFrom=`${Y}-07-01`; defTo=`${Y}-08-31`; }
  const fFrom=h('input',{type:'date',value:defFrom}), fTo=h('input',{type:'date',value:defTo}), out=h('div');
  function runSim(){
    ui.simFrom=fFrom.value; ui.simTo=fTo.value; saveUi();
    if(!isoDate(fFrom.value)||!isoDate(fTo.value)||fTo.value<fFrom.value){ out.replaceChildren(h('div',{class:'err'},'Revisa las fechas.')); return; }
    if(diff(fFrom.value,fTo.value)>120){ out.replaceChildren(h('div',{class:'err'},'Máximo 4 meses.')); return; }
    const r=simulate(fFrom.value,fTo.value,yearOf(fFrom.value)); out.replaceChildren(simView(r));
  }
  fFrom.onchange=runSim; fTo.onchange=runSim;
  const useTT=ui.useTT!==false;
  const br=bridges(Y,useTT);
  const nPlan=c.use.vac.plan+c.use.ap.plan+c.use.adic.plan;
  v.append(h('div',{class:'grid'},
    h('div',{class:'card'},h('div',{class:'row'},h('h2',{style:'margin:0'},`Revisión del plan de ${Y}`),h('span',{class:'spacer'}),h('button',{class:'btn pri sm',onclick:()=>openOptimizer(Y)},'Revisar y optimizar todo el año')),
      h('p',{class:'small muted',style:'margin:6px 0 0'},nPlan?`Tienes ${pl(nPlan,'día planificado','días planificados')} en ${Y}. Planifica periodo a periodo y, al final, revisa el año entero: la app reparte los días sueltos, los asuntos particulares y los periodos entre todos tus planes a la vez para gastar lo mínimo.`:'Cuando tengas periodos planificados, la revisión los optimiza todos a la vez.')),
    h('div',{class:'card'},h('h2',null,'Simulador de estancia (piso de la playa)'),
      h('p',{class:'small muted',style:'margin-top:0'},'También puedes hacerlo desde Mes o Año con «✦ Planificar periodo»: tocas el primer y el último día. Elige cuándo quieres estar fuera. Los días de teletrabajo los trabajas desde allí; la app calcula qué días pedir para cubrir los de oficina gastando lo mínimo y cumpliendo las reglas (sueltos ≤ 5, periodos ≥ 5 días hábiles seguidos).'),
      h('div',{class:'fg'},h('label',{class:'f'},'Desde',fFrom),h('label',{class:'f'},'Hasta',fTo)),
      h('div',{class:'row',style:'margin:8px 0'},...[['Julio',`${Y}-07-01`,`${Y}-07-31`],['Agosto',`${Y}-08-01`,`${Y}-08-31`],['Jul + ago',`${Y}-07-01`,`${Y}-08-31`],['Verano',`${Y}-06-16`,`${Y}-09-15`]].map(([l,a,b])=>h('button',{class:'btn sm',onclick:()=>{ fFrom.value=a; fTo.value=b; runSim(); }},l))),
      out),
    h('div',{class:'card'},h('div',{class:'row'},h('h2',{style:'margin:0'},`Puentes recomendados ${Y}`),h('span',{class:'spacer'}),
        h('div',{class:'seg'},h('button',{class:useTT?'on':'',onclick:()=>{ ui.useTT=true; saveUi(); render(); }},'Con teletrabajo'),h('button',{class:useTT?'':'on',onclick:()=>{ ui.useTT=false; saveUi(); render(); }},'Sin teletrabajo'))),
      h('p',{class:'small muted'},useTT?'Cuenta tus días de teletrabajo como días fuera de la oficina (puedes estar en la playa).':'Solo fines de semana y festivos: días totalmente libres.'),
      br.length?h('div',{class:'grid',style:'gap:10px'},br.map(g=>h('div',null,
        h('div',{class:'small',style:'font-weight:700;margin:6px 0 4px'},`${fmtY(g.fest)} · ${g.name}`),
        ...g.opts.map(o=>h('div',{class:'opt',style:'margin-bottom:6px'},
          h('div',{class:'big'},String(o.len),h('small',null,'días')),
          h('div',{style:'flex:1;min-width:0'},h('div',null,h('b',null,`Pide ${pl(o.cost,'día','días')}`),o.best?h('span',{class:'star'},' ★'):null,` → del ${fmt(o.start)} al ${fmt(o.end)}`),
            h('div',{class:'small muted'},`Pedir: ${o.needs.map(fmt).join(', ')} · ${(o.ratio).toFixed(1)} días por cada uno`)),
          h('button',{class:'btn sm',onclick:()=>addBridge(o,Y)},'Planificar')))))):h('div',{class:'empty'},'No quedan puentes con festivos este año.'),
      h('p',{class:'hint'},useTT?'Con teletrabajo lunes y viernes, cualquier martes o jueves que pidas te da 5 días seguidos fuera (jue-lun o vie-mar).':'')),
    h('div',{class:'card'},h('h2',null,'Saldo disponible para planificar'),
      h('div',{class:'small'},`Vacaciones: ${Math.max(0,c.freePlan.vac)} · Asuntos particulares: ${Math.max(0,c.freePlan.ap)}${c.A.tot.adic?' · Adicionales: '+Math.max(0,c.freePlan.adic):''} · Sueltos de vacaciones aún disponibles: ${Math.max(0,5-c.clsAll.sueltos)}`))));
  runSim();
}
function addBridge(o,Y){
  const c=calcYear(Y); let apLeft=Math.max(0,c.freePlan.ap), sLeft=Math.max(0,5-c.clsAll.sueltos);
  const runs=[]; for(const d of o.needs){ const r=runs[runs.length-1]; if(r&&nextHabil(r.end)===d){ r.end=d; r.n++; } else runs.push({start:d,end:d,n:1}); }
  for(const r of runs){
    let type='ap'; if(apLeft>=r.n){ apLeft-=r.n; } else if(sLeft>=r.n||r.n>=5){ type='vac'; if(r.n<5) sLeft-=r.n; } else type='ap';
    upsert('entries',{id:uid(),type,start:r.start,end:r.end,status:'plan',cargo:Y,note:'Puente',label:''});
  }
  render(); toast(`Planificado: ${o.needs.map(fmt).join(', ')}. Revísalo en el calendario.`);
}
/* Convierte los bloques de coverDays en permisos planificados (el bloque «ap» se reparte entre AP y adicionales) */
function blocksToEntries(Y,blocks,noteOf){
  const c=calcYear(Y); let apLeft=Math.max(0,c.freePlan.ap); const out=[];
  for(const b of blocks){
    const note=noteOf(b.start)||'';
    if(b.kind==='ap'){
      const days=[]; for(let d=b.start;d<=b.end;d=add(d,1)) if(isHabil(d)) days.push(d);
      const nAP=Math.min(apLeft,days.length); apLeft-=nAP;
      if(nAP) out.push({id:uid(),type:'ap',start:days[0],end:days[nAP-1],status:'plan',cargo:Y,note,label:''});
      if(nAP<days.length) out.push({id:uid(),type:'adic',start:days[nAP],end:days[days.length-1],status:'plan',cargo:Y,note,label:''});
    } else out.push({id:uid(),type:'vac',start:b.start,end:b.end,status:'plan',cargo:Y,note,label:''});
  }
  return out;
}
function simView(r,inDlg){
  if(!r.need.length) return h('div',{class:'alert info'},'No tienes días de oficina en ese rango: ya está cubierto con fines de semana, festivos, teletrabajo y permisos.');
  const K={per:['Periodo de vacaciones','--vac'],suelto:['Vacaciones sueltas','--vac'],ap:['Asuntos particulares','--ap'],merge:['Vacaciones (se unen a un periodo ya pedido)','--vac']};
  const saved=r.allIn-r.cost;
  const box=h('div',{class:'grid',style:'gap:10px'},
    h('div',{class:'kpis'},
      h('div',{class:'kpi',style:'--c:var(--tt)'},h('span',{class:'l'},'Días fuera'),h('b',null,String(r.totalDays)),h('span',{class:'s'},`${r.ttDays.length} de teletrabajo`)),
      h('div',{class:'kpi',style:'--c:var(--vac)'},h('span',{class:'l'},'Días a pedir'),h('b',null,String(r.cost)),h('span',{class:'s'},`${r.vacUsed} vac. + ${r.apUsed} AP/adic.`)),
      h('div',{class:'kpi',style:'--c:var(--ok)'},h('span',{class:'l'},'Ahorro'),h('b',null,String(Math.max(0,saved))),h('span',{class:'s'},`frente a pedirlo todo seguido (${r.allIn})`)),
      h('div',{class:'kpi',style:'--c:var(--warn)'},h('span',{class:'l'},'Días de oficina a cubrir'),h('b',null,String(r.need.length)),h('span',{class:'s'},`Sueltos usados: ${r.sueltosUsed} / ${r.budS}`))),
    !r.feasible?h('div',{class:'alert error'},`⛔ No te llega el saldo de ${r.Y}: tienes ${r.budV} de vacaciones, ${r.budA} AP/adicionales y ${r.budS} sueltos disponibles. Este sería el reparto ideal si tuvieras saldo:`):null,
    h('div',{class:'list'},r.blocks.map(b=>h('div',{class:'item',style:'cursor:default'},h('span',{class:'sw',style:`background:var(${K[b.kind][1]});width:14px;height:30px`}),
      h('div',{class:'t'},h('b',null,fmtRange(b.start,b.end)),h('span',{class:'small muted'},`${K[b.kind][0]} · ${pl(b.days,'día hábil','días hábiles')}`))))),
    h('p',{class:'hint',style:'margin:0'},'Pedir vacaciones solo los días de oficina (sin los de teletrabajo) hace que no sean 5 hábiles seguidos: cuentan como sueltos, y solo hay 5 al año. Por eso a veces conviene un periodo completo aunque incluya días de teletrabajo.'),
    h('div',{class:'row'},h('button',{class:'btn pri',disabled:!r.feasible,onclick:()=>{
      blocksToEntries(r.Y,r.blocks,()=>'Playa').forEach(e=>upsert('entries',e));
      if(inDlg) closeDlg(); render(); toast('Añadido como planificado. Cámbialo a «Solicitado» cuando lo pidas en el portal.');
    }},'Añadir al calendario como planificado')));
  return box;
}

/* ---------- Registros ---------- */
function vList(v){
  const Y=ui.year; const fT=ui.fType||'all';
  let list=ix().ents.filter(e=>yearOf(e.start)===Y||e.cargo===Y||yearOf(e.end)===Y);
  if(fT!=='all') list=list.filter(e=>e.type===fT);
  const tSel=h('select',{style:'width:auto',onchange:ev=>{ ui.fType=ev.target.value; saveUi(); render(); }},h('option',{value:'all'},'Todos los tipos'),Object.entries(TYPES).map(([k,t])=>h('option',{value:k},t.name))); tSel.value=fT;
  // Resumen por tipo y año
  const years=[...new Set(ix().ents.map(e=>yearOf(e.start)))].concat(Y).filter((y,i,a)=>a.indexOf(y)===i).sort((a,b)=>b-a);
  v.append(h('div',{class:'grid'},
    h('div',{class:'card'},h('div',{class:'row',style:'margin-bottom:6px'},h('h2',{style:'margin:0'},`Registros ${Y}`),h('span',{class:'spacer'}),tSel,h('button',{class:'btn pri sm',onclick:()=>editEntry(null,{start:`${Y}-${pad(ui.month)}-01`})},'+ Añadir')),
      list.length?h('div',{class:'list'},list.map(entryItem)):h('div',{class:'empty'},'No hay registros.')),
    h('div',{class:'card'},h('h2',null,'Histórico por años'),
      h('div',{style:'overflow:auto'},h('table',{class:'t'},h('tr',null,h('th',null,'Año'),h('th',null,'Vacaciones'),h('th',null,'Sueltos'),h('th',null,'AP'),h('th',null,'Adic.'),h('th',null,'Enfermedad')),
        years.map(y=>{ const c=calcYear(y), n=calcNatural(y), u=p=>c.use[p].ok+c.use[p].sol; return h('tr',null,h('td',null,h('b',null,String(y))),h('td',null,`${u('vac')} / ${c.A.tot.vac}${c.use.vac.plan?` (+${c.use.vac.plan} plan)`:''}`),h('td',null,`${c.clsFirm.sueltos} / 5`),h('td',null,`${u('ap')} / ${c.A.tot.ap}${c.use.ap.plan?` (+${c.use.ap.plan})`:''}`),h('td',null,`${u('adic')} / ${c.A.tot.adic}`),h('td',null,`${n.enf} / 4`)); })))),
    h('div',{class:'card'},h('h2',null,'Exportar'),h('div',{class:'row'},
      h('button',{class:'btn',onclick:exportICS},'Calendario (.ics)'),h('button',{class:'btn',onclick:exportCSV},'Excel (.csv)'),h('button',{class:'btn',onclick:exportJSON},'Copia de seguridad (.json)')),
      h('p',{class:'hint'},'El .ics se importa en Google Calendar u Outlook. El .csv usa punto y coma para Excel en español.'))));
}
function download(name,text,type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.rel='noopener noreferrer'; document.body.append(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); }
/* ICS: escapa \ ; , y saltos de línea para que un texto no pueda crear campos nuevos */
const icsEsc=s=>String(s??'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n|\r/g,'\\n');
/* CSV: una celda que empieza por = + - @ (o tabulador/retorno) se exporta con un apóstrofo delante para que Excel no la ejecute como fórmula */
const csvCell=v=>{ let s=String(v??''); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; };
function exportICS(){
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vacaciones//ES','CALSCALE:GREGORIAN'];
  ix().ents.forEach(e=>{ L.push('BEGIN:VEVENT',`UID:${e.id}@vacaciones`,`DTSTAMP:${nowIso().replace(/[-:]/g,'').slice(0,15)}Z`,`DTSTART;VALUE=DATE:${e.start.replace(/-/g,'')}`,`DTEND;VALUE=DATE:${add(e.end,1).replace(/-/g,'')}`,`SUMMARY:${icsEsc(labelOf(e)+(e.status!=='ok'?' ('+STATUS[e.status].toLowerCase()+')':''))}`,`DESCRIPTION:${icsEsc(e.note||'')}`,'TRANSP:TRANSPARENT','END:VEVENT'); });
  L.push('END:VCALENDAR'); download('vacaciones.ics',L.join('\r\n'),'text/calendar');
}
function exportCSV(){
  const q=csvCell;
  const rows=[['Tipo','Desde','Hasta','Días hábiles','Cargo','Estado','Nota']].concat(ix().ents.map(e=>[labelOf(e),fmtN(e.start),fmtN(e.end),habilesOf(e).length,e.cargo||'',STATUS[e.status],e.note||'']));
  download('vacaciones.csv','﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv');
}
function exportJSON(){ download(`vacaciones-copia-${today()}.json`,JSON.stringify(Object.assign({app:'vacaciones',v:1},state),null,1),'application/json'); }

/* ---------- Ajustes ---------- */
function vSettings(v){
  const s=state.settings, Y=ui.year, A=allowance(Y);
  const fAnt=h('input',{type:'date',value:s.antig||''}), fMode=h('select',null,h('option',{value:'vac'},'Se suman a las vacaciones (como muestra el portal)'),h('option',{value:'sep'},'Bolsa aparte (código 190)'))
  fMode.value=s.adicMode;
  const saveS=()=>{ state.settings=Object.assign({},s,{antig:fAnt.value,adicMode:fMode.value,updatedAt:nowIso()}); save(); render(); toast('Ajustes guardados'); };
  [fAnt,fMode].forEach(x=>x.onchange=saveS);
  const setPlazo=(p,v)=>{ state.settings=Object.assign({},state.settings,{plazos:Object.assign({},state.settings.plazos,{[p]:v}),updatedAt:nowIso()}); save(); render(); toast('Plazo guardado'); };
  const plazoRow=(p,label)=>{ const inp=h('input',{type:'date',value:deadline(Y,p),min:`${Y+1}-01-01`,max:`${Y+1}-12-31`});
    inp.onchange=()=>{ if(isoOr(inp.value,null)&&yearOf(inp.value)===Y+1) setPlazo(p,inp.value.slice(5)); else render(); };
    return h('div',{class:'opt',style:'flex-wrap:wrap'},h('label',{class:'f',style:'flex:1;min-width:200px'},label,inp),
      h('div',{class:'row'},h('button',{class:'btn sm'+(plazoMd(p)==='01-31'?' pri':''),onclick:()=>setPlazo(p,'01-31')},'31 de enero'),h('button',{class:'btn sm'+(plazoMd(p)==='finfeb'?' pri':''),onclick:()=>setPlazo(p,'finfeb')},'Último día de febrero'))); };
  const yc=yearCfg(Y)||{id:'y'+Y,year:Y};
  const ov=k=>{ const i=h('input',{type:'number',min:0,max:60,value:yc[k]??'',placeholder:String(A.calc[k])}); i.onchange=()=>{ const r=Object.assign({},yearCfg(Y)||{id:'y'+Y,year:Y}); r[k]=i.value===''?null:+i.value; upsert('yearCfg',r); render(); }; return i; };
  const calcTxt=[`Vacaciones: 22${A.adicCalc&&s.adicMode==='vac'?' + '+A.adicCalc+' por antigüedad':''} = ${A.calc.vac}`,
    `Asuntos particulares: 6${A.apTri?' + '+A.apTri+' por trienios':''}${A.natSat.length?' + 1 por festivo nacional en sábado ('+A.natSat.map(fmt).join(', ')+')':''}${A.dic?' + 2 por caer el 24 y 31 de diciembre en fin de semana':''} = ${A.calc.ap}`,
    A.svc!=null?`Antigüedad a 31/12/${Y}: ${A.svc} años (${A.tri} trienios)${A.adicFrom?' · días adicionales desde '+fmtN(A.adicFrom):''}${A.apTriFrom?' · AP por trienio desde '+fmtN(A.apTriFrom):''}`:'Sin fecha de antigüedad: no se calculan días por antigüedad ni trienios.'];
  // Teletrabajo
  const rules=live(state.ttRules).sort((a,b)=>a.from<b.from?-1:1);
  const ruleRow=r=>{ const f=h('input',{type:'date',value:r.from}), t=h('input',{type:'date',value:r.to||''});
    const chks=[0,1,2,3,4].map(i=>{ const c=h('input',{type:'checkbox',checked:(r.days||[]).includes(i)}); c.onchange=saveR; return h('label',null,c,DIAL[i]); });
    function saveR(){ upsert('ttRules',Object.assign({},r,{from:f.value||r.from,to:t.value,days:chks.map((l,i)=>l.querySelector('input').checked?i:-1).filter(i=>i>=0)})); render(); }
    f.onchange=saveR; t.onchange=saveR;
    return h('div',{class:'opt',style:'flex-wrap:wrap'},h('label',{class:'f',style:'flex:1;min-width:130px'},'Desde',f),h('label',{class:'f',style:'flex:1;min-width:130px'},'Hasta (vacío = sin fin)',t),h('div',{class:'daychk'},chks),rules.length>1?h('button',{class:'btn sm danger',onclick:()=>{ remove('ttRules',r.id); render(); }},'Quitar'):null); };
  const ovs=live(state.ttOv).filter(o=>yearOf(o.date)===Y).sort((a,b)=>a.date<b.date?-1:1);
  // Festivos
  const fests=live(state.festivos).filter(f=>yearOf(f.date)===Y).sort((a,b)=>a.date<b.date?-1:1);
  const nfD=h('input',{type:'date'}), nfN=h('input',{type:'text',placeholder:'Nombre del festivo'});
  v.append(h('div',{class:'grid'},
    h('div',{class:'card'},h('h2',null,'Tus datos de servicio'),
      h('div',{class:'fg'},h('label',{class:'f'},'Fecha de antigüedad (servicios reconocidos)',fAnt),h('label',{class:'f'},'Días adicionales por antigüedad',fMode),),
      h('h3',null,`Hasta cuándo se pueden disfrutar en ${Y+1} los días de ${Y}`),
      h('div',{class:'grid',style:'gap:8px'},plazoRow('vac','Vacaciones'),plazoRow('ap','Asuntos particulares (libre disposición)'),plazoRow('adic','Vacaciones adicionales por antigüedad')),
      h('p',{class:'hint'},'Se guarda el día y el mes, y vale para todos los años. La Resolución de 14 de abril de 2026 dice 31 de enero; pon lo que diga el portal del Ministerio.')),
    h('div',{class:'card'},h('h2',null,`Días que te corresponden en ${Y}`),
      h('div',{class:'calcbox small'},calcTxt.map(x=>h('div',null,x))),
      h('p',{class:'hint'},'Si el portal dice otra cosa, escribe aquí lo que pone el portal y manda eso. Déjalo vacío para usar el cálculo.'),
      h('div',{class:'fg',style:'grid-template-columns:repeat(3,1fr)'},h('label',{class:'f'},'Vacaciones',ov('vac')),h('label',{class:'f'},'Asuntos part.',ov('ap')),h('label',{class:'f'},'Adicionales',ov('adic')))),
    h('div',{class:'card'},h('h2',null,'Teletrabajo'),
      h('p',{class:'hint',style:'margin-top:0'},'Días de la semana que teletrabajas. Si cambian (por ejemplo en verano), añade otro tramo con fecha de inicio: manda el tramo más reciente. Para un día concreto, tócalo en el calendario.'),
      h('div',{class:'grid',style:'gap:8px'},rules.map(ruleRow)),
      h('div',{class:'row',style:'margin-top:8px'},h('button',{class:'btn sm',onclick:()=>{ upsert('ttRules',{id:uid(),from:`${Y}-06-16`,to:`${Y}-09-15`,days:[0,4]}); render(); }},'+ Añadir tramo')),
      ovs.length?h('div',null,h('h3',null,`Cambios de un día en ${Y}`),h('div',{class:'list'},ovs.map(o=>h('div',{class:'item',style:'cursor:default'},h('div',{class:'t'},h('b',null,fmtY(o.date)),h('span',{class:'small muted'},o.tt?'Teletrabajo':'Oficina')),h('button',{class:'btn sm',onclick:()=>{ remove('ttOv',o.id); render(); }},'Quitar'))))):null),
    h('div',{class:'card'},h('h2',null,`Festivos ${Y}`),
      h('p',{class:'hint',style:'margin-top:0'},'Los días 24 y 31 de diciembre se tratan siempre como no laborables (oficinas cerradas).'),
      h('label',{class:'row small',style:'margin-bottom:8px;cursor:pointer'},h('input',{type:'checkbox',checked:state.settings.autoFest!==false,onchange:ev=>{ state.settings=Object.assign({},state.settings,{autoFest:ev.target.checked,updatedAt:nowIso()}); save(); if(ev.target.checked) autoFestivos(); render(); }}),
        h('span',null,h('b',null,'Festivos de Madrid capital automáticos'),' · añade solos los del año pasado, el actual y el siguiente en cuanto se publican',festStatus.src?` (fuente: ${festStatus.src}${festStatus.when?', '+fmtN(festStatus.when):''})`:'','. Si quitas uno, no vuelve a aparecer.')),
      fests.length?h('div',{class:'list'},fests.map(f=>h('div',{class:'item',style:'cursor:default'},h('span',{class:'sw',style:'background:var(--fest)'}),h('div',{class:'t'},h('b',null,fmtY(f.date)),h('span',{class:'small muted'},f.name+({nac:' · nacional',aut:' · autonómico',loc:' · local'}[f.type]||''))),h('button',{class:'btn sm danger',onclick:()=>{ remove('festivos',f.id); render(); }},'Quitar')))):h('div',{class:'empty'},`No hay festivos de ${Y}. Añádelos para que se calculen bien los días hábiles.`),
      h('div',{class:'row',style:'margin-top:8px'},h('div',{style:'flex:1;min-width:140px'},nfD),h('div',{style:'flex:2;min-width:160px'},nfN),h('button',{class:'btn sm',onclick:()=>{ if(!isoDate(nfD.value)) return toast('Elige la fecha'); upsert('festivos',{id:'f-'+nfD.value,date:nfD.value,name:nfN.value.trim()||'Festivo',type:'loc'}); render(); }},'+ Añadir')),
      h('button',{class:'btn sm pri',style:'margin-top:8px;margin-right:6px',onclick:()=>importFestDlg(Y)},'Importar festivos…'),
      FEST_MADRID[Y]&&FEST_MADRID[Y].some(([md])=>!fests.some(f=>f.date===`${Y}-${md}`))?h('button',{class:'btn sm',style:'margin-top:8px',onclick:()=>{ festSeed(Y).forEach(f=>{ if(!live(state.festivos).some(x=>x.date===f.date)) upsert('festivos',Object.assign(f,{deleted:undefined})); }); render(); }},`Cargar festivos de Madrid capital ${Y}`):null),
    syncCard(),
    h('div',{class:'card'},h('h2',null,'Copia de seguridad'),h('div',{class:'row'},h('button',{class:'btn',onclick:exportJSON},'Descargar copia'),h('label',{class:'btn'},'Restaurar copia…',h('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:importJSON})))),
    h('div',{class:'card'},h('h2',null,'Apariencia'),h('div',{class:'seg'},...[['auto','Automático'],['light','Claro'],['dark','Oscuro']].map(([k,l])=>h('button',{class:ui.theme===k?'on':'',onclick:()=>{ ui.theme=k; saveUi(); applyTheme(); render(); }},l)))),
    normCard()));
}
function importJSON(ev){
  const f=ev.target.files[0]; if(!f) return;
  if(f.size>5e6){ toast('⚠️ El archivo es demasiado grande para ser una copia'); return; }
  f.text().then(t=>{ const raw=JSON.parse(t); if(!raw||raw.app!=='vacaciones') throw 0; const o=normalize(raw); if(!o) throw 0;
    if(!confirm('Se sustituirán los datos de este dispositivo por los de la copia. ¿Continuar?')) return;
    const now=nowIso(); COLS.forEach(c=>o[c].forEach(r=>r.updatedAt=now)); o.settings.updatedAt=now;
    // marcar como borrado lo que no está en la copia
    COLS.forEach(c=>state[c].forEach(r=>{ if(!o[c].some(x=>x.id===r.id)) o[c].push({id:r.id,deleted:true,updatedAt:now}); }));
    state=o; save(); render(); toast('Copia restaurada');
  }).catch(()=>toast('⚠️ El archivo no es una copia válida'));
}
const MADRID_ICS={2024:'https://datos.madrid.es/dataset/300082-0-calendario_laboral/resource/300082-5-calendario_laboral-ics/download/300082-5-calendario_laboral-ics.ics',
  2025:'https://datos.madrid.es/dataset/300082-0-calendario_laboral/resource/300082-0-calendario_laboral-ics/download/300082-0-calendario_laboral-ics.ics',
  2026:'https://datos.madrid.es/dataset/300082-0-calendario_laboral/resource/300082-2-calendario_laboral-ics/download/300082-2-calendario_laboral-ics.ics',
  2027:'https://datos.madrid.es/dataset/300082-0-calendario_laboral/resource/300082-6-calendario_laboral/download/300082-2-calendario_laboral-2027.ics'};
const MADRID_CAT='https://datos.gob.es/catalogo/l01280796-calendario-laboral1';
const MESN=Object.fromEntries(MES.map((m,i)=>[m,i+1])); MESN.setiembre=9;
const typeFrom=s=>/nacional/i.test(s)?'nac':/auton|regional|comunidad/i.test(s)?'aut':/local/i.test(s)?'loc':'';
function parseICS(t){
  t=t.replace(/\r?\n[ \t]/g,''); const out=[];
  for(const ev of t.split('BEGIN:VEVENT').slice(1)){
    const m=ev.match(/DTSTART[^:\n]*:(\d{4})(\d{2})(\d{2})/); if(!m) continue;
    const sm=ev.match(/SUMMARY[^:\n]*:(.*)/), desc=ev.match(/DESCRIPTION[^:\n]*:(.*)/);
    const name=(sm?sm[1]:'Festivo').replace(/\\([,;\\])/g,'$1').replace(/\\n/gi,' ').trim();
    out.push({date:`${m[1]}-${m[2]}-${m[3]}`,name,type:typeFrom(name+' '+(desc?desc[1]:''))});
  }
  return out;
}
function parseCSV(t){
  const lines=t.replace(/^\ufeff/,'').split(/\r?\n/).filter(l=>l.trim());
  const sep=(lines[0].match(/;/g)||[]).length>=(lines[0].match(/,/g)||[]).length?';':',';
  const hasLab=/laborable/i.test(t), out=[];
  for(const l of lines){
    const cells=l.split(sep).map(x=>x.replace(/^"|"$/g,'').trim());
    let date=null; for(const x of cells){ const m=x.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); if(m){ date=`${m[3]}-${pad(m[2])}-${pad(m[1])}`; break; } const m2=x.match(/^(\d{4})-(\d{2})-(\d{2})$/); if(m2){ date=x; break; } }
    if(!date||!isoDate(date)) continue;
    if(hasLab&&!cells.some(x=>/^festivo$/i.test(x)||/festivo/i.test(x)&&!/domingo|laborable/i.test(x))) continue;
    const rest=cells.filter(x=>x&&!/^\d/.test(x)&&!/^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)$/i.test(x)&&!/^(festivo|laborable|domingo festivo)$/i.test(x));
    const tcell=rest.find(x=>typeFrom(x)&&x.length<40), name=rest.filter(x=>x!==tcell).pop()||'Festivo';
    out.push({date,name,type:typeFrom(tcell||'')});
  }
  return out;
}
function parseText(t,Y){
  const out=[], yrs=(t.match(/\b20\d\d\b/g)||[]); const cnt={}; yrs.forEach(y=>cnt[y]=(cnt[y]||0)+1);
  const defY=+(Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0]||[Y])[0];
  for(const line of t.split(/\r?\n/)){
    const re=/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?|(\d{1,2})\/(\d{1,2})\/(\d{4})/gi;
    let m; const found=[];
    while((m=re.exec(line))){ const date=m[1]?`${m[3]||defY}-${pad(MESN[m[2].toLowerCase()])}-${pad(m[1])}`:`${m[6]}-${pad(m[5])}-${pad(m[4])}`; if(isoDate(date)) found.push({date,end:re.lastIndex,start:m.index}); }
    found.forEach((f,i)=>{ let name=line.slice(f.end,found[i+1]?found[i+1].start:undefined).replace(/^\s*\(\s*(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\s*\)/i,'').replace(/^[\s,.:;–—-]+/,'').replace(/[.;,]\s*$/,'').trim();
      if(!name) name=line.slice(0,f.start).replace(/[\s,.:;–—-]+$/,'').trim();
      out.push({date:f.date,name:(name||'Festivo').slice(0,70),type:typeFrom(line)}); });
  }
  return out;
}
/* Festivos de Madrid capital automáticos: fichero festivos-madrid.json del propio sitio (si existe) y, si no,
   los que vienen en la app. No se conecta a terceros sin que lo pidas (el botón del Ayuntamiento es manual). */
const festStatus={src:'',when:''};
async function autoFestivos(){
  if(state.settings.autoFest===false) return;
  const t=today(), years=[yearOf(t)-1,yearOf(t),yearOf(t)+1];
  const has=Y=>live(state.festivos).filter(f=>yearOf(f.date)===Y).length;
  const got=new Map();
  try{ const r=await fetch('festivos-madrid.json',{cache:'no-store'}); if(r.ok){ const j=await r.json(); if(j&&j.years&&typeof j.years==='object') for(const [y,l] of Object.entries(j.years)){ if(/^\d{4}$/.test(y)&&Array.isArray(l)) got.set(+y,l.slice(0,60)); } festStatus.src='Ayuntamiento de Madrid (datos abiertos)'; festStatus.when=isoOr(j.actualizado,''); } }catch(e){}
  for(const Y of years){ if(!got.has(Y)&&has(Y)<10&&FEST_MADRID[Y]) got.set(Y,festSeed(Y)); }
  let n=0; const ids=new Set(state.festivos.map(f=>f.id)), dates=new Set(live(state.festivos).map(f=>f.date));
  for(const l of got.values()){
    for(const f of l){ if(!f||typeof f!=='object') continue; const date=isoOr(f.date,null); if(!date) continue; const id='f-'+date; if(ids.has(id)||dates.has(date)) continue;
      state.festivos.push({id,date,name:str(f.name,100)||'Festivo',type:['nac','aut','loc'].includes(f.type)?f.type:(nationalFixed(yearOf(date)).includes(date)?'nac':''),auto:true,updatedAt:nowIso()}); ids.add(id); dates.add(date); n++; }
  }
  if(n){ save(); if(!$('dlg').open) render(); toast(`${pl(n,'festivo de Madrid añadido','festivos de Madrid añadidos')} automáticamente`); }
}
function importFestDlg(Y){
  const ta=h('textarea',{rows:5,placeholder:'Pega aquí el texto del BOE, del BOCM o de cualquier web con la lista de festivos…'});
  const file=h('input',{type:'file',accept:'.ics,.csv,.txt,text/calendar,text/csv,text/plain'});
  const out=h('div',{class:'fimp'}); let list=[];
  function show(items,src){
    const seen=new Set(); list=items.filter(x=>isoDate(x.date)&&!seen.has(x.date)&&seen.add(x.date)).sort((a,b)=>a.date<b.date?-1:1);
    if(!list.length){ out.replaceChildren(h('div',{class:'err'},'No he encontrado fechas de festivos en '+src+'.')); return; }
    const have=new Set(live(state.festivos).map(f=>f.date));
    const chks=list.map(x=>{ const c=h('input',{type:'checkbox',checked:!have.has(x.date)&&!isWE(x.date)}); x.c=c; return h('label',{class:'chk'},c,h('b',{style:'min-width:118px'},fmtY(x.date)),h('span',{style:'flex:1'},x.name),have.has(x.date)?h('span',{class:'badge'},'ya está'):isWE(x.date)?h('span',{class:'badge'},'fin de semana'):null); });
    out.replaceChildren(h('p',{class:'small',style:'margin:6px 0'},`${pl(list.length,'fecha encontrada','fechas encontradas')} en ${src}. Marca las que quieras añadir:`),...chks,
      h('div',{class:'row',style:'margin-top:8px'},h('button',{class:'btn pri',onclick:()=>{ let n=0; list.filter(x=>x.c.checked).forEach(x=>{ upsert('festivos',{id:'f-'+x.date,date:x.date,name:x.name,type:x.type||(nationalFixed(yearOf(x.date)).includes(x.date)?'nac':'')}); n++; }); closeDlg(); render(); toast(`${pl(n,'festivo añadido','festivos añadidos')}`); }},'Añadir los marcados')));
  }
  file.onchange=async()=>{ const f=file.files[0]; if(!f) return; if(f.size>5e6){ out.replaceChildren(h('div',{class:'err'},'El archivo es demasiado grande.')); return; } const t=await f.text(); if(/BEGIN:VCALENDAR/.test(t)) show(parseICS(t),'el calendario .ics'); else if(/\.csv$/i.test(f.name)||/;.*;/.test(t.split('\n')[0]||'')) show(parseCSV(t),'el CSV'); else show(parseText(t,Y),'el archivo'); };
  let tt=null; ta.oninput=()=>{ clearTimeout(tt); tt=setTimeout(()=>{ if(ta.value.trim()) show(/BEGIN:VCALENDAR/.test(ta.value)?parseICS(ta.value):parseText(ta.value,Y),'el texto'); else out.replaceChildren(); },300); };
  const url=MADRID_ICS[Y];
  const tryFetch=async()=>{ try{ const r=await fetch(url,{cache:'no-store'}); if(!r.ok) throw 0; show(parseICS(await r.text()),`el calendario del Ayuntamiento (${Y})`); }
    catch(e){ out.replaceChildren(h('div',{class:'alert warn'},'El navegador no deja leer la web del Ayuntamiento directamente. Pulsa «Descargar el .ics», guárdalo y elígelo en «Abrir archivo».')); } };
  openDlg(h('h2',null,`Importar festivos ${Y}`),
    h('div',{class:'calcbox small'},h('b',null,'Madrid capital (recomendado): '),'el Ayuntamiento publica cada año en datos abiertos un calendario .ics con los 14 festivos (nacionales, autonómicos y locales).',
      h('div',{class:'row',style:'margin-top:8px'},url?h('button',{class:'btn sm pri',onclick:tryFetch},`Traer ${Y} del Ayuntamiento`):null,url?h('a',{class:'btn sm',href:url,target:'_blank',rel:'noopener noreferrer'},'Descargar el .ics'):null,h('a',{class:'btn sm',href:MADRID_CAT,target:'_blank',rel:'noopener noreferrer'},'Ver todos los años'))),
    h('label',{class:'f'},'Abrir archivo (.ics del Ayuntamiento, .csv de datos abiertos o texto)',file),
    h('label',{class:'f'},'O pega el texto (BOE, BOCM, web…)',ta),
    out,
    h('div',{class:'row'},h('span',{class:'spacer'}),h('button',{class:'btn',onclick:closeDlg},'Cerrar')));
}
function normCard(){
  return h('div',{class:'card'},h('details',{class:'norm'},h('summary',null,'Normativa que aplica la app'),
    h('ul',{class:'small'},
      h('li',null,'Resolución de 14 de abril de 2026, de la Secretaría de Estado de Función Pública (BOE 15-4-2026), instrucciones sobre jornada y horarios de la AGE; sustituye a la de 28-2-2019.'),
      h('li',null,'Vacaciones: 22 días hábiles por año completo (sábados inhábiles), o la parte proporcional. Con 15, 20, 25 y 30 años de servicio: 23, 24, 25 y 26 días, desde el día siguiente a cumplirlos.'),
      h('li',null,'Se disfrutan dentro del año y hasta el 31 de enero del siguiente (en Ajustes puedes poner otra fecha para cada tipo de día, p. ej. el último día de febrero), en periodos mínimos de 5 días hábiles consecutivos; hasta 5 días hábiles al año pueden ir sueltos. Al menos la mitad, entre el 16 de junio y el 15 de septiembre, salvo que el calendario laboral diga otra cosa.'),
      h('li',null,'Asuntos particulares: 6 días; 2 más desde el día siguiente al sexto trienio y 1 más por cada trienio a partir del octavo. No se acumulan a los periodos de vacaciones, sí a los días sueltos. Si no se pueden disfrutar en el año, hasta el 31 de enero.'),
      h('li',null,'24 y 31 de diciembre: oficinas cerradas. Si caen en sábado o festivo, 2 días más de permiso. Si algún festivo nacional no sustituible cae en sábado, 1 día más (máximo uno al año).'),
      h('li',null,'Enfermedad sin baja (código 120): hasta 4 días por año natural, máximo 3 seguidos, con justificante o declaración responsable.'),
      h('li',null,'Todo supeditado a las necesidades del servicio y a autorización.'))));
}

/* ================= Sincronización (Gist secreto cifrado) =================
   Seguridad:
   - La contraseña de cifrado NUNCA se guarda. Al escribirla se deriva (PBKDF2-SHA256, 600.000 vueltas)
     una llave AES-256-GCM NO extraíble, que es lo único que se guarda (en la base IndexedDB propia
     «vacaciones_v1_sec»). Ni esta app ni otra del dominio pueden sacar de ella la contraseña ni la llave.
   - El token de GitHub se guarda cifrado con otra llave no extraíble del dispositivo (no en localStorage).
   - La app solo usa sus propias claves: no lee nada de otras apps de carlosmera10.github.io.
   - Solo se conecta a api.github.com (con el token) y a gist.githubusercontent.com (sin token). */
const LEGACY_SYNC_KEY='vacaciones_v1_sync', SEC_DB='vacaciones_v1_sec', SYNC_FILE='vacaciones-sync.json', SYNC_DESC='Vacaciones · copia cifrada (no borrar ni editar)', PBKDF2_ITER=600000, AAD='vacaciones|1';
const te=new TextEncoder(), td=new TextDecoder();
const b64e=u8=>{ let s=''; for(let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s); };
const b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function syncErr(kind,msg){ const e=new Error(msg); e.kind=kind; return e; }
/* --- Almacén seguro propio (IndexedDB) --- */
function secDb(){ return new Promise((res,rej)=>{ const r=indexedDB.open(SEC_DB,1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function kv(mode,fn){ const db=await secDb(); try{ return await new Promise((res,rej)=>{ const tx=db.transaction('kv',mode), q=fn(tx.objectStore('kv')); tx.oncomplete=()=>res(q&&q.result); tx.onerror=()=>rej(tx.error); tx.onabort=()=>rej(tx.error); }); } finally{ db.close(); } }
const kvGet=k=>kv('readonly',s=>s.get(k)), kvSet=(k,v)=>kv('readwrite',s=>s.put(v,k)), kvDel=k=>kv('readwrite',s=>s.delete(k));
async function deviceKey(){ let k=await kvGet('device'); if(!k){ k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']); await kvSet('device',k); } return k; }
async function sealToken(token){ const k=await deviceKey(), iv=crypto.getRandomValues(new Uint8Array(12)); return {iv:b64e(iv),ct:b64e(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,te.encode(token))))}; }
async function openToken(x){ const k=await deviceKey(); return td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(x.iv)},k,b64d(x.ct))); }
async function deriveKey(pass,saltB64,iter){
  const base=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:b64d(saltB64),iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const TOKEN_RE=/^(github_pat_|ghp_)[A-Za-z0-9_]{20,255}$/, GIST_RE=/^[0-9a-f]{20,64}$/i;
let syncCfg=null; // en memoria: {token,key,salt,iter,gistId,lastSync}
async function saveSyncCfg(){
  if(!syncCfg){ await kvDel('sync'); return; }
  await kvSet('sync',{tok:await sealToken(syncCfg.token),key:syncCfg.key,salt:syncCfg.salt,iter:syncCfg.iter,gistId:syncCfg.gistId||'',lastSync:syncCfg.lastSync||''});
}
async function loadSyncCfg(){
  try{ const r=await kvGet('sync'); if(!r||!r.tok||!(r.key instanceof CryptoKey)) return null;
    return {token:await openToken(r.tok),key:r.key,salt:String(r.salt||''),iter:+r.iter||PBKDF2_ITER,gistId:GIST_RE.test(r.gistId||'')?r.gistId:'',lastSync:tsOk(r.lastSync)===r.lastSync?r.lastSync:''}; }
  catch(e){ return null; }
}
const payloadOf=st=>{ const o={settings:st.settings}; COLS.forEach(c=>o[c]=st[c]); return o; };
function parseEnv(text){
  const bad=()=>syncErr('format','Los datos guardados en GitHub no tienen el formato esperado.');
  let env; try{ env=JSON.parse(text); }catch(e){ throw bad(); }
  if(!env||env.app!=='vacaciones'||typeof env.data!=='string'||typeof env.iv!=='string'||typeof env.salt!=='string') throw bad();
  if(env.v!==1) throw syncErr('version','Los datos de GitHub los guardó una versión más nueva. Cierra y abre la app para actualizarla.');
  const iter=env.iter==null?PBKDF2_ITER:+env.iter; if(!Number.isInteger(iter)||iter<100000||iter>5000000) throw bad();
  return Object.assign(env,{iter});
}
async function encryptState(st){
  const bytes=te.encode(JSON.stringify(Object.assign({app:'vacaciones',v:1,savedAt:nowIso()},payloadOf(st))));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(AAD)},syncCfg.key,bytes));
  return JSON.stringify({app:'vacaciones',v:1,kdf:'PBKDF2-SHA256',iter:syncCfg.iter,salt:syncCfg.salt,iv:b64e(iv),data:b64e(ct)});
}
async function decryptEnv(text){
  const env=parseEnv(text);
  if(env.salt!==syncCfg.salt||env.iter!==syncCfg.iter) throw syncErr('password','La copia de GitHub se cifró con otra contraseña. Escríbela de nuevo en Ajustes → Sincronización.');
  let plain; try{ plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(env.iv),additionalData:te.encode(AAD)},syncCfg.key,b64d(env.data))); }
  catch(e){ throw syncErr('password','La contraseña de cifrado no coincide con la de los datos de GitHub.'); }
  let raw; try{ raw=JSON.parse(td.decode(plain)); }catch(e){ throw syncErr('format','Los datos guardados en GitHub no tienen el formato esperado.'); }
  const st=normalize(raw); if(!st) throw syncErr('format','Los datos guardados en GitHub no tienen el formato esperado.');
  return st;
}
async function gh(path,opts={}){
  let res; try{ res=await fetch('https://api.github.com'+path,{method:opts.method||'GET',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',headers:Object.assign({Accept:'application/vnd.github+json',Authorization:'Bearer '+syncCfg.token},opts.body?{'Content-Type':'application/json'}:{}),body:opts.body?JSON.stringify(opts.body):undefined}); }
  catch(e){ throw syncErr('network','No se ha podido conectar con GitHub.'); }
  if(res.ok) return res;
  if(res.status===401) throw syncErr('token','El token de GitHub no es válido o ha caducado.');
  if(res.status===403||res.status===429) throw syncErr(res.status===429||res.headers.get('x-ratelimit-remaining')==='0'?'limit':'perm',res.status===429?'GitHub ha limitado las peticiones; se reintentará.':'El token no tiene permiso para los Gists («Gists: Read and write»).');
  if(res.status===404) throw syncErr('notfound','No se encuentra el Gist de sincronización.');
  throw syncErr('http','GitHub ha respondido con un error ('+res.status+').');
}
async function findGist(){ let best=null; for(let p=1;p<=10;p++){ const l=await (await gh(`/gists?per_page=100&page=${p}`)).json(); if(!Array.isArray(l)) break; l.forEach(g=>{ if(g&&g.files&&g.files[SYNC_FILE]&&GIST_RE.test(g.id||'')&&(!best||g.created_at<best.created_at)) best=g; }); if(l.length<100) break; } return best?best.id:''; }
async function readGist(id){
  const g=await (await gh('/gists/'+encodeURIComponent(id))).json(), f=g&&g.files&&g.files[SYNC_FILE]; if(!f) return null;
  if(f.truncated||typeof f.content!=='string'){
    let u; try{ u=new URL(f.raw_url); }catch(e){ u=null; }
    if(!u||u.protocol!=='https:'||u.hostname!=='gist.githubusercontent.com') throw syncErr('format','Los datos guardados en GitHub no tienen el formato esperado.');
    const r=await fetch(u.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}); return r.text();
  }
  return f.content;
}
async function writeGist(id,content){ if(id){ await gh('/gists/'+encodeURIComponent(id),{method:'PATCH',body:{files:{[SYNC_FILE]:{content}}}}); return id; } const g=await (await gh('/gists',{method:'POST',body:{description:SYNC_DESC,public:false,files:{[SYNC_FILE]:{content}}}})).json(); if(!g||!GIST_RE.test(g.id||'')) throw syncErr('format','GitHub ha devuelto una respuesta inesperada.'); return g.id; }
/* Lee la sal de la copia que ya hay en GitHub (o crea una nueva) y deriva la llave de la contraseña */
async function keyFromPassword(cfg,pass){
  if(!cfg.gistId) cfg.gistId=await findGist();
  let env=null;
  if(cfg.gistId){ try{ const t=await readGist(cfg.gistId); env=t?parseEnv(t):null; }catch(e){ if(e.kind!=='notfound') throw e; cfg.gistId=''; } }
  cfg.salt=env?env.salt:b64e(crypto.getRandomValues(new Uint8Array(16))); cfg.iter=env?env.iter:PBKDF2_ITER;
  cfg.key=await deriveKey(String(pass).normalize('NFC'),cfg.salt,cfg.iter);
}
function mergeStates(a,b){
  const m={settings:(a.settings.updatedAt||'')>=(b.settings.updatedAt||'')?a.settings:b.settings};
  COLS.forEach(c=>{ const map=new Map(); [...a[c],...b[c]].forEach(r=>{ const x=map.get(r.id); if(!x||(r.updatedAt||'')>(x.updatedAt||'')) map.set(r.id,r); }); m[c]=[...map.values()]; });
  return m;
}
const fp=st=>{ const s=JSON.stringify([st.settings,...COLS.map(c=>st[c].slice().sort((x,y)=>x.id<y.id?-1:1))]); let hh=2166136261; for(let i=0;i<s.length;i++){ hh^=s.charCodeAt(i); hh=Math.imul(hh,16777619); } return (hh>>>0).toString(16)+':'+s.length; };
const syncRt={busy:false,pending:false,timer:null,status:'off',err:null,halt:''};
async function syncCycle(){
  if(!syncCfg.gistId) syncCfg.gistId=await findGist();
  let remote=null;
  if(syncCfg.gistId){ let text; try{ text=await readGist(syncCfg.gistId); }catch(e){ if(e.kind==='notfound'){ syncCfg.gistId=''; text=null; } else throw e; } if(text) remote=await decryptEnv(text); }
  const local=state, lf=fp(local); let merged=remote?mergeStates(local,remote):local;
  const mf=fp(merged);
  if(mf!==lf){ state=normalize(merged); try{ localStorage.setItem(KEY,JSON.stringify(state)); }catch(e){} dirty(); if(!$('dlg').open) render(); }
  if(!remote||mf!==fp(remote)) syncCfg.gistId=await writeGist(syncCfg.gistId,await encryptState(state));
}
async function syncNow(opts={}){
  if(!syncCfg||!syncCfg.key) return {ok:false}; if(syncRt.busy){ syncRt.pending=true; return {ok:false}; } if(syncRt.halt&&!opts.force) return {ok:false};
  syncRt.busy=true; syncRt.halt=''; setSyncStatus('busy'); let res={ok:true};
  try{ const run=()=>syncCycle(); if(navigator.locks&&navigator.locks.request) await navigator.locks.request('vacaciones_sync',run); else await run(); syncCfg.lastSync=nowIso(); if(!opts.noSave) await saveSyncCfg(); syncRt.err=null; setSyncStatus('ok'); }
  catch(e){ res={ok:false,err:e}; syncRt.err={kind:e.kind||'unknown',msg:e.kind?e.message:'Error inesperado al sincronizar.'}; if(['token','password','perm','version','format'].includes(e.kind)) syncRt.halt=e.kind; setSyncStatus('err'); if(!opts.quiet&&e.kind!=='network') toast('⚠️ '+syncRt.err.msg); }
  finally{ syncRt.busy=false; if(syncRt.pending){ syncRt.pending=false; scheduleSync(2000); } }
  return res;
}
function scheduleSync(ms=4000){ if(!syncCfg||syncRt.halt) return; clearTimeout(syncRt.timer); syncRt.timer=setTimeout(()=>syncNow({quiet:true}),ms); }
function setSyncStatus(s){ syncRt.status=s; const d=$('syncDot'); d.className='syncdot'+(syncCfg?' '+s:''); d.title=syncText(); const b=document.getElementById('syncStatus'); if(b) b.textContent=syncText(); }
function syncText(){ if(!syncCfg) return 'Sincronización desactivada en este dispositivo.'; if(syncRt.status==='busy') return 'Sincronizando…'; if(syncRt.status==='err'&&syncRt.err) return syncRt.err.msg+(syncRt.halt?' (en pausa: corrígelo y pulsa «Sincronizar ahora»)':' Se reintentará.'); const d=syncCfg.lastSync?new Date(syncCfg.lastSync):null; return 'Activa.'+(d?` Última vez: ${d.toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}.`:''); }
async function activateSync(token,p1,p2){
  const prev=syncCfg; token=(token||'').trim()||(prev?prev.token:'');
  if(!token) return 'Pega el token de GitHub (empieza por github_pat_).';
  if(!TOKEN_RE.test(token)) return 'Eso no parece un token de GitHub (empieza por github_pat_ y no lleva espacios).';
  const newPass=!!(p1||p2);
  if(!prev||newPass||!prev.key){ if((p1||'').length<8) return 'La contraseña de cifrado debe tener al menos 8 caracteres.'; if(p1!==p2) return 'Las dos contraseñas no coinciden.'; }
  const cfg={token,gistId:prev&&prev.token===token?prev.gistId:'',lastSync:'',key:prev&&!newPass?prev.key:null,salt:prev?prev.salt:'',iter:prev?prev.iter:PBKDF2_ITER};
  syncCfg=cfg; syncRt.halt='';
  try{ if(newPass||!cfg.key) await keyFromPassword(cfg,p1); }
  catch(e){ syncCfg=prev; setSyncStatus(prev?'ok':'off'); return e.kind?e.message:'No se ha podido conectar con GitHub.'; }
  let r=await syncNow({force:true,quiet:true,noSave:true});
  if(!r.ok&&r.err&&r.err.kind==='password'&&cfg.gistId&&confirm('La contraseña no coincide con la de la copia que ya hay en GitHub.\n\n¿SOBRESCRIBIR esa copia con los datos de este dispositivo? (Se perderá lo que solo estuviera allí.)')){
    try{ await writeGist(cfg.gistId,await encryptState(state)); cfg.lastSync=nowIso(); r={ok:true}; syncRt.halt=''; setSyncStatus('ok'); }catch(e){ r={ok:false,err:e}; }
  }
  if(r.ok){ await saveSyncCfg(); try{ localStorage.removeItem(LEGACY_SYNC_KEY); }catch(e){} startSyncTimer(); toast('✅ Sincronización activada'); return ''; }
  syncCfg=prev; syncRt.err=null; syncRt.halt=''; setSyncStatus(prev?'ok':'off');
  return r.err&&r.err.kind?r.err.message:'No se ha podido activar la sincronización.';
}
/* Versiones anteriores guardaban token y contraseña tal cual en localStorage: se convierten a llave no
   extraíble y se borran. Hace falta conexión (para leer la sal de la copia de GitHub). */
async function migrateLegacy(){
  let old=null; try{ old=JSON.parse(localStorage.getItem(LEGACY_SYNC_KEY)); }catch(e){}
  if(!old) return;
  const wipe=()=>{ try{ localStorage.removeItem(LEGACY_SYNC_KEY); }catch(e){} };
  if(typeof old.token!=='string'||typeof old.pass!=='string'||!TOKEN_RE.test(old.token)){ wipe(); return; }
  const cfg={token:old.token,gistId:GIST_RE.test(old.gistId||'')?old.gistId:'',lastSync:'',key:null,salt:'',iter:PBKDF2_ITER};
  const prev=syncCfg; syncCfg=cfg;
  try{ await keyFromPassword(cfg,old.pass); await saveSyncCfg(); wipe(); }
  catch(e){ syncCfg=prev; if(e.kind==='token'||e.kind==='perm'||e.kind==='format'){ wipe(); toast('⚠️ Vuelve a activar la sincronización en Ajustes: '+e.message); } }
}
let syncTimer=null;
function startSyncTimer(){ clearInterval(syncTimer); if(syncCfg) syncTimer=setInterval(()=>{ if(document.visibilityState==='visible') syncNow({quiet:true}); },180000); }
window.addEventListener('online',async()=>{ if(!syncCfg){ await migrateLegacy(); if(syncCfg){ setSyncStatus('ok'); startSyncTimer(); } } if(syncCfg) syncNow({quiet:true}); });
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&syncCfg) scheduleSync(800); });
function syncCard(){
  const on=!!syncCfg, tok=h('input',{type:'password',autocomplete:'off',placeholder:on?'(guardado cifrado; escribe otro para cambiarlo)':'github_pat_…'}), p1=h('input',{type:'password',autocomplete:'new-password',placeholder:on?'(no se guarda; solo si quieres cambiarla)':''}), p2=h('input',{type:'password',autocomplete:'new-password'}), err=h('div',{class:'err'});
  const act=h('button',{class:'btn pri',onclick:async()=>{ err.textContent=''; act.disabled=true; act.textContent='Comprobando…'; const m=await activateSync(tok.value,p1.value,p2.value); p1.value=''; p2.value=''; act.disabled=false; if(m){ err.textContent=m; act.textContent=on?'Guardar cambios':'Activar sincronización'; } else render(); }},on?'Guardar cambios':'Activar sincronización');
  return h('div',{class:'card'},h('h2',null,'Sincronización (móvil y ordenador)'),
    h('p',{class:'small',id:'syncStatus'},syncText()),
    on&&syncRt.halt==='password'?h('div',{class:'alert warn',style:'margin-bottom:8px'},'Escribe otra vez la contraseña de cifrado (las dos casillas) y pulsa «Guardar cambios».'):null,
    h('div',{class:'fg'},h('label',{class:'f full'},'Token de GitHub',tok),h('label',{class:'f'},'Contraseña de cifrado',p1),h('label',{class:'f'},'Repite la contraseña',p2),err),
    h('div',{class:'row',style:'margin-top:8px'},act,on?h('button',{class:'btn',onclick:async()=>{ await syncNow({force:true}); render(); }},'Sincronizar ahora'):null,
      on?h('button',{class:'btn danger',onclick:async()=>{ if(!confirm('Se borran de este dispositivo el token y la llave de cifrado. Tus datos y la copia de GitHub no se tocan. ¿Seguir?')) return; syncCfg=null; await saveSyncCfg(); try{ localStorage.removeItem(LEGACY_SYNC_KEY); }catch(e){} clearInterval(syncTimer); setSyncStatus('off'); render(); }},'Desactivar'):null),
    h('details',{class:'norm',style:'margin-top:10px'},h('summary',null,'Cómo funciona y cómo crear el token'),h('ol',{class:'small'},
      ['Los datos se guardan cifrados (AES-256) en un Gist secreto de tu cuenta de GitHub. Sin la contraseña nadie puede leerlos.',
       'La contraseña no se guarda: el dispositivo solo guarda una llave derivada de ella que no se puede copiar ni leer. El token se guarda cifrado.',
       'Usa un token solo para esta app: si algún día tienes que revocarlo, las demás siguen funcionando.',
       'En el ordenador entra en github.com → tu foto (arriba a la derecha) → «Settings».',
       'Menú de la izquierda, abajo del todo → «Developer settings» → «Personal access tokens» → «Fine-grained tokens» → «Generate new token».',
       '«Token name»: «Vacaciones sync». «Expiration»: «Custom», a un año vista como mucho. «Repository access»: «Public repositories (read-only)».',
       '«Permissions» → «Add permissions» (o «Account permissions») → «Gists» → «Read and write». Nada más.',
       '«Generate token», confirma y copia el token (empieza por github_pat_; solo se muestra una vez).',
       'Pégalo arriba, escribe dos veces una contraseña de cifrado (mín. 8 caracteres) y pulsa «Activar sincronización».',
       'En el móvil, abre la app, ve a Ajustes y repite el paso anterior con el mismo token y la misma contraseña.'].map(x=>h('li',null,x)))));
}

/* ================= Arranque ================= */
function applyTheme(){ let t=ui.theme; if(t!=='light'&&t!=='dark') t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'; document.documentElement.dataset.theme=t; const m=document.querySelector('meta[name=theme-color]'); if(m) m.content=t==='dark'?'#11161c':'#f4f6f8'; }
applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{ if(ui.theme==='auto'){ applyTheme(); } });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&sel){ sel=null; render(); } });
setSyncStatus('off');
if(firstRun) save();
render();
autoFestivos();
(async()=>{ await migrateLegacy(); if(!syncCfg) syncCfg=await loadSyncCfg(); setSyncStatus(syncCfg?'ok':'off'); if(syncCfg){ startSyncTimer(); syncNow({quiet:true}); } if(ui.view==='settings'&&!$('dlg').open) render(); })();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!/[?&]nosw\b/.test(location.search)) navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
