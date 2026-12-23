const Sim=require('./js/logic.js'), D=require('./js/data.js');
function bot(s){ const p=s.p; let ax=0,ay=0,n=0,close=0; for(const e of s.enemies){ if(e.dead) continue; const dx=p.x-e.x,dy=p.y-e.y,d2=dx*dx+dy*dy; if(d2<150*150&&d2>1){ const k=1/d2; ax+=dx*k*150; ay+=dy*k*150; n++; if(d2<40*40) close++; } }
  for(const e of s.eproj){ const dx=p.x-e.x,dy=p.y-e.y,d2=dx*dx+dy*dy; if(d2<60*60&&d2>1){ ax+=dx/d2*60*1.5; ay+=dy/d2*60*1.5; } }
  let best=null,bd=220*220; for(const g of s.gems){ const d2=(g.x-p.x)**2+(g.y-p.y)**2; if(d2<bd){bd=d2;best=g;} } for(const k of s.pick){ const d2=(k.x-p.x)**2+(k.y-p.y)**2; if(d2<bd&&k.t!=='coin'||d2<bd*0.5){bd=d2;best=k;} }
  if(best&&close<2){ const dx=best.x-p.x,dy=best.y-p.y,d=Math.hypot(dx,dy)||1; ax+=dx/d*0.9; ay+=dy/d*0.9; }
  ax+=Math.cos(s.t*0.6)*0.2; ay+=Math.sin(s.t*0.6)*0.2;
  return {mx:ax,my:ay,dash:close>=3&&s.p.dashCd<=0,nova:s.nova>=50}; }
function playRun(seed,startWeapon,meta,maxSecs){ const s=new Sim({seed,startWeapon,meta}); const dt=1/60; const lv=[]; let nextMark=30;
  for(let i=0;i<60*(maxSecs||900);i++){ if(s.state==='levelup'){ const c=s.choices; let pick=0; // prefer evolve, then weapon upgrades, then passives
      const order=c.map((x,j)=>({j,sc:x.kind==='evolve'?5:x.kind==='weapon'?(x.isNew?3:4):x.kind==='passive'?(x.isNew?2:3):0})).sort((a,b)=>b.sc-a.sc); s.choose(order[0].j); continue; }
    if(s.state==='dead'||s.state==='victory') break; s.step(dt,bot(s)); s.events.length=0; if(s.t>=nextMark){ lv.push(s.level); nextMark+=30; } }
  return {state:s.state,t:s.t,stage:s.stage,level:s.level,kills:s.kills,souls:s.souls,weapons:s.weapons.map(w=>w.id+w.lv).join(','),lv}; }
module.exports={playRun,bot};
if(require.main===module){ const W=D.WEAPON_IDS; const rows=[]; for(const w of W){ for(const seed of [1,2,3]){ const r=playRun(seed,w); rows.push(r); console.log(w.padEnd(9),'seed',seed,r.state.padEnd(8),'t='+r.t.toFixed(0).padStart(3),'stage',r.stage,'lvl',String(r.level).padStart(2),'kills',String(r.kills).padStart(4),'souls',r.souls,' lv@30s:',r.lv.slice(0,6).join(',')); } }
  const won=rows.filter(r=>r.state==='victory').length, died=rows.filter(r=>r.state==='dead'); console.log('victories',won,'/',rows.length,' deaths at stages:',died.map(r=>r.stage+':'+r.t.toFixed(0)).join(' ')); }
