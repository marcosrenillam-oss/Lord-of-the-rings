import {noise} from './levels.js';
import {pieces} from './world-art.js';
import {scenery} from './scenery.js';

const palettes={
  grass:['#6d8951','#65834c','#78965a','#829d5a','#536f41'],
  autumn:['#9f874c','#947945','#ad9556','#b29d60','#7c693f'],
  drygrass:['#a99557','#9a8b51','#b7a365','#bea86b','#857443'],
  bog:['#5c7255','#526c53','#647b54','#718463','#465f48'],
  sand:['#c9ad72','#ba9e64','#d3b77b','#d7bd85','#9d8a57'],
  dirt:['#bea47a','#b19670','#cbb58a','#d2ba92','#a2895e'],
  snow:['#bacbd3','#aebfc8','#c4d2d7','#d1dce0','#97adb6'],
  snowpath:['#cee0e3','#bbcfd6','#d7e5e8','#e3edf0','#a4bdc8'],
  ash:['#66544f','#574744','#735a50','#866454','#403e3d'],
  ashpath:['#897065','#766156','#a08570','#ad8d74','#615351'],
  cobble:['#9e937a','#7f7b69','#b0a387','#b5a88e','#6d685a'],
  ivory:['#b8b6a1','#9d9f9b','#ccc7ac','#d5d3b6','#888c86'],
  slate:['#687478','#555e68','#7b8583','#89938d','#454f58'],
  wood:['#a37b58','#916b4e','#b58a62','#c59569','#795746'],
  farm:['#896747','#795942','#9a7450','#a07f59','#694f39'],
  board:['#8e7960','#726555','#a38d6c','#b6a17b','#544f44'],
  bridge:['#9d7755','#795a42','#ae895f','#c49b71','#614431'],
  threshold:['#625348','#463c36','#776a52','#a29574','#3c3330'],
  rug:['#8c5445','#773e38','#9b6b53','#c2a277','#6a3e34'],
  greenrug:['#546e54','#465e4d','#648165','#ad9d70','#384d40'],
  water:['#336b79','#2a5b70','#407d88','#559398','#285460'],
  lava:['#9d493d','#893935','#bf5941','#dd8854','#733630'],
  void:['#272d31','#23282d','#30363b','#3a4143','#1c2528'],
  brickwall:['#665d53','#57524b','#81776b','#928473','#494845'],
  hedge:['#4b6840','#415e37','#537344','#69834c','#384f31'],
  cliff:['#686b61','#5b615c','#74786b','#888c78','#4c5654'],
  rockwall:['#404750','#343b47','#526071','#67717b','#30363d']
};
const baseLayers=new WeakMap();
const plank=new Set(['wood','bridge','board']);
const masonry=new Set(['cobble','ivory','slate','brickwall','rockwall','cliff']);
const pasture=new Set(['grass','drygrass','autumn','bog','hedge','snow','farm']);
const family={autumn:'grass',drygrass:'grass',bog:'grass',snowpath:'snow',ashpath:'ash',board:'wood',bridge:'wood',hedge:'grass'};
const deep=new Set(['water','lava','void']);
const road=new Set(['dirt','ashpath','snowpath','cobble','ivory','slate','rug','greenrug']);

function terrain(ctx,map,tile,atlas) {
  function block(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  const unit=tile/16;
  const dot=(x,y,w,h,color)=>block(x*unit,y*unit,w*unit,h*unit,color);
  for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){
    const kind=map.cells[y][x], [base,shade,mid,high,edge]=palettes[kind];
    const px=x*16,py=y*16;
    dot(px,py,16,16,base);
    if(plank.has(kind)){
      for(let j=0;j<16;j+=4){
        dot(px,py+j,16,1,edge);dot(px,py+j+1,16,1,mid);
        const place=Math.round(noise(x,y,j)*12);
        dot(px+place,py+j+2,1,2,shade);
      }
    }else if(masonry.has(kind)){
      for(let row=0;row<4;row++){
        const stagger=row%2===0?0:4;
        for(let i=-1;i<3;i++){
          const start=i*8+stagger;
          const left=Math.max(0,start),right=Math.min(16,start+7);
          if(left>=right)continue;
          dot(px+left,py+row*4,right-left,3,noise(x+i,y+row,8)>.55?mid:shade);
          dot(px+left,py+row*4,right-left,1,high);
        }
      }
      if(kind.endsWith('wall')||kind==='cliff'){
        dot(px,py+12,16,4,edge);dot(px,py+12,16,1,shade);
        if(map.cells[y-1]?.[x]!==kind)dot(px,py,16,2,high);
      }
    }else if(pasture.has(kind)){
      for(let i=0;i<7;i++){
        const gx=1+Math.floor(noise(i+x*2,y,9)*14),gy=1+Math.floor(noise(i+y*2,x,15)*14);
        dot(px+gx,py+gy,2+i%2,1,i%3===0?high:i%3===1?mid:shade);
        if(i%3===0&&kind!=='snow')dot(px+gx+1,py+gy-1,1,2,edge);
      }
      if(kind==='farm'){
        for(let i=1;i<16;i+=4){dot(px+i,py,1,16,shade);dot(px+i+1,py,1,16,mid);}
      }
      if(kind==='hedge'){
        for(let i=0;i<5;i++){
          const dx=Math.round(noise(x+i,y,7)*11),dy=Math.round(noise(y+i,x,16)*10);
          dot(px+dx,py+dy,4,3,shade);dot(px+dx+1,py+dy,3,1,high);
        }
      }
    }else{
      for(let i=0;i<6;i++){
        const dx=Math.floor(noise(i+x*2,y,21)*13),dy=Math.floor(noise(i+y*2,x,28)*15);
        dot(px+dx,py+dy,2+i%3,1,i%2===0?mid:shade);
      }
    }
    const stamp=pieces['tile:'+(family[kind]??kind)];
    if(atlas?.naturalWidth&&stamp){
      const [sx,sy,sw,sh]=stamp;
      const variant=Math.floor(noise(x,y,36)*4);
      ctx.globalAlpha=kind==='grass'||kind==='dirt'?.56:.4;
      ctx.drawImage(atlas,sx+sw*variant,sy,sw,sh,px*unit,py*unit,tile,tile);
      ctx.globalAlpha=1;
    }
    const adjacent=[map.cells[y-1]?.[x],map.cells[y][x+1],map.cells[y+1]?.[x],map.cells[y][x-1]];
    if(deep.has(kind)){
      for(const [i,neighbor] of adjacent.entries()){
        if(!neighbor||deep.has(neighbor))continue;
        if(i===0){dot(px,py,16,2,edge);dot(px+1,py+2,10,1,mid);}
        if(i===1){dot(px+14,py,2,16,edge);dot(px+13,py+2,1,10,mid);}
        if(i===2){dot(px,py+14,16,2,edge);dot(px+1,py+13,10,1,mid);}
        if(i===3){dot(px,py,2,16,edge);dot(px+2,py+2,1,10,mid);}
      }
    }else if(road.has(kind)){
      for(const [side,neighbor] of adjacent.entries()){
        if(!neighbor||!pasture.has(neighbor))continue;
        const [ground,shadeGrass,grassLight]=palettes[neighbor];
        for(let i=0;i<16;i+=2){
          const inset=Math.floor(noise(x*9+i,y,side+20)*3);
          if(side===0){dot(px+i,py,2,inset+1,ground);dot(px+i,py+inset+1,2,1,shadeGrass);}
          if(side===1){dot(px+15-inset,py+i,inset+1,2,ground);dot(px+14-inset,py+i,1,2,grassLight);}
          if(side===2){dot(px+i,py+15-inset,2,inset+1,ground);dot(px+i,py+14-inset,2,1,grassLight);}
          if(side===3){dot(px,py+i,inset+1,2,ground);dot(px+inset+1,py+i,1,2,shadeGrass);}
        }
      }
    }
    if(kind==='bridge'){
      if(adjacent[0]!=='bridge')dot(px,py,16,2,'#674b39');
      if(adjacent[2]!=='bridge')dot(px,py+14,16,2,'#674b39');
    }
  }
}

export function paintGround(ctx,map,tile,now,bounds,atlas) {
  if(!baseLayers.has(map)){
    const canvas=document.createElement('canvas');
    canvas.width=map.w*tile;canvas.height=map.h*tile;
    terrain(canvas.getContext('2d'),map,tile,atlas);
    baseLayers.set(map,canvas);
  }
  ctx.drawImage(baseLayers.get(map),0,0);
  const xStart=Math.max(0,Math.floor(bounds.x/tile));
  const yStart=Math.max(0,Math.floor(bounds.y/tile));
  const xEnd=Math.min(map.w,Math.ceil(bounds.right/tile));
  const yEnd=Math.min(map.h,Math.ceil(bounds.bottom/tile));
  for(let y=yStart;y<yEnd;y++)for(let x=xStart;x<xEnd;x++){
    const kind=map.cells[y][x];
    if(kind!=='water'&&kind!=='lava')continue;
    const frame=Math.floor(now/170+x*7+y*13)%14, length=4+Math.floor(noise(x,y,48)*6);
    const dx=Math.floor(noise(x,y,31)*(tile-length-1)),dy=Math.floor(noise(y,x,57)*(tile-7));
    ctx.globalAlpha=Math.min(frame,14-frame)/18;
    ctx.fillStyle=kind==='water'?'#9bc7ba':'#f3bd75';
    ctx.fillRect(x*tile+dx,y*tile+dy,length,1.5);
    ctx.globalAlpha=1;
  }
}
export function floorShadow(ctx,x,y,r=8) {
  ctx.fillStyle='#19221853';
  ctx.fillRect(Math.round(x-r),Math.round(y-2),r*2,4);
  ctx.fillRect(Math.round(x-r+2),Math.round(y-3),r*2-4,6);
}
export function sceneProps(ctx,map,tile,bounds,atlas) {
  const scale=tile/16;
  return map.props.flatMap(prop=>{
    const x=prop.x*tile+tile/2,y=prop.y*tile+tile/2+prop.offset;
    const key=prop.art==='hobbit'&&prop.tint==='gold'?'tavern':prop.art;
    const rect=atlas?.naturalWidth&&key!=='willow'?pieces[key]:null;
    const sprite=rect?null:scenery(prop.art,prop.tint);
    const [sx,sy,sw,sh,anchor]=rect??[0,0,sprite.img.width,sprite.img.height,sprite.anchor];
    const w=Math.round(sw*scale*prop.scale),h=Math.round(sh*scale*prop.scale);
    const top=y-Math.round(anchor*scale*prop.scale);
    if(x+w/2<bounds.x||x-w/2>bounds.right||top+h<bounds.y||top>bounds.bottom)return [];
    return [{y,paint:()=>ctx.drawImage(rect?atlas:sprite.img,sx,sy,sw,sh,Math.round(x-w/2),top,w,h)}];
  });
}
