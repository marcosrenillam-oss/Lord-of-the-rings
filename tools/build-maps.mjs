import {readFile,writeFile,readdir} from 'node:fs/promises';
const root=new URL('../maps/',import.meta.url);
const output=new URL('../dist/tiled-levels.js',import.meta.url);
const directions=new Set(['s','w','a','d']);
const propertyList=item=>Object.fromEntries((item.properties??[]).map(p=>[p.name,p.value]));
const check=(condition,message)=>{if(!condition)throw new Error(message);};

function compile(raw){
  const {width:w,height:h}=raw;
  const {gameId:id}=propertyList(raw);
  const title=id||'Mapa sin identificador';
  check(typeof id==='string'&&/^[a-z-]+$/.test(id),title+': identificador inválido');
  check(raw.orientation==='orthogonal'&&raw.tilewidth===32&&raw.tileheight===32&&!raw.infinite,title+': se requieren casillas finitas de 32 × 32');
  const layer=(name,type)=>{
    const value=raw.layers.find(l=>l.name===name);
    check(value?.type===type,title+' necesita la capa '+name);
    return value;
  };
  const lookup=new Map(raw.tilesets.flatMap(set=>set.tiles.map(entry=>[set.firstgid+entry.id,propertyList(entry).gameId])));
  const grid=(name,read)=>{
    const l=layer(name,'tilelayer');
    check(Array.isArray(l.data)&&l.data.length===w*h,title+': tamaño de '+name+' incorrecto');
    return Array.from({length:h},(_,y)=>l.data.slice(y*w,(y+1)*w).map(read));
  };
  const cells=grid('Suelo',gid=>{
    const value=lookup.get(gid&0x1fffffff);
    check(value&&value!=='collision',title+': casilla de suelo sin terreno');
    return value;
  });
  const blocked=grid('Colisiones',gid=>gid!==0);
  const point=(object,offset=0)=>{
    const x=Math.round((object.x+(object.gid?object.width/2:0)-16)/32);
    const y=Math.round((object.y-offset-16)/32);
    check(x>=0&&x<w&&y>=0&&y<h,title+': objeto fuera del terreno '+object.name);
    return [x,y];
  };
  const props=layer('Objetos','objectgroup').objects.map(obj=>{
    const {scale=1,tint='',offset=0}=propertyList(obj);
    const [x,y]=point(obj,offset),art=lookup.get(obj.gid&0x1fffffff);
    check(art,title+': objeto sin un gráfico de decorado');
    return {x,y,art,scale,tint,offset};
  });
  const people=layer('Personajes','objectgroup').objects.map(obj=>{
    const {look,face=0,walk='[]'}=propertyList(obj),[x,y]=point(obj);
    const route=JSON.parse(walk);
    check(Array.isArray(route)&&route.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&blocked[p[1]]?.[p[0]]===false),title+': recorrido inválido de '+obj.name);
    check(face>=0&&face<=3,title+': orientación inválida de '+obj.name);
    return {x,y,name:obj.name,...(look?{look,face}:{}),...(route.length?{walk:route}:{})};
  });
  const doors=Object.fromEntries(layer('Entradas','objectgroup').objects.map(obj=>{
    const {kind,dir,targetMap,targetX,targetY,targetDir,requires}=propertyList(obj);
    check(['door','road'].includes(kind)&&directions.has(dir)&&directions.has(targetDir)&&targetMap&&Number.isInteger(targetX)&&Number.isInteger(targetY),title+': entrada inválida '+obj.name);
    return [point(obj).join(','),{kind,name:obj.name,target:[targetMap,targetX,targetY,targetDir],dir,...(requires?{requires}:{})}];
  }));
  const [entry]=layer('Inicio','objectgroup').objects;
  const {dir}=propertyList(entry),[x,y]=point(entry);
  check(directions.has(dir)&&blocked[y][x]===false,title+': la entrada inicial debe estar sobre suelo libre');
  return {id,w,h,cells,blocked,props,people,doors,spawn:[x,y,dir]};
}
export async function buildTiledMaps(){
  const names=(await readdir(root)).filter(name=>name.endsWith('.tmj')).sort();
  const maps=await Promise.all(names.map(async name=>compile(JSON.parse(await readFile(new URL(name,root),'utf8')))));
  return '// Generado por npm run build:maps. Edita los mapas en maps/.\nexport const tiledLevels = '+JSON.stringify(Object.fromEntries(maps.map(m=>[m.id,m])))+';\n';
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
  const content=await buildTiledMaps();
  if(process.argv.includes('--check')){
    check(await readFile(output,'utf8')===content,'Mapas desactualizados. Ejecuta npm run build:maps y guarda dist/tiled-levels.js.');
  }else await writeFile(output,content);
}
