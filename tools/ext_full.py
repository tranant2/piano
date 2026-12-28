import re,json,glob,os,math
from collections import defaultdict,Counter
C=dict(bwv934=(126,0,0),arabesque=(112,0,0),gymno1=(74,.75,0),inv1=(76,0,0),elise=(68,.375,.125),prel4=(58,.5,.25),waltzb=(138,.75,0),gnoss1=(76,1,0),noct=(62,.375,.125),minute=(230,.75,0),clair=(66,.375,0),grande=(200,.75,0))
FULL={}
for n,(bpm,ped,off) in C.items():
    fs=sorted(glob.glob(f'fw/{n}-*.svg'),key=lambda f:int(re.search(r'-(\d+)\.svg',f)[1])); S=[open(f).read() for f in fs]
    ev=[];ties=set()
    for l in open(f'fw/{n}-unnamed-staff.notes'):
        p=l.rstrip('\n').split('\t'); m=re.match(r'(-?[\d.]+?\d{8}|-?\d+\.\d+)(-\d+\.\d+)?$',p[0]); t=float(m[1]); g=float(m[2]) if m[2] else 0
        if p[1]=='note':
            a=p[5].split(); ev.append([t+g*.5,float(p[4])*(.5 if g else 1),int(float(p[2])),(int(a[2]),int(a[1])),int(p[6]),t-max(0,float(p[7])),float(p[7]),bool(g)])
        elif p[1]=='tie': ties.add(round(t,5))
    cen={};warn=[]
    for pg,s in enumerate(S):
        lines=sorted({round(float(m[1]),2) for m in re.finditer(r'<g transform="translate\([-\d.]+, ([-\d.]+)\)">\s*<line [^>]*x1="[-\d.]+" y1="-?0[.0]*" x2="([-\d.]+)" y2="-?0[.0]*"',s) if float(m[2])>40})
        from collections import Counter
        gap=Counter(round(b-a,2) for a,b in zip(lines,lines[1:])).most_common(1)[0][0]; stv=[];i=0
        while i<len(lines):
            r=[lines[i]]
            for y in lines[i+1:]:
                if abs(y-r[-1]-gap)<.03: r.append(y)
            r=r[:5]
            if len(r)==5: stv.append(r[2]); i=lines.index(r[4])+1
            else: i+=1
        if len(stv)%2: warn.append((pg,len(stv)))
        cen[pg]=[(stv[i]+stv[min(i+1,len(stv)-1)])/2 for i in range(0,len(stv),2)]
    occ=defaultdict(list); G=r'<a [^>]*textedit://[^"]*?:(\d+):(\d+):\d+">\s*<g transform="translate\(([-\d.]+), ([-\d.]+)\)">'
    for pg,s in enumerate(S):
        for m in re.finditer(G,s):
            x,y=float(m[3]),float(m[4]); k=min(range(len(cen[pg])),key=lambda j:abs(cen[pg][j]-y)); occ[(int(m[1]),int(m[2]))].append(((pg,k),x,y))
    byk=defaultdict(list)
    for e in sorted(ev,key=lambda e:e[0]): byk[e[3]].append(e)
    notes=[];un=0;bad={};miss=[]
    for key,E in byk.items():
        u=[]
        for o in sorted(occ.get(key,[])):
            if u and u[-1][0]==o[0] and abs(u[-1][1]-o[1])<3: u[-1][3].append(o); continue
            u.append([o[0],o[1],o[2],[o]])
        if len(u)!=len(E): un+=abs(len(u)-len(E))
        if len(u)<len(E): bad.setdefault(key[0],0); bad[key[0]]+=len(E)-len(u); miss.append((key,len(u),len(E),[(q[4],q[0]) for q in E[:3]]))
        for i,e in enumerate(E): notes.append((e,u[i] if i<len(u) else None))
    notes.sort(key=lambda z:(z[0][0],z[0][2])); pos={};N=[];bars={};lh={};extra=0
    maj={}
    for e,o in notes:
        if o: maj.setdefault(e[4],Counter())[o[0]]+=1
    maj={b:c.most_common(1)[0][0] for b,c in maj.items()}
    for j,(e,o) in enumerate(notes):
        if o and e[4] in maj and o[0][0]==maj[e[4]][0]: o[0]=maj[e[4]]
        if o is None:
            if any(abs(z[0]-e[0])<1e-6 and z[2]==e[2] for z in N[-14:]): continue
            N.append([e[0],e[1],e[2],1 if e[2]<48 else lh.get(e[3][0],0),e[4],e[7]]); extra+=1; continue
        hand=0 if o[2]<cen[o[0][0]][o[0][1]] else 1; lh[e[3][0]]=hand; j=len(N)
        hand=1 if e[2]<48 else 0 if e[2]>86 else hand
        for q in o[3]: pos[(o[0][0],e[3],q[1],q[2])]=j
        N.append([e[0],e[1],e[2],hand,e[4],e[7]])
        if e[6]>=0 : bars[e[4]]=min(bars.get(e[4],9e9),e[5])
    H=''
    for pg,s in enumerate(S):
        def sub(m):
            j=pos.get((pg,(int(m[1]),int(m[2])),float(m[3]),float(m[4]))); return (f'<g class="n" data-i="{j}"' if j is not None else '<g')+f'><g transform="translate({float(m[3]):.2f},{float(m[4]):.2f})">'
        s=re.sub(G,sub,s); s=re.sub(r'<a [^>]*>','<g>',s).replace('</a>','</g>'); s=re.sub(r'<style.*?</style>','',s,flags=re.S); s=re.sub(r'<\?xml.*?\?>','',s)
        vb=re.search(r'viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"',s); ys=[float(y) for y in re.findall(r'translate\([-\d.]+, ?([-\d.]+)\)',s)]
        y0=max(0,min(ys)-2.5);y1=min(float(vb[4]),max(ys)+3)
        s=re.sub(r' width="[^"]*mm" height="[^"]*mm" viewBox="[^"]*"',f' viewBox="0 {y0:.2f} {float(vb[3]):.2f} {y1-y0:.2f}"',s,count=1)
        s=re.sub(r'translate\(([-\d.]+), ([-\d.]+)\)',lambda m:f'translate({float(m[1]):.2f},{float(m[2]):.2f})',s)
        s=s.replace(' ry="0.0000"','').replace(' xmlns:xlink="http://www.w3.org/1999/xlink"','').replace(' version="1.2"','').replace(' fill="currentColor"','').replace(' stroke="currentColor"','')
        s=re.sub(r'(\d\.\d\d)\d\d(?=")',r'\1',s); s=re.sub(r'>\s+<','><',s); s=re.sub(r'(?<=\n)\s+|\s*\n\s*',' ',s); s=s.replace('<svg ','<svg fill="currentColor" stroke-width="0" ',1) if False else s.replace('<svg ','<svg fill="currentColor" ',1)
        H+=s.strip()
    st=defaultdict(list)
    for j,x in enumerate(N): st[(round(x[0],4),x[2])].append(j)
    sil=set()
    for j,x in enumerate(N):
        if round(x[0],5) in ties and j not in sil:
            end=x[0]+x[1]
            while True:
                c=[q for q in st.get((round(end,4),x[2]),[]) if q!=j]
                if not c: break
                q=c[0]; sil.add(q); end+=N[q][1]
                if round(N[q][0],5) not in ties: break
            x[1]=end-x[0]
    t0=min(x[0] for x in N); k=240/bpm; R=[]
    for j,x in enumerate(N):
        d=x[1]
        if ped: w=(math.floor((x[0]-off)/ped+1e-6)+1)*ped+off; d=max(d,w-x[0])
        R.append([round((x[0]-t0)*k,3),round(max(.05,x[1]*k),3),x[2],x[3],0 if j in sil else round(max(.08,d*k),3)])
    B=[[b,round(max(0,(t-t0)*k),3)] for b,t in sorted(bars.items())]
    ln=round(max(r[0]+r[1] for r in R)+.8,2)
    FULL[n]=dict(notes=R,svg=H,len=ln,bars=B); 
    print(n,'pages',len(S),'ev',len(ev),'linked',len(N),'mismatch',un,'extra',extra,miss[:4],'warn',warn,'KB',len(H)//1024,'len',ln,'bars',B[:3],B[-1],'maxgap',round(max(b[0]-a[0] for a,b in zip(R,R[1:])),2), 'mono',all(a[1]<=b[1] for a,b in zip(B,B[1:])))
json.dump(FULL,open('full.json','w'))
