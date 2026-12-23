const LOC="CDR-P231";
/* Sample reports: one page per tool. Figures for O2, O5, O7 and O9 are worked out from the sample month in data.js. */
const LIVE=MONTH.filter(e=>e.kind!=="Planned"&&e.min>0),sum=(a,f)=>a.reduce((t,x)=>t+f(x),0),CUSTS=sum(FEEDERS,f=>f.cust);
const inWeek=e=>+e.id.slice(10,12)<=10,WK=LIVE.filter(inWeek);
const cname=c=>({C12:"Main station",C00:"Planned"}[c]||Object.fromEntries(CAUSES)[c]||"Not recorded");
const dt=s=>s.slice(8,10).replace(/^0/,"")+" Jan, "+s.slice(11);
const plus=(s,m)=>m2t((t2m(s.slice(11))+m)%1440);
const byF=a=>FEEDERS.map(f=>[f.name,sum(a.filter(e=>e.fdr===f.code),e=>e.kwh)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
const bars=(rows,u="",d=0)=>{const mx=Math.max(...rows.map(r=>r[1]),1);return rows.map(r=>`<div class="bar"><span>${r[0]}</span><i style="width:${r[1]?Math.max(1,r[1]/mx*100):0}%"></i><em>${nf(r[1],d)}${u}</em></div>`).join("")};
const tb=(h,rows,num=[])=>`<div class="scroll"><table><tr>${h.map((x,i)=>`<th class="${num.includes(i)?"num":""}">${x}</th>`).join("")}</tr>${rows.map(r=>`<tr>${r.map((x,i)=>`<td class="${num.includes(i)?"num":""}">${x}</td>`).join("")}</tr>`).join("")}</table></div>`;
const kp=a=>`<div class="kpi">${a.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>`;
const ul=a=>`<ul style="margin:0;padding-left:20px">${a.map(x=>`<li>${x}</li>`).join("")}</ul>`;
const ced=LIVE.filter(e=>e.fdr==="CDR"),pole=ced.filter(e=>e.loc===LOC),ENS=sum(LIVE,e=>e.kwh),SAIFI=sum(LIVE,e=>e.cust)/CUSTS,SAIDI=sum(LIVE,e=>e.cust*e.min)/CUSTS;
const RPT={
c1:{n:"Phone desk: daily report",who:"To: Customer Service and the control room",per:"Monday 4 January 2027",
 lead:"23 people called. 12 of them were off because of one fault, on Cedar feeder.",
 k:[["23","calls"],["12","about the Cedar outage"],["1","danger call, passed on in 1 minute"],["5","had no credit, so no fault"]],
 body:()=>`<h2>When people called</h2>${bars([["8 to 10",3],["10 to 11",11],["11 to 12",5],["12 to 2",2],["2 to 6",2]])}<h2>What they called about</h2>${tb(["Reason","Calls","What the desk did"],[["No power",14,"Report number given; 12 tied to Cedar"],["No credit",5,"Told how to buy units"],["Request",3,"Passed to Customer Service"],["Danger",1,"Control room told at 10:26"]],[1])}`,
 act:["Say “check your credit first” in the phone greeting.","One request is still open. Customer Service to call back on Tuesday."]},
c2:{n:"Website form: weekly report",who:"To: Customer Service and the control room",per:"4 to 10 January 2027",
 lead:"31 reports came through the website. The first Cedar report arrived 9 minutes after the feeder went off.",
 k:[["31","reports"],["22","no power"],["2","danger"],["7","had no credit"]],
 body:()=>`<h2>No-power reports by feeder</h2>${bars([["Cedar",13],["Acacia",5],["Fig",2],["Olive",2]])}<h2>How fast the first report came</h2>${tb(["Outage","Feeder off","First web report","Minutes"],[["Cedar, 4 Jan","10:12","10:21",9],["Olive transformer, 7 Jan","14:22","14:36",14],["Fig, 8 Jan","19:55","20:12",17],["Acacia, 10 Jan","23:30","23:51",21]],[3])}`,
 act:["Two danger reports came by web form. Keep the phone number above the form.","Seven people had no credit. Put the recharge link on the form."]},
c3:{n:"Google Form: weekly log",who:"To: Customer Service",per:"4 to 10 January 2027",
 lead:"18 reports came in. The control room had an email for each within 2 minutes, except two.",
 k:[["18","reports"],["13","no power"],["1","danger"],["2","late emails"]],
 body:()=>`<h2>How long the alert email took</h2>${bars([["Under 2 minutes",16],["2 to 5 minutes",0],["Over 5 minutes",2]])}<h2>The two late ones</h2>${tb(["Report","Sent","Email arrived","Minutes","What happened"],[["911","8 Jan, 20:02","20:13",11,"Google sent it late"],["916","10 Jan, 23:40","23:47",7,"Google sent it late"]],[3])}<h2>By type</h2>${tb(["Type","Reports"],[["No power",13],["No credit",4],["Danger",1]],[1])}`,
 act:["A person must check the sheet every hour, because an email can be late.","Danger still goes by phone, not by form."]},
c4:{n:"Microsoft Form: weekly log",who:"To: Customer Service and IT",per:"4 to 10 January 2027",
 lead:"16 reports came in. 15 reached the control room's Teams at once; one had to be sent again.",
 k:[["16","reports"],["15","alerts at first try"],["1","alert sent again"],["4 min","slowest alert"]],
 body:()=>`<h2>Alerts to Teams</h2>${tb(["Day","Reports","Sent at once","Sent again"],[["Monday 4",6,6,0],["Thursday 7",2,2,0],["Friday 8",4,3,1],["Sunday 10",4,4,0]],[1,2,3])}<h2>By feeder</h2>${bars([["Cedar",6],["Acacia",4],["Fig",3],["Olive",2],["No feeder given",1]])}`,
 act:["IT to look at Friday's failed alert before the next event weekend.","Name a second person who gets the Teams alert."]},
c5:{n:"ODK web form: weekly log",who:"To: Customer Service",per:"4 to 10 January 2027",
 lead:"12 reports came in. 11 have a CALL number; one is still waiting.",
 k:[["12","reports"],["11","numbered"],["1","waiting"],["14 min","usual time to get a number"]],
 body:()=>`<h2>Reports and numbers by day</h2>${tb(["Day","Reports","Numbered within the hour","Later","Waiting"],[["Monday 4",5,5,0,0],["Tuesday 5",1,1,0,0],["Wednesday 6",1,1,0,0],["Thursday 7",1,1,0,0],["Friday 8",2,1,1,0],["Sunday 10",2,1,0,1]],[1,2,3,4])}<h2>Still waiting</h2>${tb(["Reference","Sent","Area","Type"],[["WEB-48617","10 Jan, 23:58","Acacia Drive","No power"]])}`,
 act:["Number WEB-48617 this morning.","Decide who gives numbers at night."]},
c6:{n:"VendorBot WhatsApp: weekly report",who:"To: Customer Service and the control room",per:"4 to 10 January 2027",
 lead:"46 people sent “SP FAULT”. Nine had no credit, and six of them bought units in the same chat.",
 k:[["46","fault messages"],["31","no power"],["2","danger"],["6 of 9","with no credit bought units"]],
 body:()=>`<h2>No-power reports by feeder</h2>${bars([["Cedar",17],["Acacia",7],["Olive",4],["Fig",3]])}<h2>What people sent</h2>${tb(["Type","Messages","What happened next"],[["No power",31,"28 joined to a known outage, 3 checked by a crew"],["No credit",9,"Shown how to buy units"],["Request",4,"Passed to Customer Service"],["Danger",2,"Control room alerted within 1 minute"]],[1])}`,
 act:["Print “SP FAULT” beside the payment line on receipts and notices.","Ask VendorBot to send the “power is back” message."]},
c7:{n:"Sample Power WhatsApp: weekly report",who:"To: Customer Service and the control room",per:"4 to 10 January 2027",
 lead:"52 people used Sample Power's own number. 27 of the 29 who reported no power were told when it came back.",
 k:[["52","conversations"],["29","no power"],["27","told power was back"],["14","requests"]],
 body:()=>`<h2>Requests waiting</h2>${tb(["Request","Received","Done","Open"],[["New connection",6,2,4],["Faulty meter",5,4,1],["Relocation",3,1,2]],[1,2,3])}<h2>What people wrote about</h2>${bars([["No power",29],["Request",14],["No credit",7],["Danger",2]])}`,
 act:["Four new connections are open. Customer Service to give each a date.","Two people were not told power was back. Check their numbers."]},
o1:{n:"Fault cards: daily summary",who:"To: the next shift and the supervisor",per:"Monday 4 January 2027",
 lead:"One outage today. Cedar feeder was off for 88 minutes and is back on.",
 k:[["1","outage"],["88","minutes off"],["1,600","customers off"],["0","open at handover"]],
 body:()=>`<h2>Today's card</h2>${tb(["Step","Time","Written by"],[["Feeder went off","10:12","Control room"],["Crew sent","10:20","Control room"],["Fault found: cracked insulator, "+LOC,"11:05","Crew, by phone"],["Crew clear, permit returned","11:36","Crew, by phone"],["Power back","11:40","Control room"],["Customer Service told","11:45","Control room"]])}<h2>Handover to the next shift</h2>${ul(["All ten feeders are on.","Temporary insulator fitted at "+LOC+". Full repair is due on Wednesday.","Card FLT-20270104-CDR-01 is filed in the January folder and typed into Excel."])}<div class="pf" style="margin-top:26px"><div style="flex:1;border-top:1px solid #000;padding-top:5px" class="sm">Handing over</div><div style="flex:1;border-top:1px solid #000;padding-top:5px" class="sm">Taking over</div></div>`,
 act:["Check "+LOC+" on the next patrol."]},
o2:{n:"Weekly outage report to the MD",who:"To: the Managing Director",per:"4 to 10 January 2027",
 lead:()=>`Four faults cut supply this week. They kept ${nf(sum(WK,e=>e.kwh))} kWh from customers, up to ₦${nf(sum(WK,e=>e.kwh)*RATE/1e6,2)} million of sales.`,
 k:()=>[[WK.length,"faults over 5 minutes"],[nf(sum(WK,e=>e.kwh)),"kWh not supplied"],[nf(sum(WK,e=>e.cust*e.min)/sum(WK,e=>e.cust)),"minutes off, average customer hit"],["2","brief trips, back at once"]],
 body:()=>`<h2>Energy not supplied by feeder, kWh</h2>${bars(byF(WK))}<h2>The four faults</h2>${tb(["When","Feeder","Cause and place","Minutes","Customers","kWh"],WK.map(e=>[dt(e.trip),FN[e.fdr].name,cname(e.cause)+", "+pl(e.loc),e.min,nf(e.cust),nf(e.kwh)]),[3,4,5])}<p style="margin-top:8px" class="sm">Planned work on Myrtle on 6 January (250 minutes) is not counted above. Sales use the current prepaid price.</p>`,
 act:["Replace the insulator at "+LOC+".","Cut the trees at FIG-P045 before the next rain."]},
o3:{n:"Weekly outage report, with changes",who:"To: the control room supervisor",per:"4 to 10 January 2027",
 lead:"All seven outages are recorded. Three people made 14 changes, and one time was corrected.",
 k:[["7","outages recorded"],["14","changes"],["1","correction"],["0","causes missing"]],
 body:()=>`<h2>The correction</h2>${tb(["Outage","What changed","From","To","Who","Why"],[["Olive transformer, 7 Jan","Time on","15:02","15:20","Protection","Matched to the relay record"]])}<h2>Who worked in the file</h2>${bars([["Control room",10],["Customer Service",3],["Protection",1]])}<h2>Outages this week</h2>${tb(["When","Feeder","Type","Minutes"],MONTH.filter(inWeek).map(e=>[dt(e.trip),FN[e.fdr].name,e.min?(e.kind==="Planned"?"Planned work":cname(e.cause)):"Brief trip",e.min]),[3])}`,
 act:["Check times against the relay record every Friday."]},
o4:{n:"Linked forms: were they all sent?",who:"To: the control room supervisor",per:"4 to 10 January 2027",
 lead:"14 of 15 forms were sent on time. The last form for Acacia came seven hours late.",
 k:[["5","outages"],["15","forms expected"],["14","on time"],["1","late"]],
 body:()=>`<h2>Minutes from the event to the form</h2>${tb(["Outage","1. Power off","2. Fault found","3. Power back"],[["Cedar, 4 Jan",2,3,4],["Myrtle, planned, 6 Jan",1,"Not needed*",6],["Olive transformer, 7 Jan",5,8,3],["Fig, 8 Jan",3,12,5],["Acacia, 10 Jan",4,9,"<b>420</b>"]],[1,2,3])}<p class="sm" style="margin-top:8px">*For planned work the second form is sent with the first.</p><h2>Which form is slowest</h2>${bars([["1. Power off",3],["2. Fault found",8],["3. Power back",87.6]]," min",0)}<p class="sm">Average minutes. The Acacia form pulls the third one up.</p>`,
 act:["Power came back on Acacia at 01:15 and nobody sent the last form until morning. Add it to the night handover."]},
o5:{n:"Open and overdue outages",who:"To: the supervisor, sent automatically",per:"Sunday 10 January 2027, 23:50",
 lead:"One outage is open: Acacia feeder, off for 20 minutes. Two faults went past 60 minutes this week.",
 k:[["1","open now"],["20 min","off so far"],["2","faults past 60 minutes"],["130 min","longest fault"]],
 body:()=>`<h2>Open now</h2>${tb(["Outage","Feeder","Off since","Crew sent","Found"],[["FLT-20270110-ACA-01","Acacia","23:30","23:45","Not yet"]])}<h2>Past 60 minutes this week</h2>${tb(["Outage","Cause","Minutes off","Warning sent"],WK.filter(e=>e.min>60&&e.fdr!=="ACA").map(e=>[FN[e.fdr].name+", "+dt(e.trip),cname(e.cause),e.min,plus(e.trip,60)]),[2])}<h2>How long each fault lasted, minutes</h2>${bars(WK.filter(e=>e.fdr!=="ACA").map(e=>[FN[e.fdr].name,e.min]).sort((a,b)=>b[1]-a[1]))}`,
 act:["Call the Acacia crew at 00:30 if the fault is still not found."]},
o6:{n:"Tablet: shift report",who:"To: the next shift and the supervisor",per:"Morning shift, Monday 4 January 2027",
 lead:"One outage this shift. The network dropped for 16 minutes and nothing was lost.",
 k:[["1","outage"],["88","minutes off"],["1","record saved with no network"],["0","records lost"]],
 body:()=>`<h2>What was recorded, and when it was sent</h2>${tb(["Step","Happened","Recorded","Sent"],[["Cedar went off","10:12","10:14","10:14"],["Crew sent","10:20","10:20","10:20"],["Fault found","11:05","11:06","11:21*"],["Power back","11:40","11:41","11:41"],["Customers told","11:45","11:45","11:45"]])}<p class="sm" style="margin-top:8px">*No network from 11:05 to 11:21. The tablet sent this one when it came back.</p><h2>Where the 88 minutes went</h2>${bars([["Sending the crew",8],["Finding the fault",45],["Repair and switching on",35]]," min")}`,
 act:["Finding the fault took half the time. Look at "+LOC+" first next time."]},
o7:{n:"Feeder scorecard: Cedar",who:"To: the supervisor and O&M",per:"January 2027",
 lead:()=>`Cedar had ${ced.length} outages. One pole, ${LOC}, caused three of them.`,
 k:()=>[[ced.length,"outages"],[nf(sum(ced,e=>e.kwh)),"kWh not supplied"],[pole.length,"from one pole"],[nf(sum(pole,e=>e.kwh)),"kWh from that pole"]],
 body:()=>`<h2>Every Cedar outage, kWh not supplied</h2>${bars(ced.map(e=>[dt(e.trip),e.kwh]))}<h2>What caused them</h2>${tb(["When","Cause","Where","Minutes"],ced.map(e=>[dt(e.trip),cname(e.cause),pl(e.loc)||"Not recorded",nf(e.min)]),[3])}`,
 act:["Replace the insulators at "+LOC+" and the two poles beside it.","Find the cause of the 31 January fault; it was not written down."]},
o8:{n:"ODK Collect: form check",who:"To: the control room supervisor",per:"4 to 10 January 2027",
 lead:"22 forms came from three phones. 19 arrived within the hour; three waited for a network.",
 k:[["22","forms"],["19","within the hour"],["3","waited for a network"],["0","lost"]],
 body:()=>`<h2>By phone</h2>${tb(["Phone","Forms","Within the hour","Waited","Longest wait"],[["Control room",15,15,0,"4 min"],["O&M crew 1",5,3,2,"3 h 10 min"],["O&M crew 2",2,1,1,"1 h 25 min"]],[1,2,3])}<h2>Forms per day</h2>${bars([["Monday 4",5],["Tuesday 5",1],["Wednesday 6",3],["Thursday 7",5],["Friday 8",4],["Saturday 9",1],["Sunday 10",3]])}`,
 act:["Crew 1 loses signal at the far end of Olive. Ask them to phone the three things in, as the card says."]},
o9:{n:"Monthly outage report for the board",who:"To: the Managing Director and the board",per:"January 2027",
 lead:()=>{const t=byF(LIVE);const g=k=>LIVE.filter(e=>e.kind===k).length;return`Supply was lost ${LIVE.length} times: ${g("Feeder")} feeder faults, ${g("DT or service")} local faults, and ${g("System")} feeders lost in two main station trips. That kept ${nf(ENS)} kWh from customers, up to ₦${nf(ENS*RATE/1e6,1)} million of sales. ${t[0][0]} and ${t[1][0]} were ${nf((t[0][1]+t[1][1])/ENS*100)}% of it.`},
 k:()=>[[nf(SAIFI,1),"times off, average customer (SAIFI)"],[nf(SAIDI/60,1)+" h","hours off, average customer (SAIDI)"],[nf(SAIDI/SAIFI),"minutes to restore, average (CAIDI)"],["₦"+nf(ENS*RATE/1e6,1)+"m","sales at risk"]],
 body:()=>{const c={};LIVE.forEach(e=>{const k=cname(e.cause);c[k]=(c[k]||0)+e.kwh});return`<h2>Energy not supplied by feeder, kWh</h2>${bars(byF(LIVE))}<h2>What caused it, kWh</h2>${(()=>{const r=Object.entries(c).sort((a,b)=>b[1]-a[1]);return bars(r.slice(0,6).concat([["All other causes",sum(r.slice(6),x=>x[1])]]))})()}<p style="margin-top:8px" class="sm">Planned work (${nf(sum(MONTH.filter(e=>e.kind==="Planned"),e=>e.kwh))} kWh) is reported separately. Sales use the current prepaid price.</p>`},
 act:["The insulators on pole "+LOC+" failed three times. Replace them in February.","Keep a spare transformer ready. One failure took 22 hours to fix.","Same page next month, so the board can compare."]}};
const val=x=>typeof x==="function"?x():x;
function a4(id){const r=RPT[id];return`<article class="a4" id="a4"><header><div><h1>${r.n}</h1><div>${r.per} · <b>${PK.tag}</b></div><div class="sm">${r.who}</div></div><img src="${LOGOSRC}" alt="Sample Power"></header>
<p class="lead"><b>${val(r.lead)}</b></p>${kp(val(r.k))}${r.body()}<h2>What to do next</h2>${ul(r.act)}<p class="foot">SAMPLE. ${PK.foot} Made with: ${TOOL[id].n}.</p></article>`}

/* ---------- today's report: written from what was recorded in this demo ---------- */
const weekNow=()=>WK.filter(e=>!(S.ev.length&&e.id.startsWith("FLT-"+D8))).concat(S.ev.filter(e=>e.on!=null).map(e=>({id:e.id,fdr:e.fdr,kwh:kwh(e),min:mins(e),cust:e.cust})));
function today(){const E=S.ev.slice().sort((a,b)=>a.off-b.off),D=E.filter(e=>e.on!=null),k=sum(E,kwh),C=S.calls,op=E.filter(isOff),fnd=D.filter(e=>e.found!=null);
 const part=[["Sending the crew",e=>e.sent-e.off],["Finding the fault",e=>e.found-e.sent],["Repair, until the line is clear",e=>e.clear-e.found],["Switching back on",e=>e.on-e.clear]].map(([n,f])=>[n,sum(fnd,f)]);
 const ch=Object.entries(C.reduce((o,c)=>(o[CHN[c.ch]]=(o[CHN[c.ch]]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]),dg=dangers(),nt=E.filter(e=>e.on!=null&&e.told==null),need=E.length*6,have=sum(E,e=>STAGE.filter(s=>e[s[0]]!=null).length+(e.sent==null&&e.on!=null?3:0));
 const lead=!E.length?"No outages have been recorded yet.":op.length?`${op.length===1?evName(op[0])+" is":op.length+" outages are"} still off. ${D.length?D.length+" more "+(D.length>1?"are":"is")+" back on.":""}`:D.length===1?`${evName(D[0])} was off for ${nf(mins(D[0]))} minutes and is back on.`:`${D.length} outages today, and all of them are back on.`;
 const act=[...op.map(e=>`${evName(e)}: ${SN[stepK(e)].toLowerCase()} is the next thing to record.`),...nt.map(e=>`Tell customers that ${evName(e)} is back.`),...dg.filter(c=>c.done==null).map(c=>`Danger report ${c.id?c.id.slice(-3):c.ref} at ${esc(c.area||"a place to follow")} is not closed.`),...E.filter(e=>gaps(e).some(g=>g!=="customers told")).map(e=>`${evName(e)}: write down the ${gaps(e).filter(g=>g!=="customers told").join(" and ")}.`),...groups().map(g=>`Check ${g.area}: ${g.l.length} report${g.l.length>1?"s":""} while its feeder is on.`),...E.filter(e=>e.loc&&before(e.fdr)&&before(e.fdr)[0]===e.loc&&before(e.fdr)[1]>1).map(e=>`${e.loc} has now failed ${times(before(e.fdr)[1])}. Plan a lasting repair.`)];
 return`<div class="thead"><div><h1>Today's report</h1><p>Written from what you recorded in this demo. Change a record and this page changes.</p></div><div class="row">${window.claude?"":b("print","Print or save as PDF","pri")}${b("csv:ev","Outages file")}${b("csv:calls","Reports file")}</div></div>
<article class="a4" id="a4"><header><div><h1>Daily outage report</h1><div>${S.clock>=1440?DAY+", up to "+m2t(S.clock)+" the next morning":DAY+", "+m2t(S.clock)} · <b>${PK.tag}</b></div><div class="sm">To: the control room supervisor and the Managing Director</div></div><img src="${LOGOSRC}" alt="Sample Power"></header>
<p class="lead"><b>${lead}</b></p>${kp([[E.length,E.length===1?"outage":"outages"],[nf(sum(E,e=>e.cust)),"customers affected"],[nf(k),op.length?"kWh not supplied so far":"kWh not supplied"],["₦"+nf(k*RATE/1e6,2)+"m","sales at risk"]])}
${E.length?`<h2>Outages</h2>${tb(["Where","Off","On","Minutes","Cause and place","kWh"],E.map(e=>[evName(e),m2t(e.off),m2t(e.on)||"<b>Still off</b>",nf(mins(e)),(e.cause?CN[e.cause]:"Not yet known")+(e.loc?", "+esc(pl(e.loc)):""),nf(kwh(e))]),[3,5])}`:""}
${fnd.length?`<h2>Where the time went, minutes</h2>${bars(part)}`:""}
${C.length?`<h2>How customers reached us</h2>${bars(ch)}<p class="sm" style="margin-top:6px">${dg.length?`${dg.length} danger report${dg.length>1?"s":""}. ${dg.filter(c=>c.ack).map(c=>`${c.id.slice(-3)} was seen after ${c.ack-c.t} minute${c.ack-c.t===1?"":"s"}`).join("; ")||"None has been seen yet"}. `:"No danger reports. "}${(n=>n?`${n} had no credit, so no fault.`:"")(C.filter(c=>c.kind==="nocredit").length)}</p>`:""}
${E.length?`<p class="sm" style="margin-top:12px"><b>How complete is the record?</b> ${nf(have/need*100)}% of the times are filled in.</p>`:""}
${act.length?`<h2>What to do next</h2>${ul(act)}`:""}<p class="foot">SAMPLE. ${PK.foot} Written by the demo from the outage record.</p></article>`}
