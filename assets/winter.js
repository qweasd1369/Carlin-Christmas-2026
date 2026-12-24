(()=>{
'use strict';
function ready(){
const q=sel=>document.querySelector(sel), front=q('#front');
if(!front||window.winterCardMounted)return;
window.winterCardMounted=true;
const story=q('#story'),parcel=q('#parcel'),unpack=q('#unpack'),sound=q('#sound'),flash=q('#flash');
const music=new Audio('./assets/wish.mp3');
music.preload='none'; music.loop=true; music.volume=.56;

const media=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=q('#snow'),c=canvas.getContext('2d');
let stars=[],bits=[],width,height,amount,reading=false,opening=false;
function resize(){
 const dpi=Math.min(devicePixelRatio||1,1.75);width=innerWidth;height=innerHeight;
 canvas.width=width*dpi;canvas.height=height*dpi;c.setTransform(dpi,0,0,dpi,0,0);
 amount=Math.min(108,Math.floor(width/12)+27);
 stars=Array.from({length:amount},()=>({x:Math.random()*width,y:Math.random()*height,s:.55+Math.random()**2*2.25,d:Math.random()*6.28}));
}
resize();addEventListener('resize',resize);
const pinpoints=[[23,11],[75,26],[17,40],[80,12],[32,32],[67,34],[38,57],[61,52],[52,5],[88,38],[12,14],[20,62],[77,55],[7,25]];
for(let [x,y] of pinpoints){const t=document.createElement('i');t.style.cssText='left:'+x+'%;top:'+y+'%;animation-delay:-'+Math.random()*3+'s;scale:'+(Math.random()*.65+.35);q('.sparkles').appendChild(t)}
let last=0;
function draw(now){
 requestAnimationFrame(draw);if(now-last<30)return;
 const dt=Math.min(2.3,(now-last)/24);last=now;c.clearRect(0,0,width,height);if(media.matches)return;
 const mid=reading&&story.querySelector("section:not([hidden])");
 if(!reading||mid?.closest('.sea,.closing,#delivery')){
 c.fillStyle='#fffaf3';
 for(const a of stars){
  a.y+=dt*(.22+a.s*.32);a.x+=dt*(.07+Math.sin(a.d+now*.00054)*.34);if(a.y>height+5){a.y=-5;a.x=Math.random()*width}
  c.globalAlpha=(.32+.34*a.s/3)*(.8+.17*Math.sin(now*.001+a.d));c.beginPath();c.arc(a.x,a.y,a.s,0,2*Math.PI);c.fill()
 }}
 for(const b of bits){b.x+=b.v*dt;b.y+=b.u*dt;b.u+=.095*dt;b.a-=.021*dt;if(b.a<0)continue;
 c.globalAlpha=b.a;c.fillStyle=b.col;c.beginPath();c.arc(b.x,b.y,b.s,0,Math.PI*2);c.fill()}
 bits=bits.filter(b=>b.a>0);c.globalAlpha=1;
}
requestAnimationFrame(draw);
function burst(big,where=parcel){
 const rect=where.getBoundingClientRect();
 for(let i=0;i<(big?110:32);i++)bits.push({x:rect.left+rect.width/2,y:rect.top+rect.height*.52,s:.8+Math.random()*3.5,v:(Math.random()-.5)*(big?21:12),u:-2-Math.random()*(big?15:10),a:.99,col:['#fff0a3','#fff5e3','#ffba54'][i%3]});
}
function playLabel(){
 const on=music&&!music.paused;
 sound.setAttribute('aria-pressed',String(on));sound.title=on?'暫停音樂':'播放音樂';sound.setAttribute('aria-label',sound.title)
}
music.onplay=music.onpause=playLabel;
function play(){music.play().catch(playLabel)}
sound.onclick=()=>{if(music.paused)play();else music.pause()};
function open(){
 if(opening||reading)return;
 opening=true;
 resetJourney();resetFortune();
 if(!sound.dataset.changed)play();
 front.classList.add('unwrapping');
 setTimeout(()=>{burst(true);flash.style.opacity=1},media.matches?0:480);
 setTimeout(()=>{
  go(0);
  opening=false;
  setTimeout(()=>{flash.style.opacity=0},70);
 },media.matches?35:1190)
}
sound.addEventListener('click',()=>{sound.dataset.changed='yes'});
parcel.onclick=unpack.onclick=open;
// Three games share one thumb-sized control bar. A player can switch without losing their place.
const choices=Array.from(document.querySelectorAll('.game-menu button'));
const panels=[q('#match'),q('#stars'),q('#jigsaw')], tip=q('#feedback');
const titles=['貓咪的下午茶','幫小貓摘星星','拼回聖誕小鎮'];
const rules=['翻開兩張卡，找出三對一樣的圖案。','點一下飄動的金星，幫牠收集五顆。','依序點兩塊拼圖，就能交換位置。'];
const messages=['下午茶到齊了，開動吧！','五顆星星都到手了！許個願吧～','小鎮亮燈了，聖誕快樂！'];
const completed=new Set();
let active=0, flipTimeout, flipped=[], matches=0,locked=false, collected=0, previous=-1, order=[], selected=-1,peek=false;
function mix(values){
 const a=values.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function makeButton(label,cls,fun){
 const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);
 b.onclick=()=>fun(b);return b;
}
const aligned=()=>order.filter((n,i)=>n===i).length;
function feedback(){
 const all=completed.size===3;
 const normal=['已配對 '+matches+' / 3 組','已收集 '+collected+' / 5 顆',peek?'這是小鎮原本的樣子':('已歸位 '+aligned()+' / 6 塊')];
 tip.textContent=completed.has(active)?messages[active]:normal[active];
 choices.forEach((b,i)=>{b.classList.toggle('won',completed.has(i));b.setAttribute('aria-label',b.textContent+(completed.has(i)?'，已完成':''))});
 q('.advance').hidden=active===2||all;
 if(current()?.section.id==='games')updateNav();
}
function success(num){
 completed.add(num);
 if(num===active)burst(true,panels[num]);
 feedback()
}
function select(num){
 active=num;
 panels.forEach((el,i)=>{el.hidden=i!==num;choices[i].setAttribute('aria-pressed',String(i===num))});
 q('#gameTitle').textContent=titles[num];q('#rules').textContent=rules[num];feedback();
}
function turnCard(b,i,id){
 if(locked||b.classList.contains('up'))return;
 const symbols=['草莓蛋糕','笑瞇瞇的小貓','熱咖啡'];
 b.classList.add('up');b.setAttribute('aria-label',symbols[id]);flipped.push({b,i,id});
 if(flipped.length!==2)return;
 const pair=flipped;flipped=[];
 if(pair[0].id===id){
   matches++;
   pair.forEach(card=>{card.b.classList.add('paired');card.b.setAttribute('aria-label',symbols[id]+'，已配對')});
   if(matches===3){success(0)}else {burst(false,b);feedback()}
 }else{
  locked=true;flipTimeout=setTimeout(()=>{
   for(const card of pair){card.b.classList.remove('up');card.b.setAttribute('aria-label','翻開第 '+(card.i+1)+' 張卡')}
   locked=false;
  },830)
 }
}
function makePairs(){
 clearTimeout(flipTimeout);locked=false;matches=0;flipped=[];panels[0].replaceChildren();
 mix([0,1,2,0,1,2]).forEach((id,i)=>{
  const b=makeButton('翻開第 '+(i+1)+' 張卡','flip',el=>turnCard(el,i,id));
  b.innerHTML='<span class="turn"><span class="reverse" aria-hidden="true">❄︎</span><span class="face"><i class="token t'+id+'"></i></span></span>';
  panels[0].append(b);
 })
}
function moveStar(){
 const spots=[[16,22],[49,33],[77,17],[21,69],[82,68],[47,14],[67,49],[30,42]];
 const valid=spots.map((_,i)=>i).filter(i=>previous<0||Math.hypot(spots[i][0]-spots[previous][0],spots[i][1]-spots[previous][1])>36);
 previous=mix(valid)[0];
 const [x,y]=spots[previous];const star=q('.star-catch');
 star.style.left=x+'%';star.style.top=y+'%';
}
function makeStars(){
 collected=0;previous=-1;
 const scene=q('.catchSky'),cat=q('.kitten');
 const star=makeButton('摘星星','star-catch',b=>{
  if(collected>=5)return;
  burst(false,b);collected++;
  cat.classList.remove('hop');void cat.offsetWidth;cat.classList.add('hop');
  if(collected===5){b.hidden=true;cat.classList.add('happy');success(1)}
  else{moveStar();feedback()}
 });
 cat.classList.remove('happy','hop');
 star.innerHTML='<span class="token t3"></span>';scene.replaceChildren(star);moveStar()
}
const tiles=q('.pieces'),see=q('.peek');
function paint(){
 const solved=aligned()===6;
 tiles.classList.toggle('solved',solved);
 tiles.classList.toggle('original',peek);
 see.textContent=peek?'回到拼圖':'看原圖';
 see.hidden=solved;
 Array.from(tiles.children).forEach((el,i)=>{
  const idx=peek?i:order[i];
  el.style.backgroundPosition=(idx%3)*50+'% '+Math.floor(idx/3)*100+'%';
  el.setAttribute('aria-pressed',String(i===selected&&!peek));
  el.setAttribute('aria-label','第 '+(i+1)+' 格，圖塊 '+(idx+1));
  el.classList.toggle('fitted',i===idx&&!solved&&!peek);
  el.disabled=peek||solved;
 });
}
function swap(i){
 if(selected<0||selected===i)selected=selected===i?-1:i;
 else{[order[selected],order[i]]=[order[i],order[selected]];selected=-1}
 paint();
 if(aligned()===6)success(2);else feedback()
}
function makePuzzle(){
 peek=false;selected=-1;
 do{order=mix([0,1,2,3,4,5])}while(aligned()>1);
 tiles.replaceChildren();
 order.forEach((_,i)=>tiles.append(makeButton('','tile',()=>swap(i))));
 paint();
}
see.onclick=()=>{peek=!peek;paint();feedback()};
const builders=[makePairs,makeStars,makePuzzle];
function resetGames(){completed.clear();builders.forEach(fn=>fn());select(0)}
choices.forEach((b,i)=>b.onclick=()=>select(i));
q('.start-over').onclick=()=>{completed.delete(active);builders[active]();feedback()};
q('.advance').onclick=()=>select(active+1);
// A chapter keeps its illustration and heading. Only the letter text is paginated.
const sections=[...story.querySelectorAll('section')];
const pager=q('#pager'), prev=q('#prev'), next=q('#next'), again=q('#again'), dialog=q('#illustration');
const delivery=q('#delivery'),postcat=q('#postcat');
const crossing=q('#crossing'),journeyStage=q('.journey-stage'),journeyPlane=q('.journey-plane');
const journeyMail=q('.journey-mail'),journeyMessage=q('#journey-message'),launchPlane=q('#launch-plane');
const routeDots=Array.from({length:31},(_,i)=>{
 const el=document.createElement('i');q('.journey-dots').append(el);return el;
});
const routePoint=t=>({x:16+68*t,y:54-32*Math.sin(Math.PI*t)});
routeDots.forEach((dot,i)=>{
 const {x,y}=routePoint(i/(routeDots.length-1));
 dot.style.left=x+'%';dot.style.top=y+'%';
});
let journeyFrame=0,journeyTimer=0,journeyState='ready',journeyActive=false;
function positionPlane(t){
 const {x,y}=routePoint(t),dy=-32*Math.PI*Math.cos(Math.PI*t);
 const heading=Math.atan2(dy*journeyStage.clientHeight,68*journeyStage.clientWidth)*180/Math.PI;
 journeyPlane.style.left=x+'%';journeyPlane.style.top=y+'%';
 journeyPlane.style.setProperty('--heading',heading+'deg');
 routeDots.forEach((dot,i)=>dot.classList.toggle('lit',i/(routeDots.length-1)<=t));
}
function resetJourney(){
 clearTimeout(journeyTimer);journeyTimer=0;
 cancelAnimationFrame(journeyFrame);journeyFrame=0;journeyState='ready';
 crossing.dataset.journey='ready';positionPlane(0);
 journeyMessage.textContent='有一點小小的心意，想讓它飛過這片海。';
 launchPlane.disabled=true;launchPlane.textContent='紙飛機準備出發…';
}
function finishJourney(){
 positionPlane(1);journeyFrame=0;journeyState='arrived';crossing.dataset.journey='arrived';
 journeyMessage.textContent='雖然今年沒辦法親手把禮物交給妳，這一點小小的心意，還是想送到妳身邊。';
 launchPlane.disabled=false;launchPlane.textContent='再飛一次';
 burst(true,journeyMail);
 if(current()?.section===crossing)updateNav();
}
function startJourney(){
 if(!journeyActive||journeyState==='flying')return;
 resetJourney();journeyState='flying';crossing.dataset.journey='flying';
 launchPlane.disabled=true;launchPlane.textContent='飛往新加坡中…';
 journeyMessage.textContent='從台灣出發，穿過同一片星空，飛向遠方的妳。';
 if(media.matches){finishJourney();return}
 const start=performance.now(),duration=4400;
 function fly(now){
  if(!journeyActive)return;
  const t=Math.min(1,(now-start)/duration);
  positionPlane(t);
  if(t>=1)finishJourney();else journeyFrame=requestAnimationFrame(fly);
 }
 journeyFrame=requestAnimationFrame(fly);
 updateNav();
}
launchPlane.onclick=startJourney;
function syncJourney(active){
 if(active===journeyActive)return;
 journeyActive=active;
 if(!active){
  clearTimeout(journeyTimer);journeyTimer=0;
  if(journeyState==='flying')resetJourney();
  return;
 }
 positionPlane(journeyState==='arrived'?1:0);
 if(journeyState==='ready')journeyTimer=setTimeout(startJourney,media.matches?0:450);
}
resetJourney();
const fortune=q('#fortune'), fortuneDraw=q('#fortune-draw'), fortuneResult=q('#fortune-result'), fortuneReading=q('#fortune-reading');
const fortuneShake=q('#fortune-shake'), fortuneInterpret=q('#fortune-interpret'), fortuneReview=q('#fortune-review');
const fortuneShrine=q('#fortune-shrine'), fortuneKeeper=q('#fortune-keeper'), fortuneStatus=q('#fortune-status');
let fortuneState='ready',fortuneTimer=0,fortuneActive=false;
function renderFortune(state,focus=false){
 fortuneState=state;fortune.dataset.stage=state;
 fortuneDraw.hidden=state!=='ready'&&state!=='shaking';
 fortuneResult.hidden=state!=='drawn';
 fortuneReading.hidden=state!=='reading';
 fortuneShrine.hidden=state==='reading';fortuneKeeper.hidden=state!=='reading';
 fortuneShake.disabled=state==='shaking';
 fortuneShake.querySelector('.fortune-cta').textContent=state==='shaking'?'籤筒搖動中…':'搖籤筒';
 fortuneStatus.textContent=state==='shaking'?'一支聖誕籤，正慢慢來到妳手中。':'心裡的願望，不用說出來也可以喔。';
 if(focus&&fortuneActive){
  const target=state==='drawn'?fortuneResult:state==='reading'?fortuneReading:fortuneShake;
  target.focus({preventScroll:true});
 }
 if(current()?.section===fortune)updateNav();
}
function resetFortune(){
 clearTimeout(fortuneTimer);fortuneTimer=0;
 renderFortune('ready');
}
function drawFortune(){
 if(!fortuneActive||fortuneState!=='ready')return;
 renderFortune('shaking');
 fortuneTimer=setTimeout(()=>{
  fortuneTimer=0;
  if(fortuneActive&&fortuneState==='shaking'){renderFortune('drawn',true);if(!media.matches)burst(false,fortuneResult)}
 },media.matches?20:1320);
}
function interpretFortune(){
 if(fortuneActive&&fortuneState==='drawn')renderFortune('reading',true);
}
fortuneShake.onclick=drawFortune;
fortuneInterpret.onclick=interpretFortune;
fortuneReview.onclick=()=>{if(fortuneState==='reading')renderFortune('drawn',true)};
function syncFortune(active){
 if(active===fortuneActive)return;
 fortuneActive=active;
 if(!active&&fortuneState==='shaking')resetFortune();
}
const film=q('#winter-film'), filmControl=q('#film-control');
const filmContent=q('.film-content'), filmEpilogue=q('#film-epilogue'), filmCredits=q('#film-credits'), filmReplay=q('#film-replay');
let filmVisible=false,filmCreditsTimer=0;
function resetFilmEpilogue(){
 clearTimeout(filmCreditsTimer);filmCreditsTimer=0;
 filmEpilogue.hidden=true;filmCredits.hidden=true;
 delete filmEpilogue.dataset.phase;filmContent.inert=false;filmContent.removeAttribute('aria-hidden');
}
function showFilmEpilogue(){
 if(!filmVisible||!filmEpilogue.hidden)return;
 filmEpilogue.dataset.phase='quote';filmEpilogue.hidden=false;
 filmEpilogue.focus({preventScroll:true});filmContent.inert=true;filmContent.setAttribute('aria-hidden','true');
 if(current()?.section.id==='film')updateNav();
 filmCreditsTimer=setTimeout(revealFilmCredits,media.matches?750:2500);
}
function revealFilmCredits(){
 if(!filmVisible||filmEpilogue.hidden||filmEpilogue.dataset.phase==='credits')return;
 clearTimeout(filmCreditsTimer);filmCreditsTimer=0;
 filmEpilogue.dataset.phase='credits';filmCredits.hidden=false;
 if(current()?.section.id==='film')updateNav();
}
function filmLabel(){
 const playing=!film.paused&&!film.ended;
 filmControl.querySelector('span').textContent=film.ended?'↻':playing?'Ⅱ':'▷';
 filmControl.querySelector('b').textContent=film.ended?'再看一次':playing?'暫停影片':'播放影片';
}
film.muted=true;
film.addEventListener('play',filmLabel);
film.addEventListener('pause',filmLabel);
film.addEventListener('ended',()=>{filmLabel();showFilmEpilogue()});
film.addEventListener('error',filmLabel);
function playFilm(){
 if(film.ended||!filmEpilogue.hidden){resetFilmEpilogue();film.currentTime=0}
 film.muted=true;
 film.play().catch(filmLabel);
}
filmControl.onclick=()=>{if(film.paused||film.ended)playFilm();else film.pause()};
filmReplay.onclick=()=>{playFilm();filmControl.focus({preventScroll:true});if(current()?.section.id==='film')updateNav()};
function syncFilm(active){
 if(active===filmVisible)return;
 filmVisible=active;
 if(!active){film.pause();resetFilmEpilogue();return}
 resetFilmEpilogue();film.currentTime=0;
 filmLabel();
 if(!media.matches)playFilm();
}

let revealTimer,walkTimer,delivered=false;
function advancePage(){
 if(current()?.section===fortune){
  if(fortuneState==='ready'){drawFortune();return}
  if(fortuneState==='shaking')return;
  if(fortuneState==='drawn'){interpretFortune();return}
 }
 if(current()?.section.id==='film'){
  if(filmEpilogue.hidden){film.pause();showFilmEpilogue();return}
  if(filmEpilogue.dataset.phase==='quote'){revealFilmCredits();return}
 }
 if(current()?.section!==delivery){go(index+1);return}
 if(revealTimer)return;
 delivered=true;
 if(media.matches){go(index+1);return}
 delivery.classList.remove('arriving');
 delivery.classList.add('unseal');
 burst(false,postcat);
 revealTimer=setTimeout(()=>{
  revealTimer=null;
  if(current()?.section!==delivery)return;
  go(index+1);
  flash.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease-out'});
 },1190);
}
postcat.onclick=advancePage;
let pages=[], index=-1;
const current=()=>pages[index];
const chapters=sections.map(section=>{
 const article=section.querySelector('article');
 if(!article)return {section};
 const blocks=[...article.querySelectorAll('p,hr,.signed')];
 const copy=document.createElement('div');
 copy.className='copy';
 blocks.forEach(el=>el.remove());
 article.append(copy);
 return {section,blocks,copy};
});
function paginate({section,blocks,copy}){
 section.hidden=false;
 if(!copy){pages.push({section,offset:0});return}
 const limit=copy.clientHeight-8;
 let offset=0, start=0;
 copy.replaceChildren();
 function save(){
  if(!copy.childElementCount)return;
  pages.push({section,offset:start,nodes:[...copy.children]});
  copy.replaceChildren();
  start=offset;
 }
 const fits=()=>copy.scrollHeight<=copy.clientHeight &&
  copy.lastElementChild.getBoundingClientRect().bottom-copy.getBoundingClientRect().top<=limit;
 for(const block of blocks){
  if(block.tagName==='HR'){save();continue}
  let part=block.cloneNode(true);
  copy.append(part);
  if(!fits() && copy.childElementCount>1){
   part.remove();
   // Keep the signature with the final wish whenever they fit together.
   const tail=block.matches('.signed') && copy.childElementCount>1?copy.lastElementChild:null;
   if(tail){tail.remove();offset-=tail.textContent.length}
   save();
   if(tail){copy.append(tail);offset+=tail.textContent.length}
   copy.append(part);
   if(tail&&!fits()){part.remove();save();copy.append(part)}
  }
  // Very short screens or large text may require splitting one paragraph.
  while(!fits() && part.matches('p') && part.textContent.length>1){
   const chars=Array.from(part.textContent);
   let lo=1, hi=chars.length;
   while(lo+1<hi){
    const mid=Math.floor((lo+hi)/2);
    part.textContent=chars.slice(0,mid).join('');
    if(fits())lo=mid;else hi=mid;
   }
   const cut=chars.slice(0,lo).findLastIndex(c=>'。！？～，、'.includes(c))+1;
   if(cut>lo*.55)lo=cut;
   part.textContent=chars.slice(0,lo).join('');
   offset+=part.textContent.length;
   save();
   part=block.cloneNode(false);
   part.textContent=chars.slice(lo).join('');
   copy.append(part);
  }
  offset+=part.textContent.length;
 }
 save();
}
function updateNav(){
 const id=current().section.id, last=id==='ending';
 const label=id==='crossing'?(journeyState==='arrived'?'收下這份心意':'跳過動畫'):id==='film'?(filmEpilogue.hidden?'繼續':filmEpilogue.dataset.phase==='credits'?'最後一頁':'看片尾字幕'):id==='fortune'?(fortuneState==='ready'?'抽一支籤':fortuneState==='shaking'?'稍候一下':fortuneState==='drawn'?'請解籤':'收下祝福'):id==='delivery'?'拆開信封':id==='games'?(completed.size||active===2?'繼續讀卡片':'跳過遊戲'):
  pages[index+1]?.section.id==='fortune'?'抽聖誕籤':pages[index+1]?.section.id==='games'?'去玩小遊戲':pages[index+1]?.section.id==='film'?'看小短片':'下一頁';
 next.querySelector('b').textContent=label;
 next.hidden=last;again.hidden=!last;
 prev.setAttribute('aria-label',index?'上一頁':'上一頁，回到封面');
 const number=q('#number');
 number.textContent=(index+1)+' / '+pages.length;
 number.setAttribute('aria-label','第 '+(index+1)+' 頁，共 '+pages.length+' 頁');
}
function display(i,animate=true){
 const old=current();
 index=i;
 const page=current();
 if(page?.section!==delivery){
  clearTimeout(revealTimer);revealTimer=null;
  clearTimeout(walkTimer);
  delivery.classList.remove('arriving','unseal');
 }else if(!delivered&&!media.matches&&!delivery.classList.contains('arriving')){
  delivery.classList.add('arriving');
  walkTimer=setTimeout(()=>{delivery.classList.remove('arriving');delivered=true},4600);
 }
 reading=!!page;
 front.hidden=reading;story.hidden=!reading;
 if(animate)front.classList.remove('unwrapping');
 if(!reading){
  syncFilm(false);
  syncJourney(false);
  syncFortune(false);
  if(old){music.pause();music.currentTime=0;}
  if(animate)unpack.focus({preventScroll:true});
  return;
 }
 const {section,nodes}=page;
 for(const el of sections)el.hidden=el!==section;
 syncFilm(section.id==='film');
 syncJourney(section===crossing);
 syncFortune(section===fortune);
 story.dataset.scene=section.id;
 if(section.id==='coffee'){
  section.querySelector('.cup').classList.toggle('show-kitten',page.offset>0 && pages[i+1]?.section!==section);
 }
 if(nodes)section.querySelector('.copy').replaceChildren(...nodes);
 updateNav();
 if(animate){
  const content=section.querySelector('article,.playhouse,.farewell,.post-scene,.film-content,.journey-content,.fortune-content');
  content.tabIndex=-1;
  content.focus({preventScroll:true});
  if(!media.matches && section!==delivery && old?.section!==delivery){
   const target=old?.section===section?section.querySelector('.copy'):content;
   target?.animate([{opacity:0,transform:'translateX(12px)'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'});
  }
 }
}
// An offset in the original chapter survives repagination after rotation.
function locate(){
 const [id,pos]=location.hash.slice(1).split('-');
 return pages.findLastIndex(p=>p.section.id===id && p.offset<=(Number(pos)||0));
}
function go(i){
 const page=pages[i];
 if(!page&&i!==-1)return;
 const hash=page?'#'+page.section.id+'-'+page.offset:'#cover';
 if(location.hash!==hash)history.pushState(null,'',hash);
 display(i);
}
function layout(){
 story.hidden=false;
 pages=[];
 for(const chapter of chapters){
  paginate(chapter);
  chapter.section.hidden=true;
 }
 const i=locate();
 display(i,false);
}
prev.onclick=()=>go(index-1);
next.onclick=advancePage;
again.onclick=()=>{delivered=false;resetJourney();resetFortune();resetGames();delete sound.dataset.changed;go(-1)};
addEventListener('hashchange',()=>{if(dialog.open)dialog.close();display(locate())});
addEventListener('keydown',e=>{
 if(!reading||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||dialog.open)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();
  if(!e.repeat){if(e.key==='ArrowLeft')go(index-1);else advancePage()}
 }
});
for(const btn of story.querySelectorAll('.expand')){
 btn.onclick=()=>{
  const art=btn.parentElement.querySelector('img'), full=dialog.querySelector('img');
  full.src=art.src;full.alt=art.alt;
  dialog.showModal();
 };
}
dialog.onclick=()=>dialog.close();
layout();
document.fonts.ready.then(layout);
let frame;
addEventListener('resize',()=>{
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(layout);
});
resetGames();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready()
})();
