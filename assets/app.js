/* Labour Migration Academy · Course Hub · app.js
   No external libraries. All text comes from content/en.json and content/fr.json;
   structure and dates come from content/programme.json. Nothing is sent anywhere:
   language, elective choices and progress ticks are stored in this browser only. */
(function(){
'use strict';
var LANGS=['en','fr'];
var VIEWS=['home','programme','electives','labmig','cohort','my','feedback'];
var store={get:function(k,d){try{var v=localStorage.getItem('lma-'+k);return v?JSON.parse(v):d}catch(e){return d}},set:function(k,v){try{localStorage.setItem('lma-'+k,JSON.stringify(v))}catch(e){}}};
var S={lang:'en',t:null,cache:{},P:null,view:'home',filter:'all'};
var REDUCED=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var main=document.getElementById('main');

/* ---------- language ---------- */
function pickLang(){
  var q=(location.search.match(/[?&]lang=(en|fr)/)||[])[1];if(q)return q;
  var s=store.get('lang',null);if(LANGS.indexOf(s)>-1)return s;
  var n=(navigator.languages&&navigator.languages[0])||navigator.language||'en';
  return /^fr/i.test(n)?'fr':'en';
}
function load(url){return fetch(url,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(url+' '+r.status);return r.json()})}
function loadLang(l){if(S.cache[l])return Promise.resolve(S.cache[l]);return load('content/'+l+'.json').then(function(j){S.cache[l]=j;return j})}
function T(path){var o=S.t;path.split('.').forEach(function(k){o=o==null?o:o[k]});return o==null?'':o}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* French typography: narrow no-break space before ; ! ? » and after «, no-break space before : */
function typo(s){if(S.lang!=='fr')return s;return s.replace(/ ([;!?»])/g,'\u202F$1').replace(/« /g,'«\u202F').replace(/ :/g,'\u00A0:')}
/* Render text: escape, French typography, and highlight [placeholders] */
function R(s){var out=typo(esc(s));if(S.P&&S.P.settings.showPlaceholders)out=out.replace(/\[([^\]]+)\]/g,'<mark class="ph" title="'+esc(T('ui.tbc'))+'">[$1]</mark>');return out}
function RT(path){return R(T(path))}

/* ---------- dates and times (Turin) ---------- */
function lastSun(y,m){var x=new Date(Date.UTC(y,m+1,0));return x.getUTCDate()-x.getUTCDay()}
function turinOffset(d){var y=+d.slice(0,4),m=+d.slice(5,7),day=+d.slice(8,10);var a=m>3||(m===3&&day>=lastSun(y,2));var b=m<10||(m===10&&day<lastSun(y,9));return a&&b?'+02:00':'+01:00'}
function toDate(d,t){return new Date(d+'T'+t+':00'+turinOffset(d))}
function fmtTime(t){return S.lang==='fr'?t.replace(':','\u00A0h\u00A0'):t}
function fmtDate(d,opts){try{return new Intl.DateTimeFormat(T('meta.locale'),opts||{weekday:'long',day:'numeric',month:'long'}).format(new Date(d+'T12:00:00Z'))}catch(e){return d}}
var viewerTZ='';try{viewerTZ=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
function localLine(it){
  if(!it.d||!it.s||viewerTZ==='Europe/Rome')return '';
  var a=toDate(it.d,it.s),b=toDate(it.d,it.e);
  if(-a.getTimezoneOffset()===(turinOffset(it.d)==='+02:00'?120:60))return '';
  try{var f=new Intl.DateTimeFormat(T('meta.locale'),{hour:'2-digit',minute:'2-digit',hour12:false});var dd=new Intl.DateTimeFormat(T('meta.locale'),{weekday:'short',day:'numeric',month:'short'});
    var same=a.toLocaleDateString('en-CA')===it.d;return T('ui.yourTime')+(S.lang==='fr'?'\u00A0: ':': ')+(same?'':dd.format(a)+', ')+f.format(a)+' \u2192 '+f.format(b)}catch(e){return ''}
}
function turinClock(){try{return new Intl.DateTimeFormat(T('meta.locale'),{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Europe/Rome'}).format(new Date())}catch(e){return ''}}

/* ---------- calendar (.ics, Europe/Rome) ---------- */
var VTZ=['BEGIN:VTIMEZONE','TZID:Europe/Rome','BEGIN:DAYLIGHT','TZOFFSETFROM:+0100','TZOFFSETTO:+0200','TZNAME:CEST','DTSTART:19700329T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','END:DAYLIGHT','BEGIN:STANDARD','TZOFFSETFROM:+0200','TZOFFSETTO:+0100','TZNAME:CET','DTSTART:19701025T030000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','END:STANDARD','END:VTIMEZONE'];
function icsEsc(s){return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
function fold(line){var out=[],cur='',n=0;for(var ch of line){var b=new TextEncoder().encode(ch).length;if(n+b>(out.length?74:75)){out.push(cur);cur='';n=0}cur+=ch;n+=b}out.push(cur);return out.join('\r\n ')}
function ics(list){
  var z=S.P.settings.zoomUrl,now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ITCILO//LMA Course Hub//'+S.lang.toUpperCase(),'CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:'+icsEsc(T('meta.title'))].concat(VTZ);
  list.forEach(function(it){var loc=it.week===4?T('footer.org'):(z?'Zoom '+z:'Zoom');var title=itemTitle(it);
    L.push('BEGIN:VEVENT','UID:lma-'+S.P.settings.edition+'-'+it.id+'@coursehub.itcilo','DTSTAMP:'+now,'DTSTART;TZID=Europe/Rome:'+it.d.replace(/-/g,'')+'T'+it.s.replace(':','')+'00','DTEND;TZID=Europe/Rome:'+it.d.replace(/-/g,'')+'T'+it.e.replace(':','')+'00','SUMMARY:'+icsEsc(title+' · LMA'),'DESCRIPTION:'+icsEsc(T('items.'+it.id+'.d').replace(/[\[\]]/g,'')+(it.week!==4&&z?'\n'+z:'')),'LOCATION:'+icsEsc(loc));
    if(it.week!==4&&z)L.push('URL:'+z);
    L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(title),'TRIGGER:-PT15M','END:VALARM','END:VEVENT')});
  L.push('END:VCALENDAR');return L.map(fold).join('\r\n')+'\r\n';
}
function download(name,text){var blob=new Blob([text],{type:'text/calendar;charset=utf-8'});var u=URL.createObjectURL(blob);var a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},400)}

/* ---------- helpers on data ---------- */
function items(){return S.P.items}
function itemTitle(it){return T('items.'+it.id+'.t').replace(/[\[\]]/g,'')}
function isLive(it){return !!it.s}
function webNo(it){return items().filter(function(x){return x.type==='webinar'}).indexOf(it)+1}
function liveDated(){return items().filter(function(it){return isLive(it)&&it.d})}

/* ---------- header, nav, footer ---------- */
function renderChrome(){
  document.documentElement.lang=S.lang;document.title=T('meta.title');
  var md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',T('meta.description'));
  var logo=document.getElementById('logo');logo.src=T('meta.logo');logo.alt=T('meta.logoAlt');
  var nav=document.getElementById('nav');
  nav.innerHTML=VIEWS.map(function(v){return '<a href="#'+v+'"'+(v===S.view?' aria-current="page"':'')+'>'+RT('ui.nav.'+v)+'</a>'}).join('');
  nav.setAttribute('aria-label',T('ui.nav.home'));
  document.querySelectorAll('#langGroup button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.lang===S.lang))});
  document.getElementById('langGroup').setAttribute('aria-label',T('ui.langLabel'));
  document.querySelector('.skip').textContent=T('ui.skip');
  var fb=S.P.settings.feedbackUrl;
  document.getElementById('foot').innerHTML='<div class="wrap cols"><div><strong>'+RT('meta.title')+'</strong><p>'+RT('footer.pilot')+' '+(fb?'<a href="'+esc(fb)+'" target="_blank" rel="noopener">'+RT('feedback.cta')+'</a>':R(T('feedback.ph')))+'</p><p class="small">'+RT('footer.privacy')+'</p></div><div><img class="foot-logo" src="assets/ITCILO_logo_white_'+(S.lang==='fr'?'FR':'EN')+'.png" alt="'+(S.lang==='fr'?'Centre international de formation de l’OIT':'International Training Centre of the ILO')+'" width="355" height="161"><p>'+RT('footer.org')+'</p><p>'+RT('footer.contact')+'</p><p><a href="?lang='+(S.lang==='en'?'fr':'en')+'#'+S.view+'" data-swap>'+RT('ui.langSwitch')+'</a></p></div></div>';
}

/* ---------- views ---------- */
function home(){
  var f=T('home.facts'),ph=T('home.phases');
  var hero=S.P.settings.heroImage;
  return '<section class="hero" aria-labelledby="h1"><div class="hero-img" role="img" aria-label="'+esc(T('home.illustration'))+'" style="background-image:url('+esc(hero)+')"></div><div class="wrap"><div class="kicker">'+RT('home.kicker')+'</div><h1 id="h1">'+RT('home.title')+' <em>'+RT('home.titleEm')+'</em></h1><p class="lead">'+RT('home.lead')+'</p><div class="btns"><a class="btn light" href="#programme">'+RT('home.cta1')+'</a><a class="btn ghost-light" href="#labmig">'+RT('home.cta2')+'</a></div></div></section>'+
  '<div class="wrap">'+boardHTML()+electivesCall(true)+(S.P.settings.showPlaceholders?'<div class="draft" role="note">'+RT('home.draft')+'</div>':'')+'</div>'+
  '<section class="section"><div class="wrap"><div class="sec-head"><div class="kicker">'+RT('home.factsTitle')+'</div></div><div class="grid g4">'+f.map(function(x){return '<div class="card fact"><strong>'+R(x.v)+'</strong>'+R(x.l)+'</div>'}).join('')+'</div></div></section>'+
  '<section class="section alt"><div class="wrap"><div class="sec-head"><div class="kicker">'+RT('ui.week')+' 1 \u2192 5</div><h2>'+RT('home.phasesTitle')+'</h2></div><div class="grid g3">'+['online1','turin','online2'].map(function(k){return '<div class="card phase-card'+(k==='turin'?' turin':'')+'"><div class="stripe"></div><span class="tag'+(k==='turin'?' turin':'')+'">'+R(ph[k].w)+'</span><h3 style="margin-top:10px">'+R(ph[k].t)+'</h3><p>'+R(ph[k].d)+'</p></div>'}).join('')+'</div></div></section>';
}
/* Departures board */
function boardRows(){
  var now=Date.now(),dated=liveDated().map(function(it){return {it:it,a:toDate(it.d,it.s).getTime(),b:toDate(it.d,it.e).getTime()}}).filter(function(x){return x.b>now}).sort(function(x,y){return x.a-y.a}).slice(0,5);
  if(dated.length)return dated.map(function(x){return {it:x.it,time:fmtTime(x.it.s),date:fmtDate(x.it.d,{day:'numeric',month:'short'}),st:x.a<=now?'live':'sched'}});
  return items().filter(isLive).slice(0,5).map(function(it){return {it:it,time:T('board.tba'),date:'',st:'tba'}});
}
function flaps(txt,max){txt=String(txt).replace(/[\[\]]/g,'').toUpperCase();if(txt.length>max)txt=txt.slice(0,max-1)+'\u2026';return '<span class="flaps" aria-label="'+esc(txt)+'">'+txt.split('').map(function(c,i){return '<span class="flap" aria-hidden="true" style="animation-delay:'+(i*28)+'ms">'+(c===' '?'&nbsp;':esc(c))+'</span>'}).join('')+'</span>'}
function boardHTML(){
  var rows=boardRows();
  return '<section class="board" aria-labelledby="bh"><div class="board-head"><div><h2 id="bh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>'+RT('board.title')+'</h2><p>'+RT('board.sub')+'</p></div><div class="clock" aria-live="off"><span class="small" style="color:#8D99AB;font-size:11px;letter-spacing:.12em;display:block">TURIN</span><span id="clock">'+turinClock()+'</span></div></div>'+
  '<table><thead><tr><th>'+RT('board.col.time')+'</th><th>'+RT('board.col.item')+'</th><th class="hide-s">'+RT('board.col.where')+'</th><th class="hide-s">'+RT('board.col.status')+'</th></tr></thead><tbody>'+
  rows.map(function(r){var it=r.it;return '<tr><td>'+flaps(r.time,7)+(r.date?'<div class="where">'+esc(r.date)+'</div>':'')+'</td><td>'+flaps(T('programme.types.'+it.type)+(it.type==='webinar'?' '+webNo(it):''),22)+'<div class="where">'+R(T('items.'+it.id+'.t'))+'</div></td><td class="hide-s where">'+(it.week===4?RT('ui.turin'):'Zoom')+'</td><td class="hide-s"><span class="status '+r.st+'">'+RT('board.status.'+r.st)+'</span></td></tr>'}).join('')+
  '</tbody></table><p class="board-note">'+(rows[0]&&rows[0].st==='tba'?RT('board.emptyNote'):'')+(REDUCED?' '+RT('board.reduced'):'')+'</p></section>';
}
function animateBoard(){if(REDUCED)return;document.querySelectorAll('.board .flap').forEach(function(f){f.classList.add('go')})}

function programme(){
  var f=S.filter,weeks=S.P.weeks;
  function show(it){if(f==='all')return true;if(f==='live')return isLive(it);if(f==='selfpaced')return !isLive(it);if(f==='turin')return it.week===4;return true}
  var html='<section class="section"><div class="wrap"><div class="print-head"><img src="assets/ITCILO_logo_blue_'+S.lang.toUpperCase()+'.png" alt="" style="height:40px"><h2>'+RT('meta.title')+'</h2></div><div class="sec-head"><div class="kicker">'+RT('programme.kicker')+'</div><h2>'+RT('programme.title')+'</h2><p class="lead">'+RT('programme.lead')+'</p></div>'+
  '<div class="filters" role="group" aria-label="'+esc(T('programme.title'))+'">'+['all','live','selfpaced','turin'].map(function(k){return '<button class="chip" data-filter="'+k+'" aria-pressed="'+(k===f)+'">'+RT('programme.filters.'+k)+'</button>'}).join('')+'</div>'+
  '<div class="btns" style="margin:0 0 10px" data-noprint>'+(liveDated().length&&S.P.settings.zoomUrl?'<button class="btn small" data-ics="all">'+RT('ui.addAll')+'</button>':'')+'<button class="btn small ghost" data-print>'+RT('ui.print')+'</button></div>';
  weeks.forEach(function(w){
    var list=items().filter(function(it){return it.week===w.n&&show(it)});if(!list.length)return;
    var turin=w.n===4;
    html+='<div class="week'+(turin?' turin':'')+'"><div class="week-label"><div class="n"><small>'+RT('ui.week')+'</small>'+w.n+'</div><span class="tag'+(turin?' turin':'')+'">'+(turin?RT('ui.turin'):RT('ui.online'))+'</span><p class="small muted">'+(w.dates?esc(w.dates):R('['+T('ui.dateTbc')+']'))+'</p></div><div class="items">';
    if(turin&&f!=='selfpaced')html+=turinGrid();
    if(!turin)list.forEach(function(it){html+=itemHTML(it)});
    html+='</div></div>';
  });
  return html+'</div></section>';
}
function itemHTML(it){
  var live=isLive(it),cls='item'+(live?'':' self')+(it.week===4?' turin':'');
  var when=live?(it.d?'<b>'+esc(fmtDate(it.d))+'</b>':RT('programme.days.'+it.day))+'<span>'+fmtTime(it.s)+' \u2192 '+fmtTime(it.e)+' · '+RT('ui.turinTime')+'</span>':'<span>'+RT('programme.selfpaced')+'</span>';
  var acts='';
  if(live&&it.week!==4){var z=S.P.settings.zoomUrl;acts='<div class="acts">'+(z?'<a class="btn small" href="'+esc(z)+'" target="_blank" rel="noopener">'+RT('ui.join')+'</a>':'')+(it.d&&z?'<button class="btn small ghost" data-ics="'+it.id+'">'+RT('ui.addCal')+'</button>':'<span class="tag">'+RT('ui.dateTbc')+'</span>')+'</div>'}
  var lt=localLine(it);
  return '<article class="'+cls+'"><div class="when">'+when+'</div><div><div class="type">'+RT('programme.types.'+it.type)+'</div><h4>'+RT('items.'+it.id+'.t')+'</h4><p>'+RT('items.'+it.id+'.d')+'</p>'+(lt?'<div class="local">'+esc(lt)+'</div>':'')+acts+'</div></article>';
}
function turinGrid(){
  var days=['mon','tue','wed','thu','fri'];
  return '<h3>'+RT('programme.turinGrid')+'</h3><div class="turin-grid">'+days.map(function(d){var list=items().filter(function(it){return it.week===4&&it.day===d});var dt=list[0]&&list[0].d;
    return '<div class="tday"><h5>'+RT('programme.days.'+d)+(dt?' · '+esc(fmtDate(dt,{day:'numeric',month:'short'})):'')+'</h5>'+list.map(function(it){return '<div class="tslot '+it.type+'"><b>'+fmtTime(it.s)+' \u2192 '+fmtTime(it.e)+' · '+RT('programme.types.'+it.type)+'</b>'+RT('items.'+it.id+'.t')+'</div>'}).join('')+'</div>'}).join('')+'</div><p class="small muted">'+RT('programme.slotNote')+'</p>';
}

/* Electives */
function elState(){var s=store.get('electives',null);if(!s||!Array.isArray(s.online))s={online:[],f2f:{}};return s}
function electives(){
  var E=S.P.electives,st=elState(),msg=S.elMsg||'';
  var nOn=st.online.length,nF=Object.keys(st.f2f).length,done=nOn===E.pick.online&&nF===E.pick.f2f;
  var count=function(n,max){return T('electives.count').replace('{n}',n).replace('{max}',max)};
  var card=function(id,kind,slot){var on=kind==='online'?st.online.indexOf(id)>-1:st.f2f[slot]===id;
    return '<div class="el'+(on?' on':'')+'"><h4>'+RT('electives.'+id+'.t')+'</h4><p>'+RT('electives.'+id+'.d')+'</p>'+(slot?'<span class="tag turin">'+RT('electives.slot')+' '+slot+' · '+RT('electives.slot'+slot)+'</span>':'')+'<button class="btn small'+(on?'':' ghost')+'" data-el="'+id+'" data-kind="'+kind+'"'+(slot?' data-slot="'+slot+'"':'')+' aria-pressed="'+on+'">'+(on?RT('electives.picked')+' \u2713':RT('electives.pick'))+'</button></div>'};
  var pathItems=st.online.map(function(id){return '<li>'+RT('electives.'+id+'.t')+' <span class="tag">'+RT('ui.online')+'</span></li>'}).concat(['A','B'].filter(function(s){return st.f2f[s]}).map(function(s){return '<li>'+RT('electives.'+st.f2f[s]+'.t')+' <span class="tag turin">'+RT('electives.slot')+' '+s+'</span></li>'}));
  return '<section class="section"><div class="wrap"><div class="sec-head"><div class="kicker">'+RT('electives.kicker')+'</div><h2>'+RT('electives.title')+'</h2><p class="lead">'+RT('electives.lead')+'</p></div>'+electivesCall(false)+
  '<h3>'+RT('electives.tracks')+'</h3><p class="muted">'+RT('electives.tracksLead')+'</p><div class="tracks">'+E.tracks.map(function(tr){return '<div class="track"><h4>'+RT('electives.'+tr.id+'.t')+'</h4><p>'+RT('electives.'+tr.id+'.d')+'</p><button class="btn small light" data-track="'+tr.id+'">'+RT('electives.useTrack')+'</button></div>'}).join('')+'</div>'+
  '<div class="el-layout"><div><div class="el-group"><h3>'+RT('electives.online')+' <span class="tag">'+count(nOn,E.pick.online)+'</span></h3><div class="el-list">'+E.online.map(function(id){return card(id,'online')}).join('')+'</div></div>'+
  '<div class="el-group"><h3>'+RT('electives.f2f')+' <span class="tag turin">'+count(nF,E.pick.f2f)+'</span></h3><div class="el-list">'+E.f2f.map(function(x){return card(x.id,'f2f',x.slot)}).join('')+'</div></div></div>'+
  '<aside class="card path" aria-live="polite"><h3>'+RT('electives.myPath')+'</h3><div class="meter"><i style="width:'+((nOn+nF)/(E.pick.online+E.pick.f2f)*100)+'%"></i></div><p class="small muted">'+RT('electives.rules')+'</p>'+(pathItems.length?'<ul>'+pathItems.join('')+'</ul>':'<p>'+RT('electives.pathEmpty')+'</p>')+'<p class="msg">'+(msg?R(msg):done?RT('electives.complete'):'')+'</p>'+
  (nF&&S.P.items.some(function(it){return it.type==='f2f'&&it.d})?'<button class="btn small" data-ics="mypath">'+RT('electives.exportCal')+'</button>':'')+'</aside></div></div></section>';
}
function toggleElective(id,kind,slot){
  var st=elState(),E=S.P.electives;S.elMsg='';
  if(kind==='online'){var i=st.online.indexOf(id);if(i>-1)st.online.splice(i,1);else if(st.online.length>=E.pick.online)S.elMsg=T('electives.full');else st.online.push(id)}
  else{if(st.f2f[slot]===id)delete st.f2f[slot];else if(st.f2f[slot])S.elMsg=T('electives.slotTaken');else st.f2f[slot]=id}
  store.set('electives',st);
}
function useTrack(tid){var tr=S.P.electives.tracks.filter(function(x){return x.id===tid})[0];var st=elState();st.online=tr.online.slice(0,S.P.electives.pick.online);store.set('electives',st);S.elMsg=''}


/* Elective registration on the eCampus: "final call" panel with a departures board countdown.
   settings.electivesUrl: eCampus page where participants register their electives.
   settings.electivesDeadline: Turin clock time "YYYY-MM-DDTHH:MM" (end of Week 2). */
function elDeadline(){var d=S.P.settings.electivesDeadline||'';if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(d))return null;return new Date(d+':00'+turinOffset(d.slice(0,10)))}
function callState(){var dl=elDeadline();if(!dl)return {st:'tbc'};var ms=dl.getTime()-Date.now();if(ms<=0)return {st:'closed'};var s=Math.floor(ms/1000);return {st:ms<72*3600*1000?'final':'open',d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60}}
function pad2(n){return (n<10?'0':'')+n}
function cdHTML(c){var C=function(k){return esc(T('electives.call.'+k))};
  var v=c.st==='tbc'?['--','--','--','--']:c.st==='closed'?['00','00','00','00']:[c.d>99?String(c.d):pad2(c.d),pad2(c.h),pad2(c.m),pad2(c.s)];
  var u=function(val,l){return '<div class="cd-u"><span class="flaps">'+val.split('').map(function(x){return '<span class="flap">'+x+'</span>'}).join('')+'</span><small>'+l+'</small></div>'};
  return u(v[0],C('days'))+'<span class="cd-sep" aria-hidden="true">:</span>'+u(v[1],C('hours'))+'<span class="cd-sep" aria-hidden="true">:</span>'+u(v[2],C('min'))+'<span class="cd-sep cd-s" aria-hidden="true">:</span><span class="cd-s">'+u(v[3],C('sec'))+'</span>'}
function cdLabel(c){var C=function(k){return T('electives.call.'+k)};if(c.st==='tbc')return C('tbc').replace(/[\[\]]/g,'');if(c.st==='closed')return C('closed');return c.d+' '+C('days')+', '+c.h+' '+C('hours')+', '+c.m+' '+C('min')}
function electivesCall(compact){
  var C=function(k){return RT('electives.call.'+k)},url=S.P.settings.electivesUrl,dl=elDeadline(),c=callState(),loc=S.lang==='fr'?'fr-FR':'en-GB';
  var when='';
  if(dl){try{var dOpt={weekday:'long',day:'numeric',month:'long',year:'numeric'},tOpt={hour:'2-digit',minute:'2-digit'};
    var turin=new Intl.DateTimeFormat(loc,Object.assign({timeZone:'Europe/Rome'},dOpt)).format(dl)+', '+new Intl.DateTimeFormat(loc,Object.assign({timeZone:'Europe/Rome'},tOpt)).format(dl);
    var mine=new Intl.DateTimeFormat(loc,dOpt).format(dl)+', '+new Intl.DateTimeFormat(loc,tOpt).format(dl);
    when=(c.st==='closed'?(S.lang==='fr'?C('closedOn')+' ':C('closedOn')+': '):C('closes')+(S.lang==='fr'?'\u00A0: ':': '))+'<strong>'+esc(turin)+'</strong> ('+C('tz')+')'+(mine!==turin?'<br><span class="call-local">'+C('yourTime')+(S.lang==='fr'?'\u00A0: ':': ')+esc(mine)+'</span>':'')}catch(e){}}
  else when=C('tbc');
  var btn=url?'<a class="btn light" href="'+esc(url)+'" target="_blank" rel="noopener">'+(c.st==='closed'?C('ctaClosed'):C('cta'))+' \u2197</a>':'<span class="btn light disabled" aria-disabled="true">'+C('cta')+' \u2197</span> '+R(T('electives.call.ctaPh'));
  return '<section class="call '+c.st+(compact?' compact':'')+'" data-call aria-labelledby="call-h'+(compact?'c':'')+'">'+
    '<div class="call-txt"><div class="call-top"><span class="kicker">'+C('kicker')+'</span><span class="call-st" data-call-st>'+C(c.st==='tbc'?'soon':c.st)+'</span></div>'+
    '<h3 id="call-h'+(compact?'c':'')+'">'+C('title')+'</h3><p>'+(c.st==='closed'?C('closedLead'):compact?C('leadCompact'):C('lead'))+'</p><p class="call-when">'+when+'</p>'+
    '<div class="call-btns">'+btn+(compact?' <a class="btn ghost light-ghost" href="#electives">'+C('plan')+'</a>':'')+'</div></div>'+
    '<div class="cd" data-cd role="timer" aria-live="off" aria-label="'+esc(cdLabel(c))+'">'+cdHTML(c)+'</div></section>';
}
function tickCall(){var els=document.querySelectorAll('[data-call]');if(!els.length)return;var c=callState();
  els.forEach(function(el){var cd=el.querySelector('[data-cd]');if(!cd)return;cd.innerHTML=cdHTML(c);cd.setAttribute('aria-label',cdLabel(c));
    if(!el.classList.contains(c.st)){render()}})}
setInterval(tickCall,1000);

/* LABMIG */
function labmig(){
  var L=function(p){return T('labmig.'+p)};
  var initials=S.lang==='fr'?['GR','DK','OE','SY','AL','SC','CES']:['GR','DK','EO','TU','LA','CS','ESC'];
  return '<section class="section"><div class="wrap"><div class="sec-head"><div class="kicker">'+RT('labmig.kicker')+'</div><h2>'+RT('labmig.title')+'</h2><div class="motto" aria-hidden="true">'+L('motto').map(function(m){return '<span>'+R(m)+'</span>'}).join('')+'</div><p class="lead">'+RT('labmig.lead')+'</p></div>'+
  '<div class="grid g2"><div class="card"><h3>'+RT('labmig.countryTitle')+'</h3><p>'+RT('labmig.country')+'</p></div><div class="card"><h3>'+RT('labmig.contextTitle')+'</h3>'+L('context').map(function(c){return '<p><strong>'+R(c.t)+'.</strong> '+R(c.d)+'</p>'}).join('')+'</div></div></div></section>'+
  '<section class="section alt"><div class="wrap"><h3 style="font-size:30px;text-transform:uppercase">'+RT('labmig.seatsTitle')+'</h3><div class="seats" style="margin-top:14px">'+L('seats').map(function(s,i){return '<div class="seat'+(i===6?' esc':'')+'"><span class="ic" aria-hidden="true">'+initials[i]+'</span><div><h4>'+R(s.t)+'</h4><p>'+R(s.d)+'</p></div></div>'}).join('')+'</div>'+
  '<h3 style="font-size:30px;text-transform:uppercase;margin-top:34px">'+RT('labmig.weekTitle')+'</h3><div class="timeline">'+L('week').map(function(w){return '<div class="tl"><b>'+R(w.d)+'</b><h4>'+R(w.t)+'</h4><p class="small">'+R(w.x)+'</p></div>'}).join('')+'</div><p class="small muted" style="margin-top:12px">'+RT('labmig.briefsNote')+'</p></div></section>'+
  '<section class="section"><div class="wrap"><div class="sim-cta"><div class="stripe-v" aria-hidden="true"></div><div><div class="kicker" style="color:var(--sand)">LABMIG Prep</div><h3>'+RT('labmig.simTitle')+'</h3><p>'+RT('labmig.simLead')+'</p><p class="small">'+RT('labmig.simNote')+'</p><p class="small" role="note"><em>'+RT('labmig.simDisclaim')+'</em></p></div><div><a class="btn light" href="simulation.html?lang='+S.lang+'">'+RT('labmig.simCta')+' \u2192</a></div></div></div></section>';
}

/* Cohort */
var REG_COL={'Africa':'#C98A55','Americas':'#D9B98B','Arab States':'#E6E0D0','Asia and the Pacific':'#9DB7C4','Europe and Central Asia':'#B9C9A7'};
function countryName(a2){try{return new Intl.DisplayNames([S.lang],{type:'region'}).of(a2)}catch(e){return a2}}
function cohort(){
  var C=S.P.cohort,cs=C.countries,codes=Object.keys(cs);
  var total=codes.reduce(function(a,k){return a+cs[k].n},0)+(C.intlOrgs||0);
  var head='<section class="section"><div class="wrap"><div class="sec-head"><div class="kicker">'+RT('cohort.kicker')+'</div><h2>'+RT('cohort.title')+'</h2><p class="lead">'+RT('cohort.lead')+'</p></div>';
  if(!codes.length)return head+'<div class="map" id="map"></div><p style="margin-top:12px">'+RT('cohort.empty')+' '+R(T('cohort.emptyPh'))+'</p><p class="small muted">'+RT('cohort.privacy')+'</p></div></section>';
  var regions={};codes.forEach(function(k){var r=cs[k].r;regions[r]=(regions[r]||0)+cs[k].n});
  var g=C.gender||{},w=g.Women||0,m=g.Men||0,pct=(w+m)?Math.round(w/(w+m)*100):0;
  var bars=function(obj,label,col){var e=Object.keys(obj).map(function(k){return [k,obj[k]]}).sort(function(a,b){return b[1]-a[1]});var max=Math.max.apply(null,e.map(function(x){return x[1]}).concat([1]));return '<div class="bars">'+e.map(function(x){return '<div class="bar"><span>'+esc(label(x[0]))+'</span><span class="t"><i style="width:'+(x[1]/max*100)+'%;background:'+(col?col(x[0]):'var(--slate)')+'"></i></span><span class="v">'+x[1]+'</span></div>'}).join('')+'</div>'};
  var byC={};codes.forEach(function(k){byC[k]=cs[k].n});
  return head+'<div class="kpis"><div class="kpi"><strong>'+total+'</strong>'+RT('cohort.kpi.participants')+'</div><div class="kpi"><strong>'+codes.length+'</strong>'+RT('cohort.kpi.countries')+'</div><div class="kpi"><strong>'+Object.keys(regions).length+'</strong>'+RT('cohort.kpi.regions')+'</div><div class="kpi"><strong>'+pct+'%</strong>'+RT('cohort.kpi.women')+'</div></div>'+
  '<div class="map" id="map"></div><div class="grid g3" style="margin-top:18px"><div class="card"><h3>'+RT('cohort.byCountry')+'</h3>'+bars(byC,countryName)+'</div><div class="card"><h3>'+RT('cohort.byRegion')+'</h3>'+bars(regions,function(r){return T('cohort.regions.'+r)||r},function(r){return REG_COL[r]||'var(--slate)'})+'</div><div class="card"><h3>'+RT('cohort.byType')+'</h3>'+bars(C.types||{},function(k){return T('cohort.types.'+k)||k})+'<h3 style="margin-top:16px">'+RT('cohort.gender')+'</h3><p>'+RT('cohort.women')+' <b>'+w+'</b> · '+RT('cohort.men')+' <b>'+m+'</b></p></div></div><p class="small muted" style="margin-top:12px">'+RT('cohort.privacy')+'</p></div></section>';
}
var MAP=null;
function drawMap(){
  var host=document.getElementById('map');if(!host)return;
  var go=function(M){var cs=S.P.cohort.countries,codes=Object.keys(cs),tu=M.turin;
    var svg='<svg viewBox="0 0 '+M.w+' '+M.h+'" role="img" aria-label="'+esc(T('cohort.title')+': '+codes.map(function(k){return countryName(k)+' '+cs[k].n}).join(', '))+'">'+M.paths.map(function(p){return '<path class="land'+(cs[p[0]]?' on':'')+'" d="'+p[1]+'"></path>'}).join('');
    codes.forEach(function(k,i){var p=M.pts[k];if(!p)return;var mx=(p[0]+tu[0])/2,my=Math.min(p[1],tu[1])-Math.max(40,Math.abs(p[0]-tu[0])*.28);var len=Math.round(Math.hypot(p[0]-tu[0],p[1]-tu[1])*1.4);
      svg+='<path class="arc'+(REDUCED?'':' go')+'" style="--len:'+len+';animation-delay:'+(i*90)+'ms" d="M'+p[0]+' '+p[1]+' Q'+mx+' '+my+' '+tu[0]+' '+tu[1]+'"></path><circle class="dot" cx="'+p[0]+'" cy="'+p[1]+'" r="'+(3+Math.sqrt(cs[k].n)*1.6).toFixed(1)+'"><title>'+esc(countryName(k))+': '+cs[k].n+'</title></circle>'});
    svg+='<circle class="turin-ring" cx="'+tu[0]+'" cy="'+tu[1]+'" r="6"></circle><circle class="turin" cx="'+tu[0]+'" cy="'+tu[1]+'" r="6"></circle><text class="lbl" x="'+(tu[0]+10)+'" y="'+(tu[1]-8)+'">Turin</text></svg>';
    host.innerHTML=svg+(codes.length?'':'<div class="map-empty">'+RT('cohort.empty')+'</div>')};
  if(MAP)return go(MAP);load('assets/map.json').then(function(M){MAP=M;go(M)}).catch(function(){host.innerHTML=''});
}

/* My Academy */
function ticks(){var t=store.get('ticks',null);var A=S.P.assessment;if(!t){t={}}A.forEach(function(a){if(!Array.isArray(t[a.id])||t[a.id].length!==a.n)t[a.id]=new Array(a.n).fill(false)});return t}
function my(){
  var A=S.P.assessment,t=ticks(),earned=0,total=0;A.forEach(function(a){total+=a.n*a.pts;t[a.id].forEach(function(v){if(v)earned+=a.pts})});
  var C=2*Math.PI*110,off=C*(1-earned/total);
  return '<section class="section"><div class="wrap"><div class="sec-head"><div class="kicker">'+RT('my.kicker')+'</div><h2>'+RT('my.title')+'</h2><p class="lead">'+RT('my.lead')+'</p></div><div class="my"><div class="card"><div class="ring"><svg viewBox="0 0 260 260" width="100%" height="100%" aria-hidden="true"><circle class="bg" cx="130" cy="130" r="110"></circle><circle class="fg" cx="130" cy="130" r="110" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'"></circle></svg><div class="val" aria-live="polite"><div><strong>'+earned+'</strong>'+RT('ui.of')+' '+total+' '+RT('ui.points')+'</div></div></div><p class="small muted" style="text-align:center">'+RT('my.earned')+'</p><p class="small">'+RT('my.note')+'</p><button class="btn small ghost" data-reset>'+RT('my.reset')+'</button></div>'+
  '<div><div class="checks">'+A.map(function(a){return '<div class="check"><span class="lab">'+RT('my.items.'+a.id)+'</span>'+t[a.id].map(function(v,i){return '<button class="tick" data-tick="'+a.id+'" data-i="'+i+'" aria-pressed="'+v+'" aria-label="'+esc(T('my.items.'+a.id)+' '+(i+1))+'">'+(v?'\u2713':'')+'</button>'}).join('')+'<span class="pts">'+a.pts+' '+RT('ui.points')+'</span></div>'}).join('')+'</div>'+
  '<h3 style="margin-top:24px">'+RT('my.assessmentTitle')+'</h3><table class="tbl"><thead><tr><th>'+RT('my.col.activity')+'</th><th>'+RT('my.col.pts')+'</th><th>'+RT('my.col.n')+'</th><th>'+RT('my.col.total')+'</th></tr></thead><tbody>'+A.map(function(a){return '<tr><td>'+RT('my.items.'+a.id)+'</td><td class="n">'+a.pts+'</td><td class="n">'+a.n+'</td><td class="n">'+a.pts*a.n+'</td></tr>'}).join('')+'<tr><td><b>'+RT('my.col.total')+'</b></td><td></td><td></td><td class="n">'+total+'</td></tr></tbody></table></div></div></div></section>';
}
function feedback(){var u=S.P.settings.feedbackUrl;return '<section class="section"><div class="wrap"><div class="card" style="max-width:760px"><div class="kicker">'+RT('feedback.kicker')+'</div><h2>'+RT('feedback.title')+'</h2><p class="lead">'+RT('feedback.lead')+'</p><p>'+(u?'<a class="btn" href="'+esc(u)+'" target="_blank" rel="noopener">'+RT('feedback.cta')+' \u2197</a>':R(T('feedback.ph')))+'</p></div></div></section>'}

var VIEW={home:home,programme:programme,electives:electives,labmig:labmig,cohort:cohort,my:my,feedback:feedback};
function render(focus){
  renderChrome();main.innerHTML=VIEW[S.view]();
  if(S.view==='home')animateBoard();if(S.view==='cohort')drawMap();
  if(focus){main.focus({preventScroll:true});window.scrollTo(0,0)}
}
function route(){var v=(location.hash||'#home').slice(1);if(VIEWS.indexOf(v)<0)v='home';var changed=v!==S.view;S.view=v;render(changed);var nav=document.getElementById('nav');nav.classList.remove('open');document.getElementById('menuBtn').setAttribute('aria-expanded','false')}
function setLang(l){if(LANGS.indexOf(l)<0||l===S.lang)return;loadLang(l).then(function(t){S.lang=l;S.t=t;store.set('lang',l);try{var u=new URL(location.href);u.searchParams.set('lang',l);history.replaceState(null,'',u.toString())}catch(e){}render(false)})}

/* ---------- events ---------- */
document.getElementById('langGroup').addEventListener('click',function(e){var b=e.target.closest('[data-lang]');if(b)setLang(b.dataset.lang)});
document.getElementById('menuBtn').addEventListener('click',function(){var n=document.getElementById('nav');var o=n.classList.toggle('open');this.setAttribute('aria-expanded',String(o))});
document.getElementById('foot').addEventListener('click',function(e){var a=e.target.closest('[data-swap]');if(a){e.preventDefault();setLang(S.lang==='en'?'fr':'en')}});
main.addEventListener('click',function(e){
  var t=e.target.closest('[data-filter],[data-ics],[data-el],[data-track],[data-tick],[data-reset],[data-print]');if(!t)return;
  if(t.dataset.filter){S.filter=t.dataset.filter;render(false);return}
  if(t.dataset.ics){var list;if(t.dataset.ics==='all')list=liveDated().filter(function(it){return it.week!==4});else if(t.dataset.ics==='mypath'){var st=elState();list=items().filter(function(it){return it.type==='f2f'&&it.d&&st.f2f[it.slot]})}else list=items().filter(function(it){return it.id===t.dataset.ics&&it.d});if(list.length)download('lma-'+S.lang+'-'+t.dataset.ics+'.ics',ics(list));return}
  if(t.dataset.el){toggleElective(t.dataset.el,t.dataset.kind,t.dataset.slot);render(false);var b=main.querySelector('[data-el="'+t.dataset.el+'"]');if(b)b.focus();return}
  if(t.dataset.track){useTrack(t.dataset.track);render(false);return}
  if(t.dataset.tick){var tk=ticks();tk[t.dataset.tick][+t.dataset.i]=!tk[t.dataset.tick][+t.dataset.i];store.set('ticks',tk);render(false);var bb=main.querySelector('[data-tick="'+t.dataset.tick+'"][data-i="'+t.dataset.i+'"]');if(bb)bb.focus();return}
  if(t.hasAttribute('data-reset')){if(window.confirm(T('my.resetConfirm'))){store.set('ticks',null);render(false)}return}
  if(t.hasAttribute('data-print')){S.filter='all';render(false);setTimeout(function(){window.print()},60)}
});
window.addEventListener('hashchange',route);
setInterval(function(){var c=document.getElementById('clock');if(c)c.textContent=turinClock()},30000);

/* ---------- boot ---------- */
var lang=pickLang();
Promise.all([load('content/programme.json'),loadLang(lang)]).then(function(r){S.P=r[0];S.lang=lang;S.t=r[1];store.set('lang',lang);S.view=(location.hash||'#home').slice(1);if(VIEWS.indexOf(S.view)<0)S.view='home';render(false);
  /* warm the other language for an instant switch */
  loadLang(lang==='en'?'fr':'en').catch(function(){});
}).catch(function(err){main.innerHTML='<div class="wrap section"><p>The Course Hub could not load its content. Please reload. / Impossible de charger le contenu. Veuillez recharger la page.</p></div>';if(window.console)console.error(err)});
if('serviceWorker' in navigator&&location.protocol==='https:'){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
})();
