// Abas, audiobooks e histórias em vídeo. Compartilhado pelas páginas de cada idioma.
(()=>{
const pt=document.documentElement.lang.startsWith('pt');
const tabButtons=[...document.querySelectorAll('.tabs [data-tab]')];
const sections=tabButtons.map(button=>button.dataset.tab);
const defaultTab=sections[0];
const isHidden=el=>!!el.closest('[hidden]');

// Contador de acessos (GoatCounter): registra os cliques importantes como eventos.
// Sem o contador na página, não faz nada.
function track(name){
 const counter=window.goatcounter;
 if(counter&&counter.count)counter.count({path:name.slice(0,200),title:name,event:true});
}

function videoId(url){
 try{const u=new URL(url);return u.hostname.endsWith('youtu.be')?u.pathname.slice(1):u.searchParams.get('v');}catch{return null;}
}

function player(id,{list,autoplay,title}){
 const frame=document.createElement('iframe');
 // Com uma playlist, o YouTube segue sozinho para o vídeo seguinte ao fim de cada um.
 const params=new URLSearchParams();
 if(list)params.set('list',list);
 if(autoplay)params.set('autoplay','1');
 const query=params.toString();
 frame.src='https://www.youtube.com/embed/'+id+(query?'?'+query:'');
 frame.title=title;
 frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.allowFullscreen=true;
 return frame;
}

/* ---------- Audiobooks: um player por livro, com a lista de partes embaixo ---------- */
const books=[...document.querySelectorAll('.audiobook')];
const picker=document.querySelector('.audiobook-picker');
let currentBook=books[0];

for(const book of books){
 const links=[...book.querySelectorAll('.parts a')];
 book.name=book.querySelector('h2').textContent.trim();
 book.parts=links.map(link=>{
  const number=link.querySelector('.part-number'),title=link.querySelector('.part-name');
  const name=(number||link).textContent.trim();
  return {id:videoId(link.href),name,label:title?`${name}: ${title.textContent.trim()}`:name,link};
 });
 book.current=0;
 const total=book.querySelectorAll('.parts li').length;
 const count=book.querySelector('.part-count');
 if(count)count.textContent=total>links.length?` · ${links.length} of ${total} parts`:` · ${links.length} ${links.length===1?'part':'parts'}`;
 book.frame=document.createElement('div');book.frame.className='video-frame';
 const actions=document.createElement('div');actions.className='player-actions';
 book.youtube=document.createElement('a');book.youtube.className='youtube-link';book.youtube.target='_blank';book.youtube.rel='noopener noreferrer';
 book.next=document.createElement('button');book.next.type='button';book.next.className='next-part';
 actions.append(book.youtube,book.next);
 book.querySelector('.parts').before(book.frame,actions);
 links.forEach((link,i)=>link.addEventListener('click',event=>{event.preventDefault();play(book,i);}));
 book.next.addEventListener('click',()=>play(book,book.current+1));
 mark(book);
}

function mark(book){
 const part=book.parts[book.current],next=book.parts[book.current+1];
 book.parts.forEach((p,i)=>i===book.current?p.link.setAttribute('aria-current','true'):p.link.removeAttribute('aria-current'));
 book.youtube.href='https://www.youtube.com/watch?v='+part.id+(book.dataset.playlist?'&list='+book.dataset.playlist:'');
 book.youtube.textContent=`Watch ${part.name} on YouTube ↗`;
 book.next.hidden=!next;
 if(next)book.next.textContent=`Next: ${next.name} →`;
}

function load(book,autoplay){
 const part=book.parts[book.current];
 book.frame.replaceChildren(player(part.id,{list:book.dataset.playlist,autoplay,title:`${book.name} — ${part.label} · Audiobook`}));
}

function play(book,i){
 if(i<0||i>=book.parts.length)return;
 book.current=i;mark(book);load(book,true);
 track(`Audiobook · ${book.name} · ${book.parts[i].name}`);
 book.frame.scrollIntoView({behavior:'smooth',block:'nearest'});
}

function showBook(book){
 currentBook=book;
 for(const b of books){b.hidden=b!==book;if(b!==book)b.frame.replaceChildren();}
 if(picker)for(const button of picker.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.book===book.id));
 if(!isHidden(book)&&!book.frame.firstChild)load(book,false);
}

// Escolha de história: aparece sozinha quando houver dois ou mais audiobooks.
if(picker&&books.length>1){
 for(const book of books){
  const button=document.createElement('button');
  button.type='button';button.dataset.book=book.id;
  const cover=book.querySelector('.audiobook-head img').cloneNode();cover.alt='';cover.removeAttribute('loading');
  const name=document.createElement('span');name.textContent=book.name;
  button.append(cover,name);
  button.addEventListener('click',()=>{showBook(book);history.replaceState(null,'','#audiobooks/'+book.id);});
  picker.append(button);
 }
 picker.hidden=false;
}

/* ---------- Histórias em vídeo: a miniatura vira o player; uma toca por vez ---------- */
const stories=[...document.querySelectorAll('.story')];

function stopStory(story){
 if(!story.frame)return;
 story.frame.remove();story.frame=null;story.thumb.hidden=false;
}

const channel=document.querySelector('.channel')?.href||'https://www.youtube.com/@NaniM.Audiobooks';
const dayFormat=new Intl.DateTimeFormat(pt?'pt-BR':'en',{month:'long',day:'numeric'});
const timeFormat=new Intl.DateTimeFormat(pt?'pt-BR':'en',{hour:'numeric',minute:'2-digit',timeZoneName:'short'});

for(const story of stories){
 story.thumb=story.querySelector('.story-thumb');
 story.name=story.querySelector('.story-title').textContent.trim();
 const link=document.createElement('a');
 link.className='story-link';link.target='_blank';link.rel='noopener noreferrer';
 story.thumb.after(link);

 // História com estreia marcada (data-release): até a hora da estreia, mostra a data no lugar do vídeo.
 const release=story.dataset.release?new Date(story.dataset.release):null;
 if(release&&release>new Date()){
  story.classList.add('soon');
  story.thumb.removeAttribute('href');story.thumb.removeAttribute('aria-label');story.thumb.removeAttribute('target');
  const card=document.createElement('span');card.className='story-soon';
  const label=document.createElement('span');label.className='story-soon-label';label.textContent=pt?'Em breve':'Coming soon';
  const day=document.createElement('span');day.className='story-soon-date';day.textContent=dayFormat.format(release);
  const time=document.createElement('span');time.className='story-soon-time';time.textContent=(pt?'Estreia no YouTube · ':'Premieres on YouTube · ')+timeFormat.format(release);
  card.append(label,day,time);story.thumb.append(card);
  link.href=channel.split('?')[0]+'?sub_confirmation=1';
  link.textContent=pt?'Inscreva-se no canal para receber o aviso ↗':'Subscribe to get notified ↗';
  continue;
 }

 link.href=story.thumb.href;
 link.textContent=pt?'Assistir no YouTube ↗':'Watch on YouTube ↗';
 // Sem a miniatura grande no YouTube, fica a versão menor, que sempre existe.
 const img=story.thumb.querySelector('img');
 const fallback=()=>{if(img.getAttribute('srcset'))img.removeAttribute('srcset');};
 img.addEventListener('error',fallback);
 img.addEventListener('load',()=>{if(img.naturalWidth<=120)fallback();});
 if(img.complete&&img.naturalWidth&&img.naturalWidth<=120)fallback();
 story.thumb.addEventListener('click',event=>{
  event.preventDefault();
  track('História · '+story.name);
  for(const other of stories)if(other!==story)stopStory(other);
  const list=story.closest('[data-playlist]')?.dataset.playlist;
  story.frame=document.createElement('div');story.frame.className='video-frame';
  story.frame.append(player(videoId(story.thumb.href),{list,autoplay:true,title:story.name}));
  story.thumb.hidden=true;story.thumb.after(story.frame);
 });
}

/* ---------- Abas ---------- */
function select(tab,book,updateHash){
 if(!sections.includes(tab))tab=defaultTab;
 for(const button of tabButtons)button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
 for(const id of sections)document.getElementById(id).hidden=id!==tab;
 if(books.length){
  if(!isHidden(books[0].parentElement))showBook(book||currentBook);
  else for(const b of books)b.frame.replaceChildren();
 }
 for(const story of stories)if(isHidden(story))stopStory(story);
 if(updateHash)history.replaceState(null,'',tab===defaultTab?location.pathname+location.search:'#'+tab+(tab==='audiobooks'&&books.length>1?'/'+currentBook.id:''));
}
function route(){
 const [tab,slug]=location.hash.slice(1).split('/');
 select(tab,books.find(b=>b.id===slug),false);
}
if(tabButtons.length){
 tabButtons.forEach(button=>button.addEventListener('click',()=>{select(button.dataset.tab,null,true);track('Aba · '+button.querySelector('.tab-title').textContent);}));
 for(const link of document.querySelectorAll('[data-open-tab]'))link.addEventListener('click',event=>{
  event.preventDefault();select(link.dataset.openTab,null,true);
  track('Aba · '+document.querySelector(`.tabs [data-tab="${link.dataset.openTab}"] .tab-title`).textContent);
  document.querySelector('.tabs').scrollIntoView({behavior:'smooth',block:'start'});
 });
 window.addEventListener('hashchange',route);
 route();
}
/* ---------- Cliques em links para fora (Amazon, YouTube, Instagram) ---------- */
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!link||link.matches('.story-thumb,.parts a'))return;
 let url;try{url=new URL(link.href);}catch{return;}
 const box=link.closest('.book,.audiobook,.story');
 const name=box?(box.querySelector('.cover img')?.alt.replace(/ — Nani M\.$/,'')||box.querySelector('h2')?.textContent.trim()):'';
 if(/(^|\.)amazon\./.test(url.hostname))track('Kindle · '+(name||url.pathname));
 else if(/instagram\.com$/.test(url.hostname))track('Instagram');
 else if(/youtube\.com$|youtu\.be$/.test(url.hostname)){
  const book=link.closest('.audiobook');
  const playlist=name||link.closest('.stories')?.getAttribute('aria-label');
  if(url.searchParams.has('sub_confirmation'))track('YouTube · inscrição');
  else if(url.pathname.startsWith('/@'))track('YouTube · canal');
  else if(url.pathname==='/playlist')track('YouTube · playlist'+(playlist?' · '+playlist:''));
  else track('YouTube · '+(book?`${book.name} · ${book.parts[book.current].name}`:name||'vídeo'));
 }
});
})();
