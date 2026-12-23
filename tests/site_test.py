"""End to end on the live desk: a customer reports on a phone, the control room records, the reports come out as files."""
import asyncio,sys,http.server,threading,functools,re,json,io,datetime
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'..','docs')
SHOT=os.path.join(HERE,'..','test-output','screens',''); FILES=os.path.join(HERE,'..','test-output','files',''); os.makedirs(SHOT,exist_ok=True); os.makedirs(FILES,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
if ROOT.startswith('http'): BASE=ROOT.rstrip('/')
else:
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start(); BASE=f'http://127.0.0.1:{srv.server_port}'
ok=bad=0
def T(n,c,x=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n,x)
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch(); errs=[]
        cx=await br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,accept_downloads=True,timezone_id='Africa/Lagos'); pg=await cx.new_page()
        pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:m.type=='error' and '/api/health' not in m.location.get('url','') and errs.append(m.text[:200])); pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
        async def shot(n,full=True): await pg.screenshot(path=SHOT+n+'.png',full_page=full); ov=await pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth"); T('no sideways scroll '+n,ov<=0,ov)
        async def tx(s='#app'): return re.sub(r'\s+',' ',await pg.inner_text(s))
        async def go(h): await pg.evaluate(f"jump('{h}')"); await pg.wait_for_timeout(120)
        await pg.goto(BASE+'/live/index.html'); await pg.wait_for_timeout(500); await shot('1home')
        T('home','Is your light on?' in await tx())
        # a customer asks, then reports
        await pg.fill('#in-q','cedar court'); await pg.click('.find button'); T('on as far as we know','Yes, as far as we know' in await tx())
        await pg.click('text=My light is off. Report it'); await pg.click('[data-a="set:credit:Yes"]'); await pg.click('[data-a="set:neigh:Yes"]'); await shot('2report'); await pg.click('button.w'); await pg.wait_for_timeout(100)
        n1=re.search(r'number is (\d{3}) (\d{3})',await tx()); T('report number',n1); n1=''.join(n1.groups())
        await shot('3done'); await pg.click('a:text-is("Check it")'); await pg.wait_for_timeout(200); T('check says received','Received. The control room is checking' in await tx())
        # a danger report through the chat
        await go('chat'); await pg.wait_for_timeout(200); await pg.fill('#in-chat','A wire fell on the road'); await pg.click('.say button'); await pg.wait_for_timeout(150); T('danger asks where','Where is it?' in await tx())
        await pg.fill('#in-chat','Cedar Close by the gate'); await pg.click('.say button'); await pg.wait_for_timeout(150); T('danger place taken','has the location' in await tx()); await shot('4chat',False)
        # control room
        await go('desk'); T('asks who','Who is at the desk?' in await tx()); await pg.fill('#in-who','Control room, night'); await pg.click('text=Open the control room'); await pg.wait_for_timeout(100)
        t=await tx(); T('danger first',t.index('Danger report')<t.index('Which feeder')); T('danger place','Cedar Close' in t,t[:200]); await shot('5desk')
        await pg.click('.fgrid button:has-text("Cedar")'); await shot('6new'); await pg.click('text=Record it'); await pg.wait_for_timeout(100); t=await tx(); T('record opened','Has a crew gone?' in t,t[:200]); T('one report tied','1 customer report' in t)
        T('no shortcut with danger open','It came back by itself' not in t)
        await pg.click('text=Record: crew sent'); await pg.wait_for_timeout(100); await shot('7found')
        await pg.click('text=Record what was found'); T('needs a cause','choose a cause' in await tx())
        await pg.fill('#s-l','cdr-p12'); await pg.select_option('#s-c','C02'); await pg.click('text=Record what was found'); await pg.wait_for_timeout(100); T('found saved','CDR-P12' in await tx())
        await pg.click('text=Record: crew clear'); await pg.wait_for_timeout(100); await pg.click('text=Record: power back'); await pg.wait_for_timeout(100); T('refused while danger unchecked','danger report on this feeder has not been checked' in await tx())
        await shot('8refused'); await go('desk'); await pg.click('text=I have checked it'); await pg.wait_for_timeout(100); await pg.click('text=Made safe, close it'); await pg.wait_for_timeout(100)
        await pg.click('.ocard'); await pg.wait_for_timeout(100); await pg.click('text=Record: power back'); await pg.wait_for_timeout(100); T('power back','Tell customers it is back' in await tx())
        await pg.click('button:text-is("Tell customers")'); await pg.wait_for_timeout(100); T('complete','This record is complete' in await tx()); await shot('9complete')
        await go('check'); await pg.wait_for_timeout(200); T('customer sees power back','Power came back on Cedar feeder' in await tx())
        # sample month, reports and files
        await go('setup'); await pg.click('text=Load a sample month'); await pg.wait_for_timeout(300); await shot('10setup')
        await go('reports'); await shot('11day'); names={}
        for i in ['day','week','month','one','cust','shift']:
            await pg.click(f'[data-a="rp:{i}"]'); await pg.wait_for_timeout(120)
            if i=='month': await shot('12month')
            if i=='cust': await pg.select_option('#rp-k','month'); await pg.wait_for_timeout(100)
            for k in ['pdf','xls','csv']:
                async with pg.expect_download(timeout=30000) as d: await pg.click(f'[data-a="{k}"]')
                d=await d.value; f=f'{FILES}{i}.{ {"pdf":"pdf","xls":"xlsx","csv":"csv"}[k]}'; await d.save_as(f); names[i+k]=d.suggested_filename
            open(f'{FILES}{i}.txt','w',encoding='utf-8').write(await pg.inner_text('.a4'))
        T('every report gave three files',len(names)==18,names); T('file names say what they are',all(re.match(r'Sample Power [A-Z][\w ().-]+\.(pdf|xlsx|csv)$',n) for n in names.values()),names)
        await go('desk'); await shot('13desk'); await go('desk-all'); await shot('14all',False); await go('desk-calls'); await shot('15calls',False)
        # phone call
        await pg.click('[data-a="cset:d:No"]'); await pg.click('[data-a="cset:c:Yes"]'); await pg.click('[data-a="cset:n:No"]'); await pg.fill('#in-cp','Palm Gate'); await pg.click('text=Save and get a number'); await pg.wait_for_timeout(100); T('call number given','Give the caller this number' in await tx())
        # two reports from one street point to a transformer
        await pg.click('[data-a="cset:d:No"]'); await pg.click('[data-a="cset:c:Yes"]'); await pg.click('[data-a="cset:n:Yes"]'); await pg.fill('#in-cp','Palm Gate'); await pg.click('text=Save and get a number'); await go('desk'); t=await tx(); T('group found','2 customers off, and no outage recorded' in t,t[:200])
        await pg.click('text=Record this outage'); await pg.click('text=Record it'); await pg.wait_for_timeout(100); T('street outage','Palm Gate (Palm)' in await tx()); await pg.click('text=It came back by itself'); await pg.wait_for_timeout(100); T('back alone','Tell customers it is back' in await tx())
        # correction with a reason
        await pg.click('.tl [data-a="fix:off"]'); await pg.click('text=Save the correction'); T('needs a reason','Say why' in await tx()); await pg.fill('#x-w','Matched to the relay record'); await pg.click('text=Save the correction'); await pg.wait_for_timeout(100); T('correction kept','Matched to the relay record' in await tx())
        # main station
        await go('desk'); await pg.click('text=Main station'); await pg.click('[data-a="tog:OLV"]'); await pg.click('[data-a="tog:FIG"]'); await pg.click('text=Record it'); await pg.wait_for_timeout(100); T('two together','Olive feeder' in await tx() and 'Fig feeder' in await tx())
        await go('home'); t=await tx(); T('customers see it','Olive feeder is off since' in t); await shot('16home')
        # wipe
        await go('setup'); await pg.click('text=Clear everything'); await pg.wait_for_timeout(200); T('empty',await pg.evaluate('EV.length')==1 or await pg.evaluate('S.out.length')==0)
        T('no page errors',not errs,errs[:4]); print('live desk:',ok,'pass,',bad,'fail at',BASE); await br.close()
asyncio.run(main()); sys.exit(1 if bad else 0)
