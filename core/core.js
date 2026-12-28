/* SHARED BACKEND. Songs, sound, score, saved choices. No looks in here: designs live in /designs.
   A design calls Core.open(id), Core.toggle(), Core.spot(i) and listens with Core.on(event, fn). */
(()=>{
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const HERE=new URL('.',document.currentScript.src).href;
/* ---- songs ---- */
const C=(id,st,t,by,sk,bpm,unit)=>({id,tab:'c',st,t,by,sk,bpm,unit});
const CLASSICAL=[
C('waltzam',1,'Waltz in A minor, op. posth.','Chopin','The one you are learning now',126,'quarter'),
C('gymno1',1,'Gymnopédie No. 1','Satie','Waltz left hand, pedal',74,'quarter'),
C('arabesque',1,'Arabesque, op. 100 no. 2','Burgmüller','Light finger runs',112,'quarter'),
C('bwv934',1,'Little Prelude in C minor, BWV 934','Bach','Independent hands',126,'quarter'),
C('elise',2,'Für Elise','Beethoven','Broken chords',136,'eighth'),
C('prel4',2,'Prelude in E minor, op. 28 no. 4','Chopin','Hearing chords, soft left hand',58,'quarter'),
C('inv1',2,'Invention No. 1','Bach','Independent hands',76,'quarter'),
C('waltzb',3,'Waltz in B minor, op. 69 no. 2','Chopin','Waltz jumps, flexible timing',138,'quarter'),
C('gnoss1',3,'Gnossienne No. 1','Satie','Free timing',76,'quarter'),
C('noct',4,'Nocturne in E flat, op. 9 no. 2','Chopin','Left-hand reach, decorated melody',124,'eighth'),
C('minute',4,'Minute Waltz, op. 64 no. 1','Chopin','Fast runs in three',230,'quarter'),
C('clair',5,'Clair de lune','Debussy','Soft colour, pedal',132,'eighth'),
C('grande',5,'Grande valse brillante, op. 18','Chopin','Speed in three',200,'quarter')];
const M=(id,st,i,t,by)=>({id,tab:'f',st,t,by,m:'medley',part:i,g:'Your Ghibli Medley'});
const MU=window.MUSIC||{},HAS=!!MU.howl;
const FUN=[{id:'howl',tab:'f',goal:1,st:6,t:'Merry-Go-Round of Life',by:"Howl's Moving Castle, arr. Animenz",m:'howl',g:'Your goal'},
M('med_arrietty',3,4,"Arrietty's Song",'The Secret World of Arrietty, arr. Animenz'),M('med_summer',4,3,"One Summer's Day",'Spirited Away, arr. Animenz'),M('med_laputa',4,0,'The Girl Who Fell From the Sky','Castle in the Sky, arr. Animenz'),M('med_wind',4,2,'The Path of the Wind','My Neighbor Totoro, arr. Animenz'),M('med_mononoke',5,1,'Mononoke Hime','Princess Mononoke, arr. Animenz'),M('med_journey',5,5,'A Journey','The Wind Rises, arr. Animenz'),
...Object.entries(MU.songs||{}).map(([id,d])=>({id,tab:'f',st:d.st,t:d.t,by:d.by,e:d,g:'Anime songs'}))].filter(x=>HAS||!x.m);
let USER={};
/* ---- saved choices: same storage as before, so nothing is lost ---- */
let S={song:{},test:{}};try{S=Object.assign(S,JSON.parse(localStorage.getItem('howl')||'{}'))}catch(e){}
S.check??={};
for(const [o,n] of [['m1','med_arrietty'],['m3','med_arrietty'],['m2','med_summer'],['m2b','med_laputa'],['m4b','med_laputa'],['m4','med_wind'],['s6','howl']])if(S.song[o]&&!S.song[n])S.song[n]=S.song[o];
const save=()=>{try{localStorage.setItem('howl',JSON.stringify(S))}catch(e){}};
const dupe=(id,u)=>{const m=MU.songs;return !!m&&(m[id]||(id=='again'&&m.kirameki))};
const staged=x=>{const t=(window.STAGE||{})[x.id];return t?{...x,st:t[0],lv:t[1]}:x};
const all=()=>[...CLASSICAL,...FUN,...Object.entries(USER).filter(([id,u])=>!dupe(id,u)).map(([id,u])=>({id,tab:'f',t:u.t,by:u.by,user:1,g:'Added by you'}))].map(staged);
const status=id=>S.song[id]=='done'?'done':['want','now'].includes(S.song[id])?'learn':'';
/* ---- events ---- */
const L={};const on=(e,f)=>((L[e]??=[]).push(f),()=>L[e]=L[e].filter(x=>x!==f)),emit=(e,...a)=>(L[e]||[]).slice().forEach(f=>f(...a));
/* ---- pieces ---- */
let P=null,cur=null,score=null,scroller=null,pad=[0,0],opt={speed:100,hand:'b',loop:false,rub:false},spotIx=-1,opening=0;
const loading={};
const getScore=id=>window.SCORES&&SCORES[id]?Promise.resolve(SCORES[id]):loading[id]??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=HERE+'scores/'+id+'.js';s.onload=()=>ok(SCORES[id]);s.onerror=()=>{delete loading[id];no(Error('score'))};document.head.append(s)});
/* a printed page (picture): where every bar and line stands. Units: page width = 100 */
const TALL=1.4146;
function pageGeo(B,a,b,C={},TALL=1.4146){const pages=[],G=[];let sys=-1,last='',n=0;const L={};B.forEach(q=>{(L[q[1]]??=[]).includes(q[4])||L[q[1]].push(q[4])});
 B.forEach(q=>{const k=q[1]+'-'+q[4],row=L[q[1]].indexOf(q[4]),same=B.filter(z=>z[1]==q[1]),up=row?same.find(z=>z[4]==L[q[1]][row-1])[5]:0,dn=L[q[1]][row+1];if(q[0]<a-.05||q[0]>=b-.05)return;pages[q[1]]??=`viewBox="0 0 100 ${100*TALL}"`;
  const cu=(C[q[1]]||[])[row],top=cu?cu[0]:row?(up+q[4])/2:Math.max(0,q[4]-4.4),bot=cu?cu[1]:dn!=null?(q[5]+dn)/2:Math.min(95.5,q[5]+2.6);G.push([++n,q[0],q[1],q[2],q[3],+(top*TALL).toFixed(2),+(bot*TALL).toFixed(2),row])});return{geo:G,pages,tall:TALL}}
async function piece(x){
 if(x.tab=='c'){const d=await getScore(x.id);if(!$('#defs-'+x.id)){const h=document.createElement('div');h.id='defs-'+x.id;h.style.cssText='position:absolute;width:0;height:0;overflow:hidden';h.setAttribute('aria-hidden','true');h.innerHTML=`<svg width="0" height="0"><defs>${d.defs}</defs></svg>`;document.body.append(h)}
  return{kind:'svg',notes:d.notes,all:[0,d.len],geo:d.bars,pages:d.pages,own:d.own,html:d.pages.map((p,i)=>`<div class="sheet" data-p="${i}">${p}</div>`).join('')}}
 if(x.m){const d=MU[x.m];let a=0,b=d.len;if(x.part!=null){a=d.parts[x.part][1];b=d.parts[x.part+1]?d.parts[x.part+1][1]:d.len}
  const N=d.notes,pn=n=>x.m+'-'+(x.m=='medley'?String(n).padStart(2,'0'):n),pg=[...new Set(N.filter(n=>n[0]>=a-.3&&n[0]<b-.3).map(n=>n[5]))].sort((p,q)=>p-q);
  if(window.NOTES[x.id])return{kind:'img',notes:N,all:[Math.max(0,a-.15),b],bars:d.bars,...pageGeo(d.bars,a,b,(MU.cuts||{})[x.m]),src:(p,r)=>`scores/lines/${x.m}-${p}-${r}.png`,html:''};
  return{kind:'img',notes:N,all:[Math.max(0,a-.15),b],parts:x.goal?d.parts:null,bars:d.bars,html:pg.map(p=>`<div class="sheet" data-p="${p}"><img src="scores/${pn(p)}.png" alt="Page ${p} of the score"></div>`).join('')}}
 const d=x.user?USER[x.id].data:x.e,b={notes:d.notes,all:[0,d.len]};
 if(d.pages&&window.NOTES[x.id])return{...b,kind:'img',bars:d.bars,...pageGeo(d.bars,0,d.len,(MU.cuts||{})[x.id],d.tall),src:(p,r)=>`scores/lines/${x.id}-${p}-${r}.png`,html:''};
 if(d.pages)return{...b,kind:'img',bars:d.bars,html:d.pages.map((n,i)=>`<div class="sheet" data-p="${i+1}"><img src="scores/${n}.png" alt="Page ${i+1} of the score"></div>`).join('')};
 if(d.geo&&window.NOTES[x.id])return{...b,kind:'svg',geo:d.geo,pages:d.pagesvg,own:d.own,html:d.pagesvg.map((p,i)=>`<div class="sheet" data-p="${i}">${p}</div>`).join(''),note:d.heard?'heard':'midi'};
 if(d.pagesvg)return{...b,kind:'svg',html:`<div class="sheet">${d.pagesvg[0]}</div>`,note:'Made from a MIDI file, so some rhythms and hand splits may differ from the original.'};
 if(d.svg)return{...b,kind:'svg',html:`<div class="sheet">${d.svg}</div>`,note:d.heard?'Written down by computer from a live performance. The bar lines follow the player\'s beat, and a few rhythms are approximate.':'Made from a MIDI file, so some rhythms and hand splits may differ from the original.'};
 return{...b,kind:'svg',html:`<div class="sheet">${staff(d)}</div>`,note:d.free?'A recorded performance with free timing, so there are no bar lines.':'Drawn from a MIDI file, without rests or fingering.'}}
async function open(id){stop();const x=all().find(q=>q.id==id);if(!x)return;/* say so at once, before the work starts */emit('opening',x);if(P)await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));const my=++opening;let p;try{p=await piece(x)}catch(e){emit('error','This score did not load. Check that the “core/scores” folder is still next to the app.');return}if(my!=opening)return;
 cur=x;P=p;[P.a,P.b]=P.all;pos=P.a;spotIx=-1;opt={speed:100,hand:'b',loop:false,rub:opt.rub,drill:null};S.last=id;save();emit('song',x)}
/* ---- score on the page ---- */
/* el shows the score. scroll = what moves when the music goes on; space = [top, bottom] covered by bars */
function mount(el,scroll,space,split){score=el;scroller=scroll||el;pad=space||[0,0];if(!P)return;el.innerHTML=P.html;if(split&&P.geo)lines(el);el.onclick=tap;P.cuts=null;P.els=[];el.querySelectorAll('.n').forEach(e=>(P.els[e.dataset.i]??=[]).push(e));
 if(P.kind=='img'&&P.all[0]>0){const f=P.notes.find(n=>n[0]>=P.all[0]);Promise.all([...el.querySelectorAll('img')].map(i=>i.decode?i.decode().catch(()=>{}):0)).then(()=>{if(score==el&&!playing)see(f,true)})}emit('score',el)}
/* cut every page into single lines of music, so a design can write between them: .line[data-l="page-line"] */
function lines(el){if(P.src){let last='';P.geo.forEach(g=>{const k=g[2]+'-'+g[7];if(k==last)return;last=k;el.insertAdjacentHTML('beforeend',`<div class="line" data-l="${k}"><svg viewBox="0 ${g[5]} 100 ${(g[6]-g[5]).toFixed(2)}"><image href="${P.src(g[2],g[7])}" y="${g[5]}" width="100" height="${(g[6]-g[5]).toFixed(2)}" preserveAspectRatio="none"/></svg><span class="bno">${g[0]}</span></div>`)});return}
 const G={};P.geo.forEach(g=>{const x=g[8];if(x)G[x[0]+'-'+x[5]]??=[g[0],g[1],x[0],x[1],x[2],x[3],x[4],x[5]];G[g[2]+'-'+g[7]]??=g});const T=Object.values(G),of=t=>{const g=barAt(t);return g[2]+'-'+g[7]},box={};
 el.querySelectorAll('.sheet').forEach(sh=>{const pg=+sh.dataset.p,svg=$('svg',sh),v=vbox(P.pages[pg]),L=T.filter(g=>g[2]==pg).sort((a,b)=>a[7]-b[7]);L.forEach(g=>{const d=document.createElement('div'),s=svg.cloneNode(false);d.className='line';d.dataset.l=pg+'-'+g[7];s.setAttribute('viewBox',`${v[0]} ${g[5]} ${v[2]} ${(g[6]-g[5]).toFixed(1)}`);d.append(s);el.append(d);box[d.dataset.l]=s});
  /* where each sign really sits decides its line; notes follow their bar, except small notes that already stand on the next line */
  const r=P.own?0:svg.getBoundingClientRect(),K=[...svg.children],Y=P.own?0:K.map(c=>{const q=c.getBoundingClientRect();return v[1]+((q.top+q.bottom)/2-r.top)/r.height*v[3]});
  if(P.own){K.forEach((c,i)=>box[pg+'-'+L[P.own[pg][i]][7]].append(c));sh.remove();return}
  K.forEach((c,i)=>{const n=c.matches('.n')?c:$('.n',c),near=L.findIndex(g=>Y[i]<g[6]);let q=near<0?L.length-1:near;if(n){const k=L.findIndex(g=>pg+'-'+g[7]==of(P.notes[n.dataset.i][0]));if(k>=0&&q!=k+1&&Y[i]>L[k][5]-3&&Y[i]<L[k][6]+3)q=k}box[pg+'-'+L[q][7]].append(c)});sh.remove()})}
/* bars a to b as boxes, one per line of music: {page, x, y, w, h} in % of the page, plus the raw view box */
const VB=new Map(),vbox=p=>{let v=VB.get(p);if(!v){v=p.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);VB.set(p,v)}return v};
function boxes(a,b,geo=P&&P.geo,pages=P&&P.pages){const R=[];(geo||[]).filter(g=>g[0]>=a&&g[0]<=b).forEach(g=>{const x=g[8];if(x)R.push({page:x[0],sys:x[5],x0:x[1],x1:x[2],y0:x[3],y1:x[4]});const l=R[R.length-1];if(l&&l.page==g[2]&&l.sys==g[7]){l.x1=g[4]}else R.push({page:g[2],sys:g[7],x0:g[3],x1:g[4],y0:g[5],y1:g[6]})});
 return R.map(r=>{const v=vbox(pages[r.page]);return{...r,vb:v,x:(r.x0-v[0])/v[2]*100,y:(r.y0-v[1])/v[3]*100,w:(r.x1-r.x0)/v[2]*100,h:(r.y1-r.y0)/v[3]*100}})}
/* a cut-out of the score showing only the lines that hold bars a to b */
function excerpt(el,a,b){if(!P||!P.geo){el.innerHTML='';return}el.innerHTML='';boxes(a,b).forEach(r=>{const h=document.createElement('div');h.className='cut';h.innerHTML=P.pages[r.page].replace(/viewBox="[^"]+"/,`viewBox="${r.vb[0]} ${r.y0} ${r.vb[2]} ${(r.y1-r.y0).toFixed(1)}"`);const s=$('svg',h),q=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [k,v] of Object.entries({x:r.x0,y:r.y0+.4,width:r.x1-r.x0,height:r.y1-r.y0-.8,class:'zone'}))q.setAttribute(k,v);s.prepend(q);
  /* drop notes outside this line to keep it light */
  const g=(P.geo||[]).filter(z=>z[2]==r.page&&z[7]==r.sys),t0=g[0][1]-.02,last=P.geo.indexOf(g[g.length-1]),t1=P.geo[last+1]?P.geo[last+1][1]:1e9;s.querySelectorAll('.n').forEach(n=>{const t=P.notes[n.dataset.i][0];if(t<t0||t>=t1+.02)n.remove()});el.append(h);h.scrollLeft=(r.x0-r.vb[0])/r.vb[2]*h.scrollWidth-20});
 P.cuts=[];P.cutEl=el;el.querySelectorAll('.n').forEach(e=>(P.cuts[e.dataset.i]??=[]).push(e));el.onclick=e=>{const g=e.target.closest('.n');if(g)start(P.notes[+g.dataset.i][0])}}
/* only the chosen bars, cut out of the score at one common size. list = [[element, from, to], ...] */
function snips(list){score=null;P.els=null;P.cuts=[];if(!P.geo)return;list.forEach(([el,a,b])=>{el.innerHTML=boxes(a,b).map(r=>{/* the first bar of a line keeps its clef and key */const g0=P.geo.find(g=>g[2]==r.page&&g[7]==r.sys);if(g0&&g0[3]>=r.x0-.1)r.x0=2;const w=r.x1-r.x0+1.5;return`<div class="snip" style="--mm:${w.toFixed(1)}">${P.pages[r.page].replace(/viewBox="[^"]+"/,`viewBox="${(r.x0-1).toFixed(1)} ${r.y0} ${w.toFixed(1)} ${(r.y1-r.y0).toFixed(1)}"`)}</div>`}).join('');const A=barTime(a)-.35,B=barTime(b+1)+.02;
 el.querySelectorAll('.n').forEach(n=>{const i=n.dataset.i,t=P.notes[i][0];if(t<A||t>B)n.remove();else(P.cuts[i]??=[]).push(n)});el.onclick=e=>{const g=e.target.closest('.n');if(g)from(P.notes[+g.dataset.i][0])}})}
function mark(i){const n=P.notes[i];if(P.src){const g=barAt(n[0]),s=score&&$(`.line[data-l="${g[2]}-${g[7]}"]>svg`,score);if(!s||n[5]!=g[2])return[];const c=document.createElementNS('http://www.w3.org/2000/svg','circle');for(const[k,v]of Object.entries({cx:n[6],cy:n[7]*P.tall,r:.85,class:'hotdot hot'}))c.setAttribute(k,v);s.append(c);return[c]}if(P.kind=='img'){const g=score&&$(`.sheet[data-p="${n[5]}"]`,score);if(!g)return[];const e=document.createElement('i');e.className='dot';e.style.left=n[6]+'%';e.style.top=n[7]+'%';g.append(e);return[e]}const e=[...(P.els&&P.els[i]||[]),...(P.cuts&&P.cuts[i]||[])];e.forEach(z=>z.classList.add('hot'));return e}
function see(n,jump){const s=score,c=scroller;if(!s||!n||!s.isConnected||s.offsetParent===null)return;let e,f0=0,f1=1;
 if(P.kind=='img'&&!P.geo){e=$(`.sheet[data-p="${n[5]}"]`,s);const b=P.bars.find(b=>b[1]==n[5]&&n[7]>=b[4]-1&&n[7]<=b[5]+1);f0=(b?b[4]:n[7]-5)/100;f1=(b?b[5]:n[7]+7)/100}
 else if(P.geo){const g=barAt(n[0]),v=vbox(P.pages[g[2]]);e=$(`.line[data-l="${g[2]}-${g[7]}"]`,s);if(!e){e=$(`.sheet[data-p="${g[2]}"]`,s);f0=(g[5]-v[1])/v[3];f1=(g[6]-v[1])/v[3]}}
 else e=(P.els[P.notes.indexOf(n)]||[])[0];
 if(!e)return;const r=e.getBoundingClientRect();if(!r.width)return;const root=c==document.scrollingElement,ct=root?0:c.getBoundingClientRect().top,y=r.top+r.height*f0-ct+c.scrollTop,h=Math.max(r.height*(f1-f0),P.geo||P.kind=='img'?0:110),P0=typeof pad[0]=='function'?pad[0]():+pad[0],P1=typeof pad[1]=='function'?pad[1]():pad[1],top=c.scrollTop+P0,bot=c.scrollTop+(root?innerHeight:c.clientHeight)-P1;
 if(s.scrollWidth>s.clientWidth+4&&P.src){const q=where(n[0]).x/100*e.offsetWidth-s.scrollLeft;if(jump||q<20||q>s.clientWidth-60)s.scrollLeft+=q-60}
 if(s.scrollWidth>s.clientWidth+4&&P.geo&&P.kind=='svg'){const e2=(P.els[P.notes.indexOf(n)]||[])[0];if(e2){const q=e2.getBoundingClientRect().left-s.getBoundingClientRect().left;if(jump||q<10||q>s.clientWidth-40)s.scrollLeft+=q-60}}
 if(jump||y<top-2||y+h>bot)c.scrollTop=Math.max(0,y-P0-10)}
const barAt=t=>{const g=P&&P.geo;if(!g)return null;let a=0,b=g.length-1;while(a<b){const m=(a+b+1)>>1;if(g[m][1]<=t+.02)a=m;else b=m-1}return g[a]};
function tap(e){if(P.src){const l=e.target.closest('.line>svg');if(!l)return;const[pg,sy]=l.parentNode.dataset.l.split('-').map(Number),r=l.getBoundingClientRect(),v=l.viewBox.baseVal,x=(e.clientX-r.left)/r.width*100,y=v.y+(e.clientY-r.top)/r.height*v.height;let b=-1,z=60;P.notes.forEach((n,i)=>{if(n[5]!=pg||n[0]<P.all[0]||n[0]>=P.all[1]||barAt(n[0])[7]!=sy)return;const d=(n[6]-x)**2+(n[7]*P.tall-y)**2;if(d<z){z=d;b=i}});if(b>=0)from(P.notes[b][0]);return}if(P.kind=='img'){const g=e.target.closest('.sheet');if(!g)return;const r=g.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;let b=-1,z=1e9;P.notes.forEach((n,i)=>{if(n[5]!=g.dataset.p||n[0]<P.all[0]||n[0]>=P.all[1])return;const d=(n[6]-x)**2+((n[7]-y)*1.41)**2;if(d<z){z=d;b=i}});if(b>=0&&z<60)from(P.notes[b][0])}else{const g=e.target.closest('.n');if(g)from(P.notes[+g.dataset.i][0])}}
function from(t){if(t<P.a||t>=P.b)region();start(t)}
/* ---- choosing what to play ---- */
function region(a,b,loop){if(a==null){[P.a,P.b]=P.all;spotIx=-1}else{P.a=Math.max(P.all[0],a);P.b=Math.min(P.all[1],b)}if(loop!=null)opt.loop=loop;pos=P.a;emit('region')}
const barTime=b=>{const g=P.geo.find(q=>q[0]>=b);return g?g[1]:P.all[1]};
function bars(a,b,loop=true){endDrill();const w=playing;stop();region(barTime(a)-.02,barTime(b+1)-.02,loop);see(P.notes.find(n=>n[0]>=P.a),true);if(w)start(P.a)}
function spot(i,play){const s=notes()&&notes().spots[i];if(!s)return;endDrill();stop();spotIx=i;opt.speed=notes().start;opt.hand=s.h=='R'?'0':s.h=='L'?'1':'b';region(barTime(s.b[0])-.02,barTime(s.b[1]+1)-.02,true);spotIx=i;see(P.notes.find(n=>n[0]>=P.a),true);emit('options');emit('region');if(play)start(P.a)}
/* the bars now chosen to play */
const range=()=>P&&P.geo?[barAt(P.a+.06)[0],barAt(P.b-.06)[0]]:null;
function whole(){endDrill();const w=playing;stop();opt.loop=false;opt.hand='b';opt.speed=100;region();emit('options');if(w)start(P.a)}
function part(i){endDrill();const w=playing;stop();if(i<0)region();else region(P.parts[i][1]-.15,P.parts[i+1]?P.parts[i+1][1]-.02:P.all[1]);see(P.notes.find(n=>n[0]>=P.a),true);if(w)start(P.a)}
function set(k,v){if(k!='rub'&&opt.drill)endDrill();opt[k]=v;emit('options');if(playing&&k!='loop')start(pos)}
const notes=()=>cur&&window.NOTES[cur.id]||null;
/* ---- sound ---- */
let ctx,buf={},master,playing=false,pos=0,srcs=[],timer,tok=0,live=[];
/* iPad and iPhone: sound must be switched on by a real touch, and should not be cut by the silent switch */
function wake(){if(!ctx)init();if(ctx&&ctx.state!='running')ctx.resume().catch(()=>{})}
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
for(const k of['touchend','click','keydown'])document.addEventListener(k,wake,{passive:true,capture:true});
let loaded=null;const init=()=>loaded??=setup();
async function setup(){ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=1.15;const c=ctx.createDynamicsCompressor();master.connect(c);c.connect(ctx.destination);await Promise.all(Object.entries(window.SAMPLES).map(async([m,b])=>{const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);buf[m]=await ctx.decodeAudioData(a.buffer)}))}
function hit(m,w,d,v){let b=0,z=99;for(const k in buf){const q=Math.abs(k-m);if(q<z){z=q;b=+k}}const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[b];s.playbackRate.value=2**((m-b)/12);d=Math.max(.06,d);g.gain.setValueAtTime(v,w);g.gain.setValueAtTime(v,w+d);g.gain.exponentialRampToValueAtTime(.001,w+d+.25);s.connect(g).connect(master);s.start(w);s.stop(w+d+.3);srcs.push(s);s.onended=()=>{const i=srcs.indexOf(s);if(i>=0)srcs.splice(i,1)}}
function vol(n,N,i){let top=true;for(let k=i-12;k<i+12;k++){const q=N[k];if(q&&q!==n&&q[3]==n[3]&&Math.abs(q[0]-n[0])<.03&&q[2]>n[2])top=false}return n[3]?.3:top?.62:.36}
/* ---- rubato: how late (+) or early (-) each hand is at a moment of the score, in seconds ---- */
const ease=x=>x<=0?0:x>=1?1:(1-Math.cos(Math.PI*x))/2;
const when=b=>{const g=P.geo,i=g.findIndex(q=>q[0]==Math.floor(b));if(i<0)return P.all[1];return g[i][1]+(b-Math.floor(b))*((g[i+1]?g[i+1][1]:P.all[1])-g[i][1])};
function bends(){if(!P||!P.geo)return[];return P.bend??=((window.STORY[cur.id]||{}).rub||{marks:[]}).marks.map(([a,b,k,kind,amt])=>{const A=when(a),B=barTime(b+1);return{A,B,K:Math.min(B,Math.max(A,kind=='r'?B:when(k))),kind,amt}})}
function late(t,h){let s=0;for(const m of bends()){if(t<=m.A||m.kind=='h'&&h)continue;if(m.kind=='r')s+=m.amt*(t>=m.B?1:((t-m.A)/(m.B-m.A))**2);else if(t<m.B)s+=(m.kind=='p'?-1:1)*m.amt*(t<m.K?ease((t-m.A)/(m.K-m.A)):1-ease((t-m.K)/(m.B-m.K)))}return s}
/* above 0 = taking time, below 0 = giving it back */
const stretch=t=>(late(t+.06,0)-late(t-.06,0))/.12;
/* where a moment sits on the page: line and % across */
function where(t){const g=barAt(t);if(!g)return null;const i=P.geo.indexOf(g),e=P.geo[i+1]?P.geo[i+1][1]:P.all[1],f=Math.min(1,Math.max(0,(t-g[1])/(e-g[1]||1))),v=vbox(P.pages[g[2]]);return{line:g[2]+'-'+g[7],x:(g[3]+f*(g[4]-g[3])-v[0])/v[2]*100,bar:g[0]}}
/* ---- technique drills: the song's own bars, played in a practice mode ----
   ladder = loops, 5% faster each round. rhythm = fast notes long-short, then short-long. block = the notes of each beat together. back = last bar, last two bars, ... slow = half speed */
const beatsOf=()=>{const s=String((notes()||{}).beat||'');const m=s.match(/(\d+)\/8/);if(m)return m[1]%3?+m[1]:m[1]/3;const k=s.match(/\d+/);return k?+k[0]:4};
function drill(d,ix){endDrill();stop();spotIx=-1;const was={speed:opt.speed,hand:opt.hand,loop:opt.loop,rub:opt.rub};opt.drill={...d,ix,round:1,was};opt.rub=false;opt.loop=true;opt.hand=d.h=='R'?'0':d.h=='L'?'1':'b';opt.speed={ladder:50,rhythm:60,block:60,back:65,slow:50}[d.mode]||50;drillArea();emit('options');see(P.notes.find(n=>n[0]>=P.a),true);emit('drill',opt.drill);start(P.a)}
function drillArea(){const d=opt.drill,n=d.b[1]-d.b[0]+1,k=d.mode=='back'?Math.min(n,Math.ceil(d.round/2)):n;region(barTime(d.b[1]-k+1)-.02,barTime(d.b[1]+1)-.02,true)}
function drillNext(){const d=opt.drill;d.round++;if(d.mode=='ladder')opt.speed=Math.min(100,45+d.round*5);if(d.mode=='back'){if(Math.ceil(d.round/2)>d.b[1]-d.b[0]+1)d.round-=2;drillArea()}emit('options');emit('drill',d);start(P.a)}
const endDrill=()=>{if(opt.drill){Object.assign(opt,opt.drill.was,{drill:null});emit('options');emit('drill',null)}};
/* the changed times of the notes in a drill */
function drillTimes(M){const d=opt.drill;if(!d)return M;const G=P.geo;
 if(d.mode=='block'){const c=beatsOf();return M.map(([T,n,i])=>{const g=barAt(n[0]),k=G.indexOf(g),e=G[k+1]?G[k+1][1]:P.all[1],u=(e-g[1])/c;return[g[1]+Math.floor((n[0]-g[1])/u+.04)*u,n,i]})}
 if(d.mode=='rhythm'){const ls=d.round%2,out=M.map(m=>m.slice());for(const h of[0,1]){const t=[...new Set(M.filter(m=>m[1][3]==h&&m[1][1]>.01).map(m=>+m[0].toFixed(3)))].sort((a,b)=>a-b),mv={};let i=0;while(i<t.length-1){const a=t[i+1]-t[i];if(a>.03&&a<.42&&(i+2>=t.length||Math.abs((t[i+2]-t[i+1])/a-1)<.35)){mv[t[i+1]]=t[i]+a*(ls?1.55:.45);i+=2}else i++}out.forEach(m=>{const k=+m[0].toFixed(3);if(m[1][3]==h&&mv[k])m[0]=mv[k]})}return out}
 return M}
async function start(p){stop();const my=++tok;emit('play','loading');await init();await ctx.resume();if(my!=tok)return;playing=true;emit('play','on');const N=P.notes,spd=opt.speed/100,hand=opt.hand,off=opt.rub?late:()=>0,M=[];N.forEach((n,i)=>{if(n[0]>=p-1e-6&&n[0]<P.b-.02)M.push([n[0]+off(n[0],n[3]),n,i])});if(opt.drill)drillTimes(M).forEach((m,k)=>M[k]=m);M.sort((a,b)=>a[0]-b[0]);
 let nx=0,hi=0,Q=p+off(p,1),last=ctx.currentTime+.12;const end=P.b+off(P.b,1);
 const loop=()=>{if(!playing||my!=tok)return;const now=ctx.currentTime,dt=Math.max(0,now-last);if(now>last)last=now;
 const v=spd,wait=Math.max(0,last-now);Q+=dt*v;let s=Q;for(let k=0;k<4;k++)s=Q-off(s,1);pos=Math.max(p,s);
 while(nx<M.length&&M[nx][0]<Q+.22*v+.02){const[T,n,i]=M[nx];if(n[4]&&(hand=='b'||hand==n[3]))hit(n[2],Math.max(now,now+wait+(T-Q)/v),n[4]/spd,vol(n,N,i));nx++}
 let sh=null;while(hi<M.length&&M[hi][0]<=Q&&!wait){const[T,n,i]=M[hi];if(hand=='b'||hand==n[3]){live.push([T+Math.max(n[1],.12),mark(i),n]);emit('note',n,true);sh=n}hi++}if(sh)see(sh);
 live=live.filter(([e,z,n])=>{if(Q>=e){z.forEach(k=>k.className=='dot'||k.tagName=='circle'?k.remove():k.classList.remove('hot'));emit('note',n,false);return false}return true});emit('tick',pos);
 if(Q>=end){if(opt.drill)drillNext();else if(opt.loop)start(P.a);else{stop();pos=P.a;emit('tick',pos)}return}timer=setTimeout(loop,20)};loop()}
function stop(){tok++;const was=playing;playing=false;clearTimeout(timer);srcs.slice().forEach(s=>{try{s.stop()}catch(e){}});srcs=[];live.forEach(([e,z,n])=>{z.forEach(k=>k.className=='dot'||k.tagName=='circle'?k.remove():k.classList.remove('hot'));emit('note',n,false)});live=[];emit('play','off')}
const toggle=()=>playing?stop():start(pos>=P.b-.1||pos<P.a?P.a:pos);
/* ---- which bars come back? [{a, b, of, to, diff}]: bars a to b repeat the bars from "of"; diff = bars that changed ---- */
function repeats(){if(!P||!P.geo)return[];if(P.rep)return P.rep;const G=P.geo,N=P.notes,sig=G.map((g,i)=>{const e=G[i+1]?G[i+1][1]:P.all[1],o={R:[],L:[]};N.forEach(n=>{if(n[0]>=g[1]-.03&&n[0]<e-.03)o[n[3]?'L':'R'].push(Math.round((n[0]-g[1])*12)+':'+n[2])});return[o.R.sort().join(),o.L.sort().join()]});
 const same=(i,j)=>sig[i][0]==sig[j][0]&&sig[i][1]==sig[j][1],out=[],done=new Set();let i=0;
 while(i<G.length){let best=null;for(let j=0;j<i;j++){if(done.has(j)||!same(i,j))continue;let k=0,last=0,d=[];while(i+k<G.length&&j+k<i){if(same(i+k,j+k))last=k+1;else{d.push(i+k);if(d.length>Math.max(1,(k+1)/4))break}k++}d=d.filter(x=>x<i+last);if(last-d.length>=4&&(!best||last-d.length>best.n-best.d.length))best={j,n:last,d}}
  if(best){for(let k=0;k<best.n;k++)if(!best.d.includes(i+k))done.add(i+k);out.push({a:G[i][0],b:G[i+best.n-1][0],of:G[best.j][0],to:G[best.j+best.n-1][0],diff:best.d.map(x=>G[x][0])});i+=best.n}else i++}
 return P.rep=out}
/* ---- how busy each bar is: notes per beat of time, plus big jumps in one hand ---- */
function effort(){if(!P)return[];if(P.eff)return P.eff;const N=P.notes,[A,Z]=P.all,G=P.geo?P.geo.map((g,i)=>[g[1],P.geo[i+1]?P.geo[i+1][1]:Z,g[0]]):Array.from({length:Math.ceil((Z-A)/2)},(_,i)=>[A+i*2,Math.min(Z,A+i*2+2),0]);
 const r=G.map(([a,e])=>{const q=N.filter(n=>n[4]&&n[0]>=a-.02&&n[0]<e-.02),T=Math.max(.5,e-a);let j=0;for(const h of[0,1]){const m=q.filter(n=>n[3]==h);for(let k=1;k<m.length;k++){const d=Math.abs(m[k][2]-m[k-1][2]),t=m[k][0]-m[k-1][0];if(d>9&&t>.03&&t<.9)j+=d/12}}return(q.length+j*2)/T});
 const mx=[...r].sort((a,b)=>a-b)[Math.floor(r.length*.97)]||1;return P.eff=r.map((v,i)=>({t:G[i][0],e:G[i][1],bar:G[i][2],v:Math.min(1,v/mx)}))}
async function tone(m){await init();await ctx.resume();hit(m,ctx.currentTime+.01,.9,.5)}
/* ---- MIDI ---- */
function staff(d){const W=1000,per=4,sp=9,LH=250,NMS=[0,0,1,1,2,3,3,4,4,5,5,6],ALT=[0,1,0,1,0,0,1,0,1,0,1,0],NMF=[0,1,1,2,2,3,4,4,5,5,6,6],ALF=[0,-1,0,-1,0,0,-1,0,-1,0,-1,0];const F=d.flats,bl=d.free?3:d.barlen,nb=Math.ceil(d.beats/bl),rows=Math.ceil(nb/per);let o=`<svg viewBox="0 0 ${W} ${rows*LH}" width="${W}" role="img" aria-label="Notes">`;
const y=(m,h,r)=>{const st=(Math.floor(m/12)-1)*7+(F?NMF:NMS)[m%12];const base=r*LH+(h?170:80);return base+(h?(3*7+1):(4*7+6))*sp/2*1-st*sp/2+0};
for(let r=0;r<rows;r++){for(const h of[0,1])for(let l=-2;l<=2;l++){const Y=r*LH+(h?170:80)+l*sp;o+=`<path d="M34 ${Y}H${W-6}" stroke="#777" stroke-width="1"/>`}
o+=`<text x="4" y="${r*LH+85}" font-size="13" fill="#555">RH</text><text x="4" y="${r*LH+175}" font-size="13" fill="#555">LH</text>`;for(let b=0;b<=per;b++){if(d.free&&b&&b<per)continue;const X=34+b*(W-40)/per;o+=`<path d="M${X} ${r*LH+80-2*sp}V${r*LH+170+2*sp}" stroke="#777"/>`}}
d.notes.forEach((n,i)=>{const b=n[5],r=Math.min(rows-1,Math.floor(b/bl/per+1e-6)),X=34+((b/bl)-r*per)*(W-40)/per+16,Y=y(n[2],n[3],r),c=r*LH+(n[3]?170:80),al=(F?ALF:ALT)[n[2]%12];let g='';for(let q=c-3*sp;q>=Y-1;q-=sp)g+=`<path d="M${X-8} ${q}H${X+8}" stroke="#777"/>`;for(let q=c+3*sp;q<=Y+1;q+=sp)g+=`<path d="M${X-8} ${q}H${X+8}" stroke="#777"/>`;
o+=`<g class="n" data-i="${i}">${g}<ellipse cx="${X}" cy="${Y}" rx="5.6" ry="4.2" transform="rotate(-18 ${X} ${Y})" ${n[6]>=1.9?'fill="#fff" stroke="currentColor" stroke-width="1.7"':'fill="currentColor"'}/>${al?`<text x="${X-15}" y="${Y+5}" font-size="14" fill="currentColor">${al>0?'♯':'♭'}</text>`:''}</g>`});return o+'</svg>'}
function midi(buf){const v=new DataView(buf),u=new Uint8Array(buf);let p=0;const s4=()=>String.fromCharCode(u[p],u[p+1],u[p+2],u[p+3]);if(s4()!='MThd')throw Error('not midi');const ntr=v.getUint16(10),div=v.getUint16(12);if(div&0x8000)throw Error('timing');p=8+v.getUint32(4);const ev=[],tp=[[0,500000]];let ts=[4,4],key=0,hk=0,hts=0;
for(let t=0;t<ntr&&p<u.length-8;t++){const id=s4(),len=v.getUint32(p+4);p+=8;const end=p+len;if(id!='MTrk'){p=end;t--;continue}let T=0,run=0;const vl=()=>{let x=0,b;do{b=u[p++];x=x*128+(b&127)}while(b&128);return x};const op={};
while(p<end){T+=vl();let b=u[p];if(b&128){p++;if(b<0xf0)run=b}else b=run;if(b==0xff){const ty=u[p++],l=vl();if(ty==0x51)tp.push([T,u[p]*65536+u[p+1]*256+u[p+2]]);if(ty==0x58&&!hts){ts=[u[p],2**u[p+1]];hts=1}if(ty==0x59&&!hk){key=v.getInt8(p);hk=1}p+=l}else if(b==0xf0||b==0xf7){p+=vl()}else{const c=b>>4,ch=b&15,a=u[p++],d=c==12||c==13?0:u[p++];if(ch==9)continue;if(c==9&&d){(op[a+ch*200]??=[]).push(T)}else if(c==8||c==9){const q=op[a+ch*200];if(q&&q.length)ev.push([q.shift(),T,a,t,ch])}else if(c==11&&a==64)ev.push([T,-1,d>=64?1:0])}}p=end}
tp.sort((a,b)=>a[0]-b[0]);const sec=t=>{let s=0,l=0,q=500000;for(const[a,b]of tp){if(a>=t)break;s+=(a-l)/div*q/1e6;l=a;q=b}return s+(t-l)/div*q/1e6};
const ped=ev.filter(e=>e[1]==-1).sort((a,b)=>a[0]-b[0]),raw=ev.filter(e=>e[1]>=0);if(!raw.length)throw Error('no notes');const tr=[...new Set(raw.map(e=>e[3]*16+e[4]))],av=k=>{const q=raw.filter(e=>e[3]*16+e[4]==k);return q.reduce((s,e)=>s+e[2],0)/q.length};let hand;if(tr.length==2){const [a,b]=tr,hi=av(a)>=av(b)?a:b;hand=e=>e[3]*16+e[4]==hi?0:1}else hand=e=>e[2]>=60?0:1;
const rel=t=>{let dn=false;for(const q of ped){if(q[0]<=t)dn=!!q[2];else if(dn&&!q[2])return q[0];else if(q[2])dn=true}return t};const t0=Math.min(...raw.map(e=>e[0])),bar=ts[0]*4/ts[1],off=Math.floor(t0/div/bar)*bar,o0=sec(off*div);
const notes=raw.map(e=>{const a=sec(e[0])-o0,d=Math.max(.06,sec(e[1])-sec(e[0])),q=ped.length?Math.min(sec(rel(e[1]))-sec(e[0]),4):Math.max(d,Math.min(1,d+.35));return[a,d,e[2],hand(e),Math.max(d,q),e[0]/div-off,(e[1]-e[0])/div]}).sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
return{notes,len:Math.max(...notes.map(n=>n[0]+n[1]))+.5,beats:Math.max(...notes.map(n=>n[5]))+.01,barlen:bar,flats:key<0}}
async function addFile(file){const id='own_'+file.name,t=file.name.replace(/\.midi?$/i,''),by='Added by you';const data=midi(await file.arrayBuffer());USER[id]={t,by,data};await db('readwrite',s=>s.put({t,by,data},'song:'+id)).catch(()=>{});await open(id)}
async function removeFile(id){delete USER[id];delete S.song[id];save();await db('readwrite',s=>s.delete('song:'+id)).catch(()=>{});await open('waltzam')}
const db=(m,f)=>new Promise((ok,no)=>{const o=indexedDB.open('piano',1);o.onupgradeneeded=()=>o.result.createObjectStore('pdf');o.onerror=()=>no(o.error);o.onsuccess=()=>{const q=f(o.result.transaction('pdf',m).objectStore('pdf'));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}});
async function loadUser(){try{USER=await new Promise((ok,no)=>{const r=indexedDB.open('piano',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onerror=no;r.onsuccess=()=>{const out={},c=r.result.transaction('pdf').objectStore('pdf').openCursor();c.onsuccess=()=>{const k=c.result;if(k){if(String(k.key).startsWith('song:'))out[k.key.slice(5)]=k.value;k.continue()}else ok(out)};c.onerror=no}});if(Object.keys(USER).length)emit('list')}catch(e){}}
document.addEventListener('keydown',e=>{if(e.code=='Space'&&P&&!e.target.closest('button,select,input,textarea,a,label,summary')){e.preventDefault();toggle()}});
window.Core={$,esc,on,emit,off:()=>{for(const k in L)delete L[k]},all,status,HAS,
 mark(id,k){S.song[id]==k||(k=='want'&&status(id)=='learn')?delete S.song[id]:S.song[id]=k;save();emit('list')},
 checked:(id,k)=>!!(S.check[id]||{})[k],check(id,k,v){(S.check[id]??={})[k]=v?1:0;save();emit('check',id,k,v)},
 pref:(k,v)=>v===undefined?(S.pref||{})[k]:((S.pref??={})[k]=v,save()),
 open,mount,tone,repeats,drill,endDrill,snips,range,bends,stretch,where,excerpt,boxes,barAt,bars,spot,whole,part,set,toggle,start,stop,seek(t){const w=playing;stop();pos=Math.min(P.b-.1,Math.max(P.a,t));see(P.notes.find(n=>n[0]>=pos),true);emit('tick',pos);if(w)start(pos)},effort,barTime,addFile,removeFile,loadUser,notes,
 get song(){return cur},get piece(){return P},get opt(){return opt},get playing(){return playing},get pos(){return pos},get spotIx(){return spotIx},get last(){return S.last}};
})();
