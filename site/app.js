const $=id=>document.getElementById(id)
const read=(key,fallback={})=>{
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
let tab=0, state=read('study-hub-v1')
let subject=''
function selectSubject(name){
  subject=name
  $('search').value=''
  render()
}
function update(path,changes){
  state[path]={...state[path],...changes}
  try{localStorage.setItem('study-hub-v1',JSON.stringify(state))}
  catch{document.querySelector('footer').textContent='浏览器禁止存储，记录无法保存'}
}
const paths=[
'M2 12h5l3-9 4 18 3-9h5',
'M12 21S2 15 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13Z M5 12h4l2-3 2 6 2-3h4',
'M4 12 12 4a5.65 5.65 0 0 1 8 8l-8 8a5.65 5.65 0 0 1-8-8ZM8 8l8 8',
'M5 3h14v18l-7-5-7 5Z',
'M4 12h16m-6-6 6 6-6 6',
'M12 6Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',
'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
'M12 2v7m-4 4 4-4 4 4M9 7C6 3 2 12 2 18c0 4 4 2 7 1q1-1 1-4V9m5-2c3-4 7 5 7 11 0 4-4 2-7 1q-1-1-1-4V9',
'M12 2C10 6 4 11 4 15a8 8 0 0 0 16 0c0-4-6-9-8-13ZM8 15q0 3 3 3'
]
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[i]+'"/></svg>'
const tabs=[...document.querySelectorAll('nav button')]
function visit(e){
  update(e.currentTarget.getAttribute('href'),{time:Date.now()})
}
$('hero').onclick=visit
const courses=typeof subjects==='undefined'?[]:subjects
if($('courses')){
  $('allSubjects').onclick=()=>selectSubject('')
  courses.forEach((name,i)=>{
    const b=document.createElement('button')
    b.innerHTML='<span>'+icon([6,1,7,8][i])+'</span><b></b><small></small>'
    b.querySelector('b').textContent=name
    b.querySelector('small').textContent=library.filter(item=>item.subject===name).length+' 套'
    b.onclick=()=>selectSubject(subject===name?'':name)
    $('courses').append(b)
  })
}
function render(){
  const filter=tab===0?subject:''
  if($('courses')){
    $('subjects').hidden=tab!==0||!courses.length
    $('allSubjects').setAttribute('aria-pressed',!filter)
    Array.from($('courses').children).forEach((b,i)=>b.setAttribute('aria-pressed',courses[i]===filter))
  }
  const scope=library.filter(item=>!filter||item.subject===filter)
  let total=0,done=0,wrong=0
  for(const item of scope){
    const marks=Object.values(item.key?read(item.key).marks||{}:{})
    item.done=marks.filter(m=>typeof m==='boolean').length
    total+=item.count
    done+=item.done
    wrong+=marks.filter(m=>m===false).length
    item.time=state[item.path]?.time||0
    item.saved=!!state[item.path]?.saved
  }
  $('total').textContent=total
  $('done').textContent=done
  $('wrong').textContent=wrong
  const recent=scope.filter(i=>i.time).sort((a,b)=>b.time-a.time)
  const current=recent[0]||scope[0]
  if(current){
    $('hero').style.display=''
    $('hero').href=current.path
    $('hint').textContent=current.time?'最近学习':'今日练习'
    $('title').textContent=current.title
    $('subtitle').textContent=current.count?'已答 '+current.done+' / '+current.count+' 题':current.category
    $('start').innerHTML=(current.time?'继续学习':'开始学习')+icon(4)
  }else $('hero').style.display='none'
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
  const q=$('search').value.trim().toLowerCase()
  const items=[scope,recent,scope.filter(i=>i.saved)][tab].filter(i=>(i.title+i.category+(i.subject||'')).toLowerCase().includes(q))
  const list=$('list')
  list.replaceChildren()
  if(!scope.length&&filter){
    const info=document.createElement('p')
    info.textContent=filter+'暂未收录题库'
    list.append(info)
    return
  }
  if(!items.length)list.innerHTML='<p>'+(q?'没有匹配的内容，试试其他关键词':['暂无内容','打开学习页后会显示在这里','点按题库右侧的书签即可收藏'][tab])+'</p>'
  for(const item of items){
    const i=['心电图','体格检查','药理学'].indexOf(item.category)
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML='<a><span class="badge c'+i+'">'+icon(i<0?5:i)+'</span><section><h3></h3><p></p></section></a><button>'+icon(3)+'</button>'
    const a=row.querySelector('a'), b=row.querySelector('button')
    a.href=item.path
    a.onclick=visit
    a.querySelector('h3').textContent=item.title
    a.querySelector('p').textContent=item.category+(item.count?'  ·  已答 '+item.done+' / '+item.count+' 题':'')
    if(item.count){
      const p=document.createElement('progress')
      p.max=item.count
      p.value=item.done
      p.setAttribute('aria-label','答题进度')
      a.querySelector('section').append(p)
    }
    b.setAttribute('aria-pressed',item.saved)
    b.setAttribute('aria-label',(item.saved?'取消收藏':'收藏')+item.title)
    b.onclick=()=>{update(item.path,{saved:!item.saved});render()}
    list.append(row)
  }
}
tabs.forEach((b,i)=>b.onclick=()=>{tab=i;render()})
$('search').oninput=render
onpageshow=onstorage=()=>{state=read('study-hub-v1',state);render()}
let cached=false
function statusText(){
  $('status').textContent=navigator.onLine?(cached?'可离线学习':'在线'):'离线'
}
onoffline=ononline=statusText
render()
statusText()
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    cached=true
    statusText()
  }).catch(()=>{$('status').textContent='未能缓存'})
}
