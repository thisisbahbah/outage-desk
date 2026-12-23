/* Pages, router and clicks */
const EMBED=window.name==="embed";if(EMBED)document.body.classList.add("embed");
let route="home",last="";
function toolPage(id,rep){const t=TOOL[id],i=TOOLS.indexOf(t),pv=TOOLS[(i+15)%16],nx=TOOLS[(i+1)%16];
 return`<div class="thead"><div><h1>${t.n}</h1><p>${t.say} <span class="mut">Builds on: ${t.on}.</span></p></div><div class="row"><div class="tabs"><a href="#${id}" ${rep?"":'aria-current="page"'}>Demo</a><a href="#${id}-report" ${rep?'aria-current="page"':""}>Sample report</a></div>${EMBED?"":`<a class="btn" href="#${pv.id}${rep?"-report":""}" aria-label="Previous tool: ${pv.n}">Back</a><a class="btn" href="#${nx.id}${rep?"-report":""}" aria-label="Next tool: ${nx.n}">Next</a>`}</div></div>${rep?`${window.claude?"":`<div class="row noprint" style="justify-content:center;margin-bottom:12px">${b("print","Print or save as PDF","sm")}</div>`}${a4(id)}`:t.g==="c"?custPage(id):operPage(id)}`}
function reportsPage(){return`<div class="thead"><div><h1>Sample reports</h1><p>One page from each tool. ${PK.foot}</p></div><a class="btn pri" href="#today">Today's report, from this demo</a></div><div class="tools">${TOOLS.map(t=>`<a class="tool" href="#${t.id}-report"><b>${RPT[t.id].n}</b><span>${val(RPT[t.id].lead)}</span></a>`).join("")}</div>`}
function page(){let[r,x]=route.split("-");if(PK.cust&&!["home","report","check"].includes(r))r="home";if(TOOL[r])return toolPage(r,x==="report");const h=({home,tools,story,map:mapPage,bot:botPage,chat:chatFull,guide:PK.real?guidePage:tools,report:()=>reportPage(false),check:()=>reportPage(true),card:cardPage,reports:reportsPage,today}[r]||home)();return SITEP.includes(r)&&r!=="chat"?h+demoBar():h}
function render(){
 const A=document.activeElement,act=A&&A.id,sel=act&&A.selectionStart,typed=act&&A.matches("input,select")?A.value:null,kb=$('[data-keep]'),keep=kb&&!$('.chat')?kb.scrollTop:null,same=last===route,xs=$(".xl"),x0=xs?xs.scrollLeft:0;
 const r0=route.split("-")[0];document.body.classList.toggle("sitep",SITEP.includes(r0)||!(TOOL[r0]||["tools","story","card","reports","today","guide"].includes(r0)));document.body.classList.toggle("fullchat",r0==="chat");
 $("#app").innerHTML=page();
 $$("nav a").forEach(a=>{a.getAttribute("href")==="#"+(TOOL[route.split("-")[0]]||["story","reports","today"].includes(route.split("-")[0])?"tools":route.split("-")[0]==="check"&&!PK.cust?"report":route.split("-")[0])?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")});
 $$(".chat").forEach(c=>c.scrollTop=c.scrollHeight);
 if(!same){const n=$("nav"),c=$("nav a[aria-current=page]");if(n&&c&&n.scrollWidth>n.clientWidth)n.scrollLeft=c.offsetLeft-n.offsetLeft-20}
 if(same){if(keep!=null&&$('[data-keep]'))$('[data-keep]').scrollTop=keep;if($(".xl"))$(".xl").scrollLeft=x0;if(act){const e=document.getElementById(act);if(e){e.focus({preventScroll:true});if(typed!=null&&ui.remote&&e.matches("input"))e.value=typed;try{e.setSelectionRange(sel,sel)}catch(_){}}}}
 ui.seen={c6:S.chat.c6?S.chat.c6.m.length:0,c7:S.chat.c7?S.chat.c7.m.length:0,c8:0};last=route;const r=route.split("-")[0];document.title=(TOOL[r]?TOOL[r].n+" · ":"")+"Sample Power outage demo"}
function go(h){const t=$(".toast");if(t)t.remove();route=(h||"home").replace(/^#/,"")||"home";if(route!=="story"&&ui.auto)autoplay(false);render();const at=/^guide-(\d)$/.exec(route);if(at&&$("#g"+at[1])){$("#g"+at[1]).scrollIntoView();window.scrollBy(0,-48)}else window.scrollTo(0,0)}
function toast(t){let e=$(".toast");if(e)e.remove();e=document.createElement("div");e.className="toast";e.setAttribute("role","status");e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),3600)}
const opened=f=>{const e=openEv(f,{relay:ui.nr&&route==="o4"?ui.nr:RELAY[0]});ui.sel=e.id;ui.nf="";return e};
const nfv=()=>{const s=$("#nf");return(s&&s.value)||ui.nf||"CDR"};
const callN=n=>S.calls.find(c=>c.n===+n);
const ACT={
 run(){const n=nextRun();if(n){n.f();ui.d={};save()}},adv:m=>adv(+m),undo,reset:x=>{autoplay(false);reset(x);if(x)render()},scen(x){reset(x);jump("o9")},
 link:()=>net.claude(),fake,submit:c=>submit(c),dang:c=>submit(c,true),snext:sNext,auto:()=>autoplay(!ui.auto),print:()=>window.print(),
 csv:k=>saveFile(k==="ev"?"Sample Power demo outages.csv":"Sample Power demo customer reports.csv",k==="ev"?evCsv():callCsv()),
 say:(ch,k,el)=>{ui["in-"+ch]="";talk(ch,el.dataset.t,k)},relay:()=>{relay("c6");save()},lang:()=>{S.lang=S.lang==="pg"?"en":"pg";save()},
 set:(ch,k,el,v)=>{(ui[ch]=ui[ch]||{})[k]=v;ui[ch].err="";render()},again:ch=>{ui[ch]={};render()},tab2:t=>{(ui.c2=ui.c2||{}).tab=t;render()},
 c5off(){ui.c5off=!ui.c5off;if(!ui.c5off&&ui.hold){const h=ui.hold;ui.hold=null;let l;h.forEach(x=>l=odk(x.kind,x.fdr,x.area,x.neigh));ui.c5={done:l};toast("The network is back. The report was sent.");return save()}render()},
 resend(n){const m=S.mail.find(x=>x.n===+n);if(m){m.ok=1;m.t=S.clock}save()},
 assign(){const r=S.wait.shift();if(r){const c=addCall("c5",r.kind,r);c.t=r.t;c.ack=r.ack;c.done=c.done==null?r.done:c.done;c.note=r.ref;toast(r.ref+" is now "+c.id)}save()},
 ring(){const i=(ui.desk||{i:-1}).i+1;ui.desk={i};render()},ringown(){ui.desk={i:Math.max(0,(ui.desk||{i:0}).i),own:1};render()},
 desk:(k,v)=>{const d=ui.desk;d[k]=v;if(k==="d")d.k=d.c=d.n=d.r=d.a="";if(k==="k")d.c=d.n=d.r=d.a="";if(k==="c")d.n=d.a="";render()},
 deskSave(){const d=ui.desk,k=d.d==="Yes"?"danger":d.r?"request":d.c==="No"?"nocredit":"nopower";d.saved=1;const f=ARF[d.a]||"";const c=addCall("c1",k,{fdr:f,area:d.a,neigh:d.n,note:d.r});const e=S.ev.find(e=>e.fdr===f&&!e.area&&e.on!=null);if(k==="nopower"&&e&&!evOf(c)&&c.t>=e.on)c.kind="still";save()},
 ringb:(n,a)=>{const c=callN(n);if(!c)return;c.done=S.clock;if(a==="n")addCall("c1","still",{fdr:c.fdr,area:c.area,note:"After "+c.id});save()},
 reqd(n){const c=callN(n);if(c)c.done=S.clock;save()},ack(x){const c=dangers().find(c=>dKey(c)===x);if(c)c.ack=S.clock;save()},dclose(x){const c=dangers().find(c=>dKey(c)===x);if(c)c.done=S.clock;save()},
 safe(f){const e=openEv(f,{kind:"Safety switch-off",relay:RELAY[4],hc:"C02"});ui.sel=e.id;save()},
 local(f,a){const g=groups().find(x=>x.area===a),t=g?Math.min(...g.l.map(c=>c.t)):S.clock;const e=openEv(f,{kind:"DT or service",area:a,relay:RELAY[3],off:Math.min(t,S.clock),kw:120,cust:85,hl:(DTA[a]||{id:f+"-T07"}).id,hc:"C07"});ui.sel=e.id;ui.o6="one";ui.o7="one";ui.o9="rec";save()},
 sel(id){ui.sel=id;ui.o8new=0;render()},one(id){ui.sel=id;ui.o6="one";render()},one7(id){ui.sel=id;ui.o7="one";render()},
 open(){opened(nfv());save()},open8(){ui.o8new=0;S.off=true;opened(nfv());save()},o8new(){ui.o8new=1;ui.o8="form";render()},
 tap(f){if(ui.multi)return togg(f);if(!fOff(f))opened(f);else ui.sel=fOff(f).id;ui.o6="one";save()},tap7(f){opened(f);ui.o7="one";save()},
 tap9(f){if(ui.multi)return togg(f);const e=fOff(f)||openNow().find(x=>x.fdr===f);if(e)ui.sel=e.id;else opened(f);ui.o9="rec";save()},
 bus(){ui.multi=[];if(route==="o2"||route==="o3"){toast("Main station trip: six feeders recorded together.");["IRK","PLM","ACA","OLV","CDR","MYR"].forEach((f,i)=>{if(!fOff(f))sysEv(f,i)});ui.multi=null;return save()}render()},busno(){ui.multi=null;render()},
 busok(){const m=ui.multi||[];if(m.length<2)return toast("Choose at least two feeders.");m.forEach(sysEv);ui.multi=null;ui.sel="";ui.o6="grid";save()},
 rec(id,k){const e=EV(id),d=dr(e,k==="on"&&e.sent==null&&e.kind!=="System"?"sent":k==="sent"&&e.kind==="System"?"on":k);let t=d.t==null?null:tFor(e,d.t);if(d.t!=null&&t==null)return toast("Type the time as 10:20.");
  if(k==="found"){const l=(d.loc==null?e.hl:d.loc).trim().toUpperCase(),c=d.cause==null?e.hc:d.cause;if(!c||(!l&&c!=="C11"))return toast("Write the place and choose a cause.");d.loc=l;d.cause=c}
  if(route==="o8"&&!S.off)S.off=true;if(rec(e,k,{t,loc:d.loc,cause:d.cause})){ui.d={};save()}},
 cell(id,k){const e=EV(id);if(setCell(e,k,sugCell(e,k)))save()},relay1(x){const e=cur();if(e&&e.relay!==x){editEv(e,"relay",x);save()}},
 fix(id,k){ui.fix={id,k};render()},fixno(){ui.fix=null;render()},fixok(){const x=ui.fix,t=tFor(EV(x.id),$("#fx-t").value),w=$("#fx-y").value.trim();if(!w)return toast("Say why, so the change can be trusted.");if(t==null)return toast("Type the time as 10:20.");if(editEv(EV(x.id),x.k,t,w)){ui.fix=null;save()}},
 other(){const e=S.ev[0],v=e.off-1;if(e.pfix)return toast("Protection has already corrected this one.");e.pfix=1;const o=m2t(e.off);e.off=v;e.log.push({t:S.clock,w:"Protection",x:`Power off: ${o} changed to ${m2t(v)}`,y:"Matched to the relay record"});ui.xl="ver";save();toast("Protection changed a time while you were looking at the sheet.")},
 xl:t=>{ui.xl=t;render()},o5:t=>{ui.o5=t;render()},o6:t=>{ui.o6=t;render()},o7:t=>{ui.o7=t;render()},o8:t=>{ui.o8=t;render()},o9:t=>{ui.o9=t;render()},
 off(){if(S.off)sendQ();else{S.off=true;save()}},sendQ(){ui.o8="form";sendQ();toast("Sent. Customers can see it now.")},toast,
 q:a=>{ui.q=a;ui["in-q"]=a;ui.qs=null;render()},rq:a=>{ui.c2={area:a};jump("report")},
 mt:id=>{ui.mt=id;ui.mf="";ui.ms=null;render()},mf:f=>{ui.mf=f===ui.mf?"":f;ui.mt="";ui.ms=null;render()},mfoff:f=>{if(!fOff(f))opened(f);save()},go9:id=>{ui.sel=id;ui.o9="rec";jump("o9")},
 dtoff(id){const d=DTN[id];if(!d||dtOff(d))return;const e=openEv(d.fdr,{kind:"DT or service",area:d.name,relay:RELAY[3],kw:Math.round(d.kva*.4),cust:85,hl:id,hc:"C07"});ui.sel=e.id;save()},
 bm:x=>{ui.bm=x;render()},bt:x=>{ui.bt=x;render()},say0:(a,k,el)=>talk0(el.dataset.t),dmore(){ui.dm=!ui.dm;render()}};
/* change page from a button, and keep the address in step */
function jump(r){if(!EMBED)try{history.pushState(null,"","#"+r)}catch(e){}go(r)}
const togg=f=>{if(fOff(f))return toast("Already off.");const m=ui.multi;ui.multi=m.includes(f)?m.filter(x=>x!==f):m.concat(f);render()};
function sysEv(f,i){const e=openEv(f,{kind:"System",relay:RELAY[2],par:"SYS-"+D8+"-01"});e.hon=e.off+28+i*7}
/* clicks: data-a="action:one:two"; the last part may hold spaces */
document.addEventListener("click",e=>{const el=e.target.closest("[data-a]");if(!el||el.disabled)return;const p=el.dataset.a.split(":"),a=p[0];if(!ACT[a])return;e.preventDefault();
 if(a==="set")ACT.set(p[1],p[2],el,p[3]);else if(a==="say")ACT.say(p[1],p[2],el);else if(a==="desk")ACT.desk(p[1],p.slice(2).join(":"));else if(a==="relay1")ACT.relay1(p.slice(1).join(":"));else ACT[a](p[1],p.slice(2).join(":"),el)});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches('td[data-a],g[data-a]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent("click",{bubbles:true}))}
 else if(e.key==="Enter"&&e.target.dataset&&e.target.dataset.p){e.target.blur()}
 else if(EMBED){const k={ArrowRight:1,PageDown:1,ArrowLeft:-1,PageUp:-1}[e.key];if(k&&!/INPUT|SELECT/.test(e.target.tagName))parent.postMessage({oms:"deck",nav:k},"*")}});
document.addEventListener("input",e=>{const t=e.target;if(t.id&&t.id.startsWith("in-"))ui[t.id]=t.value;if(t.dataset.d){const[id,k,f]=t.dataset.d.split(":");dr(EV(id),k)[f]=t.value}});
document.addEventListener("change",e=>{const t=e.target,c=t.dataset.c;if(t.dataset.s){(ui[t.dataset.s]=ui[t.dataset.s]||{}).area=t.value;ui[t.dataset.s].err="";return render()}
 if(c==="scen"){reset(t.value);return}if(c==="nf"||c==="nr"){ui[c]=t.value;return}if(c==="deska"){ui.desk.a=t.value;return render()}
 if(t.dataset.p){const[id,k]=t.dataset.p.split(":"),ev=EV(id);if(ev&&setCell(ev,k,t.value))save();else render()}});
document.addEventListener("focusin",e=>{const f=e.target.closest&&e.target.closest("[data-fx]");if(f&&$("#fx"))$("#fx").textContent=f.dataset.fx});
document.addEventListener("mousedown",e=>{const f=e.target.closest("[data-fx]");if(f&&$("#fx"))$("#fx").textContent=f.dataset.fx});
document.addEventListener("submit",e=>{const ch=e.target.dataset.f;if(!ch)return;e.preventDefault();const v=ui["in-"+ch]||"";if(ch==="chk"){ui.c2.q=v;return render()}
 if(ch==="q"){const t=(v||ui.q||"").trim();if(!t)return;const f=fits(t,AR,x=>x[0]).map(x=>x[0]);ui.qs=f.length>1?f:null;ui.q=f.length===1?f[0]:t;ui["in-q"]=ui.q;return render()}
 if(ch==="mt"){const l=v.trim();if(!l)return;const i=DTS.find(d=>d.id.toLowerCase()===l.toLowerCase()),f=i?[i]:fits(l,DTS,d=>d.name);if(!f.length)return toast(`No transformer called “${l}”.`);if(f.length>1){ui.ms=f.map(d=>d.id);ui.mt=ui.mf="";return render()}ui["in-mt"]=f[0].name;return ACT.mt(f[0].id)}
 if(ch==="buy8"){const m=(ui["in-m8"]==null?"04111110001":ui["in-m8"]).replace(/\D/g,""),a=(ui["in-a8"]==null?"5000":ui["in-a8"]).replace(/\D/g,"");if(m.length!==11)return toast("A meter number has 11 digits. In this demo use 04111110001.");if(a.length<3||a.length>6)return toast("Type an amount from 100 to 999999.");return talk("c8",`SP ${m}*${a}`)}
 if(ch==="c0"){ui["in-c0"]="";return talk0(v)}ui["in-"+ch]="";talk(ch,v)});
window.addEventListener("hashchange",()=>go(location.hash));
window.addEventListener("message",e=>{const d=e.data;if(!d||d.oms!=="demo")return;if(d.reset)reset(d.scen||"one");if(d.go)go(d.go)});
window.addEventListener("storage",e=>{if(e.key===KEY&&e.newValue)try{take(JSON.parse(e.newValue))}catch(_){}});
go(location.hash);net.start();
if("serviceWorker"in navigator&&!window.claude&&!EMBED&&/^http/.test(location.protocol)&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register("sw.js").catch(()=>{});
