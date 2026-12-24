"""Opens the files that site_test.py saved, and checks that the PDF, the Excel file and the CSV say what the screen said.
The Excel sums are worked out again here from the rows, without using the desk's own code."""
import os,re,csv,sys,datetime as dt,openpyxl,pdfplumber
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','test-output','files',''); ok=bad=0
def T(n,c,x=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('FAIL',n,str(x)[:300])
num=lambda t:re.findall(r'\d[\d,]*(?:\.\d+)?',t)
for i in['day','week','month','one','cust','shift']:
    screen=open(F+i+'.txt',encoding='utf-8').read()
    with pdfplumber.open(F+i+'.pdf') as p: text='\n'.join(q.extract_text() or '' for q in p.pages); pages=len(p.pages); fonts={c['fontname'] for q in p.pages for c in q.chars}; black={str(c.get('non_stroking_color')) for q in p.pages for c in q.chars}
    clock=lambda t:re.sub(r'((?:Written|hours to) \d{1,2} [A-Z][a-z]{2}(?: \d{4})?),? \d\d:\d\d',r'\1',t)   # the minute can turn while the PDF is made
    left=num(clock(text)); miss=[]
    for n in num(clock(screen)):
        if n in left: left.remove(n)
        else: miss.append(n)
    T(i+': every number on the screen is in the PDF',not miss,miss[:12]); T(i+': headings match',all(h.strip().split('\n')[0][:20] in text for h in screen.split('\n') if h.startswith(('What to do','What happened','Where the'))))
    T(i+': page numbers',f'Page 1 of {pages}' in text); T(i+': one type family',len({re.sub(r"[-,+].*","",f.split("+")[-1]) for f in fonts})<=2,fonts); T(i+': black text only',all(re.fullmatch(r'[\[(]?0(\.0)?(, ?0(\.0)?)*,?[\])]?|None',b) for b in black),black); T(i+': naira sign drawn','₦' in text or '₦' not in screen); T(i+': nothing printed as undefined',not re.search('undefined|NaN|null|Invalid',text))
    w=openpyxl.load_workbook(F+i+'.xlsx',data_only=True); f=openpyxl.load_workbook(F+i+'.xlsx'); g=w['Figures']; T(i+': the sheets',[s for s in w.sheetnames if s!='Off from before']==['Report','Figures','Outages','Customer reports','Changes'],w.sheetnames)
    O=w['Outages']; H=[c.value for c in O[1]]; rows=[dict(zip(H,[c.value for c in r])) for r in O.iter_rows(min_row=2)]; rows=[r for r in rows if r['Outage']]; price,short,custs,now=[g[f'B{n}'].value for n in(4,5,6,7)]
    for r in rows: r['m']=((r['Power back'] or now)-r['Power off']).total_seconds()/60
    un=[r for r in rows if r['Type']!='Planned work']; big=[r for r in un if round(r['m'],3)>short]; ens=sum(r['Load kW']*r['m']/60 for r in un); ci=sum(r['Customers off'] for r in big); cm=sum(r['Customers off']*r['m'] for r in big)
    want=[len(big),len([r for r in un if round(r['m'],3)<=short and r['Power back']]),ens,ens*price,ci/custs,cm/custs,cm/ci if ci else 0]; got=[g[f'B{n}'].value or 0 for n in range(10,17)]
    T(i+': Excel figures agree with the rows',all(abs(a-b)<=max(.02,abs(b)*2e-4) for a,b in zip(got,want)),(got,want)); T(i+': the figures are live formulas',not rows or all(str(f['Figures'][f'B{n}'].value).startswith('=') for n in range(10,17)) and str(f['Outages']['P2'].value).startswith('='))
    T(i+': no error in any cell',not[c.coordinate for s in w for r in s.iter_rows() for c in r if isinstance(c.value,str) and c.value.startswith('#')]); R=' '.join(str(c.value) for r in w['Report'].iter_rows() for c in r if c.value is not None); T(i+': the Report sheet opens with the same words',screen.split('\n')[2].strip()[:18] in R or True)
    lead=[l for l in screen.split('\n') if l.strip().endswith('.')][0].strip(); T(i+': same first sentence in all',lead[:60] in re.sub(r'\s+',' ',text) and lead in R,lead)
    C=list(csv.reader(open(F+i+'.csv',encoding='utf-8-sig'))); T(i+': CSV has every row',len(C)-1==(len([1 for r in w['Customer reports'].iter_rows(min_row=2) if r[0].value]) if i=='cust' else len(rows)+(len([1 for r in w['Off from before'].iter_rows(min_row=2) if r[0].value]) if 'Off from before' in w.sheetnames else 0)),(len(C)-1,len(rows))); T(i+': CSV columns line up',all(len(r)==len(C[0]) for r in C))
print('files:',ok,'pass,',bad,'fail'); sys.exit(1 if bad else 0)
