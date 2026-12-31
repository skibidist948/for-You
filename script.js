(() => {
"use strict";
const canvas=document.getElementById("scene");
const ctx=canvas.getContext("2d",{alpha:false,desynchronized:true});
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU=Math.PI*2;
const GLYPHS=["♡","✦","∞","✧","*","♥","·","✶","L","I","A","⋆","LOVE","YOU"];
const PALETTES={
 main:["#ff9bd5","#e5a5ff","#fff0fb","#f7b8e4","#c987ec","#ffd0ed","#dba7ff"],
 rose:["#ff91ae","#f6a0b7","#ffe0e8","#e9819d","#ffc1ce","#f3a6bf","#ffd5df"],
 peach:["#ffc09e","#ffad91","#ffe2c9","#e99a78","#ffd0ad","#f6b79c","#fff0df"]
};
const OUTLINES={
 main:"rgba(112,45,139,.78)",
 rose:"rgba(125,43,76,.76)",
 peach:"rgba(139,76,53,.76)"
};
const CENTERS={
 main:["#57265f","#7c347c","#a84b9a"],
 rose:["#68283e","#913c59","#b95a77"],
 peach:["#70402e","#99583b","#c47a50"]
};
const cache=new Map();
let W=0,H=0,DPR=1,flowers=[],animationStart=performance.now(),lastFrame=0;
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};

function sprite(char,color,size){
 const key=char+"|"+color+"|"+Math.round(size*10);
 if(cache.has(key))return cache.get(key);
 const c=document.createElement("canvas"),half=Math.ceil(size*(char.length>2?4.6:3)+9);
 c.width=half*2;c.height=half*2;
 const g=c.getContext("2d");
 g.font=`${size}px Georgia,serif`;g.textAlign="center";g.textBaseline="middle";
 g.shadowColor=color;g.shadowBlur=4;g.fillStyle=color;g.fillText(char,half,half);
 const item={canvas:c,half};cache.set(key,item);return item;
}

// Long petals with a fuller shoulder and tapered, pointed tip.
function petalXY(f,index,u,v,open,breath,rotation){
 const a=rotation+index*TAU/5;
 const length=f.r*(.10+.90*open)*breath;
 const along=length*u;
 const rise=1-Math.exp(-u*8);
 const taper=Math.pow(Math.max(0,1-Math.pow(u,.82)),.72);
 const profile=rise*taper;
 const shoulder=.76+.24*Math.sin(Math.PI*u);
 const width=length*.245*profile*shoulder;
 const across=v*width;
 return {x:f.x+Math.cos(a)*along-Math.sin(a)*across,
         y:f.y+Math.sin(a)*along+Math.cos(a)*across};
}
function build(){
 flowers=[];
 const small=W<600;
 const mainR=small
  ? Math.min(W*.45,H*.31,230)
  : Math.min(W*.34,H*.265,205);
 const sideR=small
  ? Math.min(W*.24,H*.20,145)
  : Math.min(W*.235,H*.17,128);
 const defs=[
  {x:W*.50,y:H*.49,r:mainR,n:570,delay:0,rot:-.31,p:PALETTES.main,outline:OUTLINES.main,center:CENTERS.main},
  {x:W*(small?.205:.235),y:H*.605,r:sideR,n:235,delay:420,rot:-.52,p:PALETTES.rose,outline:OUTLINES.rose,center:CENTERS.rose},
  {x:W*(small?.795:.765),y:H*.385,r:sideR,n:235,delay:760,rot:-.08,p:PALETTES.peach,outline:OUTLINES.peach,center:CENTERS.peach}
 ];
 for(const d of defs){
  const pts=[];
  for(let i=0;i<d.n;i++){
   const petal=i%5;
   const u=Math.pow(Math.random(),.72)*.985+.012;
   const v=rand(-.96,.96);
   const word=Math.random()<.14;
   const char=word?(Math.random()<.55?"LOVE":"YOU"):GLYPHS[(Math.random()*GLYPHS.length)|0];
   const color=d.p[(Math.random()*d.p.length)|0];
   const size=word?rand(8,10):rand(8.5,11);
   pts.push({petal,u,v,sp:sprite(char,color,size),delay:rand(0,300),
    phase:rand(0,TAU),alpha:rand(.78,.98)});
  }
  flowers.push({...d,pts});
 }
}
function resize(){
 const r=canvas.getBoundingClientRect();W=r.width;H=r.height;
 DPR=Math.min(devicePixelRatio||1,1.15);
 canvas.width=Math.max(1,Math.round(W*DPR));canvas.height=Math.max(1,Math.round(H*DPR));
 ctx.setTransform(DPR,0,0,DPR,0,0);build();
}

// Draw one thin, dark petal boundary. The five individual outlines are what
// visually separate the lily from a five-point star.
function drawPetalEdges(f,open,breath,rotation){
 if(open<.12)return;
 ctx.save();
 ctx.lineWidth=Math.max(1.05,f.r*.008);
 ctx.strokeStyle=f.outline;
 ctx.lineJoin="round";ctx.lineCap="round";
 for(let i=0;i<5;i++){
  ctx.beginPath();
  for(let k=0;k<=24;k++){
   const u=.025+.95*k/24;
   const left=petalXY(f,i,u,-1,open,breath,rotation);
   if(k===0)ctx.moveTo(left.x,left.y);else ctx.lineTo(left.x,left.y);
  }
  for(let k=24;k>=0;k--){
   const u=.025+.95*k/24;
   const right=petalXY(f,i,u,1,open,breath,rotation);
   ctx.lineTo(right.x,right.y);
  }
  ctx.closePath();ctx.stroke();
 }
 ctx.restore();
}
function drawCenter(f,now,open){
 const radius=f.r*(.105+.018*Math.sin(now*.001+f.delay)*open);
 const grad=ctx.createRadialGradient(f.x-radius*.2,f.y-radius*.25,1,f.x,f.y,radius);
 grad.addColorStop(0,f.center[2]);
 grad.addColorStop(.55,f.center[1]);
 grad.addColorStop(1,f.center[0]);
 ctx.save();
 ctx.globalAlpha=.9*open;
 ctx.fillStyle=grad;ctx.shadowColor=f.center[1];ctx.shadowBlur=10;
 ctx.beginPath();ctx.ellipse(f.x,f.y,radius*.92,radius*.78,.2,0,TAU);ctx.fill();
 ctx.shadowBlur=0;
 ctx.fillStyle="rgba(255,221,244,.82)";
 for(let i=0;i<7;i++){
  const a=i*TAU/7+now*.00012;
  const x=f.x+Math.cos(a)*radius*.48,y=f.y+Math.sin(a)*radius*.39;
  ctx.beginPath();ctx.arc(x,y,Math.max(1.1,f.r*.008),0,TAU);ctx.fill();
 }
 ctx.restore();
}
function frame(now){
 requestAnimationFrame(frame);
 if(now-lastFrame<40)return; // cap to 25fps; cached sprites keep this light on phones
 lastFrame=now;
 ctx.fillStyle="#08030d";ctx.fillRect(0,0,W,H);
 const halo=ctx.createRadialGradient(W*.5,H*.49,1,W*.5,H*.49,Math.min(W,H)*.56);
 halo.addColorStop(0,"rgba(226,94,194,.17)");
 halo.addColorStop(.58,"rgba(142,66,182,.055)");
 halo.addColorStop(1,"rgba(8,3,13,0)");
 ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);
 const elapsed=now-animationStart;
 for(let fi=0;fi<flowers.length;fi++){
  const f=flowers[fi],open=reduceMotion?1:ease((elapsed-f.delay)/2600);
  const pulse=reduceMotion?0:open;
  const breath=1+Math.sin(now*.00105+fi*1.6)*.022*pulse;
  const rotation=f.rot+(reduceMotion?0:Math.sin(now*.00036+fi)*.018*pulse);
  // Glyphs are fewer and smaller, but distributed over the complete petal area.
  for(const p of f.pts){
   const progress=reduceMotion?1:ease((elapsed-f.delay-p.delay)/2050);
   const q=petalXY(f,p.petal,p.u,p.v,open,breath,rotation);
   const sway=Math.sin(now*.0011+p.phase)*1.8*pulse;
   const x=f.x+(q.x-f.x)*progress+sway;
   const y=f.y+(q.y-f.y)*progress+sway*.65;
   const twinkle=.88+.12*Math.sin(now*.0016+p.phase),s=p.sp.half;
   ctx.globalAlpha=p.alpha*(.08+.92*progress)*twinkle;
   ctx.drawImage(p.sp.canvas,x-s,y-s,s*2,s*2);
  }
  ctx.globalAlpha=1;
  drawPetalEdges(f,open,breath,rotation);
  drawCenter(f,now,open);
 }
 ctx.globalAlpha=1;
}
resize();requestAnimationFrame(frame);
addEventListener("resize",resize,{passive:true});
addEventListener("orientationchange",()=>setTimeout(resize,160),{passive:true});

const music=document.getElementById("backgroundMusic");
const soundButton=document.getElementById("soundToggle");
const audioHint=document.getElementById("audioHint");
let musicStarted=false;
music.volume=.7;
function syncSound(){
 const muted=!musicStarted||music.muted;
 soundButton.classList.toggle("is-muted",muted);
 soundButton.setAttribute("aria-label",muted?"Включить музыку":"Выключить музыку");
}
function showHint(v){audioHint.classList.toggle("show",v)}
music.play().then(()=>{musicStarted=true;syncSound();showHint(false)})
.catch(()=>{musicStarted=false;syncSound();showHint(true)});
soundButton.addEventListener("click",async()=>{
 if(!musicStarted){
  try{music.muted=false;await music.play();musicStarted=true;showHint(false)}
  catch(e){showHint(true)}
 }else music.muted=!music.muted;
 syncSound();
});
music.addEventListener("playing",()=>{musicStarted=true;syncSound();showHint(false)});
music.addEventListener("error",()=>{audioHint.textContent="Добавь файл music/music.mp3";showHint(true)});

const replayButton=document.getElementById("replayButton");
replayButton.addEventListener("click",()=>{animationStart=performance.now()});

const gift=document.getElementById("giftButton");
const modal=document.getElementById("giftModal");
const close=document.getElementById("closeModal");
const video=document.getElementById("surpriseVideo");
function openGift(){modal.classList.add("open");modal.setAttribute("aria-hidden","false")}
function closeGift(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");video.pause()}
gift.addEventListener("click",openGift);close.addEventListener("click",closeGift);
modal.addEventListener("click",e=>{if(e.target===modal)closeGift()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeGift()});
})();