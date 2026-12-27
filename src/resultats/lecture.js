// Lecture des scoreboards collés (HLTV, OpenDota, VLR…)
import { LOL_CHAMPS } from "../donnees/reglages.js";
import { cutNorm, teamKey } from "../logique/calculs.js";
import { BET_ALIAS } from "../composants/logos.jsx";

// ── Coller un scoreboard (texte copié ou capture d'écran HLTV / vlr) → kills + HS ──
export let _tessP=null;export const loadTess=()=>_tessP||(_tessP=new Promise((ok,ko)=>{if(window.Tesseract)return ok(window.Tesseract);const sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";sc.onload=()=>ok(window.Tesseract);sc.onerror=()=>{_tessP=null;ko(new Error("lecture d'image indisponible"));};document.head.appendChild(sc);}));
// stats avancées LoL (Liquipedia) : K/D/A, KP %, CS, Gold, Damage
export function advOf(seg,vv){const o={d:+vv[2],a:+vv[3]};let tail=seg.slice(vv.index+vv[0].length,vv.index+vv[0].length+160);const nx=tail.search(/KDA|\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{1,2}/i);if(nx>=0)tail=tail.slice(0,nx);
 const kp=tail.match(/KP%?\s*([\d.]+)\s*%/i);if(kp)o.kp=+kp[1];const cs=tail.match(/\bCS\s*(\d{1,4})\b/i);if(cs)o.cs=+cs[1];
 const gd=tail.match(/Gold\s*([\d.]+)\s*(k)?/i);if(gd)o.gold=Math.round(+gd[1]*(gd[2]?1000:1));const dm=tail.match(/Damage\s*([\d,]+)/i);if(dm)o.dmg=+dm[1].replace(/,/g,"");return o;}
// lignes « Nom Champion KDA k/d/a » du collage (pour les joueurs que l'app n'a pas reconnus)
// HLTV : pseudo avec espace (« enkay J ») sur sa ligne juste avant « 0 : 5 » → espace remplacé par « ~ » pour le lire d'un bloc
export const hltvJoin=t=>String(t||"").replace(/(^|\n)([^\n\t]{1,24}?)[ \u00a0]+([^\n\t]{1,12})(?=\r?\n\s*\d{1,2}\s*:\s*\d{1,2}\s)/g,(m,a,b,c)=>/^\d|%|:/.test(b+c)?m:a+b.replace(/[ \u00a0]+/g,"~")+"~"+c);
export function boardRows(txt){txt=hltvJoin(txt);const flat=" "+String(txt).replace(/[\u2018\u2019\u02BC]/g,"'").replace(/[\u00A0\u2000-\u200D\uFEFF]/g," ").replace(/\]\((?:[^()]|\([^)]*\))*\)/g," ").replace(/[\[\]]/g," ").replace(/\s+/g," ")+" ";const out=[];let m;
 // LoL (Liquipedia) : Nom Champion KDA k/d/a …
 const re=/KDA\s+(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})/g;
 const CH=(typeof LOL_CHAMPS!=="undefined"?LOL_CHAMPS:[]).slice().sort((a,b)=>b.length-a.length);
 let prevEnd=0;
 // Liquipedia met aussi les noms des objets (images) entre le champion et « KDA » : on cherche le DERNIER champion depuis la ligne précédente
 while((m=re.exec(flat))){const win=flat.slice(Math.max(prevEnd,m.index-400),m.index);const wl=win.toLowerCase().replace(/precision|domination|sorcery|inspiration|resolve|conqueror|electrocute|arcane comet|first strike|grasp of the undying|aftershock|guardian|phase rush|summon aery|lethal tempo|fleet footwork|hail of blades|dark harvest|glacial augment|unsealed spellbook/g,x=>" ".repeat(x.length));prevEnd=m.index+m[0].length;
  let ch=null,at=-1;CH.forEach(x=>{const q=x.toLowerCase();let i=wl.lastIndexOf(q);while(i>=0){const nx=wl[i+q.length]||" ";if(!/[a-z]/.test(nx)||i+q.length===wl.length)break;i=wl.lastIndexOf(q,i-1);}if(i>at||(i===at&&ch&&x.length>ch.length)){at=i;ch=x;}});
  const before=(at>=0?win.slice(0,at):win).trim();const name=(before.split(" ").pop()||"").replace(/[^A-Za-z0-9_.\-]/g,"");if(!name)continue;
  const seg=flat.slice(m.index,m.index+260);const vv=seg.match(/(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})/);
  out.push({name,k:cutNorm(name),champ:ch||"",kills:m[1],ctx:cutNorm(before).slice(-20),adv:vv?advOf(seg,vv):null});}
 // Valorant (vlr.gg) : Nom TAG rating ACS K/D/A +/- KAST ADR HS%
 const rv=/([A-Za-z0-9_.\-]{2,20})\s+[A-Za-z0-9]{2,5}\s+(\d\.\d{2})\s+(\d{2,3})\s+(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})\s+[+\-]?\d+\s+(\d{1,3})%\s+(\d{2,3})\s+(\d{1,3})%/g;
 while((m=rv.exec(flat)))out.push({name:m[1],k:cutNorm(m[1]),kills:m[4],adv:{rating:+m[2],acs:+m[3],d:+m[5],a:+m[6],kast:+m[7],adr:+m[8],hsp:+m[9]}});
 // CS2 (HLTV) : Nom K:D MKs KAST% 1vsX K (hs) A (f) D (t) ADR Swing Rating
 const rh=/([A-Za-z0-9_.\-~]{2,24})\s+\d{1,2}\s*:\s*\d{1,2}\s+\d+\s+([\d.]+)%\s+\d+\s+(\d{1,2})\s*\((\d{1,2})\)\s+(\d{1,2})\s*\(\d{1,2}\)\s+(\d{1,2})\s*\(\d{1,2}\)\s+([\d.]+)\s+[+\-]?[\d.]+%\s+([\d.]+)/g;
 while((m=rh.exec(flat)))out.push({name:m[1].replace(/~/g," "),k:cutNorm(m[1]),kills:m[3],hs:m[4],adv:{kast:+m[2],a:+m[5],d:+m[6],adr:+m[7],rating:+m[8]}});
 return out;}
// Dotabuff (Dota 2) : une ligne par joueur « Lane  Joueur  K  D  A  NET … », le héros 2 lignes au-dessus
// nom d'équipe Dotabuff → A ou B (« PARIVISION » = Vision, « Yellow Submarine » = YeS ; Dotabuff écrit souvent le nom 2 fois)
export function dbTeam(h,A,B){let w=String(h||"").trim();const hh=w.length/2;if(w.length%2===0&&w.slice(0,hh)===w.slice(hh))w=w.slice(0,hh);const c=cutNorm(w);if(!c)return null;
 const ini=w.split(/\s+/).filter(Boolean).map(x=>x[0]).join("").toLowerCase();
 const ok=t=>{const x=cutNorm(t);if(!x)return false;return x===c||teamKey(t)===teamKey(w)||(Math.min(x.length,c.length)>=3&&(c.includes(x)||x.includes(c)))||(ini.length>=2&&x===ini)||(x.length<=4&&ini.length>=2&&x.replace(/[^a-z]/g,"")===ini);};
 const a=ok(A),b=ok(B);return a&&!b?A:b&&!a?B:null;}
// en-tête Dotabuff « 1832:3247 » = score 18, durée 32:32, score 47 (équipe du 1er tableau à gauche)
export function dbScore(t){const L=String(t||"").split(/\r?\n/).map(x=>x.trim());const i=L.findIndex(x=>/Victory!/.test(x));if(i<0)return null;const l=L[i+1]||"";
 const m=l.match(/^(\d{1,3}?)([1-9]\d?:\d{2}:\d{2})(\d{1,3})$/)||l.match(/^(\d{1,3}?)(\d{1,2}:\d{2})(\d{1,3})$/);return m?{l:+m[1],r:+m[3],dur:m[2]}:null;}
export function parseDotabuff(txt,roster,A,B){const L=String(txt).split(/\r?\n/);const out={};const keys=[];let curT=null;
 const teamOfHdr=h=>dbTeam(h,A,B);[A,B].forEach(t=>Object.entries(roster[t]||{}).forEach(([k,n])=>keys.push({k,n:cutNorm(n)})));
 const strip=x=>cutNorm(String(x).replace(/^[^.\s]{1,12}\./,""));
 const usedT=[];L.forEach((l,i)=>{if(/^Hero\tR\tL\tPlayer/.test(l)){curT=teamOfHdr(L[i-1]);if(!curT&&usedT.length===1)curT=usedT[0]===A?B:A;if(curT)usedT.push(curT);return;}const m=l.match(/^\s*(?:Top|Middle|Mid|Bottom|Jungle|Roaming|Off|Safe)[^\t]*\t([^\t]+)\t(\d+|-)\t(\d+|-)\t(\d+|-)\t/i);if(!m)return;
  const raw=m[1].trim();const a=strip(raw),b=cutNorm(raw);const hit=!a&&!b?null:keys.find(x=>x.n&&(x.n===a||x.n===b))||keys.find(x=>x.n.length>=3&&a.length>=3&&(a.startsWith(x.n)||x.n.startsWith(a)));   /* pseudo vide (japonais, « ~ ») ou trop court : jamais relié au hasard */
  let hero="";for(let j=i-1;j>=Math.max(0,i-7);j--){if(/^\d{1,2}$/.test((L[j]||"").trim())){hero=(L[j+1]||"").trim();break;}}if(!hero)hero=(L[i-2]||"").trim();/* niveau (« 24 ») puis le héros ; Lone Druid a « Summon Spirit Bear / D » en plus */const o={k:m[2]==="-"?"0":m[2],h:"",d:m[3]==="-"?"0":m[3],as:m[4]==="-"?"0":m[4]};if(hero&&!/^\d+$/.test(hero)&&hero.length<30)o.c=hero;
  {const ab=BET_ALIAS[b||raw.toLowerCase().replace(/\s+/g,"")];if(!hit&&ab){const ak=keys.find(x=>x.k===ab||x.n===ab);if(ak){out[ak.k]=o;return;}}}
  if(!hit){o.raw=raw;o.t=curT;o.blk=usedT.length;}
  out[hit?hit.k:"?"+raw]=o;});
 if(usedT.length===1){const other=usedT[0]===A?B:A;Object.values(out).forEach(o=>{if(o.raw&&!o.t)o.t=other;});}
 return out;}
// OpenDota (page du match copiée) : « Yellow Submarine - Overview », pseudo, rang, POS, niveau, puis « K D A LH / DN … »
export function isOpenDota(t){return /- Overview\s*\n(?:\s*Winner\s*\n)?\s*Player\s*\n\s*POS/.test(String(t));}
export const OD_RANK=/^(immortal|divine|ancient|legend|archon|crusader|guardian|herald|uncalibrated|unranked)$/i;
export function parseOpenDota(txt,roster,A,B){const L=String(txt).split(/\r?\n/).map(x=>x.replace(/\u00a0/g," "));const out={};const keys=[];[A,B].forEach(t=>Object.entries(roster[t]||{}).forEach(([k,n])=>keys.push({k,n:cutNorm(n)})));
 const hd=[];let curT=null;
 L.forEach((l,i)=>{const h=l.match(/^\s*(.+?)\s+-\s+Overview\s*$/);if(h){curT=dbTeam(h[1],A,B);hd.push({t:curT,win:/^\s*Winner\s*$/.test(L[i+1]||"")});return;}
  const m=l.match(/^\s*(\d+|-)\t(\d+|-)\t(\d+|-)\t\d+\t\/\t/);if(!m)return;
  let j=i-1,raw="";while(j>=0&&j>i-8){const x=L[j].trim();if(!x||/^\d+\s*$/.test(x)||OD_RANK.test(x)){j--;continue;}raw=x;break;}
  if(!raw)return;const a=cutNorm(raw);const rawK=a||raw.toLowerCase().replace(/\s+/g,"");
  // colonne POS d'OpenDota (1 à 5) : 1re ligne chiffre entre le pseudo et la ligne K/D/A
  let pos=null;for(let q=j+1;q<i;q++){const x=L[q].trim();if(/^[1-5]$/.test(x)){pos=+x;break;}}
  const o={k:m[1]==="-"?"0":m[1],h:"",d:m[2]==="-"?"0":m[2],as:m[3]==="-"?"0":m[3],...(pos?{pos}:{})};
  let hit=a?keys.find(x=>x.n===a)||keys.find(x=>x.n.length>=3&&a.length>=3&&(a.startsWith(x.n)||x.n.startsWith(a))):null;
  if(!hit&&BET_ALIAS[rawK])hit=keys.find(x=>x.k===BET_ALIAS[rawK]||x.n===BET_ALIAS[rawK]);
  if(hit){out[hit.k]=o;return;}o.raw=raw;o.t=curT;out["?"+raw]=o;});
 // une seule équipe reconnue → l'autre section est l'autre équipe
 const known=hd.filter(x=>x.t).map(x=>x.t);if(known.length===1){const other=known[0]===A?B:A;hd.forEach(x=>{if(!x.t)x.t=other;});Object.values(out).forEach(o=>{if(o.raw&&!o.t)o.t=other;});}
 return out;}
// score officiel + vainqueur : les 2 premiers nombres seuls (avant / après la durée) = équipe du 1er tableau / du 2e
export function odMeta(txt,A,B){const L=String(txt).split(/\r?\n/).map(x=>x.trim());const hd=[];L.forEach((l,i)=>{const h=l.match(/^(.+?)\s+-\s+Overview$/);if(h)hd.push({t:dbTeam(h[1],A,B),win:L[i+1]==="Winner"});});
 if(hd.length===2){if(!hd[0].t&&hd[1].t)hd[0].t=hd[1].t===A?B:A;if(!hd[1].t&&hd[0].t)hd[1].t=hd[0].t===A?B:A;}
 const top=L.slice(0,12);const di=top.findIndex(x=>/^\d{1,2}:\d{2}(:\d{2})?$/.test(x));let l=null,r=null;
 if(di>0){for(let k=di-1;k>=0;k--)if(/^\d{1,3}$/.test(top[k])){l=+top[k];break;}for(let k=di+1;k<top.length;k++)if(/^\d{1,3}$/.test(top[k])){r=+top[k];break;}}
 const w=(hd.find(x=>x.win)||{}).t||"";return {win:w,kills:hd.length===2&&hd[0].t&&hd[1].t&&l!=null&&r!=null?{[hd[0].t]:l,[hd[1].t]:r}:null};}
// API OpenDota (gratuite) : un ID de match (ou le lien opendota / dotabuff / stratz) → tout le scoreboard, héros compris
export let OD_HEROES=null;
export async function fetchOpenDota(id,roster,A,B){
 const j=await (await fetch("https://api.opendota.com/api/matches/"+id)).json();if(!j||!Array.isArray(j.players))throw new Error(j&&j.error?j.error:"match introuvable");
 if(!OD_HEROES){try{const h=await (await fetch("https://api.opendota.com/api/heroes")).json();OD_HEROES={};(h||[]).forEach(x=>OD_HEROES[x.id]=x.localized_name);}catch(e){OD_HEROES={};}}
 const keys=[];[A,B].forEach(t=>Object.entries(roster[t]||{}).forEach(([k,n])=>keys.push({k,n:cutNorm(n)})));
 const rN=(j.radiant_team&&(j.radiant_team.name||j.radiant_team.tag))||"",dN=(j.dire_team&&(j.dire_team.name||j.dire_team.tag))||"";
 let rT=dbTeam(rN,A,B),dT=dbTeam(dN,A,B);if(rT&&!dT)dT=rT===A?B:A;if(dT&&!rT)rT=dT===A?B:A;
 const out={};j.players.forEach(p=>{const raw=String(p.name||p.personaname||("Joueur "+(p.account_id||p.player_slot))).trim();const a=cutNorm(raw);const acc=p.account_id?"acc"+p.account_id:"";
  let hit=(acc&&BET_ALIAS[acc]&&keys.find(x=>x.k===BET_ALIAS[acc]))||(a?keys.find(x=>x.n===a)||keys.find(x=>x.n.length>=3&&a.length>=3&&(a.startsWith(x.n)||x.n.startsWith(a))):null)||(BET_ALIAS[a]&&keys.find(x=>x.k===BET_ALIAS[a]));
  const o={k:String(p.kills||0),h:"",d:String(p.deaths||0),as:String(p.assists||0)};const hero=OD_HEROES&&OD_HEROES[p.hero_id];if(hero)o.c=hero;
  if(hit){out[hit.k]=o;}else{o.raw=raw;o.acc=acc;o.t=p.isRadiant!=null?(p.isRadiant?rT:dT):(p.player_slot<128?rT:dT);out["?"+raw+(acc||"")]=o;}});
 const win=j.radiant_win==null?"":(j.radiant_win?rT:dT)||"";const kills=rT&&dT?{[rT]:j.radiant_score,[dT]:j.dire_score}:null;
 return {out,win,kills,radiant:rT,dur:j.duration||null};}
export function isDotabuff(t){return /Lane Outcome|Hero\tR\tL\tPlayer/.test(String(t));}
// Plusieurs games Dotabuff collés d'un coup : on coupe à chaque « X Victory! » (Dotabuff écrit le nom 2 fois : « GamerLegionGamerLegion Victory! »)
export function dotaGames(t){const s=String(t||"");const re=/([^\n,]*?)\s*Victory!/g;const hits=[];let m;while((m=re.exec(s))){let w=m[1].trim();const h=w.length/2;if(w.length%2===0&&w.slice(0,h)===w.slice(h))w=w.slice(0,h);hits.push({pos:m.index,win:w});}
 if(!hits.length)return [{text:s,win:""}];return hits.map((h,j)=>({text:s.slice(h.pos,j+1<hits.length?hits[j+1].pos:s.length),win:h.win}));}
// STRATZ (Dota 2) : « K / D / A », valeur nette, puis le pseudo (sous la stat)
export function parseStratz(txt,roster,A,B){const t=String(txt).replace(/\]\([^)]*\)/g,"").replace(/[\[\]]/g,"").replace(/\u00a0/g," ");const keys=[];[A,B].forEach(tm=>Object.entries(roster[tm]||{}).forEach(([k,n])=>keys.push({k,n:cutNorm(n)})));
 const out={};const re=/(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\n\s*(\d{1,3}(?:[ ,.]\d{3})?)\s*\n\s*([^\n]+)/g;let m;
 while((m=re.exec(t))){const raw=m[5].trim();const a=cutNorm(raw.replace(/^[^.\s]{1,12}\./,""));const hit=keys.find(x=>x.n===a)||keys.find(x=>x.n.length>=3&&a.length>=3&&(a.startsWith(x.n)||x.n.startsWith(a)));
  out[hit?hit.k:"?"+raw]={k:m[1],h:"",d:m[2],as:m[3]};}
 return out;}
export function isStratz(t){return /stratz\.com|Confrontation/i.test(String(t))||/\d\s*\n\s*\/\s*\n\s*\d+\s*\n\s*\/\s*\n/.test(String(t));}
export function parseBoard(txt,roster,A,B){if(isOpenDota(txt)){const d=parseOpenDota(txt,roster,A,B);const o={};Object.entries(d).forEach(([k,v])=>{if(!k.startsWith("?"))o[k]=v;});if(Object.keys(o).length)return o;}if(isStratz(txt)){const d=parseStratz(txt,roster,A,B);const o={};Object.entries(d).forEach(([k,v])=>{if(!k.startsWith("?"))o[k]=v;});if(Object.keys(o).length)return o;}if(isDotabuff(txt)){const d=parseDotabuff(txt,roster,A,B);const o={};Object.entries(d).forEach(([k,v])=>{if(!k.startsWith("?"))o[k]=v;});if(Object.keys(o).length)return o;}const flat=" "+String(txt).replace(/\]\((?:[^()]|\([^)]*\))*\)/g," ").replace(/[\[\]]/g," ").replace(/[\r\n\t]+/g," ").replace(/\s+/g," ")+" ";const low=flat.toLowerCase();const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const hits=[];[A,B].forEach(t=>Object.entries(roster[t]).forEach(([k,n])=>{const nm=String(n).toLowerCase();const tries=[nm,nm.replace(/0/g,"o"),nm.slice(0,6),nm.slice(0,4)].filter((x,i,a)=>(x.length>=3||(x===nm&&x.length===2))&&a.indexOf(x)===i);
  for(const q of tries){const re=new RegExp("(^|[^a-z0-9])"+esc(q)+(q.length<3?"(?=[^a-z0-9])":""),"g");let mm,best=-1;
   // plusieurs fois le même nom (ex. « On ») : on garde celui suivi de stats (K/D/A ou kills (HS))
   while((mm=re.exec(low))){const at=mm.index+mm[1].length;if(best<0)best=at;if(/\d{1,2}\s*[\/|]\s*\d{1,2}\s*[\/|]\s*\d{1,2}|\d{1,2}\s*\(\s*\d{1,2}\s*\)/.test(low.slice(at+q.length,at+q.length+70))){best=at;break;}}
   if(best>=0){hits.push({k,pos:best,len:q.length});return;}}}));
 hits.sort((a,b)=>a.pos-b.pos);const out={};
 hits.forEach((h,j)=>{const seg=flat.slice(h.pos+h.len,j+1<hits.length?hits[j+1].pos:h.pos+220);const mm=seg.match(/(\d{1,2})\s*[\(\[{]\s*(\d{1,2})\s*[\)\]}]/);if(mm&&+mm[2]<=+mm[1]){out[h.k]={k:mm[1],h:mm[2]};return;}
  const vv=seg.match(/(\d{1,2})\s*[\/|lI]\s*(\d{1,2})\s*[\/|lI]\s*(\d{1,2})/);if(vv){out[h.k]={k:vv[1],h:""};const adv=advOf(seg,vv);if(adv)out[h.k].adv=adv;}if(out[h.k]&&typeof LOL_CHAMPS!=="undefined"){const head=cutNorm(seg.slice(0,40));const ch=LOL_CHAMPS.filter(c=>head.startsWith(cutNorm(c))).sort((a,b)=>b.length-a.length)[0];if(ch)out[h.k].c=ch;}});return out;}
// Colle le résumé HLTV (vetos + maps) : noms des maps, scores, picks, decider
export function parseVetos(text,pool,A,B){const raw=String(text||"").replace(/[\u200b-\u200f\ufeff]/g,"").replace(/\bde_/gi,"");const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const vars=t=>{const L=String(t||"").trim();const w=L.replace(/\b(team|esports?|gaming|club)\b/gi," ").replace(/\s+/g," ").trim();return [...new Set([L,w,w.split(" ")[0]].filter(v=>v&&v.length>=2))].sort((a,b)=>b.length-a.length);};
 const isT=(t,x)=>new RegExp("(^|[^A-Za-z0-9])("+vars(t).map(esc).join("|")+")(?=$|[^A-Za-z0-9])","i").test(" "+x);
 const mapOf=x=>{const k=String(x).toLowerCase().replace(/[^a-z0-9]/g,"");return (pool||[]).find(m=>m.toLowerCase().replace(/[^a-z0-9]/g,"")===k)||null;};
 const out=[];let q;const re=/(?:^|\s)(\d)\.\s*([^\n]*?)\s+(removed|picked|banned)\s+([A-Za-z]+(?: ?2(?![.\d]))?)/gi;
 while((q=re.exec(raw))){const mp=mapOf(q[4]);if(!mp)continue;const t=isT(A,q[2])?A:isT(B,q[2])?B:null;out.push({n:+q[1],team:t,act:/picked/i.test(q[3])?"pick":"ban",map:mp});}
 const lr=/(?:^|\s)(\d)\.\s*([A-Za-z]+(?: ?2(?![.\d]))?)\s+was left over/gi;while((q=lr.exec(raw))){const mp=mapOf(q[2]);if(mp)out.push({n:+q[1],team:null,act:"decider",map:mp});}
 return out.sort((a,b)=>a.n-b.n);}
// Collage direct depuis la page HLTV (HTML) : blocs .mapholder → map, équipes, scores
export function parseHltvHtml(html,pool,A,B){try{const doc=new DOMParser().parseFromString(html,"text/html");const hs=[...doc.querySelectorAll(".mapholder")];if(!hs.length)return [];
 const k=x=>String(x||"").toLowerCase().replace(/^team\s+/,"").replace(/\s+(esports?|gaming|club)$/,"").replace(/[^a-z0-9]/g,"");const who=t=>{const x=k(t),a=k(A),b=k(B);if(!x)return null;if(x===a||a.startsWith(x)||x.startsWith(a))return A;if(x===b||b.startsWith(x)||x.startsWith(b))return B;return null;};
 const mapOf=x=>{const q=String(x).toLowerCase().replace(/[^a-z0-9]/g,"");return (pool||[]).find(m=>m.toLowerCase().replace(/[^a-z0-9]/g,"")===q)||null;};
 const out=[];hs.forEach(h=>{const mp=mapOf((h.querySelector(".mapname")||{}).textContent);if(!mp)return;const side=c=>{const e=h.querySelector(c);if(!e)return null;return {t:who((e.querySelector(".results-teamname")||{}).textContent),n:parseInt((e.querySelector(".results-team-score")||{}).textContent),pick:!!e.className.match(/pick/)||!!e.querySelector(".pick")};};
  const L=side(".results-left"),R=side(".results-right");if(!L||!R||!L.t||!R.t||isNaN(L.n)||isNaN(R.n))return;const sc={[L.t]:L.n,[R.t]:R.n};out.push({name:mp,a:String(sc[A]),b:String(sc[B]),pick:L.pick?L.t:R.pick?R.t:""});});
 return out;}catch(e){return [];}}
export function parseHltvMaps(text,pool,A,B){
 const raw=String(text||"").replace(/[\u200b-\u200f\ufeff]/g,"").replace(/\bde_/gi,"").replace(/\[([^\]]*)\]\([^)]*\)/g," $1 ").replace(/https?:\/\/\S+/g," ").replace(/\u00a0/g," ");
 const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const vars=t=>{const L=String(t||"").trim();const w=L.replace(/\b(team|esports?|gaming|club)\b/gi," ").replace(/\s+/g," ").trim();return [...new Set([L,w,w.split(" ")[0]].filter(v=>v&&v.length>=2))].sort((a,b)=>b.length-a.length);};
 const tre=t=>new RegExp("(^|[^A-Za-z])("+vars(t).map(esc).join("|")+")(?=$|[^a-z])","gi");
 const mre=new RegExp("(^|[^A-Za-z])("+(pool||[]).map(m=>esc(m).replace(/(\d)/,"\\s?$1")).join("|")+")","gi");
 const mapOf=x=>{const k=String(x).toLowerCase().replace(/[^a-z0-9]/g,"");return (pool||[]).find(m=>m.toLowerCase().replace(/[^a-z0-9]/g,"")===k)||null;};
 // vetos
 const picks={};let dec=null;let q0;
 const vre=/(?:^|\s)\d\.\s*([^\n]*?)\s+(removed|picked|banned)\s+([A-Za-z0-9 ]+?)(?=\s+\d\.|\s*\n|\s*$)/gi;
 while((q0=vre.exec(raw))){if(/picked/i.test(q0[2])){const mp=mapOf(q0[3]);const t=tre(A).test(" "+q0[1])?A:tre(B).test(" "+q0[1])?B:null;if(mp&&t)picks[mp]=t;}}
 const lre=/(?:^|\s)\d\.\s*([A-Za-z0-9 ]+?)\s+was left over/gi;while((q0=lre.exec(raw))){const mp=mapOf(q0[1]);if(mp)dec=mp;}
 // scores : on retire les lignes de vetos, on coupe le texte à chaque nom de map
 const body=raw.replace(/(?:^|\s)\d\.\s*[^\n]*?\s+(?:removed|picked|banned)\s+[A-Za-z0-9]+(?: 2)?/gi," ").replace(/(?:^|\s)\d\.\s*[A-Za-z0-9 ]+?\s+was left over/gi," ").replace(/Rewatch[\s\S]*$/i," ");
 const hits=[];let q;mre.lastIndex=0;while((q=mre.exec(body)))hits.push({mp:mapOf(q[2]),pos:q.index+q[1].length,end:q.index+q[0].length});
 const out=[];const seen=new Set();
 hits.forEach((h,k)=>{if(seen.has(h.mp))return;const seg=body.slice(h.end,k+1<hits.length?hits[k+1].pos:body.length).replace(/\([^)]*\)/g," ");
  const ev=[];[[A,tre(A)],[B,tre(B)]].forEach(([t,re])=>{let z;while((z=re.exec(seg)))ev.push({t,pos:z.index+z[1].length});});
  // un chiffre collé à des lettres (« G2 », « 9z », « Dust2 ») fait partie d'un nom, pas un score
  let z;const nre=/(^|[^0-9A-Za-z:.,;])(\d{1,2})(?=$|[^0-9A-Za-z:.,;])/g;while((z=nre.exec(seg)))ev.push({n:+z[2],pos:z.index+z[1].length});
  ev.sort((a,b)=>a.pos-b.pos);const sc={};let cur=null;ev.forEach(e=>{if(e.t){cur=e.t;}else if(cur&&sc[cur]==null){sc[cur]=e.n;cur=null;}});
  // score d'une équipe absent (collage coupé à la fin) : on le déduit des mi-temps « (3:9; 0:4) » → 3 et 13
  if((sc[A]==null)!==(sc[B]==null)){const raw2=body.slice(h.end,k+1<hits.length?hits[k+1].pos:body.length);const hm=[...raw2.matchAll(/(\d{1,2})\s*:\s*(\d{1,2})/g)];
   if(hm.length>=2){const L=hm.reduce((t,m)=>t+ +m[1],0),R=hm.reduce((t,m)=>t+ +m[2],0);const first=ev.find(e=>e.t);const f=first?first.t:A,o=f===A?B:A;
    if(sc[f]!=null&&sc[f]===L)sc[o]=R;else if(sc[o]!=null&&sc[o]===R)sc[f]=L;}}
  if(sc[A]==null||sc[B]==null)return;seen.add(h.mp);out.push({name:h.mp,a:String(sc[A]),b:String(sc[B]),pick:picks[h.mp]||(dec===h.mp?"Decider":"")});});
 return out;}
// « Team Stats » Liquipedia : valeur gauche, libellé, valeur droite (KDA 4/19/12 · Gold 66.0K · Towers 3 … 9)
export function lolTeamStats(txt){const L=String(txt).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const i0=L.findIndex(x=>/^Team Stats$/i.test(x));if(i0<0)return null;
 const num=v=>{const m=String(v).match(/^([\d.]+)\s*(k)?$/i);return m?Math.round(+m[1]*(m[2]?1000:1)):null;};
 const MAP={KDA:"kda",Gold:"gold",Towers:"towers",Inhibitors:"inhib","Void Grubs":"grubs","Rift Heralds":"herald",Atakhan:"atakhan",Dragons:"dragons",Barons:"barons"};
 const l={},r={};for(let j=i0+1;j<L.length-1&&!/^Player Performance$/i.test(L[j]);j++){const key=MAP[L[j]];if(!key)continue;const a=L[j-1],b=L[j+1];
  if(key==="kda"){const pa=a.split("/"),pb=b.split("/");l.k=+pa[0];r.k=+pb[0];l.d=+pa[1];r.d=+pb[1];l.a=+pa[2];r.a=+pb[2];}else{l[key]=num(a);r[key]=num(b);}}
 return Object.keys(l).length?{l,r}:null;}
export function boardExtras(txt,roster,A,B,known){txt=hltvJoin(txt);const flat=" "+String(txt).replace(/\s+/g," ")+" ";const low=flat.toLowerCase();
 const heads=[];[A,B].forEach(t=>{const L=String(t).toLowerCase();const w=L.replace(/\b(team|esports?|gaming|club)\b/g," ").trim().split(/\s+/);const V=[...new Set([L.slice(0,6),L,w.join(" "),w[0]].filter(v=>v&&v.length>=2))];V.forEach(p=>{const pe=p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");const re=new RegExp("(^|[^a-z0-9])"+pe+"(?:"+pe+")?($|[^a-z0-9])","g");/* HLTV écrit le nom 2 fois : « FaZeFaZe » */let q;while((q=re.exec(low)))heads.push({t,pos:q.index});});});heads.sort((a,b)=>a.pos-b.pos);
 const re=/([A-Za-z0-9_\-\.~]{2,24})\s+\d{1,2}\s*:\s*\d{1,2}\s+\d+\s+[\d.,]+%\s+\d+\s+(\d{1,2})\s*\((\d{1,2})\)/g;const rows=[];let m;
 const keyOf=(t,k)=>Object.keys(roster[t]||{}).find(x=>x===k||(BET_ALIAS[k]&&x===BET_ALIAS[k]&&!(known&&known.has(k))));
 while((m=re.exec(flat))){const k=cutNorm(m[1]);const h=heads.filter(h=>h.pos<m.index).pop();const inA=keyOf(A,k),inB=keyOf(B,k);const t=inA&&!inB?A:inB&&!inA?B:h&&h.t;if(t)rows.push({team:t,k,name:m[1].replace(/~/g," "),kills:m[2],hs:m[3]});}
 const extras=[],present={};rows.forEach(r=>{const kk=keyOf(r.team,r.k)||r.k;(present[r.team]=present[r.team]||[]).push(kk);if(!keyOf(r.team,r.k))extras.push(r);});
 return {extras,present,rows};}

// toutes les lignes (pot_bets) + ligne principale figée pour les matchs sans pot_bets

// ── Statistiques façon « props » : joueur / équipe / tournoi / global, filtres, graphique, écart × cote ──



// ── Performance selon la cote ML (vainqueur du match) de l'équipe du joueur ──



// ── Vérifier un cut : je tape 33 → tous les matchs où PrizePicks a mis ce cut, et la Map 3 qui a suivi ──

// ── Pseudos à associer (PrizePicks ≠ Betby) ──
// Ressemblance entre deux pseudos (0 à 1) : sert à proposer la bonne association en premier
export function nameSim(a,b){a=cutNorm(a);b=cutNorm(b);if(!a||!b)return 0;if(a===b)return 1;if(a.includes(b)||b.includes(a))return .9;
 const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 return 1-d[a.length][b.length]/Math.max(a.length,b.length);}
export const rankNames=(n,l)=>l.map(c=>({...c,sim:nameSim(n,c.name)})).sort((x,y)=>y.sim-x.sim);
