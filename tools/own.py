# which line of music does every sign belong to? worked out once here, by looking at what stands closest to it
import asyncio,re,json,glob
from playwright.async_api import async_playwright
JS=r"""async([id,PED])=>{await Core.open(id);const P=Core.piece,A=document.querySelector('#app');A.innerHTML='<div style="width:1080px" id="q">'+P.html+'</div>';const out=[],GL={};for(const pass of[0,1])
document.querySelectorAll('#q .sheet').forEach(sh=>{const pg=+sh.dataset.p,sv=sh.querySelector('svg'),r=sv.getBoundingClientRect(),u=r.width/sv.viewBox.baseVal.width,G=P.geo,T={};G.forEach(g=>{const x=g[8];if(x&&x[0]==pg)T[x[5]]??=1;if(g[2]==pg)T[g[7]]??=1});const L=Object.keys(T).map(Number).sort((a,b)=>a-b);
 const K=[...sv.children],R=K.map(c=>{const b=c.getBoundingClientRect();return[(b.left-r.left)/u,(b.right-r.left)/u,(b.top-r.top)/u,(b.bottom-r.top)/u]});
 const S=[...new Set(K.map((c,i)=>R[i][1]-R[i][0]>60&&R[i][3]-R[i][2]<.6&&c.querySelector('line')?+((R[i][2]+R[i][3])/2).toFixed(2):null).filter(x=>x!=null))].sort((a,b)=>a-b),st=[];S.forEach(y=>{const l=st[st.length-1];if(l&&y-l[l.length-1]<1.6)l.push(y);else st.push([y])});const V=st.filter(s=>s.length>=5);if(V.length!=L.length*2)throw Error(id+' '+pg+' '+V.length+' '+L.length);const Z=L.map((_,i)=>[V[2*i][0],V[2*i+1].at(-1)]);
 const own=Array(K.length).fill(-1),last=G.length;const barLine=t=>{let g=G[0];for(const q of G)if(q[1]<=t+.02)g=q;return g};
 K.forEach((c,i)=>{const y=(R[i][2]+R[i][3])/2,k=Z.findIndex(z=>y>z[0]-1.2&&y<z[1]+1.2);if(k>=0){own[i]=k;return}const n=c.matches('.n')?c:c.querySelector('.n');if(n){const g=barLine(P.notes[n.dataset.i][0]);if(g[2]==pg){const q=L.indexOf(g[7]);if(y>Z[q][0]-14&&y<Z[q][1]+14)own[i]=q;/* small notes of the next bar that already stand at the start of the next line */const x=(R[i][0]+R[i][1])/2;if(q+1<Z.length&&x<g[3]-5&&y>Z[q][1])own[i]=q+1}}});
 /* pedal signs always belong to the line above them: a sign that nearly always stands just under a line is one */
 const gid=c=>{const u=c.querySelector('use'),p=c.querySelector('path');const q=u?document.querySelector(u.getAttribute('href')):p;return q?q.getAttribute('d').replace(/\s+/g,' ').slice(0,70):null};
 K.forEach((c,i)=>{const w=R[i][1]-R[i][0],h=R[i][3]-R[i][2],y=(R[i][2]+R[i][3])/2;if(own[i]>=0)return;const up=Z.findLastIndex(z=>z[1]<y),lo=Z.findIndex(z=>z[0]>y),gl=gid(c);
  if(up<0||lo<0)return;if(c.querySelector('[stroke-dasharray]')&&w>3||c.textContent.trim()=='8'){own[i]=lo;return}if(/^\s*\d\.\s*$/.test(c.textContent)){own[i]=lo;return}if(w>2.5&&h<.7){if(K.some((k,q)=>/^\s*\d\.\s*$/.test(k.textContent)&&R[q][0]>R[i][0]-3&&R[q][1]<R[i][1]+3&&Math.abs(R[q][2]-R[i][2])<3)){own[i]=lo;return}own[i]=id=='waltzb'&&y-Z[up][1]<Z[lo][0]-y?up:lo;return}
  if(/[a-z]{3}/i.test(c.textContent)){own[i]=lo;return}   // tempo and mood words are printed above their line
  const p=c.querySelector('path');if(w>4&&p&&!c.querySelector('.n')){const m=p.getScreenCTM(),T=p.getTotalLength(),at=f=>{const q=p.getPointAtLength(T*f);return[q.x*m.a+q.y*m.c+m.e,(q.x*m.b+q.y*m.d+m.f)]};let A=at(0),B=A;for(let f=.3;f<.7;f+=.01){const q=at(f);if(Math.abs(q[0]-A[0])>Math.abs(B[0]-A[0]))B=q}const M=at(.25),dev=(A[1]+(B[1]-A[1])*(M[0]-A[0])/((B[0]-A[0])||1)-M[1])/u;if(Math.abs(dev)>.35){own[i]=dev>0?lo:up;return}}   // an arch stands over its notes, a bowl hangs under them
  if(!gl||w<1.2)return;const near=y-Z[up][1]<Z[lo][0]-y;if(!pass){const q=GL[gl]??=[0,0];q[near?0:1]++}else{const q=GL[gl];if(PED.includes(gl)||q[0]>=8&&q[0]/(q[0]+q[1])>.85)own[i]=up}});
 if(!pass)return;
 const D=(a,b)=>Math.max(0,a[0]-b[1],b[0]-a[1])*1.1+Math.max(0,a[2]-b[3],b[2]-a[3]),U=K.map((_,i)=>i).filter(i=>own[i]<0),best=U.map(i=>{let m=[1e9,0];own.forEach((o,j)=>{if(o>=0&&!(R[j][1]-R[j][0]>60&&R[j][3]-R[j][2]<.6)){const d=D(R[i],R[j]);if(d<m[0])m=[d,o]}});return m});
 while(U.length){let k=0;best.forEach((b,i)=>{if(b[0]<best[k][0])k=i});const i=U[k];own[i]=best[k][1];U.splice(k,1);best.splice(k,1);U.forEach((j,q)=>{const d=D(R[j],R[i]);if(d<best[q][0])best[q]=[d,own[i]]})}
 out[pg]=own});return[out,Object.entries(GL).filter(([k,q])=>q[0]>=20&&q[0]/(q[0]+q[1])>.97).map(([k])=>k)]}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport=dict(width=1200,height=900))
    ped=set()
    for f in ['app/core/scores/grande.js','app/core/scores/minute.js','app/core/scores/noct.js']+sorted(glob.glob('app/core/scores/*.js')):
        n=f.split('/')[-1][:-3]; s=open(f).read(); s=re.sub(r',"own":\[\[.*?\]\]','',s); open(f,'w').write(s)
        await pg.goto('file:///home/claude/piano/app/index.html'); await pg.wait_for_timeout(300)
        o,pd=await pg.evaluate(JS,[n,sorted(ped)]);
        if f.split('/')[-1] in('grande.js','minute.js','noct.js'): ped|=set(pd)
        assert s.endswith('};'); open(f,'w').write(s[:-2]+',"own":'+json.dumps(o,separators=(',',':'))+'};'); print(n,len(ped),len(pd))
    await b.close()
asyncio.run(main())
