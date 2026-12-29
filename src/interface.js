import * as T from 'three'
import {clamp,turn,dist} from './core.js'
import {START,site,sites,ground,addresses} from './land.js'
import {cast,speech,bearing} from './dialogue.js'
import {chapters,chapterOf} from './story.js'
import {icon,decorate} from './icons.js'
import {drawChart} from './chart.js'
import {weatherNames} from './climate.js'
import {species} from './animals.js'
import {places,tasks,homeSite,shelters} from './journal.js'

export const $=id=>document.getElementById(id)
const show=(id,see)=>{const e=$(id);if(e.hidden===!!see)e.hidden=!see}
function txt(id,text=''){
 const e=$(id)
 if(e.textContent!==String(text))e.textContent=text
}
const badge=(k,label,v='',type='',style='')=>'<button data-do="'+k+'" data-value="'+v+'" class="'+style+'">'+(type?icon(type):'')+label+'</button>'
const brass=(label,val,type)=>badge('continue',label,val,type,'brass wide')
const title=['С кем уйти из форта?','Нора ждёт. Что сделаешь?','Как подать сигнал?','Куда поведёшь табун?','Кто первым добежит до мельницы?']
const roman=['I','II','III','IV','V','VI','VII','VIII']
const pixels=new T.Vector3()
const setIcon=(id,type)=>{
 const el=$(id)
 if(el.dataset.icon!==type){el.innerHTML=icon(type);el.dataset.icon=type}
}
export class Interface{
 constructor(app){
    this.app=app;this.toastLeft=0;this.bannerLeft=0;this.flash=0;this.subject=null
    decorate();this.captionSize()
    $('page').addEventListener('input',e=>{
       const {target:b}=e
       if(!b.dataset.key)return
       const type=b.type
       const value=type==='checkbox'?b.checked:type==='range'?Number(b.value):b.value
       app.setting(b.dataset.key,value)
       if(type==='range')txt(b.dataset.key+'Vol',Math.round(value*100)+'%')
    })
 }
 loading(n,label){
   show('loading',true)
   $('progress').firstElementChild.style.transform='scaleX('+n+')'
   txt('stage',label)
 }
 cover(){
   show('gameplay',false);show('cover',true);show('loading',false);show('launch',true);show('topTools',true)
   txt('playText',this.app.stores.story?'Продолжить историю':'Начать историю')
   $('fade').style.opacity=0
   this.toastLeft=0;this.bannerLeft=0;this.choice=null
 }
 offline(){show('offline',true);txt('offline','Доступно без сети')}
 error(msg){
   show('overlay',false);show('gameplay',false);show('cover',true);show('loading',true);show('launch',false)
   $('loading').innerHTML='<div id="problem"></div>'+badge('reload','Попробовать ещё','','repeat','brass')
   txt('problem',String(msg).includes('WebGL')?'Для игры нужен браузер с WebGL 2. Открой ссылку в Safari.':'Не удалось запустить игру. '+String(msg).slice(0,130))
   $('loading').querySelector('button').onclick=()=>location.reload()
 }
 captionSize(){$('caption').style.fontSize=this.app.options.captions+'em'}
 launch(){
   show('cover',false);show('gameplay',true)
   this.bannerLeft=0;this.toastLeft=0;this.flash=0;this.choice=null
   txt('banner','')
 }
 chapters(n){
    if(n>=7)return
    txt('banner',roman[n]+' · '+chapters[n][0]);this.bannerLeft=3.2
 }
 toast(text,seconds=2.65){txt('toast',text);this.toastLeft=seconds}
 resize(){if(this.app.dialog==='map')requestAnimationFrame(()=>this.paintChart())}
 close(){
    show('overlay',false)
    $('page').replaceChildren()
 }
 hud(dt){
    const {story:s,cinema,photo,input,lens,ride,options}=this.app
    const c=s.chat,film=s.movie,choose=!!s.choices
    const gameplay=!film&&!choose&&!photo&&!s.visit
    show('porch',!!s.visit)
    if(s.visit)txt('roomTitle',s.visit.house.name)
    show('controls',gameplay);show('letterbox',!!film&&!photo);show('choice',choose&&!photo)
    show('photoTools',photo)
    show('lastLine',c.cue?.shot==='sunset'&&c.ratio>.138)
    const blackout=film?cinema.black:0
    $('fade').style.opacity=blackout
    if(this.flash>0){
      this.flash=Math.max(0,this.flash-dt)
      this.app.renderer.toneMappingExposure=1.093+this.flash*.621
    }
    if(gameplay){
       const {title,hint,button,icon,ready,target}=s.describe()
       const guide=ride.guide,g=guide.target
       const q=g||target,auto=s.guided||guide.auto
       const active=s.free&&g&&!s.race
       show('task',!s.free||!!(ready||g||s.race||s.flags.follow))
       txt('headTitle',active?g.title:title)
       txt('hint',active?(auto?'Коснись джойстика для управления':'Коснись подсказки, чтобы идти по тропе'):hint)
       show('hint',!!hint||!!active)
       show('act',ready)
       if(ready){txt('actText',button);setIcon('actMark',icon||'brand')}
       show('taskProgress',!!(s.work||s.pull))
       if(s.work||s.pull)$('taskProgress').firstElementChild.style.transform='scaleX('+s.progress+')'
       show('needle',!!q&&!s.work&&!s.pull)
       if(q){
          const goal=guide.path[0]||q
          const direction=turn(bearing(s.p,goal),lens.yaw)
          $('direction').style.transform='rotate('+direction+'rad)'
          txt('distance',Math.round(dist(q,s.p))+' м')
          txt('routeName',auto?'Стоп':'Помощь')
          $('needle').classList.toggle('auto',auto)
       }
       $('rush').classList.toggle('active',input.fast)
       txt('gait',s.p.speed>.12?ride.pace:input.fast?'Галоп':'')
       setIcon('snd',options.muted?'mute':'sound')
    }
    if(choose&&this.choice!==s.choices){
       this.choice=s.choices
       txt('ask',title[['pen','decide','plan','way','wild'].indexOf(s.id)]||'Твой выбор')
       $('variants').innerHTML=s.choices.map(([val,str,symbol])=>badge('choose',str,val,symbol,'option')).join('')
    }
    const words=c.clip?.text
    const say=!!words&&options.subtitles&&!photo&&!choose
    show('speech',say)
    if(say){
      $('speech').classList.toggle('small',!film)
      txt('speaker',cast[c.who]?.[0]);txt('phrase',words)
    }
    if(gameplay){
       this.toastLeft=Math.max(0,this.toastLeft-dt);this.bannerLeft=Math.max(0,this.bannerLeft-dt)
       if(this.bannerLeft<=0)txt('banner','')
    }
    show('banner',this.bannerLeft>0&&gameplay)
    show('toast',this.toastLeft>0&&gameplay&&!this.bannerLeft)
    if(photo)this.findSubject()
 }
 findSubject(){
   const {camera,wildlife,story}=this.app
   camera.updateMatrixWorld()
   let best=1.045,label='',kind=''
   const check=(a,h,k,text)=>{
     pixels.set(a.x,a.y+h,a.z).project(camera)
     if(Math.abs(pixels.z)>=1)return
     const score=Math.hypot(pixels.x,pixels.y)+dist(a,story.p)*.007
     if(score<best){label=text;best=score;kind=k}
   }
   for(const a of wildlife.filter)check(a,species[a.species].eye||0,a.species,species[a.species].name)
   for(const a of story.company)if(a.active&&a.kind!=='person'&&dist(a,story.p)<145)check(a,1,'horse',a.id==='mist'?'Дымок':a.id==='willow'?'Ива':'Мустанг')
   this.subject=kind;txt('photoSubject',label||'Прерия')
 }
 listen(id,button){
   if(!button||!speech[id])return
   const audio=this.app.audio,note=$('voiceStatus')
   if(note)note.textContent=''
   if(audio.options.muted||audio.options.voices<.002){
     if(note)note.textContent='Включи звук и прибавь голоса в настройках.'
     return
   }
   const finish=failed=>{
      button.setAttribute('aria-pressed','false')
      button.querySelector('i').innerHTML=icon('play')
      button.style.removeProperty('--heard')
      if(failed&&note)note.textContent='Не удалось открыть запись. Попробуй ещё раз.'
   }
   audio.listen(id,finish)
   const review=audio.review
   if(!review)return
   button.setAttribute('aria-pressed','true')
   button.querySelector('i').innerHTML=icon('pause')
   const tick=()=>{
     if(review!==audio.review)return
     button.style.setProperty('--heard',100*clamp(review.clock()/speech[id].length)+'%')
     requestAnimationFrame(tick)
   }
   tick()
 }
 panel(name){
   const app=this.app,s=app.story,opts=app.options,id=s.id,n=s.chapter,j=app.journal
   const pane=$('page')
   $('overlay').dataset.panel=name;show('overlay',true)
   const panelTitles={map:'Карта долины',journal:'Дневник',pause:'Передышка',help:'Как играть',settings:'Настройки',reset:'Сначала',cast:'Знакомые',lines:'Голоса долины',picture:'Фотография',about:'Об игре'}
   txt('panelTitle',panelTitles[name])
   const deck=(...items)=>'<div class="deck">'+items.join('')+'</div>'
   const tick=(k,text)=>'<label class="line"><span>'+text+'</span><input type="checkbox" data-key="'+k+'"'+(opts[k]?' checked':'')+'></label>'
   const slider=(k,text,min=0,max=1)=>'<label class="line"><span>'+text+' <small id="'+k+'Vol">'+Math.round(opts[k]*100)+'%</small></span><input data-key="'+k+'" aria-label="'+text+'" type="range" min="'+min+'" max="'+max+'" step="0.01" value="'+opts[k]+'"></label>'
   const choose=(k,text,values)=>'<label class="line">'+text+'<select data-key="'+k+'">'+Object.keys(values).map(v=>'<option value="'+v+'"'+(v===opts[k]?' selected':'')+'>'+values[v]+'</option>').join('')+'</select></label>'
   const replay=s.chat.last?badge('retell','Повторить реплику',s.chat.last,'repeat'):''
   let page=''
   if(name==='pause'){
      page='<h3>'+chapters[n][0]+' · '+app.climate.clock+'</h3>'+brass('Продолжить','','play')
      page+=deck(!s.frozen?badge('map','Карта','','map'):'',badge('journal','Дневник','','journal'),badge('settings','Настройки','','settings'),badge('help','Как играть','','help'),replay,!s.frozen?badge('photo','Фото','','photo'):'')
      page+=deck(s.race?badge('stopRace','Закончить скачку'):!s.frozen?badge('checkpoint','Вернуться на тропу'):'',badge('cover','На главный экран'),badge('reset','Начать заново'),badge('about','Об игре'))
   }else if(name==='settings'){
      page=tick('muted','Выключить звук')+slider('voices','Голоса')+slider('music','Музыка')+slider('ambience','Окружение')
      page+=tick('subtitles','Субтитры')+slider('captions','Размер текста',.86,1.41)
      page+=tick('child','Помощь детям')+'<small>Мягкий ход у жеребёнка и прыжок через поваленные деревья. История безопасна при любом выборе.</small>'
      page+=tick('stable','Камера без покачивания')+choose('quality','Графика',{auto:'Авто',low:'Экономная',high:'Высокая'})
      if(s.free){
         page+='<h3>Свет и погода</h3>'+deck(...[7.58,12,17.81,23.21].map((t,i)=>badge('time',['Рассвет','Полдень','Закат','Ночь'][i],t)))
         page+=deck(...['По сезону',...weatherNames].map((label,i)=>badge('weather',label,i-1,'',opts.weather===i-1?'sel':'')))
      }
      page+=brass('Готово','','check')
   }else if(name==='help'){
      const row=(i,v)=>'<div class="entry"><span>'+icon(i)+'</span><p>'+v+'</p></div>'
      page='<h3>Ты — Янтарь, дикий мустанг</h3>'
      page+=row('brand','Веди круг слева. Чем дальше палец от середины, тем быстрее бежишь. Чтобы остановиться, отпусти.')
      page+=row('needle','Трудно найти дорогу? Нажми на стрелку с расстоянием. Янтарь сам пойдёт по тропе. Коснись круга, чтобы снова вести его.')
      page+=row('heart','Золотая кнопка показывает, что можно сделать. Кольцо у ворот потяни на себя.')
      page+=row('fast','Включи галоп для скачки. Нажми снова, чтобы сбавить ход.')+row('call','Позови лошадей и слушай, откуда они ответят.')+row('bow','Опусти голову, чтобы показать дружелюбие.')+row('jump','Разгонись и прыгай перед бревном.')
      page+=row('camera','Веди пальцем по пейзажу и своди два пальца для обзора. Поменяй камеру, чтобы посмотреть глазами Янтаря.')
      page+=row('photo','Встань рядом со зверем и включи фотокамеру. Можно сохранить снимок. На прогулке остановись перед крыльцом. Нажми «Заглянуть» и веди пальцем, чтобы осмотреть комнату.')
      page+='<h3>Клавиатура</h3><p>WASD или стрелки для движения, Shift для галопа, пробел для прыжка. E для действия, F для зова, Q для поклона, G для подсказки, C для камеры, M для карты, P для фото, R для повтора и Esc для паузы.</p>'
   }else if(name==='reset'){
      page='<p>Начать '+(app.slot==='roam'?'прогулку':'историю')+' сначала? Сохранение в этом режиме заменится. Открытия в дневнике останутся.</p>'+brass('Оставить моё приключение','','back')+badge('new','Да, начать сначала','','','wide')
   }else if(name==='picture'){
      page='<img id="snapshot" alt="Снимок из игры"><p>Нажми на снимок и подержи, чтобы сохранить его на iPad.</p><a id="download" download="Frontier.jpg">Сохранить снимок</a>'+badge('back','К камере','','photo','wide')
   }else if(name==='about'){
      page='<h3>Wild Mustang · Frontier</h3><p>Для Луки. Проект Степана Миллера.</p><p>Медный Брод — вымышленный город. Семья Янтаря, его друзья и их приключения созданы для этой игры.</p><p>Девять вымышленных голосов и музыка созданы в Sound. Все реплики и звуки воспроизводятся с устройства. В игре нет чата, покупок или рекламы.</p><p>Three.js и meshoptimizer · MIT. Шрифты Alegreya, Rye и Oswald · SIL OFL. Полевые записи, текстуры и исходные модели использованы по открытым лицензиям.</p>'
   }else if(name==='journal'){
      page='<h3>'+chapters[n][0]+'</h3><p>'+chapters[n][2]+'</p>'+deck(badge('cast','Знакомые','','heart'),badge('lines','Услышанные реплики','','voice'))
      page+='<h3>Мои следы</h3><p>'+Math.round(j.data.feet)+' м · '+j.count('seen')+' из '+places.length+' мест · '+j.count('photos')+' из 4 видов</p>'
      if(s.flags.fastest)page+='<p>До мельницы за '+s.flags.fastest.toFixed(1).replace('.',',')+' с</p>'
      page+='<h3>Открытия</h3>'+tasks.map(([key,title,desc])=>'<div class="entry"><span>'+icon(j.data.medals[key]?'check':'compass')+'</span><p><b>'+title+'</b><br>'+desc+'</p></div>').join('')
   }else if(name==='lines'){
      page='<span id="voiceStatus" role="status"></span>'+(s.chat.history.map(k=>'<button class="history" aria-pressed="false" data-do="retell" data-value="'+k+'"><i>'+icon('play')+'</i><b>'+cast[speech[k].who][0]+'</b>'+speech[k].text+'</button>').join('')||'<p>Здесь можно услышать знакомые голоса ещё раз.</p>')
   }else if(name==='cast'){
      page='<p>Ива узнаёт Янтаря по запаху даже в полной темноте. Дымок, самый младший в табуне, везде суёт свой нос.</p>'
      for(const [key,[person,role,bio]] of Object.entries(cast)){
        if(s.chat.meet[key]||key==='narr')page+='<div class="bio"><b>'+person+' · '+role+'</b>'+bio+'</div>'
      }
   }else if(name==='map'){
      page='<div id="chart"><canvas aria-label="Карта прерии"></canvas></div><div id="places"></div>'
   }
   pane.innerHTML=page
   pane.scrollTop=0
   if(name==='map')this.chart()
 }
 chart(){
   const s=this.app.story
   const canvas=$('chart').firstElementChild
   this.goal=s.describe().target
   this.selected=null
   canvas.addEventListener('click',e=>{
      const id=this.testPoint?.(e.offsetX,e.offsetY)
      if(id)this.focusSite(id)
   })
   this.focusSite(this.app.ride.guide.target?.id||(s.free?'home':'quest'))
   requestAnimationFrame(()=>this.paintChart())
 }
 paintChart(){
   if(!$('chart'))return
   this.testPoint=drawChart($('chart').firstElementChild,this.app.story,this.app.journal.data.seen,this.selected)
 }
 focusSite(id){
   const {story:s,ride,journal:j}=this.app
   const task=s.describe()
   const list=places.map((a,i)=>({...a,num:i+1}))
   this.selected=(id==='quest'||!id?null:list.find(a=>a.id===id))||this.goal
   const sel=this.selected
   const buttons=list.map(a=>badge('find',a.num+'. '+a.title,a.id,j.data.seen[a.id]?'check':'',a.id===id?'sel':'')).join('')
   const quest=s.free&&!s.race?'':badge('find',task.title,'quest','brand',id==='quest'?'sel':'')
   const title=sel?.id?sel.title:task.title
   const desc=sel?.id?sel.story:task.hint
   const inside=['gate','out','latch'].includes(s.id)
   const disabled=id!=='quest'&&inside
   $('places').innerHTML='<h3>'+title+'</h3><p>'+desc+'</p>'+
    (sel?'<p>'+Math.round(dist(s.p,sel))+' м по прямой</p>':'')+
    (disabled?'<small>Сначала открой ворота форта.</small>':!sel?'':badge('travel',id==='quest'?'К цели истории':'Идти по тропе','go','needle','brass'))+
    (ride.guide.target?badge('travel','Убрать маршрут','cancel','close'):'')+
    '<h3>Места · '+j.count('seen')+' из '+places.length+'</h3>'+quest+buttons
   $('places').scrollTop=0
   this.paintChart()
 }
 direct(mode){
   const {story:s,ride}=this.app,sel=this.selected
   this.app.close()
   s.setLead(false)
   if(mode==='cancel'||!sel)return
   if(sel.id)ride.travelTo({...sel,radius:4.21},true)
   else s.guide()
   this.toast(sel.id?'В путь · '+sel.title:'По следу')
 }
 rescue(){
   const {story:s,ride:r}=this.app
   const entry={
     touch:[62,167,-.76],trail:[62,167,1.008],lost:[121,205,1.57],lull:[126.8,208.63,1.57],draw:[136.5,209,-1.92],
     latch:[-159,-103,1.57],gate:[-159,-103,2.942],out:[-158,-108,3.14],dash:[-141,-114,1.57],
     meet:[31.84,-114,1.57],rest:[44.3,-113.6,1.57],apple:[46.1,-114.91,1.55],town:[35,-103,-.68],
     bell:[-46,.85,-1.6],guideMay:[-46,.85,-1.6],stop:[-48,.18,-1.57],yard:[-65.15,.39,-.78],
     nose:[-79,10,0],push:[-79,10,0],join:[-79.14,17.39,.14],gather:[-79,23.1,3.12],
     lead:[-79,19,3.12],cross:[-71.15,.421,1.57],journey:[-39,.5,1.57],meadow:[69.63,172.87,-1.66],
     wild:[62,167,.98]
   }[s.id]
   if(!entry)return
   if(s.id==='trail'){
      s.loop=0
      Object.assign(s.roles.willow,{x:60.18,z:166.785,y:ground(60.18,166.785),heading:.693,trail:[],speed:0})
   }
   if(s.id==='journey'){s.loop=0}
   s.moveHere(...entry)
   this.toast('Снова на тропе')
   this.app.save()
 }
}
