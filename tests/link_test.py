"""Two devices: through the relay (played by a stand-in for ntfy.sh), through the server, and the Telegram bot run by the page."""
import asyncio,sys,os,re,json,subprocess,time,http.server,threading,functools,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.normpath(os.path.join(HERE,'..')); SH=os.path.join(OUT,'test-output','screens',''); os.makedirs(SH,exist_ok=True); ok=bad=0; MODE={'ntfy':1,'mqtt':0}
def T(n,c,x=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n,x)
topics={}; clients=[]; raw=[]
class N(http.server.BaseHTTPRequestHandler):       # a small copy of ntfy: publish, poll and stream
    protocol_version='HTTP/1.1'
    def log_message(s,*a): pass
    def hd(s,t,n=None): s.send_response(200); s.send_header('Access-Control-Allow-Origin','*'); s.send_header('Access-Control-Allow-Headers','*'); s.send_header('Content-Type',t); s.send_header('Content-Length',str(n)) if n is not None else s.send_header('Connection','close'); s.end_headers()
    def do_OPTIONS(s): s.hd('text/plain',0)
    def do_POST(s):
        t=s.path.strip('/'); b=s.rfile.read(int(s.headers['Content-Length'])).decode(); assert len(b)<=4096,len(b); raw.append(b)
        m={'id':'m%d'%len(raw),'time':int(time.time()),'event':'message','topic':t,'message':b}; topics.setdefault(t,[]).append(m)
        for w in [c for c in clients if c[0]==t]: w[1].append(m)
        o=json.dumps(m).encode(); s.hd('application/json',len(o)); s.wfile.write(o)
    def do_GET(s):
        u=urllib.parse.urlparse(s.path); t,k=u.path.strip('/').split('/')
        if k=='json': o='\n'.join(json.dumps(m) for m in topics.get(t,[])).encode()+b'\n'; s.hd('application/x-ndjson',len(o)); s.wfile.write(o); return
        s.hd('text/event-stream'); q=[]; clients.append((t,q)); s.wfile.write(b'event: open\ndata: {"event":"open"}\n\n'); s.wfile.flush(); s.close_connection=True
        try:
            while True:
                while q: s.wfile.write(('data: '+json.dumps(q.pop(0))+'\n\n').encode()); s.wfile.flush()
                time.sleep(.05)
        except Exception: pass
rl=http.server.ThreadingHTTPServer(('127.0.0.1',0),N); rl.daemon_threads=True; threading.Thread(target=rl.serve_forever,daemon=True).start(); RELAY=f'http://127.0.0.1:{rl.server_port}'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def translate_path(s,p):
        return super().translate_path(p)
    def do_GET(s):
        if s.path.split('?')[0]=='/live/link.js': b=open(OUT+'/docs/live/link.js',encoding='utf-8').read().replace('https://ntfy.sh',RELAY if MODE['ntfy'] else 'http://127.0.0.1:9').encode(); s.send_response(200); s.send_header('Content-Type','text/javascript'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
st=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=OUT+'/docs')); threading.Thread(target=st.serve_forever,daemon=True).start(); BASE=f'http://127.0.0.1:{st.server_port}'
peers=[]
def broker(ws):                       # a small stand-in for an MQTT broker
    if not MODE['mqtt']: asyncio.ensure_future(ws.close()); return
    def on(m):
        k=m[0]>>4
        if k==1: ws.send(b'\x20\x02\x00\x00')
        elif k==8: peers.append(ws); ws.send(b'\x90\x03\x00\x01\x00')
        elif k==12: ws.send(b'\xd0\x00')
        elif k==3:
            raw.append(m.decode('latin-1'))
            for p in peers:
                if p is not ws and p.url==ws.url:
                    # in two pieces, as a network may deliver it
                    p.send(m[:7]); p.send(m[7:])
    ws.on_message(on)
async def wait(pg,js,ms=8000):
    try: await pg.wait_for_function(js,timeout=ms); return True
    except Exception: return False
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch(); errs=[]
        async def dev(w=1280,h=800):
            cx=await br.new_context(viewport={'width':w,'height':h}); await cx.route_web_socket(re.compile(r'^wss://broker'),broker); pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300])); return cx,pg
        # ---- relay
        a,A=await dev(); await A.goto(BASE+'/live/index.html#setup'); await A.evaluate("me.name='Room';ACT.sample()"); await A.evaluate("add('off',{o:'open-0001',f:'PLM',type:'feeder',at:now()-6e5,kw:100,cust:5})"); await A.click('text=Make a link'); T('linked',await wait(A,"link.msg==='Linked.'")); url=await A.evaluate('link.address()'); T('link carries the code',re.search(r'#join-[a-z0-9]{16}$',url),url)
        T('scan code drawn',await A.evaluate("document.querySelectorAll('.qr2 svg path').length>0")); await A.screenshot(path=SH+'link.png',full_page=True)
        b,B=await dev(390,844); await B.goto(url); T('phone sees the open outage',await wait(B,"S.out.some(o=>o.id==='open-0001')")); T('the sample month is not sent',await B.evaluate("EV.filter(e=>e.id.startsWith('smp-')).length")==0); T('code leaves the address bar','join' not in await B.evaluate('location.href'))
        await B.evaluate("jump('home')"); await B.fill('#in-q','Cedar Court'); await B.click('.find button'); await B.click('text=My light is off. Report it'); await B.click('[data-a="set:credit:Yes"]'); await B.click('[data-a="set:neigh:Yes"]'); await B.click('button.w'); n=await B.evaluate('me.mine[0]')
        T('the room gets the report',await wait(A,f"!!S.byR[{n}]")); await A.evaluate("add('off',{o:'open-0002',f:'CDR',type:'feeder',at:now()-6e4,kw:100,cust:5})"); T('the phone sees the outage',await wait(B,"S.out.some(o=>o.id==='open-0002')"))
        T('the relay sees no words',not any(re.search('Cedar|nopower|Room',x) for x in raw)); T('nothing over the size limit',max(map(len,raw))<=4096,max(map(len,raw))); n0=len(raw)
        c,C=await dev(); await C.goto(BASE+'/live/index.html#join-aaaaaaaaaaaaaaaa'); await C.wait_for_timeout(700); T('another code sees nothing',await C.evaluate('S.out.length')==0)
        await B.reload(); T('still linked after a reload',await wait(B,"link.msg==='Linked.'&&S.out.length>=2"))
        # ---- the same link when the network blocks ntfy
        MODE.update(ntfy=0,mqtt=1); e1,E1=await dev(); await E1.goto(BASE+'/live/index.html#setup'); await E1.evaluate("me.name='Room'"); await E1.evaluate("add('off',{o:'mq-0001',f:'PLM',type:'feeder',at:now()-6e5,kw:100,cust:5})"); await E1.click('text=Make a link'); T('brokers only: linked',await wait(E1,"link.msg==='Linked.'&&link.ntfy==='down'"),await E1.evaluate('link.msg+link.ntfy')); u2=await E1.evaluate('link.address()')
        e2,E2=await dev(390,844); await E2.goto(u2); T('brokers only: the new phone gets what is open',await wait(E2,"S.out.some(o=>o.id==='mq-0001')")); await E2.evaluate("local.report({kind:'danger',place:'Cedar Close',f:'CDR',note:'test'})"); T('brokers only: the report arrives',await wait(E1,"S.rep.length===1")); T('brokers see no words',not any(re.search('Cedar|danger|Room',x) for x in raw[n0:]))
        await e1.close(); await e2.close(); MODE.update(ntfy=1,mqtt=0)
        # ---- telegram run by the page
        sent=[]; queue=[]
        async def tgm(route):
            m=route.request.url.split('/')[-1]; body=json.loads(route.request.post_data or '{}')
            if m=='getMe': r={'ok':True,'result':{'username':'sample_power_bot'}}
            elif m=='getWebhookInfo': r={'ok':True,'result':{'url':''}}
            elif m=='getUpdates':
                for _ in range(20):
                    l=[u for u in queue if u['update_id']>=body.get('offset',0)]
                    if l: break
                    await asyncio.sleep(.05)
                r={'ok':True,'result':l}
            else: sent.append((m,body)); r={'ok':True,'result':{}}
            try: await route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},content_type='application/json',body=json.dumps(r))
            except Exception: pass
        await a.route('https://api.telegram.org/**',tgm); await A.evaluate("jump('setup')"); await A.fill('#in-tg','123456789:'+'A'*35); await A.click('text=Start the bot'); T('bot runs',await wait(A,"tg.on&&tg.name==='sample_power_bot'"))
        async def u(i,**k):
            queue.append({'update_id':i,'edited_message':{'chat':{'id':9,'type':'private'},'text':k['e']}} if 'e' in k else {'update_id':i,'message':{'chat':{'id':9,'type':'private'},'text':k['t']}} if 't' in k else {'update_id':i,'callback_query':{'id':str(i),'data':k['k'],'message':{'chat':{'id':9,'type':'private'}}}}); c0=len([s for s in sent if s[0]=='sendMessage'])
            for _ in range(80):
                await asyncio.sleep(.05); l=[s for s in sent if s[0]=='sendMessage']
                if len(l)>c0: return l[-1][1]['text']
            return ''
        T('asks where','Which estate' in await u(1,t='no light')); r=await u(2,t='Cedar Court'); T('knows the outage','We already know' in r,r); num=re.search(r'\d{6}',r).group()
        T('telegram report reaches the phone too',await wait(B,f'!!S.byR[{num}]')); T('token is not shared',not await B.evaluate("JSON.stringify(EV).includes('AAAA')||!!(me.tg&&me.tg.token)"))
        c0=len(sent); await A.evaluate("add('step',{o:'open-0002',s:'on',at:now()});add('step',{o:'open-0002',s:'told',at:now()})"); await A.wait_for_timeout(700); l=[s[1]['text'] for s in sent[c0:] if s[0]=='sendMessage']; T('told once that power is back',len(l)==1 and 'Is your own power back' in l[0],l)
        T('a changed message is asked for again','cannot read a changed message' in await u(30,e='no light o')); r=await u(31,e='wire don fall'); T('unless it tells of danger','Where is it' in r and await A.evaluate("S.rep.some(r=>r.kind==='danger'&&r.note==='wire don fall')"),r)
        await A.click('text=Stop the bot') if await A.is_visible('text=Stop the bot') else None
        # ---- the server
        import tempfile,socket; q=socket.socket(); q.bind(('127.0.0.1',0)); PT=q.getsockname()[1]; q.close(); env={**os.environ,'DESK_KEY':'test-desk-key','DATA':tempfile.mkdtemp(),'PORT':str(PT)}; sp=subprocess.Popen(['node','serve.mjs'],cwd=OUT,env=env,stdout=subprocess.DEVNULL); import atexit; atexit.register(sp.kill)
        await asyncio.sleep(1.2); X=f'http://127.0.0.1:{PT}/live/index.html'; d,Dk=await dev(); e,Ph=await dev(390,844)
        await Dk.goto(X+'#setup'); T('finds the server',await wait(Dk,"srv.on")); await Dk.fill('#in-srv','nope-nope'); await Dk.click('text=Open the shared desk'); T('wrong key refused',await wait(Dk,"document.body.innerText.includes('That key was not accepted')")); await Dk.fill('#in-srv','test-desk-key'); await Dk.click('text=Open the shared desk'); T('server linked',await wait(Dk,"link.mode==='server'"))
        await Ph.goto(X+'#report'); await wait(Ph,'srv.on'); await Ph.fill('#in-place','Olive Way'); await Ph.click('[data-a="set:kind:danger"]'); await Ph.fill('#in-place','Olive Way'); await Ph.fill('#in-note','Sparks on the pole'); await Ph.click('button.w'); T('phone gets a number',await wait(Ph,"!!(ui.done&&ui.done.n)")); T('the phone does not hold the record',await Ph.evaluate('EV.length')==0)
        await Dk.evaluate("me.name='Room';saveMe();jump('desk')"); T('danger shows at the desk',await wait(Dk,"document.body.innerText.includes('Sparks on the pole')")); await Dk.screenshot(path=SH+'server_desk.png',full_page=True)
        await Ph.evaluate("jump('chat')"); await Ph.wait_for_timeout(400); 
        for t in ['no light','Palm Row']: await Ph.fill('#in-chat',t); await Ph.click('.say button'); await Ph.wait_for_timeout(400)
        await Ph.click('.qr button:has-text("Yes")'); await Ph.wait_for_timeout(400); await Ph.click('.qr button:has-text("Yes")'); await Ph.wait_for_timeout(400); T('chat through the server','Your report number is' in await Ph.inner_text('#app')); T('report reached the desk',await wait(Dk,"S.rep.filter(r=>r.ch==='chat').length===1"))
        await Dk.evaluate("add('off',{o:'srv-0001',f:'PLM',type:'feeder',at:now()-6e4,kw:100,cust:5});add('step',{o:'srv-0001',s:'on',at:now()});add('step',{o:'srv-0001',s:'told',at:now()})"); T('chat told that power is back',await wait(Ph,"document.body.innerText.includes('Is your own power back?')",25000))
        g,G=await dev(); await G.goto(X+'#setup'); await wait(G,'srv.on'); await G.evaluate("link.server('test-desk-key')"); T('a second desk has the same record',await wait(G,"S.out.length===1&&S.rep.length===2"))
        sp.terminate(); await Dk.evaluate("add('note',{x:'written while the server was down'})"); await Dk.wait_for_timeout(500); T('says it is waiting','Waiting to send' in await Dk.evaluate('link.msg')); sp=subprocess.Popen(['node','serve.mjs'],cwd=OUT,env=env,stdout=subprocess.DEVNULL); T('sends when it returns',await wait(G,"S.notes.length===1",20000))
        # the link drops: nobody is told that all is well, and nobody is told that a report went when it did not
        await Ph.evaluate("jump('home')"); await Dk.evaluate("jump('desk')"); sp.terminate(); sp.wait(); T('a desk that is cut off says so',await wait(Dk,"/No link to the server since/.test(document.body.innerText)&&/when last heard/.test(document.body.innerText)",20000)); await Dk.screenshot(path=SH+'cut_off.png',full_page=True)
        await Dk.evaluate("window.ASK=[];window.YESNO=false;window.confirm=m=>{ASK.push(m);return YESNO};add('off',{o:'cut-0001',f:'CDR',type:'feeder',at:now()-6e5,kw:100,cust:5});for(const[s,m]of[['sent',9],['found',8],['clear',7]])add('step',{o:'cut-0001',s,at:now()-m*6e4,...(s==='found'?{loc:'P1',cause:'C01'}:{})});jump('desk-o_cut-0001')"); await Dk.wait_for_timeout(200)
        T('the outage page shows the lost link too','No link to the server since' in await Dk.inner_text('body')); await Dk.click('text=Record: power back'); await Dk.wait_for_timeout(100); T('power back asks first, and no means no',await Dk.evaluate("ASK.length===1&&/lost its link/.test(ASK[0])&&S.byO['cut-0001'].on==null")); await Dk.evaluate("jump('reports')"); await Dk.click('[data-a="rp:day"]'); await Dk.wait_for_timeout(200); T('a report written then says so','may be missing' in await Dk.inner_text('.a4')); await Dk.evaluate("jump('desk')")
        T('the customer page does not say all is on',await wait(Ph,"/We cannot check now/.test(document.body.innerText)&&!/feeders are on/.test(document.body.innerText)",30000)); await Ph.screenshot(path=SH+'blind.png')
        h,Hh=await dev(390,844); await h.route('**/api/health',lambda r:r.abort()); await h.route('**/api/report',lambda r:r.abort()); sp=subprocess.Popen(['node','serve.mjs'],cwd=OUT,env=env,stdout=subprocess.DEVNULL); await asyncio.sleep(1.2); T('both come back by themselves',await wait(Dk,"!/No link to the server/.test(document.body.innerText)",20000) and await wait(Ph,"!/We cannot check now/.test(document.body.innerText)",30000))
        await Hh.goto(X+'#report'); await Hh.wait_for_timeout(600); await Hh.click('[data-a="set:kind:danger"]'); await Hh.fill('#in-place','Palm Row'); await Hh.fill('#in-note','child near the wire'); await Hh.click('button.w'); T('a report that cannot be sent says so',await wait(Hh,"/It was not sent/.test(document.body.innerText)") and await Hh.evaluate("EV.length")==0)
        await h.unroute('**/api/report'); await Hh.click('button.w'); T('and goes through once there is a way',await wait(Hh,"!!(ui.done&&ui.done.n)") and await wait(Dk,"S.rep.some(r=>r.note==='child near the wire')"))
        # a server that answers but cannot save; and one that hangs
        async def full(r): await (r.fulfill(status=500,body='{}',content_type='application/json') if r.request.method=='POST' else r.continue_())
        await d.route('**/api/events*',full); await Dk.evaluate("jump('desk');add('rep',{n:777888,ch:'phone',kind:'danger',place:'Olive Way',f:'OLV',neigh:'',note:'',of:0})"); T('entries that did not reach the server are flagged',await wait(Dk,"/have not reached the server/.test(document.body.innerText)",15000)); await d.unroute('**/api/events*'); T('and the box goes when they arrive',await wait(Dk,"!/have not reached the server/.test(document.body.innerText)",25000) and await wait(G,"!!S.byR[777888]",20000))
        await h.route('**/api/report',lambda r:asyncio.sleep(0)); await Hh.evaluate("ACT.again();jump('report')"); await Hh.wait_for_timeout(150); await Hh.click('[data-a="set:kind:danger"]'); await Hh.fill('#in-place','Palm Row'); await Hh.click('button.w'); T('a server that hangs: plain words, with 112',await wait(Hh,"/It was not sent/.test(document.body.innerText)&&/112/.test(document.querySelector('#app').innerText)&&!/timed out/.test(document.body.innerText)",20000))
        await g.route('**/api/**',lambda r:r.abort()); await G.goto('about:blank'); await G.goto(X+'#desk'); await G.wait_for_timeout(500); await G.evaluate("me.name='Room 2';saveMe();jump('desk')"); T('a desk that opens with no network keeps its key and says so',await G.evaluate("me.key")=='test-desk-key' and await wait(G,"/This desk is not linked to the server/.test(document.body.innerText)"))
        await g.unroute('**/api/**'); T('and links itself when the network is back',await wait(G,"link.mode==='server'&&S.rep.some(r=>r.note==='child near the wire')",20000)); sp.terminate()
        T('no page errors',not errs,errs[:4]); print('linked devices:',ok,'pass,',bad,'fail'); await br.close()
asyncio.run(main()); os._exit(1 if bad else 0)
