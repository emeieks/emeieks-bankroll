// Une ligne de pari (Mes Paris, Accueil, Simulation)
import React, { memo, useRef, useState } from "react";
import { BK_LOGOS, HEADSHOT_LOGO_B64, _B64_PP_LOGO_B64 } from "../donnees/images.js";
import { EMPTY_ARR, EMPTY_OBJ, STATUS_CFG } from "../donnees/reglages.js";
import { CUR, CURS, GNORM, nowDT } from "../logique/calculs.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { TeamLogo, tourLogoSrc } from "../composants/logos.jsx";
import { DOTA_POS, DotaPosIc, RoleLogo } from "../joueurs/roles.jsx";

export const VirtualizedDayBets = memo(function VirtualizedDayBets({bets=[], onStatus, onDelete, onDuplicate, onEdit, onSplit, bkPhotos, onSave, allTourneys, savedTourneys}) {
 const [visibleEnd, setVisibleEnd] = useState(20); // hook toujours appelé (règle des hooks)
 if(!bets||bets.length === 0) return null;
 if(bets.length <= 20) {
  return bets.map(b=>(
   <BetRow key={b.id} bet={b} onStatus={onStatus} onDelete={onDelete} onDuplicate={onDuplicate} onEdit={onEdit} onSplit={onSplit} bkPhotos={bkPhotos} onSave={onSave} allTourneys={allTourneys} savedTourneys={savedTourneys}/>
  ));
 }
 // Listes longues : affichage progressif
 return (
  <div>
   {bets.slice(0, visibleEnd).map(b=>(
    <BetRow key={b.id} bet={b} onStatus={onStatus} onDelete={onDelete} onDuplicate={onDuplicate} onEdit={onEdit} onSplit={onSplit} bkPhotos={bkPhotos} onSave={onSave} allTourneys={allTourneys} savedTourneys={savedTourneys}/>
   ))}
   {visibleEnd < bets.length && (
    <div style={{textAlign:"center",padding:"10px 0"}}>
     <button onClick={()=>setVisibleEnd(v=>v+50)} style={{background:"rgba(124,58,237,.15)",border:"1px solid rgba(124,58,237,.3)",borderRadius:8,color:"#a78bfa",padding:"6px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
      Voir {Math.min(50, bets.length-visibleEnd)} de plus ({bets.length-visibleEnd} restants)
     </button>
    </div>
   )}
  </div>
 );
});

export const BetRow=memo(function BetRow({bet,unit,onOpen,onStatus,onDelete,onDuplicate,onEdit,onSplit,bkPhotos=EMPTY_OBJ,onSave,allTourneys=EMPTY_ARR,savedTourneys=EMPTY_OBJ}){
 const [draftDate,setDraftDate]=useState("");
 const dateInputRef=useRef(null);
 const [open,setOpen]=useState(false);
 const [confirmDel,setConfirmDel]=useState(false);
 const sc=STATUS_CFG[bet.status]||{color:"#3B82F6",label:bet.status};
 const isPending=bet.status==="pending";
 const isWon=bet.status==="won";
 const isLost=bet.status==="lost";
const profitColor=isPending?"#93c5fd":isWon?"#22C55E":"#EF4444";
 const potWin=isPending?(()=>{const st=+bet.stake||0,od=+bet.odds||0;const sp=bet.splits||[];if(!sp.length)return st*(od-1);const sst=sp.reduce((t,x)=>t+(+x.stake||0),0);return Math.max(0,st-sst)*(od-1)+sp.reduce((t,x)=>t+(+x.stake||0)*((+x.odds||od)-1),0);})():0;
 const U=unit||CUR,US=U==="U"?" U":U==="€"?"\u00a0€":"$";
 const profitTxt=isPending?"+"+potWin.toFixed(2)+US:((bet.profit||0)>=0?"+":"−")+Math.abs(bet.profit||0).toFixed(2)+US;
 const borderCol=isPending?"rgba(255,255,255,0.06)":isWon?"rgba(34,197,94,0.35)":"rgba(239,68,68,0.35)";
 const bkLogo=BK_LOGOS[bet.bookmaker]||bkPhotos[bet.bookmaker]||null;
 // Fix double Over/Under : bet.description contient déjà "Over X Kills" — on affiche seulement description
 const descLine=String(bet.description||"").replace(/^Duel vs\s+(.+?)\s+—\s+Plus de kills.*$/i,(m0,v)=>"Over "+v);

 const hasPP=bet.ppEdge!=null&&bet.ppMapType;
 const glowStyle=!isPending&&(isWon
 ?"0 0 10px rgba(34,197,94,.18)":"0 0 8px rgba(239,68,68,.14)");
 return(
 <div style={{borderBottom:"1px solid rgba(255,255,255,.1)",WebkitTapHighlightColor:"transparent",contain:"layout style",contentVisibility:open?"visible":"auto",containIntrinsicSize:"auto 72px",borderLeft:"2.5px solid "+(isPending?"#60a5fa":isWon?"#22C55E":"#f43f5e"),background:"transparent",position:"relative",transition:"all .15s"}}>
 <div onClick={()=>{if(onOpen){onOpen(bet);return;}setOpen(v=>!v);}} style={{padding:"11px 13px 11px 12px",cursor:"pointer",userSelect:"none",WebkitUserSelect:"none"}}>
 <div style={{display:"flex",alignItems:"center",gap:9}}>

 {/* Photo du joueur + logo du jeu */}
 <div title="Voir sur le board" onClick={e=>{e.stopPropagation();try{window.dispatchEvent(new CustomEvent("emeieks-goto-board",{detail:{player:bet.player,team:bet.team,hs:!!bet.isHeadshot}}));}catch(err){}}} style={{flexShrink:0,cursor:"pointer",display:"flex"}}>
 <GameLogo game={bet.game} size={38}/>
 </div>

 {/* Centre — 2 lignes */}
 <div style={{flex:1,minWidth:0}}>
 {/* L1 : Joueur — Kills — Map */}
 <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:4,flexWrap:"nowrap",minWidth:0}}>
 <span style={{fontWeight:800,fontSize:14.5,color:"#f0f4ff",letterSpacing:"-.4px",lineHeight:1,flexShrink:0}}>{bet.player}</span>
 {bet.mapTag&&<span onClick={e=>e.stopPropagation()} style={{position:"relative",display:"inline-flex",alignItems:"center",fontSize:10.5,fontWeight:700,lineHeight:1,color:"#fbbf24",background:"rgba(251,191,36,.1)",padding:"2px 5px",borderRadius:4,border:"1px solid rgba(251,191,36,.25)",flexShrink:0,marginLeft:4,marginRight:2}}>{bet.mapTag}
  <select aria-label="Changer la map" value={bet.mapTag} onChange={e=>{const m=e.target.value;if(m!==bet.mapTag&&onSave)onSave(Object.assign({},bet,{mapTag:m,ppMapType:bet.ppMapType&&/^Map \d$/.test(bet.ppMapType)?m:bet.ppMapType,updatedAt:Date.now()}));}}
   style={{position:"absolute",inset:0,opacity:0,width:"100%",height:"100%",cursor:"pointer",fontSize:16}}>
   {["Map 1","Map 2","Map 3","Map 4","Map 5"].map(m=><option key={m} value={m}>{m}</option>)}
  </select></span>}
 {bet.team&&<TeamLogo team={bet.team} game={bet.game} size={14}/>}
 {bet.game==="LoL"&&bet.role&&<RoleLogo role={bet.role} size={14}/>}
 {GNORM(bet.game)==="Dota2"&&bet.role&&DOTA_POS(bet.role)&&<DotaPosIc r={DOTA_POS(bet.role)} s={14}/>}
 {bet.splits&&bet.splits.length>0&&<span style={{fontSize:8,color:"#7DD3FC",background:"rgba(56,189,248,.16)",border:"1px solid rgba(56,189,248,.5)",borderRadius:4,padding:"1px 5px",fontWeight:700,flexShrink:0}}>{1+bet.splits.length}</span>}
 {bet.isLive&&<span style={{fontSize:8,fontWeight:800,color:"#fb7185",background:"rgba(251,113,133,.12)",padding:"1px 5px",borderRadius:4,border:"1px solid rgba(251,113,133,.25)",letterSpacing:.3,flexShrink:0}}>LIVE</span>}
 {bet._ot&&<span title="Map allée en prolongation" style={{fontSize:8,fontWeight:900,color:"#1a1205",background:"#f59e0b",padding:"1px 5px",borderRadius:4,letterSpacing:.3,flexShrink:0}}>OT</span>}
 {bet.isHeadshot&&<img src={HEADSHOT_LOGO_B64} alt="HS" style={{width:13,height:13,objectFit:"contain",flexShrink:0,filter:"brightness(0) invert(1)",opacity:.7,verticalAlign:"middle"}}/>}
 {descLine&&<><span style={{color:"#2e3d50",fontSize:10,lineHeight:1,flexShrink:0,margin:"0 1px"}}>-</span><span style={{fontSize:12,color:"#aab8ca",fontWeight:500,flexShrink:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{descLine}</span></>}
 </div>
 {/* L2 : Cote · BK · Mise · Ligue — plus visible */}
 <div className="br-l2" style={{display:"flex",alignItems:"center",gap:0,flexWrap:"nowrap",minWidth:0,overflow:"hidden",whiteSpace:"nowrap",lineHeight:1,height:16}}>
 <span className="br-m" style={{fontSize:12,fontWeight:700,color:"#b4c4d8",letterSpacing:"-.1px"}}>@{(+bet.odds||0).toFixed(2)}</span>
 {bet.tags?(bet.tags.length>0&&<><span className="br-m" style={{color:"#7d8ea4",margin:"0 4px",fontSize:15,fontWeight:900,lineHeight:1}}>·</span>{bet.tags.map(t=><span key={t.t} style={{fontSize:9.5,fontWeight:700,color:"#cbd5e1",background:"rgba(255,255,255,.06)",padding:"1px 6px",borderRadius:4,letterSpacing:.3,flexShrink:0,marginRight:3}}>{t.t}</span>)}</>):<>
 {(bkLogo||bet.bookmaker)&&<span className="br-m" style={{color:"#7d8ea4",margin:"0 4px",fontSize:15,fontWeight:900,lineHeight:1}}>·</span>}
 {bkLogo
 ? (<img src={bkLogo} alt={bet.bookmaker} style={{width:15,height:15,borderRadius:3,objectFit:"cover",flexShrink:0}}/>)
 : bet.bookmaker ? (<span style={{fontSize:12,fontWeight:700,color:"#b4c4d8"}}>{bet.bookmaker}</span>) : null
 }</>}
 {(bet.splits||[]).map((sp,i)=>{
 const spLogo=BK_LOGOS[sp.bookmaker]||bkPhotos[sp.bookmaker]||null;
 if(!spLogo)return(<span key={i} style={{fontSize:12,fontWeight:700,color:"#b4c4d8",marginLeft:3}}>{sp.bookmaker}</span>);
 return(<img key={i} src={spLogo} alt={sp.bookmaker} style={{width:13,height:13,borderRadius:3,objectFit:"cover",flexShrink:0,marginLeft:3}}/>);
 })}
 {bet.stake&&<span className="br-m"><span style={{color:"#7d8ea4",margin:"0 4px",fontSize:15,fontWeight:900,lineHeight:1}}>·</span><span style={{fontSize:12,fontWeight:700,color:"#b4c4d8"}}>{bet.stake}{US}</span></span>}
 {hasPP&&<><span style={{color:"#7d8ea4",margin:"0 4px",fontSize:15,fontWeight:900,lineHeight:1}}>·</span><img src={_B64_PP_LOGO_B64} alt="PP" style={{width:12,height:12,borderRadius:2,objectFit:"cover",flexShrink:0,verticalAlign:"middle"}}/><span style={{fontSize:12,fontWeight:700,color:bet.ppEdge>=0?"rgba(167,139,250,.85)":"#EF4444",marginLeft:3}}>{bet.ppEdge>0?"+":""}{bet.ppEdge}</span></>}
 {/* Tournament/League — affichage custom + select invisible */}
 {(()=>{
 const lolLeagues=["LCK","LPL","LEC","LCS","LCP","CBLOL"];
 const valLeagues=["Americas","EMEA","Pacific"];
 const currentVal=bet.tournament||bet.league||"";
 const tLogo=tourLogoSrc(currentVal);
 const displayLabel=currentVal?(function(){
 var lc=currentVal.toLowerCase();
 return(lc.includes("world cup")||lc.includes("ewc"))?"EWC":currentVal.split(" ")[0];
 })():null;
 const handleChange=function(e){
 e.stopPropagation();
 const val=e.target.value;
 const isLeague=lolLeagues.includes(val)||valLeagues.includes(val);
 if(isLeague){if(onSave)onSave(Object.assign({},bet,{league:val,tournament:"",updatedAt:Date.now()}));}
 else{if(onSave)onSave(Object.assign({},bet,{tournament:val,updatedAt:Date.now()}));}
 };
 return(
 <span style={{display:"inline-flex",alignItems:"center",gap:3,marginLeft:4,position:"relative",cursor:"pointer"}}
 onClick={e=>e.stopPropagation()}>
 {currentVal&&<span style={{color:"#7d8ea4",margin:"0 4px",fontSize:15,fontWeight:900,lineHeight:1}}>·</span>}
 {/* Affichage custom : logo + nom */}
 <span style={{display:"inline-flex",alignItems:"center",gap:3,pointerEvents:"none"}}>
 {currentVal
 ?<>{tLogo
 ?<img src={tLogo} alt={currentVal} style={{width:13,height:13,objectFit:"contain",verticalAlign:"middle",borderRadius:2}}/>
 :<span style={{fontSize:11}}><Ic n="trophy" s={11} c="#b4c4d8"/></span>}
 <span style={{fontSize:11,fontWeight:700,color:"#b4c4d8"}}>{displayLabel}</span>
 </>
 :<span style={{fontSize:11,color:"#3a4a5e",opacity:.6}}><Ic n="plus" s={11}/></span>}
 </span>
 {/* Select invisible par-dessus */}
 <select
 value={currentVal}
 onChange={handleChange}
 style={{
 position:"absolute",inset:0,opacity:0,cursor:"pointer",
 width:"100%",height:"100%",border:"none",background:"transparent",
 fontSize:12,
 }}>
 <option value="">— Aucun —</option>
 {(bet.game==="LoL")&&<optgroup label="Ligues">
 {["LCK","LPL","LEC","LCS","LCP","CBLOL"].map(l=><option key={l} value={l}>{l}</option>)}
 </optgroup>}
 {(bet.game==="Valorant")&&<optgroup label="Ligues">
 {["Americas","EMEA","Pacific"].map(l=><option key={l} value={l}>{l}</option>)}
 </optgroup>}
 {((savedTourneys&&savedTourneys[bet.game]&&savedTourneys[bet.game].length>0)
 ?(savedTourneys[bet.game]):(allTourneys||[]))
 .length>0&&<optgroup label="Tournois">
 {((savedTourneys&&savedTourneys[bet.game]&&savedTourneys[bet.game].length>0)
 ?(savedTourneys[bet.game]):(allTourneys||[]))
 .map(function(t){return <option key={t} value={t}>{t}</option>;})}
 </optgroup>}
 </select>
 </span>
 );
 })()}
 </div>
 </div>

 <div className="br-cols">
 {(()=>{const st=+bet.stake||0,od=+bet.odds||0,pf=+bet.profit||0;const ret=isPending?st*od:isWon?st+pf:bet.status==="void"?st:0;
  return [["Cote",od.toFixed(2),"#E5E7EB"],["Mise",st.toFixed(2)+CURS(),"#E5E7EB"],[isPending?"Gain pot.":"Retour",ret.toFixed(2)+CURS(),isPending?"#E5E7EB":isWon?"#22C55E":isLost?"#EF4444":"#E5E7EB"],["Bénéfice",isPending?"—":(pf>=0?"+":"")+pf.toFixed(2)+CURS(),isPending?"#6B7280":profitColor]].map(([l,v,c])=>(
  <div key={l}><div style={{fontSize:15,fontWeight:700,color:c,whiteSpace:"nowrap"}}>{v}</div><div style={{fontSize:11.5,color:"#9CA3AF",marginTop:2}}>{l}</div></div>));})()}
 </div>
 <span className="br-strip" style={{background:isWon?"rgba(34,197,94,.12)":isLost?"rgba(239,68,68,.12)":"rgba(255,255,255,.05)",color:isWon?"#22C55E":isLost?"#EF4444":"#9CA3AF"}}>{isWon?"Gagné":isLost?"Perdu":isPending?"En cours":"Void"}</span>
 {/* Droite : profit seul */}
 <div className="br-res" style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,minWidth:56}}>
 <div style={{fontWeight:800,fontSize:isPending?13.5:14,color:profitColor,fontFamily:"Inter,sans-serif",letterSpacing:"-.4px",lineHeight:1,fontVariantNumeric:"tabular-nums",opacity:isPending?.92:1,textShadow:isPending?"none":glowStyle||"none"}}>{profitTxt}</div>
 {isPending?<span style={{fontSize:9,fontWeight:800,letterSpacing:.6,color:"#60a5fa",lineHeight:1}}>EN COURS</span>:<svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{transition:"transform .2s",transform:open?"rotate(180deg)":"none",opacity:.25}}>
 <path d="M2 3.5L5 6.5L8 3.5" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
 </svg>}
 </div>
 </div>
 </div>

 {/* Actions déployées */}
 {open&&(
 <div onClick={e=>e.stopPropagation()} style={{borderTop:"1px solid rgba(255,255,255,.05)",background:"rgba(5,8,18,.45)",padding:"10px 14px 12px",display:"flex",flexDirection:"column",gap:10}}>

 {/* Date + Tournament */}
 <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
 {/* Date cliquable → édition */}
{(()=>{
 const cur=(bet.datetime&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(bet.datetime)))?String(bet.datetime).slice(0,16):"";
 const shown=draftDate||cur;
 const mn=["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"][parseInt(shown.slice(5,7))-1]||"";
 const label=shown?shown.slice(8,10)+" "+mn+" "+shown.slice(0,4)+" · "+shown.slice(11,16):"Date";
 const commit=()=>{
 if(draftDate&&draftDate!==cur&&onSave)onSave(Object.assign({},bet,{datetime:draftDate,updatedAt:Date.now()}));
 setDraftDate("");
 };
 const chip={display:"inline-flex",alignItems:"center",gap:6,padding:"6px 10px",borderRadius:9,border:"1px solid rgba(255,255,255,.08)",background:"rgba(255,255,255,.03)",cursor:"pointer",fontFamily:"Inter,sans-serif"};
 if(draftDate)return(
 <span onClick={e=>e.stopPropagation()} style={{display:"inline-flex",alignItems:"center",gap:6}}>
 <input ref={dateInputRef} type="datetime-local" autoFocus value={draftDate}
 onChange={e=>setDraftDate(e.target.value)}
 onKeyDown={e=>{if(e.key==="Enter")commit();if(e.key==="Escape")setDraftDate("");}}
 style={{background:"rgba(18,12,30,.98)",border:"1px solid rgba(167,139,250,.5)",borderRadius:8,padding:"4px 8px",color:"#e9d5ff",fontSize:13,fontFamily:"Inter,sans-serif",colorScheme:"dark",outline:"none"}}/>
 <button type="button" onClick={commit} style={{border:"none",borderRadius:8,padding:"5px 10px",background:"#7C3AED",color:"#fff",fontWeight:700,fontSize:12,cursor:"pointer"}}>OK</button>
 <button type="button" onClick={()=>setDraftDate("")} style={{border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"4px 9px",background:"transparent",color:"#94a3b8",fontSize:12,cursor:"pointer"}}>Annuler</button>
 </span>
 );
 return(
 <span role="button" tabIndex={0} onClick={e=>{e.stopPropagation();setDraftDate(cur||nowDT());}} style={chip}>
 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#7a8aa3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
 <span style={{fontSize:12,color:"#cbd5e1",fontWeight:600}}>{label}</span>
 </span>
 );
})()}
 {/* Tournament inline edit */}
 <div style={{display:"flex",alignItems:"center",gap:5,marginLeft:"auto"}}>
  <select
 value={bet.tournament||bet.league||""}
 onChange={function(e){
 const val=e.target.value;
 // Si c'est une ligue (LCK/LEC/etc), met à jour league et vide tournament
 const lolLeagues=["LCK","LPL","LEC","LCS","LCP","CBLOL"];
 const valLeagues=["Americas","EMEA","Pacific"];
 const isLeague=lolLeagues.includes(val)||valLeagues.includes(val);
 if(isLeague){if(onSave)onSave(Object.assign({},bet,{league:val,tournament:"",updatedAt:Date.now()}));}
 else{if(onSave)onSave(Object.assign({},bet,{tournament:val,updatedAt:Date.now()}));}
 }}
 style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.08)",borderRadius:9,padding:"6px 10px",color:"#cbd5e1",fontSize:12,fontWeight:600,fontFamily:"Inter,sans-serif",outline:"none",minWidth:90,maxWidth:180,cursor:"pointer"}}>
 <option value="">— Aucun —</option>
 {/* Ligues selon le jeu */}
 {(bet.game==="LoL")&&<optgroup label="Ligues">
 {["LCK","LPL","LEC","LCS","LCP","CBLOL"].map(l=><option key={l} value={l}>{l}</option>)}
 </optgroup>}
 {(bet.game==="Valorant")&&<optgroup label="Ligues">
 {["Americas","EMEA","Pacific"].map(l=><option key={l} value={l}>{l}</option>)}
 </optgroup>}
 {/* Tournois du suivi */}
 {((savedTourneys&&savedTourneys[bet.game]&&savedTourneys[bet.game].length>0)
 ?(savedTourneys[bet.game])
 :(allTourneys||[]))
 .length>0&&<optgroup label="Tournois">
 {((savedTourneys&&savedTourneys[bet.game]&&savedTourneys[bet.game].length>0)
 ?(savedTourneys[bet.game])
 :(allTourneys||[]))
 .map(function(t){return <option key={t} value={t}>{t}</option>;})}
 </optgroup>}
 </select>
 </div>
 </div>

 {/* Répartition BK */}
 {bet.splits&&bet.splits.length>0&&(
 <div style={{background:"rgba(8,14,28,.8)",borderRadius:10,padding:"8px 12px",border:"1px solid rgba(255,255,255,.05)"}}>
 <div style={{fontSize:11,color:"#9ca3af",fontWeight:700,marginBottom:6}}>Bookmakers</div>
 <div style={{display:"flex",flexDirection:"column",gap:3}}>
 <div style={{display:"flex",justifyContent:"space-between",fontSize:12.5,padding:"2px 0"}}>
 <span style={{color:"#cbd5e1",display:"flex",alignItems:"center",gap:6}}>{(BK_LOGOS[bet.bookmaker]||(bkPhotos&&bkPhotos[bet.bookmaker]))&&<img src={BK_LOGOS[bet.bookmaker]||bkPhotos[bet.bookmaker]} alt="" style={{width:16,height:16,borderRadius:4,objectFit:"cover"}}/>}{bet.bookmaker}</span>
 <span style={{color:"#c8d4e8",fontWeight:600}}>{(bet.stake-(bet.splits||[]).reduce((s,x)=>s+x.stake,0)).toFixed(0)}$ @{bet.odds}</span>
 </div>
 {(bet.splits||[]).map((sp,i)=>(
 <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12.5,padding:"2px 0"}}>
 <span style={{color:"#cbd5e1",display:"flex",alignItems:"center",gap:6}}>{(BK_LOGOS[sp.bookmaker]||(bkPhotos&&bkPhotos[sp.bookmaker]))&&<img src={BK_LOGOS[sp.bookmaker]||bkPhotos[sp.bookmaker]} alt="" style={{width:16,height:16,borderRadius:4,objectFit:"cover"}}/>}{sp.bookmaker}</span>
 <span style={{color:"#c8d4e8",fontWeight:600}}>{sp.stake}$ @{sp.odds}</span>
 </div>
 ))}
 <div style={{borderTop:"1px solid rgba(255,255,255,.05)",paddingTop:4,marginTop:2,display:"flex",justifyContent:"space-between",fontSize:11}}>
 <span style={{color:"#4a5a6e"}}>Total</span>
 <span style={{color:"#c8d4e8",fontWeight:700}}>{bet.stake}{CURS()}</span>
 </div>
 </div>
 </div>
 )}

 {/* Statut — contrôle segmenté */}
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:4,padding:4,borderRadius:13,background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.06)"}}>
  {[["won","Gagné","#22C55E"],["lost","Perdu","#EF4444"],["pending","En attente","#93c5fd"]].map(([k,l,c])=>{const on=bet.status===k;return(
   <button key={k} onClick={()=>{if(!on){onStatus(bet.id,k);setOpen(false);}}}
    style={{padding:"11px 0",borderRadius:10,border:"none",background:on?c+"26":"transparent",color:on?c:"#64748b",fontWeight:800,fontSize:13,cursor:on?"default":"pointer",fontFamily:"Inter,sans-serif",boxShadow:on?"inset 0 0 0 1px "+c+"55":"none"}}>{l}</button>);})}
 </div>

 {/* Actions — discrètes */}
 <div style={{display:"flex",gap:6}}>
  {[[<Ic n="edit" s={13}/>,"Modifier",()=>{onEdit(bet);setOpen(false);}],[<Ic n="plus" s={13}/>,bet.splits&&bet.splits.length?"Bookmakers ("+(bet.splits.length+1)+")":"Bookmaker",()=>{onSplit(bet);setOpen(false);}]].map(([ic,l,fn],ix)=>{const pink=ix===1&&bet.splits&&bet.splits.length>0;return(
   <button key={l} onClick={fn} style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:5,padding:"10px 0",borderRadius:10,border:"1px solid "+(pink?"rgba(236,72,153,.5)":"rgba(255,255,255,.07)"),background:pink?"rgba(236,72,153,.14)":"transparent",color:pink?"#F9A8D4":"#94a3b8",cursor:"pointer",fontFamily:"Inter,sans-serif",fontWeight:600,fontSize:12}}><span style={{fontSize:12}}>{ic}</span>{l}</button>);})}
  {!confirmDel
   ?(<button onClick={()=>setConfirmDel(true)} aria-label="Supprimer" style={{width:42,borderRadius:10,border:"1px solid rgba(239,68,68,.18)",background:"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="trash" s={14} c="#EF4444"/></button>)
   :(<button onClick={()=>{onDelete(bet.id);}} style={{flex:1,padding:"9px 0",borderRadius:10,border:"none",background:"#EF4444",color:"#fff",cursor:"pointer",fontFamily:"Inter,sans-serif",fontWeight:700,fontSize:12}}>Confirmer</button>)}
 </div>
 </div>
 )}
 </div>
 );
});

// BetRowSelectable 


// Main App 
// Nav Icons (outside App to avoid recreating on every render) 
export const NavIconHome=memo(function NavIconHome({active}){
 const c=active?"#A78BFA":"#6B7280";
 return(<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
 <path d="M3 12L12 3l9 9v8a1 1 0 01-1 1H4a1 1 0 01-1-1z" fill={active?"rgba(167,139,250,0.1)":"none"}/>
 <polyline points="9,21 9,12 15,12 15,21"/>
 </svg>);
});
export const NavIconParis=memo(function NavIconParis({active,count}){
 const c=active?"#A78BFA":"#6B7280";
 return(<div style={{position:"relative",display:"inline-flex"}}>
 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
 <rect x="4" y="2" width="16" height="20" rx="2" fill={active?"rgba(167,139,250,0.1)":"none"}/>
 <line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="12" y2="15"/>
 <circle cx="17" cy="17" r="3" fill={active?"#A78BFA":"#6B7280"} stroke="none" opacity={active?1:0.5}/>
 <polyline points="15.5,17 16.5,18 18.5,16" stroke="#0B1220" strokeWidth="1.5" fill="none"/>
 </svg>
 {count>0&&<span style={{position:"absolute",top:-4,right:-6,background:"#3B82F6",color:"#fff",borderRadius:8,fontSize:8,fontWeight:800,padding:"1px 4px",minWidth:14,textAlign:"center",lineHeight:"13px",border:"1.5px solid #0D1526"}}>{count}</span>}
 </div>);
});
export const NavIconAnalyse=memo(function NavIconAnalyse({active}){
 const c=active?"#A78BFA":"#6B7280";
 return(<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
 <circle cx="10" cy="10" r="6" fill={active?"rgba(167,139,250,0.1)":"none"}/>
 <line x1="14.5" y1="14.5" x2="20" y2="20"/>
 <line x1="8" y1="10" x2="12" y2="10"/><line x1="10" y1="8" x2="10" y2="12"/>
 </svg>);
});
