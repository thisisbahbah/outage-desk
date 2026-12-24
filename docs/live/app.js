/* Pages, presses and the clock. */
let route="home",lastRoute="",tick=0;
const typing=()=>{const a=document.activeElement;return!!(a&&a.closest&&a.closest("#app")&&a.matches("input,select,textarea"))};
function toast(t){const o=$(".toast");if(o)o.remove();const e=document.createElement("div");e.className="toast";e.setAttribute("role","status");e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),4200)}
function jump(r){if(location.hash!=="#"+r)history.pushState(null,"","#"+r);go()}
function go(){route=(location.hash.slice(1)||"home");try{route=decodeURIComponent(route)}catch(e){}const j=/^join-([a-z0-9]{16})$/.exec(route);if(j&&CFG.relay!==false){route="home";history.replaceState(null,"","#home");link.start(j[1]);toast("Linking this phone…")}
 if(route!==lastRoute){ui.fx=ui.xerr=null;ui["x-w"]="";ui["s-l"]=ui["s-c"]=""}ui.err="";render();if(route!==lastRoute){scrollTo(0,0);lastRoute=route}if(route==="check"){ui.look=null;lookAll()}}
function page(){const i=route.indexOf("-"),r=i<0?route:route.slice(0,i),x=i<0?"":route.slice(i+1);const c=r==="desk"||r==="reports"?cut():"";return(c?`<div class="wrap noprint" style="padding-bottom:0">${c}</div>`:"")+({home,report,check,chat:chatPage,desk:()=>desk(x),reports:()=>reports(x),setup}[r]||home)()}
/* draws the page again, and keeps what someone is typing and where they are */
/* a page drawn again under someone's finger would lose the press, so drawing waits until the finger is up */
let press=0,held=false;const free=()=>{press=0;if(held){held=false;render()}};
document.addEventListener("pointerdown",()=>{press=now()},true);document.addEventListener("click",()=>{press=0},true);document.addEventListener("pointerup",()=>setTimeout(free,80),true);document.addEventListener("pointercancel",free,true);
function render(){if(press&&now()-press<1500){held=true;return}const a=document.activeElement,id=a&&a.id,keepV=id&&a.matches("input:not([type=file]),select")?a.value:null,s=id&&a.selectionStart,vals={};
 $$('#app input[id^="s-"],#app select[id^="s-"],#app [id^="n-"],#app [id^="x-v"]').forEach(e=>vals[e.id]=e.value);const same=ui.drawn===route+(ui.fx||"")+(curKey());
 $("#app").innerHTML=page();if(same)for(const k in vals){const e=document.getElementById(k);if(e)e.value=vals[k]}ui.drawn=route+(ui.fx||"")+curKey();
 const r=route.split("-")[0];$$("nav a").forEach(n=>{n.getAttribute("href")==="#"+(ROUTES_C.includes(r)||r==="chat"?"home":r)?n.setAttribute("aria-current","page"):n.removeAttribute("aria-current")});
 if(id){const e=document.getElementById(id);if(e){e.focus({preventScroll:true});if(keepV!=null&&e.type!=="file"&&same)e.value=keepV;try{e.setSelectionRange(s,s)}catch(_){}}}
 const m=$("#msgs");if(m)m.scrollTop=m.scrollHeight;const dn=D.dangers(S).filter(q=>q.seen==null).length;document.title=(dn?`(${dn}) DANGER · `:"")+CFG.co+" outage desk";const l=$('nav a[href="#desk"]');l.classList.toggle("hot",dn>0)}
const curKey=()=>{const o=route.startsWith("desk-o_")&&curO();return o?o.id+D.nextStep(o):""};
/* a danger report makes a sound at the control room */
let ac=null;document.addEventListener("pointerdown",()=>{if(!ac)try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}else if(ac.state==="suspended")ac.resume()},{passive:true});
function ring(){if(!ac)return;[0,.28,.56].forEach(t=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=t===.28?660:880;g.gain.setValueAtTime(.0001,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(.25,ac.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+t+.24);o.connect(g).connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.26)})}
onChange=list=>{const hot=e=>{const r=S.byR[e.n];return r&&r.kind==="danger"&&r.done==null&&r.seen==null},d=list.find(e=>e.k==="rep"&&hot(e)),m=!d&&list.find(e=>e.k==="add"&&e.by==="Customer"&&hot(e));if((d||m)&&/^(desk|reports|setup)/.test(route)){ring();toast(d?`DANGER report: ${d.place||"place not given yet"}`:`Danger report ${no6(m.n)} has new details: check it`)}
 if(list.some(e=>e.k==="step"&&e.s==="told"))afterTold();if(cust()===local)news=D.notices(S,now(),pg());if(!(route==="chat"&&typing())||list.length)render()};
/* a customer who says power is back closes the report; “told” also closes those tied to the outage */
const ACT={
 bell(){ring();toast("The bell is on. That was its sound.");setTimeout(()=>{if(!typing())render()},300)},
 lang(){me.pg=!me.pg;if(me.chat)me.chat.s.pg=me.pg?1:0;saveMe();news=[];render();fetchNews();ui.look=null;lookAll()},
 q(p){ui.q=p;ui["in-q"]=p;ui.qs=null;render()},rq(p){ui.r={kind:"nopower",place:p};ui["in-place"]=p;ui.done=null;jump("report")},rdanger(){ui.r={kind:"danger"};ui.done=null;ui["in-place"]=null;jump("report")},
 async mine(p){try{await srv.ready;const j=await cust().report({kind:"nopower",place:p,f:D.PF[p]||"",neigh:"Not sure",note:""});remember(j.n);ui.done={n:j.n,kind:"nopower"};jump("report")}catch(e){toast("It was not sent. Check your network.")}},
 set(k,v){(ui.r=ui.r||{})[k]=v;ui.err="";render()},place(p){ui.r.place=p;ui["in-place"]=p;ui.which=null;ui.err="";const i=$("#in-place");if(i)i.value=p;render()},again(){ui.done=null;ui.r=null;render()},ck(k,t){talk(t,k)},cnew(){me.chat=null;ui.cb=0;saveMe();render()},
 seen(n){add("seen",{n:+n,c:S.byR[n].more||0});toast("Marked as checked.")},close(n){add("done",{n:+n,c:S.byR[n].more||0,how:"Closed by the control room"});toast("Closed.")},safe(f){startNew(f,"","safety")},new(f,...a){startNew(f,a.join(":"))},
 newsys(){ui.err="";ui.n={sys:1,l:[],t:now()};jump("desk-new")},tog(f){const l=ui.n.l;ui.n.l=l.includes(f)?l.filter(x=>x!==f):l.concat(f);render()},quick,fix(k){ui.fx=k;ui.xerr="";render();const c=$('[data-f="fix"]');if(c)c.scrollIntoView({block:"center"})},fixno(){ui.fx=null;render()},
 miss(){ui.miss=!ui.miss;render()},more(){ui.more=(ui.more||40)+40;render()},cset(k,v){ui.c[k]=v;ui.cno=0;ui.err="";render()},
 rp(i){RP.id=i;RP.v="";history.replaceState(null,"","#reports-"+i);route="reports-"+i;lastRoute=route;render()},pdf:()=>get("pdf"),xls:()=>get("xls"),csv:()=>get("csv"),share,print:()=>window.print(),
 sample(){if(!unclear())return;merge(sample(now()).filter(e=>!IDS.has(e.id)));toast(`The sample month is in: ${S.out.length} outages and ${S.rep.length} customer reports.`)},
 unsample(){EV=EV.filter(e=>!e.id.startsWith("smp-"));IDS=new Set(EV.map(e=>e.id));keep();news=D.notices(S,now(),pg());render();toast("The sample is out.")},
 wipe(){if(!ask("Clear every outage and report from this desk"+(link.mode?" and from the linked devices":"")+"? This cannot be undone."))return;if(link.mode)add("wipe",{t:Math.min(now(),Math.max(...EV.map(e=>e.t))+1)});else{EV=[];IDS=new Set();keep()}me.mine=[];me.chat=null;ui.cb=0;saveMe();news=[];render();toast("The record is empty.")},
 link:()=>link.start(""),unlink:()=>link.stop(),copy(){navigator.clipboard.writeText(link.address()).then(()=>toast("Copied."),()=>toast("Press and hold the link to copy it."))},sendlink(){navigator.share({title:"Outage desk",url:link.address()}).catch(()=>{})},
 tgstop:()=>tg.stop(),tgforget:()=>tg.stop(true),srvoff(){link.stop();me.key="";saveMe();EV=EV.filter(e=>e.id.startsWith("smp-"));IDS=new Set(EV.map(e=>e.id));keep();render()},
 backup(){save(new File([JSON.stringify({desk:1,co:CFG.co,events:EV})],`${CFG.co} outage desk backup ${D.ymd(now())}.json`,{type:"application/json"}));toast("Backup saved.")}};
const FORM={
 q(){const t=(ui["in-q"]||"").trim();if(!t)return;const f=D.fits(t).map(x=>x[0]);ui.qs=f.length>1?f:null;ui.q=f.length===1?f[0]:t;if(f.length===1)ui["in-q"]=f[0];render()},report:sendReport,
 async chk(){const m=(ui["in-chk"]||"").replace(/\D/g,"");if(m.length!==6){ui.found=L("The number has six digits.","The number get six digits.");return render()}try{const x=await cust().look(+m,pg());ui.found=x?`${no6(m)}: ${x.t}`:L("We cannot find that number. Check it and try again.","We no see that number. Check am, try again.")}catch(e){ui.found=L("No network. Try again soon.","No network. Try again soon.")}render()},
 chat(){const t=(ui["in-chat"]||"").trim();if(!t||ui.wait)return;ui["in-chat"]="";const i=$("#in-chat");if(i)i.value="";talk(t)},
 who(){const v=D.S(D.hide(ui["in-who"]||""),40);if(v.length<2){ui.err="Write a desk or a role.";return render()}me.name=v;ui.err="";saveMe();toast("Saved.");render()},
 note(){const v=D.S(ui["in-note2"]||"",250);if(!v)return;ui["in-note2"]="";const i=$("#in-note2");if(i)i.value="";add("note",{x:v});toast("Note saved for the next shift.")},
 new:saveNew,late(){const f=$("#late-f").value;if(!f)return toast("Choose the feeder first.");startNew(f,"","feeder")},dfdr(n){const v=$("#df-"+n).value;if(!v)return toast("Choose a feeder.");add("add",{n:+n,f:v});toast("Saved. Power back on that feeder now waits for this report.")},step,fix,call:saveCall,next(){const t=$("#in-nx").value,at=D.typed(t,now()+D.DAY);if(at==null||at<now()||at>now()+D.DAY)return toast("Choose a time later than now.");add("next",{o:curO().id,at});toast("Customers now see that time.")},
 tg(){tg.start($("#in-tg").value)},async srv(){ui.serr="Opening…";render();ui.serr=await link.server($("#in-srv").value.trim());if(!ui.serr)ui["in-srv"]="";render()}};
document.addEventListener("click",e=>{const el=e.target.closest("[data-a]");if(!el||el.disabled)return;const[a,...p]=el.dataset.a.split(":");if(ACT[a]){e.preventDefault();ACT[a](...p)}});
document.addEventListener("submit",e=>{const[f,x]=(e.target.dataset.f||"").split(":");if(!f)return;e.preventDefault();if(FORM[f])FORM[f](x)});
document.addEventListener("input",e=>{const t=e.target;if(/^(in-|s-l|x-w)/.test(t.id||"")){ui[t.id]=t.value;if(t.id==="in-find")render()}});
document.addEventListener("change",e=>{const t=e.target;if(t.id==="rp-v"){RP.v=t.value;render()}else if(t.id==="rp-k"){RP.ck=t.value;RP.v="";render()}else if(t.id==="rp-o"){RP.o=t.value;render()}else if(t.id==="s-c")ui["s-c"]=t.value;else if(t.id==="in-place"&&ui.r){ui.r.place=t.value;const k=$("#known");if(k)k.innerHTML=knownBox()}
 else if(t.id==="f-back"&&t.files[0])t.files[0].text().then(x=>{const l=JSON.parse(x).events;if(!Array.isArray(l))throw 0;if(!unclear())return;const n=merge(l.filter(e=>e&&e.k!=="wipe"));link.send(n);toast(n.length?`Restored. The desk now holds ${S.out.length} outages and ${S.rep.length} customer reports.`:"Everything in that backup is already here.");render()}).catch(()=>toast("That file is not a backup from this desk."))});
window.addEventListener("popstate",go);window.addEventListener("hashchange",go);
window.addEventListener("online",()=>link.flush());
/* the page moves with the clock: minutes off, warnings and the next update */
setInterval(()=>{tick++;if(cust()===local){const n=D.notices(S,now(),pg());if(JSON.stringify(n)!==JSON.stringify(news)){news=n;if(ROUTES_C.includes(route)&&!typing())render()}}else if(tick%4===0&&!document.hidden)fetchNews();
 if(tick%12===0){if(/^desk($|-o_)/.test(route)&&!typing())render();lookAll()}if(tick%2===0)chatNews()},5000);
/* is there a server? No answer is not the same as no server: until it answers, a report must fail aloud, and not stay on this phone */
async function find(){let j=null,no=false;try{const r=await api("health");if(r.status===429||r.status>=500)no=true;else j=r.ok&&(r.headers.get("content-type")||"").includes("json")?await r.json():{}}catch(e){no=true}
 if(j){me.srv=j.desk===1?1:0;saveMe()}srv.on=j?j.desk===1:me.srv!==0;if(srv.on&&!no&&me.key&&link.mode!=="server")await link.server(me.key);
 if(no||(srv.on&&me.key&&link.mode!=="server"))setTimeout(find,5000);if(srv.on){news=[];fetchNews()}if(!typing())render()}
async function begin(){$("#co").textContent=CFG.co;if(CFG.logo){$(".brand").innerHTML=`<img src="${CFG.logo}" alt="${esc(CFG.co)}" style="height:40px;width:auto">`}$("#banner").innerHTML=CFG.banner;
 $("#foot").innerHTML=`<span>${esc(CFG.note)}</span><span>${CFG.site===false?"":`<a href="../">The demo site</a> · <a href="../tools/">Every tool to download</a>`}${CFG.repo?` · <a href="${CFG.repo}" target="_blank" rel="noopener">Code on GitHub</a>`:""}</span>`;
 news=D.notices(S,now(),pg());go();
 if(!window.claude&&!/github\.io$/.test(location.hostname)&&/^http/.test(location.protocol))await(srv.ready=find());
 if(CFG.relay!==false&&me.link&&!link.mode)link.start(me.link.code);if(CFG.relay!==false&&me.tg&&me.tg.run)tg.start();
 if("serviceWorker"in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{})}
begin();
