// Explorateur de stats et bilan de la semaine
import React, { useEffect, useMemo, useState } from "react";
import { BK_LOGOS } from "../donnees/images.js";
import { CS_MAPS, GAME_CFG } from "../donnees/reglages.js";
import { CUR, CURS, GNORM, _maxDe, _minDe, cutNorm, fmtM, isAdjBet, localYMD, normalizeRole, psAgg, teamKey, weekStart } from "../logique/calculs.js";
import { cloudDb } from "../donnees/supabase.js";
import { getAvatarSrc } from "../donnees/photos.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { LeagueLogo, aliasOf, anyTourLogo, capName, clubLeague, clubLogo, clubOfBet, effectiveTournament, logoOverride, money$,
  openPlayerSheet, openTourSheet, pcol, setLogoOverride, teamColors, useLogoColor } from "../composants/logos.jsx";
import { MAP_IMG, loadMapImg } from "../resultats/Resultats.jsx";
import { CS_ACTIVE, ClubBetPicker } from "../clubs/Clubs.jsx";

export function WeeklyRecap({bets,onClose}){
 const [off,setOff]=useState(()=>new Date().getDay()===0?0:-1); // dimanche : semaine en cours, sinon semaine passée
 const ws=weekStart(new Date());ws.setDate(ws.getDate()+off*7);const we=new Date(ws);we.setDate(we.getDate()+7);
 const prevS=new Date(ws);prevS.setDate(prevS.getDate()-7);
 const ymd=localYMD;const a=ymd(ws),z=ymd(we),pa=ymd(prevS);
 const done=bets.filter(b=>(b.status==="won"||b.status==="lost")&&!isAdjBet(b));
 const wk=done.filter(b=>{const d=String(b.datetime||"").slice(0,10);return d>=a&&d<z;});
 const pv=done.filter(b=>{const d=String(b.datetime||"").slice(0,10);return d>=pa&&d<a;});
 const ag=l=>{const n=l.length,w=l.filter(b=>b.status==="won").length,st=l.reduce((t,b)=>t+(b.stake||0),0),pr=l.reduce((t,b)=>t+(b.profit||0),0);return{n,w,l:n-w,st,pr,roi:st?pr/st*100:0};};
 const T=ag(wk),P=ag(pv);
 const seg={};const add=(k,b)=>{(seg[k]=seg[k]||[]).push(b);};
 wk.forEach(b=>{const ou=b.overUnder||"";const hs=(b.isHeadshot||/headshot/i.test(b.description||""))?"Headshots":"Kills";
  if(b.game&&ou)add(b.game+" · "+ou+(b.game==="CS2"?" "+hs:""),b);
  if(b.game&&b.role&&ou)add(b.game+" · "+b.role+" "+ou,b);
  if(/^duel/i.test(b.description||""))add("Duels",b);});
 const segs=Object.entries(seg).map(([k,l])=>({k,...ag(l)})).filter(x=>x.n>=3);
 const best=[...segs].sort((x,y)=>y.pr-x.pr)[0];const worst=[...segs].sort((x,y)=>x.pr-y.pr)[0];
 const byP={};wk.forEach(b=>{const k=capName(b.player||"?");(byP[k]=byP[k]||[]).push(b);});
 const pl=Object.entries(byP).map(([k,l])=>({k,...ag(l)}));
 const topP=[...pl].sort((x,y)=>y.pr-x.pr)[0],flopP=[...pl].sort((x,y)=>x.pr-y.pr)[0];
 const byD={};wk.forEach(b=>{const d=String(b.datetime||"").slice(0,10);byD[d]=(byD[d]||0)+(b.profit||0);});
 const days=["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map((l,i)=>{const d=new Date(ws);d.setDate(d.getDate()+i);const k=ymd(d);return{l,v:byD[k]||0,has:k in byD};});
 const maxAbs=Math.max(1,...days.map(d=>Math.abs(d.v)));
 const ov=ag(wk.filter(b=>b.overUnder==="Over")),un=ag(wk.filter(b=>b.overUnder==="Under"));
 const net=T.pr;
 const fmtD=d=>d.toLocaleDateString("fr-CA",{day:"numeric",month:"short"});
 const endD=new Date(we);endD.setDate(endD.getDate()-1);
 const col=v=>v>=0?"#22C55E":"#EF4444";
 const Box=({t,children})=>(<div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:16,padding:"12px 14px",marginBottom:10}}><div style={{fontSize:11,fontWeight:800,letterSpacing:0,color:"#9ca3af",marginBottom:8,textTransform:"none"}}>{t}</div>{children}</div>);
 const Li=({l,x})=>x?(<div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",padding:"5px 0",gap:8}}><span style={{fontSize:14,fontWeight:700,color:"#eef1f7",minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><span style={{color:"#9ca3af",fontWeight:600}}>{l} · </span>{x.k}</span><span style={{fontSize:14,fontWeight:900,color:col(x.pr),whiteSpace:"nowrap"}}>{fmtM(x.pr)} <span style={{fontSize:11,color:"#9ca3af",fontWeight:600}}>{x.w}-{x.l}</span></span></div>):null;
 return(<div onClick={onClose} style={{position:"fixed",inset:0,zIndex:480,background:"rgba(0,0,0,.8)",overflowY:"auto",WebkitOverflowScrolling:"touch",overscrollBehavior:"contain"}}>
  <div onClick={e=>e.stopPropagation()} style={{maxWidth:620,margin:"0 auto",minHeight:"100%",background:"#0B1220",padding:"16px 14px calc(30px + env(safe-area-inset-bottom))"}}>
   <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
    <button onClick={onClose} aria-label="Fermer" style={{width:38,height:38,borderRadius:19,border:"none",background:"rgba(255,255,255,.06)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={15} w={2.6}/></button>
    <div style={{flex:1}}><div style={{fontSize:22,fontWeight:900,color:"#fff"}}>Bilan de la semaine</div><div style={{fontSize:12.5,color:"#9ca3af"}}>{fmtD(ws)} → {fmtD(endD)}</div></div>
    <button onClick={()=>setOff(o=>o-1)} style={{width:36,height:36,borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#cbd5e1",cursor:"pointer"}}>‹</button>
    <button onClick={()=>setOff(o=>Math.min(0,o+1))} disabled={off>=0} style={{width:36,height:36,borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:off>=0?"#374151":"#cbd5e1",cursor:"pointer"}}>›</button>
   </div>
   {!T.n?<div style={{padding:30,textAlign:"center",color:"#9ca3af"}}>Aucun pari terminé cette semaine.</div>:<>
   <div style={{borderRadius:18,padding:"18px 16px",marginBottom:10,background:"radial-gradient(120% 150% at 88% 20%,"+col(T.pr)+"33 0%,rgba(11,18,32,0) 60%),linear-gradient(180deg,#0d1830,#09101f)",border:"1px solid rgba(255,255,255,.07)",borderBottom:"3px solid "+col(T.pr)}}>
    <div style={{fontSize:12,fontWeight:800,letterSpacing:1.2,color:"#9ca3af"}}>Profit</div>
    <div style={{fontSize:44,fontWeight:900,color:col(net),letterSpacing:-1.5,lineHeight:1.05}}>{fmtM(net)}</div>
    <div style={{fontSize:13,color:"#cbd5e1",fontWeight:600,marginTop:4}}>{T.w}-{T.l} · ROI <b style={{color:col(T.roi)}}>{(T.roi>=0?"+":"")+T.roi.toFixed(1)}%</b> · {T.n} paris</div>
    {P.n>0&&<div style={{fontSize:12.5,color:"#9ca3af",marginTop:4}}>Semaine d'avant : {fmtM(P.pr)} → <b style={{color:col(T.pr-P.pr)}}>{T.pr-P.pr>=0?"mieux":"moins bien"} ({fmtM(T.pr-P.pr)})</b></div>}
   </div>
   <Box t="Jour par jour">
    <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:4,alignItems:"end",height:90}}>
     {days.map(d=>(<div key={d.l} style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end",height:"100%",gap:3}}>
      <span style={{fontSize:9.5,fontWeight:800,color:d.has?col(d.v):"#4b5563"}}>{d.has?Math.round(d.v):""}</span>
      <div style={{width:"70%",height:Math.max(3,Math.abs(d.v)/maxAbs*56),borderRadius:4,background:d.has?col(d.v):"#1f2937"}}/>
      <span style={{fontSize:11,color:"#9ca3af"}}>{d.l}</span></div>))}
    </div>
   </Box>
   <Box t="Points clés">
    <Li l="Meilleur spot" x={best&&best.pr>0?best:null}/>
    <Li l="Pire spot" x={worst&&worst.pr<0?worst:null}/>
    <Li l="Meilleur joueur" x={topP&&topP.pr>0?topP:null}/>
    <Li l="Pire joueur" x={flopP&&flopP.pr<0?flopP:null}/>
    <div style={{display:"flex",gap:8,marginTop:8}}>{[["Over",ov],["Under",un]].map(([l,x])=>(<div key={l} style={{flex:1,background:"#0d1424",borderRadius:12,padding:"8px 10px"}}><div style={{fontSize:11,fontWeight:800,color:"#9ca3af"}}>{l.toUpperCase()} · {x.n}p</div><div style={{fontSize:17,fontWeight:900,color:col(x.pr)}}>{fmtM(x.pr)}</div></div>))}</div>
   </Box>
   </>}
  </div>
 </div>);
}
// ── EXPLORATEUR : n'importe quel sous-ensemble de paris → toutes les stats, chaque ligne cliquable ──
export function exHS(b){return !!b.isHeadshot||/headshot/i.test(b.description||"");}
export function exRole(b,ap){const p=ap&&ap[(b.player||"").toLowerCase().trim()];return normalizeRole(b.role||(p&&p.role)||"",b.game)||"";}
export function exNum(x){const v=parseFloat(String(x==null?"":x).replace(",","."));return isNaN(v)?null:v;}
export function exBkLine(b){const m=String(b.description||"").replace(",",".").match(/\d+(\.\d+)?/);return m?parseFloat(m[0]):exNum(b.line);}
export const EXD={p:null};export function exData(){if(!EXD.p)EXD.p=Promise.all([cloudDb("player_results?select=*&limit=20000").catch(()=>[]),cloudDb("map_results?select=*&limit=10000").catch(()=>[]),cloudDb("match_results?select=*&limit=5000").catch(()=>[])]).then(([pr,mp,mr])=>({pr:pr||[],mp:mp||[],mr:mr||[]})).catch(()=>{EXD.p=null;return {pr:[],mp:[],mr:[]};});return EXD.p;}
export function exAgg(l){const n=l.length,w=l.filter(b=>b.status==="won").length,lo=l.filter(b=>b.status==="lost").length,st=l.reduce((t,b)=>t+(b.stake||0),0),pr=l.reduce((t,b)=>t+(b.profit||0),0),od=l.reduce((t,b)=>t+(b.odds||0),0);
 return{n,w,l:lo,wr:w+lo?w/(w+lo)*100:0,roi:st?pr/st*100:0,pr,st,avgOdds:n?od/n:0};}
export const EX_ODDS=[[0,1.6,"< 1.60"],[1.6,1.8,"1.60–1.79"],[1.8,2.0,"1.80–1.99"],[2.0,2.3,"2.00–2.29"],[2.3,99,"2.30 +"]];
export function exDims(ap){return [
 {k:"sens",t:"Over / Under",v:b=>b.overUnder||null},
 {k:"type",t:"Kills / Headshots",v:b=>/duel/i.test(b.description||"")?"Duel":exHS(b)?"Headshots":"Kills"},
 {k:"game",t:"Jeu",v:b=>b.game||null},
 {k:"role",t:"Poste",v:b=>exRole(b,ap)||null},
 {k:"tour",t:"Ligue / tournoi",v:b=>effectiveTournament(b,ap)||"Hors tournoi"},
 {k:"ppmap",t:"Format PrizePicks",v:b=>b.ppMapType&&b.ppMapType!=="HIDE"?b.ppMapType:null},
 {k:"edge",t:"Écart PrizePicks",v:b=>{const e=spotEdge(b);return e==null||isNaN(e)?null:(Math.round(e*4)/4).toFixed(2);},sort:"num"},
 {k:"ppline",t:"Ligne PrizePicks",v:b=>{const v=exNum(b.ppLine);return v==null?null:v.toFixed(1);},sort:"num"},
 {k:"line",t:"Ligne jouée",v:b=>{const v=exBkLine(b);return v==null?null:v.toFixed(1);},sort:"num"},
 {k:"odds",t:"Tranche de cote",v:b=>{const o=b.odds||0;const r=EX_ODDS.find(([a,z])=>o>=a&&o<z);return r?r[2]:null;},sort:"odds"},
 {k:"bk",t:"Bookmaker",v:b=>b.bookmaker||null},
 {k:"live",t:"Live",v:b=>b.isLive?"Live":"Pré-match"},
 {k:"map",t:"Map",v:b=>b.mapTag||null},
 {k:"month",t:"Mois",v:b=>String(b.datetime||"").slice(0,7)||null,sort:"desc"},
 {k:"club",t:"Clubs",v:b=>b.team&&b.team!=="?"?b.team:null,top:15},
 {k:"player",t:"Joueurs",v:b=>{const p=String(b.player||"").trim();if(!p)return null;return capName(p.toLowerCase());},top:15},
];}
export function Explorer({bets,allPlayers,initial=[],title,onClose,teamLogos={},bkPhotos={}}){
 const [stack,setStack]=useState(initial);
 const [openDim,setOpenDim]=useState({});
 // contexte club / tournoi / bookmaker : en-tête dédié, dimensions utiles seulement
 const ctxF=initial.find(f=>f.k==="club")||initial.find(f=>f.k==="tour")||initial.find(f=>f.k==="bk");const ctxV=ctxF?String(ctxF.label).split(" : ").slice(1).join(" : "):"";const gameF=initial.find(f=>f.k==="game");const ctxG=gameF?String(gameF.label).split(" : ")[1]:"";
 const dims=useMemo(()=>{let D=exDims(allPlayers);if(ctxF){const hide=["ppmap","edge","ppline","line","odds","bk"];D=D.filter(d=>!hide.includes(d.k));const pi=D.findIndex(d=>d.k==="player"),ri=D.findIndex(d=>d.k==="role");if(pi>=0&&ri>=0){const [p]=D.splice(pi,1);D.splice(ri+1,0,{...p,top:30});}const ci=D.findIndex(d=>d.k==="club");if(ctxF.k==="tour"&&ci>=0){const [c]=D.splice(ci,1);D.splice(1+D.findIndex(d=>d.k==="player"),0,{...c,t:"Équipes",top:30});}}return D;},[allPlayers]);
 const logoOf=(k,v)=>{const sz=22;const box=ch=><span style={{width:sz,height:sz,borderRadius:k==="player"?"50%":5,overflow:"hidden",flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",background:"rgba(255,255,255,.05)"}}>{ch}</span>;
  if(k==="club"){const u=clubLogo(v,ctxG||null,teamLogos,allPlayers);return u?box(<img src={u} alt="" style={{width:"90%",height:"90%",objectFit:"contain"}}/>):null;}
  if(k==="tour")return <LeagueLogo league={v} size={sz}/>;
  if(k==="bk"){const u=BK_LOGOS[v]||bkPhotos[v];return u?box(<img src={u} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>):null;}
  if(k==="player"){const pl=allPlayers[String(v).toLowerCase().trim()]||Object.values(allPlayers||{}).find(p=>p&&cutNorm(p.name)===cutNorm(v));const u=pl&&getAvatarSrc(pl);return box(u?<img src={u} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:<b style={{fontSize:10,color:"#9ca3af"}}>{String(v).slice(0,2).toUpperCase()}</b>);}
  if(k==="game")return <GameLogo game={v} size={18}/>;return null;};
 const base=useMemo(()=>bets.filter(b=>(b.status==="won"||b.status==="lost"||b.status==="void")&&!isAdjBet(b)),[bets]);
 const [xst,setXst]=useState("all");const [xf,setXf]=useState([]);const [xd,setXd]=useState(null);
 useEffect(()=>{if(ctxF)exData().then(setXd);},[]);
 const list=useMemo(()=>base.filter(b=>stack.every(f=>f.fn(b))&&(xst==="all"||exHS(b)===(xst==="hs"))),[base,stack,xst]);
 const A=exAgg(list);const listAllX=list;
 const col=v=>v>=0?"#22C55E":"#EF4444";
 const push=(d,val)=>setStack(s=>[...s.filter(f=>f.k!==d.k),{k:d.k,label:d.t+" : "+val,fn:b=>d.v(b)===val}]);
 const groups=useMemo(()=>dims.map(d=>{const m={};list.forEach(b=>{const v=d.v(b);if(v==null||v==="")return;(m[v]=m[v]||[]).push(b);});
  let rows=Object.entries(m).map(([v,l])=>({v,...exAgg(l)}));
  if(d.sort==="num")rows.sort((a,b)=>parseFloat(a.v)-parseFloat(b.v));else if(d.sort==="odds")rows.sort((a,b)=>EX_ODDS.findIndex(x=>x[2]===a.v)-EX_ODDS.findIndex(x=>x[2]===b.v));else if(d.sort==="desc")rows.sort((a,b)=>b.v.localeCompare(a.v));else rows.sort((a,b)=>b.n-a.n);
  if(d.top)rows=rows.slice(0,d.top);return{d,rows};}).filter(g=>(g.rows.length>1||(ctxF&&g.d.k==="player"))&&!stack.some(f=>f.k===g.d.k)),[dims,list,stack]);
 const spots=useMemo(()=>{const all=[];groups.forEach(g=>g.rows.forEach(r=>{if(r.n>=5)all.push({...r,dim:g.d});}));
  return{best:[...all].sort((a,b)=>b.roi-a.roi).slice(0,3).filter(x=>x.roi>0),worst:[...all].sort((a,b)=>a.roi-b.roi).slice(0,3).filter(x=>x.roi<0)};},[groups]);
 const last=[...list].sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||""))).slice(0,10);
 const G="1fr 40px 46px 54px 72px";
 const Hd=()=><div style={{display:"grid",gridTemplateColumns:G,gap:6,padding:"8px 14px",fontSize:10.5,fontWeight:800,color:"#6B7280",textTransform:"none",letterSpacing:0}}><span></span><span style={{textAlign:"center"}}>N</span><span style={{textAlign:"center"}}>WR</span><span style={{textAlign:"center"}}>ROI</span><span style={{textAlign:"right"}}>Profit</span></div>;
 const Row=({lab,r,onClick,first})=><div onClick={onClick} title={r.n<5?"Moins de 5 paris : pas assez pour conclure":undefined} style={{display:"grid",gridTemplateColumns:G,gap:6,alignItems:"center",padding:"11px 14px",borderTop:first?"none":"1px solid #1a2233",cursor:onClick?"pointer":"default",opacity:r.n<5?.45:1}}>
  <span style={{fontSize:14.5,fontWeight:700,color:"#F3F4F6",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",display:"flex",alignItems:"center",gap:6}}>{lab}{onClick&&<span style={{color:"#4B5563",fontSize:12}}>›</span>}</span>
  <span style={{fontSize:13.5,color:"#9CA3AF",textAlign:"center"}}>{r.n}</span>
  <span style={{fontSize:13.5,fontWeight:700,textAlign:"center",color:r.wr>=55?"#22C55E":r.wr<45?"#EF4444":"#9CA3AF"}}>{Math.round(r.wr)}%</span>
  <span style={{fontSize:13.5,fontWeight:700,textAlign:"center",color:col(r.roi)}}>{(r.roi>=0?"+":"")+r.roi.toFixed(0)}%</span>
  <span style={{fontSize:14.5,fontWeight:800,textAlign:"right",color:col(r.pr)}}>{fmtM(r.pr)}</span></div>;
 const Card=({t,children,right})=><div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:16,marginTop:12,overflow:"hidden"}}>
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 14px 4px"}}><span style={{fontSize:15,fontWeight:800,color:"#F3F4F6"}}>{t}</span>{right}</div>{children}</div>;
 return(<div onClick={onClose} style={{position:"fixed",inset:0,zIndex:490,background:"rgba(0,0,0,.8)",overflowY:"auto",WebkitOverflowScrolling:"touch",overscrollBehavior:"contain"}}>
  <div className="ex-sheet" onClick={e=>e.stopPropagation()} style={{maxWidth:620,margin:"0 auto",minHeight:"100%",background:"#0B1220",padding:"calc(14px + env(safe-area-inset-top)) 14px calc(110px + env(safe-area-inset-bottom))",fontVariantNumeric:"tabular-nums",fontFamily:"Inter,system-ui,sans-serif"}}>
   <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
    <button onClick={onClose} aria-label="Fermer" style={{width:38,height:38,borderRadius:19,border:"none",background:"rgba(255,255,255,.07)",color:"#fff",cursor:"pointer",fontSize:16}}>✕</button>
    <div style={{fontSize:20,fontWeight:900,color:"#fff",flex:1,minWidth:0,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{ctxF?"":title||"Explorer"}</div>
   </div>
   {ctxF&&(()=>{const c1=ctxF.k==="club"?teamColors(ctxV)[0]:ctxF.k==="bk"?"#3B82F6":"#C9A55C";const lg=ctxF.k==="club"?clubLogo(ctxV,ctxG||null,teamLogos,allPlayers):ctxF.k==="bk"?(BK_LOGOS[ctxV]||bkPhotos[ctxV]):(typeof anyTourLogo==="function"?anyTourLogo(ctxV,ctxG):null);
    return <div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",marginBottom:10,borderRadius:16,background:"linear-gradient(120deg,"+c1+"55,"+c1+"14 55%,#0B1220)",border:"1px solid "+c1+"66"}}>
     <span style={{width:46,height:46,borderRadius:12,background:"rgba(255,255,255,.95)",display:"inline-flex",alignItems:"center",justifyContent:"center",overflow:"hidden",flexShrink:0}}>{lg?<img src={lg} alt="" style={{width:"82%",height:"82%",objectFit:"contain"}}/>:<b style={{color:"#0B1220",fontSize:18}}>{String(ctxV).slice(0,3).toUpperCase()}</b>}</span>
     <div style={{minWidth:0}}><div style={{fontSize:11,fontWeight:800,letterSpacing:1,color:"rgba(255,255,255,.7)"}}>{ctxF.k==="club"?"CLUB":ctxF.k==="bk"?"BOOKMAKER":"TOURNOI"}{ctxG?" · "+ctxG:""}</div><div style={{fontSize:22,fontWeight:900,color:"#fff",lineHeight:1.15,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{ctxV}</div></div>
     {ctxF.k==="club"&&(()=>{const L=clubLeague(ctxV,ctxG,allPlayers,bets);return L?<span style={{marginLeft:"auto",display:"flex",flexDirection:"column",alignItems:"center",gap:3,flexShrink:0}}><span style={{width:38,height:38,borderRadius:10,background:"rgba(0,0,0,.35)",border:"1px solid rgba(255,255,255,.15)",display:"inline-flex",alignItems:"center",justifyContent:"center"}}><LeagueLogo league={L} size={26}/></span><span style={{fontSize:10,fontWeight:800,color:"rgba(255,255,255,.75)",maxWidth:70,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{L}</span></span>:null;})()}</div>;})()}
   <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
    {stack.length===0&&!ctxF&&<span style={{fontSize:13,color:"#6B7280"}}>Tous les paris terminés</span>}
    {stack.map((f,i)=>ctxF&&initial.some(x=>x.k===f.k&&x.label===f.label)?null:<button key={f.k+i} onClick={()=>setStack(s=>s.filter((_,k)=>k!==i))} style={{display:"inline-flex",alignItems:"center",gap:6,padding:"6px 10px",borderRadius:20,border:"1px solid rgba(167,139,250,.4)",background:"rgba(124,58,237,.14)",color:"#DDD6FE",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{f.label}<span style={{opacity:.7}}>✕</span></button>)}
   </div>
   {ctxF&&(()=>{const listAll=listAllX;const C={pn:"#111827",ln:"#1F2937",mu:"#9CA3AF",gr:"#22C55E",rd:"#EF4444",yl:"#FBBF24"};const pc=v=>v>0?C.gr:v<0?C.rd:"#E5E7EB";const m$=v=>(v>0?"+":v<0?"−":"")+Math.abs(v).toFixed(2).replace(".",",");const pct=v=>v==null||isNaN(v)?"–":Math.round(v)+" %";
    const H=(t,beta)=><div style={{display:"flex",alignItems:"center",gap:8,fontSize:16,fontWeight:800,margin:"14px 2px 6px"}}>{t}{beta&&<span title="Calculé depuis tes résultats saisis" style={{fontSize:9.5,fontWeight:800,letterSpacing:.6,padding:"2px 6px",borderRadius:5,background:"rgba(59,130,246,.18)",color:"#93C5FD",border:"1px solid rgba(59,130,246,.4)"}}>BÊTA</span>}</div>;
    const Box=({cols,rows})=><div style={{background:C.pn,border:"1px solid "+C.ln,borderRadius:14,overflow:"hidden"}}><div style={{display:"grid",gridTemplateColumns:cols.map(c=>c[1]).join(" "),gap:6,padding:"7px 12px",fontSize:10.5,fontWeight:700,color:C.mu,borderBottom:"1px solid "+C.ln}}>{cols.map((c,i)=><span key={i} style={{textAlign:i?"right":"left"}}>{c[0]}</span>)}</div>
     {rows.map((r,j)=><div key={j} onClick={r.on} style={{display:"grid",gridTemplateColumns:cols.map(c=>c[1]).join(" "),gap:6,alignItems:"center",padding:"8px 12px",borderTop:j?"1px solid "+C.ln:"none",fontSize:13,cursor:r.on?"pointer":"default",background:r.tot?"#0F172A":"transparent"}}>{r.c.map((v,i)=><span key={i} style={{textAlign:i?"right":"left",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",minWidth:0}}>{v}</span>)}</div>)}</div>;
    // liens pari → map jouée
    const prI={};((xd&&xd.pr)||[]).forEach(r=>{prI[r.pkey+"|"+r.map_no+"|"+r.day]=r;});const nx=d=>{const t=new Date(d+"T12:00:00");t.setDate(t.getDate()+1);return t.toISOString().slice(0,10);};
    const prOf=b=>{const n=parseInt(String(b.mapTag||"").replace(/\D/g,""))||1;const k=typeof aliasOf==="function"?aliasOf(b.player):cutNorm(b.player);const d=String(b.datetime||"").slice(0,10);return prI[k+"|"+n+"|"+d]||prI[k+"|"+n+"|"+nx(d)]||null;};
    const mapOf=b=>{const r=prOf(b);return r&&r.map_name?r.map_name:null;};
    const MPK={};((xd&&xd.mp)||[]).forEach(x=>MPK[x.match_key+"|"+x.map_no]=x);
    const tk2=(a,b)=>{const x=teamKey(a),y=teamKey(b);return !!(x&&y&&(x===y||x.includes(y)||y.includes(x)));};
    const isDec=m=>!m.picked_by||/decid/i.test(m.picked_by);
    const mapOK=(m,team)=>xf.every(f=>f==="noot"?!m.ot:f==="ot"?!!m.ot:f==="dec"?isDec(m):!team?true:f==="ct"?tk2(m.first_ct,team):f==="t"?(!!m.first_ct&&!tk2(m.first_ct,team)):f==="pick"?(!isDec(m)&&tk2(m.picked_by,team)):f==="opick"?(!isDec(m)&&!tk2(m.picked_by,team)):true);
    const list=xf.length&&xd?listAll.filter(b=>{const r=prOf(b);if(!r)return false;const m=MPK[r.match_key+"|"+r.map_no];return !!m&&mapOK(m,r.team);}):listAll;
    const grp=(l,f)=>{const o={};l.forEach(b=>{const k=f(b);if(k==null)return;(o[k]=o[k]||[]).push(b);});return Object.entries(o).map(([k,a])=>({k,...exAgg(a)}));};
    const byMap=grp(list,mapOf).sort((a,b)=>b.n-a.n);const tot=exAgg(list);
    // stats des maps (club / tournoi)
    const MR={};((xd&&xd.mr)||[]).forEach(x=>MR[x.key]=x);
    const mps=((xd&&xd.mp)||[]).filter(x=>{const m=MR[x.match_key];if(!m||(ctxG&&GNORM(m.game)!==ctxG))return false;const sm=t=>{const a=teamKey(t),b=teamKey(ctxV);return !!(a&&b&&(a===b||a.includes(b)||b.includes(a)));};if(ctxF.k==="club")return sm(m.team1)||sm(m.team2);if(ctxF.k==="tour")return String(m.tournament||"").toLowerCase()===String(ctxV).toLowerCase();return false;});
    const mpsF=xf.length?mps.filter(m=>mapOK(m,ctxF.k==="club"?ctxV:null)):mps;
    const KM={};((xd&&xd.pr)||[]).forEach(r=>{if(ctxF.k==="club"){const a=teamKey(r.team),b=teamKey(ctxV);if(!(a&&b&&(a===b||a.includes(b)||b.includes(a))))return;}const k=r.match_key+"|"+r.map_no;KM[k]=(KM[k]||0)+(Number(xst==="hs"?r.hs:r.kills)||0);});
    const mg={};mpsF.forEach(x=>{const n=x.map_name||"—";(mg[n]=mg[n]||[]).push(x);});
    const mapRows=Object.entries(mg).sort((a,b)=>b[1].length-a[1].length).map(([n,a])=>{const km=a.map(x=>KM[x.match_key+"|"+x.map_no]).filter(Boolean);const ot=a.filter(x=>x.ot).length;const wn=ctxF.k==="club"?a.filter(x=>{const w=teamKey(x.winner),b=teamKey(ctxV);return w&&(w===b||w.includes(b)||b.includes(w));}).length:null;
     const rd=a.filter(x=>x.rounds);return {c:[<b>{n}</b>,a.length,<b>{km.length?(km.reduce((t,v)=>t+v,0)/km.length).toFixed(1).replace(".",","):"–"}</b>,rd.length?(rd.reduce((t,x)=>t+Number(x.rounds),0)/rd.length).toFixed(1).replace(".",","):"–",...(ctxF.k==="club"?[<span style={{color:wn/a.length>=.55?C.gr:wn/a.length<.45?C.rd:"#E5E7EB"}}>{pct(wn/a.length*100)}</span>]:[]),<span style={{color:ot?C.yl:C.mu}}>{pct(ot/a.length*100)} <span style={{color:"#6B7280"}}>({ot})</span></span>]};});
    const nM=new Set(mpsF.map(x=>x.match_key)).size,nOT=mpsF.filter(x=>x.ot).length;
    const kp=[["Paris",String(tot.n),tot.w+"-"+tot.l],["WR",pct(tot.wr),tot.avgOdds?"cote @"+tot.avgOdds.toFixed(2):null,tot.wr>=55?C.gr:tot.wr<45?C.rd:null],["Profit",m$(tot.pr),"ROI "+(tot.roi>0?"+":"")+(tot.roi||0).toFixed(1)+" %",pc(tot.pr)],...(ctxF.k==="bk"?[["Misé",Math.round(tot.st)+" "+CUR],["Cote moy.","@"+tot.avgOdds.toFixed(2)],["ROI",(tot.roi>0?"+":"")+tot.roi.toFixed(1)+" %",null,pc(tot.roi)]]:!mpsF.length?[]:[["Matchs",String(nM)],["Maps",String(mpsF.length)],...(ctxG==="LoL"||ctxG==="Dota2"?[]:[["OT",pct(nOT/mpsF.length*100),nOT?nOT+" OT":null,C.yl]])]),];
    const plRows=grp(list,b=>{const p=String(b.player||"").trim();return p?capName(p.toLowerCase()):null;}).sort((a,b)=>b.pr-a.pr);
    const tmRows=grp(list,b=>clubOfBet(b,allPlayers)||b.team||null).sort((a,b)=>b.pr-a.pr);
    const gmRows=grp(list,b=>b.game||null).sort((a,b)=>b.pr-a.pr);
    const bil=r=><span style={{color:C.mu}}>{r.w}-{r.l}</span>;const prf=r=><b style={{color:pc(r.pr)}}>{m$(r.pr)}</b>;
    return <div style={{fontVariantNumeric:"tabular-nums"}}>
     {ctxG==="CS2"&&<div style={{display:"flex",gap:6,margin:"0 0 4px"}}>{[["all","Tout"],["kills","Kills"],["hs","Headshots"]].map(([k,l])=><button key={k} onClick={()=>setXst(k)} aria-pressed={xst===k} style={{flex:1,height:34,borderRadius:10,border:"1px solid "+(xst===k?"#A78BFA":C.ln),background:xst===k?"rgba(124,58,237,.2)":C.pn,color:xst===k?"#fff":C.mu,fontWeight:700,fontSize:13,cursor:"pointer"}}>{l}</button>)}</div>}
     {ctxF.k!=="bk"&&(ctxG==="CS2"||ctxG==="Valorant"||!ctxG)&&<div style={{display:"flex",gap:6,flexWrap:"wrap",margin:"8px 0 0"}}>{[["noot","Sans OT"],["ot","OT"],...(ctxF.k!=="bk"?[["ct","Départ CT"],["t","Départ T"],["pick","Pick équipe"],["opick","Pick adverse"]]:[]),["dec","Decider"]].map(([k,l])=>{const on=xf.includes(k);const grpOf=x=>["ot","noot"].includes(x)?1:["ct","t"].includes(x)?2:3;return <button key={k} onClick={()=>setXf(a=>on?a.filter(x=>x!==k):[...a.filter(x=>grpOf(x)!==grpOf(k)),k])} aria-pressed={on} style={{height:30,padding:"0 11px",borderRadius:8,border:"1px solid "+(on?"#FBBF24":C.ln),background:on?"rgba(251,191,36,.14)":C.pn,color:on?"#FDE68A":C.mu,fontWeight:700,fontSize:12,cursor:"pointer"}}>{l}</button>;})}{xf.length>0&&<button onClick={()=>setXf([])} style={{height:30,padding:"0 10px",border:"none",background:"none",color:"#A78BFA",fontWeight:700,fontSize:12,cursor:"pointer"}}>Effacer</button>}</div>}
     {H("Résumé")}
     <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8}}>{kp.map(([t,v,sub,c])=><div key={t} style={{background:"radial-gradient(120% 120% at 100% 0%,"+(c||"#A78BFA")+"1c,rgba(17,24,39,0) 60%),"+C.pn,border:"1px solid "+C.ln,borderRadius:14,padding:"11px 8px",textAlign:"center",display:"flex",flexDirection:"column",justifyContent:"center",minHeight:74}}><div style={{fontSize:10.5,fontWeight:800,letterSpacing:".6px",color:C.mu}}>{t.toUpperCase()}</div><div style={{fontSize:19,fontWeight:900,color:c||"#F3F4F6",margin:"3px 0 2px",lineHeight:1.1}}>{v}</div><div style={{fontSize:10.5,color:C.mu,minHeight:13}}>{sub||"\u00a0"}</div></div>)}</div>
     <div className="ex-grid"><div>
     {ctxF.k==="club"&&plRows.length>0&&<>{H("Mes joueurs")}<Box cols={[["JOUEUR","minmax(0,1fr)"],["PARIS","44px"],["BILAN","52px"],["PROFIT","82px"]]} rows={plRows.map(r=>({on:()=>setStack(s=>[...s.filter(f=>f.k!=="player"),{k:"player",label:"Joueur : "+r.k,fn:b=>String(b.player||"").trim().toLowerCase()===r.k.toLowerCase()}]),c:[<span style={{display:"inline-flex",alignItems:"center",gap:8}}>{logoOf("player",r.k)}<b>{r.k}</b></span>,r.n,bil(r),prf(r)]}))}/></>}
     {ctxF.k==="bk"&&gmRows.length>0&&<>{H("Par jeu")}<Box cols={[["JEU","minmax(0,1fr)"],["PARIS","44px"],["WR","48px"],["PROFIT","82px"]]} rows={gmRows.map(r=>({c:[<span style={{display:"inline-flex",alignItems:"center",gap:8}}><GameLogo game={r.k} size={16}/><b>{r.k}</b></span>,r.n,pct(r.wr),prf(r)]}))}/></>}
     {ctxF.k==="club"&&ctxG==="CS2"&&<div style={{marginTop:14}}><ClubMapPool team={ctxV} game="CS2"/></div>}
     {!(ctxF.k==="club"&&ctxG==="CS2")&&mapRows.length>0&&<>{H("Par carte",1)}<Box cols={[["CARTE","minmax(0,1fr)"],["MAPS","40px"],[xst==="hs"?"HS/MAP":"K/MAP","54px"],["RDS","44px"],...(ctxF.k==="club"?[["WIN","50px"]]:[]),["OT","66px"]]} rows={mapRows}/></>}
     {byMap.length>0&&<>{H("Mes paris par carte",1)}<Box cols={[["CARTE","minmax(0,1fr)"],["BILAN","52px"],["WR","48px"],["PROFIT","82px"]]} rows={byMap.map(r=>({c:[<b>{r.k}</b>,bil(r),<b style={{color:r.wr>=55?C.gr:r.wr<45?C.rd:"#E5E7EB"}}>{pct(r.wr)}</b>,prf(r)]})).concat([{tot:1,c:[<span style={{fontSize:11,fontWeight:800,color:C.mu}}>TOTAL</span>,bil(tot),<b>{pct(tot.wr)}</b>,prf(tot)]}])}/></>}
     </div><div>
     {!xd&&<div style={{fontSize:12,color:C.mu,margin:"8px 2px"}}>Chargement des cartes…</div>}
     {false&&<div style={{fontSize:12,color:C.mu,margin:"8px 2px"}}>Aucun match saisi pour {ctxV}.</div>}
     {(()=>{const ou=grp(list,b=>b.overUnder||null);const mn=grp(list,b=>b.mapTag||null).sort((a,b)=>String(a.k).localeCompare(String(b.k)));const lv=grp(list,b=>b.isLive?"Live":"Pré-match");
      const row=r=>({c:[<b>{r.k}</b>,r.n,bil(r),<b style={{color:r.wr>=55?C.gr:r.wr<45?C.rd:"#E5E7EB"}}>{pct(r.wr)}</b>,prf(r)]});const cols=[["","minmax(0,1fr)"],["PARIS","44px"],["BILAN","52px"],["WR","44px"],["PROFIT","82px"]];
      return <>{ou.length>0&&<>{H("Over / Under")}<Box cols={[["SENS","minmax(0,1fr)"],...cols.slice(1)]} rows={ou.map(row)}/></>}
       {mn.length>0&&<>{H("Par map n°")}<Box cols={[["MAP","minmax(0,1fr)"],...cols.slice(1)]} rows={mn.map(row)}/></>}
       {lv.length>1&&<>{H("Live / pré-match")}<Box cols={[["","minmax(0,1fr)"],...cols.slice(1)]} rows={lv.map(row)}/></>}</>;})()}
     {ctxF.k==="tour"&&tmRows.length>0&&<>{H("Équipes")}<Box cols={[["ÉQUIPE","minmax(0,1fr)"],["PARIS","44px"],["BILAN","52px"],["PROFIT","82px"]]} rows={tmRows.slice(0,30).map(r=>({on:()=>setStack(s=>[...s.filter(f=>f.k!=="club"),{k:"club",label:"Club : "+r.k,fn:b=>teamKey(b.team||clubOfBet(b,allPlayers)||"")===teamKey(r.k)}]),c:[<span style={{display:"inline-flex",alignItems:"center",gap:8}}>{logoOf("club",r.k)}<b>{r.k}</b></span>,r.n,bil(r),prf(r)]}))}/></>}
     {(ctxF.k==="tour"||ctxF.k==="bk")&&plRows.length>0&&<>{H("Meilleurs joueurs")}<Box cols={[["JOUEUR","minmax(0,1fr)"],["PARIS","44px"],["BILAN","52px"],["PROFIT","82px"]]} rows={plRows.slice(0,10).map(r=>({on:()=>setStack(s=>[...s.filter(f=>f.k!=="player"),{k:"player",label:"Joueur : "+r.k,fn:b=>String(b.player||"").trim().toLowerCase()===r.k.toLowerCase()}]),c:[<span style={{display:"inline-flex",alignItems:"center",gap:8}}>{logoOf("player",r.k)}<b>{r.k}</b></span>,r.n,bil(r),prf(r)]}))}/></>}
     </div></div>
    </div>;})()}
   {ctxF?null:A.n===0?<div style={{padding:"40px 10px",textAlign:"center",color:"#9CA3AF",fontSize:15}}>Aucun pari ne correspond.</div>:<>
   <div style={{marginTop:12,borderRadius:18,padding:"18px 16px",background:"radial-gradient(120% 150% at 88% 20%,"+(A.pr>=0?"#22C55E":"#EF4444")+"2a 0%,rgba(11,18,32,0) 60%),linear-gradient(180deg,#0d1830,#09101f)",border:"1px solid rgba(255,255,255,.07)"}}>
    <div style={{fontSize:12,fontWeight:800,color:"#9CA3AF",letterSpacing:1}}>Profit</div>
    <div style={{fontSize:40,fontWeight:900,letterSpacing:-1.2,color:A.pr>=0?"#22C55E":"#EF4444",lineHeight:1.1}}>{fmtM(A.pr)}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginTop:14}}>
     {[["Paris",A.n,"#E5E7EB"],["Bilan",A.w+"-"+A.l,"#E5E7EB"],["Réussite",Math.round(A.wr)+"%",A.wr>=55?"#22C55E":A.wr<45?"#EF4444":"#E5E7EB"],["ROI",(A.roi>=0?"+":"")+A.roi.toFixed(1)+"%",col(A.roi)],["Misé",fmtM(A.st).replace("+",""),"#E5E7EB"],["Cote moy.","@"+A.avgOdds.toFixed(2),"#E5E7EB"],["Mise moy.",(A.n?Math.round(A.st/A.n):0)+CURS(),"#E5E7EB"],["Profit/pari",fmtM(A.n?A.pr/A.n:0),col(A.pr)]].map(([l,v,c])=>
      <div key={l}><div style={{fontSize:10.5,color:"#6B7280",fontWeight:700,textTransform:"none"}}>{l}</div><div style={{fontSize:16,fontWeight:800,color:c,marginTop:2}}>{v}</div></div>)}
    </div>
   </div>
   {list.length>=3&&(()=>{const srt=[...list].sort((a,b)=>String(a.datetime||"").localeCompare(String(b.datetime||"")));let c=0;const pts=[0,...srt.map(b=>(c+=b.profit||0))];
    const W=560,H=90,mn=_minDe(pts),mx=_maxDe(pts),rg=mx-mn||1;const xy=pts.map((v,i)=>[i/(pts.length-1)*W,H-6-(v-mn)/rg*(H-12)]);
    const d="M"+xy.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" L");const z=H-6-(0-mn)/rg*(H-12);const up=c>=0;
    const half=Math.floor(srt.length/2);const p1=srt.slice(0,half).reduce((t,b)=>t+(b.profit||0),0),p2=srt.slice(half).reduce((t,b)=>t+(b.profit||0),0);
    return <Card t="Évolution" right={<span style={{fontSize:12,fontWeight:700,color:p2>=p1?"#22C55E":"#EF4444"}}>{p2>=p1?"En hausse":"En baisse"} récemment</span>}>
     <svg viewBox={"0 0 "+W+" "+H} style={{width:"100%",height:90,display:"block",padding:"4px 0 8px"}} preserveAspectRatio="none">
      <line x1="0" x2={W} y1={z} y2={z} stroke="#334155" strokeDasharray="4 4" strokeWidth="1"/>
      <path d={d} fill="none" stroke={up?"#22C55E":"#EF4444"} strokeWidth="2.2" vectorEffect="non-scaling-stroke"/>
     </svg>
     <div style={{display:"flex",justifyContent:"space-between",padding:"0 14px 12px",fontSize:12,color:"#9CA3AF"}}><span>1re moitié : <b style={{color:col(p1)}}>{fmtM(p1)}</b></span><span>2e moitié : <b style={{color:col(p2)}}>{fmtM(p2)}</b></span></div>
    </Card>;})()}

   {groups.map(({d,rows})=>{const LIM=8;const all=!!openDim[d.k];const shown=all?rows:rows.slice(0,LIM);return(
    <Card key={d.k} t={d.t} right={<span style={{fontSize:12,color:"#6B7280"}}>{rows.length}</span>}>
     <Hd/>{shown.map((r,i)=><Row key={r.v} first={i===0} lab={<>{logoOf(d.k,r.v)}<span style={{overflow:"hidden",textOverflow:"ellipsis"}}>{r.v}</span></>} r={r} onClick={()=>push(d,r.v)}/>)}
     {rows.length>LIM&&<button onClick={()=>setOpenDim(o=>({...o,[d.k]:!all}))} style={{width:"100%",padding:11,border:"none",borderTop:"1px solid #1a2233",background:"rgba(124,58,237,.07)",color:"#C4B5FD",fontWeight:800,fontSize:12.5,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{all?"Réduire":"Voir les "+rows.length}</button>}
    </Card>);})}
   <Card t="Derniers paris">
    {last.map((b,i)=><div key={b.id||i} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderTop:i?"1px solid #1a2233":"none"}}>
     <span style={{width:4,alignSelf:"stretch",borderRadius:2,background:b.status==="won"?"#22C55E":b.status==="lost"?"#EF4444":"#6B7280"}}/>
     <div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:700,color:"#F3F4F6",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{b.player} <span style={{color:"#9CA3AF",fontWeight:600}}>{b.overUnder||""} {String(b.description||"").replace(/^(Over|Under)\s/,"")}</span></div>
      <div style={{fontSize:12,color:"#6B7280"}}>{String(b.datetime||"").slice(0,10)} · @{(b.odds||0).toFixed(2)} · {b.stake}{CURS()}</div></div>
     <span style={{fontSize:14,fontWeight:800,color:col(b.profit||0)}}>{fmtM(b.profit||0)}</span></div>)}
   </Card>
   </>}
  </div>
 </div>);
}

// ── RECHERCHE : je coche ce que je veux, j'obtiens la stat ──
// ── Meilleurs coups : où monter / baisser tes unités, par jeu ──
export function spotEdge(b){const m=String(b.description||"").replace(",",".").match(/-?\d+(\.\d+)?/);const bk=m?parseFloat(m[0]):NaN;const pp=parseFloat(String(b.ppLine||"").replace(",","."));
 const n=b.ppMapType==="Map 1+2"?2:b.ppMapType==="Map 1+2+3"?3:1;if(isNaN(bk)||isNaN(pp))return b.ppEdge!=null&&b.ppEdge!==""?Number(b.ppEdge):null;return b.overUnder==="Over"?pp/n-bk:bk-pp/n;}
export function ClubMapPool({team,game}){
 const [d,setD]=useState(null);const [sort,setSort]=useState("n");const [open,setOpen]=useState(null);const [mi,setMi]=useState(MAP_IMG||{});useEffect(()=>{loadMapImg().then(x=>x&&setMi(x)).catch(()=>{});},[]);
 const same=(a,b)=>{const x=teamKey(a),y=teamKey(b);return !!(x&&y&&(x===y||x.includes(y)||y.includes(x)));};
 useEffect(()=>{let ok=true;exData().then(X=>{if(!ok)return;const mine=(X.mr||[]).filter(m=>GNORM(m.game)==="CS2"&&(same(m.team1,team)||same(m.team2,team)));const K=new Set(mine.map(m=>m.key));
  const TK={};(X.pr||[]).forEach(r=>{if(!K.has(r.match_key))return;const k=r.match_key+"|"+r.map_no;const o=TK[k]=TK[k]||{me:0,all:0};const v=Number(r.kills)||0;o.all+=v;if(same(r.team,team))o.me+=v;});
  setD({mine,mp:(X.mp||[]).filter(x=>K.has(x.match_key)),tk:TK});}).catch(e=>{if(ok)setD({mine:[],mp:[],tk:{},err:String(e)});});return()=>{ok=false;};},[team]);
 if(game!=="CS2")return null;
 const box={background:"#111827",border:"1px solid #1F2937",borderRadius:16,overflow:"hidden",marginBottom:14};
 if(!d)return <div style={{...box,padding:14,fontSize:13,color:"#6b7280"}}>Chargement du map pool…</div>;
 const MK={};d.mine.forEach(m=>MK[m.key]=m);
 const S={};const nm=x=>{const k=String(x||"").toLowerCase().replace(/[^a-z0-9]/g,"");return CS_ACTIVE.concat(CS_MAPS||[]).find(m=>m.toLowerCase().replace(/[^a-z0-9]/g,"")===k)||x;};
 const get=n=>S[n]=S[n]||{n:0,w:0,l:0,rd:0,rdN:0,diff:0,ot:0,pick:0,pickW:0,opick:0,opickW:0,dec:0,decW:0,ban:0,oban:0,ct:0,ctW:0,tt:0,ttW:0,last:[]};
 let tot=0;
 d.mp.forEach(x=>{const m=MK[x.match_key];if(!m||!x.map_name)return;const me1=same(m.team1,team);const a=Number(me1?x.score1:x.score2),b=Number(me1?x.score2:x.score1);if(isNaN(a)||isNaN(b)||(a===0&&b===0))return;
  const o=get(nm(x.map_name));const won=x.winner?same(x.winner,team):a>b;tot++;o.n++;won?o.w++:o.l++;o.diff+=a-b;const r=Number(x.rounds)||a+b;if(r){o.rd+=r;o.rdN++;}if(x.ot)o.ot++;
  const dec=!x.picked_by||/decid/i.test(x.picked_by);if(dec){o.dec++;if(won)o.decW++;}else if(same(x.picked_by,team)){o.pick++;if(won)o.pickW++;}else{o.opick++;if(won)o.opickW++;}
  if(x.first_ct){if(same(x.first_ct,team)){o.ct++;if(won)o.ctW++;}else{o.tt++;if(won)o.ttW++;}}
  const tk=(d.tk||{})[x.match_key+"|"+x.map_no];if(tk&&tk.all){o.kN=(o.kN||0)+1;o.kMe=(o.kMe||0)+tk.me;o.kAll=(o.kAll||0)+tk.all;}
  o.last.push({day:m.day,a,b,won,opp:me1?m.team2:m.team1});});
 let vN=0;d.mine.forEach(m=>{if(!Array.isArray(m.vetos)||!m.vetos.length)return;vN++;m.vetos.forEach(v=>{if(v.act!=="ban"||!v.map)return;const o=get(nm(v.map));if(v.team&&same(v.team,team))o.ban++;else o.oban++;});});
 CS_ACTIVE.forEach(get);
 const rows=Object.entries(S).map(([k,o])=>({k,...o,wr:o.n?o.w/o.n*100:null,pct:tot?o.n/tot*100:0,rdAvg:o.rdN?o.rd/o.rdN:null}));
 const srt={n:(a,b)=>b.n-a.n||(b.wr||0)-(a.wr||0),wr:(a,b)=>(b.n?b.wr:-1)-(a.n?a.wr:-1)||b.n-a.n,ban:(a,b)=>b.ban-a.ban,rd:(a,b)=>(b.rdAvg||0)-(a.rdAvg||0)}[sort];
 rows.sort(srt);
 const pl=rows.filter(r=>r.n>=2);const best=[...pl].sort((a,b)=>b.wr-a.wr||b.n-a.n)[0],worst=[...pl].sort((a,b)=>a.wr-b.wr||b.n-a.n)[0],most=[...rows].sort((a,b)=>b.n-a.n)[0],perma=vN?[...rows].sort((a,b)=>b.ban-a.ban)[0]:null,fav=[...rows].sort((a,b)=>b.pick-a.pick)[0];
 const wc=v=>v==null?"#6b7280":v>=60?"#22C55E":v>=45?"#FBBF24":"#EF4444";const p0=v=>v==null?"–":Math.round(v)+" %";const f1=v=>v==null?"–":v.toFixed(1).replace(".",",");
 const nMatch=d.mine.filter(m=>m.score1!=null).length;
 const Card=({t,r,v,c})=>r?<div style={{flex:"1 1 46%",minWidth:0,padding:"11px 12px",borderRadius:13,background:c+"14",border:"1px solid "+c+"40"}}><div style={{fontSize:11,fontWeight:700,color:"#9ca3af"}}>{t}</div><div style={{fontSize:16,fontWeight:800,color:"#eef1f7",marginTop:2}}>{r.k}</div><div style={{fontSize:12,fontWeight:700,color:c}}>{v}</div></div>:null;
 return <div style={{marginBottom:14}}>
  <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",margin:"4px 2px 8px"}}><span style={{fontSize:17,fontWeight:800,color:"#eef1f7"}}>Map pool</span><span style={{fontSize:12,color:"#9ca3af"}}>{nMatch} match{nMatch>1?"s":""} · {tot} maps{vN?" · "+vN+" vetos":""}</span></div>
  {tot===0?<div style={{...box,padding:14,fontSize:13,color:"#9ca3af",lineHeight:1.5}}>Aucune map saisie pour {team}. Les stats se remplissent quand tu colles les maps HLTV dans Résultats.</div>:<>
  <div style={{display:"flex",gap:4,background:"#070b16",border:"1px solid rgba(255,255,255,.07)",borderRadius:12,padding:3,marginBottom:8}}>
   {[["n","Plus jouées"],["wr","Winrate"],["ban","Bans"],["rd","Rounds"]].map(([k,l])=><button key={k} onClick={()=>setSort(k)} style={{flex:1,padding:"8px 4px",borderRadius:9,border:"none",background:sort===k?"rgba(124,58,237,.25)":"transparent",color:sort===k?"#DDD6FE":"#9ca3af",fontSize:12.5,fontWeight:800,cursor:"pointer"}}>{l}</button>)}
  </div>
  <div style={box}>
   {rows.map((r,i)=>{const op=open===r.k;const img=mi[r.k]||null;return <div key={r.k} style={{borderTop:i?"1px solid rgba(255,255,255,.06)":"none"}}>
    <button onClick={()=>setOpen(op?null:r.k)} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"11px 12px",background:img?"linear-gradient(90deg,rgba(17,24,39,.96) 35%,rgba(17,24,39,.75)),center/cover url("+img+")":"transparent",border:"none",color:"#eef1f7",cursor:"pointer",textAlign:"left"}}>
     <div style={{flex:1,minWidth:0}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}><b style={{fontSize:15.5}}>{r.k}</b>{r.n===0&&<span style={{fontSize:11,color:"#9ca3af",fontWeight:800,background:"rgba(255,255,255,.06)",padding:"1px 6px",borderRadius:5}}>PAS JOUÉ</span>}{r.ban>0&&<span style={{fontSize:10.5,fontWeight:800,color:"#F87171",background:"rgba(248,113,113,.12)",padding:"1px 6px",borderRadius:5}}>BAN ×{r.ban}</span>}{r.pick>0&&<span style={{fontSize:10.5,fontWeight:800,color:"#60A5FA",background:"rgba(96,165,250,.12)",padding:"1px 6px",borderRadius:5}}>PICK ×{r.pick}</span>}</div>
      <div style={{fontSize:12.5,color:"#9ca3af",marginTop:5}}>{r.n?<><b style={{color:"#e5e7eb"}}>{r.w}-{r.l}</b>{r.rdAvg?" · "+f1(r.rdAvg)+" rounds":""}{r.kN?" · "+f1(r.kAll/r.kN)+" kills":""}</>:"Pas joué"}</div>
     </div>
     <div style={{textAlign:"right",flexShrink:0}}><div style={{fontSize:20,fontWeight:800,color:wc(r.wr)}}>{p0(r.wr)}</div></div>
    </button>
    {op&&r.n>0&&<div style={{padding:"2px 12px 12px",display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:6}}>
     {[["Rounds / map",f1(r.rdAvg)],["Écart moyen",(r.diff>=0?"+":"")+f1(r.diff/r.n)],["Prolongations",r.ot+" ("+p0(r.ot/r.n*100)+")"],
       ["Leur pick",r.pick?r.pickW+"-"+(r.pick-r.pickW):"–"],["Pick adverse",r.opick?r.opickW+"-"+(r.opick-r.opickW):"–"],["Decider",r.dec?r.decW+"-"+(r.dec-r.decW):"–"],
       ["Départ CT",r.ct?r.ctW+"-"+(r.ct-r.ctW):"–"],["Départ T",r.tt?r.ttW+"-"+(r.tt-r.ttW):"–"],["Bannie",r.ban+"× / adv. "+r.oban+"×"],
       ["Kills équipe / map",r.kN?f1(r.kMe/r.kN):"–"],["Kills total / map",r.kN?f1(r.kAll/r.kN):"–"],["Kills / round",r.kN&&r.rdAvg?(r.kAll/r.kN/r.rdAvg).toFixed(2).replace(".",","):"–"]].map(([l,v])=><div key={l} style={{padding:"8px 9px",borderRadius:10,background:"rgba(255,255,255,.035)",border:"1px solid rgba(255,255,255,.06)"}}><div style={{fontSize:10.5,color:"#9ca3af",fontWeight:700}}>{l}</div><div style={{fontSize:14,fontWeight:800,marginTop:2}}>{v}</div></div>)}
     <div style={{gridColumn:"1 / -1",marginTop:4}}>{r.last.slice(0,5).map((g,j)=><div key={j} style={{display:"flex",justifyContent:"space-between",fontSize:12.5,padding:"5px 2px",borderTop:j?"1px solid rgba(255,255,255,.05)":"none"}}><span style={{color:"#9ca3af"}}>{String(g.day||"").slice(5).split("-").reverse().join("/")} · vs {g.opp}</span><b style={{color:g.won?"#22C55E":"#EF4444"}}>{g.a}-{g.b}</b></div>)}</div>
    </div>}
   </div>;})}
  </div></>}
 </div>;}
export function ClubSheet({team,game,bets,allPlayers,teamLogos,onClose}){
 const [liveMode,setLiveMode]=useState("all");
 const [logoMode,setLogoMode]=useState(()=>{const l=clubLogo(team,game,teamLogos,allPlayers);return (l&&logoOverride()[l])||"";});
 const isHSb=b=>!!b.isHeadshot||/headshot/i.test(b.description||"");
 const logo=clubLogo(team,game,teamLogos,allPlayers);
 const acc=(GAME_CFG[game]||{}).accent||"#A78BFA";
 const col=useLogoColor(logo,acc);
 useEffect(()=>{const k=e=>{if(e.key==="Escape")onClose();};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[onClose]);
 const roster=Object.values(allPlayers).filter(p=>p&&p.team===team&&p.game===game);
 const league=(roster.find(p=>p.league)||{}).league||"";
 const [lg,setLg]=useState(league);
 const mineAll=bets.filter(b=>b.game===game&&clubOfBet(b,allPlayers)===team&&(liveMode==="all"||(game==="CS2"?(liveMode==="hs"?isHSb(b):!isHSb(b)):(liveMode==="live"?!!b.isLive:!b.isLive))));
 const tot=psAgg(mineAll);
 const rows=roster.map(p=>{const k=(p.name||"").toLowerCase().trim();const l=mineAll.filter(b=>(b.player||"").toLowerCase().trim()===k);return{p,...psAgg(l),pending:l.filter(b=>b.status==="pending").length};})
  .sort((a,b)=>(b.n?1:0)-(a.n?1:0)||b.profit-a.profit);
 const rosterKeys=new Set(roster.map(p=>(p.name||"").toLowerCase().trim()));
 const formerMap={};mineAll.forEach(b=>{const k=(b.player||"").toLowerCase().trim();if(!k||rosterKeys.has(k))return;(formerMap[k]=formerMap[k]||[]).push(b);});
 const former=Object.entries(formerMap).map(([k,l])=>{const p=allPlayers[k]||{name:l[0].player};return{p,...psAgg(l),pending:l.filter(b=>b.status==="pending").length,now:p.team||"Agent libre"};}).sort((a,b)=>b.profit-a.profit);
 const tMap={};mineAll.forEach(b=>{const k=b.tournament||b.league||"Sans tournoi";(tMap[k]=tMap[k]||[]).push(b);});
 const tours=Object.entries(tMap).map(([t,l])=>{const last=l.reduce((m,b)=>String(b.datetime||"")>m?String(b.datetime||""):m,"");return{t,last,...psAgg(l),pending:l.filter(b=>b.status==="pending").length};}).sort((a,b)=>b.last.localeCompare(a.last));
 const [adding,setAdding]=useState(false);const [addQ,setAddQ]=useState("");const [pick,setPick]=useState(null);
 useEffect(()=>{const o=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=o;};},[]);
 const addList=(()=>{const qq=addQ.trim().toLowerCase();if(qq.length<2)return [];return Object.keys(allPlayers).filter(k=>{const p=allPlayers[k];return p&&p.game===game&&p.team!==team&&k.includes(qq)&&!k.includes(":");}).slice(0,8);})();
 const startPick=(nm,toTeam)=>{const l=bets.filter(b=>b.game===game&&(b.player||"").toLowerCase().trim()===nm).sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));
  setPick({name:nm,team:toTeam,game,list:l,sel:new Set(l.filter(b=>clubOfBet(b,allPlayers)!==toTeam).map(b=>String(b.id)))});setAdding(false);setAddQ("");};
 const Stat=({l,v,c})=>(<div style={{flex:1,minWidth:0,background:"#0f1524",border:"1px solid rgba(255,255,255,.07)",borderRadius:14,padding:"12px 10px",textAlign:"center"}}>
  <div style={{fontSize:11,color:"#7c8599",fontWeight:700,textTransform:"none",letterSpacing:0}}>{l}</div>
  <div style={{fontSize:20,fontWeight:900,color:c||"#eef1f7",marginTop:4}}>{v}</div></div>);
 return(
  <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:460,background:"#0B1220",overflowY:"auto",WebkitOverflowScrolling:"touch",overscrollBehavior:"contain",touchAction:"pan-y"}}>
   <div onClick={e=>e.stopPropagation()} style={{maxWidth:760,margin:"0 auto",minHeight:"100%",background:"#0B1220",paddingBottom:"calc(60px + env(safe-area-inset-bottom))"}}>
   {pick&&<ClubBetPicker pick={pick} setPick={setPick} team={pick.team} onClose={()=>setPick(null)}/>}
    <div style={{position:"relative",overflow:"hidden",containerType:"inline-size",background:"radial-gradient(120% 150% at 88% 30%,"+col+"55 0%,rgba(11,18,32,0) 58%),linear-gradient(180deg,#0d1830 0%,#09101f 100%)",borderBottom:"3px solid "+col}}>
     <div style={{position:"absolute",left:"2%",top:"50%",transform:"translateY(-50%)",fontSize:"min(150px, calc(96cqw / "+(Math.max(4,team.length)*0.66).toFixed(2)+"))",fontWeight:900,letterSpacing:-2,whiteSpace:"nowrap",color:"transparent",WebkitTextStroke:"1.5px "+col+"66",pointerEvents:"none",textTransform:"none",lineHeight:1}}>{team}</div>
     <button onClick={onClose} aria-label="Fermer" style={{position:"absolute",top:12,left:12,zIndex:3,width:36,height:36,borderRadius:18,border:"none",background:"rgba(0,0,0,.4)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={16} w={2.6}/></button>
     <div style={{position:"relative",zIndex:2,display:"flex",alignItems:"center",gap:16,padding:"64px 18px 26px",minHeight:190}}>
      {logo?<div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,flexShrink:0}}><img src={logo} alt={team} style={{width:"clamp(80px,22vw,120px)",height:"clamp(80px,22vw,120px)",objectFit:"contain",flexShrink:0,filter:"drop-shadow(0 6px 18px rgba(0,0,0,.5))"}}/>
       <button onClick={e=>{e.stopPropagation();const nx=logoMode===""?"w":logoMode==="w"?"o":"";setLogoOverride(logo,nx);setLogoMode(nx);}} style={{padding:"3px 9px",borderRadius:8,border:"1px solid rgba(255,255,255,.12)",background:"rgba(0,0,0,.35)",color:"#cbd5e1",fontSize:10.5,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Logo : {logoMode==="w"?"Blanc":logoMode==="o"?"Original":"Auto"}</button></div>
       :<div style={{width:96,height:96,borderRadius:24,background:col,display:"flex",alignItems:"center",justifyContent:"center",fontSize:30,fontWeight:900,color:"#fff"}}>{team.slice(0,3).toUpperCase()}</div>}
      <div style={{minWidth:0}}>
       <div style={{fontSize:"clamp(26px,7.5vw,40px)",fontWeight:900,color:"#fff",letterSpacing:-1,lineHeight:1.05}}>{team}</div>
       <div style={{display:"flex",alignItems:"center",gap:7,marginTop:10,flexWrap:"wrap",fontSize:14,color:"#cbd5e1",fontWeight:600}}>
        <GameLogo game={game} size={18}/><span style={{color:acc}}>{game}</span>
        <span style={{color:"#5b6478"}}>•</span><button onClick={e=>{e.stopPropagation();const v=window.prompt("Ligue de "+team+" ("+game+")",lg);if(v==null)return;const nv=v.trim();setLg(nv);
         cloudDb("players?team=eq."+encodeURIComponent(team)+"&game=eq."+encodeURIComponent(game),{method:"PATCH",body:{league:nv}}).catch(()=>{});
         window.dispatchEvent(new CustomEvent("emeieks-club-league",{detail:{team,game,league:nv}}));}}
         style={{background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"2px 8px",color:"inherit",font:"inherit",cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5}}>{lg||"Ajouter une ligue"}<Ic n="edit" s={11}/></button>
       </div>
      </div>
     </div>
    </div>
    <div style={{padding:"14px 14px 0"}}>
     <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
      {(game==="LoL"||game==="CS2")&&<div style={{display:"flex",gap:4,background:"#070b16",border:"1px solid rgba(255,255,255,.07)",borderRadius:12,padding:3,width:"100%",marginBottom:4,flexBasis:"100%"}}>
       {(game==="CS2"?[["all","Tous"],["hs","Headshots"],["kills","Kills"]]:[["all","Tous"],["live","Live"],["nolive","Non live"]]).map(([k,l])=><button key={k} onClick={()=>setLiveMode(k)} style={{flex:1,padding:"9px 4px",borderRadius:9,border:"none",background:liveMode===k?(k==="live"||k==="hs"?"linear-gradient(135deg,#EF4444,#f43f5e)":"linear-gradient(135deg,#7c3aed,#a855f7)"):"transparent",color:liveMode===k?"#fff":"#7c8599",fontSize:13,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}</button>)}
      </div>}
      <Stat l="Profit" v={money$(tot.profit)} c={pcol(tot.profit)}/>
      <Stat l="Paris" v={tot.n}/>
      <Stat l="Réussite" v={tot.wr.toFixed(0)+"%"}/>
      <Stat l="ROI" v={tot.roi.toFixed(1)+"%"} c={pcol(tot.roi)}/>
     </div>
     <ClubMapPool team={team} game={game}/>
     <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"4px 2px 8px"}}>
      <span style={{fontSize:12,fontWeight:800,letterSpacing:0,textTransform:"none",color:"#9ca3af"}}>Joueurs</span>
      <button onClick={()=>setAdding(v=>!v)} style={{padding:"5px 11px",borderRadius:9,border:"1px solid rgba(167,139,250,.35)",background:"rgba(124,58,237,.12)",color:"#c4b5fd",fontSize:12,fontWeight:800,cursor:"pointer"}}>{adding?"Annuler":"+ Ajouter un joueur"}</button>
     </div>
     {adding&&<div style={{marginBottom:10}}>
      <input autoFocus value={addQ} onChange={e=>setAddQ(e.target.value)} placeholder={"Nom du joueur ("+game+")"} style={{width:"100%",height:40,borderRadius:11,border:"1px solid rgba(255,255,255,.12)",padding:"0 12px",color:"#eef1f7",fontSize:14,outline:"none"}}/>
      {addQ.trim().length>=2&&<div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:12,marginTop:6,overflow:"hidden"}}>
       {addList.map(nm=>(<button key={nm} onClick={()=>startPick(nm,team)} style={{width:"100%",display:"flex",justifyContent:"space-between",padding:"10px 12px",background:"transparent",border:"none",borderTop:"1px solid rgba(255,255,255,.05)",color:"#eef1f7",fontSize:14,fontWeight:700,cursor:"pointer",textAlign:"left"}}>{capName(nm)}<span style={{fontSize:11.5,color:"#9ca3af",fontWeight:600}}>{(allPlayers[nm]&&allPlayers[nm].team)||"sans club"}</span></button>))}
       {!addList.includes(addQ.trim().toLowerCase())&&<button onClick={()=>startPick(addQ.trim().toLowerCase(),team)} style={{width:"100%",padding:"10px 12px",background:"transparent",border:"none",borderTop:"1px solid rgba(255,255,255,.05)",color:"#a78bfa",fontSize:13,fontWeight:700,cursor:"pointer",textAlign:"left"}}>+ Créer « {addQ.trim()} »</button>}
      </div>}
     </div>}
     <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,overflow:"hidden"}}>
      {rows.length===0&&<div style={{padding:14,fontSize:13,color:"#6b7280"}}>Aucun joueur enregistré dans ce club.</div>}
      {rows.map((r,i)=>{const ph=r.p.photo_url||r.p.avatar_url;return(
       <button key={r.p.name} onClick={()=>{onClose();openPlayerSheet(r.p.name);}} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"10px 12px",background:"transparent",border:"none",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
        <span style={{width:44,height:44,borderRadius:22,overflow:"hidden",background:"rgba(255,255,255,.05)",flexShrink:0,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
         {ph?<img src={ph} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:<span style={{fontSize:16,fontWeight:800,color:"#9ca3af",marginBottom:11}}>{(r.p.name||"?")[0].toUpperCase()}</span>}</span>
        <span style={{flex:1,minWidth:0}}>
         <span style={{display:"block",fontSize:15,fontWeight:800,color:"#eef1f7"}}>{capName(r.p.name)}{r.p.role&&<span style={{fontSize:11,fontWeight:700,color:"#9ca3af",marginLeft:7}}>{r.p.role}</span>}</span>
         <span style={{fontSize:11.5,color:"#7c8599"}}>{r.n?r.won+"-"+r.lost+" · "+r.wr.toFixed(0)+"% · ROI "+(r.roi>=0?"+":"")+r.roi.toFixed(1)+"%":"–"}{r.pending?" · "+r.pending+" en cours":""}</span>
        </span>
        <span style={{fontSize:15,fontWeight:800,color:r.n?pcol(r.profit):"#4b5563"}}>{r.n?money$(r.profit):"—"}</span>
        <span role="button" title="Changer de club" onClick={e=>{e.stopPropagation();const nt=window.prompt("Nouveau club de "+capName(r.p.name)+" :",team);if(nt&&nt.trim()&&nt.trim()!==team)startPick((r.p.name||"").toLowerCase().trim(),nt.trim());}} style={{width:30,height:30,borderRadius:8,border:"1px solid rgba(255,255,255,.1)",display:"flex",alignItems:"center",justifyContent:"center",color:"#c4b5fd",fontSize:14,flexShrink:0}}>⇄</span>
       </button>);})}
     </div>
     {former.length>0&&<>
      <div style={{fontSize:12,fontWeight:800,letterSpacing:0,textTransform:"none",color:"#9ca3af",margin:"18px 2px 8px"}}>Anciens joueurs</div>
      <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,overflow:"hidden"}}>
       {former.map((r,i)=>{const ph=r.p.photo_url||r.p.avatar_url;return(
        <button key={r.p.name} onClick={()=>{onClose();openPlayerSheet(r.p.name);}} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"10px 12px",background:"transparent",border:"none",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif",opacity:.9}}>
         <span style={{width:40,height:40,borderRadius:20,overflow:"hidden",background:"rgba(255,255,255,.05)",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",filter:"grayscale(.6)"}}>
          {ph?<img src={ph} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:<span style={{fontSize:15,fontWeight:800,color:"#9ca3af"}}>{(r.p.name||"?")[0].toUpperCase()}</span>}</span>
         <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:14,fontWeight:800,color:"#d1d5db"}}>{capName(r.p.name)}<span style={{fontSize:11,fontWeight:600,color:"#7c8599",marginLeft:7}}>→ {r.now}</span></span>
          <span style={{fontSize:11.5,color:"#7c8599"}}>{r.n?r.won+"-"+r.lost+" · "+r.wr.toFixed(0)+"% · ROI "+(r.roi>=0?"+":"")+r.roi.toFixed(1)+"%":"–"}{r.pending?" · "+r.pending+" en cours":""}</span>
         </span>
         <span style={{fontSize:15,fontWeight:800,color:r.n?pcol(r.profit):"#4b5563"}}>{r.n?money$(r.profit):"—"}</span>
        </button>);})}
      </div></>}
     {tours.length>0&&<>
      <div style={{fontSize:12,fontWeight:800,letterSpacing:0,textTransform:"none",color:"#9ca3af",margin:"18px 2px 8px"}}>Par tournoi</div>
      <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,overflow:"hidden"}}>
       {tours.map((r,i)=>(
        <div key={r.t} onClick={r.t!=="Sans tournoi"?()=>{onClose();openTourSheet(r.t,game);}:undefined} style={{display:"flex",alignItems:"center",gap:12,padding:"11px 12px",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",cursor:r.t!=="Sans tournoi"?"pointer":"default"}}>
         <span style={{width:34,height:34,borderRadius:9,background:"rgba(255,255,255,.04)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:"#fbbf24"}}>{(()=>{const tl=anyTourLogo(r.t,game);return tl?<img src={tl} alt="" style={{width:26,height:26,objectFit:"contain"}} onError={e=>{e.target.style.display="none";}}/>:<Ic n="trophy" s={16}/>;})()}</span>
         <span style={{flex:1,minWidth:0}}>
          <span style={{display:"block",fontSize:14,fontWeight:800,color:"#eef1f7",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.t}</span>
          <span style={{fontSize:11.5,color:"#7c8599"}}>{r.n?r.won+"-"+r.lost+" · "+r.wr.toFixed(0)+"% · ROI "+(r.roi>=0?"+":"")+r.roi.toFixed(1)+"%":"–"}{r.pending?" · "+r.pending+" en cours":""}</span>
         </span>
         <span style={{fontSize:15,fontWeight:800,color:r.n?pcol(r.profit):"#4b5563"}}>{r.n?money$(r.profit):"—"}</span>
        </div>))}
      </div></>}
    </div>
   </div>
  </div>
 );
}
