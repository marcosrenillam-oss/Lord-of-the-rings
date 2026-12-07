const hard=new Set(['water','lava','void','rockwall','brickwall','hedge','cliff']);
const land={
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
