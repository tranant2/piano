import json,re,os
from collections import Counter,defaultdict
F=json.load(open('full.json')); W=json.load(open('mx/wz.json')); k=60/126*3
F['waltzam']=dict(notes=W['notes'],svg=W['svg'],len=W['len'],bars=[[i,round((i-1)*k+60/126,3)] for i in range(1,58)])
# LHFIX: accompaniment chords printed on the top staff belong to the left hand
from collections import defaultdict as dd
import bisect
for n in('gymno1','gnoss1'):
    N=F[n]['notes'];B=[b for b,_ in F[n]['bars']];T=[t for _,t in F[n]['bars']];g=dd(list)
    for x in N: g[round(x[0],2)].append(x)
    for t,v in g.items():
        b=B[bisect.bisect_right(T,t+.01)-1]; r=[x for x in v if x[3]==0]
        if n=='gymno1':
            if len(r)>=3 and b not in(37,38,39,45,46,47):
                for x in r:
                    if x[2]<=66 or (b in(35,43) and x[2]==69): x[3]=1
        else:
            c=[x for x in r if x[2] in(60,61)]
            for x in c: x[3]=1
            f=[x for x in r if x[2]==65]
            if c and any(x[2]==60 for x in c) and f: f[0][3]=1
os.makedirs('app/core/scores',exist_ok=True); fixed=0
for n,d in F.items():
    pages=re.findall(r'<svg .*?</svg>',d['svg'],flags=re.S); N=d['notes']; pos={}; geo=[]; ST=[]
    for pg,s in enumerate(pages):
        lines=sorted({round(float(m[1]),2) for m in re.finditer(r'<g transform="translate\([-\d.]+, ?([-\d.]+)\)">\s*<line [^>]*x1="[-\d.]+" y1="-?0[.0]*" x2="([-\d.]+)" y2="-?0[.0]*"',s) if float(m[2])>40})
        gap=Counter(round(b-a,2) for a,b in zip(lines,lines[1:])).most_common(1)[0][0]; stv=[];i=0
        while i<len(lines):
            r=[lines[i]]
            for y in lines[i+1:]:
                if abs(y-r[-1]-gap)<.03: r.append(y)
            r=r[:5]
            if len(r)==5: stv.append((r[0],r[4])); i=lines.index(r[4])+1
            else: i+=1
        assert len(stv)%2==0,(n,pg,len(stv)); ST.append([(stv[i][0],stv[i+1][1]) for i in range(0,len(stv),2)])
        for m in re.finditer(r'<g class="n" data-i="(\d+)"><g transform="translate\(([-\d.]+), ?([-\d.]+)\)">',s):
            pos.setdefault(int(m[1]),(pg,float(m[2]),float(m[3])))
    B=[];EX={}
    for i,(b,t) in enumerate(d['bars']):
        e=d['bars'][i+1][1] if i+1<len(d['bars']) else 1e9
        js=[j for j in range(len(N)) if t-1e-3<=N[j][0]<e-1e-3 and j in pos]
        if not js: continue
        def sysof(p): return min(range(len(ST[p[0]])),key=lambda q:max(ST[p[0]][q][0]-p[2],p[2]-ST[p[0]][q][1],0))
        (pg,sy),_=Counter((pos[j][0],sysof(pos[j])) for j in js).most_common(1)[0]
        xs=[pos[j][1] for j in js if pos[j][0]==pg and sysof(pos[j])==sy]
        B.append([b,t,pg,sy,round(min(xs),1),round(max(xs),1)])
        for (p2,s2),c in Counter((pos[j][0],sysof(pos[j])) for j in js).items():
            if (p2,s2)!=(pg,sy) and c>=8: EX[len(B)-1]=(p2,s2,[pos[j][1] for j in js if pos[j][0]==p2 and sysof(pos[j])==s2]); print('  bar on two lines',n,b,p2,s2,c)
    vb=[list(map(float,re.search(r'viewBox="([^"]+)"',s)[1].split())) for s in pages]
    out=[]
    for i,(b,t,pg,sy,x0,x1) in enumerate(B):
        nx=B[i+1] if i+1<len(B) and B[i+1][2:4]==[pg,sy] else None
        R=nx[4]-2 if nx else vb[pg][2]-4; top,bot=ST[pg][sy]
        pb=ST[pg][sy-1][1] if sy else vb[pg][1]-0; nt=ST[pg][sy+1][0] if sy+1<len(ST[pg]) else vb[pg][1]+vb[pg][3]
        out.append([b,t,pg,round(max(0,x0-2.2),1),round(max(R,x1+2),1),round((pb+top)/2 if sy else vb[pg][1],1),round((bot+nt)/2 if sy+1<len(ST[pg]) else nt,1),sy])
        if i in EX:
            p2,s2,xx=EX[i]; S2=ST[p2]; lo=(S2[s2-1][1]+S2[s2][0])/2 if s2 else vb[p2][1]; hi=(S2[s2][1]+S2[s2+1][0])/2 if s2+1<len(S2) else vb[p2][1]+vb[p2][3]
            out[-1].append([p2,round(max(0,min(xx)-2.2),1),round(max(xx)+2,1),round(lo,1),round(hi,1),s2])
    if n=='gnoss1':   # Satie printed no bar lines: add light ones between the groups of four beats
        add={}
        for q in B:
            top,bot=ST[q[2]][q[3]]
            first=min(z[4] for z in B if z[2]==q[2] and z[3]==q[3])
            if q[4]>first:
                # small notes sound just before the beat, so they belong after the line
                last=[pos[i][1] for i in pos if pos[i][0]==q[2] and q[1]-1.2<N[i][0]<q[1]-.25 and pos[i][1]<q[4]+1]
                small=[pos[i][1] for i in pos if pos[i][0]==q[2] and q[1]-.25<=N[i][0]<q[1]-.001 and q[4]-9<pos[i][1]<q[4]+1]
                nx=min(small+[q[4]]); pv=max([x for x in last if x<nx]+[nx-6])+1.5
                add.setdefault(q[2],[]).append(f'<path class="mybar" d="M{(pv+nx)/2:.1f} {top:.2f}V{bot:.2f}"/>')
        P2=re.findall(r'<svg .*?</svg>',d['svg'],flags=re.S)
        d=dict(d,svg=''.join(p.replace('</svg>',''.join(add.get(i,[]))+'</svg>') for i,p in enumerate(P2)))
    svg=d['svg']; cnt=Counter(re.findall(r' d="([^"]{50,})"',svg)); ids={}
    for p,c in cnt.items():
        if c>2: ids[p]=f'{n}-{len(ids)}'
    svg=re.sub(r'<path([^>]*?) d="([^"]{50,})"([^>]*?)(/>|></path>)',lambda m:f'<use{m[1]} href="#{ids[m[2]]}"{m[3]}/>' if m[2] in ids else m[0],svg)
    # staff lines, ledger lines, slurs: some editions leave out the colour of the stroke, and then nothing is drawn
    svg=re.sub(r'<(line|path|polygon|rect|circle|ellipse|polyline)\b(?=[^>]*stroke-width)(?![^>]*\bstroke=)',r'<\1 stroke="currentColor"',svg)
    svg=svg.replace('stroke-width="0.10"','stroke-width="0.13"')
    svg=svg.replace(' transform="scale(1.0000, -1.0000)"',' transform="scale(1,-1)"')
    pages=re.findall(r'<svg .*?</svg>',svg,flags=re.S)
    defs=''.join(f'<path id="{i}" d="{p}"/>' for p,i in ids.items())
    o=dict(notes=N,len=d['len'],bars=out,pages=pages,defs=defs)
    js=f'(window.SCORES=window.SCORES||{{}}).{n}='+json.dumps(o,separators=(',',':'))+';'
    open(f'app/core/scores/{n}.js','w').write(js); print(n,len(js)//1024,'KB bars',len(out),'notes no pos',len(N)-len(pos),out[0],out[-1])
json.dump(F,open('full2.json','w'))
