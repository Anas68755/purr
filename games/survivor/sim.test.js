const Sim=require('./js/logic.js'), D=require('./js/data.js');
let fail=0; const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+'  '+m); if(!c) fail++;};
function bot(s){ const p=s.p; let ax=0,ay=0,n=0; for(const e of s.enemies){ if(e.dead) continue; const dx=p.x-e.x,dy=p.y-e.y,d2=dx*dx+dy*dy; if(d2<140*140&&d2>1){ const k=1/d2; ax+=dx*k*140; ay+=dy*k*140; n++; } } ax+= Math.cos(s.t*0.7)*0.25; ay+=Math.sin(s.t*0.7)*0.25; return {mx:ax,my:ay,dash:n>6&&s.t%3<0.02,nova:s.nova>=50}; }
function run(s,secs,opts){ const dt=1/60; opts=opts||{}; for(let i=0;i<secs*60;i++){ if(s.state==='levelup'){ s.choose(Math.floor(s.rand()*3)); } if(s.state==='dead'||s.state==='victory') break; s.step(dt,bot(s)); if(opts.every) opts.every(s); s.events.length=0; if(isNaN(s.p.x)||isNaN(s.p.hp)) throw new Error('NaN at '+s.t); } }
const hash=s=>[s.kills,s.level,Math.round(s.p.x),Math.round(s.p.y),s.enemies.length,Math.round(s.p.hp),s.souls,s.weapons.map(w=>w.id+w.lv).join()].join('|');
// 1 basic
let s=new Sim({seed:1,god:true}); run(s,60); ok(s.kills>50&&s.level>=3,'60s run: '+s.kills+' kills, level '+s.level+', '+s.enemies.length+' enemies alive'); ok(s.weapons.length>=1&&s.state==='play','weapons '+s.weapons.map(w=>w.id+w.lv).join(',')+', state '+s.state);
// 2 determinism
let a=new Sim({seed:42,god:true}),b=new Sim({seed:42,god:true}),c=new Sim({seed:43,god:true}); run(a,90);run(b,90);run(c,90); ok(hash(a)===hash(b),'same seed => identical run ('+hash(a)+')'); ok(hash(a)!==hash(c),'different seed => different run');
// 3 level choices
s=new Sim({seed:5,god:true,startWeapon:'claws'}); s.addXp(15.9*1000); ok(s.pending>3,'big xp gives several level-ups ('+s.pending+')'); s.step(1/60,{}); ok(s.state==='levelup'&&s.choices.length===3,'level-up opens 3 choices'); const kinds=s.choices.map(c=>c.kind+':'+(c.id||'')).join(' '); ok(true,'choices: '+kinds);
const before=s.pending; ok(s.reroll()&&s.rerolls===0,'reroll uses the free reroll'); ok(!s.reroll(),'no rerolls left'); s.choose(0); ok(s.pending===before-1&&(s.state==='levelup'||s.state==='play'),'choosing consumes one pending level');
let guard=0; while(s.state==='levelup'&&guard++<80) s.choose(0); ok(s.state==='play','all pending levels can be resolved'); ok(s.weapons.length<=6&&Object.keys(s.passives).length<=6,'slot limits respected ('+s.weapons.length+' weapons, '+Object.keys(s.passives).length+' passives)');
ok(s.weapons.every(w=>w.lv<=6)&&Object.values(s.passives).every(v=>v<=5),'levels capped (6 weapons / 5 passives)');
// 4 weapon stats scale
s=new Sim({seed:1}); const w=s.findW('bolt'); const l1=s.wstats(w); w.lv=6; const l6=s.wstats(w); ok(l6.count===3&&l6.pierce===3&&l6.dmg>l1.dmg,'bolt level 6 stronger (count '+l1.count+'->'+l6.count+', dmg '+l1.dmg+'->'+l6.dmg+')');
// 5 evolution
s=new Sim({seed:3,startWeapon:'claws'}); s.findW('claws').lv=6; s.passives.might=1; s.recalc(); s.addXp(1000); s.step(1/60,{}); ok(s.choices.some(c=>c.kind==='evolve'&&c.id==='claws'),'evolve offered with max weapon + paired passive'); s.choose(s.choices.findIndex(c=>c.kind==='evolve')); ok(s.findW('claws').evo&&s.wstats(s.findW('claws')).arc>6,'claws evolved to Reaper Scythe (full circle)');
s=new Sim({seed:3,startWeapon:'claws'}); s.findW('claws').lv=6; s.addXp(1000); s.step(1/60,{}); ok(!s.choices.some(c=>c.kind==='evolve'),'no evolve without the paired passive');
// 6 weapons deal damage
for(const id of D.WEAPON_IDS){ s=new Sim({seed:7,startWeapon:id,god:true}); s.p.x=0;s.p.y=0; for(let i=0;i<12;i++) s.enemies.push(s.makeEnemy('slime',30+i*3,(i%4)*8-12)); s.nextElite=1e9; s.spawnAcc=-1e9; let hp0=s.enemies.reduce((a,e)=>a+e.hp,0); for(let i=0;i<60*6;i++){ s.step(1/60,{}); s.events.length=0; if(s.state==='levelup') s.choose(0);} const hp1=s.enemies.filter(e=>!e.dead).reduce((a,e)=>a+e.hp,0); ok(s.kills>0||hp1<hp0,id+' damages enemies ('+s.kills+' kills in 6s)'); }
// 7 boss & stages & victory
s=new Sim({seed:9,god:true}); let bosses=[],stages=[],won=false; const dt=1/60;
for(let i=0;i<60*600&&!won;i++){ if(s.state==='levelup') s.choose(0); s.step(dt,bot(s)); for(const e of s.events){ if(e.e==='bossWarn') bosses.push(e.boss); if(e.e==='stage') stages.push(e.stage); if(e.e==='victory') won=true; } s.events.length=0; if(s.boss&&s.boss.hp>1&&s.stageT>D.STAGE_LEN+2){ s.boss.hp=1; s.hurtEnemy(s.boss,5,0,0,0); } if(s.stageT<D.STAGE_LEN&&s.state==='play') s.stageT+= dt*4; }
ok(bosses.join()==='broodmother,gravelord,king','three bosses in order: '+bosses.join()); ok(stages.join()==='0,1,2','three stages: '+stages.join()); ok(won&&s.state==='victory','victory reached after the final boss'); ok(s.bossesKilled===3,'3 bosses killed'); const sm=s.summary(true); ok(sm.bonus===40+120&&sm.total>=sm.souls+160,'summary bonus: '+JSON.stringify(sm));
// 8 boss abilities
s=new Sim({seed:2,god:true,stage:0}); s.stageT=D.STAGE_LEN; const seen=new Set(); for(let i=0;i<60*30;i++){ s.step(1/60,{}); for(const e of s.events) if(e.e==='bossAct') seen.add(e.id); s.events.length=0; } ok(seen.has('web')&&seen.has('brood'),'Broodmother uses web + brood ('+[...seen]+')');
s=new Sim({seed:2,god:true,stage:1}); s.stageT=D.STAGE_LEN; const seen2=new Set(); for(let i=0;i<60*30;i++){ s.step(1/60,{}); for(const e of s.events) if(e.e==='bossAct') seen2.add(e.id); s.events.length=0; } ok(seen2.has('slam')&&seen2.has('wail'),'Gravelord uses slam + wail ('+[...seen2]+')');
s=new Sim({seed:2,god:true,stage:2}); s.stageT=D.STAGE_LEN; const seen3=new Set(); for(let i=0;i<60*40;i++){ s.step(1/60,{}); for(const e of s.events) if(e.e==='bossAct') seen3.add(e.id); s.events.length=0; } ok(seen3.has('charge')&&seen3.has('guard')&&seen3.has('volley'),'King uses charge + guard + volley ('+[...seen3]+')');
// 9 death & revive & meta
s=new Sim({seed:4}); s.p.hp=1; s.hurtPlayer(50); ok(s.state==='dead','death at 0 hp'); s=new Sim({seed:4,meta:{revive:1,hp:50}}); ok(s.p.maxHp===150&&s.p.hp===150,'altar max HP +50 applied'); s.p.hp=1; s.hurtPlayer(500); ok(s.state==='play'&&s.p.hp===75&&s.revives===0,'revive restores 50% HP'); s.hurtPlayer(500); s.p.inv=0; s.hurtPlayer(500); ok(s.state==='dead','second death is final');
s=new Sim({seed:4,meta:{might:0.25,speed:0.2,xp:0.3,magnet:0.3,greed:0.5,reroll:2}}); ok(Math.abs(s.might-1.25)<1e-9&&Math.abs(s.speed-85*1.2)<1e-6&&Math.abs(s.xpMul-1.3)<1e-9&&s.rerolls===3&&Math.abs(s.soulMul-1.5)<1e-9,'altar bonuses (might/speed/xp/greed/reroll) applied');
// 10 dash, nova, pickups
s=new Sim({seed:6,god:true}); s.step(1/60,{mx:1,my:0,dash:true}); ok(s.p.dashT>0&&s.p.inv>0&&s.dashes===1,'dash gives i-frames'); const x0=s.p.x; for(let i=0;i<20;i++) s.step(1/60,{mx:1}); ok(s.p.x>x0+20,'moves right'); s.step(1/60,{dash:true}); ok(s.dashes===1,'dash on cooldown');
s=new Sim({seed:6,god:true}); for(let i=0;i<10;i++) s.enemies.push(s.makeEnemy('slime',20+i*4,0)); s.nova=50; s.spawnAcc=-1e9; s.step(1/60,{nova:true}); ok(s.nova===0&&s.enemies.filter(e=>!e.dead).length<10,'nova clears weak enemies and resets charge'); s.step(1/60,{nova:true}); ok(s.nova<50,'nova needs charge');
s=new Sim({seed:6}); s.pick.push({t:'coin',x:0,y:0},{t:'potion',x:0,y:0}); s.p.hp=20; s.step(1/60,{}); ok(s.souls===1&&s.p.hp>40,'coin gives a soul, potion heals');
s=new Sim({seed:6}); s.gems.push({x:200,y:0,v:3,tier:0,mag:false}); s.gems.push({x:10,y:0,v:3,tier:0,mag:false}); for(let i=0;i<120;i++) s.step(1/60,{}); ok(s.xp>0||s.level>1,'gems in magnet range are collected');
// 11 performance with a big horde
s=new Sim({seed:8,god:true}); for(let i=0;i<300;i++) s.enemies.push(s.makeEnemy(['slime','bat','spider','ghost'][i%4],(Math.random()-0.5)*500,(Math.random()-0.5)*500)); for(let k=0;k<3;k++) { s.addWeapon(['claws','skulls','bone','miasma','lightning'][k]); } s.spawnAcc=-1e9; s.nextElite=1e9;
const t0=process.hrtime.bigint(); let n=0; for(let i=0;i<600;i++){ s.step(1/60,{mx:Math.cos(i/50),my:Math.sin(i/50)}); s.events.length=0; if(s.state==='levelup') s.choose(0); n++; while(s.enemies.length<300) s.enemies.push(s.makeEnemy('slime',(Math.random()-0.5)*500,(Math.random()-0.5)*500)); }
const ms=Number(process.hrtime.bigint()-t0)/1e6/n; ok(ms<6,'300 enemies + 4 weapons: '+ms.toFixed(2)+' ms per step (budget 16.6 ms at 60fps)');
console.log(fail?fail+' FAILED':'ALL PASSED'); process.exit(fail?1:0);
