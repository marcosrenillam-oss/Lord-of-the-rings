import {readFile} from 'node:fs/promises';
import {buildTiledMaps} from '../tools/build-maps.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters,branches,feats,maps,dirs,canWalk,openGround,findPath,portalAt} from '../dist/world.js';

test('La Comarca tiene río, puente, terreno libre y puertas utilizables',()=>{
  const map=maps.shire;
  assert.equal(map.cells[10][33],'water');
  assert.equal(canWalk(map,33,10),false);
  assert.equal(map.cells[11][33],'bridge');
  assert.equal(canWalk(map,33,11),true);
  assert.equal(canWalk(map,17,5),false,'la fachada tiene volumen');
  assert.equal(canWalk(map,17,8),true,'el exterior es explorable');
  assert.equal(canWalk(map,15,9),false,'Sam ocupa su casilla');
  assert.equal(canWalk(map,5,19),false,'la valla bloquea su casilla');
  assert(findPath(map,[17,10],[36,11]).some(([x,y])=>map.cells[y][x]==='bridge'));
});

test('en los interiores el suelo, el mobiliario y el umbral son capas distintas',()=>{
  for(const id of ['bag-end','green-dragon']){
    const room=maps[id];
    assert.equal(room.cells[9][9],'wood');
    assert.equal(room.cells[10][9],'threshold');
    assert.equal(portalAt(room,9,10,'s').target[0],'shire');
    assert(!portalAt(room,9,10,'a'));
    assert(room.props.some(p=>p.art==='doorframe'));
  }
  assert.equal(canWalk(maps['bag-end'],8,6),false,'la mesa bloquea el paso');
  assert(findPath(maps['bag-end'],[9,9],[11,6]).length,'Gandalf queda a un paso');
});

test('la campaña y las rutas secundarias tienen terreno propio y encuentros accesibles',()=>{
  for(const [id] of [...chapters.slice(1),...branches]){
    const map=maps[id],start=map.spawn.slice(0,2);
    assert(openGround(id,...start),id);
    assert(map.cells.length===map.h&&map.props.length>=3,id);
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
test('cada portal termina en suelo transitable',()=>{
  for(const map of Object.values(maps)){
    for(const [position,gate] of Object.entries(map.doors)){
      const [x,y]=position.split(',').map(Number),[dx,dy]=dirs[gate.dir];
      assert(findPath(map,map.spawn.slice(0,2),[x-dx,y-dy]).length,gate.name);
      const [to,tx,ty,dir]=gate.target;
      assert(openGround(to,tx,ty),to);
      assert(Object.hasOwn(dirs,dir),dir);
    }
  }
});

test('la compilación del editor coincide con los mapas publicados',async()=>{
  const generated=await readFile(new URL('../dist/tiled-levels.js',import.meta.url),'utf8');
  assert.equal(await buildTiledMaps(),generated);
});
