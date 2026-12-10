const $ = selector => document.querySelector(selector);
const q = $('#q'), category = $('#category'), age = $('#age'), gender = $('#gender');
const grid = $('#grid'), dialog = $('#viewer'), frame = $('#viewer-frame');
const image = $('#viewer-image'), loading = $('#reader-loading');
const ageNames = {'0-3':'0–3 года','4-6':'4–6 лет','7-10':'7–10 лет','11-17':'11–17 лет','18+':'18+','review':'Возраст: уточнить'};
const genderNames = {male:'Мальчики / мужчины',female:'Девочки / женщины',all:'Универсальный',review:'Для кого: уточнить'};
let currentBook = null, pageIndex = 0, opener = null;
const normalize = s => s.toLocaleLowerCase('ru').replaceAll('ё','е');
function element(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function matchingBooks() {
  const text = normalize(q.value.trim());
  return books.filter(b => (!age.value || b.ageGroups.includes(age.value)) &&
    (!gender.value || b.audienceGender === gender.value || (['male','female'].includes(gender.value) && b.audienceGender === 'all')) &&
    (!category.value || b.category === category.value) &&
    (!text || normalize(b.title+' '+b.category+' '+b.section).includes(text)));
}
function render() {
  const filtered = matchingBooks();
  grid.replaceChildren();
  $('#result').textContent = `${filtered.length} из ${books.length} книг`;
  $('#empty').hidden = !!filtered.length;
  for (const b of filtered) {
    const card = element('article','card');
    const picture = element('button','picture');
    picture.type = 'button';
    picture.setAttribute('aria-label', `Посмотреть развороты: ${b.title}`);
    const im = element('img');
    im.src = b.image; im.alt = b.title+' — пример из книги'; im.loading = 'lazy'; im.decoding = 'async';
    picture.append(im,element('span','badge','Полистать книгу'),element('span','zoom','↗'));
    picture.addEventListener('click', () => openBook(b,picture));
    const info = element('div','info'), top = element('div','card-top');
    top.append(element('span',null,b.category));
    const tags = element('div','audience-tags');
    tags.append(element('span',null,genderNames[b.audienceGender]),element('span',null,b.ageGroups.length===5?'Все возрасты':b.ageGroups.map(a=>ageNames[a]).join(' · ')));
    const foot = element('div','card-foot'), view = element('button','view-book','Посмотреть развороты →');
    view.type = 'button';
    view.setAttribute('aria-label', `Полистать книгу: ${b.title}`);
    view.addEventListener('click', () => openBook(b,view));
    const link = element('a',null,'Заказать');
    link.href = contactUrl(b); link.target = '_blank'; link.rel = 'noopener noreferrer';
    foot.append(view,link);
    info.append(top,element('h2',null,b.title),tags,foot);
    card.append(picture,info); grid.append(card);
  }
}
function resetZoom() {
  $('#local-pages').classList.remove('zoomed');
  $('#page-zoom').setAttribute('aria-pressed','false');
  $('#page-zoom').setAttribute('aria-label','Увеличить разворот');
}
function openBook(book, trigger) {
  currentBook = book; pageIndex = 0; opener = trigger;
  $('#viewer-title').textContent = book.title;
  $('#viewer-link').href = contactUrl(book);
  resetZoom();
  frame.removeAttribute('src');
  frame.hidden = !book.embedUrl;
  $('#local-pages').hidden = !!book.embedUrl;
  $('#paging').hidden = !!book.embedUrl;
  $('#viewer-external').hidden = !book.embedUrl;
  loading.textContent = 'Открываем страницы книги…';
  loading.hidden = false;
  $('#reader-hint').textContent = book.embedUrl
    ? 'Листайте стрелками внизу книги. Можно увеличить на весь экран.'
    : 'Листайте стрелками или свайпом. Нажмите на разворот, чтобы увеличить.';
  if (book.embedUrl) {
    frame.title = `Все страницы книги «${book.title}»`;
    frame.src = book.embedUrl;
    $('#viewer-external').href = book.embedUrl.replace('?embed','');
  } else {
    showPage();
  }
  dialog.showModal();
  document.body.style.overflow = 'hidden';
  $('#close').focus();
}
frame.addEventListener('load', () => { if (frame.getAttribute('src')) loading.hidden = true; });
image.addEventListener('load', () => { loading.hidden = true; });
image.addEventListener('error', () => { loading.hidden = false; loading.textContent = 'Не удалось загрузить страницу. Попробуйте открыть книгу ещё раз.'; });
function showPage() {
  resetZoom();
  loading.textContent = 'Открываем страницы книги…'; loading.hidden = false;
  image.src = currentBook.pages[pageIndex];
  image.alt = `${currentBook.title} — разворот ${pageIndex+1}`;
  $('#position').textContent = `${pageIndex+1} / ${currentBook.pages.length}`;
  $('#prev').disabled = pageIndex === 0;
  $('#next').disabled = pageIndex === currentBook.pages.length-1;
  if (currentBook.pages[pageIndex+1]) { const preload = new Image(); preload.src = currentBook.pages[pageIndex+1]; }
}
function move(delta) {
  if (!currentBook?.pages) return;
  const next = pageIndex+delta;
  if (next>=0 && next<currentBook.pages.length) { pageIndex=next; showPage(); }
}
$('#page-zoom').addEventListener('click', () => {
  const zoomed = $('#local-pages').classList.toggle('zoomed');
  $('#page-zoom').setAttribute('aria-pressed',String(zoomed));
  $('#page-zoom').setAttribute('aria-label',zoomed?'Уменьшить разворот':'Увеличить разворот');
});
let touchStart = null;
$('#local-pages').addEventListener('touchstart',e=>{touchStart=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
$('#local-pages').addEventListener('touchend',e=>{
  if (!touchStart || $('#local-pages').classList.contains('zoomed')) return;
  const dx=e.changedTouches[0].clientX-touchStart.x,dy=e.changedTouches[0].clientY-touchStart.y;
  if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx<0?1:-1);
  touchStart=null;
},{passive:true});
[age,gender,category].forEach(input=>input.addEventListener('change',render));
q.addEventListener('input',render);
$('#reset').addEventListener('click',()=>{q.value='';category.value='';age.value='';gender.value='';render();});
$('#close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{
  frame.removeAttribute('src'); image.removeAttribute('src'); currentBook=null;
  document.body.style.overflow=''; opener?.focus();
});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
$('#prev').addEventListener('click',()=>move(-1));
$('#next').addEventListener('click',()=>move(1));
dialog.addEventListener('keydown',e=>{
  if(!currentBook?.pages)return;
  if(e.key==='ArrowLeft'){e.preventDefault();move(-1);}
  if(e.key==='ArrowRight'){e.preventDefault();move(1);}
});
render();
