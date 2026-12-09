/* LABMIG Prep · bilingual three decision simulation with three seats.
   Content: content/labmig-prep.json (every text in English and French). Nothing leaves the browser. */
(function(){
'use strict';
var UI={
 en:{disclaim:'This is a learning tool set in a fictional scenario. Its ratings reflect the course team’s reading of ILO standards and guidance; they are not official ILO positions.',back:'Back to the Course Hub',restart:'Restart',start:'Choose your seat',decision:'Decision',of:'of',yourSeat:'Your seat',stake:'What is at stake for you',question:'Your decision',unavailable:'Unavailable on your path',happens:'What happens',instrument:'The instrument',practice:'In practice',group:'For the group work.',next:'Next decision',verdictBtn:'Hear the Council',council:'Opinion of the Economic and Social Council',your:'Your constituency',where:'Where the policy ended',path:'Your path',carried:'What carried forward',takeaways:'Your takeaways for LABMIG',copy:'Copy my takeaways',copied:'Copied to the clipboard',copyFail:'Copy not available: select the takeaways above',another:'Play from another seat',debrief:'Debrief questions',debriefTitle:'Questions to bring to Turin',noRight:'No seat wins everything. The policy that satisfies the Council can cost you your own side, and the reverse: that is what LABMIG is about.',footer:'Fictional and unscored. Nothing you choose is recorded or sent anywhere.',version:'Version',pending:'Content pending technical validation.',how:'How it works',copyHead:'LABMIG Prep: my takeaways',seatLabel:'Seat',outcome:'Outcome'},
 fr:{disclaim:'Cet outil d’apprentissage repose sur un scénario fictif. Ses appréciations reflètent la lecture que fait l’équipe du cours des normes et des orientations de l’OIT ; elles ne constituent pas des positions officielles de l’OIT.',back:'Retour à l’espace du cours',restart:'Recommencer',start:'Choisissez votre siège',decision:'Décision',of:'sur',yourSeat:'Votre siège',stake:'Ce qui est en jeu pour vous',question:'Votre décision',unavailable:'Indisponible sur votre parcours',happens:'Ce qui se passe',instrument:'L’instrument',practice:'Dans la pratique',group:'Pour le travail de groupe.',next:'Décision suivante',verdictBtn:'Entendre le Conseil',council:'Avis du Conseil économique et social',your:'Vos mandants',where:'Où en est la politique',path:'Votre parcours',carried:'Ce qui en découle',takeaways:'Vos enseignements pour LABMIG',copy:'Copier mes enseignements',copied:'Copié dans le presse-papiers',copyFail:'Copie indisponible : sélectionnez les enseignements ci-dessus',another:'Jouer depuis un autre siège',debrief:'Questions de débriefing',debriefTitle:'Questions à apporter à Turin',noRight:'Aucun siège ne gagne sur tous les tableaux. La politique qui convainc le Conseil peut vous coûter le soutien de votre propre camp, et inversement : c’est tout l’enjeu de LABMIG.',footer:'Fictive et sans notation. Aucun de vos choix n’est enregistré ni transmis.',version:'Version',pending:'Contenu en attente de validation technique.',how:'Comment ça marche',copyHead:'LABMIG Prép : mes enseignements',seatLabel:'Siège',outcome:'Résultat'}
};
var app=document.getElementById('app'),meters=document.getElementById('meters'),mrow=document.getElementById('mrow');
var S,lang,state,KEY='lma-labmig-prep-v1';
function store(k,v){try{if(v===undefined){var x=localStorage.getItem(k);return x?JSON.parse(x):null}localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function pickLang(){var q=(location.search.match(/[?&]lang=(en|fr)/)||[])[1];if(q)return q;var s=store('lma-lang');if(s==='en'||s==='fr')return s;return /^fr/i.test(navigator.language||'')?'fr':'en'}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function typo(s){return lang!=='fr'?s:s.replace(/ ([;!?»])/g,' $1').replace(/« /g,'« ').replace(/ :/g,' :')}
function L(o){return o==null?'':(typeof o==='string'?o:(o[lang]!=null?o[lang]:o.en))}
function R(o){return typo(esc(L(o)))}
function U(k){return typo(esc(UI[lang][k]))}
function applyDelta(cur,raw,scale){var v=(raw||0)*scale;v=v>0?v*(1-cur/118):v*(0.55+cur/230);return Math.round(v)}
function clamp(n){return Math.max(0,Math.min(100,n))}
function isLocked(o){return (o.requires||[]).some(function(f){return !state.flags[f]})}
function fresh(){var m={};S.indicators.forEach(function(i){m[i.id]=i.start});return {seat:null,m:m,flags:{},log:[],step:-1,phase:'intro',pending:null,fx:null}}
function save(){store(KEY,state)}
function seat(){return S.seats.filter(function(x){return x.id===state.seat})[0]}
function scene(){return S.scenes[S.order[state.step]]}
function ending(){var m=state.m,avg=(m.rights+m.market+m.cohesion)/3;for(var i=0;i<S.endings.length;i++){var r=S.endings[i].rule,ok=Object.keys(r).every(function(k){var v=k==='avg'?avg:m[k];return v>=r[k][0]&&v<=r[k][1]});if(ok)return S.endings[i]}return S.endings[S.endings.length-1]}
function verdict(){var list=S.verdicts[state.seat];for(var i=0;i<list.length;i++)if(state.m.mandate>=list[i].min)return list[i];return list[list.length-1]}

function chrome(){
  document.documentElement.lang=lang;document.title=L(S.meta.title)+' · '+L(S.meta.course);
  document.getElementById('ttl').textContent=L(S.meta.title);
  var b=document.getElementById('back');b.textContent='← '+UI[lang].back;b.href='index.html?lang='+lang+'#labmig';
  document.getElementById('restart').textContent=UI[lang].restart;
  document.querySelectorAll('#langGroup button').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.lang===lang))});
}
function buildMeters(){mrow.innerHTML=S.indicators.map(function(i){return '<div class="m'+(i.id==='mandate'?' mine':'')+'" title="'+esc(L(i.desc))+'"><div class="lab"><span>'+R(i.label)+'</span><b id="v_'+i.id+'"></b></div><div class="tr" role="progressbar" aria-label="'+esc(L(i.label))+'" aria-valuemin="0" aria-valuemax="100" id="t_'+i.id+'"><i id="f_'+i.id+'"></i></div><span class="dl" id="d_'+i.id+'"></span></div>'}).join('')}
function paint(){
  S.indicators.forEach(function(i){var v=Math.round(state.m[i.id]);document.getElementById('f_'+i.id).style.width=v+'%';document.getElementById('v_'+i.id).textContent=v;document.getElementById('t_'+i.id).setAttribute('aria-valuenow',v);
    var d=document.getElementById('d_'+i.id),fx=state.fx&&state.fx[i.id];d.textContent=fx?(fx>0?'+':'')+fx:'';d.className='dl'+(fx?(fx>0?' up':' down'):'')});
  document.getElementById('progText').textContent=state.phase==='end'||state.phase==='debrief'?UI[lang].outcome:(UI[lang].decision+' '+(state.step+1)+' '+UI[lang].of+' '+S.order.length);
  document.getElementById('seatText').textContent=state.seat?UI[lang].seatLabel+' : '.replace(' :',lang==='fr'?' :':':')+L(seat().name):'';
}
function show(html,top){app.innerHTML=html;if(top!==false){try{window.scrollTo(0,0)}catch(e){}}}
function render(top){chrome();buildMeters();meters.hidden=!(state.seat&&state.phase!=='intro');if(!meters.hidden)paint();save();
  ({intro:intro,scene:function(){sceneView(false)},answered:function(){sceneView(true)},end:end,debrief:debrief})[state.phase](top);}
function intro(){
  show('<div class="card"><div class="kicker">'+R(S.meta.course)+' · '+R(S.meta.duration)+'</div><h1>'+R(S.meta.title)+'</h1><p class="lead">'+R(S.meta.subtitle)+'</p><p>'+R(S.intro.lead)+'</p><h3>'+U('how')+'</h3><ul class="dash">'+S.intro.how.map(function(h){return '<li>'+R(h)+'</li>'}).join('')+'</ul></div>'+
  '<div class="disclaim" role="note">'+U('disclaim')+'</div>'+'<div class="card"><h2>'+U('start')+'</h2><p>'+R(S.intro.choose)+'</p><div class="seat-pick">'+S.seats.map(function(s){return '<button type="button" class="seat-btn" data-seat="'+s.id+'"><span class="ic" aria-hidden="true">'+R(s.icon)+'</span><strong>'+R(s.name)+'</strong><span class="d">'+R(s.brief)+'</span></button>'}).join('')+'</div></div><p class="small muted">'+U('footer')+' '+U('version')+' '+esc(S.meta.version)+' · '+U('pending')+'</p>');
}
function sceneView(answered){
  var sc=scene(),ch=answered?state.pending:null;
  var vs=(sc.variants||[]).filter(function(v){return state.flags[v.flag]});
  var h='<div class="card"><div class="kicker">'+U('decision')+' '+sc.number+' '+U('of')+' '+S.order.length+'</div><h2>'+R(sc.title)+'</h2><div class="situation"><p style="margin:0">'+R(sc.text)+'</p></div>'+vs.map(function(v){return '<div class="variant">'+R(v.text)+'</div>'}).join('')+'<div class="stake"><b>'+U('stake')+' · '+R(seat().name)+'</b>'+R(sc.stake[state.seat])+'</div>';
  h+='<h3 style="margin-top:18px">'+R(sc.question)+'</h3><div class="choices">';
  sc.options.forEach(function(o){var lk=isLocked(o),cls='choice'+(lk?' locked':'')+(answered?(o.id===ch.id?' chosen':' notchosen'):'');
    h+='<button type="button" class="'+cls+'"'+(answered||lk?' disabled':' data-opt="'+o.id+'"')+(lk?' aria-describedby="lk_'+o.id+'"':'')+'><span class="ct">'+R(o.label)+'</span><span class="cn">'+(lk?U('unavailable'):R(o.note))+'</span></button>';
    if(lk)h+='<div class="lockmsg" id="lk_'+o.id+'">'+R(o.lockedNote)+'</div>'});
  h+='</div>';
  if(answered){var o=sc.options.filter(function(x){return x.id===ch.id})[0];
    h+='<div class="fb" id="fb"><div class="fx">'+S.indicators.map(function(i){var v=ch.fx[i.id];return v?'<span class="chipfx '+(v>0?'up':'down')+'">'+R(i.label)+' '+(v>0?'+':'')+v+'</span>':''}).join('')+'</div><h4>'+U('happens')+'</h4><p>'+R(o.consequence)+'</p><h4>'+U('instrument')+'</h4><p>'+R(o.instrument)+'</p><h4>'+U('practice')+'</h4><p>'+R(o.practice)+'</p><div class="take"><strong>'+U('group')+'</strong> '+R(o.takeaway)+'</div><div class="btns"><button type="button" class="btn" data-act="next">'+(state.step<S.order.length-1?U('next'):U('verdictBtn'))+' →</button></div></div>'}
  show(h+'</div>',!answered);
  if(answered){var fb=document.getElementById('fb');if(fb&&fb.scrollIntoView){try{fb.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}}var nb=app.querySelector('[data-act=next]');if(nb)nb.focus({preventScroll:true})}
}
function pick(id){var sc=scene(),o=sc.options.filter(function(x){return x.id===id})[0];if(!o||isLocked(o))return;
  var fx={};['rights','market','cohesion'].forEach(function(k){var d=applyDelta(state.m[k],o.effects[k],S.engine.scale);var nv=clamp(state.m[k]+d);fx[k]=nv-state.m[k];state.m[k]=nv});
  var dm=applyDelta(state.m.mandate,o.mandate[state.seat],S.engine.scale);var nm=clamp(state.m.mandate+dm);fx.mandate=nm-state.m.mandate;state.m.mandate=nm;
  (o.sets||[]).forEach(function(f){state.flags[f]=true});state.pending={id:o.id,fx:fx};state.fx=fx;state.log.push({n:sc.number,id:o.id});state.phase='answered';render(false)}
function opt(id){var r=null;S.order.forEach(function(k){S.scenes[k].options.forEach(function(o){if(o.id===id)r=o})});return r}
function end(){
  var e=ending(),v=verdict(),notes=S.notes.filter(function(n){return state.flags[n.flag]});
  show('<div class="verdict"><div class="kicker">'+U('council')+'</div><h1>'+R(e.title)+'</h1><p class="lead" style="color:#E3E8EF">'+R(e.outcome)+'</p><div class="you"><b>'+U('your')+' · '+R(seat().name)+'</b><p style="margin:4px 0 0">'+R(v.t)+'</p></div></div>'+
  '<div class="card" style="margin-top:16px"><h3>'+U('where')+'</h3><div class="score">'+S.indicators.map(function(i){var x=Math.round(state.m[i.id]);return '<div class="s"><b><span>'+R(i.label)+'</span><span>'+x+'</span></b><div class="m'+(i.id==='mandate'?' mine':'')+'"><div class="tr"><i style="width:'+x+'%"></i></div></div></div>'}).join('')+'</div>'+
  '<h3 style="margin-top:18px">'+U('path')+'</h3><ol class="ppath">'+state.log.map(function(l){return '<li><b>'+R(S.scenes[S.order[l.n-1]].title)+'</b> : '.replace(' :',lang==='fr'?' :':':')+R(opt(l.id).label)+'</li>'}).join('')+'</ol>'+
  (notes.length?'<h3>'+U('carried')+'</h3><ul class="dash">'+notes.map(function(n){return '<li>'+R(n.t)+'</li>'}).join('')+'</ul>':'')+
  '<h3>'+U('takeaways')+'</h3><ul class="dash">'+state.log.map(function(l){return '<li>'+R(opt(l.id).takeaway)+'</li>'}).join('')+'</ul><p class="muted">'+U('noRight')+'</p>'+
  '<div class="btns"><button type="button" class="btn" data-act="copy">'+U('copy')+'</button><button type="button" class="btn ghost" data-act="another">'+U('another')+'</button><button type="button" class="btn ghost" data-act="debrief">'+U('debrief')+'</button></div><p class="toast" id="toast" role="status"></p></div>');
}
function debrief(){show('<div class="card"><div class="kicker">'+U('debrief')+'</div><h2>'+U('debriefTitle')+'</h2><ol>'+S.debrief.map(function(q){return '<li style="margin:8px 0">'+R(q)+'</li>'}).join('')+'</ol><div class="btns"><button type="button" class="btn" data-act="copy">'+U('copy')+'</button><button type="button" class="btn ghost" data-act="another">'+U('another')+'</button><a class="btn ghost" href="index.html?lang='+lang+'#labmig">'+U('back')+'</a></div><p class="toast" id="toast" role="status"></p></div>')}
function takeawayText(){var e=ending(),v=verdict();var t=[UI[lang].copyHead,L(S.meta.course),'',UI[lang].seatLabel+': '+L(seat().name),L(e.title)+'. '+L(v.t),''];
  S.indicators.forEach(function(i){t.push(L(i.label)+': '+Math.round(state.m[i.id]))});t.push('');state.log.forEach(function(l){t.push(l.n+'. '+L(S.scenes[S.order[l.n-1]].title)+': '+L(opt(l.id).label))});t.push('');state.log.forEach(function(l){t.push('* '+L(opt(l.id).takeaway))});return t.join('\n')}
function copy(){var t=takeawayText(),toast=document.getElementById('toast');window.__lastTakeaways=t;var ok=function(){if(toast)toast.textContent=UI[lang].copied};
  var fb=function(){try{var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var r=document.execCommand('copy');ta.remove();if(r)ok();else if(toast)toast.textContent=UI[lang].copyFail}catch(e){}};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb()}catch(e){fb()}}

app.addEventListener('click',function(e){var b=e.target.closest('[data-seat],[data-opt],[data-act]');if(!b)return;
  if(b.dataset.seat){state.seat=b.dataset.seat;state.step=0;state.phase='scene';render(true);return}
  if(b.dataset.opt){pick(b.dataset.opt);return}
  var a=b.dataset.act;
  if(a==='next'){state.fx=null;state.pending=null;if(state.step<S.order.length-1){state.step++;state.phase='scene'}else state.phase='end';render(true)}
  else if(a==='copy')copy();
  else if(a==='another'){var keep=state.seat;state=fresh();render(true)}
  else if(a==='debrief'){state.phase='debrief';render(true)}
});
document.getElementById('restart').addEventListener('click',function(){state=fresh();render(true)});
document.getElementById('langGroup').addEventListener('click',function(e){var b=e.target.closest('[data-lang]');if(!b||b.dataset.lang===lang)return;lang=b.dataset.lang;store('lma-lang',lang);try{var u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u.toString())}catch(x){}render(false)});

fetch('content/labmig-prep.json',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(j){S=j;lang=pickLang();state=store(KEY);if(!state||!state.m||!state.flags)state=fresh();if(state.phase==='answered'&&!state.pending)state.phase='scene';render(true)}).catch(function(){app.innerHTML='<p>Could not load the simulation. / Impossible de charger la simulation.</p>'});
})();
