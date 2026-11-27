/* Toots: Arena Escape. Story idea by Alex. Canvas runner; iPad landscape first. */
(function(){
'use strict';
var W0=window,D=document,LS=W0.localStorage;
var Q=location.search,KID=(/[?&](?:kid|mode)=(alex|zoe)\b/.exec(Q)||[])[1];
if(!KID){try{KID=LS.kidsHub==='zoe'?'zoe':'alex'}catch(e){KID='alex'}}
var ZOE=KID==='zoe';
var FARTS=__FARTS__; // {small:[...],mid:[...],big:[...],mega:'...'}
var LOOPS={chase:__LCHASE__,boss:__LBOSS__};
var SK='toots_arena_v1';
var save={unlocked:1,stars:[0,0,0,0],lead:'dad',muted:false,wins:0,tut:0};
try{var sv=JSON.parse(LS.getItem(SK)||'null');if(sv)for(var k in sv)save[k]=sv[k]}catch(e){}
function persist(){try{LS.setItem(SK,JSON.stringify(save))}catch(e){}}
W0.hubSave=persist;
var rnd=Math.random;function pick(a){return a[(rnd()*a.length)|0]}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function $(id){return D.getElementById(id)}

/* ---------- images ---------- */
var IMG={},IMGN=['dad','alex','zoe','doodle','fan1','fan2','fan3','clown1','clown2','clown3','ring','robo','uni','beans','cloud','cannon','medal','excuse','wig1','wig2','wig3','cap','tophat','face-dad','face-alex','face-zoe','face-doodle'],BGN=['bg-ring','bg-concourse','bg-stands','bg-exit','title','win'];
function loadImg(n,ext){var i=new Image();i.src='img/'+n+'.'+ext;IMG[n]=i;return i}
IMGN.forEach(function(n){loadImg(n,'webp')});BGN.forEach(function(n){loadImg(n,'jpg')});
var pinkCloud=null;
function tint(img,col){var c=D.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;var x=c.getContext('2d');x.drawImage(img,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='destination-over';return c}
IMG.cloud.onload=function(){pinkCloud=tint(IMG.cloud,'rgba(255,120,200,.55)')};

/* ---------- audio ---------- */
var AC=null,master,musicG,sfxG,voiceG,BUF={},LOADING={},curMus=null,curMusName='',voiceSrc=null,voiceUntil=0,lastVoice={};
function aInit(){
  if(AC)return;var C=W0.AudioContext||W0.webkitAudioContext;if(!C)return;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  AC=new C();master=AC.createGain();master.gain.value=save.muted?0:1;master.connect(AC.destination);
  musicG=AC.createGain();musicG.gain.value=.55;musicG.connect(master);
  sfxG=AC.createGain();sfxG.gain.value=.8;sfxG.connect(master);
  voiceG=AC.createGain();voiceG.gain.value=1.15;voiceG.connect(master);
  var all=['a/jump','a/land','a/collect','a/star','a/whoosh','a/pop','a/win','a/wrong','a/correct','a/thud','a/boing','a/sparkle','a/ui_click','a/levelup','a/ewww','a/zap'];
  FARTS.small.concat(FARTS.mid,FARTS.big,[FARTS.mega]).forEach(function(f){all.push('a/'+f)});
  all.forEach(function(n){load(n)});
  setTimeout(function(){Object.keys(LINES).forEach(function(k){load('v/'+k)})},2500);
}
function unlock(){aInit();if(!AC)return;if(AC.state!=='running'){try{AC.resume()}catch(e){}}try{var s=AC.createBufferSource();s.buffer=AC.createBuffer(1,1,22050);s.connect(AC.destination);s.start(0)}catch(e){}}
['touchstart','touchend','pointerdown','mousedown','keydown'].forEach(function(t){W0.addEventListener(t,unlock,{capture:true,passive:true})});
function load(n,cb){
  if(BUF[n]){cb&&cb(BUF[n]);return}if(!AC)return;
  if(LOADING[n]){if(cb)LOADING[n].push(cb);return}LOADING[n]=cb?[cb]:[];
  var ext=/^m\//.test(n)?'.m4a':'.mp3';
  fetch(n+ext).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(ab){return new Promise(function(res,rej){AC.decodeAudioData(ab,res,rej)})})
  .then(function(b){BUF[n]=b;var q=LOADING[n];delete LOADING[n];q.forEach(function(f){f(b)})}).catch(function(){delete LOADING[n]});
}
function sfx(n,o){o=o||{};if(!AC)return;var b=BUF['a/'+n];if(!b){load('a/'+n);return}
  var s=AC.createBufferSource();s.buffer=b;s.playbackRate.value=o.rate||1;var g=AC.createGain();g.gain.value=o.vol==null?1:o.vol;s.connect(g);g.connect(sfxG);s.start(0);return s}
function fart(kind,vol){var a=FARTS[kind]||FARTS.mid;var n=kind==='mega'?FARTS.mega:pick(a);sfx(n,{rate:kind==='mega'?1:.92+rnd()*.2,vol:vol==null?1:vol})}
function duck(on){if(!AC)return;var t=AC.currentTime;musicG.gain.cancelScheduledValues(t);musicG.gain.setTargetAtTime(on?.22:.55,t,on?.05:.25)}
/* say: prio 2 interrupts, 1 waits if busy (dropped), 0 dropped if busy or said recently */
function say(k,prio,delay){
  if(delay){setTimeout(function(){say(k,prio)},delay*1000);return}
  if(!AC||!LINES[k])return;var now=AC.currentTime;prio=prio||0;
  if(voiceSrc&&now<voiceUntil){if(prio<2)return;try{voiceSrc.stop()}catch(e){}}
  if(prio===0&&lastVoice[k]&&now-lastVoice[k]<8)return;
  var b=BUF['v/'+k];if(!b){load('v/'+k,function(){if(prio>0)say(k,prio)});return}
  var s=AC.createBufferSource();s.buffer=b;s.connect(voiceG);s.start(0);voiceSrc=s;voiceUntil=now+b.duration;lastVoice[k]=now;duck(true);
  s.onended=function(){if(voiceSrc===s){voiceSrc=null;duck(false)}};
}
function sayAny(a,p,d){say(pick(a),p,d)}
function music(n,vol){
  if(!AC)return;if(curMusName===n)return;var old=curMus;curMusName=n;
  if(old){try{old.g.gain.setTargetAtTime(0,AC.currentTime,.25);old.s.stop(AC.currentTime+1.2)}catch(e){}}curMus=null;
  if(!n)return;
  load('m/'+n,function(b){if(curMusName!==n)return;var s=AC.createBufferSource();s.buffer=b;var L=LOOPS[n];
    if(L){s.loop=true;s.loopStart=0;s.loopEnd=Math.min(L,b.duration)}
    var g=AC.createGain();g.gain.value=0;g.gain.setTargetAtTime(vol||1,AC.currentTime,.15);s.connect(g);g.connect(musicG);s.start(0);curMus={s:s,g:g};
    if(!L)s.onended=function(){if(curMus&&curMus.s===s){curMus=null;if(curMusName===n){curMusName='';if(state==='title'||state==='levels')music('chase',.6)}}}});
}
function setMuted(m){save.muted=m;persist();if(master)master.gain.setTargetAtTime(m?0:1,AC.currentTime,.05);$('bSnd').textContent=m?'🔇':'🔊';var t=D.querySelectorAll('.sndBtn');for(var i=0;i<t.length;i++)t[i].textContent=m?'🔇 Sound off':'🔊 Sound on'}
var LINES=__LINES__;

/* ---------- characters ---------- */
var CH={
 dad:{name:'Dad',h:200,tag:'Biggest toots!',jump:1300,dbl:0,cloud:1.7,boost:1.35,magnet:0,flt:0,kind:'big',pickL:'dad_pick',
   tootL:['dad_wasnt','dad_squeaky','dad_sneeze','dad_cheese','dad_magic','dad_regret','dad_duck','dad_trumpet','dad_chili','dad_fartpower','dad_excuse','dad_power','dad_coming'],oops:'dad_oops',beans:['dad_beans','dad_magic']},
 alex:{name:'Alex',h:172,tag:'Double jump!',jump:1300,dbl:1,cloud:1.1,boost:1.1,magnet:0,flt:0,kind:'mid',pickL:'alex_pick',tootL:['alex_power','alex_go'],oops:'alex_oops',beans:['alex_beans']},
 zoe:{name:'Zoe',h:160,tag:'Bean magnet!',jump:1300,dbl:0,cloud:1.1,boost:1.1,magnet:300,flt:0,kind:'mid',pink:1,pickL:'zoe_pick',tootL:['zoe_wee','zoe_peeyew'],oops:'zoe_oops',beans:['zoe_beans','zoe_many']},
 doodle:{name:'Doodle',h:112,tag:'Super float!',jump:1300,dbl:0,cloud:.9,boost:1.1,magnet:0,flt:1,kind:'small',pickL:'doodle_pick',tootL:['doodle_notme','doodle_look','doodle_excuse','doodle_meow'],oops:'doodle_oops',beans:['doodle_meow']}
};
var ORDER=['dad','alex','zoe','doodle'];
var DEADPAN={alex:['alex_serious','alex_worst','alex_mom','alex_crap','alex_ten','alex_classic','alex_eyes','alex_nice'],zoe:['zoe_daad','zoe_loud','zoe_duck','zoe_forever','zoe_diaper','zoe_stinky','zoe_peeyew'],doodle:['doodle_gross','doodle_standards','doodle_excuse']};

/* ---------- levels ---------- */
var LV=[
 {name:'The Center Ring',bg:'bg-ring',len:24000,intro:'n_l1',mus:'chase',mix:['fan','fan','clown','clown','fan'],gap:[900,1300],learn:ZOE?'num':'add10'},
 {name:'The Snack Stands',bg:'bg-concourse',len:28000,intro:'n_l2',mus:'chase',mix:['fan','fan','clown','robo','fan','robo'],gap:[820,1200],learn:ZOE?'word:TOOTS':'add20'},
 {name:'The Upper Seats',bg:'bg-stands',len:32000,intro:'n_l3',mus:'chase',mix:['fan','clown','uni','robo','fan','uni'],gap:[760,1150],learn:ZOE?'num':'sub20',cannon:.5},
 {name:'Out the Doors!',bg:'bg-exit',len:32000,intro:'n_l4',mus:'boss',mix:['fan','clown','uni','robo','clown','fan'],gap:[700,1100],learn:ZOE?'word:DAD':'mul',boss:1}
];

/* ---------- canvas ---------- */
var cv=$('c'),cx=cv.getContext('2d'),DPR=1,W=1280,H=720,SC=1,GY=612,PX=380;
function resize(){DPR=Math.min(W0.devicePixelRatio||1,2);var w=innerWidth,h=innerHeight;cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);cv.style.width=w+'px';cv.style.height=h+'px';
  H=720;SC=cv.height/H;W=cv.width/SC;if(W<900){W=900;SC=cv.width/W;H=cv.height/SC}GY=H-108;PX=Math.round(W*.34)}
addEventListener('resize',resize);resize();

/* ---------- game state ---------- */
var state='title',L=0,lvl,dist=0,speed=0,t=0,ents=[],parts=[],texts=[],lead=save.lead,team=[],hist=[],gas=50,beans=0,beanTotal=0,faints=0,gap=.6,shake=0,hit=0,boost=0,shield=0,stumble=0,flight=0,
  ckpt=0,learnOK=0,learnN=0,learnSeq=0,word='',jumps=0,holding=false,tutT=0,doorsPhase=0,doorsT=0,mega=0,flash=0,hitstop=0,lastToot=0,bossT=0,warnT=0,taunt=0,pausedFrom='';
var P={y:0,vy:0,on:true,dbl:0,sq:1,rot:0};

/* ---------- screens ---------- */
var scr=$('scr');
function show(html,bg,dim){scr.innerHTML='<div class="scrn'+(dim?' dim':'')+'" style="'+(bg?'background-image:url(img/'+bg+'.jpg)':'background:transparent')+'">'+html+'</div>';scr.className='on';
  var b=scr.querySelectorAll('[data-a]');for(var i=0;i<b.length;i++)b[i].addEventListener('click',onBtn)}
function hide(){scr.className='';scr.innerHTML=''}
function hud(on){$('hud').classList.toggle('hide',!on)}
function starsHtml(n){var s='';for(var i=0;i<3;i++)s+='<span'+(i<n?'':' class="off"')+'>⭐</span>';return s}
function onBtn(e){var a=e.currentTarget.getAttribute('data-a');sfx('ui_click');e.stopPropagation();
  if(a==='play')levels();else if(a==='title')title();else if(a.indexOf('lv')===0){var n=+a.slice(2);if(n<save.unlocked||n===0)startLevel(n)}
  else if(a.indexOf('pk')===0){lead=a.slice(2);save.lead=lead;persist();say(CH[lead].pickL,2);var p=scr.querySelectorAll('.pk');for(var i=0;i<p.length;i++)p[i].classList.toggle('on',p[i].getAttribute('data-a')==='pk'+lead)}
  else if(a==='resume')resume();else if(a==='restart')startLevel(L);else if(a==='levels')levels();else if(a==='next'){if(L<3)startLevel(L+1);else levels()}
  else if(a==='snd')setMuted(!save.muted);else if(a==='retry'){restartCkpt()}
  else if(a==='home'){persist();if(self!==top){try{parent.postMessage('hubClose',location.origin);return}catch(x){}}location.href=KID==='zoe'?'/doodle-and-zoe/':'/alex-games/'}
}
var titled=false;
function title(){state='title';hud(false);music(titled?'chase':'',.6);
  show('<h1 class="ttl">TOOTS!</h1><div class="sub">ARENA ESCAPE</div><div class="by">⭐ Story idea by Alex ⭐</div><div class="row"><button class="btn" data-a="play">▶ PLAY</button><button class="btn w sndBtn" data-a="snd">'+(save.muted?'🔇 Sound off':'🔊 Sound on')+'</button></div>'+(titled?'':'<div class="tap" id="tapm">Tap for music! 🎵</div>'),'title',1);
}
function firstTap(){if(titled)return;titled=true;unlock();var tm=$('tapm');if(tm)tm.remove();if(state==='title'){music('intro',1);say('n_title',1,.4)}}
W0.addEventListener('pointerdown',firstTap,{capture:true});W0.addEventListener('keydown',firstTap,{capture:true});
function levels(){state='levels';hud(false);if(curMusName!=='intro')music('chase',.6);
  var pk='';ORDER.forEach(function(k){pk+='<button class="pk'+(k===lead?' on':'')+'" data-a="pk'+k+'"><img src="img/'+k+'.webp" alt=""><b>'+CH[k].name+'</b><i>'+CH[k].tag+'</i></button>'});
  var lv='';LV.forEach(function(l,i){var lock=i>=save.unlocked;lv+='<button class="lv'+(lock?' lock':'')+'" data-a="lv'+i+'" style="background-image:url(img/'+l.bg+'.jpg)">'+(i+1)+'. '+l.name+'<span class="st">'+(lock?'':starsHtml(save.stars[i]||0))+'</span></button>'});
  show('<div class="sub" style="font-size:min(7vh,5.5vw)">Pick your runner!</div><div class="pick">'+pk+'</div><div class="lvls">'+lv+'</div><div class="row" style="margin-top:2vh"><button class="btn w" data-a="title">⬅ Back</button></div>','title',1);
  say('n_pick',0,.3);
}

/* ---------- level setup ---------- */
function seeded(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function build(n){
  var l=LV[n],r=seeded(1000+n*77),x=1400,E=[],learnAt=[],ld=l.learn;
  var cannonX=l.cannon?l.len*l.cannon:-1,gapFlight=0;
  // learning spots
  var nL=ld==='num'?10:ld.indexOf('word:')===0?ld.slice(5).length:3;
  for(var i=0;i<nL;i++)learnAt.push(l.len*(.12+.76*(i+.5)/nL));
  var li=0,boss=l.boss,wallAt=boss?[l.len*.3,l.len*.55,l.len*.8]:[],wi=0;
  while(x<l.len-900){
    if(cannonX>0&&x>cannonX-200&&x<cannonX+4200){if(!gapFlight){gapFlight=1;E.push({t:'cannon',x:cannonX,w:150,h:150});
        for(var k=0;k<14;k++)E.push({t:'beans',x:cannonX+700+k*230,y:GY-380-Math.sin(k/13*Math.PI)*170});}x=cannonX+4300;continue}
    if(li<learnAt.length&&x>learnAt[li]){addLearn(E,ld,li,x,r);li++;x+=ld==='num'||ld.indexOf('word')===0?520:1500;continue}
    if(wi<wallAt.length&&x>wallAt[wi]){ // clown wall: guaranteed beans before
      for(var b=0;b<3;b++)E.push({t:'beans',x:x+b*110,y:GY-90});
      for(var c=0;c<3;c++)E.push(mk('clown',x+700+c*95,r));E.push({t:'sign',x:x+300,txt:'CLOWN WALL! TOOT IT!'});wi++;x+=1500;continue}
    var tp=l.mix[(r()*l.mix.length)|0];E.push(mk(tp,x,r));
    // beans arc
    if(r()<.75){var bx=x+260+r()*120,hi=r()<.5;for(var j=0;j<3;j++)E.push({t:'beans',x:bx+j*90,y:hi?GY-250-Math.sin(j/2*Math.PI)*50:GY-80})}
    if(r()<.14)E.push({t:'excuse',x:x+520,y:GY-300});
    x+=l.gap[0]+r()*(l.gap[1]-l.gap[0]);
  }
  E.push({t:'door',x:l.len});
  E.forEach(function(e){if(e.t==='beans')beanTotal++});
  return E;
}
function mk(tp,x,r){
  if(tp==='fan'){var v=1+((r()*3)|0);return {t:'fan',img:'fan'+v,x:x,h:168,vx:-55,wig:v===2?'wig3':v===3?'cap':null}}
  if(tp==='clown'){var c=1+((r()*3)|0);return {t:'clown',img:'clown'+c,x:x,h:176,vx:0,wig:c===1?'wig1':c===3?'wig2':'tophat'}}
  if(tp==='robo')return {t:'robo',img:'robo',x:x,h:108,vx:-40,hop:r()};
  if(tp==='uni')return {t:'uni',img:'uni',x:x+400,h:220,vx:-240};
}
var Qs=[];
function mathQ(kind,r){var a,b,ans,q;
  if(kind==='add10'){a=1+((r()*6)|0);b=1+((r()*(9-a))|0);ans=a+b;q=a+' + '+b}
  else if(kind==='add20'){a=4+((r()*9)|0);b=3+((r()*8)|0);ans=a+b;q=a+' + '+b}
  else if(kind==='sub20'){a=9+((r()*11)|0);b=2+((r()*(a-3)|0));ans=a-b;q=a+' − '+b}
  else {a=2+((r()*8)|0);b=2+((r()*5)|0);ans=a*b;q=a+' × '+b}
  var opts=[ans],tries=0;while(opts.length<3&&tries++<50){var o=ans+((r()*7)|0)-3;if(o>=0&&opts.indexOf(o)<0)opts.push(o)}
  opts.sort(function(){return r()-.5});return {q:q+' = ?',ans:ans,opts:opts}}
function addLearn(E,ld,i,x,r){
  if(ld==='num'){E.push({t:'ball',x:x,y:GY-120-((i%3)*95),v:i+1,txt:String(i+1),col:['#ff5fa2','#ffd23f','#5fd3ff','#9b6bff','#6be36a'][i%5]});return}
  if(ld.indexOf('word:')===0){var w=ld.slice(5);E.push({t:'ball',x:x,y:GY-140-((i%2)*120),v:i,txt:w[i],col:['#ff5fa2','#ffd23f','#5fd3ff','#9b6bff','#6be36a'][i%5],let:1});return}
  var m=mathQ(ld,r),g={t:'gate',x:x,q:m.q,ans:m.ans,done:0};E.push(g);
  [GY-95,GY-240,GY-370].forEach(function(y,k){E.push({t:'opt',x:x+620,y:y,v:m.opts[k],gate:g})});
}
function startLevel(n){
  L=n;lvl=LV[n];beanTotal=0;ents=build(n);parts=[];texts=[];dist=0;t=0;gas=50;beans=0;faints=0;gap=.62;boost=shield=stumble=flight=0;ckpt=0;learnOK=0;learnN=0;learnSeq=0;doorsPhase=0;mega=0;flash=0;bossT=0;
  word=lvl.learn.indexOf('word:')===0?lvl.learn.slice(5):'';P.y=0;P.vy=0;P.on=true;hist=[];setTeam();
  hide();hud(true);state='intro';music(lvl.mus,.9);updHud();
  show('<div class="banner">'+(n===3?'FINAL LEVEL':'LEVEL '+(n+1))+'<br><span style="font-size:.6em;color:#fff">'+lvl.name+'</span></div>',null,0);
  say(lvl.intro,2,.2);
  setTimeout(function(){if(state!=='intro')return;hide();state='play';tutT=0;
    if(n===0&&save.tut<2){say('n_tut1',1,.3);hintTxt('Tap JUMP to jump!',3)}
    else if(n===3)say('ring_boss',1,.6); else sayAny(['dad_go','alex_go','zoe_go'],0,.5);
    if(lvl.learn==='num')say('n_count',0,4);else if(word)say('n_letters',0,4);else say('n_mathgate',0,5)},2300);
}
function setTeam(){team=[lead].concat(ORDER.filter(function(k){return k!==lead}));buildFaces()}
function restartCkpt(){hide();hud(true);dist=ckpt;gap=.62;gas=Math.max(gas,50);stumble=0;boost=0;shield=2;
  ents.forEach(function(e){if(e.x<ckpt+PX+200&&e.x>ckpt-200&&!e.dead&&(e.t==='fan'||e.t==='clown'||e.t==='robo'||e.t==='uni'))e.dead=1});
  state='play';music(lvl.mus,.9);say('n_ready',1)}

/* ---------- HUD ---------- */
function buildFaces(){var f=$('faces');f.innerHTML='';ORDER.forEach(function(k){var b=D.createElement('button');b.className='face'+(k===lead?' on':'');b.style.backgroundImage='url(img/face-'+k+'.webp)';b.innerHTML='<small>'+CH[k].name+'</small>';b.setAttribute('aria-label',CH[k].name);
  b.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();switchTo(k)});f.appendChild(b)});
  $('progRun').style.backgroundImage='url(img/face-'+lead+'.webp)';$('bToot').classList.toggle('zoe',!!CH[lead].pink)}
function switchTo(k){if(k===lead||state!=='play'&&state!=='doors')return;lead=k;save.lead=k;persist();setTeam();say(CH[k].pickL,2);sfx('whoosh',{rate:1.3});
  for(var i=0;i<8;i++)puff(PX,GY-P.y-60,'#fff',1)}
function updHud(){$('beanN').textContent=beans;var g=state==='doors'?mega:gas;$('gasRing').style.strokeDashoffset=276.5*(1-g/100);
  var bt=$('bToot');bt.classList.toggle('low',state!=='doors'&&gas<25);bt.classList.toggle('mega',state==='doors'&&mega>=100);
  $('tootLbl').innerHTML=state==='doors'?(mega>=100?'💥<b>MEGA!</b>':'👆<b>TAP!</b>'):'💨<b>TOOT!</b>';
  var p=lvl?clamp(dist/lvl.len,0,1):0;$('progFill').style.width=(p*100)+'%';$('progRun').style.left=(p*100)+'%'}
var hintTO=0;function hintTxt(s,sec){var h=$('hint');h.textContent=s;h.style.opacity=1;clearTimeout(hintTO);hintTO=setTimeout(function(){h.style.opacity=0},(sec||2.5)*1000)}

/* ---------- input ---------- */
function jumpDown(){if(state!=='play'||flight)return;var c=CH[lead];holding=true;
  if(P.on){P.vy=c.jump;P.on=false;P.dbl=0;P.sq=.7;sfx('jump',{rate:lead==='doodle'?1.4:lead==='dad'?.85:1.1});jumps++;for(var i=0;i<5;i++)puff(PX-20+rnd()*40,GY,'#ddd',.6)}
  else if(c.dbl&&!P.dbl){P.dbl=1;P.vy=1150;P.rot=-360;sfx('boing',{rate:1.2});if(rnd()<.3)fart('small',.6)}}
function jumpUp(){holding=false;if(P.vy>400&&!P.on)P.vy*=.55}
function toot(){
  if(state==='doors'){doorsTap();return}
  if(state!=='play'||flight)return;
  if(gas<25){sfx('wrong');if(rnd()<.6)say('n_nogas',1);hintTxt('Grab beans for more toots!',2);return}
  var c=CH[lead];gas-=25;boost=c.boost;hitstop=.13;shake=Math.max(shake,c.kind==='big'?18:10);gap=Math.min(1,gap+(c.kind==='big'?.32:.24));
  fart(c.kind);var w=['PFFFRRT!','BRAAAP!','PFFFT!','THBBBT!','BLORP!','PARP!','FRRRAP!','TOOOT!'];
  addText(pick(w),PX-120,GY-P.y-c.h*.7,c.kind==='big'?78:60,c.pink?'#ff7ad0':'#9be36a',-.15);
  for(var i=0;i<(c.kind==='big'?26:16);i++)stink(PX-60-rnd()*80,GY-P.y-c.h*.35+rnd()*40-20,c.pink,c.cloud);
  // knock everything nearby (front and behind) with the shockwave
  ents.forEach(function(e){if(!e.dead&&!e.faint&&isFoe(e)){var sx=e.x-dist;if(sx>PX-120&&sx<PX+340*c.cloud)knock(e,1)}});
  if(t-lastToot>2.2){ if(lead==='dad'){say(pick(c.tootL),1,.45);if(rnd()<.55)sayAny(DEADPAN[pick(['alex','zoe','doodle'])],1,2.0)}
    else if(lead==='doodle'){say(pick(c.tootL),1,.4);if(rnd()<.4)say('alex_classic',0,1.8)}
    else{if(rnd()<.6)say(pick(c.tootL),1,.4);if(rnd()<.35)say(pick(CH.dad.tootL),0,1.6)} }
  if(rnd()<.35)setTimeout(function(){sfx('ewww',{vol:.7})},350);
  lastToot=t;updHud()}
function isFoe(e){return e.t==='fan'||e.t==='clown'||e.t==='robo'||e.t==='uni'}
var keys={};
addEventListener('keydown',function(e){if(e.repeat)return;var k=e.key;
  if(k===' '||k==='ArrowUp'||k==='w'){e.preventDefault();jumpDown()}else if(k==='x'||k==='Enter'||k==='ArrowRight'||k==='Shift'){toot()}
  else if(k==='Escape'||k==='p'){if(state==='play'||state==='doors')pause();else if(state==='paused')resume()}
  else if(k>='1'&&k<='4')switchTo(ORDER[+k-1])});
addEventListener('keyup',function(e){if(e.key===' '||e.key==='ArrowUp'||e.key==='w')jumpUp()});
cv.addEventListener('pointerdown',function(e){e.preventDefault();if(state==='doors'){doorsTap();return}jumpDown()});
cv.addEventListener('pointerup',jumpUp);cv.addEventListener('pointercancel',jumpUp);
var bj=$('bJump');bj.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();bj.classList.add('dn');jumpDown()});
['pointerup','pointercancel','pointerleave'].forEach(function(n){bj.addEventListener(n,function(){bj.classList.remove('dn');jumpUp()})});
$('bToot').addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();toot()});
$('bPause').addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();pause()});
$('bSnd').addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();setMuted(!save.muted)});
function pause(){if(state!=='play'&&state!=='doors')return;pausedFrom=state;state='paused';if(AC)musicG.gain.setTargetAtTime(.15,AC.currentTime,.1);
  show('<div class="card"><div class="banner" style="color:#111;-webkit-text-stroke:0;text-shadow:none">PAUSED</div><button class="btn g" data-a="resume">▶ Keep running</button><div class="row"><button class="btn w" data-a="restart">↺ Restart level</button><button class="btn w" data-a="levels">☰ Levels</button></div><button class="btn w sndBtn" data-a="snd">'+(save.muted?'🔇 Sound off':'🔊 Sound on')+'</button></div>',null,1)}
function resume(){hide();state=pausedFrom||'play';last=performance.now();duck(false)}
D.addEventListener('visibilitychange',function(){if(D.hidden&&(state==='play'||state==='doors'))pause()});

/* ---------- effects ---------- */
function puff(x,y,col,s){parts.push({k:'dot',x:x,y:y,vx:(rnd()-.5)*240,vy:-rnd()*200,life:.5+rnd()*.3,max:.8,r:6+rnd()*8*(s||1),col:col})}
function stink(x,y,pink,sz){parts.push({k:'cloud',x:x,y:y,vx:-180-rnd()*300,vy:(rnd()-.5)*90,life:1.2+rnd()*.6,max:1.8,r:(50+rnd()*50)*(sz||1),pink:pink,rot:rnd()*6})}
function confetti(n,x,y){for(var i=0;i<n;i++)parts.push({k:'conf',x:x==null?rnd()*W:x,y:y==null?-20:y,vx:(rnd()-.5)*300,vy:y==null?100+rnd()*150:-300-rnd()*400,life:2.5,max:2.5,r:5+rnd()*5,col:pick(['#ff5fa2','#ffd23f','#5fd3ff','#9b6bff','#6be36a','#fff']),rot:rnd()*6})}
function popcorn(x,y,n){for(var i=0;i<n;i++)parts.push({k:'pop',x:x,y:y,vx:(rnd()-.3)*420,vy:-250-rnd()*450,life:1.4,max:1.4,r:7+rnd()*5,rot:rnd()*6})}
function sparks(x,y,n){for(var i=0;i<n;i++)parts.push({k:'spark',x:x,y:y,vx:(rnd()-.5)*600,vy:-rnd()*500,life:.5+rnd()*.4,max:.9,r:3+rnd()*3})}
function addText(s,x,y,size,col,rot){texts.push({s:s,x:x,y:y,size:size||56,col:col||'#ffe14d',rot:rot==null?(rnd()-.5)*.3:rot,life:1.1,max:1.1})}
function knock(e,byToot){
  e.faint=1;e.ft=0;e.vx=0;faints++;var sx=e.x-dist;
  e.fvx=byToot?380+rnd()*300:160;e.fvy=byToot?-500-rnd()*250:-260;e.spin=(byToot?1:.5)*(rnd()<.5?-1:1)*(6+rnd()*6);
  sfx(byToot?'boing':'pop',{rate:.8+rnd()*.5});
  if(e.wig){ents.push({t:'flywig',img:e.wig,x:e.x,y:GY-e.h*.95,vx:200+rnd()*250,vy:-700-rnd()*300,rot:0,spin:(rnd()-.5)*20,life:2.5})}
  if(e.img==='fan1'){popcorn(sx,GY-e.h*.5,22);say('fan_popcorn',0,.15)}
  else if(e.t==='robo'){e.zap=1.2;sparks(sx,GY-60,26);sfx('zap',{vol:.8});addText('BZZZT!',sx,GY-160,52,'#7fe0ff');say(rnd()<.5?'robo_err':'robo',0,.1)}
  else if(e.t==='uni'){say('uni_wobble',0,.1)}
  else if(e.t==='clown'){sfx('boing',{rate:.6});addText('HONK!',sx,GY-e.h-20,46,'#ff5fa2');if(rnd()<.5)sayAny(['clown','clown_fake','clown_funny'],0,.15)}
  else {if(e.wig)say('fan_wig',0,.15);else if(rnd()<.7)sayAny(['fan_ew1','fan_ew2','fan_ew3','fan_ew4','fan_faint1','fan_faint2','fan_faint3','fan_faint4','fan_taste','fan_doctor','fan_hair','fan_soup','fan_who','fan_brows'],0,.15)}
  addText(pick(['PEE-YEW!','EWWW!','GROSS!','*FAINT*','BLEH!','P.U.!']),sx,GY-e.h-60,44,'#fff');
}

/* ---------- update ---------- */
var last=performance.now();
function frame(now){requestAnimationFrame(frame);var dt=Math.min(.05,(now-last)/1000);last=now;
  if(state==='play'||state==='doors'||state==='intro'||state==='outro'){if(hitstop>0){hitstop-=dt;dt*=.08}update(dt)}
  draw()}
function update(dt){
  t+=dt;var c=CH[lead];
  if(state==='intro'){speed=0;updParts(dt);return}
  var base=(ZOE?330:420)+L*25;
  if(state==='play'){
    var tgt=base*(boost>0?1.85:1)*(stumble>0?.55:1)*(flight?2.4:1);speed+=(tgt-speed)*Math.min(1,dt*5);
    dist+=speed*dt;boost=Math.max(0,boost-dt);stumble=Math.max(0,stumble-dt);shield=Math.max(0,shield-dt);
    if(dist>lvl.len*.5&&ckpt===0)ckpt=lvl.len*.5;
    // gap drift: crowd slowly creeps back toward a comfy distance
    var rest=ZOE?.62:.55;gap+=(rest-gap)*dt*.06;if(stumble>0)gap-=dt*(ZOE?.05:.08);
    if(gap<.22&&t-warnT>9){warnT=t;say('n_hurry',1);hintTxt('Toot to blast them back! 💨',2.5)}
    if(gap<=0&&!flight){caught();return}
    tutT+=dt;if(L===0&&save.tut<2){if(tutT>5&&tutT<5.1){say('n_tut2',1);hintTxt('Tap TOOT to blast through!',3)}if(tutT>12&&tutT<12.1){say('n_switch',1);hintTxt('Tap a face to switch!',3);save.tut=2;persist()}}
    if(lvl.boss&&t-bossT>11){bossT=t;sayAny(['ring_back','ring_stop','ring_mustache','ring_beans','ring_nomore','ring_who'],0)}
    else if(!lvl.boss&&t-bossT>16&&gap<.45){bossT=t;sayAny(['fan_who','fan_ew3','ring_who','fan_soup'],0)}
    if(dist>=lvl.len-PX-60){startDoors();}
  } else if(state==='doors'||state==='outro'){speed+=(0-speed)*Math.min(1,dt*4);dist+=speed*dt}
  // physics
  if(flight){flight-=dt;P.y=Math.max(0,Math.sin(Math.min(1,(4.2-flight)/4.2)*Math.PI)*330);P.rot+=dt*200;if(flight<=0){flight=0;P.on=false;P.vy=-200;P.rot=0;sfx('land');say('zoe_wee',0)}}
  else if(!P.on){var g=3500;if(c.flt&&holding&&P.vy<0)g=700;P.vy-=g*dt;if(c.flt&&holding&&P.vy<-260)P.vy=-260;P.y+=P.vy*dt;
    if(P.y<=0){P.y=0;P.on=true;P.vy=0;P.sq=1.3;P.rot=0;sfx('land',{vol:.6});for(var i=0;i<4;i++)puff(PX-20+rnd()*40,GY,'#ddd',.5)}}
  if(P.rot<0)P.rot=Math.min(0,P.rot+dt*900);
  P.sq+=(1-P.sq)*Math.min(1,dt*10);
  hist.unshift(P.y);if(hist.length>60)hist.length=60;
  // entities
  var hb={x:PX-c.h*.22,y:GY-P.y-c.h*.95,w:c.h*.44,h:c.h*.95};
  for(var i=0;i<ents.length;i++){var e=ents[i];if(e.dead)continue;
    if(e.t==='flywig'){e.x+=e.vx*dt;e.vy+=1800*dt;e.y+=e.vy*dt;e.rot+=e.spin*dt;e.life-=dt;if(e.life<0||e.y>H+100)e.dead=1;continue}
    var sx=e.x-dist;if(sx<-600){if(!e.faint&&e.t==='opt'&&!e.gate.done){e.gate.done=1;learnN++}e.dead=1;continue}if(sx>W+700)continue;
    if(e.faint){e.ft+=dt;e.x+=e.fvx*dt;e.fy=(e.fy||0)+e.fvy*dt;e.fvy+=2200*dt;if(e.fy>0){e.fy=0;e.fvy*=-.3;e.fvx*=.5}e.r=(e.r||0)+e.spin*dt*(e.fy<0?1:.2);if(e.zap)e.zap-=dt;continue}
    if(isFoe(e)&&state==='play'){e.x+=e.vx*dt;if(e.t==='robo'){e.hy=Math.max(0,Math.sin((t*2.4+e.hop*6))*90)}
      var eh=e.h*.85,ew=e.h*.42,ex=sx-ew/2,ey=GY-(e.hy||0)-eh;
      if(!flight&&overlap(hb,{x:ex,y:ey,w:ew,h:eh})){
        if(boost>0||shield>0){knock(e,1);if(shield>0)addText('EXCUSE ME!',sx,GY-e.h-30,46,'#ff9ad0')}
        else if(P.vy<0&&hb.y+hb.h<ey+eh*.45){knock(e,0);P.vy=900;P.on=false;sfx('boing');addText('BOINK!',sx,ey-10,48,'#ffe14d')}
        else if(!e.bumped){e.bumped=1;stumble=.7;gap-=ZOE?.14:.2;shake=8;sfx('thud');say(c.oops,1);addText('OOF!',PX,GY-c.h-30,52,'#ff7a7a');e.x+=60;e.vx=Math.min(e.vx,-120)}
      }
    }
    else if(e.t==='beans'&&!e.got){
      if(c.magnet&&Math.abs(sx-PX)<c.magnet&&Math.abs((GY-P.y-c.h/2)-e.y)<c.magnet){e.x+=(PX+dist-e.x)*dt*6;e.y+=((GY-P.y-c.h/2)-e.y)*dt*6}
      if(overlap(hb,{x:sx-28,y:e.y-34,w:56,h:68})){e.got=1;e.dead=1;beans++;gas=Math.min(100,gas+18);sfx('collect',{rate:.9+rnd()*.3});addText('+BEANS',sx,e.y-40,36,'#ffd23f');
        if(beans%8===0)say(pick(c.beans),0);if(gas>=100&&rnd()<.5)say('dad_uhoh',0);updHud()}}
    else if(e.t==='excuse'&&overlap(hb,{x:sx-50,y:e.y-50,w:100,h:100})){e.dead=1;shield=4;sfx('sparkle');say('doodle_excuse',2);addText('EXCUSE ME?!',PX,GY-c.h-80,64,'#ff9ad0');setTimeout(function(){say('n_shield',1)},1200)}
    else if(e.t==='ball'&&!e.got&&overlap(hb,{x:sx-45,y:e.y-50,w:90,h:100})){
      var ok=e.let?e.v===learnSeq:e.v===learnSeq+1;e.got=1;e.dead=1;
      if(ok||true){learnSeq++;sfx('pop');sfx('correct',{vol:.6});confetti(14,sx,e.y);say(e.let?'let'+e.txt:'num'+e.v,2);addText(e.txt,sx,e.y-70,90,e.col);
        if(!e.let&&learnSeq===10){learnOK=1;say('n_ten',2,1);addText('1 TO 10!',W/2,H*.35,90,'#ffe14d',0)}
        if(e.let&&learnSeq===word.length){learnOK=1;say('word'+word,2,1);addText(word+'!',W/2,H*.35,110,'#ffe14d',0)}}}
    else if(e.t==='opt'&&!e.gate.done&&overlap(hb,{x:sx-55,y:e.y-55,w:110,h:110})){
      e.gate.done=1;learnN++;
      if(e.v===e.gate.ans){learnSeq++;sfx('correct');confetti(30,sx,e.y);say(rnd()<.5?'n_great':'alex_math',2);if(e.v<=20||[24,25,27,28,30,32,35,36,40,42,45,48,49,50,54,56,63,64,72,81].indexOf(e.v)>=0)say('num'+e.v,1,1.2);gas=Math.min(100,gas+30);addText('CORRECT! '+e.v,sx,e.y-80,64,'#6be36a',0);updHud()}
      else{sfx('wrong');say('n_try',2);addText('OOPS! It was '+e.gate.ans,sx,e.y-80,48,'#ff7a7a',0);e.dead=1}}
    else if(e.t==='cannon'&&!e.used&&sx<PX+40){e.used=1;flight=4.2;P.on=false;P.vy=0;fart('big');sfx('whoosh');shake=20;say('n_cannon',2);say('zoe_wee',1,1.6);addText('BLAST OFF!',PX+80,GY-300,80,'#ffe14d',0);
      for(var k=0;k<20;k++)stink(PX-40,GY-80,0,1.2);gap=Math.min(1,gap+.4)}
  }
  ents=ents.filter(function(e){return !e.dead||e.t==='gate'});
  if(state==='doors')doorsUpdate(dt);
  if(state==='outro'){doorsT+=dt;P.y=0;}
  updParts(dt);
  shake=Math.max(0,shake-dt*40);if(flash>0)flash-=dt*1.5;
  if((t*10|0)%3===0)updHud();
}
function updParts(dt){
  for(var i=parts.length-1;i>=0;i--){var p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue}
    p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.k==='conf'||p.k==='pop'){p.vy+=(p.k==='pop'?1500:120)*dt;p.rot+=dt*5}else if(p.k==='spark')p.vy+=900*dt;else if(p.k==='cloud'){p.vx*=.97;p.r+=dt*40}else p.vy+=200*dt}
  for(var j=texts.length-1;j>=0;j--){var x=texts[j];x.life-=dt;x.y-=dt*40;if(x.life<=0)texts.splice(j,1)}
  if(state==='play'&&rnd()<dt*3)confetti(1);
}
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function caught(){state='caught';music('',0);sfx('ewww');say('n_caught',2,.3);hud(false);
  show('<div class="card"><div class="banner" style="font-size:min(10vh,8vw);color:#ff5fa2;-webkit-text-stroke:2px #111">CAUGHT!</div><div class="small">The crowd gave everyone a big stinky group hug. Pee-yew! 🤢</div><div class="row"><button class="btn g" data-a="retry">↺ Try again</button><button class="btn w" data-a="levels">☰ Levels</button></div></div>',null,1)}
/* level end / doors */
function startDoors(){
  if(!lvl.boss){levelClear();return}
  state='doors';doorsPhase=0;doorsT=0;mega=Math.min(100,gas);boost=0;stumble=0;if(mega>=100){hintTxt('MEGA TOOT! TAP NOW!',4);say('n_doors',2)}else{hintTxt('Tap TOOT super fast!',4);say('n_charge',2)}updHud();
}
function doorsTap(){if(state!=='doors'||doorsPhase>0)return;
  if(mega<100){mega=Math.min(100,mega+(ZOE?12:9));fart('small',.5);for(var i=0;i<3;i++)stink(PX-50,GY-60,CH[lead].pink,.5);addText(pick(['pfft','prrt','toot','squeak']),PX-60+rnd()*40,GY-180,34,'#9be36a');
    if(mega>=100){say('alex_mega',2);hintTxt('MEGA TOOT! TAP NOW!',3)}updHud();return}
  doorsPhase=1;doorsT=0;fart('mega',1.2);shake=40;flash=1;hitstop=.3;say('ring_blown',2,.6);
  for(var k=0;k<60;k++)stink(PX-100+rnd()*200,GY-rnd()*300,CH[lead].pink,2);
  addText('MEGA TOOT!!!',W/2,H*.3,120,'#ffe14d',0);confetti(80,W*.7,GY-200);
  ents.forEach(function(e){if(isFoe(e)&&!e.dead)knock(e,1)});updHud();
}
function doorsUpdate(dt){doorsT+=dt;
  if(doorsPhase===0){gap+=(.3-gap)*dt*.3;if(doorsT>3&&mega<100&&(doorsT%4)<dt)say('ring_back',0)}
  else if(doorsPhase===1){gap=Math.min(1.6,gap+dt*.9);if(doorsT>2.2){doorsPhase=2;doorsT=0;say('dad_best',2);say('alex_classic',1,1.6)}}
  else if(doorsPhase===2){dist+=dt*480;if(doorsT>2.4){win()}}
}
function levelClear(){state='clear';var st=1;if(beanTotal&&beans/beanTotal>=.6)st++;if(learnOK||(!ZOE&&learnSeq>=2))st++;
  save.stars[L]=Math.max(save.stars[L]||0,st);save.unlocked=Math.max(save.unlocked,Math.min(4,L+2));persist();
  sfx('levelup');say('n_clear',2);say(pick(['dad_best','alex_classic','zoe_daad','doodle_standards']),1,1.6);confetti(60);hud(false);
  setTimeout(function(){show('<div class="card"><div class="banner" style="font-size:min(10vh,8vw)">LEVEL COMPLETE!</div><div class="stars">'+starsHtml(st)+'</div><div class="small">🫘 '+beans+' beans · 😵 '+faints+' fainted'+(ZOE?(learnOK?' · 🎈 Bonus done!':''):' · 🧮 '+learnSeq+'/3 right')+'</div><div class="row"><button class="btn g" data-a="next">'+(L<3?'Next level ▶':'Levels')+'</button><button class="btn w" data-a="restart">↺ Again</button></div></div>',null,1)},900)}
function win(){state='win';var st=1;if(beanTotal&&beans/beanTotal>=.6)st++;if(learnOK||(!ZOE&&learnSeq>=2))st++;
  save.stars[3]=Math.max(save.stars[3]||0,st);save.wins=(save.wins||0)+1;persist();hud(false);music('intro',1);
  var tot=save.stars.reduce(function(a,b){return a+(b||0)},0);
  show('<div class="banner" style="font-size:min(13vh,10vw);margin-bottom:auto;margin-top:3vh">YOU ESCAPED!</div><div class="by" style="margin:0 0 1vh">🥇 Team Toot wins! The Ringmaster laughed so hard he gave everyone a medal. <b>'+starsHtml(st)+'</b> Total ⭐ '+tot+'/12</div><div class="row" style="margin-bottom:3vh"><button class="btn g" data-a="restart">↺ Play again</button><button class="btn w" data-a="levels">☰ Levels</button><button class="btn p" data-a="home">🏠 Home</button></div>','win',0);
  say('n_win',2,.4);say('ring_best',1,3.2);confetti(120);
}

/* ---------- draw ---------- */
function spr(n,x,yb,h,flip,rot,sx,sy,alpha){var im=IMG[n];if(!im||!im.complete||!im.naturalWidth)return;var w=h*im.naturalWidth/im.naturalHeight;cx.save();cx.translate(x,yb);if(rot)cx.rotate(rot);cx.scale((flip?-1:1)*(sx||1),sy||1);if(alpha!=null)cx.globalAlpha=alpha;cx.drawImage(im,-w/2,-h,w,h);cx.restore()}
function shadow(x,w,a){cx.fillStyle='rgba(0,0,0,'+(a||.28)+')';cx.beginPath();cx.ellipse(x,GY+4,w,w*.22,0,0,7);cx.fill()}
function drawBg(){var bg=IMG[(lvl?lvl.bg:'bg-ring')];var bh=H,bw=bh*16/9;
  if(bg&&bg.complete&&bg.naturalWidth){var off=(dist*.35)%(bw*2);var x0=-off;for(var x=x0,i=0;x<W;x+=bw,i++){cx.save();if(i%2){cx.translate(x+bw,0);cx.scale(-1,1);cx.drawImage(bg,0,0,bw,bh)}else cx.drawImage(bg,x,0,bw,bh);cx.restore()}}
  else{cx.fillStyle='#2a1450';cx.fillRect(0,0,W,H)}
  // floor
  var fg=cx.createLinearGradient(0,GY-6,0,H);fg.addColorStop(0,'rgba(0,0,0,.15)');fg.addColorStop(1,'rgba(0,0,0,.45)');cx.fillStyle=fg;cx.fillRect(0,GY-6,W,H-GY+6);
  cx.fillStyle='rgba(255,255,255,.10)';var so=dist%220;for(var sx=-so;sx<W;sx+=220){cx.beginPath();cx.moveTo(sx,GY+8);cx.lineTo(sx+90,GY+8);cx.lineTo(sx+60,H);cx.lineTo(sx-40,H);cx.fill()}
  // sweeping spotlights
  cx.save();cx.globalCompositeOperation='lighter';for(var k=0;k<3;k++){var lx=W*(.2+.3*k)+Math.sin(t*.7+k*2)*W*.15;var gr=cx.createRadialGradient(lx,GY,10,lx,GY,260);gr.addColorStop(0,'rgba(255,240,180,.16)');gr.addColorStop(1,'rgba(255,240,180,0)');cx.fillStyle=gr;cx.beginPath();cx.ellipse(lx,GY,260,70,0,0,7);cx.fill()}cx.restore();
}
function drawMob(){ // crowd chasing from the left
  var front=PX-95-gap*(PX+170);if(front<-260)return;var bob=t*12;
  var crew=lvl&&lvl.boss?['ring','fan1','clown2','fan3','clown1','fan2']:['fan1','fan2','clown1','fan3','clown3','fan1'];
  for(var i=crew.length-1;i>=0;i--){var n=crew[i],x=front-i*68,h=n==='ring'?205:150+(i%3)*14;if(x<-160)continue;var by=Math.abs(Math.sin(bob+i*1.3))*10;
    var blown=state==='doors'&&doorsPhase>=1||state==='win';var lift=blown?Math.min(260,doorsT*260)*(1+i*.2):0;if(!blown)shadow(x,40);spr(n,x,GY-by-lift,h,true,blown?-doorsT*(6+i):Math.sin(bob+i)*.06);
    if(i%2===0){cx.font='400 30px Bangers';cx.fillStyle='#fff';cx.strokeStyle='#111';cx.lineWidth=5;var s=n==='ring'?'STOP!':pick2(i);cx.strokeText(s,x-30,GY-h-12-by);cx.fillText(s,x-30,GY-h-12-by)}}
}
function pick2(i){return ['EWW!','HEY!','PEE-YEW!','WHO?!','GROSS!'][((t/1.5|0)+i)%5]}
function drawTeam(){
  var off=[0,1,2,3],sp=ZOE?66:70;
  for(var i=team.length-1;i>=0;i--){var k=team[i],c=CH[k],x=PX-i*sp,yy=i===0?P.y:(hist[Math.min(hist.length-1,i*7)]||0);
    if(flight&&i>0)yy=P.y*(1-i*.05);
    var run=state==='play'||state==='outro'||(state==='doors'&&doorsPhase===2);var ph=t*(speed/35)+i*1.7;var bob=(run&&yy===0)?Math.abs(Math.sin(ph))*9:0;var tilt=run?Math.sin(ph)*.05:0;
    if(state==='doors'&&doorsPhase===2)x+=doorsT*300;
    shadow(x,c.h*.25,.25*(1-Math.min(1,yy/400)));
    var sq=i===0?P.sq:1,rot=(i===0?P.rot*Math.PI/180:0)+tilt;
    if(i===0&&stumble>0&&((t*20)|0)%2)cx.globalAlpha=.55;
    if(i===0&&shield>0){cx.save();cx.globalAlpha=.35+Math.sin(t*12)*.15;cx.fillStyle='#ff9ad0';cx.beginPath();cx.arc(x,GY-yy-c.h*.5,c.h*.7,0,7);cx.fill();cx.restore()}
    spr(k,x,GY-yy-bob,c.h,false,rot,1/Math.sqrt(sq),sq);cx.globalAlpha=1;
    if(i===0&&boost>0&&((t*30)|0)%2===0)stink(x-c.h*.3,GY-yy-c.h*.3,c.pink,.6);
  }
}
function drawEnts(){
  for(var i=0;i<ents.length;i++){var e=ents[i];if(e.dead&&e.t!=='gate')continue;var sx=e.x-dist;if(sx<-400||sx>W+400)continue;
    if(e.t==='flywig'){spr(e.img,e.x-dist,e.y,70,false,e.rot);continue}
    if(isFoe(e)){var y=GY-(e.hy||0)+(e.fy||0);
      if(e.faint){shadow(sx,e.h*.25,.18);spr(e.img,sx,y,e.h,false,(e.r||0)+(e.fy<0?0:-1.4*Math.sign(e.spin)));
        // swirly stars
        for(var s=0;s<3;s++){var a=t*6+s*2.1;cx.font='26px sans-serif';cx.fillText('⭐',sx+Math.cos(a)*34-12,y-e.h*.5+Math.sin(a)*12-40)}
        if(e.zap>0&&((t*25)|0)%2){cx.strokeStyle='#7fe0ff';cx.lineWidth=4;cx.beginPath();for(var z=0;z<5;z++){cx.lineTo(sx-40+rnd()*80,y-20-rnd()*100)}cx.stroke();if(rnd()<.3)sparks(sx,y-60,2)}
        continue}
      shadow(sx,e.h*.25);var w=e.t==='uni'?Math.sin(t*9+e.x)*.12:e.t==='clown'?Math.sin(t*3+e.x)*.05:Math.sin(t*8+e.x)*.04;
      spr(e.img,sx,y-(e.t==='fan'?Math.abs(Math.sin(t*7+e.x))*6:0),e.h,false,w);
      if(e.bumped){cx.font='400 30px Bangers';cx.fillStyle='#fff';cx.fillText('HMPH!',sx-30,y-e.h-10)}
      continue}
    if(e.t==='beans'){var bb=Math.sin(t*4+e.x)*6;cx.save();cx.globalAlpha=.4;cx.fillStyle='#ffe14d';cx.beginPath();cx.arc(sx,e.y+bb-4,36,0,7);cx.fill();cx.restore();spr('beans',sx,e.y+bb+34,72,false,Math.sin(t*3+e.x)*.15);continue}
    if(e.t==='excuse'){var eb=Math.sin(t*3)*10;cx.save();cx.globalAlpha=.5+Math.sin(t*8)*.2;cx.fillStyle='#ff9ad0';cx.beginPath();cx.arc(sx,e.y+eb,62,0,7);cx.fill();cx.restore();spr('excuse',sx,e.y+eb+55,110,false,Math.sin(t*5)*.12);
      label('EXCUSE ME?!',sx,e.y+eb-70,26,'#ff9ad0');continue}
    if(e.t==='ball'){var yb=e.y+Math.sin(t*2+e.x)*12;cx.strokeStyle='rgba(255,255,255,.7)';cx.lineWidth=2;cx.beginPath();cx.moveTo(sx,yb+50);cx.quadraticCurveTo(sx+10,yb+90,sx-4,yb+130);cx.stroke();
      cx.fillStyle=e.col;cx.beginPath();cx.ellipse(sx,yb,46,54,0,0,7);cx.fill();cx.fillStyle='rgba(255,255,255,.45)';cx.beginPath();cx.ellipse(sx-16,yb-20,10,16,-.5,0,7);cx.fill();
      cx.fillStyle='#fff';cx.strokeStyle='#111';cx.lineWidth=7;cx.font='400 62px Bangers';cx.textAlign='center';cx.textBaseline='middle';cx.strokeText(e.txt,sx,yb+3);cx.fillText(e.txt,sx,yb+3);cx.textAlign='left';cx.textBaseline='alphabetic';
      var want=e.let?word[learnSeq]:String(learnSeq+1);if(e.txt===want){cx.strokeStyle='#ffe14d';cx.lineWidth=4;cx.beginPath();cx.ellipse(sx,yb,54+Math.sin(t*8)*4,62,0,0,7);cx.stroke()}continue}
    if(e.t==='gate'){if(sx>W+300||sx<-400)continue;cx.fillStyle='#5b3a1a';cx.fillRect(sx-8,GY-260,16,260);cx.fillStyle='#fff8d0';cx.strokeStyle='#111';cx.lineWidth=6;rr(sx-150,GY-380,300,130,20);cx.fill();cx.stroke();
      cx.fillStyle='#111';cx.font='400 30px Bangers';cx.textAlign='center';cx.fillText('MATH GATE!',sx,GY-345);cx.font='400 58px Bangers';cx.fillText(e.q,sx,GY-282);cx.textAlign='left';continue}
    if(e.t==='opt'){if(e.gate.done&&!e.dead){}var ob=Math.sin(t*3+e.y)*8;cx.fillStyle='rgba(127,224,255,.85)';cx.strokeStyle='#111';cx.lineWidth=6;cx.beginPath();cx.arc(sx,e.y+ob,55,0,7);cx.fill();cx.stroke();
      cx.fillStyle='rgba(255,255,255,.5)';cx.beginPath();cx.arc(sx-18,e.y+ob-20,12,0,7);cx.fill();cx.fillStyle='#111';cx.font='400 56px Bangers';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(e.v,sx,e.y+ob+3);cx.textAlign='left';cx.textBaseline='alphabetic';continue}
    if(e.t==='sign'){label(e.txt,sx,GY-330,40,'#ff5fa2');continue}
    if(e.t==='cannon'){shadow(sx,90);spr('cannon',sx,GY,190,true);label('TOOT CANNON!',sx,GY-230,28,'#ffe14d');continue}
    if(e.t==='door'){drawDoors(sx);continue}
  }
}
function drawDoors(sx){var dw=360,dh=380,x=sx+170,open=doorsPhase>=1?Math.min(1,doorsT*3):0;
  cx.fillStyle='#1b1b2b';cx.fillRect(x-20,GY-dh-40,dw+40,dh+40);
  var lg=cx.createLinearGradient(0,GY-dh,0,GY);lg.addColorStop(0,'#fff5c0');lg.addColorStop(1,'#ffb347');cx.fillStyle=lg;cx.fillRect(x,GY-dh,dw,dh);
  if(open>0){cx.fillStyle='rgba(20,20,60,.9)';cx.fillRect(x,GY-dh,dw,dh);cx.font='60px sans-serif';cx.fillText('🎆',x+40,GY-dh+90);cx.fillText('🎇',x+220,GY-dh+140);cx.fillText('🌃',x+130,GY-60)}
  for(var s=0;s<2;s++){cx.save();var hx=s?x+dw:x;cx.translate(hx,GY-dh);var ang=open*(s?1:-1)*1.3;cx.transform(Math.cos(ang),Math.sin(ang)*.3,0,1,0,0);
    cx.fillStyle='rgba(180,220,255,.75)';cx.strokeStyle='#333';cx.lineWidth=8;var ww=dw/2*(s?-1:1);cx.fillRect(0,0,ww,dh);cx.strokeRect(0,0,ww,dh);cx.fillStyle='#ccc';cx.fillRect(ww*.8,dh*.5,ww*.1,40);cx.restore()}
  label('EXIT',x+dw/2,GY-dh-55,54,'#6be36a');
}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function label(s,x,y,size,col){cx.font='400 '+size+'px Bangers';cx.textAlign='center';cx.lineWidth=size/6;cx.strokeStyle='#111';cx.fillStyle=col||'#fff';cx.strokeText(s,x,y);cx.fillText(s,x,y);cx.textAlign='left'}
function drawParts(){for(var i=0;i<parts.length;i++){var p=parts[i],a=clamp(p.life/p.max,0,1);
  if(p.k==='cloud'){var im=p.pink&&pinkCloud?pinkCloud:IMG.cloud;if(!im||(!im.width&&!im.naturalWidth))continue;cx.save();cx.globalAlpha=a*.62;cx.translate(p.x,p.y);cx.rotate(p.rot);var s=p.r*2;cx.drawImage(im,-s/2,-s/2,s,s);cx.restore()}
  else if(p.k==='conf'){cx.save();cx.translate(p.x,p.y);cx.rotate(p.rot);cx.fillStyle=p.col;cx.globalAlpha=a;cx.fillRect(-p.r,-p.r/2,p.r*2,p.r);cx.restore()}
  else if(p.k==='pop'){cx.save();cx.globalAlpha=a;cx.translate(p.x,p.y);cx.rotate(p.rot);cx.fillStyle='#fffbe6';cx.beginPath();cx.arc(0,0,p.r,0,7);cx.arc(p.r*.7,-p.r*.4,p.r*.7,0,7);cx.arc(-p.r*.6,-p.r*.5,p.r*.6,0,7);cx.fill();cx.fillStyle='#f5c542';cx.beginPath();cx.arc(0,p.r*.4,p.r*.4,0,7);cx.fill();cx.restore()}
  else if(p.k==='spark'){cx.fillStyle='rgba(160,240,255,'+a+')';cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill()}
  else{cx.fillStyle=p.col;cx.globalAlpha=a*.7;cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill();cx.globalAlpha=1}}}
function drawTexts(){for(var i=0;i<texts.length;i++){var x=texts[i],a=clamp(x.life/x.max*2,0,1),k=1-x.life/x.max,s=k<.15?k/.15*1.2:1.2-Math.min(.2,(k-.15));
  cx.save();cx.globalAlpha=a;cx.translate(x.x,x.y);cx.rotate(x.rot);cx.scale(s,s);label(x.s,0,0,x.size,x.col);cx.restore()}}
function draw(){
  cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);
  if(state==='title'||state==='levels'||(!lvl)){return}
  var sh=shake>0?(rnd()-.5)*shake:0,sv=shake>0?(rnd()-.5)*shake:0;
  cx.setTransform(SC,0,0,SC,sh*SC,sv*SC);
  drawBg();drawEnts();drawMob();drawTeam();drawParts();drawTexts();
  if(flash>0){cx.fillStyle='rgba(255,255,230,'+Math.min(1,flash)+')';cx.fillRect(-50,-50,W+100,H+100)}
  if(state==='play'&&gap<.25){cx.fillStyle='rgba(255,60,60,'+(.12+Math.sin(t*10)*.08)+')';cx.fillRect(0,0,70,H)}
}
title();requestAnimationFrame(frame);
W0.__toots={get state(){return state},start:startLevel,jump:jumpDown,toot:toot,get dist(){return dist},set dist(v){dist=v},get gap(){return gap},set gap(v){gap=v},set gas(v){gas=v},get gas(){return gas},save:save,win:win,doorsTap:doorsTap,ents:function(){return ents}};
})();
