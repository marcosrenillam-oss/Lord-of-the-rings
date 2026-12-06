const installButton=document.getElementById('install');
let offer;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  offer=event;
  installButton.hidden=false;
});
installButton.addEventListener('click',async ()=>{
  if(!offer)return;
  const prompt=offer;
  offer=null;installButton.hidden=true;
  await prompt.prompt();
});
window.addEventListener('appinstalled',()=>{installButton.hidden=true;});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
