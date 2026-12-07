const atlas=new Map();

function art(w,h,paint,anchor) {
  const img=document.createElement('canvas');
  img.width=w;img.height=h;
  const c=img.getContext('2d');
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const poly=(points,color)=>{
    c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fill();
  };
  const oval=(x,y,rx,ry,color)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  };
  paint({box,poly,oval},w,h);
  return {img,anchor:anchor??h-3};
}

const leaves={
  tree:['#263b26','#345638','#42673c','#547945','#688e4c','#8fa35c'],
  willow:['#24433a','#355f47','#3f7451','#5c8b54','#789d64','#a2ad6d'],
  partyTree:['#2c4229','#3a583c','#537244','#687f47','#85964b','#a1a956'],
  goldtree:['#615039','#896139','#a27c3e','#bc943e','#d1ab54','#e1bf72']
};
function tree(kind){
  const [ink,shade,base,mid,high,light]=leaves[kind];
  return art(51,60,({box,oval,poly})=>{
    oval(25,55,18,4,'#1a28194d');
    poly([[19,53],[22,49],[22,38],[27,33],[31,36],[28,49],[33,54],[18,56]],'#3b2b25');
    box(24,43,3,9,'#806044');box(28,44,2,6,'#553e2d');box(21,54,10,1,'#65583c');
    const lobes=[[15,34,13,12],[26,37,18,10],[37,32,12,12],[15,22,12,14],[25,15,12,14],[35,22,13,16],[22,28,15,11]];
    for(const [x,y,w,h] of lobes)oval(x,y,w,h,ink);
    for(const [x,y,w,h] of lobes)oval(x,y-2,w-1,h-1,shade);
    for(const [x,y,w,h] of lobes)oval(x-1,y-4,w-2,h-4,base);
    for(const [x,y,w,h] of lobes.slice(3))oval(x-2,y-5,w-4,h-6,mid);
    for(const [x,y,w,h] of lobes.slice(3,6))oval(x-3,y-9,w-6,h-9,high);
    for(let i=0;i<42;i++){
      const x=5+i*19%41,y=4+i*23%39;
      if(((x-25)/21)**2+((y-23)/20)**2>1)continue;
      box(x,y,1+i%3,1,[shade,base,mid,high,light][i%5]);
    }
    if(kind==='partyTree'){
      const bulbs=['#dd9b51','#bd7059','#ebc880','#a6b690'];
      for(let x=6;x<47;x+=4){
        const y=40+Math.round(Math.sin((x-6)/40*Math.PI)*7);
        box(x,y,4,1,'#64492d');box(x+1,y+1,2,2,bulbs[(x/4|0)%4]);
      }
    }
  },54);
}
function shrub(kind){
  const grasses=kind==='flower'?['#43592b','#698448','#a1aa61']:['#2c462c','#496b36','#76914d'];
  return art(24,21,({box,oval,poly})=>{
    oval(12,17,11,3,'#30442755');
    for(const [x,y] of [[6,13],[10,10],[15,9],[18,13]]){
      oval(x,y,5,5,grasses[0]);oval(x,y-1,4,4,grasses[1]);box(x-2,y-3,3,1,grasses[2]);
    }
    if(kind==='flower')for(let i=0;i<5;i++){
      const x=3+i*4,y=8+(i*3)%5;
      box(x,y,3,1,['#e9b98a','#f7dfb0','#d3aab1','#dba453','#f6ddad'][i]);box(x+1,y-1,1,3,'#ead48a');
    }
    if(kind==='reeds')for(let i=0;i<7;i++)poly([[3+i*3,16],[4+i*3,5+i%3],[6+i*3,15]],i%2?'#b4a167':'#706f47');
  },17);
}
function shutters(box,oval,x,y){
  box(x-6,y-5,12,10,'#4e3627');oval(x,y,5,5,'#c49e60');oval(x,y,4,4,'#252e29');oval(x-1,y-1,2,3,'#f1bd61');box(x-4,y,8,1,'#765139');box(x,y-4,1,8,'#765139');
}
function hole(isInn,tint){
  const door=tint==='gold'?['#8e5a36','#be8f48','#d0a65e']:tint==='blue'?['#355862','#4b7985','#80a6a7']:['#284835','#406e48','#6c8c5a'];
  return art(102,61,({box,oval,poly})=>{
    oval(51,55,46,5,'#202e1a58');
    poly([[6,48],[9,27],[24,18],[79,18],[92,28],[97,48],[91,53],[12,53]],'#473b29');
    poly([[9,44],[11,29],[25,20],[79,20],[90,30],[94,47],[88,50],[13,50]],'#775a3d');
    for(let y=31;y<52;y+=5)for(let x=13;x<91;x+=9){
      box(x+(y%3),y,6,2,['#9e7d52','#806347','#b69565'][(x+y)%3]);
    }
    box(71,3,10,17,'#513a2d');box(72,3,7,17,'#9b7152');box(70,2,12,3,'#634934');box(73,5,6,1,'#d1a183');
    poly([[4,35],[11,23],[16,18],[22,15],[30,11],[63,7],[78,12],[87,19],[96,28],[99,36],[86,39],[69,32],[50,24],[31,32],[18,38]],'#304329');
    poly([[6,33],[13,23],[23,16],[37,11],[57,8],[73,11],[85,18],[94,28],[96,34],[84,35],[68,27],[48,21],[31,28],[17,34]],'#5d8040');
    poly([[11,26],[28,16],[36,13],[55,10],[72,13],[84,20],[88,25],[74,24],[55,17],[40,18],[25,25]],'#82a24f');
    for(let i=0;i<98;i++){
      const x=9+i*19%85,y=9+i*23%25;
      if(((x-51)/46)**2+((y-29)/21)**2>1||y>29&&Math.abs(x-50)<20)continue;
      box(x,y,2+i%3,1,['#385b32','#6e9148','#98aa55','#789647'][i%4]);
    }
    oval(51,43,16,15,'#2e2f24');oval(51,42,14,14,'#ad8957');oval(51,43,12,12,door[0]);oval(51,43,10,11,door[1]);
    for(let x=43;x<=57;x+=4)box(x,34,1,17,door[0]);
    box(54,41,3,3,'#f2cd71'); box(55,40,1,4,'#ffdea2');
    shutters(box,oval,26,43);shutters(box,oval,76,43);
    box(42,54,18,2,'#ac9271');box(39,56,24,2,'#b7a281');box(38,58,27,1,'#776951');
    if(isInn){box(65,24,19,7,'#302e24');box(66,25,17,5,'#8a693e');box(69,26,11,1,'#e1c98b');box(72,28,7,1,'#e1c98b');}
  },55);
}
function architecture(kind){
  const white=['elfhall','spire','whitetower'].includes(kind),dark=['orthanc','forge','volcano'].includes(kind);
  const wood=['mill','inn','cottage','meadhall','market'].includes(kind);
  const colors=white?['#44525a','#77868a','#b4b8aa','#e0d9ba','#568886']:
    dark?['#28262c','#434049','#67616a','#888377','#432e40']:
      wood?['#42362e','#705441','#ad885d','#d5a873','#465a62']:['#684933','#9a7349','#c9a268','#e6c286','#718e7e'];
  const tall=['spire','whitetower','orthanc','minaret','volcano'].includes(kind);
  return art(tall?56:83,tall?90:63,({box,oval,poly},w,h)=>{
    const [ink,shade,mid,light,roof]=colors,c=w>>1,foot=h-6,top=tall?22:31;
    oval(c,foot+3,c-4,4,'#17232355');
    if(kind==='volcano'){
      poly([[3,foot],[15,45],[20,30],[24,18],[35,16],[43,37],[54,foot]],ink);
      poly([[9,foot],[18,46],[23,27],[31,22],[38,41],[47,foot]],shade);
      poly([[26,20],[22,39],[29,44],[24,59],[29,foot],[32,foot],[28,58],[34,42],[28,36],[31,20]],'#d86f46');
      box(24,18,9,3,'#f3bb62');box(23,16,10,2,'#ef8c51');
      return;
    }
    const l=tall?12:8,r=tall?w-12:w-8;
    box(l,top,r-l,foot-top,ink);box(l+2,top+2,r-l-4,foot-top-3,mid);box(l+2,top+3,4,foot-top-6,light);box(r-7,top+2,5,foot-top-3,shade);
    for(let y=top+3;y<foot-4;y+=5)for(let x=l+3;x<r-5;x+=9){
      box(x+y%5,y,6,1,shade);box(x+y%5,y-1,6,1,light);
    }
    if(kind==='orthanc'){
      poly([[7,28],[12,8],[16,23],[23,17],[27,4],[32,18],[39,21],[44,6],[48,28]],ink);
      poly([[14,28],[20,24],[27,18],[36,24],[44,27],[41,34],[15,34]],shade);
    }else if(kind==='minaret'){
      oval(c,21,17,14,ink);oval(c,19,15,12,roof);oval(c-4,17,9,8,'#9daf8c');box(c-1,4,2,5,light);
    }else {
      poly([[l-5,top+7],[c,top-(tall?20:22)],[r+4,top+7],[r,top+9],[l,top+9]],ink);
      poly([[l-3,top+6],[c,top-(tall?18:20)],[r+2,top+6],[r-2,top+7],[l+5,top+7]],roof);
      for(let y=top-13;y<top+7;y+=4){const d=(y-top+20)*1.05;box(c-d,y+1,d*2,1,'#d0c8ab45');}
    }
    if(wood)for(const x of [l+8,r-11])box(x,top+9,3,foot-top-8,ink);
    for(const x of tall?[c]:[c-20,c+20]){
      box(x-4,top+14,8,9,ink);box(x-2,top+16,4,5,dark?'#b67a49':'#eec584');box(x,top+15,1,7,shade);
    }
    poly([[c-7,foot],[c-7,foot-13],[c-3,foot-17],[c+3,foot-17],[c+7,foot-13],[c+7,foot]],ink);
    box(c-3,foot-10,6,9,shade);box(c+1,foot-6,2,2,light);
    if(kind==='mill'){
      oval(w-10,foot-6,10,10,ink);oval(w-10,foot-6,8,8,shade);oval(w-10,foot-6,5,5,ink);
      box(w-18,foot-7,16,2,light);box(w-11,foot-14,2,16,light);
    }
    if(kind==='market')for(let x=l;x<r;x+=6)box(x,top+7,6,4,x%12<6?'#bc7258':'#e7c68b');
  },(tall?90:63)-7);
}
function fixture(kind){
  const dims={
    pine:[29,56],palm:[39,45],menhir:[26,42],pillar:[27,46],statue:[35,59],rune:[19,31],rock:[25,21],
    fence:[16,19],lamp:[14,30],bench:[26,18],sign:[18,23],well:[27,26],boat:[36,21],
    pumpkin:[24,18],hay:[25,18],crate:[19,20],web:[25,19],banner:[18,31],
    desk:[29,24],shelf:[31,33],table:[34,28],counter:[62,28],bed:[24,34],fireplace:[33,38],plant:[16,23],stool:[18,17],doorframe:[28,28]
  };
  const [w,h]=dims[kind];
  return art(w,h,({box,poly,oval})=>{
    const foot=h-4,c=w>>1,ink='#372f28',wood='#806145',light='#b58759',stone='#8e8d80',dark='#56605d',cream='#d0b998';
    if(kind!=='doorframe')oval(c,foot,w*.48,3,'#17221855');
    switch(kind){
      case 'pine':
        box(c-2,foot-12,5,13,'#6d5742');
        for(let i=0;i<4;i++){const y=9+i*9,r=4+i*3;poly([[c,y-8],[c-r,y+14],[c+r,y+14]],'#294d43');poly([[c,y-6],[c-r+2,y+12],[c+r-4,y+11]],'#59816b');box(c-r+3,y+10,r,2,'#a8b8b2');}
        break;
      case 'palm':
        poly([[15,foot],[22,12],[25,12],[19,foot]],wood);
        for(let i=0;i<7;i++)poly([[22,12],[7+i*4,5+i%3],[3+i*5,12+i%4],[22,15]],i%2?'#779451':'#436b40');
        break;
      case 'menhir':case 'pillar':case 'statue':case 'rune':case 'rock':
        poly([[2,foot],[4,h*.3],[8,5],[w-8,3],[w-4,h*.33],[w-2,foot]],dark);
        poly([[4,foot-2],[7,h*.29],[9,7],[w-9,5],[w-7,h*.32],[w-9,foot-2]],stone);
        box(w*.32,7,2,foot-11,cream);
        if(kind==='statue'){oval(c,11,5,9,cream);box(c-7,20,13,3,cream);box(c+6,21,2,26,dark);}
        if(kind==='rune'){box(c,11,2,11,'#79b9bd');box(c-3,15,8,2,'#99d6d3');}
        if(kind==='pillar'){box(2,7,w-4,3,dark);box(2,foot-4,w-4,3,dark);}
        break;
      case 'fence':
        box(0,7,w,3,ink);box(0,8,w,1,light);box(0,12,w,2,wood);
        for(const x of [1,w-5]){box(x,3,4,h-5,ink);box(x+1,3,2,h-6,light);} break;
      case 'lamp':case 'banner':case 'sign':
        box(c-1,5,3,foot-3,ink);box(c,7,1,foot-7,light);
        if(kind==='lamp'){box(c-4,3,9,10,ink);box(c-3,5,7,6,'#d99b48');box(c-2,5,5,4,'#ffe5a0');box(c-5,2,11,2,ink);}
        else {box(1,3,w-2,10,ink);box(2,4,w-4,7,kind==='sign'?wood:'#567786');box(4,6,w-8,1,cream);box(6,8,w-12,1,cream);}
        break;
      case 'well':
        oval(c,foot-6,12,7,dark);oval(c,foot-10,11,6,stone);oval(c,foot-10,8,4,'#283f44');box(c-9,6,2,11,wood);box(c+8,6,2,11,wood);box(c-10,4,21,3,light);box(c,5,1,8,'#bd9b6c');break;
      case 'boat':
        poly([[1,7],[7,4],[27,4],[35,9],[30,foot],[8,foot]],ink);
        poly([[4,7],[11,6],[25,6],[32,9],[27,foot-2],[9,foot-2]],wood);
        box(9,9,19,2,light);box(11,12,14,2,'#a38163');break;
      case 'pumpkin':case 'hay':case 'crate':
        if(kind==='pumpkin'){for(let i=0;i<3;i++){oval(c-7+i*7,foot-3-i%2,5,5,'#a25634');oval(c-7+i*7,foot-4-i%2,4,4,'#df9948');box(c-7+i*7,foot-9-i%2,2,3,'#5b7144');}}
        else {box(2,3,w-4,foot-2,ink);box(3,4,w-6,foot-4,kind==='hay'?'#9c7d43':wood);box(4,5,w-8,2,light);for(let i=0;i<4;i++)box(3,7+i*2,w-6,1,kind==='hay'?'#c7a364':ink);}
        break;
      case 'fireplace':
        box(2,3,w-4,foot-2,dark);box(4,4,w-8,foot-4,stone);
        box(8,foot-16,w-16,16,'#342b26');box(6,foot-17,w-12,2,cream);
        poly([[10,foot-3],[11,foot-10],[14,foot-8],[17,foot-14],[22,foot-4]],'#de7c44');
        box(13,foot-5,7,4,'#f6c575');box(5,foot-1,w-10,2,cream);break;
      case 'shelf':
        box(2,3,w-4,foot-1,ink);box(4,4,w-8,foot-3,wood);box(4,6,w-8,2,light);box(4,14,w-8,2,ink);box(4,23,w-8,2,ink);
        for(let i=0;i<8;i++){box(6+i*2,8+i%2,2,6-i%2,['#6f9a87','#a55e56','#cca764'][i%3]);box(6+i*2,17+i%3,2,6-i%3,['#506d80','#b49a66','#a26757'][i%3]);}
        break;
      case 'bed':
        box(2,3,w-4,foot-1,ink);box(4,5,w-8,foot-3,light);box(5,7,w-10,7,cream);box(4,15,w-8,12,'#70876c');box(4,25,w-8,2,'#4e6255');break;
      case 'desk':case 'counter':case 'table':case 'bench':case 'stool':
        box(4,8,3,foot-5,ink);box(w-7,8,3,foot-5,ink);
        box(2,6,w-4,h*.45,ink);box(3,7,w-6,h*.32,wood);box(4,7,w-8,2,light);
        if(kind==='table'||kind==='desk'){box(c-5,9,9,4,cream);box(c+5,8,4,5,'#678062');}
        if(kind==='counter'){box(w-15,4,8,6,'#9c7753');box(w-14,3,6,2,cream);}
        break;
      case 'plant':
        box(4,h-9,8,7,'#a57253');oval(c,9,7,6,'#506c46');oval(c-2,7,4,4,'#819862');break;
      case 'doorframe':
        box(2,4,w-4,foot,'#4c3a2f');box(5,6,w-10,foot-1,'#242b27');box(5,4,w-10,3,'#b48e64');box(2,4,4,foot,'#9d7f5d');box(w-6,4,4,foot,'#9d7f5d');
        box(7,foot-2,w-14,3,'#a48b6a');break;
      case 'web':
        for(let i=0;i<5;i++)poly([[3+i*4,4],[4+i*4,4],[21-i*3,15],[20-i*3,15]],'#9aa9a47f');
        box(4,8,18,1,'#a7ada982');box(4,12,18,1,'#a7ada982');break;
    }
  });
}
export function scenery(name,tint='') {
  const key=name+':'+tint;
  if(!atlas.has(key)){
    const output=Object.hasOwn(leaves,name)?tree(name):
      name==='hobbit'||name==='tavern'?hole(name==='tavern',tint):
      ['flower','bush','shrub','reeds'].includes(name)?shrub(name):
      ['inn','cottage','elfhall','spire','meadhall','orthanc','forge','whitetower','volcano','minaret','market','mill'].includes(name)?architecture(name):fixture(name);
    atlas.set(key,output);
  }
  return atlas.get(key);
}
