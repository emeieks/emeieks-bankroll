// Dates, montants, profits, impôts, équipes : calculs purs
import { TAX_MARGIN, USD_CAD } from "../donnees/reglages.js";

// min / max d'une longue liste : Math.min(...liste) fait planter Safari au-delà de ~65 000 valeurs
export const _minDe=(L,d=Infinity)=>{let m=d;for(const v of L)if(v<m)m=v;return m;};
export const _maxDe=(L,d=-Infinity)=>{let m=d;for(const v of L)if(v>m)m=v;return m;};
export const CURS=()=>CUR==="€"?"\u00a0€":"$";
export const setCur=c=>{CUR=c;try{localStorage.setItem("v8_cur",c);}catch(e){}};
export let CUR=(()=>{try{return localStorage.getItem("v8_cur")||"$";}catch(e){return "$";}})();

export function fmtM(n,u){n=Math.round(Number(n)||0);const U=u||CUR;return (n>=0?"+":"\u2212")+String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0")+(U==="U"?" U":U==="€"?"\u00a0€":"$");}



export function toDateKey(dt){
 if(!dt)return "";
 try{const s=String(dt).slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:"";}
 catch{return "";}
}
export function nowDT(){
 // heure locale de l'appareil (l'ancien passage par toLocaleString "en-CA" donnait "NaN-NaN-NaN" sur iPhone)
 const p=v=>String(v).padStart(2,"0");
 const d=new Date();
 return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes());
}
export const localYMD=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
export function calcProfit(status,stake,odds){
 stake=Number(String(stake??0).replace(",","."))||0;odds=Number(String(odds??0).replace(",","."))||0;
 if(status==="won")return stake*(odds-1);
 if(status==="lost")return -stake;
 return 0;
}
// Profit d'un pari réparti sur plusieurs bookmakers : chaque part avec SA cote (b.stake = total)
export function betProfit(b,status=b.status,stake=b.stake,odds=b.odds){
 const sp=b.splits||[];if(!sp.length)return calcProfit(status,Number(stake)||0,Number(odds)||0);
 const spSt=sp.reduce((t,x)=>t+(Number(x.stake)||0),0);
 const legs=[{stake:Math.max(0,(Number(stake)||0)-spSt),odds:Number(odds)||0},...sp.map(x=>({stake:Number(x.stake)||0,odds:Number(x.odds)||Number(odds)||0}))];
 return legs.reduce((t,l)=>t+calcProfit(status,l.stake,l.odds),0);
}
// Normalize role to canonical short form 
export function normalizeRole(r,game){
 if(!r)return r;
 var rl=r.toLowerCase().trim();
 // LoL/Valorant: normalize to short positions
 var LOL_MAP={
 "top laner":"Top","toplaner":"Top","top laners":"Top","top":"Top",
 "bot laner":"ADC","botlaner":"ADC","bot laners":"ADC","adc":"ADC","marksman":"ADC","bot":"ADC","ad carry":"ADC",
 "mid laner":"Mid","midlaner":"Mid","mid laners":"Mid","mid":"Mid",
 "jungler":"Jungle","jng":"Jungle","jngl":"Jungle","jungle":"Jungle",
 "sup":"Support","supp":"Support","support":"Support",
 };
 // Dota2: keep Carry, Hard Support, etc.
 var DOTA_MAP={
 "carry":"Carry","hard carry":"Carry","safe lane":"Carry","safelane":"Carry","safe laner":"Carry","pos 1":"Carry","pos1":"Carry","position 1":"Carry","1":"Carry",
 "mid":"Midlaner","midlaner":"Midlaner","mid laner":"Midlaner","middle":"Midlaner","pos 2":"Midlaner","pos2":"Midlaner","position 2":"Midlaner","2":"Midlaner",
 "offlane":"Offlaner","offlaner":"Offlaner","off lane":"Offlaner","pos 3":"Offlaner","pos3":"Offlaner","position 3":"Offlaner","3":"Offlaner",
 "soft support":"Soft Support","support":"Soft Support","pos 4":"Soft Support","pos4":"Soft Support","position 4":"Soft Support","4":"Soft Support",
 "hard support":"Hard Support","pos 5":"Hard Support","pos5":"Hard Support","position 5":"Hard Support","5":"Hard Support",
 };
 if(game==="Dota2")return DOTA_MAP[rl]||r;
 if(game==="LoL"||game==="Valorant")return LOL_MAP[rl]||r;
 return r;
}
export const FED_BRACKETS=[[57375,0.14],[114750,0.205],[177882,0.26],[253414,0.29],[Infinity,0.33]];
export const QC_BRACKETS=[[53255,0.14],[106495,0.19],[129590,0.24],[Infinity,0.2575]];
export const FED_BPA=16129, QC_BPA=18571;
export function progTax(inc,br){let t=0,prev=0;for(const [top,r] of br){if(inc<=prev)break;t+=(Math.min(inc,top)-prev)*r;prev=top;}return t;}
export function taxQcBreakdown(usd){
 const cad=Math.max(0,Number(usd)||0)*USD_CAD;
 const rrq=Math.min(Math.max(cad-3500,0),71300-3500)*0.128+Math.min(Math.max(cad-71300,0),81200-71300)*0.08;
 const rqap=Math.min(cad,98000)*0.00878;
 const taxable=Math.max(0,cad-rrq*0.5-rqap*0.44); // part « employeur » déductible
 const fed=Math.max(0,progTax(taxable,FED_BRACKETS)-FED_BPA*0.14)*(1-0.165);
 const qc=Math.max(0,progTax(taxable,QC_BRACKETS)-QC_BPA*0.14);
 const impot=fed+qc, marge=cad*TAX_MARGIN;
 const total=cad>0?impot+rrq+rqap+marge:0;
 return {cad,impot,fed,qc,rrq,rqap,marge,total,rate:cad?total/cad*100:0};
}
// ── Bilan de la semaine (lundi → dimanche) ──
export function weekStart(d){const x=new Date(d);x.setHours(0,0,0,0);const wd=(x.getDay()+6)%7;x.setDate(x.getDate()-wd);return x;}

// ── Recherche d'un joueur : ses cuts PrizePicks / Betby + compilation Map 1+2 → Map 3 ──
export const cutNorm=s=>String(s||"").normalize("NFKD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
// équipes liées à la main (ex. BLG = Bilibili Gaming) : même clé partout
export let TEAM_EQ=(()=>{try{return JSON.parse(localStorage.getItem("v7_team_eq")||"{}");}catch(e){return {};}})();
export const teamKey0=t=>cutNorm(String(t||"").replace(/\b(esports?|gaming|team|club)\b/gi," "));
export const teamKey=t=>{const k=teamKey0(t);return TEAM_EQ[k]||k;};
export const GNORM=g=>({"League of Legends":"LoL","Dota 2":"Dota2","Counter-Strike 2":"CS2"})[g]||g||"";
export const rsClean=t=>String(t||"").replace(/\s*MAPS?\s*\d.*$/i,"").trim();
export const rsPair=(a,b)=>[a,b].map(teamKey).sort().join("~");
export const rsDay=d=>{const x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");};   // date LOCALE (ton fuseau)
export const rsTs=v=>{if(v==null||v==="")return NaN;if(/^\d+(\.\d+)?$/.test(String(v))){const n=Number(v);return n>1e12?n:n*1000;}return new Date(v).getTime();};


// ── Quoi jouer : cut PrizePicks → Under par map à jouer (Map 1+2 / Map 1+2+3) ──
// ── Compte impôt : ce que tu as mis de côté (en $ CA) comparé à l'impôt estimé ──
// ── Ancien historique Bet-Analytix (widgets intégrés) ──
// ── Opportunités : lignes PrizePicks (Apify) × Unders Betby ──
export const ADJ_DESC="Ajustement";
export const isAdjBet=b=>b&&b.description===ADJ_DESC;
export const adjToBet=({id,date,amount,note,bookmaker})=>{const v=Math.abs(Number(amount)||0);return{id:id||Date.now(),player:note||ADJ_DESC,description:ADJ_DESC,overUnder:"",odds:2,stake:v,bookmaker:bookmaker||"",status:amount<0?"lost":"won",profit:Math.round((Number(amount)||0)*100)/100,game:"",league:"",role:"",team:"",datetime:(date||localYMD(new Date()))+"T12:00",isHeadshot:false,isLive:false,mapTag:"",tournament:"",updatedAt:Date.now()};};

export function psAgg(list){
 const s=list.filter(b=>b.status==="won"||b.status==="lost");
 const won=s.filter(b=>b.status==="won").length;
 const profit=s.reduce((a,b)=>a+(b.profit||0),0);
 const staked=s.reduce((a,b)=>a+(b.stake||0),0);
 const odds=s.length?s.reduce((a,b)=>a+(parseFloat(b.odds)||0),0)/s.length:0;
 return{n:s.length,won,lost:s.length-won,profit,staked,wr:s.length?won/s.length*100:0,roi:staked?profit/staked*100:0,odds,avgStake:s.length?staked/s.length:0};
}
export function definir_TEAM_EQ(v){TEAM_EQ=v;return v;}
