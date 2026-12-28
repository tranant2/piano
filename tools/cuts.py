# cut printed pages into lines of music. every sign goes with the line it stands closest to, so nothing is sliced
import json,subprocess,os,glob,numpy as np
from PIL import Image
from scipy import ndimage as N
O='/mnt/user-data/outputs/'
B=json.loads(subprocess.check_output(['node','-e',f'global.window=global;for(const f of["howl","medley","songs"])require("{O}music/"+f+".js");console.log(JSON.stringify({{howl:MUSIC.howl.bars,medley:MUSIC.medley.bars,byou:MUSIC.songs.byou.bars}}))']))
os.makedirs(O+'scores/lines',exist_ok=True)
for f in glob.glob(O+'scores/lines/*'): os.remove(f)
R={}
for k,b in B.items():
    R[k]={}
    for p in sorted({x[1] for x in b}):
        im=np.asarray(Image.open(O+'scores/'+(f'{k}-{p:02d}.png' if k=='medley' else f'{k}-{p}.png')).convert('L')); a=im<170; H,W=a.shape
        S=sorted({(x[4],x[5]) for x in b if x[1]==p}); long=[y for y in range(H) if (im[y]<190).sum()>W*.6]; st=[]
        for y in long:
            if st and y-st[-1][-1]<H*.012: st[-1].append(y)
            else: st.append([y])
        st=[(s[0],s[-1]) for s in st if s[-1]-s[0]>H*.008]
        sys=[]
        for y0,y1 in S:
            q=[s for s in st if s[0]>=(y0-1)*H/100 and s[1]<=(y1+2.6)*H/100]
            assert len(q)==2,(k,p,y0,y1,q,len(st)); sys.append((q[0][0],q[1][1]))
        lab,n=N.label(a,np.ones((3,3))); box=N.find_objects(lab); own=np.full(n+1,-1); free=[]
        for i,(sy,sx) in enumerate(box,1):
            for r,(t,u) in enumerate(sys):
                if sy.start<u+3 and sy.stop>t-3: own[i]=r;break
            if own[i]<0: free.append(i)
        first=sys[0][0]
        def dist(r): return N.distance_transform_edt(~(own[lab]==r)) 
        D=[dist(r) for r in range(len(sys))]
        def pick(i):
            sy,sx=box[i-1];y=(sy.start+sy.stop)/2;lo=next((r for r,s in enumerate(sys) if s[0]>y),None);up=max((r for r,s in enumerate(sys) if s[1]<y),default=None)
            if up is None: return lo,0
            if lo is None: return up,0
            m=lab[sy,sx]==i; w=sx.stop-sx.start
            if w>W*.03 and sy.stop-sy.start>4:
                ys=[np.nonzero(m[:,c])[0].mean() if m[:,c].any() else None for c in(1,w//2,w-2)]
                if None not in ys and abs(ys[1]-(ys[0]+ys[2])/2)>4: return (lo if ys[1]<(ys[0]+ys[2])/2 else up),0
            du,dl=D[up][sy,sx][m].min(),D[lo][sy,sx][m].min(); return (up if du<dl*.85 else lo),min(du,dl)
        todo=free
        for lim in(12,25,60,1e9):
            rest=[]
            for i in todo:
                r,d=pick(i)
                if d<=lim: own[i]=r
                else: rest.append(i)
            todo=rest; D=[dist(r) for r in range(len(sys))] if rest else D
        o=own[lab]; c=[]
        for r,(t,u) in enumerate(sys):
            m=o==r; ys=np.nonzero(m.any(1))[0]; 
            if r==0: ys=ys[ys>t-H*.05]           # leave out the title
            if r==len(sys)-1: ys=ys[ys<u+H*.032]  # and the page number
            y0,y1=max(0,ys[0]-6),min(H,ys[-1]+7)
            near=N.binary_dilation(m[y0:y1],iterations=2); q=np.where(near|(o[y0:y1]<0)&~N.binary_dilation((o[y0:y1]>=0)&~m[y0:y1],iterations=2),im[y0:y1],255).astype('uint8')
            Image.fromarray(q).quantize(16).save(O+f'scores/lines/{k}-{p}-{r}.png',optimize=True); c.append([round(y0/H*100,3),round(y1/H*100,3)])
        R[k][p]=c
open(O+'music/cuts.js','w').write('/* the lines of music on the printed pages: top and bottom in percent of the page. The pictures are in scores/lines */\nMUSIC.cuts='+json.dumps(R,separators=(',',':'))+';\n')
print({k:sum(map(len,v.values())) for k,v in R.items()})
