const icons = {
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  books:'<path d="M4 4v16M9 4v16M13 5l5 15M4 8h5M4 17h5M16 4l5 15"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  save:'<path d="M5 4q0-1 2-1h10q2 0 2 1v17l-7-4.5L5 21z"/>',
  note:'<path d="M14 4H5a2 2 0 0 0-2 2v13q0 2 2 2h13q2 0 2-2v-8M18 3l3 3-10 10-4 1 1-4z"/>',
  hide:'<path d="m3 3 18 18M3 9l-1 3q6 9 14 6M8 6q8-3 14 6l-3 4M9 10a3 3 0 0 0 4 5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18M8 15h2m4 0h2"/>',
  archive:'<path d="M3 4h18v5H3zM5 9v11h14V9m-9 4h4"/>',
  down:'<path d="m6 9 6 6 6-6"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',
  sort:'<path d="M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  upload:'<path d="M12 15V3M7 8l5-5 5 5M4 15v5h16v-5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',
  external:'<path d="M6 18 18 6M7 6h11v11"/>',
  github:'<path d="M8 22v-4c-5 1-4-2-6-3m14 7v-4q0-2-1-3 6-1 6-7 0-2-2-3V2l-4 1a13 13 0 0 0-6 0L5 2v3Q3 6 3 8q0 6 6 7-1 1-1 3"/>'
};
const icon = name => `<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[name]||''}</svg></i>`;
document.querySelectorAll('i[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
const esc = (s='') => String(s??'').replace(/[<>&'"]/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&#39;','"':'&quot;'}[x]));
const safe = s=>/^https?:\/\/[^\s]+$/i.test(s||'') ? esc(s) : '';
const norm = s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[‐‑–—-]+/g,' ');
const pub = a=>(a.pubdate||'').split('（')[0];
const labels = {all:'全部文献',read:'已读',unread:'待读',saved:'我的收藏',notes:'阅读笔记',hidden:'已隐藏'};
const today=D.generated.slice(0,10);
const focus=D.focus||[], pinned=D.pinned||[], latest=D.reports[0]?.date;
const days=[...new Set([...D.reports.map(r=>r.date),...A.map(a=>a.reportDate)])].sort().reverse();
const topicJump=$('topic-jump');
const state={reading:'all',topic:'all',origin:'all',tier:'all',journal:'all',date:'all',sort:'fresh',q:'',page:1};
const PAGE_SIZE=24;
let filtered=[], toastTimer;
function toast(msg) {
  clearTimeout(toastTimer); $('toast').textContent=msg;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
}
function options(el,vals){
  el.replaceChildren(...vals.map(([key,label])=>new Option(label,key)));
}
const journalOrder=[...new Set([...D.journalOrder,...A.map(a=>a.journal)])];
const rank=new Map(journalOrder.map((j,i)=>[j,i]));
const journals=new Map(), dates=new Map();
for(const a of A) {
  journals.set(a.journal,(journals.get(a.journal)||0)+1);
  dates.set(a.reportDate,(dates.get(a.reportDate)||0)+1);
}
options($('journal'),[['all','全部期刊'],...journalOrder.map(j=>[j,`${j} (${journals.get(j)||0})`])]);
options($('date'),[['all','全部日期'],...days.map(day=>[day,`${day} (${dates.get(day)||0})`])]);
options($('mobile-state'),[...Object.entries(labels),['daily','本库日报'],['archive','原库归档']]);
const elementByTopic=new Map();
const palette=['#428372','#638baf','#8e80b4','#d59157','#438e98','#8aa463'];
function initTopics(){
  const rest=D.topics.filter(t=>!focus.includes(t)&&!pinned.includes(t));
  const navs=[['tabs',focus],['pins',pinned],['others',rest]];
  options(topicJump,[['all','全部主题'],...[...new Set([...focus,...pinned,...rest])].map(t=>[t,t])]);
  for(const [nav,topics] of navs) topics.forEach((topic,index)=>{
    const d={k:topic}, btn=document.createElement('button');
    btn.dataset.topic=topic;
    btn.title=topic;
    if(nav==='tabs'){
      btn.className=`focus-card c${index%6}`;
      btn.innerHTML=`<strong>${esc(topic)}</strong><small><b></b> 篇</small><svg class="art" aria-hidden="true" viewBox="0 0 200 87" preserveAspectRatio="xMidYMax slice"><use href="#art${index%6}"/></svg>`;
    }else{
      btn.style.setProperty('--dot',palette[index%6]);
      btn.innerHTML=`${esc(topic)}<b></b>`;
    }
    btn.onclick=()=>{
      if(state.topic===d.k)state.topic='all';else state.topic = d.k;
      changed();
    };
    $(nav).appendChild(btn);elementByTopic.set(topic,btn);
  });
  $('more-topics').hidden=!rest.length;
  $('focus').hidden=!focus.length;
}
function clearFilters(){
  Object.assign(state,{reading:'all',topic:'all',origin:'all',tier:'all',journal:'all',date:'all',q:'',page:1});
  $('q').value='';render();
}
const fmt=n=>n.toLocaleString('zh-CN');
const newest = a=>pub(a)>today ? a.reportDate:pub(a);
const byScore=(a,b)=>(b.score||0)-(a.score||0)||newest(b).localeCompare(newest(a))||rank.get(a.journal)-rank.get(b.journal);
const order={
  fresh:(a,b)=>Number(!!a.archive)-Number(!!b.archive)||b.reportDate.localeCompare(a.reportDate)||byScore(a,b),
  score:byScore,
  date:(a,b)=>newest(b).localeCompare(newest(a))||byScore(a,b),
  journal:(a,b)=>rank.get(a.journal)-rank.get(b.journal)||byScore(a,b)
};
const inReading=a=> recordMatchesReadingState(recordOf(a),state.reading);
function changed(){
  state.page=1;render();
  if(window.scrollY>100)window.scrollTo(0,0);
}
function showArticleTags(a){
  const topics=[...a.topics];
  if(state.topic!=='all' && topics.includes(state.topic))topics.unshift(...topics.splice(topics.indexOf(state.topic),1));
  const shown=topics.slice(0,2);
  return shown.map(t=>`<span title="${esc(t)}" class="tag ${focus.includes(t)?'coloured c'+focus.indexOf(t):''}">${esc(t)}</span>`).join('')+
     (topics.length>2?`<span class="hint" title="${esc(topics.slice(2).join(' / '))}">+${topics.length-2}</span>`:'');
}
function card(a){
  const r=recordOf(a);
  const blurb=a.titleZh||a.abstract?.replace(/^Abstract\s*/i,'')||'';
  const date=pub(a)>today?`刊期 ${pub(a)}`:pub(a);
  const author=(a.authors||[]).slice(0,2).join(', ')+(a.authorMore||a.authors?.length>2?' 等':'');
  return `<article class="card" data-id="${a.id}" tabindex="0" aria-label="${esc(a.title)}">
    <div class="row meta">
      <span class="journal" title="${esc(a.journal)}">${esc(a.journal)}</span>
      <time title="${esc(a.pubdate)}">${esc(date)}</time>
      <button class="mark ${r.saved?'on':''}" aria-label="${r.saved?'取消收藏':'加入收藏'}" aria-pressed="${!!r.saved}" title="${r.saved?'取消收藏':'加入收藏'}">${icon('save')}</button>
    </div>
    <h3 lang="en">${esc(a.title)}</h3>
    ${blurb?`<p class="summary ${a.titleZh?'zh':''}">${esc(blurb.slice(0,250))}</p>`:''}
    <p class="author">${esc(author||a.doi)}</p>
    <div class="tags">
      <span class="tag ${a.tier}">${esc(a.tierLabel)}</span>${showArticleTags(a)}
      ${r.read?`<span class="read-mark">${icon('check')}已读</span>`:''}
      ${r.note?.trim()?`<span class="read-mark" title="有笔记">${icon('note')}</span>`:''}
      <span class="points">${a.score??'–'} 分</span>
    </div></article>`;
}
function render(){
  const terms=norm(state.q).trim().split(/\s+/).filter(Boolean);
  const topicCounts=new Map();
  const visible=A.filter(a=>!recordOf(a).hidden);
  const relevant=state.reading==='hidden'?A.filter(a=>recordOf(a).hidden):visible;
  for(const a of relevant)for(const t of a.topics)topicCounts.set(t,(topicCounts.get(t)||0)+1);
  for(const [t,btn] of elementByTopic){
    btn.querySelector('b').textContent=fmt(topicCounts.get(t)||0);
    btn.classList.toggle('on',state.topic===t);btn.setAttribute('aria-pressed',String(state.topic===t));
  }
  for(const option of Array.from(topicJump.options).slice(1))option.textContent=option.value+` (${topicCounts.get(option.value)||0})`;
  document.querySelectorAll('#readseg button').forEach(btn=>{
    const key=btn.dataset.state;
    btn.querySelector('b').textContent=fmt(A.filter(a=>recordMatchesReadingState(recordOf(a),key)).length);
    btn.classList.toggle('on',state.reading===key);
  });
  document.querySelectorAll('#origins button').forEach(btn=>{
    btn.querySelector('b').textContent=fmt(visible.filter(a=>!!a.archive===(btn.dataset.origin==='archive')).length);
    btn.classList.toggle('on',state.origin===btn.dataset.origin);
  });
  $('mobile-state').value=state.origin!=='all'?state.origin:state.reading;
  for(const [key,el] of [['topic',topicJump],['journal',$('journal')],['date',$('date')]]){
    el.value=state[key];el.classList.toggle('active',state[key]!=='all');el.title=el.selectedOptions[0]?.textContent||'';
  }
  document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.t===state.tier));
  filtered=A.filter(a=>{
    if(!inReading(a)||state.origin==='daily'&&a.archive||state.origin==='archive'&&!a.archive)return false;
    if(state.topic!=='all'&&!a.topics.includes(state.topic))return false;
    if(state.tier!=='all'&&state.tier!==a.tier)return false;
    if(state.journal!=='all'&&state.journal!==a.journal)return false;
    if(state.date!=='all'&&state.date!==a.reportDate)return false;
    if(!terms.length)return true;
    const hay=norm([a.title,a.titleZh,a.abstract,a.abstractZh,a.doi,a.journal,a.jabbr,a.topics.join(' '),a.authors.join(' '),a.matchWhere,recordOf(a).note].join(' '));
    return terms.every(t=>hay.includes(t));
  }).sort(order[state.sort]);
  const total=filtered.length;
  $('scope').textContent=state.topic!=='all'?state.topic:
    state.reading!=='all'?labels[state.reading]:state.origin==='archive'?'原库归档':
    state.origin==='daily'?(state.date===latest?'最新日报':'本库日报'):terms.length?'搜索结果':'全部文献';
  $('clear').hidden=!terms.length&&['topic','reading','journal','date','origin','tier'].every(k=>state[k]==='all');
  $('num').textContent=fmt(total)+' 篇';
  $('count').textContent=$('scope').textContent+' '+fmt(total)+' 篇';
  $('ris-count').textContent='('+total+')';$('export-ris').disabled=!total;
  const n=Math.max(1,Math.ceil(total/PAGE_SIZE));state.page=Math.min(state.page,n);
  const start=(state.page-1)*PAGE_SIZE;
  $('wall-wrap').innerHTML=total?filtered.slice(start,start+PAGE_SIZE).map(card).join(''):
     '<div class="empty">当前条件下没有文献。<button class="btn" id="emptyclear">返回全部文献</button></div>';
  $('pager').innerHTML=total>PAGE_SIZE?`<button class="btn" data-p="-1" ${state.page===1?'disabled':''}>上一页</button>
    <span>第 ${state.page} / ${n} 页</span><button class="btn" data-p="1" ${state.page===n?'disabled':''}>下一页</button>`:'';
  updateNotesExportButton();
}
const modal=$('detail');
let lastCardId;
function openModal(a){
  const r=recordOf(a), url=safe(a.url)||(a.doi?'https://doi.org/'+esc(a.doi):'');
  lastCardId=a.id;
  const authors=a.authors.join(' · ')+(a.authorMore?' 等':'');
  const matches=String(a.matchWhere||'').split('、');
  modal.innerHTML=`<div class="dhead"><span>${esc(a.journal)}</span><button class="square closer" aria-label="关闭详情">${icon('x')}</button></div>
    <div class="modal-body">
    <div class="hint">${esc(a.pubdate)}　·　${a.archive?'原库归档':'本库日报'} ${esc(a.reportDate)}</div>
    <h2 id="article-title" class="mtitle" lang="en">${esc(a.title)}</h2>
    ${a.titleZh?`<p class="subtitle">${esc(a.titleZh)}</p>`:''}
    <p class="byline">${esc(authors)}</p>
    <div class="inline links">${url?`<a class="btn primary" href="${url}" rel="noopener noreferrer" target="_blank">查看原文 ${icon('external')}</a>`:''}
      ${a.doi?`<a href="https://doi.org/${esc(a.doi)}" target="_blank" rel="noopener noreferrer">${esc(a.doi)}</a><button class="btn" id="mcopy">复制 DOI</button>`:''}
    </div>
    <h3>${a.abstractTruncated?'摘要节选':'摘要'}</h3>
    <p class="abstract">${esc(a.abstract?.replace(/^Abstract\s*/i,'')||'数据源未提供摘要，请点击上方链接查看原文。')}</p>
    ${a.abstractZh?`<h3>中文速览</h3><p class="abstract">${esc(a.abstractZh)}</p>`:''}
    <h3>关键词相关性　<span class="tag ${a.tier}">${esc(a.tierLabel)} · ${a.score} 分</span></h3>
    <div class="inline">${a.topics.map((t,i)=>`<button class="tag" data-topic="${esc(t)}">${esc(t)}${matches[i]?' · '+esc(matches[i]):''}</button>`).join('')}</div>
    <div class="personal-actions">
      <button id="mread" class="${r.read?'on':''}">${r.read?'标为待读':'标记已读'}</button>
      <button id="msave" class="${r.saved?'on':''}">${r.saved?'取消收藏':'加入收藏'}</button>
      <button id="mris">下载 RIS</button>
      <button id="mhide">${r.hidden?'恢复显示':'从我的阅读中心移除'}</button>
    </div>
    <label id="note-label" for="mnote">阅读笔记<span id="save-msg">仅保存在此浏览器</span></label>
    <textarea id="mnote" placeholder="记录关键方法、数据来源和待验证的问题…">${esc(r.note||'')}</textarea>
    </div>`;
  modal.showModal();modal.scrollTop=0;
  if(storageError)$('save-msg').textContent='本地存储不可用，请及时导出';
  $('mnote').oninput=e=>{
    updateRecord(a,{note:e.target.value});
    $('save-msg').textContent=storageError?'本地存储不可用，请导出备份':'已自动保存在此浏览器';
  };
  for(const [id,field,off,on] of [['mread','read','标记已读','标为待读'],['msave','saved','加入收藏','取消收藏']]){
    $(id).onclick=()=>{
      const val=!recordOf(a)[field];
      updateRecord(a,{[field]:val});$(id).classList.toggle('on',val);$(id).textContent=val?on:off;
    };
  }
  $('mhide').onclick=()=>{updateRecord(a,{hidden:!recordOf(a).hidden});modal.close();};
  $('mris').onclick=()=>downloadRis(a);
  if($('mcopy'))$('mcopy').onclick=async()=>{
    const el=$('mcopy');
    try{await navigator.clipboard.writeText(a.doi);el.textContent='已复制';}
    catch(e){el.textContent='请选中左侧 DOI 复制';}
  };
  modal.querySelectorAll('[data-topic]').forEach(el=>el.onclick=()=>{modal.close();state.topic=el.dataset.topic;changed();});
}
modal.onclose=()=>{
  render();
  document.querySelector(`article[data-id="${lastCardId}"]`)?.focus({preventScroll:true});
  if(storageError)toast('当前浏览器无法保存，请及时导出记录。');
};
for(const d of [modal,$('exports')]){
  d.onclick=e=>{if(e.target===d||e.target.closest('.closer'))d.close();};
}
$('wall-wrap').onclick=e=>{
  if(e.target.id==='emptyclear')return clearFilters();
  const card=e.target.closest('article');if(!card)return;
  const a=A[+card.dataset.id];
  if(e.target.closest('.mark')){
    updateRecord(a,{saved:!recordOf(a).saved});render();
    if(storageError)toast('当前浏览器无法保存，请及时导出记录。');
  }else openModal(a);
};
$('wall-wrap').onkeydown=e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('article')){
    e.preventDefault();openModal(A[+e.target.dataset.id]);
  }
};
$('readseg').onclick=e=>{
  const el=e.target.closest('button');if(!el)return;
  if(el.dataset.state==='all')return clearFilters();
  state.reading=el.dataset.state;changed();
};
$('origins').onclick=e=>{
  const el=e.target.closest('button');if(!el)return;
  state.origin=el.dataset.origin===state.origin?'all':el.dataset.origin;
  state.date='all';changed();
};
$('mobile-state').onchange=e=>{
  const val=e.target.value;
  state.reading=labels[val]?val:'all';state.origin=labels[val]?'all':val;changed();
};
topicJump.onchange=()=>{state.topic=topicJump.value;changed();};
$('seg').onclick=e=>{const b=e.target.closest('button');if(b){state.tier=b.dataset.t;changed();}};
for(const k of ['journal','date','sort'])$(k).onchange=e=>{state[k]=e.target.value;changed();};
$('pager').onclick=e=>{
  const el=e.target.closest('[data-p]');if(!el)return;
  state.page+=Number(el.dataset.p);render();document.querySelector('.toolbar').scrollIntoView();
};
for(const id of ['grid','list'])$(id).onclick=()=>{
  $('wall-wrap').classList.toggle('compact',id==='list');
  for(const k of ['grid','list'])$(k).classList.toggle('on',k===id);
};
$('brand').onclick=e=>{e.preventDefault();clearFilters();window.scrollTo(0,0);};
$('clear').onclick=clearFilters;
$('daily').disabled=!latest;
$('daily').onclick=()=>{
  clearFilters();state.date=latest;state.origin='daily';state.sort=$('sort').value='fresh';changed();
};
let searchTimer;
$('q').oninput=()=>{
  clearTimeout(searchTimer);
  searchTimer=setTimeout(()=>{state.q=$('q').value.trim();changed();},120);
};
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!document.querySelector('dialog[open]')&&!e.target.matches('input,textarea,select')){
    e.preventDefault();$('q').focus();
  }
});
function download(text,type,suffix){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));a.download=`energy-journal-${localDateStamp()}.${suffix}`;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$('tools').onclick=()=>$('exports').showModal();
$('export-notes').onclick=downloadNotes;
$('export-ris').onclick=()=>download(filtered.map(buildRis).join(''),'application/x-research-info-systems;charset=utf-8','ris');
$('backup').onclick=()=>download(JSON.stringify({format:'energy-journal-v1',records},null,2),'application/json','json');
$('restore').onclick=()=>$('restore-file').click();
$('restore-file').onchange=async e=>{
  const input=e.target,f=input.files[0];if(!f)return;
  try{
    if(f.size>15*1024*1024)throw Error();
    const data=JSON.parse(await f.text());
    if(data.format!=='energy-journal-v1'||!data.records||Array.isArray(data.records)||typeof data.records!=='object')throw Error();
    const next=Object.assign(Object.create(null),records);
    let applied=0;
    for(const [key,r] of Object.entries(data.records)){
      if(!r||typeof r!=='object'||!Number.isFinite(r.changed)||!r.article||!Array.isArray(r.article.authors)||!Array.isArray(r.article.topics)||key!==articleKey(r.article))throw Error();
      if(next[key] && (next[key].changed||0)>=r.changed)continue;
      next[key]={read:!!r.read,saved:!!r.saved,hidden:!!r.hidden,note:String(r.note||''),changed:r.changed,article:articleSnapshot(r.article)};
      applied++;
    }
    localStorage.setItem(STORAGE_KEY,JSON.stringify(next));records=next;render();$('exports').close();toast(`已合并 ${applied} 条阅读记录`);
  }catch(error){$('exports').close();toast('未导入，请检查备份文件和浏览器存储空间。');}
  input.value='';
};
$('stamp').textContent=`${D.journalOrder.length} 本期刊  ·  ${D.generated} 更新`;
initTopics();
const start=new URLSearchParams(location.search).get('topic');
if(D.topics.includes(start))state.topic=start;
render();
if(storageError)toast('浏览器无法读取本地记录，请检查网站存储设置。');
