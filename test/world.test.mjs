import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {chapters,branches,feats,maps,dirs} from '../dist/world.js';

function reachable(map,start) {
  const seen=new Set(),pending=[start];
  while(pending.length){
    const [x,y]=pending.pop(), key=x+','+y;
    if(seen.has(key)||map.blocked[y]?.[x]!==false||map.people.some(p=>p.x===x&&p.y===y))continue;
    seen.add(key);
    for(const [dx,dy] of Object.values(dirs))pending.push([x+dx,y+dy]);
  }
  return seen;
}
test('Hobbiton conecta las dos puertas y el puente oriental',()=>{
  const seen=reachable(maps.shire,[16,5]);
  for(const key of Object.keys(maps.shire.doors))assert(seen.has(key),key);
  for(const id of ['bag-end','green-dragon'])assert(reachable(maps[id],[8,7]).has('8,9'),id);
  assert(reachable(maps['bag-end'],[8,7]).has('11,6'),'Gandalf queda a un paso');
});
test('todos los destinos y encuentros son accesibles desde su entrada',()=>{
  for(const r of [...chapters.slice(1),...branches]){
    const [id,,,,,,,enemy,npc,anchor]=r;
    const map=maps[id],seen=reachable(map,[2,12]);
    assert(seen.has(map.exit.join(',')),id);
    assert(seen.has('2,13'),id);
    if(anchor)assert.equal(map.doors['2,13'][0],anchor);
    if(enemy!=null){
      assert.equal(map.challenge.id,enemy);
      assert(seen.has(map.trail[map.challenge.index+2].join(',')),id);
    }
    if(npc){
      const person=map.people.find(p=>p.name===npc);
      assert(seen.has(person.x+','+(person.y+1)),id);
    }
  }
  assert.equal(feats.length,8);
});
test('cada portal termina en suelo transitable y cada zona carga su arte',async()=>{
  for(const map of Object.values(maps)){
    for(const portal of Object.values(map.doors)){
      if(!portal)continue;
      const [to,x,y,dir]=portal;
      assert.equal(maps[to].blocked[y]?.[x],false,to);
      assert(Object.hasOwn(dirs,dir),dir);
    }
    await access(new URL('../dist/assets/'+map.id+'.webp',import.meta.url));
  }
});
