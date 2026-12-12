const $ = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const covers = [
  ['唯我独醒', $('.feature p').innerHTML],
  ['向之所欣', '晚上七点，正是城市开始焕发活力的时候。<br>初夏晚风微凉，在金黄路灯与游乐园门口霓虹灯的照耀下，人群熙熙攘攘，欢声笑语不绝于耳。'],
  ['是文如是', '我打开家门，果然看见了那个人。……<br>他静坐在沙发上，正神情专注地看着一本老旧的书。']
]
const home = $('#home')
const reader = $('dialog[aria-labelledby=title]')
const search = $('input')
const library = $('#library')
let current = 0
let category = '全部'
let posts = []

function theme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  $('#theme use').setAttribute('href', dark ? '#sun' : '#moon')
  $('#theme').setAttribute('aria-pressed', dark)
}
try { theme(localStorage.theme === 'dark') } catch { theme(false) }
$('#theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark')
  theme(dark)
  try { localStorage.theme = dark ? 'dark' : 'light' } catch { /* Storage is optional. */ }
}
function menu(open) {
  $('nav').classList.toggle('open', open)
  $('#menu').setAttribute('aria-expanded', open)
}
$('#menu').onclick = () => menu(!$('nav').classList.contains('open'))
document.addEventListener('click', event => {
  if (!event.target.closest('#menu')) menu(false)
})
$('#find').onclick = () => {
  library.scrollIntoView()
  search.focus({preventScroll:true})
}

function select(index) {
  current = (index + covers.length) % covers.length
  const [title, excerpt] = covers[current]
  const post = posts.find(item => item.title.startsWith(title))
  $('h1').textContent = title
  $('.feature p').innerHTML = excerpt
  $('.kicker span').textContent = post.tags.includes('已完结') ? '完结小说' : '精选小说'
  $('.feature time').textContent = post.date
  $('.read').href = postHash(post)
  $('.paging b').textContent = '0' + (current + 1)
  $('.paging i').style.setProperty('--position', (current + 1) * 100 / covers.length + '%')
  all('.art img').forEach((image, i) => image.classList.toggle('active', current === i))
  all('.thumbs button').forEach((button, i) => button.setAttribute('aria-pressed', current === i))
  const feature = $('.feature')
  feature.classList.remove('enter')
  void feature.offsetWidth
  feature.classList.add('enter')
}

// Map illustrations to works so filtering or reordering keeps each pairing.
const illustrations = {
  '吹响吧上低音号第三季观后感':'brass', '阔别已久':'game',
  'Mygo第十集观后感':'guitar',
  '追逐梦想的旅途':'trail', '通明之书':'stars', '序':'notes',
  '默思':'fire', '侠客·书生·行人':'bamboo', '夫子啊':'fields', '祈望':'lamp'
}
function setTitle(element, title) {
  const [name, ...volume] = title.split(' ')
  element.textContent = name
  if (volume.length) {
    const subtitle = document.createElement('span')
    subtitle.className = 'volume'
    subtitle.textContent = volume.join(' ')
    element.append(' ', subtitle)
  }
}

function decorate(container, post) {
  const cover = covers.findIndex(([name]) => post.title.startsWith(name))
  const image = container.querySelector('.painting')
  image.classList.toggle('panorama', cover >= 0)
  image.style.backgroundImage = cover >= 0
    ? 'url("' + all('.art img')[cover].src + '")'
    : 'var(--' + (illustrations[post.title] || 'peaks') + ')'
  container.querySelector('time').textContent = post.date
  container.querySelector('small').textContent = post.tags.includes('小说') ? '小说' : '杂谈'
  container.querySelector('.meta span').textContent = post.minutes + ' 分钟'
}

function render() {
  const query = search.value.trim().toLowerCase()
  const list = $('#list')
  list.replaceChildren()
  for (const post of posts) {
    if (category !== '全部' && !post.tags.includes(category)) continue
    if (!post.index.includes(query)) continue
    const link = document.createElement('a')
    link.href = postHash(post)
    link.innerHTML = '<span class="painting" aria-hidden="true"></span><strong></strong><span class="meta"><small></small><time></time><span></span></span><svg><use href="#arrow"/></svg>'
    setTitle(link.querySelector('strong'), post.title)
    decorate(link, post)
    list.append(link)
  }
  $('#count').textContent = '共 ' + list.children.length + ' 篇'
  if (!list.children.length) list.textContent = '没有找到文章，试试其他关键词或分类。'
}
const meter = $('#reading-progress')
const percent = meter.querySelector('.percent')
function progress() {
  if (!reader.open) return
  const length = reader.scrollHeight - reader.clientHeight
  const offset = Math.max(0, reader.scrollTop)
  const done = length <= 0 || offset >= length - 1
  const ratio = done ? 1 : offset / length
  const value = done ? 100 : Math.min(99, Math.round(ratio * 100))
  meter.style.setProperty('--read', (ratio * 100) + '%')
  if (percent.textContent !== value + '%') {
    percent.textContent = value + '%'
    meter.setAttribute('aria-valuenow', value)
  }
}
const layoutObserver = new ResizeObserver(progress)
layoutObserver.observe(reader)
layoutObserver.observe($('article'))
function note(label) {
  const details = document.createElement('details')
  const summary = document.createElement('summary')
  summary.textContent = label
  details.append(summary)
  details.ontoggle = progress
  return details
}

function formatPost(post) {
  const body = $('article div')
  body.innerHTML = post.html
  const intro = body.querySelector(':scope > blockquote:first-child')
  if (intro && !intro.nextElementSibling) {
    intro.replaceWith(...intro.childNodes)
  } else if (intro && post.tags.includes('小说') && post.title !== '向之所欣') {
    const preface = note('篇前小记')
    intro.replaceWith(preface)
    preface.append(...intro.childNodes)
  }
  const heading = body.querySelector('h2[id^="作者自评"]')
  if (heading) {
    const commentary = note('作者自评 · 含剧透')
    while (heading.nextSibling) commentary.append(heading.nextSibling)
    heading.replaceWith(commentary)
  }
}

function show(post) {
  setTitle($('#title'), post.title)
  decorate($('.front'), post)
  $('article').classList.toggle('novel', post.tags.includes('小说'))
  formatPost(post)
  const next = posts[(posts.indexOf(post) + 1) % posts.length]
  $('#next').textContent = '下一篇　' + next.title + ' →'
  $('#next').onclick = () => navigate(postHash(next), true)
  if (!reader.open) reader.showModal()
  $('#close').focus({preventScroll:true})
  reader.scrollTop = 0
  progress()
}
const about = $('#about-panel')
const postHash = post => '#read/' + encodeURIComponent(post.path)

function route() {
  const hash = location.hash.slice(1)
  const post = posts.find(item => location.hash === postHash(item))
  if (post) {
    show(post)
    return
  }
  if (reader.open) reader.close()
  if (hash === 'about') {
    if (!about.open) about.showModal()
    about.scrollTop = 0
    $('#return').focus({preventScroll:true})
  } else if (about.open) about.close()

  // Old bookmarks now lead to the main library.
  if (['archives','categories','tags'].includes(hash)) {
    try { history.replaceState(history.state, '', '#library') }
    catch { location.hash = 'library' }
    library.scrollIntoView({behavior:'instant'})
  }
}

function navigate(url, replace = false) {
  try {
    if (replace) history.replaceState(history.state, '', url)
    else history.pushState({originHash:location.hash}, '', url)
  } catch {
    location.hash = url
  }
  route()
}

function exitPanel(panel) {
  panel.close()
  const state = history.state
  const hash = location.hash
  const reset = () => {
    if (panel.open || location.hash !== hash) return
    const destination = state?.originHash || '#home'
    try { history.replaceState(null, '', destination) }
    catch { location.hash = destination }
    route()
  }
  if (state?.originHash == null) return reset()
  try { history.back() } catch { reset() }
  setTimeout(reset, 350)
}

for (const [panel, button] of [[reader, $('#close')], [about, $('#return')]]) {
  panel.oncancel = event => {event.preventDefault(); exitPanel(panel)}
  button.onclick = () => exitPanel(panel)
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
  if (link.hash === '#about' || link.hash.startsWith('#read/')) {
    event.preventDefault()
    navigate(link.hash)
  }
})
reader.onscroll = progress
const picker = $('.type-picker')
const typeSize = picker.elements.namedItem('readingSize')
const article = $('article')
try {
  const saved = localStorage.getItem('readingSize')
  if (Array.from(typeSize).some(option => option.value === saved)) typeSize.value = saved
} catch { /* Storage may be unavailable in previews. */ }
article.style.fontSize = typeSize.value + 'px'
picker.onchange = () => {
  // Keep the visible passage in place when the text reflows.
  const top = reader.querySelector('.bar').getBoundingClientRect().bottom
  const anchor = Array.from(article.querySelectorAll('p,h2,h3,summary'))
    .find(node => node.getBoundingClientRect().bottom > top)
  const before = anchor?.getBoundingClientRect()
  article.style.fontSize = typeSize.value + 'px'
  if (before && reader.scrollTop > 0) {
    const after = anchor.getBoundingClientRect()
    const fraction = Math.max(0, (top - before.top) / before.height)
    reader.scrollTop += after.top - before.top + fraction * (after.height - before.height)
  }
  progress()
  try { localStorage.setItem('readingSize', typeSize.value) } catch { /* Session only. */ }
}
async function init() {
  const [data, xml] = await Promise.all([
    fetch('/content.json').then(response => response.json()),
    fetch('/local-search.xml').then(response => response.text())
  ])
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const entries = new Map(Array.from(doc.querySelectorAll('entry'), entry =>
    [entry.querySelector('title').textContent, entry.querySelector('content').textContent]))
  posts = data.map(item => {
    const tags = item.tags.map(tag => tag.name)
    const html = entries.get(item.title) || ''
    const index = [item.title, ...tags, html.replace(/<[^>]*>/g,'')].join(' ').toLowerCase()
    const minutes = Math.max(1, Math.ceil(html.replace(/<[^>]*>|\s/g, '').length / 400))
    return {...item, tags, html, index, minutes, date:item.date.slice(0,10).replaceAll('-','.')}
  })
  all('.thumbs button').forEach((button,i) => button.onclick = () => select(i))
  all('.paging button').forEach((button,i) => button.onclick = () => select(current + (i ? 1 : -1)))
  all('.filters button').forEach(button => button.onclick = () => {
    all('.filters button').forEach(item => item.setAttribute('aria-pressed', item === button))
    category = button.textContent
    render()
  })
  search.oninput = render
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') menu(false)
    if (about.open || reader.open || event.target === search || scrollY > home.offsetHeight / 2) return
    if (event.key === 'ArrowLeft') select(current - 1)
    if (event.key === 'ArrowRight') select(current + 1)
  })
  let start
  home.ontouchstart = event => {start = event.touches[0]}
  home.ontouchend = event => {
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    if (Math.abs(dx) > Math.max(50, Math.abs(end.clientY - start.clientY))) select(current + (dx < 0 ? 1 : -1))
  }
  select(0)
  render()
  window.addEventListener('hashchange', route)
  route()
}
init().catch(error => {
  console.error(error)
  $('#list').textContent = '文库加载失败，请刷新页面重试。'
})
