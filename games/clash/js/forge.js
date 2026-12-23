// Hero Forge: battle stars give ore; ore buys and upgrades hero gear. Each hero wears one piece.
// hp / dmg are bonuses per gear level; ab is an ability bonus per gear level.
const GEAR={
ki:[{id:'fist',e:'🥊',n:'Iron Gauntlet',dmg:.10,d:l=>`+${10*l}% damage`},
 {id:'plate',e:'🛡️',n:'Royal Plate',hp:.12,d:l=>`+${12*l}% health`},
 {id:'horn',e:'📯',n:'War Horn',ab:1,d:l=>`Rage also boosts troops within ${2+l} tiles`}],
aq:[{id:'quiver',e:'🏹',n:'Sharp Quiver',dmg:.10,d:l=>`+${10*l}% damage`},
 {id:'mail',e:'🧥',n:'Elven Mail',hp:.14,d:l=>`+${14*l}% health`},
 {id:'mirror',e:'🪞',n:'Mirror Charm',ab:1,d:l=>`Royal Cloak summons ${l} more archer${l>1?'s':''}`}]};
const GMAX=5,gearCost=l=>[5,8,12,18,25][l];          // cost to go from level l to l+1
function gearSave(){S.ore=S.ore||0;S.gear=S.gear||{};for(const k in GEAR)S.gear[k]=S.gear[k]||{lv:{},on:null};return S.gear}
// the piece a hero is wearing, with its level, or null
function worn(k){if(!GEAR[k])return null;const g=gearSave()[k],it=GEAR[k].find(i=>i.id==g.on);return it?{it,l:g.lv[it.id]||0}:null}
function gearUp(u){const w=worn(u.k);if(!w)return u;if(w.it.hp){u.hp=u.mhp=Math.round(u.mhp*(1+w.it.hp*w.l))}if(w.it.dmg)u.dm=1+w.it.dmg*w.l;return u}
function gearAbility(B,u){const w=worn(u.k);if(!w||!w.it.ab)return;
if(u.k=='ki')B.tr.forEach(v=>{if(v!==u&&Math.hypot(v.x-u.x,v.y-u.y)<2+w.l)v.rage=8});
else for(let i=0;i<w.l;i++)B.tr.push(mkU('ar',u.x+Math.cos(i*1.3+1)*1.2,u.y+Math.sin(i*1.3+1)*1.2,S.tl.ar||0))}
function oreEnd(stars){gearSave();const n=stars+(stars==3?2:0);S.ore+=n;return n}
function forge(){closeP();const G=gearSave();let h=`<h3>⚒️ Hero Forge</h3><p>⛏️ Ore: ${S.ore}. Win stars in battle to earn more (3 stars pays a bonus).</p>`;
for(const k in GEAR){h+=`<p><b>${TR[k].n}</b>${th()<TR[k].unl?` (Town Hall ${TR[k].unl})`:''}</p>`;
GEAR[k].forEach(it=>{const l=G[k].lv[it.id]||0,c=gearCost(l),on=G[k].on==it.id,lock=th()<TR[k].unl;
h+=`<div class=r><span>${it.e} ${it.n} <small>${l?'Lv '+l+' · '+it.d(l):it.d(1)}</small></span><span>${l?`<button ${on?'disabled':''} onclick="wear('${k}','${it.id}')">${on?'✔':'Equip'}</button> `:''}<button ${lock||l>=GMAX||S.ore<c?'disabled':''} onclick="craft('${k}','${it.id}')">${l>=GMAX?'Max':(l?'⬆ ':'⚒️ ')+c+'⛏️'}</button></span></div>`})}
P(h+'<button onclick="closeP()">Close</button>')}
function craft(k,id){const g=gearSave()[k],l=g.lv[id]||0;if(th()<TR[k].unl||l>=GMAX||S.ore<gearCost(l))return;S.ore-=gearCost(l);g.lv[id]=l+1;if(!g.on)g.on=id;snd('place');save();forge()}
function wear(k,id){const g=gearSave()[k];if(!g.lv[id])return;g.on=id;snd('click');save();forge()}
