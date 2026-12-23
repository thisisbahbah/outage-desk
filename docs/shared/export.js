/* Draws a report as a page, a PDF or an Excel workbook. Black text only. Give it jsPDF and ExcelJS; it works in a browser and in Node. */
(function(root,make){const m=make();if(typeof module==="object"&&module.exports)module.exports=m;else root.Out=m})(typeof self!=="undefined"?self:this,function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),nf=(n,d=0)=>Number(n||0).toLocaleString("en-GB",{minimumFractionDigits:d,maximumFractionDigits:d});
/* ---------- on the screen ---------- */
function html(r){const num=(t,i)=>(t.num||[]).includes(i)?' class="num"':"";
 const tb=t=>`<div class="scroll"><table class="${t.head.length>4?"wide":""}">${t.head.some(Boolean)?`<thead><tr>${t.head.map((h,i)=>`<th${num(t,i)}>${esc(h)}</th>`).join("")}</tr></thead>`:""}<tbody>${t.rows.map(x=>`<tr>${x.map((c,i)=>`<td${num(t,i)}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
 const bars=b=>{const m=Math.max(...b.bars.map(x=>x[1]),1);return b.bars.map(([n,v])=>`<div class="bar"><span>${esc(n)}</span><i style="width:${v?Math.max(1,v/m*100):0}%"></i><em>${nf(v)}${esc(b.u||"")}</em></div>`).join("")};
 return`<article class="a4"><header><b>${esc(r.co)}</b><span>${esc(r.period)}</span></header><h1>${esc(r.title)}</h1><p class="to">To: ${esc(r.to)}</p><p class="lead">${esc(r.lead)}</p><div class="kpi">${r.k.map(([v,l])=>`<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>${r.b.map(b=>`<section><h2>${esc(b.h)}</h2>${b.bars?bars(b):b.table?tb(b.table):b.ul?`<ul>${b.ul.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:b.sign?`<div class="sign">${b.sign.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:`<p>${esc(b.p)}</p>`}</section>`).join("")}<section><h2>What to do next</h2><ul>${r.act.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section><footer><p>${esc(r.foot||"")}</p><p>${esc(r.made)}. ${esc(r.note||"")}</p></footer></article>`}
/* ---------- PDF ---------- */
function pdf(r,JsPDF,FONT){
 const d=new JsPDF({unit:"mm",format:"a4",compress:true}),L=18,W=174,B=278;let y=20,fam="times";
 if(FONT){d.addFileToVFS("r.ttf",FONT.r);d.addFont("r.ttf","Rep","normal");d.addFileToVFS("b.ttf",FONT.b);d.addFont("b.ttf","Rep","bold");fam="Rep"}
 const ok=s=>String(s==null?"":s).replace(/\u00a0/g," ").replace(/[^\x20-\x7e£©²·×–—‘’“”•…₦↑↓→]/g,"?"),set=(z,b)=>{d.setFont(fam,b?"bold":"normal");d.setFontSize(z)},lh=z=>z*.3528*1.32;
 const page=()=>{d.addPage();y=20},need=h=>{if(y+h>B)page()},line=(yy,w=.2)=>{d.setLineWidth(w);d.line(L,yy,L+W,yy)};
 const para=(s,z=11,b=false,x=L,w=W)=>{set(z,b);const l=d.splitTextToSize(ok(s),w);l.forEach(t=>{need(lh(z));set(z,b);d.text(t,x,y+lh(z)*.76);y+=lh(z)})};
 d.setTextColor(0);d.setDrawColor(0);d.setFillColor(70);
 set(10.5,true);d.text(ok(r.co),L,y);set(10.5);d.text(ok(r.period),L+W,y,{align:"right"});y+=2.6;line(y,.5);y+=5;
 para(r.title,20,true);y+=.5;para("To: "+r.to,10.5);y+=2.5;para(r.lead,12);y+=3;
 {const n=r.k.length,w=W/n;set(8.8);const labs=r.k.map(k=>d.splitTextToSize(ok(k[1]),w-6)),h=12.5+Math.max(...labs.map(l=>l.length))*lh(8.8);need(h+3);d.setLineWidth(.3);d.rect(L,y,W,h);
  r.k.forEach((k,i)=>{if(i)d.line(L+w*i,y,L+w*i,y+h);let z=17;set(z,true);while(d.getTextWidth(ok(k[0]))>w-6&&z>8){z--;set(z,true)}d.text(ok(k[0]),L+w*i+3,y+8);set(8.8);labs[i].forEach((t,j)=>d.text(t,L+w*i+3,y+12.4+j*lh(8.8)))});y+=h+4}
 const head=(t,min)=>{need(lh(12.5)+min+5);y+=3;para(t,12.5,true);y+=1};
 /* no column is ever narrower than its longest word */
 const widths=t=>{const w=t.w||t.head.map(()=>1),long=(s,b)=>{set(9.6,b);return Math.max(0,...ok(s).split(/[\s]+/).map(q=>d.getTextWidth(q)))},lo=t.head.map((h,i)=>Math.max(long(h,true),...t.rows.map(r=>long(r[i],false)))+3.4);let cw=w.map(x=>x/w.reduce((a,b)=>a+b,0)*W);
  for(let n=0;n<6;n++){const s=cw.map((c,i)=>Math.max(0,lo[i]-c)),miss=s.reduce((a,b)=>a+b,0);if(miss<.05)break;const room=cw.map((c,i)=>Math.max(0,c-lo[i])),all=room.reduce((a,b)=>a+b,0)||1;cw=cw.map((c,i)=>c+s[i]-room[i]/all*Math.min(miss,all))}return cw};
 const table=t=>{const Z=9.6,pad=1.5,cw=widths(t),xs=cw.map((_,i)=>L+cw.slice(0,i).reduce((a,b)=>a+b,0)),isN=i=>(t.num||[]).includes(i);
  const row=(c,b)=>{set(Z,b);const ls=c.map((v,i)=>d.splitTextToSize(ok(v),cw[i]-2*pad)),h=Math.max(...ls.map(l=>l.length))*lh(Z)+2.4;if(y+h>B){page();if(!b&&t.head.some(Boolean))row(t.head,true)}set(Z,b);ls.forEach((l,i)=>l.forEach((s,j)=>d.text(s,isN(i)?xs[i]+cw[i]-pad:xs[i]+(i?pad:0),y+1.2+lh(Z)*(j+.76),isN(i)?{align:"right"}:undefined)));y+=h;line(y,b?.4:.12)};
  if(t.head.some(Boolean))row(t.head,true);t.rows.forEach(x=>row(x,false))};
 const bars=b=>{const m=Math.max(...b.bars.map(x=>x[1]),1),bw=W-52-28;b.bars.forEach(([n,v])=>{set(9.8);const l=d.splitTextToSize(ok(n),50),h=l.length*lh(9.8)+1.4;need(h);set(9.8);l.forEach((s,j)=>d.text(s,L,y+lh(9.8)*(j+.76)));if(v)d.rect(L+52,y+.7,Math.max(.6,v/m*bw),3.5,"F");d.text(nf(v)+ok(b.u||""),L+W,y+lh(9.8)*.76,{align:"right"});y+=h})};
 const ul=a=>a.forEach(x=>{set(10.8);const l=d.splitTextToSize(ok(x),W-6);l.forEach((s,j)=>{need(lh(10.8));set(10.8);if(!j)d.text("•",L+1,y+lh(10.8)*.76);d.text(s,L+6,y+lh(10.8)*.76);y+=lh(10.8)});y+=.8});
 r.b.forEach(b=>{head(b.h,b.table?16:b.sign?20:9);if(b.table)table(b.table);else if(b.bars)bars(b);else if(b.ul)ul(b.ul);else if(b.sign){y+=13;d.setLineWidth(.3);b.sign.forEach((s,i)=>{const x=L+i*(W/2+3),w=W/2-6;d.line(x,y,x+w,y);set(9.5);d.text(ok(s)+", name and time",x,y+4.6)});y+=8}else para(b.p,10.8)});
 head("What to do next",8);ul(r.act);y+=3;
 {set(8.8);const f=[r.foot,r.made+". "+(r.note||"")].filter(Boolean),h=f.reduce((t,s)=>t+d.splitTextToSize(ok(s),W).length*lh(8.8),0);need(h+3);line(y,.3);y+=1.5;f.forEach(s=>para(s,8.8))}
 const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);set(8.8);d.text(`${ok(r.title)}`,L,289);d.text(`Page ${i} of ${n}`,L+W,289,{align:"right"})}
 d.setProperties({title:`${r.title}, ${r.period}`,author:r.co,subject:r.lead,creator:"Outage desk"});return d}
/* ---------- Excel ---------- */
const TH={style:"thin",color:{argb:"FF999999"}},BK={style:"thin",color:{argb:"FF000000"}},FT={name:"Georgia",size:11,color:{argb:"FF000000"}};
function xlsx(r,Excel,more){
 const wb=new Excel.Workbook();wb.creator=r.co;wb.created=new Date(r.now||Date.now());wb.calcProperties={fullCalcOnLoad:true};
 const put=(ws,a,v,o={})=>{const c=ws.getCell(a);c.value=v;c.font={...FT,...(o.b?{bold:true}:{}),...(o.z?{size:o.z}:{})};c.alignment={vertical:"top",wrapText:o.wrap!==false,horizontal:o.right?"right":"left"};if(o.f)c.numFmt=o.f;if(o.line)c.border={bottom:o.line};return c};
 const setup=(ws,land)=>{ws.pageSetup={paperSize:9,orientation:land?"landscape":"portrait",fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.5,right:.5,top:.6,bottom:.6,header:.3,footer:.3}};ws.headerFooter={oddFooter:"&L"+r.title.replace(/&/g,"&&")+"&RPage &P of &N"}};
 /* sheet 1: the report as it reads */
 {const ws=wb.addWorksheet("Report");setup(ws);ws.views=[{showGridLines:false}];const C=Math.max(4,...r.b.map(b=>b.table?b.table.head.length:0));const wid=Array(C).fill(13);r.b.forEach(b=>b.table&&b.table.rows.concat([b.table.head]).forEach(x=>x.forEach((v,i)=>{wid[i]=Math.max(wid[i],Math.min(34,String(v==null?"":v).length+2))})));wid[0]=Math.max(wid[0],24);ws.columns=wid.map(w=>({width:w}));let n=1;
  const wide=(v,o={})=>{ws.mergeCells(n,1,n,C);put(ws,`A${n}`,v,o);const tw=wid.reduce((a,b)=>a+b,0)*.92*(11/(o.z||11));ws.getRow(n).height=Math.max(1,Math.ceil(String(v).length/tw))*(o.z||11)*1.42+3;n++};
  wide(r.title,{b:1,z:18});wide(r.period+". To: "+r.to+".");wide(r.lead,{z:12});n++;
  r.k.forEach(([v,l])=>{const x=Number(String(v).replace(/,/g,""));put(ws,`A${n}`,isFinite(x)&&v!==""?x:v,{b:1,z:13,f:isFinite(x)?(String(v).includes(".")?"#,##0.00":"#,##0"):undefined});ws.mergeCells(n,2,n,C);put(ws,`B${n}`,l);n++});
  r.b.forEach(b=>{n++;wide(b.h,{b:1,z:13});if(b.table){const t=b.table,N=t.num||[];if(t.head.some(Boolean)){t.head.forEach((h,i)=>put(ws,ws.getCell(n,i+1).address,h,{b:1,right:N.includes(i),line:BK}));n++}t.rows.forEach(x=>{x.forEach((v,i)=>{const q=N.includes(i)?Number(String(v).replace(/,/g,"")):NaN,is=N.includes(i)&&String(v).trim()!==""&&isFinite(q);put(ws,ws.getCell(n,i+1).address,is?q:v,{right:N.includes(i),line:TH,f:is?(String(v).includes(".")?"#,##0.00":"#,##0"):undefined})});ws.getRow(n).height=Math.max(1,...x.map((v,i)=>Math.ceil(String(v==null?"":v).length/(wid[i]*.92))))*15.5+2;n++})}
   else if(b.bars)b.bars.forEach(([l,v])=>{put(ws,`A${n}`,l,{line:TH});put(ws,`B${n}`,Math.round(v*100)/100,{right:1,line:TH,f:'#,##0'+(b.u?`"${b.u}"`:"")});n++});else if(b.ul)b.ul.forEach(x=>wide("• "+x));else if(b.sign)b.sign.forEach(x=>{n++;wide(x+" (name and time): ______________________________")});else wide(b.p)});
  n++;wide("What to do next",{b:1,z:13});r.act.forEach(x=>wide("• "+x));n++;if(r.foot)wide(r.foot);wide(r.made+". "+(r.note||""));ws.pageSetup.printArea=`A1:${ws.getColumn(C).letter}${n}`}
 if(more){const{s,D,R}=more,TZ=(D.cfg.tz||0)*6e4,x=r.x,outs=x.all,reps=x.rep,D2=t=>t==null?null:new Date(t+TZ),let2=(ws,i)=>ws.getColumn(i).letter;
  const grid=(name,head,rows,times,w)=>{const ws=wb.addWorksheet(name,{views:[{state:"frozen",ySplit:1}]});setup(ws,true);ws.columns=head.map((h,i)=>({width:w[i]||14}));head.forEach((h,i)=>put(ws,ws.getCell(1,i+1).address,h,{b:1,line:BK}));rows.forEach((q,j)=>q.forEach((v,i)=>{if(v==null||v==="")v=null;else if(times.includes(i))v=D2(v);put(ws,ws.getCell(j+2,i+1).address,v,{line:TH,f:times.includes(i)?"dd mmm yyyy hh:mm":typeof v==="number"&&i>0?"#,##0.##":undefined,wrap:false,right:typeof v==="number"&&i>0})}));ws.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,rows.length+1),column:head.length}};return ws};
  const m=outs.length,last=m+1,rng=c=>`Outages!$${c}$2:$${c}$${Math.max(2,last)}`;
  /* sheet 2: every figure, worked out again by Excel from sheet 3 */
  const F=wb.addWorksheet("Figures");setup(F);F.columns=[{width:46},{width:18},{width:62}];
  put(F,"A1","Figures, worked out by Excel from the Outages sheet",{b:1,z:14,wrap:false});put(F,"A3","You may change these",{b:1,line:BK});put(F,"B3",null,{line:BK});put(F,"C3",null,{line:BK});
  const now=D2(r.now),inp=[["Price of one kWh, in naira",D.cfg.rate,"The current price. Change it here and the sales figure follows."],["An outage counts when it is longer than this, in minutes",D.cfg.shortMin,"Shorter trips are listed but not counted. IEEE 1366 uses 5."],["Customers on the whole network",D.CUSTS,"Used for SAIFI and SAIDI."],["Time the report was written",now,"Used for outages that are still open."]];
  inp.forEach(([a,v,c],i)=>{put(F,`A${4+i}`,a);put(F,`B${4+i}`,v,{right:1,f:i===3?"dd mmm yyyy hh:mm":i===0&&D.cfg.quietRate?'"set in the desk"':"#,##0.##"});put(F,`C${4+i}`,c)});
  put(F,"A9","Results",{b:1,line:BK});put(F,"B9",null,{line:BK});put(F,"C9","How it is worked out",{b:1,line:BK});
  const res=[["Outages counted",`COUNTIF(${rng("R")},"Yes")`,x.big.length,"Unplanned, and longer than the number above","#,##0"],["Brief trips",`COUNTIFS(${rng("D")},"<>Planned work",${rng("P")},"<="&(B5+0.0005),${rng("I")},">0")`,x.brief.length,"Unplanned, that long or shorter","#,##0"],["Energy not supplied, kWh",`SUMIFS(${rng("Q")},${rng("D")},"<>Planned work")`,x.ens,"Load before the outage × hours off, all unplanned outages","#,##0"],["Sales affected, up to, in naira","B12*B4",x.ens*D.cfg.rate,"kWh × price. Some is bought later, so this is the most it could be.","#,##0"],["SAIFI, outages per customer",`SUMIFS(${rng("N")},${rng("R")},"Yes")/B6`,x.saifi,"Customers off, added up, ÷ all customers","0.00"],["SAIDI, minutes per customer",`SUMPRODUCT((${rng("R")}="Yes")*${rng("N")}*${rng("P")})/B6`,x.saidi,"Customers off × minutes, added up, ÷ all customers","#,##0.0"],["CAIDI, minutes per outage","IF(B14=0,0,B15/B14)",x.caidi,"SAIDI ÷ SAIFI","#,##0.0"]];
  res.forEach(([a,f,v,c,nfm],i)=>{put(F,`A${10+i}`,a,{line:TH});put(F,`B${10+i}`,m?{formula:f,result:v}:0,{right:1,f:nfm,line:TH});put(F,`C${10+i}`,c,{line:TH})});
  put(F,"A19","By feeder",{b:1,line:BK});put(F,"B19","kWh not supplied",{b:1,right:1,line:BK});put(F,"C19","Outages counted",{b:1,line:BK});
  D.F.forEach((f,i)=>{const n=20+i,e=x.un.filter(o=>o.f===f.code);put(F,`A${n}`,f.name,{line:TH});put(F,`B${n}`,m?{formula:`SUMIFS(${rng("Q")},${rng("B")},A${n},${rng("D")},"<>Planned work")`,result:e.reduce((t,o)=>t+D.kwh(o,r.now),0)}:0,{right:1,f:"#,##0",line:TH});put(F,`C${n}`,m?{formula:`COUNTIFS(${rng("B")},A${n},${rng("R")},"Yes")`,result:x.big.filter(o=>o.f===f.code).length}:0,{f:"#,##0",line:TH})});
  /* sheet 3: one row for each outage; minutes, kWh and the yes or no are formulas */
  const O=grid("Outages",R.OUT,R.outRows(outs,r.now),R.TIMES.out,[23,12,20,26,19,19,19,19,19,19,30,16,27,14,10,12,17,20,12]);
  outs.forEach((o,j)=>{const n=j+2,mi=D.mins(o,r.now);put(O,`P${n}`,{formula:`(IF(I${n}="",Figures!$B$7,I${n})-E${n})*1440`,result:mi},{right:1,f:"#,##0",line:TH});put(O,`Q${n}`,{formula:`O${n}*P${n}/60`,result:D.kwh(o,r.now)},{right:1,f:"#,##0",line:TH});put(O,`R${n}`,{formula:`IF(AND(D${n}<>"Planned work",ROUND(P${n},3)>Figures!$B$5),"Yes","No")`,result:o.type!=="planned"&&mi>D.cfg.shortMin?"Yes":"No"},{line:TH})});
  if(x.old.length)grid("Off from before",R.OUT,R.outRows(x.old,r.now),R.TIMES.out,[23,12,20,26,19,19,19,19,19,19,30,16,27,14,10,12,17,20,12]);
  grid("Customer reports",R.REP,R.repRows(s,reps),R.TIMES.rep,[11,19,15,13,24,12,19,34,19,19,23]);
  grid("Changes",R.LOG,R.logRows(s,r.from,Math.max(r.end,r.now+1)),R.TIMES.log,[19,20,23,58,40])}
 return wb}
/* reads a report page that is already on the screen, so its files say the same as the page */
function fromPage(a){const tx=e=>e?e.textContent.replace(/\s+/g," ").trim():"",b=[];let act=[];
 const all=[...a.querySelectorAll("h2,.bar,table,ul,p,.pf,ol")].filter(e=>!e.closest("header,footer,.foot,.kpi")&&!(e.tagName==="P"&&(e.classList.contains("lead")||e.closest("li,td")))&&!e.parentElement.closest("table,ul"));let cur=null;
 all.forEach(e=>{if(e.tagName==="H2"){cur={h:tx(e)};b.push(cur);return}if(!cur){cur={h:""};b.push(cur)}
  if(e.classList.contains("bar")){const q=tx(e.querySelector("em")),v=parseFloat(q.replace(/,/g,""))||0;if(cur.table||cur.ul)b.push(cur={h:""});(cur.bars=cur.bars||[]).push([tx(e.querySelector("span")),v]);cur.u=q.replace(/^[\d.,]+/,"");return}
  let nb=null;if(e.tagName==="TABLE"){const R=[...e.rows].map(r=>[...r.cells]),hd=R[0].every(c=>c.tagName==="TH"),N=R[0].map((c,i)=>c.classList.contains("num")?i:-1).filter(i=>i>=0),rows=(hd?R.slice(1):R).map(r=>r.map(tx)),head=hd?R[0].map(tx):R[0].map(()=>"");nb={table:{head,rows,num:N,w:head.map((h,i)=>Math.max(6,Math.min(34,Math.max(h.length*.9,...rows.map(r=>(r[i]||"").length)))))}}}
  else if(e.tagName==="UL"||e.tagName==="OL")nb={ul:[...e.children].map(tx)};else if(e.classList.contains("pf"))nb={sign:[...e.children].map(tx)};else if(tx(e))nb={p:tx(e)};
  if(!nb)return;if(cur.table||cur.bars||cur.ul||cur.p||cur.sign)b.push(cur={h:"",...nb});else Object.assign(cur,nb)});
 const i=b.findIndex(x=>/^what to do/i.test(x.h));if(i>=0){act=b[i].ul||[];b.splice(i,1)}
 return{b:b.filter(x=>x.bars||x.table||x.ul||x.p||x.sign),act,k:[...a.querySelectorAll(".kpi>div")].map(e=>[tx(e.querySelector("b")),tx(e.querySelector("span"))]),lead:tx(a.querySelector(".lead"))}}
return{html,pdf,xlsx,fromPage,esc}});
