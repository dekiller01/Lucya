
(()=>{
'use strict';
const W=160,H=144;
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');
ctx.imageSmoothingEnabled=false;
const stage=$('stage'),dialogEl=$('dialog'),txtEl=$('dtxt'),chEl=$('dch'),triEl=$('dtri'),fadeEl=$('fade'),endEl=$('end');
const btnA=$('btnA'),aimEl=$('aim');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- sonido ---------- */
let ac=null,muted=false;
function sfx(f,d,type,v,slide){
  if(muted)return;
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state==='suspended')ac.resume();
    const n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
    o.type=type||'square';
    o.frequency.setValueAtTime(f,n);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),n+d);
    g.gain.setValueAtTime(v||0.03,n);
    g.gain.exponentialRampToValueAtTime(0.0001,n+d);
    o.connect(g);g.connect(ac.destination);o.start(n);o.stop(n+d);
  }catch(e){}
}
$('snd').addEventListener('click',()=>{muted=!muted;$('snd').textContent='Sonido: '+(muted?'no':'sí');});

/* ---------- entrada ---------- */
const km={l:0,r:0,u:0,d:0};   // WASD
const ka={l:0,r:0,u:0,d:0};   // flechas
const joyM={x:0,y:0},joyA={x:0,y:0};
let actionQueued=false,gameRunning=false;
const queueAction=()=>{actionQueued=true;};
const KW={a:'l',A:'l',d:'r',D:'r',w:'u',W:'u',s:'d',S:'d'};
const KA={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d'};
addEventListener('keydown',e=>{
  if(!gameRunning)return;
  const w=KW[e.key],a=KA[e.key];
  if(w||a){
    if(w)km[w]=1;
    if(a)ka[a]=1;
    const k=w||a;
    if(mode==='choice'&&!e.repeat){if(k==='u')moveChoice(-1);if(k==='d')moveChoice(1);}
    e.preventDefault();return;
  }
  if(e.key==='z'||e.key==='Z'||e.key===' '||e.key==='Enter'){
    if(!e.repeat)queueAction();
    e.preventDefault();
  }
});
addEventListener('keyup',e=>{const w=KW[e.key],a=KA[e.key];if(w)km[w]=0;if(a)ka[a]=0;});
addEventListener('blur',()=>{for(const k of ['l','r','u','d']){km[k]=0;ka[k]=0;}});

function makeStick(el,knobEl,out){
  let id=null;
  const upd=e=>{
    const r=el.getBoundingClientRect();
    let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
    const max=r.width/2,d=Math.hypot(dx,dy),m=Math.min(d,max);
    if(d>0){dx*=m/d;dy*=m/d;}
    knobEl.style.transform='translate('+dx+'px,'+dy+'px)';
    const nx=dx/max,ny=dy/max;
    if(Math.hypot(nx,ny)<0.2){out.x=0;out.y=0;}else{out.x=nx;out.y=ny;}
  };
  const end=e=>{
    if(e.pointerId!==id)return;
    id=null;out.x=0;out.y=0;knobEl.style.transform='translate(0,0)';
  };
  el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{el.setPointerCapture(e.pointerId);}catch(_){}upd(e);});
  el.addEventListener('pointermove',e=>{if(e.pointerId===id)upd(e);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,end));
}
makeStick($('pad'),$('knob'),joyM);
makeStick(aimEl,$('aimKnob'),joyA);
$('controls').addEventListener('contextmenu',e=>e.preventDefault());
btnA.addEventListener('pointerdown',e=>{e.preventDefault();queueAction();btnA.classList.add('down');});
['pointerup','pointercancel','pointerleave'].forEach(n=>btnA.addEventListener(n,()=>btnA.classList.remove('down')));
stage.addEventListener('pointerdown',()=>{if(mode==='dialog')queueAction();});

function inputVec(){
  let x=joyM.x+km.r-km.l,y=joyM.y+km.d-km.u;
  if(scene==='room'){x+=ka.r-ka.l;y+=ka.d-ka.u;}
  const m=Math.hypot(x,y);
  if(m>1){x/=m;y/=m;}
  return {x,y};
}
function aimVec(){
  return {x:joyA.x+ka.r-ka.l,y:joyA.y+ka.d-ka.u};
}

/* ---------- estado general ---------- */
let scene='room';      // room | battle
let mode='play';       // play | dialog | choice | fade | end
let lucy,room,seen,ghost,B,parts;
const stars=Array.from({length:40},()=>({x:Math.floor(rnd(0,W)),y:rnd(0,H),v:rnd(2,9),z:Math.random()<.2?2:1,c:pick(['#2b2150','#3d2f6e','#2b2150'])}));

const {ROOMWH,BAD,WORDS,THINGS}=STORY;
const solids=[{x:10,y:30,w:30,h:46},{x:106,y:28,w:46,h:20},{x:10,y:86,w:12,h:30}];
const FLOOR={x0:12,x1:148,y0:34,y1:126};
const AR={x0:14,x1:146,y0:24,y1:130};

/* ---------- diálogo ---------- */
const PORTRAITS={lucya:'retrato-lucya.png',esther:'retrato-esther.png',jonathan:'retrato-jonathan.png'};
Object.values(PORTRAITS).forEach(u=>{const i=new Image();i.src=u;});
const porEl=$('dpor');
function setPortrait(who){
  if(who&&PORTRAITS[who]){porEl.src=PORTRAITS[who];porEl.hidden=false;}
  else porEl.hidden=true;
}
const dl={lines:[],i:0,pos:0,shown:-1,cur:null,cb:null};
function say(lines,cb){
  dl.lines=lines.map(l=>typeof l==='string'?{t:l,k:'n'}:l);
  dl.i=0;dl.cb=cb||null;mode='dialog';showLine();
}
function showLine(){
  dl.cur=dl.lines[dl.i];dl.pos=0;dl.shown=-1;
  dialogEl.hidden=false;dialogEl.className='dialog '+dl.cur.k;
  setPortrait(dl.cur.who||(dl.cur.k==='mom'?'esther':dl.cur.k==='lucy'?'lucya':null));
  txtEl.textContent='';chEl.hidden=true;chEl.innerHTML='';triEl.hidden=true;
}
function updateDialog(dt,act){
  const l=dl.cur,total=l.t.length;
  if(dl.pos<total){
    if(act)dl.pos=total;else dl.pos=Math.min(total,dl.pos+dt*40);
    const n=Math.floor(dl.pos);
    if(n!==dl.shown){
      dl.shown=n;txtEl.textContent=l.t.slice(0,n);
      if(n%3===0)sfx(260+Math.random()*60,.03,'square',.012);
    }
    if(dl.pos>=total)triEl.hidden=false;
    return;
  }
  if(act)nextLine();
}
function nextLine(){
  dl.i++;
  if(dl.i>=dl.lines.length)closeDialog();else showLine();
}
function closeDialog(){
  dialogEl.hidden=true;mode='play';
  const cb=dl.cb;dl.cb=null;
  if(cb)cb();
}

/* ---------- elección ---------- */
const ch={opts:[],i:0,cb:null};
function choose(prompt,opts,cb){
  mode='choice';ch.opts=opts;ch.cb=cb;ch.i=Math.max(0,opts.findIndex(o=>!o.off));
  dialogEl.hidden=false;dialogEl.className='dialog '+(prompt.k||'n');
  setPortrait(prompt.who||(prompt.k==='lucy'?'lucya':null));
  txtEl.textContent=prompt.t;triEl.hidden=true;chEl.hidden=false;
  renderChoices();
}
function renderChoices(){
  chEl.innerHTML='';
  ch.opts.forEach((o,idx)=>{
    const b=document.createElement('button');
    b.type='button';b.tabIndex=-1;
    b.className='opt'+(o.off?' struck':'')+(idx===ch.i?' sel':'');
    b.textContent=o.t;
    b.addEventListener('click',e=>{
      if(e.detail===0)return;
      if(o.off){whisper('Todavía no puedes decirlo.',false,8,20);sfx(140,.12,'square',.03);return;}
      ch.i=idx;pickChoice();
    });
    chEl.appendChild(b);
  });
}
function moveChoice(d){
  let i=ch.i,n=0;
  do{i=(i+d+ch.opts.length)%ch.opts.length;n++;}while(ch.opts[i].off&&n<10);
  ch.i=i;renderChoices();sfx(400,.04,'square',.02);
}
function pickChoice(){
  const o=ch.opts[ch.i];
  chEl.hidden=true;dialogEl.hidden=true;mode='play';
  const cb=ch.cb;ch.cb=null;
  sfx(520,.08,'square',.03);
  if(cb)cb(o);
}

/* ---------- efectos de texto ---------- */
function whisper(text,warm,x,y){
  const el=document.createElement('div');
  el.className='whisper'+(warm?' warm':'');
  el.textContent=text;
  el.style.left=(x!=null?x:rnd(3,45))+'%';
  el.style.top=(y!=null?y:rnd(8,58))+'%';
  stage.appendChild(el);
  el.addEventListener('animationend',()=>el.remove());
}
function popWord(text){
  const el=document.createElement('div');
  el.className='word';el.textContent=text;
  stage.appendChild(el);
  el.addEventListener('animationend',()=>el.remove());
}
function fade(on,ms){
  return new Promise(r=>{fadeEl.style.transitionDuration=ms+'ms';fadeEl.classList.toggle('on',on);setTimeout(r,ms);});
}
async function toScene(fn,after){
  mode='fade';
  await fade(true,500);
  fn();
  await new Promise(r=>setTimeout(r,150));
  await fade(false,500);
  if(after)after();else mode='play';
}

/* ---------- HUD ---------- */
const pipsEl=$('pips'),mFill=$('mFill'),objVal=$('objVal'),bossCell=$('bossCell');
function syncHud(){
  $('hudRoom').hidden=scene==='battle';
  $('hudBattle').hidden=scene!=='battle';
}
function updateHud(){
  for(let i=0;i<6;i++){
    const off=i>=B.hp,p=pipsEl.children[i];
    if(p.classList.contains('off')!==off)p.classList.toggle('off',off);
  }
  const boss=B.stage===2;
  if(bossCell.hidden===boss)bossCell.hidden=!boss;
  if(boss&&B.boss)mFill.style.width=Math.max(0,B.boss.hp/B.boss.max*100)+'%';
  objVal.textContent=boss?'—':String(B.en.length+B.queue.length);
}

/* ---------- mundo ---------- */
function resetWorld(){
  scene='room';
  lucy={x:74,y:96,dir:'u',step:0,walking:false};
  room={t:0,mood:.5,dawn:false,npcs:[]};
  seen=new Set();
  ghost={on:false,x:0,y:0,t:0,next:16};
  parts=[];
  initBattle(1);
  syncHud();
  mode='play';
}
function hitSolid(x,y){
  if(x<FLOOR.x0||x>FLOOR.x1||y<FLOOR.y0||y>FLOOR.y1)return true;
  const bx=x-4,by=y-3,bw=8,bh=3;
  return solids.some(s=>bx<s.x+s.w&&bx+bw>s.x&&by<s.y+s.h&&by+bh>s.y);
}
function nearThing(){
  const px=lucy.x,py=lucy.y-2;
  return THINGS.find(t=>t.zones.some(z=>px>=z.x&&px<=z.x+z.w&&py>=z.y&&py<=z.y+z.h))||null;
}
function interact(th){
  sfx(520,.05,'square',.03);
  if(th.id==='door'){doorEvent();return;}
  seen.add(th.id);
  say(th.lines,th.id==='piano'?playMelody:null);
}
function playMelody(){
  const n=[262,330,392,330,294,349,440,349,330,392,523];
  n.forEach((f,i)=>setTimeout(()=>sfx(f,.35,'triangle',.05),i*260));
}
function doorEvent(){
  const others=[...seen].filter(i=>i!=='door').length;
  if(others<3){
    say(['Hay voces al otro lado.','Pones la mano en la manija y la sueltas.','Todavía no. Primero respira y mira tu cuarto.']);
    return;
  }
  say([
    'Detrás de la puerta hay dos voces que conoces. Discuten otra vez por los oficios de la casa.',
    {t:'—¡Siempre dejas todo a medias!',k:'far',who:'jonathan'},
    {t:'—Baja la voz. Ella te puede oír.',k:'far',who:'esther'},
    'No es como antes. Pero la casa se llena de ese ruido espeso.',
    'Pones la mano en la manija. No giras.',
    'El ruido se te mete en las paredes.',
    {t:'Y las paredes empiezan a respirar.',k:'voice'}
  ],startBattle);
}
function spawnGhost(){
  for(let i=0;i<12;i++){
    const x=rnd(FLOOR.x0+6,FLOOR.x1-6),y=rnd(FLOOR.y0+16,FLOOR.y1);
    if(!hitSolid(x,y)&&Math.hypot(x-lucy.x,y-lucy.y)>34){
      ghost.x=Math.round(x);ghost.y=Math.round(y);ghost.t=1.7;ghost.on=true;
      whisper(pick(ROOMWH),false);return;
    }
  }
}
function updateRoom(dt,act){
  const v=inputVec(),sp=46;
  lucy.walking=!!(v.x||v.y);
  if(lucy.walking){
    const nx=lucy.x+v.x*sp*dt;if(!hitSolid(nx,lucy.y))lucy.x=nx;
    const ny=lucy.y+v.y*sp*dt;if(!hitSolid(lucy.x,ny))lucy.y=ny;
    lucy.step+=dt*7;
    lucy.dir=Math.abs(v.x)>Math.abs(v.y)?(v.x<0?'l':'r'):(v.y<0?'u':'d');
  }
  const th=nearThing();
  if(act&&th)interact(th);
  ghost.next-=dt;
  if(!ghost.on&&ghost.next<=0&&seen.size>=1&&!room.dawn){spawnGhost();ghost.next=rnd(16,28);}
  if(ghost.on){ghost.t-=dt;if(ghost.t<=0)ghost.on=false;}
}

/* ---------- combate estilo twin-stick ---------- */
function initBattle(stage){
  B={
    stage:stage||1,p:{x:80,y:112,inv:0},hp:6,
    tears:[],eb:[],en:[],items:[],queue:[],qT:1,
    cd:0,aim:{x:0,y:-1},step:0,walking:false,dir:'u',
    shake:0,t:0,active:false,vic:false,dis:0,won:false,
    boss:null,bs:{mode:'pause',t:1.4,i:0,s:0,did:false},nw:0,warned:false,clear:0,door:false
  };
  if(B.stage===1)B.queue=['s','v','s','v','s'];
  else{B.boss={x:80,y:-40,hp:40,max:40,fl:0};B.door=true;B.bs.t=1.8;}
}
function startBattle(){
  toScene(()=>{scene='battle';initBattle(1);syncHud();updateHud();},()=>{
    say([
      'Las paredes se inclinan. Tu cuarto ya no es tu cuarto.',
      {t:'«Algo viene por tu espalda.»',k:'voice'},
      'Camina con el círculo izquierdo. Apunta con el derecho: Lucya dispara su luz hacia donde apuntes.',
      'Las Sombras llegan siempre por detrás. Las Voces disparan de lejos.'
    ],()=>{B.active=true;});
  });
}
function burst(x,y,col,n){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,s=rnd(15,60);
    parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:rnd(.4,.9),c:col});
  }
}
function spawnEnemy(k){
  if(k==='s'){
    let x=80,y=80;
    for(let i=0;i<10;i++){
      if(i<6){x=B.p.x-B.aim.x*70+rnd(-22,22);y=B.p.y-B.aim.y*60+rnd(-12,12);}
      else{x=rnd(AR.x0,AR.x1);y=rnd(AR.y0+6,AR.y1);}
      x=clamp(x,AR.x0+4,AR.x1-4);y=clamp(y,AR.y0+8,AR.y1-2);
      if(Math.hypot(x-B.p.x,y-B.p.y)>=45)break;
    }
    B.en.push({k:'s',x,y,hp:3,r:6,fl:0,t:rnd(0,6)});
    burst(x,y,'#2b1f4a',10);
    sfx(110,.25,'sawtooth',.04,-40);
    if(!B.warned){B.warned=true;whisper('algo se acerca por tu espalda',false,6,18);}
  }else{
    const x=rnd(30,130),y=rnd(34,62);
    B.en.push({k:'v',x,y,hp:4,r:6,fl:0,cd:rnd(1.2,2.2),tx:x,ty:y,wt:0});
    burst(x,y,'#cfc8e0',10);
    sfx(300,.2,'triangle',.04,200);
  }
}
function hurt(){
  if(B.p.inv>0)return;
  B.hp--;B.p.inv=1.2;B.shake=.25;
  sfx(160,.2,'sawtooth',.05,-90);
  burst(B.p.x,B.p.y-6,'#ff7a93',8);
  if(B.hp<=0)lose();
}
function killEnemy(e,i){
  B.en.splice(i,1);
  burst(e.x,e.y,e.k==='s'?'#4a3a70':'#cfc8e0',14);
  sfx(200,.15,'sawtooth',.04,-120);
  if(Math.random()<.3)B.items.push({x:e.x,y:e.y,l:14});
}
function damageBoss(){
  const b=B.boss;
  b.hp--;b.fl=.08;sfx(440,.04,'square',.02);
  const thr=[30,20,10];
  if(B.nw<3&&b.hp<=thr[B.nw]){
    popWord(WORDS[B.nw].n);whisper(WORDS[B.nw].c,true,6,52);
    B.eb.length=0;B.shake=.3;burst(b.x,b.y+17,'#ffcf5c',20);
    sfx(330,.5,'triangle',.06,500);B.nw++;
  }
  if(b.hp<=0&&!B.vic){
    B.vic=true;B.dis=1.8;B.eb.length=0;B.en.length=0;B.tears.length=0;
    popWord(WORDS[3].n);whisper(WORDS[3].c,true,6,52);
    burst(b.x,b.y+17,'#ffcf5c',30);
    sfx(330,.6,'triangle',.06,500);
  }
}
function lose(){
  const st=B.stage;
  B.active=false;B.eb.length=0;
  say(['Todo pesa demasiado. Te quedas quieta un momento.','Respiras. Una vez. Dos veces.',{t:'Puedes intentarlo otra vez.',k:'lucy'}],()=>{
    initBattle(st);B.active=true;syncHud();updateHud();
  });
}
function toBoss(){
  B.stage=2;B.door=true;B.active=false;B.eb.length=0;B.tears.length=0;
  B.boss={x:80,y:-40,hp:40,max:40,fl:0};B.bs={mode:'pause',t:2.2,i:0,s:0,did:false};
  B.items.push({x:80,y:100,l:20});
  sfx(90,.6,'sawtooth',.06,-30);
  say([
    {t:'«Siempre vuelvo.»',k:'voice'},
    'EL DUELO baja del techo.',
    'Cada golpe suyo pesa. Cada golpe tuyo también cuenta.'
  ],()=>{B.active=true;});
}
function updateBattle(dt,act){
  if(B.vic){
    B.dis-=dt;
    if(Math.random()<dt*45)burst(80+rnd(-18,18),rnd(20,50),'#6c64e0',1);
    if(B.dis<=0&&!B.won){
      B.won=true;
      toScene(()=>{scene='room';room.dawn=true;room.mood=.2;lucy.x=74;lucy.y=96;lucy.dir='d';ghost.on=false;syncHud();},epilogue);
    }
    return;
  }
  if(!B.active)return;
  const v=inputVec(),sp=60;
  B.walking=!!(v.x||v.y);
  B.p.x=clamp(B.p.x+v.x*sp*dt,AR.x0,AR.x1);
  B.p.y=clamp(B.p.y+v.y*sp*dt,AR.y0+6,AR.y1);
  if(B.walking)B.step+=dt*7;
  B.p.inv=Math.max(0,B.p.inv-dt);
  B.shake=Math.max(0,B.shake-dt);

  // disparo
  const av=aimVec(),am=Math.hypot(av.x,av.y);
  B.cd-=dt;
  if(am>0){
    const ux=av.x/am,uy=av.y/am;
    B.aim={x:ux,y:uy};
    B.dir=Math.abs(ux)>Math.abs(uy)?(ux<0?'l':'r'):(uy<0?'u':'d');
    if(B.cd<=0){
      B.tears.push({x:B.p.x,y:B.p.y-8,vx:ux*120+v.x*sp*.3,vy:uy*120+v.y*sp*.3,l:.85});
      B.cd=.3;sfx(880,.05,'triangle',.02,-300);
    }
  }else if(B.walking){
    B.dir=Math.abs(v.x)>Math.abs(v.y)?(v.x<0?'l':'r'):(v.y<0?'u':'d');
  }

  if(B.queue.length){B.qT-=dt;if(B.qT<=0){spawnEnemy(B.queue.shift());B.qT=.9;}}
  const lx=B.p.x,ly=B.p.y-6;

  // enemigos
  for(let i=B.en.length-1;i>=0;i--){
    const e=B.en[i];
    e.fl=Math.max(0,e.fl-dt);
    if(e.k==='s'){
      const dx=lx-e.x,dy=ly-e.y,d=Math.hypot(dx,dy)||1,w=Math.sin(B.t*2+e.t)*10;
      e.x+=dx/d*24*dt+(-dy/d)*w*dt;
      e.y+=dy/d*24*dt+(dx/d)*w*dt;
      for(const o of B.en){
        if(o!==e&&o.k==='s'){
          const ox=e.x-o.x,oy=e.y-o.y,od=Math.hypot(ox,oy);
          if(od>0&&od<11){e.x+=ox/od*20*dt;e.y+=oy/od*20*dt;}
        }
      }
    }else{
      e.wt-=dt;
      if(e.wt<=0){e.tx=rnd(24,136);e.ty=rnd(30,80);e.wt=rnd(1.5,3);}
      const dx=e.tx-e.x,dy=e.ty-e.y,d=Math.hypot(dx,dy);
      if(d>2){e.x+=dx/d*14*dt;e.y+=dy/d*14*dt;}
      e.cd-=dt;
      if(e.cd<=0){
        const ax=lx-e.x,ay=ly-e.y,ad=Math.hypot(ax,ay)||1;
        B.eb.push({x:e.x,y:e.y+3,vx:ax/ad*48,vy:ay/ad*48,r:2,c:1});
        e.cd=rnd(2.2,3.2);
        if(Math.random()<.3)whisper(pick(BAD),false,null,rnd(8,44));
        sfx(300,.12,'square',.03,-120);
      }
    }
    e.x=clamp(e.x,AR.x0,AR.x1);e.y=clamp(e.y,AR.y0+4,AR.y1);
    if(Math.hypot(lx-e.x,ly-e.y)<e.r+3){hurt();if(!B.active)return;}
  }

  // jefe
  const bo=B.boss;
  if(bo){
    bo.fl=Math.max(0,bo.fl-dt);
    if(bo.y>=20){
      bo.x=80+Math.sin(B.t*.7)*34;
      const rage=bo.hp<=20?1.35:1,bs=B.bs;
      bs.t-=dt;
      if(bs.mode==='pause'){
        if(bs.t<=0){
          bs.mode=['rain','ring','sum'][bs.i%3];bs.i++;
          bs.t=bs.mode==='rain'?3.2:bs.mode==='ring'?3:.6;
          bs.s=0;bs.did=false;
        }
      }else if(bs.mode==='rain'){
        bs.s-=dt;
        if(bs.s<=0){B.eb.push({x:rnd(AR.x0+2,AR.x1-2),y:AR.y0,vx:0,vy:58*rage,r:2,c:0});bs.s=.2/rage;}
        if(bs.t<=0){bs.mode='pause';bs.t=1.2/rage;}
      }else if(bs.mode==='ring'){
        bs.s-=dt;
        if(bs.s<=0){
          const n=12,off=B.t;
          for(let k=0;k<n;k++){
            const a=off+k*Math.PI*2/n;
            B.eb.push({x:bo.x,y:bo.y+28,vx:Math.cos(a)*40*rage,vy:Math.sin(a)*40*rage,r:2,c:1});
          }
          sfx(200,.15,'square',.03,-100);
          bs.s=1/rage;
        }
        if(bs.t<=0){bs.mode='pause';bs.t=1.2/rage;}
      }else{
        if(!bs.did){bs.did=true;for(let k=0;k<2;k++)if(B.en.length<3)spawnEnemy('s');}
        if(bs.t<=0){bs.mode='pause';bs.t=1.6;}
      }
      if(Math.hypot(lx-bo.x,ly-(bo.y+17))<20){hurt();if(!B.active)return;}
    }
  }

  // luz de Lucy
  for(let i=B.tears.length-1;i>=0;i--){
    const t=B.tears[i];
    t.x+=t.vx*dt;t.y+=t.vy*dt;t.l-=dt;
    if(t.l<=0||t.x<AR.x0-2||t.x>AR.x1+2||t.y<AR.y0-2||t.y>AR.y1+2){
      burst(t.x,t.y,'#fff6d6',3);B.tears.splice(i,1);continue;
    }
    let hit=false;
    for(let j=B.en.length-1;j>=0;j--){
      const e=B.en[j];
      if(Math.hypot(t.x-e.x,t.y-e.y)<e.r+2){
        e.hp--;e.fl=.1;hit=true;sfx(520,.04,'square',.02);
        if(e.hp<=0)killEnemy(e,j);
        break;
      }
    }
    if(!hit&&B.boss&&B.boss.y>=20&&!B.vic&&Math.hypot(t.x-B.boss.x,t.y-(B.boss.y+17))<19){damageBoss();hit=true;}
    if(hit){burst(t.x,t.y,'#fff6d6',3);B.tears.splice(i,1);}
  }

  // proyectiles enemigos
  for(let i=B.eb.length-1;i>=0;i--){
    const b=B.eb[i];
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.x<2||b.x>158||b.y<8||b.y>142){B.eb.splice(i,1);continue;}
    if(Math.hypot(b.x-lx,b.y-ly)<b.r+3){B.eb.splice(i,1);hurt();if(!B.active)return;}
  }

  // corazones
  for(let i=B.items.length-1;i>=0;i--){
    const it=B.items[i];
    it.l-=dt;
    if(it.l<=0){B.items.splice(i,1);continue;}
    if(B.hp<6&&Math.hypot(it.x-lx,it.y-ly)<8){
      B.items.splice(i,1);B.hp++;burst(it.x,it.y,'#ffcf5c',8);sfx(700,.12,'triangle',.05,500);
    }
  }

  if(B.stage===1&&!B.queue.length&&!B.en.length){
    B.clear+=dt;
    if(B.clear>1)toBoss();
  }
}

/* ---------- epílogo ---------- */
function epilogue(){
  say(['El Duelo se deshace como humo.','No desaparece todo. Pero pesa menos.','Afuera dejó de llover.'],()=>{
    sfx(180,.08,'square',.05);setTimeout(()=>sfx(180,.08,'square',.05),180);
    say(['Toc, toc.',{t:'—¿Lucya? ¿Estás despierta?',k:'mom'},'Es la voz de tu mamá. Suena cansada, y también cerca.'],()=>{
      choose({t:'¿Qué respondes?',k:'lucy'},[
        {t:'Mamá, hay algo que no te he dicho.',off:true},
        {t:'Sí, estoy bien.'},
        {t:'¿Te puedes quedar un rato?'}
      ],o=>{
        if(o.t==='Sí, estoy bien.'){
          say([{t:'—Está bien. Descansa, mi amor.',k:'mom'},'Los pasos se alejan. El silencio vuelve a la casa.','Esther sabe que no siempre dices lo que sientes. Esta noche no insiste.','Pero ahora sabes que puedes ponerle nombre a lo que sientes.'],finish);
        }else{
          room.npcs=[{x:56,y:96,p:PAL_ESTHER}];
          say([{t:'—Claro. Me quedo.',k:'mom'},'Esther se sienta contigo, sin preguntar nada.',{t:'—¿Todo bien por allá? —pregunta Jonathan desde el pasillo.',k:'far',who:'jonathan'},{t:'—Sí. Dame un rato.',k:'mom'},'Jonathan no insiste. Esta vez baja la voz.','No arregla nada. Pero ya no estás sola en el cuarto.'],finish);
        }
      });
    });
  });
}
function finish(){
  mode='end';endEl.hidden=false;
}

/* ---------- dibujo ---------- */
function pxEllipse(cx,cy,rx,ry,col){
  ctx.fillStyle=col;
  for(let j=-ry;j<=ry;j++){
    const hw=Math.round(rx*Math.sqrt(Math.max(0,1-(j*j)/(ry*ry+0.0001))));
    ctx.fillRect(cx-hw,cy+j,hw*2+1,1);
  }
}
function drawLucy(px,py,dir,walking,step){
  const x=Math.round(px),y=Math.round(py);
  const ph=walking?(Math.floor(step)%2):0;
  const hair='#e4e0f0',hairD='#bdb6d4',skin='#f1ecf0',hood='#26222f',hoodD='#15121d',pants='#17141f',shoe='#0b0910',eye='#000000',ring='#b8aebd';
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(x-4,y-1,8,2);
  const top=y-14,mir=dir==='r';
  const R=(rx,ry,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(mir?x-5+(10-rx-w):x-5+rx,top+ry,w,h);};
  if(dir==='d'||dir==='u'){
    R(1,6,8,6,hood);R(1,10,8,2,hoodD);
    R(0,7,1,4,hoodD);R(9,7,1,4,hoodD);R(0,11,1,1,skin);R(9,11,1,1,skin);
    R(2,12,2,1,pants);R(6,12,2,1,pants);
    R(2,ph?12:13,2,1,shoe);R(6,ph?13:12,2,1,shoe);
    R(2,0,6,1,hair);R(1,1,8,2,hair);
    if(dir==='d'){
      R(2,3,6,3,skin);R(3,4,1,1,eye);R(6,4,1,1,eye);R(3,5,1,1,ring);R(6,5,1,1,ring);
      R(1,3,1,9,hair);R(8,3,1,9,hair);R(0,8,1,3,hairD);R(9,8,1,3,hairD);
    }else{
      R(1,3,8,9,hair);R(2,9,6,2,hairD);
    }
  }else{
    R(2,6,6,6,hood);R(2,10,6,2,hoodD);R(4,7,2,4,hoodD);
    R(3,12,2,1,pants);R(5,12,2,1,pants);
    R(2,ph?12:13,3,1,shoe);R(5,ph?13:12,3,1,shoe);
    R(2,0,6,1,hair);R(1,1,8,2,hair);
    R(1,3,4,3,skin);R(2,4,1,1,eye);R(2,5,1,1,ring);
    R(5,3,4,9,hair);R(6,9,3,2,hairD);
  }
}
const PAL_ESTHER={hair:'#5a3a3e',streak:'#e8dde0',skin:'#efe3e6',shirt:'#c9bec6',shirtD:'#a99ea8',pants:'#17141f',shoe:'#d9d0d6',h:13,long:true};
const PAL_JON={hair:'#2a1c24',streak:'#b8b0bd',skin:'#e6d3cf',shirt:'#1b1822',shirtD:'#13111a',pants:'#14121c',shoe:'#0b0910',h:14,long:false};
function drawNpc(px,py,P){
  const x=Math.round(px),y=Math.round(py),top=y-P.h;
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(x-4,y-1,8,2);
  const R=(rx,ry,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x-5+rx,top+ry,w,h);};
  const br=P.h-8;
  R(1,6,8,br,P.shirt);R(1,4+br,8,2,P.shirtD);
  R(0,7,1,br-2,P.shirtD);R(9,7,1,br-2,P.shirtD);R(0,5+br,1,1,P.skin);R(9,5+br,1,1,P.skin);
  R(2,P.h-2,2,1,P.pants);R(6,P.h-2,2,1,P.pants);
  R(2,P.h-1,2,1,P.shoe);R(6,P.h-1,2,1,P.shoe);
  R(2,0,6,1,P.hair);R(1,1,8,2,P.hair);
  R(2,3,6,3,P.skin);R(3,4,1,1,'#1a1226');R(6,4,1,1,'#1a1226');
  R(1,3,1,P.long?8:3,P.hair);R(8,3,1,P.long?8:3,P.hair);
  R(2,1,1,3,P.streak);
}
function drawRoom(){
  const t=room.t;
  ctx.fillStyle='#2c2540';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#352c4d';
  for(let y=3;y<24;y+=8)for(let x=((y>>3)%2?4:0)+2;x<W;x+=8)ctx.fillRect(x,y,1,1);
  ctx.fillStyle='#1d1830';ctx.fillRect(0,24,W,4);
  ctx.fillStyle='#4a3f58';ctx.fillRect(8,28,144,100);
  ctx.fillStyle='#41374e';
  for(let y=36;y<128;y+=8)ctx.fillRect(8,y,144,1);
  ctx.fillStyle='#3b3248';
  for(let y=28,r=0;y<128;y+=8,r++)for(let x=8+((r*29)%47);x<152;x+=47)ctx.fillRect(x,y,1,8);
  ctx.fillStyle='#231d36';ctx.fillRect(0,28,8,100);ctx.fillRect(152,28,8,100);ctx.fillRect(0,128,W,16);
  ctx.fillStyle='#37304a';ctx.fillRect(8,28,144,2);

  // ventana
  ctx.fillStyle='#8b7fa8';ctx.fillRect(55,3,38,20);
  ctx.fillStyle=room.dawn?'#9cc3e8':'#1a2650';ctx.fillRect(57,5,34,16);
  if(room.dawn){
    ctx.fillStyle='#f3c58a';ctx.fillRect(57,15,34,6);
    ctx.fillStyle='#ffe3a8';ctx.fillRect(57,18,34,3);
  }else{
    ctx.fillStyle='#5b78c0';
    for(let i=0;i<7;i++){
      const rx=57+((i*13+Math.floor(t*40))%34),ry=5+((i*7+Math.floor(t*60))%14);
      ctx.fillRect(rx,ry,1,3);
    }
  }
  ctx.fillStyle='#8b7fa8';ctx.fillRect(73,5,2,16);ctx.fillRect(57,12,34,2);

  // cuadro que habla
  ctx.fillStyle='#17122a';ctx.fillRect(96,4,18,18);
  ctx.fillStyle='#6a5a3a';ctx.fillRect(97,5,16,16);
  ctx.fillStyle='#2a3a4a';ctx.fillRect(99,7,12,12);
  ctx.fillStyle='#3d5a48';ctx.fillRect(99,14,12,5);
  const eo=(Math.floor(t*0.8)%3)-1;
  ctx.fillStyle='#e9e2f2';ctx.fillRect(101+eo,10,2,2);ctx.fillRect(106+eo,10,2,2);
  ctx.fillStyle='#000';ctx.fillRect(101+eo+(eo>0?1:0),10,1,2);ctx.fillRect(106+eo+(eo>0?1:0),10,1,2);

  // alfombra y ropa
  pxEllipse(80,92,30,17,'#2c3158');pxEllipse(80,92,27,14,'#3a4070');pxEllipse(80,92,20,9,'#2c3158');
  ctx.fillStyle='#6a4f7a';ctx.fillRect(34,112,8,4);
  ctx.fillStyle='#8a6a4a';ctx.fillRect(40,116,6,3);
  ctx.fillStyle='#3f5a7a';ctx.fillRect(30,119,7,3);

  // teléfono en el suelo
  ctx.fillStyle='#17122a';ctx.fillRect(96,104,6,9);
  ctx.fillStyle=Math.floor(t*2)%5===0?'#5a7fa8':'#8ecbff';ctx.fillRect(97,105,4,7);

  // teclado de piano
  ctx.fillStyle='#17122a';ctx.fillRect(9,85,14,32);
  ctx.fillStyle='#2b2540';ctx.fillRect(10,86,12,30);
  ctx.fillStyle='#e9e2f2';ctx.fillRect(13,88,8,26);
  ctx.fillStyle='#8f84a8';for(let yy=91;yy<114;yy+=3)ctx.fillRect(13,yy,8,1);
  ctx.fillStyle='#17122a';for(const yy of [89,92,98,101,104,110])ctx.fillRect(13,yy,4,2);

  // cama
  ctx.fillStyle='#17122a';ctx.fillRect(9,29,32,48);
  ctx.fillStyle='#6b5a77';ctx.fillRect(10,30,30,46);
  ctx.fillStyle='#d9d1e8';ctx.fillRect(13,32,24,9);
  ctx.fillStyle='#bfb6d2';ctx.fillRect(13,39,24,2);
  ctx.fillStyle='#4f6fa6';ctx.fillRect(12,43,26,31);
  ctx.fillStyle='#41598a';ctx.fillRect(15,48,14,1);ctx.fillRect(20,56,16,1);ctx.fillRect(14,64,12,1);

  // escritorio
  ctx.fillStyle='#17122a';ctx.fillRect(105,27,48,22);
  ctx.fillStyle='#7a5f4a';ctx.fillRect(106,28,46,16);
  ctx.fillStyle='#5a4636';ctx.fillRect(106,44,46,4);
  ctx.fillStyle='#cbb8a0';ctx.fillRect(111,30,12,10);
  ctx.fillStyle='#8fb7d4';ctx.fillRect(112,31,10,8);
  ctx.fillStyle='#f0d9a0';ctx.fillRect(112,36,10,3);
  ctx.fillStyle='#3a2a50';ctx.fillRect(114,33,2,4);
  ctx.fillStyle='#d9a441';ctx.fillRect(117,34,2,3);
  ctx.fillStyle='#4a6a8a';ctx.fillRect(120,33,2,4);
  ctx.fillStyle='#17122a';ctx.fillRect(133,31,13,12);
  ctx.fillStyle='#b2465a';ctx.fillRect(134,32,11,10);
  ctx.fillStyle='#e8d8c0';ctx.fillRect(134,32,2,10);ctx.fillRect(138,35,5,1);
  ctx.fillStyle='#3a3050';ctx.fillRect(125,38,5,2);ctx.fillRect(127,33,1,5);
  ctx.fillStyle='#ffcf5c';ctx.fillRect(124,29,7,4);
  ctx.fillStyle='#e0a93a';ctx.fillRect(124,33,7,1);

  // puerta
  ctx.fillStyle='#17122a';ctx.fillRect(114,126,28,18);
  ctx.fillStyle='#6a4f3a';ctx.fillRect(116,128,24,16);
  ctx.fillStyle='#5a412f';ctx.fillRect(118,130,9,12);ctx.fillRect(129,130,9,12);
  ctx.fillStyle='#e0c070';ctx.fillRect(136,137,2,2);
  if(Math.floor(t*3)%7!==0){ctx.fillStyle='#ffcf5c';ctx.fillRect(116,127,24,1);}

  // aparición
  if(ghost.on&&Math.floor(t*14)%4!==0){
    ctx.fillStyle='#05030a';
    ctx.fillRect(ghost.x-3,ghost.y-14,6,5);ctx.fillRect(ghost.x-4,ghost.y-9,8,9);
    ctx.fillStyle='#e9e2f2';ctx.fillRect(ghost.x-2,ghost.y-12,1,2);ctx.fillRect(ghost.x+1,ghost.y-12,1,2);
  }

  for(const n of room.npcs)drawNpc(n.x,n.y,n.p);
  drawLucy(lucy.x,lucy.y,lucy.dir,lucy.walking,lucy.step);

  // luz y ánimo
  ctx.fillStyle='rgba(10,6,24,'+room.mood+')';ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';
  const g=room.dawn?.5:1;
  pxEllipse(127,40,34,22,'rgba(255,190,90,'+(.04*g)+')');
  pxEllipse(127,40,24,15,'rgba(255,190,90,'+(.05*g)+')');
  pxEllipse(127,40,14,9,'rgba(255,200,110,'+(.06*g)+')');
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='rgba(0,0,0,.14)';
  ctx.fillRect(0,0,W,3);ctx.fillRect(0,H-3,W,3);ctx.fillRect(0,0,3,H);ctx.fillRect(W-3,0,3,H);

  if(mode==='play'&&nearThing()){
    const bx=Math.round(lucy.x),by=Math.round(lucy.y-21-(Math.floor(t*4)%2));
    ctx.fillStyle='#ffcf5c';ctx.fillRect(bx-2,by,5,1);ctx.fillRect(bx-1,by+1,3,1);ctx.fillRect(bx,by+2,1,1);
  }
}
const HEART=['.xx.xx.','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...'];
function drawBitmap(rows,x,y,col){
  ctx.fillStyle=col;
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++)if(rows[j][i]==='x')ctx.fillRect(x+i,y+j,1,1);
}
function drawMonster(cx,top,k,fl){
  const t=B.t,h=34,hwMax=24*k;
  const flash=fl&&Math.floor(t*20)%2===0;
  const body=flash?'#ffffff':'#4a42b8',light=flash?'#ffffff':'#6c64e0',dark='#0a0818';
  ctx.globalAlpha=clamp(k,0,1);
  for(let r=0;r<h;r++){
    let hw=Math.round(hwMax*Math.pow(Math.sin(Math.PI*(r+1.5)/(h+3)),0.6));
    if(r>h*0.6)hw+=Math.round(Math.sin(t*3+r*0.6)*1.5);
    hw=Math.max(1,hw);
    const y=top+r;
    ctx.fillStyle=dark;ctx.fillRect(cx-hw-1,y,hw*2+3,1);
    if(r>0&&r<h-1){
      ctx.fillStyle=body;ctx.fillRect(cx-hw,y,hw*2+1,1);
      if(r>4&&r<13){ctx.fillStyle=light;ctx.fillRect(cx-hw+3,y,4,1);}
    }
  }
  const dx=B.p.x-cx,dy=B.p.y-(top+17);
  const pxo=clamp(Math.round(dx/20),-2,2),pyo=clamp(Math.round(dy/25),-1,2);
  const blink=(t%4.2)<0.14;
  for(const sx of [-10,10]){
    const ex=cx+sx,ey=top+14;
    if(blink){ctx.fillStyle=dark;ctx.fillRect(ex-4,ey,9,2);}
    else{
      ctx.fillStyle=dark;ctx.fillRect(ex-5,ey-5,11,10);
      ctx.fillStyle='#ffffff';ctx.fillRect(ex-4,ey-4,9,8);
      ctx.fillStyle=dark;ctx.fillRect(ex-1+pxo,ey-1+pyo,3,3);
    }
    ctx.fillStyle='rgba(142,203,255,.45)';ctx.fillRect(ex-1,ey+5,2,12);
    ctx.fillStyle='#8ecbff';
    for(let j=0;j<3;j++){
      const yy=ey+5+((t*28+j*9+(sx>0?4:0))%26);
      ctx.fillRect(ex-1,Math.floor(yy),2,3);
    }
  }
  ctx.fillStyle=dark;
  ctx.fillRect(cx-4,top+26,9,2);ctx.fillRect(cx-6,top+28,3,2);ctx.fillRect(cx+4,top+28,3,2);
  ctx.globalAlpha=1;
}
function drawShadow(e){
  const x=Math.round(e.x),y=Math.round(e.y+Math.sin(B.t*5+e.t)*1.5),fl=e.fl>0;
  pxEllipse(x,Math.round(e.y)+7,6,2,'rgba(0,0,0,.35)');
  pxEllipse(x,y,7,7,'#2b1f4a');
  pxEllipse(x,y,6,6,fl?'#ffffff':'#07040d');
  ctx.fillStyle=fl?'#07040d':'#ffffff';
  ctx.fillRect(x-3,y-2,2,3);ctx.fillRect(x+1,y-2,2,3);
}
function drawVoice(e){
  const x=Math.round(e.x),y=Math.round(e.y+Math.sin(B.t*3+e.x)*2),fl=e.fl>0;
  pxEllipse(x,Math.round(e.y)+9,5,2,'rgba(0,0,0,.35)');
  pxEllipse(x,y,6,7,'#17122a');
  pxEllipse(x,y,5,6,fl?'#ffffff':'#cfc8e0');
  ctx.fillStyle='#000';ctx.fillRect(x-3,y-3,2,2);ctx.fillRect(x+1,y-3,2,2);
  if(e.cd<.45){ctx.fillStyle='#ff7a93';ctx.fillRect(x-2,y+1,4,3);}
  else{ctx.fillStyle='#17122a';ctx.fillRect(x-2,y+2+(Math.floor(B.t*6)%2),4,1);}
}
function drawBattle(){
  const t=B.t;
  ctx.save();
  if(B.shake>0)ctx.translate(Math.round((Math.random()-.5)*4),Math.round((Math.random()-.5)*4));
  ctx.fillStyle='#241a3d';ctx.fillRect(-4,-4,W+8,H+8);
  ctx.fillStyle='#2d2150';
  for(let y=2;y<H;y+=6){
    for(let x=((y/6|0)%2?0:5);x<W;x+=10){
      if(x<10||x>148||y<17||y>135)ctx.fillRect(x,y,8,1);
    }
  }
  ctx.fillStyle='#1a1230';ctx.fillRect(10,18,140,118);
  ctx.fillStyle='#20173a';
  for(let y=32;y<136;y+=14)ctx.fillRect(10,y,140,1);
  for(let x=24;x<150;x+=14)ctx.fillRect(x,18,1,118);
  ctx.fillStyle='#0e0a1a';
  ctx.fillRect(10,18,140,2);ctx.fillRect(10,18,2,118);ctx.fillRect(148,18,2,118);ctx.fillRect(10,134,140,2);
  for(const s of stars){
    const y=Math.floor((s.y+t*s.v)%H);
    if(s.x>12&&s.x<146&&y>20&&y<132){ctx.fillStyle=s.c;ctx.fillRect(s.x,y,s.z,s.z);}
  }
  // puerta del techo
  if(B.door){ctx.fillStyle='#05030a';ctx.fillRect(72,8,16,12);}
  else{
    ctx.fillStyle='#3a2c5c';ctx.fillRect(72,8,16,12);
    ctx.fillStyle='#17122a';for(let x=74;x<88;x+=4)ctx.fillRect(x,8,1,12);
  }
  // corazones
  for(const it of B.items){
    if(it.l<3&&Math.floor(it.l*8)%2===0)continue;
    drawBitmap(HEART,Math.round(it.x)-3,Math.round(it.y)-3+(Math.floor(t*3)%2),'#ffcf5c');
  }
  // jefe
  if(B.boss){
    const k=B.vic?clamp(B.dis/1.8,0,1):1;
    drawMonster(Math.round(B.boss.x),Math.round(B.boss.y)+Math.round(Math.sin(t*1.6)*2)-(B.vic?Math.round((1-k)*10):0),k,B.boss.fl>0);
  }
  for(const e of B.en){if(e.k==='s')drawShadow(e);else drawVoice(e);}
  // Lucy
  if(!(B.p.inv>0&&Math.floor(B.p.inv*12)%2===0))drawLucy(B.p.x,B.p.y,B.dir,B.walking,B.step);
  // luz de Lucy
  for(const tr of B.tears){
    const x=Math.round(tr.x),y=Math.round(tr.y);
    ctx.fillStyle='#fff6d6';ctx.fillRect(x-1,y-1,3,3);
    ctx.fillStyle='#ffffff';ctx.fillRect(x,y,1,1);
  }
  // proyectiles enemigos
  for(const b of B.eb){
    const x=Math.round(b.x),y=Math.round(b.y);
    ctx.fillStyle=b.c?'#ff7a93':'#8ecbff';ctx.fillRect(x-2,y-2,5,5);
    ctx.fillStyle=b.c?'#ffd1da':'#e0f2ff';ctx.fillRect(x-1,y-1,2,2);
  }
  ctx.restore();
}
function drawParts(dt){
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];
    p.l-=dt;if(p.l<=0){parts.splice(i,1);continue;}
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    ctx.globalAlpha=clamp(p.l*2,0,1);ctx.fillStyle=p.c;
    ctx.fillRect(Math.round(p.x),Math.round(p.y),2,2);
  }
  ctx.globalAlpha=1;
}

/* ---------- bucle ---------- */
let last=0,aimOff=true;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(ts-last)/1000||0);
  last=ts;
  const act=actionQueued;actionQueued=false;
  if(mode!=='end'){
    if(scene==='room')room.t+=dt;
    else{
      B.t+=dt;
      if(B.boss&&B.boss.y<20)B.boss.y=Math.min(20,B.boss.y+45*dt);
    }
    if(mode==='dialog')updateDialog(dt,act);
    else if(mode==='choice'){if(act)pickChoice();}
    else if(mode==='play'){if(scene==='room')updateRoom(dt,act);else updateBattle(dt,act);}
  }
  if(scene==='room')drawRoom();else{drawBattle();updateHud();}
  drawParts(dt);
  const off=scene==='room';
  if(off!==aimOff){aimOff=off;aimEl.classList.toggle('off',off);}
}

/* ---------- inicio ---------- */
function intro(){
  say(['Tarde de domingo. Llueve.','Tu cuarto es el único lugar donde puedes estar sola.','Acércate a las cosas y pulsa A para mirarlas.']);
}
function startGame(){
  $('intro').hidden=true;$('game').hidden=false;
  gameRunning=true;
  resetWorld();
  intro();
}
$('start').addEventListener('click',()=>{sfx(440,.08,'square',.03);startGame();requestAnimationFrame(frame);});
$('again').addEventListener('click',()=>{
  endEl.hidden=true;fadeEl.classList.remove('on');
  resetWorld();intro();
});
})();
