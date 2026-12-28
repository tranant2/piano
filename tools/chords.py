import json,bisect
F=json.load(open('full2.json')); PC=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B']
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'maj7':(0,4,7,11),'dim':(0,3,6),'dim7':(0,3,6,9),'m7♭5':(0,3,6,10),'+':(0,4,8)}
def ana(n):
    d=F[n];B=d['bars'];out=[]
    for i,(b,t) in enumerate(B):
        e=B[i+1][1] if i+1<len(B) else d['len']
        w=[0.0]*12;bass=(999,0)
        for x in d['notes']:
            a,z=x[0],x[0]+max(x[1],.02); 
            if x[1]<=.07: continue
            o=min(z,e)-max(a,t-.01)
            if o>.03:
                v=o*(1.6 if x[3] else 1.0); w[x[2]%12]+=v
                if x[2]<bass[0] or (x[2]==bass[0]): bass=(x[2],a)
        tot=sum(w) or 1;best=[]
        for r in range(12):
            for q,iv in Q.items():
                inn=sum(w[(r+k)%12] for k in iv); miss=sum(1 for k in iv if w[(r+k)%12]<tot*.03)
                s=inn/tot-.16*miss-.018*len(iv)+(.07 if bass[0]%12==r else 0); best.append((s,r,q))
        best.sort(reverse=True); s,r,q=best[0]; out.append((b,PC[r]+q+('/'+PC[bass[0]%12] if bass[0]<999 and bass[0]%12!=r else ''),round(s,2),round(s-best[1][0],2)))
    return out
if __name__=='__main__':
    R={}
    for n in F:
        R[n]=ana(n); print('##',n,' '.join(f"{b}:{c}{'?' if s<.72 or g<.02 else ''}" for b,c,s,g in R[n]))
    json.dump(R,open('chords_raw.json','w'))
