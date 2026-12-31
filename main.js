'use strict'
const $=id=>document.getElementById(id)
const stage=$('theater'), play=$('play'), film=$('film'), popup=$('dialog')
const acts=window.PLAYS, nums='一二三四五'
const key='youth-theatre-v2'
const fresh=()=>({index:0,owned:[],seen:[],dialogues:{},draft:'',letter:null,view:'intro'})
let state=fresh(), persistent=true, busy=false, failed=false, started=false
try {
  const stored=JSON.parse(localStorage.getItem(key))
  if(stored && Number.isInteger(stored.index) && acts[stored.index] &&
    ['intro','stage','echo','thanks'].includes(stored.view) &&
    ['owned','seen'].every(k=>Array.isArray(stored[k]))){
    state={...fresh(),...stored}
    for(const k of ['owned','seen'])state[k]=[...new Set(state[k].filter(n=>Number.isInteger(n)&&acts[n]))]
  }
} catch {persistent=false}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{persistent=false}}
const current=()=>acts[state.index]
const finale=window.FINALE
const storyOf=i=>window.STORIES[acts[i].id]
function answerFor(i,branch){
  return {speaker:storyOf(i).speaker,choice:branch.choice,option:branch.option,
    letterMessage:branch.letterMessage,completed:true,token:acts[i].memory,obtained:true}
}
// 老版的“收集”没有对应回答。只恢复确实完成且选项有效的对话，不替观众补选。
function restoreAnswers(){
  const saved=state.dialogues
  state.dialogues={}
  state.owned=[]
  acts.forEach(({id},i)=>{
    const record=saved?.[id]
    const chosen=storyOf(i).branches.find(b=>b.choice===record?.choice)
    if(record?.completed===true && chosen){
      state.dialogues[id]=answerFor(i,chosen)
      state.owned.push(i)
    }
  })
}
restoreAnswers()
const complete=()=>acts.every((_,i)=>own(i))
function commitDialogue(i,branch){
  const first=!own(i)
  state.dialogues[acts[i].id]=answerFor(i,branch)
  if(first)state.owned.push(i)
  save()
  return first&&complete()
}
const own=i=>state.owned.includes(i)
const say=msg=>$('status').textContent=msg
const icon=i=>`<img class="token" src="${acts[i].tokenImage}" alt="" width="1254" height="1254">`
const ornament='<svg class="ornament" viewBox="0 0 400 60" aria-hidden="true"><use href="#ornament"/></svg>'
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function closeSheet(){
  const extra=popup.querySelector('video')
  if(extra)extra.pause()
  popup.close()
}
function showSheet(kicker,title,content,style=''){
  film.pause()
  popup.className=style
  popup.innerHTML=`<article><button class="close" aria-label="关闭">×</button><div class="kicker">${kicker}</div>
    <h2 id="dialogTitle" tabindex="-1">${title}</h2>${content}</article>`
  popup.querySelector('.close').onclick=closeSheet
  if(!popup.open)popup.showModal()
  $('dialogTitle').focus({preventScroll:true})
  popup.scrollTop=0
}
popup.addEventListener('close',()=>{popup.querySelector('video')?.pause()})
popup.onclick=e=>{if(e.target===popup)closeSheet()}
function renderNav(){
  Array.from($('acts').children).forEach((b,i)=>{
    b.classList.toggle('got',own(i))
    b.setAttribute('aria-label',acts[i].title+(own(i)?'，已获得':''))
    if(i===state.index)b.setAttribute('aria-current','step')
    else b.removeAttribute('aria-current')
  })
}
function setWing(side){
  const img=$(side)
  img.hidden=false
  img.classList.remove('original-size')
  img.onload=()=>img.classList.toggle('original-size',current().id==='act02'&&img.naturalWidth===370&&[665,667].includes(img.naturalHeight))
  img.onerror=()=>{img.hidden=true}
  img.src=current()[side]
}
function renderStage(){
  const a=current(),i=state.index
  stage.dataset.id=a.id
  stage.style.setProperty('--light',a.light)
  setWing('left');setWing('right')
  $('actTitle').innerHTML=`第${nums[i]}幕·${a.title}<small>${a.year}</small>`
  $('prev').style.visibility=i?'visible':'hidden'
  $('next').textContent=i===4?'百年回响':'下一幕'
  renderNav()
  const [x,y,w,h]=a.hot
  Object.assign($('hot').style,{left:x/16.72+'%',top:y/9.41+'%',width:w/16.72+'%',height:h/9.41+'%'})
  $('hot').querySelector('em').textContent=own(i)?'重温 · '+a.prop:a.action
  $('hot').setAttribute('aria-label',a.action+'，与'+storyOf(i).speaker+'相遇')
  $('description').textContent=a.set+'。'+a.alt+' '+(a.audio?'':'本段无声。')
  loadFilm()
}
function syncControl(){
  const watched=state.seen.includes(state.index)
  const paused=film.paused||film.ended
  // 初次进幕也能直接打开道具，只有视频正在播放时才收起入口。
  $('skip').textContent=paused?current().action:'跳过片段'
  $('hot').hidden=!paused
  $('verb').textContent=failed?'重试':!paused?'暂停':film.ended||watched&&(!started||film.currentTime===0)?'重播':started?'继续':'播放'
  $('surface').setAttribute('aria-label',$('verb').textContent+'片段')
  stage.classList.toggle('playing',!paused)
}
let userMuted=false, lastVolume=Number($('volume').value)
function syncAudio(){
  const hasSound=current().audio
  const value=Number($('volume').value)
  film.volume=value
  film.muted=!hasSound||userMuted||value===0
  $('mute').hidden=$('volume').hidden=!hasSound
  $('mute').textContent=film.muted?'开启声音':'静音'
  $('volume').style.setProperty('--pos',(100*value)+'%')
}
function loadFilm(){
  const a=current()
  failed=started=false
  $('error').hidden=true
  $('surface').hidden=false
  $('seek').disabled=false
  $('still').src=a.poster
  $('still').hidden=false
  $('still').onerror=()=>{$('still').hidden=true}
  $('credit').textContent=a.original?'原创短片':'候选影像'
  film.replaceChildren()
  syncAudio()
  $('cc').hidden=!a.subtitles
  if(a.subtitles){
    const track=document.createElement('track')
    Object.assign(track,{kind:'captions',label:'中文',srclang:'zh',src:a.subtitles,default:true})
    film.append(track)
  }
  film.setAttribute('aria-label',a.alt)
  film.src=a.video
  film.load()
  syncTime();syncControl()
}
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
function syncTime(){
  const d=Number.isFinite(film.duration)?film.duration:0
  const t=film.currentTime||0
  $('time').textContent=clock(t)+' / '+clock(d)
  $('seek').max=d||1
  $('seek').value=t
  $('seek').style.setProperty('--pos',(100*t/(d||1))+'%')
  $('seek').setAttribute('aria-valuetext',clock(t)+'，共 '+clock(d))
}
function onError(){
  if(state.view!=='stage')return
  failed=true
  film.pause()
  $('error').hidden=false
  $('surface').hidden=true
  $('seek').disabled=true
  syncControl()
  say('视频无法载入，可以重试或直接'+current().action)
}
function toggle(){
  if(busy||state.view!=='stage'||popup.open||$('encounter').open)return
  if(failed)loadFilm()
  if(!film.paused){film.pause();return}
  const id=current().id
  if(film.ended)film.currentTime=0
  backgroundMusic.pause()
  film.play().catch(err=>{
    backgroundMusic.sync()
    if(current().id===id&&err.name!=='AbortError')onError()
  })
}
function reveal(){
  film.pause()
  if(!state.seen.includes(state.index))state.seen.push(state.index)
  save()
  started=false
  $('still').hidden=false
  if(!failed&&!film.ended)film.currentTime=0
  syncControl()
  say('道具亮起。'+current().action+'，与'+storyOf(state.index).speaker+'相遇')
}
film.onended=reveal
film.onplay=()=>{started=true;$('still').hidden=true;syncControl()}
film.onpause=syncControl
film.ontimeupdate=film.ondurationchange=syncTime
film.onerror=onError
$('seek').oninput=e=>{
  if(!Number.isFinite(film.duration))return
  started=true
  $('still').hidden=true
  film.currentTime=+e.target.value
  syncTime();syncControl()
}
$('mute').onclick=()=>{
  userMuted=!film.muted
  if(!userMuted&&Number($('volume').value)===0)$('volume').value=lastVolume
  syncAudio()
}
$('volume').oninput=e=>{
  const value=Number(e.target.value)
  if(value>0)lastVolume=value
  userMuted=value===0
  syncAudio()
}
$('cc').onclick=()=>{
  const t=film.textTracks[0]
  if(t){t.mode=t.mode==='showing'?'hidden':'showing';$('cc').setAttribute('aria-pressed',String(t.mode==='showing'))}
}
$('credit').onclick=()=>{
  const a=current()
  showSheet('第'+nums[state.index]+'幕 · '+a.title,a.original?'原创文字短片':'候选影像',
   `<p>${a.alt}</p><p class="note">${a.original?'程序绘制的舞美意象。':(a.source||'资料包原片')+' '+a.clip+'。画面可能包含影视演绎，原始出处与授权待核，仅供本地预览。原片画内文字随画面保留。'}${a.audio?'':'本段为无声放映。'}</p>`)
}
$('surface').onclick=$('toggle').onclick=toggle
$('retry').onclick=loadFilm
$('skip').onclick=()=>{
  if(!$('hot').hidden)archive(state.index)
  else {reveal();$('hot').focus({preventScroll:true})}
}
$('hot').onclick=()=>archive(state.index)
function memories(){
  return '<div class="memories">'+acts.map((a,i)=>
    `<button data-act="${i}" class="${own(i)?'lit':''}" style="--n:${i}" aria-label="${own(i)?'重温'+a.memory:'前往'+a.title+'与'+storyOf(i).speaker+'对话'}">${icon(i)}<span>${own(i)?a.memory:a.title+' · 待相遇'}</span></button>`).join('')+'</div>'
}
function connectMemories(root){
  root.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{
    const i=Number(b.dataset.act)
    if(!state.seen.includes(i))state.seen.push(i)
    if(state.view!=='stage'||state.index!==i)await go('stage',i)
    else {save();syncControl()}
    if(state.view==='stage'&&state.index===i)archive(i)
  })
}
function ticket(){
  showSheet('青春中国 · 觉醒之路','我的戏票',`
    <div class="caption">时代信物　${state.owned.length} / 5</div>${memories()}
    <p class="note">选择剧幕可以前往相遇，或重温已完成的对话。读完回应后，青年会赠你一件信物。再答一次，来信将采用最近完成的回答。</p>
    <p class="note">人物、对话与来信均为虚构。舞台布景含人工智能辅助绘制的意象，候选影像仅供本地预览。</p>
    <div class="actions"><button class="red" id="toEcho">${complete()?'拆阅共同来信':'百年回响'}</button><button id="reset">重新开始</button></div>
    <div class="caption">${persistent?'进度与回信仅保存在本机浏览器':'浏览器存储不可用，进度仅在本次打开期间保留'}</div>`)
  connectMemories(popup)
  $('toEcho').onclick=()=>complete()?incomingLetter():go('echo')
  popup.querySelector('#reset').onclick=reset
}
function reset(){
  showSheet('青春中国 · 觉醒之路','清除本机存档？','<p>这会清除五幕的选择、信物、观剧进度和回信。已下载的回信仍然保留。</p><div class="actions"><button id="sure" class="red">清除并重新入场</button><button id="cancel">取消</button></div>')
  $('sure').onclick=()=>{
    state=fresh()
    try{localStorage.removeItem(key)}catch{}
    go('intro',0)
  }
  $('cancel').onclick=closeSheet
}
$('pass').onclick=ticket

const salutation='百年前的青年，你们好。',sign='来自今天的一位青年'
function message(){
  const list=acts.filter((_,i)=>own(i)).map(a=>a.memory)
  return (list.length?'今天，我带着'+list.join('、')+'回到自己的时代。':'今天，我从剧场回到自己的时代。')+'谢谢你们曾经的求索、觉醒、坚守与担当。'
}
function letter(readOnly=false){
  const body=readOnly?state.letter.body:message()
  showSheet('百年回响 · 当代观众原创','写给百年前的青年',`
    <p>${salutation}</p><p id="letterBody"></p>
    ${readOnly?'<p id="answer"></p>':'<label for="draft">属于我的那份回答是——</label><textarea id="draft" placeholder="写下你的回答，也可以留白。" maxlength="300" rows="4"></textarea>'}
    <p class="sign">${sign}</p>
    <div class="actions">${readOnly?'<button class="red" id="download">保存为文本</button><button id="edit">再写一封</button>':'<button class="red" id="seal">封存回信 · 谢幕</button>'}</div>
    <div class="caption">${persistent?'仅保存在本机浏览器，不会寄出或上传':'本次无法持久保存，封存后可下载文本'}</div>`,'writing')
  $('letterBody').textContent=body
  if(readOnly){
    $('answer').textContent=state.letter.answer
    $('edit').onclick=()=>letter()
    $('download').onclick=()=>{
      const text=[salutation,body,state.letter.answer,sign].filter(Boolean).join('\r\n\r\n')
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}))
      link.download='青春中国·写给百年前的青年.txt'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),3000)
    }
  }else{
    $('draft').value=state.draft
    $('draft').oninput=()=>{state.draft=$('draft').value;save()}
    $('seal').onclick=()=>{
      const s=$('draft').value.trim()
      state.letter={body,answer:s?'属于我的那份回答是——'+s:''}
      state.draft=$('draft').value
      save()
      go('thanks')
    }
  }
}

// 只拼接剧本里的固定正文和五次已经确认的回答。始终按剧幕顺序排版。
function letterParagraphs(){
  if(!complete())return []
  return [...finale.opening,...acts.map(a=>state.dialogues[a.id].letterMessage),finale.closing,finale.signature]
}
function incomingLetter(){
  if(!complete())return go('echo')
  const paragraphs=letterParagraphs()
  const note='本信为五位虚构青年的共同来信。'
  showSheet('青春中国 · 五位青年的共同来信',finale.title,`
    <div id="receivedBody"></div>
    <div class="caption">${note}</div>
    <div class="actions">
      <button id="saveIncoming">保存来信</button>
      <button id="answerLetter" class="red">写一封回信</button>
      <button id="closeShow">谢幕</button>
    </div>`,'incoming')
  const body=$('receivedBody')
  for(const prose of paragraphs){
    const para=document.createElement('p')
    para.textContent=prose
    body.append(para)
  }
  $('saveIncoming').onclick=()=>{
    const content=[finale.title,...paragraphs,note].join('\n\n').replaceAll('\n','\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\ufeff'+content],{type:'text/plain;charset=utf-8'}))
    a.download='青春中国·致百年后的你.txt'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  $('answerLetter').onclick=()=>letter()
  $('closeShow').onclick=()=>go('thanks')
}
function renderEnd(view){
  const echo=view==='echo',ready=complete()
  const missing=acts.map((a,i)=>own(i)?'':'第'+nums[i]+'幕「'+a.title+'」').filter(Boolean)
  const lead=ready?finale.prologue:'还有以下剧幕尚未完成对话\n'+missing.join('、')+'\n选择下方剧幕，读完五位青年的回应后即可拆信。'
  $('end').innerHTML=ornament+(echo?`
    <h2 tabindex="-1">百年回响</h2>
    <p class="final-lines">${lead}</p>${memories()}
    <div class="bar"><button id="return">回看剧幕</button>
      ${ready?'<button id="incoming" class="rich">拆阅来信 · 致百年后的你</button>':''}
      <button id="finish">合上戏票</button>
    </div>`:`
    <h2 tabindex="-1">谢幕</h2>
    <p class="final-lines">${ready?finale.curtain:'戏票已合上。'}</p>
    <div class="bar"><button id="rewind">百年回响</button><button id="return">回看剧幕</button>
      ${ready?'<button id="incoming" class="rich">重读来信</button>':''}
      ${state.letter?'<button id="read">查看回信</button>':''}
      <button id="again">重新入场</button><button id="resetEnd">重新开始</button>
    </div>`)
  $('return').onclick=()=>go('stage')
  if(ready)$('incoming').onclick=incomingLetter
  if(echo){
    connectMemories($('end'))
    $('finish').onclick=()=>go('thanks')
  }else{
    $('rewind').onclick=()=>go('echo')
    if($('read'))$('read').onclick=()=>letter(true)
    $('again').onclick=()=>go('intro',0)
    $('resetEnd').onclick=reset
  }
}
async function go(view,i=state.index,initial=false){
  if(busy||!acts[i])return
  busy=true
  if($('encounter').open)encounterScene.exit(false)
  if(popup.open)closeSheet()
  film.pause()
  const before=state.view
  const instant=initial||reduced.matches
  const delay=instant?0:560
  stage.style.setProperty('--speed',delay+'ms')
  play.inert=true
  $('welcome').hidden=$('end').hidden=true
  stage.classList.add('closed')
  if(before==='stage'&&delay)await wait(delay+40)
  state.view=view
  state.index=i
  stage.classList.toggle('intro',view==='intro')
  if(view==='stage'){
    renderStage()
    const speed=instant?0:before==='intro'?1500:720
    stage.style.setProperty('--speed',speed+'ms')
    if(delay)await wait(130)
    stage.classList.remove('closed')
    play.inert=false
    $('actTitle').focus({preventScroll:true})
    // Open curtains do not block playback or navigation.
  }else if(view==='intro'){
    $('welcome').hidden=false
    if(!initial)$('enter').focus({preventScroll:true})
  }else{
    $('end').hidden=false
    renderEnd(view)
    $('end').querySelector('h2').focus({preventScroll:true})
  }
  if(view!=='intro'||!initial)save()
  busy=false
}
$('enter').onclick=()=>go('stage',0)
$('next').onclick=()=>state.index===4?go('echo'):go('stage',state.index+1)
$('prev').onclick=()=>go('stage',state.index-1)
acts.forEach((a,i)=>{
  const b=document.createElement('button')
  b.textContent=a.title
  b.onclick=()=>{if(state.index!==i)go('stage',i)}
  $('acts').append(b)
})
document.addEventListener('keydown',e=>{
  if(popup.open||$('encounter').open||busy||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input, textarea')||state.view!=='stage')return
  if(e.key==='ArrowRight')$('next').click()
  if(e.key==='ArrowLeft'&&state.index)$('prev').click()
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggle()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()})
for(let i=0;i<48;i++){
  const dust=document.createElement('i')
  dust.style.cssText='top:'+Math.random()*100+'%;left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*9+'s'
  $('dust').append(dust)
}
go(state.view,state.index,true)



