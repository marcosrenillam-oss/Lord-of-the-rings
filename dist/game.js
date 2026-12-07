import {paintGround, sceneProps, floorShadow} from './scene.js';
import {TILE, VIEW, ZOOM, dirs, chapters, branches, regions, feats, foes, maps, parent, region, areaName, canWalk, openGround, portalAt} from './world.js';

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
const journeyFiles=['travel-parchment','title','hero','hero-female','residents','world-atlas','gandalf-world','gandalf','patrols','foes'];
image('travel-parchment');
function ready(id) {
  const img=image(id);
  if(img.complete)return Promise.resolve();
  return new Promise(resolve=>{
    img.addEventListener('load',resolve,{once:true});
    img.addEventListener('error',resolve,{once:true});
  });
}

const slots='middle-earth-chronicles-v1';
const maxHp=44;
let stored=load();
let state=fresh();
let screen='loading';
let loading={title:'Preparando la Tierra Media',ratio:0};
let chosenHero='frodo';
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

const adventurers={frodo:{name:'Frodo',art:'hero',type:'Hobbit'},mara:{name:'Mara',art:'hero-female',type:'Hobbit'}};
const hero=()=>adventurers[state.hero]??adventurers.frodo;
function fresh() {
  return {hero:'frodo',map:'shire',x:maps.shire.spawn[0],y:maps.shire.spawn[1],dir:maps.shire.spawn[2],hp:maxHp,supplies:3,tonics:1,coins:0,met:false,table:false,completed:[],visited:['shire'],weapon:0,cloak:false,healed:false,turns:0};
}
function load() {
  try {
    const data=JSON.parse(localStorage.getItem(slots));
    if(!data||!Object.hasOwn(maps,data.map)||!Array.isArray(data.completed)||!Array.isArray(data.visited)||!Object.hasOwn(dirs,data.dir)) return null;
    const migrated={...fresh(),...data};
    if(data.terrainVersion!==3||!openGround(data.map,data.x,data.y)){
      const [x,y,dir]=maps[data.map].spawn;
      Object.assign(migrated,{x,y,dir});
    }
    return migrated;
  } catch { return null; }
}
function save() {
  try {
    state.terrainVersion=3;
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
  $('traveler').textContent=hero().name.toUpperCase();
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
    ${statBar(hero().name,state.hp,maxHp,'fighter')}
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
    `<p>${hero().name} · ${state.hp}/${maxHp} PV · ${state.coins} monedas · ${feats.filter(f=>state.completed.includes(f)).length}/8 hazañas</p>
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
  if(screen==='loading')html=`<div class="loading-panel" role="status"><span>TIERRA MEDIA</span><strong>${loading.title}</strong><progress max="1" value="${loading.ratio}" aria-label="Carga del juego"></progress></div>`;
  if(screen==='choose'){
    const cards=Object.entries(adventurers).map(([id,a])=>`<button class="hero-card ${id===chosenHero?'chosen':''}" aria-pressed="${id===chosenHero}" data-act="hero:${id}"><span class="hero-pose" style="--sprite:url('${file(a.art)}')"></span><strong>${a.name}</strong><small>${a.type}</small></button>`).join('');
    html=panel('Elige a tu protagonista',`<div class="hero-cards">${cards}</div><div class="panel-footer"><button class="chip" data-act="start">Comenzar viaje</button></div>`,'selection');
  }
  if(screen==='confirm')html=panel('Nueva aventura','<p>Empezar de nuevo sustituye la partida guardada.</p><div class="tabs"><button class="chip" data-act="confirm-new">Empezar de nuevo</button><button class="chip" data-act="close">Cancelar</button></div>');
  if(screen==='help')html=panel('Controles','<div class="list"><p>WASD · camina por la cuadrícula.</p><p>E o Espacio · habla o examina.</p><p>Enter o Esc · abre la mochila.</p><p>M · consulta el atlas y viaja a destinos disponibles.</p><p>En combate puedes usar el ratón o las teclas 1, 2, 3 y 4.</p></div>');
  if(screen==='dialogue')html=`<button class="dialogue" data-act="dialogue">${dialogue.name==='Gandalf'?'<img alt="" src="./assets/gandalf.webp">':''}<span><strong>${dialogue.name}</strong>${dialogue.lines[dialogue.index]}</span><span class="next">E ▾</span></button>`;
  if(screen==='bag')html=bagUI();
  if(screen==='map')html=atlasUI();
  if(screen==='encounter')html='<div class="encounter-wipe" aria-hidden="true"></div>';
  if(screen==='battle')html=battleUI();
  $('overlay').innerHTML=html;
  if(screen==='title')$('overlay').querySelector('[data-act=continue]').disabled=!stored;
}
async function prepare(title,ids,minTime=580) {
  held.clear();queued=null;
  loading={title,ratio:0};
  switchScreen('loading');
  let done=0;
  await Promise.all([
    ...ids.map(async id=>{await ready(id);loading.ratio=++done/ids.length;renderUI();}),
    new Promise(resolve=>setTimeout(resolve,minTime))
  ]);
}
async function begin(data) {
  await prepare('Tu viaje comienza', ['hero', 'hero-female', 'residents', 'world-atlas', 'gandalf-world']);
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
function inFront() {
  const [dx,dy]=dirs[state.dir];
  return [state.x+dx,state.y+dy];
}
function nearby() {
  const [x,y]=inFront(),map=maps[state.map];
  const gate=portalAt(map,x,y,state.dir);
  const local=map.people.find(p=>p.x===x&&p.y===y);
  if(local)return local;
  if(gate&&available(gate))return {name:gate.name,gate};
  const foe=patrol(map);
  if(foe&&[[foe.x,foe.y],[foe.tx,foe.ty]].some(([px,py])=>px===x&&py===y))return {name:foes[foe.id][0],enemy:foe.id};
  return null;
}
function interact() {
  const p=nearby();
  if(!p)return;
  if(p.gate){transition(p.gate.target);return;}
  if(p.enemy!=null){startFight(p.enemy);return;}
  if(p.look)p.face=[1,0,3,2][dirs[state.dir][2]];
  if(p.name==='Gandalf'){
    if(state.met){converse(p.name,['Sigue el camino hacia el puente oriental. En Bree encontrarás refugio.']);return;}
    converse(p.name,[
      `${hero().name}, el anillo que Bilbo dejó atrás ha despertado a un viejo enemigo.`,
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
    Rosita:'Desde aquí, el sendero junto a la cerca llega al puente que sale hacia Bree.',
    Merry:'Los vecinos están dejando comida bajo el árbol para la fiesta.',
    Pippin:'Si el viaje se hace largo, guarda algo de lembas para la vuelta.',
    Cebadilla:'Si vas a continuar hacia Rivendel, atraviesa Bree por el este. Un orco ronda la plaza.',
    'Jinete de Rohan':'El terreno se abre al este de Edoras. Busca la salida al otro lado de los campos.',
    'Guardia de Gondor':'Los caminos de la ciudad siguen las terrazas. Ten cuidado en el paso de arriba.',
    'Mercader de Rhûn':'Los barcos llevan provisiones de un extremo del lago al otro.',
    'Vigía de Umbar':'Desde la dársena se ve todo el puerto. Cuidado en los muelles al anochecer.',
    Escritorio:'Hay un mapa doblado entre las cartas de Bilbo.'
  };
  converse(p.name,[lines[p.name]??'Buen viaje.'],()=>{
    if(p.name==='Escritorio'&&!state.table){state.tonics++;state.table=true;save();}
  });
}
function available(gate) {
  return !gate.requires||state.completed.includes(gate.requires);
}
function transition(target) {
  if(!target||warp||screen==='loading')return;
  const [map]=target;
  step=null;queued=null;held.clear();
  if(parent(map)!==parent(state.map)){
    void enterRegion(target);
    return;
  }
  warp={target,start:performance.now(),applied:false};
  $('fade').classList.add('fading');
}
function place([map,x,y,dir]) {
  Object.assign(state,{map,x,y,dir});
  if(!state.visited.includes(parent(map)))state.visited.push(parent(map));
  snapCamera();updateHud();save();
}
async function enterRegion(target){
  const [map]=target;
  await prepare('Camino a '+region(map)[1],['travel-parchment','residents'],720);
  place(target);switchScreen('world');
}
function updateWarp(now) {
  if(!warp.applied&&now-warp.start>=165) {
    place(warp.target);warp.applied=true;
    $('fade').classList.remove('fading');
  }
  if(now-warp.start>=335)warp=null;
}
function travel() {
  const r=selectedRegion;
  if(!state.visited.includes(r)&&!(unlocked(r)&&branches.some(b=>b[0]===r)))return;
  switchScreen('world');
  transition([r,...maps[r].spawn]);
}
function startFight(enemy) {
  const hp=foes[enemy][1];
  held.clear();queued=null;
  battle={enemy,hp,max:hp,log:'¡'+foes[enemy][0]+' bloquea el sendero!',menu:'main',busy:false,end:null,start:performance.now()};
  switchScreen('encounter');
  const duel=battle;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  setTimeout(()=>{
    if(screen==='encounter'&&battle===duel)switchScreen('battle');
  },reduced?100:440);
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
      if(map==='mordor')converse('Monte del Destino',[`${hero().name} se aferra a la roca. El Anillo desaparece entre las llamas y la montaña tiembla.`,'La Tierra Media queda libre. Has completado la historia. Tu Ficha de Héroe guarda las hazañas del viaje.']);
    }
    else if(result==='loss'){
      state.hp=maxHp;transition([map,...maps[map].spawn]);
    }
    else {
      const [x,y,dir]=maps[map].spawn;
      Object.assign(state,{x,y,dir});snapCamera();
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
    if(!heal(consume)){duel.log=hero().name+' ya tiene todos sus PV.';renderUI();return;}
    duel.log=hero().name+' recupera fuerzas.';
  } else if(guard){
    duel.log=hero().name+' se cubre y recupera 5 PV.';state.hp=Math.min(maxHp,state.hp+5);
  } else {
    const heavy=action==='strike';
    const dmg=(heavy?15:11)+state.weapon*3+(state.turns%3);
    duel.hp=Math.max(0,duel.hp-dmg);duel.hit=performance.now();
    duel.log=heavy?'¡Golpe firme! '+dmg+' de daño.':hero().name+' inflige '+dmg+' de daño.';
    if(!duel.hp){duel.end='win';duel.log='¡Victoria! Encuentras provisiones y 8 monedas.';renderUI();return;}
  }
  duel.busy=true;renderUI();
  setTimeout(()=>{
    if(battle!==duel)return;
    const damage=Math.max(1,foes[duel.enemy][2]+state.turns%3-(guard?7:0)-(state.cloak?2:0)+(action==='strike'?2:0));
    state.hp=Math.max(0,state.hp-damage);
    duel.log=foes[duel.enemy][0]+' inflige '+damage+' de daño.';
    duel.busy=false;
    if(!state.hp){duel.end='loss';duel.log=hero().name+' despierta a salvo en la entrada de la ruta.';}
    renderUI();
  },420);
}
function act(value) {
  const [action,arg]=value.split(':');
  if(action==='close'){switchScreen(['help','confirm','choose'].includes(screen)?'title':'world');return;}
  if(action==='new'){chosenHero='frodo';switchScreen(stored?'confirm':'choose');return;}
  if(action==='confirm-new'){switchScreen('choose');return;}
  if(action==='hero'&&Object.hasOwn(adventurers,arg)){chosenHero=arg;renderUI();return;}
  if(action==='start'&&screen==='choose'){void begin({...fresh(),hero:chosenHero});return;}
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

function movementKey(key){return key.length===1?key.toLowerCase():key;}
function press(key,repeating=false) {
  key=movementKey(key);
  if(warp||screen==='loading'||screen==='encounter')return;
  if(Object.hasOwn(dirs,key)){
    if(screen==='world'&&!repeating){
      held.add(key);queued=key;
      if(!step)move(key,performance.now());
    }
    return;
  }
  if(repeating)return;
  if(screen==='title'&&key==='Enter'){act(stored?'continue':'new');return;}
  if(['confirm','help','choose'].includes(screen)&&key==='Escape'){act('close');return;}
  if(screen==='choose'){
    if(key==='1'||key==='2')act('hero:'+(key==='1'?'frodo':'mara'));
    if(key==='Enter')act('start');
    return;
  }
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
  const challenge=map.challenge;
  if(!challenge||state.completed.includes(map.id)||challenge.patrol.length<2)return null;
  const path=challenge.patrol,period=(path.length-1)*2;
  const index=n=>n<path.length?n:period-n;
  const phase=Math.floor(t/520)%period;
  const [x,y]=path[index(phase)], [tx,ty]=path[index((phase+1)%period)];
  return {x,y,id:challenge.id,tx,ty,progress:(t%520)/520,dir:tx>x?3:tx<x?2:ty>y?0:1};
}
function occupies(foe,x,y) {
  return foe&&(foe.x===x&&foe.y===y||foe.tx===x&&foe.ty===y);
}
function updateResidents(map,now) {
  for(const person of map.people){
    if(!person.walk)continue;
    if(person.step){
      if(now<person.step.start+320)continue;
      person.step=null;
      person.nextStep=now+2200+person.x%3*330;
      continue;
    }
    person.nextStep??=now+2800+person.x%5*250;
    if(now<person.nextStep)continue;
    const target=((person.walkIndex??0)+1)%person.walk.length;
    const [x,y]=person.walk[target];
    const approaching=state.x===x&&state.y===y||step?.x===x&&step?.y===y;
    if(approaching||!canWalk(map,x,y)||map.doors[x+','+y]){
      person.nextStep=now+1100;continue;
    }
    person.face=x>person.x?3:x<person.x?2:y>person.y?0:1;
    person.step={x:person.x,y:person.y,start:now};
    Object.assign(person,{x,y,walkIndex:target});
  }
}
function residentBlocks(map,x,y){
  return map.people.some(p=>p.step?.x===x&&p.step?.y===y);
}
function move(dir,now) {
  queued=null;
  state.dir=dir;
  updateHud();
  const map=maps[state.map];
  const [dx,dy]=dirs[dir],x=state.x+dx,y=state.y+dy;
  const gate=portalAt(map,x,y,dir);
  if(gate){
    if(available(gate))transition(gate.target);
    else {
      held.clear();
      converse(hero().name,[state.map==='shire'?'Primero debo hablar con Gandalf en Bolsón Cerrado.':'Aún queda algo por hacer en esta ruta.']);
    }
    return;
  }
  if(!canWalk(map,x,y)||residentBlocks(map,x,y)||map.doors[x+','+y])return;
  const foe=patrol(map);
  if(occupies(foe,x,y)){startFight(foe.id);return;}
  motion++;
  step={x,y,fromX:state.x,fromY:state.y,start:now,delay:125};
}
function update(now) {
  if(warp){updateWarp(now);return;}
  if(screen!=='world')return;
  updateResidents(maps[state.map],now);
  if(step&&now-step.start<step.delay)return;
  if(step){
    state.x=step.x;state.y=step.y;step=null;
    save();updateHud();
  }
  const foe=patrol(maps[state.map],now);
  if(occupies(foe,state.x,state.y)){startFight(foe.id);return;}
  const key=queued??[...held].at(-1);
  if(key)move(key,now);
}
function position(t) {
  if(!step)return {x:state.x*TILE+16,y:state.y*TILE+16};
  const p=Math.min(1,Math.max(0,(t-step.start)/step.delay));
  return {x:(step.fromX+(step.x-step.fromX)*p)*TILE+16,y:(step.fromY+(step.y-step.fromY)*p)*TILE+16};
}
function targetCamera(p) {
  const {w,h}=maps[state.map];
  return {x:Math.min(Math.max(0,w*TILE-VIEW.w/ZOOM),Math.max(0,p.x-VIEW.w/(2*ZOOM))),
    y:Math.min(Math.max(0,h*TILE-VIEW.h/ZOOM),Math.max(0,p.y-VIEW.h/(2*ZOOM)))};
}
function snapCamera(){cam=targetCamera(position(0));}
function sprite(id,col,row,size,x,y,scale=1) {
  const side=Math.round(size*scale);
  draw(id,col*size,row*size,size,size,Math.round(x-side/2),Math.round(y-side),side,side);
}
function paintGate(x,y,gate) {
  if(!available(gate))return;
  const [dx,dy]=dirs[gate.dir];
  const px=x*TILE+16-dx*13,py=y*TILE+16-dy*12;
  ctx.save();
  ctx.translate(px,py);
  ctx.fillStyle=gate.kind==='door'?'#f4d184bf':'#f3d9a79c';
  if(gate.kind==='door'){
    ctx.fillRect(-2,-1,4,2);ctx.fillRect(-1,-2,2,4);
  }else{
    ctx.rotate(Math.atan2(dy,dx));
    ctx.beginPath();
    ctx.moveTo(-5,-1);ctx.lineTo(1,-1);ctx.lineTo(1,-4);ctx.lineTo(6,0);
    ctx.lineTo(1,4);ctx.lineTo(1,1);ctx.lineTo(-5,1);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
const cast=['sam','rosie','pippin','keeper','elf','lady','ranger','guard','smith'];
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
  ctx.scale(ZOOM,ZOOM);
  ctx.translate(-Math.round(cam.x),-Math.round(cam.y));
  const bounds={x:cam.x,y:cam.y,right:cam.x+VIEW.w/ZOOM,bottom:cam.y+VIEW.h/ZOOM};
  const atlas=image('world-atlas');
  paintGround(ctx,map,TILE,now,bounds,atlas);
  for(const [key,gate] of Object.entries(map.doors)){
    const [x,y]=key.split(',').map(Number);
    paintGate(x,y,gate);
  }
  const actors=sceneProps(ctx,map,TILE,bounds,atlas);
  for(const person of map.people) {
    const part=person.step?Math.min(1,Math.max(0,(now-person.step.start)/320)):1;
    const x=((person.step?.x??person.x)*(1-part)+person.x*part)*TILE+16;
    const y=((person.step?.y??person.y)*(1-part)+person.y*part)*TILE+17;
    const bob=person.step?Math.round(Math.sin(part*Math.PI*2)*1.5):0;
    if(person.name==='Escritorio')continue;
    actors.push({y,paint(){
      floorShadow(ctx,x,y,8);
      if(person.name==='Gandalf'){
        sprite('gandalf-world',0,0,48,x,y,.79);
      }else if(person.rest){
        ctx.fillStyle='#353d3c';ctx.fillRect(x-7,y-16,14,16);
        ctx.fillStyle='#858f7f';ctx.fillRect(x-5,y-17,10,9);
        ctx.fillStyle='#cab783';ctx.fillRect(x-2,y-14,4,4);
      }else if(cast.includes(person.look))sprite('residents',cast.indexOf(person.look),person.face,48,x,y+bob,.72);
      if(person.name==='Gandalf'&&!state.met||person.region&&!state.completed.includes(person.region))pin(x,y-38,now);
    }});
  }
  const foe=patrol(map,now);
  if(foe){
    const x=(foe.x+(foe.tx-foe.x)*foe.progress)*TILE+16;
    const y=(foe.y+(foe.ty-foe.y)*foe.progress)*TILE+17;
    actors.push({y,paint(){floorShadow(ctx,x,y,8);sprite('patrols',foe.id,foe.dir,40,x,y,.93);}});
  }
  actors.push({y:p.y,paint(){
    floorShadow(ctx,p.x,p.y,8);
    const frame=step?(Math.floor((now-step.start)/43)%2===0?1+motion%2:0):0;
    sprite(hero().art,frame,dirs[state.dir][2],48,p.x,p.y,.74);
  }});
  actors.sort((a,b)=>a.y-b.y).forEach(actor=>actor.paint());
  ctx.restore();
}
function oval(x,y,rx,ry,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
function drawBattle(now) {
  const map=maps[state.map];
  const view=targetCamera(position(now));
  const bounds={...view,right:view.x+VIEW.w/ZOOM,bottom:view.y+VIEW.h/ZOOM};
  const atlas=image('world-atlas');
  ctx.save();
  ctx.scale(ZOOM,ZOOM);ctx.translate(-Math.round(view.x),-Math.round(view.y));
  paintGround(ctx,map,TILE,now,bounds,atlas);
  sceneProps(ctx,map,TILE,bounds,atlas).sort((a,b)=>a.y-b.y).forEach(prop=>prop.paint());
  ctx.restore();
  const g=ctx.createLinearGradient(0,0,0,VIEW.h);
  g.addColorStop(0,'#1f2c2459');g.addColorStop(1,'#111a14ef');
  ctx.fillStyle=g;ctx.fillRect(0,0,VIEW.w,VIEW.h);
  oval(403,165,101,25,'#14231a');oval(403,159,99,23,map.color);
  oval(145,232,116,29,'#14231a');oval(145,226,113,26,map.color);
  oval(403,160,52,10,'#161c1869');oval(145,226,52,12,'#161c1869');
  const flash=battle.hit&&now-battle.hit<200?Math.round(Math.sin((now-battle.hit)/15)*6):0;
  if(battle.enemy<4)draw('foes',foes[battle.enemy][3]*144,0,144,224,350+flash,23,106,141);
  else sprite('patrols',battle.enemy,0,40,405+flash,164,3.55);
  sprite(hero().art,0,1,48,145,226,2.52);
}
function tick(now) {
  const dt=Math.min(40,now-(last||now));last=now;clock=now;
  update(now);
  if(screen==='loading'){
    ctx.fillStyle='#372c1e';ctx.fillRect(0,0,VIEW.w,VIEW.h);
    draw('travel-parchment',0,0,VIEW.w,VIEW.h);
  }else if(['title','help','confirm','choose'].includes(screen)){
    ctx.fillStyle='#1b2b1d';ctx.fillRect(0,0,VIEW.w,VIEW.h);
    draw('title',0,0,VIEW.w,VIEW.h);
  }else if(screen==='battle')drawBattle(now);
  else drawWorld(now,dt);
  requestAnimationFrame(tick);
}
renderUI();
requestAnimationFrame(tick);
void prepare('Preparando la Tierra Media',journeyFiles,900).then(()=>switchScreen('title'));
