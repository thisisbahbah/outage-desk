/* The outage desk's rules. One list of events goes in; outages, reports, notices and figures come out.
   No screen code and no storage here, so the same file runs in a browser, on a laptop server and in a cloud function. */
(function(root,make){if(typeof module==="object"&&module.exports)module.exports=make;else root.makeDesk=make})(typeof self!=="undefined"?self:this,function(cfg){
"use strict";
const MIN=6e4,H=36e5,DAY=864e5,TZ=(cfg.tz||0)*MIN;
const F=cfg.feeders.map(([code,name,kw,cust])=>({code,name,kw,cust})),FN=Object.fromEntries(F.map(f=>[f.code,f]));
const PLACES=cfg.places,PF=Object.fromEntries(PLACES),CUSTS=F.reduce((t,f)=>t+f.cust,0);
const CAUSES=cfg.causes,CN=Object.fromEntries(CAUSES);
const TYPES=[["feeder","Fault on a feeder"],["local","One transformer or street"],["supply","Main station or generation"],["planned","Planned work"],["safety","Switched off for safety"]],TN=Object.fromEntries(TYPES);
const RELAYS=["Earth fault 50N/51N","Overcurrent 50/51","Under-frequency 81U","No relay: fuse or transformer","Not known yet"];
const STEPS=[["sent","Crew sent"],["found","Fault found"],["clear","Crew clear"],["on","Power back"],["told","Customers told"]],SN=Object.fromEntries([["off","Power off"],...STEPS]);
const CH={web:"Website",chat:"Web chat",phone:"Phone",telegram:"Telegram",whatsapp:"WhatsApp",partner:"Payment chat",form:"Online form"};
const KIND={nopower:"No power",danger:"Danger",nocredit:"No credit",request:"Request",still:"Still off"};
const REQS=["New connection","Faulty meter","Move a meter"];
/* ---------- time: everything is stored in milliseconds and shown in the company's own time zone ---------- */
const D=t=>new Date(t+TZ),p2=n=>String(n).padStart(2,"0");
const MON=["January","February","March","April","May","June","July","August","September","October","November","December"],WD=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const hm=t=>t==null?"":p2(D(t).getUTCHours())+":"+p2(D(t).getUTCMinutes());
const ymd=t=>D(t).toISOString().slice(0,10),day0=s=>Date.parse(s+"T00:00:00Z")-TZ;
const dShort=t=>D(t).getUTCDate()+" "+MON[D(t).getUTCMonth()].slice(0,3),dLong=t=>`${WD[D(t).getUTCDay()]} ${D(t).getUTCDate()} ${MON[D(t).getUTCMonth()]} ${D(t).getUTCFullYear()}`;
const when=(t,now)=>t==null?"":ymd(t)===ymd(now)?hm(t):`${hm(t)} on ${dShort(t)}${D(t).getUTCFullYear()===D(now).getUTCFullYear()?"":" "+D(t).getUTCFullYear()}`;
const dhm=t=>t==null?"":`${dShort(t)}, ${hm(t)}`;
/* a typed time such as 10:20 means the latest 10:20 that has already happened */
const typed=(s,now,strict)=>{const x=/^\s*(\d{1,2})[:.]?(\d{2})\s*$/.exec(s||"");if(!x||+x[1]>23||+x[2]>59)return null;let t=day0(ymd(now))+(+x[1]*60+ +x[2])*MIN;if(t>now+MIN&&!strict)t-=DAY;return t};
const nf=(n,d=0)=>Number(n||0).toLocaleString("en-GB",{minimumFractionDigits:d,maximumFractionDigits:d});
const NUM=["No","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten"],word=n=>NUM[n]||nf(n);
const many=(n,one,more)=>n===1?one:(more||one+"s");
const span=m=>{m=Math.round(m);return m<60?`${m} min`:m<1440?`${Math.floor(m/60)} h ${m%60?m%60+" min":""}`.trim():`${Math.floor(m/1440)} d ${Math.floor(m%1440/60)} h`};
/* ---------- events that may come in; anything else is refused ---------- */
/* phone and meter numbers that someone types into a note or a place are taken out before anything is kept */
const DATE=/^(\d{1,2}[ .]?\d{0,2} )?(\d{1,2}[-.]\d{1,2}[-.]\d{2,4}|\d{4}[-.]\d{1,2}[-.]\d{1,2})( \d{1,2}([.]\d{2})?)?$|^\d{1,2} \d{1,2} \d{4}$|^\d{1,2}[.]\d{2}\s?-\s?\d{1,2}[.]\d{2}$/;
const hide=t=>String(t==null?"":t).replace(/\+?\d(?:[\s().-]?\d){6,}/g,m=>DATE.test(m)?m:"[number removed]");
/* where to turn in real danger; a sample must never send anyone to a number that nobody answers */
const sos=pg=>cfg.sos?cfg.sos[pg?1:0]:cfg.sample?(pg?"This na sample desk. If the danger dey real, call 112 or your own light company now.":"This is a sample desk. If the danger is real, call 112 or your own power company now."):(pg?`If person wound or wire don fall, call ${cfg.phone} now.`:`If anyone is hurt or a wire is down, call ${cfg.phone} now.`);
const S=(v,n=60)=>String(v==null?"":v).replace(/[<>`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim().slice(0,n);
const num=(v,lo,hi)=>{v=Number(v);return v==null||!isFinite(v)?null:Math.max(lo,Math.min(hi,Math.round(v)))},pick=(v,l,d="")=>l.includes(v)?v:d;
const T=v=>num(v,1e12,5e12);
const SHAPE={
 rep:e=>e.n>=100000&&e.n<=999999&&KIND[e.kind]&&{n:+e.n,ch:pick(e.ch,Object.keys(CH),"web"),kind:e.kind,place:S(hide(e.place),80),f:FN[e.f]?e.f:"",neigh:pick(e.neigh,["Yes","No","Not sure"]),note:S(hide(e.note),160),of:num(e.of||0,0,999999)||0},
 add:e=>({n:+e.n||0,place:S(hide(e.place),80),f:FN[e.f]?e.f:"",note:S(hide(e.note),160)}),
 seen:e=>({n:+e.n||0,c:e.c==null?null:num(e.c,0,999)}),done:e=>({n:+e.n||0,how:S(hide(e.how),80),c:e.c==null?null:num(e.c,0,999)}),
 off:e=>FN[e.f]&&T(e.at)&&{o:S(e.o,40),f:e.f,area:S(e.area,80),type:pick(e.type,TYPES.map(x=>x[0]),"feeder"),relay:pick(e.relay,RELAYS,RELAYS[4]),at:T(e.at),kw:num(e.kw,0,1e6)||0,cust:num(e.cust,0,CUSTS)||0,note:S(hide(e.note),160)},
 step:e=>SN[e.s]&&e.s!=="off"&&T(e.at)&&{o:S(e.o,40),s:e.s,at:T(e.at),loc:S(hide(e.loc),60),cause:CN[e.cause]?e.cause:""},
 fix:e=>["off","sent","found","clear","on","told","loc","cause","relay","kw","cust"].includes(e.f2)&&{o:S(e.o,40),f2:e.f2,v:SN[e.f2]?T(e.v):e.f2==="kw"||e.f2==="cust"?num(e.v,0,e.f2==="cust"?CUSTS:1e6)||0:S(hide(e.v),60),why:S(hide(e.why),120)},
 gone:e=>({o:S(e.o,40),why:S(hide(e.why),120)}),
 next:e=>T(e.at)&&{o:S(e.o,40),at:T(e.at)},
 note:e=>({x:S(hide(e.x),300)}),
 wipe:()=>({})};
function clean(e){if(!e||typeof e!=="object"||!SHAPE[e.k]||!/^[\w-]{4,48}$/.test(e.id||"")||!T(e.t))return null;const b=SHAPE[e.k](e);return b?{id:e.id,t:T(e.t),by:S(hide(e.by),40)||"Not named",k:e.k,...b}:null}
/* presses from a clock that is fast get the time they arrived, in their own order, so nothing waits in the future */
const land=(l,at)=>{l.filter(e=>e.t>at).sort((a,b)=>a.t-b.t).forEach((e,i)=>{if((e.k==="off"||e.k==="step")&&e.at>at)e.at-=e.t-at;e.t=at+i});return l};
/* ---------- events in, records out ---------- */
function fold(list){
 const s={out:[],rep:[],log:[],notes:[]},O={},R={},ids=new Set(),ix=new Map(list.map((e,i)=>[e.id,i])); /* the order they reached this device: no clock can change that */
 const ev=[...list].sort((a,b)=>a.t-b.t||(a.id<b.id?-1:a.id>b.id?1:0));let w=-1;ev.forEach((e,i)=>{if(e.k==="wipe")w=i});
 const now=ev.slice(w+1).filter(e=>!ids.has(e.id)&&ids.add(e.id));
 /* outages and reports first, so a step from a phone whose clock runs slow is not lost */
 now.forEach(e=>{
  if(e.k==="rep"){if(R[e.n])return;const r={...e,i:ix.get(e.id),seen:null,done:null,how:""};if(e.kind==="nocredit"){r.done=e.t;r.how="No credit, so not a fault"}R[e.n]=r;s.rep.push(r)}
  if(e.k==="off"){if(O[e.o])return;const pre=`FLT-${ymd(e.at).replace(/-/g,"")}-${e.f}-`;let n=1;while(s.out.some(x=>x.code===pre+p2(n)))n++;
   const x={id:e.o,code:pre+p2(n),f:e.f,area:e.area,type:e.type,relay:e.relay,off:e.at,sent:null,found:null,clear:null,on:null,told:null,loc:"",cause:e.type==="planned"?"C00":e.type==="supply"?"C12":"",kw:e.kw,cust:e.cust,note:e.note,next:null,gone:"",by:e.by,log:[],fixes:0};
   O[e.o]=x;s.out.push(x);const l={t:e.t,by:e.by,x:"Power off at "+hm(e.at),y:"",o:x.id};s.log.push(l);x.log.push(l)}});
 now.forEach(e=>{
  const o=e.o&&O[e.o],L=(x,y)=>{const l={t:e.t,by:e.by,x,y:y||"",o:o?o.id:""};s.log.push(l);if(o)o.log.push(l)};
  if(e.k==="add"){const r=R[e.n];if(r){if(e.f&&!e.place){r.f=e.f;L(`Danger report ${e.n} is on ${FN[e.f].name} feeder`)}if(e.place){r.place=e.place;r.f=e.f||PF[e.place]||r.f}if(e.note&&!r.note.includes(e.note))r.note=(r.note?r.note.replace(/[.\s]+$/,"")+". ":"")+e.note;
   if(r.kind==="danger"&&e.by==="Customer"&&(e.place||e.note)){r.more=(r.more||0)+1;r.last=e.t;r.i=ix.get(e.id);const od=r.done!=null&&(r.dc==null||r.dc<r.more),os=r.seen!=null&&(r.sc==null||r.sc<r.more);if(od){r.done=null;r.how=""}if(os)r.seen=null;if(od||os){L(`Danger report ${e.n} has new details, so check it again`)}}}return}
  if(e.k==="seen"){const r=R[e.n];if(r&&(r.seen==null||(e.c!=null&&e.c>(r.sc??-1)))){r.seen=e.t;r.sc=e.c;r.seen1=r.seen1??e.t;L(`Danger report ${e.n} checked`)}return}
  if(e.k==="done"){const r=R[e.n];if(r&&(r.done==null||(e.c!=null&&e.c>(r.dc??-1)))){r.done=e.t;r.how=e.how;r.dc=e.c}return}
  if(e.k==="note"){s.notes.push({t:e.t,by:e.by,x:e.x});return L("Note: "+e.x)}
  if(!o)return;
  if(e.k==="step"){if(o[e.s]!=null)return;o[e.s]=e.at;if(e.s==="clear")o.ci=ix.get(e.id);if(e.s==="on")o.onRec=e.t;if(e.s==="found"){o.loc=e.loc;o.cause=e.cause||o.cause}if(e.s==="on"&&!o.cause&&o.sent==null&&e.at-o.off<cfg.shortMin*MIN)o.cause="C10";return L(`${SN[e.s]} at ${hm(e.at)}`)}
  if(e.k==="fix"){const old=SN[e.f2]?hm(o[e.f2]):o[e.f2];o[e.f2]=e.v;o.fixes++;return L(`${({loc:"Place",cause:"Cause",relay:"Relay",kw:"Load",cust:"Customers"})[e.f2]||SN[e.f2]}: ${e.f2==="cause"?CN[old]||"blank":old||"blank"} changed to ${SN[e.f2]?hm(e.v):e.f2==="cause"?CN[e.v]||e.v:e.v}`,e.why)}
  if(e.k==="next"){o.next=e.at;return L("Next update promised by "+hm(e.at))}
  if(e.k==="gone"){o.gone=e.why||"Recorded by mistake";return L("Record cancelled",e.why)}});
 s.out=s.out.filter(x=>!x.gone);s.log.sort((a,b)=>a.t-b.t);
 /* once customers have been told, the no-power reports that belong to that outage are closed */
 s.rep.forEach(r=>{if(r.kind==="danger"&&r.more){if(r.dc!=null&&r.dc<r.more){r.done=null;r.how=""}if(r.sc!=null&&r.sc<r.more)r.seen=null}if(r.done==null){const o=evOf(s,r);if(o&&o.told!=null){r.done=Math.max(o.told,r.t);r.auto=1;r.how="Power is back and customers were told"}}});s.byO=O;s.byR=R;return s}
/* ---------- questions about the record ---------- */
const isOff=o=>o.on==null,isOpen=o=>o.told==null,mins=(o,now)=>Math.max(0,((o.on==null?now:o.on)-o.off)/MIN),kwh=(o,now)=>o.kw*mins(o,now)/60;
const name=o=>o.area?`${o.area} (${FN[o.f].name})`:FN[o.f].name+" feeder",pubName=o=>o.area&&!PF[o.area]?`Part of ${FN[o.f].name} feeder`:name(o);
const nextStep=o=>{if(o.on!=null)return o.told==null?"told":"";if(o.type==="supply"&&o.sent==null)return"on";if(o.type==="planned"&&o.sent==null)return o.clear==null?"clear":"on";for(const[k]of STEPS)if(o[k]==null)return k;return""};
const evOf=(s,r)=>!r||!r.f||!["nopower","still"].includes(r.kind)?null:s.out.filter(o=>o.f===r.f&&(!o.area||o.area===r.place)&&r.t>=o.off-20*MIN&&(o.on==null||r.t<=o.on||(r.t<=(o.onRec||0)&&r.t-o.on<15*MIN))&&(r.kind!=="still"||o.area)).sort((a,b)=>b.off-a.off)[0]||null;
const dangers=s=>s.rep.filter(r=>r.kind==="danger"&&r.done==null);
const crewFirst=(s,o)=>o.type==="safety"||dangers(s).some(r=>r.f===o.f);
const newDanger=(s,o)=>dangers(s).find(r=>r.f===o.f&&(r.seen==null||(o.clear!=null&&((r.last||r.t)>o.clear||r.i>(o.ci??1/0)))));
/* why a step may not be recorded yet; "" when it may */
function why(s,o,k,at,now,d={}){
 if(o[k]!=null)return"That is already recorded.";
 if(k==="found"&&o.sent==null)return"Record the crew first.";
 if(k==="clear"&&o.found==null&&!(o.type==="planned"&&o.sent==null))return"Record what the crew found first.";
 if(k==="on"&&(o.sent!=null||o.type==="planned")&&o.clear==null)return"Not yet. The crew has not said the line is clear.";
 if(k==="on"){const u=dangers(s).find(r=>!r.f);if(u)return`Not yet. Danger report ${u.n} has no feeder. Choose its feeder, or make it safe and close it, in the red box.`}
 if(k==="on"){const r=newDanger(s,o);if(r)return r.seen==null?"Not yet. A danger report on this feeder has not been checked.":`Not yet. Danger report ${r.n} came in after the crew said clear. Make it safe and close it first.`}
 if(k==="on"&&o.sent==null&&crewFirst(s,o))return"Not yet. This was switched off for safety, or a danger report is open on this feeder. A crew must go first.";
 if(k==="told"&&o.on==null)return"Power is not back yet.";
 if(k==="sent"&&o.on!=null)return"Power is already back.";
 if(k==="found"&&(!d.cause||(!d.loc&&d.cause!=="C11")))return"Write the place and choose a cause.";
 return order(o,k,at,now)||(k==="on"?clash(s,o.f,o.area,o.off,at,o.id,now):"")}
/* the same feeder or place may not be recorded as off twice at once: its customers would be counted twice */
function clash(s,f,area,from,to,self,now){const x=s.out.find(q=>q.id!==self&&q.f===f&&q.area===area&&from<(q.on==null?Infinity:q.on)&&(to==null?from>=q.off:to>q.off));return x?`${name(x)} is already recorded as off from ${when(x.off,now)}${x.on==null?", and is still off":` to ${when(x.on,now)}`}. Open that record.`:""}
function order(o,k,at,now){if(at==null)return"Type the time as 10:20.";if(at>now+MIN)return"That time has not come yet.";
 const L=["off",...STEPS.map(x=>x[0])],i=L.indexOf(k);
 for(let j=i-1;j>=0;j--)if(o[L[j]]!=null){if(at<Math.floor(o[L[j]]/MIN)*MIN)return`That is before “${SN[L[j]]}” at ${when(o[L[j]],now)}.`;break}
 for(let j=i+1;j<L.length;j++)if(o[L[j]]!=null){if(at>o[L[j]])return`That is after “${SN[L[j]]}” at ${when(o[L[j]],now)}.`;break}return""}
const gaps=o=>{const g=[];if(o.type==="planned"||o.type==="supply")return o.on!=null&&o.told==null?["customers told"]:g;if(o.on!=null&&o.sent!=null&&!o.loc&&!["C10","C11"].includes(o.cause))g.push("place");if(o.on!=null&&!o.cause)g.push("cause");if(o.on!=null&&o.told==null)g.push("customers told");return g};
/* reports that match no outage: likely a transformer, a fuse, or a feeder nobody has recorded yet */
function groups(s,now){const g={},f={};s.rep.filter(r=>["nopower","still"].includes(r.kind)&&r.f&&r.done==null&&now-r.t<6*H&&!evOf(s,r)).forEach(r=>{(g[r.place]=g[r.place]||[]).push(r);(f[r.f]=f[r.f]||new Set()).add(r.place)});
 const big=Object.entries(f).filter(([c,p])=>p.size>=3&&!s.out.some(o=>o.f===c&&!o.area&&isOff(o))).map(([c])=>({f:c,area:"",l:Object.values(g).flat().filter(r=>r.f===c)}));
 return big.concat(Object.entries(g).filter(([,l])=>(l.length>1||l[0].kind==="still")&&!big.some(b=>b.f===l[0].f)).map(([a,l])=>({f:l[0].f,area:a,l})))}
const repeats=(s,from,to)=>{const n={};s.out.filter(o=>o.loc&&o.off>=from&&o.off<to&&o.type!=="planned"&&o.type!=="supply").forEach(o=>n[o.loc]=(n[o.loc]||0)+1);return Object.entries(n).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1])};
const lookFirst=(s,f,now)=>{const n={};s.out.filter(o=>o.f===f&&o.loc&&o.found!=null&&now-o.off<180*DAY).forEach(o=>n[o.loc]=(n[o.loc]||0)+1);return Object.entries(n).sort((a,b)=>b[1]-a[1])[0]||null};
/* ---------- words for customers, in English and Pidgin ---------- */
const some=(a,n=3)=>a.length<=n?a.join(", "):`${a.slice(0,n).join(", ")} and ${a.length-n} more places`;
function told(s,r,now,pg){const L=(e,p)=>pg?p:e;if(!r)return L("No report has that number.","No report get that number.");
 if(r.kind==="nocredit")return L("Closed. The meter had no credit, so this was not a fault.","E don close. Credit no dey the meter, so no be fault.");
 if(r.kind==="request")return r.done!=null?L("Customer Service has finished with this request.","Customer Service don finish this request."):(cfg.sample?L("Your request is saved on this sample desk.","Your request don save for this sample desk."):L("Your request is with Customer Service.","Your request dey with Customer Service."));
 if(r.kind==="danger")return r.done!=null?L("The control room has dealt with this report. Thank you.","Control room don settle this one. Thank you."):(r.seen!=null?L("The control room checked this report at "+when(r.seen,now)+".","Control room don check this report at "+when(r.seen,now)+"."):cfg.sample?L("Saved on this sample desk. Nobody is watching it.","E don save for this sample desk. Nobody dey watch am."):L("The control room has this report.","Control room don get this report."))+(r.place?L(" Location: "," Place: ")+r.place+".":cfg.sample?"":L(" Please send the location."," Abeg send the place."))+" "+sos(pg);
 const o=evOf(s,r);if(!o)return r.done!=null?L("This report is closed.","This report don close."):(cfg.sample?L("Saved on this sample desk. No outage is recorded there yet.","E don save for this sample desk. No outage dey record for there yet."):L("Received. The control room is checking.","We don get am. Control room dey check am."));const n=pubName(o);
 if(o.on!=null)return L(`Power came back on ${n} at ${when(o.on,now)}.`,`Light don come back for ${n} at ${when(o.on,now)}.`);
 if(o.found!=null)return L(`The fault on ${n} was found at ${when(o.found,now)}. The crew is repairing it.`,`Dem find the fault for ${n} at ${when(o.found,now)}. Dem dey repair am.`);
 if(o.sent!=null)return L(`${n} has been off since ${when(o.off,now)}. A crew left at ${when(o.sent,now)}.`,`${n} don off since ${when(o.off,now)}. Crew comot at ${when(o.sent,now)}.`);
 return L(`${n} has been off since ${when(o.off,now)}. The control room is dealing with it.`,`${n} don off since ${when(o.off,now)}. Control room dey work on am.`)}
const nextUp=(o,now)=>{const hour=t=>Math.ceil((t+TZ)/H)*H-TZ;let n=o.next||hour(o.off+H);return n>now?n:hour(now+1)};
function notice(o,now,pg){const L=(e,p)=>pg?p:e,n=pubName(o),ar=o.area?"":some(PLACES.filter(p=>p[1]===o.f).map(p=>p[0]))+". ";
 if(o.on!=null)return{on:true,h:L(`Power is back on ${n}`,`Light don come back for ${n}`),p:L(`It came back at ${when(o.on,now)}. Still off? Report it again.`,`E come back at ${when(o.on,now)}. You still no get light? Report am again.`)};
 const x=o.type==="planned"?L("This is planned work.","Na planned work."):o.type==="safety"&&o.found==null?L("We switched it off for safety. Keep away from any fallen wire.","We off am for safety. Comot from any wire wey fall."):o.found!=null?L("Fault found. The crew is repairing it.","Dem don see the fault, dem dey repair am."):o.sent!=null?L(`Crew sent at ${when(o.sent,now)}.`,`Crew comot at ${when(o.sent,now)}.`):L("We are finding the cause.","We dey find the cause.");
 const q=`${x} ${L("Next update by","Next update before")} ${when(nextUp(o,now),now)}.`;return{on:false,h:L(`${n} is off since ${when(o.off,now)}`,`${n} don off since ${when(o.off,now)}`),p:ar+q,q}}
const notices=(s,now,pg)=>s.out.filter(o=>isOff(o)||now-o.on<=H).sort((a,b)=>b.off-a.off).map(o=>({f:o.f,area:o.area&&PF[o.area]?o.area:"",part:!!o.area&&!PF[o.area],off:isOff(o),...notice(o,now,pg)}));
/* ---------- finding a place in what someone typed ---------- */
const words=t=>String(t).toLowerCase().replace(/['’.]/g,"").split(/[^a-z0-9]+/).filter(Boolean);
const findPlace=t=>{const w=" "+words(t).join(" ")+" ";return PLACES.filter(([n])=>w.includes(" "+words(n).join(" ")+" ")).sort((a,b)=>b[0].length-a[0].length)[0]||null};
/* “cedar” or “cedar feeder” names the feeder itself */
const feederIn=t=>{const w=words(t).filter(x=>x!=="feeder").join(" "),f=F.find(x=>words(x.name).join(" ")===w);return f?f.code:""};
const fits=t=>{const w=words(t),k=w.join(" ");if(!w.length)return[];const x=PLACES.filter(e=>words(e[0]).join(" ")===k);return x.length?x:PLACES.filter(e=>{const h=words(e[0]);return w.every(q=>h.some(y=>y===q||(q.length>2&&!/\d/.test(q)&&y.startsWith(q))))})};
/* ---------- figures for a period ---------- */
function figures(s,from,to,now){
 const old=s.out.filter(o=>o.off<from&&(o.on==null||o.on>from)&&o.off<now),all=s.out.filter(o=>o.off>=from&&o.off<to).sort((a,b)=>a.off-b.off),un=all.filter(o=>o.type!=="planned"),big=un.filter(o=>mins(o,now)>cfg.shortMin),brief=un.filter(o=>mins(o,now)<=cfg.shortMin&&!isOff(o)),plan=all.filter(o=>o.type==="planned");
 const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0),avg=(a,f)=>{const l=a.map(f).filter(x=>x!=null);return l.length?sum(l,x=>x)/l.length:null},gap=(a,b)=>o=>o[a]!=null&&o[b]!=null?(o[b]-o[a])/MIN:null;
 const ens=sum(un,o=>kwh(o,now)),cm=sum(big,o=>o.cust*mins(o,now)),ci=sum(big,o=>o.cust);
 const group=(a,key,f)=>{const g={};a.forEach(o=>{const k=key(o);g[k]=(g[k]||0)+f(o)});return Object.entries(g).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1])};
 const rep=s.rep.filter(r=>r.t>=from&&r.t<to),dan=rep.filter(r=>r.kind==="danger"),faults=big.filter(o=>["feeder","local","safety"].includes(o.type));
 return{old,all,un,big,brief,plan,faults,rep,dan,ens,planEns:sum(plan,o=>kwh(o,now)),money:ens*cfg.rate,open:all.filter(isOff),oldKwh:old.filter(o=>o.type!=="planned").reduce((t,o)=>t+o.kw*Math.max(0,Math.min(o.on==null?now:o.on,to,now)-from)/H,0),longest:[...big].sort((a,b)=>mins(b,now)-mins(a,now))[0]||null,
  saifi:ci/CUSTS,saidi:cm/CUSTS,caidi:ci?cm/ci:0,ci,cm,byF:group(un,o=>FN[o.f].name,o=>kwh(o,now)),byC:group(big,o=>CN[o.cause]||"Not recorded",()=>1),
  send:avg(faults,gap("off","sent")),find:avg(faults,gap("sent","found")),mend:avg(faults,gap("found","on")),rpt:repeats(s,from,to),
  missing:un.filter(o=>gaps(o).length),byCh:group(rep,r=>CH[r.ch],()=>1),byK:group(rep,r=>KIND[r.kind],()=>1),danSee:avg(dan,r=>r.seen1!=null?(r.seen1-r.t)/MIN:null)}}
return{cfg,MIN,H,DAY,F,FN,PLACES,PF,CUSTS,CAUSES,CN,TYPES,TN,RELAYS,STEPS,SN,CH,KIND,REQS,hm,ymd,day0,dShort,dLong,when,dhm,typed,nf,word,many,span,MON,WD,D,clean,land,fold,isOff,isOpen,mins,kwh,name,pubName,nextStep,evOf,dangers,newDanger,crewFirst,why,order,clash,gaps,groups,repeats,lookFirst,told,notice,notices,nextUp,words,findPlace,feederIn,fits,figures,sos,hide,S}});
