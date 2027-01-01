// Remplace la partie Android : carnet gardé sur l'iPhone, partage Firebase au même format que l'appli Android.
(()=>{
const CLE='suivi-bebe',MIN=6e4,JOUR=864e5,TYPES=['biberon','pipi','caca','deux','autre','sein','dodo','medoc','temp','mesure'];
const REGLES='{\n  "rules": {\n    "familles": {\n      "$code": {\n        ".read": "$code.matches(/^[a-z0-9]{32}$/)",\n        ".write": "$code.matches(/^[a-z0-9]{32}$/)",\n        "evts": { ".indexOn": ["maj"] }\n      }\n    }\n  }\n}';
const court=(s,n)=>String(s??'').trim().slice(0,n),ent=v=>Math.trunc(Number(v))||0,borne=(v,a,b)=>Math.max(a,Math.min(b,ent(v)));
const copie=x=>JSON.parse(JSON.stringify(x)),obj=x=>x&&typeof x=='object'&&!Array.isArray(x);
let d=null,sync={ok:false,msg:'',quand:0},compteur=0;
try{d=JSON.parse(localStorage.getItem(CLE))}catch(e){}
if(!obj(d))d={};
for(const k of['evts','sale','regl'])if(!obj(d[k]))d[k]={};
completer(d.regl);
compteur=Math.max(0,d.reglSale||0,...Object.values(d.sale));

function completer(r){
  r.prenom=court(r.prenom,30);r.naissance=/^\d{4}-\d\d-\d\d$/.test(r.naissance)?r.naissance:'';
  r.laits=Array.isArray(r.laits)?r.laits.map(x=>court(x,40)).filter(Boolean):['Lait maternel','Lait 1er âge'];
  for(const[k,on]of[['biberon',true],['change',false]])r[k]=obj(r[k])?{...r[k],on:!!r[k].on,min:ent(r[k].min)||180}:{on,min:180};
  r.autres=Array.isArray(r.autres)?r.autres.filter(a=>obj(a)&&a.nom).map(a=>({...a,nom:court(a.nom,40),types:(Array.isArray(a.types)?a.types:[]).map(x=>court(x,40))})):[{nom:'Passage sage-femme',types:[]}];
  if(ent(r.v)<3){for(const n of['Pédiatre','Médecin','Vaccin'])if(!r.autres.some(a=>a.nom==n))r.autres.push({nom:n,types:[]});r.v=3}
  if(!Array.isArray(r.fixes))r.fixes=[];
}
function sauver(){
  try{localStorage.setItem(CLE,JSON.stringify(d))}
  catch(e){setTimeout(()=>toast('Attention : plus de place sur l’iPhone, ce qui vient d’être noté risque d’être perdu.'),50)}
}
function hasard(n){const a='abcdefghijklmnopqrstuvwxyz0123456789',b=new Uint8Array(1);let s='';while(s.length<n){crypto.getRandomValues(b);if(b[0]<252)s+=a[b[0]%36]}return s}
// Mêmes contrôles que l'appli Android : ce qui vient de l'autre téléphone passe aussi par ici
function nettoyer(e){
  if(!obj(e)||!TYPES.includes(e.t)||!(ent(e.at)>0))return null;
  const r={t:e.t,at:ent(e.at)};
  if(e.t=='biberon'){r.ml=borne(e.ml,0,999);r.lait=court(e.lait,40)}
  if(e.t=='autre'){
    r.nom=court(e.nom,40);if(!r.nom)return null;
    if(court(e.type,40))r.type=court(e.type,40);
    const p=(Array.isArray(e.rap)?e.rap:[]).slice(0,5).map(ent).filter(x=>x>0&&x<=43200);if(p.length)r.rap=p;
  }
  if(e.t=='sein'){r.cote=e.cote=='g'||e.cote=='d'?e.cote:'2';r.dur=borne(e.dur,0,180)}
  if(e.t=='dodo'&&ent(e.fin)>0){if(e.fin<e.at||e.fin>e.at+JOUR)return null;r.fin=ent(e.fin)}
  if(e.t=='medoc'){r.nom=court(e.nom,40);if(!r.nom)return null;if(court(e.dose,60))r.dose=court(e.dose,60)}
  if(e.t=='temp'){if(!(ent(e.deg)>=300&&ent(e.deg)<=450))return null;r.deg=ent(e.deg)}
  if(e.t=='mesure'){for(const[k,m]of[['poids',40000],['taille',1500],['pc',700]])if(borne(e[k],0,m))r[k]=borne(e[k],0,m);if(!(r.poids||r.taille||r.pc))return null}
  if(court(e.note,300))r.note=court(e.note,300);
  if(court(e.par,30))r.par=court(e.par,30);
  if(e.suppr)r.suppr=true;
  return r;
}
const salir=id=>{d.sale[id]=++compteur},salirRegl=()=>{d.reglSale=++compteur};
const nouvelId=()=>Date.now().toString(36)+hasard(6),photoId=()=>d.photo?.id||0;
const COMPTE={biberon:['biberon','sein'],change:['pipi','caca','deux']};
function prevu(k){
  if(!d.regl[k].on)return 0;
  let m=0;for(const e of Object.values(d.evts))if(!e.suppr&&COMPTE[k].includes(e.t)&&e.at<=Date.now()+MIN&&e.at>m)m=e.at;
  return m?m+Math.max(15,d.regl[k].min)*MIN:0;
}
function hote(s){const m=String(s).toLowerCase().match(/([a-z0-9-]+\.(?:[a-z0-9-]+\.)?(?:firebasedatabase\.app|firebaseio\.com))/);return m&&m[1]}
function lier(h,code,createur){
  Object.assign(d,{base:'https://'+h,code,depuis:0});
  Object.keys(d.evts).forEach(salir);
  if(createur){salirRegl();d.photoSale=!!d.photo}else{delete d.reglSale;delete d.photoSale}
  sync={ok:false,msg:'',quand:0};sauver();syncer();
}

/* ---- Partage ---- */
async function http(m,u,corps){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
  try{
    const r=await fetch(u,{method:m,body:corps,signal:c.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}),x=await r.text();
    if(!r.ok)throw{code:r.status,texte:x};
    return JSON.parse(x);
  }finally{clearTimeout(t)}
}
async function synchroniser(){
  const code=d.code,base=d.base,u=base+'/familles/'+code+'/',sv={'.sv':'timestamp'},parti=()=>d.code!=code||d.base!=base;
  const pris={...d.sale},envoi={};
  for(const id in pris)if(d.evts[id])envoi[id]={...d.evts[id],maj:sv};
  if(Object.keys(envoi).length){
    await http('PATCH',u+'evts.json',JSON.stringify(envoi));if(parti())return;
    for(const id in envoi)if(d.sale[id]==pris[id])delete d.sale[id];
    sauver();
  }
  if(d.photoSale){const p=photoId();await http('PUT',u+'photo.json',JSON.stringify(d.photo||null));if(parti())return;if(photoId()==p)delete d.photoSale;sauver()}
  const rs=d.reglSale||0,regl=await http(rs?'PUT':'GET',u+'reglages.json',rs?JSON.stringify({...d.regl,maj:sv}):undefined);
  if(parti())return;
  let depuis=d.depuis||0;
  const evts=await http('GET',u+'evts.json?orderBy=%22maj%22&startAt='+depuis);
  if(parti())return;
  if(rs&&d.reglSale==rs)delete d.reglSale;
  if(obj(regl)&&!d.reglSale&&regl.maj!=d.regl.maj){
    // Firebase n'enregistre pas les listes vides
    regl.laits=regl.laits||[];if(ent(regl.v)>=2)regl.autres=regl.autres||[];
    completer(regl);d.regl=regl;
  }
  for(const id in obj(evts)?evts:{}){
    const e=evts[id],maj=ent(e?.maj);depuis=Math.max(depuis,maj);
    if(d.sale[id]||d.evts[id]?.maj==maj)continue;
    const n=nettoyer(e);if(n)d.evts[id]={...n,maj};
  }
  d.depuis=depuis;
  const p=ent(d.regl.photo);
  if(!p&&d.photo&&!d.photoSale)delete d.photo;
  sync={ok:true,msg:'',quand:Date.now()};sauver();
  if(p&&p!=photoId()&&!d.photoSale){
    const x=await http('GET',u+'photo.json');
    if(!parti()&&!d.photoSale&&obj(x)&&x.id==p&&typeof x.data=='string'&&x.data.length<400000&&/^[A-Za-z0-9+/=]+$/.test(x.data)){d.photo={id:p,data:x.data};sauver()}
  }
}
let enCours=false,encore=false;
async function syncer(){
  if(!d.base)return;
  if(enCours){encore=true;return}
  enCours=true;const code=d.code;
  try{await synchroniser()}
  catch(e){
    if(d.code==code)sync={...sync,ok:false,msg:!e.code||e instanceof DOMException?'Pas de connexion.':e.code==401||e.code==403?'Accès refusé : les règles Firebase ne sont pas en place.':e.code==400&&/ndex/.test(e.texte)?'Règles Firebase incomplètes : recopiez-les en entier.':e.code==404?'Base introuvable : vérifiez l’adresse Firebase.':'Le serveur a répondu une erreur ('+e.code+').'};
  }
  enCours=false;rafraichir();
  if(encore){encore=false;syncer()}
}
let tSync;const bientot=()=>{clearTimeout(tSync);tSync=setTimeout(syncer,300)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){rafraichir();syncer()}});
addEventListener('online',syncer);addEventListener('load',syncer);
setInterval(()=>{if(!document.hidden)syncer()},20000);

async function copier(t){try{await navigator.clipboard.writeText(t);return true}catch(e){return false}}
async function partager(t){
  if(navigator.share)try{await navigator.share({text:t});return}catch(e){if(e.name=='AbortError')return}
  toast(await copier(t)?'Texte copié : colle-le dans un message.':'Partage impossible sur ce téléphone.');
}
// Il faut garder la main sur le champ de fichier, sinon Safari peut l'oublier avant la réponse
let champ;
function choisir(accept,f){champ=document.createElement('input');champ.type='file';if(accept)champ.accept=accept;champ.onchange=()=>champ.files[0]&&f(champ.files[0]);champ.click()}

window.Natif={
  etat(){
    const evts=[];for(const id in d.evts)if(!d.evts[id].suppr)evts.push({...d.evts[id],id});
    return JSON.stringify({evts,regl:d.regl,moi:d.moi||'',rappelsIci:true,prevus:{biberon:prevu('biberon'),change:prevu('change')},lie:!!d.base,photo:photoId(),notifOk:true,xiaomi:false,maj:{},sync:{...sync,attente:Object.keys(d.sale).length+(d.reglSale?1:0)}});
  },
  noter(s){
    const e=JSON.parse(s),a=e.id&&d.evts[e.id],id=a?e.id:nouvelId(),n=nettoyer({...e,par:a?a.par:d.moi});
    if(!n)return'';d.evts[id]=n;salir(id);sauver();bientot();return id;
  },
  noterTout(s){const ids=[];for(const e of JSON.parse(s)){const n=nettoyer({...e,par:d.moi});if(n){const id=nouvelId();d.evts[id]=n;salir(id);ids.push(id)}}sauver();bientot();return JSON.stringify(ids)},
  supprimer(id,oui){const e=d.evts[id];if(!e)return;if(oui)e.suppr=true;else delete e.suppr;salir(id);sauver();bientot()},
  reglages(s){const r=JSON.parse(s);completer(r);delete r.maj;r.v=3;d.regl=r;salirRegl();sauver();bientot()},
  local(s){const x=JSON.parse(s);if('moi'in x)d.moi=court(x.moi,30);sauver()},
  photo:()=>d.photo?.data||'',
  poserPhoto(b){const id=b?Date.now():0;if(b)d.photo={id,data:b};else delete d.photo;d.photoSale=true;d.regl.photo=id;salirRegl();sauver();bientot()},
  retirerPhoto(){this.poserPhoto('')},
  choisirPhoto(){choisir('image/*',f=>{
    const u=URL.createObjectURL(f),i=new Image();
    i.onerror=()=>{URL.revokeObjectURL(u);toast('Cette photo n’a pas pu être lue. Essaie avec une autre.')};
    i.onload=()=>{const m=Math.min(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas');c.width=c.height=320;c.getContext('2d').drawImage(i,(i.naturalWidth-m)/2,(i.naturalHeight-m)/2,m,m,0,0,320,320);URL.revokeObjectURL(u);this.poserPhoto(c.toDataURL('image/jpeg',.8).split(',')[1]);rafraichir()};
    i.src=u;
  })},
  partager,
  imprimer(h){
    // Safari imprime la page elle-même : on y glisse le document, et la feuille de style cache le reste
    const x=new DOMParser().parseFromString(h,'text/html'),z=document.getElementById('papier');
    z.innerHTML=x.body.innerHTML;setTimeout(()=>print(),50);
  },
  creerFamille(a){const h=hote(a);if(!h)return false;lier(h,hasard(32),true);return true},
  rejoindre(t){const m=String(t).match(/BEBE:([a-z0-9]{32}):([A-Za-z0-9.-]+)/),h=m&&hote(m[2]);if(!h)return false;lier(h,m[1],false);return true},
  quitter(){delete d.base;delete d.code;delete d.depuis;sync={ok:false,msg:'',quand:0};sauver()},
  inviter(){if(d.base)partager('Pour rejoindre le carnet de bébé.\nSur iPhone, installe l’appli depuis Safari : '+location.href.split(/[?#]/)[0]+'\nPuis, dans Réglages > Rejoindre, colle ce message :\nBEBE:'+d.code+':'+d.base.replace('https://',''))},
  copierRegles(){copier(REGLES).then(ok=>{if(!ok)toast('La copie a été refusée. Réessaie.')})},
  ouvrirFirebase(){window.open('https://console.firebase.google.com/','_blank','noopener')},
  syncer,
  async exporter(){
    const nom='carnet-bebe-'+new Date().toLocaleDateString('sv')+'.json',f=new File([JSON.stringify({suiviBebe:1,evts:d.evts,regl:d.regl,photo:d.photo})],nom,{type:'application/json'});
    if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name=='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  },
  importer(){choisir('',async f=>{
    let x;try{x=JSON.parse(await f.text())}catch(e){}
    if(!x?.suiviBebe||!obj(x.evts))return toast('Ce fichier n’est pas une sauvegarde de Suivi bébé.');
    // On n'ajoute que ce qui manque : rien de ce qui est déjà noté n'est remplacé
    let n=0;for(const id in x.evts)if(/^[a-z0-9]{8,40}$/.test(id)&&!d.evts[id]){const e=nettoyer(x.evts[id]);if(e){d.evts[id]=e;salir(id);if(!e.suppr)n++}}
    if(!d.base&&obj(x.regl)){completer(x.regl);delete x.regl.maj;const p=x.photo;if(p?.id&&p.id==x.regl.photo&&/^[A-Za-z0-9+/=]+$/.test(p.data))d.photo={id:p.id,data:p.data};else delete x.regl.photo;d.regl=x.regl}
    sauver();bientot();dernierRendu='';rafraichir();toast(n?pl(n,'ligne')+' récupérée'+(n>1?'s':'')+'.':'Tout était déjà dans le carnet.');
  })}
};
navigator.storage?.persist?.().catch(()=>{});
})();
