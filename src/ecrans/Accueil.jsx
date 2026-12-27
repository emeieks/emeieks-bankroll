// Écran Accueil
import React from "react";
import { BK_LOGOS } from "../donnees/images.js";
import { GAME_CFG } from "../donnees/reglages.js";
import { CUR, CURS, fmtM, isAdjBet, localYMD } from "../logique/calculs.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { BankrollChart } from "../composants/graphiques.jsx";
import { BetRow } from "../paris/LignePari.jsx";

export function ecranAccueil(ctx){
 const {betsForDisplay,bkCap,bkOver,bkPhotos,chartPointsFiltered,deleteBet,duplicateBet,flushRef,homeN,homePeriod,homeSettled,isTestActive,openEdit,pendingSync,progression,setHomeN,setHomePeriod,setSuiviTab,setView,splitBet,syncAlert,totalProfit,updateStatus}=ctx;
 return (<div className="view-enter home-grid" style={{paddingBottom:8,paddingTop:isTestActive?34:0}}>
 {bkOver.length>0&&<button className="h-ev" onClick={()=>{setView("players");setSuiviTab("reglages");}} style={{width:"100%",display:"flex",alignItems:"center",gap:10,margin:"6px 0 10px",padding:"11px 14px",borderRadius:14,border:"1px solid rgba(251,146,60,.5)",background:"rgba(251,146,60,.1)",color:"#fff",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
  <Ic n="warn" s={18} c="#FB923C"/><span style={{flex:1,fontSize:13.5}}><b>Retire de l'argent</b>{bkOver.map(x=><span key={x.bk} style={{display:"block",fontSize:12.5,color:"#FED7AA"}}>{x.bk} : {Math.round(x.bal)} $ (plafond {bkCap} $) → retirer {Math.round(x.bal-bkCap)} {CUR}</span>)}</span></button>}
 {/* EN-TÊTE */}
 <div className="h-top" style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"6px 0 14px",gap:10}}>
  <div>
   <div style={{fontSize:32,fontWeight:900,letterSpacing:"-1.3px",lineHeight:1,background:"linear-gradient(90deg,#7c3aed,#3b82f6)",WebkitBackgroundClip:"text",backgroundClip:"text",color:"transparent"}}>EMEIEKS</div>
   <div style={{fontSize:10,color:"#6b7280",letterSpacing:"7px",fontWeight:700,marginTop:6}}>BANKROLL</div>
  </div>
  <div style={{textAlign:"right"}}>
   <div style={{fontSize:12,color:"#9ca3af",fontWeight:600}}>Profit net</div>
   <div style={{fontSize:28,fontWeight:900,color:totalProfit>=0?"#22C55E":"#EF4444",letterSpacing:"-1px",lineHeight:1.05}}>{fmtM(totalProfit)}</div>
  </div>
 </div>

 {/* GRAPHIQUE */}
 <div className="h-hero" style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:20,padding:"12px 10px 8px",marginBottom:10}}>
  <BankrollChart points={chartPointsFiltered} h={Math.max(200,Math.min(380,(typeof window!=="undefined"?window.innerHeight:900)-640))}/>
  <div style={{display:"flex",gap:5,marginTop:4,alignItems:"center",justifyContent:"center"}}>
   {[{k:null,l:"Tout"},{k:3,l:"3j"},{k:7,l:"7j"},{k:14,l:"14j"},{k:30,l:"30j"}].map(({k,l})=>{const on=homePeriod===k;return(
    <button key={l} onClick={()=>setHomePeriod(k)} style={{padding:"5px 12px",borderRadius:9,border:"1px solid "+(on?"rgba(167,139,250,.45)":"transparent"),background:on?"rgba(124,58,237,.18)":"transparent",color:on?"#c4b5fd":"#6b7280",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}</button>);})}
  </div>
 </div>

 {/* 3 CASES */}
 {(()=>{const pend=betsForDisplay.filter(b=>b.status==="pending").length;const st=homeSettled.reduce((a,b)=>a+(b.stake||0),0);const roi=st?totalProfit/st*100:0;
  const C=({l,v,sub,c})=><div style={{background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,padding:"12px 12px 11px",minWidth:0}}>
   <div style={{fontSize:10.5,color:"#9ca3af",fontWeight:700,letterSpacing:"1.5px"}}>{l}</div>
   <div style={{fontSize:String(v).length>8?Math.max(14,21-(String(v).length-8)*1.6):21,fontWeight:900,color:c,letterSpacing:"-.5px",margin:"6px 0 4px",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",fontVariantNumeric:"tabular-nums"}}>{v}</div>
   <div style={{fontSize:11,color:"#6b7280"}}>{sub}</div></div>;
  return <div className="h-kpi" style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginBottom:10}}>
   <C l="PARIS" v={(homeSettled.length+pend).toLocaleString("fr-CA")} sub={pend+" en cours"} c="#f3f4f6"/>
   <C l="PROGRESSION" v={(progression>=0?"+":"")+(Math.abs(progression)>=100?Math.round(progression).toLocaleString("fr-CA"):progression.toFixed(1))+"%"} sub="depuis le début" c={progression>=0?"#22C55E":"#EF4444"}/>
   <C l="ROI" v={(roi>=0?"+":"")+roi.toFixed(1)+"%"} sub={"Misé "+Math.round(st).toLocaleString("fr-CA")+CURS()} c={roi>=0?"#22C55E":"#EF4444"}/>
  </div>;})()}

 {/* BOUTONS */}
 <div className="h-act2" style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8,marginBottom:12}}>
  {[["calendrier","Calendrier","cal"],["statistiques","Stats","chart"]].map(([v,l,ic])=><button key={v} onClick={()=>setView(v)} style={{height:46,borderRadius:14,border:"1px solid rgba(255,255,255,.08)",background:"#111827",color:"#f3f4f6",fontWeight:800,fontSize:14.5,cursor:"pointer",fontFamily:"Inter,sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
   {ic==="cal"?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>}{l}</button>)}
 </div>

 {syncAlert&&<div className="h-sync" style={{display:"flex",alignItems:"center",gap:10,padding:"11px 12px",marginBottom:10,borderRadius:14,background:"rgba(239,68,68,.12)",border:"1px solid rgba(239,68,68,.4)"}}>
  <Ic n="warn" s={16} c="#EF4444"/><div style={{flex:1,fontSize:13,color:"#fecaca",fontWeight:700}}>{pendingSync} pari(s) pas encore envoyé(s) sur Supabase</div>
  <button onClick={()=>{flushRef.current&&flushRef.current();}} style={{height:34,padding:"0 12px",borderRadius:10,border:"none",background:"#EF4444",color:"#fff",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>Réessayer</button></div>}

 {/* PARIS RÉCENTS */}
 {(()=>{const all=[...betsForDisplay].filter(b=>b.status!=="pending"&&!isAdjBet(b)).sort((a,b2)=>String(b2.datetime||"").localeCompare(String(a.datetime||"")));if(!all.length)return null;
  return <div className="h-recent">
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",margin:"2px 2px 8px"}}><span style={{fontSize:12,color:"#9ca3af",fontWeight:800,letterSpacing:"1.5px"}}>PARIS RÉCENTS</span>
    <button onClick={()=>setView("mesparis")} style={{fontSize:13,color:"#a78bfa",fontWeight:800,background:"none",border:"none",cursor:"pointer",fontFamily:"Inter,sans-serif",padding:0}}>Voir tous ({all.length}) →</button></div>
   <div className="stat-bloc">{all.slice(0,homeN).map(b=><BetRow key={b.id} bet={b} onStatus={updateStatus} onDelete={deleteBet} onDuplicate={duplicateBet} onEdit={openEdit} onSplit={splitBet} bkPhotos={bkPhotos}/>)}</div>
   {all.length>homeN&&<button onClick={()=>setHomeN(n=>n+20)} style={{width:"100%",height:44,marginTop:10,borderRadius:12,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#9ca3af",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>▾ Afficher plus ({all.length-homeN} paris)</button>}
  </div>;})()}



 </div>);
}

export function fenetreCourbe(ctx){
 const {bkPhotos,homeChartFilters,setHomeChartFilters,setHomeChartModal,setHomePeriod,visibleBKs}=ctx;
 return (<div className="moverlay" onClick={()=>setHomeChartModal(false)}>
 <div className="modal" style={{padding:0,overflow:"hidden",borderRadius:24,display:"flex",flexDirection:"column"}} onClick={e=>e.stopPropagation()}>

 {/* Header */}
 <div style={{padding:"16px 20px 12px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
 <div style={{fontSize:18,fontWeight:800,color:"#E5E7EB",letterSpacing:"-0.5px"}}>Filtres</div>
 <button onClick={()=>setHomeChartModal(false)}
 style={{background:"rgba(255,255,255,0.07)",border:"none",borderRadius:8,width:28,height:28,cursor:"pointer",color:"#9CA3AF",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={13}/></button>
 </div>

 <div style={{padding:"0 16px 18px",display:"flex",flexDirection:"column",gap:14}}>

 {/* Jeux */}
 <div>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:700,letterSpacing:0,textTransform:"none",marginBottom:8}}>Jeux</div>
 <div style={{display:"flex",gap:6}}>
 {["LoL","CS2","Dota2","Valorant"].map(g=>{
 const on=homeChartFilters.games.includes(g);
 const cfg=GAME_CFG[g]||{accent:"#A78BFA"};
 const acc=cfg.accent||"#A78BFA";
 return(
 <button key={g} onClick={()=>setHomeChartFilters(f=>({...f,games:on?f.games.filter(x=>x!==g):[...f.games,g]}))}
 style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"8px 4px",borderRadius:12,border:"1.5px solid "+(on?acc:"#1F2937"),background:on?`rgba(${acc==="#F1B700"?"241,183,0":acc==="#E84057"?"232,64,87":acc==="#7B8CDE"?"123,140,222":"124,58,237"},0.12)`:"rgba(255,255,255,0.02)",cursor:"pointer",transition:"all .15s"}}>
 <GameLogo game={g} size={18}/>
 <span style={{fontSize:10,fontWeight:600,color:on?acc:"#6B7280",fontFamily:"Inter,sans-serif"}}>{g}</span>
 </button>
 );
 })}
 </div>
 </div>

 {/* Séparateur */}
 <div style={{height:"1px",background:"#1F2937"}}/>

 {/* Type */}
 <div>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:700,letterSpacing:0,textTransform:"none",marginBottom:8}}>Type</div>
 <div style={{display:"flex",gap:6}}>
 {[{v:"All",l:"Tous"},{v:"Over",l:" Over"},{v:"Under",l:" Under"}].map(({v,l})=>{
 const on=homeChartFilters.overUnder===v;
 return(
 <button key={v} onClick={()=>setHomeChartFilters(f=>({...f,overUnder:v}))}
 style={{flex:1,padding:"9px 0",borderRadius:10,border:"1.5px solid "+(on?"#60A5FA":"#1F2937"),background:on?"rgba(96,165,250,0.12)":"rgba(255,255,255,0.02)",color:on?"#60A5FA":"#9CA3AF",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",transition:"all .15s"}}>
 {l}
 </button>
 );
 })}
 </div>
 </div>

 {/* Mode */}
 {(()=>{
 const games=homeChartFilters.games;
 const hasLoL=games.length===0||games.includes("LoL");
 const hasCS2=games.length===0||games.includes("CS2");
 const hasDota=games.length===0||games.includes("Dota2");
 const modes=[];
 modes.push({v:"All",l:"Tous",col:"#9CA3AF"});
 if(hasLoL||hasDota)modes.push({v:"Live",l:" Live",col:"#EF4444"});
 modes.push({v:"Non-live",l:"Non-live",col:"#60A5FA"});
 if(hasCS2)modes.push({v:"Headshot",l:" HS",col:"#818CF8"});
 modes.push({v:"Duel",l:" Duel",col:"#F59E0B"});
 return(
 <div>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:700,letterSpacing:0,textTransform:"none",marginBottom:8}}>Mode</div>
 <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
 {modes.map(({v,l,col})=>{
 const on=homeChartFilters.live===v;
 const rgba={
 "#EF4444":"248,113,113","#60A5FA":"96,165,250",
 "#818CF8":"129,140,248","#F59E0B":"245,158,11","#9CA3AF":"156,163,175"
 }[col]||"156,163,175";
 return(
 <button key={v} onClick={()=>setHomeChartFilters(f=>({...f,live:v}))}
 style={{padding:"7px 14px",borderRadius:20,border:"1.5px solid "+(on?col:"#1F2937"),background:on?`rgba(${rgba},0.15)`:"rgba(255,255,255,0.02)",color:on?col:"#6B7280",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap",transition:"all .15s"}}>
 {l}
 </button>
 );
 })}
 </div>
 </div>
 );
 })()}

 {/* Séparateur */}
 <div style={{height:"1px",background:"#1F2937"}}/>

 {/* Période */}
 <div>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:700,letterSpacing:0,textTransform:"none",marginBottom:8}}>Période</div>
 <div style={{display:"flex",gap:5,marginBottom:7}}>
 {[{l:"Cette sem.",fn:()=>{const d=new Date();const mon=new Date(d);mon.setDate(d.getDate()-d.getDay()+1);setHomeChartFilters(f=>({...f,dateFrom:localYMD(mon),dateTo:localYMD(d)}));}},{l:"Ce mois",fn:()=>{const d=new Date();setHomeChartFilters(f=>({...f,dateFrom:d.getFullYear()+"-"+(d.getMonth()+1).toString().padStart(2,"0")+"-01",dateTo:localYMD(d)}));}},{l:"Mois passé",fn:()=>{const d=new Date();const pm=new Date(d.getFullYear(),d.getMonth()-1,1);const pme=new Date(d.getFullYear(),d.getMonth(),0);setHomeChartFilters(f=>({...f,dateFrom:localYMD(pm),dateTo:localYMD(pme)}));}}].map(({l,fn})=>(
 <button key={l} onClick={fn}
 style={{flex:1,padding:"7px 0",borderRadius:8,border:"1px solid #1F2937",background:"rgba(255,255,255,0.03)",color:"#9CA3AF",fontSize:10,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 {l}
 </button>
 ))}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
 {[{label:"Du",key:"dateFrom"},{label:"Au",key:"dateTo"}].map(({label,key})=>(
 <div key={key} style={{background:"rgba(255,255,255,0.03)",border:"1px solid "+(homeChartFilters[key]?"rgba(96,165,250,0.3)":"#1F2937"),borderRadius:10,padding:"8px 12px",transition:"border .15s"}}>
 <div style={{fontSize:9,color:homeChartFilters[key]?"#60A5FA":"#4B5563",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>{label}</div>
 <input type="date" value={homeChartFilters[key]||""}
 onChange={e=>setHomeChartFilters(f=>({...f,[key]:e.target.value}))}
 style={{width:"100%",background:"transparent",border:"none",color:homeChartFilters[key]?"#E5E7EB":"#4B5563",fontSize:12,fontFamily:"Inter,sans-serif",outline:"none",padding:0}}/>
 </div>
 ))}
 </div>
 </div>

 {/* Séparateur */}
 <div style={{height:"1px",background:"#1F2937"}}/>

 {/* Bookmakers */}
 <div>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:700,letterSpacing:0,textTransform:"none",marginBottom:8}}>Bookmakers</div>
 <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
 {visibleBKs.map(bk=>{
 const on=homeChartFilters.bookmakers.includes(bk);
 const logo=BK_LOGOS[bk]||bkPhotos[bk]||null;
 return(
 <button key={bk} onClick={()=>setHomeChartFilters(f=>({...f,bookmakers:on?f.bookmakers.filter(x=>x!==bk):[...f.bookmakers,bk]}))}
 title={bk}
 style={{width:42,height:42,borderRadius:11,border:"1.5px solid "+(on?"#22C55E":"#1F2937"),background:on?"rgba(34,197,94,0.1)":"rgba(255,255,255,0.02)",cursor:"pointer",padding:0,display:"flex",alignItems:"center",justifyContent:"center",position:"relative",transition:"all .15s"}}>
 {logo?(<img src={logo} alt={bk} style={{width:26,height:26,borderRadius:6,objectFit:"cover"}}/>):(<span style={{fontSize:9,color:on?"#22C55E":"#6B7280",fontWeight:700}}>{bk.slice(0,3)}</span>)}
 {on&&<div style={{position:"absolute",top:-3,right:-3,background:"#22C55E",borderRadius:"50%",width:12,height:12,display:"flex",alignItems:"center",justifyContent:"center",border:"2px solid #0B1220"}}><span style={{fontSize:6,color:"#000",fontWeight:900}}><Ic n="check" s={7} c="#000" w={4}/></span></div>}
 </button>
 );
 })}
 </div>
 </div>

 {/* Boutons action */}
 <div style={{display:"grid",gridTemplateColumns:"1fr 2fr",gap:8,paddingTop:2}}>
 <button onClick={()=>{setHomeChartFilters({games:[],overUnder:"All",live:"All",bookmakers:[],dateFrom:"",dateTo:""});setHomePeriod(null);}}
 style={{padding:"13px",background:"rgba(255,255,255,0.05)",border:"1px solid #1F2937",borderRadius:12,color:"#6B7280",fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:12}}>
 Réinit.
 </button>
 <button onClick={()=>setHomeChartModal(false)}
 style={{padding:"13px",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",border:"none",borderRadius:12,color:"#fff",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:13,letterSpacing:"0.2px",boxShadow:"0 4px 20px rgba(124,58,237,0.35)"}}>
 Appliquer
 </button>
 </div>
 </div>
 </div>
 </div>);
}
