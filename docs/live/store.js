/* Keeps the record on this device, and shares it with other devices when they are linked.
   Every change is one small event that is never edited, so two devices can both write and still agree. */
const KEY="outage-desk-1",ME="outage-desk-me";
const D=makeDesk(CFG),R=makeReports(D),sample=makeSample(D,SAMPLE);
const read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v}catch(e){return d}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
let me=read(ME,{name:"",chat:null,link:null,key:"",tg:null,mine:[]});
const saveMe=()=>write(ME,me);
let EV=(read(KEY,[])||[]).map(D.clean).filter(Boolean),IDS=new Set(EV.map(e=>e.id)),S=D.fold(EV),onChange=()=>{},full=false;
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>"abcdefghijkmnpqrstuvwxyz23456789"[b%32]).join("");
/* with a server, every desk keeps the server's time, so a wrong clock on one device cannot hide a report */
let SK=0;const now=()=>Date.now()+SK,tune=t=>{if(t)SK=Math.abs(t-Date.now())>3e4?t-Date.now():0},ask=t=>window.confirm(t);
let tabs=null;try{tabs=new BroadcastChannel(KEY);tabs.onmessage=e=>merge(e.data,true)}catch(e){}
function keep(){const w=EV.map(e=>e.k).lastIndexOf("wipe");full=!write(KEY,EV);S=D.fold(EV)}
/* events from anywhere: checked, stored once, then shown. One from a device whose clock is far ahead is kept, with the time it reached here. */
let toldClock=0;
function merge(list,quiet){const n=(Array.isArray(list)?list:[]).map(D.clean).filter(e=>e&&!IDS.has(e.id)),t0=now(),far=n.some(e=>e.t>=t0+10*D.MIN);if(!n.length)return[];
 D.land(n,t0);if(far&&!toldClock){toldClock=1;setTimeout(()=>toast("The clock on another device is more than 10 minutes fast. Set its date and time to automatic."),n.some(e=>e.kind==="danger"||e.k==="add")?4500:50)}
 n.forEach(e=>{IDS.add(e.id);EV.push(e)});if(n.some(e=>e.k==="wipe")){EV.sort((a,b)=>a.t-b.t);const w=EV.map(e=>e.k).lastIndexOf("wipe");EV=EV.slice(w)}
 keep();if(!quiet&&tabs)try{tabs.postMessage(n)}catch(e){}onChange(n);return n}
/* “Clear everything” leaves a mark that also clears the linked devices. Bringing old entries back needs that mark gone. */
function unclear(){if(!EV.some(e=>e.k==="wipe"))return true;if(link.mode){toast("Stop linking first, in Set up. Otherwise the other devices would clear it again.");return false}EV=EV.filter(e=>e.k!=="wipe");IDS=new Set(EV.map(e=>e.id));keep();return true}
/* a new event made here */
function add(k,x={},by){const e=D.clean({id:uid(),t:now(),by:by||me.name||"Control room",k,...x});if(!e)throw new Error("That could not be recorded.");merge([e]);link.send([e]);return e}
const newNo=()=>{let n;do{n=100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000}while(S.byR[n]);return n};
/* ---------- what the customer pages and the chat use; with a server, the server answers instead ---------- */
const local={
 async report(f){const n=newNo();add("rep",{ch:"web",...f,n},"Customer");return{n}},
 async amend(n,f){add("add",{n,...f},"Customer")},async close(n,how){add("done",{n,how},"Customer")},
 async look(n,pg){const r=S.byR[n];return r?{t:D.told(S,r,now(),pg),off:r.done==null}:null},
 async news(place,pg){return D.notices(S,now(),pg).filter(x=>!place||(x.f===D.PF[place]&&!x.part&&(!x.area||x.area===place)))}};
