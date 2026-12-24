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
        T('home','Is your light on?' in await tx()); T('no word is split on the first screen',await pg.evaluate("[...document.querySelectorAll('.find button,.bl small')].every(e=>{const r=document.createRange();r.selectNodeContents(e);const n=new Set([...r.getClientRects()].map(q=>Math.round(q.top))).size;return n<=e.textContent.trim().split(/[ /-]/).length})"))
        # a customer asks, then reports
        await pg.fill('#in-q','cedar court'); await pg.click('.find button'); T('on as far as we know','Yes, as far as we know' in await tx())
        await pg.click('text=My light is off. Report it'); await pg.click('[data-a="set:credit:Yes"]'); await pg.click('[data-a="set:neigh:Yes"]'); await shot('2report'); await pg.click('button.w'); await pg.wait_for_timeout(100)
        n1=re.search(r'number is (\d{3}) (\d{3})',await tx()); T('report number',n1); n1=''.join(n1.groups())
        await shot('3done'); await pg.click('a:text-is("Check it")'); await pg.wait_for_timeout(200); T('check says received','No outage is recorded there yet' in await tx())
        # a danger report through the chat
        await go('chat'); await pg.wait_for_timeout(200); await pg.fill('#in-chat','A wire fell on the road'); await pg.click('.say button'); await pg.wait_for_timeout(150); T('danger asks where','Where is it?' in await tx())
        await pg.fill('#in-chat','Cedar Close by the gate'); await pg.click('.say button'); await pg.wait_for_timeout(150); T('danger place taken','location is added' in await tx() and '112' in await tx()); await shot('4chat',False)
        # a stranger who reports danger on the form is told to call, and that nobody is watching
        await go('report'); await pg.evaluate("ACT.again()"); await pg.click('[data-a="set:kind:danger"]'); await pg.fill('#in-place','Palm Gate'); await pg.press('#in-place','Tab'); await pg.keyboard.type('Sparks, call 08031234567'); await pg.click('button.w'); await pg.wait_for_timeout(120); t=await tx(); D112='112' in t and 'Nobody is watching' in t; T('the description is kept after Tab, without the number',await pg.evaluate("S.rep.at(-1).note")=='Sparks, call [number removed]',await pg.evaluate("S.rep.at(-1).note")); await pg.evaluate("add('seen',{n:S.rep.at(-1).n});add('done',{n:S.rep.at(-1).n,how:'test'})")
        await pg.evaluate("ACT.again()"); await pg.fill('#in-place','cedar'); await pg.click('[data-a="set:credit:No"]'); await pg.click('button.w'); T('half a name asks which one','Which one?' in await tx()); await pg.click('[data-a="place:Cedar Court"]'); await pg.click('button.w'); await pg.wait_for_timeout(100); T('and then it has a feeder',await pg.evaluate("S.rep.at(-1).f")=='CDR')
        # control room
        await go('desk'); T('asks who','Who is at the desk?' in await tx()); await pg.fill('#in-who','Control room, night'); await pg.click('text=Open the control room'); await pg.wait_for_timeout(100); T('no box about a lost link on a desk that has none','No link' not in await tx()); await pg.evaluate("ACT.bell()"); T('the bell can be tried','The bell is on' in await pg.inner_text('body'))
        t=await tx(); T('a stranger is sent to 112',D112); T('danger first',t.index('Danger report')<t.index('Which feeder')); T('danger place','Cedar Close' in t,t[:200]); await shot('5desk')
        await pg.click('.fgrid button:has-text("Cedar")'); await shot('6new'); await pg.click('text=Record it'); await pg.wait_for_timeout(100); t=await tx(); T('record opened','Has a crew gone?' in t,t[:200]); T('one report tied','1 customer report' in t)
        T('no shortcut with danger open','It came back by itself' not in t)
        await pg.click('text=Record: crew sent'); await pg.wait_for_timeout(100); await shot('7found')
        await pg.click('text=Record what was found'); T('needs a cause','choose a cause' in await tx())
        await pg.fill('#s-l','cdr-p12'); await pg.select_option('#s-c','C02'); await pg.click('text=Record what was found'); await pg.wait_for_timeout(100); T('found saved','CDR-P12' in await tx())
        await pg.click('text=Record: crew clear'); await pg.wait_for_timeout(100); await pg.click('text=Record: power back'); await pg.wait_for_timeout(100); T('refused while danger unchecked','danger report on this feeder has not been checked' in await tx()); await go('desk-calls'); T('no way to close an unchecked danger report',await pg.locator('.rep:has-text("Danger") [data-a^="close:"]').count()==0 or 'I have checked it' in await tx())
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
        # times: one that has not come is refused, and an old outage can be entered with its date
        await go('desk'); await pg.click('.fgrid button:has-text("Oak")'); soon=await pg.evaluate("D.hm(now()+20*D.MIN)"); late=await pg.evaluate("D.ymd(now()+20*D.MIN)===D.ymd(now())")
        if late: await pg.fill('#n-t',soon); await pg.click('text=Record it'); T('a time ahead is refused','has not come yet' in await tx())
        await pg.fill('#n-t','09:15'); await pg.fill('#n-t-d',await pg.evaluate("D.ymd(now()-3*D.DAY)")); await pg.fill('#n-cu','99999999'); await pg.click('text=Record it'); T('too many customers refused','whole network has' in await tx()); await pg.fill('#n-cu','150'); await pg.click('text=Record it'); await pg.wait_for_timeout(100); T('an old outage goes on its own day','09:15 on' in await tx())
        await go('reports'); await pg.click('[data-a="rp:day"]'); await pg.fill('#rp-v',await pg.evaluate("D.ymd(now())")); await pg.wait_for_timeout(150); T('today says what is still off from before','Oak feeder was already off when the day began, and is still off' in await tx(),(await tx('.a4'))[:300])
        await go('desk-all'); await pg.click('.ocard:has-text("Oak feeder")'); await pg.wait_for_timeout(100); await pg.click('.det [data-a="fix:cust"]'); await pg.fill('#x-v','170'); await pg.fill('#x-w','Counted again'); await pg.click('text=Save the correction'); await pg.wait_for_timeout(100); T('customers corrected','Customers: 150 changed to 170' in await tx())
        # the same feeder cannot be off twice at once, and a box left open does not follow to another record
        await go('desk-all'); await pg.select_option('#late-f','OAK'); await pg.click('text=Enter it'); await pg.wait_for_timeout(80); await pg.click('text=Record it'); await pg.wait_for_timeout(80); T('a second outage on a feeder that is off is refused','is already recorded as off from' in await tx()); await pg.fill('#n-cu',''); await pg.click('text=Record it'); T('a blank number is refused','An estimate is fine' in await tx())
        await go('desk-all'); await pg.click('.ocard:has-text("Oak feeder")'); await pg.wait_for_timeout(80); await pg.click('.det [data-a="fix:kw"]'); await pg.fill('#x-w','left open'); await go('desk-all'); await pg.click('.ocard:has-text("Cedar feeder")'); await pg.wait_for_timeout(80); T('the correction box stays behind',await pg.locator('#x-w').count()==0)
        # a day in the middle of a long outage
        await go('reports'); await pg.click('[data-a="rp:day"]'); await pg.fill('#rp-v',await pg.evaluate("D.ymd(now()-D.DAY)")); await pg.wait_for_timeout(150); t=await tx('.a4'); T('the day shows the kWh of an outage from before','outages from before' in t and 'Off from before' in t and 'was already off when the day began' in t,t[:400])
        async with pg.expect_download() as d: await pg.click('[data-a="csv"]')
        d=await d.value; await d.save_as(FILES+'mid.csv'); T('and so does its CSV',any(l.rstrip().endswith('Yes') and 'Oak' in l for l in open(FILES+'mid.csv',encoding='utf-8-sig')))
        # a danger report is never held back by a question
        await go('report'); await pg.evaluate("ACT.again()"); await pg.click('[data-a="set:kind:danger"]'); await pg.fill('#in-place','cedar'); await pg.click('button.w'); await pg.wait_for_timeout(120); T('danger at half a name goes at once',await pg.evaluate("S.rep.at(-1).kind+S.rep.at(-1).f")=='dangerCDR'); await pg.evaluate("add('seen',{n:S.rep.at(-1).n});add('done',{n:S.rep.at(-1).n,how:'test'})"); T('a date in a note is kept',await pg.evaluate("D.hide('relay log 23-12-2026, 10.20-11.45, call 0803 123 4567')")=='relay log 23-12-2026, 10.20-11.45, call [number removed]')
        # planned work needs the crew clear
        await go('desk'); await pg.click('.fgrid button:has-text("Myrtle")'); await pg.select_option('#n-ty','planned'); await pg.click('text=Record it'); await pg.wait_for_timeout(100); t=await tx(); T('planned work asks for crew clear','Has the crew said the line is clear?' in t and 'came back by itself' not in t); await pg.click('text=Record: crew clear'); await pg.wait_for_timeout(100); T('then power back','Is power back?' in await tx())
        # a danger report with no feeder holds every power back until someone checks it
        await pg.evaluate("add('rep',{n:654321,ch:'phone',kind:'danger',place:'',f:'',neigh:'',note:'wire down',of:0},'Customer')"); await pg.click('text=Record: power back'); await pg.wait_for_timeout(100); T('held by a danger report with no feeder','has no feeder. Choose its feeder' in await tx()); await go('desk'); await pg.select_option('#df-654321','MYR'); await pg.click('.dcard form button'); await pg.wait_for_timeout(100); T('feeder saved',await pg.evaluate("S.byR[654321].f")=='MYR')
        await pg.click('.dcard [data-a="seen:654321"]'); await pg.wait_for_timeout(80); await go('desk-all'); await pg.click('.ocard:has-text("Myrtle feeder")'); await pg.wait_for_timeout(100); await pg.click('text=Record: power back'); await pg.wait_for_timeout(100); T('says it came in after the crew said clear','came in after the crew said clear' in await tx())
        # new details bring a checked, closed danger back, with a message; a clock two hours fast loses nothing; danger words in the place count
        await pg.evaluate("add('rep',{n:654322,ch:'telegram',kind:'danger',place:'',f:'',neigh:'',note:'pole is smoking',of:0},'Customer')"); await go('desk'); await pg.click('.dcard [data-a="seen:654322"]'); await pg.wait_for_timeout(80); await pg.evaluate("ACT.close('654322')"); await pg.wait_for_timeout(80); T('closed',await pg.evaluate("S.byR[654322].done!=null"))
        await pg.evaluate("add('add',{n:654322,place:'Cedar Court',note:'still smoking'},'Customer')"); await pg.wait_for_timeout(120); T('new details bring it back',await pg.evaluate("S.byR[654322].done==null&&S.byR[654322].seen==null") and 'has new details: check it' in await pg.inner_text('body') and '654 322' in await tx())
        await pg.click('.dcard [data-a="seen:654322"]'); await pg.evaluate("ACT.close('654322')"); await pg.wait_for_timeout(80); T('and it can be closed again',await pg.evaluate("S.byR[654322].done!=null"))
        await pg.evaluate("merge([{id:'fastclock0001',t:now()+7200000,by:'Customer',k:'rep',n:654323,ch:'web',kind:'nopower',place:'Cedar Court',f:'CDR',neigh:'Yes',note:'',of:0}])"); await pg.wait_for_timeout(200); T('a clock two hours fast loses nothing',await pg.evaluate("S.byR[654323]&&S.byR[654323].t<=now()+5") and 'more than 10 minutes fast' in await pg.inner_text('body'))
        await go('report'); await pg.evaluate("ACT.again()"); await pg.click('[data-a="set:kind:nopower"]'); await pg.click('[data-a="set:credit:Yes"]'); await pg.click('[data-a="set:neigh:Yes"]'); await pg.fill('#in-place','Cedar Court, the pole has fallen'); await pg.click('button.w'); await pg.wait_for_timeout(120); T('danger words in the place are not lost',await pg.evaluate("S.rep.at(-1).kind+'|'+S.rep.at(-1).note")=='danger|Cedar Court, the pole has fallen'); await pg.evaluate("ACT.seen(S.rep.at(-1).n);ACT.close(S.rep.at(-1).n)")
        # the bell and the message come for any danger nobody has checked, however old its clock says it is
        await go('desk'); await pg.evaluate("window.RANG=0;const r0=ring;ring=()=>{RANG++;r0()};merge([{id:'oldclock0001',t:now()-3600000,by:'Customer',k:'rep',n:654324,ch:'web',kind:'danger',place:'Palm Row',f:'',neigh:'',note:'sparks',of:0}])"); await pg.wait_for_timeout(120); T('an old clock still rings',await pg.evaluate("RANG")==1 and 'DANGER report: Palm Row' in await pg.inner_text('body')); await pg.evaluate("ACT.seen('654324');ACT.close('654324')")
        await go('desk'); await pg.evaluate("full=true;render()"); T('a device with no room left says so at the desk','has no room left' in await tx()); await pg.evaluate("full=false;render()"); T('and stops when there is room','has no room left' not in await tx())
        await pg.evaluate("add('rep',{n:654325,ch:'telegram',kind:'danger',place:'Cedar Court',f:'CDR',neigh:'',note:'wire down '+'please come '.repeat(38),of:0},'Customer');for(let i=0;i<9;i++)add('add',{n:654325,place:'',note:i+' again '+'please come '.repeat(38)},'Customer')"); await go('desk'); T('a flood of words does not push the button away',await pg.evaluate("(()=>{const b=document.querySelector('[data-a=\"seen:654325\"]'),q=b.closest('.dcard');return b.getBoundingClientRect().top-q.getBoundingClientRect().top<420&&S.byR[654325].note.length>4000&&q.textContent.includes('8 again')})()")); T('the newest words show without a press',await pg.evaluate("document.querySelector('[data-a=\"seen:654325\"]').closest('.dcard').querySelector('p').textContent.startsWith('Cedar Court')&&(()=>{add('add',{n:654325,place:'',note:'a child has touched it'},'Customer');return [...document.querySelector('[data-a=\"seen:654325\"]').closest('.dcard').childNodes].filter(x=>!x.matches||!x.matches('details')).map(x=>x.textContent).join(' ').includes('a child has touched it')})()")); await pg.click('.dcard summary'); await pg.wait_for_timeout(150); await pg.evaluate('render()'); await pg.wait_for_timeout(100); T('an opened note stays open',await pg.locator('.dcard details[open]').count()==1); await go('desk-calls'); await shot('19calls'); await go('desk'); await shot('18flood'); await pg.evaluate("ACT.seen('654325');ACT.close('654325')")
        # backup, clear, restore
        await go('setup'); before=await pg.evaluate("[S.out.length,S.rep.length].join()")
        async with pg.expect_download() as d: await pg.click('text=Save a backup')
        d=await d.value; await d.save_as(FILES+'backup.json')
        # wipe
        await go('setup'); await pg.click('text=Clear everything'); await pg.wait_for_timeout(200); T('empty',await pg.evaluate('S.out.length+S.rep.length')==0); await pg.set_input_files('#f-back',FILES+'backup.json'); await pg.wait_for_timeout(400); T('the backup brings it all back',await pg.evaluate("[S.out.length,S.rep.length].join()")==before,(before,await pg.evaluate("[S.out.length,S.rep.length].join()"))); await pg.click('text=Clear everything'); await pg.wait_for_timeout(200); await pg.click('text=Load a sample month'); await pg.wait_for_timeout(200); T('the sample loads after a clear',await pg.evaluate('S.out.length')==36)
        await go('home'); await pg.evaluate("document.getElementById('in-q').removeAttribute('maxlength')"); await pg.fill('#in-q','x'*300); await pg.click('.find button'); await shot('17long')
        T('no page errors',not errs,errs[:4]); print('live desk:',ok,'pass,',bad,'fail at',BASE); await br.close()
asyncio.run(main()); sys.exit(1 if bad else 0)
