import {TILE, VIEW, dirs, chapters, branches, regions, feats, foes, maps, parent, region, areaName} from './world.js';

const $ = id => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const assets={};
const file=id=>'./assets/'+id+'.webp';
function image(id) {
  if(!assets[id]) {
    const img=new Image();
    img.src=file(id);
    assets[id]=img;
  }
  return assets[id];
}
function draw(id,...args) {
  const img=image(id);
  if(img.complete&&img.naturalWidth) ctx.drawImage(img,...args);
}
for (const id of ['title','hero','shire','bag-end','green-dragon','gandalf-world','patrols','foes']) image(id);

const slots='middle-earth-chronicles-v1';
const maxHp=44;
let stored=load();
let state=fresh();
let screen='title';
let bagTab=0;
let selectedRegion='shire';
let dialogue=null;
let battle=null;
let warp=null;
let step=null;
let queued=null;
let motion=0;
let last=0;
let clock=0;
let cam={x:0,y:0};
const held = new Set();

function fresh() {
  return {map:'shire',x:16,y:5,dir:'w',hp:maxHp,supplies:3,tonics:1,coins:0,met:false,table:false,completed:[],visited:['shire'],weapon:0,cloak:false,healed:false,turns:0};
}
function load() {
  try {
    const data=JSON.parse(localStorage.getItem(slots));
    if(!data||!Object.hasOwn(maps,data.map)||!Array.isArray(data.completed)||!Array.isArray(data.visited)||!Object.hasOwn(dirs,data.dir)||maps[data.map].blocked[data.y]?.[data.x]!==false) return null;
    return {...fresh(),...data};
  } catch { return null; }
}
function save() {
  try {
    localStorage.setItem(slots,JSON.stringify(state));
    stored=structuredClone(state);
    $('status').textContent='Partida guardada';
  } catch { $('status').textContent='Guardado local no disponible'; }
}
function reward(id) {
  if(state.completed.includes(id)) return;
  state.completed.push(id);
  state.coins+=8;
  state.supplies++;
  if(id==='rivendell') {state.weapon=1;state.hp=maxHp;}
  if(id==='lorien') {state.cloak=true;state.hp=maxHp;}
  save();
}
function unlocked(id) {
  const index=chapters.findIndex(r=>r[0]===id);
  if(index===0)return true;
  if(index>0)return state.completed.includes(chapters[index-1][0]);
  const branch=branches.find(r=>r[0]===id);
  return !!branch&&state.completed.includes(branch[9]);
}
function objective() {
  const id=parent(state.map);
  if(id==='shire')return state.met?'Cruza el puente oriental hacia Bree.':'Busca a Gandalf en Bolsón Cerrado.';
  if(state.completed.includes(id)) {
    if(id==='mordor')return 'El viaje ha terminado. Explora las rutas pendientes.';
    if(chapters.some(r=>r[0]===id)) return 'Sigue el sendero hasta la salida marcada.';
    return 'Ruta completada. Abre el mapa para regresar.';
  }
  const r=region(id);
  return r[8]?'Encuentra a '+r[8]+'.':'Sigue el sendero y supera el encuentro.';
}
function updateHud() {
  $('hud').hidden=screen!=='world';
  $('region').textContent=region(state.map)?.[1];
  $('area').textContent=areaName(state.map);
  $('hp').value=state.hp;
  $('hp-text').textContent=state.hp+'/'+maxHp;
  $('objective').textContent=objective();
  const person=nearby();
  $('prompt').hidden=!person;
  $('prompt').textContent=person?'E · '+person.name:'';
}
function switchScreen(to) {
  screen=to;queued=null;
  $('viewport').focus({preventScroll:true});
  renderUI();
}
function panel(title,body,extra='') {
  return `<div class="shade"><section class="panel ${extra}" aria-label="${title}"><header class="panel-header"><h2>${title}</h2><button class="chip" data-act="close">Cerrar</button></header>${body}</section></div>`;
}
const titleHtml=`<nav class="title-menu" aria-label="Menú principal">
  <button class="menu-button" data-act="new">Nueva aventura</button>
  <button class="menu-button" data-act="continue">Continuar</button>
  <button class="menu-button" data-act="help">Controles</button>
</nav>`;
function statBar(name,hp,max,cls) {
  return `<div class="battle-card ${cls}"><span>${name}</span><meter min="0" max="${max}" value="${hp}"></meter><small>${hp} / ${max} PV</small></div>`;
}
function battleUI() {
  const menu=battle.menu;
  const actions=menu==='inventory'?[['provisions','Lembas'],['tonic','Tónico'],['back','Volver']]:
    menu==='skill'?[['guard','Defender'],['strike','Golpe firme'],['back','Volver']]:
    [['attack','Atacar'],['skill','Habilidades'],['inventory','Mochila'],['run','Retirarse']];
  return `<div class="battle-ui">${statBar(foes[battle.enemy][0],battle.hp,battle.max,'opponent')}
    ${statBar('Frodo',state.hp,maxHp,'fighter')}
    <div class="battle-log" role="status">${battle.log}</div>
    <div class="commands">${battle.end?'<button class="menu-button" data-act="battle:finish">Continuar</button>':
    actions.map(([key,label])=>`<button class="menu-button" data-act="battle:${key}" ${(battle.busy||key==='provisions'&&!state.supplies||key==='tonic'&&!state.tonics)?'disabled':''}>${label}</button>`).join('')}</div>
  </div>`;
}
const pockets=['Objetos clave','Provisiones','Equipo','Reliquias','Ficha de héroe'];
function item(name,desc,action='',count='') {
  return `<div class="item"><div><strong>${name}</strong><br><small>${desc}</small></div>${action?
    `<button class="chip" data-act="${action}" ${!count||state.hp===maxHp?'disabled':''}>Usar · ${count}</button>`:`<span>${count}</span>`}</div>`;
}
function bagUI() {
  const tabs='<div class="tabs" role="tablist">'+pockets.map((p,i)=>`<button class="chip" role="tab" aria-selected="${i===bagTab}" data-act="tab:${i}">${p}</button>`).join('')+'</div>';
  const content=[
    item('Anillo Único',state.met?'Llévalo al Monte del Destino.':'Gandalf sabe más sobre este anillo.')+item('Mapa de la Tierra Media','Abre el atlas con M.'),
    item('Lembas','Recupera 16 PV.','eat',state.supplies)+item('Tónico','Recupera 30 PV.','drink',state.tonics),
    item(state.weapon?'Dardo':'Espada corta',state.weapon?'Aumenta el daño cuerpo a cuerpo.':'Arma inicial de Frodo.')+item(state.cloak?'Capa élfica':'Capa de viaje',state.cloak?'Reduce el daño recibido.':'Una capa sencilla para el camino.'),
    state.completed.some(r=>branches.find(b=>b[0]===r))?state.completed.filter(r=>branches.some(b=>b[0]===r)).map(r=>item(region(r)[6],region(r)[1])).join(''):item('Sin reliquias','Completa rutas secundarias para encontrar recuerdos.'),
    `<p>Frodo Bolsón · ${state.hp}/${maxHp} PV · ${state.coins} monedas · ${feats.filter(f=>state.completed.includes(f)).length}/8 hazañas</p>
    <div class="feats list">${feats.map(id=>`<div class="feat ${state.completed.includes(id)?'won':''}">${state.completed.includes(id)?'✓':'◇'} ${region(id)[6]??'La partida de la Comarca'}</div>`).join('')}</div>`
  ];
  return panel('Mochila',tabs+`<div class="list">${content[bagTab]}</div><div class="panel-footer"><button class="chip" data-act="title">Menú principal</button><button class="chip" data-act="save">Guardar</button></div>`);
}
function atlasUI() {
  const nodes=regions.map(r=>`<button class="node ${r[0]===selectedRegion?'active':''} ${unlocked(r[0])?'':'locked'}" style="left:${r[3]}%;top:${r[4]}%" aria-label="${r[1]}" title="${r[1]}" data-act="node:${r[0]}">${state.completed.includes(r[0])?'✓':parent(state.map)===r[0]?'•':''}</button>`).join('');
  const r=region(selectedRegion);
  const seen=state.visited.includes(selectedRegion);
  const open=unlocked(selectedRegion);
  const branch=branches.find(b=>b[0]===selectedRegion);
  const canTravel=seen||open&&!!branch;
  return `<div class="shade"><section class="panel atlas-panel" aria-label="Mapa de la Tierra Media">
    <div class="atlas">${nodes}</div><div class="atlas-info"><h2>Mapa de la Tierra Media</h2><strong>${r[1]}</strong><small>${r[2]}</small>
    <small>${state.completed.includes(r[0])?'Ruta completada':seen?'Lugar visitado':open?'Ruta disponible':branch?'Se abre tras '+region(branch[9])[1]:'Avanza en la historia'}</small>
    <button class="chip" data-act="travel" ${!canTravel?'disabled':''}>Viajar</button><button class="chip" data-act="close">Cerrar</button></div></section></div>`;
}
function renderUI() {
  updateHud();
  let html='';
  if(screen==='title')html=titleHtml;
  if(screen==='confirm')html=panel('Nueva aventura','<p>Empezar de nuevo sustituye la partida guardada.</p><div class="tabs"><button class="chip" data-act="confirm-new">Empezar de nuevo</button><button class="chip" data-act="close">Cancelar</button></div>');
  if(screen==='help')html=panel('Controles','<div class="list"><p>WASD o flechas · camina por la cuadrícula.</p><p>E o Espacio · habla o examina.</p><p>Enter o Esc · abre la mochila.</p><p>M · consulta el atlas y viaja a destinos disponibles.</p><p>En combate puedes usar el ratón o las teclas 1, 2, 3 y 4.</p></div>');
  if(screen==='dialogue')html=`<button class="dialogue" data-act="dialogue">${dialogue.name==='Gandalf'?'<img alt="" src="./assets/gandalf.webp">':''}<span><strong>${dialogue.name}</strong>${dialogue.lines[dialogue.index]}</span><span class="next">E ▾</span></button>`;
  if(screen==='bag')html=bagUI();
  if(screen==='map')html=atlasUI();
  if(screen==='battle')html=battleUI();
  $('overlay').innerHTML=html;
  if(screen==='title')$('overlay').querySelector('[data-act=continue]').disabled=!stored;
}
function begin(data) {
  state=data;step=null;warp=null;held.clear();
  $('fade').classList.remove('fading');
  snapCamera();
  switchScreen('world');save();
}
function converse(name,lines,done) {
  dialogue={name,lines,index:0,done};
  switchScreen('dialogue');
}
function nextLine() {
  dialogue.index++;
  if(dialogue.index<dialogue.lines.length){renderUI();return;}
  const done=dialogue.done;
  dialogue=null;
  switchScreen('world');done?.();updateHud();
}
function nearby() {
  const [dx,dy]=dirs[state.dir];
  const people=maps[state.map].people;
  return people.find(p=>p.x===state.x+dx&&p.y===state.y+dy)
    ??(state.map==='shire'&&state.x===16&&state.y===3?{name:'Bolsón Cerrado'}:null);
}
function interact() {
  const p=nearby();
  if(!p)return;
  if(p.name==='Bolsón Cerrado'){transition(['bag-end',8,7,'w']);return;}
  if(p.name==='Gandalf'){
    if(state.met){converse(p.name,['Sigue el camino hacia el puente oriental. En Bree encontrarás refugio.']);return;}
    converse(p.name,[
      'Frodo, el anillo que Bilbo dejó atrás ha despertado a un viejo enemigo.',
      'Sal de la Comarca por el puente oriental. Ve a Bree y sigue el camino hasta Rivendel.',
      'Lleva estas provisiones. Siempre puedes consultar el mapa con M.'
    ],()=>{state.met=true;state.supplies+=2;reward('shire');});
    return;
  }
  if(p.rest||p.name==='Posadera'){
    converse(p.name,[p.name==='Posadera'?'Siéntate junto al fuego. Aquí puedes reponer fuerzas.':'Te detienes a descansar. Has recuperado todos tus PV.'],()=>{
      state.hp=maxHp;
      if(p.name==='Posadera'&&!state.healed){state.supplies++;state.tonics++;state.healed=true;}
      save();
    });
    return;
  }
  if(p.region){
    const scenes={
      rivendell:'El Concilio ha decidido que la Comunidad custodiará el Anillo. Lleva a Dardo y cruza el paso de Caradhras.',
      lorien:'La oscuridad de Moria queda atrás. Esta capa te protegerá cuando lleguen los días de sombra.',
      argonath:'Hemos llegado a los pilares. Sigue hacia Rohan por el sendero del este.',
      havens:'Los barcos de Lindon aguardan a quienes dejan atrás la Tierra Media.',
      erebor:'La Montaña Solitaria recuerda a quienes volvieron a encender sus forjas.'
    };
    converse(p.name,[scenes[p.region]],()=>reward(p.region));return;
  }
  const lines={
    Sam:'El camino de la colina lleva a Bolsón Cerrado. Gandalf te espera dentro.',
    Molinero:'La posadera ha encendido el fuego. El Dragón Verde queda justo al norte.',
    Escritorio:'Hay un mapa doblado entre las cartas de Bilbo.'
  };
  converse(p.name,[lines[p.name]],()=>{
    if(p.name==='Escritorio'&&!state.table){state.tonics++;state.table=true;save();}
  });
}
function transition(target) {
  if(!target||warp)return;
  warp={target,start:performance.now(),applied:false};
  step=null;queued=null;
  $('fade').classList.add('fading');
}
function updateWarp(now) {
  if(!warp.applied&&now-warp.start>=165) {
    const [map,x,y,dir]=warp.target;
    Object.assign(state,{map,x,y,dir});
    if(!state.visited.includes(parent(map)))state.visited.push(parent(map));
    image(map);snapCamera();updateHud();save();
    warp.applied=true;
    $('fade').classList.remove('fading');
  }
  if(now-warp.start>=335)warp=null;
}
function travel() {
  const r=selectedRegion;
  if(!state.visited.includes(r)&&!(unlocked(r)&&branches.some(b=>b[0]===r)))return;
  switchScreen('world');
  transition(r==='shire'?[r,16,5,'w']:[r,2,12,'d']);
}
function startFight(enemy) {
  const hp=foes[enemy][1];
  battle={enemy,hp,max:hp,log:'¡'+foes[enemy][0]+' bloquea el sendero!',menu:'main',busy:false,end:null,start:performance.now()};
  switchScreen('battle');
}
function heal(key) {
  if(state[key]<=0||state.hp>=maxHp)return false;
  state[key]--;state.hp=Math.min(maxHp,state.hp+(key==='supplies'?16:30));
  if(screen!=='battle')save();
  return true;
}
function fight(action) {
  const duel=battle;
  if(duel.end&&action==='finish'){
    const result=duel.end;const map=state.map;
    battle=null;switchScreen('world');
    if(result==='win'){
      reward(map);
      if(map==='mordor')converse('Monte del Destino',['Frodo se aferra a la roca. El Anillo desaparece entre las llamas y la montaña tiembla.','La Tierra Media queda libre. Has completado la historia. Tu Ficha de Héroe guarda las hazañas del viaje.']);
    }
    else if(result==='loss'){
      state.hp=maxHp;transition([map,2,12,'d']);
    }
    else {
      const [x,y]=maps[map].trail[maps[map].challenge.index-2];
      Object.assign(state,{x,y,dir:'a'});snapCamera();
    }
    save();updateHud();return;
  }
  if(duel.busy||duel.end)return;
  if(['skill','inventory','back'].includes(action)){duel.menu=action==='back'?'main':action;renderUI();return;}
  if(action==='run'){duel.log='Regresas unos pasos para tomar aire.';duel.end='retreat';renderUI();return;}
  duel.menu='main';state.turns++;
  const consume={provisions:'supplies',tonic:'tonics'}[action];
  const guard=action==='guard';
  if(consume) {
    if(!heal(consume)){duel.log='Frodo ya tiene todos sus PV.';renderUI();return;}
    duel.log='Frodo recupera fuerzas.';
  } else if(guard){
    duel.log='Frodo se cubre y recupera 5 PV.';state.hp=Math.min(maxHp,state.hp+5);
  } else {
    const heavy=action==='strike';
    const dmg=(heavy?15:11)+state.weapon*3+(state.turns%3);
    duel.hp=Math.max(0,duel.hp-dmg);duel.hit=performance.now();
    duel.log=heavy?'¡Golpe firme! '+dmg+' de daño.':'Frodo inflige '+dmg+' de daño.';
    if(!duel.hp){duel.end='win';duel.log='¡Victoria! Encuentras provisiones y 8 monedas.';renderUI();return;}
  }
  duel.busy=true;renderUI();
  setTimeout(()=>{
    if(battle!==duel)return;
    const damage=Math.max(1,foes[duel.enemy][2]+state.turns%3-(guard?7:0)-(state.cloak?2:0)+(action==='strike'?2:0));
    state.hp=Math.max(0,state.hp-damage);
    duel.log=foes[duel.enemy][0]+' inflige '+damage+' de daño.';
    duel.busy=false;
    if(!state.hp){duel.end='loss';duel.log='Frodo despierta a salvo en la entrada de la ruta.';}
    renderUI();
  },420);
}
function act(value) {
  const [action,arg]=value.split(':');
  if(action==='close'){switchScreen(['help','confirm'].includes(screen)?'title':'world');return;}
  if(action==='new'){if(stored)switchScreen('confirm');else begin(fresh());return;}
  if(action==='confirm-new'){begin(fresh());return;}
  if(action==='continue'&&stored){begin(structuredClone(stored));return;}
  if(action==='help'||action==='title'){switchScreen(action);return;}
  if(action==='tab'){bagTab=Number(arg);renderUI();return;}
  if(action==='save'){save();$('overlay').querySelector('[data-act=save]').textContent='Guardado';return;}
  if(action==='eat'||action==='drink'){heal(action==='eat'?'supplies':'tonics');renderUI();return;}
  if(action==='node'){selectedRegion=arg;renderUI();$('overlay').querySelector(`[data-act="node:${arg}"]`)?.focus();return;}
  if(action==='travel'){travel();return;}
  if(action==='dialogue'){nextLine();return;}
  if(action==='battle'&&battle)fight(arg);
}
$('overlay').addEventListener('click',e=>{
  const button=e.target.closest('button[data-act]');
  if(button&&!button.disabled)act(button.dataset.act);
});
$('full').addEventListener('click',async ()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen();
    else await $('viewport').requestFullscreen();
  } catch { $('status').textContent='Pantalla completa no disponible'; }
});

const keys={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
function movementKey(key){return keys[key]??(key.length===1?key.toLowerCase():key);}
function press(key,repeating=false) {
  key=movementKey(key);
  if(warp)return;
  if(Object.hasOwn(dirs,key)){
    if(screen==='world'&&!repeating){
      held.add(key);queued=key;
      if(!step)move(key,performance.now());
    }
    return;
  }
  if(repeating)return;
  if(screen==='title'&&key==='Enter'){act(stored?'continue':'new');return;}
  if(['confirm','help'].includes(screen)&&key==='Escape'){act('close');return;}
  if(screen==='dialogue'&&['e',' ','Enter'].includes(key)){nextLine();return;}
  if(screen==='battle'){
    const buttons=[...$('overlay').querySelectorAll('button')];
    if(/^[1-4]$/.test(key))buttons[Number(key)-1]?.click();
    if(key==='Enter'&&battle.end)fight('finish');
    if(key==='Escape'&&battle.menu!=='main')fight('back');
    return;
  }
  if(screen==='bag'||screen==='map'){
    if(['Escape','Enter'].includes(key)||key==='m'&&screen==='map')switchScreen('world');
    return;
  }
  if(screen!=='world'||step)return;
  if(['e',' '].includes(key))interact();
  if(['Enter','Escape'].includes(key)){bagTab=0;switchScreen('bag');}
  if(key==='m'){selectedRegion=parent(state.map);switchScreen('map');}
}
window.addEventListener('keydown',e=>{
  const key=movementKey(e.key);
  if(e.target instanceof HTMLButtonElement&&[' ','Enter'].includes(key))return;
  if(['w','a','s','d','e',' ','Enter','Escape','m','1','2','3','4'].includes(key)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
    e.preventDefault();press(key,e.repeat);
  }
});
window.addEventListener('keyup',e=>held.delete(movementKey(e.key)));
window.addEventListener('blur',()=>{held.clear();queued=null;});
for(const button of document.querySelectorAll('[data-key]')){
  const key=button.dataset.key;
  if(Object.hasOwn(dirs,key)){
    button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);press(key);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>held.delete(key));
  } else button.addEventListener('click',()=>press(key));
}

function patrol(map,t=clock) {
  if(!map.challenge||state.completed.includes(map.id))return null;
  const {id,index}=map.challenge;
  const sequence=[0,1,2,1];
  const phase=Math.floor(t/520);
  const a=sequence[phase%4],b=sequence[(phase+1)%4];
  const [x,y]=map.trail[index+a];
  const [tx,ty]=map.trail[index+b];
  return {x,y,id,tx,ty,progress:(t%520)/520,dir:tx>x?3:tx<x?2:ty>y?0:1,index};
}
function move(dir,now) {
  queued=null;
  state.dir=dir;
  updateHud();
  const map=maps[state.map];
  const [dx,dy]=dirs[dir],x=state.x+dx,y=state.y+dy;
  if(map.blocked[y]?.[x]!==false||map.people.some(p=>p.x===x&&p.y===y))return;
  motion++;
  step={x,y,fromX:state.x,fromY:state.y,start:now,delay:125};
}
function update(now) {
  if(warp){updateWarp(now);return;}
  if(screen!=='world')return;
  if(step&&now-step.start<step.delay)return;
  if(step){
    const map=maps[state.map];
    state.x=step.x;state.y=step.y;step=null;
    const key=state.x+','+state.y;
    const portal=map.doors[key];
    if(portal){
      if(state.map==='shire'&&portal[0]==='bree'&&!state.met){
        converse('Frodo',['Primero debo hablar con Gandalf en Bolsón Cerrado.']);
      }else if(map.exit&&key===map.exit.join(',')&&!state.completed.includes(map.id)){
        converse('Frodo',['Aún queda algo por hacer en esta ruta.']);
      }else transition(portal);
      return;
    }
    const foe=patrol(map);
    if(foe){
      const [x,y]=map.trail[foe.index+2];
      if(state.x===x&&state.y===y||state.x===foe.x&&state.y===foe.y){
        startFight(foe.id);return;
      }
    }
    save();updateHud();
  }
  const key=queued??[...held].at(-1);
  if(key)move(key,now);
}
function position(t) {
  if(!step)return {x:state.x*TILE+16,y:state.y*TILE+27};
  const p=Math.min(1,Math.max(0,(t-step.start)/step.delay));
  return {x:(step.fromX+(step.x-step.fromX)*p)*TILE+16,y:(step.fromY+(step.y-step.fromY)*p)*TILE+27};
}
function targetCamera(p) {
  const {w,h}=maps[state.map];
  return {x:Math.min(Math.max(0,w*TILE-VIEW.w),Math.max(0,p.x-VIEW.w/2)),
    y:Math.min(Math.max(0,h*TILE-VIEW.h),Math.max(0,p.y-VIEW.h/2))};
}
function snapCamera(){cam=targetCamera(position(0));}
function sprite(id,col,row,size,x,y,scale=1) {
  const side=Math.round(size*scale);
  draw(id,col*size,row*size,size,size,Math.round(x-side/2),Math.round(y-side),side,side);
}
function tileDiamond(x,y,color) {
  const px=x*TILE+16,py=y*TILE+24;
  ctx.fillStyle='#192118';ctx.fillRect(px-9,py-4,18,8);
  ctx.fillStyle=color;ctx.fillRect(px-6,py-2,12,4);ctx.fillRect(px-2,py-5,4,10);
}
const trailLayers=new Map();
function trailLayer(map) {
  if(trailLayers.has(map.id))return trailLayers.get(map.id);
  const surface=document.createElement('canvas');
  surface.width=map.w*TILE;surface.height=map.h*TILE;
  const g=surface.getContext('2d');
  const guide=map.people.find(p=>p.region);
  const paths=[map.trail,[[2,11],[2,13]]];
  if(guide)paths.push([[guide.x,guide.y-1],[guide.x,guide.y+1]]);
  g.lineJoin='round';g.lineCap='round';
  g.beginPath();
  for(const path of paths)for(const [i,[x,y]] of path.entries()) {
    if(i===0)g.moveTo(x*TILE+16,y*TILE+23);else g.lineTo(x*TILE+16,y*TILE+23);
  }
  g.strokeStyle='#1c271ca8';g.lineWidth=25;g.stroke();
  g.strokeStyle=map.color;g.lineWidth=20;g.stroke();
  const bounds=g.getImageData(0,0,surface.width,surface.height).data;
  for(let y=2;y<surface.height;y+=3){
    for(let x=2;x<surface.width;x+=3){
      const offset=(y*surface.width+x)*4;
      if(bounds[offset+3]<238)continue;
      const n=(Math.imul(x+map.id.length,16777619)^Math.imul(y,73244475))>>>0;
      g.fillStyle=['#392c2133','#f7dda83c','#20241a27','#fcf1d526'][n%4];
      g.fillRect(x,y,1+(n>>>4)%3,1+(n>>>6)%2);
    }
  }
  trailLayers.set(map.id,surface);
  return surface;
}
function drawTrail(map) {
  if(!map.trail)return;
  ctx.fillStyle='#101b1829';ctx.fillRect(0,0,map.w*TILE,map.h*TILE);
  ctx.drawImage(trailLayer(map),0,0);
  const [ex,ey]=map.exit;
  tileDiamond(ex,ey,state.completed.includes(map.id)?'#e5ba64':'#777865');
  tileDiamond(2,13,'#b1aa73');
}
function shireAmbience(now) {
  for(const [x,y,phase] of [[535,5,0],[775,128,240],[860,330,480]]){
    for(let i=0;i<4;i++){
      const drift=((now+phase+i*290)%1160)/1160;
      ctx.fillStyle=`rgba(236,232,206,${(1-drift)*.31})`;
      const size=2+Math.floor(drift*4);
      ctx.fillRect(x+Math.floor(drift*12)+i%2,y-Math.floor(drift*19),size,size);
    }
  }
}
function pin(x,y,now) {
  const offset=Math.floor(Math.sin(now/190)*2);
  ctx.fillStyle='#231b13';ctx.fillRect(x-4,y+offset-3,8,7);
  ctx.fillStyle='#f6d487';ctx.fillRect(x-2,y+offset-3,4,6);
}
function drawWorld(now,dt) {
  const map=maps[state.map],p=position(now),target=targetCamera(p);
  const f=1-Math.exp(-dt/100);
  cam.x+=(target.x-cam.x)*f;cam.y+=(target.y-cam.y)*f;
  ctx.fillStyle='#151b16';ctx.fillRect(0,0,VIEW.w,VIEW.h);
  ctx.save();
  ctx.translate(-Math.round(cam.x),-Math.round(cam.y));
  // The interiors have ten 32 px rows and a 4 px floor border.
  draw(map.id,0,0,map.w*TILE,Math.max(map.h*TILE,VIEW.h));
  drawTrail(map);
  if(map.id==='shire'){
    shireAmbience(now);
    tileDiamond(16,2,'#e5ba64');tileDiamond(20,16,'#e5ba64');tileDiamond(29,8,state.met?'#e5ba64':'#777865');
  }
  if(map.id==='bag-end'||map.id==='green-dragon')tileDiamond(8,9,'#e5ba64');
  const actors=[];
  for(const person of map.people) {
    const x=person.x*TILE+16,y=person.y*TILE+28;
    if(person.name==='Escritorio')continue;
    actors.push({y,paint(){
      if(person.name==='Gandalf'){
        sprite('gandalf-world',0,0,48,x,y,.94);
      }else if(person.rest){
        ctx.fillStyle='#353d3c';ctx.fillRect(x-7,y-16,14,16);
        ctx.fillStyle='#858f7f';ctx.fillRect(x-5,y-17,10,9);
        ctx.fillStyle='#cab783';ctx.fillRect(x-2,y-14,4,4);
      }else if(person.region) sprite('hero',0,0,48,x,y,.84);
      if(person.name==='Gandalf'&&!state.met||person.region&&!state.completed.includes(person.region))pin(x,y-48,now);
    }});
  }
  const foe=patrol(map,now);
  if(foe){
    const x=(foe.x+(foe.tx-foe.x)*foe.progress)*TILE+16;
    const y=(foe.y+(foe.ty-foe.y)*foe.progress)*TILE+26;
    actors.push({y,paint:()=>sprite('patrols',foe.id,foe.dir,40,x,y,1.05)});
  }
  actors.push({y:p.y,paint(){
    ctx.fillStyle='#17211570';ctx.fillRect(Math.round(p.x-9),Math.round(p.y-4),18,5);
    const frame=step?(Math.floor((now-step.start)/43)%2===0?1+motion%2:0):0;
    sprite('hero',frame,dirs[state.dir][2],48,p.x,p.y,.91);
  }});
  actors.sort((a,b)=>a.y-b.y).forEach(actor=>actor.paint());
  ctx.restore();
}
function oval(x,y,rx,ry,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
function drawBattle(now) {
  const map=maps[state.map];
  draw(map.id,0,0,VIEW.w,VIEW.h);
  const g=ctx.createLinearGradient(0,0,0,VIEW.h);
  g.addColorStop(0,'#1f2c2459');g.addColorStop(1,'#111a14ef');
  ctx.fillStyle=g;ctx.fillRect(0,0,VIEW.w,VIEW.h);
  oval(403,165,101,25,'#14231a');oval(403,159,99,23,map.color);
  oval(145,232,116,29,'#14231a');oval(145,226,113,26,map.color);
  oval(403,160,52,10,'#161c1869');oval(145,226,52,12,'#161c1869');
  const flash=battle.hit&&now-battle.hit<200?Math.round(Math.sin((now-battle.hit)/15)*6):0;
  if(battle.enemy<4)draw('foes',foes[battle.enemy][3]*144,0,144,224,350+flash,23,106,141);
  else sprite('patrols',battle.enemy,0,40,405+flash,164,3.55);
  sprite('hero',0,1,48,145,226,2.52);
}
function tick(now) {
  const dt=Math.min(40,now-(last||now));last=now;clock=now;
  update(now);
  if(['title','help','confirm'].includes(screen)){
    ctx.fillStyle='#1b2b1d';ctx.fillRect(0,0,VIEW.w,VIEW.h);
    draw('title',0,0,VIEW.w,VIEW.h);
  }else if(screen==='battle')drawBattle(now);
  else drawWorld(now,dt);
  requestAnimationFrame(tick);
}
renderUI();
requestAnimationFrame(tick);
