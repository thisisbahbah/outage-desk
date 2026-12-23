/* Writes the reports in words and figures. Each report is a plain list of headings, tables and sentences;
   the screen, the PDF and the Excel file are all drawn from that same list, so they cannot disagree. */
(function(root,make){if(typeof module==="object"&&module.exports)module.exports=make;else root.makeReports=make})(typeof self!=="undefined"?self:this,function(D){
"use strict";
const{nf,word,many,span,hm,dhm,when,ymd,day0,dLong,FN,CN,TN,SN,CH,KIND,DAY,MIN,mins,kwh,name,gaps,isOff,cfg}=D;
const N="₦",money=v=>v>=1e6?N+nf(v/1e6,2)+" million":N+nf(v),min0=v=>v==null?"not recorded":nf(v)+" min";
const kind=o=>o.type==="planned"?"Planned work":CN[o.cause]||"Not recorded",place=o=>o.loc||"",low=s=>s.charAt(0).toLowerCase()+s.slice(1);
const range=(a,b)=>{const x=D.D(a),y=D.D(b-1),f=(d,m,j)=>d.getUTCDate()+(m?" "+D.MON[d.getUTCMonth()]:"")+(j?" "+d.getUTCFullYear():"");if(dLong(a)===dLong(b-1))return dLong(a);const j=x.getUTCFullYear()!==y.getUTCFullYear(),m=j||x.getUTCMonth()!==y.getUTCMonth();return`${f(x,m,j)} to ${f(y,1,1)}`};
function lead(x,now,what){const n=x.big.length;let t;
 if(!n)t=x.brief.length?`No fault lasted ${cfg.shortMin} minutes or more ${what}. ${word(x.brief.length)} brief ${many(x.brief.length,"trip")} came straight back.`:`No faults were recorded ${what}.`;
 else t=`${word(n)} ${many(n,"outage")} of ${cfg.shortMin} minutes or more ${what}. ${n===1?"It":"Together they"} kept ${nf(x.ens)} kWh from customers, up to ${money(x.money)} of sales.`;
 const o=x.open.length;return t+(o?` ${word(o)} ${o===1?"is":"are"} still open.`:"")}
function todo(s,x,now){const a=[];
 x.open.filter(o=>o.type!=="planned").forEach(o=>a.push(`${name(o)} is still off. It has been off for ${span(mins(o,now))}.`));
 x.rpt.slice(0,3).forEach(([l,n])=>a.push(`${l} failed ${n===2?"twice":n+" times"}. Inspect it and plan a lasting repair.`));
 x.missing.slice(0,6).forEach(o=>{const g=gaps(o);a.push(g.includes("customers told")&&g.length===1?`Tell customers that ${name(o)} is back (${o.code}).`:`Write the ${g.filter(y=>y!=="customers told").join(" and the ")||"missing times"} for ${o.code}.`)});
 if(x.missing.length>6)a.push(`${x.missing.length-6} more records have something missing. See the Outages sheet.`);
 if(x.find!=null&&x.send!=null&&x.mend!=null&&x.faults.length>1&&x.find>=x.send&&x.find>=x.mend)a.push(`Finding the fault takes longest, ${nf(x.find)} minutes on average. Look first where the feeder failed before.`);
 x.dan.filter(r=>r.seen==null||r.seen-r.t>5*MIN).slice(0,3).forEach(r=>a.push(r.seen==null?`Danger report ${r.n} has not been checked.`:`Danger report ${r.n} waited ${nf((r.seen-r.t)/MIN)} minutes to be checked. Aim for under 5.`));
 return a.length?a:["Nothing to follow up."]}
const kp=(x,now)=>[[nf(x.big.length),`${many(x.big.length,"outage")} of ${cfg.shortMin} minutes or more`],[nf(x.ens),"kWh not supplied"],[x.longest?span(mins(x.longest,now)):"0 min","longest outage"],[nf(x.brief.length),`brief ${many(x.brief.length,"trip")}`]];
const list=(l,now,day)=>({head:["Off",day?"Where":"Feeder or place","Cause and place","Back","Lasted","Customers","kWh"],num:[4,5,6],w:[day?.8:1.25,1.55,2.1,day?.9:1.25,1.05,1.05,.75],rows:l.map(o=>[day?when(o.off,day):dhm(o.off),name(o),kind(o)+(place(o)?", "+place(o):""),o.on==null?"Still off":day?when(o.on,day):dhm(o.on),span(mins(o,now)),nf(o.cust),nf(kwh(o,now))])});
const people=x=>{const b=[];if(x.rep.length){b.push({h:"What customers reported",table:{head:["Type","Reports"],num:[1],w:[4,1],rows:x.byK.map(([k,n])=>[k,nf(n)])}});b.push({h:"How they reached us",bars:x.byCh,u:""})}
 if(x.dan.length)b.push({h:"Danger reports",table:{head:["Report","Received","Where","Checked after"],w:[.8,1.2,2.4,1.1],rows:x.dan.slice(0,20).map(r=>[String(r.n),dhm(r.t),r.place||"Not given",r.seen==null?"Not checked":min0((r.seen-r.t)/MIN)])}});return b};
const why0=`“Up to” is used because some of that energy is bought later, when power is back. Planned work is counted on its own. Trips under ${cfg.shortMin} minutes are listed but not counted as outages.`;
const base=(s,title,to,from,end,now)=>({title,to,from,end,period:range(from,end),made:`Written ${dhm(now)} from ${nf(s.out.length)} outage records`,co:cfg.co,note:cfg.sample?cfg.note:"",now});
const R={
 day:{n:"Daily fault report",say:"One day, every outage",make(s,p,now){const x=D.figures(s,p.from,p.to,now),b=[];
  if(x.un.length)b.push({h:"Outages",table:list(x.un,now,p.from+DAY/2)});if(x.plan.length)b.push({h:"Planned work",table:list(x.plan,now,p.from+DAY/2)});
  if(x.faults.length)b.push({h:"Where the time went",table:{head:["Outage","Off to crew sent","Crew sent to found","Found to power back"],num:[1,2,3],w:[2,1.2,1.2,1.3],rows:x.faults.map(o=>[name(o),...[["off","sent"],["sent","found"],["found","on"]].map(([a,c])=>o[a]!=null&&o[c]!=null?min0((o[c]-o[a])/MIN):"not recorded")])}});
  return{...base(s,"Daily fault report","The control room supervisor",p.from,p.to,now),lead:lead(x,now,p.from===day0(ymd(now))?"today, so far":"on "+dLong(p.from)),k:kp(x,now),b:b.concat(people(x)),act:todo(s,x,now),foot:why0,x}}},
 week:{n:"Weekly outage report",say:"For the Managing Director",make(s,p,now){const x=D.figures(s,p.from,p.to,now),y=D.figures(s,p.from-(p.to-p.from),p.from,now),b=[];
  if(x.byF.length)b.push({h:"kWh not supplied, by feeder",bars:x.byF,u:""});
  if(x.big.length)b.push({h:"The outages",table:list(x.big,now)});
  b.push({h:"Against the week before",table:{head:["","The week before","This week"],num:[1,2],w:[3,1.2,1.2],rows:cmp(x,y,now)}});if(x.byC.length)b.push({h:"Causes",bars:x.byC,u:""});
  return{...base(s,"Weekly outage report","The Managing Director",p.from,p.to,now),lead:lead(x,now,"this week"),k:kp(x,now),b:b.concat(people(x)),act:todo(s,x,now),foot:why0,x}}},
 month:{n:"Monthly outage report",say:"With reliability figures",make(s,p,now){const x=D.figures(s,p.from,p.to,now),y=D.figures(s,p.from-(p.to-p.from),p.from,now),b=[];
  if(x.byF.length)b.push({h:"kWh not supplied, by feeder",bars:x.byF,u:""});
  b.push({h:"How reliable supply was",table:{head:["Measure","What it means",""],num:[2],w:[.8,4,1.1],rows:[["SAIFI",`Outages the average customer had. All ${nf(D.CUSTS)} customers are counted.`,nf(x.saifi,2)],["SAIDI","Minutes the average customer was off",nf(x.saidi)+" min"],["CAIDI","Minutes one outage lasted for a customer who had it",nf(x.caidi)+" min"]]}});
  if(x.byC.length)b.push({h:"Causes, number of outages",bars:x.byC,u:""});
  if(x.rpt.length)b.push({h:"Places that failed more than once",table:{head:["Place","Failures"],num:[1],w:[4,1],rows:x.rpt.slice(0,8).map(([l,n])=>[l,String(n)])}});
  b.push({h:"Where the minutes went, on average",bars:[["Sending the crew",x.send||0],["Finding the fault",x.find||0],["Repair and switching on",x.mend||0]],u:" min"});
  b.push({h:"Against the period before",table:{head:["","Before","This period"],num:[1,2],w:[3,1.2,1.2],rows:cmp(x,y,now)}});
  if(x.big.length)b.push({h:"Every outage",table:list(x.big,now)});if(x.plan.length)b.push({h:"Planned work, counted on its own",table:list(x.plan,now)});
  const ok=x.un.length-x.missing.length;b.push({h:"How complete the record is",p:x.un.length?`${nf(ok)} of ${nf(x.un.length)} records have every time, a place and a cause.`:"There are no records in this period."});
  return{...base(s,"Monthly outage report","The Managing Director and the board",p.from,p.to,now),lead:lead(x,now,p.label||"in this period"),k:[...kp(x,now).slice(0,2),[nf(x.saifi,2),"outages for the average customer"],[nf(x.saidi)+" min","off for the average customer"]],b:b.concat(people(x)),act:todo(s,x,now),foot:why0+" SAIFI, SAIDI and CAIDI follow IEEE 1366, using the customer numbers in the record.",x}}},
 one:{n:"One outage",say:"The full record of a fault",make(s,p,now){const o=s.byO[p.o]||s.out[s.out.length-1];if(!o)return null;const L=s.rep.filter(r=>D.evOf(s,r)===o),end=o.on==null?now:o.on,f=D.isOff(o);
  const st=[["Power off",o.off],...D.STEPS.map(([k,n])=>[n,o[k]])];let prev=null;
  const rows=st.map(([n,t])=>{const g=t!=null&&prev!=null?"+"+span((t-prev)/MIN):"";if(t!=null)prev=t;return[n+(n==="Fault found"&&o.found!=null?`: ${low(CN[o.cause]||"no cause written")}${o.loc?", "+o.loc:""}`:""),t==null?"Not recorded":dhm(t),g]});
  const b=[{h:"What happened",table:{head:["Step","Time","After"],num:[2],w:[3.4,1.3,1],rows}},{h:"Details",table:{head:["",""],w:[1.3,3],rows:[["Type",TN[o.type]],["What the relay showed",o.relay],["Customers without power",nf(o.cust)],["Load before it went off",nf(o.kw)+" kW"],["Sales affected, up to",money(kwh(o,now)*cfg.rate)],["Record opened by",o.by]]}}];
  const fx=o.log.filter(l=>l.y);if(fx.length)b.push({h:"Corrections",table:{head:["When","Who","What changed","Why"],w:[1,1,2.4,1.6],rows:fx.map(l=>[dhm(l.t),l.by,l.x,l.y])}});
  b.push(L.length?{h:"Customer reports about it",table:{head:["Report","Received","From","Through"],w:[.8,1.2,2.2,1.2],rows:L.slice(0,25).map(r=>[String(r.n),dhm(r.t),r.place,CH[r.ch]])}}:{h:"Customer reports about it",p:"No customer report is tied to this outage."});
  const past=s.out.filter(q=>q!==o&&q.loc&&q.loc===o.loc).length,g=gaps(o),act=[];if(f)act.push("Power is still off. This report is not final.");if(past)act.push(`${o.loc} has failed ${past===1?"once":past+" times"} at another time. Plan a lasting repair.`);if(g.length)act.push(`Still missing: ${g.join(", ")}.`);if(!act.length)act.push("Nothing to follow up. The record is complete.");
  return{...base(s,"Outage report: "+name(o),"The control room supervisor and O&M",o.off,end+1,now),period:o.code,lead:`${name(o)} ${f?"has been":"was"} off for ${span(mins(o,now))}${o.cause&&o.type!=="planned"?`. Cause: ${low(CN[o.cause])}${o.loc?" at "+o.loc:""}`:""}.`,k:[[span(mins(o,now)),f?"off so far":"off"],[nf(o.cust),"customers"],[nf(kwh(o,now)),"kWh not supplied"],[nf(L.length),many(L.length,"customer report")]],b,act,foot:"The kWh is the load before the outage times the hours it lasted.",x:D.figures({out:[o],rep:L},0,9e15,now)}}},
 cust:{n:"Customer reports",say:"Who told us, and how fast",make(s,p,now){const x=D.figures(s,p.from,p.to,now),np=x.rep.filter(r=>["nopower","still"].includes(r.kind)),tied=np.filter(r=>D.evOf(s,r)),wait=x.rep.filter(r=>r.done==null&&r.kind!=="nocredit"&&!(D.evOf(s,r)&&D.evOf(s,r).on!=null)),b=people(x);
  const first=x.big.map(o=>{const l=x.rep.filter(r=>D.evOf(s,r)===o).sort((a,c)=>a.t-c.t)[0];return l?[name(o),dhm(o.off),dhm(l.t),nf(Math.max(0,(l.t-o.off)/MIN))]:null}).filter(Boolean);
  if(first.length)b.push({h:"How soon the first customer told us",table:{head:["Outage","Power off","First report","Minutes"],num:[3],w:[2.2,1.2,1.2,.8],rows:first}});
  const pf={};np.forEach(r=>{const k=r.f?FN[r.f].name:"Not known";pf[k]=(pf[k]||0)+1});if(np.length)b.push({h:"No-power reports by feeder",bars:Object.entries(pf).sort((a,c)=>c[1]-a[1]),u:""});
  if(wait.length)b.push({h:"Still open",table:{head:["Report","Received","Type","Where"],w:[.8,1.2,1,2.2],rows:wait.slice(0,30).map(r=>[String(r.n),dhm(r.t),KIND[r.kind],r.place||"Not given"])}});
  const nc=x.rep.filter(r=>r.kind==="nocredit").length,act=[];if(wait.length)act.push(`${word(wait.length)} ${many(wait.length,"report is","reports are")} still open. Close ${wait.length===1?"it":"them"} or call back.`);if(nc)act.push(`${word(nc)} ${many(nc,"person","people")} had no credit. Keep the way to buy units beside the report form.`);const slow=x.dan.filter(r=>r.seen==null||r.seen-r.t>5*MIN).length;if(slow)act.push(`${word(slow)} danger ${many(slow,"report")} waited more than 5 minutes.`);if(!act.length)act.push("Nothing to follow up.");
  return{...base(s,"Customer reports","Customer Service and the control room",p.from,p.to,now),made:`Written ${dhm(now)} from ${nf(s.rep.length)} customer reports`,lead:x.rep.length?`${word(x.rep.length)} ${many(x.rep.length,"report")} came in. ${!np.length?"None said no power.":`${word(np.length)} said no power, and ${tied.length===np.length?(np.length===1?"it is":"all of them are"):!tied.length?"none of them is":low(word(tied.length))+(tied.length===1?" is":" are")} tied to a recorded outage.`}`:"No customer reports came in.",
   k:[[nf(x.rep.length),many(x.rep.length,"report")],[nf(np.length),"no power"],[nf(x.dan.length),"danger"],[x.danSee==null?"none":nf(x.danSee,1)+" min","average time to check a danger report"]],b,act,foot:"No names, phone numbers or meter numbers are kept in this record.",x}}},
 shift:{n:"Shift handover",say:"What the next shift must know",make(s,p,now){const from=now-12*D.H,x=D.figures(s,from,now+1,now),op=s.out.filter(o=>D.isOpen(o)),dn=D.dangers(s),gr=D.groups(s,now),nt=s.notes.filter(n=>n.t>=from),b=[];
  if(op.length)b.push({h:"Open now",table:{head:["Outage","Off since","Next step","Off for"],num:[3],w:[2.2,1.2,1.3,.9],rows:op.map(o=>[name(o),dhm(o.off),SN[D.nextStep(o)]||"",o.on==null?span(mins(o,now)):"Power is back"])}});
  if(dn.length)b.push({h:"Danger reports not closed",table:{head:["Report","Received","Where","Checked"],w:[.8,1.2,2.4,1],rows:dn.map(r=>[String(r.n),dhm(r.t),r.place||"Not given",r.seen==null?"No":hm(r.seen)])}});
  if(gr.length)b.push({h:"Customers off, and no outage recorded",table:{head:["Where","Reports"],num:[1],w:[4,1],rows:gr.map(g=>[g.area?`${g.area} (${FN[g.f].name})`:FN[g.f].name+" feeder",String(g.l.length)])}});
  if(x.un.length)b.push({h:"Outages in the last 12 hours",table:list(x.un,now)});b.push({h:"Notes for the next shift",...(nt.length?{ul:nt.map(n=>`${n.x} (${n.by}, ${hm(n.t)})`)}:{p:"No notes were written."})});b.push({h:"Signatures",sign:["Handing over","Taking over"]});
  const act=[];dn.filter(r=>r.seen==null).forEach(r=>act.push(`Check danger report ${r.n} now.`));op.forEach(o=>act.push(`${name(o)}: record “${low(SN[D.nextStep(o)]||"")}”.`));gr.forEach(g=>act.push(`Check ${g.area||FN[g.f].name+" feeder"}: customers there report no power.`));if(!act.length)act.push("Nothing is open.");
  return{...base(s,"Shift handover","The next shift",from,now+1,now),period:`The 12 hours to ${dhm(now)}`,lead:op.length||dn.length?`${op.length?`${word(op.length)} ${many(op.length,"outage")} ${op.length===1?"is":"are"} open`:"No outage is open"}${dn.length?`, and ${dn.length===1?"one danger report is":nf(dn.length)+" danger reports are"} not closed`:""}.`:"Everything is on, and nothing is open.",k:[[nf(op.length),many(op.length,"open outage")],[nf(dn.length),`danger ${many(dn.length,"report")} open`],[nf(x.big.length),"outages in 12 hours"],[nf(x.rep.length),"customer reports in 12 hours"]],b,act,foot:"Read this with the next shift before you leave.",x}}}};
function cmp(x,y,now){const none=!y.all.length,v=t=>none?"No record":t;return[["Outages of "+cfg.shortMin+" minutes or more",v(nf(y.big.length)),nf(x.big.length)],["kWh not supplied",v(nf(y.ens)),nf(x.ens)],["Minutes to find a fault, on average",v(y.find==null?"None":nf(y.find)),x.find==null?"None":nf(x.find)],["Customer reports",v(nf(y.rep.length)),nf(x.rep.length)]]}
/* ---------- the tables behind the Excel and CSV files ---------- */
const OUT=["Outage","Feeder","Place supplied","Type","Power off","Crew sent","Fault found","Crew clear","Power back","Customers told","Cause","Fault place","Relay","Customers off","Load kW","Minutes off","kWh not supplied","Counted as an outage","Corrections"];
const outRows=(l,now)=>l.map(o=>[o.code,FN[o.f].name,o.area,TN[o.type],o.off,o.sent,o.found,o.clear,o.on,o.told,CN[o.cause]||"",o.loc,o.relay,o.cust,o.kw,Math.round(mins(o,now)*100)/100,Math.round(kwh(o,now)*100)/100,o.type!=="planned"&&mins(o,now)>=cfg.shortMin?"Yes":"No",o.fixes]);
const REP=["Report","Received","Through","Type","Place","Feeder","Neighbours off too","Note","Checked","Closed","Tied to outage"];
const repRows=(s,l)=>l.map(r=>[r.n,r.t,CH[r.ch],KIND[r.kind],r.place,r.f?FN[r.f].name:"",r.neigh,r.note,r.seen,r.done,(D.evOf(s,r)||{}).code||""]);
const LOG=["When","Who","Outage","What was recorded","Why"];const logRows=(s,from,to)=>s.log.filter(l=>l.t>=from&&l.t<to).map(l=>[l.t,l.by,(s.byO[l.o]||{}).code||"",l.x,l.y]);
const cell=v=>{v=v==null?"":String(v);if(/^[=+\-@\t]/.test(v)&&isNaN(v))v="'"+v;return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const TIMES={out:[4,5,6,7,8,9],rep:[1,8,9],log:[0]},stamp=t=>t==null?"":ymd(t)+" "+hm(t);
const csv=(head,rows,times)=>[head,...rows.map(r=>r.map((v,i)=>times.includes(i)?stamp(v):v))].map(r=>r.map(cell).join(",")).join("\r\n");
/* ---------- periods ---------- */
const week0=t=>{const d=D.D(t).getUTCDay();return day0(ymd(t))-((d+6)%7)*DAY};
function period(kind,v,now){const today=day0(ymd(now));
 if(kind==="day"){const f=v?day0(v):today;return{from:f,to:f+DAY}}
 if(kind==="week"){const f=week0(v?day0(v)+DAY/2:now);return{from:f,to:f+7*DAY}}
 if(kind==="month"){if(!v)return{from:today-29*DAY,to:today+DAY,label:"in the last 30 days"};const[y,m]=v.split("-").map(Number),f=day0(`${y}-${String(m).padStart(2,"0")}-01`),e=m===12?`${y+1}-01-01`:`${y}-${String(m+1).padStart(2,"0")}-01`;return{from:f,to:day0(e),label:`in ${D.MON[m-1]} ${y}`}}
 return{from:0,to:now+1}}
const file=(id,r)=>S0(`${r.co} ${R[id].n} ${id==="one"?r.period:id==="shift"?ymd(r.now)+" "+hm(r.now).replace(":",""):ymd(r.from)+(r.end-r.from>DAY?" to "+ymd(r.end-1):"")}`),S0=t=>t.replace(/[^\w .()-]+/g," ").replace(/ +/g," ").trim();
return{R,range,OUT,REP,LOG,TIMES,outRows,repRows,logRows,csv,period,week0,file,money,stamp}});
