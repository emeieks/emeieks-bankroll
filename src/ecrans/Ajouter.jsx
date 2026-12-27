// Écran Ajouter un pari
import React from "react";
import { BK_LOGOS, _B64_PP_LOGO_B64 } from "../donnees/images.js";
import { MAP_TAGS, QUICK_STAKES, STATUS_CFG } from "../donnees/reglages.js";
import { CURS, GNORM, fmtM, nowDT, psAgg } from "../logique/calculs.js";
import { EMPTY_FORM, EMPTY_MAP_ROW } from "../donnees/supabase.js";
import { getAvatarSrc } from "../donnees/photos.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { ClubColor, FitName, LogoBg, accOn, anyTourLogo, buildLogoIdx, capName, clubColorOf, findLogo, teamLogoOf, tourLogoSrc } from "../composants/logos.jsx";
import { stakePct } from "../logique/simulation.js";
import { ROLE_OF } from "../joueurs/roles.jsx";
import { NumPad, PlayerAC } from "../composants/saisie.jsx";

export function ajoutPPEtCote(ctx){
 const {betsForDisplay,form,ppPrev,setForm,setPpHist}=ctx;
 return ((()=>{
 const game=form.autoInfo&&form.autoInfo.game;
 // PP type = type de ligne PP uniquement, sans lien avec mapTag du pari
 // Map 1+2 : stats cumulées 2 maps → ligne × 2 avec edge
 // Map 3 : stats map unitaire → ligne directe avec edge réduit
 function calcPPLine(baseVal, overUnder, ppType){
 if(!baseVal||!overUnder||!ppType)return null;
 if(ppType==="Map 1+2"){
 const edge = overUnder==="Over" ? 2.0 : 2.5;
 const raw = baseVal * 2 - edge;
 return Math.round(raw * 2) / 2;
 }
 if(ppType==="Map 3"){
 const edge = 1.5;
 const raw = baseVal - edge;
 return Math.round(raw * 2) / 2;
 }
 if(ppType==="Map 1+2+3"){
 // Série complète = base × 3 − edge
 const edge = overUnder==="Over" ? 3.0 : 4.0;
 const raw = baseVal * 3 - edge;
 return Math.round(raw * 2) / 2;
 }
 return null;
 }
 function genOpts(ppType){
 if(!game||!ppType)return[];
 const range=(start,end)=>{
 const r=[];
 for(let v=start;v<=end+0.001;v+=0.5) r.push(parseFloat(v.toFixed(1)));
 return r;
 };
 const isHS=form.isHeadshot;
 if(ppType==="Map 1+2"){
 if(isHS&&(game==="CS2"||game==="Valorant")) return range(4.5,30.5);
 if(game==="CS2"||game==="Valorant") return range(18.5,42.5);
 if(game==="Dota2") return range(1.5,30.5);
 if(game==="LoL") return range(0.5,15.5);
 }
 if(ppType==="Map 3"){
 if(isHS&&(game==="CS2"||game==="Valorant")) return range(2.5,15);
 if(game==="CS2"||game==="Valorant") return range(8.5,26.5);
 if(game==="Dota2") return range(2,13);
 if(game==="LoL") return range(0.5,10.5);
 }
 if(ppType==="Map 1+2+3"){
 if(isHS&&(game==="CS2"||game==="Valorant")) return range(6.5,40);
 if(game==="CS2"||game==="Valorant") return range(28.5,65.0);
 if(game==="Dota2") return range(4,37);
 if(game==="LoL") return range(1,24);
 }
 return[];
 }
 const opts=genOpts(form.ppMapType);
 const baseKills=form.description?parseFloat(form.description):null;
 const autoLine=(baseKills&&!isNaN(baseKills)&&form.overUnder&&form.ppMapType)
 ?calcPPLine(baseKills,form.overUnder,form.ppMapType):null;
 // Valeur courante PP (override manuel ou auto)
 const currentPP=form.ppDescription||(autoLine!==null?autoLine.toFixed(1)+(form.isHeadshot?" Headshots":" Kills"):"" );
 const currentPPVal=currentPP?parseFloat(currentPP):null;
 // Index de la valeur courante dans opts (pour le picker centré)
 const currentIdx=currentPPVal!==null?opts.findIndex(o=>Math.abs(o-currentPPVal)<0.01):-1;
 // Quick PP EV+ difference per game — used as edge in calcPPLine
 const quickPPDiff={CS2:1.5,Dota2:1.75,Valorant:1.75,LoL:1.0};
 const qDiff=quickPPDiff[game]||1.0;
 function quickPP(){
 if(!baseKills||!form.overUnder||!form.ppMapType)return;
 // Use calcPPLine with a base adjusted by the game edge
 // For Over: we want PP line where BK line - PP/2 = diff (Map 1+2) or BK - PP = diff (Map 3)
 // Simplest: just call calcPPLine with baseKills and override the edge
 const ppType=form.ppMapType;
 let ppV;
 if(ppType==="Map 1+2"){
 const edge=form.overUnder==="Over"?qDiff*2:qDiff*2;
 ppV=Math.round((baseKills*2-edge)*2)/2;
 } else if(ppType==="Map 3"){
 ppV=Math.round((baseKills-qDiff)*2)/2;
 } else if(ppType==="Map 1+2+3"){
 ppV=Math.round((baseKills*3-qDiff*3)*2)/2;
 } else {
 ppV=Math.round((baseKills-qDiff)*2)/2;
 }
 const suffix=form.isHeadshot?" Headshots":" Kills";
 setForm(f=>({...f,ppDescription:ppV.toFixed(1)+suffix}));
 }
 return(
 <div style={{background:"linear-gradient(180deg,rgba(14,8,28,.98),rgba(8,4,20,.99))",borderRadius:18,border:"1px solid rgba(139,92,246,.35)",padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(107,33,245,.15)"}}>
 {/* Header */}
 <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
 <img src={_B64_PP_LOGO_B64} alt="" style={{width:18,height:18,borderRadius:4,objectFit:"cover"}}/><span style={{fontSize:13,fontWeight:700,color:"#c4b5fd",letterSpacing:.2}}>PrizePicks</span>
 <button onClick={()=>setForm(f=>({...f,ppMapType:f.ppMapType==="HIDE"?"":"HIDE"}))}
 style={{marginLeft:4,height:26,padding:"0 10px",borderRadius:7,border:"1px solid rgba(255,255,255,.14)",background:form.ppMapType==="HIDE"?"rgba(239,68,68,.15)":"rgba(255,255,255,.05)",color:form.ppMapType==="HIDE"?"#FCA5A5":"#9ca3af",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 Ignorer
 </button>
 <button onClick={()=>form.player&&setPpHist(form.player)} disabled={!form.player}
 aria-label="Historique des cuts" title="Historique des cuts" style={{width:30,height:26,padding:0,borderRadius:7,border:"1px solid rgba(167,139,250,.35)",background:"rgba(167,139,250,.08)",lineHeight:0,display:"inline-flex",alignItems:"center",justifyContent:"center",color:"#c4b5fd",cursor:form.player?"pointer":"default",opacity:form.player?1:.4}}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M12 7v5l3 2"/></svg></button>
 {(()=>{
 const bk=parseFloat(form.description);
 const line=form.ppDescription?parseFloat(form.ppDescription):autoLine;
 if(!line||isNaN(bk)||!form.ppMapType)return null;
 const ppPerMapB=form.ppMapType==="Map 1+2"?line/2:form.ppMapType==="Map 1+2+3"?line/3:line;
 const edge=(form.overUnder==="Over"?ppPerMapB-bk:bk-ppPerMapB).toFixed(2);
 return(
 <span style={{marginLeft:"auto",fontSize:13.5,color:edge>0?"#c4b5fd":"#FCA5A5",fontWeight:900,background:"rgba(139,92,246,.15)",padding:"4px 10px",borderRadius:8,border:"1px solid rgba(139,92,246,.35)"}}>
 Edge {edge>0?"+":""}{edge}
 </span>
 );
 })()}
 </div>

 {/* PP type — Map 1+2 / Map 3 / Map 1+2+3 */}
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:9}}>
 {["Map 1+2","Map 3","Map 1+2+3"].map(mt=>{
 const isOn=form.ppMapType===mt;
 return(
 <button key={mt} onClick={()=>setForm(f=>({...f,ppMapType:mt,ppDescription:""}))}
 style={{height:52,borderRadius:13,border:"2px solid "+(isOn?"rgba(139,92,246,.8)":"rgba(139,92,246,.15)"),background:isOn?"rgba(139,92,246,0.15)":"rgba(139,92,246,0.03)",cursor:"pointer",fontFamily:"Inter,sans-serif",transition:"all .15s",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2,boxShadow:isOn?"0 0 20px rgba(139,92,246,.25)":"none"}}>
 <span style={{fontSize:15,fontWeight:800,color:isOn?"#c4b5fd":"#6b5a8a"}}>{mt}</span>
 <span style={{fontSize:9,color:isOn?"rgba(196,181,253,.5)":"#3d2e52",fontWeight:600,letterSpacing:0,textTransform:"none"}}>{mt==="Map 1+2"?"Combiné":mt==="Map 3"?"Unitaire":"Série"}</span>
 </button>
 );
 })}
 </div>

 {/* Cut suggéré d'après ton historique */}
 {(()=>{if(!baseKills||isNaN(baseKills)||!form.overUnder||!form.ppMapType||form.ppMapType==="HIDE")return null;
  const hsF=b=>!!b.isHeadshot||/headshot/i.test(b.description||"");
  const pool=betsForDisplay.filter(b=>b.game===game&&(b.status==="won"||b.status==="lost")&&b.overUnder===form.overUnder&&b.ppMapType===form.ppMapType&&hsF(b)===!!form.isHeadshot&&Math.abs(parseFloat(String(b.description||"").replace(",","."))-baseKills)<0.01&&!isNaN(parseFloat(b.ppLine)));
  const g={};pool.forEach(b=>{const k=parseFloat(b.ppLine).toFixed(1);(g[k]=g[k]||[]).push(b);});
  const rows=Object.entries(g).map(([k,l])=>({k,n:l.length,w:l.filter(b=>b.status==="won").length,pr:l.reduce((t,b)=>t+(b.profit||0),0)})).filter(r=>r.n>=3).sort((a,b)=>b.pr-a.pr);
  const best=rows[0];if(!best||best.pr<=0)return null;const on=currentPPVal!=null&&Math.abs(currentPPVal-parseFloat(best.k))<0.01;
  return <button onClick={()=>setForm(f=>({...f,ppDescription:best.k+(form.isHeadshot?" Headshots":" Kills")}))} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",marginBottom:9,borderRadius:12,border:"1px solid "+(on?"rgba(34,197,94,.6)":"rgba(34,197,94,.3)"),background:on?"rgba(34,197,94,.14)":"rgba(34,197,94,.06)",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
   <span style={{fontSize:12,fontWeight:700,color:"#9CA3AF"}}>Ton meilleur cut</span>
   <span style={{fontSize:17,fontWeight:900,color:"#fff"}}>{best.k}</span>
   <span style={{fontSize:12.5,color:"#CBD5E1",marginLeft:"auto"}}>{best.n} paris · {Math.round(best.w*100/best.n)}% · <b style={{color:"#22C55E"}}>{fmtM(best.pr)}</b></span>
   {on&&<span style={{color:"#22C55E",fontWeight:900}}>✓</span>}</button>;})()}
 {/* Ligne PP */}
 {form.ppMapType&&opts.length>0&&(
 <div>
 {/* Picker centré sur la valeur auto — ±2 valeurs visibles */}
 {(()=>{
 const refIdx=currentIdx>=0?currentIdx:Math.floor(opts.length/2);
 // Afficher 5 valeurs : -2 / -1 / [current] / +1 / +2
 const visible=[-2,-1,0,1,2].map(d=>{
 const idx=refIdx+d;
 if(idx<0||idx>=opts.length)return null;
 return{val:opts[idx],delta:d};
 });
 return(
 <div style={{display:"flex",alignItems:"center",gap:0,borderRadius:13,border:"1px solid rgba(139,92,246,.3)",background:"rgba(139,92,246,.06)",overflow:"hidden",height:56}}>
 <img src={_B64_PP_LOGO_B64}
 onError={e=>{e.target.style.display="none";}}
 alt="PP" style={{width:20,height:20,borderRadius:4,objectFit:"cover",flexShrink:0,margin:"0 10px"}}/>
 <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:0,overflow:"hidden"}}>
 {visible.map((item,i)=>{
 if(!item)return<div key={i} style={{flex:1}}/>;
 const isCurrent=item.delta===0;
 return(
 <button key={item.val} onClick={()=>setForm(f=>({...f,ppDescription:item.val.toFixed(1)+(form.isHeadshot?" Headshots":" Kills")}))}
 style={{flex:isCurrent?2:1,height:"100%",background:isCurrent?"rgba(139,92,246,.2)":"transparent",border:"none",borderLeft:i>0?"1px solid rgba(139,92,246,.1)":"none",cursor:"pointer",fontFamily:"Inter,sans-serif",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:0,transition:"all .1s"}}>
 <span style={{fontSize:isCurrent?17:12,fontWeight:isCurrent?800:500,color:isCurrent?"#c4b5fd":"rgba(139,92,246,.4)",lineHeight:1}}>
 {item.val.toFixed(1)}
 </span>
 {isCurrent&&<span style={{fontSize:8,color:"rgba(196,181,253,.4)",marginTop:2,fontWeight:600}}>Kills</span>}
 </button>
 );
 })}
 </div>
 {/* Override select invisible pour mobile */}
 <div style={{position:"relative",width:36,height:"100%",borderLeft:"1px solid rgba(139,92,246,.1)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
 <span style={{color:"rgba(139,92,246,.5)",fontSize:14,pointerEvents:"none"}}>⋯</span>
 <select value={form.ppDescription} onChange={e=>setForm(f=>({...f,ppDescription:e.target.value}))}
 style={{position:"absolute",inset:0,opacity:0,width:"100%",height:"100%",cursor:"pointer",fontSize:16}}>
 <option value="">{autoLine!==null?`Auto: ${autoLine.toFixed(1)}`:"Choisir..."}</option>
 {opts.map(o=><option key={o} value={o.toFixed(1)+" Kills"}>{o.toFixed(1)} Kills</option>)}
 </select>
 </div>
 </div>
 );
 })()}
 {ppPrev&&<div role="status" style={{marginTop:8,display:"flex",alignItems:"center",gap:8,padding:"7px 10px",borderRadius:9,background:"rgba(249,115,22,.12)",border:"1px solid rgba(249,115,22,.45)",color:"#FDBA74",fontSize:12,fontWeight:700}}><span style={{width:18,height:18,borderRadius:"50%",background:"#F97316",color:"#fff",display:"inline-flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:12}}>!</span>Ligne {ppPrev.now.toFixed(1)} · dernier match {ppPrev.line.toFixed(1)}{ppPrev.opp?" vs "+ppPrev.opp:""}</div>}
 {/* Reset auto */}
 {form.ppDescription&&autoLine!==null&&(
 <button onClick={()=>setForm(f=>({...f,ppDescription:""}))}
 style={{marginTop:5,width:"100%",background:"none",border:"none",color:"rgba(167,139,250,.35)",fontSize:10,cursor:"pointer",fontFamily:"Inter,sans-serif",fontWeight:600}}>
 ↺ Auto ({autoLine.toFixed(1)} Kills)
 </button>
 )}
 </div>
 )}
 {form.ppMapType&&opts.length===0&&(
 <div style={{height:40,display:"flex",alignItems:"center",justifyContent:"center",color:"#3d2e52",fontSize:12}}>
 {!game?"Joueur requis":"Jeu non supporté"}
 </div>
 )}
 </div>
 );
 })());
}

export function ajoutValidation(ctx){
 const {addBet,addSession,allBetsByPlayer,allPlayers,bkPhotos,editingBet,form,ppOpp,sessionMaps,sessionMode,setEditingBet,setForm,stickyBK,teamLogos}=ctx;
 return ((()=>{
 const missing=[];
 if(!form.bookmaker) missing.push("Bookmaker");
 if(!form.player) missing.push("Joueur");
 if(!form.overUnder) missing.push("Over/Under");
 if(!form.description) missing.push("Kills");
 if(!form.odds) missing.push("Cote");
 if(!form.stake) missing.push("Mise");
 if(!form.mapTag) missing.push("Map");
 const canAdd=sessionMode?(!form.player||!sessionMaps.some(m=>m.enabled&&m.odds)):missing.length===0;
 const isDisabled=sessionMode?(!form.player||!sessionMaps.some(m=>m.enabled&&m.odds)):missing.length>0;
 const gain=form.odds&&form.stake?(parseFloat(form.stake||0)*(parseFloat(form.odds||1)-1)).toFixed(2):null;
 const ticketReady=!sessionMode&&form.player&&form.description&&form.odds&&form.stake;
 return(
 <>
 {!sessionMode&&missing.length>0&&(
 <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:10,padding:"8px 12px",background:"rgba(245,158,11,0.04)",border:"1px solid rgba(245,158,11,0.12)",borderRadius:12,alignItems:"center"}}>
 <span style={{fontSize:10,color:"#6B7280",flexShrink:0}}>Manque :</span>
 {missing.map(f=>(
 <span key={f} style={{fontSize:10,fontWeight:700,color:"#F59E0B",background:"rgba(245,158,11,0.1)",border:"1px solid rgba(245,158,11,0.25)",borderRadius:6,padding:"2px 8px"}}>
 {f}
 </span>
 ))}
 </div>
 )}

 {/* Mini ticket récap */}
 {ticketReady&&(
 <div style={{marginTop:14,marginBottom:8,borderRadius:14,overflow:"hidden",border:"1px solid rgba(96,165,250,.2)",background:"linear-gradient(135deg,rgba(14,20,38,.98),rgba(8,14,26,.99))"}}>
 {/* Bande top bleue */}
 <div style={{height:2,background:"linear-gradient(90deg,#3b82f6,#7c3aed)"}}/>
 <div style={{padding:"11px 14px",display:"flex",alignItems:"center",gap:12}}>
 {/* Photo miniature + logo équipe */}
 {(()=>{
 const src=getAvatarSrc(form.autoInfo);
 return(
 <div style={{width:90,height:90,flexShrink:0,position:"relative",display:"flex",alignItems:"flex-end",justifyContent:"center",overflow:"hidden",borderRadius:10}}>
 {/* Logo équipe en filigrane */}
 {form.autoInfo&&(teamLogos[(form.autoInfo.team||"")+"__"+(form.autoInfo.game||"")]||form.autoInfo.team_logo_url||teamLogoOf(form.autoInfo.team,form.autoInfo.game))&&(
 <img src={teamLogos[(form.autoInfo.team||"")+"__"+(form.autoInfo.game||"")]||form.autoInfo.team_logo_url||teamLogoOf(form.autoInfo.team,form.autoInfo.game)} alt="" onError={e=>e.target.style.display="none"} style={{position:"absolute",top:"45%",left:"50%",transform:"translate(-50%,-50%)",width:"105%",height:"105%",objectFit:"contain",opacity:.4,zIndex:0,pointerEvents:"none"}}/>
 )}
 <div style={{position:"absolute",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",height:"80%",background:"radial-gradient(ellipse at 50% 100%,rgba(124,58,237,.3),transparent 70%)",zIndex:0,pointerEvents:"none"}}/>
 {src?(
 <img src={src} alt={(form.autoInfo&&form.autoInfo.name)||form.player} style={{position:"relative",zIndex:1,width:"100%",height:"100%",objectFit:"contain",objectPosition:"bottom center",filter:"drop-shadow(0 0 8px rgba(124,58,237,.35))"}}/>
 ):(
 <div style={{position:"relative",zIndex:1,width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,fontWeight:700,color:"#a78bfa",textTransform:"none"}}>
 {((form.autoInfo&&form.autoInfo.name)||form.player).charAt(0)}
 </div>
 )}
 {/* Badge logo équipe en bas à droite */}
 {(form.autoInfo&&form.autoInfo.team_logo_url)&&(
 <img src={form.autoInfo.team_logo_url} alt="" onError={e=>e.target.style.display="none"} style={{position:"absolute",bottom:2,right:2,width:18,height:18,objectFit:"contain",zIndex:3,filter:"drop-shadow(0 1px 3px rgba(0,0,0,.8))"}}/>
 )}
 </div>
 );
 })()}
 {/* Contenu */}
 <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:5}}>
 {/* Ligne 1 : nom joueur + ligne stats (une seule ligne) */}
 {(()=>{const nm=capName((form.autoInfo&&form.autoInfo.name)||form.player);const ln=form.overUnder&&form.description?form.overUnder+" "+form.description.replace(/^(Over|Under)\s/,""):(form.description||"");const fs=nm.length>14?15:17;return(
 <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:8}}>
 <div style={{display:"flex",flexDirection:"column",gap:2,minWidth:0,flex:1}}>
 <span style={{display:"flex",alignItems:"baseline",gap:7,minWidth:0}}><span style={{fontSize:fs,fontWeight:800,color:"#f0f4ff",letterSpacing:-.3,lineHeight:1.2,whiteSpace:"nowrap",flexShrink:0}}>{nm}</span>
 <span style={{fontSize:13,fontWeight:600,color:"#8fa6c8",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",minWidth:0}}>{ln}</span></span>
 {ppOpp&&(()=>{const u=findLogo(buildLogoIdx(teamLogos,allPlayers),ppOpp.name,form.autoInfo&&form.autoInfo.game);return <span style={{display:"flex",alignItems:"center",gap:6,fontSize:13,fontWeight:700,color:"#cbd5e1",marginTop:2,minWidth:0}}><span style={{color:"#6b7280",fontWeight:600}}>vs</span>{u?<img src={u} alt="" style={{width:18,height:18,objectFit:"contain",flexShrink:0}}/>:null}<span style={{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{ppOpp.name}{ppOpp.cut?<span style={{color:"#a78bfa",fontWeight:600}}> ({ppOpp.cut})</span>:null}</span></span>;})()}
 </div>
 {(()=>{
 const bk=parseFloat(form.description);
 const ppLine=form.ppDescription||(()=>{
 if(!bk||isNaN(bk)||!form.overUnder||!form.ppMapType)return null;
 const edge=form.overUnder==="Over"?2.0:2.5;
 if(form.ppMapType==="Map 1+2") return(Math.round((bk*2-edge)*2)/2).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
 if(form.ppMapType==="Map 3") return(Math.round((bk-1.5)*2)/2).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
 return null;
 })();
 if(!ppLine||isNaN(bk)||!form.ppMapType)return null;
 const pp=parseFloat(ppLine);
 const ppPerMapT=form.ppMapType==="Map 1+2"?pp/2:form.ppMapType==="Map 1+2+3"?pp/3:pp;
 const edge=(form.overUnder==="Over"?ppPerMapT-bk:bk-ppPerMapT).toFixed(2);
 return(
 <span style={{fontSize:11.5,fontWeight:700,color:"#c4b5fd",padding:"3px 8px",borderRadius:7,background:"rgba(124,58,237,.15)",whiteSpace:"nowrap",flexShrink:0}}>PP {edge>0?"+":""}{edge}</span>
 );
 })()}
 </div>);})()}
 {/* Ligne 3 : cote · mise · bookmaker · gain potentiel */}
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",paddingTop:8,marginTop:4,borderTop:"1px solid rgba(255,255,255,.04)"}}>
 <div style={{display:"flex",alignItems:"center",gap:10}}>
 <div style={{display:"flex",flexDirection:"column",gap:2}}>
 <span style={{fontSize:10,color:"#5a6a82",fontWeight:600,letterSpacing:.5}}>Cote</span>
 <span style={{fontSize:14,fontWeight:700,color:"#e4eaf6"}}>@{form.odds}</span>
 </div>
 <span style={{width:1,height:26,background:"rgba(255,255,255,.06)",flexShrink:0}}/>
 <div style={{display:"flex",flexDirection:"column",gap:2}}>
 <span style={{fontSize:10,color:"#5a6a82",fontWeight:600,letterSpacing:.5}}>Mise</span>
 <span style={{fontSize:14,fontWeight:700,color:"#e4eaf6"}}>{form.stake}{CURS()}</span>
 </div>
 {form.bookmaker&&(BK_LOGOS[form.bookmaker]||bkPhotos[form.bookmaker])&&<><span style={{width:1,height:26,background:"rgba(255,255,255,.06)",flexShrink:0}}/><img src={BK_LOGOS[form.bookmaker]||bkPhotos[form.bookmaker]} alt={form.bookmaker} style={{width:24,height:24,objectFit:"contain",borderRadius:6,alignSelf:"center"}}/></>}
 </div>
 {gain&&(
 <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:2}}>
 <span style={{fontSize:10,color:"#5a6a82",fontWeight:600,letterSpacing:.5}}>Gain potentiel</span>
 <span style={{fontSize:17,fontWeight:800,color:"#22C55E",textShadow:"0 0 12px rgba(34,197,94,.3)"}}>+{gain}{CURS()}</span>
 </div>
 )}
 </div>
 </div>
 </div>
 </div>
 )}

 {/* PP edge alert */}
 {(()=>{
 const ppEdge=form.ppEdge;
 if(ppEdge==null||ppEdge>=0||form.ppMapType==="HIDE")return null;
 return(
 <div style={{marginBottom:8,padding:"8px 12px",borderRadius:10,background:"rgba(239,68,68,.12)",border:"1px solid rgba(239,68,68,.3)",display:"flex",alignItems:"center",gap:8}}>
 <span><Ic n="warn" s={14} c="#EF4444"/></span>
 <span style={{fontSize:12,fontWeight:700,color:"#EF4444"}}>Edge PP négatif ({ppEdge>0?"+":""}{ppEdge.toFixed(2)}) — EV-</span>
 </div>
 );
 })()}

 {(function(){
 var ppEdge=form.ppEdge;
 if(ppEdge==null||ppEdge>=0||form.ppMapType==="HIDE")return null;
 return(<div style={{marginBottom:8,padding:"8px 12px",borderRadius:10,background:"rgba(239,68,68,.12)",border:"1px solid rgba(239,68,68,.3)",display:"flex",alignItems:"center",gap:8}}>
 <span><Ic n="warn" s={14} c="#EF4444"/></span>
 <span style={{fontSize:12,fontWeight:700,color:"#EF4444"}}>Edge PP négatif ({ppEdge>0?"+":""}{ppEdge.toFixed(2)}) — EV-</span>
 </div>);
 })()}
 {(function(){
 var odds=parseFloat(form.odds)||0;
 var k=(form.player||"").toLowerCase().trim();
 var playerBets=(allBetsByPlayer&&allBetsByPlayer[k])||[];
 if(playerBets.length>=5&&odds>1){
 var wr=playerBets.filter(function(b){return b.status==="won";}).length/playerBets.length;
 var ev=wr*odds-1;
 if(ev<0)return(<div style={{marginBottom:8,padding:"8px 12px",borderRadius:10,background:"rgba(239,68,68,.12)",border:"1px solid rgba(239,68,68,.3)",display:"flex",alignItems:"center",gap:8}}>
 <span><Ic n="warn" s={14} c="#EF4444"/></span><span style={{fontSize:12,fontWeight:700,color:"#EF4444"}}>EV négatif {(ev*100).toFixed(1)}% sur {k}</span>
 </div>);
 }
 return null;
 })()}
 <button onClick={sessionMode?addSession:addBet} disabled={isDisabled}
 style={{
 width:"100%",height:60,
 border:0,borderRadius:17,
 marginTop:4,marginBottom:8,
 color:"#fff",
 background:isDisabled?"rgba(255,255,255,0.04)":"linear-gradient(135deg,#7c3aed,#6d5dfc)",
 fontSize:16,fontWeight:700,
 cursor:isDisabled?"not-allowed":"pointer",
 fontFamily:"Inter,sans-serif",
 boxShadow:isDisabled?"none":"0 18px 45px rgba(124,58,237,.35)",
 }}>
 {isDisabled?"Ajouter le pari":sessionMode?"Enregistrer session ("+sessionMaps.filter(m=>m.enabled&&m.odds).length+" maps)":editingBet?" Sauvegarder":"⊕ Ajouter le pari"}
 </button>
 {editingBet&&(
 <button onClick={()=>{setEditingBet(null);setForm({...EMPTY_FORM,datetime:nowDT(),bookmaker:stickyBK?form.bookmaker:"",});}}
 style={{width:"100%",padding:"12px",background:"transparent",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,color:"#6B7280",fontWeight:600,fontSize:13,cursor:"pointer",fontFamily:"Inter,sans-serif",marginBottom:8}}>
 × Annuler modification
 </button>
 )}
 </>
 );
 })());
}

export function ajoutDuel(ctx){
 const {activeTourneys,addDuel,allPlayers,betFreq,bkPhotos,duelForm,findPlayer,setDuelForm,unitValue,visibleBKs}=ctx;
 return (<>
 {(()=>{
 const D=duelForm,setD=setDuelForm;
 const OR="#a78bfa";
 const card={background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid rgba(255,255,255,.07)",padding:"11px 12px 12px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.25)"};
 const lab={fontSize:13,color:"#ccd3e4",fontWeight:700,marginBottom:10};
 const nMap=D.ppMapType==="Map 1+2"?2:D.ppMapType==="Map 1+2+3"?3:1;
 const l1=parseFloat(String(D.ppLine_player1||"").replace(",",".")),l2=parseFloat(String(D.ppLine_player2||"").replace(",","."));
 // Écart PP PAR MAP (comme le bot) : Map 1+2 ÷ 2, Map 1+2+3 ÷ 3, Map 3 tel quel
 const ppMT=String(D.ppMapType||"").replace(/^map\s*/i,"").replace(/\s/g,"");const ppN=ppMT==="1+2"?2:ppMT==="1+2+3"?3:1;
 const ecartTot=(!isNaN(l1)&&!isNaN(l2)&&D.ppMapType)?(l1-l2):null;
 const ecart=ecartTot==null?null:Math.round(ecartTot/ppN*100)/100;
 const pCard=k=>{const nm=D[k];const pi=nm?findPlayer(nm):null;const on=D.winner===k;const src=pi?getAvatarSrc(pi):null;return(
  <div style={{flex:1,minWidth:0}}>
   <PlayerAC value={nm} onChange={(v,o)=>setD(f=>({...f,[k]:v,winner:f.winner===k?"":f.winner}))} allPlayers={allPlayers} activeTourneys={activeTourneys} betFreq={betFreq} onConfirm={()=>{}}/>
   {pi&&<button onClick={()=>setD(f=>({...f,winner:k}))} style={{width:"100%",marginTop:8,padding:"10px 6px",borderRadius:14,border:"2px solid "+(on?OR:"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.18)":"rgba(255,255,255,.02)",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
    <span style={{width:52,height:52,borderRadius:26,overflow:"hidden",background:"rgba(255,255,255,.05)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>{src?<img src={src} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:<span style={{fontSize:20,fontWeight:800,color:"#9ca3af",marginBottom:12}}>{capName(nm).charAt(0)}</span>}</span>
    <span style={{fontSize:15,fontWeight:800,color:on?OR:"#eef1f7",maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{capName(pi.name||nm)}</span>
    <span style={{fontSize:11,color:"#9ca3af"}}>{pi.team||"—"}</span>
    <span style={{fontSize:10.5,fontWeight:800,color:on?OR:"#6b7280"}}>{on?"✓ PLUS DE KILLS":"Toucher pour choisir"}</span>
   </button>}
  </div>);};
 return(<>
 <div style={card}>
  <div style={lab}>Bookmaker</div>
  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{visibleBKs.map(bk=>{const on=D.bookmaker===bk;const lg=BK_LOGOS[bk]||bkPhotos[bk];return(
   <button key={bk} onClick={()=>setD(f=>({...f,bookmaker:bk}))} title={bk} style={{width:52,height:52,borderRadius:14,border:"2px solid "+(on?OR:"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.18)":"rgba(255,255,255,.02)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",padding:0}}>
    {lg?<img src={lg} alt={bk} style={{width:34,height:34,objectFit:"contain",borderRadius:8}}/>:<span style={{fontSize:11,fontWeight:800,color:"#cbd5e1"}}>{bk.slice(0,3)}</span>}</button>);})}</div>
 </div>
 <div style={card}>
  <div style={{...lab,color:OR}}>Duel · qui fera le plus de kills ?</div>
  <div style={{display:"flex",gap:8,alignItems:"flex-start"}}>
   {pCard("player1")}
   <div style={{fontSize:14,fontWeight:900,color:OR,paddingTop:14,flexShrink:0}}>VS</div>
   {pCard("player2")}
  </div>
 </div>
 <div style={card}>
  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
   <div><div style={lab}>Cote</div><div style={{background:"#0D0F1E",borderRadius:12,border:"1px solid rgba(255,255,255,0.06)",overflow:"hidden"}}><NumPad value={D.odds} onChange={v=>setD(f=>({...f,odds:v}))} placeholder="1.80" step="0.01"/></div></div>
   <div><div style={lab}>Mise ($)</div><div style={{background:"#0D0F1E",borderRadius:12,border:"1px solid rgba(255,255,255,0.06)",overflow:"hidden"}}><NumPad value={D.stake} onChange={v=>setD(f=>({...f,stake:v}))} placeholder="50" step="1"/></div></div>
  </div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:5,marginTop:8}}>{QUICK_STAKES.map(q=>{const on=D.stake===String(q);return(
   <button key={q} onClick={()=>setD(f=>({...f,stake:String(q)}))} style={{height:32,borderRadius:9,border:"1px solid "+(on?OR:"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.18)":"transparent",color:on?OR:"#9ca3af",fontSize:12,fontWeight:700,cursor:"pointer",padding:0}}>{q}{CURS()}</button>);})}</div>
  {(()=>{const pw=D.winner?findPlayer(D[D.winner]):null;const g=(pw&&pw.game)||"CS2";const e=ecart==null?null:(D.winner==="player2"?-ecart:ecart);if(e==null||!D.odds||!D.winner)return null;const pc0=stakePct(g,e,D.odds,false,null,"",true);const pc=pc0?Math.round(Math.max(.5,e)*100)/100:0;const amt=Math.round(unitValue*(pc||0)*2)/2;
   return <button onClick={()=>pc&&setD(f=>({...f,stake:String(amt)}))} style={{width:"100%",marginTop:8,padding:"8px 10px",borderRadius:10,border:"1px solid "+(pc?"rgba(167,139,250,.35)":"rgba(239,68,68,.35)"),background:pc?"rgba(124,58,237,.1)":"rgba(239,68,68,.08)",color:pc?"#c4b5fd":"#FCA5A5",fontWeight:700,fontSize:12.5,cursor:pc?"pointer":"default",fontFamily:"Inter,sans-serif",textAlign:"left"}}>{pc?"Mise conseillée "+String(pc).replace(".",",")+" % = "+amt+"$ · Appliquer":"Edge ou cote insuffisant → passe"}</button>;})()}
  {D.odds&&D.stake&&<div style={{display:"flex",justifyContent:"space-between",marginTop:10,fontSize:13,color:"#9ca3af"}}>Gain potentiel<b style={{color:"#22C55E"}}>+{(parseFloat(D.stake)*(parseFloat(D.odds)-1)||0).toFixed(2)}{CURS()}</b></div>}
 </div>
 <div style={card}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
   <span style={{...lab,marginBottom:0}}>Map</span>
   <button onClick={()=>setD(f=>({...f,isLive:!f.isLive}))} style={{height:26,padding:"0 10px",borderRadius:8,border:"1.5px solid "+(D.isLive?"#EF4444":"rgba(255,255,255,.1)"),background:D.isLive?"#EF4444":"transparent",color:D.isLive?"#fff":"#9ca3af",fontSize:11,fontWeight:800,cursor:"pointer"}}>LIVE</button>
  </div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:5}}>{["Map 1","Map 2","Map 3","Map 4","Map 5"].map(m=>{const on=D.mapTag===m;return(
   <button key={m} onClick={()=>setD(f=>({...f,mapTag:m}))} style={{height:34,borderRadius:10,border:"1.5px solid "+(on?OR:"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.18)":"transparent",color:on?OR:"#9ca3af",fontSize:12,fontWeight:700,cursor:"pointer",padding:0,whiteSpace:"nowrap"}}>{m}</button>);})}</div>
 </div>
 <div style={{...card,border:"1px solid rgba(139,92,246,.25)",background:"linear-gradient(160deg,rgba(124,58,237,.10),#131525 60%)"}}>
  <div style={{...lab,color:"#c4b5fd",display:"flex",alignItems:"center",gap:6}}><img src={_B64_PP_LOGO_B64} alt="PrizePicks" style={{width:16,height:16,borderRadius:4}}/>Lignes kills</div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:5,marginBottom:10}}>{["Map 1+2","Map 3","Map 1+2+3"].map(mt=>{const on=D.ppMapType===mt;return(
   <button key={mt} onClick={()=>setD(f=>({...f,ppMapType:on?"":mt}))} style={{height:34,borderRadius:10,border:"1.5px solid "+(on?"#8b5cf6":"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.18)":"transparent",color:on?"#c4b5fd":"#9ca3af",fontSize:12,fontWeight:800,cursor:"pointer"}}>{mt}</button>);})}</div>
  {D.ppMapType&&<>
   <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>{["player1","player2"].map(k=>(
    <div key={k}><div style={{fontSize:11.5,color:"#9ca3af",marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{capName(D[k])||(k==="player1"?"Joueur 1":"Joueur 2")}</div>
     <input inputMode="decimal" value={D["ppLine_"+k]||""} onChange={e=>{const v=e.target.value;setD(f=>({...f,["ppLine_"+k]:v}));}} placeholder="ex. 8.5" style={{width:"100%",height:44,borderRadius:12,border:"1px solid rgba(139,92,246,.35)",background:"rgba(18,12,30,.98)",color:"#e9e3ff",fontSize:17,fontWeight:700,padding:"0 12px",outline:"none",boxSizing:"border-box"}}/></div>))}</div>
   {ecart!==null&&<div style={{marginTop:10,padding:"10px 12px",borderRadius:12,background:"rgba(0,0,0,.25)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
    <span style={{fontSize:12.5,color:"#cbd5e1"}}>Écart PP par map<br/><span style={{color:"#9ca3af"}}>{ecart===0?"Égalité":"En faveur de "+capName(ecart>0?D.player1:D.player2)}{ppN>1?" · "+Math.abs(ecartTot).toFixed(1).replace(".",",")+" sur "+ppN+" maps":""}</span></span>
    <b style={{fontSize:20,color:D.winner?(((D.winner==="player1"?1:-1)*ecart)>=0?"#22C55E":"#EF4444"):"#c4b5fd"}}>{Math.abs(ecart).toFixed(2).replace(".",",")}</b>
   </div>}
  </>}
 </div>
 </>);
 })()}

 {/* CTA Duel */}
 {(()=>{
 const disabled=!duelForm.player1||!duelForm.player2||!duelForm.odds||!duelForm.stake||!duelForm.bookmaker||!duelForm.winner;
 const missing=[];
 if(!duelForm.bookmaker)missing.push("Bookmaker");
 if(!duelForm.player1)missing.push("Joueur 1");
 if(!duelForm.player2)missing.push("Joueur 2");
 if(!duelForm.winner)missing.push("Gagnant");
 if(!duelForm.odds)missing.push("Cote");
 if(!duelForm.stake)missing.push("Mise");
 return(
 <>
 <button onClick={addDuel} disabled={disabled}
 style={{width:"100%",padding:"17px",background:disabled?"rgba(255,255,255,0.05)":"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:16,color:disabled?"rgba(255,255,255,0.18)":"#fff",fontSize:16,fontWeight:700,cursor:disabled?"not-allowed":"pointer",fontFamily:"'Inter',sans-serif",letterSpacing:.3,boxShadow:disabled?"none":"0 8px 28px rgba(245,158,11,0.35)",transition:"all .25s",marginBottom:4}}>
 Enregistrer le duel
 </button>
 {missing.length>0&&(
 <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:8,justifyContent:"center"}}>
 {missing.map(f=>(
 <span key={f} style={{fontSize:10,fontWeight:700,color:"#c4b5fd",background:"rgba(124,58,237,0.1)",border:"1px solid rgba(167,139,250,0.25)",borderRadius:5,padding:"2px 7px"}}> {f}</span>
 ))}
 </div>
 )}
 </>
 );
 })()}
 </>);
}

export function ajoutPari(ctx){
 const {AC,activeTourneys,addBet,addBorder,addSession,allBetsByPlayer,allPlayers,betFreq,betsForDisplay,bkBal,bkCap,bkPhotos,bkTier,duelMode,editingBet,findPlayer,form,lockedStatus,playerACRef,ppOpp,ppPrev,quickUnits,sessionMaps,sessionMode,setAddEditOpen,setEditingBet,setForm,setLockedStatus,setPpHist,setSessionMaps,stickyBK,teamLogos,unitValue}=ctx;
 return (<>
 {/* 2. JOUEUR */}
 <div style={{background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid "+addBorder,padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.2)"}}>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:10}}>
 <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:"#ccd3e4",letterSpacing:.2}}>
 
 Joueur
 </div>
 {form.autoInfo&&<div style={{display:"flex",alignItems:"center",gap:6}}>
 <button onClick={()=>{setForm(f=>({...f,player:"",autoInfo:null}));setTimeout(()=>playerACRef.current&&playerACRef.current.focus(),50);}}
 title="Changer de joueur" aria-label="Changer de joueur" style={{width:28,height:28,borderRadius:8,border:"1px solid rgba(255,255,255,.1)",background:"rgba(255,255,255,.06)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",padding:0}}>
 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>
 </button>
 <button onClick={()=>setAddEditOpen(true)} title="Modifier le joueur" aria-label="Modifier le joueur"
 style={{width:28,height:28,borderRadius:8,border:"1px solid rgba(255,255,255,.1)",background:"rgba(255,255,255,.06)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",padding:0}}>
 <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
 </button>
 </div>}
 </div>
 {!form.autoInfo&&(
 <div style={{background:"rgba(8,14,28,0.9)",borderRadius:12,border:"1px solid rgba(255,255,255,0.06)",padding:"2px 10px"}}>
 <PlayerAC ref={playerACRef} value={form.player} onChange={(v,o)=>{
 const ql=String(v||"").toLowerCase().trim();
 const nMatch=ql?Object.keys(allPlayers).filter(k=>!k.includes(":")&&k.toLowerCase().includes(ql)&&String((allPlayers[k]||{}).team||"").trim()).length:0;
 const pi0=(o&&o.confirmed)||nMatch===1?findPlayer(v):null;const pi=pi0&&String(pi0.team||"").trim()?pi0:null;
 setForm(f=>({
 ...f,
 player:String(v||"").includes("|")&&pi&&pi.name?pi.name:v,
 autoInfo:pi,
 }));
 }} allPlayers={allPlayers} activeTourneys={activeTourneys} betFreq={betFreq} onConfirm={()=>{setTimeout(()=>{const el=document.getElementById("kills-select");if(el){el.focus();el.click();}else{const odds=document.getElementById("odds-input-field");if(odds)odds.focus();}},80);}}/>
 </div>
 )}
 {form.autoInfo&&(()=>{const AI=form.autoInfo;const tl=teamLogos[(AI.team||"")+"__"+(AI.game||"")]||AI.team_logo_url||teamLogoOf(AI.team,AI.game);const G=GNORM(AI.game);
  const ro=String(AI.role||"").trim();const POSL={TOP:"TOPLANE",JGL:"JUNGLE",MID:"MIDLANE",ADC:"BOTLANE",SUP:"SUPPORT"};
  const lab=G==="LoL"&&ROLE_OF(ro)?POSL[ROLE_OF(ro)]:ro?ro.toUpperCase():String(AI.game||"").toUpperCase();const src=getAvatarSrc(AI);
  const card=cc=>{const _h=String(cc).replace("#","").slice(0,6);const light=(0.299*parseInt(_h.slice(0,2),16)+0.587*parseInt(_h.slice(2,4),16)+0.114*parseInt(_h.slice(4,6),16))>150;const ink=light?"#111":"#fff";return(
 <div key={AI.name||form.player} style={{animation:"pcardIn .18s ease-out",position:"relative",isolation:"isolate",borderRadius:14,overflow:"hidden",display:"flex",alignItems:"stretch",height:124,background:"#0b1020",border:"1px solid rgba(255,255,255,.08)",boxShadow:"0 10px 26px rgba(0,0,0,.45), 0 0 0 1px "+cc+"22 inset"}}>
  {/* bande verticale : poste */}
  <div style={{width:26,flexShrink:0,background:"linear-gradient(180deg,#f4f5f7,#cfd3da)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:3}}>
   <span style={{writingMode:"vertical-rl",transform:"rotate(180deg)",font:"800 11px 'Barlow Condensed',Inter,sans-serif",letterSpacing:1.6,color:"#1f2430",whiteSpace:"nowrap"}}>{lab}</span>
  </div>
  {/* bannière couleur du club */}
  <div style={{position:"absolute",left:26,right:0,top:0,bottom:0,background:"linear-gradient(90deg,"+cc+"d9 0%,"+cc+" 40%,"+cc+"c8 100%)",zIndex:0}}/>
  <div style={{position:"absolute",left:26,right:0,top:0,bottom:0,boxShadow:"inset 0 0 0 2px rgba(255,255,255,.18), inset 0 0 22px rgba(0,0,0,.25)",zIndex:0}}/>
  <div style={{position:"absolute",left:26,right:0,top:0,bottom:0,background:"linear-gradient(180deg,rgba(255,255,255,.14),transparent 38%,rgba(0,0,0,.28))",zIndex:0}}/>
  {tl&&<LogoBg src={tl} bg={cc}/>}
  {/* photo */}
  <div style={{width:"30%",flexShrink:0,position:"relative",zIndex:2,display:"flex",alignItems:"flex-end",justifyContent:"flex-start"}}>
   {src?<img src={src} alt={AI.name||form.player} style={{width:"100%",height:124,objectFit:"contain",objectPosition:"bottom left",display:"block",filter:"drop-shadow(0 6px 12px rgba(0,0,0,.6))"}}/>
    :<div style={{width:60,height:60,borderRadius:"50%",marginBottom:26,background:"rgba(255,255,255,.08)",display:"flex",alignItems:"center",justifyContent:"center"}}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.8 4.2-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg></div>}
  </div>
  {/* nom + infos */}
  <div style={{zIndex:2,position:"absolute",left:"46%",right:10,top:0,bottom:0,display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",textAlign:"center",gap:2}}>
   <FitName text={capName(AI.name||form.player)} max={46} min={16} suffix={(()=>{const g=GNORM(AI.game);if(g!=="LoL"&&g!=="Valorant")return null;const lg=AI.league;const src=lg&&tourLogoSrc(lg);if(!src)return null;return <img src={String(src).replace("__FAILED__","")} alt={lg} onError={e=>e.target.style.display="none"} style={{height:"0.68em",width:"auto",maxWidth:"0.95em",objectFit:"contain",objectPosition:"left center",flexShrink:0,display:"block",marginLeft:"0.08em",transform:"translateY(0.05em)",filter:"drop-shadow(0 1px 2px rgba(0,0,0,.4))"}}/>;})()}/>
   
 {(()=>{const k=(form.autoInfo.name||form.player||"").toLowerCase().trim();const a=psAgg(betsForDisplay.filter(b=>(b.player||"").toLowerCase().trim()===k));
  if(!a.n)return <div style={{font:"600 14px/20px Inter,sans-serif",color:"rgba(255,255,255,.85)"}}>Aucun pari terminé</div>;
  const c=a.profit>0?"#3DFF8A":a.profit<0?"#FF5C5C":"#fff";
  return <div style={{display:"flex",alignItems:"center",gap:6,font:"800 14px/20px Inter,sans-serif",color:"#fff",whiteSpace:"nowrap"}}>
   <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",height:26,minWidth:74,padding:"0 10px",boxSizing:"border-box",borderRadius:7,background:"rgba(0,0,0,.42)"}}>{a.won}-{a.lost}</span><span style={{...{display:"inline-flex",alignItems:"center",justifyContent:"center",height:26,minWidth:74,padding:"0 10px",boxSizing:"border-box",borderRadius:7,background:"rgba(0,0,0,.42)"},color:c}}>{fmtM(a.profit)}</span>
  </div>;})()}
 {(()=>{const t=activeTourneys[form.autoInfo.game];const isExpired=t&&t.end&&new Date(t.end)<new Date();if(!t||isExpired)return null;const tl=anyTourLogo(t.name,form.autoInfo.game);return <span style={{marginTop:4,display:"inline-flex",alignItems:"center",gap:5,maxWidth:"100%",padding:"2px 8px 2px 4px",borderRadius:6,background:"rgba(0,0,0,.32)",color:"#fff",font:"600 10.5px/16px Inter,sans-serif",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{tl&&<img src={tl} alt="" onError={e=>e.target.style.display='none'} style={{width:14,height:14,objectFit:"contain",flexShrink:0}}/>}<span style={{overflow:"hidden",textOverflow:"ellipsis"}}>{t.name}</span></span>})()}
  </div>
  
 </div>);};
  const fix=clubColorOf(AI.team);if(fix)return card(fix);
  return tl?<ClubColor logo={tl} game={AI.game}>{cc=>card(cc||"#7C3AED")}</ClubColor>:card("#7C3AED");})()}
 {form.player&&!form.autoInfo&&<div style={{marginTop:7,fontSize:11,color:"#F59E0B",fontWeight:600}}>Joueur non reconnu</div>}
 </div>



 {/* 3. SÉLECTION */}
 <div style={{background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid "+addBorder,padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.2)"}}>
 <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:"#ccd3e4",letterSpacing:.2,marginBottom:9}}>
 
 Sélection
 </div>
 {form.autoInfo&&(()=>{
 const game=form.autoInfo.game;
 let opts=[];
 if(game==="CS2"){const kills=Array.from({length:18},(_,i)=>(i+7.5).toFixed(1)+" Kills");const hs=Array.from({length:16},(_,i)=>(i+2.5).toFixed(1)+" Headshots");opts=[...kills,...hs];}
 else if(game==="LoL") opts=Array.from({length:20},(_,i)=>(i+0.5).toFixed(1)+" Kills");
 else if(game==="Dota2") opts=Array.from({length:18},(_,i)=>(i+1.5).toFixed(1)+" Kills");
 else if(game==="Valorant") opts=Array.from({length:18},(_,i)=>(i+7.5).toFixed(1)+" Kills");
 if(form.description&&!opts.includes(form.description)){opts=[form.description,...opts];}
 if(opts.length===0)return null;
 return(
 <div style={{display:"flex",alignItems:"center",gap:8,borderRadius:13,border:"1px solid rgba(255,255,255,.06)",background:"rgba(8,14,28,.9)",overflow:"hidden",height:50}}>
 <div style={{height:"100%",width:46,borderRight:"1px solid rgba(255,255,255,.05)",background:"rgba(255,255,255,.03)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
 <GameLogo game={form.autoInfo.game} size={22}/>
 </div>
 <select id="kills-select" value={form.description} onChange={e=>{const val=e.target.value;const isHS=val.includes("Headshot");setForm(f=>({...f,description:val,isHeadshot:isHS}));if(e.target.value){setTimeout(()=>{const el=document.getElementById("odds-input-field");if(el)el.focus();},80);}}}
 style={{flex:1,height:"100%",background:"transparent",border:"none",padding:"0 12px 0 4px",color:form.description?"#fff":"#5a6880",fontSize:14,fontFamily:"Inter,sans-serif",fontWeight:500,outline:"none",appearance:"none",WebkitAppearance:"none",cursor:"pointer"}}>
 <option value="" style={{color:"#6B7280",background:"#0d1428"}}>Choisir une ligne...</option>
 {opts.map(o=><option key={o} value={o} style={{color:"#E5E7EB",background:"#0d1428"}}>{o}</option>)}
 </select>
 <span style={{color:"#4b5568",paddingRight:12,fontSize:13,flexShrink:0}}>⌄</span>
 </div>
 );
 })()}
 {!form.autoInfo&&(
 <div style={{height:50,background:"rgba(8,14,28,.6)",borderRadius:13,border:"1px solid rgba(255,255,255,0.04)",display:"flex",alignItems:"center",justifyContent:"center",color:"#4e5a6e",fontSize:13,fontWeight:500}}>
 Sélectionnez d'abord un joueur
 </div>
 )}
 </div>

 {/* 4. TYPE DE PARI */}
 {!sessionMode&&(
 <div style={{background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid "+addBorder,padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.2)"}}>
 <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:"#ccd3e4",letterSpacing:.2,marginBottom:9}}>
 
 Type de pari
 </div>
 <div style={{display:"grid",gridAutoFlow:"column",gridAutoColumns:"1fr",gap:8}}>
 {<> <button onClick={()=>setForm(f=>({...f,overUnder:"Over"}))}
 style={{height:54,borderRadius:13,border:"1.5px solid "+(form.overUnder==="Over"?AC:"rgba(255,255,255,.08)"),background:form.overUnder==="Over"?AC+"26":"rgba(255,255,255,.02)",color:form.overUnder==="Over"?"#fff":"#6b7489",fontWeight:800,fontSize:15,cursor:"pointer",fontFamily:"Inter,sans-serif",letterSpacing:.5,boxShadow:form.overUnder==="Over"?"0 0 22px "+AC+"33":"none",transition:"all .15s"}}>
 OVER
 </button></>}
 <button onClick={()=>setForm(f=>({...f,overUnder:"Under"}))}
 style={{height:54,borderRadius:13,border:"1.5px solid "+(form.overUnder==="Under"?AC:"rgba(255,255,255,.08)"),background:form.overUnder==="Under"?AC+"26":"rgba(255,255,255,.02)",color:form.overUnder==="Under"?"#fff":"#6b7489",fontWeight:800,fontSize:15,cursor:"pointer",fontFamily:"Inter,sans-serif",letterSpacing:.5,boxShadow:form.overUnder==="Under"?"0 0 22px "+AC+"33":"none",transition:"all .15s"}}>
 UNDER
 </button>
 </div>
 </div>
 )}
 {/* 5. COTE & MISE */}
 {!sessionMode&&(
 <div style={{background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid "+addBorder,padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.2)"}}>
 <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:"#ccd3e4",letterSpacing:.2,marginBottom:9}}>
 
 Cote & Mise
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:9}}>
 <div>
 <div style={{fontSize:9,color:"#4a5468",fontWeight:700,marginBottom:4,letterSpacing:0,textTransform:"none"}}>Cote</div>
 <div style={{height:48,borderRadius:12,border:"1px solid rgba(255,255,255,.09)",background:"rgba(8,14,28,.95)",display:"flex",alignItems:"center",padding:"0 10px",overflow:"hidden",gap:3}}>
 <span style={{color:"#4a5468",fontSize:13,fontWeight:500,flexShrink:0}}>@</span>
 <NumPad id="odds-input-field" value={form.odds} onChange={v=>setForm(f=>({...f,odds:v}))} placeholder="1.85" step="0.01"/>
 </div>
 </div>
 <div>
 <div style={{fontSize:9,color:"#4a5468",fontWeight:700,marginBottom:4,letterSpacing:0,textTransform:"none"}}>Mise</div>
 <div style={{height:48,borderRadius:12,border:"1px solid rgba(255,255,255,.09)",background:"rgba(8,14,28,.95)",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 10px",overflow:"hidden"}}>
 <NumPad value={form.stake} onChange={v=>setForm(f=>({...f,stake:v}))} placeholder="75" step="1"/>
 <span style={{color:"#4a5468",fontSize:13,fontWeight:500,flexShrink:0,marginLeft:3}}>$</span>
 </div>
 </div>
 </div>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
 <span style={{fontSize:9,color:"#4a5468",fontWeight:700,letterSpacing:0,textTransform:"none"}}>Mise rapide</span>
 <span style={{fontSize:10,color:AC,fontWeight:600}}>1u = {unitValue.toFixed(0)}$ · Palier {bkTier.toFixed(0)}{CURS()}</span>
 </div>
 {form.bookmaker&&bkBal[form.bookmaker]&&bkBal[form.bookmaker].bal>bkCap&&<div style={{fontSize:12,color:"#FDBA74",fontWeight:700,margin:"-2px 0 8px"}}>⚠ {form.bookmaker} : solde estimé {Math.round(bkBal[form.bookmaker].bal)} $ — au-dessus de {bkCap} $, pense à retirer.</div>}
 <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6,marginBottom:form.odds&&form.stake?9:0}}>
 {quickUnits.map(u=>{
 const s=unitValue*u;
 const sStr=String(Math.round(s*100)/100);
 const isActive=Math.abs((parseFloat(form.stake)||0)-Math.round(s*100)/100)<0.005;
 return(
 <button key={u} onClick={()=>setForm(f=>({...f,stake:sStr}))}
 style={{height:52,borderRadius:12,border:"1px solid "+(isActive?AC:"rgba(255,255,255,.09)"),background:isActive?AC+"26":"rgba(255,255,255,.03)",color:isActive?"#fff":"#8892a4",cursor:"pointer",fontFamily:"Inter,sans-serif",boxShadow:isActive?"0 0 16px "+AC+"33":"none",transition:"all .15s",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2}}>
 <span style={{fontSize:13,fontWeight:isActive?800:600,letterSpacing:"-.3px"}}>{u}u</span>
 <span style={{fontSize:11,fontWeight:500,color:isActive?"#fff":"#5a6478",opacity:isActive?.8:1}}>{sStr}{CURS()}</span>
 </button>
 );
 })}
 </div>
 {form.odds&&form.stake&&(
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",paddingTop:9,borderTop:"1px solid rgba(255,255,255,0.04)"}}>
 <span style={{fontSize:11,color:"#5a6478",fontWeight:500}}>Gain potentiel</span>
 <span style={{fontSize:16,fontWeight:700,color:"#22C55E"}}>+{(parseFloat(form.stake||0)*(parseFloat(form.odds||1)-1)).toFixed(2)}{CURS()}</span>
 </div>
 )}
 </div>
 )}

 {/* SESSION MAPS */}
 {sessionMode&&(
 <div style={{background:"#131525",borderRadius:12,border:"1px solid rgba(124,58,237,0.12)",padding:"8px 12px",marginBottom:6}}>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
 <span style={{fontSize:12,color:"#9CA3AF",fontWeight:500}}>Maps · Mise défaut</span>
 <div style={{display:"flex",gap:5}}>
 {QUICK_STAKES.map(s=>(
 <button key={s} onClick={()=>setForm(f=>({...f,stake:String(s)}))}
 style={{padding:"3px 8px",borderRadius:8,border:"1px solid "+(parseFloat(form.stake)===s?"#7C3AED":"rgba(255,255,255,0.08)"),background:parseFloat(form.stake)===s?"rgba(124,58,237,0.12)":"transparent",color:parseFloat(form.stake)===s?"#A78BFA":"#6B7280",fontSize:10,cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600}}>
 {s}$
 </button>
 ))}
 </div>
 </div>
 {sessionMaps.map((m,i)=>(
 <div key={i} style={{padding:"10px 12px",borderRadius:12,border:"1px solid "+(m.enabled?"rgba(124,58,237,0.2)":"rgba(255,255,255,0.04)"),background:m.enabled?"rgba(124,58,237,0.04)":"transparent",marginBottom:7,opacity:m.enabled?1:0.4}}>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:m.enabled?8:0}}>
 <span style={{fontWeight:600,fontSize:13,color:m.enabled?"#A78BFA":"#4B5563"}}>Map {i+1}</span>
 <div style={{display:"flex",gap:6,alignItems:"center"}}>
 {m.enabled&&(
 <button onClick={()=>setSessionMaps(ms=>ms.map((x,j)=>j===i?{...x,locked:!x.locked}:x))}
 title={m.locked?"Déverrouiller":"Verrouiller cote"}
 style={{background:m.locked?"rgba(245,158,11,0.15)":"transparent",border:"1px solid "+(m.locked?"rgba(245,158,11,0.4)":"rgba(255,255,255,0.08)"),borderRadius:7,padding:"3px 8px",color:m.locked?"#F59E0B":"#4B5563",cursor:"pointer",fontSize:12,fontFamily:"'Inter',sans-serif"}}>
 <Ic n={m.locked?"lock":"unlock"} s={11}/>
 </button>
 )}
 <button onClick={()=>setSessionMaps(ms=>ms.map((x,j)=>j===i?{...x,enabled:!x.enabled,locked:false}:x))}
 style={{background:"none",border:"none",color:m.enabled?"#7C3AED":"#4B5563",fontSize:11,cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:700}}>
 {m.enabled?"ON":"OFF"}
 </button>
 </div>
 </div>
 {m.enabled&&(
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
 <NumPad value={m.odds} onChange={v=>setSessionMaps(ms=>ms.map((x,j)=>j===i?{...x,odds:v}:x))} placeholder="Cote" step="0.01"/>
 <NumPad value={m.stake} onChange={v=>setSessionMaps(ms=>ms.map((x,j)=>j===i?{...x,stake:v}:x))} placeholder={form.stake||"Mise"} step="1"/>
 </div>
 )}
 </div>
 ))}
 <button onClick={()=>setSessionMaps(ms=>[...ms,{...EMPTY_MAP_ROW}])} style={{width:"100%",background:"transparent",border:"1px dashed rgba(124,58,237,0.2)",borderRadius:10,padding:"9px",color:"#6B7280",cursor:"pointer",fontSize:12,fontFamily:"'Inter',sans-serif"}}>
 + Ajouter map
 </button>
 </div>
 )}

 {/* 6. MAP TAG */}
 <div style={{background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid "+addBorder,padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.2)"}}>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:9}}>
 <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:"#ccd3e4",letterSpacing:.2}}>
 
 Map
 </div>
 {form.mapTag&&(
 <button onClick={()=>setForm(f=>({...f,mapLocked:!f.mapLocked}))}
 style={{background:form.mapLocked?"rgba(245,158,11,0.1)":"transparent",border:"1px solid "+(form.mapLocked?"rgba(245,158,11,.3)":"rgba(255,255,255,0.06)"),borderRadius:7,padding:"3px 9px",color:form.mapLocked?"#F59E0B":"#4B5563",cursor:"pointer",fontSize:11,fontFamily:"Inter,sans-serif",fontWeight:700}}>
 {form.mapLocked?" Locked":" Lock"}
 </button>
 )}
 </div>
 <div style={{display:"flex",gap:7}}>
 {MAP_TAGS.map(t=>(
 <button key={t} onClick={()=>!form.mapLocked&&setForm(f=>({...f,mapTag:f.mapTag===t?"":t}))}
 style={{flex:1,height:40,borderRadius:10,border:"1.5px solid "+(form.mapTag===t?AC:"rgba(255,255,255,.06)"),background:form.mapTag===t?AC+"22":"rgba(255,255,255,.02)",color:form.mapTag===t?"#fff":"#5a6478",fontSize:12,cursor:form.mapLocked?"not-allowed":"pointer",fontFamily:"Inter,sans-serif",fontWeight:500,opacity:form.mapLocked&&form.mapTag!==t?0.35:1,transition:"all .12s"}}>
 {t}
 </button>
 ))}
 </div>
 {form.mapLocked&&<div style={{fontSize:10,color:"#F59E0B",marginTop:6,fontWeight:600}}> Map verrouillée pour le prochain pari</div>}
 </div>



 {/* 6b. PRIZEPICKS */}
 {!duelMode&&!form.isLive&&ajoutPPEtCote({betsForDisplay,form,ppPrev,setForm,setPpHist})}

 {/* 7. STATUT */}
 <div style={{background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid "+(lockedStatus?"rgba(245,158,11,.25)":addBorder),padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.2)"}}>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:9}}>
 <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:"#ccd3e4",letterSpacing:.2}}>
 
 État
 </div>
 <button onClick={()=>setLockedStatus(lockedStatus?null:form.status)}
 style={{padding:"3px 9px",background:lockedStatus?"rgba(245,158,11,0.1)":"rgba(255,255,255,0.03)",border:"1px solid "+(lockedStatus?"rgba(245,158,11,.3)":"rgba(255,255,255,0.06)"),borderRadius:7,color:lockedStatus?"#F59E0B":"#555e72",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 {lockedStatus?" Locké":" Locker"}
 </button>
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7}}>
 {["pending","won","lost"].map(s=>(
 <button key={s} onClick={()=>{setForm(f=>({...f,status:s}));if(lockedStatus)setLockedStatus(s);}}
 style={{padding:"9px 0",borderRadius:10,border:"1.5px solid "+(form.status===s?STATUS_CFG[s].color+"66":"rgba(255,255,255,0.06)"),background:form.status===s?STATUS_CFG[s].bg:"rgba(255,255,255,0.02)",color:form.status===s?STATUS_CFG[s].color:"#5a6478",fontWeight:500,fontSize:12,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 {STATUS_CFG[s].label}{lockedStatus===s?" ":""}
 </button>
 ))}
 </div>
 {lockedStatus&&<div style={{fontSize:10,color:"#F59E0B",marginTop:6,fontWeight:600}}> "{STATUS_CFG[lockedStatus]&&STATUS_CFG[lockedStatus].label}" verrouillé</div>}
 </div>

 {/* CTA */}
 {ajoutValidation({addBet,addSession,allBetsByPlayer,allPlayers,bkPhotos,editingBet,form,ppOpp,sessionMaps,sessionMode,setEditingBet,setForm,stickyBK,teamLogos})}


 </>);
}

export function ecranAjouter(ctx){
 const {AC,activeTourneys,addBet,addBorder,addDuel,addSession,allBetsByPlayer,allPlayers,betFreq,betsForDisplay,bkAcc,bkBal,bkCap,bkPhotos,bkTier,duelForm,duelMode,editingBet,findPlayer,form,lockedStatus,playerACRef,ppOpp,ppPrev,quickUnits,sessionMaps,sessionMode,setAddEditOpen,setDuelForm,setDuelMode,setEditingBet,setForm,setLockedStatus,setModalBK,setPpHist,setSessionMaps,setSessionMode,setStickyBK,setView,stickyBK,teamLogos,unitValue,visibleBKs}=ctx;
 return (<div className="view-enter" style={{margin:"-16px -14px",padding:"0",minHeight:"calc(100vh - 84px)",background:"radial-gradient(circle at 50% -12%,rgba(42,73,145,.35),transparent 35%),linear-gradient(180deg,#080e1c,#050916 72%)"}}>

 {/* Top bar */}
 <div style={{padding:"14px 16px 10px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"1px solid rgba(255,255,255,0.05)"}}>
 <div style={{display:"flex",alignItems:"center",gap:12}}>
 <button onClick={()=>setView("home")} style={{background:"none",border:"none",color:"#fff",fontSize:28,cursor:"pointer",lineHeight:1,padding:0,fontFamily:"Inter,sans-serif"}}>‹</button>
 <div>
 <div style={{fontSize:22,fontWeight:900,letterSpacing:-.5,color:"#eef3ff"}}>
 {editingBet?"Modifier pari":duelMode?"Duel ":sessionMode?"Session multi-map":"Ajouter un pari"}
 </div>
 
 </div>
 </div>
 <div style={{display:"flex",gap:6,alignItems:"center"}}>
 {editingBet&&(
 <button onClick={()=>{setEditingBet(null);setForm({...EMPTY_FORM,datetime:nowDT(),bookmaker:stickyBK?form.bookmaker:""});}}
 style={{fontSize:11,color:"#6B7280",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"6px 12px",cursor:"pointer",fontFamily:"Inter,sans-serif",fontWeight:600}}>
 × Annuler
 </button>
 )}
 <button onClick={()=>setForm(f=>({...f,isLive:!f.isLive}))}
 style={{width:58,height:26,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:0,borderRadius:8,border:"1.5px solid "+(form.isLive?"#EF4444":"rgba(255,255,255,0.1)"),background:form.isLive?"#EF4444":"rgba(255,255,255,0.04)",color:form.isLive?"#fff":"#9CA3AF",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 {form.isLive?" LIVE":"LIVE"}
 </button>
 <button onClick={()=>{setDuelMode(v=>!v);setSessionMode(false);}}
 style={{width:58,height:26,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:0,borderRadius:8,border:"1.5px solid "+(duelMode?"#F59E0B":"rgba(255,255,255,0.1)"),background:duelMode?"rgba(245,158,11,0.12)":"rgba(255,255,255,0.04)",color:duelMode?"#F59E0B":"#9CA3AF",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 <span style={{display:"inline-flex",alignItems:"center",gap:3}}><Ic n="swords" s={11}/>Duel</span>
 </button>

 </div>
 </div>

 <div style={{padding:"10px 14px 20px"}}>


 {/* DUEL MODE */}
 {duelMode&&(
 ajoutDuel({activeTourneys,addDuel,allPlayers,betFreq,bkPhotos,duelForm,findPlayer,setDuelForm,unitValue,visibleBKs})
 )}

 {/* Floating label input style helper */}
 {/* Each card: dark rounded box with subtle border + label top-left */}

 {/* 1. BOOKMAKER */}
 {!duelMode&&(()=>{
 return(
 <div style={{background:"linear-gradient(180deg,rgba(14,20,38,.98),rgba(8,12,24,.99))",borderRadius:18,border:"1px solid "+addBorder,padding:"11px 12px 10px",marginBottom:8,boxShadow:"0 8px 24px rgba(0,0,0,.2)"}}>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
 <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:"#ccd3e4",letterSpacing:.2}}>
 
 Bookmaker
 </div>
 <div style={{display:"flex",gap:5}}>
 <button onClick={()=>setStickyBK(v=>!v)} style={{padding:"3px 9px",borderRadius:7,border:"1px solid "+(stickyBK?AC:"rgba(255,255,255,0.07)"),background:stickyBK?AC+"22":"transparent",color:stickyBK?"#fff":"#555e72",fontSize:10,cursor:"pointer",fontFamily:"Inter,sans-serif",fontWeight:600}}>
 {stickyBK?" Fixé":" Garder"}
 </button>
 <button onClick={()=>setModalBK(true)} style={{padding:"3px 9px",borderRadius:7,border:"1px solid rgba(255,255,255,0.06)",background:"transparent",color:"#555e72",fontSize:10,cursor:"pointer",fontFamily:"Inter,sans-serif",fontWeight:600}}>+</button>
 </div>
 </div>
 {!visibleBKs.length&&<button onClick={()=>setModalBK(true)} style={{width:"100%",height:52,borderRadius:13,border:"1.5px dashed rgba(255,255,255,0.12)",background:"transparent",color:"#a78bfa",fontSize:13,fontWeight:800,cursor:"pointer"}}>Nouvelle bankroll : ajoute tes bookmakers (+)</button>}
 <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:1}}>
 {visibleBKs.map(bk=>{
 const bkLogo=BK_LOGOS[bk]||bkPhotos[bk]||null;
 const isOn=form.bookmaker===bk;
 return(
 <button key={bk} onClick={()=>setForm(f=>({...f,bookmaker:bk,bkAccount:(accOn(bkAcc,bk)[0]||{}).id||null}))}
 title={bk}
 style={{minWidth:52,height:52,borderRadius:13,border:"1.5px solid "+(isOn?AC:"rgba(255,255,255,0.07)"),background:isOn?AC+"1f":"rgba(10,18,34,0.9)",cursor:"pointer",padding:0,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,position:"relative",transition:"all .15s",boxShadow:isOn?"0 0 0 1px rgba(139,92,246,.3),0 0 16px rgba(139,92,246,.25),inset 0 0 12px rgba(139,92,246,.06)":"inset 0 1px 0 rgba(255,255,255,.03)"}}>
 {isOn&&<span style={{position:"absolute",top:-7,right:-5,width:18,height:18,borderRadius:"50%",background:AC,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:900,color:"#fff",boxShadow:"0 2px 8px rgba(139,92,246,.5)"}}><Ic n="check" s={10} c="#fff" w={3.5}/></span>}
 {bkLogo
 ?(<img src={bkLogo} alt={bk} style={{width:30,height:30,borderRadius:7,objectFit:"contain"}}/>)
 :(<span style={{fontSize:11,fontWeight:700,color:isOn?"#c4b5fd":"#8b93a7",letterSpacing:-.1,padding:"0 10px",whiteSpace:"nowrap"}}>{bk}</span>)}
 </button>
 );
 })}
 </div>
 {(()=>{const L=accOn(bkAcc,form.bookmaker);if(L.length<2)return null;const cur=form.bkAccount||L[0].id;return <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:8}}>
  {L.map(a=>{const on=cur===a.id;return <button key={a.id} onClick={()=>setForm(f=>({...f,bkAccount:a.id}))} style={{height:30,padding:"0 12px",borderRadius:9,border:"1.5px solid "+(on?AC:"rgba(255,255,255,0.08)"),background:on?AC+"22":"rgba(10,18,34,0.9)",color:on?"#fff":"#8b93a7",fontSize:12,fontWeight:800,cursor:"pointer"}}>{a.name}</button>;})}
 </div>;})()}
 </div>
 );
 })()}

 {!duelMode&&ajoutPari({AC,activeTourneys,addBet,addBorder,addSession,allBetsByPlayer,allPlayers,betFreq,betsForDisplay,bkBal,bkCap,bkPhotos,bkTier,duelMode,editingBet,findPlayer,form,lockedStatus,playerACRef,ppOpp,ppPrev,quickUnits,sessionMaps,sessionMode,setAddEditOpen,setEditingBet,setForm,setLockedStatus,setPpHist,setSessionMaps,stickyBK,teamLogos,unitValue})
 }

 </div>{/* end padding wrapper */}
 </div>);
}
