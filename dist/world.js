import {ground, sites} from './terrain.js';
import {buildShire, buildInterior, buildRegion} from './levels.js';

export const TILE = 32;
export const VIEW = { w: 576, h: 324 };
export const ZOOM = 1.43;
export const dirs = { s:[0,1,0], w:[0,-1,1], a:[-1,0,2], d:[1,0,3] };

export const chapters = [
  ['shire','La Comarca','Hobbiton',18,33,'#8e9255'],
  ['bree','Bree','El Póney Pisador',26,48,'#a88357','Umbral de Bree',0],
  ['rivendell','Rivendel','El consejo de Elrond',39,31,'#af9b77','El Concilio',null,'Elrond'],
  ['caradhras','Caradhras','El paso de la nieve',47,32,'#a4b7c0','Paso del Caradhras',2],
  ['moria','Moria','Khazad-dûm',46,42,'#667383','Puente de Khazad-dûm',4],
  ['lorien','Lothlórien','El Bosque Dorado',58,42,'#af944a','Refugio de Lothlórien',null,'Galadriel'],
  ['argonath','Argonath','Los pilares de los reyes',63,54,'#817e63','Pilares de los Reyes',null,'Aragorn'],
  ['rohan','Rohan','Edoras y el Abismo de Helm',49,61,'#bf9c51','Defensa de Rohan',0],
  ['isengard','Isengard','La torre de Orthanc',43,56,'#79775b','Caída de Orthanc',1],
  ['gondor','Minas Tirith','La Ciudad Blanca',61,81,'#ada598','Guardia de Gondor',2],
  ['marshes','Ciénagas de los Muertos','El camino de las luces',70,66,'#788465','Cruce de las Ciénagas',3],
  ['cirith','Cirith Ungol','El paso de la araña',75,81,'#797176','Paso de Cirith Ungol',5],
  ['mordor','Mordor','El Monte del Destino',88,76,'#8b4e3b','Fin del Anillo',2]
];
export const branches = [
  ['havens','Puertos Grises','Costa de Lindon',8,27,'#879d9c','La costa de Lindon',null,'Círdan','bree'],
  ['angmar','Angmar','Fortaleza del norte',36,10,'#8396a4','El camino del norte',7,null,'rivendell'],
  ['erebor','Erebor','La Montaña Solitaria',73,24,'#8b98a4','Memoria de Erebor',null,'Custodio','lorien'],
  ['anduin','Anduin','El valle del río',55,50,'#8c9060','Descenso del Anduin',0,null,'lorien'],
  ['emyn','Emyn Muil','El laberinto de piedra',67,60,'#a08765','Paso de Emyn Muil',3,null,'argonath'],
  ['rhun','Rhûn','El mar del Este',90,45,'#ad935b','El mar del Este',6,null,'rohan'],
  ['harad','Harad','Los puertos de Umbar',80,94,'#be915b','Los puertos de Umbar',1,null,'gondor']
];
export const regions = [...chapters,...branches];
export const feats = ['shire','rivendell','moria','lorien','rohan','isengard','gondor','mordor'];
export const foes = [
  ['Orco explorador',30,7,0],['Uruk-hai',39,8,1],['Nazgûl',46,10,2],['Gollum',31,7,3],
  ['Trol de las cavernas',44,9,0],['Araña gigante',39,9,3],['Huargo',34,8,0],['Jinete negro',48,10,2]
];

function floor(spans,w,h) {
  const blocked=Array.from({length:h},()=>Array(w).fill(true));
  for (const span of spans) {
    const [rows,columns]=span.split(':');
    const [top,bottom=top]=rows.split('-').map(Number);
    for(const range of columns.split(' ')){
      const [left,right=left]=range.split('-').map(Number);
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)blocked[y][x]=false;
    }
  }
  return blocked;
}

export function canWalk(map,x,y) {
  return map.blocked[y]?.[x]===false&&!map.people.some(person=>person.x===x&&person.y===y);
}
export function findPath(map,start,end) {
  const queue=[[start]];
  const seen=new Set([start.join(',')]);
  for(let i=0;i<queue.length;i++){
    const path=queue[i],[x,y]=path.at(-1);
    if(x===end[0]&&y===end[1])return path;
    for(const [dx,dy] of Object.values(dirs)){
      const pos=[x+dx,y+dy], key=pos.join(',');
      if(!seen.has(key)&&canWalk(map,...pos)) {seen.add(key);queue.push([...path,pos]);}
    }
  }
  return [];
}
function make(id,w,h,spans,spawn,people=[],doors={}) {
  return {id,w,h,blocked:floor(spans,w,h),spawn,people,doors};
}
const gate=(kind,name,target,dir)=>({kind,name,target,dir});
const room=(name,target,dir)=>gate('door',name,target,dir);
const road=(name,target,dir,requires)=>({...gate('road',name,target,dir),requires});
const shire=buildShire([
  {x:15,y:9,name:'Sam',look:'sam',face:0,walk:[[15,9],[15,10],[14,10],[14,9]]},
  {x:26,y:12,name:'Rosita',look:'rosie',face:2,walk:[[26,12],[25,12],[25,13],[26,13]]},
  {x:18,y:16,name:'Merry',look:'pippin',face:0,walk:[[18,16],[19,16],[19,17],[18,17]]},
  {x:23,y:22,name:'Molinero',look:'smith',face:1}
],{
  '17,6':room('Bolsón Cerrado',['bag-end',9,9,'w'],'w'),
  '7,14':room('El Dragón Verde',['green-dragon',9,9,'w'],'w'),
  '37,11':road('Bree',['bree',...sites.bree[0],'w'],'d','shire')
});
const bag=buildInterior('bag-end',[
  {x:11,y:5,name:'Gandalf',look:'gandalf',face:0},
  {x:14,y:7,name:'Escritorio'}
],{
  '9,10':room('Hobbiton',['shire',17,7,'s'],'s')
});
const inn=buildInterior('green-dragon',[
  {x:10,y:6,name:'Posadera',look:'keeper',face:0},
  {x:5,y:8,name:'Pippin',look:'pippin',face:3}
],{
  '9,10':room('Hobbiton',['shire',7,15,'s'],'s')
});
export const maps={shire,'bag-end':bag,'green-dragon':inn};

function outward(from,to) {
  const dx=to[0]-from[0],dy=to[1]-from[1];
  return Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
}
for (const [i,r] of regions.entries()) {
  const [id,,,,,color,,enemy,name]=r;
  if(id==='shire')continue;
  const [arrival,entrance,end,resident,beats]=sites[id];
  const [x,y,person,look]=resident;
  const cameFrom=i<chapters.length?chapters[i-1][0]:r[9];
  const next=chapters[i+1]?.[0];
  const backSite=sites[cameFrom];
  const back=backSite?[cameFrom,...backSite[0],'w']:['shire',36,11,'a'];
  const map=make(id,28,16,ground[id],[...arrival,'w'],[
    {x,y,name:person,look,face:0,rest:look==='stone',region:name===person?id:null}
  ],{
    [entrance.join(',')]:road(region(cameFrom)[1],back,outward(arrival,entrance))
  });
  if(end){
    const from=findPath(map,arrival,end).at(-2)??arrival;
    map.doors[end.join(',')]=road(region(next)[1],[next,...sites[next][0],'w'],outward(from,end),id);
  }
  if(beats){
    const patrol=findPath(map,beats[0],beats[1]);
    map.challenge={id:enemy,patrol};
  }
  map.color=color;
  maps[id]=map;
}

const sideRoads={
  havens:[5,9,'a'],
  angmar:[6,2,'a'],
  erebor:[11,13,'s'],
  anduin:[6,14,'s'],
  emyn:[21,12,'w'],
  rhun:[26,10,'d'],
  harad:[5,9,'a']
};
for(const [id,,,,,,,,,anchor] of branches){
  const [x,y,dir]=sideRoads[id];
  const map=maps[anchor],branch=maps[id];
  const [dx,dy]=dirs[dir];
  const approach=[x-dx,y-dy];
  if(!canWalk(map,...approach))continue;
  map.doors[x+','+y]=road(region(id)[1],[id,...branch.spawn],dir,anchor);
  const entry=branch.doors[sites[id][1].join(',')];
  entry.target=[anchor,...approach,dir];
}

for(const [id,map] of Object.entries(maps))if(!map.cells)buildRegion(map);

export function openGround(id,x,y){
  const map=maps[id];
  return canWalk(map,x,y)&&!map.doors[x+','+y];
}
export function portalAt(map,x,y,dir) {
  const gate=map.doors[x+','+y];
  return gate&&(gate.dir===dir||gate.kind==='road')?gate:null;
}
export function parent(region){ return ['bag-end','green-dragon'].includes(region)?'shire':region; }
export function region(id){return regions.find(item=>item[0]===parent(id));}
export function areaName(id){return {'bag-end':'Bolsón Cerrado','green-dragon':'El Dragón Verde'}[id]??region(id)?.[2];}
