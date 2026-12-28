# where every word and sign stands in every score. classical goes in app/core, purchased scores only in music/
import json,re,os,pdfplumber,numpy as np,subprocess
from PIL import Image
K=list(json.load(open('/tmp/gl.json')).keys()); R=json.load(open('/tmp/words2.json')); O='/mnt/user-data/outputs/'
SIG={'3':'p','13':'f','52':'s','62':'m','60':'tr','19':'Fermata','20':'Fermata','25':'Mordent','64':'Mordent','88':'Turn','66':'Caesura','45':'Ped.','85':'Ped.'}
out={}
for n,(T,G) in R.items():
    q=open(f'app/core/scores/{n}.js').read();d={'own':json.JSONDecoder().raw_decode(q[q.index('"own":')+6:])[0]};own=d['own'];r=[]
    tx=[[t[0],own[t[0]][t[1]],t[2],*t[3:]] for t in T if re.search('[A-Za-zÀ-ÿ]',t[2]) ]
    tx.sort(key=lambda t:(t[0],t[1],round(t[4]/3),t[3])); m=[]
    for t in tx:
        q=m[-1] if m else None
        if q and q[:2]==t[:2] and abs(q[4]+q[6]/2-t[4]-t[6]/2)<1.6 and -1<t[3]-(q[3]+q[5])<4.5 : q[2]+=' '+t[2]; x1=max(q[3]+q[5],t[3]+t[5]);q[5]=round(x1-q[3],2)
        else: m.append(t)
    r+=m
    for a in G['all']:
        ks=[str(K.index(x)) if x in K else '?' for x in a[6]]; s=[SIG.get(k,'') for k in ks]
        if not any(s): continue
        t=''.join(s) if set(s)<=set('pfsm') or len(ks)==1 else 'ff' if n=='waltzb' and s==['','f'] else None
        if t: r.append([a[0],own[a[0]][a[1]],t,*a[2:6]])
        else: print(n,ks,s)
    out[n]=[[f'{t[0]}-{t[1]}',re.sub(r'\s*\(.*|[–\s]+$','',re.sub(r'\s+',' ',re.sub('senza.*tempo','senza tempo',t[2]))).strip(' ,.') if t[2][0].isupper() and len(t[2])>5 else re.sub(r'\s+',' ',t[2]).strip(' ,'),*[round(v,2) for v in t[3:]]] for t in r]
open('app/core/where.js','w').write('/* where the words and signs stand in each score: [page-line, word, x, y, width, height]. Made by a script */\nwindow.WHERE='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
for k,v in out.items(): print(k,len(v),sorted({x[1] for x in v}))
C=json.loads(subprocess.check_output(['node','-e',f'global.window=global;global.MUSIC={{}};require("{O}music/cuts.js");console.log(JSON.stringify(MUSIC.cuts))'])); fun={}
D={'p':'p','P':'mp','F':'mf','f':'f','π':'pp','ƒ':'ff','S':'sf','Z':'sfz','°':'Ped.','R':'','r':''}
for k,f in(('howl','9559a7bb-Merry-Go-Round_of_Life_Animenz.pdf'),('medley','bc5ec9d1-Studio_Ghibli_Medley_3.pdf')):
    r=[]
    for i,p in enumerate(pdfplumber.open('/mnt/user-data/uploads/'+f).pages,1):
        W,H=float(p.width),float(p.height);im=[np.asarray(Image.open(O+f'scores/lines/{k}-{i}-{q}.png').convert('L'))<150 for q in range(len(C[k][str(i)]))]
        w=[]
        for c in p.chars:
            if c['fontname'].endswith('Chaconne') and c['text'] in 'pPFfπƒ°U': w.append([D.get(c['text'],'') if c['text']!='U' else 'Fermata',c['x0'],H-c['matrix'][5]-(8 if c['text']!='U' else 6),c['x1'],H-c['matrix'][5]+(3 if c['text']!='U' else 2),1])
        tc=p.filter(lambda o:o.get('object_type')!='char' or 'Century' in o['fontname'] or 'Italic' in o['fontname'])
        for q in tc.extract_words(x_tolerance=2,keep_blank_chars=True,return_chars=True): z=q['chars'][0]; b=H-z['matrix'][5]; w.append([q['text'],q['x0'],b-z['size']*.75,q['x1'],b+z['size']*.22,0])
        for t,x0,y0,x1,y1,g in w:
            n0=len(t);t=re.sub(r'\s*q».*$|^[A-Z] (?=[a-zMTP])','',t).strip(); x1=x0+(x1-x0)*len(t)/n0 if n0-len(t)>4 else x1; 
            if not re.search('[A-Za-z]',t) or re.fullmatch(r'\s*[A-Z]\s*',t) or '–' in t or 'Theme' in t or i==1 and y0<H*.12: continue
            best=None
            for q,(a,b) in enumerate(C[k][str(i)]):
                h,ww=im[q].shape;u=lambda y:int((y/H*100-a)/(b-a)*h);A,B=max(0,u(y0)),min(h,u(y1))
                if B-A>3:
                    s=im[q][A:B,int(x0/W*ww):int(x1/W*ww)+1].sum()
                    if s>8 and(best is None or s>best[0]): best=(s,q)
            if best is None:
                y=(y0+y1)/2/H*100; best=(0,min(range(len(im)),key=lambda q:max(C[k][str(i)][q][0]-y,y-C[k][str(i)][q][1],0))); print('by place',k,i,t,best[1])
            r.append([f'{i}-{best[1]}',t,*[round(v,2) for v in(x0/W*100,y0/H*100,(x1-x0)/W*100,(y1-y0)/H*100)]])
    fun[k]=r; print(k,len(r),sorted({x[1] for x in r}))
open(O+'music/where.js','w').write('/* where the words and signs stand in the scores you bought. Stays on your computer */\nObject.assign(window.WHERE,'+json.dumps(fun,ensure_ascii=False,separators=(',',':'))+');\n')
