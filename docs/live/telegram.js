/* The Telegram bot, run by this page. It answers while the page is open on the control room's computer.
   The token stays on this device. It is never put in a link or sent to the other devices. */
const tg={on:false,msg:"",name:"",ctl:null,busy:Promise.resolve(),count:0,
 get s(){return me.tg||(me.tg={token:"",offset:0,chats:{}})},
 call(m,b,sig){return fetch(`https://api.telegram.org/bot${this.s.token}/${m}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b||{}),signal:sig}).then(r=>r.json())},
 async start(token){if(token)this.s.token=token.trim();if(!/^\d{6,}:[\w-]{30,}$/.test(this.s.token)){this.msg="That is not a bot token. BotFather gives one like 123456:ABC…";return render()}
  this.msg="Connecting…";render();try{const j=await this.call("getMe");if(!j.ok){this.msg="Telegram did not accept that token.";return render()}this.name=j.result.username;const w=await this.call("getWebhookInfo");if(w.ok&&w.result.url){this.msg="This bot is already run by a server. Use it there, or remove its webhook first.";return render()}
   this.on=true;this.s.run=1;saveMe();this.msg="";render();this.loop()}catch(e){this.msg="Telegram could not be reached from this network.";render()}},
 stop(forget){this.on=false;if(this.ctl)this.ctl.abort();if(forget)me.tg=null;else if(me.tg)me.tg.run=0;saveMe();this.msg="";render()},
 async loop(){while(this.on){try{this.ctl=new AbortController();const j=await this.call("getUpdates",{offset:this.s.offset,timeout:25,allowed_updates:["message","edited_message","callback_query"]},this.ctl.signal);
   if(!j.ok){this.msg=j.error_code===409?"Another page is running this bot. Close it there first.":"Telegram said: "+(j.description||"no");render();await new Promise(r=>setTimeout(r,8000));continue}if(this.msg){this.msg="";render()}
   for(const u of j.result){this.s.offset=u.update_id+1;await this.one(Channels.readTelegram(u))}saveMe()}catch(e){if(!this.on)return;this.msg="Lost touch with Telegram. Trying again.";render();await new Promise(r=>setTimeout(r,5000))}}},
 async one(m){if(!m||!m.priv)return;const c=this.s.chats,s=c[m.chat]||(c[m.chat]=bot.fresh("telegram"));s.at=now();if(m.cb)this.call("answerCallbackQuery",{callback_query_id:m.cb});if(!m.text&&!m.key)return this.send(m.chat,{t:"Please send words, or press a button."});
  if(m.ed&&!makeBot(D).hot(m.text))return this.send(m.chat,Channels.CHANGED);
  const out=await botFor("telegram").say(s,m.text,m.key);for(const x of out)await this.send(m.chat,x);this.count++;saveMe();render()},
 send(chat,x){return this.call("sendMessage",Channels.telegram(chat,x)).catch(()=>{})},
 /* the control room has told customers: message everyone whose report belongs to that outage */
 async told(){for(const[id,s]of Object.entries(this.s.chats)){const x=due(s);if(x)await this.send(id,x)}saveMe()}};
const botFor=ch=>makeBot(D)({...local,report:f=>local.report({ch,...f})}),bot=botFor("chat");
/* the “is your own power back?” message, once for each report */
function due(s){if(!s||!s.last||s.told)return null;const r=S.byR[s.last],o=D.evOf(S,r);return r&&(r.done==null||r.auto)&&o&&o.told!=null?bot.restored(s,o,r,now()):null}
