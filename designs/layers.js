/* LAYERS: one score with three see-through sheets: Hard spots, Make it sing (with rubato), and Chords. */
DESIGNS.push({id:'layers',name:'Layers',mount(root){
const {$,on}=Core;root.innerHTML='<div class="desk"><div class="bar"></div><article class="paper"></article></div><div class="dock"><div class="pl"></div></div>';
UI.top($('.bar',root));UI.player($('.pl',root));const paper=$('.paper',root),refresh=UI.wire(root);let L=Core.pref('layers2')||{spot:1,sing:1,chord:0},F=null;L={tech:1,...L};
const K=[['spot','Hard spots','What goes wrong, what to do'],['sing','Make it sing','Tone, mood and rubato'],['tech','Technique','Drills made from these bars'],['chord','Chords','Tap one to see its keys']];
const kind=e=>e.matches('.mu,.ru')?'sing':e.matches('.th')?'chord':e.matches('.te')?'tech':'spot';
const draw=()=>{K.forEach(([k])=>paper.classList.toggle('no-'+k,!L[k]));paper.querySelectorAll('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',!!L[b.dataset.layer]));
 paper.querySelectorAll('.more').forEach(e=>e.remove());
 paper.querySelectorAll('.under').forEach(u=>{const N=[...u.querySelectorAll('.mn')].filter(e=>!e.hidden),off=N.filter(e=>!L[kind(e)]);u.hidden=N.length==off.length;
  /* nothing to read here, but another sheet has something: say so */
  const l=u.previousElementSibling&&u.previousElementSibling.closest('.line,.same');if(u.hidden&&off.length&&!u.previousElementSibling.hidden)u.insertAdjacentHTML('beforebegin',`<div class="more">${K.filter(([k])=>off.some(e=>kind(e)==k)).map(([k,t])=>{const n=off.filter(e=>kind(e)==k).length;return`<button data-on="${k}" class="${k}">${t}: ${n} note${n>1?'s':''} here</button>`}).join('')}</div>`)})};
/* the same music again: say where it comes from, so the student knows what is already learned */
const again=s=>{const G=Core.piece.geo,B=UI.barsText,ix=b=>G.findIndex(g=>g[0]==b);Core.repeats().forEach(r=>{const at=ix(r.of)-ix(r.a);s.querySelectorAll('.line').forEach(l=>{const g=G.filter(g=>g[2]+'-'+g[7]==l.dataset.l&&g[0]>=r.a&&g[0]<=r.b).map(g=>g[0]);if(!g.length)return;const a=g[0],z=g[g.length-1],first=a==r.a;if(!first&&g.length<3)return;const d=r.diff.filter(x=>x>=a&&x<=z),q=[G[ix(a)+at][0],G[ix(z)+at][0]];
  l.insertAdjacentHTML('afterend',`<p class="same" data-a="${a}"><b>${B([a,z])}:</b> the same as ${B(q).toLowerCase()}. ${d.length?`Only ${B([d[0],d[d.length-1]]).toLowerCase()} ${d.length>1?'change':'changes'}: look there.`:first?'You know this already.':''}</p>`)})})};
const build=UI.parted(root,paper,{after:(k,f)=>{F=f;$('.sheets',paper).hidden=!f;const h=$('.keys',paper);if(h)h.remove();if(f)paper.querySelectorAll('.same').forEach(e=>e.hidden=+e.dataset.a<f[0]||+e.dataset.a>f[1]);draw()},
 extra:`<div class="sheets" role="group" aria-label="Choose what to see on the score">${K.map(([k,t,d])=>`<button data-layer="${k}" class="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`,
 fill(s,n){UI.taps(s);UI.marks(s,n);UI.chords(s);UI.written(s,n,true,true);again(s);[...UI.songs().map(q=>[q[0],q[1],'glow']),...UI.rubs().map(q=>[q[0],q[1],'glow r']),...UI.tech().map(q=>[...q.b,'glow t'])].forEach(([a,b,c])=>Core.boxes(a,b).forEach(q=>{const l=$(`.line[data-l="${q.page}-${q.sys}"]`,s);if(l)l.insertAdjacentHTML('beforeend',`<div class="${c}" style="left:${q.x}%;width:${q.w}%"></div>`)}));
  s.insertAdjacentHTML('beforebegin','<p class="legend"><span class="chord home">Am</span> home <span class="chord pull">E7</span> pulls to the next chord <span class="chord away">Dm</span> away from home. An empty bar has no single clear chord.</p>')}});
paper.addEventListener('click',e=>{const b=e.target.closest('[data-layer],[data-on]');if(b){const l=[...paper.querySelectorAll('.line')].find(l=>!l.hidden&&l.getBoundingClientRect().bottom>200),y=l&&l.getBoundingClientRect().top,k=b.dataset.layer||b.dataset.on;L={...L,[k]:b.dataset.on||!L[k]?1:0};Core.pref('layers2',L);draw();if(l&&y<innerHeight&&scrollY>200)scrollBy(0,l.getBoundingClientRect().top-y);return}
 const go=e.target.closest('[data-tech],[data-song]');if(go){e.stopPropagation();jump(go);return}
 const c=e.target.closest('.line .chord');if(c){e.stopPropagation();UI.keys(c)}else if(!e.target.closest('.keys')){const h=$('.keys',paper);if(h)h.remove()}},true);
/* go to a drill, in this song or in an easier one */
const toDrill=i=>{const d=UI.tech()[i];if(!d)return;L={...L,tech:1};Core.pref('layers2',L);const n=Core.notes().form.findIndex(f=>d.b[0]>=f[0]&&d.b[0]<=f[1]);$(`.map [data-go="${n}"]`,paper).click();const e=$(`.te[data-i="d${i}"]`,paper);if(e)scrollTo(0,Math.max(0,scrollY+e.getBoundingClientRect().top-260))};
const jump=async b=>{if(b.dataset.tech)return toDrill(+b.dataset.tech);const k=b.dataset.skill;await Core.open(b.dataset.song);toDrill(UI.tech().findIndex(q=>q.skill==k))};
const song=x=>{UI.unexplain();build(x);UI.link(paper);if(Core.notes())draw();refresh()};on('song',x=>{song(x);scrollTo(0,0)});if(Core.song)song(Core.song)}});
