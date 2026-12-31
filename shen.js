'use strict'

// 各幕共用同一张叙述纸与同一对话层，舞台、影片和角色始终属于同一幕。
function archive(i){
  const a=acts[i], story=window.STORIES[a.id]
  encounterScene.preparePortrait(i)
  showSheet('第'+nums[i]+'幕 · '+a.title+'　'+a.year+(i?'年':''),story.title,
    '<div class="era-copy" role="region" aria-label="时代叙述">'+
    story.paragraphs.map(p=>'<p>'+p+'</p>').join('')+'</div>'+
    '<div class="actions"><button class="red" id="meetShen">与百年前的青年相遇 →</button></div>',
    a.id+' era-sheet')
  const copy=$('dialog').querySelector('.era-copy')
  copy.onscroll=updateReadingHint
  updateReadingHint()
  $('meetShen').onclick=async()=>{
    closeSheet()
    if(state.index!==i||state.view!=='stage')await go('stage',i)
    if(state.view==='stage'&&state.index===i)encounterScene.open(i)
  }
}

// 纸面较小时，只在还有下文的情况下显示向下提示。
function updateReadingHint(){
  const copy=document.querySelector('#dialog.era-sheet[open] .era-copy')
  if(!copy)return
  const overflow=copy.scrollHeight-copy.clientHeight
  copy.tabIndex=overflow>1?0:-1
  copy.classList.toggle('more',overflow-copy.scrollTop>1)
}
window.addEventListener('resize',updateReadingHint)

const encounterScene=(()=>{
  let script, actIndex, openFinale
  const modal=$('encounter'), text=$('shenText'), next=$('shenNext')
  const choices=$('shenChoices'), gift=$('shenGift')
  let page, branch, line, timer, count, awarded

  // 按下选项只开始回应。回应结束才提交，关闭重读不会覆盖之前确认的答案。
  function presentGift(){
    if(awarded||!branch||!modal.open)return
    awarded=true
    const a=acts[actIndex]
    openFinale=commitDialogue(actIndex,branch)
    renderNav()
    syncControl()
    $('hot').querySelector('em').textContent='重温 · '+a.prop
    gift.hidden=false
    next.hidden=false
    next.textContent='返回舞台'
  }
  // 点击正文直接显示全文，只有回应显示完毕才发放信物。
  function paint(to){
    clearTimeout(timer)
    if(!modal.open)return
    count=Math.min(to,line.length)
    text.textContent=line.slice(0,count)
    if(count===line.length){
      if(modal.dataset.part==='question')choices.hidden=false
      if(branch)presentGift()
    }else if(!document.hidden){
      const delay=/[，。？！]/.test(line[count-1])?118:76
      timer=setTimeout(()=>paint(count+1),delay)
    }
  }
  function showIntro(number){
    page=number
    const parts=page===1?script.monologue.slice(0,script.pageBreakAfter)
                       :script.monologue.slice(script.pageBreakAfter)
    show('intro',parts.join(''))
  }
  function show(part,content){
    line=content
    modal.dataset.part=part
    gift.hidden=choices.hidden=true
    next.hidden=part==='question'
    next.textContent='继续'
    $('shenLine').textContent=line
    text.setAttribute('aria-label',line)
    paint(reduced.matches?line.length:1)
    if(next.hidden||branch)text.focus({preventScroll:true})
    modal.scrollTop=0
  }
  function proceed(){
    if(awarded){exit();return}
    if(branch){paint(line.length);return}
    if(modal.dataset.part==='question')return
    if(page===1)showIntro(2)
    else show('question',script.question)
  }
  const portrait=$('portrait')
  const firstDescription=portrait.alt
  portrait.onerror=()=>{portrait.hidden=true}
  portrait.onload=()=>{portrait.hidden=!portrait.dataset.path||!portrait.naturalWidth}
  function preparePortrait(i){
    const story=window.STORIES[acts[i].id]
    if(story.portrait && portrait.dataset.path===story.portrait)return
    portrait.hidden=true
    portrait.dataset.path=story.portrait||''
    portrait.alt=i?story.speaker+'的半身肖像':firstDescription
    if(story.portrait)portrait.src=story.portrait
    else portrait.removeAttribute('src')
  }
  function prepare(i){
    actIndex=i
    const a=acts[i]
    script=window.STORIES[a.id]
    modal.dataset.act=a.id
    $('actSeal').textContent=a.title
    $('shenName').textContent=script.speaker
    $('identity').textContent=script.identity
    gift.innerHTML=icon(i)
    const caption=document.createElement('span')
    caption.id='giftCaption'
    caption.textContent='获得时代信物 · '+a.memory
    if(script.giftNote){
      const note=document.createElement('small')
      note.textContent=script.giftNote
      caption.append(note)
    }
    gift.append(caption)
    choices.replaceChildren()
    for(const record of script.branches){
      const button=document.createElement('button')
      button.textContent=record.option
      button.dataset.choice=record.choice
      button.onclick=()=>{
        if(branch||choices.hidden||!modal.open)return
        branch=record
        show('reply',branch.reply)
      }
      choices.append(button)
    }
  }
  function exit(showEnding=true){
    clearTimeout(timer)
    if(modal.open)modal.close()
    if(!$('hot').hidden)$('hot').focus({preventScroll:true})
    if(showEnding && openFinale)go('echo')
  }
  function open(i){
    film.pause()
    clearTimeout(timer)
    prepare(i)
    openFinale=false
    branch=null
    awarded=false
    modal.showModal()
    $('shenName').focus({preventScroll:true})
    showIntro(1)
  }
  next.onclick=proceed
  text.onclick=()=>paint(line.length)
  $('shenClose').onclick=()=>exit()
  modal.oncancel=e=>{e.preventDefault();exit()}
  modal.onclose=()=>{if(!modal.open)clearTimeout(timer)}
  film.addEventListener('play',()=>{if(modal.open)film.pause()})
  document.addEventListener('visibilitychange',()=>{
    if(!modal.open)return
    if(document.hidden)clearTimeout(timer)
    else if(count<line.length)paint(count+1)
  })
  return {open,exit,preparePortrait}
})()
