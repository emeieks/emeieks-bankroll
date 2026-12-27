// Bot EV : Board, historique, cuts PrizePicks et Betby
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GNORM, cutNorm, localYMD, rsDay, teamKey } from "../logique/calculs.js";
import { cloudDb } from "../donnees/supabase.js";
import { GameLogo, SV } from "../composants/base.jsx";
import { buildLogoIdx, findLogo, openClubSheet, openPlayerEditor, openPlayerSheet, teamAbbr, teamColors, teamLogoOf } from "../composants/logos.jsx";
import { simMatchK } from "../logique/simulation.js";

export function Jersey({c1,c2,logo,size=118}){const id="j"+Math.random().toString(36).slice(2,8);
 return(<svg width={size} height={size*0.9} viewBox="0 0 120 108" style={{display:"block",filter:"drop-shadow(0 10px 14px rgba(0,0,0,.55))"}}>
  <defs>
   <linearGradient id={id+"b"} x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".38"/><stop offset=".22" stopColor="#000" stopOpacity=".05"/><stop offset=".5" stopColor="#fff" stopOpacity=".10"/><stop offset=".78" stopColor="#000" stopOpacity=".05"/><stop offset="1" stopColor="#000" stopOpacity=".40"/></linearGradient>
   <linearGradient id={id+"v"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".12"/><stop offset=".6" stopColor="#000" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".30"/></linearGradient>
   <clipPath id={id+"c"}><path d="M38 6 L16 14 L2 40 L19 50 L27 40 L27 104 L93 104 L93 40 L101 50 L118 40 L104 14 L82 6 Q60 22 38 6 Z"/></clipPath>
  </defs>
  <g clipPath={"url(#"+id+"c)"}>
   <rect x="0" y="0" width="120" height="108" fill={c1}/>
   <path d="M2 40 L19 50 L27 40 L27 30 L16 14 Z M118 40 L101 50 L93 40 L93 30 L104 14 Z" fill={c2} opacity=".9"/>
   <path d="M27 40 L27 104 M93 40 L93 104" stroke={c2} strokeWidth="3" opacity=".55"/>
   <rect x="0" y="0" width="120" height="108" fill={"url(#"+id+"b)"}/>
   <rect x="0" y="0" width="120" height="108" fill={"url(#"+id+"v)"}/>
  </g>
  <path d="M38 6 Q60 22 82 6 L76 4 Q60 16 44 4 Z" fill={c2}/>
  <path d="M44 4 Q60 16 76 4" stroke="#000" strokeOpacity=".35" strokeWidth="1" fill="none"/>
  <path d="M38 6 L16 14 L2 40 L19 50 L27 40 L27 104 L93 104 L93 40 L101 50 L118 40 L104 14 L82 6 Q60 22 38 6 Z" fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="1.2"/>
  {logo&&<image href={logo} x="64" y="30" width="18" height="18" preserveAspectRatio="xMidYMid meet" style={{opacity:.95}}/>}
 </svg>);}
export function CutCard({player,team,club,role,opp,logo,photo,when,hot,tag,children,foot,onDetails,back,warn,game}){const [flip,setFlip]=useState(false);const [gear,setGear]=useState(false);const act=back?()=>setFlip(f=>!f):onDetails;const [c1]=teamColors(team);const ab=teamAbbr(team);const [imgOk,setImgOk]=useState(true);
 const live=when==="LIVE";
 const face={position:"absolute",inset:0,backfaceVisibility:"hidden",WebkitBackfaceVisibility:"hidden",background:"linear-gradient(180deg,"+c1+"14 0%,#0D1017 55%,#0A0C12 100%)",border:"1px solid "+(hot?"#7CFC00":c1+"55"),borderRadius:18,overflow:"hidden",boxShadow:"0 14px 30px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.06)"};
 const gi=(t,fn)=><button key={t} onClick={e=>{e.stopPropagation();setGear(false);fn();}} style={{display:"block",width:"100%",textAlign:"left",padding:"9px 12px",border:"none",background:"transparent",color:"#e5e7eb",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"}}>{t}</button>;
 return(<div style={{perspective:1100,height:276,minWidth:0}}><div style={{position:"relative",height:"100%",transition:"transform .55s cubic-bezier(.2,.8,.2,1)",transformStyle:"preserve-3d",transform:flip?"rotateY(180deg)":"none"}}>
 <div style={{...face,display:"flex",flexDirection:"column",alignItems:"center"}}>
  <div style={{width:"100%",height:158,position:"relative",overflow:"hidden",background:"radial-gradient(80% 85% at 50% 105%,"+c1+"cc 0%,"+c1+"40 42%,transparent 75%),linear-gradient(160deg,#1a1f2b,#0b0e14)"}}>
   {logo?<img src={logo} alt="" aria-hidden="true" style={{position:"absolute",top:"45%",left:"50%",width:110,height:110,objectFit:"contain",transform:"translate(-50%,-50%)",opacity:.12}}/>
    :<div style={{position:"absolute",top:6,left:0,right:0,textAlign:"center",fontFamily:"'Barlow Condensed',Inter,sans-serif",fontSize:66,fontWeight:800,lineHeight:1,color:"rgba(0,0,0,.18)",letterSpacing:2}}>{ab}</div>}
   {photo&&imgOk
    ?<img src={photo} alt={player} onError={()=>setImgOk(false)} style={{position:"absolute",left:"50%",bottom:0,transform:"translateX(-50%)",height:146,maxWidth:"92%",objectFit:"contain",objectPosition:"bottom",filter:"drop-shadow(0 10px 18px rgba(0,0,0,.65))",WebkitMaskImage:"linear-gradient(180deg,#000 80%,transparent)",maskImage:"linear-gradient(180deg,#000 80%,transparent)"}}/>
    :<div style={{position:"absolute",left:"50%",bottom:-6,transform:"translateX(-50%)"}}><Jersey c1={c1} c2={teamColors(team)[1]} logo={logo} size={124}/></div>}
   <div aria-hidden="true" style={{position:"absolute",inset:0,background:"linear-gradient(115deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.07) 48%,rgba(255,255,255,0) 60%),linear-gradient(0deg,#0D1017 0%,transparent 28%)",pointerEvents:"none"}}/>
   <button onClick={e=>{e.stopPropagation();setGear(g=>!g);}} aria-label="Modifier" style={{position:"absolute",right:8,top:8,width:30,height:30,borderRadius:9,border:"none",background:"rgba(0,0,0,.4)",color:"#e5e7eb",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",zIndex:3}}>
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button>
   {act&&<button onClick={act} aria-label="Lignes Betby" style={{position:"absolute",left:8,top:8,width:30,height:30,borderRadius:9,border:"none",background:"rgba(0,0,0,.35)",color:"#e5e7eb",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
    <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><rect x="0" y="6" width="2.6" height="6" rx="1" fill="currentColor"/><rect x="4.5" y="3" width="2.6" height="9" rx="1" fill="currentColor"/><rect x="9" y="0" width="2.6" height="12" rx="1" fill="currentColor"/></svg></button>}
   {tag&&<span style={{position:"absolute",right:9,top:9,fontSize:10,fontWeight:800,color:"#e5e7eb",background:"rgba(0,0,0,.35)",borderRadius:6,padding:"2px 6px"}}>{tag}</span>}
   {warn&&<button onClick={e=>{e.stopPropagation();warn.onClick();}} title={"Club différent : ton site dit « "+warn.site+" », PrizePicks/Betby disent « "+warn.pp+" ». Toucher pour corriger."} aria-label="Club à vérifier" style={{position:"absolute",right:42,top:9,width:28,height:28,borderRadius:14,border:"none",background:"#f59e0b",color:"#1a1205",fontWeight:900,fontSize:16,cursor:"pointer",boxShadow:"0 2px 8px rgba(0,0,0,.4)"}}>!</button>}
   <span style={{position:"absolute",left:9,bottom:9,width:28,height:28,borderRadius:8,background:"rgba(16,19,26,.9)",border:"1px solid "+c1,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>{logo?<img src={logo} alt="" style={{width:20,height:20,objectFit:"contain"}}/>:<span style={{fontSize:9,fontWeight:900,color:c1}}>{ab}</span>}</span>
   {role&&<span style={{position:"absolute",right:9,bottom:11,fontSize:10,fontWeight:900,color:"#0B0E14",background:c1,borderRadius:6,padding:"3px 7px",letterSpacing:.3}}>{String(role).toUpperCase()}</span>}
  </div>
   {gear&&<div onClick={e=>e.stopPropagation()} style={{position:"absolute",right:8,top:42,zIndex:4,minWidth:150,borderRadius:10,background:"#151a24",border:"1px solid rgba(255,255,255,.1)",boxShadow:"0 10px 24px rgba(0,0,0,.55)",overflow:"hidden"}}>
    {gi("Photo / infos joueur",()=>openPlayerEditor(player))}{gi("Changer de club",()=>openPlayerSheet(player))}{gi("Logo / infos club",()=>openClubSheet(club||team,game))}{gi("Fiche joueur",()=>openPlayerSheet(player))}</div>}
  <div style={{marginTop:10,fontSize:17,fontWeight:900,color:"#fff",letterSpacing:-.3,textAlign:"center",maxWidth:"92%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{player}</div>
  <div style={{fontSize:11.5,color:"#9aa3b2",marginTop:2,whiteSpace:"nowrap",maxWidth:"94%",overflow:"hidden",textOverflow:"ellipsis"}}>{club||team} · vs <b style={{color:"#e5e7eb"}}>{opp?teamAbbr(opp):"?"}</b> <span style={{color:live?"#f43f5e":"#eab308",fontWeight:800}}>{when}</span></div>
  <div style={{padding:"6px 8px 0",width:"100%",boxSizing:"border-box"}}>{children}</div>
  {foot&&<button onClick={act||undefined} style={{marginTop:"auto",width:"100%",border:"none",borderTop:"1px solid rgba(255,255,255,.07)",background:"transparent",padding:"9px 6px",fontSize:11.5,color:"#9aa3b2",textAlign:"center",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",cursor:act?"pointer":"default",fontFamily:"Inter,sans-serif"}}>{foot}{act?" ›":""}</button>}
 </div>
 {back&&<div style={{...face,transform:"rotateY(180deg)",display:"flex",flexDirection:"column"}}>
  <div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 10px 8px",borderBottom:"1px solid rgba(255,255,255,.07)"}}>
   {logo&&<img src={logo} alt="" style={{width:18,height:18,objectFit:"contain"}}/>}<span style={{flex:1,fontSize:13.5,fontWeight:900,color:"#fff",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{player}</span>
   <button onClick={act} aria-label="Retourner la carte" style={{width:30,height:30,borderRadius:9,border:"none",background:"rgba(255,255,255,.06)",color:"#cbd5e1",cursor:"pointer",fontSize:15}}>↺</button></div>
  <div style={{flex:1,overflowY:"auto",padding:"10px 10px 4px"}}>{flip?back:null}</div>
 </div>}
 </div></div>);}

// Dos de carte : lignes Betby compactes, map par map (Under), écart vs PrizePicks
export function BetbyMini({rows,stat,per,tg}){const L=rows.filter(r=>r.stat===stat);if(!L.length)return <div style={{padding:16,fontSize:12,color:"#6b7280",textAlign:"center"}}>Pas de ligne Betby</div>;
 const ev=L.reduce((a,r)=>(!a||String(r.start||"")>String(a.start||""))?r:a,null).event_id;const cur=L.filter(r=>r.event_id===ev);
 const maps=[...new Set(cur.map(r=>r.map))].sort();
 // Lignes retirées par Betby : on garde seulement celles du dernier passage (±45 min). En live, Betby n'est plus enregistré → dernière ligne d'avant-match.
 const tm=r=>Date.parse(r.updated_at||"")||0;const st0=Date.parse((cur[0]||{}).start||"");const started=!!st0&&st0<=Date.now();
 const fresh=a=>{const mx=Math.max(0,...a.map(tm));return a.filter(r=>mx-tm(r)<=(started?15:45)*6e4);};
 const preOnly=started&&Math.max(0,...cur.map(tm))<st0;
 return <div>{maps.map(m=><div key={m} style={{marginBottom:10}}>
  <div style={{fontSize:10.5,fontWeight:900,color:"#9aa3b2",letterSpacing:.6,margin:"0 2px 5px"}}>MAP {m}{preOnly&&<span style={{color:"#f59e0b",marginLeft:6}}>· AVANT-MATCH</span>}</div>
  {fresh(cur.filter(r=>r.map===m)).sort((a,b)=>a.line-b.line).map(r=>{const v=per==null?null:Math.round((r.line-per)*100)/100;const bad=v!=null&&v<=0;return(
   <div key={r.key} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"7px 9px",marginBottom:4,borderRadius:8,background:"#1d2733",fontSize:12.5,fontWeight:700,color:"#e5e7eb",opacity:bad?.4:1,textDecoration:bad?"line-through":"none"}}>
    <span>U {r.line}{v!=null&&<span style={{color:"#9aa3b2",marginLeft:5}}>({v>0?"+":""}{v})</span>}{(()=>{const t=tg&&tg[[r.pkey,r.stat,String(r.map),Number(r.line)].join("|")];return t?<span style={{marginLeft:6,fontSize:9.5,fontWeight:900,padding:"1px 5px",borderRadius:5,textDecoration:"none",display:"inline-block",background:t==="bot"?"rgba(34,197,94,.18)":"rgba(124,58,237,.22)",color:t==="bot"?"#86efac":"#c4b5fd"}}>{t==="bot"?"BOT":"SIM"}</span>:null;})()}</span><span>{r.odds_under}</span></div>);})}
 </div>)}</div>;}
// Fenêtre « lignes Betby » d'un joueur (ouverte depuis une carte)
export function BetbyModal({rows,stat,player,per,onClose}){return(<div onClick={onClose} style={{position:"fixed",inset:0,zIndex:620,background:"rgba(0,0,0,.72)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
 <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,maxHeight:"84vh",overflowY:"auto",background:"#111827",borderRadius:"20px 20px 0 0",padding:"12px 14px calc(96px + env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><span style={{fontSize:16,fontWeight:900,color:"#fff"}}>{player} · lignes Betby</span><button onClick={onClose} aria-label="Fermer" style={{width:34,height:34,border:"none",background:"transparent",color:"#9ca3af",fontSize:20,cursor:"pointer"}}>×</button></div>
  {rows.filter(r=>r.stat===stat).length?<BetbyLadder rows={rows} stat={stat} player={player} per={per}/>:<div style={{padding:"20px 4px",fontSize:13,color:"#6b7280"}}>Aucune ligne Betby pour ce joueur en ce moment.</div>}
 </div></div>);}





// ── Historique des cuts PrizePicks d'un joueur (depuis « Ajouter un pari ») ──
export const PP_CACHE={};export const ppRowsOf=nm=>{const k=cutNorm(nm);if(!PP_CACHE[k]||PP_CACHE[k].t<Date.now()-5*60e3)PP_CACHE[k]={t:Date.now(),p:cloudDb("cut_history?source=eq.pp&pkey=eq."+encodeURIComponent(k)+"&order=at.desc&limit=400").then(r=>Array.isArray(r)?r:[]).catch(()=>{delete PP_CACHE[k];return [];})};return PP_CACHE[k].p;};
export function PPHistModal({player,onClose,allPlayers={},teamLogos={},hs=false}){
 const [rows,setRows]=useState(null);const [st,setSt]=useState(hs?"headshots":"kills");
 useEffect(()=>{ppRowsOf(player).then(setRows);},[player]);
 const clean=t=>String(t||"").replace(/\s*MAPS?\s*\d.*$/i,"").trim();
 const idx=useMemo(()=>buildLogoIdx(teamLogos,allPlayers),[teamLogos,allPlayers]);
 const pl=Object.values(allPlayers||{}).find(p=>p&&cutNorm(p.name)===cutNorm(player))||{};
 const tsv=t=>{if(!t)return 0;const d=new Date(/^\d+$/.test(String(t))?Number(t)*(Number(t)<1e12?1000:1):t);return isNaN(d)?0:d.getTime();};
 const day=t=>{const v=tsv(t);return v?new Date(v).toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit"}):"";};
 const hm=t=>{const v=tsv(t);return v?new Date(v).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"";};
 const L=(rows||[]).filter(r=>r.stat===st);const hasHS=(rows||[]).some(r=>r.stat==="headshots");
 // Un bloc par match (même jour, même adversaire), le plus récent en haut
 const G={};L.forEach(r=>{const k=day(r.start||r.at)+"|"+teamKey(clean(r.match));const o=G[k]||(G[k]={k,t:0,opp:clean(r.match),team:pl.team||clean(r.team)||"",rows:[]});o.rows.push(r);o.t=Math.max(o.t,tsv(r.start||r.at));if(!o.team&&r.team)o.team=clean(r.team);});
 const matches=Object.values(G).sort((a,b)=>b.t-a.t);
 const ORD=["1+2","1+2+3","1","2","3","4","5","4+5"];const lab=m=>m==="1+2"?"Map 1+2":m==="1+2+3"?"Map 1+2+3":m==="4+5"?"Map 4+5":"Map "+m;
 const T=t=>{const u=findLogo(idx,t,pl.game);return <span style={{display:"inline-flex",alignItems:"center",gap:6,minWidth:0}}>{u?<img src={u} alt="" style={{width:20,height:20,objectFit:"contain",flexShrink:0}}/>:null}<span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t||"?"}</span></span>;};
 return(<div onClick={onClose} style={{position:"fixed",inset:0,zIndex:640,background:"rgba(0,0,0,.72)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,maxHeight:"84vh",overflowY:"auto",background:"#111827",borderRadius:"20px 20px 0 0",padding:"12px 14px calc(96px + env(safe-area-inset-bottom))",boxSizing:"border-box",fontFamily:"Inter,sans-serif"}}>
   <div style={{display:"flex",alignItems:"center",gap:8}}>
    <span style={{flex:1,fontSize:16.5,fontWeight:800,color:"#fff"}}>🕐 {player}</span>
    {hasHS&&<div style={{display:"flex",padding:2,borderRadius:8,background:"rgba(255,255,255,.05)"}}>{[["kills","Kills"],["headshots","HS"]].map(([k,l])=><button key={k} onClick={()=>setSt(k)} style={{height:26,padding:"0 10px",borderRadius:6,border:"none",background:st===k?"#7c3aed":"transparent",color:st===k?"#fff":"#9ca3af",fontSize:11.5,fontWeight:700,cursor:"pointer"}}>{l}</button>)}</div>}
    <button onClick={onClose} aria-label="Fermer" style={{width:32,height:32,border:"none",background:"transparent",color:"#9ca3af",fontSize:20,cursor:"pointer"}}>×</button>
   </div>
   {!rows&&<div style={{padding:16,fontSize:13,color:"#6b7280"}}>Chargement…</div>}
   {rows&&!matches.length&&<div style={{padding:16,fontSize:13,color:"#6b7280"}}>Aucun cut enregistré.</div>}
   {matches.map(m=>{const byF={};m.rows.forEach(r=>{if(!byF[r.maps])byF[r.maps]=r;});const fs=Object.keys(byF).sort((a,b)=>ORD.indexOf(a)-ORD.indexOf(b));return(
    <div key={m.k} style={{marginTop:12,borderRadius:14,background:"#0B1220",border:"1px solid rgba(255,255,255,.06)",overflow:"hidden"}}>
     <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderBottom:"1px solid rgba(255,255,255,.06)"}}>
      <span style={{fontSize:12,fontWeight:700,color:"#8b93a7",flexShrink:0}}>{day(m.t)}</span>
      <div style={{flex:1,minWidth:0,display:"flex",alignItems:"center",gap:8,fontSize:14,fontWeight:700,color:"#fff"}}>{T(m.team)}<span style={{fontSize:11.5,color:"#6b7280",fontWeight:600}}>vs</span>{T(m.opp)}</div>
     </div>
     {fs.map(f=>{const r=byF[f];return <div key={f} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"9px 12px",borderTop:"1px solid rgba(255,255,255,.03)"}}>
      <span style={{fontSize:13,fontWeight:600,color:"#a78bfa"}}>{lab(f)}</span>
      <b style={{fontSize:17,color:"#fff"}}>{r.line}</b></div>;})}
    </div>);})}
  </div></div>);
}

// ── Board PrizePicks par match : logo vs logo → cartes des joueurs (équipe 1 en haut, équipe 2 en bas) ──
// Notifs coupées : « A vs B » (équipes PrizePicks) correspond-il au match Betby ? (mêmes équipes, ordre libre)
export function muteMatch(mt,bm){const sp=x=>String(x||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i).map(t=>teamKey(t)).filter(Boolean);
 const A=sp(mt),B=sp(bm);if(!A.length||!B.length)return false;const eq=(x,y)=>x===y||(x.length>=3&&y.length>=3&&(x.includes(y)||y.includes(x)));
 return A.every(x=>B.some(y=>eq(x,y)));}
export const BellIc=({off,s=16})=><svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 <path d="M18 8a6 6 0 0 0-9.33-5"/><path d="M6 8c0 7-3 9-3 9h13"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>{off?<path d="M2 2l20 20"/>:<path d="M18 8c0 3 .5 5 1.2 6.5"/>}{off?null:<path d="M6 8a6 6 0 0 1 3-5.2"/>}</svg>;
// Board : en tapant un joueur → ses 3 dernières props PrizePicks + la ligne Betby du même match
// Bot EV · Historique : les cuts Betby ENVOYÉS par le bot (7 jours), par match, avec « + Mes paris »
export function BotHistory({onAdd}){const [rows,setRows]=useState(null);const [shut,setShut]=useState({});
 useEffect(()=>{const d=localYMD(new Date(Date.now()-7*864e5));cloudDb("pot_bets?is_ev=is.true&day=gte."+d+"&select=key,player,game,stat,side,map,line,odds,edge,pp_line,pp_maps,match,team,start,at,result,tournament,edge,kind&order=at.desc&limit=2000").then(r=>setRows(r||[])).catch(()=>setRows([]));},[]);
 if(!rows)return <div style={{padding:24,textAlign:"center",color:"#6b7280",fontSize:13}}>Chargement…</div>;
 if(!rows.length)return <div style={{padding:24,textAlign:"center",color:"#6b7280",fontSize:13}}>Aucun cut envoyé par le bot ces 7 derniers jours.</div>;
 const M=[];const ix={};rows.forEach(x=>{const k=simMatchK(x.match)+"|"+String(x.start||x.at||"").slice(0,10);if(!(k in ix)){ix[k]=M.length;M.push({k,x,L:[]});}M[ix[k]].L.push(x);});
 const Lg=(t,g)=>{const u=t&&teamLogoOf(t,g);return u?<img src={u} alt="" style={{width:20,height:20,objectFit:"contain"}}/>:<span style={{width:20,height:20,borderRadius:5,background:"#1f2937",color:"#9ca3af",fontSize:8,fontWeight:900,display:"inline-flex",alignItems:"center",justifyContent:"center"}}>{String(t||"?").slice(0,3).toUpperCase()}</span>;};
 return <div style={{padding:"0 12px 12px"}}>{M.map(m=>{const [A,B]=String(m.x.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i);const off=!!shut[m.k];const dt=new Date(m.x.start||m.x.at);
  return <div key={m.k} style={{border:"1px solid rgba(255,255,255,.08)",borderRadius:12,marginBottom:8,overflow:"hidden"}}>
   <button onClick={()=>setShut(o=>({...o,[m.k]:!off}))} aria-expanded={!off} style={{width:"100%",display:"flex",alignItems:"center",gap:7,padding:"11px 12px",background:"rgba(255,255,255,.03)",border:"none",cursor:"pointer",color:"#fff",fontFamily:"Inter,sans-serif"}}>
    <GameLogo game={GNORM(m.x.game)} size={18}/>{Lg(A,m.x.game)}<b style={{fontSize:13.5}}>{A||"?"}</b><span style={{color:"#6b7280",fontSize:11.5}}>vs</span>{Lg(B,m.x.game)}<b style={{fontSize:13.5}}>{B||""}</b>
    <span style={{marginLeft:"auto",fontSize:11.5,color:"#9ca3af"}}>{isNaN(dt)?"":dt.toLocaleDateString("fr-CA",{day:"numeric",month:"short"})+" "+dt.toLocaleTimeString("fr-CA",{hour:"2-digit",minute:"2-digit"})} · {m.L.length}</span><span style={{color:"#6b7280",fontSize:11}}>{off?"▾":"▴"}</span></button>
   {!off&&m.L.map(x=>{const hs=x.stat==="headshots";const duel=x.kind==="duel"||x.stat==="duel";const res=x.result;
    return <div key={x.key} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderTop:"1px solid #1F2937"}}>
     <div style={{flex:1,minWidth:0}}>
      <div style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}><b style={{fontSize:14,color:"#fff"}}>{x.player}</b><span style={{fontSize:10.5,fontWeight:700,color:"#fbbf24",background:"rgba(251,191,36,.1)",padding:"1px 5px",borderRadius:4,border:"1px solid rgba(251,191,36,.25)"}}>Map {x.map}</span>
       <span style={{fontSize:12.5,color:"#8a9eb8",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{duel?"Duel":(x.side==="over"?"Over ":"Under ")+x.line+(hs?" HS":" Kills")}</span></div>
      <div style={{fontSize:12,color:"#7a9cbd",fontWeight:700,marginTop:3}}>@{Number(x.odds).toFixed(2)} · <span style={{color:"#c4b5fd"}}>+{x.edge}</span>{x.pp_line?<span style={{color:"#6b7280"}}> · PP {x.pp_line} ({x.pp_maps})</span>:null}
       {res&&<span style={{marginLeft:6,fontWeight:900,color:res==="won"?"#22C55E":res==="lost"?"#EF4444":"#9ca3af"}}>{res==="won"?"✓ Gagné":res==="lost"?"✗ Perdu":"Nul"}</span>}</div></div>
     {!duel&&<button onClick={()=>onAdd&&onAdd({key:x.key,player:x.player,game:x.game,stat:x.stat,side:x.side,map:x.map,book_line:x.line,book_odds:x.odds,edge:x.edge,match:x.match,team:x.team,start:x.start,tournament:x.tournament,pp_line:x.pp_line,pp_maps:x.pp_maps})}
      style={{height:34,padding:"0 11px",borderRadius:10,border:"none",background:"#7c3aed",color:"#fff",fontWeight:800,fontSize:12.5,cursor:"pointer",flexShrink:0}}>+ Mes paris</button>}
    </div>;})}
  </div>;})}</div>;}
export function PlayerLast3({q,allPlayers={}}){const [d,setD]=useState(null);const n=cutNorm(q);
 useEffect(()=>{let ok=true;setD(null);const t=setTimeout(async()=>{try{
   const pp=await cloudDb("cut_history?source=eq.pp&pkey=ilike.*"+encodeURIComponent(n)+"*&select=pkey,player,game,stat,maps,line,team,match,start,at&order=at.desc&limit=200")||[];
   const seen=new Set();const L=[];for(const r of pp){const k=r.pkey+"|"+r.stat+"|"+r.maps+"|"+String(r.start||"").slice(0,10);if(seen.has(k))continue;seen.add(k);L.push(r);if(L.length>=3)break;}
   let bb=[];if(L.length){const pk=L[0].pkey;try{bb=await cloudDb("betby_props?pkey=eq."+encodeURIComponent(pk)+"&select=pkey,stat,map,line,odds_over,odds_under,match,start&limit=200")||[];}catch(e){}}
   if(ok)setD({L,bb});}catch(e){if(ok)setD({L:[],bb:[]});}},350);return()=>{ok=false;clearTimeout(t);};},[n]);
 if(!d)return <div style={{fontSize:12,color:"#6b7280",margin:"-4px 2px 10px"}}>Recherche…</div>;
 if(!d.L.length)return null;
 const pl=d.L[0];const P=Object.values(allPlayers||{}).find(p=>p&&cutNorm(p.name)===pl.pkey);
 return <div style={{background:"#111827",border:"1px solid rgba(167,139,250,.25)",borderRadius:14,padding:"12px 12px 6px",marginBottom:12}}>
  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
   {P&&P.photo?<img src={P.photo} alt="" style={{width:36,height:36,borderRadius:10,objectFit:"cover"}}/>:<GameLogo game={GNORM(pl.game)} size={28}/>}
   <div style={{flex:1,minWidth:0}}><b style={{fontSize:15.5,color:"#fff"}}>{pl.player}</b><div style={{fontSize:11.5,color:"#9ca3af"}}>3 dernières props PrizePicks</div></div></div>
  {d.L.map((r,i)=>{const per=Number(r.line)/(String(r.maps).split("+").length||1);const B=d.bb.filter(x=>x.stat===r.stat).sort((a,b)=>Number(a.map)-Number(b.map));
   return <div key={i} style={{padding:"9px 0",borderTop:"1px solid #1F2937"}}>
    <div style={{display:"flex",alignItems:"baseline",gap:8}}>
     <b style={{fontSize:16,color:"#fff",fontVariantNumeric:"tabular-nums"}}>{r.line}</b>
     <span style={{fontSize:12.5,color:"#cbd5e1",fontWeight:700}}>Map {r.maps} · {r.stat==="headshots"?"HS":"Kills"}</span>
     <span style={{fontSize:11.5,color:"#6b7280"}}>({per.toFixed(1)}/map)</span>
     <span style={{marginLeft:"auto",fontSize:11.5,color:"#9ca3af"}}>{r.start?new Date(r.start).toLocaleDateString("fr-CA",{day:"numeric",month:"short"}):""}</span></div>
    <div style={{fontSize:11.5,color:"#6b7280",marginTop:2}}>{r.team||""}{r.match?" vs "+r.match:""}</div>
    {i===0&&B.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:6}}>{B.map((x,j)=><span key={j} style={{fontSize:12,fontWeight:700,color:"#e5e7eb",background:"#0b1120",border:"1px solid #1F2937",borderRadius:8,padding:"4px 8px"}}>Betby M{x.map} <b>{x.line}</b>{x.odds_under?<span style={{color:"#f87171"}}> U {Number(x.odds_under).toFixed(2)}</span>:null}{x.odds_over?<span style={{color:"#86efac"}}> O {Number(x.odds_over).toFixed(2)}</span>:null}</span>)}</div>}
   </div>;})}
 </div>;}
export function PPBoard({allPlayers={},teamLogos={},focus=null}){
 const [mutes,setMutes]=useState([]);const [bellK,setBellK]=useState(null);
 const loadM=useCallback(async()=>{try{const since=new Date(Date.now()-12*3600e3).toISOString().slice(0,19)+"Z";const r=await cloudDb("ev_mute?select=key,match,map&created_at=gte."+since);setMutes(Array.isArray(r)?r:[]);}catch(e){}},[]);
 useEffect(()=>{loadM();},[loadM]);
 const [mNote,setMNote]=useState(null);
 // Overtime par map (pour mesurer le vrai taux d'OT, indépendamment du nombre de bets par match)
 const [ots,setOts]=useState({});const [otK,setOtK]=useState(null);
 useEffect(()=>{cloudDb("match_ot?select=key,map,ot,game&limit=5000").then(r=>{const o={};(r||[]).forEach(x=>o[x.key]=x);setOts(o);}).catch(()=>{});},[]);
 const otKey=(A,B,start,mp)=>[A,B].map(teamKey).sort().join("~")+"|"+String(start||"").slice(0,10)+"|"+mp;
 const setOt=async(m,A,B,mp,v)=>{const k=otKey(A,B,m.start,mp);const cur=ots[k]&&ots[k].ot;const nv=cur===v?null:v;
  setOts(o=>{const x={...o};if(nv===null)delete x[k];else x[k]={key:k,map:String(mp),ot:nv,game:m.game};return x;});
  try{if(nv===null)await cloudDb("match_ot?key=eq."+encodeURIComponent(k),{method:"DELETE"});
   else await cloudDb("match_ot?on_conflict=key",{method:"POST",body:[{key:k,match:A+" vs "+(B||""),game:m.game,day:String(m.start||"").slice(0,10),map:String(mp),ot:nv,updated_at:new Date().toISOString()}],prefer:"resolution=merge-duplicates"});}
  catch(e){setMNote("Erreur Supabase · lance match_ot.sql");}};
 const toggleMap=async(A,B,mp)=>{const mt=A+" vs "+(B||"");const k=[A,B].map(teamKey).sort().join("~")+"|"+mp;const on=mutes.some(x=>x.key===k);
  try{if(on){await cloudDb("ev_mute?key=eq."+encodeURIComponent(k),{method:"DELETE"});setMutes(l=>l.filter(x=>x.key!==k));}
   else{await cloudDb("ev_mute?on_conflict=key",{method:"POST",body:[{key:k,match:mt,map:String(mp),created_at:new Date().toISOString()}],prefer:"resolution=merge-duplicates"});setMutes(l=>[...l,{key:k,match:mt,map:String(mp)}]);}
   try{window.dispatchEvent(new Event("emeieks-mute"));}catch(e){}setMNote(null);}
  catch(e){setMNote("Erreur Supabase · lance ev_mute.sql");}};
 const [rows,setRows]=useState(null);const [bb,setBb]=useState([]);const [bbTag,setBbTag]=useState({});const [openK,setOpenK]=useState(null);const [det,setDet]=useState(null);const [stat,setStat]=useState("kills");const [fmtSel,setFmtSel]=useState({});
 const load=useCallback(async()=>{try{const since=new Date(Date.now()-4*864e5).toISOString().slice(0,19)+"Z";
  const [r,b,mv,pb]=await Promise.all([cloudDb("cut_history?source=eq.pp&at=gte."+since+"&order=at.desc&limit=12000"),cloudDb("betby_props?order=updated_at.desc&limit=3000").catch(()=>[]),cloudDb("cut_moves?at=gte."+since+"&select=cut_key,old,new,at&order=at.asc&limit=3000").catch(()=>[]),cloudDb("pot_bets?day=gte."+since.slice(0,10)+"&side=eq.under&select=pkey,stat,map,line,is_ev,kind&limit=5000").catch(()=>[])]);
  const T={};(Array.isArray(pb)?pb:[]).forEach(x=>{if(x.kind==="duel")return;const k=[x.pkey,x.stat,String(x.map),Number(x.line)].join("|");if(x.is_ev)T[k]="bot";else if(!T[k])T[k]="sim";});setBbTag(T);
  setRows(Array.isArray(r)?r:[]);setBb(Array.isArray(b)?b:[]);const o={};(mv||[]).forEach(x=>{(o[x.cut_key]=o[x.cut_key]||[]).push(x);});setMoves(o);}catch(e){setRows([]);}},[]);
 const [moves,setMoves]=useState({});const [q,setQ]=useState("");const [avg,setAvg]=useState({});
 // moyenne réelle du joueur (tes résultats saisis, 10 dernières maps)
 useEffect(()=>{cloudDb("player_results?select=pkey,game,kills,hs,day&order=day.desc&limit=6000").then(r=>{const o={};(r||[]).forEach(x=>{const _k=x.pkey+"|"+GNORM(x.game);const a=(o[_k]=o[_k]||{k:[],h:[]});if(a.k.length<10){a.k.push(x.kills);if(x.hs!=null)a.h.push(x.hs);}});setAvg(o);}).catch(()=>{});},[]);
 useEffect(()=>{load();const i=setInterval(()=>{if(!document.hidden)load();},300000);return()=>clearInterval(i);},[load]);
 const clean=t=>String(t||"").replace(/\s*MAPS?\s*\d.*$/i,"").trim();
 const logoIdx=useMemo(()=>buildLogoIdx(teamLogos,allPlayers),[teamLogos,allPlayers]);
 const logoOf=(t,g)=>findLogo(logoIdx,t,g);
 const fmtT=t=>{if(!t)return "";const d=new Date(t);if(isNaN(d))return "";const diff=d-Date.now();if(diff>0&&diff<3600e3){const m=Math.floor(diff/60000);return m+"m";}if(diff<=0&&diff>-4*3600e3)return "LIVE";return d.toLocaleString("fr-FR",{weekday:"short",hour:"2-digit",minute:"2-digit"});};
 const matches=useMemo(()=>{if(!rows)return [];const g={};
  const LIVEF=["3","4","5","4+5"];
  rows.forEach(r=>{const live=LIVEF.includes(r.maps);const pair=r.team&&r.match?[clean(r.team),clean(r.match)].map(teamKey).sort().join("~"):String(r.start||"").slice(0,16);
   const k=(r.game||"")+"|"+pair;
   const o=(g[k]=g[k]||{k,game:r.game,start:r.start,live:false,rows:[]});o.rows.push(r);if(live)o.live=true;if(String(r.start||"")<String(o.start||""))o.start=r.start;});
  return Object.values(g).map(m=>{const opps=[...new Set(m.rows.map(r=>clean(r.match)).filter(Boolean))];
   const teamOf=r=>r.team?clean(r.team):(opps.length===2?opps.find(o=>o!==clean(r.match)):"?");
   const teams=[...new Set(m.rows.map(teamOf))].filter(Boolean).slice(0,2);
   const tc={};m.rows.forEach(r=>{if(r.tournament)tc[r.tournament]=(tc[r.tournament]||0)+1;});const tour=Object.keys(tc).sort((a,b)=>tc[b]-tc[a])[0]||"";
   return {...m,teams,teamOf,tour};}).filter(m=>m.teams.length>=1);},[rows]);
 // Seulement les matchs où Betby propose des props joueurs (joueur présent sur Betby, même match à ±4 h)
 const tsOf=v=>{if(v==null||v==="")return null;if(/^\d+(\.\d+)?$/.test(String(v))){const x=Number(v);return x>1e12?x:x*1000;}const t=new Date(v).getTime();return isNaN(t)?null:t;};
 const bbIdx=useMemo(()=>{const m={};const fresh=Date.now()-3*3600e3;bb.forEach(x=>{if(new Date(x.updated_at).getTime()<fresh)return;(m[x.pkey]=m[x.pkey]||[]).push(tsOf(x.start));});return m;},[bb]);
 const [ord,setOrd]=useState("asc");const statDef=stat;
 // calendrier : 3 jours passés (cuts gardés) + toutes les dates futures trouvées par Apify
 const dOf=m=>{const t=tsOf(m.start);return t?rsDay(new Date(t)):"";};const todayD=rsDay(new Date());const [selD,setSelD]=useState(todayD);
 const calDays=useMemo(()=>{const s=new Set([0,1,2,3].map(n=>rsDay(new Date(Date.now()-n*864e5))));matches.forEach(m=>{const d=dOf(m);if(d&&d>=rsDay(new Date(Date.now()-3*864e5)))s.add(d);});return [...s].sort();},[matches]);
 const usedFocus=useRef(0);
 const shown=useMemo(()=>matches.filter(m=>{if(!q&&dOf(m)!==selD)return false;
  if(q){const n=cutNorm(q);if(!m.teams.some(t=>cutNorm(t).includes(n))&&!m.rows.some(r=>cutNorm(r.player).includes(n))&&!cutNorm(m.tour).includes(n))return false;}
  return true;})
  .sort((a,b)=>(b.live-a.live)||((tsOf(a.start)||0)-(tsOf(b.start)||0))*(ord==="asc"?1:-1)),[matches,ord,q,selD]);
 const G={"League of Legends":"LoL","Dota 2":"Dota2"};
 useEffect(()=>{if(!focus||usedFocus.current===focus.t||!shown.length)return;usedFocus.current=focus.t;
  const ks=(focus.teams||[]).map(teamKey);const fp=focus.player?cutNorm(focus.player):"";const ok=m=>(fp&&m.rows.some(r=>r.pkey===fp))||m.teams.some(t=>ks.some(k=>{const n=teamKey(t);return n&&k&&(n.includes(k)||k.includes(n));}));
  const m=shown.find(x=>ok(x)&&x.live===focus.live)||shown.find(ok);if(m){setOpenK(m.k);if(focus.stat)setStat(focus.stat);setFmtSel(x=>{const y={...x};delete y[m.k];return y;});setTimeout(()=>{const el=document.getElementById("ppb-"+m.k.replace(/[^a-z0-9]/gi,""));el&&el.scrollIntoView({behavior:"smooth",block:"start"});},120);}},[focus,shown]);
 return(<div style={{padding:"12px 14px",borderBottom:"1px solid "+SV.line}}>
  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}><span style={{fontSize:14,fontWeight:800,color:"#fff",flex:1}}>Matchs <span style={{color:"#6b7280",fontWeight:700,fontSize:12}}>{shown.length} match{shown.length>1?"s":""}</span>
    {(()=>{const L=Object.values(ots);if(!L.length)return null;const n=L.filter(x=>x.ot).length;return <span title="Maps marquées en overtime / maps marquées" style={{marginLeft:8,fontSize:11.5,fontWeight:800,color:"#fbbf24",padding:"2px 7px",borderRadius:6,background:"rgba(251,191,36,.1)"}}>OT {n}/{L.length} · {Math.round(n/L.length*100)}%</span>;})()}</span>
   <button onClick={()=>setOrd(o=>o==="asc"?"desc":"asc")} style={{height:32,padding:"0 10px",borderRadius:9,border:"1px solid rgba(255,255,255,.08)",background:"transparent",color:"#cbd5e1",fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Heure {ord==="asc"?"↑":"↓"}</button>
</div>
  <div style={{display:"flex",gap:4,overflowX:"auto",padding:4,marginBottom:10,borderRadius:14,background:"#0B1220",border:"1px solid rgba(255,255,255,.06)"}}>{calDays.map(d=>{const on=d===selD;const n=matches.filter(m=>dOf(m)===d).length;const dt=new Date(d+"T12:00:00");
   return <button key={d} onClick={()=>{setSelD(d);setQ("");}} aria-pressed={on} aria-label={dt.toLocaleDateString("fr-CA",{weekday:"long",day:"numeric",month:"long"})} style={{flex:"1 0 48px",padding:"7px 0 6px",borderRadius:10,border:"none",background:on?"#7C3AED":"transparent",color:on?"#fff":d<todayD?"#4b5563":"#cbd5e1",cursor:"pointer",fontFamily:"Inter,sans-serif",display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
    <span style={{fontSize:10.5,fontWeight:800,textTransform:"uppercase",opacity:on?.9:.7}}>{d===todayD?"Auj.":dt.toLocaleDateString("fr-FR",{weekday:"short"}).replace(".","")}</span><span style={{fontSize:17,fontWeight:900,lineHeight:1}}>{dt.getDate()}</span><span style={{width:5,height:5,borderRadius:"50%",background:n?(on?"#fff":"#22C55E"):"transparent"}}/></button>;})}</div>
  <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Joueur, équipe ou tournoi" aria-label="Rechercher" style={{width:"100%",boxSizing:"border-box",height:42,borderRadius:12,border:"1px solid #1F2937",background:"#0B1220",color:"#fff",fontSize:16,padding:"0 12px",marginBottom:10,fontFamily:"Inter,sans-serif"}}/>
  {q&&q.trim().length>=2&&<PlayerLast3 q={q} allPlayers={allPlayers}/>}
  {!rows&&<div style={{fontSize:12,color:"#6b7280"}}>Chargement…</div>}
  {rows&&!shown.length&&<div style={{fontSize:12,color:"#6b7280",padding:"4px 2px"}}>Aucun match PrizePicks pour l'instant.</div>}
  {(()=>{const byT={};shown.forEach(m=>{(byT[m.tour||""]=byT[m.tour||""]||[]).push(m);});const order=Object.keys(byT).sort((a,b)=>(a?0:1)-(b?0:1)||a.localeCompare(b));
   return order.map(t=><div key={"t"+t}><div style={{display:"flex",alignItems:"center",gap:8,margin:"10px 2px 6px"}}><span style={{fontSize:12,fontWeight:800,color:"#cbd5e1",letterSpacing:.3}}>{t||"Autres"}</span><span style={{flex:1,height:1,background:"rgba(255,255,255,.07)"}}/><span style={{fontSize:11,color:"#6b7280",fontWeight:700}}>{byT[t].length}</span></div>
   {byT[t].map(m=>{const open=openK===m.k;const [A,B]=m.teams;
   const fo=x=>({"1+2":0,"1+2+3":1,"1":2,"2":3,"3":4,"4":5,"5":6,"4+5":7}[x]??9);
   const combos=[...new Set(m.rows.map(r=>r.maps+"|"+r.stat))].sort((x,y)=>{const [a1,s1]=x.split("|"),[a2,s2]=y.split("|");return fo(a1)-fo(a2)||(s1==="kills"?-1:1)-(s2==="kills"?-1:1);});
   const def=combos.find(c=>c.endsWith("|"+statDef))||combos[0];const CB=fmtSel[m.k]&&combos.includes(fmtSel[m.k])?fmtSel[m.k]:def;const [F,stat]=String(CB||"|kills").split("|");
   const has3=m.rows.some(r=>r.maps==="3");const L=m.rows.filter(r=>r.stat===stat);
   const latest={};L.filter(r=>r.maps===F).forEach(r=>{if(!latest[r.pkey])latest[r.pkey]=r;});
   const cards=Object.values(latest);const RO=["top","jungle","jgl","mid","adc","bot","support","sup"];const roleOf=r=>{const pl=Object.values(allPlayers||{}).find(p=>p&&cutNorm(p.name)===r.pkey);return String((pl&&pl.role)||"").toLowerCase();};
   const rk=r=>{const i=RO.findIndex(x=>roleOf(r).startsWith(x));return i<0?99:i;};
   const side=t=>cards.filter(r=>m.teamOf(r)===t).sort((x,y)=>m.game==="League of Legends"?(rk(x)-rk(y))||(y.line-x.line):(y.line-x.line));
   const ML=t=>{const u=logoOf(t,m.game);return u?<img src={u} alt="" style={{width:26,height:26,objectFit:"contain",flexShrink:0}}/>:<span style={{width:26,height:26,borderRadius:7,background:teamColors(t)[0],display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:900,color:"#111"}}>{teamAbbr(t)}</span>;};
   const mt=F==="1+2"?"MAPS 1-2":F==="1+2+3"?"MAPS 1-3":"MAP "+F;const W=stat==="headshots"?"HS":"Kills";
   const bbFor=r=>{const L2=bb.filter(x=>x.pkey===r.pkey&&x.stat===stat);if(!L2.length)return "";const by={};L2.forEach(x=>{const o=by[x.map];if(!o||Math.abs(x.odds_over-x.odds_under)<Math.abs(o.odds_over-o.odds_under))by[x.map]=x;});
    return "Betby "+Object.keys(by).sort().slice(0,2).map(k=>"M"+k+" "+by[k].line).join(" · ");};
   const GG=GNORM(m.game);const same=(x,y)=>{const a1=teamKey(x),b1=teamKey(y);return !!(a1&&b1&&(a1.includes(b1)||b1.includes(a1)||cutNorm(teamAbbr(x))===cutNorm(y)||cutNorm(teamAbbr(y))===cutNorm(x)));};
   const fullName=t=>{const p=Object.values(allPlayers||{}).find(p=>p&&p.team&&GNORM(p.game)===GG&&same(p.team,t));return p?p.team:t;};
   // Cote ML (vainqueur) de l'équipe : dernière cote Betby enregistrée avant le début du match
   const mlOf=t=>{const pk=new Set(m.rows.map(r=>r.pkey));const r=bb.find(x=>pk.has(x.pkey)&&x.ml1&&x.ml2&&x.match)||{};const [h,aw]=String(r.match).split(/\s+vs\.?\s+/i);const v=same(h,t)?r.ml1:same(aw,t)?r.ml2:null;if(v)return v;const c=m.rows.find(x=>x.team_ml&&m.teamOf(x)===t);return c?c.team_ml:null;};
   const grid=t=>{const P=side(t);if(!P.length)return null;const ml=mlOf(t);return <><div style={{display:"flex",alignItems:"center",gap:8,margin:"14px 2px 0"}}>{ML(t)}<span style={{fontSize:15,fontWeight:800,color:"#fff"}}>{fullName(t)}</span><span style={{flex:1,height:1,background:"rgba(255,255,255,.08)"}}/>{ml?<span title="Cote vainqueur Betby (avant le match)" style={{fontSize:13,fontWeight:700,color:"#e5e7eb",padding:"3px 8px",borderRadius:7,background:"rgba(255,255,255,.06)"}}>{Number(ml).toFixed(2)}</span>:null}</div><div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8,marginTop:8}}>
    {P.map(r=>{const pl=Object.values(allPlayers||{}).find(p=>p&&cutNorm(p.name)===r.pkey);
     const bm=(bb.find(x=>x.pkey===r.pkey&&x.match)||{}).match;const sides=bm?String(bm).split(/\s+vs\.?\s+/i):[];
     const wrong=pl&&pl.team&&(!same(pl.team,t)||(sides.length===2&&!sides.some(x=>same(x,pl.team))));
     return <CutCard key={r.key} warn={wrong?{site:pl.team,pp:t,onClick:()=>openPlayerSheet(r.player)}:null} player={r.player} team={t} club={(pl&&pl.team)||t} role={pl&&pl.role} photo={pl&&(pl.photo_url||pl.avatar_url)} logo={logoOf(t,m.game)} opp={t===A?B:A} when={m.live?"LIVE":(tsOf(m.start)&&tsOf(m.start)<=Date.now()?"Terminé":fmtT(r.start))} tag={null} game={m.game} back={<BetbyMini rows={bb.filter(x=>x.pkey===r.pkey)} stat={stat} per={r.line/r.maps.split("+").length} tg={bbTag}/>}>
     <div style={{display:"flex",alignItems:"baseline",justifyContent:"center",gap:6}}><span style={{fontSize:24,fontWeight:900,color:"#fff"}}>{r.line}</span><span style={{fontSize:11,fontWeight:700,color:"#9ca3af"}}>{mt} {W}</span></div>
     {(()=>{const mv=moves[r.key];const a=avg[r.pkey+"|"+GNORM(r.game)];const L=a?(stat==="headshots"?a.h:a.k):[];const n=r.maps.split("+").length;
      return <div style={{display:"flex",justifyContent:"center",gap:8,marginTop:3,fontSize:11,fontWeight:700,flexWrap:"wrap"}}>
       {mv&&mv.length>0&&<span title={"Ouverture "+mv[0].old} style={{color:Number(mv[mv.length-1].new)>Number(mv[0].old)?"#f87171":"#4ade80"}}>{mv[0].old} → {mv[mv.length-1].new}</span>}
       {L.length>=3&&<span title={"Moyenne de tes résultats saisis · "+L.length+" maps"} style={{color:"#93c5fd"}}>moy. {(L.reduce((t,x)=>t+x,0)/L.length*n).toFixed(1)} <span style={{color:"#6b7280"}}>({L.length})</span></span>}
      </div>;})()}</CutCard>;})}</div></>;};
   return(<div key={m.k} id={"ppb-"+m.k.replace(/[^a-z0-9]/gi,"")} style={{scrollMarginTop:80,marginBottom:8,borderRadius:14,border:"1px solid rgba(255,255,255,.07)",background:"#0f141d",overflow:"hidden"}}>
    <button onClick={()=>setOpenK(open?null:m.k)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",border:"none",background:"transparent",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
     <span style={{width:24,height:24,borderRadius:6,overflow:"hidden",flexShrink:0}}><GameLogo game={G[m.game]||m.game} size={24}/></span>
     <span style={{flex:1,minWidth:0,display:"flex",alignItems:"center",gap:7,overflow:"hidden"}}>
      {ML(A)}<span style={{fontSize:13.5,fontWeight:800,color:"#e5e7eb",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",minWidth:0}}>{A}</span>
      <span style={{fontSize:11,color:"#6b7280",fontWeight:800,flexShrink:0}}>vs</span>
      {B?<>{ML(B)}<span style={{fontSize:13.5,fontWeight:800,color:"#e5e7eb",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",minWidth:0}}>{B}</span></>:null}
      {has3&&<span title="Cuts Map 3 disponibles" style={{flexShrink:0,width:18,height:18,borderRadius:9,background:"#3b82f6",color:"#fff",fontSize:12,fontWeight:900,display:"inline-flex",alignItems:"center",justifyContent:"center"}}>!</span>}
     </span>


     {(()=>{const t=tsOf(m.start);const started=t&&t<=Date.now();const lab=m.live?"LIVE":started?"Terminé":fmtT(m.start);return <span style={{fontSize:11.5,fontWeight:800,color:m.live?"#f43f5e":started?"#6b7280":"#eab308",padding:m.live||started?"2px 7px":0,borderRadius:6,background:m.live?"rgba(244,63,94,.12)":started?"rgba(255,255,255,.05)":"transparent"}}>{lab}</span>;})()}
     <span style={{color:"#6b7280",transform:open?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span></button>
    {bellK===m.k&&(()=>{const pk=[A,B].map(teamKey).sort().join("~");return <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",padding:"0 12px 10px"}}>
     <span style={{fontSize:12,fontWeight:700,color:"#9ca3af",marginRight:2}}>Couper les notifs</span>
     {[1,2,3,4,5].map(mp=>{const on=mutes.some(x=>x.key===pk+"|"+mp);return <button key={mp} onClick={()=>toggleMap(A,B,mp)} aria-pressed={on} style={{display:"inline-flex",alignItems:"center",gap:5,height:30,padding:"0 10px",borderRadius:8,border:"1px solid "+(on?"#8b5cf6":"rgba(255,255,255,.1)"),background:on?"rgba(124,58,237,.22)":"transparent",color:on?"#fff":"#cbd5e1",fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}><BellIc off={on} s={13}/>Map {mp}</button>;})}
     {mNote&&<span style={{fontSize:11.5,color:"#fca5a5"}}>{mNote}</span>}</div>;})()}
    {open&&<div style={{padding:"0 10px 12px"}}>
     {combos.length>1&&<div style={{display:"flex",gap:5,marginBottom:4,flexWrap:"wrap"}}>{combos.map(c=>{const [f,st]=c.split("|");const on=c===CB;return <button key={c} onClick={()=>setFmtSel(s=>({...s,[m.k]:c}))} style={{height:28,padding:"0 10px",borderRadius:8,border:"1px solid "+(on?(f==="3"?"#3b82f6":"#7C3AED"):"rgba(255,255,255,.08)"),background:on?(f==="3"?"rgba(59,130,246,.18)":"rgba(124,58,237,.18)"):"transparent",color:on?"#fff":"#9ca3af",fontSize:11.5,fontWeight:800,cursor:"pointer"}}>{(f==="1+2"?"MAPS 1-2":f==="1+2+3"?"MAPS 1-3":"MAP "+f)+" "+(st==="headshots"?"HS":"Kills")}</button>;})}</div>}
     {!cards.length&&<div style={{fontSize:12,color:"#6b7280",padding:8}}>Pas de ligne {W} pour ce match.</div>}
     {grid(A)}{B&&grid(B)}
    </div>}
   </div>);})}</div>);})()}
  {det&&<BetbyModal rows={bb.filter(x=>x.pkey===det.pkey)} stat={stat} player={det.player} per={det.per} onClose={()=>setDet(null)}/>}
 </div>);
}

// ── Journée de paris : clôturer et archiver ──
// ── Lignes Betby « comme sur leur site » : Under par défaut, Over sur demande ──
export function BetbyLadder({rows,stat,player,per}){
 const hv=(line,side)=>per==null||isNaN(per)?null:Math.round((side==="u"?line-per:per-line)*100)/100;
 const hc=(line,side)=>{const v=hv(line,side);if(v==null)return null;return <span style={{fontWeight:700,marginLeft:6}}>({v>0?"+":""}{v})</span>;};
 const neg=(line,side)=>{const v=hv(line,side);return v!=null&&v<=0;};
 const [showOver,setShowOver]=useState(false);
 const L=rows.filter(r=>r.stat===stat);if(!L.length)return null;
 const ev=L.reduce((a,r)=>(!a||String(r.start||"")>String(a.start||""))?r:a,null).event_id;   // match le plus récent
 const cur=L.filter(r=>r.event_id===ev);
 const maps=[...new Set(cur.map(r=>r.map))].sort();
 const MN={"1":"First","2":"Second","3":"Third","4":"Fourth","5":"Fifth"};
 const cell={display:"flex",justifyContent:"space-between",alignItems:"center",background:"#2a3d4a",borderRadius:8,padding:"11px 12px",fontSize:13.5,fontWeight:700,color:"#c7d2da"};
 return(<div style={{marginTop:12}}>
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"0 2px 8px"}}>
   <span style={{fontSize:13,fontWeight:800,color:"#8b93a7"}}>Betby · {cur[0].match}</span>
   <button onClick={()=>setShowOver(v=>!v)} style={{height:28,padding:"0 10px",borderRadius:8,border:"1px solid rgba(255,255,255,.1)",background:showOver?"rgba(255,255,255,.08)":"transparent",color:"#cbd5e1",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{showOver?"Masquer Over":"Voir Over"}</button>
  </div>
  {maps.map(m=>{const ls=cur.filter(r=>r.map===m).sort((a,b)=>a.line-b.line);return(
   <div key={m} style={{background:"#1d2b35",borderRadius:12,padding:"12px 10px 10px",marginBottom:8}}>
    <div style={{fontSize:14,fontWeight:800,color:"#fff",margin:"0 2px 10px"}}>{(MN[m]||("Map "+m))} map - {player} total {stat==="headshots"?"headshots":"kills"}</div>
    <div style={{display:"grid",gridTemplateColumns:showOver?"1fr 1fr":"1fr",gap:8}}>
     {showOver&&<div style={{textAlign:"center",fontSize:12.5,fontWeight:700,color:"#9fb0bd"}}>Over</div>}
     <div style={{textAlign:"center",fontSize:12.5,fontWeight:700,color:"#9fb0bd"}}>Under</div>
     {ls.map(r=>{const no=neg(r.line,"o"),nu=neg(r.line,"u");const X=n=>n?{textDecoration:"line-through",opacity:.4}:{};return [showOver&&<div key={"o"+r.key} style={cell}><span style={X(no)}>over {r.line}{hc(r.line,"o")}</span><span style={{color:"#fff",...X(no)}}>{r.odds_over}</span></div>,
      <div key={"u"+r.key} style={cell}><span style={X(nu)}>under {r.line}{hc(r.line,"u")}</span><span style={{color:"#fff",...X(nu)}}>{r.odds_under}</span></div>];})}
    </div>
   </div>);})}
 </div>);
}
