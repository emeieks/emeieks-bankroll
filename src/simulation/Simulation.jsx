// Simulation : Aperçu, Paris, Tags, Over/Under, Résumé, réglages
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { EMPTY_ARR } from "../donnees/reglages.js";
import { CUR, GNORM, cutNorm, fmtM, localYMD, rsDay, rsPair, teamKey, toDateKey } from "../logique/calculs.js";
import { cloudDb } from "../donnees/supabase.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { teamLogoOf } from "../composants/logos.jsx";
import { SIM_TAGS_DEF, _SIMC, _idb, _ouOf, _simDay, _simMonth, simAgg, simMatchK, simMoney, simTeamK } from "../logique/simulation.js";
import { BankrollChart } from "../composants/graphiques.jsx";
import { BetRow } from "../paris/LignePari.jsx";

export function useSimSet(){const [S,setS]=useState(()=>{try{return {units:false,compound:false,tags:SIM_TAGS_DEF,...JSON.parse(localStorage.getItem("v8_simset")||"{}")};}catch(e){return {units:false,compound:false,tags:SIM_TAGS_DEF};}});
 const up=p=>setS(o=>{const n={...o,...p};try{localStorage.setItem("v8_simset",JSON.stringify(n));}catch(e){}return n;});const T={...SIM_TAGS_DEF};Object.keys(T).forEach(k=>{T[k]={...T[k],...((S.tags||{})[k]||{})};});return [{...S,tags:T},up];}
export function SimSettings({S,up,cap}){const Row=({on,onClick,t,sub})=><button onClick={onClick} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"12px 14px",background:"transparent",border:"none",borderTop:"1px solid #1F2937",color:"#e5e7eb",cursor:"pointer",textAlign:"left"}}>
  <span style={{flex:1}}><b style={{fontSize:14.5}}>{t}</b></span>
  <span style={{width:44,height:26,borderRadius:13,background:on?"#7c3aed":"#374151",position:"relative",flexShrink:0}}><span style={{position:"absolute",top:3,left:on?21:3,width:20,height:20,borderRadius:"50%",background:"#fff",transition:"left .15s"}}/></span></button>;
 return <div style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,overflow:"hidden"}}>
  <div style={{padding:"12px 14px",fontSize:12.5,color:"#9ca3af"}}>Bankroll Simulation = ta bankroll : {Math.round(Number(cap)||0).toLocaleString("fr-CA")} {CUR} → 1 % = {Math.round((Number(cap)||0))/100} {CUR}</div>
  <div style={{padding:"0 14px 10px",fontSize:12,color:"#9ca3af"}}>+BET : {(window.__betDiag||{}).mine||0} paris de Mes Paris lus · {(window.__betDiag||{}).hit||0} paris Simulation tagués{window.__betMiss?" · ex. ligne non retenue : Simulation "+window.__betMiss.sim+" / ta ligne "+window.__betMiss.mine:""}</div>
  <Row on={S.units} onClick={()=>up({units:!S.units})} t="Afficher en unités (U)" sub="1 U = 1 % de la bankroll"/>
  <Row on={S.compound} onClick={()=>up({compound:!S.compound})} t="Intérêt composé (visuel)" sub="Chaque jour, 1 % est recalculé sur la bk du début de journée (5 000 → 5 400 : 1 U = 54)"/>
  <div style={{padding:"12px 14px 6px",borderTop:"1px solid #1F2937",fontSize:11,fontWeight:800,color:"#6b7489",letterSpacing:.5}}>TAGS</div>
  {Object.entries(S.tags).map(([k,t])=><div key={k} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 14px"}}>
   <button onClick={()=>up({tags:{...S.tags,[k]:{...t,on:!t.on}}})} style={{minWidth:74,height:28,borderRadius:7,border:"1px solid "+t.c+"66",background:t.on?t.c+"22":"transparent",color:t.on?t.c:"#4b5563",fontWeight:900,fontSize:11,cursor:"pointer",textDecoration:t.on?"none":"line-through"}}>{t.t}</button>
   <input value={t.t} onChange={e=>up({tags:{...S.tags,[k]:{...t,t:e.target.value.toUpperCase().slice(0,10)}}})} aria-label={"Nom du tag "+t.t} style={{flex:1,minWidth:0,height:32,borderRadius:8,border:"1px solid #1F2937",background:"#0b1120",color:"#fff",padding:"0 8px",fontSize:16}}/>
   <input type="color" value={t.c} onChange={e=>up({tags:{...S.tags,[k]:{...t,c:e.target.value}}})} aria-label="Couleur" style={{width:34,height:32,border:"none",background:"transparent",padding:0}}/>
  </div>)}
  <div style={{height:8}}/></div>;}
export function SimBetSheet({b,all,onClose,U}){const x=b._x||{};const [A,B]=String(x.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i);
 const fin=L=>{const s=L.filter(y=>y.status==="won"||y.status==="lost");const w=s.filter(y=>y.status==="won").length;const p=s.reduce((a,y)=>a+(Number(y.profit)||0),0);const m=s.reduce((a,y)=>a+(Number(y.stake)||0),0);return {n:s.length,w,l:s.length-w,p,roi:m?p/m*100:0};};
 const eb=v=>Math.round((Number(v)||0)*2)/2;const g=GNORM(b.game);
 const line=fin(all.filter(y=>GNORM(y.game)===g&&y.overUnder===b.overUnder&&eb(y._x&&y._x.edge)===eb(x.edge)));
 const pl=fin(all.filter(y=>cutNorm(y.player)===cutNorm(b.player)));const cl=b.team?fin(all.filter(y=>y.team&&teamKey(y.team)===teamKey(b.team)&&GNORM(y.game)===g)):null;
 const others=all.filter(y=>y.id!==b.id&&y.status==="pending"&&cutNorm(y.player)===cutNorm(b.player));const linked=b.status!=="pending";
 const Box=({t,s})=><div style={{background:"#0b1120",border:"1px solid #1F2937",borderRadius:12,padding:"10px 12px",marginTop:8}}><div style={{fontSize:11,fontWeight:800,color:"#9ca3af",letterSpacing:.4}}>{t}</div>
  {s.n?<div style={{display:"flex",alignItems:"baseline",gap:10,marginTop:4}}><b style={{fontSize:18,color:s.p>=0?"#22C55E":"#EF4444"}}>{fmtM(s.p,U)}</b><span style={{fontSize:12.5,color:"#cbd5e1"}}>{s.w}-{s.l} · ROI {(s.roi>=0?"+":"")+s.roi.toFixed(1)}%</span></div>:<div style={{fontSize:12.5,color:"#6b7280",marginTop:4}}>Aucun pari terminé</div>}</div>;
 const T=({n})=>{const lg=n&&teamLogoOf(n,b.game);return <span style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,flex:1,minWidth:0}}>{lg?<img src={lg} alt="" style={{width:44,height:44,objectFit:"contain"}}/>:<span style={{width:44,height:44,borderRadius:10,background:"#1f2937",display:"flex",alignItems:"center",justifyContent:"center",color:"#9ca3af",fontWeight:900}}>{String(n||"?").slice(0,3).toUpperCase()}</span>}<b style={{fontSize:13.5,color:"#fff",textAlign:"center",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"100%"}}>{n||"?"}</b></span>;};
 return <div style={{position:"fixed",inset:0,zIndex:95,background:"rgba(0,0,0,.65)",display:"flex",alignItems:"flex-end",justifyContent:"center"}} onClick={onClose}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:560,maxHeight:"90vh",overflowY:"auto",background:"#0f1524",borderRadius:"22px 22px 0 0",border:"1px solid rgba(255,255,255,.08)",padding:"16px 16px 28px",boxSizing:"border-box"}}>
   <div style={{display:"flex",alignItems:"center",gap:8}}><T n={A}/><span style={{fontSize:13,fontWeight:900,color:"#6b7280"}}>VS</span><T n={B}/></div>
   <button onClick={()=>{const d=String(x.start||x.day||"").slice(0,10)||x.day;onClose();try{window.dispatchEvent(new CustomEvent("emeieks-open-result",{detail:{teams:[A,B].filter(Boolean),day:x.day||d,start:x.start,game:b.game}}));}catch(e){}}} style={{display:"block",margin:"10px auto 0",height:38,padding:"0 18px",borderRadius:11,border:"1px solid "+(linked?"#1F2937":"#8b5cf6"),background:linked?"transparent":"rgba(124,58,237,.2)",fontSize:14,fontWeight:linked?600:900,color:linked?"#6b7280":"#fff",textDecoration:linked?"line-through":"none",cursor:"pointer"}}>{linked?"Match lié":"Lier le match"}</button>
   <div style={{marginTop:12,fontSize:15,fontWeight:900,color:"#fff"}}>{b.player} · {b.mapTag} · {b.description} @{(+b.odds||0).toFixed(2)}</div>
   <Box t={g+" · "+(b.overUnder==="over"?"Over":b.overUnder==="under"?"Under":"Duel")+" · écart "+eb(x.edge)} s={line}/>
   <Box t={"Tous les paris Simulation sur "+b.player} s={pl}/>
   {cl&&<Box t={"Paris sur le club "+b.team} s={cl}/>}
   <div style={{fontSize:11,fontWeight:800,color:"#9ca3af",letterSpacing:.4,margin:"14px 0 6px"}}>AUTRES PARIS EN COURS SUR {String(b.player).toUpperCase()}</div>
   {others.length?<div className="stat-bloc">{others.map(o=><BetRow key={o.id} bet={o} unit={U}/>)}</div>:<div style={{fontSize:12.5,color:"#6b7280"}}>Aucun</div>}
   <button onClick={onClose} style={{width:"100%",height:46,marginTop:14,borderRadius:12,border:"1px solid #1F2937",background:"transparent",color:"#cbd5e1",fontWeight:800,fontSize:14,cursor:"pointer"}}>Fermer</button>
  </div></div>;}
export function SimOUStats({bets}){const [S]=useSimSet();const U=S.units?"U":CUR;
 const agg=L=>{const st=L.filter(b=>b.status==="won"||b.status==="lost");const w=st.filter(b=>b.status==="won").length;const p=st.reduce((a,b)=>a+(Number(b.profit)||0),0);const m=st.reduce((a,b)=>a+(Number(b.stake)||0),0);return {n:L.length,st:st.length,w,l:st.length-w,p,roi:m?p/m*100:0,wr:st.length?w/st.length*100:0};};
 const G=["CS2","LoL","Dota2","Valorant"].map(g=>{const L=(bets||[]).filter(b=>GNORM(b.game)===g);return {g,L,o:agg(L.filter(b=>b.overUnder==="over")),u:agg(L.filter(b=>b.overUnder==="under")),d:agg(L.filter(b=>!b.overUnder))};}).filter(x=>x.L.length);
 if(!G.length)return <div style={{padding:"30px 0",textAlign:"center",color:"#6b7280",fontSize:13}}>Aucun pari.</div>;
 const Row=({l,c,a})=>a.n?<div style={{display:"grid",gridTemplateColumns:"74px minmax(0,1fr) auto",alignItems:"center",gap:8,padding:"10px 0",borderTop:"1px solid #1F2937"}}>
  <span style={{fontSize:11,fontWeight:900,color:c,background:c+"1f",border:"1px solid "+c+"55",padding:"3px 0",borderRadius:6,textAlign:"center",letterSpacing:.3}}>{l}</span>
  <span style={{fontSize:12.5,color:"#cbd5e1"}}><b style={{color:"#fff"}}>{a.w}-{a.l}</b> · {a.st?a.wr.toFixed(1)+"%":"–"} · ROI <b style={{color:a.roi>=0?"#22C55E":"#EF4444"}}>{a.st?(a.roi>=0?"+":"")+a.roi.toFixed(1)+"%":"–"}</b>{a.n-a.st?<span style={{color:"#6b7280"}}> · {a.n-a.st} en cours</span>:null}</span>
  <b style={{fontSize:15,color:a.p>=0?"#22C55E":"#EF4444",fontVariantNumeric:"tabular-nums"}}>{fmtM(a.p,U)}</b></div>:null;
 return <div>{G.map(x=>{const t=agg(x.L);return <div key={x.g} style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,padding:"12px 14px 4px",marginBottom:10}}>
  <div style={{display:"flex",alignItems:"center",gap:10,paddingBottom:8}}><GameLogo game={x.g} size={26}/><b style={{flex:1,fontSize:16,color:"#fff"}}>{x.g==="Dota2"?"Dota 2":x.g}</b><span style={{fontSize:12,color:"#9ca3af"}}>{t.n} paris</span><b style={{fontSize:16,color:t.p>=0?"#22C55E":"#EF4444"}}>{fmtM(t.p,U)}</b></div>
  <Row l="OVER" c="#22C55E" a={x.o}/><Row l="UNDER" c="#F87171" a={x.u}/><Row l="DUEL" c="#A78BFA" a={x.d}/></div>;})}</div>;}
// Stats Simulation · Résumé : tout sur une page, style tableau (police Barlow)
export function SimSummary({bets}){const [S]=useSimSet();const U=S.units?"U":CUR;const [gs,setGs]=useState([]);
 const B=useMemo(()=>(bets||[]).filter(b=>!gs.length||gs.includes(GNORM(b.game))),[bets,gs]);
 const ag=L=>{const a=simAgg(L);return a;};
 const games=["CS2","LoL","Dota2","Valorant"].map(g=>({l:g==="Dota2"?"Dota 2":g,a:ag(B.filter(b=>GNORM(b.game)===g))})).filter(x=>x.a.n);
 const tags=Object.values(S.tags).filter(t=>t.on).map(t=>({t,a:ag(B.filter(b=>(b.tags||[]).some(x=>x.t===t.t)))})).filter(x=>x.a.n);
 const ou=[["Over","over"],["Under","under"],["Duel","duel"]].map(([l,k])=>({l,a:ag(B.filter(b=>_ouOf(b)===k))})).filter(x=>x.a.n);
 const tot=ag(B);const F="'Barlow',Inter,sans-serif";
 const money=v=>fmtM(v,U);const col=v=>v>=0?"#22C55E":"#F87171";
 const th={fontWeight:500,fontSize:13,color:"#8b93a7",textAlign:"right",padding:"0 0 8px",borderBottom:"1px solid #2a3350"};
 const td={fontSize:16,color:"#e5e7eb",textAlign:"right",padding:"11px 0",borderBottom:"1px solid #1f2740",fontVariantNumeric:"tabular-nums"};
 const Tab=({title,first,rows})=><section style={{background:"linear-gradient(180deg,#141b33,#0f1528)",border:"1px solid rgba(255,255,255,.08)",borderRadius:18,padding:"16px 16px 4px",marginBottom:12}}>
  <h3 style={{margin:"0 0 12px",fontSize:18,fontWeight:600,color:"#f3f4f6",fontFamily:F}}>{title}</h3>
  <table style={{width:"100%",borderCollapse:"collapse",fontFamily:F}}><thead><tr><th style={{...th,textAlign:"left"}}>{first}</th><th style={th}>Bilan</th><th style={th}>Net</th><th style={th}>ROI</th></tr></thead>
  <tbody>{rows.map((r,i)=><tr key={i}><td style={{...td,textAlign:"left",borderBottom:i===rows.length-1?"none":td.borderBottom}}>{r.label}</td><td style={{...td,borderBottom:i===rows.length-1?"none":td.borderBottom}}>{r.a.w}-{r.a.l}</td>
   <td style={{...td,color:col(r.a.p),fontWeight:600,borderBottom:i===rows.length-1?"none":td.borderBottom}}>{money(r.a.p)}</td><td style={{...td,color:col(r.a.roi),borderBottom:i===rows.length-1?"none":td.borderBottom}}>{r.a.st?(r.a.roi>=0?"":"−")+Math.abs(r.a.roi).toFixed(1)+" %":"–"}</td></tr>)}</tbody></table></section>;
 const badge=t=>t.t;
 return <div style={{fontFamily:F}}>
  <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
   <button onClick={()=>setGs([])} aria-pressed={!gs.length} style={{height:36,padding:"0 14px",borderRadius:10,border:"1px solid "+(!gs.length?"#8b5cf6":"rgba(255,255,255,.08)"),background:!gs.length?"rgba(124,58,237,.2)":"transparent",color:!gs.length?"#fff":"#9ca3af",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:F}}>Tous</button>
   {["CS2","LoL","Dota2","Valorant"].map(g=>{const on=gs.includes(g);return <button key={g} onClick={()=>setGs(o=>on?o.filter(x=>x!==g):[...o,g])} aria-pressed={on} aria-label={g} style={{width:40,height:36,borderRadius:10,border:"1.5px solid "+(on?"#8b5cf6":"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.2)":"transparent",opacity:gs.length&&!on?.45:1,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",padding:0}}><GameLogo game={g} size={22}/></button>;})}
  </div>
  <section style={{background:"linear-gradient(180deg,#141b33,#0f1528)",border:"1px solid rgba(255,255,255,.08)",borderRadius:18,padding:16,marginBottom:12,display:"flex",alignItems:"flex-end",justifyContent:"space-between",gap:10}}>
   <div><div style={{fontSize:13,color:"#8b93a7",fontWeight:500}}>Total{gs.length?" · "+gs.map(g=>g==="Dota2"?"Dota 2":g).join(", "):""}</div><div style={{fontSize:30,fontWeight:700,color:col(tot.p),lineHeight:1.1}}>{money(tot.p)}</div></div>
   <div style={{textAlign:"right",fontSize:15,color:"#e5e7eb",fontVariantNumeric:"tabular-nums"}}><div>{tot.w}-{tot.l} · {tot.st?tot.wr.toFixed(1):0} %</div><div style={{color:col(tot.roi)}}>ROI {(tot.roi>=0?"+":"−")+Math.abs(tot.roi).toFixed(1)} %</div>{tot.pend?<div style={{fontSize:12,color:"#8b93a7"}}>{tot.pend} en cours</div>:null}</div></section>
  {games.length>0&&<Tab title="Bilan par jeu" first="Jeu" rows={games.map(x=>({label:x.l,a:x.a}))}/>}
  {ou.length>0&&<Tab title="Over / Under" first="Côté" rows={ou.map(x=>({label:x.l,a:x.a}))}/>}
  {tags.length>0&&<Tab title="Rentabilité par tag" first="Tag" rows={tags.map(x=>({label:badge(x.t),a:x.a}))}/>}
 </div>;}
export function SimGameExtra({game,bets,f={},setF}){const [S]=useSimSet();const U=S.units?"U":CUR;const g=GNORM(game);
 const L=(bets||[]).filter(b=>GNORM(b.game)===g);const tags=f.tags||[];
 const keys=["bot","sim","bet","live","ot"].concat(g==="LoL"?["draft"]:[]);const T=S.tags;
 const togOu=k=>setF&&setF({...f,ou:f.ou===k?null:k});const togTag=t=>setF&&setF({...f,tags:tags.includes(t)?tags.filter(x=>x!==t):[...tags,t]});
 const Line=({l,c,a,on,onClick})=><button onClick={onClick} aria-pressed={!!on} style={{width:"100%",display:"grid",gridTemplateColumns:"72px minmax(0,1fr) auto",alignItems:"center",gap:10,padding:"11px 14px",border:"none",borderTop:"1px solid rgba(255,255,255,.05)",background:on?"rgba(255,255,255,.06)":"transparent",cursor:"pointer",textAlign:"left",fontFamily:"'Barlow',Inter,sans-serif"}}>
  <span style={{fontSize:14,fontWeight:on?700:600,color:on?"#fff":"#cbd5e1",display:"flex",alignItems:"center",gap:6}}><span style={{width:6,height:6,borderRadius:"50%",background:on?"#a78bfa":"transparent",border:"1px solid "+(on?"#a78bfa":"#4b5563"),flexShrink:0}}/>{l}</span>
  <span style={{fontSize:14,color:"#9ca3af",fontVariantNumeric:"tabular-nums"}}>{a.n?<><span style={{color:"#e5e7eb"}}>{a.w}-{a.l}</span> · {a.st?a.wr.toFixed(1)+" %":"–"} · <span style={{color:a.roi>=0?"#22C55E":"#F87171"}}>{a.st?(a.roi>=0?"+":"")+a.roi.toFixed(1)+" %":"–"}</span></>:"—"}</span>
  <b style={{fontSize:15,fontWeight:600,color:a.p>=0?"#22C55E":"#F87171",fontVariantNumeric:"tabular-nums"}}>{a.n?fmtM(a.p,U):""}</b></button>;
 const H=({t})=><div style={{fontSize:12,fontWeight:600,color:"#6b7489",padding:"14px 14px 6px",fontFamily:"'Barlow',Inter,sans-serif"}}>{t}</div>;
 const act=!!(f.ou||tags.length);
 return <div style={{paddingBottom:6}}>
  {act&&<div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 14px",background:"rgba(124,58,237,.12)",borderTop:"1px solid #1F2937",fontSize:12,color:"#c4b5fd",fontWeight:700}}>
   <span style={{flex:1}}>{[f.ou==="over"?"Over":f.ou==="under"?"Under":null,...tags].filter(Boolean).join(" + ")}</span>
   <button onClick={()=>setF({})} style={{height:28,padding:"0 10px",borderRadius:8,border:"1px solid #7c3aed",background:"transparent",color:"#fff",fontWeight:800,fontSize:12,cursor:"pointer"}}>Effacer</button></div>}
  <Line l="Over" on={f.ou==="over"} onClick={()=>togOu("over")} a={simAgg(L.filter(b=>_ouOf(b)==="over"))}/>
  <Line l="Under" on={f.ou==="under"} onClick={()=>togOu("under")} a={simAgg(L.filter(b=>_ouOf(b)==="under"))}/>
  <H t="Tags"/>
  {keys.map(k=>{const t=T[k];return <Line key={k} l={t.t} on={tags.includes(t.t)} onClick={()=>togTag(t.t)} a={simAgg(L.filter(b=>(b.tags||[]).some(x=>x.t===t.t)))}/>;})}
 </div>;}
export function SimTagStats({bets}){const [S]=useSimSet();const U=S.units?"U":CUR;const [ou,setOu]=useState("all");const [open,setOpen]=useState(null);
 const B=useMemo(()=>(bets||[]).filter(b=>ou==="all"||_ouOf(b)===ou),[bets,ou]);
 const groups=useMemo(()=>{const G=new Map();const add=(k,c,b)=>{const g=G.get(k)||{t:k,c,L:[]};g.L.push(b);G.set(k,g);};
  B.forEach(b=>{const T=b.tags||[];T.forEach(t=>add(t.t,t.c,b));});
  return [...G.values()].map(g=>({...g,...simAgg(g.L)})).sort((a,b)=>b.p-a.p);},[B]);
 const chip=(k,l,c)=><button key={k} onClick={()=>setOu(k)} aria-pressed={ou===k} style={{flex:1,height:36,borderRadius:10,border:"1px solid "+(ou===k?c:"#1F2937"),background:ou===k?c+"22":"#0b1120",color:ou===k?"#fff":"#9ca3af",fontWeight:800,fontSize:13,cursor:"pointer"}}>{l}</button>;
 const Line=({l,c,a,logo})=>a.n?<div style={{display:"grid",gridTemplateColumns:"78px minmax(0,1fr) auto",alignItems:"center",gap:8,padding:"9px 0",borderTop:"1px solid #1F2937"}}>
  {logo?<span style={{display:"flex",alignItems:"center",gap:6}}><GameLogo game={logo} size={20}/><b style={{fontSize:12.5,color:"#e5e7eb"}}>{l}</b></span>:<span style={{fontSize:11,fontWeight:900,color:c,background:c+"1f",border:"1px solid "+c+"55",padding:"3px 0",borderRadius:6,textAlign:"center"}}>{l}</span>}
  <span style={{fontSize:12.5,color:"#cbd5e1"}}><b style={{color:"#fff"}}>{a.w}-{a.l}</b> · {a.st?a.wr.toFixed(1)+"%":"–"} · ROI <b style={{color:a.roi>=0?"#22C55E":"#EF4444"}}>{a.st?(a.roi>=0?"+":"")+a.roi.toFixed(1)+"%":"–"}</b>{a.pend?<span style={{color:"#6b7280"}}> · {a.pend} en cours</span>:null}</span>
  <b style={{fontSize:14.5,color:a.p>=0?"#22C55E":"#EF4444",fontVariantNumeric:"tabular-nums"}}>{fmtM(a.p,U)}</b></div>:null;
 return <div>
  <div style={{display:"flex",gap:6,marginBottom:10}}>{chip("all","Tous","#8b5cf6")}{chip("over","Over","#22C55E")}{chip("under","Under","#F87171")}{chip("duel","Duel","#A78BFA")}</div>
  {!groups.length&&<div style={{padding:"30px 0",textAlign:"center",color:"#6b7280",fontSize:13}}>Aucun pari.</div>}
  {groups.map(g=>{const on=open===g.t;return <div key={g.t} style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:14,marginBottom:8,overflow:"hidden"}}>
   <button onClick={()=>setOpen(on?null:g.t)} aria-expanded={on} style={{width:"100%",background:"transparent",border:"none",padding:"12px 14px",cursor:"pointer",textAlign:"left",color:"inherit"}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
     <span style={{fontSize:15,fontWeight:700,color:"#f3f4f6",fontFamily:"'Barlow',Inter,sans-serif"}}>{g.t}</span>
     <span style={{flex:1,fontSize:12,color:"#9ca3af"}}>{g.n} paris{g.pend?" · "+g.pend+" en cours":""}</span>
     <b style={{fontSize:17,color:g.p>=0?"#22C55E":"#EF4444",fontVariantNumeric:"tabular-nums"}}>{fmtM(g.p,U)}</b><span style={{color:"#6b7280",fontSize:12}}>{on?"▴":"▾"}</span></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginTop:10}}>
     {[["BILAN",g.w+"-"+g.l,"#f3f4f6"],["RÉUSSITE",g.st?g.wr.toFixed(1)+"%":"–",g.wr>=55?"#22C55E":"#f3f4f6"],["ROI",g.st?(g.roi>=0?"+":"")+g.roi.toFixed(1)+"%":"–",g.roi>=0?"#22C55E":"#EF4444"]].map(([l,v,c])=>
      <div key={l} style={{background:"#0b1120",borderRadius:10,padding:"8px 10px"}}><div style={{fontSize:10,fontWeight:800,color:"#6b7489",letterSpacing:1}}>{l}</div><div style={{fontSize:15,fontWeight:900,color:c,marginTop:3}}>{v}</div></div>)}</div></button>
   {on&&<div style={{padding:"0 14px 8px"}}>
    {ou==="all"&&<><div style={{fontSize:10.5,fontWeight:800,color:"#6b7489",letterSpacing:1,margin:"4px 0 2px"}}>OVER / UNDER</div>
     <Line l="OVER" c="#22C55E" a={simAgg(g.L.filter(b=>_ouOf(b)==="over"))}/><Line l="UNDER" c="#F87171" a={simAgg(g.L.filter(b=>_ouOf(b)==="under"))}/><Line l="DUEL" c="#A78BFA" a={simAgg(g.L.filter(b=>_ouOf(b)==="duel"))}/></>}
    <div style={{fontSize:10.5,fontWeight:800,color:"#6b7489",letterSpacing:1,margin:"10px 0 2px"}}>PAR JEU</div>
    {["CS2","LoL","Dota2","Valorant"].map(x=><Line key={x} l={x==="Dota2"?"Dota":x} logo={x} a={simAgg(g.L.filter(b=>GNORM(b.game)===x))}/>)}
   </div>}</div>;})}
 </div>;}
export function SimMatches({L,U,onOpen}){const [shut,setShut]=useState({});const many=L.length>12;   // beaucoup de paris : matchs fermés par défaut (rapide)
 const M=[];const idx={};L.forEach(b=>{const x=b._x||{};const tm=String(x.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i).map(t=>t.trim()).filter(Boolean);const k=simMatchK(x.match)||"?";
  if(!(k in idx)){idx[k]=M.length;M.push({k,teams:tm,L:[],g:b.game,t:0});}const m=M[idx[k]];m.L.push(b);const t=new Date((b._x&&b._x.start)||b.datetime).getTime();if(!isNaN(t)&&t>m.t)m.t=t;});
 M.sort((a,b)=>b.t-a.t);   // le match qui finit le plus tard en haut
 const byEdge=(a,b)=>(Number((b._x||{}).edge)||0)-(Number((a._x||{}).edge)||0);
 const Lg=(t,g)=>{const u=t&&teamLogoOf(t,g);return u?<img src={u} alt="" style={{width:20,height:20,objectFit:"contain",flexShrink:0}}/>:<span style={{width:20,height:20,borderRadius:5,background:"#1f2937",color:"#9ca3af",fontSize:8,fontWeight:900,display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{String(t||"?").slice(0,3).toUpperCase()}</span>;};
 return <div style={{padding:"6px 8px 8px"}}>{M.map(m=>{const [A,B]=m.teams;const off=shut[m.k]??many;const p=m.L.filter(b=>b.status==="won"||b.status==="lost").reduce((a,b)=>a+(Number(b.profit)||0),0);
  const side=t=>m.L.filter(b=>t&&b.team&&simTeamK(b.team)===simTeamK(t)).sort(byEdge);const rest=m.L.filter(b=>!(A&&b.team&&simTeamK(b.team)===simTeamK(A))&&!(B&&b.team&&simTeamK(b.team)===simTeamK(B))).sort(byEdge);
  const grp=(t,LL)=>LL.length?<div key={t||"x"}><div style={{display:"flex",alignItems:"center",gap:6,padding:"8px 6px 4px",fontSize:11,fontWeight:800,color:"#9ca3af",letterSpacing:.5,textTransform:"uppercase"}}>{t&&Lg(t,m.g)}{t||"Autres"} <span style={{color:"#4b5563"}}>{LL.length}</span></div>
   <div className="stat-bloc">{LL.map(b=><BetRow key={b.id} bet={b} unit={U} onOpen={onOpen}/>)}</div></div>:null;
  return <div key={m.k} style={{border:"1px solid rgba(255,255,255,.08)",borderRadius:12,marginTop:8,overflow:"hidden"}}>
   <button onClick={()=>setShut(o=>({...o,[m.k]:!off}))} aria-expanded={!off} style={{width:"100%",display:"flex",alignItems:"center",gap:7,padding:"11px 12px",background:"rgba(255,255,255,.03)",border:"none",cursor:"pointer",color:"#fff",fontFamily:"Inter,sans-serif",minWidth:0}}>
    {Lg(A,m.g)}<b style={{fontSize:13.5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{A||"?"}</b><span style={{color:"#6b7280",fontSize:11.5,fontWeight:700}}>vs</span>{B&&Lg(B,m.g)}<b style={{fontSize:13.5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{B||""}</b>
    <span role="link" tabIndex={0} aria-label={"Ouvrir "+(A||"")+" vs "+(B||"")+" dans Résultats"} onClick={e=>{e.stopPropagation();const x=m.L[0]._x||{};const st=x.start&&!isNaN(new Date(x.start))?new Date(x.start):null;try{window.dispatchEvent(new CustomEvent("emeieks-open-result",{detail:{teams:[A,B].filter(Boolean),day:st?rsDay(st):x.day,start:x.start,game:m.g}}));}catch(err){}}}
     style={{marginLeft:"auto",flexShrink:0,fontSize:11,fontWeight:800,color:"#93c5fd",border:"1px solid rgba(96,165,250,.4)",borderRadius:7,padding:"3px 7px",cursor:"pointer"}}>Résultats ›</span>
    <span style={{fontSize:11.5,color:"#9ca3af",flexShrink:0}}>{m.L.length}</span><b style={{fontSize:13,color:p>=0?"#22C55E":"#EF4444",flexShrink:0}}>{fmtM(p,U)}</b><span style={{color:"#6b7280",fontSize:11,flexShrink:0}}>{off?"▾":"▴"}</span></button>
   {!off&&<div style={{padding:"0 4px 6px"}}>{grp(A,side(A))}{grp(B,side(B))}{grp(null,rest)}</div>}
  </div>;})}</div>;}
export function SimParis({bets,U,onOpen}){const [open,setOpen]=useState({});const [pendN,setPendN]=useState(3);const [dayN,setDayN]=useState({});const [S]=useSimSet();
 const [F,setF]=useState(()=>{try{return JSON.parse(localStorage.getItem("v8_simf")||"null")||{};}catch(e){return {};}});
 const up=p=>setF(o=>{const n={...o,...p};try{localStorage.setItem("v8_simf",JSON.stringify(n));}catch(e){}return n;});
 const [fo,setFo]=useState(false);const tags=F.tags||[];
 const L=useMemo(()=>bets.filter(b=>{if(F.ou&&_ouOf(b)!==F.ou)return false;const o=Number(b.odds)||0;if(F.omin&&o<Number(F.omin))return false;if(F.omax&&o>Number(F.omax))return false;
  if(F.game&&GNORM(b.game)!==F.game)return false;if(F.q&&!cutNorm(b.player).includes(cutNorm(F.q)))return false;
  if(tags.length){const T=(b.tags||[]).map(t=>t.t);if(!tags.every(t=>T.includes(t)))return false;}return true;}),[bets,F]);
 const nF=(F.ou?1:0)+(F.omin?1:0)+(F.omax?1:0)+(F.game?1:0)+tags.length;
 const pend=L.filter(b=>b.status==="pending");const done=L.filter(b=>b.status!=="pending");
 const byM=useMemo(()=>{const M={};[...done].sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||""))).forEach(b=>{const d=(()=>{const k=toDateKey(b.datetime);return k&&/^\d{4}-\d{2}-\d{2}$/.test(k)?k:String((b._x&&b._x.day)||localYMD(new Date())).slice(0,10);})();const m=d.slice(0,7);(M[m]=M[m]||{})[d]=(M[m][d]||[]);M[m][d].push(b);});return Object.entries(M);},[done]);
 const chip=(on,l,onClick,c="#8b5cf6")=><button key={l} onClick={onClick} aria-pressed={on} style={{height:32,padding:"0 11px",borderRadius:9,border:"1px solid "+(on?c:"rgba(255,255,255,.08)"),background:on?c+"22":"transparent",color:on?"#fff":"#9ca3af",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}</button>;
 const inp={width:70,height:32,borderRadius:9,border:"1px solid rgba(255,255,255,.1)",background:"#0b1120",color:"#fff",fontSize:16,padding:"0 8px",boxSizing:"border-box"};
 return <div>
  <div style={{display:"flex",gap:8,marginBottom:10}}>
   <input value={F.q||""} onChange={e=>up({q:e.target.value})} placeholder="Rechercher un joueur" aria-label="Rechercher un joueur" style={{flex:1,minWidth:0,height:38,borderRadius:10,border:"1.5px solid rgba(255,255,255,.07)",background:"rgba(255,255,255,.03)",color:"#fff",fontSize:16,padding:"0 12px"}}/>
   <button onClick={()=>setFo(v=>!v)} aria-expanded={fo} style={{height:38,padding:"0 14px",borderRadius:10,border:"1.5px solid "+(nF?"rgba(124,58,237,.6)":"rgba(255,255,255,.07)"),background:nF?"rgba(124,58,237,.18)":"rgba(255,255,255,.03)",color:nF?"#fff":"#9ca3af",fontSize:13,fontWeight:800,cursor:"pointer"}}>Filtres{nF?" · "+nF:""}</button></div>
  {fo&&<div style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:14,padding:12,marginBottom:12,display:"flex",flexDirection:"column",gap:10}}>
   <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{["CS2","LoL","Dota2","Valorant"].map(g=><button key={g} onClick={()=>up({game:F.game===g?null:g})} aria-pressed={F.game===g} aria-label={g} style={{width:36,height:36,borderRadius:9,border:"1.5px solid "+(F.game===g?"#8b5cf6":"rgba(255,255,255,.08)"),background:F.game===g?"rgba(124,58,237,.2)":"transparent",opacity:F.game&&F.game!==g?.45:1,cursor:"pointer",padding:0,display:"flex",alignItems:"center",justifyContent:"center"}}><GameLogo game={g} size={22}/></button>)}</div>
   <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{chip(F.ou==="over","Over",()=>up({ou:F.ou==="over"?null:"over"}),"#22C55E")}{chip(F.ou==="under","Under",()=>up({ou:F.ou==="under"?null:"under"}),"#F87171")}{chip(F.ou==="duel","Duel",()=>up({ou:F.ou==="duel"?null:"duel"}),"#A78BFA")}</div>
   <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{Object.values(S.tags).map(t=>t.t).map(t=>{const c=(Object.values(S.tags).find(x=>x.t===t)||{c:"#9ca3af"}).c;return chip(tags.includes(t),t,()=>up({tags:tags.includes(t)?tags.filter(x=>x!==t):[...tags,t]}),c);})}</div>
   <div style={{display:"flex",alignItems:"center",gap:8,fontSize:12.5,color:"#9ca3af",fontWeight:700}}>Cote <input inputMode="decimal" value={F.omin||""} onChange={e=>up({omin:e.target.value.replace(",",".")})} placeholder="min" aria-label="Cote minimum" style={inp}/> à <input inputMode="decimal" value={F.omax||""} onChange={e=>up({omax:e.target.value.replace(",",".")})} placeholder="max" aria-label="Cote maximum" style={inp}/>
    {nF>0&&<button onClick={()=>up({ou:null,omin:"",omax:"",game:null,tags:[]})} style={{marginLeft:"auto",height:30,padding:"0 10px",borderRadius:8,border:"1px solid rgba(239,68,68,.3)",background:"transparent",color:"#EF4444",fontSize:12,fontWeight:700,cursor:"pointer"}}>Effacer</button>}</div>
  </div>}
  {!L.length&&<div style={{color:"#6B7280",fontSize:14,padding:30,textAlign:"center"}}>Aucun pari</div>}
  {pend.length>0&&<div style={{marginBottom:16}}>
   <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,padding:"4px 2px"}}>
    <div style={{width:3,height:14,borderRadius:2,background:"#60a5fa"}}/><span style={{fontSize:11,fontWeight:800,color:"#60A5FA"}}>En attente</span>
    <span style={{background:"rgba(96,165,250,.18)",color:"#93c5fd",fontSize:10,fontWeight:700,padding:"1px 7px",borderRadius:6}}>{pend.length}</span>
    <span style={{fontSize:11,color:"#7a9cbd",marginLeft:"auto",fontWeight:600}}>{Math.round(pend.reduce((s,b)=>s+(Number(b.stake)||0),0))}{U==="U"?" U":U==="€"?" €":"$"} en jeu</span></div>
   {(()=>{const D={};pend.forEach(b=>{const x=b._x||{};const st=x.start&&!isNaN(new Date(x.start))?new Date(x.start):null;const d=st?localYMD(st):String(x.day||toDateKey(b.datetime)||"?").slice(0,10);(D[d]=D[d]||[]).push(b);});
    const DK=Object.keys(D).sort().reverse();return <>{DK.slice(0,pendN).map(d=><div key={d} style={{marginBottom:6}}>
     <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 4px 2px"}}><span style={{fontSize:13,fontWeight:800,color:"#b8c8de",textTransform:"capitalize"}}>{d==="?"?"Date inconnue":d===localYMD(new Date())?"Aujourd'hui":_simDay(d)}</span><span style={{fontSize:11,color:"#6b7280",fontWeight:700}}>{D[d].length} paris</span></div>
     <SimMatches L={D[d]} U={U} onOpen={onOpen}/></div>)}
     {DK.length>pendN&&<button onClick={()=>setPendN(n=>n+7)} style={{width:"100%",height:40,borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#9ca3af",fontWeight:700,fontSize:13,cursor:"pointer"}}>▾ {DK.length-pendN} jours de plus</button>}</>;})()}</div>}
  {byM.map(([m,days],mi)=>{const all=Object.values(days).flat();const p=all.reduce((a,b)=>a+(Number(b.profit)||0),0);const st=all.reduce((a,b)=>a+(Number(b.stake)||0),0);const w=all.filter(b=>b.status==="won").length,l=all.filter(b=>b.status==="lost").length;const roi=st?p/st*100:0;const isO=open[m]??mi===0;
   return <div key={m} style={{marginBottom:14}}>
    <button onClick={()=>setOpen(o=>({...o,[m]:!isO}))} aria-expanded={isO} style={{width:"100%",textAlign:"left",background:"linear-gradient(135deg,#0f1c3a,#0b1530)",border:"1px solid rgba(96,165,250,.22)",borderRadius:isO?"16px 16px 0 0":16,padding:"14px 16px",display:"flex",alignItems:"center",gap:12,cursor:"pointer",color:"#fff"}}>
     <div style={{flex:1,minWidth:0}}><div style={{fontSize:17,fontWeight:700,fontFamily:"'Space Grotesk',Inter,sans-serif"}}>{_simMonth(m)}</div><div style={{fontSize:13,color:"#93a4c3",marginTop:3}}>{all.length} paris · {w}-{l} · {all.length?(w/all.length*100).toFixed(0):0} %</div></div>
     <div style={{textAlign:"right"}}><div style={{fontSize:19,fontWeight:700,fontFamily:"'Space Grotesk',Inter,sans-serif",color:p>=0?"#22C55E":"#EF4444",whiteSpace:"nowrap"}}>{fmtM(p,U)}</div><div style={{fontSize:12,color:roi>=0?"#22C55E":"#EF4444"}}>ROI {roi>=0?"+":"−"}{Math.abs(roi).toFixed(2).replace(".",",")} %</div></div>
     <span style={{color:"#6b7280",transform:isO?"rotate(180deg)":"none"}}><Ic n="down" s={12}/></span></button>
    {isO&&<div style={{borderRadius:"0 0 12px 12px",overflow:"hidden",border:"1px solid rgba(99,130,200,.14)",borderTop:"none",background:"rgba(8,12,24,.6)"}}>
     {Object.entries(days).slice(0,dayN[m]||7).map(([d,LL],di)=>{const dp=LL.reduce((a,b)=>a+(Number(b.profit)||0),0);return <div key={d} style={{borderTop:di>0?"1px solid #1F2937":"none"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 14px",background:"rgba(10,16,32,.97)"}}><span style={{fontSize:13,fontWeight:700,color:"#b8c8de"}}>{_simDay(d)}</span><span style={{fontSize:13,fontWeight:700,color:dp>=0?"#22C55E":"#EF4444"}}>{fmtM(dp,U)}</span></div>
      <SimMatches L={LL} U={U} onOpen={onOpen}/></div>;})}
     {Object.keys(days).length>(dayN[m]||7)&&<button onClick={()=>setDayN(o=>({...o,[m]:(o[m]||7)+7}))} style={{width:"100%",height:40,border:"none",borderTop:"1px solid #1F2937",background:"transparent",color:"#9ca3af",fontWeight:700,fontSize:13,cursor:"pointer"}}>▾ {Object.keys(days).length-(dayN[m]||7)} jours de plus</button>}</div>}
   </div>;})}
 </div>;}
export function SimulationTab({allPlayers={},onStats,cap=1000,realBets=EMPTY_ARR}){
 const per="all";const [S,up]=useSimSet();const U=S.units?"U":CUR;
 const [seen]=useState(()=>{let v=0;try{v=Number(localStorage.getItem("v8_sim_seen"))||0;localStorage.setItem("v8_sim_seen",String(Date.now()));}catch(e){}return v;});
 const [tab,setTab]=useState("apercu");const [raw,setRaw]=useState(()=>_SIMC[per]||null);const [err,setErr]=useState(null);
 const [homeN,setHomeN]=useState(15);const [period,setPeriod]=useState(null);const [sel,setSel]=useState(null);
 const COLS="key,player,game,stat,side,map,line,odds,edge,stake,stake_pct,pp_line,pp_maps,result,profit,day,match,team,vs,start,at,tournament,mode,kind,is_ev";
 // Chargement : tout la 1re fois (puis gardé sur le téléphone), ensuite SEULEMENT les nouveautés
 // (nouveaux paris + paris réglés depuis) · rechargement complet 1×/jour pour les paris annulés/supprimés
 const load=useCallback(async(force)=>{
  const c=_SIMC[per];if(c&&!force){setRaw(c);return;}setErr(null);
  let base=c;if(!base){try{const v=await _idb("get","sim_raw");if(Array.isArray(v)){base=v;_SIMC[per]=v;setRaw(v);}}catch(e){}}
  if(!base)setRaw(null);
  let full=!base;try{const t=Number(localStorage.getItem("v8_sim_full")||0);if(Date.now()-t>24*3600e3)full=true;}catch(e){full=true;}
  try{let L;
   if(full){L=await cloudDb("pot_bets?select="+COLS+"&order=day.desc");try{localStorage.setItem("v8_sim_full",String(Date.now()));}catch(e){}}
   else{const maxAt=base.reduce((m,x)=>x.at&&x.at>m?x.at:m,"");const pend=base.filter(x=>!x.result);const d0=pend.reduce((m,x)=>x.day&&x.day<m?x.day:m,"9999");
    const [nw,st]=await Promise.all([maxAt?cloudDb("pot_bets?select="+COLS+"&at=gt."+encodeURIComponent(maxAt)):Promise.resolve([]),
     pend.length?cloudDb("pot_bets?select=key,result,profit&result=not.is.null&day=gte."+d0):Promise.resolve([])]);
    const M=new Map(base.map(x=>[x.key,x]));(nw||[]).forEach(x=>M.set(x.key,x));(st||[]).forEach(x=>{const o=M.get(x.key);if(o&&!o.result)M.set(x.key,{...o,result:x.result,profit:x.profit});});L=[...M.values()];}
   L=(Array.isArray(L)?L:[]).filter(x=>!/[+&/]/.test(String(x.player||"")));_SIMC[per]=L;setRaw(L);_idb("set","sim_raw",L).catch(()=>{});
  }catch(e){setErr(String(e.message||e));}
 },[]);
 useEffect(()=>{load(false);},[load]);
 useEffect(()=>{const t=setInterval(()=>{if(!document.hidden)load(true);},180000);return()=>clearInterval(t);},[load]);
 const [ots,setOts]=useState(null);
 useEffect(()=>{Promise.all([cloudDb("map_results?ot=eq.true&select=match_key,map_no&limit=10000").catch(()=>[]),cloudDb("match_ot?ot=eq.true&select=key,match,day,map&limit=5000").catch(()=>[])]).then(([a,b])=>{const S=new Set();
   (a||[]).forEach(x=>S.add(x.match_key+"|"+x.map_no));(b||[]).forEach(x=>{if(x.key)S.add("K:"+x.key);const [A,B]=String(x.match||"").split(/\s+vs\.?\s+/i);if(x.day)S.add(rsPair(A,B)+"|"+x.day+"|"+x.map);});setOts(S);}).catch(()=>setOts(new Set()));},[]);
 const M=useMemo(()=>raw?simMoney(raw,cap,S,realBets,seen,ots):{bets:[],bk:cap},[raw,cap,S,realBets,seen,ots]);const rows=raw?M.bets:null;
 const L=Array.isArray(rows)?rows:[];
 const settledAll=useMemo(()=>L.filter(b=>b.status==="won"||b.status==="lost"),[L]);
 const settled=useMemo(()=>{if(!period)return settledAll;const t0=Date.now()-period*864e5;return settledAll.filter(b=>new Date(b.datetime).getTime()>=t0);},[settledAll,period]);
 const profit=settled.reduce((a,b)=>a+(Number(b.profit)||0),0),staked=settled.reduce((a,b)=>a+(Number(b.stake)||0),0);
 const won=settled.filter(b=>b.status==="won").length,pend=L.filter(b=>b.status==="pending").length;
 const pts=useMemo(()=>{const s=[...settled].sort((a,b)=>String(a.datetime||"").localeCompare(String(b.datetime||"")));const o=[{v:0,dt:""}];let r=0;s.forEach(b=>{r+=Number(b.profit)||0;o.push({v:r,dt:toDateKey(b.datetime)});});return o;},[settled]);
 const roi=staked?profit/staked*100:0,wr=settled.length?won/settled.length*100:0;
 const C=({l,v,sub,c})=><div style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,padding:"12px 12px 11px",minWidth:0}}>
  <div style={{fontSize:10.5,color:"#9ca3af",fontWeight:700,letterSpacing:"1.5px"}}>{l}</div>
  <div style={{fontSize:21,fontWeight:900,color:c,letterSpacing:"-.5px",margin:"6px 0 4px",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",fontVariantNumeric:"tabular-nums"}}>{v}</div>
  <div style={{fontSize:11,color:"#6b7280"}}>{sub}</div></div>;
 const pill=(on)=>({padding:"5px 12px",borderRadius:9,border:"1px solid "+(on?"rgba(167,139,250,.45)":"transparent"),background:on?"rgba(124,58,237,.18)":"transparent",color:on?"#c4b5fd":"#6b7280",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"});
 return <div>
  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
   <div style={{display:"flex",gap:4,padding:3,background:"#111827",border:"1px solid #1F2937",borderRadius:12,flex:1}}>{[["apercu","Aperçu"],["paris","Paris"],["stats","Stats"],["reglages","⚙"]].map(([k,l])=><button key={k} onClick={()=>{if(k==="stats"){onStats&&onStats(rows||[]);return;}setTab(k);}} aria-pressed={tab===k} aria-label={k==="reglages"?"Réglages Simulation":l} style={{flex:k==="reglages"?"0 0 44px":1,height:34,borderRadius:9,border:"none",background:tab===k?"#7c3aed":"transparent",color:tab===k?"#fff":"#9ca3af",fontWeight:800,fontSize:13.5,cursor:"pointer"}}>{l}</button>)}</div>
   <button onClick={()=>load(true)} aria-label="Recharger" style={{width:34,height:34,borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"#0f1524",color:"#a78bfa",cursor:"pointer",fontSize:16}}>↻</button>
  </div>
  {(S.units||S.compound)&&<div style={{fontSize:11.5,color:"#c4b5fd",fontWeight:700,margin:"-4px 2px 10px"}}>{S.units?"Affichage en unités (U)":""}{S.units&&S.compound?" · ":""}{S.compound?"Intérêt composé : bk "+Math.round(M.bk).toLocaleString("fr-CA")+" "+CUR+" → 1 U = "+(Math.round(M.bk)/100)+" "+CUR:""}</div>}
  {err&&<div style={{padding:12,borderRadius:12,background:"rgba(239,68,68,.12)",color:"#fca5a5",fontSize:13,marginBottom:10}}>Simulation indisponible : {err}</div>}
  {!rows&&!err&&<div style={{padding:"40px 0",textAlign:"center",color:"#6b7280",fontSize:13}}>Chargement…</div>}
  {tab==="reglages"&&<SimSettings S={S} up={up} cap={cap}/>}
  {rows&&tab==="apercu"&&<div className="home-grid">
   <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",margin:"2px 0 12px"}}>
    <div><div style={{fontSize:22,fontWeight:900,color:"#f3f4f6",letterSpacing:"-.6px"}}>Simulation</div><div style={{fontSize:11.5,color:"#6b7280",fontWeight:600}}>Paris fictifs du bot</div></div>
    <div style={{textAlign:"right"}}><div style={{fontSize:12,color:"#9ca3af",fontWeight:600}}>Profit net</div>
     <div style={{fontSize:28,fontWeight:900,color:profit>=0?"#22C55E":"#EF4444",letterSpacing:"-1px",lineHeight:1.05}}>{fmtM(profit,U)}</div></div>
   </div>
   <div style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:20,padding:"12px 10px 8px",marginBottom:10}}>
    <BankrollChart points={pts} h={220}/>
    <div style={{display:"flex",gap:5,marginTop:4,justifyContent:"center"}}>{[{k:null,l:"Tout"},{k:3,l:"3j"},{k:7,l:"7j"},{k:14,l:"14j"},{k:30,l:"30j"}].map(({k,l})=><button key={l} onClick={()=>setPeriod(k)} style={pill(period===k)}>{l}</button>)}</div>
   </div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginBottom:12}}>
    <C l="PARIS" v={(settled.length+pend).toLocaleString("fr-CA")} sub={pend+" en cours"} c="#f3f4f6"/>
    <C l="RÉUSSITE" v={wr.toFixed(1)+"%"} sub={won+"-"+(settled.length-won)} c={wr>=55?"#22C55E":"#f3f4f6"}/>
    <C l="ROI" v={(roi>=0?"+":"")+roi.toFixed(1)+"%"} sub={"Misé "+Math.round(staked).toLocaleString("fr-CA")+(U==="U"?" U":" "+CUR)} c={roi>=0?"#22C55E":"#EF4444"}/>
   </div>
   {(()=>{const all=[...L].filter(b=>b.status!=="pending").sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));if(!all.length)return <div style={{padding:"24px 0",textAlign:"center",color:"#6b7280",fontSize:13}}>Aucun pari terminé.</div>;
    return <div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",margin:"2px 2px 8px"}}><span style={{fontSize:12,color:"#9ca3af",fontWeight:800,letterSpacing:"1.5px"}}>PARIS RÉCENTS</span>
     <button onClick={()=>setTab("paris")} style={{fontSize:13,color:"#a78bfa",fontWeight:800,background:"none",border:"none",cursor:"pointer",padding:0}}>Voir tous ({all.length}) →</button></div>
     <div className="stat-bloc">{all.slice(0,homeN).map(b=><BetRow key={b.id} bet={b} unit={U} onOpen={setSel}/>)}</div>
     {all.length>homeN&&<button onClick={()=>setHomeN(n=>n+20)} style={{width:"100%",height:44,marginTop:10,borderRadius:12,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#9ca3af",fontWeight:700,fontSize:14,cursor:"pointer"}}>▾ Afficher plus ({all.length-homeN} paris)</button>}</div>;})()}
  </div>}
  {rows&&tab==="paris"&&<SimParis bets={L} U={U} onOpen={setSel}/>}
  {sel&&<SimBetSheet b={sel} all={L} U={U} onClose={()=>setSel(null)}/>}
 </div>;
}
