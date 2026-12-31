// 坐标基于 1672 × 941 舞台。hot 为道具中心的 x、y 及可点宽、高。
// 改图可直接覆盖 left.png 和 right.png。切换到新的视频时同步修改来源、音轨和封面。
window.PLAYS = [
  {
    title:'求索', year:'晚清至1911', light:'#a6bac1',
    set:'学堂书桌与洋务工厂', prop:'旧书', action:'翻开旧书', hot:[203,639,124,62],
    memory:'求索之书', tokenImage:'token_01_book.png',
    clip:'完整片段，约 66.08 秒', source:'用户提供', alt:'画面从魏源与近代工业讲到甲午海战，随后出现变法与义和团运动相关影像。'
  },
  {
    title:'觉醒', year:'1919', light:'#e1bb96',
    set:'学堂门楼与印刷坊', prop:'旧报纸', action:'展开旧报纸', hot:[245,647,123,58],
    memory:'觉醒之报', tokenImage:'token_02_newspaper.png',
    clip:'完整片段，约 8.87 秒', source:'用户提供', alt:'巴黎和会的会议场景转入五四运动相关黑白画面，学生列队前行，随后出现文献。'
  },
  {
    title:'星火',year:'1921',light:'#e0a352',
    set:'上海石库门与嘉兴南湖，两地意象并置',prop:'油灯',action:'点亮油灯',hot:[185,561,86,111],
    memory:'星火之灯', tokenImage:'token_03_lamp.png',
    clip:'完整片段，约 65.85 秒', source:'用户提供', alt:'画面从马克思主义的传播转入青年讨论的场景，随后出现标有“1921.07 中共一大”的湖上船只和灯火。'
  },
  {
    title:'救亡',year:'1931—1945',light:'#899ea9',
    set:'战时教室与残壁下的行装',prop:'家书',action:'拆开家书',hot:[1354,574,94,57],
    memory:'守望之家书', tokenImage:'token_04_letter.png',
    clip:'04:42–05:00',alt:'灯火过渡到铁路与火把，随后出现日本投降相关的文字和会议画面。'
  },
  {
    title:'新生',year:'1945—1949',light:'#ffcd86',
    set:'天安门意象、相册与建设图纸',prop:'建筑图纸',action:'展开图纸',hot:[1364,531,185,79],
    memory:'新生之蓝图', tokenImage:'token_05_blueprint.png',
    clip:'完整片段，约 16.49 秒', source:'用户提供', alt:'片中标注1949年10月1日，天安门城楼上，毛泽东向人群宣告新中国成立。'
  }
].map((a,i)=>{
  const id='act0'+(i+1)
  return {id,left:id+'-left.png',right:id+'-right.png',
    video:id+'.mp4',poster:id+'.jpg',
    audio:true, subtitles:'', ...a}
})


