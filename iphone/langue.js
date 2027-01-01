// Premier écran : langue, puis tuto d'installation (dans Safari) ou carnet (dans l'appli)
(()=>{
const CLE='suivi-bebe-langue',$=s=>document.querySelector(s),b=document.body;
let l='';try{l=localStorage.getItem(CLE)}catch(e){}
if(l!='fr'&&l!='en')l='';
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1;
const safari=IOS&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches;
window.choisirLangue=()=>{b.className='choix'};
document.querySelectorAll('[data-langue]').forEach(x=>x.onclick=()=>{try{localStorage.setItem(CLE,x.dataset.langue)}catch(e){}location.reload()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(!l)return;
document.documentElement.lang=l;
if(safari){b.className='ainstaller';return tuto(l=='en')}
if(l=='en'){
  const T={Biberon:'Bottle',Pipi:'Pee',Caca:'Poop','Les deux':'Both',Plus:'More',Carnet:'Log',Bilan:'Summary','Réglages':'Settings'};
  document.querySelectorAll('#actions button,nav button').forEach(x=>{const t=x.lastChild;t.nodeValue=T[t.nodeValue.trim()]||t.nodeValue});
  $('#photo').setAttribute('aria-label','Baby’s photo');
}
b.className='';
for(const f of['natif','app']){const s=document.createElement('script');s.src=f+'-'+l+'.js';s.async=false;b.append(s)}

function tuto(en){
  const f=(a,c)=>en?c:a;
  const part='<svg viewBox="0 0 24 24"><path d="M12 15V3.5M8 7l4-4 4 4M7.5 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.500h12a1.500 1.500 0 0 0 1.500-1.500v-7a1.500 1.500 0 0 0-1.500-1.500h-1.500"/></svg>';
  const plus='<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/></svg>';
  const pas=[
    [f('En bas de Safari, touche <b>•••</b>. Si tu vois déjà le carré avec une flèche, passe à l’étape 2.','At the bottom of Safari, tap <b>•••</b>. If you already see the square with an arrow, go to step 2.'),`<div class="t-barre"><span>‹</span><span class="t-adr">jehanlol17.github.io</span><span class="t-vise">•••</span></div>`],
    [f('Touche <b>Partager</b>.','Tap <b>Share</b>.'),`<div class="t-rang t-vise">${part}<span>${f('Partager','Share')}</span></div>`],
    [f('Fais défiler la liste et touche <b>Sur l’écran d’accueil</b>. Si tu ne le vois pas, touche d’abord <b>En voir plus</b>.','Scroll down the list and tap <b>Add to Home Screen</b>. If you don’t see it, tap <b>View More</b> first.'),`<div class="t-rang t-vise">${plus}<span>${f('Sur l’écran d’accueil','Add to Home Screen')}</span></div>`],
    [f('Si l’option <b>web app</b> apparaît, laisse-la activée. Puis touche <b>Ajouter</b>, en haut à droite.','If the <b>Open as Web App</b> option appears, leave it on. Then tap <b>Add</b>, at the top right.'),`<div class="t-rang"><img src="icone-180.png" alt=""><span>Suivi bébé</span><b class="t-ok t-vise">${f('Ajouter','Add')}</b></div>`],
    [f('C’est fini. Ferme Safari et ouvre <b>Suivi bébé</b> depuis ton écran d’accueil. L’appli te redemandera la langue une fois.','All done. Close Safari and open <b>Suivi bébé</b> from your Home Screen. The app will ask for the language once more.'),`<div class="t-accueil"><i></i><i></i><span><img src="icone-180.png" alt="">Suivi bébé</span><i></i></div>`]];
  $('#installer').innerHTML=`<img class="logo" src="icone-180.png" alt=""><h1>${f('Mets <b>Suivi bébé</b> sur ton écran d’accueil','Put <b>Suivi bébé</b> on your Home Screen')}</h1><p>${f('Une minute, sans App Store. Ensuite, elle s’ouvre comme une vraie appli.','One minute, no App Store. After that, it opens like a real app.')}</p>
<ol>${pas.map(([t,d])=>`<li><p>${t}</p><div class="t-dessin" aria-hidden="true">${d}</div></li>`).join('')}</ol>
<p class="aide">${f('Tu es arrivé ici depuis Messenger ou Instagram ? Copie le lien et ouvre-le dans Safari.','Did you get here from Messenger or Instagram? Copy the link and open it in Safari.')}</p>
<button class="btn sec" id="lien">${f('Copier le lien','Copy the link')}</button><button class="btn sec" id="autrelangue">${f('🇬🇧 English','🇫🇷 Français')}</button>
<p class="aide">${f('Ce que tu notes reste sur ton iPhone, sauf si tu actives le partage avec l’autre parent.','What you log stays on your iPhone, unless you turn on sharing with the other parent.')}</p>`;
  $('#lien').onclick=async e=>{let ok=true;try{await navigator.clipboard.writeText(location.href.split(/[?#]/)[0])}catch(x){ok=false}e.target.textContent=ok?f('Lien copié ✓','Link copied ✓'):f('Copie refusée : copie l’adresse en haut.','Copy refused: copy the address yourself.')};
  $('#autrelangue').onclick=()=>{try{localStorage.setItem(CLE,en?'fr':'en')}catch(e){}location.reload()};
}
})();
