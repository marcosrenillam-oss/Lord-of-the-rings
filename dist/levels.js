const hard=new Set(['water','lava','void','rockwall','brickwall','hedge','cliff']);
const land={
  shire:['grass','dirt','water','hedge'],
  bree:['grass','cobble','water','hedge'],
  rivendell:['grass','ivory','water','cliff'],
  caradhras:['snow','snowpath','void','cliff'],
  moria:['slate','slate','void','rockwall'],
  lorien:['autumn','dirt','water','hedge'],
  argonath:['grass','dirt','water','cliff'],
  rohan:['drygrass','dirt','water','hedge'],
  isengard:['slate','cobble','void','rockwall'],
  gondor:['grass','ivory','void','brickwall'],
  marshes:['bog','board','water','hedge'],
  cirith:['slate','slate','void','rockwall'],
  mordor:['ash','ashpath','lava','rockwall'],
  havens:['grass','ivory','water','cliff'],
  angmar:['snow','snowpath','void','cliff'],
  erebor:['snow','cobble','water','cliff'],
  anduin:['grass','dirt','water','hedge'],
  emyn:['drygrass','ashpath','void','cliff'],
  rhun:['sand','dirt','water','cliff'],
  harad:['sand','ivory','water','cliff']
};
export const landmarks={
  bree:[[7,6,'inn'],[21,6,'cottage'],[12,11,'cottage'],[22,12,'crate']],
  rivendell:[[5,4,'elfhall'],[15,9,'spire'],[24,5,'spire']],
  caradhras:[[11,3,'pine'],[20,5,'menhir'],[8,9,'pine']],
  moria:[[9,8,'pillar'],[18,8,'pillar'],[23,6,'pillar'],[11,11,'rune']],
  lorien:[[5,8,'goldtree'],[15,8,'elfhall'],[13,14,'goldtree']],
  argonath:[[4,10,'statue'],[18,12,'statue'],[7,6,'rock']],
  rohan:[[11,5,'meadhall'],[17,8,'cottage'],[22,4,'fence'],[10,12,'hay']],
  isengard:[[13,5,'orthanc'],[18,10,'pillar'],[8,7,'forge']],
  gondor:[[9,5,'whitetower'],[20,5,'whitetower'],[15,9,'elfhall'],[23,11,'banner']],
  marshes:[[8,9,'reeds'],[16,6,'reeds'],[19,12,'reeds']],
  cirith:[[13,6,'orthanc'],[7,9,'web'],[14,10,'web']],
  mordor:[[17,5,'volcano'],[10,9,'rock'],[20,10,'orthanc']],
  havens:[[14,7,'elfhall'],[9,11,'boat'],[20,10,'boat']],
  angmar:[[17,6,'orthanc'],[9,10,'pine'],[12,6,'menhir']],
  erebor:[[17,6,'elfhall'],[9,10,'boat'],[21,12,'cottage']],
  anduin:[[11,5,'tree'],[16,11,'reeds'],[8,9,'boat']],
  emyn:[[19,4,'menhir'],[12,8,'rock'],[19,10,'menhir']],
  rhun:[[8,3,'minaret'],[18,7,'boat'],[8,12,'market']],
  harad:[[18,3,'minaret'],[14,7,'market'],[7,12,'market'],[21,11,'boat']]
};

export function noise(x,y,salt=0) {
  let n=Math.imul(x+23,374761393)+Math.imul(y+71,668265263)+Math.imul(salt+17,69069);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

function plot(map,x,y,w,h,kind){
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
    if(map.cells[y+dy]?.[x+dx]!==undefined)map.cells[y+dy][x+dx]=kind;
  }
}
function prop(map,x,y,art,{w=1,h=1,scale=1,tint='',offset=0,solid=true}={}){
  const left=x-Math.floor((w-1)/2);
  if(solid){
    for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
      const row=map.occupied[y-dy];
      if(row?.[left+dx]!==undefined)row[left+dx]=true;
    }
  }
  map.props.push({x,y,art,scale,tint,offset});
}
function finish(map) {
  map.blocked=map.cells.map((row,y)=>row.map((tile,x)=>hard.has(tile)||map.occupied[y][x]));
  return map;
}

export function buildShire(people,doors) {
  const w=38,h=26;
  const map={id:'shire',w,h,spawn:[17,8,'w'],people,doors,
    cells:Array.from({length:h},()=>Array(w).fill('grass')),
    occupied:Array.from({length:h},()=>Array(w).fill(false)),props:[]};
  const banks=[28,28,29,30,30,30,31,31,32,32,32,32,32,31,31,31,30,29,29,28,28,27,27,26,26,26];
  for(let y=0;y<h;y++){
    plot(map,banks[y],y,3,1,'water');
    if(y<2||y>=h-2)plot(map,0,y,w,1,'hedge');
    plot(map,0,y,1,1,'hedge');plot(map,w-1,y,1,1,'hedge');
  }
  plot(map,2,11,30,2,'dirt');plot(map,35,11,3,2,'dirt');plot(map,32,11,3,2,'bridge');
  plot(map,17,6,2,5,'dirt');plot(map,7,12,2,4,'dirt');
  plot(map,17,12,2,6,'dirt');plot(map,14,16,10,3,'dirt');
  plot(map,20,18,2,4,'dirt');plot(map,21,21,7,1,'dirt');
  plot(map,6,4,4,2,'sand');plot(map,35,5,2,4,'dirt');
  plot(map,4,20,9,3,'farm');plot(map,24,17,4,3,'farm');
  for(const [x,y,art,opts] of [
    [17,6,'hobbit',{w:7,h:2,scale:1.02}],
    [7,14,'tavern',{w:5,h:2,scale:.82}],
    [8,6,'hobbit',{w:5,h:2,tint:'gold',scale:.74}],
    [24,8,'hobbit',{w:5,h:2,tint:'blue',scale:.78}],
    [25,21,'mill',{w:5,h:2,scale:.87}],
    [20,15,'partyTree',{w:1,scale:1.28}],
    [13,8,'well',{}],[4,10,'lamp',{scale:.65}],[14,10,'lamp',{scale:.65}],[27,10,'sign',{}],
    [36,10,'sign',{}],[5,18,'crate',{}],[9,17,'hay',{}],
    [16,17,'bench',{}],[22,17,'bench',{}],[26,18,'pumpkin',{}],[9,22,'pumpkin',{}],
    [20,19,'lamp',{scale:.68}],[35,8,'willow',{scale:1.12}]
  ])prop(map,x,y,art,opts);
  for(const [x,y] of [[3,5],[4,6],[12,4],[12,5],[21,4],[23,4],[27,5],[3,15],[3,16],[11,14],[12,15],[29,14],[27,15],[36,19],[36,20],[14,22],[16,23],[3,23],[24,23],[35,4],[36,4],[25,15],[22,21],[14,6],[4,8],[27,8],[8,9]]) {
    prop(map,x,y,'tree',{scale:.8+noise(x,y)*.35});
  }
  for(const [x,y] of [[4,19],[5,19],[6,19],[7,19],[10,19],[11,19],[12,19],[4,23],[5,23],[6,23],[7,23],[8,23],[9,23],[10,23],[11,23],[12,23],[13,22],[13,21],[13,20],[13,19],[23,17],[24,16],[25,16],[26,16],[27,16]])prop(map,x,y,'fence');
  for(const [x,y] of [[10,8],[11,8],[15,7],[20,7],[21,7],[18,9],[21,14],[23,14],[12,16],[10,17],[5,8],[22,5],[31,8],[34,14],[4,15],[8,18],[18,21],[27,22]])prop(map,x,y,'flower',{solid:false,scale:.7+noise(x,y)*.28});
  for(const [x,y] of [[14,5],[20,5],[28,8],[5,14],[4,14],[10,15],[12,17],[22,18],[35,16],[34,6],[19,22]])prop(map,x,y,'bush',{scale:.8});
  return finish(map);
}

export function buildInterior(id,people,doors) {
  const w=18,h=12,inn=id==='green-dragon';
  const map={id,w,h,spawn:[9,9,'w'],people,doors,props:[],
    cells:Array.from({length:h},()=>Array(w).fill('void')),
    occupied:Array.from({length:h},()=>Array(w).fill(false))};
  plot(map,2,2,14,9,'wood');plot(map,2,2,14,2,'brickwall');
  plot(map,2,3,1,8,'brickwall');plot(map,15,3,1,8,'brickwall');
  plot(map,2,10,14,1,'brickwall');plot(map,9,10,1,1,'threshold');
  plot(map,inn?6:5,5,inn?8:7,3,inn?'greenrug':'rug');
  for(const [x,y,art,opts] of (inn?[
    [11,5,'counter',{w:5,scale:1.2}],[5,7,'table',{w:2}],[12,8,'table',{w:2}],
    [5,4,'fireplace',{}],[14,4,'shelf',{}],[3,9,'crate',{}],[14,9,'stool',{}]
  ]:[
    [9,4,'fireplace',{}],[4,5,'bed',{h:2}],[8,6,'table',{w:2}],[13,4,'shelf',{}],
    [14,7,'desk',{}],[4,9,'bench',{}],[13,9,'plant',{}],[5,4,'shelf',{}]
  ]))prop(map,x,y,art,opts);
  prop(map,9,10,'doorframe',{offset:7,solid:false});
  return finish(map);
}

const surfaceWalk=new Set(['grass','drygrass','autumn','bog','snow','sand','ash','slate']);
const vegetation={grass:'tree',autumn:'goldtree',drygrass:'shrub',snow:'pine',sand:'palm',bog:'reeds',ash:'rock',slate:'menhir'};
export function buildRegion(map) {
  const [outside,road,water,border]=land[map.id];
  const mask=map.blocked;
  const salt=map.id.length*31+map.id.charCodeAt(0);
  map.props=[];
  map.occupied=Array.from({length:map.h},()=>Array(map.w).fill(false));
  map.cells=mask.map((row,y)=>row.map((blocked,x)=>{
    if(!blocked)return road;
    if(x===0||y===0||x===map.w-1||y===map.h-1)return border;
    const wave=Math.sin(x*.31+salt)+Math.cos(y*.55-x*.2);
    if(wave>1.17)return water;
    return border;
  }));
  const reserved=new Set([...Object.keys(map.doors),...map.people.map(p=>p.x+','+p.y)]);
  const near=(x,y)=>[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([nx,ny])=>mask[ny]?.[nx]===false).length;
  // Courtyards and clearings sit off the main road, with the same floor and collision data.
  for(let y=2;y<map.h-2;y++)for(let x=2;x<map.w-2;x++){
    if(!mask[y][x]&&near(x,y)>=3&&noise(x,y,salt)>.69&&surfaceWalk.has(outside))map.cells[y][x]=outside;
    if(mask[y][x]&&near(x,y)>=3&&map.cells[y][x]===border&&noise(x,y,salt)>.23)map.cells[y][x]=outside;
  }
  for(let y=1;y<map.h-1;y++)for(let x=1;x<map.w-1;x++){
    if(!hard.has(map.cells[y][x])||map.cells[y][x]===water)continue;
    if(noise(x,y,salt)>.66&&!reserved.has(x+','+y)){
      prop(map,x,y,vegetation[outside]??'rock',{solid:false,scale:.6+noise(x,y,salt+8)*.48});
    }
  }
  for(const [x,y,art] of landmarks[map.id]??[]){
    const candidate=[[x,y],[x+1,y],[x-1,y],[x,y+1],[x,y-1]].find(([px,py])=>
      hard.has(map.cells[py]?.[px])&&!reserved.has(px+','+py)&&!map.props.some(p=>p.art===art&&p.x===px&&p.y===py));
    if(candidate)prop(map,candidate[0],candidate[1],art,{solid:false,scale:art==='statue'?1.5:1.13});
  }
  for(const p of map.people)if(!p.rest){
    const x=p.x+1,y=p.y-1;
    if(hard.has(map.cells[y]?.[x]))prop(map,x,y,'lamp',{solid:false});
  }
  return finish(map);
}
