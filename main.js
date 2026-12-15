'use strict'
const $ = s => document.querySelector(s)
const all = s => Array.from(document.querySelectorAll(s))
const reels = window.ALLEN_REELS
const html = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const isMobile = matchMedia('(max-width:700px)')
const motion = $('#motion')
function setMotion(off) {
  html.classList.toggle('paused', off)
  html.classList.toggle('resume', !off)
  motion.title = off ? 'Resume motion' : 'Pause motion'
  motion.setAttribute('aria-label', motion.title)
  if (off) {
    $('.figure').removeAttribute('style')
    for (const a of document.getAnimations()) {
      if (a.constructor.name==='Animation') a.finish()
    }
  }
}
setMotion(reduced.matches)
motion.onclick = () => setMotion(!html.classList.contains('paused'))
reduced.onchange = () => setMotion(reduced.matches)
function active() {return !html.classList.contains('paused')}

// Measure actual glyph widths after the variable font has loaded.
function fitName() {
  for (const name of all('.name')) {
    const range = document.createRange()
    range.selectNodeContents(name)
    const fit = parseFloat(getComputedStyle(name).getPropertyValue('--fit')) || 1
    name.style.setProperty('--fit', fit * $('.wrap').clientWidth * .99 / range.getBoundingClientRect().width)
  }
}
document.fonts.ready.then(fitName)
window.addEventListener('resize', fitName)
const hero = $('.hero')
const header = $('header')
let lastY = 0
window.addEventListener('scroll',()=>{
  const y=Math.max(0,window.scrollY)
  header.classList.toggle('scrolled',y>80)
  if(y<=80 || y<lastY-3) header.classList.remove('away')
  if(y>lastY+3 && y>110 && !$('nav').classList.contains('open')) header.classList.add('away')
  lastY = y
},{passive:true})
hero.onpointermove = e => {
  if (e.pointerType !== 'mouse' || !active() || isMobile.matches) return
  const box = hero.getBoundingClientRect()
  const style = $('.figure').style
  style.setProperty('--px', ((e.clientX-box.left)/box.width-.5)*22+'px')
  style.setProperty('--py', ((e.clientY-box.top)/box.height-.5)*12+'px')
}
hero.onpointerleave = () => $('.figure').removeAttribute('style')
const menu = $('#menu')
isMobile.onchange = () => {
  if (isMobile.matches) choose(step,true)
}
function openMenu(open) {
  menu.setAttribute('aria-expanded',open)
  menu.textContent = open ? 'Close' : 'Menu'
  $('nav').classList.toggle('open',open)
}
menu.onclick = () => {
  const opening = !$('nav').classList.contains('open')
  openMenu(opening)
  if (opening) $('nav a').focus({preventScroll:true})
}
document.addEventListener('click',e => {if (!e.target.closest('#menu')) openMenu(false)})
document.addEventListener('keydown',e => {
  if (e.key==='Escape' && $('nav').classList.contains('open')) {openMenu(false);menu.focus()}
})

// Two print illustrations drawn from repeated Bézier curves and architectural arches.
const copies = (count, draw) => Array.from({length:count},(_,i) => draw(i)).join('')
$('#flower').innerHTML = copies(34,i=>`<path d="M0 0C-50 -85 -40 -173 0 -189C36 -170 48 -103 0 0Z" transform="rotate(${i*360/34})" fill="none" stroke="#161510" stroke-width="2"/>`) +
  '<circle r="38" fill="#ed4921"/><path fill="#181614" stroke="white" stroke-width="2" d="M-5 -10 L8 53 21 33 45 29Z"/>'
$('#arches').innerHTML = copies(19,i=>`<path fill="none" stroke="#e8ba89" stroke-width="3" d="M${-75+i*11} 410V245a${225-i*11} ${225-i*11} 0 0 1 ${450-i*22} 0V410"/>`)
all('.poster').forEach(button=>{
  const reel = reels.find(r=>r.day===+button.dataset.play)
  button.dataset.views = reel.viewsBadge
  button.setAttribute('aria-label','Play '+reel.title)
})
const observer = new IntersectionObserver(entries=>{
  entries.forEach(({target,isIntersecting})=>{
    if(!isIntersecting) return
    observer.unobserve(target)
    if(active() && target.animate) target.animate([{opacity:.15,transform:'translateY(24px)'},{opacity:1,transform:'none'}],
      {duration:720,easing:'cubic-bezier(.16,1,.3,1)'})
  })
},{threshold:.08})
all('.title,.spread h2,.photo,.offers,#contact h2').forEach(el=>observer.observe(el))

const steps = all('.strip button')
const copy = [$('.caption p').textContent,
  'I record the screen as I use your product. You see the steps and the result while I talk through what happened.',
  'You review the first cut. After one round of edits, I deliver the vertical file or publish the sponsored Reel on my Instagram.']
let step = 0
function choose(i,scroll=true) {
  step = (i+steps.length)%steps.length
  steps.forEach((el,k)=>el.setAttribute('aria-pressed',k===step))
  $('.caption em').textContent = '0'+(step+1)
  $('.caption p').textContent = copy[step]
  if(scroll && isMobile.matches) $('.strip').scrollTo({left:steps[step].offsetLeft-steps[0].offsetLeft,behavior:active()?'smooth':'instant'})
}
steps.forEach((el,i)=>el.onclick=()=>choose(i))
all('#formats .moves button').forEach((el,i)=>el.onclick=()=>choose(step+(i?1:-1)))
let scrollTimer
$('.strip').onscroll=()=>{
  clearTimeout(scrollTimer)
  scrollTimer=setTimeout(()=>{if(isMobile.matches) choose(Math.round($('.strip').scrollLeft/(steps[1].offsetLeft-steps[0].offsetLeft)),false)},130)
}

const archive = $('#archive')
const player = $('#player')
const search = $('.tools input')
const [topic,sort] = all('.tools select')
let filtered, playlist, index
function showGrid() {
  const term = search.value.trim().toLowerCase()
  filtered = reels.filter(r=>(!topic.value || r.category===topic.value) && (r.title+' '+r.desc).toLowerCase().includes(term))
    .sort((a,b)=>[b.day-a.day,b.sortViews-a.sortViews,a.day-b.day][sort.selectedIndex])
  $('#archive [role=status]').textContent = filtered.length ? filtered.length+' of '+reels.length+' videos' : 'No matches. Try another title or topic.'
  $('#grid').replaceChildren(...filtered.map((r,i)=>{
    const button = document.createElement('button')
    const image = new Image()
    image.loading='lazy'
    image.alt=''
    image.src=r.cover
    button.append(image,r.title)
    button.onclick=()=>play(filtered,i)
    return button
  }))
}
all('[data-browse]').forEach(el=>el.onclick=()=>{
  showGrid()
  archive.showModal()
  archive.scrollTop=0
})
search.oninput=topic.onchange=sort.onchange=showGrid
function play(list,i) {
  playlist=list
  index=(i+list.length)%list.length
  const r=list[index]
  const frame=document.createElement('iframe')
  frame.title=r.title
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
  frame.referrerPolicy='strict-origin-when-cross-origin'
  frame.src='https://www.youtube-nocookie.com/embed/'+r.ytId+'?autoplay=1&playsinline=1&rel=0'
  if (location.protocol==='file:') {
    const link = document.createElement('a')
    link.href=r.ytUrl
    link.target='_blank'
    link.rel='noopener'
    link.textContent='Play on YouTube ?'
    link.className='pill'
    $('.screen').replaceChildren(link)
  } else {
    $('.screen').replaceChildren(frame)
  }
  $('#player h3').textContent=r.title
  $('#number').textContent=(index+1)+' / '+list.length+'   ·   '+r.date
  const [yt,ig]=all('#player a')
  yt.href=r.ytUrl
  ig.hidden=!r.igUrl
  if(r.igUrl) ig.href=r.igUrl
  else ig.removeAttribute('href')
  if(!player.open) player.showModal()
}
all('[data-play]').forEach(el=>el.onclick=()=>play(reels,reels.findIndex(r=>r.day===+el.dataset.play)))
all('#player .moves button').forEach((el,i)=>el.onclick=()=>play(playlist,index+(i?1:-1)))
player.onkeydown=e=>{
  if(e.key==='ArrowLeft') play(playlist,index-1)
  if(e.key==='ArrowRight') play(playlist,index+1)
}
player.onclose=()=>{if(!player.open) $('.screen').replaceChildren()}
all('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close()
  d.onclick=e=>{
    const r=d.getBoundingClientRect()
    if(e.target===d && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) d.close()
  }
})
$('#copy').onclick=async()=>{
  const email=$('.address a')
  try {await navigator.clipboard.writeText(email.textContent);$('#copy').textContent='Copied'}
  catch {getSelection().selectAllChildren(email);$('#copy').textContent='Selected'}
  setTimeout(()=>$('#copy').textContent='Copy',2200)
}
