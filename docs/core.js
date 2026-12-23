/* Sample Power OMS live demo, engine. Holds outage records, customer reports and the demo clock.
   Sample data only. No build step: edit this file and reload the page. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf=(n,d=0)=>Number(n).toLocaleString("en-GB",{minimumFractionDigits:d,maximumFractionDigits:d});
const pad=(n,w=2)=>String(n).padStart(w,"0"), copy=o=>JSON.parse(JSON.stringify(o));
const PHONE="0000 000 0000", REPORT="samplepower.example/report", DAY="Monday 4 January 2027", D8="20270104", DISO="2027-01-04";
/* The price of one kWh, in naira. The pages use it but do not quote it. To change it, change only this number. */
const RATE=200;
const m2t=m=>m==null?"":pad(Math.floor(m/60)%24)+":"+pad(m%60);
const t2m=t=>{const x=/^\s*(\d{1,2})[:.]?(\d{2})\s*$/.exec(t||"");return x&&+x[1]<24&&+x[2]<60?+x[1]*60+ +x[2]:null};
/* a typed time far before the outage began belongs to the next day */
const tFor=(e,s)=>{const t=t2m(s);return t!=null&&t<e.off-720?t+1440:t};
/* the steps of one outage; minutes after "off" are only the suggested times */
const STAGE=[["off","Power off",0],["sent","Crew sent",8],["found","Fault found",53],["clear","Crew clear",84],["on","Power back",88],["told","Customers told",93]];
const SN=Object.fromEntries(STAGE.map(s=>[s[0],s[1]])),TGT=Object.fromEntries(STAGE.map(s=>[s[0],s[2]]));
const RELAY=["Earth fault 50N/51N","Overcurrent 50/51","Under-frequency 81U","No relay: fuse or transformer","Switched off for safety"];
const CAUSE2=CAUSES.concat([["C12","Main station"]]),CN=Object.fromEntries(CAUSE2);
const HINT={CDR:["CDR-P231","C01",1350,1600],PLM:["PLM-P077","C03",1500,2100],OLV:["OLV-P019","C02",1250,1700],ACA:["ACA-S02","C05",1150,1450],FIG:["FIG-P045","C03",650,250],IRK:["IRK-P012","C04",1000,1200],MYR:["MYR-P030","C02",700,600],OAK:["OAK-T03","C08",520,180],ELM:["ELM-P008","C09",160,90],PIN:["PIN-P003","C01",120,60]};
const RANGE={c1:1,c6:500,c7:500,c8:600,c2:700,c3:900,c4:940,c5:970};
const CHN={c1:"Phone",c2:"Web form",c3:"Google Form",c4:"Microsoft Form",c5:"ODK form",c6:"WhatsApp (VendorBot)",c7:"WhatsApp (Sample Power)",c8:"Sample Power web chat"};
const KIND={nopower:"No power",danger:"DANGER",nocredit:"No credit",request:"Request",still:"Still off"};
const AR=Object.entries(AREAS).flatMap(([f,a])=>a.map(x=>[x,f])).sort((a,b)=>a[0].localeCompare(b[0],"en",{numeric:true})),ARF=Object.fromEntries(AR);
/* a place code with its name, when it is a transformer we know */
const pl=l=>l?(DTN[l]?`${l} ${DTN[l].name}`:l):"";
const some=(a,n=3)=>a.length<=n?a.join(", "):`${a.slice(0,n).join(", ")} and ${a.length-n} more ${a.length-n>1?"places":"place"}`;
/* ---------- state ---------- */
const WHO=Math.random().toString(36).slice(2,9),KEY="oms-oms-demo-v5";
function fresh(){return{v:4,clock:605,ev:[],calls:[],wait:[],seq:{},refs:0,chat:{c6:null,c7:null},wire:[],off:false,snap:null,pend:[],scen:"one",lang:"en",mail:[],rest:null,at:0,by:""}}
let S=fresh(),ui={},undoS=[],chan=null;
try{const j=JSON.parse(localStorage.getItem(KEY)||"null");if(j&&j.v===4)S=j}catch(e){}
try{chan=new BroadcastChannel(KEY);chan.onmessage=e=>take(e.data)}catch(e){}
let base=JSON.stringify(S);
function take(d){if(!d||d.v!==4||d.by===WHO||d.at<=S.at)return;const x=JSON.parse(JSON.stringify(d),(k,v)=>typeof v==="string"?v.replace(/[<>"`]/g,""):v);if(!Array.isArray(x.ev)||!Array.isArray(x.calls)||x.ev.some(e=>!FN[e.fdr])||x.calls.some(c=>c.fdr&&!FN[c.fdr]))return;const old=S;for(const k of["wait","pend","mail","wire"])if(!Array.isArray(x[k]))x[k]=[];S={...fresh(),...x,chat:x.chat||{c6:null,c7:null}};base=JSON.stringify(S);undoS=[];try{render()}catch(e){S=old;base=JSON.stringify(S);render()}}
/* every action ends in one save(), so one save is one undo step */
function save(){undoS.push(base);if(undoS.length>25)undoS.shift();keepIt()}
function keepIt(){S.at=Math.max(Date.now(),S.at+1);S.by=WHO;base=JSON.stringify(S);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}try{chan&&chan.postMessage(S)}catch(e){}net.push();render()}
function undo(){const p=undoS.pop();if(!p)return toast("Nothing to undo.");const a=S.at;S=JSON.parse(p);S.at=a;keepIt();toast("Undone.")}
function reset(sc){const a=S.at,l=S.lang;S=fresh();S.at=a;S.lang=l;const keep=ui.link;ui={link:keep};if(sc)loadScen(sc);undoS=[];keepIt()}
/* ---------- devices: a Sample Power laptop's own server first, then the claude.ai page ---------- */
const net={mode:"",msg:"",url:"",busy:false,more:false,doc:null,
 async start(){if(window.claude||!/^http/.test(location.protocol))return;try{const r=await fetch("/api/info",{cache:"no-store"});const j=await r.json();if(!j||j.oms!==1)return;this.mode="lan";this.url=j.ip?`http://${j.ip}:${j.port}${location.pathname.replace(/[^/]*$/,"")}`:"";this.poll();render()}catch(e){}},
 async poll(){let since=-1,first=true;for(;;){try{const r=await fetch("/api/state?since="+since,{cache:"no-store"});if(r.status===200){const j=await r.json();since=j.rev;if(j.state){if(first)S.at=0;take(j.state)}else if(first)this.push();first=false}if(this.msg){this.msg="";render()}}catch(e){if(!this.msg){this.msg="Lost touch with the laptop. Trying again.";render()}}await new Promise(r=>setTimeout(r,900))}},
 async push(){if(!this.mode)return;if(this.busy){this.more=true;return}this.busy=true;const s=JSON.stringify(S);
  try{if(this.mode==="lan")await fetch("/api/state",{method:"POST",headers:{"Content-Type":"application/json"},body:s});else await this.doc.set(JSON.parse(s))}catch(e){if(this.mode==="claude"){this.mode="";this.msg="This account cannot link devices here. The demo still works on this device."}}
  this.busy=false;if(this.more){this.more=false;this.push()}},
 async claude(){this.msg="Linking…";render();let db=null;try{db=window.claude&&await Promise.race([window.claude.use("db"),new Promise(r=>setTimeout(()=>r(null),12000))])}catch(e){}
  if(!db){this.msg="Linking works only when this claude.ai page is open in your own account on both devices. The demo still works on this device.";return render()}
  this.doc=db.doc("demo/live5");this.mode="claude";this.msg="Linked. Press this on your other device too.";
  let one=true;this.doc.onSnapshot(s=>{if(this.mode!=="claude")return;if(s.exists){if(one&&!s.metadata.hasPendingWrites)S.at=0;take(s.data())}else if(one)this.push();one=false},()=>{this.mode="";this.msg="The link was lost. The demo still works on this device.";render()});render()}};
/* ---------- files ---------- */
async function saveFile(name,text,type="text/csv"){
 if(window.claude){let d=null;try{d=await Promise.race([window.claude.use("downloads"),new Promise(r=>setTimeout(()=>r(null),6000))])}catch(e){}
  if(!d)return toast("This page cannot save files here. It can in the copy that runs outside Claude.");
  try{await d.save({filename:name,data:text})}catch(e){toast("The file was not saved.")}return}
 const u=URL.createObjectURL(new Blob(["\ufeff"+text],{type}));const a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
const dayNow=()=>S.clock>=1440?"Tuesday 5 January 2027":DAY;
/* ---------- outage records ---------- */
const EV=id=>S.ev.find(e=>e.id===id);
const pub=()=>S.snap||S.ev;                       /* what the rest of Sample Power and customers can see */
const isOpen=e=>e.told==null, isOff=e=>e.on==null;
const openNow=(l=S.ev)=>l.filter(isOpen);
const fOff=(f,l=S.ev)=>l.find(e=>e.fdr===f&&isOff(e)&&!e.area);
const mins=e=>(e.on==null?Math.max(S.clock,e.off):e.on)-e.off, kwh=e=>e.kw*mins(e)/60;
const nextK=e=>e.on!=null?(e.told==null?"told":""):(STAGE.find(s=>e[s[0]]==null)||[""])[0];
/* what customers are told: a place that is not on the public list is never named */
const pubName=e=>e.area&&!ARF[e.area]?`Part of ${FN[e.fdr].name} feeder`:evName(e);
/* the staff name of an outage */
var evN=e=>evName(e);
const evName=e=>e.area?`${e.area} (${FN[e.fdr].name})`:FN[e.fdr].name+" feeder";
function by(){const t=TOOL[route.split("-")[0]];return t?t.n:"Control room"}
function touch(label){if(S.off){if(!S.snap)S.snap=copy(S.ev);S.pend.push({x:label,t:S.clock})}}
function sendQ(){S.snap=null;S.pend=[];S.off=false;autoTell();save()}
const dOf=m=>m>=1440?["20270105","2027-01-05","5 Jan 2027"]:[D8,DISO,"4 Jan 2027"];
function openEv(f,o={}){const pre=`FLT-${dOf(o.off==null?S.clock:o.off)[0]}-${f}-`,n=S.ev.filter(e=>e.id.startsWith(pre)).length+1,h=HINT[f];touch(FN[f].name+" off");
 const off=o.off==null?S.clock:o.off,e={id:pre+pad(n),fdr:f,kind:o.kind||"Feeder",area:o.area||"",relay:o.relay||RELAY[0],off,sent:null,found:null,clear:null,on:null,told:null,loc:"",cause:"",kw:o.kw||h[2],cust:o.cust||h[3],
  hl:o.hl||h[0],hc:o.hc||h[1],par:o.par||"",next:Math.ceil((off+60)/60)*60,warn:0,log:[]};
 e.log.push({t:Math.max(S.clock,off),w:by(),x:"Power off "+m2t(off)});S.clock=Math.max(S.clock,off);S.ev.push(e);return e}
/* power may not come back without a crew: switched off for safety, or a danger report still open on the feeder */
const crewFirst=e=>e.relay===RELAY[4]||dangers().some(c=>c.done==null&&c.fdr===e.fdr);
/* a danger report nobody has seen, or one that came in after the crew said clear */
const newDanger=e=>dangers().find(c=>c.done==null&&c.fdr===e.fdr&&(c.ack==null||(e.clear!=null&&c.t>e.clear)));
const dKey=c=>c.id?String(c.n):c.ref,dNo=c=>c.id?c.id.slice(-3):c.ref;
/* why a step cannot be recorded yet; "" when it can */
function why(e,k,t){
 if(e[k]!=null)return"Already recorded.";
 if(k==="found"&&e.sent==null)return"Send the crew first.";
 if(k==="clear"&&e.found==null)return"Record what the crew found first.";
 if(k==="on"&&e.sent!=null&&e.clear==null)return"Not yet. The crew has not said the line is clear.";
 if(k==="on"&&e.sent==null&&crewFirst(e))return"Not yet. This feeder was switched off for safety, or has a danger report open. Send a crew first.";
 if(k==="on"&&newDanger(e))return"Not yet. A danger report on this feeder has not been checked. See the red box at the top.";
 if(k==="told"&&e.on==null)return"Power is not back yet.";
 if(k==="sent"&&e.on!=null)return"Power is already back.";
 return t==null?"":order(e,k,t)}
function order(e,k,t){const i=STAGE.findIndex(s=>s[0]===k);if(t==null)return"Type the time as 10:20.";
 for(let j=i-1;j>=0;j--){const p=STAGE[j][0];if(e[p]!=null){if(t<e[p])return`That is before “${STAGE[j][1]}” at ${m2t(e[p])}.`;break}}
 for(let j=i+1;j<STAGE.length;j++){const p=STAGE[j][0];if(e[p]!=null){if(t>e[p])return`That is after “${STAGE[j][1]}” at ${m2t(e[p])}.`;break}}return""}
const sugT=(e,k)=>Math.max(S.clock,e.off+TGT[k]);
function rec(e,k,d={}){const t=d.t==null?sugT(e,k):d.t,no=why(e,k,t);if(no){toast(no);return false}
 touch(`${FN[e.fdr].name}: ${SN[k]}`);e[k]=t;
 if(k==="found"){e.loc=d.loc==null?e.hl:d.loc;e.cause=d.cause==null?e.hc:d.cause}
 if(k==="on"&&e.sent==null){e.cause=e.cause||(e.kind==="System"?"C12":"C10")}
 S.clock=Math.max(S.clock,t);e.log.push({t:S.clock,w:by(),x:`${SN[k]} ${m2t(t)}`});
 if(k==="on"){S.rest=e.id}if(k==="told")autoTell();return true}
function editEv(e,k,v,because){const old=k in SN?m2t(e[k]):e[k]||"blank";if(k in SN){const no=order(e,k,v);if(no){toast(no);return false}}
 touch(`${FN[e.fdr].name}: correction`);e[k]=v;e.log.push({t:S.clock,w:by(),x:`${({loc:"Place",cause:"Cause",relay:"Relay"})[k]||SN[k]||k}: ${old} changed to ${k in SN?m2t(v):v||"blank"}`,y:because||""});return true}
/* what is missing from a record */
function gaps(e){const g=[];if(e.found!=null&&!e.loc&&e.cause!=="C11")g.push("place");if((e.found!=null||e.on!=null)&&!e.cause)g.push("cause");if(e.on!=null&&e.told==null)g.push("customers told");return g}
/* places that failed before today (sample figures), and in this demo */
const PRIOR={"CDR-P231":2,"PLM-P077":1,"OLV-T07":1,"FIG-P045":1};
function before(f){const n={};Object.entries(PRIOR).filter(([l])=>l.startsWith(f)).forEach(([l,c])=>n[l]=c);S.ev.filter(e=>e.fdr===f&&e.loc&&e.found!=null).forEach(e=>n[e.loc]=(n[e.loc]||0)+1);return Object.entries(n).sort((a,b)=>b[1]-a[1])[0]}
const times=n=>n===1?"once":n===2?"twice":n+" times";
/* ---------- clock and warnings ---------- */
function adv(m){S.clock+=m;warn();save()}
function warn(){S.ev.forEach(e=>{if(isOff(e)&&!e.warn&&S.clock-e.off>=60&&e.kind!=="Planned"){e.warn=e.off+60;toast(`${evName(e)} has been off for more than 60 minutes. The supervisor is warned.`)}})}
/* ---------- customers' reports ---------- */
function addCall(ch,kind,o={}){const k=(ch==="c7"?"c6":ch);S.seq[k]=(S.seq[k]||0)+1;const n=RANGE[ch]+S.seq[k]-1;if(!o.t)S.clock+=1;
 const c={n,id:`CALL-${D8}-${pad(n,3)}`,ch,kind,t:o.t||S.clock,fdr:o.fdr||"",area:o.area||"",neigh:o.neigh||"",note:o.note||"",ack:null,done:null,back:!!o.back};
 if(kind==="nocredit")c.done=c.t;S.calls.push(c);return c}
function evOf(c,l=pub()){if(!c||!c.fdr||!["nopower","still"].includes(c.kind))return null;
 return l.filter(e=>e.fdr===c.fdr&&(!e.area||e.area===c.area)&&c.t>=e.off-20&&(e.on==null||c.t<=e.on)&&(c.kind!=="still"||e.area)).sort((a,b)=>b.off-a.off)[0]||null}
const linked=e=>S.calls.filter(c=>evOf(c,S.ev)===e);
const where=c=>c.fdr&&FN[c.fdr]?`${FN[c.fdr].name} feeder, ${c.area}`:(c.area||"Location to follow");
/* two reports from one street while its feeder is on: likely a transformer or fuse */
function groups(){const g={};S.calls.filter(c=>["nopower","still"].includes(c.kind)&&c.fdr&&!evOf(c,S.ev)).forEach(c=>{if(S.ev.some(e=>e.fdr===c.fdr&&e.area===c.area))return;(g[c.area]=g[c.area]||[]).push(c)});
 return Object.entries(g).filter(([,l])=>l.length>1||l.some(c=>c.kind==="still")).map(([a,l])=>({area:a,fdr:l[0].fdr,l}))}
const dangers=()=>[...S.calls,...S.wait].filter(c=>c.kind==="danger");
/* ---------- words for customers, English and Pidgin ---------- */
const L=(en,pg)=>S.lang==="pg"?pg:en;
function told(c){if(!c)return L("No report with that number.","No report get that number.");
 if(c.kind==="nocredit")return L("Closed. The meter had no credit, so this was not a fault.","E don close. Credit no dey the meter, so no be fault.");
 if(c.kind==="request")return L("Your request is with Customer Service.","Your request dey with Customer Service.");
 if(c.kind==="danger")return L("The control room has this report"+(c.area?" and the location: "+c.area+".":". Please send the location."),"Control room don see this report"+(c.area?" and the place: "+c.area+".":". Abeg send the place."));
 const e=evOf(c);if(!e)return L("Received. The control room is checking.","We don get am. Control room dey check am.");const n=pubName(e);
 if(e.on!=null)return L(`Power came back on ${n} at ${m2t(e.on)}.`,`Light don come back for ${n} at ${m2t(e.on)}.`);
 if(e.found!=null)return L(`The fault on ${n} was found at ${m2t(e.found)}. The crew is repairing it.`,`Dem find the fault for ${n} at ${m2t(e.found)}. Dem dey repair am.`);
 if(e.sent!=null)return L(`${n} has been off since ${m2t(e.off)}. A crew left at ${m2t(e.sent)}.`,`${n} don off since ${m2t(e.off)}. Crew comot at ${m2t(e.sent)}.`);
 return L(`${n} has been off since ${m2t(e.off)}. The control room is dealing with it.`,`${n} don off since ${m2t(e.off)}. Control room dey work on am.`)}
function noticeOf(e,force){const n=pubName(e),ar=e.area?"":some(AREAS[e.fdr])+". ";
 if(e.on!=null&&(e.told!=null||force))return[L(`Power is back on ${n}`,`Light don come back for ${n}`),L(`Restored at ${m2t(e.on)}. Still off? Tell us and quote your report number.`,`E come back at ${m2t(e.on)}. You still no get light? Tell us your report number.`)];
 const x=e.relay===RELAY[4]&&e.found==null?L("We switched it off for safety. Keep away from any fallen wire.","We off am for safety. Comot from any wire wey fall."):e.found!=null?L("Fault found; crew repairing it.","Dem don see the fault, dem dey repair am."):e.sent!=null?L(`Crew sent at ${m2t(e.sent)}.`,`Crew comot at ${m2t(e.sent)}.`):L("We are finding the cause.","We dey find the cause.");
 return[L(`${n} is off since ${m2t(e.off)}`,`${n} don off since ${m2t(e.off)}`),`${ar}${x} ${L("Next update by","Next update before")} ${m2t(Math.max(e.next,Math.ceil((S.clock+1)/60)*60))}.`]}
const notices=()=>{const l=pub().filter(e=>isOpen(e)||S.clock-e.told<=60);return l.length?l.map(e=>noticeOf(e)):[[L("No outages reported","Light dey everywhere"),""]]};
/* tell everyone who reported, once the notice has gone out */
function autoTell(){pub().filter(e=>e.told!=null).forEach(e=>{const c=S.chat.c7,x=c&&S.calls.find(y=>y.n===c.last);if(x&&!c.sent&&evOf(x)===e){relay("c7",e)}
 S.calls.forEach(y=>{if(y.done==null&&((evOf(y)===e&&y.ch!=="c1")||(y.kind==="danger"&&y.fdr===e.fdr&&y.t<=e.on&&y.ack)))y.done=e.told})})}
/* ---------- CSV, in the same order as the Excel console ---------- */
const q=v=>{v=v==null?"":String(v);return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const csv=(h,r)=>[h,...r].map(x=>x.map(q).join(",")).join("\r\n");
const evCsv=()=>csv(["Event ID","Feeder","Date tripped","Time tripped","Time crew dispatched","Time fault found","Time permit cancelled","Time restored","Customer Service told","Outage type","Cause code","Location ID","Relay function flagged","Customers affected (estimate)","Load before trip (kW)","Duration (min)","Energy not supplied (kWh)"],S.ev.map(e=>[e.id,FN[e.fdr].name,dOf(e.off)[1],m2t(e.off),m2t(e.sent),m2t(e.found),m2t(e.clear),m2t(e.on),m2t(e.told),e.kind,e.cause,e.loc,e.relay,e.cust,e.kw,e.on==null?"":mins(e),e.on==null?"":Math.round(kwh(e))]));
const callCsv=()=>csv(["CALL ID","Date","Time received","Channel","Danger (Y/N)","Type","Neighbours off","Area or street","Feeder","Time ECC informed","Linked event ID","Time closed"],S.calls.map(c=>[c.id,dOf(c.t)[1],m2t(c.t),CHN[c.ch],c.kind==="danger"?"Y":"N",KIND[c.kind],c.neigh,c.area,c.fdr?FN[c.fdr].name:"",m2t(c.ack),(evOf(c,S.ev)||{}).id||"",m2t(c.done)]));
