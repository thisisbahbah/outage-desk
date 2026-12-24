/* Turns a bot message into what Telegram and WhatsApp expect. */
(function(root,make){const m=make();if(typeof module==="object"&&module.exports)module.exports=m;else root.Channels=m})(typeof self!=="undefined"?self:this,function(){
"use strict";
const cut=(s,n)=>s.length>n?s.slice(0,n-1)+"…":s;
const telegram=(chat,m)=>({chat_id:chat,text:m.t,disable_web_page_preview:true,...(m.b?{reply_markup:{inline_keyboard:m.b.length>3?m.b.map(([k,l])=>[{text:l,callback_data:k}]):[m.b.map(([k,l])=>({text:l,callback_data:k}))]}}:{})});
/* WhatsApp allows three buttons of 20 letters; more choices go in a list of up to ten, 24 letters each */
const whatsapp=(to,m)=>{const base={messaging_product:"whatsapp",recipient_type:"individual",to};
 if(!m.b)return{...base,type:"text",text:{preview_url:false,body:m.t}};
 if(m.b.length<=3)return{...base,type:"interactive",interactive:{type:"button",body:{text:cut(m.t,1024)},action:{buttons:m.b.map(([id,l])=>({type:"reply",reply:{id,title:cut(l,20)}}))}}};
 return{...base,type:"interactive",interactive:{type:"list",body:{text:cut(m.t,1024)},action:{button:"Choose",sections:[{title:"Choose one",rows:m.b.slice(0,10).map(([id,l])=>({id,title:cut(l,24)}))}]}}}};
/* a map pin becomes a place, to about ten metres */
const pin=l=>l&&isFinite(l.latitude)&&isFinite(l.longitude)?`Map pin ${(+l.latitude).toFixed(4)}, ${(+l.longitude).toFixed(4)}`:"";
/* a changed message counts as new if it now tells of danger; for any other, the bot asks for it again */
const CHANGED={t:"I cannot read a changed message. Please send it again."};
const readTelegram=u=>{const c=u.callback_query,e=u.message?null:u.edited_message,m=u.message||e;if(e&&!e.text&&!e.caption)return null;if(c&&c.message)return{id:u.update_id,chat:c.message.chat.id,priv:c.message.chat.type==="private",key:String(c.data||"").slice(0,12),text:"",cb:c.id};if(m&&m.chat)return{id:u.update_id,chat:m.chat.id,priv:m.chat.type==="private",ed:!!e,key:"",text:String(m.text||m.caption||pin(m.location)||"")};return null};
const readWhatsapp=p=>{const l=[];for(const e of p.entry||[])for(const c of e.changes||[])for(const m of(c.value||{}).messages||[]){const i=m.interactive||{},r=i.button_reply||i.list_reply;l.push({id:m.id,chat:m.from,key:r?String(r.id).slice(0,12):"",text:m.type==="text"?m.text.body:String((m[m.type]||{}).caption||pin(m.location)||"")})}return l};
return{CHANGED,telegram,whatsapp,readTelegram,readWhatsapp}});
