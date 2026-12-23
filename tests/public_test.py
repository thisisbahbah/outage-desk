"""On the public address, with the real internet: every link and download answers, two devices link through the real relay,
the sample reports save as files, and a browser can really talk to Telegram."""
import asyncio,sys,re,os,io,zipfile,urllib.request,urllib.parse
from playwright.async_api import async_playwright
BASE=sys.argv[1].rstrip('/')+'/'; SH=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','test-output','public',''); os.makedirs(SH,exist_ok=True); ok=bad=0
def T(n,c,x=''):
    global ok,bad
    if c: ok+=1; print('ok  ',n)
    else: bad+=1; print('FAIL',n,str(x)[:300])
def get(u):
    try: r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'outage-desk-test'}),timeout=40); return r.status,r.read()
    except Exception as e: return 0,str(e).encode()
seen=set()
for page in['','live/','tools/']:
    s,b=get(BASE+page); T(f'page /{page}',s==200,b[:80]); h=b.decode('utf-8','ignore')
    for u in set(re.findall(r'(?:href|src)="([^"#]+)',h)):
        v=urllib.parse.urljoin(BASE+page,u)
        if v in seen or not v.startswith(BASE): continue
        seen.add(v); s,b=get(v); T('found '+v[len(BASE):],s==200,s)
        if v.endswith('.zip') and s==200: z=zipfile.ZipFile(io.BytesIO(b)); T('  opens, '+str(len(z.namelist()))+' files',z.testzip() is None)
async def wait(pg,js,ms=30000):
    try: await pg.wait_for_function(js,timeout=ms); return True
    except Exception: return False
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch(); errs=[]
        async def dev(w,h):
            cx=await br.new_context(viewport={'width':w,'height':h},accept_downloads=True); pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300])); return pg
        A=await dev(1280,900); await A.goto(BASE+'live/#setup'); await A.evaluate("me.name='Room';add('off',{o:'open-0001',f:'PLM',type:'feeder',at:now()-6e5,kw:100,cust:5})"); await A.click('text=Make a link'); T('relay: the desk links',await wait(A,"link.msg==='Linked.'"),await A.evaluate('link.msg')); url=await A.evaluate('link.address()'); await A.screenshot(path=SH+'link.png',full_page=True)
        B=await dev(390,844); await B.goto(url); T('relay: a phone receives the open outage',await wait(B,"S.out.some(o=>o.id==='open-0001')"),await B.evaluate('link.msg')); await B.evaluate("local.report({kind:'danger',place:'Cedar Close',f:'CDR',note:'test'})"); T('relay: the danger report reaches the desk',await wait(A,"S.rep.some(r=>r.kind==='danger')")); await A.evaluate("jump('desk')"); await A.wait_for_timeout(300); await A.screenshot(path=SH+'desk.png',full_page=True)
        print('paths that worked from here:',await A.evaluate("JSON.stringify({ntfy:link.ntfy,brokers:link.mq.map(m=>m.up)})"))
        t=await A.evaluate("""async()=>{try{const r=await fetch('https://api.telegram.org/bot123456789:"""+'A'*35+"""/getMe',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return[r.status,await r.text()]}catch(e){return[0,String(e)]}}"""); print('telegram from a browser:',t); T('telegram: a browser may talk to it (it refuses the false token, in words)',t[0] in(401,404) and '"ok":false' in t[1],t)
        C=await dev(1280,900); await C.goto(BASE); await C.wait_for_timeout(500)
        # a short diary of the page, printed only if a file does not arrive
        await C.evaluate("""()=>{window.LG=[];const n=()=>Math.round(performance.now()),T=toast,R=render,K=HTMLAnchorElement.prototype.click;toast=t=>{LG.push(n()+' '+t);T(t)};render=function(){LG.push(n()+' render');R()};HTMLAnchorElement.prototype.click=function(){LG.push(n()+' save '+this.download+' active='+navigator.userActivation.isActive);return K.call(this)};for(const k of['pointerdown','pointerup','click'])document.addEventListener(k,e=>LG.push(n()+' '+k+' '+(e.target.dataset&&e.target.dataset.a||e.target.className||e.target.tagName)),true)}""")
        await C.screenshot(path=SH+'site.png')
        for i in['c1','c2','c3','c4','c5','c6','c7','o1','o2','o3','o4','o5','o6','o7','o8','o9']:
            await C.goto(BASE+f'#{i}-report'); await C.wait_for_timeout(120); got=[]
            for k in['hpdf','hxls']:
                await C.evaluate('LG.length=0')
                # the browser under test sometimes misses a file that the page did save; the diary shows which, and one more press settles it
                d=None
                for go in(1,2):
                    try:
                        async with C.expect_download(timeout=20000) as d: await C.click(f'[data-a="{k}"]')
                        break
                    except Exception as e: d=None; print('no file:',i,k,'press',go,'| page:',await C.evaluate("LG.join(' | ')")); await C.screenshot(path=SH+f'nofile-{i}-{k}-{go}.png')
                if d is None: got.append(None); continue
                d=await d.value; f=SH+f'{i}-report'+os.path.splitext(d.suggested_filename)[1]; await d.save_as(f); got.append(open(f,'rb').read(4))
            T(f'{i}: sample report saves as PDF and Excel',got==[b'%PDF',b'PK\x03\x04'],got)
        T('no page errors',not errs,errs[:3]); print('public address:',ok,'pass,',bad,'fail'); await br.close()
asyncio.run(main()); sys.exit(1 if bad else 0)
