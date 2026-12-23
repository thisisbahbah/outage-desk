/* Turns the sample month into events, with customer reports to match. The last sample day is always yesterday. */
(function(root,make){if(typeof module==="object"&&module.exports)module.exports=make;else root.makeSample=make})(typeof self!=="undefined"?self:this,function(D,rows){
return function(now){const{MIN,DAY,H}=D,ev=[],end=D.day0(D.ymd(now)),last=Date.parse("2027-02-01T00:00:00Z");let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];let n=0,no=210000;
 const add=(t,k,x,by)=>ev.push({id:"smp-"+String(++n).padStart(5,"0"),t:Math.min(t,now-MIN),by:by||"Control room",k,...x});
 const rep=(t,x,f)=>{no+=1+Math.floor(rnd()*400);add(t,"rep",{n:no,ch:pick(["web","web","chat","phone","phone","telegram","whatsapp","whatsapp","partner"]),neigh:pick(["Yes","Yes","No","Not sure"]),note:"",of:0,...x,f},"Customer");return no};
 rows.forEach(([f,type,cause,loc,at,min,send,find,cust,kw],i)=>{const off=end-(last-Date.parse(at.replace(" ","T")+":00Z")),o="smp-o"+String(i+1).padStart(2,"0"),on=off+min*MIN,pl=D.PLACES.filter(p=>p[1]===f).map(p=>p[0]),area=type==="local"?pl[i%pl.length]:"",rel=type==="supply"?D.RELAYS[2]:type==="local"?D.RELAYS[3]:type==="planned"?D.RELAYS[4]:cause==="C03"||cause==="C05"?D.RELAYS[0]:D.RELAYS[1];
  add(off+2*MIN,"off",{o,f,area,type,relay:rel,at:off,kw,cust,note:""});
  const st=(s,at2,d)=>add(at2+MIN,"step",{o,s,at:at2,loc:"",cause:"",...d});
  if(send!=null){st("sent",off+send*MIN);if(find!=null){st("found",off+(send+find)*MIN,{loc,cause});st("clear",Math.max(off+(send+find+1)*MIN,on-4*MIN))}else if(cause==="C11")st("found",off+(send+10)*MIN,{loc:"",cause}),st("clear",on-2*MIN);else st("found",on-20*MIN,{loc:"",cause:""}),st("clear",on-5*MIN)}
  if(min>0){st("on",on);st("told",on+(5+Math.floor(rnd()*6))*MIN)}else{st("on",off);st("told",off+3*MIN)}
  if(min>20&&type!=="planned"){const c=type==="local"?2+Math.floor(rnd()*3):Math.min(9,3+Math.floor(cust/500));for(let j=0;j<c;j++)rep(off+(6+Math.floor(rnd()*Math.max(4,min-8)))*MIN,{kind:"nopower",place:area||pick(pl)},f)}});
 [[3,"CDR","Wire hanging near the gate",1],[12,"OLV","Sparks on the pole by the junction",2],[24,"FIG","Branch on the line behind the hall",7]].forEach(([d,f,note,w])=>{const t=end-(31-d)*DAY+10*H+17*MIN,p=D.PLACES.find(x=>x[1]===f)[0],m=rep(t,{kind:"danger",place:p,note,neigh:""},f);add(t+w*MIN,"seen",{n:m});add(t+95*MIN,"done",{n:m,how:"Crew went and made it safe"})});
 for(let d=1;d<31;d+=2){const t=end-(31-d)*DAY+(8+Math.floor(rnd()*11))*H,p=pick(D.PLACES),k=rnd()<.65?"nocredit":"request",m=rep(t,{kind:k,place:p[0],neigh:"",note:k==="request"?pick(D.REQS):""},p[1]);if(k==="request"&&d<27)add(t+26*H,"done",{n:m,how:"Customer Service called back"})}
 return ev.map(D.clean).filter(Boolean)}});
