/* One conversation for every chat: the website, Telegram, WhatsApp and a payment company's bot.
   say(session, text, key) returns the messages to send back. It asks for a place, never for a name, phone number or meter number. */
(function(root,make){if(typeof module==="object"&&module.exports)module.exports=make;else root.makeBot=make})(typeof self!=="undefined"?self:this,function(D){
"use strict";
const HOT=/\b(wires?|sparks?|sparking|fire|burning|smoke|shock|shocked|electrocuted|danger|emergency|hurt|injured|wound|fallen|fall)\b|\b(cables?|lines?|poles?|conductors?)\b.{0,25}\b(down|cut|fell|snapped|broken?|break|hanging|(on|for) (the )?(ground|road))\b|\b(fell|snapped|explod(e|es|ed|ing)|explosion|(blew|blow) up|wounded|injury)\b|\b(current|light) (don )?(catch|hold)\b|\b(person|people|somebody|someone|man|woman|boy|girl|child|pikin)\b.{0,20}\b(die|died|dead|collapsed?)\b|\b(smoking|flames?|electrocut\w*|fainted|unconscious|not breathing)\b|\b(person|people|somebody|someone|he|she)\b.{0,12}\bfaint\b|\bshocks (me|us|him|her|people)\b|\b(wall|meter|tap|socket|pole|gate|door|fence|fridge|pipe|water)\b.{0,15}\b(shocks|shocking)\b|\b(meter|socket|transformer|cables?|lines?|poles?|house|shop)\b.{0,15}\b(burnt|burned|burst|blast(ed)?)\b|\b(meter|socket|transformer)\b.{0,15}\bblew\b|\b(cables?|lines?|conductors?)\b.{0,25}\b(lying|touching|exposed|across the (road|street|path)|(on the|dey|for) (floor|ground)(?! floor))\b|\b(bare|exposed|naked) (cables?|lines?|conductors?)\b|\bpoles?\b.{0,20}\b(leaning|bent|bend|collapsed?)\b|\btrees?\b.{0,12}\b(on|touching|against|into) (the |a )?(lines?|poles?|cables?)\b|\btransformer\b.{0,20}\b(leaking|leaks|leak|bang)\b|\bbang\b.{0,20}\b(transformer|pole)\b|\bcurrent (dey|is|in|on|for)\b.{0,14}\b(gate|pole|wall|water|tap|fence|door|body|ground|floor)\b/;
const DARK=/\b(no (light|power|current|nepa)|light no dey|(light|power|nepa) (is |has |don )?(off|out|gone|go)|nepa (has |don )?(taken?|take)|still off|no get light|blackout)\b/;
const YES=/^(y|yes|yes please|yeah|yep|ok|e dey|e don come|credit dey)$/,NO=/^(n|no|nope|not yet|still off|e no dey|e never come|e no come|credit no dey|no credit|no (light|power)|light no dey)$/,UNSURE=/^(not sure|maybe|don'?t know|i don'?t know|dont know|i no know|i no sure)$/;
/* words that are an answer, but not a place */
const FILL=/^(number|removed|thank|thanks|you|una|yes|yeah|no|not|ok|okay|please|abeg|danger|dangerous|hurry|quick|quickly|fast|help|sir|ma|my|is|it|the|a|meter|phone|come|now|there|here|god|oh|o)$/;
const C=D.cfg,sos=D.sos;
/* api: report(fields) gives {n}; amend(n, fields); close(n, how); look(n, pg) gives {t, off} or null; news(place, pg) gives a list of notices */
const say0=(n,p)=>C.sample?[`Saved on this sample desk as report ${n}. Nobody is watching it.`,`E don save for this sample desk as report ${n}. Nobody dey watch am.`]:[`The control room has your report: ${n}.`,`Control room don get your report: ${n}.`];
const mk=function(api){
 const fresh=ch=>({ch,st:"menu",pg:0,last:0,d:{},told:0});
 async function say(s,text,key){
  const pg=s.pg,L=(e,p)=>s.pg?p:e,out=[],put=(t,b,al)=>out.push({t,b:b||null,al:!!al});
  text=D.S(text,200);const low=text.toLowerCase().replace(/[.!?]+$/,"").trim();let k=key||"";
  const YN=[["y",L("Yes","Yes")],["n",L("No","No")]],menu=t=>{s.st="menu";s.d={};put(t||L(`${C.co} faults. Is a wire down, or is your power off?`,`${C.co} faults. Wire don fall, abi light no dey?`),[["danger",L("Danger","Danger")],["dark",L("No power","No light")],["more",L("Something else","Another thing")]])};
  const where=()=>{s.st="where";put(L("Which estate, hall or street are you in?","Which estate, hall or street you dey?"))},credit=()=>{s.st="credit";put(L(`${s.d.place}. Does your meter show credit?`,`${s.d.place}. Credit dey your meter?`),YN)};
  if(!text&&!k){menu();return out}
  if(/^(pidgin|english)$/.test(low)){s.pg=low==="pidgin"?1:0;menu();return out}
  if(low==="/start"||/^(hi|hello|hey|good (morning|afternoon|evening)|menu|start|help|\/help)$/.test(low)){menu(L(`Hello. This is ${C.co}. Is a wire down, or is your power off?\n\nTo check a report, send its number. For Pidgin, send PIDGIN.`,`Hello. Na ${C.co} be this. Wire don fall, abi light no dey?\n\nTo check your report, send the number. For English, send ENGLISH.`));return out}
  /* danger comes before every other question, whatever the bot was waiting for */
  if(k==="danger"||(!k&&s.st!=="danger"&&HOT.test(low))||(!k&&s.st==="menu"&&low==="1")){const p=k?null:D.findPlace(low),r=await api.report({kind:"danger",place:p?p[0]:"",f:p?p[1]:D.feederIn(low),note:k?"":text});s.d={n:r.n};s.last=r.n;s.told=0;
   if(p){s.st="menu";put(L(`Keep away, and do not touch anyone in contact with the wire. ${sos(0)}\n\n${say0(r.n)[0]} Place: ${p[0]}.`,`Comot from there, no touch anybody wey the wire dey touch. ${sos(1)}\n\n${say0(r.n)[1]} Place: ${p[0]}.`),null,true)}
   else{s.st="danger";put(L(`Keep away, and do not touch anyone in contact with the wire. ${sos(0)}\n\n${say0(r.n)[0]} Where is it? Send the street, a landmark or the pole number.`,`Comot from there, no touch anybody wey the wire dey touch. ${sos(1)}\n\n${say0(r.n)[1]} Where e dey? Send the street, landmark or pole number.`),null,true)}return out}
  if(s.st==="danger"&&!k){const p=D.findPlace(low);if(!p&&(DARK.test(low)||!D.words(D.hide(text)).some(w=>!FILL.test(w)))){put(L("Where is it? Send the street, a landmark or the pole number.","Where e dey? Send the street, landmark or pole number."));return out}await api.amend(s.d.n,{place:p?p[0]:text.slice(0,80),f:p?p[1]:D.feederIn(low),note:p&&words(low)>words(p[0])?text:""});put(L(`Thank you. The location is added to report ${s.d.n}. Keep people away. ${sos(0)}`,`Thank you. We don add the place to report ${s.d.n}. Make people no go near. ${sos(1)}`));s.st="menu";return out}
  /* a report number, at any time except while a place is being asked for */
  const m=/^(?:report|check|number|no)?\s*#?\s*(\d{3})\s?(\d{3})$/.exec(low);if(m&&!k){const x=await api.look(+(m[1]+m[2]),s.pg);put(x?`${m[1]}${m[2]}: ${x.t}`:L("I cannot find that number. Check it and send it again.","I no see that number. Check am, send am again."));return out}
  if(!k){if(s.st==="credit"||s.st==="back"){if(YES.test(low))k="y";else if(NO.test(low)||(s.st==="back"&&DARK.test(low)))k="n"}
   else if(s.st==="near"){if(YES.test(low))k="y";else if(NO.test(low))k="n";else if(UNSURE.test(low))k="u"}
   else if(s.st==="ask"){const i=D.REQS.findIndex((r,j)=>low===r.toLowerCase()||low===String(j+1)||(low.length>4&&r.toLowerCase().includes(low)));if(i>=0)k="r"+i}
   else if(s.st==="which"){const i=/^\d$/.test(low)?+low-1:-1;if(s.d.l&&s.d.l[i])k="p"+i}
   else if(s.st==="menu"){if(low==="2")k="dark";else if(low==="3")k="more";else if(/^(news|any news|outages?|updates?)$/.test(low))k="news"}
   if(!k&&s.st==="menu"&&DARK.test(low)){const p=D.findPlace(low);if(p){s.d={place:p[0],f:p[1]};k="here"}else k="dark"}}
  if(k==="dark"){s.d={};where();return out}
  if(k==="news"){const l=await api.news("",s.pg);s.st="menu";put(l.length?l.slice(0,5).map(x=>`${x.h}. ${x.p}`).join("\n\n"):L("No outage is recorded now.","No outage dey record now."));return out}
  if(k==="more"){s.st="more";put(L("What do you need?","Wetin you need?"),[["news",L("Outage news","Outage news")],["req",L("Make a request","Make request")],["num",L("Check a report","Check report")]]);return out}
  if(k==="num"){s.st="menu";put(L("Send the six-digit report number.","Send the report number, na six digits."));return out}
  if(k==="req"){s.st="ask";put(L("Which one?","Which one?"),D.REQS.map((r,i)=>["r"+i,r]));return out}
  if(/^r\d$/.test(k)&&D.REQS[+k[1]]){const r=await api.report({kind:"request",place:"",f:"",note:D.REQS[+k[1]]});s.st="menu";s.last=0;put(L(`Your request is logged: ${D.REQS[+k[1]]}. Number ${r.n}. ${C.sample?"It is saved on this sample desk.":"Customer Service will follow it up."}`,`We don write your request: ${D.REQS[+k[1]]}. Number ${r.n}. ${C.sample?"E don save for this sample desk.":"Customer Service go follow am."}`));return out}
  if(/^p\d$/.test(k)&&s.d.l&&s.d.l[+k[1]]){const p=s.d.l[+k[1]];s.d={place:p[0],f:p[1]};k="here"}
  else if(s.st==="where"||s.st==="which"){if(!k){const mt=text.replace(/\D/g,"");if(mt.length>=10&&C.meters&&C.meters[mt]){s.d={f:C.meters[mt][0],place:C.meters[mt][1]};k="here"}
    else{const x=D.findPlace(low),l=x?[x]:D.fits(low);if(l.length===1){s.d={place:l[0][0],f:l[0][1]};k="here"}
     else if(l.length>1){s.st="which";s.d={l:l.slice(0,9).map(p=>[p[0],p[1]])};put(l.length>9?L("Many places fit. Choose one, or send more of the name.","Plenty places fit. Choose one, or send more of the name."):L("Which one?","Which one?"),s.d.l.map((p,i)=>["p"+i,p[0]]));return out}
     else if(mt.length>=7||!D.words(D.hide(text)).some(w=>!FILL.test(w))){s.st="where";put(L("I need a place, not a number. Which estate, hall or street are you in?","Na place I need, no be number. Which estate, hall or street you dey?"))
     ;return out}
     else if(s.d.miss){s.d={place:text.slice(0,80),f:""};k="here"}
     else{s.st="where";s.d={miss:1};put(L("I do not know that place. Check the spelling, or send the nearest estate. If you send it again as it is, I will pass it on.","I no know that place. Check the spelling, or send the estate wey dey near. If you send am again like that, I go pass am on."));return out}}}}
  if(k==="here"){const l=s.d.f?await api.news(s.d.place,s.pg):[];const o=l.find(x=>x.off);if(o){const r=await api.report({kind:"nopower",place:s.d.place,f:s.d.f,neigh:"Not sure",note:""});s.last=r.n;s.told=0;s.st="menu";put(L(`We already know. ${o.h}. ${o.q||o.p}\n\nYour report number is ${r.n}. ${s.ch==="chat"?"Keep this page open and we will tell you here when it is back.":"We will message you when it is back."}`,`We don already know. ${o.h}. ${o.q||o.p}\n\nYour report number na ${r.n}. ${s.ch==="chat"?"Leave this page open, we go tell you here when light come back.":"We go message you when light come back."}`));return out}
   credit();return out}
  if(s.st==="credit"){if(k==="n"){const r=await api.report({kind:"nocredit",place:s.d.place,f:s.d.f,note:""});s.st="menu";s.last=0;put(L(`No credit means this is not a fault. Buy units and your light should come back. Your report number is ${r.n}.`,`No credit mean say no be fault. Buy units and your light go come back. Your report number na ${r.n}.`));return out}
   if(k==="y"){s.st="near";put(L("Are your neighbours off too?","Your neighbours light no dey too?"),[["y",L("Yes","Yes")],["n",L("No","No")],["u",L("Not sure","I no sure")]]);return out}credit();return out}
  if(s.st==="near"){if(!/^[ynu]$/.test(k)){put(L("Please choose one. Are your neighbours off too?","Abeg choose one. Your neighbours light no dey too?"),[["y","Yes"],["n","No"],["u",L("Not sure","I no sure")]]);return out}
   const r=await api.report({kind:"nopower",place:s.d.place,f:s.d.f,neigh:{y:"Yes",n:"No",u:"Not sure"}[k],note:""});s.last=r.n;s.told=0;s.st="menu";put(L(`Thank you. Your report number is ${r.n}. ${C.sample?"It is saved on this sample desk.":"It is with the control room."}\n\nFor news, send that number here at any time.`,`Thank you. Your report number na ${r.n}. ${C.sample?"E don save for this sample desk.":"E dey with control room."}\n\nFor news, send that number here anytime.`));return out}
  if(s.st==="back"){if(k==="y"){await api.close(s.last,"The customer said power is back");s.st="menu";put(L("Good. Your report is closed. Thank you.","Good. We don close your report. Thank you."));return out}
   if(k==="n"){const r=await api.report({kind:"still",place:s.d.place||"",f:s.d.f||"",of:s.last,note:`After report ${s.last}`});await api.close(s.last,`Still off, now report ${r.n}`);s.last=r.n;s.told=0;s.st="menu";put(L(`Sorry. The feeder is on, so the fault may be near you. A new report is open: ${r.n}.`,`Sorry o. The feeder don on, so the fault fit dey near you. New report don open: ${r.n}.`));return out}
   put(L("Is your own power back?","Your own light don come?"),YN);return out}
  if(s.st==="more"||s.st==="ask"){put(L("Sorry, I did not understand. Please choose one.","Sorry, I no understand. Abeg choose one."),s.st==="ask"?D.REQS.map((r,i)=>["r"+i,r]):[["news",L("Outage news","Outage news")],["req",L("Make a request","Make request")],["num",L("Check a report","Check report")]]);return out}
  menu();return out}
 /* the message that goes out when the control room records “Customers told”; o is the outage, r the customer's report */
 function restored(s,o,r,now){s.st="back";s.told=1;s.d={place:r.place,f:r.f};const w=D.when(o.on,now),n=D.pubName(o);return{t:s.pg?`Light don come back for ${n} at ${w}. Your own don come?`:`Power on ${n} came back at ${w}. Is your own power back?`,b:[["y","Yes"],["n","No"]],al:false}}
 return{say,restored,fresh}};
mk.hot=t=>HOT.test(String(t).toLowerCase());return mk;
function words(t){return D.words(t).length}});
