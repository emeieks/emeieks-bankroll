// Règles de la Simulation : table du bot, doublons, tags, montants
import { FR_DAYS, FR_MONTHS } from "../donnees/reglages.js";
import { CURS, GNORM, calcProfit, cutNorm, localYMD, rsDay, rsPair, teamKey, toDateKey } from "./calculs.js";
import { normalizeBet } from "../donnees/supabase.js";
import { BET_ALIAS } from "../composants/logos.jsx";

// ══ SIMULATION (Labo d'edge) : paris fictifs (bot), + bets EV et duels, réglés par les scores saisis ══
// ── Simulation : même présentation que l'Accueil (Aperçu) et Mes Paris (Paris) ──
// Données : pot_bets, chargés par période (index sur « day ») et gardés en mémoire → retour sur l'onglet instantané
export const _SIMC={};
export const SIM_G={"League of Legends":"LoL","Dota 2":"Dota2","CS2":"CS2","Valorant":"Valorant"};
export function potToBet(x){
 const duel=x.kind==="duel"||x.stat==="duel",hs=x.stat==="headshots";
 const st=x.result==="won"?"won":x.result==="lost"?"lost":x.result==="void"?"void":"pending";
 const stake=Number(x.stake)||0,odds=Number(x.odds)||0;
 return normalizeBet({id:"sim:"+x.key,simKey:x.key,player:x.player,game:SIM_G[x.game]||x.game,team:x.team,tournament:x.tournament,
  description:duel?("Plus de kills que "+(x.vs||"?")):((x.side==="over"?"Over ":"Under ")+x.line+(hs?" Headshots":" Kills")),
  overUnder:duel?"":(x.side==="over"?"over":"under"),odds,stake,bookmaker:"Betby",status:st,
  datetime:[x.start,x.at,x.day&&x.day+"T12:00:00"].find(v=>v&&!isNaN(new Date(v).getTime()))||new Date().toISOString(),mapTag:"Map "+x.map,isHeadshot:hs,isLive:x.mode==="live",isDuel:duel,isEv:!!x.is_ev,
  profit:x.profit!=null&&st!=="pending"?Number(x.profit):calcProfit(st,stake,odds),
  ppLine:x.pp_line!=null?Number(x.pp_line):null,ppMapType:x.pp_maps?("Map "+x.pp_maps):null,ppEdge:x.edge!=null?Number(x.edge):null,updatedAt:0});}
// petit cache IndexedDB (Simulation) : la page s'ouvre tout de suite avec les données de la dernière visite
export function _idb(op,k,v){return new Promise((res,rej)=>{try{const q=indexedDB.open("emeieks_cache",1);q.onupgradeneeded=()=>q.result.createObjectStore("kv");
 q.onsuccess=()=>{try{const tx=q.result.transaction("kv",op==="get"?"readonly":"readwrite");const st=tx.objectStore("kv");const r=op==="get"?st.get(k):st.put(v,k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}};q.onerror=()=>rej(q.error);}catch(e){rej(e);}});}
export const SIM_TAGS_DEF={bot:{t:"BOT",c:"#a78bfa",on:true},bet:{t:"+BET",c:"#22C55E",on:true},live:{t:"LIVE",c:"#38BDF8",on:true},draft:{t:"LOL",c:"#F59E0B",on:true},neu:{t:"NEW",c:"#F472B6",on:true},ot:{t:"OT",c:"#EAB308",on:true},sim:{t:"SIM",c:"#9ca3af",on:true}};
// Ta table (comme le bot) : Under écart min / cote ≥ 1,57 · Over écart min / cote ≥ 1,75 · duel écart ≥ 1,5 (LoL 0,75) / cote ≥ 1,60
export const simTeamK=t=>{const k=teamKey(String(t||"").replace(/\b(roobet|esports?|gaming|team|club)\b/gi,""));return k||teamKey(t);};
export const simMatchK=m=>String(m||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i).map(t=>t.trim()).filter(Boolean).map(simTeamK).sort().join("~");
export function simRuleOk(x){const g=GNORM(x.game);const e=Number(x.edge)||0,o=Number(x.odds)||0;
 if(x.kind==="duel"||x.stat==="duel")return o>=1.6-1e-9&&e>=(g==="LoL"?0.75:1.5)-1e-9;
 const pm=String(x.pp_maps||"");const k3=pm.split("+").length===3?2/3:1;
 if(x.side==="over")return o>=1.75-1e-9&&e>=(g==="LoL"?1.0:2.0)*(pm.split("+").length===3?2/3:1)-1e-9;
 const min=(g==="LoL"?0.75:g==="Dota2"&&Number(x.pp_line)<(pm==="3"?6.01:12.01)*(k3===1?1:1.5)?0.75:1.25)*k3;
 if(o<1.57-1e-9||e<min-1e-9)return false;
 if(["CS2","Dota2","Valorant"].includes(g)&&e<1.75-1e-9&&o<1.6-1e-9)return false;return true;}
// % du pot → montant selon la bankroll Saison 2027 (intérêt composé : 1 % recalculé chaque jour sur la bk du début de journée)
export function simMoney(raw,cap,S,real,seen,ots){
 const C=Number(cap)||1000;const byDay={};
 // doublons : on garde UN pari par joueur·stat·côté·map·match — de préférence celui du bot (tag BOT jamais perdu)
 //  · même affiche rejouée un autre jour = autre match (écart de plus d'un jour) · duels contre deux adversaires = deux paris
 {const base=x=>[x.pkey||cutNorm(x.player),x.stat,x.side,x.map,simMatchK(x.match),x.kind==="duel"||x.stat==="duel"?cutNorm(x.vs):""].join("|");
  const jour=x=>{const t=new Date(String(x.day||x.start||x.at||"").slice(0,10)+"T12:00:00").getTime();return isNaN(t)?0:Math.round(t/864e5);};
  const groupes=new Map();
  [...raw].sort((a,b)=>String(a.at||"").localeCompare(String(b.at||""))).forEach(x=>{const k=base(x),j=jour(x);let G=groupes.get(k);if(!G)groupes.set(k,G=[]);
   let g=G.find(y=>Math.abs(y.j-j)<=1);if(!g)G.push(g={j,sim:null,bot:new Map()});
   if(x.is_ev){const l=Number(x.line)||0;if(!g.bot.has(l))g.bot.set(l,x);}else if(!g.sim)g.sim=x;});
  raw=[];groupes.forEach(G=>G.forEach(g=>{if(g.bot.size)raw.push(...g.bot.values());else raw.push(g.sim);}));}
 raw.forEach(x=>{(byDay[x.day||""]=byDay[x.day||""]||[]).push(x);});
 const _rk=(p,m,ou,d)=>cutNorm(p)+"|"+String(m||"").replace(/\D/g,"")+"|"+String(ou||"").toLowerCase()+"|"+d;
 // +BET : tu as pris ce joueur·map·côté dans Mes Paris → Under : toutes les lignes ≤ ta ligne · Over : toutes les lignes ≥ ta ligne
 const realK=new Map();let _nr=0;(real||[]).forEach(b=>{const d=toDateKey(b.datetime)||(b.updatedAt?localYMD(new Date(b.updatedAt)):"");const L=Number((String(b.description||"").match(/\d+(?:[.,]\d+)?/)||[""])[0].replace(",","."));if(!d||isNaN(L))return;
  _nr++;const pn=(typeof BET_ALIAS!=="undefined"&&BET_ALIAS[cutNorm(b.player)])||b.player;
  [-2,-1,0,1,2].forEach(n=>{[b.player,pn].forEach(pp=>{const k=_rk(pp,b.mapTag,b.overUnder,localYMD(new Date(new Date(d+"T12:00:00").getTime()+n*864e5)));(realK.get(k)||realK.set(k,[]).get(k)).push(L);});});});
 let _hit=0;
 let bk=C;const out=[];
 Object.keys(byDay).sort().forEach(d=>{const u=(S.compound?bk:C)/100;let dp=0;
  byDay[d].forEach(x=>{const pct=Number(x.stake_pct)||(Math.max(.5,Number(x.edge)||0)+(x.stat==="headshots"?.25:0));const b=potToBet(x);
   const st=b.status,o=Number(x.odds)||0;const pU=st==="won"?pct*(o-1):st==="lost"?-pct:0;const p$=pU*u;dp+=st==="won"||st==="lost"?p$:0;
   const tg=[];const T=S.tags;if(x.is_ev){if(T.bot.on)tg.push(T.bot);}else if(T.sim.on)tg.push(T.sim);{const Ls=realK.get(_rk(b.player,x.map,x.side,String(x.start&&!isNaN(new Date(x.start))?localYMD(new Date(x.start)):x.day||"").slice(0,10)));const ln=Number(x.line);
    if(Ls&&T.bet.on&&Ls.some(L=>x.side==="under"?ln<=L+1e-9:ln>=L-1e-9)){tg.push(T.bet);_hit++;}
    else if(Ls&&!window.__betMiss)window.__betMiss={sim:b.player+" M"+x.map+" "+x.side+" "+ln,mine:Ls.join("/")};}
   if(x.mode==="live"&&T.live.on)tg.push(T.live);if(x.mode==="draft"&&T.draft.on)tg.push(T.draft);if(seen&&x.at&&new Date(x.at).getTime()>seen&&st==="pending"&&T.neu.on)tg.push(T.neu);
   if(ots&&T.ot.on){const [A,B]=String(x.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i);const pr=rsPair(A,B);const st=x.start&&!isNaN(new Date(x.start))?new Date(x.start):new Date((x.day||"")+"T12:00:00");
    const tk=String(x.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i).map(teamKey).sort().join("~");
    if([-1,0,1].some(n=>{const d=rsDay(new Date(st.getTime()+n*864e5));return ots.has(pr+"|"+d+"|"+x.map)||ots.has(pr+"|"+d+"|m"+x.map)||ots.has("K:"+tk+"|"+d+"|"+x.map);})||ots.has("K:"+tk+"|"+String(x.start||x.day||"").slice(0,10)+"|"+x.map))tg.push(T.ot);}
   out.push({...b,isLive:false,tags:tg,_x:x,_pct:pct,_u:u,stake:S.units?Math.round(pct*100)/100:Math.round(pct*u*100)/100,profit:S.units?pU:p$,_p$:p$});});
  bk+=dp;});
 try{window.__betDiag={mine:_nr,hit:_hit};}catch(e){}
 return {bets:out,bk};}
export function simAgg(L){const st=L.filter(b=>b.status==="won"||b.status==="lost");const w=st.filter(b=>b.status==="won").length;const p=st.reduce((a,b)=>a+(Number(b.profit)||0),0);const m=st.reduce((a,b)=>a+(Number(b.stake)||0),0);return {n:L.length,st:st.length,w,l:st.length-w,p,roi:m?p/m*100:0,wr:st.length?w/st.length*100:0,pend:L.length-st.length};}
export const _ouOf=b=>b.overUnder==="over"?"over":b.overUnder==="under"?"under":"duel";
export const _simDay=dk=>{try{const [y,m,d]=dk.split("-").map(Number);return FR_DAYS[new Date(y,m-1,d).getDay()]+" "+d+" "+["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"][m-1];}catch(e){return dk;}};
export const _simMonth=mk=>{try{const [y,m]=mk.split("-").map(Number);return FR_MONTHS[m-1]+" "+y;}catch(e){return mk;}};
// ── Mise conseillée : 25 / 37,5 / 50 $ selon ton ROI réel sur ce type de pari ──
// Tes règles de mise (% de bankroll) — mêmes règles que le bot
export const evPerMap=a=>{if(a.pp_per_map!=null)return Number(a.pp_per_map);const n=String(a.pp_maps||"1").replace(/[^0-9+]/g,"").split("+").filter(Boolean).length||1;const l=parseFloat(a.pp_line);return isNaN(l)?null:l/n;};
export const OVER_T={LoL:[[1,2,1],[1.5,1.9,1.25],[1.75,1.75,1.5]],CS2:[[2,1.8,1],[2.25,1.75,1.75]],Valorant:[[2,1.8,1],[2.25,1.75,1.75]],Dota2:[[2,1.8,1],[2.25,1.75,1.25]]};
export const DUEL_T={LoL:[[.75,1.9,.75],[1,1.85,1],[1.25,1.75,1.25],[1.5,1.65,1.5],[1.75,1.6,2]],"*":[[1.5,1.85,1],[1.75,1.75,1.25],[2,1.65,1.5],[2.25,1.6,2]]};
export const tierPct=(T,e,o)=>(T||[]).reduce((m,[em,om,pc])=>e>=em-1e-9&&o>=om-1e-9?Math.max(m,pc):m,0);
export function stakePct(game,edge,odds,hs,perMap,ou,duel){const e=parseFloat(edge),o=parseFloat(String(odds||"").replace(",","."));if(isNaN(e)||!(o>1))return null;if(o<1.57)return 0;
 const G=GNORM(game||"");let p;
 if(duel)return tierPct(DUEL_T[G]||DUEL_T["*"],e,o);
 if(String(ou||"").toLowerCase()==="over"){p=tierPct(OVER_T[G],e,o);}
 else if(G==="LoL"){p=e>1.5?2:e>=1.25?1.5:e>=1?1.25:e>=.75?1:0;if(p&&o>=1.75)p+=.25;}
 else{p=e>=2?2:e>=1.75?1.5:e>=1.5?1.25:e>=1.25?1:0;if(!p&&G==="Dota2"&&e>=.75&&perMap!=null&&perMap<=6)p=1;}
 if(p&&hs)p+=.25;return p;}
export function stakeAdvice(bets,{game,hs,ou,edge,odds,bk=5000,perMap=null}){
 const p=stakePct(game,edge,odds,hs,perMap,ou);
 if(p!=null){const o=parseFloat(String(odds||"").replace(",","."));if(!p)return {stake:0,roi:null,n:0,label:o<1.57?"cote sous 1,57":"écart trop petit"};
  return {stake:Math.round(bk*p/100*2)/2,roi:null,n:0,label:String(p).replace(".",",")+" % de "+Math.round(bk)+CURS()};}
 return {stake:Math.round(bk/100),roi:null,n:0,label:"1 % (règle de base)"};}
