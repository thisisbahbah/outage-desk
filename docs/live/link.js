/* Links devices. Two ways:
   relay  = no server of our own. Each event is locked with a key that is only in the link, then passed on by three free services.
            One is enough, so the link still works when a network blocks the others. None of them can read what it carries.
   server = this site's own server, when it has one. Staff type the desk key. */
const NTFY="https://ntfy.sh",BROKERS=["wss://broker.hivemq.com:8884/mqtt","wss://broker.emqx.io:8084/mqtt"],enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s="";u.forEach(b=>s+=String.fromCharCode(b));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
/* just enough of MQTT, a message protocol, to publish and to listen */
function mqtt(url,topic,heard,state){
 const S=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]},pkt=(t,b)=>{const l=[];let n=b.length;do{let d=n%128;n=Math.floor(n/128);if(n)d|=128;l.push(d)}while(n);const u=new Uint8Array(1+l.length+b.length);u[0]=t;u.set(l,1);u.set(b,1+l.length);return u};
 let ws,buf,ping,again,off=false;const me={up:false,send(t){if(me.up)ws.send(pkt(0x30,[...S(topic),...enc.encode(t)]))},close(){off=true;clearTimeout(again);clearInterval(ping);if(ws)ws.close()}};
 const go=()=>{buf=new Uint8Array(0);try{ws=new WebSocket(url,"mqtt")}catch(e){return}ws.binaryType="arraybuffer";
  ws.onopen=()=>ws.send(pkt(0x10,[...S("MQTT"),4,2,0,60,...S("od"+uid())]));
  ws.onmessage=e=>{const a=new Uint8Array(e.data),b=new Uint8Array(buf.length+a.length);b.set(buf);b.set(a,buf.length);buf=b;
   for(;;){let n=0,i=1,m=1,d;do{if(i>=buf.length)return;d=buf[i++];n+=(d&127)*m;m*=128}while(d&128);if(buf.length<i+n)return;const t=buf[0]>>4,p=buf.slice(i,i+n);buf=buf.slice(i+n);
    if(t===2){if(p[1]===0)ws.send(pkt(0x82,[0,1,...S(topic),0]));else ws.close()}else if(t===9){me.up=true;clearInterval(ping);ping=setInterval(()=>{try{ws.send(pkt(0xc0,[]))}catch(e){}},40000);state(me)}else if(t===3){const k=(p[0]<<8)+p[1];heard(dec.decode(p.slice(2+k)))}}};
  ws.onclose=()=>{const was=me.up;me.up=false;clearInterval(ping);if(!off){again=setTimeout(go,5000);if(was)state(me)}};ws.onerror=()=>{}};
 go();return me}
const link={mode:"",code:"",es:null,key:null,topic:"",out:[],busy:false,rev:"",txt:"",ntfy:"",mq:[],
 get msg(){if(this.mode==="relay"){const up=this.ntfy==="up"||this.mq.some(m=>m.up);return up?"Linked.":this.ntfy===""&&!this.mq.length?"Linking…":"No link. Trying again."}return this.txt},
 async keys(code){const h=new Uint8Array(await crypto.subtle.digest("SHA-512",enc.encode("outage-desk/1/"+code)));this.topic="od"+Array.from(h.slice(0,14),b=>b.toString(16).padStart(2,"0")).join("");this.key=await crypto.subtle.importKey("raw",h.slice(32,64),"AES-GCM",false,["encrypt","decrypt"])},
 async lock(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},this.key,enc.encode(JSON.stringify(o)))),u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);return b64(u)},
 async open(s){const u=un64(s);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:u.slice(0,12)},this.key,u.slice(12))))},
 address(){return location.href.split("#")[0]+"#join-"+this.code},
 async start(code){this.stop(true);this.code=code||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>"abcdefghijkmnpqrstuvwxyz23456789"[b%32]).join("");this.mode="relay";me.link={code:this.code};saveMe();render();
  await this.keys(this.code);const topic="outage-desk/"+this.topic;this.mq=BROKERS.map(u=>mqtt(u,topic,t=>this.take(t),m=>{if(m.up){this.hello(m)}render()}));this.listen();render()},
 async take(t){try{const o=await this.open(t);if(Array.isArray(o))merge(o);else if(o&&o.hello&&o.from!==this.who)this.answer()}catch(e){}},
 who:uid(),
 /* a device that has just joined, or come back, says hello and sends what it has; the others send what they have */
 async hello(m){m.send(await this.lock({hello:1,from:this.who}));for(const l of this.parts(this.recent(),60))m.send(await this.lock(l))},
 answer(){clearTimeout(this.a);this.a=setTimeout(async()=>{for(const l of this.parts(this.recent(),60)){const t=await this.lock(l);this.mq.forEach(m=>m.send(t))}},200+Math.random()*600)},
 parts(l,n){const r=[];for(let i=0;i<l.length;i+=n)r.push(l.slice(i,i+n));return r},
 /* open work and the last two days; the sample month is never sent */
 recent(){const t=now()-2*D.DAY,open=new Set(S.out.filter(D.isOpen).map(o=>o.id)),rep=new Set(S.rep.filter(r=>r.done==null).map(r=>r.n));return EV.filter(e=>!e.id.startsWith("smp-")&&(e.t>t||open.has(e.o)||rep.has(e.n)))},
 async listen(){const at=this.topic,go=ok=>{const n=ok?"up":"down";if(at===this.topic&&this.ntfy!==n){this.ntfy=n;render()}};
  try{const r=await fetch(`${NTFY}/${at}/json?poll=1&since=all`);if(!r.ok)throw 0;for(const l of(await r.text()).split("\n"))if(l.trim()){const m=JSON.parse(l);if(m.event==="message")await this.take(m.message)}}catch(e){}
  if(at!==this.topic||this.mode!=="relay")return;this.out=this.recent();await this.flush();if(at!==this.topic||this.mode!=="relay")return;
  this.es=new EventSource(`${NTFY}/${at}/sse?since=2m`);this.es.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.event==="message")this.take(m.message)}catch(_){}};this.es.onopen=()=>this.out.length?this.flush():0;this.es.onerror=()=>go(false);this.mark=go;if(!this.out.length)go(true)},
 async send(l){if(!this.mode||!l.length)return;this.out.push(...l);this.flush();if(this.mode==="relay"&&this.key){const t=await this.lock(l.length>80?this.recent().slice(-80):l);this.mq.forEach(m=>m.send(t))}},
 async flush(){if(this.busy||!this.out.length)return;this.busy=true;
  try{while(this.out.length){if(this.mode==="server"){const l=this.out.slice(0,200);const r=await api("events",{method:"POST",body:JSON.stringify({events:l}),staff:true});if(!r.ok)throw new Error();this.out.splice(0,l.length)}
   else if(this.mode==="relay"){let n=0,z=0;/* these services carry 4,096 bytes a message, and locking adds a third */for(;n<this.out.length;n++){const b=enc.encode(JSON.stringify(this.out[n])).length+1;if(n&&z+b>2900)break;z+=b}const r=await fetch(`${NTFY}/${this.topic}`,{method:"POST",body:await this.lock(this.out.slice(0,n))});if(!r.ok)throw new Error("relay "+r.status);this.out.splice(0,n)}else break}
   if(this.mode==="relay"&&this.mark)this.mark(true);if(this.mode==="server"&&/Waiting/.test(this.txt)){this.txt="Linked to the server.";render()}}
  catch(e){if(this.mode==="relay"){if(this.ntfy!=="down"){this.ntfy="down";render()}}else{this.txt="Waiting to send. It will go when the network is back.";render()}clearTimeout(this.t);this.t=setTimeout(()=>this.flush(),this.mode==="relay"?20000:6000)}
  this.busy=false},
 stop(q){if(this.es)this.es.close();this.mq.forEach(m=>m.close());this.mq=[];this.es=null;this.mark=null;this.ntfy="";clearTimeout(this.t);clearTimeout(this.p);clearTimeout(this.a);this.mode="";this.txt="";this.out=[];if(!q){me.link=null;saveMe();render()}},
 /* ---------- our own server ---------- */
 async server(key){me.key=key;const r=await api("events?since=",{staff:true}).catch(()=>null);if(r&&r.status===401){me.key="";saveMe();return"That key was not accepted."}if(!r||!r.ok)return"The server did not answer. Try again.";
  const j=await r.json();tune(j.now);this.stop(true);me.link=null;saveMe();this.mode="server";this.lost=0;this.txt="Linked to the server.";this.rev=j.rev;const have=new Set(j.events.map(e=>e.id));merge(j.events);this.send(EV.filter(e=>!have.has(e.id)&&!e.id.startsWith("smp-")));this.poll();render();return""},
 async poll(){clearTimeout(this.p);if(this.mode!=="server")return;try{const r=await api("events?since="+encodeURIComponent(this.rev),{staff:true});if(!r.ok)throw 0;const j=await r.json(),was=this.lost;this.lost=0;tune(j.now);this.rev=j.rev;merge(j.events);if(was||(this.txt!=="Linked to the server."&&!this.out.length)){if(!this.out.length)this.txt="Linked to the server.";render()}}catch(e){this.txt="Lost touch with the server. Trying again.";if(!this.lost){this.lost=now();render()}}this.p=setTimeout(()=>this.poll(),document.hidden?15000:4000)}};
/* the site's own server, if it has one */
const srv={on:false,ready:Promise.resolve(),base:CFG.server||""};
const api=(p,o={})=>fetch(`${srv.base}/api/${p}`,{cache:"no-store",signal:window.AbortSignal&&AbortSignal.timeout?AbortSignal.timeout(15e3):undefined,...o,headers:{...(o.body?{"Content-Type":"application/json"}:{}),...(o.staff?{"X-Desk-Key":me.key}:{})}});
const remote={
 async report(f){const r=await api("report",{method:"POST",body:JSON.stringify(f)});if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||"");return r.json()},
 async look(n,pg){const r=await api(`report/${n}${pg?"?pg=1":""}`);return r.ok?r.json():null},
 async news(place,pg){const r=await api("public"+(pg?"?pg=1":""));const l=(await r.json()).notices;return l.filter(x=>!place||(x.f===D.PF[place]&&!x.part&&(!x.area||x.area===place)))}};
/* staff devices hold the whole record; a customer's device on a site with a server asks the server */
const cust=()=>srv.on&&link.mode!=="server"?remote:local;
