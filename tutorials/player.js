const menu=document.querySelector('#menu');
const links=document.querySelector('#links');
function toggle(open){
  links.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
}
menu.onclick=()=>toggle(!links.classList.contains('open'));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&links.classList.contains('open')){
    toggle(false);
    menu.focus();
  }
});
links.onclick=()=>toggle(false);

const video=document.querySelector('video');
if(video){
  const start=document.querySelector('.start');
  const steps=[...document.querySelectorAll('[data-seek]')];
  video.controls=false;
  const play=async at=>{
    video.controls=true;
    if(at!==undefined)video.currentTime=at;
    try{
      await video.play();
    }catch{
      // The external link and written steps also work without the local file.
      document.querySelector('.fallback').focus();
    }
  };
  start.onclick=()=>play();
  video.addEventListener('play',()=>{start.hidden=true});
  video.addEventListener('ended',()=>{start.hidden=false;video.controls=false});
  steps.forEach(button=>button.onclick=()=>{
    play(Number(button.dataset.seek));
    if(innerWidth<=780)video.scrollIntoView({block:'center'});
  });
  video.addEventListener('timeupdate',()=>{
    const current=steps.filter(button=>Number(button.dataset.seek)<=video.currentTime).pop();
    for(const button of steps){
      if(button===current&&!video.ended)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
  });
}
