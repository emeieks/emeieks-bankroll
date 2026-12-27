// Lecture et écriture dans Supabase, file d'attente hors ligne
import { TEAM_EQ, calcProfit, definir_TEAM_EQ, teamKey0 } from "../logique/calculs.js";

export const EMPTY_FORM={player:"",overUnder:"Under",description:"",odds:"",stake:"",bookmaker:"",status:"pending",autoInfo:null,datetime:"",isHeadshot:false,mapTag:"Map 1",isLive:false,mapLocked:false,ppMapType:"",ppDescription:"",calcBkLine:"",calcPPLine:"",calcMapType:"Map 1+2",calcOU:"Over"};
export const EMPTY_MAP_ROW={odds:"",stake:"",status:"pending",enabled:true};
export function normalizeDT(dt,id){
 const p=v=>String(v).padStart(2,"0");
 const tsToStr=ts=>{
 const d=new Date(Number(ts));
 if(isNaN(d.getTime())||d.getFullYear()<2020)return null;
 return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes());
 };
 if(dt&&typeof dt==="string"&&(dt.includes("NaN")||dt.includes("undefined")))dt=null;
 // Priorite absolue : si datetime est une chaine date valide, ne jamais l ecraser
 if(dt&&typeof dt==="string"&&/^\d{4}-\d{2}-\d{2}/.test(dt)){
 const base=dt.slice(0,16);
 if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(base))return base;
 return dt.slice(0,10)+"T12:00";
 }
 if(dt&&(typeof dt==="number"||/^\d{10,}$/.test(String(dt))))return tsToStr(dt)||tsToStr(id)||"";
 // Fallback sur l id SEULEMENT si datetime est absent
 if(!dt&&id)return tsToStr(id)||"";
 return dt||"";
}
// Nombres toujours propres : « 1,85 », "", null ou NaN ne passent jamais (plus de NaN affiché ni enregistré)
export const sameJ=(a,b)=>{if(a===b)return true;try{return JSON.stringify(a)===JSON.stringify(b);}catch(e){return false;}};
export const numF=v=>{if(typeof v==="number")return isFinite(v)?v:0;const x=parseFloat(String(v??"").replace(",",".").replace(/[^\d.\-]/g,""));return isFinite(x)?x:0;};
export function normalizeBet(b){const o={...b,datetime:normalizeDT(b.datetime,b.id)};
 if("odds" in b)o.odds=numF(b.odds);if("stake" in b)o.stake=numF(b.stake);
 if("profit" in b){const p=numF(b.profit);o.profit=(b.profit==null||b.profit===""||!isFinite(Number(String(b.profit).replace(",","."))))&&b.status?Math.round(calcProfit(b.status,o.stake||0,o.odds||0)*100)/100:p;}
 if(Array.isArray(b.splits))o.splits=b.splits.map(x=>({...x,stake:numF(x.stake),odds:numF(x.odds)}));
 return o;}

// Supabase — sync sans login 
export const SUPA_URL = "https://mtgryzsovqiolinobbjw.supabase.co";
export const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im10Z3J5enNvdnFpb2xpbm9iYmp3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUwNDc3MTgsImV4cCI6MjA5MDYyMzcxOH0.2d4Vvm55p_SHi-wGRBrbfsxiwRh-wdqP9tDsHm_Qj3k";

// Players DB functions → voir section "Players DB (Supabase only)" ci-dessous 

export async function supaFetch(path, opts) { opts=opts||{};
 const res = await fetch(SUPA_URL + path, {
 method: opts.method || "GET",
 headers: {
 "apikey": SUPA_KEY,
 "Authorization": "Bearer " + SUPA_KEY,
 "Content-Type": "application/json",
 "Prefer": opts.prefer || "",
 },
 body: opts.body,
 });
 const text = await res.text();
 if (!res.ok) throw new Error(text || String(res.status));
 try { return text ? JSON.parse(text) : null; } catch { return null; }
}


// Accès direct aux tables Supabase (synchro cloud)
// Supabase renvoie au plus 1000 lignes par requête : toute lecture avec limit > 1000 est lue par pages
// (ordre stable sur la clé primaire), pour ne jamais perdre de lignes. Les lectures identiques en cours sont partagées.
export const PAGE_ROWS=1000;export const _PK={bets:"id",players:"id",bet_match:"id",bet_ml:"id",player_teams:"id",name_alias:"id",teams:"name",tournaments:"name",bookmakers:"name"};
export const _inflight=new Map();
export function cloudDb(path,opts={}){
 const get=!opts.method||opts.method==="GET";
 if(!get){_inflight.clear();return _cloudReq(path,opts);}
 if(opts.prefer)return _cloudReq(path,opts);
 const m=/[?&]limit=(\d+)/.exec(path);
 const k=(m&&+m[1]>PAGE_ROWS?"P|":"")+path;
 let p=_inflight.get(k);
 if(!p){p=(m&&+m[1]>PAGE_ROWS?cloudPaged(path,+m[1]):_cloudReq(path,opts));_inflight.set(k,p);const done=()=>{if(_inflight.get(k)===p)_inflight.delete(k);};p.then(done,done);}
 return p.then(r=>Array.isArray(r)?r.slice():r);
}
export async function cloudPaged(path,max){
 const tbl=path.split("?")[0];const pk=_PK[tbl]||"key";
 const base=path.replace(/([?&])limit=\d+&?/,"$1").replace(/([?&])offset=\d+&?/,"$1").replace(/[?&]$/,"");
 const om=/([?&])order=([^&]*)/.exec(base);
 const ordered=om?(new RegExp("(^|,)"+pk+"\\.").test(om[2])?base:base.replace(om[0],om[1]+"order="+om[2]+","+pk+".asc")):base+(base.includes("?")?"&":"?")+"order="+pk+".asc";
 const run=async b=>{const sep=b.includes("?")?"&":"?";const out=[];
  for(let off=0;off<max;){const offs=[];for(let i=0;i<4&&off<max;i++,off+=PAGE_ROWS)offs.push(off);
   const res=await Promise.all(offs.map(o=>_cloudReq(b+sep+"limit="+Math.min(PAGE_ROWS,max-o)+"&offset="+o)));
   let end=false;for(const r of res){if(!Array.isArray(r)){end=true;break;}out.push(...r);if(r.length<PAGE_ROWS){end=true;break;}}
   if(end)break;}
  return out;};
 try{return await run(ordered);}
 catch(e){if(ordered!==base&&/42703|does not exist|PGRST/i.test(String(e&&e.message||e)))return run(base);throw e;}
}
export async function _cloudReq(path,opts={}){
 const res=await fetch(SUPA_URL+"/rest/v1/"+path,{
  method:opts.method||"GET",
  headers:{"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json","Prefer":opts.prefer||""},
  body:opts.body!==undefined?JSON.stringify(opts.body):undefined,
 });
 const t=await res.text();
 if(!res.ok)throw new Error(t||String(res.status));
 try{return t?JSON.parse(t):null;}catch(e){return null;}
}

// Full pull - loads all bets before updating UI to avoid sync issues
export async function supaPullBets() {
 const SELECT="id,player,description,overUnder,odds,stake,bookmaker,status,game,league,role,team,datetime,isHeadshot,isLive,mapTag,profit,tournament,splits,updatedAt,pp_map_type,pp_line,pp_edge";
 // Pagination par clé (id < dernier id) : pas d'OFFSET qui oblige Postgres à tout relire → plus de "statement timeout"
 const conv=batch=>(batch||[]).map(b=>{
  let splits;try{splits=b.splits?JSON.parse(b.splits):undefined;}catch(e){splits=undefined;}
  return normalizeBet({...b,splits,ppMapType:b.pp_map_type||null,ppLine:b.pp_line||null,ppEdge:b.pp_edge!=null?b.pp_edge:null});
 });
 const page=async(after,lim)=>{
  let l=lim;
  for(let t=0;t<4;t++){
   try{return await supaFetch(`/rest/v1/bets?select=${SELECT}&order=id.desc&limit=${l}`+(SOFT_DEL?"&deleted_at=is.null":"")+(after!=null?`&id=lt.${encodeURIComponent(after)}`:""));}
   catch(e){if(SOFT_DEL&&isSoftErr(e)){SOFT_DEL=false;t--;continue;}if(!/57014|timeout/i.test(String(e&&e.message||e))||t===3)throw e;l=Math.max(100,Math.floor(l/2));await new Promise(r=>setTimeout(r,400*(t+1)));}
  }
 };
 let all=[],after=null;const LIM=1000;
 while(true){const p=await page(after,LIM);const c=p||[];all=all.concat(conv(c));if(!c.length)break;after=c[c.length-1].id;if(all.length>200000)break;}
 return all.sort((x,y)=>String(y.datetime||"").localeCompare(String(x.datetime||"")));
}

export async function supaPullSince(ts){
 const SELECT="id,player,description,overUnder,odds,stake,bookmaker,status,game,league,role,team,datetime,isHeadshot,isLive,mapTag,profit,tournament,splits,updatedAt,pp_map_type,pp_line,pp_edge";
 let r;
 try{r=await supaFetch(`/rest/v1/bets?select=${SELECT}${SOFT_DEL?",deleted_at":""}&updatedAt=gt.${Math.floor(ts)}&order=updatedAt.desc&limit=500`);}
 catch(e){if(SOFT_DEL&&isSoftErr(e)){SOFT_DEL=false;return supaPullSince(ts);}throw e;}
 return (r||[]).filter(b=>!String(b.player||"").startsWith("__")).map(b=>{let splits;try{splits=b.splits?JSON.parse(b.splits):undefined;}catch(e){}
  return {...normalizeBet({...b,splits,ppMapType:b.pp_map_type||null,ppLine:b.pp_line||null,ppEdge:b.pp_edge!=null?b.pp_edge:null}),_deleted:!!b.deleted_at};});
}

// Nouveaux paris : insertion SANS écraser un pari existant qui aurait le même id (autre appareil).
// Renvoie les ids réellement insérés.
export async function supaInsertNewBets(bets){
 if(!bets.length)return new Set();
 const now=Date.now();
 const rows=bets.map(b=>betRow(b,now));
 const r=await supaFetch("/rest/v1/bets",{method:"POST",body:JSON.stringify(rows),prefer:"resolution=ignore-duplicates,return=representation"});
 return new Set((r||[]).map(x=>String(x.id)));
}
export function betRow({id,player,description,overUnder,odds,stake,bookmaker,status,game,league,role,team,datetime,isHeadshot,isLive,mapTag,profit,tournament,splits,updatedAt,ppMapType,ppLine,ppEdge},now){
 const s=datetime?String(datetime):datetime;
 return {id,player,description,overUnder,odds,stake,bookmaker,status,game,league,role,team,
  datetime:s&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)?s.slice(0,16):(normalizeDT(datetime,id)||datetime),isHeadshot:!!isHeadshot,isLive:!!isLive,mapTag,profit,tournament,
  splits:splits&&splits.length>0?JSON.stringify(splits):null,updatedAt:updatedAt||now,archived:false,
  pp_map_type:ppMapType||null,pp_line:ppLine||null,pp_edge:ppEdge!=null?ppEdge:null};
}

export async function supaPushBets(bets) {
 const safeDT=dt=>{
 if(!dt)return dt;
 const s=String(dt);
 if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s))return s.slice(0,16);
 return dt;
 };
 const now=Date.now();
 const makeRow=({id,player,description,overUnder,odds,stake,bookmaker,
 status,game,league,role,team,datetime,isHeadshot,isLive,mapTag,profit,tournament,splits,updatedAt,
 ppMapType,ppLine,ppEdge})=>
 ({id,player,description,overUnder,odds,stake,bookmaker,status,game,league,role,
 team,datetime:safeDT(datetime),isHeadshot:!!isHeadshot,isLive:!!isLive,mapTag,profit,tournament,
 splits:splits&&splits.length>0?JSON.stringify(splits):null,
 updatedAt:updatedAt||now,archived:false,
 pp_map_type:ppMapType||null,pp_line:ppLine||null,pp_edge:ppEdge!=null?ppEdge:null});
 // Split: existing bets (have numeric id) → PATCH, new bets (no id) → POST
 const existing=bets.filter(b=>b.id&&typeof b.id==="number"||typeof b.id==="string"&&/^\d+$/.test(String(b.id)));
 const newBets=bets.filter(b=>!b.id||!(typeof b.id==="number"||/^\d+$/.test(String(b.id))));
 // PATCH existing in chunks of 500 using merge-duplicates with id
 for(let i=0;i<existing.length;i+=500){
  const rows=existing.slice(i,i+500).map(makeRow);
  await supaFetch("/rest/v1/bets",{
   method:"POST",
   body:JSON.stringify(rows),
   prefer:"resolution=merge-duplicates",
  });
 }
 // POST new bets without id
 for(let i=0;i<newBets.length;i+=500){
  const rows=newBets.slice(i,i+500).map(b=>{const r=makeRow(b);delete r.id;return r;});
  await supaFetch("/rest/v1/bets",{
   method:"POST",
   body:JSON.stringify(rows),
  });
 }
}

export async function supaDeleteAllBets() {
 // Même « tout supprimer » reste récupérable : suppression douce
 if(SOFT_DEL){try{await supaFetch("/rest/v1/bets?deleted_at=is.null&id=neq.0",{method:"PATCH",body:JSON.stringify({deleted_at:Date.now()})});return;}catch(e){if(!isSoftErr(e))throw e;SOFT_DEL=false;}}
 await supaFetch("/rest/v1/bets?id=neq.0",{method:"DELETE"});
 await supaFetch("/rest/v1/bets?id=eq.0",{method:"DELETE"});
}
// ── Copie complète sur le téléphone (IndexedDB : bien plus grand et durable que localStorage) ──
export function idbOpen(){return new Promise((res,rej)=>{try{const r=indexedDB.open("emeieks",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});}
export async function idbSet(k,v){const db=await idbOpen();return new Promise((res,rej)=>{const t=db.transaction("kv","readwrite");t.objectStore("kv").put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);});}
export async function idbGet(k){const db=await idbOpen();return new Promise((res,rej)=>{const t=db.transaction("kv","readonly");const r=t.objectStore("kv").get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}

// ── Suppression DOUCE : le pari est marqué deleted_at (récupérable dans la corbeille), jamais effacé.
// Si la colonne n'existe pas encore (SQL pas lancé) → ancienne suppression.
export let SOFT_DEL=true;
export const isSoftErr=e=>/deleted_at/.test(String((e&&e.message)||e));
export async function supaHardOrSoftDelete(ids){
 if(!ids||!ids.length)return;
 if(SOFT_DEL){
  try{await supaFetch("/rest/v1/bets?id=in.("+ids.join(",")+")",{method:"PATCH",body:JSON.stringify({deleted_at:Date.now(),updatedAt:Date.now()})});return;}
  catch(e){if(!isSoftErr(e))throw e;SOFT_DEL=false;}
 }
 await supaFetch("/rest/v1/bets?id=in.("+ids.join(",")+")",{method:"DELETE"});
}
// File des suppressions : gardée sur le téléphone tant que Supabase n'a pas confirmé
export const DQ_KEY="emeieks_del_queue";
export function dqGet(){try{return JSON.parse(localStorage.getItem(DQ_KEY)||"[]")||[];}catch(e){return [];}}
export function dqSet(a){try{localStorage.setItem(DQ_KEY,JSON.stringify(a));}catch(e){}}
export let dqBusy=null;
export async function dqFlush(){
 if(dqBusy)return dqBusy;
 // boucle : les suppressions ajoutées pendant l'envoi partent aussi
 dqBusy=(async()=>{for(let n=0;n<20;n++){const q=dqGet();if(!q.length)return;await supaHardOrSoftDelete(q);dqSet(dqGet().filter(x=>!q.includes(x)));}})();
 try{await dqBusy;}finally{dqBusy=null;}
}
export async function supaDeleteManyBets(ids){
 if(!ids||!ids.length)return;
 dqSet([...new Set([...dqGet(),...ids.map(String)])]);
 return dqFlush();
}
export async function supaDeleteOneBet(id){return supaDeleteManyBets([id]);}
export async function supaRestoreBet(id){
 await supaFetch("/rest/v1/bets?id=eq."+id,{method:"PATCH",body:JSON.stringify({deleted_at:null,updatedAt:Date.now()})});
}
// Tous les ids actifs sur Supabase (léger : seulement la colonne id)
export async function supaAllIds(){
 let out=[],after=null;
 for(;;){
  const q="/rest/v1/bets?select=id,player&order=id.desc&limit=1000"+(SOFT_DEL?"&deleted_at=is.null":"")+(after!=null?"&id=lt."+after:"");
  let r;try{r=await supaFetch(q);}catch(e){if(SOFT_DEL&&isSoftErr(e)){SOFT_DEL=false;continue;}throw e;}
  r=r||[];out=out.concat(r.filter(x=>!String(x.player||"").startsWith("__")).map(x=>String(x.id)));
  if(r.length<1000)break;after=r[r.length-1].id;
 }
 return out;
}
export const BET_SELECT="id,player,description,overUnder,odds,stake,bookmaker,status,game,league,role,team,datetime,isHeadshot,isLive,mapTag,profit,tournament,splits,updatedAt,pp_map_type,pp_line,pp_edge";
export const convRow=b=>{let splits;try{splits=b.splits?(typeof b.splits==="string"?JSON.parse(b.splits):b.splits):undefined;}catch(e){}
 return normalizeBet({...b,id:Number(b.id),odds:Number(b.odds),stake:Number(b.stake),profit:Number(b.profit)||0,splits,ppMapType:b.pp_map_type||null,ppLine:b.pp_line||null,ppEdge:b.pp_edge!=null?Number(b.pp_edge):null});};
export async function supaBetsByIds(ids,deleted){
 let out=[];
 for(let i=0;i<ids.length;i+=100){
  const r=await supaFetch("/rest/v1/bets?select="+BET_SELECT+(SOFT_DEL?",deleted_at":"")+"&id=in.("+ids.slice(i,i+100).join(",")+")");
  out=out.concat(r||[]);
 }
 return out;
}
export function unlinkTeam(alias){const a=teamKey0(alias);if(!TEAM_EQ[a])return false;const o={...TEAM_EQ};delete o[a];definir_TEAM_EQ(o);try{localStorage.setItem("v7_team_eq",JSON.stringify(TEAM_EQ));}catch(e){}
 cloudDb("settings?on_conflict=key",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{key:"team_eq",value:TEAM_EQ}]}).catch(()=>{});return true;}
