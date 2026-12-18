  // LOCAL_HIDDEN_HELPERS_START
  function recordMatchesReadingState(record, reading){
    record = record || {};
    if(reading==='hidden') return !!record.hidden;
    if(record.hidden) return false;
    if(reading==='unread') return !record.read;
    if(reading==='read') return !!record.read;
    if(reading==='saved') return !!record.saved;
    if(reading==='notes') return !!String(record.note||'').trim();
    return true;
  }
  function mergeArticleRecord(record, patch){
    return Object.assign({}, record || {}, patch || {});
  }
  // LOCAL_HIDDEN_HELPERS_END
  function articleSnapshot(a){
    return {
      title:a.title || '', authors:a.authors || [], journal:a.journal || '',
      pubdate:a.pubdate || '', doi:a.doi || '', url:a.url || '', topics:a.topics || []
    };
  }
  function saveRecords(){
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); }
    catch(e){ storageAlert(); }
  }
  function updateRecord(a, patch){
    var key = articleKey(a);
    records[key] = mergeArticleRecord(records[key], patch);
    records[key].article = articleSnapshot(a);
    records[key].changed = Date.now();
    saveRecords();
    updateNotesExportButton();
  }
  var migratedRecords = false;
  A.forEach(function(article){
    var record = records[articleKey(article)];
    var snapshot = articleSnapshot(article);
    if(record && JSON.stringify(record.article || {})!==JSON.stringify(snapshot)){
      record.article = snapshot;
      migratedRecords = true;
    }
  });
  if(migratedRecords) saveRecords();

  // NOTES_EXPORT_HELPERS_START
  function notesText(value){
    return String(value==null?'':value).replace(/\r\n?/g,'\n').trim();
  }
  function notesLine(label, value){
    var text = notesText(value).replace(/\n/g,' ');
    return text ? '- '+label+'：'+text+'\n' : '';
  }
  function buildNotesMarkdown(articles, records){
    var current = Object.create(null);
    (articles||[]).forEach(function(article){ current[article.doi || article.url || article.title] = article; });
    var entries = Object.keys(records||{}).map(function(key){
      var record = records[key] || {};
      var note = notesText(record.note);
      if(!note) return null;
      var article = current[key] || record.article || {title:'文献信息未收录'};
      if(!article.doi && /^10\.\d{4,9}\//.test(key)) article.doi = key;
      if(!article.url && /^https?:\/\//.test(key)) article.url = key;
      return {article:article, note:note};
    }).filter(Boolean);
    entries.sort(function(x,y){
      return notesText(y.article.pubdate).localeCompare(notesText(x.article.pubdate))
        || notesText(x.article.journal).localeCompare(notesText(y.article.journal));
    });
    var lines = ['# 文献阅读笔记\n', '导出时间：'+new Date().toISOString()+'\n', '共 '+entries.length+' 篇\n'];
    entries.forEach(function(entry, index){
      var article = entry.article;
      lines.push('\n## '+(index+1)+'. '+notesText(article.title)+'\n');
      lines.push(notesLine('作者',(article.authors||[]).join('; ')));
      lines.push(notesLine('期刊',article.journal));
      lines.push(notesLine('发表日期',article.pubdate));
      lines.push(notesLine('DOI',article.doi));
      lines.push(notesLine('原文链接',article.url));
      lines.push(notesLine('关注方向',(article.topics||[]).join(' / ')));
      lines.push('\n### 我的笔记\n');
      entry.note.split('\n').forEach(function(line){ lines.push('> '+line+'\n'); });
    });
    return lines.join('');
  }
  // NOTES_EXPORT_HELPERS_END

  function notesCount(){
    return Object.keys(records).reduce(function(total, key){
      return total + (notesText(records[key] && records[key].note) ? 1 : 0);
    }, 0);
  }
  function updateNotesExportButton(){
    var button = document.getElementById('export-notes');
    var count = document.getElementById('note-count');
    var total = notesCount();
    if(button && count){
      count.textContent = '('+total+')';
      button.disabled = total===0;
    }
  }
  function localDateStamp(){
    var date = new Date();
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  function downloadNotes(){
    var blob = new Blob([buildNotesMarkdown(A, records)], {type:'text/markdown;charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'journal-reading-notes-'+localDateStamp()+'.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); },0);
  }

  // RIS_EXPORT_HELPERS_START
  function risValue(value){
    if(value==null) return '';
    return String(value).replace(/\r\n?|\n/g,' ').trim();
  }
  function risField(tag, value){
    var text = risValue(value);
    return text ? tag+'  - '+text+'\r\n' : '';
  }
  function buildRis(article){
    var lines = ['TY  - JOUR\r\n', risField('TI',article.title)];
    (article.authors||[]).forEach(function(author){ lines.push(risField('AU',author)); });
    lines.push(risField('JF',article.journal));
    var date = risValue(article.pubdate);
    var year = date.match(/^(\d{4})(?:-|$)/);
    lines.push(risField('PY',year ? year[1] : ''));
    lines.push(risField('DO',article.doi));
    var abstract = risValue(article.abstract);
    if(!article.abstractTruncated && !abstract.endsWith(' …')){
      lines.push(risField('AB',abstract));
    }
    lines.push(risField('UR',article.url));
    lines.push('ER  - \r\n');
    return lines.join('');
  }
  function risFilename(article){
    var base = risValue(article.doi || article.title || 'citation')
      .replace(/[\\/:*?"<>|]+/g,'_')
      .replace(/\s+/g,'_')
      .replace(/[^A-Za-z0-9._-]/g,'_')
      .replace(/_+/g,'_')
      .replace(/^[_\.]+|[_\.]+$/g,'')
      .slice(0,100);
    return (base || 'citation')+'.ris';
  }
  function downloadRis(article){
    var blob = new Blob([buildRis(article)], {type:'application/x-research-info-systems;charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = risFilename(article);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); },0);
  }
  // RIS_EXPORT_HELPERS_END

