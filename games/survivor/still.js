const Sim=require('./js/logic.js'), D=require('./js/data.js');
for(const w of D.WEAPON_IDS){ const s=new Sim({seed:11,god:true,startWeapon:w}); const marks=[]; 
  for(let i=0;i<60*120;i++){ if(s.state==='levelup'){ const o=s.choices.map((x,j)=>({j,sc:x.kind==='evolve'?5:x.kind==='weapon'?(x.isNew?3:4):x.kind==='passive'?(x.isNew?2:3):0})).sort((a,b)=>b.sc-a.sc); s.choose(o[0].j); } s.step(1/60,{}); s.events.length=0; if(i%(60*30)===60*30-1) marks.push(`t${(i+1)/60}: lvl ${s.level} kills ${s.kills} alive ${s.enemies.length}`); }
  console.log(w.padEnd(9),marks.join(' | ')); }
