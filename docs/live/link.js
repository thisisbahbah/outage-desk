/* Links devices. Two ways:
   relay  = no server of our own. Events are locked with a key that is only in the link, then passed through ntfy.sh, which cannot read them.
   server = this site's own server, when it has one. Staff type the desk key. */
const RELAY="https://ntfy.sh",enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s="";u.forEach(b=>s+=String.fromCharCode(b));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const link={mode:"",msg:"",code:"",es:null,key:null,topic:"",out:[],busy:false,rev:"",
 async keys(code){const h=new Uint8Array(await crypto.subtle.digest("SHA-512",enc.encode("outage-desk/1/"+code)));this.topic="od"+Array.from(h.slice(0,14),b=>b.toString(16).padStart(2,"0")).join("");this.key=await crypto.subtle.importKey("raw",h.slice(32,64),"AES-GCM",false,["encrypt","decrypt"])},
 async lock(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},this.key,enc.encode(JSON.stringify(o)))),u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);return b64(u)},
 async open(s){const u=un64(s);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:u.slice(0,12)},this.key,u.slice(12))))},
 address(){return location.href.split("#")[0]+"#join-"+this.code},
 async start(code,host){this.stop(true);this.code=code||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>"abcdefghijkmnpqrstuvwxyz23456789"[b%32]).join("");this.mode="relay";this.msg="Linking…";me.link={code:this.code};saveMe();render();
  try{await this.keys(this.code);await this.catchUp();this.listen();if(host||EV.length)this.share();this.msg="Linked."}catch(e){this.msg="No link yet. Trying again."}render()},
 /* what other devices sent in the last twelve hours */
 async catchUp(){const r=await fetch(`${RELAY}/${this.topic}/json?poll=1&since=all`);if(!r.ok)throw new Error("relay "+r.status);for(const l of(await r.text()).split("\n"))if(l.trim())await this.take(JSON.parse(l))},
 async take(m){if(m.event!=="message"||!m.message)return;try{const o=await this.open(m.message);if(Array.isArray(o))merge(o)}catch(e){}},
 listen(){this.es=new EventSource(`${RELAY}/${this.topic}/sse`);this.es.onmessage=e=>{try{this.take(JSON.parse(e.data))}catch(_){}};this.es.onopen=()=>{if(this.mode==="relay"&&this.msg!=="Linked."){this.msg="Linked.";this.catchUp().catch(()=>{});render()}this.flush()};this.es.onerror=()=>{if(this.mode==="relay"&&this.msg!=="No link. Trying again."){this.msg="No link. Trying again.";render()}}},
 /* a new device needs what is already here: open work and the last two days, not the sample month */
 share(){const t=now()-2*D.DAY,open=new Set(S.out.filter(D.isOpen).map(o=>o.id)),rep=new Set(S.rep.filter(r=>r.done==null).map(r=>r.n));this.send(EV.filter(e=>!e.id.startsWith("smp-")&&(e.t>t||open.has(e.o)||rep.has(e.n))))},
 send(l){if(!this.mode||!l.length)return;this.out.push(...l);this.flush()},
 async flush(){if(this.busy||!this.out.length)return;this.busy=true;
  try{while(this.out.length){if(this.mode==="server"){const l=this.out.slice(0,200);const r=await api("events",{method:"POST",body:JSON.stringify({events:l}),staff:true});if(!r.ok)throw new Error();this.out.splice(0,l.length)}
   else if(this.mode==="relay"){let n=0,z=0;while(n<this.out.length&&z<2300){z+=JSON.stringify(this.out[n]).length+1;n++}const r=await fetch(`${RELAY}/${this.topic}`,{method:"POST",body:await this.lock(this.out.slice(0,n))});if(!r.ok)throw new Error("relay "+r.status);this.out.splice(0,n)}else break}
   if(/Waiting/.test(this.msg)){this.msg="Linked.";render()}}catch(e){this.msg="Waiting to send. It will go when the network is back.";render();clearTimeout(this.t);this.t=setTimeout(()=>this.flush(),6000)}
  this.busy=false},
 stop(q){if(this.es)this.es.close();this.es=null;clearTimeout(this.t);clearTimeout(this.p);this.mode="";this.msg="";this.out=[];if(!q){me.link=null;saveMe();render()}},
 /* ---------- our own server ---------- */
 async server(key){me.key=key;const r=await api("events?since=",{staff:true}).catch(()=>null);if(!r||r.status===401){me.key="";saveMe();return"That key was not accepted."}if(!r.ok)return"The server did not answer. Try again.";
  const j=await r.json();this.stop(true);me.link=null;saveMe();this.mode="server";this.msg="Linked to the server.";this.rev=j.rev;const have=new Set(j.events.map(e=>e.id));merge(j.events);this.send(EV.filter(e=>!have.has(e.id)&&!e.id.startsWith("smp-")));this.poll();render();return""},
 async poll(){clearTimeout(this.p);if(this.mode!=="server")return;try{const r=await api("events?since="+encodeURIComponent(this.rev),{staff:true});if(r.ok){const j=await r.json();this.rev=j.rev;merge(j.events);if(this.msg!=="Linked to the server."&&!this.out.length){this.msg="Linked to the server.";render()}}}catch(e){this.msg="Lost touch with the server. Trying again.";render()}this.p=setTimeout(()=>this.poll(),document.hidden?15000:4000)}};
/* the site's own server, if it has one */
const srv={on:false,base:CFG.server||""};
const api=(p,o={})=>fetch(`${srv.base}/api/${p}`,{cache:"no-store",...o,headers:{...(o.body?{"Content-Type":"application/json"}:{}),...(o.staff?{"X-Desk-Key":me.key}:{})}});
const remote={
 async report(f){const r=await api("report",{method:"POST",body:JSON.stringify(f)});if(!r.ok)throw new Error();return r.json()},
 async look(n,pg){const r=await api(`report/${n}${pg?"?pg=1":""}`);return r.ok?r.json():null},
 async news(place,pg){const r=await api("public"+(pg?"?pg=1":""));const l=(await r.json()).notices;return l.filter(x=>!place||(x.f===D.PF[place]&&!x.part&&(!x.area||x.area===place)))}};
/* staff devices hold the whole record; a customer's device on a site with a server asks the server */
const cust=()=>srv.on&&link.mode!=="server"?remote:local;
