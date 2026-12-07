/* Archive adapter: original PHP/MySQL remains preserved, but is never executed here. */
$(function () {
  'use strict';
  var key = 'coderview-archive-v1', docs = [], current = null, initialPath=location.pathname;
  var colors = ['239,117,117','236,160,93','174,139,214','111,175,219','238,210,88','123,189,142','201,152,185','172,177,180'];
  colors.forEach(function (c, i) { cv.ui.colors[i] = c; });
  function status(s) { $('#save-status').text(s); }
  function persist() {
    try { localStorage.setItem(key, JSON.stringify(docs)); status('Saved in this browser'); return true; }
    catch (e) { status('Could not save. Browser storage is full or unavailable.'); return false; }
  }
  try { var saved = JSON.parse(localStorage.getItem(key) || 'null'); if (Array.isArray(saved)) docs = saved; }
  catch (e) { status('Could not read browser storage.'); }
  if (!docs.length) docs = [{id:'demo',name:'welcome.js',text:'// A small example for trying Coderview\nfunction greet(name) {\n  return "Hello, " + name;\n}\n\ngreet("world");',notes:[]}];
  // PHP requests are unavailable in this static archive. Never send document content off-device.
  var ajax = $.ajax;
  $.ajax = function (options) {
    if (typeof options === 'object' && /^\/api\//.test(options.url || '')) {
      status('This feature needs the original server.');
      return $.Deferred().reject().promise();
    }
    return ajax.apply($, arguments);
  };
  function record(id) { return docs.find(function(d) { return String(d.id) === String(id); }); }
  function capture() {
    var tab=cv.tab(); if (!tab || !tab.document || !current) return;
    current.name = tab.$tab.find('span').first().text();
    current.notes = tab.document.notes.filter(function(n){return n.db.action!=='delete';}).map(function(n){
      return {text:n.$note.children('textarea').val(),color_id:n.db.color_id,
        from:{line:n.db.from.line,ch:n.db.from.ch},to:{line:n.db.to.line,ch:n.db.to.ch}};
    });
  }
  function addNote(db) {
    var tab=cv.tab(), n=cv.dom.createNote({text:'',color_id:db.color_id,from:db.from,to:db.to},tab.document);
    n.$note.children('textarea').val(db.text || '');
    n.$note.children('.reply').remove();
    try { n.$marker=cv.ui.addMarker(n); } catch(e) { n.$marker=$(); }
    cv.ui.addNote(n,tab);
    return n;
  }
  cv.api.loadDocument=function(id,callback){var d=record(id);if(d && callback) callback({id:d.id,name:d.name,text:d.text});};
  cv.api.loadNotes=function(){};
  cv.api.loadComments=function(){};
  var originalSwitch=cv.ui.switchTab;
  cv.ui.switchTab=function(id){
    capture(); current=record(id)||null;
    originalSwitch.call(cv.ui,id);
    var tab=cv.tab();
    if(current && !tab.archiveNotesLoaded){
      current.notes.forEach(addNote);tab.archiveNotesLoaded=true;
      tab.document.$code.attr('tabindex','0');
    }
    $('#sidebar footer button.save, #sidebar footer button.delete, #sidebar footer button.fork').prop('disabled',!current);
    cv.markup.refresh();
  };
  cv.dom.deleteNote=function($note){
    var n=cv.dom.findNotes($note)[0]; if(!n)return;
    n.db.action='delete';n.$note.remove();
    n.$marker.each(function(){$(this).replaceWith($(this).contents());});cv.markup.refresh();
  };
  $(document).off('keypress','#content .cv-code').on('keypress','#content .cv-code',function(e){
    e.preventDefault();var selection=window.getSelection();if(!selection.rangeCount)return;
    var range=selection.getRangeAt(0);if(!this.contains(range.commonAncestorContainer))return;
    var a=cv.ui.range2pos(range.startContainer,range.startOffset),b=cv.ui.range2pos(range.endContainer,range.endOffset);
    if(!a.parent || !b.parent || a.parent.tagName!=='CODE'||b.parent.tagName!=='CODE')return;
    var n=addNote({text:e.key && e.key.length===1?e.key:'',color_id:cv.ui.color_id,from:{line:a.line,ch:a.ch},to:{line:b.line,ch:b.ch}});
    selection.removeAllRanges();n.$note.children('textarea').focus();
  });
  $(document).off('submit','form#db').on('submit','form#db',function(e){e.preventDefault();capture();persist();});
  $(document).on('click','#sidebar footer button.save',function(e){e.preventDefault();capture();persist();});
  $(document).off('paste').off('submit','form#intake').off('change','form#intake input[type=file]').off('drop');
  function importText(name,text){
    capture();var d={id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:name,text:text,notes:[]};docs.push(d);
    openTab(d);persist();$('#intake')[0].reset();
  }
  function openTab(d){
    var tab=cv.dom.createTab({id:d.id,name:''});tab.$tab.find('span').text(d.name);tab.$tab.attr('title',d.name);cv.ui.addTab(tab,false,true);
  }
  function files(list){Array.from(list).forEach(function(file){file.text().then(function(text){importText(file.name,text);}).catch(function(){status('Could not read file.');});});}
  $(document).on('change','form#intake input[type=file]',function(){files(this.files);});
  $(document).on('drop',function(e){e.preventDefault();files(e.originalEvent.dataTransfer.files);});
  $(document).on('paste',function(e){if($(e.target).is(':input'))return;e.preventDefault();importText('pasted.txt',e.originalEvent.clipboardData.getData('text/plain'));});
  $(document).on('click','.intake.paste',function(){var text=prompt('Paste code to review:');if(text!==null)importText('pasted.txt',text);});
  $(document).on('submit','form#intake',function(e){e.preventDefault();status('Use upload, drag & drop, or paste in this demo.');});
  $('#intake input[type=url]').prop('disabled',true).attr('placeholder','URL import unavailable');
  $('#sidebar button.share, #sidebar button.password, #sidebar button.settings').prop('disabled',true).attr('title','Unavailable in this browser-only demo');
  $(document).on('click','#sidebar footer button.fork',function(){if(current)importText(current.name+' copy',current.text);});
  $(document).off('click','#sidebar footer button.delete').on('click','#sidebar footer button.delete',function(){
    if(!current||!confirm('Delete this document from this browser?'))return;
    var id=current.id;current=null;docs=docs.filter(function(d){return d.id!==id;});
    var tab=cv.tab(id);tab.$tab.remove();tab.$document.remove();tab.$notes.remove();delete cv.tabs[id];
    cv.ui.switchTab(docs.length?docs[0].id:'new');persist();
  });
  $('#clear-demo').on('click',function(){if(confirm('Clear all Coderview documents saved in this browser?')){try{localStorage.removeItem(key);location.href='/';}catch(e){status('Could not clear browser storage.');}}});
  $(document).off('keydown').on('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();capture();persist();}});
  docs.forEach(openTab);
  var route=initialPath.match(/^\/d(.+)/);cv.ui.switchTab(route && record(route[1])?route[1]:docs[0].id);
  // Hide unfinished prototype controls, which never provided real authentication.
  $('#settings, #share, #lock, #unlock, #delete').remove();
});
