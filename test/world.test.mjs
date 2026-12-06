import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {chapters,branches,feats,maps,dirs,canWalk,openGround,findPath,portalAt} from '../dist/world.js';

test('la Comarca conecta las dos puertas y el puente oriental',()=>{
  const map=maps.shire;
  for(const [position,gate] of Object.entries(map.doors)){
    const [x,y]=position.split(',').map(Number),[dx,dy]=dirs[gate.dir];
    assert(findPath(map,map.spawn.slice(0,2),[x-dx,y-dy]).length,gate.name);
  }
  assert.equal(canWalk(map,14,9),false,'El tronco del árbol bloquea el paso');
  assert.equal(canWalk(map,29,6),false,'El río bloquea el paso');
  assert.equal(canWalk(map,18,6),false,'Sam bloquea su propia casilla');
  assert.equal(canWalk(map,18,7),true,'Hay suelo abierto junto a Sam');
  for(const id of ['bag-end','green-dragon']){
    const room=maps[id];
    assert.equal(canWalk(room,8,8),false,'El umbral queda antes de la pared');
    assert.equal(portalAt(room,8,8,'s').target[0],'shire');
  }
  assert(findPath(maps['bag-end'],[8,7],[11,6]).length,'Gandalf queda a un paso');
});

test('la campaña y las rutas secundarias tienen puertas, espacio abierto y encuentros accesibles',()=>{
  for(const [id] of [...chapters.slice(1),...branches]){
    const map=maps[id],start=map.spawn.slice(0,2);
    assert(openGround(id,...start),id);
    const open=map.blocked.flatMap((row,y)=>row.map((_,x)=>[x,y]).filter(pos=>canWalk(map,...pos)));
    assert(open.filter(pos=>findPath(map,start,pos).length).length>=50,id);
    if(map.challenge){
      assert(map.challenge.patrol.length>=2,id);
      for(const pos of map.challenge.patrol)assert(findPath(map,start,pos).length,id);
    }
    for(const npc of map.people.filter(p=>p.region))assert(Object.values(dirs).some(([dx,dy])=>findPath(map,start,[npc.x+dx,npc.y+dy]).length),id);
  }
  for(const [id,,,,,,,,,anchor] of branches)assert(Object.values(maps[anchor].doors).some(gate=>gate.target[0]===id),id);
  assert.equal(feats.length,8);
});
test('cada portal termina en suelo transitable y cada zona carga su arte',async()=>{
  for(const map of Object.values(maps)){
    for(const [position,gate] of Object.entries(map.doors)){
      const [x,y]=position.split(',').map(Number),[dx,dy]=dirs[gate.dir];
      assert(findPath(map,map.spawn.slice(0,2),[x-dx,y-dy]).length,gate.name);
      const [to,tx,ty,dir]=gate.target;
      assert(openGround(to,tx,ty),to);
      assert(Object.hasOwn(dirs,dir),dir);
    }
    await access(new URL('../dist/assets/'+map.id+'.webp',import.meta.url));
  }
});
