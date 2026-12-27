const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const views=all('.glass picture');
const dialog=$('#zoom');
let current=0;
function showShelf(index){
  current=index;
  views.forEach((picture,i)=>picture.setAttribute('aria-hidden',i!==index));
  all('.mode').forEach((key,i)=>key.setAttribute('aria-pressed',i%2===index));
  if(dialog.open){
    const img=views[index].querySelector('img');
    $('#large').src=img.currentSrc || img.src;
    $('#large').alt=img.alt;
  }
}
all('.mode').forEach((key,i)=>key.onclick=()=>showShelf(i%2));
$('#expand').onclick=$('#enlarge').onclick=()=>{
  dialog.showModal();
  showShelf(current);
  $('.pan').scrollTo(0,0);
};
$('#closer').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
views.forEach((picture,i)=>picture.querySelector('img').onload=()=>{
  if(dialog.open && i===current)showShelf(i);
});
function menu(open){
  $('#menu').setAttribute('aria-expanded',open);
  $('#links').classList.toggle('open',open);
}
$('#menu').onclick=()=>menu(!$('#links').classList.contains('open'));
$('nav').addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const stack=['Arrival','Fargo','Heat','Arrival'];
function displayBatch(count){
  $('#results').replaceChildren(...stack.map((title,i)=>{
    const row=document.createElement('div');
    const state=document.createElement('span');
    state.textContent=i>=count?'Waiting':i===3?'Duplicate':'Matched';
    row.append(title,state);
    return row;
  }));
}
displayBatch(0);
$('#scan').onclick=async()=>{
  const btn=$('#scan');
  btn.disabled=true;
  $('#batch').classList.add('running');
  displayBatch(0);
  for(let n=1;n<=stack.length;n++){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      await new Promise(resolve=>setTimeout(resolve,475));
    displayBatch(n);
  }
  $('#batch').classList.remove('running');
  btn.textContent='Run sample again';
  btn.disabled=false;
};

// Overlap states so no change of copy or screenshot moves the next chapter.
function select(chapter,index){
  chapter.querySelectorAll('.choices button').forEach((button,i)=>{
    button.setAttribute('aria-pressed',index===i);
  });
  chapter.querySelectorAll('.layers').forEach(group=>{
    [...group.children].forEach((el,i)=>{
      el.setAttribute('aria-hidden',i!==index);
      el.inert=i!==index;
    });
  });
  chapter.dataset.step=index;
  if(chapter.id==='features')requestAnimationFrame(queue);
}
const chapters=all('.chapter');
for(const chapter of chapters){
  chapter.querySelectorAll('.choices button').forEach((button,index)=>{
    button.onclick=()=>select(chapter,index);
  });
  select(chapter,0);
  const rail=document.createElement('div');
  rail.className='rail';
  rail.setAttribute('aria-hidden','true');
  rail.append(chapter.querySelector('.cue b'));
  chapter.prepend(rail);
}
$('#showtime').onclick=()=>{
  const n=(Number($('#night').dataset.step)+1)%3;
  select($('#night'),n);
  $('#showtime').textContent=['Reveal the sample pick','See it in Up Next','Back to Movie Night'][n];
};
function openGuide(id){
  const box=document.getElementById(id);
  box.showModal();
  box.querySelector('.guide-body').scrollTop=0;
}
all('[data-guide]').forEach(link=>link.onclick=e=>{
  e.preventDefault();
  openGuide(link.dataset.guide);
});
all('.guide').forEach(box=>{
  box.querySelector('.close').onclick=()=>box.close();
  box.onclick=e=>{if(e.target===box)box.close()};
});
function transferDetails(){
  if(!$('#migration').open)openGuide('migration');
  const first=$('#migration-details details');
  first.open=true;
  first.scrollIntoView({block:'start'});
}
$('a[href="#migration-details"]').onclick=e=>{e.preventDefault();transferDetails()};
function deepLink(){
  // Preserve links shared from the earlier tour.
  const destinations = {
    '#tour-shelf':['hero'], '#tour-collection':['features',1], '#tour-stats':['features',2],
    '#tour-movie-night':['night',0], '#tour-up-next':['night',2],
    '#tour-wishlist':['features',0], '#tour-shared-library':['free',0]
  };
  const target=destinations[location.hash];
  if(target) requestAnimationFrame(()=>{
    const section=document.getElementById(target[0]);
    if(target[1]!==undefined)select(section,target[1]);
    section.scrollIntoView({behavior:'instant'});
  });
  if(location.hash==='#migration')openGuide('migration');
  if(location.hash==='#migration-details')transferDetails();
}
window.addEventListener('hashchange',deepLink);
deepLink();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const navLinks=all('#links a');
let pending=false;
function progress(){
  pending=false;
  const center=innerHeight*.52;
  const page=Math.min(1,Math.max(0,scrollY/(document.documentElement.scrollHeight-innerHeight)));
  $('#progress').style.transform='scaleX('+page+')';
  chapters.forEach((chapter,i)=>{
    const r=chapter.getBoundingClientRect();
    const fill=Math.min(1,Math.max(0,(center-r.top)/r.height));
    chapter.style.setProperty('--fill',fill);
    chapter.classList.toggle('lit',fill>=(innerWidth<=780 ? .075:.45));
    if(r.top<=center&&r.bottom>center) navLinks[i].setAttribute('aria-current','location');
    else navLinks[i].removeAttribute('aria-current');
    if(!motion.matches && fill>0 && fill<1)
      chapter.style.setProperty('--drift',((.5-fill)*18)+'px');
    else chapter.style.setProperty('--drift','0px');
  });
  fly();
}
function queue(){if(!pending){pending=true;requestAnimationFrame(progress)}}
window.addEventListener('scroll',queue,{passive:true});
window.addEventListener('resize',queue);
window.addEventListener('load',queue);
motion.addEventListener('change',queue);

// One player per chapter. Keep the app screenshots underneath so manual
// exploration and the end of a demonstration return to the selected state.
const titles={
  import:'DVD Profiler import',batch:'Batch scan',location:'Disc location search',
  box:'Box sets',pick:'Movie Night',shelf:'Spines and covers'
};
const players=chapters.map(chapter=>{
  const art=chapter.querySelector('.visual');
  const phone=art.querySelector('.phone');
  const extra=['tour','free'].includes(chapter.id);
  const frame=extra ? document.createElement('div') : phone;
  if(extra){
    frame.className='phone screening';
    art.append(frame);
  }
  const video=document.createElement('video');
  video.muted=true;
  video.playsInline=true;
  video.preload='none';
  const controls=document.createElement('div');
  controls.className='transport';
  const toggle=document.createElement('button');
  controls.append(toggle);
  art.append(controls);
  let key,visible=false,manual=false,hold=false,done=false,requested=false;
  function sync(){
    const playing=visible && !document.hidden && !$('dialog[open]') && key &&
      !done && !hold && (manual || !motion.matches);
    if(playing && !requested){
      requested=true;
      video.play().catch(error=>{
        if(error.name==='AbortError')return;
        hold=true;
        sync();
      });
    }else if(!playing && requested){
      requested=false;
      video.pause();
    }
    const show=key && !done && (requested || video.currentTime>0);
    video.hidden=!show;
    if(extra)frame.hidden=!show || video.parentNode!==frame;
    art.classList.toggle('showing',!!show);
    queue();
    toggle.hidden=!key;
    toggle.textContent=requested?'Ⅱ  Pause':done?'↻  Replay':'▶  Play';
    toggle.setAttribute('aria-label',(requested?'Pause ':done?'Replay ':'Play ')+titles[key]);
  }
  function change(){
    const step=Number(chapter.dataset.step);
    const next=chapter.id==='free' ? 'shelf' :
      {tour:['import','batch'],features:['location','box'],night:['pick']}[chapter.id][step];
    if(next===key)return;
    requested=manual=hold=done=false;
    video.pause();
    key=next;
    video.removeAttribute('src');
    video.removeAttribute('poster');
    if(key){
      (key==='batch'?phone:frame).append(video);
      video.setAttribute('aria-label',titles[key]+' demonstration');
      if(video.parentNode===frame && extra)video.poster='/assets/archive/demos/'+key+'.jpg';
      video.src='/assets/archive/demos/'+key+'.mp4?v=2';
    }
    video.load();
    sync();
  }
  toggle.onclick=()=>{
    hold=requested;
    manual=true;
    if(done){video.currentTime=0;done=false}
    sync();
  };
  video.onended=()=>{done=true;sync()};
  if(chapter.id==='tour'){
    const sample=document.createElement('button');
    sample.textContent='Try sample';
    sample.className='sample';
    sample.onclick=()=>{done=true;sync();$('#scan').focus({preventScroll:true})};
    controls.append(sample);
  }
  if(chapter.id==='free'){
    chapter.querySelector('.choices').addEventListener('click',()=>{
      if(key==='shelf'){done=true;sync()}
    });
  }
  new MutationObserver(change).observe(chapter,{attributes:true,attributeFilter:['data-step']});
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.42;
    sync();
  },{rootMargin:'-70px 0px 0px',threshold:[0,.42]}).observe(art);
  change();
  return sync;
});
const syncPlayers=()=>players.forEach(sync=>sync());
document.addEventListener('visibilitychange',syncPlayers);
motion.addEventListener('change',syncPlayers);
const dialogObserver=new MutationObserver(syncPlayers);
all('dialog').forEach(box=>dialogObserver.observe(box,{attributes:true,attributeFilter:['open']}));

// Each object travels through clear space around a plank. Positions are
// fractions of the page width, with the direction reversed on alternate rows.
const flights=[
  ['#tour .visual','disc',.76,.37,-42,146],
  ['.caption',null,.72,.29,-10,4],
  ['.ticket',null,.28,.71,11,-6],
  ['#free .visual','samples',.73,.30,-7,6],
  ['.bookend .app-icon',null,.09,.50,-12,0]
].map(([to,kind,start,end,a,b])=>{
  const target=$(to), plane=document.createElement('div');
  const object=kind?document.createElement('div'):target.cloneNode(true);
  if(kind)object.className=kind;
  if(kind==='samples'){
    for(let i=0;i<3;i++){
      const board=document.createElement('i');
      board.append(document.createElement('span'));
      object.append(board);
    }
  }
  plane.className='flight';
  plane.append(object);
  $('#flights').append(plane);
  return {target,plane,object,kind,start,end,a,b};
});
const clamp=n=>Math.min(1,Math.max(0,n));
const mix=(a,b,t)=>a+(b-a)*t;

// Parameterise a circular arc by angle in viewport space. Equal scroll
// distances cover equal lengths even along the steep part of the curve.
function flightPoint(x0,y0,x1,y1,t,bend){
  const angle=(t-.5)*bend;
  const chord=2*Math.sin(bend/2);
  const along=.5+Math.sin(angle)/chord;
  const across=(Math.cos(angle)-Math.cos(bend/2))/chord;
  return [mix(x0,x1,along)-(y1-y0)*across,mix(y0,y1,along)+(x1-x0)*across];
}

function fly(){
  const narrow=innerWidth<=780;
  const limit=document.documentElement.scrollHeight-innerHeight;
  const centre=document.documentElement.clientWidth/2;
  const span=Math.min(centre*2,1440);
  for(const {target,plane,object,kind,start,end,a,b} of flights){
    const icon=object.matches('.app-icon');
    if(motion.matches){
      target.style.opacity='';
      continue;
    }
    const seam=target.closest('section').getBoundingClientRect().top;
    const landing=icon ? target.getBoundingClientRect() : null;
    const direction=Math.sign(end-start);
    const disc=kind==='disc';
    const x0=Math.max(54,centre+(start-.5)*span);
    const x1=centre+(end-.5)*span;
    const y0=disc ? Math.min(42,span*.08) : narrow ? -33 : -49;
    const y1=icon ? landing.top+landing.height/2-seam : narrow ? 49 : disc ? Math.min(42,span*.03) : 52;
    const launch=Math.max(-scrollY,seam+y0-innerHeight*.95);
    const land=Math.min(limit-scrollY,seam+y1-Math.max(145,innerHeight*.22));
    const t=land<=launch ? Number(land<=0) : clamp(-launch/(land-launch));
    if(!kind)target.style.opacity=icon&&t===1?'':'0';
    plane.hidden=(icon&&t===1)||seam>innerHeight+240||seam< -300;
    if(plane.hidden)continue;

    const width=(target.closest('.visual')||target).offsetWidth;
    plane.style.width=width+'px';
    if(icon){
      object.style.width=landing.width+'px';
      plane.style.setProperty('--badge',landing.width+'px');
    }
    if(object.matches('.caption')){
      [...object.children].forEach((el,i)=>{
        const state=target.children[i].getAttribute('aria-hidden');
        if(el.getAttribute('aria-hidden')!==state)el.setAttribute('aria-hidden',state);
      });
    }
    const arc=Math.sin(Math.PI*t),wave=Math.sin(2*Math.PI*t);
    const bend=direction*(disc ? .38 : icon ? .42 : .57);
    const [left,screenY]=flightPoint(x0,y0-launch,x1,y1-land,t,bend);
    const top=seam+screenY+mix(launch,land,t);
    const turn=mix(a,b,t)+wave*(disc ? 0 : 9)*direction;
    const base=disc ? (narrow ? 1 : .88) : kind==='samples' ? 1.24 : icon ? 1.12 : narrow ? .98 : .88;
    const scale=(icon?mix(base,1,t):base)*(1+arc*.10);
    lightObject(plane,left,top+scrollY,turn,scale,arc,wave,direction,kind);
  }
}

// One fixed warm key above and to the left. Transform the light into
// each object's local frame so the reflection travels across its surface.
function lightObject(plane,x,y,roll,scale,lift,wave,direction,kind){
  const rad=Math.PI/180;
  const yaw=direction*lift*(kind==='disc'?24:17);
  const pitch=wave*(kind==='samples'?7:10);
  const sin=Math.sin(roll*rad), cos=Math.cos(roll*rad);
  const nx=Math.sin(yaw*rad)*Math.cos(pitch*rad);
  const ny=-Math.sin(pitch*rad);
  const nz=Math.cos(yaw*rad)*Math.cos(pitch*rad);
  const incidence=-.44*nx-.55*ny+.71*nz;
  const brightness=1+(incidence-.71)*(kind==='disc' ? .46 : .32);
  const reach=(5+lift*21)/scale;
  const dx=reach*(.65*cos+sin),dy=reach*(cos-.65*sin);
  const style=plane.style;
  style.setProperty('--glint',(35+125*(nx*cos+ny*sin)+22*sin)+'%');
  style.setProperty('--sheen',(-roll+95*nx-66*ny)+'deg');
  style.transform='translate3d('+x+'px,'+y+'px,0) perspective(850px) rotateY('+yaw+'deg) rotateX('+pitch+'deg) rotate('+roll+'deg) scale('+scale+')';
  style.filter='brightness('+brightness+') drop-shadow('+dx+'px '+dy+'px '+(4+lift*12)+'px rgba(12,4,1,'+(.57-lift*.24)+'))';
}
new ResizeObserver(queue).observe(document.body);
document.fonts.ready.then(queue);
progress();
