// Filtres et fenêtres (tournoi, calendrier, joueur, diviser, synchro)
import React from "react";
import { BK_LOGOS, HEADSHOT_LOGO_B64, _B64_PP_LOGO_B64 } from "../donnees/images.js";
import { ALL_GAMES, FR_DAYS, FR_MONTHS, GAME_CFG, LEAGUES_BY_GAME, STATUS_CFG } from "../donnees/reglages.js";
import { CURS, betProfit, fmtM, toDateKey } from "../logique/calculs.js";
import { supaDeleteAllBets, supaPullBets, supaPushBets } from "../donnees/supabase.js";
import { supaUpsertPlayer } from "../donnees/photos.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { LeagueLogo, effectiveTournament } from "../composants/logos.jsx";
import { BetRow } from "../paris/LignePari.jsx";
import { PhotoMigrator } from "../clubs/Clubs.jsx";

export function ecranFiltres(ctx){
 const {FILTRES_PER_PAGE,allPlayers,bets,bkPhotos,deleteBet,duplicateBet,fBKs,fDateFrom,fDateTo,fDuel,fGames,fHeadshot,fLeague,fLive,fMapFilter,fMaxOdds,fMaxPP,fMaxStake,fMinOdds,fMinPP,fMinStake,fOverUnder,fPlayer,fRole,fStatus,fTourneys,filteredBets,filtresPage,openEdit,setFBKs,setFDateFrom,setFDateTo,setFDuel,setFGames,setFHeadshot,setFLeague,setFLive,setFMapFilter,setFMaxOdds,setFMaxPP,setFMaxStake,setFMinOdds,setFMinPP,setFMinStake,setFOverUnder,setFPlayer,setFRole,setFStatus,setFTourneys,setFiltresPage,setView,splitBet,toggleArr,updateStatus,visibleBKs}=ctx;
 return (<div className="view-enter">
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
 <div style={{fontSize:15,fontWeight:700,textTransform:"none",letterSpacing:0,display:"flex",alignItems:"center",gap:7}}>
 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="4,4 20,4 14,12 14,20 10,20 10,12" fill="rgba(167,139,250,0.15)"/></svg>
 Filtres
 </div>
 <div style={{display:"flex",gap:8}}>
 <button onClick={()=>{setFGames([]);setFBKs([]);setFPlayer("");setFStatus("All");setFOverUnder("All");setFLive(false);setFHeadshot(false);setFDuel(false);setFMinOdds("");setFMaxOdds("");setFMinStake("");setFMaxStake("");setFMapFilter("all");setFRole("All");setFLeague("All");setFTourneys(new Set());setFiltresPage(1);}}
 style={{padding:"7px 14px",background:"rgba(255,255,255,0.05)",border:"1px solid #1F2937",borderRadius:9,color:"#6B7280",fontWeight:600,fontSize:13,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
 Réinit.
 </button>
 <button onClick={()=>setView("mesparis")}
 style={{padding:"7px 16px",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",border:"none",borderRadius:9,color:"#fff",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
 Appliquer →
 </button>
 </div>
 </div>

 {/* Période */}
 <div className="add-card">
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
 <span className="add-label" style={{marginBottom:0}}> Période</span>
 {(fDateFrom||fDateTo)&&(
 <button onClick={()=>{setFDateFrom("");setFDateTo("");}}
 style={{padding:"3px 10px",background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:6,color:"#EF4444",fontSize:10,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 Effacer
 </button>
 )}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
 <div style={{display:"flex",flexDirection:"column",gap:4}}>
 <span style={{fontSize:10,color:"#6B7280",fontWeight:600}}>Du</span>
 <input type="date" className="ifield" value={fDateFrom} onChange={e=>setFDateFrom(e.target.value)} style={{height:36,fontSize:13,padding:"0 10px"}}/>
 </div>
 <div style={{display:"flex",flexDirection:"column",gap:4}}>
 <span style={{fontSize:10,color:"#6B7280",fontWeight:600}}>Au</span>
 <input type="date" className="ifield" value={fDateTo} onChange={e=>setFDateTo(e.target.value)} style={{height:36,fontSize:13,padding:"0 10px"}}/>
 </div>
 </div>
 </div>

 {/* Statut */}
 <div className="add-card">
 <span className="add-label">Statut</span>
 <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
 {[{k:"All",label:"Tous"},{k:"pending",label:"Attente"},{k:"won",label:" Gagnés"},{k:"lost",label:" Perdus"}].map(t=>(
 <button key={t.k} className={"fchip "+(fStatus===t.k?"on":"")} onClick={()=>setFStatus(t.k)}>{t.label}</button>
 ))}
 </div>
 </div>

 <div className="add-card">
 <span className="add-label">Jeu</span>
 <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
 {ALL_GAMES.map(g=>(
 <button key={g} className={"fchip "+(fGames.includes(g)?"on":"")} onClick={()=>toggleArr(fGames,setFGames,g)} style={{display:"flex",alignItems:"center",gap:5}}>
 <GameLogo game={g} size={14}/> {g}
 </button>
 ))}
 </div>
 </div>
 <div className="add-card">
 <span className="add-label">Bookmaker</span>
 <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
 {visibleBKs.map(bk=>{
 const logo=BK_LOGOS[bk]||bkPhotos[bk]||null;
 const isOn=fBKs.includes(bk);
 return(
 <button key={bk} onClick={()=>toggleArr(fBKs,setFBKs,bk)}
 title={bk}
 style={{width:40,height:40,borderRadius:10,border:"1.5px solid "+(isOn?"#A78BFA":"#1F2937"),background:isOn?"rgba(124,58,237,0.15)":"rgba(255,255,255,0.03)",cursor:"pointer",padding:0,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"all .15s",position:"relative"}}>
 {logo
 ? (<img src={logo} alt={bk} style={{width:26,height:26,borderRadius:6,objectFit:"cover"}}/>)
 : (<span style={{fontSize:9,fontWeight:700,color:isOn?"#A78BFA":"#6B7280"}}>{bk.slice(0,3)}</span>)
 }
 {isOn&&<div style={{position:"absolute",top:-3,right:-3,background:"#A78BFA",borderRadius:"50%",width:10,height:10,border:"2px solid #0B1220"}}/>}
 </button>
 );
 })}
 </div>
 </div>
 <div className="add-card">
 <span className="add-label">Over / Under</span>
 <div style={{display:"flex",gap:7}}>
 {[{val:"All",label:"Tous"},{val:"Over",label:"Over"},{val:"Under",label:"Under"}].map(opt=>(
 <button key={opt.val} className={"fchip "+(fOverUnder===opt.val?"on":"")} onClick={()=>setFOverUnder(opt.val)}>{opt.label}</button>
 ))}
 </div>
 </div>
 <div className="add-card" style={{position:"relative"}}>
 <span className="add-label">Joueur</span>
 <input className="ifield" placeholder="Rechercher..." value={fPlayer} onChange={e=>setFPlayer(e.target.value)}/>
 {fPlayer&&<button onClick={()=>setFPlayer("")} style={{position:"absolute",right:24,bottom:22,background:"none",border:"none",color:"#9CA3AF",cursor:"pointer",fontSize:16}}>x</button>}
 </div>
 <div className="add-card">
 <span className="add-label">Position / Rôle</span>
 {(()=>{
 // Rôles disponibles selon jeux sélectionnés
 const ROLES_BY_GAME={
 LoL:["Top","Jungle","Mid","ADC","Support"],
 CS2:["AWPer","Rifler","IGL"],
 Dota2:["Carry","Midlaner","Offlaner","Soft Support","Hard Support"],
 Valorant:["Duelist","Initiator","Controller","Sentinel","Flex"],
 };
 // Si un jeu est sélectionné → montre ses rôles, sinon tous
 let roles=[];
 if(fGames.length>0){
 fGames.forEach(g=>{if(ROLES_BY_GAME[g])roles=[...new Set([...roles,...ROLES_BY_GAME[g]])]});
 } else {
 Object.values(ROLES_BY_GAME).forEach(r=>roles=[...new Set([...roles,...r])]);
 }
 return(
 <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
 <button className={"fchip "+(fRole==="All"?"on":"")} onClick={()=>setFRole("All")}>Tous</button>
 {roles.map(r=>(
 <button key={r} className={"fchip "+(fRole===r?"on":"")} onClick={()=>setFRole(fRole===r?"All":r)}>{r}</button>
 ))}
 </div>
 );
 })()}
 </div>
 <div className="add-card">
 <span className="add-label">Ligue</span>
 {(()=>{
 let leagues=[];
 if(fGames.length>0){
 fGames.forEach(g=>{if(LEAGUES_BY_GAME[g])leagues=[...new Set([...leagues,...LEAGUES_BY_GAME[g]])]});
 } else {
 Object.values(LEAGUES_BY_GAME).forEach(l=>leagues=[...new Set([...leagues,...l])]);
 }
 if(leagues.length===0)return ;
 return(
 <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
 <button className={"fchip "+(fLeague==="All"?"on":"")} onClick={()=>setFLeague("All")}>Toutes</button>
 {leagues.map(l=>(
 <button key={l} className={"fchip "+(fLeague===l?"on":"")} onClick={()=>setFLeague(fLeague===l?"All":l)} style={{display:"flex",alignItems:"center",gap:5}}>
 <LeagueLogo league={l} size={14}/>{l}
 </button>
 ))}
 </div>
 );
 })()}
 </div>
 <div className="add-card">
 <span className="add-label">Type de pari</span>
 <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
 <button className={"fchip "+(fDuel?"on":"")} onClick={()=>setFDuel(v=>!v)}> Duel</button>
 <button className={"fchip "+(fLive?"on":"")} onClick={()=>setFLive(v=>!v)} style={{display:"flex",alignItems:"center",gap:5}}>
 Live
 </button>
 <button className={"fchip "+(fHeadshot?"on":"")} onClick={()=>setFHeadshot(v=>!v)} style={{display:"flex",alignItems:"center",gap:5}}>
 <img src={HEADSHOT_LOGO_B64} alt="HS" style={{width:13,height:13,objectFit:"contain",filter:"brightness(0) invert(1)",opacity:.8}}/> Headshot
 </button>
 </div>
 </div>

 {/* Filtre cote min/max */}
 <div className="add-card">
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
 <span className="add-label">Cote</span>
 {(fMinOdds||fMaxOdds)&&(
 <button onClick={()=>{setFMinOdds("");setFMaxOdds("");}}
 style={{fontSize:10,color:"#EF4444",background:"transparent",border:"none",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600}}>
 × Effacer
 </button>
 )}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
 <div>
 <div style={{fontSize:10,color:"#6B7280",marginBottom:4}}>Min</div>
 <input type="number" step="0.01" min="1" placeholder="ex: 1.60"
 value={fMinOdds} onChange={e=>setFMinOdds(e.target.value)}
 className="ifield" style={{marginBottom:0,fontSize:14}}/>
 </div>
 <div>
 <div style={{fontSize:10,color:"#6B7280",marginBottom:4}}>Max</div>
 <input type="number" step="0.01" min="1" placeholder="ex: 2.00"
 value={fMaxOdds} onChange={e=>setFMaxOdds(e.target.value)}
 className="ifield" style={{marginBottom:0,fontSize:14}}/>
 </div>
 </div>
 {/* Stats live pour la plage sélectionnée */}
 {(fMinOdds||fMaxOdds)&&(()=>{
 const inRange=filteredBets.filter(b=>b.status!=="pending");
 const profit=inRange.reduce((s,b)=>s+(b.profit||0),0);
 const staked=inRange.reduce((s,b)=>s+(b.stake||0),0);
 const won=inRange.filter(b=>b.status==="won").length;
 const wr=inRange.length>0?(won/inRange.length*100).toFixed(0):0;
 const roi=staked>0?(profit/staked*100).toFixed(1):0;
 if(inRange.length===0)return null;
 return(
 <div style={{background:"rgba(124,58,237,0.06)",border:"1px solid rgba(124,58,237,0.15)",borderRadius:8,padding:"8px 10px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
 <div>
 <div style={{fontSize:10,color:"#9CA3AF"}}>{inRange.length} paris · {wr}% WR</div>
 <div style={{fontSize:10,color:parseFloat(roi)>=0?"#22C55E":"#EF4444"}}>{parseFloat(roi)>=0?"+":""}{roi}% ROI</div>
 </div>
 <div style={{fontSize:16,fontWeight:700,color:profit>=0?"#22C55E":"#EF4444"}}>
 {fmtM(profit)}
 </div>
 </div>
 );
 })()}
 </div>
 {/* Filtre Map */}
 <div className="add-card">
 <span className="add-label">Map</span>
 <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
 {[{v:"all",l:"Toutes"},{v:"none",l:"Sans tag"},{v:"Map 1",l:"Map 1"},{v:"Map 2",l:"Map 2"},{v:"Map 3",l:"Map 3"},{v:"Map 4",l:"Map 4"},{v:"Map 5",l:"Map 5"}].map(({v,l})=>(
 <button key={v} className={"fchip "+(fMapFilter===v?"on":"")} onClick={()=>setFMapFilter(v)}>{l}</button>
 ))}
 </div>
 </div>

 {/* Filtre Mise min/max */}
 <div className="add-card">
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
 <span className="add-label">Mise ($)</span>
 {(fMinStake||fMaxStake)&&(
 <button onClick={()=>{setFMinStake("");setFMaxStake("");}}
 style={{fontSize:10,color:"#EF4444",background:"transparent",border:"none",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600}}>× Effacer</button>
 )}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
 <div>
 <div style={{fontSize:10,color:"#6B7280",marginBottom:4}}>Min</div>
 <input type="number" step="1" min="0" placeholder="ex: 10"
 value={fMinStake} onChange={e=>setFMinStake(e.target.value)}
 className="ifield" style={{marginBottom:0,fontSize:14}}/>
 </div>
 <div>
 <div style={{fontSize:10,color:"#6B7280",marginBottom:4}}>Max</div>
 <input type="number" step="1" min="0" placeholder="ex: 100"
 value={fMaxStake} onChange={e=>setFMaxStake(e.target.value)}
 className="ifield" style={{marginBottom:0,fontSize:14}}/>
 </div>
 </div>
 </div>


 {/* PP Edge filter */}
 <div className="add-card">
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
 <span style={{display:"flex",alignItems:"center",gap:6}}>
 <img src={_B64_PP_LOGO_B64} style={{width:14,height:14,objectFit:"contain",verticalAlign:"middle"}}/>
 <span className="add-label" style={{marginBottom:0}}>PP Edge</span>
 </span>
 {(fMinPP!==""||fMaxPP!=="")&&(
 <button onClick={()=>{setFMinPP("");setFMaxPP("");}}
 style={{fontSize:10,color:"#EF4444",background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:6,padding:"2px 8px",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600}}>× Effacer</button>
 )}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
 <div>
 <div style={{fontSize:10,color:"#6B7280",marginBottom:4}}>Min (ex: 0)</div>
 <input type="number" step="0.01" placeholder="ex: 0"
 value={fMinPP} onChange={e=>setFMinPP(e.target.value)}
 className="ifield" style={{marginBottom:0,fontSize:14}}/>
 </div>
 <div>
 <div style={{fontSize:10,color:"#6B7280",marginBottom:4}}>Max (ex: 1)</div>
 <input type="number" step="0.01" placeholder="ex: 1"
 value={fMaxPP} onChange={e=>setFMaxPP(e.target.value)}
 className="ifield" style={{marginBottom:0,fontSize:14}}/>
 </div>
 </div>
 {(fMinPP!==""||fMaxPP!=="")&&(()=>{
 const inR=filteredBets.filter(b=>b.status!=="pending"&&b.ppEdge!=null);
 if(inR.length===0)return <div style={{fontSize:11,color:"#6B7280",marginTop:6}}>Aucun bet PP dans cette plage</div>;
 const profit=inR.reduce((s,b)=>s+(b.profit||0),0);
 const wr=inR.length>0?((inR.filter(b=>b.status==="won").length/inR.length)*100).toFixed(0):0;
 return(
 <div style={{background:"rgba(167,139,250,.08)",border:"1px solid rgba(167,139,250,.15)",borderRadius:8,padding:"7px 10px",marginTop:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
 <div style={{fontSize:11,color:"#9CA3AF"}}>{inR.length} paris PP · {wr}% WR</div>
 <div style={{fontSize:14,fontWeight:700,color:profit>=0?"#22C55E":"#EF4444"}}>{fmtM(profit)}</div>
 </div>
 );
 })()}
 </div>
 
 {/* Tournoi — apparaît si un jeu est sélectionné */}
 {(()=>{
 const tourneysForGame=[...new Set(
 bets
 .filter(b=>(fGames.length===0||fGames.includes(b.game))&&effectiveTournament(b,allPlayers))
 .map(b=>effectiveTournament(b,allPlayers))
 )];
 // Add "Hors tournoi" if any bets have no effective tournament
 const hasHors=bets.filter(b=>(fGames.length===0||fGames.includes(b.game))&&!effectiveTournament(b,allPlayers)).length>0;
 const allOptions=[...(hasHors?["Hors tournoi"]:[]),...tourneysForGame];
 if(allOptions.length===0)return null;
 const toggleT=(t)=>setFTourneys(prev=>{
 const n=new Set(prev);
 if(n.has(t))n.delete(t); else n.add(t);
 return n;
 });
 return(
 <div className="add-card">
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
 <span className="add-label" style={{marginBottom:0}}>Tournoi</span>
 {fTourneys.size>0&&(
 <button onClick={()=>setFTourneys(new Set())}
 style={{fontSize:10,color:"#EF4444",background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:6,padding:"2px 8px",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600}}>
 × Effacer ({fTourneys.size})
 </button>
 )}
 </div>
 <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
 {allOptions.map(t=>{
 const isOn=fTourneys.has(t);
 const isHors=t==="Hors tournoi";
 return(
 <button key={t} onClick={()=>toggleT(t)}
 style={{padding:"5px 11px",borderRadius:8,border:"1.5px solid "+(isOn?(isHors?"#6B7280":"#7C3AED"):"#1F2937"),
 background:isOn?(isHors?"rgba(107,114,128,0.12)":"rgba(124,58,237,0.12)"):"transparent",
 color:isOn?(isHors?"#9CA3AF":"#A78BFA"):"#6B7280",
 fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'Inter',sans-serif",
 transition:"all .15s ease"}}>
 {isHors?<Ic n="ban" s={11}/>:<Ic n="trophy" s={11}/>} {t}
 </button>
 );
 })}
 </div>
 {fTourneys.size>0&&(
 <div style={{fontSize:10,color:"#6B7280",marginTop:6}}>
 {fTourneys.size} sélectionné{fTourneys.size>1?"s":""} — résultats combinés
 </div>
 )}
 </div>
 );
 })()}
 <div style={{display:"flex",gap:9,marginBottom:8}}>
 <button onClick={()=>{setFGames([]);setFBKs([]);setFPlayer("");setFStatus("All");setFOverUnder("All");setFLive(false);setFHeadshot(false);setFDuel(false);setFMinOdds("");setFMaxOdds("");setFMinStake("");setFMaxStake("");setFMapFilter("all");setFRole("All");setFLeague("All");setFTourneys(new Set());setFiltresPage(1);}} style={{flex:1,padding:"11px",background:"#111827",border:"1px solid #1F2937",borderRadius:10,color:"#9CA3AF",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:13}}>
 Réinitialiser
 </button>
 <button onClick={()=>setView("mesparis")} style={{flex:1,padding:"11px",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",border:"none",borderRadius:10,color:"#fff",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:13}}>
 Appliquer →
 </button>
 </div>
 {(()=>{
 const fs=filteredBets;
 const fw=fs.filter(b=>b.status==="won").length;
 const fp=fs.filter(b=>b.status!=="pending").reduce((s,b)=>s+(b.profit||0),0);
 return(
 <div style={{display:"flex",gap:9,marginBottom:14}}>
 <div className="card" style={{flex:1,padding:"10px 12px"}}>
 <div style={{fontSize:11,color:"#9CA3AF",marginBottom:2}}>{fs.length} paris</div>
 <div style={{fontSize:15,fontWeight:700,color:fp>=0?"#22C55E":"#EF4444"}}>{fmtM(fp)}</div>
 </div>
 <div className="card" style={{flex:1,padding:"10px 12px"}}>
 <div style={{fontSize:11,color:"#9CA3AF",marginBottom:2}}>Win Rate</div>
 <div style={{fontSize:15,fontWeight:700,color:"#E5E7EB"}}>{fs.length>0?(fw/fs.length*100).toFixed(0):0}%</div>
 </div>
 </div>
 );
 })()}
 <div className="stat-bloc">
 {filteredBets.length===0&&<div style={{padding:"18px 15px",color:"#6B7280",fontSize:13}}>Aucun pari</div>}
 {filteredBets.slice(0,(filtresPage)*FILTRES_PER_PAGE).map(b=>(
 <BetRow key={b.id} bet={b} onStatus={updateStatus} onDelete={deleteBet} onDuplicate={duplicateBet} onEdit={openEdit} onSplit={splitBet} bkPhotos={bkPhotos}/>
 ))}
 </div>
 {filteredBets.length>filtresPage*FILTRES_PER_PAGE&&(
 <button onClick={()=>setFiltresPage(p=>p+1)} style={{width:"100%",padding:"13px",background:"#111827",border:"1px solid #1F2937",borderRadius:12,color:"#9CA3AF",cursor:"pointer",fontFamily:"Inter,sans-serif",fontWeight:600,fontSize:13,marginTop:8}}>
 Voir {filteredBets.length-filtresPage*FILTRES_PER_PAGE} paris de plus
 </button>
 )}
 </div>);
}

export function fenetreTournoi(ctx){
 const {activeTourneys,modalTourney,savedTourneys,setActiveTourneys,setModalTourney,setSavedTourneys,showToast}=ctx;
 return ((()=>{
 const game=modalTourney;
 const cfg=GAME_CFG[game]||{};
 return(
 <div className="moverlay" onClick={()=>setModalTourney(false)}>
 <div className="modal" onClick={e=>e.stopPropagation()}>
 <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
 <div style={{fontSize:15,fontWeight:700}}>Ajouter un tournoi — {game}</div>
 </div>
 

 {/* Champ nom */}
 <div style={{marginBottom:10}}>
 <div style={{fontSize:11,color:"#9CA3AF",fontWeight:600,textTransform:"none",letterSpacing:0,marginBottom:6}}>Nom du tournoi</div>
 <input id={"tourney-name-"+game} className="ifield" placeholder="ex: PGL Astana 2026" style={{marginBottom:0}}/>
 </div>

 {/* Date de fin optionnelle */}
 <div style={{marginBottom:16}}>
 <div style={{fontSize:11,color:"#9CA3AF",fontWeight:600,textTransform:"none",letterSpacing:0,marginBottom:6}}>Date de fin (optionnel)</div>
 <input id={"tourney-end-"+game} className="ifield" type="date" style={{marginBottom:0}}/>
 
 </div>

 {/* Liste des tournois existants pour ce jeu */}
 {(savedTourneys[game]||[]).length>0&&(
 <div style={{marginBottom:16}}>
 <div style={{fontSize:11,color:"#9CA3AF",fontWeight:600,textTransform:"none",letterSpacing:0,marginBottom:6}}>Tournois enregistrés</div>
 <div style={{background:"#0B1220",borderRadius:10,overflow:"hidden",border:"1px solid #1F2937"}}>
 {(savedTourneys[game]||[]).map((s,i)=>(
 <div key={s} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"9px 12px",borderBottom:i<(savedTourneys[game]||[]).length-1?"1px solid #1F2937":"none"}}>
 <div style={{display:"flex",alignItems:"center",gap:8}}>
 {activeTourneys[game]&&activeTourneys[game].name===s&&<span style={{width:6,height:6,borderRadius:"50%",background:"#22C55E",boxShadow:"0 0 5px rgba(34,197,94,0.5)"}}/>}
 <span style={{fontSize:12,color:activeTourneys[game]&&activeTourneys[game].name===s?"#22C55E":"#E5E7EB",fontWeight:activeTourneys[game]&&activeTourneys[game].name===s?700:400}}>{s}</span>
 </div>
 <div style={{display:"flex",gap:6}}>
 <button onClick={()=>{
 setActiveTourneys(prev=>({...prev,[game]:{name:s,end:"",start:new Date().toISOString()}}));
 setModalTourney(false);showToast(" "+s+" activé");
 }} style={{padding:"3px 9px",background:"rgba(34,197,94,0.08)",border:"1px solid rgba(34,197,94,0.2)",borderRadius:6,color:"#22C55E",cursor:"pointer",fontSize:10,fontFamily:"'Inter',sans-serif",fontWeight:600}}>
 Activer
 </button>
 <button onClick={()=>setSavedTourneys(prev=>({...prev,[game]:(prev[game]||[]).filter(x=>x!==s)}))}
 style={{padding:"3px 8px",background:"rgba(239,68,68,0.06)",border:"1px solid rgba(239,68,68,0.15)",borderRadius:6,color:"#EF4444",cursor:"pointer",fontSize:10,fontFamily:"'Inter',sans-serif"}}>
 ×
 </button>
 </div>
 </div>
 ))}
 </div>
 </div>
 )}

 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
 <button onClick={()=>setModalTourney(false)}
 style={{padding:"11px",background:"#1F2937",border:"none",borderRadius:10,color:"#9CA3AF",fontWeight:600,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
 Fermer
 </button>
 <button onClick={()=>{
 const name=document.getElementById("tourney-name-"+game).value.trim();
 const end=document.getElementById("tourney-end-"+game).value;
 if(!name)return;
 // Ajouter à la liste sauvegardée si pas déjà présent
 setSavedTourneys(prev=>{
 const list=prev[game]||[];
 if(list.includes(name))return prev;
 return{...prev,[game]:[...list,name]};
 });
 // Activer directement
 setActiveTourneys(prev=>({...prev,[game]:{name,end,start:new Date().toISOString()}}));
 setModalTourney(false);
 showToast(" "+name+" ajouté & activé");
 }} style={{padding:"11px",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",border:"none",borderRadius:10,color:"#fff",fontWeight:700,cursor:"pointer",fontFamily:"'Inter',sans-serif",fontSize:13}}>
 Ajouter & activer
 </button>
 </div>
 </div>
 </div>
 );
 })());
}

export function fenetreCalendrier(ctx){
 const {byDay,calFilteredBets,calGames,calMonth,calSelected,calYear,dailyPending,dailyProfit,monthProfit,setCalGames,setCalMonth,setCalSelected,setCalYear,setShowCal,todayKey}=ctx;
 return (<div className="moverlay" onClick={()=>{setShowCal(false);setCalSelected(null);}}>
 <div className="modal" style={{maxWidth:400}} onClick={e=>e.stopPropagation()}>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
 <button onClick={()=>{let m=calMonth-1,y=calYear;if(m<0){m=11;y--;}setCalMonth(m);setCalYear(y);setCalSelected(null);}} style={{background:"none",border:"1px solid #1F2937",borderRadius:7,padding:"6px 12px",color:"#94A3B8",cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:14,fontWeight:700}}>Prev</button>
 <div style={{textAlign:"center"}}>
 <div style={{fontSize:15,fontWeight:700}}>{FR_MONTHS[calMonth]} {calYear}</div>
 <div style={{fontSize:11,color:monthProfit>=0?"#22C55E":"#EF4444",fontWeight:600}}>{monthProfit>=0?"+":""}{monthProfit.toFixed(2)}{CURS()}</div>
 </div>
 <button onClick={()=>{let m=calMonth+1,y=calYear;if(m>11){m=0;y++;}setCalMonth(m);setCalYear(y);setCalSelected(null);}} style={{background:"none",border:"1px solid #1F2937",borderRadius:7,padding:"6px 12px",color:"#94A3B8",cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:14,fontWeight:700}}>Suiv</button>
 </div>
 {/* Filtre jeu calendrier */}
 <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
 {ALL_GAMES.map(g=>(
 <button key={g} onClick={()=>setCalGames(prev=>prev.includes(g)?prev.filter(x=>x!==g):[...prev,g])}
 style={{display:"flex",alignItems:"center",gap:4,padding:"4px 10px",borderRadius:8,border:"1.5px solid "+(calGames.includes(g)?"#7C3AED":"#1F2937"),background:calGames.includes(g)?"rgba(124,58,237,0.15)":"transparent",color:calGames.includes(g)?"#A78BFA":"#6B7280",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 <GameLogo game={g} size={12}/>{g}
 </button>
 ))}
 {calGames.length>0&&<button onClick={()=>setCalGames([])} style={{padding:"4px 8px",borderRadius:8,border:"1px solid rgba(239,68,68,0.2)",background:"rgba(239,68,68,0.06)",color:"#EF4444",fontSize:10,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Tous</button>}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,marginBottom:2}}>
 {FR_DAYS.map(d=><div key={d} style={{textAlign:"center",fontSize:9,color:"#9CA3AF",fontWeight:600,padding:"3px 0",textTransform:"none"}}>{d}</div>)}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,marginBottom:14}}>
 {(()=>{
 const firstDay=new Date(calYear,calMonth,1).getDay();
 const daysInMonth=new Date(calYear,calMonth+1,0).getDate();
 const cells=[];
 for(let i=0;i<firstDay;i++)cells.push(<div key={"e"+i}/>);
 for(let d=1;d<=daysInMonth;d++){
 const dk=calYear+"-"+String(calMonth+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
 const profit=dailyProfit[dk];
 const pending=dailyPending[dk];
 const isToday=dk===todayKey;
 const isSel=calSelected===dk;
 const hasSettled=profit!==undefined;
 cells.push(
 <div key={dk} className={"cal-cell"+(isToday?" today":"")+(isSel?" selected":"")} onClick={()=>setCalSelected(isSel?null:dk)}>
 <div style={{fontSize:16,fontWeight:isToday?800:600,color:isToday?"#22C55E":(hasSettled||pending)?"#E5E7EB":"#6B7280"}}>{d}</div>
 {hasSettled&&<div style={{fontSize:9,fontWeight:700,color:profit>=0?"#22C55E":"#EF4444",lineHeight:1,marginTop:1}}>{profit>=0?"+":""}{profit>=1000?(profit/1000).toFixed(1)+"k":profit.toFixed(0)}{CURS()}</div>}
 {pending>0&&!hasSettled&&<div style={{width:4,height:4,borderRadius:"50%",background:"#3B82F6",marginTop:1}}/>}
 </div>
 );
 }
 return cells;
 })()}
 </div>
 {calSelected&&(()=>{
 const selectedDayBets=(calGames.length>0?calFilteredBets.filter(b=>toDateKey(b.datetime)===calSelected):byDay[calSelected])||[];
 const dp=dailyProfit[calSelected];
 return(
 <div>
 <div style={{fontSize:12,color:"#9CA3AF",marginBottom:8}}>
 {calSelected.split("-").reverse().join("/")} - {selectedDayBets.length} pari{selectedDayBets.length!==1?"s":""}
 {dp!==undefined&&<span style={{marginLeft:8,fontWeight:700,color:dp>=0?"#22C55E":"#EF4444"}}>{dp>=0?"+":""}{dp.toFixed(2)}{CURS()}</span>}
 </div>
 <div className="stat-bloc">
 {selectedDayBets.map(b=>(
 <div key={b.id} style={{padding:"10px 12px",borderBottom:"1px solid #1F2937",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
 <div style={{display:"flex",alignItems:"center",gap:8}}>
 <GameLogo game={b.game} size={16}/>
 <div>
 <div style={{fontWeight:600,fontSize:13}}>{b.player}</div>
 <div style={{fontSize:10,color:"#9CA3AF"}}>{b.description}</div>
 </div>
 </div>
 <div style={{textAlign:"right"}}>
 <div style={{fontWeight:700,fontSize:13,color:b.status==="won"?"#22C55E":b.status==="lost"?"#EF4444":"#3B82F6"}}>
 {b.status==="pending"?"@"+b.odds:(b.profit>=0?"+":"")+(b.profit||0).toFixed(2)+CURS()}
 </div>
 <div style={{fontSize:10,color:STATUS_CFG[b.status]?STATUS_CFG[b.status].color:"#9CA3AF"}}>{STATUS_CFG[b.status]?STATUS_CFG[b.status].label:b.status}</div>
 </div>
 </div>
 ))}
 </div>
 </div>
 );
 })()}
 <button onClick={()=>{setShowCal(false);setCalSelected(null);}} style={{width:"100%",marginTop:14,padding:"12px",background:"#1F2937",border:"none",borderRadius:10,color:"#94A3B8",fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:14}}>Fermer</button>
 </div>
 </div>);
}

export function fenetreJoueur(ctx){
 const {editingPlayer,setEditingPlayer,setPlayers,showToast}=ctx;
 return (<div className="moverlay" onClick={()=>setEditingPlayer(null)}>
 <div className="modal" onClick={e=>e.stopPropagation()}>
 <div style={{fontSize:15,fontWeight:700,marginBottom:4}}>Modifier le joueur</div>
 <div style={{fontSize:11,color:"#6B7280",marginBottom:12,fontWeight:500}}>
 Pseudo d'origine : <span style={{color:"#A78BFA"}}>{editingPlayer.key}</span>
 </div>

 {/* Champ nom/pseudo */}
 <div style={{marginBottom:8}}>
 <div style={{fontSize:11,color:"#9CA3AF",fontWeight:600,textTransform:"none",letterSpacing:0,marginBottom:6}}>Pseudo</div>
 <input className="ifield" placeholder="Pseudo du joueur..." value={editingPlayer.data.displayName!==undefined?editingPlayer.data.displayName:editingPlayer.key}
 onChange={e=>setEditingPlayer(ep=>({...ep,data:{...ep.data,displayName:e.target.value}}))}/>
 
 </div>

 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
 <select className="ifield" value={editingPlayer.data.game}
 onChange={e=>setEditingPlayer(ep=>({...ep,data:{...ep.data,game:e.target.value,role:"",league:""}}))}>{ALL_GAMES.map(g=><option key={g} value={g}>{g}</option>)}</select>
 {LEAGUES_BY_GAME[editingPlayer.data.game]?(
 <select className="ifield" value={editingPlayer.data.league||""}
 onChange={e=>setEditingPlayer(ep=>({...ep,data:{...ep.data,league:e.target.value}}))}>
 <option value="">Ligue...</option>
 {LEAGUES_BY_GAME[editingPlayer.data.game].map(l=><option key={l} value={l}>{l}</option>)}
 </select>
 ):(
 <input className="ifield" placeholder="Ligue (opt.)" value={editingPlayer.data.league||""}
 onChange={e=>setEditingPlayer(ep=>({...ep,data:{...ep.data,league:e.target.value}}))}/>
 )}
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:16}}>
 <select className="ifield" value={editingPlayer.data.role||""}
 onChange={e=>setEditingPlayer(ep=>({...ep,data:{...ep.data,role:e.target.value}}))}>
 <option value="">Rôle...</option>
 {(editingPlayer.data.game==="LoL"
 ?["Top Laner","Jungler","Mid Laner","Bot Laner","Support"]
 :editingPlayer.data.game==="CS2"
 ?["Rifler","AWPer","IGL","Entry Fragger","Support"]
 :editingPlayer.data.game==="Dota2"
 ?["Carry","Mid","Offlane","Soft Support","Hard Support"]
 :["Duelist","Initiator","Controller","Sentinel","IGL"]
 ).map(r=><option key={r} value={r}>{r}</option>)}
 </select>
 <input className="ifield" placeholder="Équipe *" value={editingPlayer.data.team||""}
 onChange={e=>setEditingPlayer(ep=>({...ep,data:{...ep.data,team:e.target.value}}))}/>
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
 <button onClick={()=>setEditingPlayer(null)}
 style={{padding:"12px",background:"#1F2937",border:"none",borderRadius:10,color:"#94A3B8",fontWeight:600,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
 Annuler
 </button>
 <button onClick={()=>{
 const {key,data}=editingPlayer;
 const newKey=(data.displayName||key).toLowerCase().trim()||key;
 const playerData={game:data.game,league:data.league||"",role:data.role||"",team:data.team||""};
 supaUpsertPlayer({name:newKey,...playerData}).catch(function(){});
 setPlayers(p=>{
 const n={...p};
 if(newKey!==key) delete n[key];
 n[newKey]=playerData;
 return n;
 });
 setEditingPlayer(null);
 showToast((newKey!==key?key+" → "+newKey+" ":newKey+" ")+"mis à jour ");
 }} style={{padding:"12px",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",border:"none",borderRadius:10,color:"#fff",fontWeight:700,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
 Sauvegarder
 </button>
 </div>
 </div>
 </div>);
}

export function fenetreDiviser(ctx){
 const {bkPhotos,keepScroll,legEdit,setBets,setLegEdit,setSplitForm,setSplitLock,setSplitModal,showToast,splitForm,splitLock,splitModal,visibleBKs}=ctx;
 return (<div className="moverlay" onClick={()=>{setSplitModal(null);keepScroll();}}>
 <div className="modal" style={{padding:0,overflow:"hidden",borderRadius:24}} onClick={e=>e.stopPropagation()}>

 {/* Header */}
 <div style={{padding:"18px 20px 14px",background:"linear-gradient(135deg,#111827,#0D1626)",borderBottom:"1px solid #1F2937"}}>
 <div style={{fontSize:18,fontWeight:800,color:"#E5E7EB",letterSpacing:"-0.3px"}}>+ Bookmaker</div>
 <div style={{fontSize:11,color:"#4B5563",marginTop:2}}>La mise s'additionne au pari existant</div>
 </div>

 <div style={{padding:"16px 20px 20px",display:"flex",flexDirection:"column",gap:14}}>

 {/* Pari source — compact card */}
 <div style={{background:"rgba(255,255,255,0.03)",borderRadius:12,padding:"12px 14px",border:"1px solid #1F2937"}}>
 <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
 <GameLogo game={splitModal.game} size={16}/>
 <span style={{fontSize:14,fontWeight:700,color:"#E5E7EB"}}>{splitModal.player}</span>
 <span style={{fontSize:12,color:"#6B7280"}}>{splitModal.description}</span>
 </div>
 <div style={{display:"flex",flexDirection:"column",gap:4}}>
 {(()=>{const sp0=splitModal.splits||[];const mainSt=splitModal.stake-sp0.reduce((s,x)=>s+x.stake,0);
  const legs=[{i:-1,bookmaker:splitModal.bookmaker,stake:mainSt,odds:splitModal.odds},...sp0.map((x,i)=>({i,...x}))];
  const save=()=>{const e=legEdit;const st=parseFloat(e.stake),od=parseFloat(e.odds);if(!e.bookmaker||isNaN(st)||st<=0||isNaN(od)||od<=1){showToast("Mise ou cote invalide","#EF4444");return;}
   let bk=splitModal.bookmaker,bo=splitModal.odds,sps=sp0.map(x=>({...x})),main=mainSt;
   if(e.i===-1){bk=e.bookmaker;bo=od;main=st;}else sps[e.i]={bookmaker:e.bookmaker,stake:st,odds:od};
   const tot=main+sps.reduce((t,x)=>t+x.stake,0);const nb={...splitModal,bookmaker:bk,odds:bo,stake:tot,splits:sps};
   nb.profit=nb.status==="void"?0:betProfit(nb);nb.updatedAt=Date.now();
   setBets(b=>b.map(x=>String(x.id)===String(nb.id)?nb:x));setSplitModal(nb);setLegEdit(null);showToast(e.bookmaker+" modifié · Total "+tot.toFixed(0)+CURS(),"#A78BFA");};
  const del=i=>{const sps=sp0.filter((_,k)=>k!==i);const nb={...splitModal,splits:sps,stake:mainSt+sps.reduce((t,x)=>t+x.stake,0)};nb.profit=nb.status==="void"?0:betProfit(nb);nb.updatedAt=Date.now();
   setBets(b=>b.map(x=>String(x.id)===String(nb.id)?nb:x));setSplitModal(nb);setLegEdit(null);showToast(sp0[i].bookmaker+" retiré","#A78BFA");};
  const inp={height:36,borderRadius:8,border:"1px solid #1F2937",background:"#0B1220",color:"#fff",fontSize:13,padding:"0 8px",boxSizing:"border-box",width:"100%",fontFamily:"Inter,sans-serif"};
  return legs.map(l=>legEdit&&legEdit.i===l.i?
   <div key={l.i} style={{display:"flex",flexDirection:"column",gap:6,padding:8,borderRadius:10,background:"rgba(124,58,237,.08)",border:"1px solid rgba(124,58,237,.35)"}}>
    <select value={legEdit.bookmaker} onChange={e=>setLegEdit(x=>({...x,bookmaker:e.target.value}))} style={inp}>{[...new Set([l.bookmaker,...visibleBKs])].filter(bk=>bk===l.bookmaker||!legs.some(o=>o.bookmaker===bk)).map(bk=><option key={bk} value={bk}>{bk}</option>)}</select>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}><input type="number" step="1" value={legEdit.stake} onChange={e=>setLegEdit(x=>({...x,stake:e.target.value}))} placeholder="Mise" aria-label="Mise" style={inp}/><input type="number" step="0.01" value={legEdit.odds} onChange={e=>setLegEdit(x=>({...x,odds:e.target.value}))} placeholder="Cote" aria-label="Cote" style={inp}/></div>
    <div style={{display:"flex",gap:6}}>{l.i>=0&&<button onClick={()=>del(l.i)} style={{flex:1,height:34,borderRadius:8,border:"1px solid rgba(239,68,68,.4)",background:"transparent",color:"#f87171",fontWeight:700,fontSize:12,cursor:"pointer"}}>Retirer</button>}
     <button onClick={()=>setLegEdit(null)} style={{flex:1,height:34,borderRadius:8,border:"1px solid #1F2937",background:"transparent",color:"#9CA3AF",fontWeight:700,fontSize:12,cursor:"pointer"}}>Annuler</button>
     <button onClick={save} style={{flex:1.4,height:34,borderRadius:8,border:"none",background:"#7C3AED",color:"#fff",fontWeight:800,fontSize:12,cursor:"pointer"}}>Enregistrer</button></div>
   </div>
   :<button key={l.i} onClick={()=>setLegEdit({i:l.i,bookmaker:l.bookmaker,stake:String(Math.round(l.stake*100)/100),odds:String(l.odds)})} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:12,padding:"6px 8px",margin:"0 -8px",borderRadius:8,border:"none",background:"transparent",cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
    <span style={{color:"#9CA3AF"}}>{l.bookmaker} <span style={{color:"#6B7280",fontSize:11}}>✎</span></span>
    <span style={{color:"#E5E7EB",fontWeight:600}}>{Number(l.stake).toFixed(0)}$ <span style={{color:"#6B7280"}}>@{l.odds}</span></span></button>);})()}
 <div style={{borderTop:"1px solid #1F2937",paddingTop:6,marginTop:2,display:"flex",justifyContent:"space-between",fontSize:12,fontWeight:700}}>
 <span style={{color:"#6B7280"}}>Total</span>
 <span style={{color:"#A78BFA"}}>{splitModal.stake}{CURS()}</span>
 </div>
 </div>
 </div>

 {/* Bookmakers */}
 <div>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}><span style={{fontSize:12,color:"#9CA3AF",fontWeight:700}}>Bookmaker</span>
 <button onClick={()=>setSplitLock(splitLock&&splitLock===splitForm.bookmaker?"":(splitForm.bookmaker||""))} disabled={!splitForm.bookmaker&&!splitLock} style={{height:26,padding:"0 10px",borderRadius:7,border:"1px solid "+(splitLock?"rgba(236,72,153,.5)":"rgba(255,255,255,.1)"),background:splitLock?"rgba(236,72,153,.14)":"transparent",color:splitLock?"#F9A8D4":"#9ca3af",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{splitLock?"🔒 "+splitLock:"Lock"}</button></div>
 <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
 {visibleBKs.filter(bk=>bk!==splitModal.bookmaker).map(bk=>{
 const logo=BK_LOGOS[bk]||bkPhotos[bk]||null;
 const isOn=splitForm.bookmaker===bk;
 const alreadySplit=(splitModal.splits||[]).find(s=>s.bookmaker===bk);
 return(
 <div key={bk} style={{position:"relative"}}>
 <button onClick={()=>setSplitForm(f=>({...f,bookmaker:bk,stake:alreadySplit?String(alreadySplit.stake):f.stake,odds:alreadySplit?String(alreadySplit.odds):f.odds}))}
 style={{width:48,height:48,borderRadius:12,border:"2px solid "+(isOn?"#A78BFA":alreadySplit?"rgba(251,191,36,0.4)":"#1F2937"),background:isOn?"rgba(124,58,237,0.15)":alreadySplit?"rgba(251,191,36,0.06)":"rgba(255,255,255,0.03)",cursor:"pointer",padding:0,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s",boxShadow:isOn?"0 0 12px rgba(124,58,237,0.3)":"none"}}>
 {logo?(<img src={logo} alt={bk} style={{width:30,height:30,borderRadius:7,objectFit:"cover"}}/>):(<span style={{fontSize:11,fontWeight:700,color:isOn?"#A78BFA":alreadySplit?"#F59E0B":"#6B7280"}}>{bk.slice(0,3)}</span>)}
 </button>
 {alreadySplit&&<div style={{position:"absolute",top:-3,right:-3,background:"#F59E0B",borderRadius:"50%",width:12,height:12,display:"flex",alignItems:"center",justifyContent:"center",border:"2px solid #0B1220"}}><Ic n="check" s={7} c="#000" w={4}/></div>}
 {isOn&&<div style={{position:"absolute",top:-3,right:-3,background:"#A78BFA",borderRadius:"50%",width:12,height:12,border:"2px solid #0B1220"}}/>}
 </div>
 );
 })}
 </div>
 {splitForm.bookmaker&&<div style={{fontSize:11,color:"#A78BFA",fontWeight:600,marginTop:8}}> {splitForm.bookmaker}{(splitModal.splits||[]).find(s=>s.bookmaker===splitForm.bookmaker)?" — modifier le split":""}</div>}
 </div>

 {/* Cote + Mise côte à côte */}
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
 <div>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:700,letterSpacing:0,textTransform:"none",marginBottom:8}}>Cote</div>
 <input className="ifield" type="number" step="0.01" placeholder={"@"+splitModal.odds}
 value={splitForm.odds} onChange={e=>setSplitForm(f=>({...f,odds:e.target.value}))}
 style={{marginBottom:0}}/>
 </div>
 <div>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:700,letterSpacing:0,textTransform:"none",marginBottom:8}}>Mise ($)</div>
 <input className="ifield" type="number" step="1" placeholder="Ex: 30"
 value={splitForm.stake} onChange={e=>setSplitForm(f=>({...f,stake:e.target.value}))}
 style={{marginBottom:0}}/>
 </div>
 </div>

 {/* Raccourcis mise intelligents */}
 {(()=>{
 const UNITS=[50,62,75,87,100];
 const valid=UNITS.map(u=>({unit:u,add:Math.round(u-splitModal.stake)})).filter(x=>x.add>0);
 if(!valid.length)return null;
 return(
 <div style={{display:"flex",gap:6}}>
 {valid.map(({unit,add})=>(
 <button key={unit} onClick={()=>setSplitForm(f=>({...f,stake:String(add)}))}
 style={{flex:"1 1 auto",padding:"8px 4px",borderRadius:10,border:"1.5px solid "+(splitForm.stake===String(add)?"#A78BFA":"#1F2937"),background:splitForm.stake===String(add)?"rgba(124,58,237,0.12)":"rgba(255,255,255,0.03)",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"center",transition:"all .15s"}}>
 <div style={{fontSize:12,fontWeight:700,color:splitForm.stake===String(add)?"#A78BFA":"#E5E7EB"}}>{add}{CURS()}</div>
 <div style={{fontSize:9,color:"#6B7280",marginTop:1}}>→{unit}{CURS()}</div>
 </button>
 ))}
 </div>
 );
 })()}

 {splitForm.stake&&<div style={{fontSize:12,color:"#6B7280",textAlign:"center"}}>
 Total → <span style={{color:"#A78BFA",fontWeight:800,fontSize:14}}>{(splitModal.stake+parseFloat(splitForm.stake||0)).toFixed(0)}{CURS()}</span>
 </div>}

 {/* Boutons */}
 <div style={{display:"grid",gridTemplateColumns:"1fr 2fr",gap:8}}>
 <button onClick={()=>{setSplitModal(null);keepScroll();}}
 style={{padding:"13px",background:"rgba(255,255,255,0.05)",border:"1px solid #1F2937",borderRadius:12,color:"#6B7280",fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:13}}>
 Annuler
 </button>
 <button disabled={!splitForm.bookmaker||!splitForm.stake}
 onClick={()=>{
 if(!splitForm.bookmaker||!splitForm.stake)return;
 const addStake=parseFloat(splitForm.stake);
 const addOdds=parseFloat(splitForm.odds)||splitModal.odds;
 const newSplit={bookmaker:splitForm.bookmaker,stake:addStake,odds:addOdds};
 const existingIdx=(splitModal.splits||[]).findIndex(s=>s.bookmaker===splitForm.bookmaker);
 let newSplits,newTotalStake;
 if(existingIdx>=0){
 const oldStake=(splitModal.splits||[])[existingIdx].stake;
 newSplits=(splitModal.splits||[]).map((s,i)=>i===existingIdx?newSplit:s);
 newTotalStake=splitModal.stake-oldStake+addStake;
 } else {
 newSplits=[...(splitModal.splits||[]),newSplit];
 newTotalStake=splitModal.stake+addStake;
 }
 const newProfit=betProfit({...splitModal,splits:newSplits},splitModal.status,newTotalStake,splitModal.odds);
 setBets(b=>b.map(bet=>String(bet.id)===String(splitModal.id)?{...bet,stake:newTotalStake,splits:newSplits,profit:newProfit,updatedAt:Date.now()}:bet));
 showToast(splitForm.bookmaker+" "+addStake+"$ · Total "+newTotalStake.toFixed(0)+CURS(),"#A78BFA");
 setSplitModal(null);keepScroll();
 }}
 style={{padding:"13px",background:splitForm.bookmaker&&splitForm.stake?"linear-gradient(135deg,#7C3AED,#3B82F6)":"#1F2937",border:"none",borderRadius:12,color:splitForm.bookmaker&&splitForm.stake?"#fff":"#9CA3AF",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:13,boxShadow:splitForm.bookmaker&&splitForm.stake?"0 4px 20px rgba(124,58,237,0.35)":"none",transition:"all .15s"}}>
 + Ajouter
 </button>
 </div>
 </div>
 </div>
 </div>);
}

export function fenetreSynchro(ctx){
 const {advOpen,allPlayers,backingUp,betJson,betSnap,bets,betsRef,confirmDelete,diag,downloadBackup,flushRef,integrityChecking,integrityRef,integrityReport,liveState,pendingSync,pullFromSupa,runDiag,setAdvOpen,setBets,setConfirmDelete,setIntegOpen,setIntegrityChecking,setIntegrityReport,setPlayers,setSupaError,setSupaModal,setSupaOk,setSyncing,showToast,supaOk,syncErr,syncing}=ctx;
 return (<div className="moverlay" onClick={()=>{setSupaModal(false);setSupaError("");}}>
 <div className="modal" onClick={e=>e.stopPropagation()}>
 {(()=>{
  const st=!supaOk?"off":pendingSync>0?"wait":"ok";
  const C3={ok:["#22C55E","Tout est enregistré","Tes paris sont en sécurité dans Supabase."],wait:["#F59E0B",pendingSync+" pari"+(pendingSync>1?"s":"")+" en attente","Gardés sur ce téléphone, envoi automatique dès que possible."],off:["#EF4444","Connexion perdue","Tes paris restent sur ce téléphone et partiront automatiquement."]}[st];
  const live=liveState==="SUBSCRIBED"?["Actif","#22C55E"]:["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(liveState)?["Reconnexion…","#F59E0B"]:["…","#9CA3AF"];
  const tile=(v,l,c)=>(<div key={l} style={{flex:1,background:"#0B1220",border:"1px solid #1F2937",borderRadius:12,padding:"10px 6px",textAlign:"center"}}><div style={{fontSize:16,fontWeight:900,color:c||"#E5E7EB",whiteSpace:"nowrap"}}>{v}</div><div style={{fontSize:10.5,color:"#6B7280",fontWeight:700,marginTop:2,textTransform:"none",letterSpacing:0}}>{l}</div></div>);
  return(<>
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
   <div style={{fontSize:17,fontWeight:800,color:"#fff"}}>Sauvegarde</div>
   <button onClick={()=>{setSupaModal(false);setConfirmDelete(false);}} aria-label="Fermer" style={{width:32,height:32,borderRadius:16,border:"none",background:"#1F2937",color:"#9CA3AF",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={15}/></button>
  </div>
  <div style={{display:"flex",flexDirection:"column",alignItems:"center",textAlign:"center",padding:"18px 14px 16px",borderRadius:18,marginBottom:12,background:"radial-gradient(120% 100% at 50% 0%,"+C3[0]+"26,transparent 70%)",border:"1px solid "+C3[0]+"40"}}>
   <div style={{width:58,height:58,borderRadius:29,background:C3[0]+"22",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:10,boxShadow:"0 0 24px "+C3[0]+"44"}}>
    <Ic n={st==="ok"?"check":st==="wait"?"clock":"cloud"} s={28} c={C3[0]} w={2.6}/></div>
   <div style={{fontSize:19,fontWeight:900,color:C3[0]}}>{syncing&&st==="ok"?"Synchronisation…":C3[1]}</div>
   <div style={{fontSize:12.5,color:"#9CA3AF",marginTop:4,lineHeight:1.45}}>{C3[2]}</div>
  </div>
  <div style={{display:"flex",gap:8,marginBottom:12}}>
   {tile(bets.length.toLocaleString("fr-FR"),"Paris")}
   {tile(pendingSync,"En attente",pendingSync?"#F59E0B":"#22C55E")}
   {tile(live[0],"Temps réel",live[1])}
  </div>
  <button onClick={()=>{flushRef.current&&flushRef.current();pullFromSupa();}} disabled={syncing} style={{width:"100%",height:48,marginBottom:10,borderRadius:14,border:"none",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",color:"#fff",fontWeight:800,fontSize:14.5,cursor:"pointer",fontFamily:"Inter,sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}><Ic n="refresh" s={16}/>{syncing?"Synchronisation…":"Synchroniser maintenant"}</button>
  <button onClick={async()=>{await (integrityRef.current&&integrityRef.current(true));setIntegOpen(true);}} style={{width:"100%",height:44,marginBottom:10,borderRadius:14,border:"1px solid rgba(16,185,129,.4)",background:"rgba(16,185,129,.1)",color:"#10B981",fontWeight:800,fontSize:14,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Vérifier téléphone ↔ Supabase</button>
  {syncErr&&st==="off"&&<div style={{fontSize:11,color:"#6B7280",margin:"0 2px 10px",wordBreak:"break-word"}}>Détail : {syncErr.replace(/\{.*"message":"([^"]+)".*\}/,"$1")}</div>}
  </>);
 })()}
 {/* Integrity check */}
 <div style={{marginBottom:14}}>
 <button id="integ-btn" onClick={async()=>{
 setIntegrityChecking(true);setIntegrityReport(null);
 try{
 const remote=await supaPullBets();
 if(!remote){setIntegrityReport({error:"Supabase ne répond pas"});setIntegrityChecking(false);return;}
 const localIds=new Set(bets.map(b=>String(b.id)));
 const remoteIds=new Set(remote.filter(b=>b.player!=="__SETTINGS__"&&b.player!=="__TEAM_LOGOS__").map(b=>String(b.id)));
 const onlyLocal=bets.filter(b=>!remoteIds.has(String(b.id))&&b.player!=="__SETTINGS__"&&b.player!=="__TEAM_LOGOS__"&&b.player!=="__BK_PHOTOS__"&&b.player!=="__MEDIA_STORE__");
 const onlyRemote=remote.filter(b=>!localIds.has(String(b.id))&&b.player!=="__SETTINGS__"&&b.player!=="__TEAM_LOGOS__");
 // Orphan bets: bets whose player name doesn't exist in allPlayers
 const playerNames=new Set(Object.values(allPlayers).map(p=>(p.name||"").toLowerCase().trim()));
 const orphans=bets.filter(b=>{
  if(!b.player)return false;
  const n=(b.player||"").toLowerCase().trim();
  return n&&!playerNames.has(n);
 });
 const rmap=new Map(remote.map(b=>[String(b.id),b]));
 const changed=bets.filter(b=>{const r=rmap.get(String(b.id));return r&&betJson(r)!==betJson(b);});
 setIntegrityReport({local:bets.length,remote:remoteIds.size,onlyLocal,onlyRemote,orphans,changed});
 }catch(e){setIntegrityReport({error:e.message});}
 setIntegrityChecking(false);
 }} disabled={integrityChecking}
 style={{width:"100%",padding:"11px",background:"rgba(96,165,250,0.08)",border:"1px solid rgba(96,165,250,0.25)",borderRadius:10,color:"#60A5FA",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'Inter',sans-serif",marginBottom:integrityReport?8:0}}>
 {integrityChecking?"Comparaison…":"Comparer téléphone ↔ Supabase"}
 </button>
 {integrityReport&&(
 <div style={{background:"#0B1220",border:"1px solid #1F2937",borderRadius:10,padding:"12px 14px"}}>
 {integrityReport.error?(
 <div style={{color:"#EF4444",fontSize:12}}>Erreur : {integrityReport.error}</div>
 ):(
 <>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
 <div style={{background:"rgba(124,58,237,0.08)",borderRadius:8,padding:"8px 12px",textAlign:"center"}}>
 <div style={{fontSize:20,fontWeight:800,color:"#A78BFA"}}>{integrityReport.local}</div>
 <div style={{fontSize:10,color:"#6B7280",marginTop:2}}>Ce téléphone</div>
 </div>
 <div style={{background:"rgba(34,197,94,0.08)",borderRadius:8,padding:"8px 12px",textAlign:"center"}}>
 <div style={{fontSize:20,fontWeight:800,color:"#22C55E"}}>{integrityReport.remote}</div>
 <div style={{fontSize:10,color:"#6B7280",marginTop:2}}>Supabase (Cloud)</div>
 </div>
 </div>
 {(integrityReport.changed||[]).length>0&&(
 <div style={{marginBottom:10,padding:"10px",borderRadius:10,background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.25)"}}>
  <div style={{fontSize:12,fontWeight:800,color:"#F59E0B",marginBottom:6}}><Ic n="warn" s={12}/> {integrityReport.changed.length} pari(s) différent(s) entre ce téléphone et Supabase</div>
  <div style={{maxHeight:180,overflowY:"auto"}}>{integrityReport.changed.map(b=>(<div key={b.id} style={{display:"flex",justifyContent:"space-between",gap:6,fontSize:11,padding:"4px 0",borderBottom:"1px solid #1F2937"}}>
   <span style={{color:"#E5E7EB",fontWeight:700}}>{b.player} <span style={{color:"#9CA3AF",fontWeight:500}}>{b.description}</span></span><span style={{color:b.status==="won"?"#22C55E":b.status==="lost"?"#EF4444":"#9CA3AF",fontWeight:700}}>{b.status}</span></div>))}</div>
  <button onClick={()=>supaPushBets(integrityReport.changed.map(b=>({...b,updatedAt:Date.now()}))).then(()=>{integrityReport.changed.forEach(b=>betSnap.current.set(String(b.id),betJson(b)));showToast(integrityReport.changed.length+" paris envoyés","#22C55E");document.getElementById("integ-btn")&&document.getElementById("integ-btn").click();}).catch(e=>showToast("Erreur : "+((e&&e.message)||e).slice(0,60),"#EF4444"))}
   style={{width:"100%",marginTop:8,padding:"8px",background:"rgba(245,158,11,.12)",border:"1px solid rgba(245,158,11,.35)",borderRadius:8,color:"#F59E0B",fontWeight:800,fontSize:12,cursor:"pointer"}}>↑ Envoyer la version de ce téléphone</button>
 </div>)}
 {integrityReport.onlyLocal.length===0&&integrityReport.onlyRemote.length===0&&!(integrityReport.changed||[]).length?(
 <div style={{display:"flex",alignItems:"center",gap:6,color:"#22C55E",fontSize:12,fontWeight:700}}>
 Parfait — local et cloud sont identiques
 </div>
 ):(
 <>
 {integrityReport.onlyLocal.length>0&&(
                <div style={{marginBottom:8}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <div style={{fontSize:11,fontWeight:700,color:"#F59E0B"}}><Ic n="warn" s={12}/> {integrityReport.onlyLocal.length} paris en local mais PAS dans le cloud</div>
                </div>
                <div style={{maxHeight:200,overflowY:"auto",fontSize:10,color:"#6B7280",marginBottom:6,border:"1px solid rgba(245,158,11,0.15)",borderRadius:6,padding:"4px 0"}}>
                {integrityReport.onlyLocal.map((b,i)=><div key={b.id} style={{display:"flex",flexDirection:"column",padding:"5px 8px",borderBottom:"1px solid #1F2937",background:i%2===0?"rgba(0,0,0,0.15)":"transparent"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:4}}>
                <span style={{color:"#E5E7EB",fontWeight:700,fontSize:11}}>{b.player}</span>
                <span style={{color:b.status==="won"?"#22C55E":b.status==="lost"?"#EF4444":"#9CA3AF",fontWeight:700,fontSize:10,textTransform:"none"}}>{b.status}</span>
                </div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:2}}>
                <span style={{color:"#c4b5fd",fontWeight:600}}>{b.overUnder} {String(b.description||"").replace(/^(Over|Under)\s/,"")}</span>
                <span style={{color:"#6B7280"}}>@{b.odds}</span>
                <span style={{color:"#6B7280"}}>{b.stake}{CURS()}</span>
                <span style={{color:"#4a5a6e"}}>{b.bookmaker}</span>
                <span style={{color:"#3a4a5e",marginLeft:"auto"}}>{b.datetime?String(b.datetime).slice(0,16):""}</span>
                </div>
                </div>)}
                </div>
                <button onClick={function(){supaPushBets(integrityReport.onlyLocal).then(function(){showToast(integrityReport.onlyLocal.length+" paris envoyés ","#22C55E");setIntegrityReport(null);}).catch(function(){showToast("Erreur envoi","#EF4444");});}}
                style={{width:"100%",padding:"8px",background:"rgba(245,158,11,0.1)",border:"1px solid rgba(245,158,11,0.3)",borderRadius:8,color:"#F59E0B",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
                ↑ Envoyer ces {integrityReport.onlyLocal.length} paris vers le cloud
                </button>
                </div>
                )}
                {integrityReport.onlyRemote.length>0&&(
                <div style={{marginBottom:8}}>
                <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8,padding:"8px 10px",background:"rgba(96,165,250,0.08)",borderRadius:8,border:"1px solid rgba(96,165,250,0.2)"}}>
                <Ic n="cloud" s={16}/>
                <div>
                <div style={{fontSize:12,fontWeight:800,color:"#60A5FA"}}>{integrityReport.onlyRemote.length} pari{integrityReport.onlyRemote.length>1?"s":""} dans le cloud mais PAS en local</div>
                <div style={{fontSize:10,color:"#4a5a6e"}}>Ces paris existent sur Supabase mais sont absents de ton iPhone</div>
                </div>
                </div>
                <div style={{maxHeight:300,overflowY:"auto",borderRadius:10,overflow:"hidden",border:"1px solid rgba(96,165,250,0.15)"}}>
                {integrityReport.onlyRemote.map((b,i)=>(
                <div key={b.id} style={{padding:"10px 12px",borderBottom:"1px solid #1F2937",background:i%2===0?"rgba(0,0,0,0.2)":"rgba(96,165,250,0.03)"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span style={{fontSize:13,fontWeight:800,color:"#E5E7EB"}}>{b.player||"?"}</span>
                <span style={{fontSize:9,fontWeight:700,padding:"2px 6px",borderRadius:4,background:b.status==="won"?"rgba(34,197,94,0.15)":b.status==="lost"?"rgba(239,68,68,0.15)":"rgba(156,163,175,0.15)",color:b.status==="won"?"#22C55E":b.status==="lost"?"#EF4444":"#9CA3AF",textTransform:"none"}}>{b.status}</span>
                </div>
                <span style={{fontSize:12,fontWeight:700,color:b.profit>=0?"#22C55E":"#EF4444"}}>{b.profit!=null?fmtM(b.profit):""}</span>
                </div>
                <div style={{fontSize:11,color:"#c4b5fd",fontWeight:600,marginBottom:3}}>{b.overUnder} {String(b.description||"").replace(/^(Over|Under)\s/,"")}</div>
                <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <span style={{fontSize:10,color:"#6B7280"}}>@{b.odds}</span>
                <span style={{fontSize:10,color:"#6B7280"}}>{b.stake}{CURS()}</span>
                <span style={{fontSize:10,color:"#6B7280"}}>{b.game}</span>
                <span style={{fontSize:10,color:"#4a5a6e"}}>{b.bookmaker}</span>
                <span style={{fontSize:10,color:"#374151",marginLeft:"auto"}}>{b.datetime?String(b.datetime).slice(0,16):""}</span>
                </div>
                <div style={{marginTop:4,fontSize:9,color:"#374151"}}>ID: {b.id}</div>
                </div>
                ))}
                </div>
                <div style={{display:"flex",gap:6,marginTop:8}}>
                <button onClick={()=>{const merged=[...bets,...integrityReport.onlyRemote];setBets(merged);localStorage.setItem("v7_bets",JSON.stringify(merged));showToast(integrityReport.onlyRemote.length+" paris récupérés ","#22C55E");setIntegrityReport(null);}}
                style={{flex:1,padding:"9px",background:"rgba(96,165,250,0.1)",border:"1px solid rgba(96,165,250,0.3)",borderRadius:8,color:"#60A5FA",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
                ↓ Récupérer en local
                </button>
                <button onClick={()=>{const ids=integrityReport.onlyRemote.map(b=>String(b.id));navigator.clipboard&&navigator.clipboard.writeText(JSON.stringify(integrityReport.onlyRemote,null,2)).then(()=>showToast("Copié ","#22C55E")).catch(()=>{});}}
                style={{padding:"9px 12px",background:"rgba(255,255,255,0.05)",border:"1px solid #1F2937",borderRadius:8,color:"#6B7280",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>
                <Ic n="clip" s={12}/> Copier
                </button>
                </div>
                </div>
                )}
 </>
 )}

 {/* Orphan bets — paris sans joueur lié */}
 {integrityReport.orphans&&integrityReport.orphans.length>0&&(
  <div style={{marginTop:10}}>
   <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8,padding:"8px 10px",background:"rgba(245,158,11,.08)",borderRadius:8,border:"1px solid rgba(245,158,11,.2)"}}>
    <Ic n="warn" s={14} c="#F59E0B"/>
    <div>
     <div style={{fontSize:12,fontWeight:800,color:"#F59E0B"}}>{integrityReport.orphans.length} pari(s) sans joueur lié</div>
     <div style={{fontSize:10,color:"#92400e"}}>Ces paris référencent un joueur supprimé de la base</div>
    </div>
   </div>
   <div style={{maxHeight:260,overflowY:"auto",borderRadius:8,border:"1px solid rgba(245,158,11,.15)"}}>
    {integrityReport.orphans.map((b,i)=>(
     <div key={b.id} style={{padding:"9px 12px",borderBottom:"1px solid #1F2937",background:i%2===0?"rgba(0,0,0,.2)":"rgba(245,158,11,.02)"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
       <span style={{fontSize:13,fontWeight:800,color:"#F59E0B"}}>{b.player||"?"}</span>
       <span style={{fontSize:10,color:"#6B7280"}}>{b.game}</span>
       <span style={{fontSize:11,fontWeight:700,color:b.profit>=0?"#22C55E":"#EF4444"}}>{fmtM(b.profit)}</span>
      </div>
      <div style={{fontSize:11,color:"#c4b5fd",marginBottom:2}}>{b.overUnder} {(b.description||"").replace(/^(Over|Under) /,"")}</div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
       <span style={{fontSize:10,color:"#6B7280"}}>@{b.odds}</span>
       <span style={{fontSize:10,color:"#6B7280"}}>{b.stake}{CURS()}</span>
       <span style={{fontSize:10,color:"#4a5a6e"}}>{b.bookmaker}</span>
       <span style={{fontSize:10,color:"#374151",marginLeft:"auto"}}>{b.datetime?String(b.datetime).slice(0,10):""}</span>
      </div>
     </div>
    ))}
   </div>
   <button onClick={async()=>{
    const byKey={};
    integrityReport.orphans.forEach(b=>{
     if(!b.player||!b.game)return;
     const k=(b.player||"").toLowerCase().trim()+"__"+b.game;
     if(!byKey[k])byKey[k]={name:b.player.trim(),game:b.game};
    });
    const created=[];
    for(const {name,game} of Object.values(byKey)){
     try{
      const result=await supaUpsertPlayer({name,game,league:"",role:"",team:""});
      const id=result&&result.id;
      setPlayers(prev=>({...prev,[name.toLowerCase().trim()]:{name,game,league:"",role:"",team:"",id}}));
      created.push(name);
     }catch(e){}
    }
    if(created.length>0)showToast(created.length+" joueur(s) recréé(s)","#F59E0B");
    setIntegrityReport(r=>({...r,orphans:[]}));
   }} style={{width:"100%",marginTop:8,padding:"8px",background:"rgba(245,158,11,.1)",border:"1px solid rgba(245,158,11,.3)",borderRadius:8,color:"#F59E0B",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
    <Ic n="wrench" s={13}/> Recréer les joueurs manquants
   </button>
  </div>
 )} </>

 )}
 </div>
 )}
 </div>


 {(()=>{return(<>
  <button onClick={()=>setAdvOpen(o=>!o)} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 14px",marginBottom:advOpen?10:0,background:"#0B1220",border:"1px solid #1F2937",borderRadius:12,color:"#9CA3AF",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
   <span style={{display:"flex",alignItems:"center",gap:8}}><Ic n="wrench" s={14}/>Outils avancés</span><Ic n={advOpen?"up":"down"} s={13}/></button>
 </>);})()}
 {advOpen&&<div>
 <button onClick={downloadBackup} disabled={backingUp} style={{width:"100%",padding:"11px",marginBottom:10,background:"rgba(34,197,94,0.08)",border:"1px solid rgba(34,197,94,0.3)",borderRadius:10,color:"#22C55E",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",gap:7}}><Ic n="down" s={14} w={2.6}/>{backingUp?"Sauvegarde en cours…":"Télécharger une sauvegarde complète"}</button>
 <button onClick={runDiag} style={{width:"100%",padding:"11px",marginBottom:10,background:"rgba(96,165,250,0.08)",border:"1px solid rgba(96,165,250,0.3)",borderRadius:10,color:"#93c5fd",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:13}}>Tester la connexion</button>
 {diag&&<div style={{background:"#0B1220",border:"1px solid #1F2937",borderRadius:10,padding:"8px 12px",marginBottom:12}}>
 {diag.map((d,i)=><div key={i} style={{display:"flex",gap:8,fontSize:11,padding:"4px 0",borderBottom:i<diag.length-1?"1px solid #1F2937":"none"}}>
 <span style={{color:d.ok===null?"#9CA3AF":d.ok?"#22C55E":"#EF4444",fontWeight:700,flexShrink:0}}>{d.ok===null?"…":d.ok?"OK":"ERREUR"}</span>
 <span style={{color:"#E5E7EB",flexShrink:0}}>{d.t}</span>
 <span style={{color:"#9CA3AF",marginLeft:"auto",textAlign:"right",wordBreak:"break-word"}}>{d.m}</span>
 </div>)}
 </div>}

 <PhotoMigrator allPlayers={allPlayers} setPlayers={setPlayers} showToast={showToast}/>
 {/* Actions manuelles */}
 <button onClick={()=>{
 setSyncing(true);
 Promise.resolve(pullFromSupa()).then(()=>{const remote=betsRef.current;
 if(remote&&remote.length>0){
 showToast(" "+remote.length+" paris rechargés","#7C3AED");
 setSupaOk(true);
 }
 setSyncing(false);setSupaModal(false);
 }).catch(e=>{setSyncing(false);setSupaOk(false);showToast("Erreur: "+e.message,"#EF4444");});
 }} style={{width:"100%",padding:"11px",background:"rgba(124,58,237,0.1)",border:"1px solid rgba(124,58,237,0.3)",borderRadius:10,color:"#A78BFA",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'Inter',sans-serif",marginBottom:8}}>
 ↓ Forcer le rechargement depuis le cloud
 </button>

 <button onClick={()=>{
 setSyncing(true);
 supaPushBets(bets).then(()=>{
 setSupaOk(true);
 showToast(" "+bets.length+" paris envoyés","#22C55E");
 setSyncing(false);setSupaModal(false);
 }).catch(e=>{setSyncing(false);setSupaOk(false);showToast("Erreur: "+e.message,"#EF4444");});
 }} style={{width:"100%",padding:"11px",background:"rgba(34,197,94,0.08)",border:"1px solid rgba(34,197,94,0.2)",borderRadius:10,color:"#22C55E",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'Inter',sans-serif",marginBottom:14}}>
 ↑ Forcer l'envoi vers le cloud
 </button>

 {/* Reset total — protégé */}
 <button onClick={()=>{
 if(!confirmDelete){setConfirmDelete(true);return;}
 const txt=window.prompt("Cette action efface TOUS tes paris sur tous tes appareils.\nTélécharge d'abord une sauvegarde.\n\nTape SUPPRIMER pour confirmer :");
 if(txt!=="SUPPRIMER"){setConfirmDelete(false);showToast("Suppression annulée","#9CA3AF");return;}
 setSyncing(true);
 setBets([]);
 supaDeleteAllBets().catch(function(){}).finally(()=>{setSyncing(false);});
 setConfirmDelete(false);setSupaModal(false);
 showToast("Tous les paris supprimés","#EF4444");
 }}
 style={{width:"100%",padding:"11px",background:confirmDelete?"#EF4444":"rgba(239,68,68,0.06)",border:"1px solid rgba(239,68,68,0.15)",borderRadius:10,color:confirmDelete?"#fff":"#EF4444",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'Inter',sans-serif",marginBottom:8}}>
 {confirmDelete?" Confirmer la suppression de TOUS les paris":" Remettre à zéro"}
 </button>

 </div>}
 </div>
 </div>);
}
