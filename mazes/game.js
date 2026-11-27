// ===== Alex's Amazing Mazes — core: canvas, helpers, save, audio =====
'use strict';
const cv=document.getElementById('c');let X=cv.getContext('2d');
const Q=location.search,DEBUG=/[?&]debug=1/.test(Q);
const FONT='"Baloo2Z","Baloo 2","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
const TAU=Math.PI*2,R=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<0?0:t>1?1:1-Math.pow(1-t,3);
const back=t=>{t=clamp(t,0,1);const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
let SW=0,SH=0,DPR=1,genCache=0;
function resize(){SW=innerWidth;SH=innerHeight;DPR=Math.min(devicePixelRatio||1,2);cv.width=Math.round(SW*DPR);cv.height=Math.round(SH*DPR);cv.style.width=SW+'px';cv.style.height=SH+'px';genCache++;if(typeof onResize==='function')onResize()}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));
// drawing helpers (same API as Alex & Doodle so the shared character art works unchanged)
function txt(s,x,y,size,fill,o){o=o||{};X.font=(o.wt||'800 ')+size+'px '+FONT;X.textAlign=o.a||'center';X.textBaseline='middle';
  if(o.st){X.lineJoin='round';X.lineWidth=o.sw||size*0.22;X.strokeStyle=o.st;X.strokeText(s,x,y)}X.fillStyle=fill;X.fillText(s,x,y)}
function rrect(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));X.beginPath();X.moveTo(x+r,y);X.arcTo(x+w,y,x+w,y+h,r);X.arcTo(x+w,y+h,x,y+h,r);X.arcTo(x,y+h,x,y,r);X.arcTo(x,y,x+w,y,r);X.closePath()}
function circ(x,y,r,c){X.beginPath();X.arc(x,y,Math.max(0,r),0,TAU);X.fillStyle=c;X.fill()}
function ell(x,y,rx,ry,c,rot){X.beginPath();X.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot||0,0,TAU);X.fillStyle=c;X.fill()}
function poly(pts,c){X.beginPath();X.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)X.lineTo(pts[i],pts[i+1]);X.closePath();X.fillStyle=c;X.fill()}
function strokeC(c,w){X.strokeStyle=c;X.lineWidth=w;X.lineCap='round';X.lineJoin='round';X.stroke()}
function star5(x,y,r,fill,rot){X.beginPath();for(let i=0;i<10;i++){const a=(rot||0)-Math.PI/2+i*Math.PI/5,rad=i%2?r*0.48:r;X.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad)}X.closePath();X.fillStyle=fill;X.fill()}
function heartP(x,y,s,c){X.beginPath();X.moveTo(x,y+s*0.35);X.bezierCurveTo(x-s*1.1,y-s*0.35,x-s*0.45,y-s*1.05,x,y-s*0.45);X.bezierCurveTo(x+s*0.45,y-s*1.05,x+s*1.1,y-s*0.35,x,y+s*0.35);X.fillStyle=c;X.fill()}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;if(f<0){r*=1+f;g*=1+f;b*=1+f}else{r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
let seed=1;const srand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646},sri=n=>(srand()*n)|0;
// ---------- save (per kid; Alex's game) ----------
const KID=(Q.match(/[?&]kid=(alex|zoe)\b/)||[])[1]||'alex';
const SKEY='aam_'+KID+'_v1';
const SAVE=(()=>{let s={};try{s=JSON.parse(localStorage.getItem(SKEY)||'{}')||{}}catch(e){}
  return Object.assign({lv:{},wear:{cape:1},dwear:{},trail:'',mathLvl:0,mathStreak:0,mathMiss:0,chests:0,secrets:0,gems:0,muted:0,music:1,seen:{}},s)})();
function persist(){try{localStorage.setItem(SKEY,JSON.stringify(SAVE))}catch(e){}}
window.hubSave=persist;addEventListener('pagehide',persist);
// ---------- audio ----------
const AU={ctx:null,master:null,music:null,sfx:null,voice:null,buf:{},cur:null,curName:'',vsrc:null,unlocked:false};
function actx(){if(AU.ctx)return AU.ctx;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  const c=AU.ctx=new AC();AU.master=c.createGain();AU.master.connect(c.destination);
  AU.music=c.createGain();AU.music.gain.value=0.55;AU.music.connect(AU.master);
  AU.sfx=c.createGain();AU.sfx.gain.value=0.7;AU.sfx.connect(AU.master);
  AU.voice=c.createGain();AU.voice.gain.value=1;AU.voice.connect(AU.master);
  AU.master.gain.value=SAVE.muted?0:1;return c}
function unlockAudio(){const c=actx();if(!c)return;if(c.state!=='running'){try{c.resume()}catch(e){}}
  if(!AU.unlocked){AU.unlocked=true;try{const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0)}catch(e){}preloadAll()}}
['touchend','pointerup','mouseup','keydown'].forEach(n=>addEventListener(n,unlockAudio,{capture:true,passive:true}));
function load(name,url){if(AU.buf[name])return Promise.resolve(AU.buf[name]);const c=actx();if(!c)return Promise.resolve(null);
  if(AU.buf['_p'+name])return AU.buf['_p'+name];
  return AU.buf['_p'+name]=fetch(url).then(r=>r.arrayBuffer()).then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no))).then(b=>AU.buf[name]=b).catch(()=>null)}
const SFX=['collect','correct','wrong','win','levelup','boing','thud','pop','sparkle','star','whoosh','jump','ui_click','ui_tap','count_tick'];
const VOX=['a_go','a_go2','a_key','a_key2','a_door','a_bonk','a_bonk2','a_speed','a_shield','a_sniff','a_freeze','a_secret','a_win','a_win2','a_allgems','a_fast','a_chest','a_chestok','a_hurry','a_magnet','a_boss',
 'n_title','n_w1','n_w2','n_w3','n_w4','n_findkey','n_chestq','n_tryagain','n_unlock','n_worlddone','n_alldone','n_paused','n_timeup','n_pick','n_closet','n_bossmaze'];
const MUS={intro:['music/intro.m4a',0,0],jungle:['music/jungle.m4a',1,48],pirate:['music/pirate.m4a',1,48],space:['music/space.m4a',1,48],robot:['music/robot.m4a',1,48]};
function preloadAll(){SFX.forEach(n=>load('s_'+n,'sfx/'+n+'.mp3'));VOX.forEach(n=>load('v_'+n,'voice/'+n+'.mp3'));Object.keys(MUS).forEach(n=>load('m_'+n,MUS[n][0]))}
const sfxLast={};
function sfx(n,o){o=o||{};const c=actx(),b=AU.buf['s_'+n];if(!c||!b||SAVE.muted)return;const t=c.currentTime;if(sfxLast[n]&&t-sfxLast[n]<0.04)return;sfxLast[n]=t;
  const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=o.rate||1;g.gain.value=o.vol==null?1:o.vol;s.connect(g);g.connect(AU.sfx);s.start()}
function tone(f,d,o){o=o||{};const c=actx();if(!c||SAVE.muted||c.state!=='running')return;const t=c.currentTime+(o.at||0),os=c.createOscillator(),g=c.createGain();os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(o.vol||0.18,t+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+d);os.connect(g);g.connect(AU.sfx);os.start(t);os.stop(t+d+0.05)}
const JINGLE=()=>{[784,988,1175,1568].forEach((f,i)=>tone(f,0.22,{at:i*0.07,type:'triangle',vol:0.16}))};
const DOOR=()=>{tone(110,0.7,{to:220,type:'sawtooth',vol:0.06});[523,659,784,1047].forEach((f,i)=>tone(f,0.35,{at:0.25+i*0.09,type:'triangle',vol:0.14}))};
const STEP=()=>tone(180+R()*60,0.05,{type:'triangle',vol:0.035});
let vBusy=0;
function say(k,force){const c=actx(),b=AU.buf['v_'+k];if(!c||!b||SAVE.muted)return false;const now=c.currentTime;if(!force&&now<vBusy)return false;
  if(AU.vsrc){try{AU.vsrc.stop()}catch(e){}}const s=c.createBufferSource();s.buffer=b;s.connect(AU.voice);s.start();AU.vsrc=s;vBusy=now+b.duration+0.25;
  AU.music.gain.cancelScheduledValues(now);AU.music.gain.setTargetAtTime(musVol()*0.35,now,0.05);AU.music.gain.setTargetAtTime(musVol(),now+b.duration,0.25);return true}
function musVol(){return SAVE.music?0.55:0}
function music(name){const c=actx();if(!c)return;if(AU.curName===name&&AU.cur)return;const m=MUS[name];AU.curName=name;
  const old=AU.cur;AU.cur=null;if(old){try{old.g.gain.setTargetAtTime(0,c.currentTime,0.3);old.s.stop(c.currentTime+1.5)}catch(e){}}
  load('m_'+name,m[0]).then(b=>{if(!b||AU.curName!==name||AU.cur)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;
    if(m[2]){s.loop=true;s.loopStart=m[1];s.loopEnd=m[1]+m[2]}
    g.gain.value=0;g.gain.setTargetAtTime(1,c.currentTime,0.4);s.connect(g);g.connect(AU.music);s.start(0,m[2]?m[1]:0);AU.cur={s,g,name};
    if(!m[2])s.onended=()=>{if(AU.cur&&AU.cur.s===s){AU.cur=null;AU.curName='';if(typeof onSongEnd==='function')onSongEnd(name)}}})}
function setMuted(v){SAVE.muted=v?1:0;persist();const c=actx();if(c)AU.master.gain.setTargetAtTime(v?0:1,c.currentTime,0.05)}
function setMusic(v){SAVE.music=v?1:0;persist();const c=actx();if(c)AU.music.gain.setTargetAtTime(musVol(),c.currentTime,0.05)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){persist();if(typeof autoPause==='function')autoPause()}});

const OR='#f5a142',ORD='#dc7f2a',WH='#fffaf3',PN='#ff9fb8';
function sl(w,c){X.lineWidth=w;X.strokeStyle=c;X.lineCap='round';X.lineJoin='round';X.stroke()}
function bow(x,y,s,c){X.save();X.translate(x,y);X.scale(s,s);poly([0,0,-12,-8,-12,8],c);poly([0,0,12,-8,12,8],c);circ(0,0,4,'#fff');X.restore()}
function crown(x,y,s){X.save();X.translate(x,y);X.scale(s,s);poly([-12,4,-12,-8,-6,-2,0,-12,6,-2,12,-8,12,4],'#ffd54f');circ(0,-12,2.4,'#ff6f00');circ(-12,-8,2,'#43a047');circ(12,-8,2,'#1565c0');X.restore()}
// Doodle: chunky orange-and-white tabby (real markings): white muzzle+chest+blaze, orange ears/head patch, pink nose, white paws, striped orange tail. Faces right; (x,y)=feet.
function drawCat(x,y,o){const f=o.face||1,st=o.st||'idle',t=o.t||0,A=o.acc||{};X.save();X.translate(x,y);X.scale(f*(o.s||1),o.s||1);
  ell(0,1,30,5,'rgba(80,40,90,0.15)');
  if(A.wings&&st!=='sleep'&&st!=='flop'){const fl=Math.sin(t*7)*0.15;X.globalAlpha=0.8;ell(-8,-56,12,22,'#ffc1e3',-0.5+fl);ell(-20,-44,9,15,'#e1bee7',-1.1+fl);X.globalAlpha=1;circ(-10,-60,2,'#fff');circ(-20,-46,1.6,'#fff')}
  if(A.cape&&st!=='sleep'&&st!=='flop'){X.fillStyle='#b388ff';X.beginPath();X.moveTo(18,-40);X.quadraticCurveTo(-20,-46-Math.sin(t*6)*4,-40,-14+Math.sin(t*8)*3);X.lineTo(-10,-12);X.closePath();X.fill();star5(-18,-26,4,'#fff59d')}
  if(st==='sleep'){ell(0,-16,30,17,OR);ell(6,-10,18,8,WH);for(let i=0;i<3;i++){X.beginPath();X.arc(-6+i*9,-24,6,Math.PI*1.15,Math.PI*1.85);sl(3,ORD)}
    X.beginPath();X.moveTo(-26,-8);X.quadraticCurveTo(-30,8,8,4);sl(9,OR);circ(9,4,4.6,WH);circ(20,-22,15,OR);ell(24,-18,8,6,WH);poly([10,-32,12,-44,20,-35],OR);poly([24,-36,32,-44,32,-31],OR);
    X.beginPath();X.arc(17,-23,3,0.2,Math.PI-0.2);sl(2,'#4a3a3a');X.beginPath();X.arc(27,-23,3,0.2,Math.PI-0.2);sl(2,'#4a3a3a');poly([22,-18,26,-18,24,-15.5],PN);
    accHead(A,20,-22,1,t);X.restore();return}
  if(st==='flop'){const w=Math.sin(t*10)*4;ell(0,-18,32,16,OR);ell(2,-22,24,10,WH);for(const [lx,ph] of [[-16,0],[-4,1],[10,2],[20,3]]){X.beginPath();X.moveTo(lx,-26);X.lineTo(lx+Math.sin(t*9+ph)*4,-40+w*(ph%2?1:-1));sl(7,OR);circ(lx+Math.sin(t*9+ph)*4,-40+w*(ph%2?1:-1),4.5,WH)}
    X.beginPath();X.moveTo(-30,-14);X.quadraticCurveTo(-46,-20,-44,-36+Math.sin(t*5)*5);sl(8,OR);circ(30,-16,16,OR);ell(34,-12,9,7,WH);poly([40,-4,48,2,38,6],OR);poly([40,-28,48,-30,42,-20],OR);
    circ(28,-14,2.6,'#3a2b2b');circ(36,-18,2.6,'#3a2b2b');poly([36,-9,38,-6,34,-7],PN);X.restore();return}

  // signature real-life poses (loaf, big loaf, paw-over-face, judgy just-woke-up, tree-skirt snooze, limp sack-of-potatoes, sticker on the head)
  if(st==='loaf'||st==='bigloaf'){const b=st==='bigloaf'?1.2:1;
    ell(0,1,34*b,5,'rgba(80,40,90,0.15)');
    ell(2,-15*b,34*b,18*b,OR);ell(7,-11*b,22*b,12*b,WH);
    for(let i=0;i<3;i++){X.beginPath();X.arc(-8+i*10,-26*b,6,Math.PI*1.15,Math.PI*1.85);sl(3,ORD)}
    ell(-16,-6*b,7,5,WH);ell(-3,-5*b,7,5,WH);ell(16,-6*b,7,5,WH);
    X.beginPath();X.moveTo(-28,-12*b);X.quadraticCurveTo(-42,-6*b,-34,3);sl(9,OR);X.beginPath();X.moveTo(-34,-4);X.lineTo(-35,1);sl(9,ORD);circ(-34,3,4.2,OR);
    const hx=18,hy=-28*b;
    poly([hx-12,hy-4,hx-10,hy-20,hx-2,hy-10],OR);poly([hx-9,hy-7,hx-8,hy-16,hx-4,hy-10],PN);
    poly([hx+2,hy-10,hx+12,hy-20,hx+14,hy-4],OR);poly([hx+5,hy-10,hx+11,hy-16,hx+12,hy-6],PN);
    circ(hx,hy,16,OR);ell(hx+1,hy-2,5,11,WH);ell(hx+2,hy+6,11,7,WH);
    if(st==='bigloaf'){X.beginPath();X.arc(hx-6,hy-1,3.4,0.25,Math.PI-0.25);sl(2,'#3a2b2b');X.beginPath();X.arc(hx+8,hy-1,3.4,0.25,Math.PI-0.25);sl(2,'#3a2b2b')}
    else{ell(hx-6,hy-1,3.6,4.2,'#3a2b2b');ell(hx+8,hy-1,3.6,4.2,'#3a2b2b');circ(hx-4.8,hy-2.6,1.3,'#fff');circ(hx+9.2,hy-2.6,1.3,'#fff')}
    ell(hx-10,hy+5,3.6,2,'rgba(255,140,170,0.5)');ell(hx+13,hy+5,3.6,2,'rgba(255,140,170,0.5)');
    poly([hx+1,hy+3,hx+5,hy+3,hx+3,hy+5.5],PN);X.beginPath();X.moveTo(hx,hy+8);X.quadraticCurveTo(hx+3,hy+9.5,hx+6,hy+8);sl(1.4,'#7a4a4a');
    accHead(A,hx,hy,1,t);X.restore();return}
  if(st==='judgy'){ell(0,1,28,5,'rgba(80,40,90,0.15)');
    ell(0,-22,28,20,OR);ell(4,-14,20,14,WH);
    for(let i=0;i<3;i++){X.beginPath();X.arc(-10+i*9,-36,6,Math.PI*1.2,Math.PI*1.8);sl(3,ORD)}
    ell(-12,-4,7,5,WH);ell(10,-4,7,5,WH);
    X.beginPath();X.moveTo(-22,-18);X.quadraticCurveTo(-36,-8,-28,4);sl(9,OR);X.beginPath();X.moveTo(-28,-6);X.lineTo(-28,1);sl(9,ORD);
    const hx=6,hy=-44;
    poly([hx-14,hy-2,hx-16,hy-18,hx-4,hy-8],OR);poly([hx-12,hy-4,hx-13,hy-14,hx-7,hy-8],PN);
    poly([hx+2,hy-8,hx+14,hy-20,hx+16,hy-2],OR);poly([hx+5,hy-8,hx+12,hy-16,hx+13,hy-4],PN);
    circ(hx,hy,17,OR);ell(hx,hy-1,5,12,WH);ell(hx+1,hy+7,12,8,WH);
    // half-lidded just-woke-up stare
    X.beginPath();X.moveTo(hx-10,hy-1);X.lineTo(hx-3,hy-1);sl(2.4,'#3a2b2b');X.beginPath();X.moveTo(hx+4,hy-1);X.lineTo(hx+11,hy-1);sl(2.4,'#3a2b2b');
    ell(hx-7,hy+1,3.2,2.4,'#3a2b2b');ell(hx+7,hy+1,3.2,2.4,'#3a2b2b');
    ell(hx-11,hy+6,3.8,2,'rgba(255,140,170,0.45)');ell(hx+12,hy+6,3.8,2,'rgba(255,140,170,0.45)');
    poly([hx-1,hy+4,hx+3,hy+4,hx+1,hy+6.5],PN);X.beginPath();X.moveTo(hx-2,hy+9);X.lineTo(hx+4,hy+9);sl(1.8,'#7a4a4a');
    accHead(A,hx,hy,1,t);X.restore();return}
  if(st==='pawface'){ell(0,1,32,5,'rgba(80,40,90,0.15)');
    ell(0,-16,32,16,OR);ell(6,-10,20,9,WH);
    for(let i=0;i<3;i++){X.beginPath();X.arc(-8+i*10,-26,6,Math.PI*1.15,Math.PI*1.85);sl(3,ORD)}
    X.beginPath();X.moveTo(-26,-10);X.quadraticCurveTo(-40,-2,-32,6);sl(9,OR);circ(-32,6,4,OR);
    circ(18,-20,15,OR);ell(22,-16,8,7,WH);poly([10,-30,12,-42,20,-33],OR);poly([24,-34,32,-42,32,-29],OR);
    poly([20,-16,24,-16,22,-13.5],PN);
    // white paw covering the face
    ell(22,-22,9,7,WH,-0.4);ell(16,-26,3.6,3.2,WH);ell(22,-28,3.6,3.2,WH);ell(27,-26,3.6,3.2,WH);
    ell(-12,-6,7,5,WH);ell(4,-5,7,5,WH);
    accHead(A,20,-22,1,t);X.restore();return}
  if(st==='treesnooze'){ell(0,4,40,8,'#1b5e3a');ell(0,6,36,7,'#c62828');
    for(let i=0;i<5;i++){circ(-24+i*12,8,3,'#fff')}
    ell(0,-14,28,15,OR);ell(6,-9,16,8,WH);
    for(let i=0;i<3;i++){X.beginPath();X.arc(-6+i*9,-22,6,Math.PI*1.15,Math.PI*1.85);sl(3,ORD)}
    X.beginPath();X.moveTo(-24,-8);X.quadraticCurveTo(-32,4,4,4);sl(8,OR);circ(6,4,4,WH);
    circ(16,-20,14,OR);ell(20,-16,7,6,WH);poly([8,-30,10,-40,18,-32],OR);poly([22,-32,30,-40,30,-28],OR);
    X.beginPath();X.arc(13,-21,3,0.2,Math.PI-0.2);sl(2,'#4a3a3a');X.beginPath();X.arc(23,-21,3,0.2,Math.PI-0.2);sl(2,'#4a3a3a');
    poly([20,-16,24,-16,22,-13.5],PN);
    accHead(A,16,-20,1,t);X.restore();return}
  if(st==='limp'){ell(0,1,26,4,'rgba(80,40,90,0.18)');
    // floppy sack-of-potatoes: body horizontal, legs and tail dangling
    ell(0,-28,36,16,OR);ell(6,-24,22,10,WH);
    for(let i=0;i<3;i++){X.beginPath();X.arc(-10+i*10,-36,6,Math.PI*1.1,Math.PI*1.85);sl(3,ORD)}
    for(const [lx,ph] of [[-16,0],[-4,1],[10,2],[20,3]]){const w=Math.sin(t*3+ph)*2;X.beginPath();X.moveTo(lx,-22);X.lineTo(lx+w,-4);sl(8,OR);circ(lx+w,-3,5,WH)}
    X.beginPath();X.moveTo(-32,-28);X.quadraticCurveTo(-50,-20,-48,-4+Math.sin(t*2)*3);sl(9,OR);X.beginPath();X.moveTo(-42,-16);X.lineTo(-44,-10);sl(9,ORD);
    const hx=28,hy=-30;
    poly([hx-8,hy-8,hx-4,hy-22,hx+4,hy-12],OR);poly([hx+2,hy-12,hx+14,hy-22,hx+16,hy-6],OR);
    circ(hx+2,hy,15,OR);ell(hx+3,hy+2,6,10,WH);ell(hx+4,hy+8,10,7,WH);
    X.beginPath();X.arc(hx-4,hy,3,0.3,Math.PI-0.2);sl(2,'#3a2b2b');X.beginPath();X.arc(hx+8,hy-1,3,0.3,Math.PI-0.2);sl(2,'#3a2b2b');
    poly([hx+3,hy+5,hx+7,hy+5,hx+5,hy+7.5],PN);
    accHead(A,hx+2,hy,1,t);X.restore();return}
  if(st==='sticker'){ell(0,1,28,5,'rgba(80,40,90,0.15)');
    ell(0,-22,30,20,OR);ell(5,-14,20,13,WH);
    for(let i=0;i<3;i++){X.beginPath();X.arc(-10+i*9,-36,6,Math.PI*1.2,Math.PI*1.8);sl(3,ORD)}
    ell(-12,-4,7,5,WH);ell(12,-4,7,5,WH);
    X.beginPath();X.moveTo(-22,-16);X.quadraticCurveTo(-36,-10,-30,2);sl(9,OR);
    const hx=8,hy=-44;
    poly([hx-14,hy-2,hx-14,hy-20,hx-4,hy-8],OR);poly([hx-11,hy-5,hx-11,hy-16,hx-6,hy-8],PN);
    poly([hx+4,hy-8,hx+14,hy-20,hx+16,hy-2],OR);poly([hx+7,hy-8,hx+13,hy-16,hx+13,hy-5],PN);
    circ(hx,hy,17,OR);ell(hx+1,hy-2,5,12,WH);ell(hx+2,hy+6,12,8,WH);
    ell(hx-6,hy-1,4,5,'#3a2b2b');ell(hx+8,hy-1,4,5,'#3a2b2b');circ(hx-4.6,hy-2.6,1.5,'#fff');circ(hx+9.4,hy-2.6,1.5,'#fff');
    poly([hx+1,hy+3,hx+5,hy+3,hx+3,hy+6],PN);X.beginPath();X.moveTo(hx,hy+8);X.quadraticCurveTo(hx+3,hy+10,hx+6,hy+8);sl(1.4,'#7a4a4a');
    // colorful star sticker on the forehead
    star5(hx+2,hy-12,7,'#ffd54f');star5(hx+2,hy-12,4,'#fff59d');circ(hx+6,hy-16,2.2,'#ff5c9e');
    accHead(A,hx,hy,1,t);X.restore();return}
  const walk=st==='walk',air=st==='air',bisc=st==='bisc',ph=t*12;
  // tail
  const tw=Math.sin(t*(walk?7:2.4))*6;X.beginPath();X.moveTo(-26,-24);X.quadraticCurveTo(-48,-32,-46+tw*0.4,-58+tw);sl(11,OR);X.beginPath();X.moveTo(-38,-38);X.lineTo(-41,-42);sl(11,ORD);X.beginPath();X.moveTo(-44,-50);X.lineTo(-46,-54);sl(11,ORD);circ(-46+tw*0.4,-58+tw,5,OR);
  // legs
  const legs=[[-18,0],[-8,Math.PI],[12,Math.PI*0.5],[20,Math.PI*1.5]];
  for(let i=0;i<4;i++){const [lx,p]=legs[i];let lift=walk?Math.max(0,Math.sin(ph+p))*6:air?3:0,dx=walk?Math.cos(ph+p)*4:0;if(bisc&&i>=2)lift=Math.max(0,Math.sin(t*9+i*Math.PI))*8;
    X.beginPath();X.moveTo(lx,-18);X.lineTo(lx+dx,-4-lift);sl(10,i%2?ORD:OR);if(A.boots){const bx=lx+dx+1,by=-3-lift;X.fillStyle='#8d6e63';rrect(bx-5.5,by-9,10,10,3);X.fill();ell(bx+1.5,by,7,4,'#6d4c41');X.fillStyle='#ffcc80';X.fillRect(bx-5.5,by-10,10,3)}else ell(lx+dx+1,-3-lift,6.5,5,WH)}
  // body (chunky loaf-able torso, big white bib)
  ell(0,-22,36,22,OR);ell(8,-14,24,13,WH);for(let i=0;i<4;i++){X.beginPath();X.arc(-18+i*10,-36,8,Math.PI*1.2,Math.PI*1.8);sl(3.4,ORD)}
  if(A.sweater){ell(0,-25,29,17,'#f8a5c8');for(let i=0;i<3;i++){X.beginPath();X.moveTo(-22+i*4,-12-i*2);X.lineTo(22-i*4,-12-i*2);sl(1.6,'rgba(255,255,255,0.6)')}star5(4,-24,7,'#fff59d');star5(4,-24,4.5,'#ffd54f')}
  if(A.tutu){for(let i=0;i<7;i++)ell(-20+i*7,-18,8,6,i%2?'#ffc1e3':'#e1bee7');}
  if(A.collar){X.beginPath();X.arc(22,-36,13,0.6,2.4);sl(4,'#1565c0');circ(22,-23,3.2,'#ffd54f')}
  if(A.bowtie)bow(22,-26,0.75,'#1565c0');
  if(!A.collar&&!A.bow){X.beginPath();X.arc(22,-36,13,0.6,2.4);sl(3.6,'#0d47a1');circ(22,-23,2.6,'#ffd54f')}
  // head
  const hb=walk?Math.sin(ph*2)*1.2:0,hx=24,hy=-42+hb;
  poly([hx-14,hy-6,hx-12,hy-24,hx-2,hy-14],OR);poly([hx-11,hy-9,hx-10,hy-19,hx-5,hy-13],PN);poly([hx+4,hy-14,hx+14,hy-24,hx+16,hy-6],OR);poly([hx+7,hy-13,hx+13,hy-19,hx+13,hy-9],PN);
  circ(hx,hy,19,OR);ell(hx+2,hy-3,6,13,WH);ell(hx+3,hy+7,13,9,WH);
  const blink=((t*0.8)%4)>3.85||st==='purr';
  if(blink){X.beginPath();X.arc(hx-6,hy-2,3.5,0.2,Math.PI-0.2);sl(2.2,'#3a2b2b');X.beginPath();X.arc(hx+10,hy-2,3.5,0.2,Math.PI-0.2);sl(2.2,'#3a2b2b')}
  else{ell(hx-6,hy-2,4,5,'#3a2b2b');ell(hx+10,hy-2,4,5,'#3a2b2b');circ(hx-4.6,hy-3.8,1.6,'#fff');circ(hx+11.4,hy-3.8,1.6,'#fff')}
  ell(hx-11,hy+5,4,2.4,'rgba(255,140,170,0.55)');ell(hx+15,hy+5,4,2.4,'rgba(255,140,170,0.55)');
  poly([hx+1,hy+3,hx+5,hy+3,hx+3,hy+6],PN);
  if(st==='meow'){ell(hx+3,hy+10,3.4,3.6,'#c2185b')}else{X.beginPath();X.moveTo(hx-1,hy+8);X.quadraticCurveTo(hx+1,hy+10,hx+3,hy+7.5);X.quadraticCurveTo(hx+5,hy+10,hx+7,hy+8);sl(1.4,'#7a4a4a')}
  X.beginPath();X.moveTo(hx+12,hy+5);X.lineTo(hx+24,hy+3);X.moveTo(hx+12,hy+7);X.lineTo(hx+24,hy+8);X.moveTo(hx-6,hy+5);X.lineTo(hx-16,hy+3);sl(0.9,'rgba(90,60,60,0.6)');
  if(st==='bat'){X.beginPath();X.moveTo(18,-26);X.lineTo(36,-34+Math.sin(t*20)*4);sl(8,OR);circ(36,-34+Math.sin(t*20)*4,5,WH)}
  if(A.glasses){X.fillStyle='#212121';rrect(hx-13,hy-5,11,8,3);X.fill();rrect(hx+4,hy-5,11,8,3);X.fill();X.beginPath();X.moveTo(hx-2,hy-2);X.lineTo(hx+4,hy-2);sl(1.8,'#212121')}
  if(A.shades){X.fillStyle='#263238';rrect(hx-13,hy-5,11,8,3);X.fill();rrect(hx+4,hy-5,11,8,3);X.fill();X.beginPath();X.moveTo(hx-2,hy-2);X.lineTo(hx+4,hy-2);sl(1.8,'#263238');X.fillStyle='rgba(255,255,255,0.6)';X.fillRect(hx-11,hy-4,3,2);X.fillRect(hx+6,hy-4,3,2)}
  accHead(A,hx,hy,1,t);X.restore()}
function partyHat(x,y,s,rot){X.save();X.translate(x,y);X.rotate(rot||0);X.scale(s,s);poly([-9,0,9,0,0,-24],'#ff6f00');X.beginPath();X.moveTo(-6,-6);X.lineTo(6,-8);X.moveTo(-3,-14);X.lineTo(4,-15);sl(2.4,'#fff59d');circ(0,-25,3.6,'#1565c0');X.restore()}
function accHead(A,hx,hy,s,t){if(A.party){partyHat(hx+2,hy-14,1,0.15);return}
  if(A.horn){X.save();X.translate(hx+3,hy-15);X.rotate(0.25);poly([-5,0,5,0,0,-22],'#fff3b0');X.beginPath();X.moveTo(-4,-4);X.lineTo(4,-7);X.moveTo(-3,-10);X.lineTo(3,-13);X.moveTo(-2,-16);X.lineTo(2,-18);sl(1.6,'#ff6f00');X.restore();circ(hx-6,hy-15,3,'#43a047');circ(hx+12,hy-15,3,'#1565c0')}
  if(A.witch){X.save();X.translate(hx+1,hy-15);X.rotate(-0.12);ell(0,0,18,4.5,'#263238');poly([-10,-1,10,-1,4,-26],'#37474f');poly([4,-26,8,-24,14,-30],'#37474f');X.fillStyle='#ffd54f';X.fillRect(-10,-6,20,4);star5(-2,-14,3.4,'#fff59d');X.restore()}
  if(A.santa){X.save();X.translate(hx+1,hy-15);X.rotate(0.1);poly([-12,0,12,0,10,-14,-6,-20],'#e53935');poly([-6,-20,10,-14,18,-6],'#c62828');circ(19,-5,4,'#fff');X.fillStyle='#fff';rrect(-14,-4,28,7,3.5);X.fill();X.restore()}
  if(A.sunhat){X.save();X.translate(hx+2,hy-14);ell(0,0,24,6,'#ffe082');ell(0,-6,13,10,'#ffd54f');X.fillStyle='#ff6f00';X.fillRect(-13,-5,26,4);circ(10,-5,3.5,'#1565c0');X.restore()}
  if(A.knit){X.save();X.translate(hx+2,hy-14);X.fillStyle='#4fc3f7';X.beginPath();X.arc(0,0,15,Math.PI,0);X.fill();X.fillStyle='#fff';rrect(-16,-3,32,7,3);X.fill();X.strokeStyle='#29b6f6';X.lineWidth=1.5;for(let i=-9;i<=9;i+=6){X.beginPath();X.moveTo(i,-4);X.lineTo(i,-13+Math.abs(i)*0.3);X.stroke()}circ(0,-17,6,'#fff');X.restore()}
  if(A.crown)crown(hx-2,hy-20,0.9);if(A.bow){X.fillStyle='#c62828';X.beginPath();X.moveTo(hx-16,hy+8);X.lineTo(hx+2,hy-6);X.lineTo(hx+16,hy+8);X.lineTo(hx+10,hy+14);X.lineTo(hx-2,hy+4);X.lineTo(hx-12,hy+14);X.closePath();X.fill();X.fillStyle='#ffd54f';X.fillRect(hx-4,hy+2,6,5)};if(A.flower){for(let i=0;i<5;i++){const a=i*TAU/5;circ(hx-10+Math.cos(a)*4,hy-16+Math.sin(a)*4,3.2,'#c5a3ff')}circ(hx-10,hy-16,2.4,'#fff59d')}}
// Alex is ALWAYS the playable hero. Any leftover drawZoe() call is redirected so Zoe can never appear as the player.
const AX={hood:'#1a8a96',hoodD:'#14707c',lining:'#d9a441',tee:'#5d6f80',cargo:'#2a3a52',boot:'#8b5a2b',bootD:'#6d4420',hair:'#3d2416',skin:'#e8b07a',eye:'#5d3316'};
function heroAcc(){const a=Object.assign({},SAVE.wear||{});if(typeof SEASON!=='undefined'&&SEASON.bday)a.party=1;if(a.cape==null)a.cape=1;return a}
function drawAlex(x,y,o){o=o||{};const f=o.face||1,t=o.t||0,A=o.acc||heroAcc(),walk=!!o.walk||o.st==='walk',air=o.st==='air';
  const w=Math.sin(t*9)*(walk?1:0)*(air?0.3:1),pop=o.pop||0;X.save();X.translate(x,y);X.scale(f*(o.s||1)*(1+pop*0.15),(o.s||1)*(1-pop*0.2));
  ell(0,1,16,4.5,'rgba(80,40,90,0.18)');
  // cape (default on in hero games)
  if(A.cape!==0&&A.cape!==undefined?A.cape:1){const sway=Math.sin(t*6)*5+(walk?w*6:0);X.fillStyle='#e53935';X.beginPath();X.moveTo(-6,-46);X.quadraticCurveTo(-28-sway,-28,-24+sway*0.3,-4);X.lineTo(-2,-12);X.closePath();X.fill();X.fillStyle='#c62828';X.beginPath();X.moveTo(-6,-46);X.quadraticCurveTo(-18-sway*0.6,-30,-16,-8);X.lineTo(-2,-12);X.closePath();X.fill()}
  // navy cargo pants + pocket flaps
  X.fillStyle=AX.cargo;X.fillRect(-9,-18,7,16+w*3);X.fillRect(2,-18,7,16-w*3);
  X.fillStyle='#1e2a3d';rrect(-10,-12+w,8,6,1);X.fill();rrect(3,-12-w,8,6,1);X.fill();
  // brown lace-up boots
  X.fillStyle=AX.boot;rrect(-11,-4+w*3,11,8,2);X.fill();rrect(1,-4-w*3,11,8,2);X.fill();
  X.fillStyle=AX.bootD;X.fillRect(-11,-1+w*3,11,2);X.fillRect(1,-1-w*3,11,2);
  X.strokeStyle='#c9a227';X.lineWidth=0.8;X.beginPath();X.moveTo(-8,-1+w*3);X.lineTo(-4,-1+w*3);X.moveTo(4,-1-w*3);X.lineTo(8,-1-w*3);X.stroke();
  // teal zip hoodie
  X.fillStyle=AX.hood;rrect(-13,-46,26,30,7);X.fill();
  X.fillStyle=AX.hoodD;rrect(-8,-28,16,9,3);X.fill(); // kangaroo pocket
  X.fillStyle=AX.tee;X.fillRect(-5,-46,10,5); // slate tee at the collar
  X.fillStyle=AX.lining;X.fillRect(-1.2,-46,2.4,28);for(let i=0;i<5;i++)circ(0,-44+i*5.5,1.1,'#c9a227');
  // hood down behind the shoulders (mustard lining)
  X.fillStyle=AX.hood;X.beginPath();X.arc(-10,-48,7,0.6,Math.PI+0.4);X.fill();X.beginPath();X.arc(10,-48,7,-0.4,Math.PI-0.6);X.fill();
  X.fillStyle=AX.lining;X.beginPath();X.arc(-9,-48,4.5,0.8,Math.PI+0.2);X.fill();X.beginPath();X.arc(9,-48,4.5,-0.2,Math.PI-0.8);X.fill();
  // backpack
  if(A.pack){X.fillStyle='#6d4c41';rrect(10,-44,9,22,3);X.fill();X.fillStyle='#ffd54f';X.fillRect(12,-36,5,3)}
  // arms in hoodie sleeves
  const pose=o.st||'';
  if(pose==='cheer'||pose==='cape'){X.fillStyle=AX.hood;X.fillRect(-18,-62,6,24);X.fillRect(12,-62,6,24);X.fillStyle=AX.skin;X.fillRect(-18,-68,6,8);X.fillRect(12,-68,6,8)}
  else if(pose==='wave'){const up=Math.sin(t*14)*7;X.fillStyle=AX.skin;X.fillRect(-16,-40,6,16);X.fillStyle=AX.hood;X.fillRect(-16,-40,6,7);X.fillRect(12,-58+up,6,22);X.fillStyle=AX.skin;X.fillRect(12,-64+up,6,8)}
  else{X.fillStyle=AX.skin;X.fillRect(-16,-40,6,16+w*2);X.fillRect(10,-40,6,16-w*2);X.fillStyle=AX.hood;X.fillRect(-16,-40,6,8);X.fillRect(10,-40,6,8)}
  // head — front-facing (or 3/4), TWO big friendly cartoon eyes in every pose. Flip-facing keeps both eyes visible.
  const hy=-58;circ(0,hy,14,AX.skin);
  ell(-13.4,hy+1.6,3.4,4.2,AX.skin);ell(13.4,hy+1.6,3.4,4.2,AX.skin);
  // messy, spiky dark hair sits on top of the head; forehead and face stay open
  X.fillStyle=AX.hair;X.beginPath();X.arc(0,hy-5,14.4,Math.PI*1.08,-0.08);X.fill();
  [[-14,hy-8,-18,hy-22,-6,hy-12],[-8,hy-16,-10,hy-28,0,hy-16],[-1,hy-17,3,hy-30,9,hy-16],[6,hy-14,16,hy-26,14,hy-8],[11,hy-7,18,hy-18,15,hy-1],[-15,hy-2,-20,hy-14,-11,hy-7],[2,hy-19,8,hy-32,11,hy-17],[-5,hy-17,-3,hy-26,3,hy-17]].forEach(s=>poly(s,AX.hair));
  // thick friendly eyebrows
  X.strokeStyle=AX.hair;X.lineWidth=2.4;X.lineCap='round';
  X.beginPath();X.moveTo(-10.4,hy-7.4);X.quadraticCurveTo(-5.8,hy-10.8,-1.5,hy-7.6);X.stroke();
  X.beginPath();X.moveTo(1.5,hy-7.6);X.quadraticCurveTo(5.8,hy-10.8,10.4,hy-7.4);X.stroke();
  // two large warm brown eyes with white highlights (never a single side-profile eye)
  const axEye=(ex,ey)=>{ell(ex,ey,5.2,6.0,'#fff');circ(ex,ey+0.55,3.2,AX.eye);circ(ex,ey+0.8,1.55,'#2a1810');circ(ex-1.55,ey-1.55,1.6,'#fff');circ(ex+1.35,ey+1.85,0.7,'rgba(255,255,255,0.8)')};
  axEye(-5.9,hy-0.8);axEye(5.9,hy-0.8);
  // small nose, rosy cheeks, light freckles on both sides
  ell(0,hy+4.8,2.2,1.7,'#d4956a');
  ell(-10.2,hy+6.0,3.6,2.2,'rgba(232,120,100,0.42)');ell(10.2,hy+6.0,3.6,2.2,'rgba(232,120,100,0.42)');
  [[-8.2,hy+4.8],[-5.6,hy+6.0],[-7.4,hy+7.0],[8.2,hy+4.8],[5.6,hy+6.0],[7.4,hy+7.0]].forEach(p=>circ(p[0],p[1],0.62,'rgba(140,80,40,0.5)'));
  // joyful grin; bigger open smile when jumping or cheering
  if(air||pose==='cheer'||pose==='cape'){ell(0,hy+8.4,5.6,3.9,'#8d3b3b');X.fillStyle='#fff';rrect(-4.0,hy+5.8,8.0,2.3,1);X.fill()}
  else{X.fillStyle='#8d3b3b';X.beginPath();X.moveTo(-6.0,hy+6.2);X.quadraticCurveTo(0,hy+12.2,6.0,hy+6.2);X.quadraticCurveTo(0,hy+8.6,-6.0,hy+6.2);X.fill();X.fillStyle='#fff';rrect(-3.8,hy+6.4,7.6,1.9,0.8);X.fill()}
  // hats / hoods (theme costumes sit on the locked face + hair)
  if(A.dino){X.fillStyle='#66bb6a';X.beginPath();X.arc(0,hy-4,15,Math.PI,TAU);X.fill();poly([-8,hy-16,-12,hy-28,-2,hy-18],'#66bb6a');poly([8,hy-16,12,hy-28,2,hy-18],'#66bb6a');circ(-12,hy-28,2.4,'#ef5350');circ(12,hy-28,2.4,'#ef5350');ell(-6,hy-8,3,2,'#81c784');ell(6,hy-8,3,2,'#81c784')}
  else if(A.explorer){X.fillStyle='#c9a227';rrect(-15,hy-16,30,7,2);X.fill();ell(0,hy-18,8,4,'#e0c056');X.fillStyle='#8d6e63';X.fillRect(-16,hy-11,32,3)}
  else if(A.santa){X.fillStyle='#e53935';poly([-13,hy-10,0,hy-28,13,hy-10],'#e53935');circ(0,hy-28,3.2,'#fff');X.fillStyle='#fff';X.fillRect(-13,hy-12,26,4)}
  else if(A.party||A.witch){if(A.witch){poly([-12,hy-8,0,hy-30,12,hy-8],'#37474f');circ(0,hy-30,2.4,'#ffd54f')}else{poly([-10,hy-8,0,hy-26,10,hy-8],'#ffd54f');circ(0,hy-26,2.2,'#43a047')}}
  X.restore()}

// ===== worlds + maze generation =====
const N=1,E=2,S=4,Wd=8,DIRS=[[N,0,-1],[E,1,0],[S,0,1],[Wd,-1,0]],OPP={1:4,2:8,4:1,8:2};
const DV={1:[0,-1],2:[1,0],4:[0,1],8:[-1,0]};
const WORLDS=[
 {id:'jungle',name:'Dino Jungle',mus:'jungle',v:'n_w1',sky:['#7ed957','#2e8b3d'],floor:'#c9e59a',floor2:'#b9db86',wall:'#2f8f3a',wallTop:'#4fbf4c',acc:'#ffd54f',enemy:'dino',boss:'T-Rex Tiny Arms',gem:['#ff5252','#ffd740','#40c4ff'],icon:'🦖'},
 {id:'pirate',name:'Pirate Cove',mus:'pirate',v:'n_w2',sky:['#5ec8f2','#1f7fb8'],floor:'#f3dca2',floor2:'#ead08c',wall:'#8a5a2b',wallTop:'#b07a3f',acc:'#ffca28',enemy:'crab',boss:'Captain Pinchy',gem:['#ffd700','#ff7043','#ab47bc'],icon:'🏴‍☠️'},
 {id:'space',name:'Space Station',mus:'space',v:'n_w3',sky:['#3a3f9e','#11143d'],floor:'#2b3466',floor2:'#323c75',wall:'#7f8fb5',wallTop:'#b7c4e6',acc:'#00e5ff',enemy:'alien',boss:'Big Blob Bob',gem:['#e040fb','#69f0ae','#ffff00'],icon:'🚀'},
 {id:'robot',name:'Robot Factory',mus:'robot',v:'n_w4',sky:['#ffb74d','#8d4b12'],floor:'#9aa3ab',floor2:'#8c959e',wall:'#455a64',wallTop:'#ffb300',acc:'#ff7043',enemy:'bot',boss:'Mega Bolt',gem:['#ffd700','#18ffff','#ff4081'],icon:'🤖'}];
const LPW=5; // levels per world (level 5 = giant boss maze)
function levelSpec(w,l){const g=w*LPW+l,boss=l===LPW-1;
  const C=[7,8,9,10,12][l]+w*1+(boss?1:0),Rw=Math.max(5,Math.round(C*0.68));
  return {w,l,g,boss,C,R:Rw,keys:boss?3:(l>=2?2:1),gems:6+l*2+w*2,enemies:Math.min(1+Math.floor(l*0.75)+w,6),espd:1.35+w*0.18+l*0.05,
    chest:(l===1||l===3),powers:boss?3:(l===0?1:2),secret:l>=1,braid:0.12+w*0.04+l*0.02,seed:1000+g*7919}}
function genMaze(sp){seed=sp.seed;const C=sp.C,Rr=sp.R,cells=[];for(let y=0;y<Rr;y++){cells.push(new Array(C).fill(0))}
  // secret pocket: an excluded cell away from the start, joined later by a cracked wall
  let sec=null;if(sp.secret){for(let t=0;t<50&&!sec;t++){const x=1+sri(C-2),y=1+sri(Rr-2);if(x+y>4)sec={x,y}}}
  const vis=cells.map(r=>r.map(()=>false));if(sec)vis[sec.y][sec.x]=true;
  const st=[[0,0]];vis[0][0]=true;
  while(st.length){const [x,y]=st[st.length-1];const opts=DIRS.filter(([d,dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>=0&&ny>=0&&nx<C&&ny<Rr&&!vis[ny][nx]});
    if(!opts.length){st.pop();continue}const [d,dx,dy]=opts[sri(opts.length)];cells[y][x]|=d;cells[y+dy][x+dx]|=OPP[d];vis[y+dy][x+dx]=true;st.push([x+dx,y+dy])}
  // braid: knock out some dead ends so there are loops (more ways around the silly monsters)
  for(let y=0;y<Rr;y++)for(let x=0;x<C;x++){if(sec&&x===sec.x&&y===sec.y)continue;const m=cells[y][x];if([1,2,4,8].indexOf(m)<0)continue;if(srand()>sp.braid*2.2)continue;
    const opts=DIRS.filter(([d,dx,dy])=>{const nx=x+dx,ny=y+dy;return !(m&d)&&nx>=0&&ny>=0&&nx<C&&ny<Rr&&!(sec&&nx===sec.x&&ny===sec.y)});
    if(opts.length){const [d,dx,dy]=opts[sri(opts.length)];cells[y][x]|=d;cells[y+dy][x+dx]|=OPP[d]}}
  let crack=null;if(sec){const opts=DIRS.filter(([d,dx,dy])=>{const nx=sec.x+dx,ny=sec.y+dy;return nx>=0&&ny>=0&&nx<C&&ny<Rr});const [d,dx,dy]=opts[sri(opts.length)];
    crack={x:sec.x+dx,y:sec.y+dy,d:OPP[d],sx:sec.x,sy:sec.y,hits:0,open:false}}
  return {C,R:Rr,cells,sec,crack}}
function open(M,x,y,d){return !!(M.cells[y]&&M.cells[y][x]&d)}
function bfs(M,sx,sy){const D=M.cells.map(r=>r.map(()=>-1)),P=M.cells.map(r=>r.map(()=>null));D[sy][sx]=0;const q=[[sx,sy]];
  while(q.length){const [x,y]=q.shift();for(const [d,dx,dy] of DIRS){if(!open(M,x,y,d))continue;const nx=x+dx,ny=y+dy;if(D[ny][nx]>=0)continue;D[ny][nx]=D[y][x]+1;P[ny][nx]=[x,y];q.push([nx,ny])}}return {D,P}}
function pathTo(M,sx,sy,tx,ty){const {D,P}=bfs(M,sx,sy);if(!D[ty]||D[ty][tx]<0)return null;const p=[];let c=[tx,ty];while(c&&!(c[0]===sx&&c[1]===sy)){p.unshift(c);c=P[c[1]][c[0]]}return p}
function degree(M,x,y){let n=0;for(const [d] of DIRS)if(open(M,x,y,d))n++;return n}
function populate(M,sp){seed=sp.seed+17;const {D}=bfs(M,0,0),all=[];
  for(let y=0;y<M.R;y++)for(let x=0;x<M.C;x++)if(D[y][x]>=0)all.push({x,y,d:D[y][x],dead:degree(M,x,y)===1});
  const used={};const k=(x,y)=>x+','+y;used[k(0,0)]=1;
  // exit: farthest cell
  all.sort((a,b)=>b.d-a.d);const ex=all[0];used[k(ex.x,ex.y)]=1;
  const far=(c,list,min)=>list.every(o=>Math.abs(o.x-c.x)+Math.abs(o.y-c.y)>=min);
  const keys=[];const deads=all.filter(c=>c.dead&&!used[k(c.x,c.y)]&&c.d>3).sort((a,b)=>b.d-a.d);
  for(const c of deads.concat(all.filter(c=>!used[k(c.x,c.y)]&&c.d>2))){if(keys.length>=sp.keys)break;if(used[k(c.x,c.y)])continue;if(!far(c,keys.concat([ex]),Math.max(3,Math.floor(M.C/3))))continue;keys.push({x:c.x,y:c.y,got:false});used[k(c.x,c.y)]=1}
  while(keys.length<sp.keys){const c=all[1+sri(all.length-1)];if(!used[k(c.x,c.y)]){keys.push({x:c.x,y:c.y,got:false});used[k(c.x,c.y)]=1}}
  let chest=null;if(sp.chest){let cs=all.filter(c=>c.dead&&!used[k(c.x,c.y)]&&c.d>2);if(!cs.length)cs=all.filter(c=>!used[k(c.x,c.y)]&&c.d>3);const c=cs.length?cs[sri(cs.length)]:null;if(c){chest={x:c.x,y:c.y,done:false,skip:false};used[k(c.x,c.y)]=1}}
  const PW=['speed','shield','freeze','sniff','magnet'],pw=[];const pool=PW.slice(0,Math.min(5,2+sp.w+ (sp.l>2?1:0)));
  for(let i=0;i<sp.powers;i++){for(let t=0;t<40;t++){const c=all[sri(all.length)];if(used[k(c.x,c.y)]||c.d<3)continue;pw.push({x:c.x,y:c.y,t:pool[(sp.g+i*3)%pool.length],got:false});used[k(c.x,c.y)]=1;break}}
  const gems=[];for(let t=0;t<400&&gems.length<sp.gems;t++){const c=all[sri(all.length)];if(used[k(c.x,c.y)])continue;gems.push({x:c.x,y:c.y,got:false,c:WORLDS[sp.w].gem[gems.length%3]});used[k(c.x,c.y)]=1}
  const en=[];for(let t=0;t<400&&en.length<sp.enemies;t++){const c=all[sri(all.length)];if(c.d<5||en.some(e=>Math.abs(e.x-c.x)+Math.abs(e.y-c.y)<(t<300?3:1)))continue;en.push(mkEnemy(c.x,c.y,sp,false))}
  if(sp.boss){const c=all.find(c=>c.d>=Math.floor(ex.d*0.55)&&!en.some(e=>e.x===c.x&&e.y===c.y))||all[2];en.push(mkEnemy(c.x,c.y,sp,true))}
  // par time: walk start -> nearest keys -> exit
  let cx=0,cy=0,len=0;const left=keys.slice();while(left.length){let bi=0,bp=null;left.forEach((kk,i)=>{const p=pathTo(M,cx,cy,kk.x,kk.y);if(p&&(!bp||p.length<bp.length)){bp=p;bi=i}});len+=bp?bp.length:5;cx=left[bi].x;cy=left[bi].y;left.splice(bi,1)}
  const pe=pathTo(M,cx,cy,ex.x,ex.y);len+=pe?pe.length:5;const par=Math.ceil(len/3.4*1.7+6+sp.gems*0.6);
  return {exit:{x:ex.x,y:ex.y},keys,chest,pw,gems,en,par}}
function mkEnemy(x,y,sp,boss){return {x,y,fx:x,fy:y,tx:x,ty:y,d:0,boss,spd:boss?sp.espd*0.75:sp.espd*(0.85+srand()*0.3),t:srand()*10,face:1,poof:0,kind:WORLDS[sp.w].enemy}}

// ===== art: enemies, items, maze layer =====
function eyes(x,y,r,lookx,looky,c){ell(x,y,r,r*1.1,'#fff');X.lineWidth=Math.max(1,r*0.15);X.strokeStyle='rgba(0,0,0,0.35)';X.stroke();circ(x+lookx*r*0.35,y+looky*r*0.35,r*0.5,c||'#222');circ(x+lookx*r*0.35-r*0.18,y+looky*r*0.35-r*0.2,r*0.16,'#fff')}
// all enemies are drawn ~ 60 units tall, feet at (0,0)
function drawEnemy(e,t,s,frozen,lx,ly){X.save();X.scale(s*(e.face||1),s);const bob=Math.abs(Math.sin(t*7))*(frozen?0:4);const k=e.kind;
 ell(0,1,22,5,'rgba(0,0,0,0.2)');
 if(k==='dino'){X.translate(0,-bob);const g=frozen?'#9fd8ff':'#7cc94a',gd=frozen?'#6fb0e0':'#4f9a2c';
  X.beginPath();X.moveTo(-14,-18);X.quadraticCurveTo(-36,-16,-40,-6+Math.sin(t*8)*3);X.quadraticCurveTo(-26,-8,-12,-8);X.fillStyle=g;X.fill(); // tail
  ell(0,-20,17,16,g);ell(2,-15,10,10,'#e8f5c8');
  for(let i=0;i<4;i++)poly([-12+i*6,-34+Math.abs(i-1.5)*2,-8+i*6,-42+Math.abs(i-1.5)*2,-4+i*6,-34+Math.abs(i-1.5)*2],'#ff9800');
  X.fillStyle=gd;X.fillRect(-10,-6,7,8);X.fillRect(3,-6,7,8);
  ell(10,-46,18,14,g);ell(20,-40,12,7,g); // big head + snout
  X.beginPath();X.moveTo(14,-38);X.quadraticCurveTo(22,-33,30,-38);strokeC('#2e5d18',2);poly([17,-37,19,-33,21,-37],'#fff');poly([23,-37,25,-33,27,-37],'#fff');
  eyes(4,-52,6,lx,ly);eyes(16,-53,6.5,lx,ly);
  X.beginPath();X.moveTo(12,-28);X.lineTo(18,-24+Math.sin(t*12)*2);strokeC(g,4);X.beginPath();X.moveTo(6,-28);X.lineTo(11,-23-Math.sin(t*12)*2);strokeC(g,4); // tiny arms
 }else if(k==='crab'){const g=frozen?'#9fd8ff':'#ff5a4e',gd=frozen?'#6fb0e0':'#d63b30',sn=Math.sin(t*10);
  for(let i=0;i<3;i++){X.beginPath();X.moveTo(-10,-12+i*3);X.lineTo(-24,-4+i*4+sn*2);strokeC(gd,3);X.beginPath();X.moveTo(10,-12+i*3);X.lineTo(24,-4+i*4-sn*2);strokeC(gd,3)}
  X.translate(0,-bob*0.5);ell(0,-16,22,13,g);ell(0,-20,15,6,shade(frozen?'#9fd8ff':'#ff5a4e',0.25));
  X.beginPath();X.moveTo(-6,-26);X.lineTo(-8,-40);strokeC(gd,3);X.beginPath();X.moveTo(6,-26);X.lineTo(8,-40);strokeC(gd,3);eyes(-8,-43,5.5,lx,ly);eyes(8,-43,5.5,lx,ly);
  for(const sd of [-1,1]){X.save();X.translate(sd*24,-26);X.rotate(sd*(0.3+Math.abs(sn)*0.3));ell(0,-6,9,7,g);poly([0,-6,sd*12,-16+Math.abs(sn)*6,sd*4,-4],gd);X.restore()}
  X.beginPath();X.arc(0,-14,6,0.2,Math.PI-0.2);strokeC('#7a1d16',2);
 }else if(k==='alien'){const g=frozen?'#9fd8ff':'#b388ff',gd=frozen?'#6fb0e0':'#7c4dff';X.translate(0,-8-Math.sin(t*3)*5);
  X.globalAlpha=0.9;X.beginPath();X.moveTo(-20,-10);X.quadraticCurveTo(-22,-46,0,-48);X.quadraticCurveTo(22,-46,20,-10);
  for(let i=0;i<5;i++){const xx=20-i*10;X.quadraticCurveTo(xx-2.5,-2+Math.sin(t*8+i)*3,xx-5,-10);X.quadraticCurveTo(xx-7.5,-2-Math.sin(t*8+i)*3,xx-10,-10)}X.fillStyle=g;X.fill();X.globalAlpha=1;
  ell(-6,-38,6,4,'rgba(255,255,255,0.35)');X.beginPath();X.moveTo(0,-48);X.lineTo(Math.sin(t*4)*5,-60);strokeC(gd,2.5);circ(Math.sin(t*4)*5,-61,4,frozen?'#fff':'#ffeb3b');
  eyes(0,-30,10,lx,ly,'#1a237e');X.beginPath();X.arc(0,-17,5,0.1,Math.PI-0.1);strokeC('#4a148c',2);
 }else{ // wind-up robot
  const g=frozen?'#9fd8ff':'#90a4ae',gd=frozen?'#6fb0e0':'#607d8b';X.translate(Math.sin(t*16)*1.2,-bob*0.4);
  X.fillStyle=gd;X.fillRect(-12,-8,8,8);X.fillRect(4,-8,8,8);X.fillStyle=g;rrect(-17,-34,34,28,5);X.fill();X.fillStyle='#37474f';rrect(-10,-27,20,10,3);X.fill();
  for(let i=0;i<3;i++)circ(-6+i*6,-22,2,['#ff5252','#ffeb3b','#69f0ae'][(i+((t*4)|0))%3]);
  X.save();X.translate(-17,-20);X.rotate(Math.sin(t*10)*0.6);X.fillStyle='#ffb300';X.fillRect(-10,-2,10,4);ell(-12,0,4,7,'#ffb300');X.restore(); // wind-up key
  X.fillStyle=g;rrect(-14,-58,28,24,6);X.fill();X.fillStyle=gd;X.fillRect(-14,-40,28,3);eyes(-6,-49,6,lx,ly);eyes(6,-49,6,lx,ly);
  X.beginPath();X.moveTo(0,-58);X.lineTo(0,-66);strokeC('#455a64',2.5);circ(0,-68,4,(t*3|0)%2?'#ff5252':'#ff8a80');
  X.save();X.translate(17,-26);X.rotate(Math.sin(t*9)*0.5);X.fillStyle=gd;X.fillRect(0,-2,10,4);X.beginPath();X.arc(12,0,4,-1,1);strokeC(gd,3);X.restore();
 }
 if(e.boss){X.save();X.translate(k==='alien'?0:k==='crab'?0:8,k==='alien'?-64:k==='crab'?-50:-60);
  if(k==='crab'){poly([-14,0,14,0,10,-12,0,-16,-10,-12],'#212121');X.fillStyle='#fff';X.font='bold 10px sans-serif';X.textAlign='center';X.fillText('☠',0,-4)}else crown(0,0,0.9);X.restore()}
 if(frozen){X.globalAlpha=0.35;ell(0,-26,26,32,'#e1f5fe');X.globalAlpha=1;star5(-14,-44,4,'#fff');star5(16,-20,3,'#fff')}
 X.restore()}
function drawKey(x,y,s,t){X.save();X.translate(x,y+Math.sin(t*3)*3*s);X.scale(s,s);X.rotate(Math.sin(t*2)*0.15);
 circ(0,0,24,'rgba(255,230,120,0.28)');X.lineWidth=6;X.strokeStyle='#e6a800';X.beginPath();X.arc(-8,0,8,0,TAU);X.stroke();X.strokeStyle='#ffd54f';X.lineWidth=4;X.stroke();
 X.fillStyle='#ffca28';X.fillRect(0,-3,20,6);X.fillRect(12,3,4,7);X.fillRect(17,3,3,5);circ(-11,-3,2,'#fff8e1');X.restore()}
function drawGem(x,y,s,t,c){X.save();X.translate(x,y+Math.sin(t*3+x)*2*s);X.scale(s,s);
 poly([-11,-4,-6,-11,6,-11,11,-4,0,11],c);poly([-11,-4,11,-4,0,11],shade(c,-0.25));poly([-6,-11,-2,-4,-11,-4],shade(c,0.45));poly([-2,-4,6,-11,2,-4],shade(c,0.3));
 if(((t*2+x*0.37)%3)<0.35)star5(6,-9,5,'#fff');X.restore()}
function drawChest(x,y,s,t,openA){X.save();X.translate(x,y);X.scale(s,s);ell(0,14,22,5,'rgba(0,0,0,0.2)');
 X.fillStyle='#8d5524';rrect(-20,-6,40,20,4);X.fill();X.fillStyle='#ffca28';X.fillRect(-20,-1,40,4);X.fillRect(-3,-6,6,20);
 X.save();X.translate(0,-6);X.rotate(-openA*0.9);X.fillStyle='#a1662f';rrect(-20,-12,40,13,6);X.fill();X.fillStyle='#ffca28';X.fillRect(-3,-12,6,13);X.restore();
 if(openA<0.1){X.fillStyle='#5d4037';rrect(-5,0,10,9,2);X.fill();txt('?',0,4,9,'#ffeb3b',{wt:'900 '})}
 const gl=0.5+Math.sin(t*4)*0.5;circ(-14,-18,2+gl*2,'rgba(255,255,200,'+(0.5*gl)+')');star5(16,-16,3+gl*2,'#fff59d');X.restore()}
function drawPower(x,y,s,t,k){X.save();X.translate(x,y+Math.sin(t*4)*3*s);X.scale(s,s);const col={speed:'#ff7043',shield:'#29b6f6',freeze:'#80deea',sniff:'#ffb74d',magnet:'#ef5350'}[k];
 circ(0,0,17+Math.sin(t*6)*1.5,'rgba(255,255,255,0.5)');circ(0,0,15,col);circ(-4,-5,4,'rgba(255,255,255,0.5)');
 if(k==='speed'){poly([-8,4,4,4,8,-2,-2,-2,0,-8,-8,-8],'#fff');X.fillStyle='#fff';X.fillRect(-12,-2,4,2);X.fillRect(-13,3,4,2)}
 else if(k==='shield'){X.beginPath();X.moveTo(0,-9);X.lineTo(8,-6);X.quadraticCurveTo(8,6,0,10);X.quadraticCurveTo(-8,6,-8,-6);X.closePath();X.fillStyle='#fff';X.fill()}
 else if(k==='freeze'){X.strokeStyle='#fff';X.lineWidth=2.4;for(let i=0;i<3;i++){X.save();X.rotate(i*Math.PI/3);X.beginPath();X.moveTo(0,-9);X.lineTo(0,9);X.moveTo(-3,-6);X.lineTo(0,-3);X.lineTo(3,-6);X.stroke();X.restore()}}
 else if(k==='sniff'){ell(0,3,5,4,'#fff');circ(-5,-3,2.4,'#fff');circ(-1.5,-6,2.4,'#fff');circ(2.5,-6,2.4,'#fff');circ(6,-3,2.4,'#fff')}
 else{X.beginPath();X.arc(0,0,7,Math.PI,0,false);X.lineWidth=5;X.strokeStyle='#fff';X.stroke();X.fillStyle='#fff';X.fillRect(-9.5,0,5,5);X.fillRect(4.5,0,5,5)}
 X.restore()}
function drawTrophy(x,y,s,t){X.save();X.translate(x,y+Math.sin(t*3)*2*s);X.scale(s,s);circ(0,-4,22,'rgba(255,240,150,0.35)');
 X.fillStyle='#ffc107';X.beginPath();X.moveTo(-12,-16);X.lineTo(12,-16);X.quadraticCurveTo(12,2,0,4);X.quadraticCurveTo(-12,2,-12,-16);X.fill();
 X.beginPath();X.arc(-12,-10,5,Math.PI*0.5,Math.PI*1.5);strokeC('#ffc107',3);X.beginPath();X.arc(12,-10,5,-Math.PI*0.5,Math.PI*0.5);strokeC('#ffc107',3);
 X.fillStyle='#ffb300';X.fillRect(-3,4,6,6);X.fillRect(-9,10,18,5);star5(0,-8,5,'#fff59d');X.restore()}
function drawDoor(x,y,F,openA,t,w,locks,keysTotal){X.save();X.translate(x,y);const s=F/60;X.scale(s,s);
 X.fillStyle='rgba(0,0,0,0.18)';rrect(-22,-24,44,48,22);X.fill();
 X.fillStyle=w.wall;X.beginPath();X.moveTo(-22,24);X.lineTo(-22,-6);X.arc(0,-6,22,Math.PI,0);X.lineTo(22,24);X.closePath();X.fill();
 X.fillStyle='#2b1600';X.beginPath();X.moveTo(-16,24);X.lineTo(-16,-6);X.arc(0,-6,16,Math.PI,0);X.lineTo(16,24);X.closePath();X.fill();
 if(openA>0){const g=X.createRadialGradient(0,4,2,0,4,26);g.addColorStop(0,'rgba(255,250,200,'+openA+')');g.addColorStop(1,'rgba(255,200,80,0)');X.fillStyle=g;X.fillRect(-26,-26,52,52)}
 X.save();X.beginPath();X.moveTo(-16,24);X.lineTo(-16,-6);X.arc(0,-6,16,Math.PI,0);X.lineTo(16,24);X.closePath();X.clip();
 X.fillStyle='#a0612a';X.fillRect(-16-openA*30,-24,16,48);X.fillRect(0+openA*30,-24,16,48);X.fillStyle='#7a4519';for(let i=-12;i<16;i+=8){X.fillRect(i-openA*30*(i<0?1:-1),-22,1.5,46)}X.restore();
 if(openA<0.05){for(let i=0;i<keysTotal;i++){const lx=(i-(keysTotal-1)/2)*11,ly=4;X.fillStyle=i<locks?'#ffca28':'#9e9e9e';rrect(lx-4.5,ly-2,9,8,2);X.fill();X.beginPath();X.arc(lx,ly-2,3.2,Math.PI,0);strokeC(i<locks?'#ffca28':'#9e9e9e',1.8)}}
 else{star5(0,-6,6+Math.sin(t*6)*2,'rgba(255,255,255,0.9)')}
 X.restore()}
// ---------- maze background layer (cached per level) ----------
function mazeGeom(M,F){const Wt=Math.round(F*0.42);return {F,Wt,W:M.C*(F+Wt)+Wt,H:M.R*(F+Wt)+Wt,cx:x=>Wt+x*(F+Wt)+F/2,cy:y=>Wt+y*(F+Wt)+F/2}}
function renderMazeLayer(M,G,w){const c=document.createElement('canvas');c.width=Math.ceil(G.W*DPR);c.height=Math.ceil(G.H*DPR);const keep=X;X=c.getContext('2d');X.scale(DPR,DPR);
 seed=M.C*131+M.R;const {F,Wt}=G,st=F+Wt;
 // floor
 X.fillStyle=w.floor;X.fillRect(0,0,G.W,G.H);
 for(let y=0;y<M.R;y++)for(let x=0;x<M.C;x++){const px=Wt+x*st,py=Wt+y*st;if((x+y)%2){X.fillStyle=w.floor2;X.fillRect(px-Wt/2,py-Wt/2,st,st)}}
 for(let i=0;i<M.C*M.R*1.6;i++){const px=srand()*G.W,py=srand()*G.H,r=2+srand()*4;
  if(w.id==='jungle'){if(srand()<0.5){circ(px,py,r*0.6,['#ff8a80','#fff59d','#e1bee7'][sri(3)])}else{X.beginPath();X.moveTo(px,py);X.lineTo(px-2,py-r*1.4);X.moveTo(px,py);X.lineTo(px+2,py-r*1.4);strokeC('#7cb342',1.4)}}
  else if(w.id==='pirate'){if(srand()<0.3){X.beginPath();X.arc(px,py,r,Math.PI,0);X.fillStyle='#ffccbc';X.fill()}else circ(px,py,1.2,'#d7b56d')}
  else if(w.id==='space'){circ(px,py,srand()<0.2?1.6:0.8,'rgba(255,255,255,'+(0.3+srand()*0.5)+')')}
  else{if(srand()<0.25){circ(px,py,r*0.6,'#78858f');circ(px,py,r*0.25,'#9aa3ab')}else{X.fillStyle='rgba(0,0,0,0.06)';X.fillRect(px,py,r*3,1.5)}}}
 if(w.id==='robot'){X.strokeStyle='rgba(0,0,0,0.07)';X.lineWidth=1;for(let x=0;x<G.W;x+=st/2){X.beginPath();X.moveTo(x,0);X.lineTo(x,G.H);X.stroke()}}
 if(w.id==='space'){X.strokeStyle='rgba(120,160,255,0.08)';X.lineWidth=1;for(let y=0;y<G.H;y+=st/2){X.beginPath();X.moveTo(0,y);X.lineTo(G.W,y);X.stroke()}}
 // walls: collect segments
 const segs=[];
 for(let y=0;y<M.R;y++)for(let x=0;x<M.C;x++){const px=Wt+x*st,py=Wt+y*st;
  if(y===0&&!open(M,x,y,N))segs.push([px-Wt,py-Wt,st+Wt,Wt]);
  if(x===0&&!open(M,x,y,Wd))segs.push([px-Wt,py-Wt,Wt,st+Wt]);
  if(!open(M,x,y,E)&&!(M.crack&&!M.crack.open&&isCrack(M,x,y,E)))segs.push([px+F,py-Wt,Wt,st+Wt]);
  if(!open(M,x,y,S)&&!(M.crack&&!M.crack.open&&isCrack(M,x,y,S)))segs.push([px-Wt,py+F,st+Wt,Wt])}
 // posts so corners always look solid
 for(let y=0;y<=M.R;y++)for(let x=0;x<=M.C;x++)segs.push([x*st,y*st,Wt,Wt]);
 const lift=Math.max(3,Wt*0.35);
 segs.forEach(s=>{X.fillStyle='rgba(0,0,0,0.18)';rrect(s[0]+2,s[1]+lift+1,s[2],s[3],Wt*0.3);X.fill()});
 segs.forEach(s=>{X.fillStyle=w.wall;rrect(s[0],s[1]+lift*0.6,s[2],s[3],Wt*0.3);X.fill()});
 segs.forEach(s=>{X.fillStyle=w.wallTop;rrect(s[0],s[1],s[2],s[3],Wt*0.3);X.fill()});
 segs.forEach(s=>{const [x,y,ww,hh]=s;
  if(w.id==='jungle'){for(let i=0;i<(ww+hh)/7;i++){circ(x+srand()*ww,y+srand()*hh,Wt*0.22+srand()*Wt*0.12,srand()<0.5?'#5fd35a':'#3fa83d')}if(srand()<0.06)circ(x+ww/2,y+hh/2,Wt*0.18,'#ff80ab')}
  else if(w.id==='pirate'){X.strokeStyle='rgba(60,30,5,0.35)';X.lineWidth=1.2;if(ww>hh){for(let yy=y+Wt*0.33;yy<y+hh;yy+=Wt*0.33){X.beginPath();X.moveTo(x+2,yy);X.lineTo(x+ww-2,yy);X.stroke()}}else{for(let xx=x+Wt*0.33;xx<x+ww;xx+=Wt*0.33){X.beginPath();X.moveTo(xx,y+2);X.lineTo(xx,y+hh-2);X.stroke()}}
   if(ww>Wt*1.5||hh>Wt*1.5){circ(x+Wt*0.25,y+Wt*0.25,1.4,'#3e2723');circ(x+ww-Wt*0.25,y+hh-Wt*0.25,1.4,'#3e2723')}}
  else if(w.id==='space'){X.fillStyle='rgba(255,255,255,0.35)';rrect(x+2,y+2,ww-4,Math.min(hh,ww)*0.18,2);X.fill();if(ww>Wt*1.5){X.fillStyle='#00e5ff';X.fillRect(x+ww*0.25,y+hh*0.55,ww*0.5,Math.max(1.5,hh*0.12))}if(hh>Wt*1.5){X.fillStyle='#00e5ff';X.fillRect(x+ww*0.45,y+hh*0.25,Math.max(1.5,ww*0.12),hh*0.5)}}
  else{if(ww>Wt*1.5||hh>Wt*1.5){X.save();rrect(x,y,ww,hh,Wt*0.3);X.clip();X.fillStyle='#263238';for(let i=-hh;i<ww+hh;i+=Wt*0.7){X.beginPath();X.moveTo(x+i,y);X.lineTo(x+i+Wt*0.35,y);X.lineTo(x+i+Wt*0.35-hh,y+hh);X.lineTo(x+i-hh,y+hh);X.closePath();X.fill()}X.restore()}else{circ(x+ww/2,y+hh/2,Wt*0.18,'#78909c')}}});
 // cracked wall look
 if(M.crack&&!M.crack.open){const r=crackRect(M,G);X.fillStyle=shade(w.wall,0.12);rrect(r[0],r[1]+lift*0.6,r[2],r[3],Wt*0.3);X.fill();X.fillStyle=shade(w.wallTop,-0.08);rrect(r[0],r[1],r[2],r[3],Wt*0.3);X.fill();
  X.beginPath();const cx=r[0]+r[2]/2,cy=r[1]+r[3]/2;X.moveTo(cx-r[2]*0.3,cy-r[3]*0.35);X.lineTo(cx,cy);X.lineTo(cx-r[2]*0.1,cy+r[3]*0.35);X.moveTo(cx,cy);X.lineTo(cx+r[2]*0.32,cy-r[3]*0.1);strokeC('rgba(40,20,0,0.55)',1.6)}
 X=keep;return c}
function isCrack(M,x,y,d){const k=M.crack;if(!k)return false;return (k.x===x&&k.y===y&&k.d===d)||(k.sx===x&&k.sy===y&&OPP[k.d]===d)}
function crackRect(M,G){const k=M.crack,st=G.F+G.Wt,Wt=G.Wt,F=G.F;const x=Math.min(k.x,k.sx),y=Math.min(k.y,k.sy);const px=Wt+x*st,py=Wt+y*st;
 return (k.x!==k.sx)?[px+F,py-Wt*0.0,Wt,F]:[px,py+F,F,Wt]}

// ===== gameplay =====
let L=null; // current level state
const HUD=78,COL=250;
function startLevel(w,l){const sp=levelSpec(w,l),M=genMaze(sp),P=populate(M,sp);
 L={sp,M,P,w:WORLDS[w],t:0,time:0,done:false,ax:0,ay:0,fx:0,fy:0,tx:0,ty:0,moving:false,dir:0,face:1,auto:false,queued:0,qT:0,path:null,
  keys:0,gems:0,bonus:0,stun:0,inv:0,pw:{speed:0,shield:0,freeze:0,sniff:0,magnet:0},sniffCD:0,sniffPath:null,trail:[],dood:{x:0,y:0,face:1,walk:false},
  parts:[],floats:[],shake:0,doorA:0,cam:{x:0,y:0,init:false},secretFound:false,chestOpen:0,lastCell:'',combo:0,comboT:0,idle:0,hurrySaid:false,stepT:0};
 layoutLevel();music(L.w.mus);
 setTimeout(()=>{if(!L)return;if(sp.boss)say('n_bossmaze',true);else if(l===0)say(L.w.v,true);else say(R()<0.5?'a_go':'a_go2',true)},350);
 if(l===0&&w===0)setTimeout(()=>{if(L&&L.t<4)say('n_findkey')},2200);
 scene='play'}
function layoutLevel(){if(!L)return;const aw=SW-COL-24,ah=SH-HUD-16;const M=L.M;
 let F=Math.min(aw/(M.C*1.42+0.42),ah/(M.R*1.42+0.42));F=Math.floor(Math.min(F,96));L.scroll=false;if(F<52){F=56;L.scroll=true}
 L.G=mazeGeom(M,F);L.layer=renderMazeLayer(M,L.G,L.w);L.view={x:12,y:HUD+8,w:aw,h:ah};
 L.ox=L.scroll?0:L.view.x+(aw-L.G.W)/2;L.oy=L.scroll?0:L.view.y+(ah-L.G.H)/2}
function relayer(){if(L&&L.G)L.layer=renderMazeLayer(L.M,L.G,L.w)}
function cellPx(x,y){return [L.G.cx(0)+x*(L.G.F+L.G.Wt),L.G.cy(0)+y*(L.G.F+L.G.Wt)]}
function canGo(x,y,d){return open(L.M,x,y,d)}
function openDirs(x,y){return [N,E,S,Wd].filter(d=>canGo(x,y,d))}
function input(d,mode){if(!L||L.done)return;if(mode==='tap'){L.path=null;L.queued=d;L.qT=1.6;L.auto=true}else if(mode==='hold'){L.hold=d;L.path=null}else if(mode==='release'){if(L.hold===d)L.hold=0}}
function tapCell(x,y){if(!L)return;const p=pathTo(L.M,L.moving?L.tx:L.ax,L.moving?L.ty:L.ay,x,y);if(p&&p.length){L.path=p;L.queued=0;L.auto=false;addFloat('👆',x,y,'#fff')}else if(L.M.crack&&!L.M.crack.open&&x===L.M.crack.sx&&y===L.M.crack.sy){addFloat('🤔',x,y,'#fff')}}
function decide(){const x=L.ax,y=L.ay;let d=0;
 if(L.path&&L.path.length){const [nx,ny]=L.path.shift();d=nx>x?E:nx<x?Wd:ny>y?S:N;if(!canGo(x,y,d)){L.path=null;d=0}}
 if(!d&&L.hold){if(canGo(x,y,L.hold))d=L.hold;else{tryCrack(x,y,L.hold);if(L.dir&&canGo(x,y,L.dir)&&L.moving0)d=L.dir}}
 if(!d&&L.queued){if(canGo(x,y,L.queued)){d=L.queued;L.queued=0;L.auto=true}else if(!L.moving0){tryCrack(x,y,L.queued);L.queued=0}}
 if(!d&&L.auto&&L.dir){const os=openDirs(x,y).filter(o=>o!==OPP[L.dir]);
  if(L.queued&&os.indexOf(L.dir)>=0)d=L.dir; // keep running until the queued turn opens
  else if(os.length===1)d=os[0]; // follow corridor round corners
  else if(os.length>=2){L.auto=false} else {L.auto=false;if(!os.length)tryCrack(x,y,L.dir)}}
 if(d){L.dir=d;L.tx=x+DV[d][0];L.ty=y+DV[d][1];L.moving=true;if(d===E)L.face=1;if(d===Wd)L.face=-1}else{L.moving=false}}
function tryCrack(x,y,d){const k=L.M.crack;if(!k||k.open||!isCrack(L.M,x,y,d))return;if(L.bumpT>0)return;L.bumpT=0.45;k.hits++;L.shake=6;sfx('thud');
 const [px,py]=crackCenter();burst(px,py,8,L.w.wall,120);
 if(k.hits>=2){k.open=true;L.M.cells[k.y][k.x]|=k.d;L.M.cells[k.sy][k.sx]|=OPP[k.d];relayer();burst(px,py,22,L.w.wallTop,220);sfx('sparkle');say('a_secret',true);L.secretFound=true;addFloat('SECRET!',k.sx,k.sy,'#fff59d')}
 else addFloat('CRACK!',x,y,'#fff')}
function crackCenter(){const r=crackRect(L.M,L.G);return [r[0]+r[2]/2,r[1]+r[3]/2]}
function spd(){return 3.6*(L.pw.speed>0?1.6:1)}
function update(dt){if(!L||scene!=='play')return;L.t+=dt;const P=L.P;
 if(!L.done&&!overlay)L.time+=dt;
 for(const k in L.pw)if(L.pw[k]>0)L.pw[k]=Math.max(0,L.pw[k]-dt);
 L.sniffCD=Math.max(0,L.sniffCD-dt);L.inv=Math.max(0,L.inv-dt);L.bumpT=Math.max(0,(L.bumpT||0)-dt);L.qT-=dt;if(L.qT<0)L.queued=L.queued&&L.auto?L.queued:0;
 L.comboT-=dt;if(L.comboT<0)L.combo=0;L.shake*=0.86;
 L.doorA=L.keys>=P.keys.length?Math.min(1,L.doorA+dt*1.5):0;
 // Alex
 if(L.stun>0){L.stun-=dt}else if(!L.done){
  if(!L.moving){L.moving0=false;decide()}
  if(L.moving){const [tx,ty]=[L.tx,L.ty],dx=tx-L.fx,dy=ty-L.fy,dist=Math.hypot(dx,dy),step=spd()*dt;
   if(step>=dist){L.fx=tx;L.fy=ty;L.ax=tx;L.ay=ty;arrive();L.moving0=true;L.moving=false;if(!L.done)decide();
    if(L.moving){const r=step-dist,ddx=L.tx-L.fx,ddy=L.ty-L.fy;L.fx+=Math.sign(ddx)*Math.min(r,Math.abs(ddx));L.fy+=Math.sign(ddy)*Math.min(r,Math.abs(ddy))}}
   else{L.fx+=dx/dist*step;L.fy+=dy/dist*step}
   L.stepT-=dt;if(L.stepT<0){L.stepT=0.22;STEP();if(R()<0.5)dust(L.fx,L.fy)}L.idle=0}else L.idle+=dt}
 // trail + Doodle
 const last=L.trail[L.trail.length-1];if(!last||Math.hypot(last[0]-L.fx,last[1]-L.fy)>0.04){L.trail.push([L.fx,L.fy]);if(L.trail.length>60)L.trail.shift()}
 let acc=0,dp=L.trail[0]||[L.fx,L.fy];for(let i=L.trail.length-1;i>0;i--){acc+=Math.hypot(L.trail[i][0]-L.trail[i-1][0],L.trail[i][1]-L.trail[i-1][1]);if(acc>=0.8){dp=L.trail[i-1];break}}
 const D=L.dood,ndx=dp[0]-D.x;D.walk=Math.hypot(dp[0]-D.x,dp[1]-D.y)>0.005;if(Math.abs(ndx)>0.01)D.face=ndx>0?1:-1;D.x=dp[0];D.y=dp[1];
 // magnet
 if(L.pw.magnet>0)P.gems.forEach(g=>{if(g.got)return;const dd=Math.hypot(g.x-L.fx,g.y-L.fy);if(dd<3.2){g.mx=(g.mx==null?g.x:g.mx);g.my=(g.my==null?g.y:g.my);g.mx=lerp(g.mx,L.fx,dt*6);g.my=lerp(g.my,L.fy,dt*6);if(Math.hypot(g.mx-L.fx,g.my-L.fy)<0.3)getGem(g)}});
 // enemies
 P.en.forEach(e=>{e.t+=dt;if(e.poof>0){e.poof-=dt;if(e.poof<=0){respawnEnemy(e)}return}
  if(L.pw.freeze>0)return;
  const dx=e.tx-e.fx,dy=e.ty-e.fy,dist=Math.hypot(dx,dy),st=e.spd*dt;
  if(dist<=st){e.fx=e.tx;e.fy=e.ty;e.x=e.tx;e.y=e.ty;enemyPick(e)}else{e.fx+=dx/dist*st;e.fy+=dy/dist*st}
  if(Math.abs(dx)>0.01)e.face=dx>0?1:-1;
  if(!L.done&&e.poof<=0&&Math.hypot(e.fx-L.fx,e.fy-L.fy)<(e.boss?0.62:0.55)){
   if(L.pw.shield>0){e.poof=4;sfx('boing',{rate:1.3});burst(...cellPx(e.fx,e.fy),14,'#81d4fa',200);addFloat('BOING!',e.fx,e.fy,'#e1f5fe')}
   else if(L.inv<=0&&L.stun<=0)bonk(e)}});
 // particles
 L.parts=L.parts.filter(p=>(p.life-=dt)>0);L.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.g||300)*dt;p.vx*=0.98});
 L.floats=L.floats.filter(f=>(f.life-=dt)>0);
 // hurry hint when the bonus-star timer is close
 if(!L.hurrySaid&&L.time>P.par-8&&L.time<P.par&&!L.done){L.hurrySaid=true;say('a_hurry')}
 // camera
 if(L.scroll){const [px,py]=cellPx(L.fx,L.fy),v=L.view;let cx=clamp(px-v.w/2,0,Math.max(0,L.G.W-v.w)),cy=clamp(py-v.h/2,0,Math.max(0,L.G.H-v.h));
  if(!L.cam.init){L.cam.x=cx;L.cam.y=cy;L.cam.init=true}L.cam.x=lerp(L.cam.x,cx,Math.min(1,dt*5));L.cam.y=lerp(L.cam.y,cy,Math.min(1,dt*5));L.ox=v.x-L.cam.x;L.oy=v.y-L.cam.y}}
function enemyPick(e){let os=openDirs(e.x,e.y).filter(d=>!(L.M.crack&&isCrack(L.M,e.x,e.y,d)));const bk=OPP[e.d];let ch=os.filter(d=>d!==bk);if(!ch.length)ch=os;
 if(e.boss||e.spd>1.9){const dd=Math.abs(e.x-L.ax)+Math.abs(e.y-L.ay);if(dd<7&&R()<(e.boss?0.6:0.35)){const p=pathTo(L.M,e.x,e.y,L.ax,L.ay);if(p&&p.length){const [nx,ny]=p[0];const d=nx>e.x?E:nx<e.x?Wd:ny>e.y?S:N;if(ch.indexOf(d)>=0||os.indexOf(d)>=0){ch=[d]}}}}
 // never camp the start square
 const d=ch[(R()*ch.length)|0]||0;e.d=d;if(d){e.tx=e.x+DV[d][0];e.ty=e.y+DV[d][1]}}
function respawnEnemy(e){const {D}=bfs(L.M,L.ax,L.ay);let best=null;for(let t=0;t<60;t++){const x=(R()*L.M.C)|0,y=(R()*L.M.R)|0;if(D[y][x]>=6){best=[x,y];break}}if(!best)best=[L.M.C-1,L.M.R-1];
 e.x=e.fx=e.tx=best[0];e.y=e.fy=e.ty=best[1];e.d=0;burst(...cellPx(e.x,e.y),10,'#fff',120)}
function bonk(e){L.stun=0.9;L.inv=2.2;L.shake=10;sfx('boing');say(R()<0.5?'a_bonk':'a_bonk2');const [px,py]=cellPx(L.fx,L.fy);burst(px,py-L.G.F*0.4,10,'#fff59d',160);addFloat('BONK!',L.fx,L.fy,'#fff');
 // pop Alex back to the cell he came from, enemy turns around
 const bx=Math.round(L.fx),by=Math.round(L.fy);let back=[bx,by];if(L.moving){back=[L.ax,L.ay]}else{const os=openDirs(bx,by).filter(d=>{const nx=bx+DV[d][0],ny=by+DV[d][1];return Math.hypot(nx-e.fx,ny-e.fy)>1});if(os.length){back=[bx+DV[os[0]][0],by+DV[os[0]][1]]}}
 L.fx=L.ax=back[0];L.fy=L.ay=back[1];L.moving=false;L.path=null;L.auto=false;L.queued=0;
 e.d=OPP[e.d]||e.d;const t=[e.x,e.y];e.tx=e.x;e.ty=e.y;e.x=t[0];e.y=t[1]}
function arrive(){const x=L.ax,y=L.ay,P=L.P;
 P.gems.forEach(g=>{if(!g.got&&g.x===x&&g.y===y)getGem(g)});
 P.keys.forEach(k=>{if(!k.got&&k.x===x&&k.y===y){k.got=true;L.keys++;JINGLE();const [px,py]=cellPx(x,y);burst(px,py,18,'#ffd54f',220);addFloat('🔑',x,y,'#ffd54f');
  if(L.keys>=P.keys.length){setTimeout(()=>{DOOR();say('a_door',true)},500);addFloat('DOOR OPEN!',P.exit.x,P.exit.y,'#fff59d')}else say(L.keys===1?'a_key':'a_key2',true)}});
 P.pw.forEach(p=>{if(!p.got&&p.x===x&&p.y===y){p.got=true;usePower(p.t);const [px,py]=cellPx(x,y);burst(px,py,16,'#fff',200)}});
 if(L.M.sec&&L.M.crack.open&&x===L.M.sec.x&&y===L.M.sec.y&&!L.trophy){L.trophy=true;L.bonus+=5;SAVE.secrets++;sfx('levelup');const [px,py]=cellPx(x,y);burst(px,py,30,'#ffd54f',260);addFloat('+5 💎',x,y,'#fff59d')}
 const ch=P.chest;if(ch&&!ch.done&&ch.x===x&&ch.y===y&&L.lastCell!==x+','+y){openChest()}
 L.lastCell=x+','+y;
 if(L.keys>=P.keys.length&&x===P.exit.x&&y===P.exit.y)winLevel()}
function getGem(g){g.got=true;L.gems++;L.combo++;L.comboT=1.2;sfx('collect',{rate:Math.min(1.6,0.9+L.combo*0.07)});const [px,py]=cellPx(g.mx!=null?g.mx:g.x,g.my!=null?g.my:g.y);burst(px,py,8,g.c,150);
 if(L.gems===L.P.gems.length){say('a_allgems',true);addFloat('ALL TREASURE!',L.ax,L.ay,'#fff59d')}}
function usePower(t){L.pw[t]=t==='shield'?8:t==='freeze'?6:t==='magnet'?9:t==='speed'?7:0;sfx('levelup',{rate:1.2});
 if(t==='sniff'){doSniff(true);say('a_sniff',true)}else say({speed:'a_speed',shield:'a_shield',freeze:'a_freeze',magnet:'a_magnet'}[t],true);
 addFloat({speed:'SUPER SPEED!',shield:'BUBBLE SHIELD!',freeze:'FREEZE!',sniff:'SNIFF!',magnet:'MAGNET!'}[t],L.ax,L.ay,'#fff')}
function sniffTarget(){const P=L.P;let best=null,bl=1e9;const from=[L.ax,L.ay];
 P.keys.forEach(k=>{if(k.got)return;const p=pathTo(L.M,from[0],from[1],k.x,k.y);if(p&&p.length<bl){bl=p.length;best=p}});
 if(!best)best=pathTo(L.M,from[0],from[1],P.exit.x,P.exit.y);return best}
function doSniff(free){if(!free&&L.sniffCD>0){sfx('pop',{rate:0.7});return}const p=sniffTarget();if(!p)return;L.sniffPath=p;L.pw.sniff=free?10:7;if(!free){L.sniffCD=15;if(!say('a_sniff'))tone(700,0.15,{to:1100,type:'triangle'})}}
function dust(fx,fy){const [px,py]=cellPx(fx,fy);for(let i=0;i<2;i++)L.parts.push({x:px+(R()-0.5)*10,y:py+L.G.F*0.3,vx:(R()-0.5)*40,vy:-20-R()*30,g:60,life:0.45,max:0.45,c:'rgba(255,255,255,0.7)',r:3+R()*3})}
function burst(px,py,n,c,sp){for(let i=0;i<n;i++){const a=R()*TAU,v=sp*(0.4+R()*0.6);L.parts.push({x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*0.3,life:0.6+R()*0.4,max:1,c,r:2+R()*3,star:R()<0.3})}}
function addFloat(s,x,y,c){L.floats.push({s,x,y,c,life:1.3})}
function winLevel(){if(L.done)return;L.done=true;L.moving=false;const P=L.P,sp=L.sp;
 const st={s1:1,s2:L.gems>=P.gems.length?1:0,s3:L.time<=P.par?1:0};const id=sp.w+'_'+sp.l,old=SAVE.lv[id]||{};
 const before=totalStars();SAVE.lv[id]={s1:1,s2:old.s2||st.s2,s3:old.s3||st.s3,best:Math.min(old.best||1e9,Math.round(L.time)),done:1};SAVE.gems+=L.gems+L.bonus;persist();
 const after=totalStars();const newU=UNLOCKS.filter(u=>u.need>before&&u.need<=after);
 sfx('win');setTimeout(()=>say(st.s3?'a_fast':(R()<0.5?'a_win':'a_win2'),true),400);
 const lastLevel=sp.l===LPW-1;
 setTimeout(()=>{openWin(st,newU,lastLevel)},900)}
function totalStars(){let n=0;for(const k in SAVE.lv){const v=SAVE.lv[k];n+=(v.s1||0)+(v.s2||0)+(v.s3||0)}return n}
function levelUnlocked(w,l){if(DEBUG&&/unlock/.test(Q))return true;if(l===0)return w===0||!!(SAVE.lv[(w-1)+'_'+(LPW-1)]);return !!SAVE.lv[w+'_'+(l-1)]}
// ---------- render ----------
function drawPlay(){const P=L.P,G=L.G,t=L.t;
 // backdrop
 const g=X.createLinearGradient(0,0,0,SH);g.addColorStop(0,L.w.sky[0]);g.addColorStop(1,L.w.sky[1]);X.fillStyle=g;X.fillRect(0,0,SW,SH);
 backdropDeco(L.w,t);
 X.save();const sh=L.shake>0.5?L.shake:0;X.translate((R()-0.5)*sh,(R()-0.5)*sh);
 const v=L.view;X.save();if(L.scroll){rrect(v.x,v.y,v.w,v.h,18);X.clip()}else{X.fillStyle='rgba(0,0,0,0.25)';rrect(L.ox-6,L.oy-2,G.W+12,G.H+14,20);X.fill()}
 X.translate(L.ox,L.oy);X.drawImage(L.layer,0,0,G.W,G.H);
 const s=G.F/60;
 // sniff paw trail
 if(L.pw.sniff>0&&L.sniffPath){const a=Math.min(1,L.pw.sniff);X.globalAlpha=a;L.sniffPath.forEach((c,i)=>{const [px,py]=cellPx(c[0],c[1]);const ph=((t*6-i)%8+8)%8;if(ph<5){X.save();X.translate(px+(i%2?5:-5)*s,py);X.scale(s,s);ell(0,3,5,4,'#8d4e1a');circ(-5,-3,2.2,'#8d4e1a');circ(-1.5,-6,2.2,'#8d4e1a');circ(2.5,-6,2.2,'#8d4e1a');circ(6,-3,2.2,'#8d4e1a');X.restore()}});X.globalAlpha=1}
 // crack sparkle hint
 if(L.M.crack&&!L.M.crack.open&&(t%4)<0.5){const [cx,cy]=crackCenter();star5(cx,cy-G.Wt*0.2,4+((t%4)*10),'rgba(255,255,255,0.8)')}
 // exit door
 {const [px,py]=cellPx(P.exit.x,P.exit.y);drawDoor(px,py,G.F,L.doorA,t,L.w,L.keys,P.keys.length)}
 if(L.M.sec&&!L.trophy){const [px,py]=cellPx(L.M.sec.x,L.M.sec.y);if(L.M.crack.open)drawTrophy(px,py,s*1.1,t);else{X.globalAlpha=0.0;X.globalAlpha=1}}
 P.gems.forEach(gm=>{if(gm.got)return;const [px,py]=cellPx(gm.mx!=null?gm.mx:gm.x,gm.my!=null?gm.my:gm.y);drawGem(px,py,s*1.05,t,gm.c)});
 P.pw.forEach(p=>{if(p.got)return;const [px,py]=cellPx(p.x,p.y);drawPower(px,py,s*1.15,t,p.t)});
 if(P.chest){const [px,py]=cellPx(P.chest.x,P.chest.y);drawChest(px,py+4*s,s*1.05,t,P.chest.done?1:0)}
 P.keys.forEach(k=>{if(k.got)return;const [px,py]=cellPx(k.x,k.y);drawKey(px,py,s*1.15,t)});
 // characters, sorted by y
 const ents=[];P.en.forEach(e=>{if(e.poof>0)return;ents.push({y:e.fy,f:()=>{const [px,py]=cellPx(e.fx,e.fy);X.save();X.translate(px,py+G.F*0.32);const lx=clamp(L.fx-e.fx,-1,1)*(e.face||1),ly=clamp(L.fy-e.fy,-1,1);drawEnemy(e,e.t,s*(e.boss?1.45:0.95),L.pw.freeze>0,lx,ly);X.restore()}})});
 ents.push({y:L.dood.y-0.01,f:()=>{const [px,py]=cellPx(L.dood.x,L.dood.y);const st=L.done?'meow':L.dood.walk?'walk':(L.idle>6?'loaf':'idle');drawCat(px+(L.dood.face>0?-1:1)*G.F*0.12,py+G.F*0.34,{face:L.dood.face,st,t,s:s*0.62,acc:doodAcc()})}});
 ents.push({y:L.fy,f:()=>{const [px,py]=cellPx(L.fx,L.fy);if(L.inv>0&&L.stun<=0&&((t*12)|0)%2){X.globalAlpha=0.45}
  if(L.pw.shield>0){circ(px,py-G.F*0.1,G.F*0.55,'rgba(129,212,250,0.28)');X.beginPath();X.arc(px,py-G.F*0.1,G.F*0.55,0,TAU);strokeC('rgba(225,245,254,0.9)',2.5)}
  if(SAVE.trail&&L.moving){trailFx(px,py)}
  const st=L.done?'cheer':L.stun>0?'air':L.moving?'walk':'idle';drawAlex(px,py+G.F*0.36,{face:L.face,t,st,walk:L.moving,s:s*0.78,acc:alexAcc()});X.globalAlpha=1;
  if(L.stun>0){for(let i=0;i<3;i++){const a=t*6+i*TAU/3;star5(px+Math.cos(a)*14*s,py-G.F*0.85+Math.sin(a)*5*s,5*s,'#ffeb3b')}}}});
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
 // particles + floats
 L.parts.forEach(p=>{X.globalAlpha=clamp(p.life/(p.max||1),0,1);if(p.star)star5(p.x,p.y,p.r*1.6,p.c,p.life*4);else circ(p.x,p.y,p.r,p.c)});X.globalAlpha=1;
 L.floats.forEach(f=>{const [px,py]=cellPx(f.x,f.y);const a=clamp(f.life,0,1),rise=(1.3-f.life)*40;X.globalAlpha=a;txt(f.s,px,py-G.F*0.9-rise,Math.max(16,G.F*0.34),f.c,{st:'rgba(0,0,0,0.6)',sw:5});X.globalAlpha=1});
 X.restore();X.restore();
 drawHUD();drawControls()}
function trailFx(px,py){if(R()<0.6)L.parts.push({x:px+(R()-0.5)*10,y:py-L.G.F*0.2+(R()-0.5)*10,vx:(R()-0.5)*20,vy:-10,g:0,life:0.6,max:0.6,c:SAVE.trail==='rainbow'?'hsl('+((L.t*300)%360)+',90%,65%)':'#fff59d',r:2.5+R()*2,star:SAVE.trail!=='rainbow'})}
function backdropDeco(w,t){X.save();X.globalAlpha=0.35;
 if(w.id==='jungle'){for(let i=0;i<7;i++){const x=(i*190+30)%SW,y=SH-40;ell(x,y,90,60,'#1b5e20')}}
 else if(w.id==='pirate'){for(let i=0;i<3;i++){X.beginPath();for(let x=0;x<=SW;x+=20)X.lineTo(x,SH-30-i*18+Math.sin(x*0.02+t*1.5+i)*6);X.lineTo(SW,SH);X.lineTo(0,SH);X.fillStyle='#e1f5fe';X.globalAlpha=0.15+i*0.08;X.fill()}}
 else if(w.id==='space'){seed=7;for(let i=0;i<80;i++){circ(srand()*SW,srand()*SH,srand()*1.8,'#fff')}circ(SW-120,SH-90,60,'#ff8a65')}
 else{X.strokeStyle='#5d2f00';X.lineWidth=10;for(let i=0;i<5;i++){X.save();X.translate((i*260+80)%SW,SH-60);X.rotate(t*(i%2?0.5:-0.5));X.beginPath();for(let k=0;k<8;k++){const a=k*TAU/8;X.moveTo(Math.cos(a)*30,Math.sin(a)*30);X.lineTo(Math.cos(a)*44,Math.sin(a)*44)}X.stroke();X.beginPath();X.arc(0,0,30,0,TAU);X.stroke();X.restore()}}
 X.restore()}

// ===== UI: hud, controls, screens, overlays, input, loop =====
let scene='title',overlay=null,BTN=[],T=0,tapAny=false,mapPage=0;
const UNLOCKS=[
 {id:'explorer',ic:'🤠',who:'a',grp:'ahat',name:'Explorer Hat',need:3},{id:'dshades',ic:'😎',who:'d',grp:'dshades',name:'Cool Shades',need:6},{id:'pack',ic:'🎒',who:'a',grp:'pack',name:'Backpack',need:9},
 {id:'sparkle',ic:'✨',who:'t',grp:'trail',name:'Sparkle Trail',need:12},{id:'dino',ic:'🦖',who:'a',grp:'ahat',name:'Dino Hood',need:16},{id:'crown',ic:'👑',who:'d',grp:'dhat',name:'Doodle Crown',need:20},
 {id:'dcape',ic:'🦸',who:'d',grp:'dcape',name:'Doodle Cape',need:25},{id:'knit',ic:'🧢',who:'d',grp:'dhat',name:'Winter Hat',need:30},{id:'santa',ic:'🎅',who:'a',grp:'ahat',name:'Santa Hat',need:35},
 {id:'rainbow',ic:'🌈',who:'t',grp:'trail',name:'Rainbow Trail',need:42},{id:'party',ic:'🥳',who:'a',grp:'ahat',name:'Party Hat',need:50},{id:'dparty',ic:'🎉',who:'d',grp:'dhat',name:'Doodle Party Hat',need:56}];
function owned(u){return totalStars()>=u.need||(DEBUG&&/unlock/.test(Q))}
function alexAcc(){const W=SAVE.wear||{},a={cape:W.cape===0?0:1};if(W.ahat)a[W.ahat]=1;if(W.pack)a.pack=1;return a}
function doodAcc(){const D=SAVE.dwear||{},a={};if(D.dhat){a[D.dhat==='dparty'?'party':D.dhat]=1}if(D.dshades)a.shades=1;if(D.dcape)a.cape=1;return a}
function isWorn(u){const W=SAVE.wear,D=SAVE.dwear;if(u.grp==='ahat')return W.ahat===u.id;if(u.grp==='pack')return !!W.pack;if(u.grp==='dhat')return D.dhat===u.id;if(u.grp==='dshades')return !!D.dshades;if(u.grp==='dcape')return !!D.dcape;if(u.grp==='trail')return SAVE.trail===u.id;return false}
function toggleWear(u){const W=SAVE.wear,D=SAVE.dwear,on=!isWorn(u);
 if(u.grp==='ahat')W.ahat=on?u.id:'';else if(u.grp==='pack')W.pack=on?1:0;else if(u.grp==='dhat')D.dhat=on?u.id:'';else if(u.grp==='dshades')D.dshades=on?1:0;else if(u.grp==='dcape')D.dcape=on?1:0;else if(u.grp==='trail')SAVE.trail=on?u.id:'';persist();sfx(on?'pop':'ui_tap')}
// ---------- buttons ----------
function btn(x,y,w,h,fn,o){BTN.push({x,y,w,h,fn,o:o||{}})}
function pill(x,y,w,h,label,col,fn,o){o=o||{};const pr=o.pressed;X.save();X.fillStyle='rgba(0,0,0,0.25)';rrect(x,y+5,w,h,h/2.4);X.fill();X.fillStyle=shade(col,-0.25);rrect(x,y+(pr?3:0)+2,w,h,h/2.4);X.fill();X.fillStyle=col;rrect(x,y+(pr?3:0),w,h-4,h/2.4);X.fill();
 X.fillStyle='rgba(255,255,255,0.25)';rrect(x+8,y+(pr?3:0)+4,w-16,(h-4)*0.35,h/4);X.fill();txt(label,x+w/2,y+(pr?3:0)+h/2-1,o.fs||Math.min(h*0.42,30),'#fff',{st:shade(col,-0.45),sw:o.fs?o.fs*0.2:6});X.restore();if(fn)btn(x,y,w,h,fn,o)}
function roundBtn(x,y,r,icon,col,fn,o){o=o||{};circ(x,y+4,r,'rgba(0,0,0,0.25)');circ(x,y,r,col);circ(x,y-r*0.25,r*0.7,'rgba(255,255,255,0.18)');txt(icon,x,y+1,r*(o.fs||0.95),'#fff',{wt:'900 '});if(fn)btn(x-r,y-r,r*2,r*2,fn,o)}
// ---------- HUD + controls ----------
function fmt(s){s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function drawHUD(){const P=L.P;X.fillStyle='rgba(0,0,0,0.28)';rrect(88,10,SW-COL-100,58,29);X.fill();
 let x=110;txt(L.w.icon+' '+L.w.name+'  '+(L.sp.l+1)+'/'+LPW,x,39,24,'#fff',{a:'left',st:'rgba(0,0,0,0.5)',sw:5});x+=Math.min(330,X.measureText(L.w.icon+' '+L.w.name+'  '+(L.sp.l+1)+'/'+LPW).width+30);
 for(let i=0;i<P.keys.length;i++){X.globalAlpha=i<L.keys?1:0.3;drawKey(x+18+i*44,39,0.95,0);X.globalAlpha=1}x+=P.keys.length*44+24;
 drawGem(x+10,39,1.1,T,'#40c4ff');txt(L.gems+'/'+P.gems.length,x+28,40,24,'#fff',{a:'left',st:'rgba(0,0,0,0.5)',sw:5});x+=110;
 const over=L.time>P.par,frac=clamp(L.time/P.par,0,1);if(x+120<SW-COL-20){X.beginPath();X.arc(x+16,39,15,0,TAU);X.fillStyle='rgba(255,255,255,0.25)';X.fill();if(!over){X.beginPath();X.moveTo(x+16,39);X.arc(x+16,39,15,-Math.PI/2,-Math.PI/2+TAU*(1-frac));X.closePath();X.fillStyle='#ffd54f';X.fill();star5(x+16,39,8,'#fff')}else txt('⏱',x+16,40,18,'#fff');
  txt(fmt(L.time),x+38,40,24,over?'#ffe0b2':'#fff',{a:'left',st:'rgba(0,0,0,0.5)',sw:5})}
 // right column panel
 const cx=SW-COL/2;X.fillStyle='rgba(0,0,0,0.18)';rrect(SW-COL+8,10,COL-18,SH-20,28);X.fill();
 roundBtn(SW-COL+52,46,30,SAVE.muted?'🔇':'🔊','#5c6bc0',()=>{setMuted(!SAVE.muted)},{fs:0.85});
 roundBtn(SW-50,46,30,'II','#ef6c00',()=>openPause(),{fs:0.8});
 // power timers
 let py=108;for(const k of ['speed','shield','freeze','magnet']){if(L.pw[k]>0){drawPower(SW-COL+40,py,1,T,k);X.fillStyle='rgba(255,255,255,0.3)';rrect(SW-COL+64,py-6,COL-100,12,6);X.fill();X.fillStyle='#fff';rrect(SW-COL+64,py-6,(COL-100)*L.pw[k]/({shield:8,freeze:6,magnet:9,speed:7}[k]),12,6);X.fill();py+=40}}
 // Doodle sniff helper
 const sy=Math.max(py+58,SH*0.38),ready=L.sniffCD<=0;
 X.save();circ(cx,sy+4,52,'rgba(0,0,0,0.25)');circ(cx,sy,52,ready?'#ffb74d':'#bdbdbd');drawCat(cx+4,sy+30,{face:1,st:ready?'idle':'loaf',t:T,s:0.7,acc:doodAcc()});
 if(!ready){X.beginPath();X.moveTo(cx,sy);X.arc(cx,sy,52,-Math.PI/2,-Math.PI/2+TAU*(L.sniffCD/15));X.closePath();X.fillStyle='rgba(0,0,0,0.3)';X.fill()}
 X.restore();txt(ready?'Sniff!':'…',cx,sy+66,20,'#fff',{st:'rgba(0,0,0,0.5)',sw:5});btn(cx-52,sy-52,104,104,()=>doSniff(false))}
let padDown=0;
function drawControls(){const s=Math.min(80,(COL-30)/3),cx=SW-COL/2,cy=SH-s*1.5-26;L.pad={cx,cy,s};
 const dirs=[[N,0,-1,'▲'],[S,0,1,'▼'],[Wd,-1,0,'◀'],[E,1,0,'▶']];circ(cx,cy,s*1.62,'rgba(0,0,0,0.18)');
 dirs.forEach(([d,dx,dy,ic])=>{const x=cx+dx*s,y=cy+dy*s,pr=padDown===d||L.hold===d;X.fillStyle='rgba(0,0,0,0.25)';rrect(x-s/2+2,y-s/2+5,s-4,s-4,18);X.fill();X.fillStyle=pr?'#ffca28':'rgba(255,255,255,0.92)';rrect(x-s/2+2,y-s/2+(pr?4:0),s-4,s-4,18);X.fill();txt(ic,x,y+(pr?4:0),s*0.42,pr?'#fff':'#5c6bc0')});
 circ(cx,cy,s*0.3,'rgba(255,255,255,0.5)')}
function padHit(px,py){if(!L||!L.pad)return 0;const {cx,cy,s}=L.pad,dx=px-cx,dy=py-cy;if(Math.hypot(dx,dy)>s*1.7||Math.hypot(dx,dy)<s*0.25)return 0;return Math.abs(dx)>Math.abs(dy)?(dx>0?E:Wd):(dy>0?S:N)}
// ---------- title ----------
let titleT=0,songStarted=false;
function drawTitle(){titleT+=1/60;const w=WORLDS[Math.floor(T/6)%4];const g=X.createLinearGradient(0,0,0,SH);g.addColorStop(0,'#4fc3f7');g.addColorStop(1,'#1e88e5');X.fillStyle=g;X.fillRect(0,0,SW,SH);
 // scrolling hedge maze pattern
 X.save();X.globalAlpha=0.22;const st=70,off=(T*20)%st;seed=3;for(let y=-1;y<SH/st+2;y++)for(let x=-1;x<SW/st+2;x++){const r=srand();X.fillStyle='#0d47a1';if(r<0.5)X.fillRect(x*st-off,y*st+off*0.5,st,12);else X.fillRect(x*st-off,y*st+off*0.5,12,st)}X.restore();
 const lg=Math.min(SW/12,SH/9,92);const words=["Alex's","Amazing","Mazes!"];const cols=['#ffeb3b','#ff7043','#69f0ae'];
 words.forEach((wd,i)=>{const y=SH*0.17+i*lg*1.02;const b=Math.sin(T*3+i)*5;X.save();X.translate(SW*0.5,y+b);X.rotate(Math.sin(T*1.5+i)*0.025);txt(wd,0,0,lg,cols[i],{wt:'900 ',st:'#1a237e',sw:lg*0.2});X.restore()});
 // heroes
 const by=SH*0.95;X.save();drawAlex(SW*0.2,by,{face:1,t:T,st:'walk',walk:true,s:Math.min(2.2,SH/360),acc:alexAcc()});X.restore();
 drawCat(SW*0.09,by,{face:1,st:'walk',t:T,s:Math.min(1.9,SH/400),acc:doodAcc()});
 X.save();X.translate(SW*0.84,by);drawEnemy({kind:['dino','crab','alien','bot'][Math.floor(T/6)%4],face:-1},T,Math.min(1.7,SH/440),false,-1,0);X.restore();
 drawKey(SW*0.66,by-SH*0.12,1.6,T);drawGem(SW*0.72,by-SH*0.3,1.6,T,'#e040fb');drawGem(SW*0.3,by-SH*0.32,1.4,T,'#ffd740');
 const pw=Math.min(300,SW*0.3),ph=86;pill(SW/2-pw/2,SH*0.56,pw,ph,'▶ PLAY','#43a047',()=>{goMap()},{fs:40});
 roundBtn(SW-56,SH-56,34,SAVE.muted?'🔇':'🔊','#5c6bc0',()=>{setMuted(!SAVE.muted);if(!SAVE.muted&&!songStarted)startSong()},{fs:0.85});
 if(!songStarted&&!SAVE.muted)txt('🎵 Tap for the theme song!',SW/2,SH*0.56+ph+30,22,'#fff',{st:'rgba(0,0,0,0.4)',sw:5})}
function startSong(){if(songStarted||SAVE.muted)return;songStarted=true;music('intro')}
function onSongEnd(n){if(n==='intro'&&(scene==='title'||scene==='map'||scene==='closet'))music('jungle')}
function goMap(){scene='map';overlay=null;L=null;sfx('ui_click');if(AU.curName!=='intro')music('jungle');if(!SAVE.seen.pick){SAVE.seen.pick=1;setTimeout(()=>say('n_pick'),300)}}
// ---------- map ----------
function drawMap(){const g=X.createLinearGradient(0,0,0,SH);g.addColorStop(0,'#26c6da');g.addColorStop(1,'#283593');X.fillStyle=g;X.fillRect(0,0,SW,SH);
 txt('Pick a Maze!',SW/2,48,40,'#fff',{wt:'900 ',st:'#1a237e',sw:8});
 const ts=totalStars();X.fillStyle='rgba(0,0,0,0.3)';rrect(SW-200,22,180,52,26);X.fill();star5(SW-170,48,17,'#ffd54f');txt(ts+' / '+(WORLDS.length*LPW*3),SW-146,49,26,'#fff',{a:'left',st:'rgba(0,0,0,0.5)',sw:5});
 pill(110,22,170,54,'👕 Closet','#8e24aa',()=>{scene='closet';sfx('ui_click');if(!SAVE.seen.closet){SAVE.seen.closet=1;say('n_closet')}},{fs:24});
 const gap=16,cw=Math.min(300,(SW-40-gap*3)/4),chh=Math.min(SH-130,560),x0=(SW-(cw*4+gap*3))/2,y0=96;
 WORLDS.forEach((w,wi)=>{const x=x0+wi*(cw+gap),unl=levelUnlocked(wi,0);X.save();X.fillStyle='rgba(0,0,0,0.25)';rrect(x,y0+6,cw,chh,26);X.fill();
  const gg=X.createLinearGradient(0,y0,0,y0+chh);gg.addColorStop(0,w.sky[0]);gg.addColorStop(1,w.sky[1]);X.fillStyle=gg;rrect(x,y0,cw,chh,26);X.fill();
  X.lineWidth=4;X.strokeStyle='rgba(255,255,255,0.6)';X.stroke();
  txt(w.name,x+cw/2,y0+34,Math.min(28,cw/8),'#fff',{wt:'900 ',st:'rgba(0,0,0,0.55)',sw:6});
  X.save();X.translate(x+cw/2,y0+138);drawEnemy({kind:w.enemy,face:1},T+wi,1.45,!unl,0,0.5);X.restore();
  let ws=0;for(let l=0;l<LPW;l++){const v=SAVE.lv[wi+'_'+l]||{};ws+=(v.s1||0)+(v.s2||0)+(v.s3||0)}
  star5(x+cw/2-28,y0+168,12,'#ffd54f');txt(ws+'/15',x+cw/2-12,y0+169,22,'#fff',{a:'left',st:'rgba(0,0,0,0.5)',sw:5});
  const bs=Math.min(64,(chh-200)/5.4);
  for(let l=0;l<LPW;l++){const by=y0+200+l*(bs*1.08),ok=levelUnlocked(wi,l),v=SAVE.lv[wi+'_'+l]||{},boss=l===LPW-1;
   const bx=x+14,bw=cw-28;X.fillStyle=ok?(v.done?'rgba(255,255,255,0.95)':'#fff59d'):'rgba(255,255,255,0.35)';rrect(bx,by,bw,bs*0.92,bs*0.4);X.fill();
   txt(ok?(boss?'👑':(l+1)+''):'🔒',bx+bs*0.5,by+bs*0.47,bs*0.42,'#3949ab',{wt:'900 '});
   if(ok){for(let i=0;i<3;i++){const has=[v.s1,v.s2,v.s3][i];star5(bx+bs*1.15+i*bs*0.5,by+bs*0.47,bs*0.2,has?'#ffb300':'rgba(0,0,0,0.15)')}
    if(boss)txt('BIG',bx+bw-26,by+bs*0.47,bs*0.26,'#c62828',{wt:'900 '});btn(bx,by,bw,bs*0.92,()=>{sfx('ui_click');startLevel(wi,l)})}}
  if(!unl)txt('Beat '+WORLDS[wi-1].name+'!',x+cw/2,y0+chh-24,Math.min(18,cw/12),'#fff',{st:'rgba(0,0,0,0.6)',sw:4});
  X.restore()})}
// ---------- closet ----------
function drawCloset(){const g=X.createLinearGradient(0,0,0,SH);g.addColorStop(0,'#ce93d8');g.addColorStop(1,'#4a148c');X.fillStyle=g;X.fillRect(0,0,SW,SH);
 txt('Dress Up!',SW/2,48,40,'#fff',{wt:'900 ',st:'#4a148c',sw:8});pill(110,22,150,54,'◀ Back','#3949ab',()=>{scene='map';sfx('ui_click')},{fs:24});
 const ts=totalStars();X.fillStyle='rgba(0,0,0,0.3)';rrect(SW-200,22,180,52,26);X.fill();star5(SW-170,48,17,'#ffd54f');txt(ts+' stars',SW-146,49,26,'#fff',{a:'left',st:'rgba(0,0,0,0.5)',sw:5});
 const pw=SW*0.34;X.fillStyle='rgba(255,255,255,0.15)';rrect(30,100,pw,SH-130,30);X.fill();
 const sc=Math.min(2.8,(SH-180)/150);drawAlex(30+pw*0.42,SH-70,{face:1,t:T,st:'idle',s:sc,acc:alexAcc()});drawCat(30+pw*0.78,SH-70,{face:-1,st:'idle',t:T,s:sc*0.7,acc:doodAcc()});
 if(SAVE.trail){for(let i=0;i<3;i++){const a=T*3+i*2;star5(30+pw*0.42+Math.cos(a)*60,SH-120+Math.sin(a)*30,6,SAVE.trail==='rainbow'?'hsl('+((T*200+i*120)%360)+',90%,65%)':'#fff59d')}}
 const gx=pw+60,gw=SW-gx-30,cols=gw>620?4:3,cw=(gw-(cols-1)*14)/cols,ch=Math.min(110,(SH-130)/Math.ceil(UNLOCKS.length/cols)-12);
 // cape toggle first
 const items=[{id:'cape',ic:'🦸',grp:'acape',name:'Red Cape',need:0}].concat(UNLOCKS);const rows=Math.ceil(items.length/cols);const ch2=Math.min(110,(SH-130-(rows-1)*12)/rows);
 items.forEach((u,i)=>{const x=gx+(i%cols)*(cw+14),y=100+Math.floor(i/cols)*(ch2+12),own=u.need===0||owned(u),worn=u.grp==='acape'?SAVE.wear.cape!==0:isWorn(u);
  X.fillStyle=worn?'#ffeb3b':own?'#fff':'rgba(255,255,255,0.3)';rrect(x,y,cw,ch2,20);X.fill();
  txt((u.ic||'')+' '+u.name,x+cw/2,y+ch2*0.38,Math.min(22,cw/8),own?'#4a148c':'rgba(255,255,255,0.8)',{wt:'900 '});
  if(!own){star5(x+cw/2-22,y+ch2*0.72,11,'#ffd54f');txt(u.need+'',x+cw/2-6,y+ch2*0.73,20,'#fff',{a:'left'})}else txt(worn?'✔ On':'Tap to wear',x+cw/2,y+ch2*0.72,17,worn?'#2e7d32':'#7b1fa2');
  if(own)btn(x,y,cw,ch2,()=>{if(u.grp==='acape'){SAVE.wear.cape=SAVE.wear.cape===0?1:0;persist();sfx('pop')}else toggleWear(u)});else btn(x,y,cw,ch2,()=>{sfx('pop',{rate:0.7})})})}
// ---------- overlays ----------
function openPause(){if(!L||L.done)return;overlay={k:'pause',t:0};sfx('ui_click');say('n_paused')}
function autoPause(){if(scene==='play'&&L&&!L.done&&!overlay)overlay={k:'pause',t:0}}
function dim(a){X.fillStyle='rgba(10,10,40,'+(a||0.6)+')';X.fillRect(0,0,SW,SH)}
function card(w,h,col){const x=(SW-w)/2,y=(SH-h)/2;X.fillStyle='rgba(0,0,0,0.3)';rrect(x,y+8,w,h,32);X.fill();X.fillStyle=col||'#fff';rrect(x,y,w,h,32);X.fill();return [x,y]}
function drawPause(){dim();const [x,y]=card(460,430);txt('Paused',SW/2,y+56,44,'#3949ab',{wt:'900 '});
 pill(x+60,y+100,340,74,'▶ Keep Playing','#43a047',()=>{overlay=null;sfx('ui_click')});
 pill(x+60,y+186,340,62,'↻ Start Over','#fb8c00',()=>{sfx('ui_click');overlay=null;startLevel(L.sp.w,L.sp.l)},{fs:26});
 pill(x+60,y+260,340,62,'🗺 Pick a Maze','#5c6bc0',()=>{goMap()},{fs:26});
 pill(x+60,y+334,160,58,SAVE.music?'🎵 On':'🎵 Off','#8e24aa',()=>setMusic(!SAVE.music),{fs:24});pill(x+240,y+334,160,58,SAVE.muted?'🔇 Off':'🔊 On','#00897b',()=>setMuted(!SAVE.muted),{fs:24})}
// --- optional puzzle chest (never blocks progress) ---
function openChest(){const q=makeQ(SAVE.mathLvl||0);overlay={k:'chest',q,tries:0,t:0,wrong:{},ok:false};sfx('sparkle');say('a_chest',true);setTimeout(()=>{if(overlay&&overlay.k==='chest'&&!overlay.ok)say('n_chestq')},1300)}
function ri(a,b){return a+Math.floor(R()*(b-a+1))}
function makeQ(lv){let q;const r=R();
 if(lv<=0){const a=ri(1,6),b=ri(1,5);q={q:a+' + '+b+' = ?',ans:a+b,pics:[a,b],hint:'Count all the gems!'}}
 else if(lv===1){if(r<0.5){const a=ri(5,12),b=ri(2,8);q={q:a+' + '+b+' = ?',ans:a+b,hint:'Start at '+a+' and count up '+b+'.'}}else{const a=ri(8,20),b=ri(2,Math.min(9,a-1));q={q:a+' − '+b+' = ?',ans:a-b,hint:'Start at '+a+' and count back '+b+'.'}}}
 else if(lv===2){if(r<0.5){const a=ri(3,10),b=ri(2,9);q={q:a+' + ? = '+(a+b),ans:b,hint:'Count up from '+a+' to '+(a+b)+'.'}}else{const st=ri(1,6),d=ri(2,3);q={q:st+', '+(st+d)+', '+(st+2*d)+', ?',ans:st+3*d,hint:'It goes up by '+d+' each time.'}}}
 else if(lv===3){if(r<0.35){const a=ri(11,44),b=ri(11,44);const a1=a-a%10+Math.min(a%10,4),b1=b-b%10+Math.min(b%10,5);q={q:a1+' + '+b1+' = ?',ans:a1+b1,hint:'Add the tens, then add the ones.'}}
  else if(r<0.65){const d=R()<0.5?5:10,st=d*ri(1,5);q={q:st+', '+(st+d)+', '+(st+2*d)+', ?',ans:st+3*d,hint:'Skip count by '+d+'s!'}}
  else{const g=ri(2,4),n=ri(2,5);q={q:g+' bags with '+n+' gems each. How many gems?',ans:g*n,groups:[g,n],hint:'Count by '+n+'s.'}}}
 else{if(r<0.3){const a=ri(25,68),b=ri(13,29);q={q:a+' + '+b+' = ?',ans:a+b,hint:'Add the tens, then the ones. Ones over 10 make a new ten!'}}
  else if(r<0.5){const a=ri(31,80),b=ri(12,29);q={q:a+' − '+b+' = ?',ans:a-b,hint:'Take away the tens first, then the ones.'}}
  else if(r<0.75){const g=ri(2,5),n=ri(2,5);q={q:g+' × '+n+' = ?',ans:g*n,groups:[g,n],hint:g+' groups of '+n+'. Count by '+n+'s.'}}
  else{const P=[()=>{const a=ri(8,15),b=ri(3,9);return {q:'Alex has '+a+' gems. He finds '+b+' more. How many now?',ans:a+b,hint:'Find more means add. '+a+' + '+b}},
   ()=>{const a=ri(10,18),b=ri(3,8);return {q:'Doodle had '+a+' fish treats. He ate '+b+'. How many are left?',ans:a-b,hint:'Ate means take away. '+a+' − '+b}},
   ()=>{const a=ri(3,5),b=ri(2,4);return {q:a+' dinos. Each dino has '+b+' eggs. How many eggs?',ans:a*b,groups:[a,b],hint:'Count by '+b+'s.'}}];q=P[ri(0,2)]()}}
 const opts=new Set([q.ans]);let guard=0;while(opts.size<3&&guard++<50){const d=[1,-1,2,-2,10,-10,3][ri(0,6)];const v=q.ans+d;if(v>=0)opts.add(v)}
 q.opts=[...opts].sort(()=>R()-0.5);return q}
function answer(v){const o=overlay;if(!o||o.ok)return;if(v===o.q.ans){o.ok=true;o.t=0;sfx('correct');say('a_chestok',true);L.P.chest.done=true;L.bonus+=5;SAVE.chests++;
  if(o.tries===0){SAVE.mathStreak=(SAVE.mathStreak||0)+1;SAVE.mathMiss=0;if(SAVE.mathStreak>=3&&SAVE.mathLvl<4){SAVE.mathLvl++;SAVE.mathStreak=0}}else{SAVE.mathStreak=0}persist();
  const [px,py]=cellPx(L.P.chest.x,L.P.chest.y);burst(px,py,30,'#ffd54f',260);addFloat('+5 💎',L.P.chest.x,L.P.chest.y,'#fff59d');setTimeout(()=>{if(overlay===o)overlay=null},1300)}
 else{o.wrong[v]=1;if(o.tries===0){SAVE.mathMiss=(SAVE.mathMiss||0)+1;SAVE.mathStreak=0;if(SAVE.mathMiss>=2&&SAVE.mathLvl>0){SAVE.mathLvl--;SAVE.mathMiss=0}persist()}o.tries++;o.shake=0.4;sfx('pop',{rate:0.8});if(o.tries===1)say('n_tryagain',true)}}
function drawChestQ(){const o=overlay,q=o.q;dim(0.55);const cw=Math.min(760,SW-60),chh=Math.min(560,SH-60);const [x,y]=card(cw,chh,'#fff8e1');
 drawChest(x+70,y+64,1.6,T,o.ok?1:0);txt('Puzzle Chest!',SW/2,y+48,38,'#6d4c41',{wt:'900 '});txt('Bonus treasure if you solve it. Skipping is OK!',SW/2,y+88,20,'#8d6e63');
 let qy=y+150;if(q.pics||q.groups){const n=q.pics?q.pics:null;if(n){let gx=SW/2-((n[0]+n[1])*30+40)/2;for(let i=0;i<n[0];i++){drawGem(gx+15,qy,1.1,0,'#e53935');gx+=30}gx+=40;for(let i=0;i<n[1];i++){drawGem(gx+15,qy,1.1,0,'#1e88e5');gx+=30}}
  else{const [g,nn]=q.groups;const bw=Math.min(120,(cw-60)/g-12);for(let i=0;i<g;i++){const bx=SW/2-(g*(bw+12))/2+i*(bw+12);X.fillStyle='#d7ccc8';rrect(bx,qy-28,bw,56,14);X.fill();for(let j=0;j<nn;j++)drawGem(bx+bw/2+(j-(nn-1)/2)*Math.min(22,bw/nn),qy,0.8,0,'#8e24aa')}}qy+=56}
 const fs=q.q.length>22?28:46;wrapTxt(q.q,SW/2,qy+20,cw-80,fs,'#3e2723');
 const bw=Math.min(190,(cw-100)/3),bh=110,by=y+chh-230;const sh=o.shake>0?Math.sin(T*60)*8*o.shake:0;if(o.shake>0)o.shake-=1/60;
 q.opts.forEach((v,i)=>{const bx=SW/2-(bw*3+40)/2+i*(bw+20);const wr=o.wrong[v],right=o.ok&&v===q.ans;pill(bx+(wr?sh:0),by,bw,bh,''+v,right?'#43a047':wr?'#bdbdbd':['#1e88e5','#e53935','#8e24aa'][i],wr||o.ok?null:()=>answer(v),{fs:52})});
 if(o.tries>0&&!o.ok){X.fillStyle='#fff3e0';rrect(x+30,by-62,cw-60,48,16);X.fill();txt('💡 '+q.hint,SW/2,by-38,Math.min(24,(cw-80)/q.hint.length*1.9),'#e65100')}
 if(o.ok)txt('Bonus treasure! +5 💎',SW/2,by-38,32,'#2e7d32',{wt:'900 '});
 if(!o.ok)pill(SW/2-130,y+chh-98,260,70,'Skip ➜','#78909c',()=>{overlay=null;sfx('whoosh')},{fs:30})}
function wrapTxt(s,x,y,maxW,fs,c){X.font='800 '+fs+'px '+FONT;const words=s.split(' '),lines=[];let cur='';words.forEach(w=>{const t=cur?cur+' '+w:w;if(X.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t});lines.push(cur);
 lines.forEach((l,i)=>txt(l,x,y+(i-(lines.length-1)/2)*fs*1.15,fs,c))}
// --- win ---
function openWin(st,newU,lastLevel){overlay={k:'win',st,newU,t:0,last:lastLevel,ws:WORLDS[L.sp.w],allDone:lastLevel&&L.sp.w===WORLDS.length-1};
 [0,1,2].forEach(i=>{if([st.s1,st.s2,st.s3][i])setTimeout(()=>sfx('star',{rate:1+i*0.15}),500+i*450)});
 if(lastLevel)setTimeout(()=>say(overlay&&overlay.allDone?'n_alldone':'n_worlddone',true),1900);else if(newU.length)setTimeout(()=>say('n_unlock',true),1900)}
const confetti=[];
function drawWin(){const o=overlay;o.t+=1/60;dim(0.5);
 if(confetti.length<120&&o.t<3)for(let i=0;i<4;i++)confetti.push({x:R()*SW,y:-20,vx:(R()-0.5)*60,vy:80+R()*120,r:R()*TAU,c:['#ffeb3b','#ff7043','#69f0ae','#40c4ff','#e040fb'][(R()*5)|0]});
 confetti.forEach(c=>{c.x+=c.vx/60;c.y+=c.vy/60;c.r+=0.1;X.save();X.translate(c.x,c.y);X.rotate(c.r);X.fillStyle=c.c;X.fillRect(-5,-3,10,6);X.restore()});for(let i=confetti.length-1;i>=0;i--)if(confetti[i].y>SH+20)confetti.splice(i,1);
 const cw=Math.min(720,SW-60),chh=Math.min(600,SH-50),[x,y]=card(cw,chh,'#fffde7');const sc=back(o.t*2);
 X.save();X.translate(SW/2,y+60);X.scale(sc,sc);txt(o.allDone?'You beat every maze!':o.last?o.ws.name+' complete!':'Maze cleared!',0,0,Math.min(46,cw/14),'#ef6c00',{wt:'900 ',st:'#fff',sw:8});X.restore();
 const lbl=['Found the door','All the treasure','Speedy time'];
 for(let i=0;i<3;i++){const has=[o.st.s1,o.st.s2,o.st.s3][i],ap=clamp((o.t-0.5-i*0.45)*3,0,1),sx=SW/2+(i-1)*150;X.save();X.translate(sx,y+160);X.scale(has?back(ap):1,has?back(ap):1);star5(0,0,50,'rgba(0,0,0,0.12)');if(has&&ap>0)star5(0,0,48,'#ffc107');if(has&&ap>0)star5(-6,-8,16,'rgba(255,255,255,0.5)');X.restore();txt(lbl[i],sx,y+228,18,has?'#5d4037':'#bcaaa4')}
 const P=L.P;txt('💎 '+L.gems+'/'+P.gems.length+(L.bonus?'  +'+L.bonus+' bonus':'')+'     ⏱ '+fmt(L.time)+'  (star time '+fmt(P.par)+')',SW/2,y+272,22,'#4e342e');
 let ey=y+306;if(L.secretFound){txt('🏆 Secret room found!',SW/2,ey,22,'#6a1b9a',{wt:'900 '});ey+=30}
 if(o.newU.length&&o.t>1.6){X.fillStyle='#e1bee7';rrect(x+40,ey-6,cw-80,46,18);X.fill();txt('🎁 New prize: '+o.newU.map(u=>u.name).join(', ')+'!',SW/2,ey+17,22,'#4a148c',{wt:'900 '});ey+=56}
 drawAlex(x+70,y+chh-40,{face:1,t:T,st:'cheer',s:1.3,acc:alexAcc()});drawCat(x+cw-70,y+chh-40,{face:-1,st:'meow',t:T,s:0.9,acc:doodAcc()});
 if(o.t>1.2){const w=L.sp.w,l=L.sp.l;const hasNext=!o.allDone;const bw=Math.min(240,cw*0.36);
  if(hasNext)pill(SW/2-bw/2,y+chh-170,bw,80,o.last?'▶ Next World':'▶ Next Maze','#43a047',()=>{sfx('ui_click');overlay=null;if(l<LPW-1)startLevel(w,l+1);else startLevel(w+1,0)},{fs:30});
  pill(SW/2-bw/2-10-140,y+chh-80,140,60,'↻ Again','#fb8c00',()=>{sfx('ui_click');overlay=null;startLevel(w,l)},{fs:22});
  pill(SW/2+bw/2+10,y+chh-80,140,60,'🗺 Map','#5c6bc0',()=>{goMap()},{fs:22});
  if(o.newU.length)pill(SW/2-70,y+chh-80,140,60,'👕 Wear','#8e24aa',()=>{scene='closet';overlay=null;L=null;sfx('ui_click')},{fs:22})}}
// ---------- input ----------
let ptr=null;
function evXY(e){const t=e.changedTouches?e.changedTouches[0]:e;return [t.clientX,t.clientY]}
function hitBtn(x,y){for(let i=BTN.length-1;i>=0;i--){const b=BTN[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b}return null}
function onDown(e){if(e.target!==cv)return;e.preventDefault();unlockAudio();const [x,y]=evXY(e);
 if(scene==='title'&&!songStarted)startSong();
 if(scene==='play'&&!overlay&&L&&!L.done){const d=padHit(x,y);if(d){padDown=d;input(d,'hold');input(d,'tap');ptr={x,y,pad:true};return}}
 ptr={x,y,b:hitBtn(x,y),t:performance.now()}}
function onMove(e){if(!ptr)return;const [x,y]=evXY(e);if(ptr.pad){const d=padHit(x,y);if(d&&d!==padDown){input(padDown,'release');padDown=d;input(d,'hold');input(d,'tap')}return}
 if(scene==='play'&&!overlay&&!ptr.b&&L){const dx=x-ptr.x,dy=y-ptr.y;if(Math.hypot(dx,dy)>28&&!ptr.sw){ptr.sw=1;input(Math.abs(dx)>Math.abs(dy)?(dx>0?E:Wd):(dy>0?S:N),'tap')}}}
function onUp(e){if(!ptr)return;const [x,y]=evXY(e);const p=ptr;ptr=null;if(p.pad){input(padDown,'release');padDown=0;return}
 if(p.b){const b=hitBtn(x,y);if(b===p.b||(b&&b.fn===p.b.fn))p.b.fn();return}
 if(scene==='play'&&!overlay&&L&&!p.sw&&Math.hypot(x-p.x,y-p.y)<20){// tap a spot in the maze: Alex walks there
  const lx=x-L.ox,ly=y-L.oy,st=L.G.F+L.G.Wt;const cx=Math.floor((lx-L.G.Wt/2)/st),cy=Math.floor((ly-L.G.Wt/2)/st);if(cx>=0&&cy>=0&&cx<L.M.C&&cy<L.M.R&&x<SW-COL)tapCell(cx,cy)}}
cv.addEventListener('touchstart',onDown,{passive:false});cv.addEventListener('touchmove',e=>{e.preventDefault();onMove(e)},{passive:false});cv.addEventListener('touchend',e=>{e.preventDefault();onUp(e)},{passive:false});cv.addEventListener('touchcancel',e=>{ptr=null;if(padDown){input(padDown,'release');padDown=0}});
cv.addEventListener('mousedown',e=>{if(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents)return;onDown(e)});addEventListener('mousemove',e=>{if(ptr)onMove(e)});addEventListener('mouseup',e=>{if(ptr)onUp(e)});
const KEYS={ArrowUp:N,ArrowDown:S,ArrowLeft:Wd,ArrowRight:E,w:N,s:S,a:Wd,d:E,W:N,S:S,A:Wd,D:E};
addEventListener('keydown',e=>{if(scene==='play'&&L&&!overlay&&KEYS[e.key]){e.preventDefault();if(!e.repeat){input(KEYS[e.key],'hold');input(KEYS[e.key],'tap')}return}
 if((e.key==='Escape'||e.key==='p')&&scene==='play'){if(overlay&&overlay.k==='pause')overlay=null;else openPause()}
 if(e.key===' '&&scene==='play'&&L&&!overlay)doSniff(false);
 if(e.key==='Enter'&&scene==='title')goMap();
 if(overlay&&overlay.k==='chest'&&/^[1-3]$/.test(e.key))answer(overlay.q.opts[+e.key-1])});
addEventListener('keyup',e=>{if(KEYS[e.key])input(KEYS[e.key],'release')});
// ---------- loop ----------
function onResize(){if(L)layoutLevel()}
let lastT=0;
function frame(ts){requestAnimationFrame(frame);const dt=Math.min(0.05,(ts-lastT)/1000||0.016);lastT=ts;T+=dt;
 X.setTransform(DPR,0,0,DPR,0,0);BTN=[];
 if(scene==='play'&&L){if(!overlay||overlay.k==='win')update(dt);drawPlay()}
 else if(scene==='map')drawMap();else if(scene==='closet')drawCloset();else drawTitle();
 if(overlay){BTN=BTN.filter(b=>b.o.keep);if(overlay.k==='pause')drawPause();else if(overlay.k==='chest')drawChestQ();else if(overlay.k==='win')drawWin()}
 if(DEBUG&&L){txt('par '+L.P.par+' lv'+SAVE.mathLvl,SW-COL-80,SH-14,14,'#fff')}}
resize();requestAnimationFrame(frame);
window.__AAM={get L(){return L},get scene(){return scene},get overlay(){return overlay},startLevel,goMap,SAVE,winLevel:()=>winLevel(),openChest:()=>openChest(),tap:(x,y)=>tapCell(x,y)};

