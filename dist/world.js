export const TILE = 32;
export const VIEW = { w: 576, h: 324 };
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

function map(id,w,h,paths,doors={},people=[]) {
  const blocked=Array.from({length:h},()=>Array(w).fill(true));
  for (const [x,y] of paths) blocked[y][x]=false;
  return {id,w,h,blocked,paths,doors,people};
}
function lines(...paths) {
  const tiles = new Map();
  for (const path of paths) {
    let [x,y] = path[0];
    const add=()=>tiles.set(x+','+y,[x,y]);
    add();
    for(const [tx,ty] of path.slice(1)) {
      while(x!==tx){x+=Math.sign(tx-x);add();}
      while(y!==ty){y+=Math.sign(ty-y);add();}
    }
  }
  return [...tiles.values()];
}
const shirePaths=lines(
  [[16,2],[16,5],[17,5],[17,6],[19,6],[19,7],[26,7],[26,8],[29,8]],
  [[16,5],[12,5],[12,6],[8,6],[8,7],[7,7],[7,8],[6,8],[6,10],[13,10],[16,10],[16,11],[17,11],[17,12],[13,12],[12,12],[12,16],[13,16],[13,17],[20,17],[20,16]],
  [[0,18],[3,18],[3,15],[3,12],[4,12],[4,11],[5,11],[5,10],[6,10]],
  [[19,7],[19,10],[17,10],[16,10]], [[17,12],[20,12],[21,11],[21,10],[23,10]],
  [[7,8],[6,8],[5,8],[5,7],[4,7],[4,6],[3,6]],
  [[24,5],[25,5],[25,7]], [[10,6],[10,5],[11,5]],
  [[13,17],[13,18],[10,18],[8,18],[7,19],[3,19]],
  [[20,17],[24,17],[25,17],[25,16],[26,16],[27,16],[28,16]]
);
const squares=(x,y,w,h)=>Array.from({length:w*h},(_,i)=>[x+i%w,y+Math.floor(i/w)]);
const rooms={
  shire:map('shire',30,20,shirePaths,{'16,2':['bag-end',8,7,'w'],'20,16':['green-dragon',8,7,'w'],'29,8':['bree',2,12,'d']},
    [{x:13,y:9,name:'Sam'},{x:20,y:18,name:'Molinero'}]),
  'bag-end':map('bag-end',18,10,[...squares(5,3,9,2),...squares(5,5,2,2),...squares(10,5,4,2),...squares(3,7,12,1),[8,8],[8,9]],
    {'8,9':['shire',16,3,'s']},[{x:11,y:5,name:'Gandalf'},{x:8,y:5,name:'Escritorio'}]),
  'green-dragon':map('green-dragon',18,10,[...squares(3,4,13,1),...squares(6,5,6,3),...squares(3,6,3,1),...squares(12,6,4,1),[8,8],[8,9]],
    {'8,9':['shire',20,17,'s']},[{x:11,y:4,name:'Posadera'}])
};
const trails=[
 [[2,12],[6,12],[6,10],[10,10],[10,7],[16,7],[16,9],[21,9],[21,6],[25,6]],
 [[2,12],[5,12],[5,9],[10,9],[10,7],[15,7],[15,11],[21,11],[21,5],[25,5]],
 [[2,12],[7,12],[7,8],[12,8],[12,5],[18,5],[18,9],[23,9],[23,6],[25,6]],
 [[2,12],[4,12],[4,8],[9,8],[9,10],[14,10],[14,6],[20,6],[20,9],[25,9]]
];
export const maps={...rooms};
for (const [i,r] of regions.entries()) {
  const [id,,,,,color,,enemy,name]=r;
  if(id==='shire')continue;
  const trail=lines(trails[(i-1)%trails.length]);
  const [ex,ey]=trail.at(-1), [px,py]=trail[trail.length-3];
  const [cx,cy]=trail[Math.floor(trail.length*.49)];
  const next=chapters[i+1]?.[0];
  const previous=i<chapters.length?chapters[i-1]?.[0]:r[9];
  const back=previous==='shire'?['shire',28,8,'a']:previous?[previous,2,12,'d']:null;
  maps[id]={...map(id,28,16,[...trail,[px,py-1],[px,py-2],[2,11],[2,13]],
    {'2,13':back,[ex+','+ey]:next?[next,2,12,'d']:null},
    [...(name?[{x:px,y:py-1,name,region:id}]:[]),{x:2,y:11,name:'Piedra de camino',rest:true}]),
    color, exit:[ex,ey],challenge: enemy==null?null:{id:enemy,index:Math.floor(trail.length*.49),origin:[cx,cy]},trail};
}
export function parent(region){ return ['bag-end','green-dragon'].includes(region)?'shire':region; }
export function region(id){return regions.find(item=>item[0]===parent(id));}
export function areaName(id){return {'bag-end':'Bolsón Cerrado','green-dragon':'El Dragón Verde'}[id]??region(id)?.[2];}
