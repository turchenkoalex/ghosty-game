// Прогоняет игру ботами без Construct: проверка баланса и обходных путей. Запуск: node tools/simulate.mjs (все уровни сразу) или с номером уровня; второй аргумент up даёт призраку все улучшения магазина; третий boss начинает у арены с полными жизнями и считает только бой: node tools/simulate.mjs 4 - boss
import fs from 'fs';import{execFile}from'child_process';import{promisify}from'util';
const LEVEL=+process.argv[2],ONLY_BOSS=process.argv[4]=='boss';
if(!LEVEL){const out=await Promise.all([1,2,3,4,5].flatMap(n=>[[n],[n,'up']]).map(a=>promisify(execFile)(process.execPath,[new URL(import.meta.url).pathname,...a])));out.forEach((o,i)=>console.log(`Уровень ${(i>>1)+1}${i%2?', все улучшения':''}\n${o.stdout}`));process.exit()}
const BOSS=[,'Boss','Mayor','Hunter','Director','Ufo'][LEVEL],FOES=[,['Spirit','Orb'],['CitySpirit','Trash'],['Robot','Net'],['Machine','Shot','Trash','Accountant'],['Alien','Worm','Shot','Generator']][LEVEL],HELPER=[,'Resident','Citizen','Prisoner','Citizen','Citizen'][LEVEL];
const isBeaten=b=>!b.isVisible||b.animationName=='Down'||LEVEL==5&&R.pool.Invader.every(q=>q.wasSad);     // охотник после победы остаётся на сцене
const P=new URL('../',import.meta.url).pathname;
const L=JSON.parse(fs.readFileSync(P+'layouts/Layout '+LEVEL+'.json','utf8'));
class I{constructor(t,w,p={},tags=''){this.t=t;Object.assign(this,{x:w.x,y:w.y,width:w.width,height:w.height,opacity:1,isVisible:true,angle:0,animationName:p['initial-animation']||'',text:'',_g:tags.split(' '),behaviors:{},uid:I.n=(I.n||0)+1})}
setPosition(x,y){this.x=x;this.y=y}setSize(w,h){this.width=w;this.height=h}setAnimation(a){this.animationName=a}addChild(){}moveToLayer(){}hasTags(t){return this._g.includes(t)}typewriterText(t){this.text=t}destroy(){this.dead=1;const a=R.pool[this.t];a.splice(a.indexOf(this),1)}}
let R,cb;globalThis.runOnStartup=f=>cb=f;
await import(P+'scripts/main.js');
const{clearCheckpoint}=await import(P+'scripts/checkpoint.js');
function make(){clearCheckpoint();const h={},lh={};const pool={};
const size={};for(const l of L.layers)for(const i of l.instances)size[i.type]??={width:Math.abs(i.world.width),height:i.world.height};
R={pool,dt:1/60,viewportWidth:854,keys:new Set(),m:{down:false,x:0,y:0},restarted:0,
objects:new Proxy({},{get:(_,n)=>({getFirstInstance:()=>pool[n]?.[0]??null,getAllInstances:()=>[...(pool[n]||[])],createInstance:(l,x,y)=>{const q=size[n],i=new I(n,{x,y,width:q.width,height:q.height});(pool[n]??=[]).push(i);return i}})}),
keyboard:{isKeyDown:k=>R.keys.has(k)},mouse:{isMouseButtonDown:()=>R.m.down,getMouseX:l=>l=='HUD'?-999:R.m.x,getMouseY:l=>l=='HUD'?-999:R.m.y},
layout:{getLayer:n=>n,name:'Layout '+LEVEL,width:L.width,height:480,scrollX:427,scrollTo(x){this.scrollX=Math.max(427,Math.min(L.width-427,x))}},
gameTime:0,storage:{getItem:async k=>k=='goods'&&process.argv[3]=='up'?{owned:['quick','wide','life','bubble','agile','plush'],worn:{pet:'plush'}}:null,setItem:async()=>{}},getLayout:n=>({addEventListener:(e,f)=>{if(n=='Layout '+LEVEL)lh[e]=f}}),addEventListener:(e,f)=>h[e]=f,goToLayout:()=>R.restarted++,callFunction(){}};
for(const l of L.layers)for(const i of l.instances){(pool[i.type]??=[]).push(new I(i.type,i.world,i.properties,i.tags))}
pool.Ghost[0].behaviors['8Direction']={vectorX:0,vectorY:0,isEnabled:true};
cb(R);h.beforeprojectstart();lh.beforelayoutstart();if(LEVEL==1&&R.pool.TitleName[0].isVisible){h.tick();R.keys.add('Enter');h.tick();return make()}return h}
make();await new Promise(r=>setTimeout(r,20));       // покупки читаются из хранилища один раз
function run(bot,max=400){const h=make();const g=R.pool.Ghost[0],mv=g.behaviors['8Direction'];const life=()=>R.pool.Life.filter((l,i)=>l.opacity>0.99).length;
let t=0,hits=[],prev=life(),bossAt=null,bossDead=null,maxX=0;
for(;t<max&&!R.restarted;t+=R.dt){R.keys.clear();R.m.down=false;const[dx,dy]=bot(g,R,t);if(LEVEL>2&&t>.2&&t<.3)R.keys.add('Enter');     // сцену в начале пропускаем

if(mv.isEnabled){const n=Math.hypot(dx,dy)||1;for(const[a,d]of[['vectorX',dx/n],['vectorY',dy/n]]){if(d)mv[a]+=Math.sign(d*260-mv[a])*Math.min(Math.abs(d*260-mv[a]),500*R.dt*(Math.sign(d)!=Math.sign(mv[a])?1.7:1));else mv[a]-=Math.sign(mv[a])*Math.min(Math.abs(mv[a]),350*R.dt)}
if(dx<0)R.keys.add('KeyA');if(dx>0)R.keys.add('KeyD');
g.x=Math.max(48,Math.min(L.width-48,g.x+mv.vectorX*R.dt));g.y=Math.max(48,Math.min(432,g.y+mv.vectorY*R.dt))}
if(ONLY_BOSS&&t<1){g.x=R.pool[BOSS][0].x-850;for(const q of[...R.pool.Shutter||[],...R.pool.Barrier||[]])q.x=1e6}
for(const q of R.pool.Invader||[])q.wasSad||=q.animationName.endsWith('Sad');if(ONLY_BOSS&&bossDead)return{won:true,t,hits,bossT:bossDead-bossAt,bossHits:hits.length};
h.tick();const n=life();if(n<prev)hits.push(Math.round(g.x));prev=n;maxX=Math.max(maxX,g.x);
const b=R.pool[BOSS][0];if(!bossAt&&g.x>b.x-600)bossAt=t;if(!bossDead&&isBeaten(b))bossDead=t;
if(R.pool.EndTitle[0].opacity>=1)return{won:true,t,hits,bossT:bossDead-bossAt,bossHits:hits.filter(x=>x>R.pool[BOSS][0].x-700).length}}
return{won:false,t,hits,maxX:Math.round(maxX),bossT:bossDead&&bossDead-bossAt,reached:!!bossAt}}
// боты
const nearest=(g,R,rad)=>{let b=null,d=rad;for(const n of FOES)for(const s of R.pool[n]||[]){if(s.opacity<.5||s.x<0||!s.isVisible||s.y>435&&n!='Worm'||s.y>600||s.animationName=='Off')continue;const p=n=='Worm'?{x:s.x,y:s.y-228}:n=='Generator'?{x:s.x,y:s.y-86,fixed:1}:s,q=Math.hypot(p.x-g.x,p.y-g.y);if(q<d){d=q;b=p}}return[b,d]};
const top=(g)=>[1,g.y>55?-1:0];
const bottom=(g)=>[1,g.y<425?1:0];
const middle=(g)=>[1,g.y>215?-1:g.y<195?1:0];
const shooter=(skill,lane0,ducks=false)=>{let duck=0;let react=0,tgt=null;return(g,R,t)=>{if(ducks&&R.pool.CrowSign?.[0].isVisible)duck=t+3;if(LEVEL==3&&isBeaten(R.pool.Hunter[0])){const q=R.pool.Remote[0];if(t%1<.1)R.keys.add('KeyE');return[Math.abs(q.x-g.x)>30?q.x-g.x:0,g.y<300?1:0]}
if(LEVEL>3&&isBeaten(R.pool[BOSS][0])){if(R.pool.Ignite[0].isVisible&&t%1<.1)R.keys.add('KeyE')}
const part=LEVEL==4&&!ONLY_BOSS&&R.pool.Part.filter(p=>p.hasTags('world')&&p.isVisible).sort((a,b)=>a.x-b.x)[0];      // деталь ракеты открывает ворота
const lane=part&&Math.abs(part.x-g.x)<500?part.y:t<duck?340:lane0;const crew=LEVEL==5&&R.pool.Ufo[0].animationName=='Wreck'&&R.pool.Invader.filter(q=>!q.wasSad)[0],boss=crew||R.pool[BOSS][0],atBoss=!isBeaten(boss)&&g.x>boss.x-620;let[b,d]=nearest(g,R,atBoss?140:430);
if(b?.x!==tgt?.x||b?.y!==tgt?.y){if(!b||!tgt||Math.hypot(b.x-tgt.x,b.y-tgt.y)>40)react=t+skill;tgt=b&&{x:b.x,y:b.y}}
const aim=b||(atBoss?boss:null);if(aim&&(t>react||!b)){R.m.down=true;const e=skill*60;R.m.x=aim.x+(Math.random()-.5)*e;R.m.y=aim.y+(Math.random()-.5)*e}
let dx=1,dy=0;if(atBoss){const far=boss.x-g.x;dx=far<330?-1:far>420?1:0;const a=boss.animationName=='Angry';dy=a?(g.y>240?1:-1)*(Math.abs(g.y-240)<150?1:0):Math.sin(t*1.7)}
else{if(b&&d<150&&!b.fixed){dx=b.x>g.x?-1:1;dy=b.y>g.y?-1:1}else{dy=g.y>lane+15?-1:g.y<lane-15?1:0;if(part&&part.x-g.x<30)dx=Math.sign(part.x-g.x)}
const r=R.pool[HELPER].find(r=>Math.abs(r.x-g.x)<120&&!r.animationName.endsWith('Evil'));if(r&&Math.random()<.05)R.keys.add('KeyE')}
return[dx,dy]}};
const N=40,stat=(n,mk,k=N)=>{const r=Array.from({length:k},()=>run(mk()));const w=r.filter(x=>x.won);const av=a=>a.length?(a.reduce((p,q)=>p+q,0)/a.length).toFixed(1):'-';
console.log(n.padEnd(26),'побед',w.length+'/'+k,'| ударов',av(r.map(x=>x.hits.length)),'| до босса',r.filter(x=>x.won||x.reached).length,'| бой, с',av(w.map(x=>x.bossT)),'| удары босса',av(w.map(x=>x.bossHits)),'| время',av(w.map(x=>x.t)),'| гибель x',av(r.filter(x=>!x.won).map(x=>x.maxX)))};
if(!ONLY_BOSS){stat('верхом без стрельбы',()=>top);stat('низом без стрельбы',()=>bottom);stat('серединой без стрельбы',()=>middle)}
stat('слабый стрелок 0.8с',()=>shooter(.8,150));stat('средний 0.45с',()=>shooter(.45,150));stat('хороший 0.2с',()=>shooter(.2,150));stat('хороший, верхом',()=>shooter(.2,55));

stat('слабый, снижается от ворон',()=>shooter(.8,150,true));stat('слабый, по низу',()=>shooter(.8,340));