'use strict'

// 全剧共用同一个播放器。暂停只让出声音，保留当前乐句的位置。
const backgroundMusic=(()=>{
  const music=document.getElementById('score')
  const film=document.getElementById('film')
  const toggle=document.getElementById('musicToggle')
  let enabled=true, blocked=false
  music.volume=.32
  music.src='interlude.mp3'

  function updateButton(){
    const on=enabled&&!blocked
    toggle.setAttribute('aria-pressed',String(on))
    toggle.title=on?'关闭背景音乐':'开启背景音乐'
  }
  function pause(){music.pause()}
  function sync(){
    if(!enabled||document.hidden||(!film.paused&&!film.ended&&!film.error)){
      pause()
      return
    }
    if(!music.paused||music.error)return
    music.play().then(()=>{
      blocked=false
      updateButton()
    }).catch(error=>{
      if(error.name==='NotAllowedError'){
        blocked=true
        updateButton()
      }
    })
  }
  toggle.onclick=()=>{
    enabled=!enabled||blocked
    blocked=false
    updateButton()
    sync()
  }
  music.addEventListener('error',()=>{toggle.hidden=true})
  film.addEventListener('play',pause)
  for(const event of ['pause','ended','emptied','error'])film.addEventListener(event,sync)
  // 无法直接有声播放时，在观众首次操作页面时启动，包括从存档恢复的舞台。
  document.addEventListener('click',event=>{
    if(!toggle.contains(event.target)&&music.paused)sync()
  })
  document.addEventListener('keydown',event=>{
    if(!event.repeat&&event.target!==toggle&&music.paused)sync()
  })
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('pagehide',pause)
  window.addEventListener('pageshow',sync)
  sync()
  return {pause,sync}
})()
