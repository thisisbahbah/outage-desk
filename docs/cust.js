/* Customer channels C1 to C7: how a customer reaches Sample Power */
const TOOLS=[
{id:"c1",n:"Phone desk",g:"c",say:"The person who answers Sample Power's phone follows a short script, writes one line, and rings people back when power returns.",on:"The Sample Power phone line"},
{id:"c2",n:"Form on Sample Power's website",g:"c",say:"A customer reports on samplepower.example, gets a number at once, and can check it later.",on:"samplepower.example"},
{id:"c3",n:"Google Form",g:"c",say:"The same questions in a free Google Form, opened from samplepower.example.",on:"samplepower.example and a Google account"},
{id:"c4",n:"Microsoft Form",g:"c",say:"The same questions in Microsoft Forms, with an alert to the control room's Teams.",on:"samplepower.example and Microsoft 365"},
{id:"c5",n:"ODK web form",g:"c",say:"The same questions in ODK, a free form tool Sample Power would run itself. It keeps the report when the network drops.",on:"samplepower.example and a Sample Power server"},
{id:"c6",n:"VendorBot WhatsApp",g:"c",say:"The WhatsApp chat that sells Sample Power units could also take fault reports.",on:"The VendorBot chat customers use to buy units"},
{id:"c7",n:"Sample Power's own WhatsApp",g:"c",say:"Sample Power runs its own WhatsApp number, tells people when power is back, and asks if theirs is.",on:"A new WhatsApp business number"},
{id:"o1",n:"Paper fault card",g:"o",say:"One printed card per outage, filled in as it happens.",on:"The control room desk"},
{id:"o2",n:"Excel workbook",g:"o",say:"One Excel file works out the minutes, the energy lost and the weekly report.",on:"The control room computer"},
{id:"o3",n:"Excel online",g:"o",say:"The same workbook, open to several people at once, with every change kept.",on:"Microsoft 365"},
{id:"o4",n:"Three linked forms",g:"o",say:"Three short forms: open, found, closed. Each one carries the outage number to the next.",on:"Google or Microsoft forms"},
{id:"o5",n:"SharePoint list",g:"o",say:"A shared list that shows which outages are open and warns when one is overdue.",on:"Microsoft 365"},
{id:"o6",n:"Power Apps tablet",g:"o",say:"Big feeder buttons on a control room tablet. Keeps working when the network drops.",on:"Microsoft 365 and a tablet"},
{id:"o7",n:"AppSheet phone app",g:"o",say:"A simple phone app for the supervisor and the control room, built from a sheet.",on:"A Google account"},
{id:"o8",n:"ODK Collect",g:"o",say:"A phone form that saves with no network and sends later.",on:"An Android phone and a Sample Power server"},
{id:"o9",n:"Sample Power outage app",g:"o",say:"Sample Power's own screen: every feeder, every open outage, customer reports and the report in one place.",on:"A control room computer"}];
const TOOL=Object.fromEntries(TOOLS.map(t=>[t.id,t]));
const b=(a,l,c="",x="")=>`<button class="btn ${c}" data-a="${a}" ${x}>${l}</button>`;
const seg=(a,cur,v)=>`<div class="opt">${v.map(([k,l])=>`<button type="button" aria-pressed="${cur===k}" data-a="${a}:${k}">${l}</button>`).join("")}</div>`;
/* ---------- the demo controls, on every tool ---------- */
const VERB={sent:"send the crew",found:"crew finds the fault",clear:"crew says the line is clear",on:"power back",told:"tell customers"};
function nextRun(){
 const evName=["home","report","check"].includes(route)?pubName:window.evN;
 const d=dangers().find(c=>!c.ack);if(d)return{l:`Control room sees danger ${dNo(d)}`,f(){d.ack=S.clock}};
 const l=openNow().sort((a,b)=>(a.on!=null)-(b.on!=null)||a.off-b.off);
 for(const e of l){let k=nextK(e);if(e.kind==="System"&&e.on==null&&!crewFirst(e))k="on";const nd=k==="on"&&newDanger(e);if(nd)return{l:`${m2t(S.clock)} · Danger ${dNo(nd)}: checked on site, safe`,f(){nd.done=S.clock}};const t=e.kind==="System"&&k==="on"?Math.max(S.clock,e.hon||e.off+30):k==="told"?Math.max(S.clock,e.on+5):sugT(e,k);return{l:`${m2t(t)} · ${evName(e)}: ${VERB[k]}`,f(){rec(e,k,{t})}}}
 const g=groups()[0];if(g)return{l:`${m2t(S.clock)} · Record a local fault at ${g.area}`,f(){ACT.local(g.fdr,g.area)}};
 const w=dangers().find(c=>c.id&&c.ack&&c.done==null&&c.fdr&&!fOff(c.fdr)&&!S.ev.some(e=>e.fdr===c.fdr&&e.off>=c.t));if(w)return{l:`${m2t(S.clock)} · Record: ${FN[w.fdr].name} switched off for safety`,f(){ACT.safe(w.fdr)}};
 if(S.off&&S.pend.length&&S.ev.length)return{l:`The network is back: send ${S.pend.length} records`,f(){S.snap=null;S.pend=[];S.off=false;autoTell()}};
 if(!S.ev.length){const t=S.scen==="one"||S.scen==="net"?Math.max(S.clock,612):S.clock;return{l:m2t(t)+" · Cedar feeder trips",f(){S.clock=t;openEv("CDR")}}}
 return null}
function runner(){const n=nextRun();return`<div class="box col"><div class="row" style="justify-content:space-between"><b>Demo clock ${m2t(S.clock)}</b><span class="row" style="gap:6px">${[5,15,60].map(m=>b("adv:"+m,`+${m} min`,"sm")).join("")}</span></div>
${n?b("run",esc(n.l),"pri w"):`<span class="sm">Everything is back on.</span>`}
<div class="f"><label for="scen" class="sm">Try another day</label><select id="scen" data-c="scen">${SCEN.map(x=>`<option value="${x.id}" ${S.scen===x.id?"selected":""}>${x.n}</option>`).join("")}</select></div>
<div class="row">${b("undo","Undo","sm")}${b("reset","Start again","sm")}</div></div>`}
const nrep=n=>n===1?"1 report":n+" reports";
const chip=(t,on)=>`<span class="chip ${on?"k":""}">${t}</span>`;
function callRow(c){return`<div class="rep"><div class="cr"><b>${c.id.slice(-3)} · ${CHN[c.ch]}</b><span class="chip ${c.kind==="danger"?"d":""}">${KIND[c.kind]}</span></div>${m2t(c.t)} · ${esc(where(c))}${c.done!=null&&c.kind!=="danger"?" · <b>closed "+m2t(c.done)+"</b>":""}</div>`}
/* danger first, then streets that need a look */
function dangerCard(c){const f=c.fdr,off=f&&fOff(f);return`<div class="dan"><b>Danger report ${c.id?c.id.slice(-3):c.ref}</b><br>${esc(c.area||"Location to follow")} · ${m2t(c.t)}
<div class="row" style="margin-top:8px">${c.ack?`<b class="sm">Seen at ${m2t(c.ack)}</b>`:b("ack:"+dKey(c),"I have seen it","dan sm")}${f&&!off?b("safe:"+f,`Record: ${FN[f].name} switched off`,"sm"):off?`<b class="sm">${FN[f].name} is off since ${m2t(off.off)}</b>`:""}${c.ack&&(!off||(off.clear!=null&&c.t>off.clear))?b("dclose:"+dKey(c),"Checked on site: safe","sm"):""}</div></div>`}
const liveDanger=()=>dangers().filter(c=>c.done==null).reverse().slice(0,3);
const groupCards=()=>groups().map(g=>`<div class="box note"><b>${g.l.some(c=>c.kind==="still")?`${g.area} is still off`:`${g.l.length} reports from ${g.area}`}</b><br><span class="sm">${FN[g.fdr].name} feeder is on. Likely a transformer or fuse near them.</span><div style="margin-top:8px">${b(`local:${g.fdr}:${g.area}`,"Record a local fault","sm")}</div></div>`).join("");
function eccSide(extra=""){const cs=S.calls.slice(-4).reverse(),op=openNow();return`<aside class="side"><h2>At the control room</h2>
${liveDanger().map(dangerCard).join("")}${groupCards()}
<div class="box">${op.length?op.map(e=>`<div class="rep"><div class="cr"><b>${evName(e)}</b>${chip(e.on!=null?"Power back":"OFF",e.on==null)}</div>Since ${m2t(e.off)} · ${nrep(linked(e).length)} joined</div>`).join(""):""}${cs.length?`<b style="display:block;padding-top:${op.length?10:0}px">Customer reports: ${S.calls.length}</b>${cs.map(callRow).join("")}`:`<p class="sm">${op.length?"No customer reports yet.":"All feeders are on and nobody has reported."} Send one from the screen beside this.</p>`}</div>${extra}${runner()}</aside>`}
function sitePrev(){return`<div class="site"><div class="sb"><img src="${LOGOSRC}" alt="Sample Power"><b class="sm">Outages now</b><b class="dm">DEMO</b></div><div class="sc">${notices().map(([t,d])=>`<div><b>${t}</b>${d?`<br>${d}`:""}</div>`).join("")}</div></div>`}
function custSide(extra=""){const late=openNow().filter(e=>e.on!=null);return`<aside class="side"><h2>What customers see</h2>${sitePrev()}
${S.off?`<div class="box note sm col"><span><b>No network. ${S.pend.length} record${S.pend.length===1?"":"s"} waiting.</b> Customers still see the old news.</span>${b("off","The network is back","sm")}</div>`:late.length?`<div class="box note sm"><b>This is out of date.</b> ${evName(late[0])} is back, and nobody has told customers.</div>`:""}
<div class="box col"><b>Customer reports: ${S.calls.length}</b>${S.calls.slice(-2).reverse().map(callRow).join("")}${b("fake","Send a customer report","w")}</div>${extra}${runner()}</aside>`}
function phone(head,body,foot="",cls=""){return`<div class="phone"><div class="scr">${head}<div class="bd ${cls}" data-keep="bd">${body}</div>${foot}</div></div>`}
const dangerBox=()=>`<div class="dan"><b>${L("Wire down, sparks, fire or someone shocked?","Wire don fall, e dey spark, fire, or current shock person?")}</b><br>${L("Keep away, and do not touch anyone in contact with the wire. This is a demo. If the danger is real, call 112 or your own power company now.","Comot from there. No touch anybody wey the wire dey touch. This na demo. If the danger dey real, call 112 or your own light company now.")}</div>`;
const langBtn=()=>`<button class="pill lang" data-a="lang" aria-label="Change language">${S.lang==="pg"?"English":"Pidgin"}</button>`;
/* ---------- chat skin ---------- */
function chatSkin(ch){const c=chat(ch),last=c.m[c.m.length-1],seen=(ui.seen||{})[ch]||0;
 const head=`<div class="hd"><div class="av">${ch==="c7"?`<img src="${LOGOSRC}" alt="">`:`<b style="font-size:16px">${"VendorBot"[0]}</b>`}</div><div><b>${ch==="c6"?"VendorBot · Sample Power":"Sample Power Faults"}</b><small>Demo chat · not live</small></div><b class="dm">DEMO</b></div>`;
 const body=c.m.map((m,i)=>`<div class="m ${m.me?"me":""} ${m.al?"al":""} ${seen&&i>=seen?"new":""}">${esc(m.t)}<span class="tm">${m.tm}</span></div>${m===last&&m.b?`<div class="qr">${m.b.map(([k,l])=>`<button data-a="say:${ch}:${k}" data-t="${esc(l)}">${esc(l)}</button>`).join("")}</div>`:""}`).join("");
 const sug=ch==="c6"?[["SP FAULT","Report a fault"],["SP 04111110001*5000","Buy units"]]:[["Hi","Say hi"]];if(c.st==="meter")sug.unshift(["04111110001","Send meter number"]);if(c.st==="where")sug.unshift(["Wire down by the gate, Palm Row","Send a location"]);
 const lc=S.calls.find(x=>x.n===c.last);if(lc&&c.st==="idle"){if(sug.length>1)sug.pop();sug.unshift([lc.id,"Check my report"])}sug.push([S.lang==="pg"?"English":"Pidgin",S.lang==="pg"?"English":"Pidgin"]);
 const foot=`<div class="row sug">${sug.map(([t,l])=>`<button class="btn sm" data-a="say:${ch}:" data-t="${esc(t)}">${l}</button>`).join("")}</div><form class="say" data-f="${ch}"><input id="in-${ch}" autocomplete="off" aria-label="Type a message" placeholder="Type a message" value="${esc(ui["in-"+ch]||"")}"><button>Send</button></form>`;
 return phone(head,body,foot,"chat")}
/* ---------- form skins C2 to C5 ---------- */
const LOGO=`<img src="${LOGOSRC}" alt="Sample Power" style="height:32px">`;
const FORM={c2:[REPORT,()=>`<div class="hd">${LOGO}<b>${L("Report a power fault","Report power fault")}</b>${langBtn()}<b class="dm" style="margin-left:0">DEMO</b></div>`],
c3:["samplepower.example/report  →  Google Form",()=>`<div class="hd" style="border-top:8px solid #111">${LOGO}<b>Sample Power fault report</b><b class="dm">DEMO</b></div>`],
c4:["samplepower.example/report  →  Microsoft Form",()=>`<div class="hd" style="background:#111;color:#fff"><b>Sample Power fault report</b><b class="dm">DEMO</b></div>`],
c5:["samplepower.example/report  →  ODK form",()=>`<div class="hd">${LOGO}<b>Fault report</b><button class="pill ${ui.c5off?"off":""}" data-a="c5off" style="margin-left:auto">${ui.c5off?"No network":"Online"}</button><b class="dm" style="margin-left:0">DEMO</b></div>`]};
/* the questions, without the phone around them, so the website page uses the same ones */
function formBody(ch){const f=ui[ch]=ui[ch]||{};
 const done=f.done&&(ch==="c5"?f.done:S.calls.find(c=>c.n===f.done));
 const yn=[["Yes",L("Yes","Yes")],["No",L("No","No")]],dl=`<p class="sm"><b>Demo only. Nothing was sent to Sample Power.</b></p>`,more=b("again:"+ch,L("Send another","Send another one"),"w");
 let body,tabs=ch==="c2"&&!["report","check"].includes(route)?`<div class="opt">${[["rep",L("Report","Report")],["chk",L("Check a report","Check report")]].map(([k,l])=>`<button aria-pressed="${(f.tab||"rep")===k}" data-a="tab2:${k}">${l}</button>`).join("")}</div>`:"";
 if(ch==="c2"&&f.tab==="chk"){const x=f.q&&S.calls.find(c=>c.n===+String(f.q).slice(-3));
  body=`${tabs}<form class="col" data-f="chk"><div class="f"><label for="in-chk">${L("Your report number","Your report number")}</label><input id="in-chk" inputmode="numeric" placeholder="700" value="${esc(ui["in-chk"]||"")}"></div><button class="btn pri w">${L("Check","Check am")}</button></form>${f.q?`<div class="box"><b>${x?x.id:esc(f.q)}</b><br>${esc(told(x))}</div>`:""}`}
 else if(done){const c=done;
  if(c.hold)body=`<h2>Saved on this phone</h2><p>There is no network. The report sends itself when the network returns.</p>${dangerBox()}${dl}`;
  else if(c.kind==="danger")body=`<div class="dan"><b>${L("This is a demo. If the danger is real, call 112 or your own power company now.","This na demo. If the danger dey real, call 112 or your own light company now.")}</b><br>${L("Keep everyone away. Do not touch the wire or the person.","Make everybody comot from there. No touch the wire or the person.")}</div><p>${ch==="c5"?`Your reference is <b>${c.ref}</b>.`:ch==="c2"?`${L("Your report number is","Your report number na")} <b>${c.id}</b>.`:"Sample Power has your report too."} ${esc(c.area)}.</p>${dl}${more}`;
  else if(ch==="c5")body=`<h2>Sent</h2><p>Your reference is <b>${c.ref}</b>.</p><p>Customer Service gives it a CALL number when they pick it up.</p>${dangerBox()}${dl}${more}`;
  else if(ch==="c2")body=`${tabs}<h2>${L("Thank you","Thank you")}</h2><p>${L("Your report number is","Your report number na")}</p><p style="font-size:23px;font-weight:700">${c.id}</p><div class="box">${esc(told(c))}</div><p class="sm">${L("Keep this number. Check it here any time, or quote it when you call","Keep this number. Check am here anytime, or talk am when you call")} ${PHONE}.</p>${dl}${more}`;
  else body=`<h2>Thank you</h2><p>Sample Power has your report.</p><p>For news, look at “Outages now” on samplepower.example.</p><p class="sm mut">This message is the same for everyone. A ${ch==="c3"?"Google":"Microsoft"} form cannot show a report number here.</p>${dl}${more}`}
 else{const e=ch==="c2"&&f.area&&pub().find(e=>isOff(e)&&e.fdr===ARF[f.area]&&(!e.area||e.area===f.area));
  body=`${tabs}${dangerBox()}${b("dang:"+ch,L("Report the danger here too","Report the danger here too"),"sm")}${f.err?`<p role="alert"><b>${f.err}</b></p>`:""}
<div class="f"><label for="ar-${ch}">${L("Where are you?","Which side you dey?")}</label><select id="ar-${ch}" data-s="${ch}"><option value="">${L("Choose your area","Choose your area")}</option>${AR.map(([x])=>`<option ${f.area===x?"selected":""}>${x}</option>`).join("")}</select></div>
${e?`<div class="box note"><b>${L("We already know.","We don already know.")}</b> ${noticeOf(e).join(". ")}<br><span class="sm">${L("You do not need to report it. Send one only if yours is different.","No need to report am. Send am only if your own different.")}</span></div>`:""}
<div><span class="lab">${L("Does your meter show credit?","Credit dey your meter?")}</span>${seg("set:"+ch+":credit",f.credit,yn)}</div>
<div><span class="lab">${L("Are your neighbours off too?","Your neighbours light no dey too?")}</span>${seg("set:"+ch+":neigh",f.neigh,yn.concat([["Not sure",L("Not sure","I no sure")]]))}</div>
${b("submit:"+ch,L("Send report","Send report"),"pri w")}<p class="xs">${L("We do not ask for your name or bank details.","We no go ask your name or bank details.")}</p>`}
 return body}
const formSkin=ch=>{const F=FORM[ch],body=formBody(ch);return phone(`<div class="url">${F[0]}</div>${F[1]()}`,body)};
function submit(ch,danger){const f=ui[ch]=ui[ch]||{};
 if(!danger&&(!f.area||!f.credit||(f.credit==="Yes"&&!f.neigh))){f.err=L("Please answer every question.","Abeg answer all the questions.");return render()}
 if(danger&&!f.area){f.err=L("Where is the danger? Choose the area below, then press the button again.","Where the danger dey? Choose the area below, then press the button again.");return render()}
 f.err="";const fdr=ARF[f.area]||"",kind=danger?"danger":f.credit==="No"?"nocredit":"nopower";
 if(ch==="c5"){if(ui.c5off){f.done={hold:1,kind,fdr,area:f.area,neigh:f.neigh||""};ui.hold=(ui.hold||[]).concat(f.done);return render()}f.done=odk(kind,fdr,f.area,f.neigh);return save()}
 const c=addCall(ch,kind,{fdr,area:f.area,neigh:f.neigh});f.done=c.n;
 if(ch==="c3")S.mail.push({ch,n:c.n,t:S.clock+2,ok:1});if(ch==="c4")S.mail.push({ch,n:c.n,t:S.clock,ok:S.mail.filter(m=>m.ch==="c4").length%3!==1});save()}
function odk(kind,fdr,area,neigh){S.refs++;S.clock+=1;const r={ref:"WEB-"+(48210+S.refs*37),kind,fdr,area,t:S.clock,neigh:neigh||"",ch:"c5",ack:null,done:null};S.wait.push(r);return r}
function formSide(ch){const cs=S.calls.filter(c=>c.ch===ch).slice(-4).reverse();
 if(ch==="c3"||ch==="c4"){const ml=S.mail.filter(m=>m.ch===ch).slice(-3).reverse();return eccSide(`<div class="box col"><b>${ch==="c3"?"The Google Sheet behind the form":"The Microsoft list behind the form"}</b>${cs.length?`<table class="t"><tr><th>No.</th><th>Time</th><th>Area</th><th>Type</th></tr>${cs.map(c=>`<tr><td>${c.n}</td><td>${m2t(c.t)}</td><td>${esc(c.area)}</td><td>${KIND[c.kind]}</td></tr>`).join("")}</table>
<b>${ch==="c3"?"Alert emails to the control room":"Alerts to the control room's Teams"}</b>${ml.map(m=>`<div class="rep row" style="justify-content:space-between"><span>Report ${m.n} · ${m.ok?`arrived ${m2t(m.t)}`:"<b>did not arrive</b>"}</span>${m.ok?"":b("resend:"+m.n,"Send again","sm")}</div>`).join("")}`:`<p class="sm">Each report becomes a row here, and ${ch==="c3"?"an email goes to the control room":"a message goes to the control room's Teams channel"}.</p>`}</div>`)}
 if(ch==="c5"){const w=S.wait;return eccSide(`<div class="box col"><b>Waiting for a CALL number: ${w.length}</b>${w.slice(0,3).map(r=>`<div class="rep"><b>${r.ref}</b> · ${KIND[r.kind]}<br>${m2t(r.t)} · ${esc(r.area)}</div>`).join("")}${w.length?b("assign","Customer Service gives it a number","w"):`<span class="sm">Each form waits here until Customer Service numbers it.</span>`}${(ui.hold||[]).length?`<span class="sm"><b>${ui.hold.length} saved on the customer's phone.</b> Press “No network” to bring it back.</span>`:""}</div>`)}
 return eccSide()}
/* ---------- C1 phone desk ---------- */
const CALLERS=[
 {w:"“Good morning. We have no light at Cedar Court. The whole street is off.”",a:"Cedar Court"},
 {w:"“Please, a wire has fallen by the gate at Palm Row. It is sparking.”",a:"Palm Row"},
 {w:"“My light has gone. The meter is showing zero.”",a:"Olive Way"},
 {w:"“No light in my flat at Cedar Rise. I recharged yesterday.”",a:"Cedar Rise"},
 {w:"“Abeg, light no dey for Olive Way since. Our transformer make one kind sound.”",a:"Olive Way"},
 {w:"“I need a new connection for my shop at Iroko Place.”",a:"Iroko Place"},
 {w:"“Olive Way again. Only our side is off. Across the road has light.”",a:"Olive Way"},
 {w:"“You said Cedar is back. We are still off at Cedar Rise.”",a:"Cedar Rise"}];
function desk(){const d=ui.desk=ui.desk||{i:-1},C=d.i>=0?(d.own?{w:"Type or choose what your own caller says.",a:""}:CALLERS[d.i%8]):null,A=(k,v)=>`<div style="max-width:430px">${seg("desk:"+k,d[k],v.map(x=>[x,x]))}</div>`;
 const Q=(n,t,h)=>`<div class="col" style="gap:7px"><b>${n}. “${t}”</b>${h}</div>`;let q="";
 if(C&&!d.saved){q+=Q(1,"Is a wire down, or is anyone hurt?",A("d",["No","Yes"]));
  if(d.d==="Yes")q+=`<div class="dan"><b>Say:</b> “Keep everyone away. Do not touch the wire or the person.”</div>`;
  if(d.d==="No")q+=Q(2,"What do you need?",A("k",["No power","A request"]));
  if(d.k==="No power")q+=Q(3,"Does your meter show credit?",A("c",["Yes","No"]));
  if(d.c==="Yes")q+=Q(4,"Are your neighbours off too?",A("n",["Yes","No","Not sure"]));
  if(d.k==="A request")q+=Q(3,"Which one?",A("r",REQS));
  const ok=d.d==="Yes"||d.c==="No"||d.n||d.r;
  if(ok)q+=Q(d.d==="Yes"?2:d.c==="Yes"?5:4,"Where are you?",`<div class="f" style="max-width:430px"><select id="desk-a" data-c="deska"><option value="">Choose the area</option>${AR.map(([x])=>`<option ${d.a===x?"selected":""}>${x}</option>`).join("")}</select></div>${C.a&&d.a!==C.a?`<div>${b("desk:a:"+C.a,`Caller says ${C.a}`,"sm")}</div>`:""}`);
  const e=ok&&d.a&&!d.r&&pub().find(e=>isOff(e)&&e.fdr===ARF[d.a]&&(!e.area||e.area===d.a));
  if(e&&d.d==="No")q+=`<div class="box note"><b>Already known.</b> ${noticeOf(e).join(". ")}</div>`;
  if(ok&&d.a&&d.d==="Yes")q+=`<div class="dan"><b>Ring the control room now and give the place. Then write it down.</b></div>`;
  if(ok&&d.a)q+=`<div>${b("deskSave","Write it in the register","pri")}</div>`}
 const Lx=S.calls.filter(c=>c.ch==="c1"),l=Lx[Lx.length-1];
 if(d.saved&&l)q=`<div class="box" style="border:2px solid #111"><b>Say:</b> “${l.kind==="nocredit"?"Your meter has no credit, so this is not a fault. You can buy units on WhatsApp or at samplepower.example/recharge.":l.kind==="danger"?"The control room has it. Please keep everyone away until our team arrives.":esc(told(l))} Your report number is <b>${pad(l.n,3)}</b>.${l.kind==="nopower"&&!((evOf(l)||{}).on!=null)?" We will ring you when power is back.":""}”</div>`;
 const back=Lx.filter(c=>c.done==null&&["nopower","still"].includes(c.kind)&&(evOf(c)||{}).on!=null);
 return`<div class="win"><div class="wbar"><b>Sample Power phone desk · ${PHONE}</b><span>${dayNow()} · ${m2t(S.clock)}</span></div><div style="padding:18px 20px" class="col">
${back.length?`<div class="box note"><b>Ring back: power has returned</b>${back.map(c=>`<div class="rep row" style="justify-content:space-between"><span>${pad(c.n,3)} · ${esc(c.area)} · back at ${m2t(evOf(c).on)}</span><span class="row" style="gap:6px">${b("ringb:"+c.n+":y","Their power is on","sm")}${b("ringb:"+c.n+":n","Still off","sm")}</span></div>`).join("")}</div>`:""}
<div class="row">${b("ring",d.i<0?"Take the first call":"Take the next call",(!C||d.saved)?"pri":"")}${b("ringown","Someone in the room calls","")}</div>
${C?`<p style="font-size:19px;line-height:27px;max-width:56ch">${C.w}</p>`:`<p>The phone is quiet. Take a call to see the script.</p>`}${q}
<b style="margin-top:10px">Today's register</b><div class="scroll"><table class="t"><tr><th>No.</th><th>Time</th><th>What</th><th>Where</th><th>Told the caller</th><th>Closed</th></tr>${Lx.length?Lx.slice(-6).reverse().map(c=>`<tr><td>${pad(c.n,3)}</td><td>${m2t(c.t)}</td><td><span class="chip ${c.kind==="danger"?"d":""}">${KIND[c.kind]}</span></td><td>${esc(where(c))}</td><td>${esc(told(c))}</td><td>${m2t(c.done)||"Open"}</td></tr>`).join(""):`<tr><td colspan="6">No calls yet</td></tr>`}</table></div></div></div>`}
/* ---------- C7 requests ---------- */
function reqBox(){const r=S.calls.filter(c=>c.kind==="request");return r.length?`<div class="box col"><b>Requests for Customer Service</b>${r.slice(-3).map((c,i)=>`<div class="rep row" style="justify-content:space-between"><span>${esc(c.note||"Request")} · ${m2t(c.t)}</span>${c.done?chip("Done"):b("reqd:"+c.n,"Mark done","sm")}</div>`).join("")}</div>`:""}
function custPage(id){
 if(id==="c1")return`<div class="stage">${desk()}${eccSide(reqBox())}</div>`;
 if(id==="c6"||id==="c7"){const c=chat(id),x=S.calls.find(y=>y.n===c.last),e=x&&evOf(x);const ex=(id==="c6"?`${e&&e.told!=null&&!c.sent?b("relay","Show the “power is back” message VendorBot could send","w"):""}<div class="box sm"><b>What is new here</b><p>Customers buy units today by sending “SP METER*AMOUNT”. “SP FAULT” would be new. The replies are our own drawing; VendorBot's may differ.</p></div>`:`<div class="box sm"><b>What Sample Power gains</b><p>Its own number and wording. When power is back, everyone who reported is told and asked if theirs is back too. A “No” finds the fault nobody saw.</p></div>`)+reqBox();
  return`<div class="stage ph">${chatSkin(id)}<div>${eccSide(ex)}</div></div>`}
 return`<div class="stage ph">${formSkin(id)}<div>${formSide(id)}</div></div>`}
