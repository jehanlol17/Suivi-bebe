
const $=s=>document.querySelector(s),N=window.Natif,MIN=6e4,JOUR=864e5;
const NOMS={biberon:'Biberon',pipi:'Pipi',caca:'Caca',deux:'Pipi et caca',autre:'Événement',sein:'Tétée',dodo:'Dodo',medoc:'Médicament',temp:'Température',mesure:'Poids et taille'},ICO={sein:'🤱',dodo:'😴',medoc:'💊',temp:'🌡️',mesure:'⚖️',autre:'📌',biberon:'🍼',pipi:'💧',caca:'💩',deux:'💧💩'};
let E,tousRdv=false,onglet='carnet',decal=0,saisie=null,tMinuteur,dernierRendu='';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const p2=n=>String(n).padStart(2,'0');
const heure=t=>{const d=new Date(t);return p2(d.getHours())+':'+p2(d.getMinutes())};
const minuit=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const jourMoins=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-n);return d.getTime()};
const duree=ms=>{const m=Math.max(0,Math.round(ms/MIN)),h=Math.floor(m/60);return m<60?m+' min':h<48?h+' h'+(m%60?' '+p2(m%60):''):Math.floor(h/24)+' jours'};
const local=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+heure(t)};
const jourNom=(t,court)=>new Date(t).toLocaleDateString('fr-FR',court?{weekday:'short',day:'numeric'}:{weekday:'long',day:'numeric',month:'long'});
const estPipi=e=>e.t=='pipi'||e.t=='deux',estCaca=e=>e.t=='caca'||e.t=='deux',estBib=e=>e.t=='biberon';
const nomDe=e=>e.t=='autre'||e.t=='medoc'?e.nom||NOMS[e.t]:NOMS[e.t];
const virg=(n,d)=>n.toFixed(d).replace('.',','),COTES={g:'Gauche',d:'Droit',2:'Les deux seins'},estRepas=e=>e.t=='biberon'||e.t=='sein',somme=l=>l.reduce((a,b)=>a+b,0);
const kg=g=>virg(g/1000,2)+' kg',cm=m=>virg(m/10,1)+' cm';
let photoVue=0;
const pl=(n,m)=>n+' '+m+(n>1?'s':'');

function rafraichir(){
  E=JSON.parse(N.etat());E.evts.sort((a,b)=>b.at-a.at);
  $('#titre').innerHTML=E.regl.prenom?'<small>Le carnet de</small><b>'+esc(E.regl.prenom)+'</b>':'Suivi <b>bébé</b>';
  if(E.photo!=photoVue){photoVue=E.photo;$('#photo').innerHTML=E.photo?'<img alt="" src="data:image/jpeg;base64,'+N.photo()+'">':'👶'}
  if(saisie&&saisie.t=='medoc'&&$('#deja'))$('#deja').innerHTML=dejaDonne();
  const s=$('#sync');s.className='';
  if(!E.lie)s.textContent='Non partagé';
  else if(E.sync.ok&&!E.sync.attente)s.textContent='Partagé ✓';
  else if(E.sync.msg){s.className='ko';s.textContent=E.sync.msg=='Pas de connexion.'?'Hors ligne':'Partage en erreur'}
  else s.textContent='Envoi…';
  // Ne pas redessiner sous les doigts pendant une saisie dans les réglages
  const a=document.activeElement;
  if(onglet=='reglages'&&a&&$('#page').contains(a)&&/INPUT|SELECT/.test(a.tagName)&&a.type!='checkbox')return;
  dessiner();
}
function dessiner(){
  $('#actions').hidden=onglet!='carnet';
  document.querySelectorAll('nav button').forEach(b=>b.dataset.o==onglet?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const h=onglet=='carnet'?carnet():onglet=='bilan'?bilan():reglages();
  if(h!==dernierRendu){$('#page').innerHTML=h;dernierRendu=h}
}
function carnet(){
  const now=Date.now(),der=f=>E.evts.find(e=>f(e)&&e.at<=now+MIN),b=der(estRepas),p=der(estPipi),c=der(estCaca);
  const suite=(t,nom)=>{const q=E.prevus[t];return !q||!E.rappelsIci?'':`<div class="p ${q<now?'passe':''}">${nom} ${q<now?'prévu à '+heure(q)+', il y a '+duree(now-q):'vers '+heure(q)+', dans '+duree(q-now)}</div>`};
  let h=E.maj.nom?avisMaj():'';
  if(!E.notifOk&&E.rappelsIci)h+='<button class="avis" data-f="notif">Les notifications sont coupées : touche ici pour recevoir les rappels.</button>';
  const q=E.prevus.biberon,av=b&&q?Math.min(1,Math.max(.02,(now-b.at)/(q-b.at))):0;
  h+=`<section class="hero"><div>${b?`<div class="t">${estBib(b)?'Dernier biberon':'Dernière tétée'} il y a</div><div class="g">${duree(now-b.at)}</div><div>${heure(b.at)}, ${estBib(b)?b.ml+' ml'+(b.lait?', '+esc(b.lait):''):(COTES[b.cote]||'').toLowerCase()+(b.dur?', '+b.dur+' min':'')}</div>`:'<div class="t">Biberon</div><div class="g">Rien de noté</div><div>Touche « Biberon » en bas pour noter le premier.</div>'}</div><svg class="anneau" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="46"/>${av?`<circle class="av" cx="52" cy="52" r="46" stroke-dasharray="${av*289} 289"/>`:''}<text x="52" y="64" text-anchor="middle" font-size="34">${b&&!estBib(b)?'🤱':'🍼'}</text></svg>${suite('biberon','Prochain')}${suite('change','Change')}</section>`;
  const cote=(e,n,k)=>`<div class="${k}"><span>${n}</span><b>${e?heure(e.at):'–'}</b><span>${e?'il y a '+duree(now-e.at):'rien de noté'}</span></div>`;
  h+=`<div class="duo">${cote(p,'Dernier pipi','pipi')}${cote(c,'Dernier caca','caca')}</div>`;
  const dort=E.evts.find(enCours);
  if(dort)h+=`<section class="carte bandeau"><span><b>😴 Bébé dort</b><small>depuis ${duree(now-dort.at)}, endormi à ${heure(dort.at)}</small></span><button class="btn plein" data-f="reveil">Réveillé</button></section>`;
  const soins=E.evts.filter(e=>(e.t=='medoc'||e.t=='temp')&&now-e.at<JOUR&&e.at<=now+MIN).slice(0,4);
  if(soins.length)h+=`<section class="carte rdv" style="margin-top:10px"><div class="tete" style="min-height:40px"><b>Soins des dernières 24 h</b></div>${soins.map(e=>`<button class="ligne" data-e="${esc(e.id)}"><span class="i ${e.t}">${ICO[e.t]}</span><span class="q">${esc(nomDe(e))}${valeur(e)?' : '+esc(valeur(e)):''}<small class="quand">${heure(e.at)}, il y a ${duree(now-e.at)}${e.par?', par '+esc(e.par):''}</small></span></button>`).join('')}</section>`;
  h+=prochains();
  const j=jourMoins(decal),fin=jourMoins(decal-1),l=E.evts.filter(e=>e.at>=j&&e.at<fin&&!futur(e)),r=stats(l);
  h+=`<div class="jour"><button data-j="1" aria-label="Jour précédent">‹</button><b>${decal==0?"Aujourd'hui":decal==1?'Hier':jourNom(j)}</b><button data-j="-1" aria-label="Jour suivant" ${decal<=0?'disabled':''}>›</button></div>`;
  if(l.length)h+=`<p class="total">${pl(r.nb,'biberon')} (${r.ml} ml), ${r.pipi} pipi, ${r.caca} caca${r.sein.length?', '+pl(r.sein.length,'tétée'):''}${dodo(j,fin)?', dodo '+duree(dodo(j,fin)):''}</p>`+l.map(e=>ligne(e)).join('');
  else h+='<p class="vide">'+(decal?'Rien de noté ce jour-là.':"Rien de noté pour l'instant aujourd'hui.")+'</p>';
  return h;
}
const enCours=e=>e.t=='dodo'&&!e.fin&&Date.now()-e.at<JOUR;
function valeur(e){
  return e.t=='biberon'?e.ml+' ml':e.t=='temp'?virg(e.deg/10,1)+' °C':e.t=='medoc'?e.dose||'':e.t=='sein'?(e.dur?e.dur+' min':''):e.t=='dodo'?(e.fin?duree(e.fin-e.at):enCours(e)?'en cours':'?'):e.t=='mesure'?[e.poids&&kg(e.poids),e.taille&&cm(e.taille)].filter(Boolean).join(', '):'';
}
function detail(e){
  return[e.t=='autre'&&e.type,estBib(e)&&e.lait,e.t=='sein'&&COTES[e.cote],e.t=='dodo'&&e.fin&&'jusqu’à '+heure(e.fin),e.t=='mesure'&&e.pc&&'tête '+cm(e.pc),e.t=='medoc'&&e.dose,e.par,e.note].filter(Boolean);
}
function ligne(e,date){
  return `<button class="ligne" data-e="${esc(e.id)}"><span class="h">${date?new Date(e.at).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'}):heure(e.at)}</span><span class="i ${e.t}"${e.t=='deux'?' style="font-size:14px"':''}>${ICO[e.t]}</span><span>${esc(nomDe(e))}<small>${(date?[heure(e.at)]:[]).concat(detail(e)).map(esc).join(', ')}</small></span><span class="ml">${e.t=='medoc'?'':esc(valeur(e))}</span></button>`;
}
// Temps de sommeil compris entre deux instants (une nuit est partagée entre les deux jours)
function dodo(a,b){return somme(E.evts.filter(e=>e.t=='dodo'&&(e.fin||enCours(e))).map(e=>Math.max(0,Math.min(b,e.fin||Date.now())-Math.max(a,e.at))))}
const futur=e=>e.t=='autre'&&e.at>Date.now();
const RAPS=[[60,'1 h avant'],[120,'2 h avant'],[1440,'La veille'],[10080,'1 semaine avant']];
function quandRdv(t){const j=Math.round((minuit(t)-jourMoins(0))/JOUR);return(j==0?"Aujourd'hui":j==1?'Demain':new Date(t).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',...(j>300?{year:'numeric'}:{})}))+' à '+heure(t)}
function prochains(){
  const l=E.evts.filter(futur).reverse(),n=tousRdv?l.length:3;
  return `<section class="carte rdv" style="margin-top:10px"><div class="tete"><b>Rendez-vous</b><button class="mini" style="color:var(--lait)" data-f="rdv">+ Ajouter</button></div>${l.slice(0,n).map(e=>`<button class="ligne" data-e="${esc(e.id)}"><span class="i autre">${ICO_RDV(e)}</span><span class="q">${esc(e.nom)}${e.type?' : '+esc(e.type):''}<small class="quand">${quandRdv(e.at)}</small></span></button>`).join('')||'<p class="aide" style="margin:0 4px">Aucun rendez-vous à venir.</p>'}${l.length>3?`<button class="mini" style="color:var(--lait);width:100%" data-f="tousrdv">${tousRdv?'Réduire':'Voir les '+l.length}</button>`:''}</section>`;
}
const ICO_RDV=e=>/vaccin/i.test(e.nom)?'💉':/p[ée]diatre|m[ée]decin|docteur/i.test(e.nom)?'🩺':'📌';
// Calendrier officiel des vaccinations 2026 (ameli.fr et vaccination-info-service.fr, mai 2026)
const VACCINS=[[2,'2 mois','Hexavalent (DTP, coqueluche, Hib, hépatite B) et pneumocoque, 1re dose. Rotavirus recommandé, entre 2 et 4 mois'],[3,'3 mois','Méningocoque B, 1re dose'],[4,'4 mois','Hexavalent et pneumocoque, 2e dose'],[5,'5 mois','Méningocoque B, 2e dose'],[6,'6 mois','Méningocoques ACWY, 1re dose'],[11,'11 mois','Hexavalent et pneumocoque, rappel'],[12,'12 mois','ROR 1re dose, rappels méningocoques B et ACWY'],[16,'16 à 18 mois','ROR, 2e dose']];
function dateVaccin(m){const[a,b,c]=E.regl.naissance.split('-').map(Number),d=new Date(a,b-1+m,1,10);d.setDate(Math.min(c,new Date(a,b+m,0).getDate()));return d.getTime()}
const evtVaccin=n=>E.evts.find(e=>e.t=='autre'&&/vaccin/i.test(e.nom)&&e.type==n);
function vaccins(){
  let h=`<h2>Vaccins</h2><div class="carte"><div class="rang"><label for="naissance">Date de naissance</label><input type="date" id="naissance" value="${esc(E.regl.naissance)}"></div>`;
  if(E.regl.naissance)h+=VACCINS.map(([m,n,q],i)=>{const e=evtVaccin(n),t=dateVaccin(m);return`<div class="vac"><span><b>${n}</b><small>${q}</small><small>${e?(futur(e)?'Rendez-vous : ':'Noté : ')+quandRdvPasse(e.at):'À partir du '+new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</small></span>${e?`<button class="mini" style="color:var(--lait)" data-e="${esc(e.id)}">Voir</button>`:`<button class="mini" style="color:var(--lait)" data-vac="${i}">Ajouter</button>`}</div>`}).join('');
  return h+`</div><p class="aide" style="margin-top:8px">${E.regl.naissance?'Dates indicatives, d’après le calendrier vaccinal 2026 pour un bébé né à terme et sans risque particulier. Le médecin fixe les vraies dates.':'Remplis la date de naissance pour voir le calendrier et ajouter des rendez-vous.'}</p>`;
}
const quandRdvPasse=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})+' à '+heure(t);
function avisMaj(){const m=E.maj;return `<section class="carte" style="padding:14px 16px;margin-bottom:10px"><b>Nouvelle version ${esc(m.nom)}</b>${m.notes?`<p class="aide" style="margin-top:4px">${esc(m.notes)}</p>`:''}${m.msg?`<p class="aide">${esc(m.msg)}</p>`:''}<button class="btn plein" data-f="majour" ${m.occupe?'disabled':''}>${m.occupe?'Téléchargement…':'Mettre à jour'}</button></section>`}
function stats(l){
  const b=l.filter(estBib);
  return{nb:b.length,ml:b.reduce((s,e)=>s+(e.ml||0),0),pipi:l.filter(estPipi).length,caca:l.filter(estCaca).length,sein:l.filter(e=>e.t=='sein'),b};
}
// Écart moyen entre repas (biberon ou tétée), compté le jour du second repas
function ecart(deb,fin){
  const b=E.evts.filter(estRepas),x=[];
  b.forEach((e,i)=>{if(e.at>=deb&&e.at<fin&&b[i+1]&&e.at-b[i+1].at<JOUR)x.push(e.at-b[i+1].at)});
  return x.length?duree(x.reduce((a,c)=>a+c)/x.length):'–';
}
function bilan(){
  const js=[...Array(7).keys()].map(i=>{const d=jourMoins(i),f=jourMoins(i-1);return{d,f,i,...stats(E.evts.filter(e=>e.at>=d&&e.at<f))}});
  const nom=x=>x.i==0?'Auj.':x.i==1?'Hier':jourNom(x.d,true),max=Math.max(1,...js.map(x=>x.ml));
  const laits={};js.forEach(x=>x.b.forEach(e=>{const k=e.lait||'Non précisé';laits[k]=laits[k]||{n:0,ml:0};laits[k].n++;laits[k].ml+=e.ml||0}));
  let h='<button class="btn plein" data-f="resume">🩺 Résumé pour le médecin</button><button class="btn sec" data-f="rapport">🖨️ Compte rendu à imprimer</button><h2>Lait bu par jour, en ml</h2>'+'<div class="carte barres">'+[...js].reverse().map(x=>`<div><b>${x.ml||''}</b><i style="height:${x.ml/max*62}%"></i><span>${nom(x).replace(' ','<br>')}</span></div>`).join('')+'</div>';
  h+='<h2>Fréquence</h2><div class="carte"><table><tr><th></th><th>Biberons</th><th>Écart moyen</th><th>Pipi</th><th>Caca</th></tr>'+js.map(x=>`<tr><td>${nom(x)}</td><td>${x.nb}</td><td>${ecart(x.d,x.f)}</td><td>${x.pipi}</td><td>${x.caca}</td></tr>`).join('')+'</table></div>';
  if(js.some(x=>x.sein.length||dodo(x.d,x.f)))h+='<h2>Dodo et tétées</h2><div class="carte"><table><tr><th></th><th>Dodo</th><th>Tétées</th><th>Au sein</th></tr>'+js.map(x=>`<tr><td>${nom(x)}</td><td>${dodo(x.d,x.f)?duree(dodo(x.d,x.f)):'–'}</td><td>${x.sein.length||'–'}</td><td>${somme(x.sein.map(e=>e.dur||0))?duree(somme(x.sein.map(e=>e.dur||0))*MIN):'–'}</td></tr>`).join('')+'</table></div>';
  h+=courbe('poids','Poids',kg)+courbe('taille','Taille',cm)+courbe('pc','Tour de tête',cm);
  const so=E.evts.filter(e=>e.t=='medoc'||e.t=='temp').slice(0,15);
  if(so.length)h+='<h2>Médicaments et température</h2>'+so.map(e=>ligne(e,true)).join('');
  h+='<h2>Type de lait sur 7 jours</h2><div class="carte">'+(Object.entries(laits).sort((a,b)=>b[1].ml-a[1].ml).map(([k,v])=>`<div class="rang"><span>${esc(k)}<small>${pl(v.n,'biberon')}</small></span><b>${v.ml} ml</b></div>`).join('')||'<p class="vide">Aucun biberon noté.</p>')+'</div>';
  const au=E.evts.filter(e=>e.t=='autre'&&!futur(e)).slice(0,15);
  if(au.length)h+='<h2>Autres événements</h2>'+au.map(e=>ligne(e,true)).join('');
  return h;
}
function courbe(k,titre,f){
  const l=E.evts.filter(e=>e.t=='mesure'&&e[k]).reverse();if(!l.length)return'';
  const d=l[l.length-1],a=l[l.length-2],diff=a?d[k]-a[k]:0;
  let h=`<h2>${titre}</h2><div class="carte" style="padding:14px 16px"><p style="margin:0"><b>${f(d[k])}</b> <span class="aide">le ${new Date(d.at).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}${a?', '+(diff<0?'−':'+')+(k=='poids'?Math.abs(diff)+' g':cm(Math.abs(diff)))+' depuis le '+new Date(a.at).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):''}</span></p>`;
  if(l.length>1){
    const t0=l[0].at,t1=Math.max(d.at,t0+1),v=l.map(e=>e[k]);let mi=Math.min(...v),ma=Math.max(...v);const m=Math.max((ma-mi)*.15,k=='poids'?50:5);mi-=m;ma+=m;
    const X=e=>30+(e.at-t0)/(t1-t0)*260,Y=e=>112-(e[k]-mi)/(ma-mi)*84,jj=t=>new Date(t).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'});
    h+=`<svg class="courbe" viewBox="0 0 320 140" role="img" aria-label="Courbe : ${titre}"><line x1="20" y1="118" x2="300" y2="118"/><path d="M${l.map(e=>X(e).toFixed(1)+' '+Y(e).toFixed(1)).join('L')}"/>${l.map(e=>`<circle cx="${X(e)}" cy="${Y(e)}" r="4"/>`).join('')}<text x="30" y="134" text-anchor="middle">${jj(t0)}</text><text x="290" y="134" text-anchor="middle">${jj(d.at)}</text><text class="v" x="30" y="${Y(l[0])-10}" text-anchor="middle">${f(l[0][k])}</text><text class="v" x="286" y="${Y(d)-10}" text-anchor="middle">${f(d[k])}</text></svg>`;
  }
  return h+`<button class="btn sec" style="margin-bottom:0" data-ic="${k}">Imprimer la courbe</button></div>`;
}
/* ---- Pages à imprimer ---- */
function imprimer(titre,sous,corps){
  N.imprimer('<!doctype html><meta charset="utf-8"><style>body{font:12px sans-serif;color:#222}h1{font-size:19px;margin:0 0 4px}h3{margin:16px 0 4px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:5px;text-align:center}th{background:#eee9f6}tr,svg{page-break-inside:avoid}tr.tot td{font-weight:bold;background:#f6f3fb}td.g,th.g{text-align:left}p{line-height:1.5}</style><h1>'+esc(titre)+'</h1><p>'+esc(sous)+'</p>'+corps);
}
const pourQui=()=>E.regl.prenom||'bébé',MESURES={poids:['Poids',kg],taille:['Taille',cm],pc:['Tour de tête',cm]};
function imprimerCourbe(k){
  const[titre,f]=MESURES[k],l=E.evts.filter(e=>e.t=='mesure'&&e[k]).reverse(),jl=t=>new Date(t).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'});
  let g='';
  if(l.length>1){
    // Graduations rondes, pour pouvoir lire la courbe une fois sur papier
    const v=l.map(e=>e[k]),pas=(k=='poids'?[50,100,200,500,1000,2000,5000]:[5,10,20,50,100,200]).find(x=>(Math.max(...v)-Math.min(...v))/x<=7)||5000,mi=Math.floor((Math.min(...v)-1)/pas)*pas,ma=Math.ceil((Math.max(...v)+1)/pas)*pas,t0=l[0].at,t1=Math.max(l[l.length-1].at,t0+1);
    const X=t=>70+(t-t0)/(t1-t0)*600,Y=x=>330-(x-mi)/(ma-mi)*300;
    g='<svg viewBox="0 0 700 375" width="100%" font-family="sans-serif" font-size="11">';
    for(let x=mi;x<=ma;x+=pas)g+=`<line x1="60" x2="685" y1="${Y(x)}" y2="${Y(x)}" stroke="#ddd"/><text x="54" y="${Y(x)+4}" text-anchor="end" fill="#555">${f(x)}</text>`;
    let dern=-99;l.forEach((e,i)=>{const x=X(e.at);if(x-dern>62&&(i==l.length-1||X(t1)-x>62)||i==l.length-1){g+=`<text x="${x}" y="350" text-anchor="middle" fill="#555">${jl(e.at).slice(0,5)}</text>`;dern=x}});
    g+=`<path d="M${l.map(e=>X(e.at).toFixed(1)+' '+Y(e[k]).toFixed(1)).join('L')}" fill="none" stroke="#6a45b5" stroke-width="2.5"/>${l.map(e=>`<circle cx="${X(e.at)}" cy="${Y(e[k])}" r="4" fill="#6a45b5"/>`).join('')}</svg>`;
  }
  const ec=(a,b)=>{const x=b[k]-a[k];return(x<0?'−':'+')+(k=='poids'?Math.abs(x)+' g':cm(Math.abs(x)))};
  imprimer(titre+' de '+pourQui(),(E.regl.naissance?'Date de naissance : '+jl(new Date(E.regl.naissance+'T12:00'))+'. ':'')+'Imprimé le '+jl(Date.now()),g+`<h3>Mesures</h3><table><thead><tr><th>Date</th><th>Heure</th><th>${titre}</th><th>Écart</th><th class="g">Note</th></tr></thead>${l.map((e,i)=>`<tr><td>${jl(e.at)}</td><td>${heure(e.at)}</td><td>${f(e[k])}</td><td>${i?ec(l[i-1],e):'–'}</td><td class="g">${esc(e.note)}</td></tr>`).join('')}</table>`);
}
let rapVue='jour',rapDate=0;
const decale=(t,n)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n).getTime()};
function periode(){const d=rapVue=='jour'?minuit(rapDate):decale(rapDate,-((new Date(rapDate).getDay()+6)%7));return{d,f:decale(d,rapVue=='jour'?1:7)}}
function titrePeriode(){const{d,f}=periode();return rapVue=='jour'?new Date(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Semaine du '+new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})+' au '+new Date(decale(f,-1)).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}
function corpsJour(){
  const{d,f}=periode(),l=E.evts.filter(e=>!futur(e)&&(e.at>=d&&e.at<f||e.t=='dodo'&&e.at<d&&(e.fin||enCours(e)&&Date.now())>d)).reverse(),x=stats(l),z=dodo(d,f);
  if(!l.length)return'<p>Rien de noté ce jour-là.</p>';
  const c=[['Biberons',x.nb],['Lait',x.ml+' ml'],...(x.sein.length?[['Tétées',x.sein.length]]:[]),['Écart moyen',ecart(d,f)],['Pipi',x.pipi],['Caca',x.caca],['Dodo',z?duree(z):'–']];
  return`<table><thead><tr>${c.map(a=>`<th>${a[0]}</th>`).join('')}</tr></thead><tr class="tot">${c.map(a=>`<td>${a[1]}</td>`).join('')}</tr></table><br><table><thead><tr><th>Heure</th><th class="g">Quoi</th><th>Quantité</th><th class="g">Détails</th></tr></thead>${l.map(e=>{const v=valeur(e);return`<tr><td>${e.at<d?'la veille ':''}${heure(e.at)}</td><td class="g">${esc(nomDe(e))}</td><td>${esc(v)}</td><td class="g">${detail(e).filter(y=>y!=v).map(esc).join(', ')}</td></tr>`}).join('')}</table>`;
}
function corpsSemaine(){
  const{d,f}=periode(),js=[...Array(7).keys()].map(i=>{const a=decale(d,i),b=decale(d,i+1),l=E.evts.filter(e=>e.at>=a&&e.at<b&&!futur(e)),z=dodo(a,b);return{d:a,...stats(l),e:ecart(a,b),z,n:l.length+(z?1:0),p:l.find(e=>e.t=='mesure'&&e.poids)}}),pleins=js.filter(x=>x.n);
  if(!pleins.length)return'<p>Rien de noté cette semaine-là.</p>';
  const sein=js.some(x=>x.sein.length),poids=js.some(x=>x.p),sauf=pleins.filter(x=>x.d<jourMoins(0)),m=sauf.length?sauf:pleins,un=v=>String(Math.round(v*10)/10).replace('.',','),moy=g=>somme(m.map(g))/m.length,tot=g=>somme(js.map(g));
  const rang=(c,t,b,ml,s,e,p,k,z,w)=>`<tr class="${c}"><td>${t}</td><td>${b}</td><td>${ml}</td>${sein?`<td>${s}</td>`:''}<td>${e}</td><td>${p}</td><td>${k}</td><td>${z?duree(z):'–'}</td>${poids?`<td>${w}</td>`:''}</tr>`;
  const notes=E.evts.filter(e=>e.at>=d&&e.at<f&&!futur(e)&&['medoc','temp','autre'].includes(e.t)).reverse();
  return`<table><thead><tr><th>Jour</th><th>Bib.</th><th>Lait (ml)</th>${sein?'<th>Tétées</th>':''}<th>Écart</th><th>Pipi</th><th>Caca</th><th>Dodo</th>${poids?'<th>Poids</th>':''}</tr></thead>${js.map(x=>x.n?rang('',jc(x),x.nb,x.ml,x.sein.length,x.e,x.pipi,x.caca,x.z,x.p?kg(x.p.poids):''):rang('',jc(x),'–','–','–','–','–','–',0,'')).join('')}${rang('tot','Total',tot(x=>x.nb),tot(x=>x.ml),tot(x=>x.sein.length),'',tot(x=>x.pipi),tot(x=>x.caca),tot(x=>x.z),'')}${rang('tot','Moyenne',un(moy(x=>x.nb)),Math.round(moy(x=>x.ml)),un(moy(x=>x.sein.length)),'',un(moy(x=>x.pipi)),un(moy(x=>x.caca)),moy(x=>x.z),'')}</table><p>Moyenne sur ${m.length>1?'les '+m.length+' jours notés':'le seul jour noté'}${m.length<pleins.length?', sans aujourd’hui qui n’est pas fini':''}.</p>${notes.length?`<h3>Soins et événements</h3><p>${notes.map(e=>esc(jc({d:e.at})+' '+heure(e.at)+' : '+[nomDe(e),valeur(e),...detail(e).filter(y=>y!=valeur(e)&&y!=e.par)].filter(Boolean).join(', '))).join('<br>')}</p>`:''}`;
}
const corpsRapport=()=>rapVue=='jour'?corpsJour():corpsSemaine();
function rapport(){
  ouvrir(`<h2>Compte rendu à imprimer</h2><div class="segment"><button data-rv="jour" aria-pressed="${rapVue=='jour'}">Par jour</button><button data-rv="sem" aria-pressed="${rapVue=='sem'}">Par semaine</button></div><div class="jour" style="margin:0 0 10px;box-shadow:none;background:var(--fond)"><button data-rn="-1" aria-label="Avant">‹</button><b style="text-align:center">${titrePeriode()}</b><button data-rn="1" aria-label="Après" ${periode().f>Date.now()?'disabled':''}>›</button></div><div class="resume" style="overflow-x:auto;font-size:14px">${corpsRapport()}</div><button class="btn plein" data-f="imprap">Imprimer ou enregistrer en PDF</button><button class="btn sec" data-f="fermer">Fermer</button>`);
}
/* ---- Résumé pour le médecin ---- */
let resJours=7;
function donneesResume(){
  const js=[...Array(resJours).keys()].map(i=>{const d=jourMoins(i),f=jourMoins(i-1);return{d,...stats(E.evts.filter(e=>e.at>=d&&e.at<f)),e:ecart(d,f),z:dodo(d,f)}}),deb=jourMoins(resJours-1),l=E.evts.filter(e=>e.at>=deb&&!futur(e)).reverse();
  const dt=t=>new Date(t).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})+' '+heure(t),de=t=>l.filter(e=>e.t==t);
  let age='';if(E.regl.naissance){const n=Math.floor((jourMoins(0)-minuit(new Date(E.regl.naissance+'T12:00').getTime()))/JOUR+.5);if(n>=0)age=n<61?pl(n,'jour'):Math.floor(n/30.44)+' mois'}
  return{js,age,blocs:[
    ['Poids et taille',E.evts.filter(e=>e.t=='mesure').slice(0,5).map(e=>dt(e.at)+' : '+[e.poids&&kg(e.poids),e.taille&&cm(e.taille),e.pc&&'tête '+cm(e.pc)].filter(Boolean).join(', '))],
    ['Température',de('temp').map(e=>dt(e.at)+' : '+virg(e.deg/10,1)+' °C'+(e.note?' ('+e.note+')':''))],
    ['Médicaments',de('medoc').map(e=>dt(e.at)+' : '+e.nom+(e.dose?', '+e.dose:'')+(e.note?' ('+e.note+')':''))],
    ['Événements',de('autre').map(e=>dt(e.at)+' : '+[e.nom,e.type,e.note].filter(Boolean).join(', '))],
    ['Notes',l.filter(e=>e.note&&!['autre','medoc','temp'].includes(e.t)).map(e=>dt(e.at)+' '+NOMS[e.t]+' : '+e.note)]].filter(b=>b[1].length)};
}
const jc=x=>new Date(x.d).toLocaleDateString('fr-FR',{weekday:'short',day:'2-digit',month:'2-digit'});
function titreResume(r){return'Suivi de '+(E.regl.prenom||'bébé')+(r.age?', '+r.age:'')}
function texteResume(){const r=donneesResume();return titreResume(r)+'\nLes '+resJours+' derniers jours, au '+new Date().toLocaleDateString('fr-FR')+'\n\n'+r.js.map(x=>jc(x)+' : '+[pl(x.nb,'biberon')+' ('+x.ml+' ml)',x.sein.length&&pl(x.sein.length,'tétée'),x.e!='–'&&'écart '+x.e,x.pipi+' pipi',x.caca+' caca',x.z&&'dodo '+duree(x.z)].filter(Boolean).join(', ')).join('\n')+r.blocs.map(([t,l])=>'\n\n'+t+'\n'+l.join('\n')).join('')}
function corpsResume(){const r=donneesResume();return`<table><tr><th>Jour</th><th>Bib.</th><th>ml</th><th>Tétées</th><th>Écart</th><th>Pipi</th><th>Caca</th><th>Dodo</th></tr>${r.js.map(x=>`<tr><td>${jc(x)}</td><td>${x.nb}</td><td>${x.ml}</td><td>${x.sein.length}</td><td>${x.e}</td><td>${x.pipi}</td><td>${x.caca}</td><td>${x.z?duree(x.z):'–'}</td></tr>`).join('')}</table>${r.blocs.map(([t,l])=>`<h3>${t}</h3><p>${l.map(esc).join('<br>')}</p>`).join('')}`}
function resume(){const r=donneesResume();ouvrir(`<h2>${esc(titreResume(r))}</h2><div class="puces">${[3,7,14,30].map(n=>`<button data-rj="${n}" aria-pressed="${n==resJours}">${n} jours</button>`).join('')}</div><div class="resume" style="overflow-x:auto;margin-top:12px;font-size:14px">${corpsResume()}</div><button class="btn plein" data-f="partres">Envoyer par message</button><button class="btn sec" data-f="impres">Imprimer ou enregistrer en PDF</button><button class="btn sec" data-f="fermer">Fermer</button>`)}
function reglages(){
  const r=E.regl,durs=[60,90,120,150,180,210,240,270,300,360,480];
  const auto=(k,n,s)=>`<div class="rang"><label for="on-${k}">${n}<small>${s}</small></label><input type="checkbox" id="on-${k}" data-on="${k}" ${r[k].on?'checked':''}></div>${r[k].on?`<div class="rang"><label for="min-${k}">Délai</label><select id="min-${k}" data-min="${k}">${[...new Set([...durs,r[k].min])].sort((a,b)=>a-b).map(m=>`<option value="${m}" ${m==r[k].min?'selected':''}>${duree(m*MIN)}</option>`).join('')}</select></div>`:''}`;
  let h=`<div class="carte"><div class="rang"><span>Photo du bébé<small>Visible sur vos deux téléphones</small></span><span>${E.photo?'<button class="mini" data-f="xphoto">Retirer</button> ':''}<button class="mini" style="color:var(--lait)" data-f="photo">${E.photo?'Changer':'Choisir'}</button></span></div><div class="rang"><label for="prenom">Prénom du bébé</label><input type="text" id="prenom" maxlength="30" size="12" value="${esc(r.prenom)}"></div>
<div class="rang"><label for="moi">Qui utilise ce téléphone ?<small>S'affiche à côté de ce que tu notes</small></label><input type="text" id="moi" maxlength="30" size="8" placeholder="Maman" value="${esc(E.moi)}"></div></div>
<h2>Prochain biberon et change</h2>${E.notifOk?'':'<button class="avis" data-f="notif">Notifications coupées. Touche ici pour les autoriser.</button>'}
<div class="carte">${auto('biberon','Après chaque biberon','Affiche l’heure du prochain repas')}${auto('change','Après chaque change','Affiche l’heure du prochain change')}</div>
<p class="aide" style="margin-top:8px">L’heure s’affiche en haut du carnet. L’iPhone ne sonne pas : pour ça, mets une alarme dans l’appli Horloge.</p>
<h2>Journal déjà commencé</h2><button class="btn sec" data-f="journal">Importer un journal</button><p class="aide">Colle une note écrite ailleurs : l'appli reconnaît les dates, les heures, les biberons, tétées, pipis et cacas.</p>
<h2>Types de lait</h2><div class="carte">${r.laits.map((l,i)=>`<div class="rang"><span>${esc(l)}</span><button class="mini" data-xl="${i}">Retirer</button></div>`).join('')}
<div class="rang"><input type="text" id="nlait" maxlength="40" placeholder="Marque ou type" aria-label="Nouveau lait" style="flex:1;min-width:0"><button class="mini" style="color:var(--lait)" data-f="ajlait">Ajouter</button></div></div>
<h2>Autres événements</h2><div class="carte">${r.autres.map((a,i)=>`<div class="rang"><span>${esc(a.nom)}<small>${(a.types||[]).map(esc).join(', ')||'Aucun type défini'}</small></span><button class="mini" style="color:var(--lait)" data-ma="${i}">Modifier</button></div>`).join('')}
<div class="rang"><input type="text" id="nautre" maxlength="40" placeholder="Nouvel événement" aria-label="Nouvel événement" style="flex:1;min-width:0"><button class="mini" style="color:var(--lait)" data-f="ajautre">Ajouter</button></div></div>
<h2 id="partage">Partage entre vos deux téléphones</h2>`;
  if(E.lie)h+=`${E.sync.msg?`<div class="avis">${esc(E.sync.msg)}</div>`:''}<p>${E.sync.quand?'Dernière synchro à '+heure(E.sync.quand)+'.':'Première synchro en cours.'}${E.sync.attente?' En attente d’envoi : '+E.sync.attente+'.':''}</p><button class="btn plein" data-f="inviter">Inviter l'autre téléphone</button><p class="aide">N'envoie l'invitation qu'à l'autre parent : elle donne accès à tout le carnet.</p><button class="btn sec" data-f="regles">Copier les règles Firebase</button><button class="btn dgr" data-f="quitter">Arrêter le partage sur ce téléphone</button>`;
  else h+='<button class="btn plein" data-f="creer">Mettre en place le partage</button><button class="btn sec" data-f="rejoindre">Rejoindre avec une invitation</button><p class="aide">À mettre en place sur un seul téléphone. L\'autre rejoint avec l\'invitation.</p>';
  h=h.replace('<h2>Autres événements</h2>',()=>vaccins()+'<h2>Rendez-vous et événements</h2>');
  h+=`<h2>Sauvegarde</h2><button class="btn sec" data-f="exporter">Enregistrer une copie du carnet</button><button class="btn sec" data-f="importer">Récupérer une copie</button><p class="aide">Supprimer l’appli de l’écran d’accueil efface le carnet de cet iPhone : garde une copie dans Fichiers, ou mets en place le partage.</p><p class="aide">Version iPhone 1.0. Les mises à jour se font toutes seules.</p>`;
  return h;
}

/* ---- Feuilles de saisie ---- */
function ouvrir(h){$('#feuille').innerHTML=h;$('#voile').hidden=false;$('#toast').hidden=true;$('#feuille').scrollTop=0}
function fermer(){$('#voile').hidden=true;saisie=null}
function retour(){if(!$('#voile').hidden){fermer();return true}if(onglet!='carnet'){onglet='carnet';dessiner();return true}return false}
// Événement libre : nom et type choisis dans les listes de l'utilisateur, ou ajoutés sur place
function saisirAutre(e){
  if(e)saisie={t:'autre',nom:E.regl.autres[0]?.nom||'',type:'',at:Date.now(),note:'',ajout:E.regl.autres.length?'':'nom',...e};
  if(e&&e.id&&!e.rap)saisie.rap=[];
  if(!saisie.rap)saisie.rap=[1440,120];
  const s=saisie,avenir=new Date(s.saisi||local(s.at)).getTime()>Date.now()+MIN,fiche=E.regl.autres.find(a=>a.nom==s.nom),noms=[...new Set([...E.regl.autres.map(a=>a.nom),s.nom].filter(Boolean))],types=[...new Set([...(fiche?.types||[]),s.type].filter(Boolean))];
  const champ=(k,p)=>s.ajout==k?`<div class="ajout"><input type="text" id="ajout" maxlength="40" placeholder="${p}" aria-label="${p}"><button data-f="ajoutok">Ajouter</button></div>`:'';
  ouvrir(`<h2>${s.id?'Modifier : '+esc(nomDe(s)):avenir?'Nouveau rendez-vous':'Autre événement'}</h2>
<label>Événement</label><div class="puces">${noms.map(n=>`<button data-vn="${esc(n)}" aria-pressed="${n==s.nom}">${esc(n)}</button>`).join('')}<button data-aj="nom">+ Nouveau</button></div>${champ('nom','Par exemple : Pédiatre')}
${s.nom?`<label>Type (facultatif)</label><div class="puces">${types.map(n=>`<button data-vt="${esc(n)}" aria-pressed="${n==s.type}">${esc(n)}</button>`).join('')}<button data-aj="type">+ Nouveau type</button></div>${champ('type','Par exemple : Pesée')}`:''}
<label for="quand">Date et heure</label><input class="large" type="datetime-local" id="quand" value="${esc(s.saisi||local(s.at))}">
${avenir?`<p class="aide" style="margin-top:6px">Ce rendez-vous s’affichera en haut du carnet. L’iPhone ne sonnera pas : note-le aussi dans ton calendrier.</p>`:'<p class="aide" style="margin-top:6px">Choisis une date à venir pour en faire un rendez-vous.</p>'}
<label for="note">Note (facultatif)</label><input class="large" type="text" id="note" maxlength="300" value="${esc(s.note)}">
<div class="bas">${s.id?'<button class="btn dgr" data-f="suppr">Supprimer</button>':'<button class="btn sec" data-f="fermer">Annuler</button>'}<button class="btn plein" data-f="ok">Enregistrer</button></div>`);
  if(s.ajout)$('#ajout').focus();
}
function garder(){saisie.saisi=$('#quand').value;saisie.note=$('#note').value}
// Enregistre le nom ou le type en cours de frappe. Renvoie true si quelque chose a été ajouté.
function validerAjout(){
  const v=$('#ajout')?.value.trim(),k=saisie.ajout;if(!v)return false;
  const r=E.regl;
  if(k=='nom'){if(!r.autres.some(a=>a.nom==v))r.autres.push({nom:v,types:[]});saisie.nom=v;saisie.type=''}
  else{let a=r.autres.find(a=>a.nom==saisie.nom);if(!a)r.autres.push(a={nom:saisie.nom});a.types=a.types||[];if(!a.types.includes(v))a.types.push(v);saisie.type=v}
  saisie.ajout='';N.reglages(JSON.stringify(r));return true;
}
function modifierAutre(i){
  const a=E.regl.autres[i];if(!a)return;
  ouvrir(`<h2>${esc(a.nom)}</h2><p class="aide">Les types proposés quand tu notes cet événement.</p><div class="carte" style="padding:0">${(a.types||[]).map((t,j)=>`<div class="rang"><span>${esc(t)}</span><button class="mini" data-xt="${i},${j}">Retirer</button></div>`).join('')}</div><div class="ajout"><input type="text" id="ntype" maxlength="40" placeholder="Nouveau type" aria-label="Nouveau type"><button data-at="${i}">Ajouter</button></div><div class="bas"><button class="btn dgr" data-xa="${i}">Retirer l'événement</button><button class="btn plein" data-f="fermer">Terminé</button></div><p class="aide" style="margin-top:12px">Ce qui est déjà noté dans le carnet reste.</p>`);
}
function saisir(e){
  if(e.t=='autre')return saisirAutre(e);
  if(FEUILLES[e.t])return saisirSoin(e);
  const d=E.evts.find(estBib),neuf=!e.id;
  saisie={ml:d?d.ml:60,lait:d?d.lait:E.regl.laits[0]||'',at:Date.now(),note:'',...e};
  const laits=[...new Set([...E.regl.laits,saisie.lait].filter(Boolean))],bib=saisie.t=='biberon';
  ouvrir(`${neuf&&bib?segment('biberon'):`<h2>${neuf?'':'Modifier : '}${bib?'Biberon':neuf?'Change':NOMS[saisie.t]}</h2>`}
${bib?`<div class="qte"><button data-q="-10" aria-label="Moins 10 ml">−</button><div><input id="ml" inputmode="numeric" maxlength="3" aria-label="Quantité en ml" value="${saisie.ml}"> ml</div><button data-q="10" aria-label="Plus 10 ml">+</button></div>
<label>Type de lait</label><div class="puces" id="laits">${laits.map(l=>`<button data-l="${esc(l)}" aria-pressed="${l==saisie.lait}">${esc(l)}</button>`).join('')||'<span class="aide">Ajoute tes laits dans Réglages.</span>'}</div>`
:`<div class="puces" id="types">${['pipi','caca','deux'].map(t=>`<button data-t="${t}" aria-pressed="${t==saisie.t}">${ICO[t]} ${NOMS[t]}</button>`).join('')}</div>`}
<label for="quand">Date et heure</label><input class="large" type="datetime-local" id="quand" value="${local(saisie.at)}">
<label for="note">Note (facultatif)</label><input class="large" type="text" id="note" maxlength="300" value="${esc(saisie.note)}">
<div class="bas">${neuf?'<button class="btn sec" data-f="fermer">Annuler</button>':'<button class="btn dgr" data-f="suppr">Supprimer</button>'}<button class="btn plein" data-f="ok">Enregistrer</button></div>`);
}
const segment=t=>`<div class="segment"><button data-rep="biberon" aria-pressed="${t=='biberon'}">🍼 Biberon</button><button data-rep="sein" aria-pressed="${t=='sein'}">🤱 Tétée</button></div>`;
const puces=(k,l,v)=>`<div class="puces" data-choix="${k}">${l.map(([a,b])=>`<button data-cv="${esc(a)}" aria-pressed="${a==v}">${esc(b)}</button>`).join('')}</div>`;
const pas=(id,v,p,u,n)=>`<div class="qte"><button data-pas="-${p}" data-pour="${id}" aria-label="Moins">−</button><div><input id="${id}" inputmode="decimal" maxlength="4" style="width:${n}ch" aria-label="${u}" value="${v}"> ${u}</div><button data-pas="${p}" data-pour="${id}" aria-label="Plus">+</button></div>`;
const nomsMedoc=()=>[...new Set(E.evts.filter(e=>e.t=='medoc').map(e=>e.nom))].slice(0,8);
function dejaDonne(){
  const nom=($('#mnom')?.value||'').trim().toLowerCase(),d=nom&&E.evts.find(e=>e.t=='medoc'&&e.id!=saisie.id&&e.nom.toLowerCase()==nom&&e.at<=Date.now()+MIN);
  let h=d?`<div class="info ${Date.now()-d.at<JOUR?'fort':''}">Déjà donné ${Date.now()-d.at<JOUR?'il y a '+duree(Date.now()-d.at)+', ':''}${quandRdvPasse(d.at)}${d.par?' par '+esc(d.par):''}${d.dose?' (dose notée : '+esc(d.dose)+')':''}.</div>`:'';
  if(E.lie&&!E.sync.ok)h+='<div class="info fort">Hors ligne : l’autre téléphone a peut-être noté autre chose.</div>';
  return h;
}
const FEVRE=()=>{const v=parseFloat($('#deg').value.replace(',','.'));$('#fievre').innerHTML=v>=38&&v<=45?'<div class="info fort">À partir de 38 °C, c’est de la fièvre. Avant 3 mois, il faut consulter en urgence, même si bébé a l’air d’aller bien.</div>':''};
const FEUILLES={
  sein:s=>{const d=E.evts.find(e=>e.t=='sein'&&e.id!=s.id);return (s.id?'':segment('sein'))+puces('cote',[['g','Gauche'],['d','Droit'],['2','Les deux']],s.cote)+(d?`<p class="aide" style="margin:8px 0 0">La dernière fois : ${COTES[d.cote].toLowerCase()}, à ${heure(d.at)}.</p>`:'')+'<label>Durée</label>'+pas('dur',s.dur??15,5,'min',3)},
  dodo:s=>`<label for="fin">Réveil</label><input class="large" type="datetime-local" id="fin" value="${s.fin?local(s.fin):''}"><p class="aide" style="margin-top:6px">Laisse vide si bébé dort encore.</p>`,
  medoc:s=>`${nomsMedoc().length?'<div class="puces">'+nomsMedoc().map(n=>`<button data-med="${esc(n)}">${esc(n)}</button>`).join('')+'</div>':''}<label for="mnom">Médicament</label><input class="large" type="text" id="mnom" maxlength="40" value="${esc(s.nom)}"><div id="deja"></div><label for="mdose">Dose donnée (facultatif)</label><input class="large" type="text" id="mdose" maxlength="60" value="${esc(s.dose)}"><p class="aide" style="margin-top:6px">L'appli garde la trace, elle ne vérifie pas la dose : suis l'ordonnance ou demande au pharmacien.</p>`,
  temp:s=>pas('deg',virg((s.deg||370)/10,1),.1,'°C',4)+'<div id="fievre"></div>',
  mesure:s=>`<div class="trois"><div><label for="poids">Poids (kg)</label><input type="text" id="poids" inputmode="decimal" maxlength="6" placeholder="3,45" value="${s.poids?String(s.poids/1000).replace('.',','):''}"></div><div><label for="taille">Taille (cm)</label><input type="text" id="taille" inputmode="decimal" maxlength="5" placeholder="50" value="${s.taille?String(s.taille/10).replace('.',','):''}"></div><div><label for="pc">Tête (cm)</label><input type="text" id="pc" inputmode="decimal" maxlength="4" placeholder="35" value="${s.pc?String(s.pc/10).replace('.',','):''}"></div></div><p class="aide" style="margin-top:8px">Remplis seulement ce que tu connais.</p>`
};
const nb=id=>{const v=$('#'+id).value.trim().replace(',','.');return v===''?0:Number(v)};
function invalide(id,m){let a=$('#pbsaisie');if(!a){a=document.createElement('p');a.id='pbsaisie';a.className='avis';a.style.margin='12px 0 0';$('#feuille .bas').before(a)}a.textContent=m;$('#'+id).focus();return false}
// Lecture et contrôle de chaque feuille ; false si quelque chose ne va pas
const LIRE={
  sein(s){const v=nb('dur');if(!(v>=0&&v<=180))return invalide('dur','La durée va de 0 à 180 minutes.');s.dur=Math.round(v);return true},
  dodo(s){const v=$('#fin').value,d=new Date($('#quand').value).getTime();delete s.fin;if(!v)return true;let f=new Date(v).getTime();if(f<d||f>Date.now()+5*MIN||f-d>JOUR)return invalide('fin','Le réveil doit être après l’endormissement, et pas dans le futur.');s.fin=f;return true},
  medoc(s){s.nom=$('#mnom').value.trim();s.dose=$('#mdose').value.trim();return s.nom?true:invalide('mnom','Indique le nom du médicament.')},
  temp(s){const v=nb('deg');if(!(v>=30&&v<=45))return invalide('deg','La température doit être entre 30 et 45 °C.');s.deg=Math.round(v*10);return true},
  mesure(s){const p=nb('poids'),t=nb('taille'),c=nb('pc');
    if(p&&!(p>=.3&&p<=40))return invalide('poids','Le poids est en kilos, par exemple 3,45.');if(t&&!(t>=20&&t<=150))return invalide('taille','La taille est en centimètres, par exemple 50.');if(c&&!(c>=15&&c<=70))return invalide('pc','Le tour de tête est en centimètres, par exemple 35.');
    if(isNaN(p+t+c)||!(p||t||c))return invalide('poids','Remplis au moins une mesure.');s.poids=Math.round(p*1000);s.taille=Math.round(t*10);s.pc=Math.round(c*10);return true}
};
function saisirSoin(e){
  const neuf=!e.id;saisie={at:Date.now(),note:'',...e};
  if(e.t=='sein'&&neuf&&!e.cote){const d=E.evts.find(x=>x.t=='sein');saisie.cote=d?({g:'d',d:'g'}[d.cote]||'g'):'g'}
  ouvrir(`${neuf&&e.t=='sein'?'':`<h2>${ICO[e.t]} ${neuf?'':'Modifier : '}${NOMS[e.t]}</h2>`}${FEUILLES[e.t](saisie)}
<label for="quand">${e.t=='dodo'?'Endormi':e.t=='sein'?'Début':'Date et heure'}</label><input class="large" type="datetime-local" id="quand" value="${local(saisie.at)}">
<label for="note">Note (facultatif)</label><input class="large" type="text" id="note" maxlength="300" value="${esc(saisie.note)}">
<div class="bas">${neuf?'<button class="btn sec" data-f="fermer">Annuler</button>':'<button class="btn dgr" data-f="suppr">Supprimer</button>'}<button class="btn plein" data-f="ok">Enregistrer</button></div>`);
  if(e.t=='medoc'){$('#deja').innerHTML=dejaDonne();N.syncer()}
  if(e.t=='temp')FEVRE();
}
/* ---- Import d'un journal écrit à la main ---- */
const MOIS=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
const plat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let imp={texte:'',lait:'',poudre:'',l:[],non:[],deja:0,mod:{}};
// Les laits des réglages qui ne viennent pas du sein
const poudres=()=>E.regl.laits.filter(x=>!/maternel|colostrum|\bsein\b/.test(plat(x)));
function partLait(x){
  const v=x.match(/(\d+)\s*ml/);if(!v)return null;
  const connu=[...E.regl.laits].sort((a,b)=>b.length-a.length).find(l=>l.length>2&&x.includes(plat(l)));
  return{ml:+v[1],type:/colostrum/.test(x)?'Colostrum':connu||(/maternel|\btire/.test(x)?'Lait maternel':''),poudre:!connu&&/lait (?:normal|en poudre|infantile)|\bpoudre\b/.test(x)};
}
// Une même ligne « 25 ml … + 15 ml … » est un seul repas ; le détail va en note
function repasImporte(e){
  if(!e.parts)return e;
  const ps=poudres(),pdr=ps.length==1?ps[0]:ps.includes(imp.poudre)?imp.poudre:'Lait en poudre',n=e.parts.length>1;
  const nom=x=>x.type||(x.poudre?pdr:imp.lait);
  return{...e,ml:somme(e.parts.map(x=>x.ml)),lait:[...new Set(e.parts.map(x=>nom(x)||(n?'lait':'')))].filter(Boolean).join(' + '),note:[n?e.parts.map(x=>x.ml+' ml '+(nom(x)||'biberon').toLowerCase()).join(' + '):'',e.note].filter(Boolean).join(', ')};
}
function lireJournal(texte){
  const now=Date.now(),l=[],non=[],vus={};let jour=null;
  for(const brut of texte.split(/\r?\n/)){
    const ligne=brut.replace(/^[\s•*\-–]+/,'').trim();let q=plat(ligne).replace(/’/g,"'");if(!ligne)continue;
    // Date en tête de ligne, seule ou suivie du reste
    let m=q.match(/^(avant-hier|hier|aujourd'?hui)\b\s*[:,]?\s*/),d=null,vue=false;
    if(m){vue=true;d=new Date(jourMoins({a:0,h:1}[m[1][0]]??0));if(m[1]=='avant-hier')d=new Date(jourMoins(2))}
    else{
      m=q.match(/^(?:[a-z]+\.? )?(\d{1,2})(?:er)? ([a-z]+)\b(?: (\d{4})\b)?\s*[:,]?\s*/);let mo=m?MOIS.indexOf(m[2]):-1;
      if(mo<0){m=q.match(/^(?:[a-z]+\.? )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b\s*[:,]?\s*/)||q.match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}|\d{2}))?\s*:?$/);mo=m?m[2]-1:-1}
      if(m&&mo>=0&&mo<12){
        vue=true;const an=m[3]?(m[3].length==2?2000+ +m[3]:+m[3]):0,a=new Date().getFullYear();d=new Date(an||a,mo,+m[1]);
        if(!an&&d>now+JOUR)d=new Date(a-1,mo,+m[1]);
        if(d.getDate()!=+m[1])d=null;
      }
    }
    if(vue){jour=d;q=q.slice(m[0].length);if(!d){non.push(ligne);continue}if(!q)continue}
    // Heure en tête, ou plus loin dans la ligne (« biberon à 14h30 »)
    let H;try{H=new RegExp("(?:\\b(?:a|vers) )?(?<![\\d.,])(\\d{1,2})(?:\\s*h(?![a-z])\\s*(?:(\\d{2})(?!\\d|\\s*(?:ml|mn|min)))?|:(\\d{2})(?!\\d))\\s*:?\\s*")}catch(e){H=new RegExp("(?:\\b(?:a|vers) )?(\\d{1,2})(?:\\s*h(?![a-z])\\s*(?:(\\d{2})(?!\\d|\\s*(?:ml|mn|min)))?|:(\\d{2})(?!\\d))\\s*:?\\s*")}
    const h=q.replace(/\([^)]*\)/g,x=>' '.repeat(x.length)).match(H);let hh=null,mm=0;
    if(h){hh=+h[1];mm=+(h[2]||h[3]||0);if(hh>23||mm>59){non.push(ligne);continue}q=q.slice(0,h.index)+' '+q.slice(h.index+h[0].length)}
    const t=new Date(jour||jourMoins(0));if(hh==null){const n=new Date(now);t.setHours(n.getHours(),n.getMinutes())}else t.setHours(hh,mm);
    const faits=[],paren=[...ligne.matchAll(/\(([^)]*)\)/g)].map(x=>x[1].trim()).filter(Boolean);
    const parts=q.replace(/\([^)]*\)/g,'').split(/\+|,| et /).map(partLait).filter(Boolean);
    if(parts.length)faits.push({t:'biberon',parts,note:paren.join(', ')});
    if(/tetee|\bsein\b/.test(q)){const v=q.match(/(\d+)\s*mi?n/),g=/gauche/.test(q),r=/droit/.test(q);faits.push({t:'sein',cote:g&&!r?'g':r&&!g?'d':'2',dur:v?+v[1]:0,note:g||r?'':'côté non précisé'})}
    const pi=/pipi|urine/.test(q),ca=/caca|selle|meconium/.test(q);
    if(pi||ca)faits.push({t:pi&&ca?'deux':pi?'pipi':'caca',note:[(q.match(/\b(petit|gros)\b/)||[])[1],...(parts.length?[]:paren)].filter(Boolean).join(', ')});
    if(!faits.length){non.push(ligne);continue}
    vus[ligne]=(vus[ligne]||0)+1;
    for(const f of faits){const cle=ligne+'#'+vus[ligne]+f.t,mod=imp.mod[cle];l.push({...f,cle,at:mod||t.getTime(),sansDate:!mod&&!jour,sansHeure:!mod&&hh==null,modifie:!!mod})}
  }
  // Doublons : seulement si l'heure était écrite, sinon deux « pipi » à la suite se confondraient
  const sur=x=>!x.sansHeure&&!x.modifie,neufs=l.filter((x,i)=>!sur(x)||!E.evts.some(e=>e.t==x.t&&Math.abs(e.at-x.at)<MIN)&&l.findIndex(y=>sur(y)&&y.t==x.t&&y.at==x.at)==i);
  neufs.forEach(e=>e.ouvert=e.sansDate||e.sansHeure||tropTard(e));
  return{l:neufs,non,deja:l.length-neufs.length};
}
const tropTard=e=>e.at>Date.now()+5*MIN;
const choixPoudre=()=>poudres().length>1&&imp.l.some(e=>e.parts?.some(x=>x.poudre));
function journal(){ouvrir(`<h2>Importer un journal</h2><p class="aide">Copie la note, puis colle-la ici. Une ligne par chose notée, par exemple « 17h00 25 ml lait maternel + 15 ml lait en poudre ». Sans date, c'est rangé à aujourd'hui ; sans heure, à maintenant. Tu pourras corriger avant d'ajouter.</p><textarea id="jtexte" aria-label="Texte du journal">${esc(imp.texte)}</textarea><div id="err"></div><div class="bas"><button class="btn sec" data-f="fermer">Annuler</button><button class="btn plein" data-f="jlire">Vérifier</button></div>`)}
function apercuJournal(){
  const haut=$('#japercu')?$('#feuille').scrollTop:0,sd=imp.l.filter(e=>e.sansDate).length,sh=imp.l.filter(e=>e.sansHeure).length;
  let j='',h='';
  for(const[i,x]of imp.l.map((e,i)=>[i,e]).sort((a,b)=>a[1].at-b[1].at)){
    const e=repasImporte(x),n=jourNom(e.at),mot=tropTard(e)?'Cette heure est dans le futur : corrige la date ou l’heure.':e.sansDate&&e.sansHeure?'Ni date ni heure écrites : rangé à maintenant.':e.sansDate?'Pas de date écrite : rangé à aujourd’hui.':e.sansHeure?'Pas d’heure écrite : heure actuelle.':'';
    if(n!=j){h+=`<b>${n}</b>`;j=n}
    h+=`<button class="jl ${x.ouvert?'ouvert':''}" data-jo="${i}"><u>${heure(e.at)}</u> ${ICO[e.t]} ${esc([nomDe(e),valeur(e),...detail(e)].filter(Boolean).join(', '))}</button>`;
    if(x.ouvert||mot)h+=`<div class="jm">${mot?`<small>${mot}</small>`:''}<input type="datetime-local" data-jq="${i}" aria-label="Date et heure de : ${esc(nomDe(e))}" value="${local(e.at)}"></div>`;
  }
  const sans=imp.l.some(e=>e.parts?.some(x=>!x.type&&!x.poudre)),puce=(k,v,t,on)=>`<button data-${k}="${esc(v)}" aria-pressed="${on}">${esc(t)}</button>`;
  ouvrir(`<div id="japercu"></div><h2>${imp.l.length?pl(imp.l.length,'ligne')+' à ajouter':'Rien à ajouter'}</h2>${imp.deja?`<p class="aide">${pl(imp.deja,'ligne')} déjà dans le carnet ou en double, ${imp.deja>1?'laissées':'laissée'} de côté.</p>`:''}
${sd||sh?`<div class="info fort">${[sd&&pl(sd,'ligne')+' sans date',sh&&pl(sh,'ligne')+' sans heure'].filter(Boolean).join(', ')} : vérifie-${sd+sh>1?'les':'la'} plus bas.</div>`:''}
${sd>1?`<label for="jtoutes">Date des ${sd} lignes sans date</label><input class="large" type="date" id="jtoutes" value="${local(Date.now()).slice(0,10)}">`:''}
${choixPoudre()?`<label>Quel lait en poudre ?</label><div class="puces" id="jpoudre">${poudres().map(x=>puce('jp',x,x,x==imp.poudre)).join('')}</div>`:''}
${sans?`<label>Quel lait dans les biberons sans précision ?</label><div class="puces">${['',...E.regl.laits].map(x=>puce('jl',x,x||'Ne pas préciser',x==imp.lait)).join('')}</div>`:''}
${imp.non.length?`<div class="info fort"><b>Pas compris, à noter à la main :</b><br>${imp.non.map(esc).join('<br>')}</div>`:''}<div class="apercu">${imp.l.length?'<p class="aide" style="margin:0">Touche une ligne pour changer sa date ou son heure.</p>':''}${h}</div>
<div id="jerr"></div><div class="bas"><button class="btn sec" data-f="journal">Corriger</button>${imp.l.length?'<button class="btn plein" data-f="jok">Ajouter</button>':''}</div>`);
  $('#feuille').scrollTop=haut;
}
function menuPlus(){
  const b=(a,c,n)=>`<button data-m="${a}"><i style="background:var(${c})">${ICO[a]}</i>${n}</button>`;
  ouvrir(`<h2>Noter autre chose</h2><div class="menu">${b('dodo','--c-autre',E.evts.some(enCours)?'Se réveille':'S’endort')}${b('sein','--c-lait','Tétée')}${b('medoc','--alerte-f','Médicament')}${b('temp','--pipi-f','Température')}${b('mesure','--c-deux','Poids et taille')}${b('autre','--c-autre','Événement ou rendez-vous')}</div><button class="btn sec" data-f="fermer">Fermer</button>`);
}
function basculeDodo(){
  const d=E.evts.find(enCours);fermer();
  if(d){N.noter(JSON.stringify({...d,fin:Date.now()}));rafraichir();toast('Réveillé, dodo de '+duree(Date.now()-d.at),['Modifier',()=>saisir(E.evts.find(e=>e.id==d.id))])}
  else{const at=Date.now(),id=N.noter(JSON.stringify({t:'dodo',at}));rafraichir();toast('Endormi à '+heure(at),['Modifier',()=>saisir(E.evts.find(e=>e.id==id))],['Annuler',()=>{N.supprimer(id,true);rafraichir()}])}
}
function allerAuCarnet(){fermer();onglet='carnet';decal=0;dernierRendu='';rafraichir();$('#page').scrollTop=0}
function ouvrirDepuisRappel(t){rafraichir();onglet='carnet';decal=0;dessiner();saisir({t:t=='change'?'pipi':t=='saisie'?'biberon':E.evts.find(estRepas)?.t||'biberon'})}
function toast(m,...b){const t=$('#toast');t.innerHTML='<span>'+esc(m)+'</span><span></span>';b.forEach(([n,f])=>{const x=document.createElement('button');x.textContent=n;x.onclick=()=>{t.hidden=true;f()};t.lastChild.append(x)});t.style.bottom=onglet=='carnet'?'':'70px';t.hidden=false;clearTimeout(tMinuteur);tMinuteur=setTimeout(()=>t.hidden=true,7000)}
function enregistrer(){
  if(saisie.t=='autre'){garder();validerAjout();if(!saisie.nom){saisie.ajout='nom';return saisirAutre()}delete saisie.ajout;delete saisie.saisi}
  const s=saisie,q=$('#quand').value,t=new Date(q).getTime();
  if(!q||isNaN(t))return $('#quand').focus();
  // L'heure affichée est à la minute près : on garde l'instant exact si elle n'a pas bougé
  if(q!=local(s.at))s.at=t;
  if(s.t=='autre'&&!futur(s))delete s.rap;
  if(s.t!='autre'&&s.at>Date.now()+5*MIN){let a=$('#futur');if(!a){a=document.createElement('p');a.id='futur';a.className='avis';$('#quand').after(a)}a.textContent='Cette heure est dans le futur : vérifie la date.';return}
  if(s.t=='biberon'){s.ml=parseInt($('#ml').value)||0;if(!s.ml)return $('#ml').focus()}
  if(LIRE[s.t]&&!LIRE[s.t](s))return;
  s.note=$('#note').value;
  N.noter(JSON.stringify(s));fermer();decal=Math.max(0,Math.round((jourMoins(0)-minuit(s.at))/JOUR));dernierRendu='';rafraichir();toast(futur(s)?nomDe(s)+' : '+quandRdv(s.at):nomDe(s)+' : noté à '+heure(s.at));
}
function regl(f){const r=E.regl;f(r);N.reglages(JSON.stringify(r));dernierRendu='';document.activeElement?.blur();rafraichir()}

const FN={
  exporter:()=>N.exporter(),importer:()=>N.importer(),
  rapport(){rapDate=Date.now();rapport()},imprap(){imprimer('Journal de '+pourQui(),titrePeriode(),corpsRapport())},
  journal,jlire(){imp.texte=$('#jtexte').value;if(!imp.texte.trim())return $('#jtexte').focus();Object.assign(imp,lireJournal(imp.texte));apercuJournal()},
  jok(){
    const pb=imp.l.some(tropTard)?'Une ligne est dans le futur : corrige sa date ou son heure.':choixPoudre()&&!poudres().includes(imp.poudre)?'Choisis d’abord quel lait en poudre, en haut.':'';
    if(pb){$('#jerr').innerHTML='<p class="avis" style="margin:12px 0 0">'+pb+'</p>';return $('#jerr').scrollIntoView()}
    const ids=JSON.parse(N.noterTout(JSON.stringify(imp.l.map(x=>{const{parts,cle,sansDate,sansHeure,modifie,ouvert,...e}=repasImporte(x);return e}))));imp.texte='';imp.mod={};fermer();onglet='carnet';decal=0;dernierRendu='';rafraichir();$('#page').scrollTop=0;toast(pl(ids.length,'ligne')+' ajoutée'+(ids.length>1?'s':''),['Annuler',()=>{ids.forEach(i=>N.supprimer(i,true));rafraichir()}])},
  resume,partres:()=>N.partager(texteResume()),photo:()=>N.choisirPhoto(),xphoto(){N.retirerPhoto();dernierRendu='';rafraichir()},reveil:basculeDodo,
  impres(){N.imprimer('<!doctype html><meta charset="utf-8"><style>body{font:12px sans-serif;color:#222}h1{font-size:19px}h3{margin:16px 0 4px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:5px;text-align:center}p{line-height:1.5}</style><h1>'+esc(titreResume(donneesResume()))+'</h1><p>Les '+resJours+' derniers jours, au '+new Date().toLocaleDateString('fr-FR')+'</p>'+corpsResume())},
  widget(){if(!N.poserWidget())toast('Appuie longuement sur l’écran d’accueil, puis Widgets, puis Suivi bébé.')},
  rdv(){const d=new Date();d.setDate(d.getDate()+1);d.setHours(10,0,0,0);saisir({t:'autre',at:d.getTime()})},
  tousrdv(){tousRdv=!tousRdv;dessiner()},
  cherche(){document.querySelector('[data-f=cherche]').textContent='Recherche…';dernierRendu='';N.chercherMaj()},
  majour(){if(N.installerMaj()){dernierRendu='';document.querySelectorAll('[data-f=majour]').forEach(b=>{b.textContent='Téléchargement…';b.disabled=true})}else toast("Autorise « Suivi bébé » à installer des applis, puis reviens toucher « Mettre à jour ».")},
  notif:()=>N.demanderNotif(),fermer,ok:enregistrer,test:()=>N.testRappel(),xiaomi:()=>N.demarrageAuto(),
  suppr(){const{id}=saisie,n=nomDe(saisie);N.supprimer(id,true);fermer();rafraichir();toast(n+' : supprimé',['Annuler',()=>{N.supprimer(id,false);rafraichir()}])},
  ajfixe(){const h=$('#fheure').value,type=$('#ftype').value;if(!h)return $('#fheure').focus();regl(r=>{if(!r.fixes.some(f=>f.h==h&&f.type==type))r.fixes.push({h,type,on:true});r.fixes.sort((a,b)=>a.h<b.h?-1:1)})},
  ajlait(){const l=$('#nlait').value.trim();if(!l)return $('#nlait').focus();regl(r=>{if(!r.laits.includes(l))r.laits.push(l)})},
  ajoutok(){garder();if(validerAjout())saisirAutre()},
  ajautre(){const l=$('#nautre').value.trim();if(!l)return $('#nautre').focus();regl(r=>{if(!r.autres.some(a=>a.nom==l))r.autres.push({nom:l,types:[]})});modifierAutre(E.regl.autres.findIndex(a=>a.nom==l))},
  inviter:()=>N.inviter(),regles(){N.copierRegles();toast('Règles copiées')},firebase:()=>N.ouvrirFirebase(),
  creer(){ouvrir(`<h2>Mettre en place le partage</h2><p class="aide">À faire une seule fois, avec ton compte Google. C'est gratuit.</p><ol>
<li>Ouvre Firebase et crée un projet, par exemple « suivi-bebe ».<button class="btn sec" data-f="firebase">Ouvrir Firebase</button></li>
<li>Dans le menu, ouvre <b>Realtime Database</b>, touche <b>Créer une base de données</b>, choisis la Belgique, puis le <b>mode verrouillé</b>.</li>
<li>Dans l'onglet <b>Règles</b>, remplace tout par ces règles et touche <b>Publier</b>.<button class="btn sec" data-f="regles2">Copier les règles</button></li>
<li>Dans l'onglet <b>Données</b>, copie l'adresse de la base et colle-la ici.<input class="large" type="text" id="adresse" placeholder="https://…firebasedatabase.app" autocapitalize="off" autocomplete="off" aria-label="Adresse de la base"></li></ol>
<div id="err"></div><div class="bas"><button class="btn sec" data-f="fermer">Plus tard</button><button class="btn plein" data-f="creer2">Activer</button></div>`)},
  regles2(){N.copierRegles();document.querySelector('[data-f=regles2]').textContent='Règles copiées ✓'},
  creer2(){N.creerFamille($('#adresse').value)?partageFait():erreur("Cette adresse n'est pas celle d'une base Firebase. Elle finit par firebasedatabase.app ou firebaseio.com.")},
  rejoindre(){ouvrir(`<h2>Rejoindre le carnet</h2><p>Colle ici le message d'invitation reçu de l'autre téléphone.</p><input class="large" type="text" id="invit" autocapitalize="off" autocomplete="off" aria-label="Invitation"><div id="err" style="margin-top:10px"></div><div class="bas"><button class="btn sec" data-f="fermer">Annuler</button><button class="btn plein" data-f="rejoindre2">Rejoindre</button></div>`)},
  rejoindre2(){N.rejoindre($('#invit').value)?partageFait():erreur("Invitation introuvable : copie le message en entier, avec le code qui commence par BEBE.")},
  quitter(){ouvrir(`<h2>Arrêter le partage ?</h2><p>Ce téléphone garde ce qui est déjà noté, mais ne recevra plus rien de l'autre.</p><div class="bas"><button class="btn sec" data-f="fermer">Garder</button><button class="btn dgr" data-f="quitter2">Arrêter</button></div>`)},
  quitter2(){N.quitter();fermer();rafraichir()}
};
function erreur(m){$('#err').innerHTML='<p class="avis">'+esc(m)+'</p>'}
function partageFait(){fermer();rafraichir();$('#partage')?.scrollIntoView()}

document.addEventListener('click',ev=>{
  if(ev.target.id=='voile')return fermer();
  if(ev.target.closest('#photo')){onglet='reglages';dessiner();$('#page').scrollTop=0;return}
  if(ev.target.closest('#sync')){onglet='reglages';dessiner();return $('#partage').scrollIntoView()}
  const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.o){onglet=d.o;decal=0;$('#toast').hidden=true;dessiner();$('#page').scrollTop=0}
  else if(d.a=='plus')menuPlus();
  else if(d.a=='biberon')saisir({t:E.evts.find(estRepas)?.t||'biberon'});
  else if(d.m=='dodo')basculeDodo();
  else if(d.m)saisir({t:d.m});
  else if(d.rep)saisir({t:d.rep});
  else if(d.jl!=null){imp.lait=d.jl;apercuJournal()}
  else if(d.jp!=null){imp.poudre=d.jp;apercuJournal()}
  else if(d.jo){const e=imp.l[+d.jo];e.ouvert=!e.ouvert;apercuJournal()}
  else if(d.ic)imprimerCourbe(d.ic);
  else if(d.rv){rapVue=d.rv;rapport()}
  else if(d.rn){const t=decale(periode().d,+d.rn*(rapVue=='jour'?1:7));if(t<=Date.now())rapDate=t;rapport()}
  else if(d.rj){resJours=+d.rj;resume()}
  else if(d.cv){const k=b.parentNode.dataset.choix;saisie[k]=d.cv;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b))}
  else if(d.med){$('#mnom').value=d.med;$('#deja').innerHTML=dejaDonne()}
  else if(d.pas){const i=$('#'+d.pour),dec=d.pour=='deg'?1:0,v=(parseFloat(i.value.replace(',','.'))||0)+ +d.pas;i.value=virg(Math.max(0,v),dec);if(dec)FEVRE()}
  else if(d.vn!=null){garder();if(saisie.nom!=d.vn)saisie.type='';saisie.nom=d.vn;saisie.ajout='';saisirAutre()}
  else if(d.vt!=null){garder();saisie.type=saisie.type==d.vt?'':d.vt;saisie.ajout='';saisirAutre()}
  else if(d.rap){garder();const m=+d.rap;saisie.rap=saisie.rap.includes(m)?saisie.rap.filter(x=>x!=m):[...saisie.rap,m];b.setAttribute('aria-pressed',saisie.rap.includes(m))}
  else if(d.vac){const[m,n,q]=VACCINS[+d.vac],d0=new Date(dateVaccin(m));while([0,6].includes(d0.getDay()))d0.setDate(d0.getDate()+1);const t=d0.getTime();saisir({t:'autre',nom:'Vaccin',type:n,at:t,note:q,rap:[10080,1440]})}
  else if(d.aj){garder();saisie.ajout=d.aj;saisirAutre()}
  else if(d.ma)modifierAutre(+d.ma);
  else if(d.at){const v=$('#ntype').value.trim();if(!v)return $('#ntype').focus();regl(r=>{const a=r.autres[+d.at];a.types=a.types||[];if(!a.types.includes(v))a.types.push(v)});modifierAutre(+d.at)}
  else if(d.xt){const[i,j]=d.xt.split(',').map(Number);regl(r=>r.autres[i].types.splice(j,1));modifierAutre(i)}
  else if(d.xa){regl(r=>r.autres.splice(+d.xa,1));fermer()}
  else if(d.a){const at=Date.now(),id=N.noter(JSON.stringify({t:d.a,at}));decal=0;rafraichir();toast(NOMS[d.a]+' noté à '+heure(at),['Modifier',()=>saisir(E.evts.find(e=>e.id==id))],['Annuler',()=>{N.supprimer(id,true);rafraichir()}])}
  else if(d.j){decal=Math.max(0,decal+ +d.j);dessiner()}
  else if(d.e){const e=E.evts.find(e=>e.id==d.e);if(e)saisir(e)}
  else if(d.q){const i=$('#ml');i.value=Math.max(0,Math.min(999,(parseInt(i.value)||0)+ +d.q))}
  else if(d.l!=null){saisie.lait=d.l;$('#laits').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b))}
  else if(d.t){saisie.t=d.t;$('#types').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b))}
  else if(d.xf)regl(r=>r.fixes.splice(+d.xf,1));
  else if(d.xl)regl(r=>r.laits.splice(+d.xl,1));
  else if(d.f)FN[d.f]();
});
// Un message d'erreur ne doit pas rester quand la saisie change
document.addEventListener('input',ev=>{if(ev.target.id=='mnom')$('#deja').innerHTML=dejaDonne();if(ev.target.id=='deg')FEVRE();$('#pbsaisie')?.remove();if(ev.target.id=='adresse'||ev.target.id=='invit')$('#err').textContent=''});
document.addEventListener('change',ev=>{
  const x=ev.target,d=x.dataset;
  if(d.on){regl(r=>r[d.on].on=x.checked);if(x.checked&&!E.notifOk)N.demanderNotif()}
  else if(d.min)regl(r=>r[d.min].min=+x.value);
  // Pas de redessin immédiat : il ferait perdre l'appui sur un bouton qui suit la saisie
  else if(x.id=='prenom'){E.regl.prenom=x.value.trim();N.reglages(JSON.stringify(E.regl));setTimeout(rafraichir,400)}
  else if(x.id=='moi'){N.local(JSON.stringify({moi:x.value}));E.moi=x.value}
  else if(x.id=='naissance')regl(r=>r.naissance=x.value);
  else if(d.jq){const e=imp.l[+d.jq],t=new Date(x.value).getTime();if(t){e.at=t;e.sansDate=e.sansHeure=false;imp.mod[e.cle]=t}apercuJournal()}
  else if(x.id=='jtoutes'&&x.value){const[a,m,j]=x.value.split('-').map(Number);imp.l.filter(e=>e.sansDate).forEach(e=>{const t=new Date(e.at);t.setFullYear(a,m-1,j);e.at=t.getTime();if(!e.sansHeure)e.ouvert=false;e.sansDate=false;imp.mod[e.cle]=e.at});apercuJournal()}
  else if(x.id=='quand'&&saisie?.t=='autre'){garder();saisirAutre()}
  else if(x.id=='ici'){N.local(JSON.stringify({rappelsIci:x.checked}));rafraichir()}
});
// Dans Safari, le carnet serait séparé de celui de l'appli installée : on fait installer d'abord
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1;
if(IOS&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches)document.body.className='ainstaller';
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
rafraichir();setInterval(()=>{if(onglet!='reglages')rafraichir()},20000);
