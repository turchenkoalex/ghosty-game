// Синтезирует звуки и музыку в sounds/*.webm (Opus). Только macOS: кодирует afconvert.
// Запуск: node tools/sounds.mjs, или только названные: node tools/sounds.mjs city coin
import fs from 'fs';import os from 'os';import path from 'path';import{execFileSync}from'child_process';
const SR=48000,OUT=new URL('../sounds/',import.meta.url).pathname,TAU=Math.PI*2;
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647*2-1;
const f=n=>440*2**((n-69)/12);

// ---- кирпичики: добавляют звук в буфер, loop заворачивает хвосты в начало
const make=s=>new Float32Array(Math.round(s*SR));
function add(b,t,dur,fn,loop=false){const o=Math.round(t*SR),n=Math.round(dur*SR);for(let i=0;i<n;i++){let k=o+i;if(k>=b.length){if(!loop)break;k%=b.length}b[k]+=fn(i/SR,i/n)}}
const env=(u,a=.02,p=2)=>Math.min(1,u/a)*(1-u)**p;
// тон с меняющейся высотой: hz(u), форма: синус с обертонами
function tone(b,t,dur,hz,vol,{a=.02,p=2,h=[1],vib=0,loop=false}={}){let ph=0;add(b,t,dur,(s,u)=>{ph+=TAU*(typeof hz=='function'?hz(u):hz)*(1+vib*Math.sin(s*TAU*6))/SR;let v=0;for(let i=0;i<h.length;i++)v+=h[i]*Math.sin(ph*(i+1));return v*vol*env(u,a,p)},loop)}
function noise(b,t,dur,cut,vol,{a=.02,p=2,loop=false}={}){let l=0,m=0;add(b,t,dur,(s,u)=>{const k=1-Math.exp(-TAU*(typeof cut=='function'?cut(u):cut)/SR);l+=(rnd()-l)*k;m+=(l-m)*k;return m*vol*env(u,a,p)},loop)}
const pluck=(b,t,n,v,loop)=>{tone(b,t,1.5,f(n),v,{a:.004,p:5,h:[1,.25,.08],loop});tone(b,t,.25,f(n)*4,v*.25,{a:.01,p:4,loop})};
const pad=(b,t,d,n,v,loop)=>{for(const k of[.997,1.003])tone(b,t,d,f(n)*k,v,{a:.35,p:.8,h:[1,.3,.12],loop})};

const S={
beam(){const b=make(.5);tone(b,0,.48,u=>1500*2**(-1.6*u)+60*Math.sin(u*90),.3,{p:1.3,h:[1,.4,.25]});tone(b,0,.4,u=>750*2**(-1.2*u),.25,{h:[1,.5]});noise(b,0,.3,5000,.35);return b},
poof(){const b=make(.7);noise(b,0,.45,u=>1100-700*u,1.1,{a:.15,p:1.6});tone(b,0,.5,u=>300+260*u,.16,{a:.2,p:1.5});[72,79].forEach((n,i)=>tone(b,.1+i*.1,.48,f(n),.1,{a:.12,p:2}));return b},
woo(){const b=make(.7);tone(b,0,.68,u=>330+170*Math.sin(u*Math.PI),.3,{a:.25,p:1.2,h:[1,.2],vib:.02});return b},
hurt(){const b=make(.4);tone(b,0,.38,u=>420*2**(-1.8*u),.5,{a:.01,h:[1,.5,.3]});noise(b,0,.12,1800,.8);return b},
heal(){const b=make(.8);[72,76,79,84].forEach((n,i)=>pluck(b,i*.08,n,.3));return b},
poison(){const b=make(.9);tone(b,0,.85,u=>300-140*u+45*Math.sin(u*40),.4,{h:[1,.5,.35]});for(let i=0;i<5;i++)tone(b,.1+i*.13,.1,u=>200+i*30+400*u,.2);return b},
talk(){const b=make(.5);[0,4,-1,5,2].forEach((n,i)=>tone(b,i*.085,.09,u=>f(67+n)*(1+.06*Math.sin(u*3)),.35,{a:.12,p:1,h:[1,.45,.2]}));return b},
pop(){const b=make(.15);tone(b,0,.13,u=>300+500*u,.4,{a:.05});return b},
start(){const b=make(1.4);[65,69,72,77,81].forEach((n,i)=>pluck(b,i*.09,n,.28));return b},
saved(){const b=make(1.2);[77,84,81].forEach((n,i)=>pluck(b,i*.14,n,.3));return b},
death(){const b=make(1.6);[72,69,65,60].forEach((n,i)=>tone(b,i*.26,.6,u=>f(n)*(1-.03*u),.3,{a:.03,h:[1,.3],vib:.012}));return b},
roar(){const b=make(1.6);tone(b,0,1.5,u=>85+35*Math.sin(u*Math.PI)+9*Math.sin(u*160),.45,{a:.12,p:1,h:[1,.8,.6,.45,.3,.2]});noise(b,0,1.4,u=>500+500*Math.sin(u*Math.PI),1.3,{a:.15,p:1});return b},
spit(){const b=make(.35);tone(b,0,.32,u=>160+260*u,.4,{h:[1,.6,.3]});noise(b,0,.2,1200,.6);return b},
charge(){const b=make(.9);noise(b,0,.88,u=>300+3000*u*u,1.4,{a:.5,p:.8});tone(b,0,.85,u=>90+170*u*u,.35,{a:.4,p:.8,h:[1,.6,.4]});return b},
bosshit(){const b=make(.35);tone(b,0,.33,u=>240*2**(-1.5*u),.5,{a:.01,h:[1,.7,.5,.3]});noise(b,0,.15,3000,.8);tone(b,0,.2,1320,.12);return b},
bossdie(){const b=make(2.8);noise(b,0,2.2,u=>1500-1200*u,1.4,{a:.03,p:1});tone(b,0,2.1,u=>150*2**(-1.5*u)+10*Math.sin(u*120),.4,{h:[1,.7,.5,.3]});[65,69,72,77,81,84].forEach((n,i)=>pluck(b,1.5+i*.1,n,.25));return b},
home(){const b=make(4);[[65,69,72],[67,70,74],[69,72,77],[72,77,81]].forEach((c,i)=>{const t=i*.42;c.forEach((n,j)=>pluck(b,t+j*.05,n+(i==3?0:0),.24));pad(b,t,i==3?2.2:.6,c[0]-12,.1)});return b},

// Лес: фа мажор, неспешно, калимба с мягким фоном
forest(){const beat=60/84,b=make(64*beat),ch=[[53,57,60],[50,53,57],[58,62,65],[48,52,55],[53,57,60],[57,60,64],[58,62,65],[48,52,55]];
for(let r=0;r<16;r++){const c=ch[r%8],t=r*4*beat;c.forEach(n=>pad(b,t,4.6*beat,n,.035,true));tone(b,t,2.4*beat,f(c[0]-12),.16,{a:.02,p:2,h:[1,.2],loop:true});tone(b,t+2.5*beat,1.4*beat,f(c[0]-12),.1,{a:.02,p:2,loop:true});[0,2,1,2].forEach((k,i)=>pluck(b,t+(i+.5)*beat,c[k]+12,.07,true))}
const m=[[0,77],[1.5,76],[2,72],[4,74],[5.5,72],[6,69],[8,70],[9,72],[10,74],[12,72],[14,67],[16,69],[17.5,72],[18,77],[20,76],[21,72],[22,69],[24,70],[25,69],[26,67],[28,72],[30,76]];
for(const[t,n]of m){pluck(b,t*beat,n,.2,true);pluck(b,(t+32)*beat,n+(t%4==0&&t>8?5:0)-(t==12||t==28?5:0),.18,true)}
for(let i=0;i<9;i++){const t=(i*7.1+3)*beat;for(let j=0;j<3;j++)tone(b,t+j*.13,.09,u=>2600+500*Math.sin(u*9+j),.018,{a:.2,p:1,loop:true})}return b},
// Босс: ля минор, быстрый бас и барабаны
boss(){const beat=60/144,b=make(64*beat),r=[45,45,41,43,45,45,48,44];
for(let q=0;q<16;q++){const n=r[q%8],t=q*4*beat;for(let i=0;i<8;i++)tone(b,t+i*beat/2,beat*.48,f(n-(i%4==3?0:12)),.2,{a:.02,p:1.4,h:[1,.6,.4,.25],loop:true});
for(let i=0;i<4;i++){tone(b,t+i*beat,.16,u=>130*2**(-2*u),i%2?.2:.4,{a:.01,loop:true});if(i%2)noise(b,t+i*beat,.14,5000,.4,{a:.01,loop:true});noise(b,t+(i+.5)*beat,.04,9000,.22,{a:.02,loop:true})}
[n+12,n+15+(n%2?0:1),n+19].forEach(k=>pad(b,t,4*beat,k,.03,true))}
[[0,69],[.75,72],[1.5,71],[2,69],[4,76],[5,74],[6,72],[8,69],[8.75,72],[9.5,77],[10,76],[12,74],[13,71],[14,67]].forEach(([t,n])=>{for(const o of[0,16,32,48])tone(b,(t+o)*beat,beat*.8,f(n+(o>=32?12:0)),o>=32?.09:.14,{a:.02,p:1.5,h:[1,.5,.33,.2],loop:true})});return b},
// Новые звуки добавлять в конец: шум общий, иначе прежние слегка изменятся
caw(){const b=make(.75);[[0,1],[.36,.8]].forEach(([t,v])=>{tone(b,t,.3,u=>620+130*Math.sin(u*Math.PI)-170*u,.3*v,{a:.12,p:1,h:[1,.8,.9,.6,.4,.25],vib:.03});noise(b,t,.28,2600,.5*v,{a:.15,p:1.2})});return b},
thunder(){const b=make(3);noise(b,0,.35,u=>2600-2000*u,1.3,{a:.02,p:1.5});noise(b,.05,2.9,u=>420-300*u,3,{a:.06,p:1.4});[.5,.95,1.5].forEach((t,i)=>noise(b,t,1,200,2.2-.5*i,{a:.25,p:1.6}));return b},
// Дождь по кругу: конец переходит в начало плавным наложением
rain(){const n=6*SR,x=SR,s=new Float32Array(n+x);let l=0,h=0;for(let i=0;i<s.length;i++){const w=rnd();l+=(w-l)*.35;h+=(l-h)*.04;s[i]=l-h}const b=make(6);for(let i=0;i<n;i++){const k=i<x?i/x:1;b[i]=i<x?s[i]*Math.sqrt(k)+s[n+i]*Math.sqrt(1-k):s[i]}
for(let i=0;i<70;i++){const p=1400+900*Math.abs(rnd());tone(b,Math.abs(rnd())*6,.03,u=>p*(1+.4*u),.12,{a:.1,p:2,loop:true})}return b},
// ---- город
throw(){const b=make(.35);noise(b,0,.3,u=>700+2600*Math.sin(u*Math.PI),1,{a:.3,p:1.2});tone(b,0,.28,u=>260+240*u,.14,{a:.2,p:1.4});return b},
clank(){const b=make(.3);[1180,1870,2630].forEach((h,i)=>tone(b,0,.24-i*.05,h,.2/(i+1),{a:.005,p:4}));noise(b,0,.06,4000,.5,{a:.02});return b},
coin(){const b=make(.7);tone(b,0,.1,f(83),.3,{a:.01,p:1,h:[1,.3,.15]});tone(b,.08,.55,f(88),.32,{a:.01,p:2.5,h:[1,.3,.15]});return b},
trap(){const b=make(1.3);noise(b,0,.08,3500,1,{a:.01});tone(b,0,.12,u=>320-150*u,.4,{a:.01,h:[1,.6,.4]});tone(b,.12,1.1,u=>200+620*u,.22,{a:.1,p:.7,h:[1,.5,.33,.25],vib:.02});return b},
// Пылесос по кругу: целое число периодов и шум с наложением концов
vacuum(){const n=2*SR,x=SR/2,s=new Float32Array(n+x);let l=0,h=0;for(let i=0;i<s.length;i++){l+=(rnd()-l)*.12;h+=(l-h)*.01;s[i]=l-h}const b=make(2);
for(let i=0;i<n;i++){const k=i/x,t=i/SR;b[i]=(i<x?s[i]*Math.sqrt(k)+s[n+i]*Math.sqrt(1-k):s[i])*1.6;for(const[q,v]of[[110,.16],[220,.13],[331,.08],[662,.05]])b[i]+=v*Math.sin(TAU*q*t+.6*Math.sin(TAU*7*t))}return b},
// Город: соль мажор с джазовыми аккордами, шагающий бас, лёгкие щётки
city(){const beat=60/104,b=make(64*beat),ch=[[55,59,62,66],[52,55,59,62],[57,60,64,67],[50,54,57,60],[55,59,62,66],[59,62,66,69],[48,52,55,59],[50,54,57,60]];
for(let r=0;r<16;r++){const c=ch[r%8],t=r*4*beat;[0,1.5].forEach(o=>c.forEach((n,i)=>pluck(b,t+(o+i*.03)*beat,n+(o?12:0),o?.045:.07,true)));c.slice(1).forEach(n=>pad(b,t,4.3*beat,n,.022,true));
[0,2,1,3].forEach((k,i)=>tone(b,t+i*beat,beat*.85,f(c[k]-12-(c[k]>60?12:0)),.17,{a:.02,p:1.8,h:[1,.35,.1],loop:true}));
for(let i=0;i<4;i++){noise(b,t+i*beat,.05,i%2?7000:4500,i%2?.16:.08,{a:.05,loop:true});noise(b,t+(i+.66)*beat,.04,9000,.07,{a:.05,loop:true})}}
const m=[[0,74],[.66,76],[1,78],[2.66,74],[4,71],[5,74],[6.66,71],[8,72],[8.66,74],[9,76],[10.66,72],[12,69],[13,72],[14,74],[16,78],[16.66,79],[17,81],[18.66,78],[20,74],[21,78],[22.66,74],[24,76],[25,72],[26.66,71],[28,69],[29,66],[30,67]];
for(const[t,n]of m){pluck(b,t*beat,n,.19,true);pluck(b,(t+32)*beat,n+(t>=16&&t<24?-5:t>=28?0:12),t>=16&&t<24?.18:.12,true)}return b},
// ---- лаборатория
zap(){const b=make(.4);tone(b,0,.36,u=>180+90*Math.sign(Math.sin(u*70)),.3,{a:.02,p:1.3,h:[1,.7,.6,.5,.4]});noise(b,0,.3,7000,.5,{a:.02});return b},
net(){const b=make(.4);noise(b,0,.36,u=>3200-2400*u,1,{a:.05,p:1.4});tone(b,0,.14,u=>240-120*u,.35,{a:.02});return b},
crash(){const b=make(.8);noise(b,0,.3,u=>3800-3000*u,1.2,{a:.01});[320,507,791].forEach((h,i)=>tone(b,.02*i,.5,h,.16,{a:.005,p:4}));tone(b,.1,.6,u=>700*2**(-3*u),.2,{h:[1,.5,.3]});return b},
button(){const b=make(1.6);noise(b,0,.05,2500,.8);[0,1,2].forEach(i=>tone(b,.1+i*.45,.4,u=>u<.5?660:880,.26,{a:.03,p:.6,h:[1,.4,.3]}));return b},
door(){const b=make(1.4);noise(b,0,1.2,u=>500+300*Math.sin(u*9),1.2,{a:.1,p:.8});tone(b,0,1.1,u=>70+30*u,.3,{a:.1,p:.7,h:[1,.6,.4]});tone(b,1.1,.2,130,.4,{a:.01,h:[1,.6]});return b},
// Лаборатория: ля минор, крадущийся бас и капли маримбы
lab(){const beat=60/112,b=make(64*beat),ch=[[57,60,64],[57,60,65],[55,59,62],[56,59,64],[57,60,64],[53,57,60],[50,53,57],[52,56,59]];
for(let r=0;r<16;r++){const c=ch[r%8],t=r*4*beat;[[0,0],[.75,0],[1.5,2],[2.5,0],[3,1],[3.5,2]].forEach(([o,k])=>tone(b,t+o*beat,beat*.5,f(c[k]-24),.24,{a:.02,p:2,h:[1,.55,.3,.1],loop:true}));
c.forEach(n=>pad(b,t,4.3*beat,n,.022,true));for(let i=0;i<4;i++){noise(b,t+(i+.5)*beat,.035,9000,.16,{a:.05,loop:true});if(i%2)noise(b,t+i*beat,.05,3500,.14,{a:.03,loop:true})}
if(r%2)[0,.33,.66].forEach((o,i)=>pluck(b,t+(3+o)*beat,c[i]+24,.06,true))}
[[0,76],[.5,72],[1,69],[2.5,71],[3,72],[4,77],[4.5,72],[5,69],[8,74],[8.5,71],[9,67],[10.5,69],[11,71],[12,68],[13,71],[14,76],[16,76],[16.5,72],[17,81],[18.5,79],[19,76],[20,77],[21,72],[24,74],[24.5,77],[25,74],[26,69],[28,71],[28.5,68],[29,64]].forEach(([t,n])=>{pluck(b,t*beat,n,.17,true);pluck(b,(t+32)*beat,n+(t%8<4?12:0),.13,true)});return b},
// Банка разбивается: хлопок, звон осколков и плеск
glass(){const b=make(1.5);noise(b,0,.18,u=>9000-5000*u,1.4,{a:.01});tone(b,0,.12,u=>260-140*u,.35,{a:.01});for(let i=0;i<16;i++){const t=.02+Math.abs(rnd())*.8,h=2100+2600*Math.abs(rnd());tone(b,t,.3,h,.13*(1-t*.8),{a:.004,p:5,h:[1,.4,.2]})}noise(b,.08,.7,u=>1500-900*u,.7,{a:.15,p:1.6});return b},
// ---- завод
horn(){const b=make(.5);[[0,.16],[.2,.28]].forEach(([t,d])=>[370,466].forEach(h=>tone(b,t,d,h,.25,{a:.05,p:.4,h:[1,.7,.5,.4,.3]})));return b},
part(){const b=make(1.4);[69,73,76,81,85].forEach((n,i)=>pluck(b,i*.07,n,.28));[1760,2640].forEach(h=>tone(b,.35,.9,h,.06,{a:.02,p:3}));noise(b,0,.05,5000,.3);return b},
ufo(){const b=make(1.8);tone(b,0,1.75,u=>520+260*Math.sin(u*46)+300*Math.sin(u*Math.PI),.3,{a:.15,p:.9,h:[1,.3,.15]});tone(b,0,1.7,u=>130+40*Math.sin(u*46),.2,{a:.15,p:.9,h:[1,.5]});return b},
launch(){const b=make(5);noise(b,0,4.9,u=>300+1500*Math.sin(Math.min(1,u*2.2)*Math.PI/2)*(1-u*.7),2.4,{a:.1,p:.9});noise(b,0,4.6,160,3,{a:.08,p:.9});tone(b,0,4.5,u=>48+60*u+4*Math.sin(u*300),.3,{a:.1,p:1,h:[1,.7,.4]});return b},
// Завод: ре минор, ход поршней, наковальня и упрямая мелодия
factory(){const beat=60/116,b=make(64*beat),ch=[[50,53,57],[50,53,57],[46,50,53],[48,52,55],[50,53,57],[53,57,60],[43,46,50],[45,49,52]];
for(let r=0;r<16;r++){const c=ch[r%8],t=r*4*beat;for(let i=0;i<8;i++)tone(b,t+i*beat/2,beat*.42,f(c[i%4==3?2:0]-12),i%2?.13:.22,{a:.02,p:1.7,h:[1,.6,.35,.2],loop:true});
c.forEach(n=>pad(b,t,4.2*beat,n+12,.022,true));
for(let i=0;i<4;i++){tone(b,t+i*beat,.14,u=>120*2**(-1.8*u),.3,{a:.01,loop:true});noise(b,t+(i+.5)*beat,.12,u=>5200-4000*u,.24,{a:.15,p:1.2,loop:true});if(i%2)[1180,1870,2750].forEach((h,k)=>tone(b,t+i*beat,.2,h,.035/(k+1),{a:.005,p:4,loop:true}))}}
const m=[[0,74],[.5,74],[1,77],[2,76],[2.5,74],[3,69],[4,74],[5,77],[6,81],[8,82],[8.5,81],[9,77],[10,74],[12,76],[13,79],[14,76],[16,74],[16.5,77],[17,81],[18,79],[19,77],[20,81],[21,77],[22,72],[24,70],[25,74],[26,79],[28,76],[29,73],[30,69]];
for(const[t,n]of m){pluck(b,t*beat,n,.17,true);tone(b,(t+32)*beat,beat*.8,f(n-12),.09,{a:.03,p:1.5,h:[1,.5,.33,.2],loop:true});pluck(b,(t+32)*beat,n,.08,true)}return b},
// Космос: медленные аккорды и редкие звёздочки
space(){const beat=60/72,b=make(32*beat),ch=[[53,60,64,69],[50,57,65,69],[46,58,62,69],[48,55,64,67]];
for(let r=0;r<8;r++){const c=ch[r%4],t=r*4*beat;c.forEach(n=>pad(b,t,5*beat,n,.07,true));tone(b,t,3.8*beat,f(c[0]-12),.13,{a:.15,p:1,h:[1,.2],loop:true});
[0,1,2,3,2,1].forEach((k,i)=>pluck(b,t+(i*.66)*beat,c[k]+12,.09,true));[[1.5,24],[3,31]].forEach(([o,d])=>pluck(b,t+o*beat,c[r%3+1]+d-(d>24?12:0),.05,true))}return b},
// ---- однорукий бандит
lever(){const b=make(.6);for(let i=0;i<6;i++){noise(b,i*.05,.03,3500,.6,{a:.05});tone(b,i*.05,.04,520-i*40,.18,{a:.02})}noise(b,.34,.12,1400,1,{a:.02});tone(b,.34,.22,u=>170-70*u,.4,{a:.01,h:[1,.6,.3]});return b},
reel(){const b=make(.25);noise(b,0,.05,2600,.9,{a:.01});tone(b,0,.2,u=>330-130*u,.4,{a:.01,p:3,h:[1,.5,.25]});return b},
jackpot(){const b=make(2.4);[72,76,79,84,79,84,88,91].forEach((n,i)=>pluck(b,i*.1,n,.26));for(let i=0;i<14;i++)tone(b,.7+i*.09,.25,f(i%2?95:91),.09*(1-i/18),{a:.01,p:3,h:[1,.3]});return b},
// ---- Луна
laser(){const b=make(.4);tone(b,0,.36,u=>1250*2**(-2.4*u),.35,{a:.01,p:1.5,h:[1,.5,.3,.2]});tone(b,0,.3,u=>640*2**(-2*u),.2,{a:.01});return b},
field(){const b=make(1.4);tone(b,0,1.2,u=>420*2**(-2.6*u)+20*Math.sin(u*190),.4,{a:.02,p:1.1,h:[1,.6,.4,.25]});noise(b,0,.5,2600,.7,{a:.02});[72,79,84].forEach((n,i)=>pluck(b,.45+i*.1,n,.22));return b},
// Луна: ля минор, парящие аккорды, мягкий пульс и любопытная мелодия терменвокса
moon(){const beat=60/96,b=make(64*beat),ch=[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62],[45,57,60,64],[41,53,57,60],[50,57,62,65],[52,56,59,64]];
for(let r=0;r<16;r++){const c=ch[r%8],t=r*4*beat;c.slice(1).forEach(n=>pad(b,t,4.8*beat,n,.045,true));[0,1.5,2.5].forEach(o=>tone(b,t+o*beat,beat*.9,f(c[0]),.2,{a:.02,p:1.8,h:[1,.4,.15],loop:true}));
[1,2,3,2,1,3,2,3].forEach((k,i)=>pluck(b,t+i*beat/2,c[k]+12,i%2?.05:.08,true));[1,3].forEach(o=>noise(b,t+o*beat,.09,6000,.12,{a:.05,p:2,loop:true}))}
const m=[[0,76,1.5],[1.5,74,.5],[2,72,2],[4,69,1],[5,72,1],[6,77,2],[8,76,3],[11,79,1],[12,74,3.5],[16,76,1.5],[17.5,77,.5],[18,81,2],[20,79,1],[21,77,1],[22,72,2],[24,74,2],[26,77,2],[28,76,1],[29,71,1],[30,68,2]];
for(const[t,n,d]of m){tone(b,t*beat,d*beat*1.05,f(n),.13,{a:.12,p:.7,h:[1,.25,.08],vib:.008,loop:true});tone(b,(t+32)*beat,d*beat*1.05,f(n+(t<8?0:0)),.1,{a:.12,p:.7,h:[1,.25],vib:.01,loop:true});pluck(b,(t+32)*beat,n+12,.05,true)}return b}};

// ---- WAV -> Opus (afconvert, CAF) -> WebM
function wav(b){const d=Buffer.alloc(44+b.length*2);d.write('RIFF',0);d.writeUInt32LE(36+b.length*2,4);d.write('WAVEfmt ',8);d.writeUInt32LE(16,16);d.writeUInt16LE(1,20);d.writeUInt16LE(1,22);d.writeUInt32LE(SR,24);d.writeUInt32LE(SR*2,28);d.writeUInt16LE(2,32);d.writeUInt16LE(16,34);d.write('data',36);d.writeUInt32LE(b.length*2,40);for(let i=0;i<b.length;i++)d.writeInt16LE(Math.round(Math.max(-1,Math.min(1,b[i]))*32767),44+i*2);return d}
function caf(d){let p=8,data,pakt,desc;while(p<d.length){const t=d.toString('latin1',p,p+4),n=Number(d.readBigInt64BE(p+4)),e=n<0?d.length:p+12+n;const c=d.subarray(p+12,e);if(t=='data')data=c.subarray(4);if(t=='pakt')pakt=c;if(t=='desc')desc=c;p=e}
const n=Number(pakt.readBigInt64BE(0)),valid=Number(pakt.readBigInt64BE(8)),prime=pakt.readInt32BE(16),fpp=desc.readUInt32BE(20),bpp=desc.readUInt32BE(16);let q=24,o=0;const P=[];for(let i=0;i<n;i++){let v=bpp;if(!bpp){v=0;let x;do{x=pakt[q++];v=v*128+(x&127)}while(x&128)}P.push(data.subarray(o,o+v));o+=v}return{P,valid,prime,fpp}}
const u=(n,l)=>{const b=[];do{b.unshift(n%256);n=Math.floor(n/256)}while(n>0);while(l&&b.length<l)b.unshift(0);return Buffer.from(b)};
const dbl=v=>{const b=Buffer.alloc(8);b.writeDoubleBE(v);return b},str=s=>Buffer.from(s);
const el=(id,...c)=>{const d=Buffer.concat(c),l=Buffer.alloc(8);l.writeBigUInt64BE(BigInt(d.length)|(1n<<56n));return Buffer.concat([Buffer.from(id,'hex'),l,d])};
function webm({P,valid,prime,fpp}){const head=Buffer.alloc(19);head.write('OpusHead');head[8]=1;head[9]=1;head.writeUInt16LE(prime,10);head.writeUInt32LE(SR,12);
const ms=i=>Math.round(i*fpp/48),need=Math.ceil((valid+prime)/fpp);P=P.slice(0,need);const pad=need*fpp-valid-prime,cl=[];
for(let i=0;i<P.length;i+=50){const c=[el('e7',u(ms(i)))];for(let k=i;k<Math.min(i+50,P.length);k++){const h=Buffer.from([0x81,0,0,0x80]);h.writeInt16BE(ms(k)-ms(i),1);if(k==P.length-1&&pad>0){h[3]=0;c.push(el('a0',el('a1',h,P[k]),el('75a2',u(Math.round(pad/48*1e6),5))))}else c.push(el('a3',h,P[k]))}cl.push(el('1f43b675',...c))}
return Buffer.concat([el('1a45dfa3',el('4286',u(1)),el('42f7',u(1)),el('42f2',u(4)),el('42f3',u(8)),el('4282',str('webm')),el('4287',u(4)),el('4285',u(2))),
el('18538067',el('1549a966',el('2ad7b1',u(1e6)),el('4489',dbl(valid/48)),el('4d80',str('ghosty')),el('5741',str('ghosty'))),el('1654ae6b',el('ae',el('d7',u(1)),el('73c5',u(1)),el('83',u(2)),el('86',str('A_OPUS')),el('56aa',u(Math.round(prime/48*1e6))),el('56bb',u(80000000)),el('63a2',head),el('e1',el('b5',dbl(SR)),el('9f',u(1))))),...cl)])}
fs.mkdirSync(OUT,{recursive:true});const T=fs.mkdtempSync(path.join(os.tmpdir(),'ghosty-'));
for(const[n,fn]of Object.entries(S)){const b=fn();if(process.argv.length>2&&!process.argv.includes(n))continue;let m=0;for(const v of b)m=Math.max(m,Math.abs(v));const g=.8/m;for(let i=0;i<b.length;i++)b[i]*=g;
fs.writeFileSync(T+'/a.wav',wav(b));execFileSync('afconvert',['-f','caff','-d','opus','-b',b.length>SR*10?'64000':'48000',T+'/a.wav',T+'/a.caf']);
const w=webm(caf(fs.readFileSync(T+'/a.caf')));fs.writeFileSync(OUT+n+'.webm',w);console.log(n.padEnd(9),(b.length/SR).toFixed(2)+'с',(w.length/1024).toFixed(0)+'КБ')}
fs.rmSync(T,{recursive:true});
