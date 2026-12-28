# give the songs made from MIDI files real bars, from the bar lines on the page
import json,re,subprocess
from collections import Counter
O='/mnt/user-data/outputs/music/songs.js'
M=json.loads(subprocess.check_output(['node','-e',f'global.window=global;window.MUSIC={{}};require("{O}");console.log(JSON.stringify(MUSIC.songs))'],text=True))
EXP=dict(dango=36,nandodemo=150,naruto=57,toki=54,nagisa=75,kirameki=50,secret=91,hxh=49,steiner=70)
for k in EXP:
    d=M[k]; s=d['svg'] if 'svg' in d else d['pagesvg'][0]; N=d['notes']
    vb=list(map(float,re.search(r'viewBox="([^"]+)"',s)[1].split()))
    L=sorted({round(float(m[1]),2) for m in re.finditer(r'<g transform="translate\([-\d.]+, ?([-\d.]+)\)"><line [^>]*x1="[-\d.]+" y1="-?0[.0]*" x2="([-\d.]+)" y2="-?0[.0]*"',s) if float(m[2])>40})
    st=[];
    for y in L:
        if st and abs(y-st[-1][-1]-1)<.05: st[-1].append(y)
        else: st.append([y])
    st=[q for q in st if len(q)==5]; assert len(st)%2==0,(k,len(st)); S=[(st[i][0],st[i+1][4]) for i in range(0,len(st),2)]
    X=[set() for _ in S]
    for m in re.finditer(r'translate\(([-\d.]+), ?([-\d.]+)\)"><rect x="([-\d.]+)" y="([-\d.]+)" width="(0\.\d+)" height="([\d.]+)"',s):
        x=float(m[1])+float(m[3]);y0=float(m[2])+float(m[4]);h=float(m[6])
        if h<3.9: continue
        for r,(a,b) in enumerate(S):
            if abs(y0-a)<.2 and 3.9<h<4.2: X[r].add(round(x,1))
    pos={int(m[1]):(float(m[2]),float(m[3])) for m in re.finditer(r'<g class="n" data-i="(\d+)">(?:<g[^>]*>)*?<g transform="translate\(([-\d.]+), ?([-\d.]+)\)">',s)}
    if len(pos)<len(N)*.9: pos.update({int(m[1]):(float(m[2]),float(m[3])) for m in re.finditer(r'data-i="(\d+)">.{0,80}?translate\(([-\d.]+), ?([-\d.]+)\)',s)})
    bars=[];byr=[[] for _ in S]
    for i,p in pos.items():
        r=min(range(len(S)),key=lambda q:max(S[q][0]-p[1],p[1]-S[q][1],0)); byr[r].append(i)
    n=0;geo=[]
    for r in range(len(S)):
        xs=[];
        for x in sorted(X[r]):
            if not xs or x-xs[-1]>1.5: xs.append(x)
        lo=0
        top=(S[r-1][1]+S[r][0])/2 if r else 0; bot=(S[r][1]+S[r+1][0])/2 if r+1<len(S) else vb[3]
        for x in xs:
            q=[i for i in byr[r] if lo<pos[i][0]<x]
            n+=1
            if q: geo.append([n,min(N[i][0] for i in q),0,round(min(pos[i][0] for i in q)-2 if lo==0 else lo+.4,1),round(x,1),round(top,1),round(bot,1),r])
            lo=x
    ok=all(a[1]<=b[1]+.02 for a,b in zip(geo,geo[1:]))
    print(k,'bars',n,'want',EXP[k],'with notes',len(geo),'lines',len(S),'pos',len(pos),len(N),'in order',ok)
    s=re.sub(r'<(line|path|polygon|rect|circle|ellipse|polyline)\b(?=[^>]*stroke-width)(?![^>]*\bstroke=)',r'<\1 stroke="currentColor"',s).replace('stroke-width="0.10"','stroke-width="0.13"')
    d.pop('svg',None); d['pagesvg']=[s]; d['geo']=geo
json.dump(M,open('/tmp/songs.json','w'))
open('songs_new.js','w').write('MUSIC.songs='+json.dumps(M,separators=(',',':'),ensure_ascii=False)+';\n')
