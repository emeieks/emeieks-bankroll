// Écran Suivi : Bot EV, Résultats, Réglages
import React from "react";
import { BK_LOGOS, HEADSHOT_LOGO_B64, _B64_PP_LOGO_B64 } from "../donnees/images.js";
import { GAME_CFG } from "../donnees/reglages.js";
import { CUR, CURS, GNORM, teamKey } from "../logique/calculs.js";
import { supaPushBets } from "../donnees/supabase.js";
import { GameLogo, Ic, SV, SV_BODY, SuiviHead, SuiviLabel } from "../composants/base.jsx";
import { Avatar, EvConsole, anyTourLogo, openPlayerSheet, teamAbbr, teamColors, tourLogoSrc } from "../composants/logos.jsx";
import { evPerMap, stakeAdvice } from "../logique/simulation.js";
import { BellIc, BotHistory, PPBoard } from "../bot/Board.jsx";
import { DuelAlerts, ResultsTab } from "../resultats/Resultats.jsx";
import { EntityEditor, RosterEditor, TourDeletePanel, TourneyLogos } from "../clubs/Clubs.jsx";
import { Adjustments, BankrollManager, BetDupes, BkFlows, BookmarkersSection, BotUnmatched, CleanupPanel, ClubLinks, TaxAccount } from "../reglages/Reglages.jsx";

export function suiviBotEV(ctx){
 const {allPlayers,bets,botSt,evAlerts,evErr,evFilter,evFocus,evGames,evHide,evIsNew,evLaunch,evLogo,evOddsFrom,evOpenM,evPick,evRun,evRunning,evSel,evSetStatus,evSort,evTab,evTeams,evTog,evVis,form,goBoard,isMuted,setEvFilter,setEvGames,setEvOpenM,setEvPick,setEvQuick,setEvSel,setEvSort,setEvTab,setSuiviOpen,suiviOpen,teamLogos,unitValue}=ctx;
 return ((()=>{const GL={"League of Legends":"LoL","Dota 2":"Dota2"};const isNew=evIsNew;const nNew=evAlerts.filter(a=>a.status==="new"&&isNew(a)&&!isMuted(a)).length;
  const running=evRunning;
  const hhmm=t=>t?new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"";
   return <div id="sv-ev" style={{marginBottom:8}}>
   <SuiviHead img={_B64_PP_LOGO_B64} color="#22C55E" title="Bot EV" badge={nNew?<span style={{fontSize:10,fontWeight:900,color:"#05231A",background:"#22C55E",padding:"2px 6px",borderRadius:6}}>{nNew} NEW</span>:null}
   sub={evAlerts.filter(evVis).length+" bet"+(evAlerts.filter(evVis).length>1?"s":"")+" aujourd'hui"}
   open={suiviOpen.ev} onClick={()=>{setSuiviOpen(s=>({...s,ev:!s.ev}));try{localStorage.setItem("ev_seen",String(Date.now()));}catch(e){}}}/>
  {suiviOpen.ev&&<div style={{...SV_BODY,padding:0}}>
   {/* Bot EV : bets + gros bouton Apify (Betby se lance sur le PC) */}
   <div style={{margin:"12px 12px 10px",display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1.6fr)",gap:8}}>
    {(()=>{const nB=evAlerts.filter(evVis).length;return <>
     <div style={{background:"#0b1120",border:"1px solid rgba(255,255,255,.07)",borderRadius:16,padding:"12px 14px"}}>
      <div style={{fontSize:10.5,fontWeight:800,color:"#8b93a7",letterSpacing:".6px"}}>BETS</div>
      <div style={{fontSize:30,fontWeight:900,color:"#fff",lineHeight:1.1}}>{nB}</div>
      <div style={{fontSize:11.5,fontWeight:700,color:nNew?"#86efac":"#6b7280"}}>{nNew?nNew+" nouveau"+(nNew>1?"x":""):"Betby "+(botSt?hhmm(botSt.betby_at)||"–":"–")}</div></div>
     <button disabled={running||!evGames.length} onClick={()=>evLaunch(false)} aria-label="Lancer PrizePicks (Apify)" style={{borderRadius:16,border:"none",cursor:running?"default":"pointer",padding:"12px 14px",textAlign:"left",display:"flex",flexDirection:"column",justifyContent:"space-between",
      background:running?"linear-gradient(135deg,#78350f,#92400e)":"linear-gradient(135deg,#7c3aed,#6366f1)",color:"#fff",boxShadow:running?"none":"0 8px 22px rgba(124,58,237,.35)",fontFamily:"Inter,sans-serif"}}>
      <span style={{display:"flex",alignItems:"center",gap:8,fontSize:17,fontWeight:900}}><span style={{fontSize:20,display:"inline-block",animation:running?"spin 1s linear infinite":"none"}}>↻</span>{running?"Apify en cours…":"Lancer Apify"}</span>
      <span style={{fontSize:12,fontWeight:700,opacity:.85}}>PrizePicks · dernier {botSt?hhmm(botSt.apify_at)||"–":"–"}</span></button></>;})()}
   </div>
   {evRun&&evRun.log&&evRunning&&<div style={{padding:"0 14px 10px"}}><EvConsole text={evRun.log} live={evRunning}/></div>}
   <div style={{display:"flex",gap:4,margin:"0 14px 10px",padding:3,borderRadius:12,background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.06)"}}>
    {[["bets","Bets"+(evAlerts.filter(evVis).length?" "+evAlerts.filter(evVis).length:"")],["board","Board"],["histo","Historique"]].map(([k,l])=><button key={k} onClick={()=>setEvTab(k)} style={{flex:1,height:34,borderRadius:9,border:"none",background:evTab===k?"#7c3aed":"transparent",color:evTab===k?"#fff":"#9ca3af",fontWeight:800,fontSize:13,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}</button>)}
   </div>
   {evTab==="histo"&&<BotHistory onAdd={a=>setEvQuick({a,bk:form.bookmaker||"",stake:String(Math.round(unitValue*(Math.max(.5,Number(a.edge)||0)+(a.stat==="headshots"?.25:0))*2)/2||Math.round(unitValue))})}/>}
   {evTab==="board"&&<PPBoard allPlayers={allPlayers} teamLogos={teamLogos} focus={evFocus}/>}
   {evTab==="bets"&&<>
   {evErr&&<div style={{padding:12,color:"#EF4444",fontSize:12.5}}>Table ev_alerts inaccessible : {evErr}</div>}
   <div style={{display:"flex",gap:5,padding:"10px 14px",borderBottom:"1px solid "+SV.line,alignItems:"center",flexWrap:"wrap"}}>
    {["CS2","Dota2","LoL","Valorant"].map(g=>{const on=evGames.includes(g);return(
     <button key={g} onClick={()=>setEvGames(l=>on?l.filter(x=>x!==g):[...l,g])} aria-label={"Suivre "+g} aria-pressed={on} title={on?g+" suivi par le bot":g+" pas suivi"} style={{width:30,height:30,flexShrink:0,borderRadius:8,border:"1.5px solid "+(on?"#22C55E":"rgba(255,255,255,.07)"),background:on?"rgba(34,197,94,.1)":"transparent",opacity:on?1:.4,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",padding:0}}><GameLogo game={g} size={18}/></button>);})}
    <div style={{flex:1}}/>
    <button onClick={()=>{const k=evSort==="time"?"edge":"time";setEvSort(k);try{localStorage.setItem("ev_sort",k);}catch(e){}}} title="Trier par heure ou par écart" style={{height:32,padding:"0 10px",borderRadius:9,border:"1px solid rgba(255,255,255,.08)",background:"transparent",color:"#c4b5fd",fontSize:12.5,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"}}>⇅ {evSort==="time"?"Heure":"Écart"}</button>
    <div style={{flexBasis:"100%",height:0}}/>
    {[["all","Tous"],["new","NEW"]].map(([k,l])=>{const on=evFilter===k;const n=k==="all"?evAlerts.filter(evVis).length:evAlerts.filter(a=>evVis(a)&&a.status==="new"&&isNew(a)).length;return(
     <button key={k} onClick={()=>setEvFilter(k)} style={{display:"flex",alignItems:"center",gap:5,height:32,padding:"0 11px",borderRadius:9,border:"1px solid "+(on?"#22C55E":"rgba(255,255,255,.08)"),background:on?"rgba(34,197,94,.14)":"transparent",color:on?"#fff":"#9ca3af",fontSize:12.5,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}<span style={{color:on?"#86efac":"#6b7280"}}>{n}</span></button>);})}
    <button onClick={()=>setEvSel(x=>x?null:[])} style={{height:32,padding:"0 11px",borderRadius:9,border:"1px solid "+(evSel?"#7C3AED":"rgba(255,255,255,.08)"),background:evSel?"rgba(124,58,237,.2)":"transparent",color:evSel?"#fff":"#9ca3af",fontSize:12.5,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{evSel?"Annuler":"Sél."}</button>
   </div>
   {!evErr&&!evAlerts.length&&<div style={{padding:"24px 10px",textAlign:"center",color:"#6b7280",fontSize:13}}>Aucun bet</div>}
   {(()=>{const tms=a=>{const t=new Date(/^\d+$/.test(String(a.start||""))?Number(a.start)*(Number(a.start)<1e12?1000:1):a.start).getTime();return isNaN(t)?9e15:t;};
    const today=new Date().toDateString();const dayOf=a=>{const t=new Date(/^\d+$/.test(String(a.start||""))?Number(a.start)*(Number(a.start)<1e12?1000:1):(a.start||a.created_at));return isNaN(t)?today:t.toDateString();};
    const list=evAlerts.filter(a=>evVis(a)&&!isMuted(a)&&(dayOf(a)===today||(a.status==="new"&&(()=>{const t=new Date(/^\d+$/.test(String(a.start||""))?Number(a.start)*(Number(a.start)<1e12?1000:1):a.start).getTime();return isNaN(t)||t>Date.now()-3*3600e3;})()))&&(evFilter==="all"||(a.status==="new"&&isNew(a)))).slice().sort((x,y)=>evSort==="time"?(tms(x)-tms(y))||(y.edge-x.edge):(y.edge-x.edge)||(tms(x)-tms(y)));
    const ORDER=["CS2","Dota2","LoL","Valorant"];const games=[...new Set(list.map(a=>GL[a.game]||a.game))].sort((x,y)=>ORDER.indexOf(x)-ORDER.indexOf(y));
    const NAMES={CS2:"Counter-Strike 2",Dota2:"Dota 2",LoL:"League of Legends",Valorant:"Valorant"};
    // vraies couleurs des jeux : [fond foncé, accent]
    const GC={CS2:["#0B1F3A","#E8EEF7","#5B8DEF"],Dota2:["#0B0B0B","#E0301E","#E0301E"],LoL:["#091428","#C8AA6E","#0AC8B9"],Valorant:["#2A0F17","#FF4655","#FF4655"]};
    const tsA=a=>{const t=new Date(/^\d+$/.test(String(a.start||""))?Number(a.start)*(Number(a.start)<1e12?1000:1):a.start).getTime();return isNaN(t)?null:t;};
    const isDone=M=>M.every(a=>a.status!=="new")||M.every(a=>{const t=tsA(a);return t!=null&&t+3*3600e3<Date.now();});
    const renderEv=a=>{const G=GL[a.game]||a.game;const hs=a.stat==="headshots";const nw=a.status==="new"&&isNew(a);return(
    <div key={a.key} style={{borderBottom:"1px solid rgba(255,255,255,.08)",borderLeft:"2.5px solid "+(nw?"#22C55E":"#60a5fa")}}>
     <div onClick={()=>evSel?setEvSel(l=>l.includes(a.key)?l.filter(k=>k!==a.key):[...l,a.key]):setEvPick(x=>x===a.key?null:a.key)} style={{padding:"11px 13px 11px 12px",cursor:"pointer",display:"flex",alignItems:"center",gap:11,background:evSel&&evSel.includes(a.key)?"rgba(124,58,237,.12)":"transparent"}}>
      {evSel&&<span style={{width:22,height:22,borderRadius:7,flexShrink:0,border:"2px solid "+(evSel.includes(a.key)?"#7C3AED":"#374151"),background:evSel.includes(a.key)?"#7C3AED":"transparent",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:13,fontWeight:900}}>{evSel.includes(a.key)?"✓":""}</span>}
      <div onClick={e=>{e.stopPropagation();openPlayerSheet(a.player);}} title="Fiche du joueur" style={{flexShrink:0,cursor:"pointer",padding:"0 3px 3px 0"}}><Avatar name={a.player} game={G} size={38}/></div>
      <div style={{flex:1,minWidth:0}}>
       <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:4,minWidth:0}}>
        <span style={{fontWeight:800,fontSize:14.5,color:"#f0f4ff",letterSpacing:"-.4px",lineHeight:1,flexShrink:0}}>{a.player}</span>
        {nw&&<span style={{fontSize:8,fontWeight:900,color:"#05231A",background:"#22C55E",padding:"2px 5px",borderRadius:4,letterSpacing:.4,flexShrink:0}}>NEW</span>}
        {a.live&&<span title="Bet apparu pendant le match" style={{fontSize:8,fontWeight:900,color:"#04131d",background:"#38BDF8",padding:"2px 5px",borderRadius:4,letterSpacing:.4,flexShrink:0}}>LIVE</span>}
        {(()=>{const p=evOddsFrom(a);return p!=null?<span title={"Cote avant : "+p.toFixed(2)} style={{fontSize:8,fontWeight:900,color:"#1a1300",background:"#FBBF24",padding:"2px 5px",borderRadius:4,letterSpacing:.3,flexShrink:0}}>COTE {Number(a.book_odds)>p?"↑":"↓"}</span>:null;})()}
        {isMuted(a)&&<span title="Notifs coupées pour cette map" style={{display:"inline-flex",color:"#a78bfa",flexShrink:0}}><BellIc off s={12}/></span>}
        {hs&&<img src={HEADSHOT_LOGO_B64} alt="HS" style={{width:13,height:13,objectFit:"contain",flexShrink:0,filter:"brightness(0) invert(1)",opacity:.7}}/>}
        <span style={{fontSize:10.5,fontWeight:700,lineHeight:1,color:"#fbbf24",background:"rgba(251,191,36,.1)",padding:"2px 5px",borderRadius:4,border:"1px solid rgba(251,191,36,.25)",flexShrink:0,marginLeft:4}}>Map {a.map||"?"}</span>
        <span style={{color:"#2e3d50",fontSize:10,flexShrink:0}}>-</span>
        <span style={{fontSize:12,color:"#8a9eb8",fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.side==="over"?"Over":"Under"} {a.book_line} {hs?"Headshots":"Kills"}</span>
       </div>
       <div style={{display:"flex",alignItems:"center",whiteSpace:"nowrap",overflow:"hidden",fontSize:12,fontWeight:700,color:"#7a9cbd"}}>
        {(()=>{const p=evOddsFrom(a);return p!=null?<span style={{color:"#6b7280",textDecoration:"line-through",marginRight:4}}>{p.toFixed(2)}</span>:null;})()}<span style={{color:evOddsFrom(a)!=null?"#FBBF24":undefined}}>@{Number(a.book_odds).toFixed(2)}</span><span style={{color:"#5a6e84",margin:"0 4px"}}>·</span>
        <img src={_B64_PP_LOGO_B64} alt="PP" style={{width:12,height:12,borderRadius:2,marginRight:4}}/><span style={{color:"rgba(167,139,250,.95)"}}>+{a.edge}</span>
        {(()=>{const s0=stakeAdvice(bets,{game:a.game,hs,ou:a.side==="over"?"Over":"Under",edge:a.edge,odds:a.book_odds,bk:unitValue*100,perMap:evPerMap(a)}).stake;const s=s0?Math.round(unitValue*(Math.max(.5,Number(a.edge)||0)+(hs?.25:0))*2)/2:0;return s?<><span style={{color:"#5a6e84",margin:"0 4px"}}>·</span><span title="Mise conseillée" style={{color:"#93c5fd"}}>{s}{CURS()}</span></>:null;})()}
        <span style={{color:"#5a6e84",margin:"0 4px"}}>·</span>{(()=>{const [t1,t2]=evTeams(a);const T=t=>{const u=evLogo(t,a.game);return u?<img src={u} alt={t} title={t} style={{width:16,height:16,objectFit:"contain",borderRadius:3,flexShrink:0}} onError={e=>{e.target.replaceWith(document.createTextNode(teamAbbr(t)));}}/>:<span style={{color:"#9ca3af"}}>{teamAbbr(t)}</span>;};
         return <span onClick={e=>{e.stopPropagation();goBoard(a);}} title="Voir le board du match" style={{display:"inline-flex",alignItems:"center",gap:4,flexShrink:0,cursor:"pointer",padding:"1px 4px",margin:"-1px -4px",borderRadius:6}}>{T(t1)}<span style={{color:"#5a6e84",fontSize:10.5}}>vs</span>{t2?T(t2):null}{a.start?(()=>{const t=new Date(/^\d+$/.test(String(a.start))?Number(a.start)*(Number(a.start)<1e12?1000:1):a.start).getTime();const lv=/^Map (3|4|5|4\+5)$/.test(String(a.pp_maps||""));return lv?<span style={{marginLeft:4,fontSize:9.5,fontWeight:900,color:"#fff",background:"#ef4444",padding:"2px 5px",borderRadius:4,letterSpacing:.4}}>LIVE</span>:<span style={{color:"#5a6e84",marginLeft:3}}>{hhmm(a.start)}</span>;})():null}</span>;})()}
       </div>
      </div>
     </div>
     {!evSel&&evPick===a.key&&<div style={{display:"flex",gap:8,padding:"0 13px 12px 60px"}}>
      <button onClick={()=>{setEvPick(null);setEvQuick({a,bk:form.bookmaker||"",stake:String(Math.round(unitValue*(Math.max(.5,Number(a.edge)||0)+(a.stat==="headshots"?.25:0))*2)/2||Math.round(unitValue))});}} style={{flex:1,height:40,borderRadius:11,border:"none",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",color:"#fff",fontWeight:800,fontSize:14,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Ajouter</button>
      <button onClick={()=>{setEvPick(null);evSetStatus(a,"ignored");}} style={{height:40,padding:"0 14px",borderRadius:11,border:"1px solid #1F2937",background:"transparent",color:"#9CA3AF",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Ignorer</button>
     </div>}
    </div>);};
    const mKey=a=>{const [t1,t2]=String(a.match||"").split(/\s+vs\.?\s+/i);return [teamKey(t1||""),teamKey(t2||"")].sort().join("~")||String(a.match||"?");};
    const LG=(t,g,sz=18)=>{if(!t)return null;const u=evLogo(t,g);return u?<img src={u} alt="" style={{width:sz,height:sz,objectFit:"contain",borderRadius:3,flexShrink:0}}/>:<span style={{width:sz,height:sz,borderRadius:4,background:teamColors(t)[0],color:"#111",fontSize:Math.max(7,sz*.38),fontWeight:900,display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{String(teamAbbr(t)).slice(0,3)}</span>;};
    return games.map(g=>{const L=list.filter(a=>(GL[a.game]||a.game)===g);const mk=[];L.forEach(a=>{const k=mKey(a);if(!mk.includes(k))mk.push(k);});return(
     <div key={g} style={{margin:"12px 0 0",paddingBottom:6}}>
      <div onClick={()=>evTog("g:"+g)} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 16px",cursor:"pointer",userSelect:"none"}}>
       <GameLogo game={g} size={22}/><span style={{fontSize:15,fontWeight:900,color:(GC[g]||GC.CS2)[1],letterSpacing:-.2}}>{NAMES[g]||g}</span><span style={{fontSize:12,color:"#6b7280",fontWeight:700}}>{L.length}</span><span style={{marginLeft:"auto",color:"#6b7280",display:"inline-flex",transform:evHide.includes("g:"+g)?"none":"rotate(180deg)"}}><Ic n="down" s={12}/></span></div>
      {!evHide.includes("g:"+g)&&(()=>{const tourOf=k=>{const M=L.filter(a=>mKey(a)===k);const c={};M.forEach(a=>{const t=a.tournament||"Autres";c[t]=(c[t]||0)+1;});return Object.keys(c).sort((x,y)=>c[y]-c[x])[0];};
       const stOf=k=>{const v=(L.find(a=>mKey(a)===k)||{}).start;const t=v?new Date(/^\d+$/.test(String(v))?Number(v)*(String(v).length<12?1000:1):v).getTime():NaN;return isNaN(t)?Infinity:t;};
       const tours=[...new Set(mk.map(tourOf))].sort((x,y)=>(x==="Autres")-(y==="Autres")||Math.min(...mk.filter(k=>tourOf(k)===x).map(stOf))-Math.min(...mk.filter(k=>tourOf(k)===y).map(stOf)));
       return tours.map(tr=><div key={tr}>
       <div style={{display:"flex",alignItems:"center",gap:7,padding:"12px 16px 2px",fontSize:11.5,fontWeight:800,color:"#9ca3af",letterSpacing:.3}}>{anyTourLogo&&anyTourLogo(tr,g)?<img src={anyTourLogo(tr,g)} alt="" style={{width:16,height:16,objectFit:"contain"}}/>:<Ic n="trophy" s={13}/>}<span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{tr}</span></div>
       {mk.filter(k=>tourOf(k)===tr).sort((x,y)=>isDone(L.filter(a=>mKey(a)===x))-isDone(L.filter(a=>mKey(a)===y))||stOf(x)-stOf(y)).map(k=>{const M=L.filter(a=>mKey(a)===k);const done=isDone(M);const gc=GC[g]||GC.CS2;const [t1,t2]=String(M[0].match||"").split(/\s+vs\.?\s+/i);const maps=[...new Set(M.map(a=>String(a.map||"?")))].sort();return(
       <div key={k} style={{margin:"10px 10px 0",border:"1px solid rgba(255,255,255,"+(done?".05":".09")+")",borderRadius:12,overflow:"hidden",background:"rgba(255,255,255,.015)",opacity:done?.75:1}}>
        <div onClick={()=>setEvOpenM(l=>l.includes(k)?l.filter(x=>x!==k):[...l,k])}style={{display:"flex",alignItems:"center",gap:7,padding:"12px 14px",background:done?"transparent":"linear-gradient(90deg,"+gc[2]+"14,transparent 70%)",borderBottom:!evOpenM.includes(k)?"none":"1px solid rgba(255,255,255,.06)",cursor:"pointer",userSelect:"none"}}>
         <span style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto minmax(0,1fr)",alignItems:"center",gap:7,flex:1,minWidth:0}}>
          <span style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}>{LG(t1,g,20)}<b style={{fontSize:13.5,color:"#fff",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t1||"?"}</b></span>
          <span style={{color:"#6b7280",fontSize:11.5,fontWeight:700}}>vs</span>
          <span style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}>{LG(t2,g,20)}<b style={{fontSize:13.5,color:"#fff",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t2||""}</b></span></span>
         {stOf(k)!==Infinity&&<span style={{fontSize:11.5,fontWeight:800,color:"#cbd5e1",flexShrink:0}}>{new Date(stOf(k)).toLocaleTimeString("fr-CA",{hour:"2-digit",minute:"2-digit"})}</span>}
         {done&&<span style={{marginLeft:"auto",fontSize:10.5,fontWeight:900,color:"#9ca3af",background:"rgba(255,255,255,.08)",border:"1px solid rgba(255,255,255,.12)",padding:"3px 7px",borderRadius:6,letterSpacing:.4}}>TERMINÉ</span>}<span style={{marginLeft:done?6:"auto",fontSize:11.5,fontWeight:800,color:gc[1],background:gc[2]+"26",padding:"3px 8px",borderRadius:7,whiteSpace:"nowrap",flexShrink:0}}>{M.length} pari{M.length>1?"s":""}</span><span style={{color:gc[1],display:"inline-flex",transform:!evOpenM.includes(k)?"none":"rotate(180deg)"}}><Ic n="down" s={12}/></span></div>
        {!!evOpenM.includes(k)&&maps.map(m=>{const MM=M.filter(a=>String(a.map||"?")===m);const teams=[];MM.forEach(a=>{const t=evTeams(a)[0]||"?";if(!teams.includes(t))teams.push(t);});return(
         <div key={m}>
          <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 14px",marginTop:4,background:"rgba(251,191,36,.08)",borderTop:"2px solid rgba(251,191,36,.45)",borderBottom:"1px solid rgba(251,191,36,.2)"}}><span style={{fontSize:12,fontWeight:900,color:"#fbbf24",letterSpacing:.8}}>MAP {m}</span><span style={{flex:1}}/><span style={{fontSize:10.5,color:"#6b7280",fontWeight:700}}>{MM.length}</span></div>
          {teams.map(t=>{const TT=MM.filter(a=>(evTeams(a)[0]||"?")===t);const byE=(x,y)=>(Number(y.edge)||0)-(Number(x.edge)||0);const K=TT.filter(a=>a.stat!=="headshots").sort(byE),H=TT.filter(a=>a.stat==="headshots").sort(byE);
           const sub=(l,n)=><div style={{display:"flex",alignItems:"center",gap:6,padding:"6px 14px 4px",fontSize:10.5,fontWeight:900,color:"#9ca3af",letterSpacing:.5}}>{LG(t,g,14)}<span>{String(t).toUpperCase()}</span><span style={{color:"#4b5563"}}>{n}</span></div>;
           return(<div key={t}>{sub("KILLS · HS",K.length+H.length)}{K.map(renderEv)}{H.map(renderEv)}</div>);})}
          <DuelAlerts teamLogos={teamLogos} allPlayers={allPlayers} teams={[t1,t2]} map={m} inline/>
         </div>);})}
       </div>);})}</div>);})()}
     </div>);});})()}
   </>}
  </div>}
 </div>;})());
}

export function suiviReglages(ctx){
 const {activeTourneys,allPlayers,autoBks,backingUp,backupAge,backupOpen,bankroll,bets,betsForDisplay,bkBal,bkCap,bkFlows,bkList,bkPhotos,bkrolls,bookmakers,curBk,deletedBets,downloadBackup,hiddenBKs,importJSON,loadTrash,mediaStore,pendingSync,quickUnits,restoreAuto,restoreBet,savedTourneys,season,setActiveTourneys,setBackupOpen,setBets,setBkCap,setBkFlows,setBkList,setBkPhotos,setBkrolls,setLineBets,setMediaStore,setQuickUnits,setSavedTourneys,setSeason,setShowCorbeille,setSupaModal,setTaxDeposits,showCorbeille,showToast,srvTrash,supaOk,syncing,taxDeposits,teamLogos,toggleHideBK,totalProfit,tourneyCal}=ctx;
 return (<>
 <SuiviLabel>BANKROLL</SuiviLabel>
 <BankrollManager bkrolls={bkrolls} setBkrolls={setBkrolls} season={season} setSeason={setSeason} bets={bets} bankroll={bankroll} quickUnits={quickUnits} setQuickUnits={setQuickUnits} bookmakers={bookmakers}
  taxTool={<TaxAccount deposits={taxDeposits} setDeposits={setTaxDeposits} profitUsd={totalProfit}/>}
  tools={{adj:<Adjustments bets={bets} setBets={setBets} bookmakers={bookmakers}/>,clean:<><BetDupes bets={bets} setBets={setBets} showToast={showToast}/><CleanupPanel bets={bets} setBets={setBets} allPlayers={allPlayers} tourneyCal={tourneyCal} showToast={showToast} onShowBets={(t,list)=>setLineBets({title:t,ids:new Set(list.map(b=>String(b.id)))})}/></>}}/>
 <SuiviLabel>ARGENT</SuiviLabel>
<BkFlows flows={bkFlows} setFlows={setBkFlows} bookmakers={bkList} bets={betsForDisplay} season={curBk?"all":season} cap={bkCap} setCap={setBkCap} bal={bkBal}/>

 <SuiviLabel>BOOKMAKERS</SuiviLabel>
 {/* ── Bookmakers ── */}
 <BookmarkersSection
  bookmakers={bkList} setBookmakers={setBkList}
  bkPhotos={bkPhotos} setBkPhotos={setBkPhotos}
  showToast={showToast}
  hiddenBKs={hiddenBKs} toggleHideBK={toggleHideBK} bets={betsForDisplay}
 />


 <SuiviLabel>CLUBS LIÉS ENTRE JEUX</SuiviLabel>
 <ClubLinks showToast={showToast}/>
 <SuiviLabel>NON RECONNUS</SuiviLabel>
 <BotUnmatched allPlayers={allPlayers} teamLogos={teamLogos} showToast={showToast}/>

 <SuiviLabel>DONNÉES & SAUVEGARDE</SuiviLabel>
 <div style={{marginBottom:8}}><SuiviHead n="cloud" color={supaOk?"#22C55E":"#a78bfa"} title="Cloud (Supabase)" sub={syncing?"Synchronisation…":supaOk?"Connecté"+(pendingSync>0?" · "+pendingSync+" en attente":""):"Non connecté"} open={false} onClick={()=>setSupaModal(true)}/></div>
 <div style={{marginBottom:8}}>
  <SuiviHead n="cloud" color={backupAge>=7?"#F59E0B":"#22C55E"} title="Sauvegarde sur le téléphone" sub={"Dernière : "+(backupAge>=999?"jamais":backupAge===0?"aujourd'hui":"il y a "+backupAge+" j")} open={backupOpen} onClick={()=>setBackupOpen(v=>!v)}
   right={backupAge>=14?<span style={{fontSize:11,fontWeight:800,color:"#111",background:"#F59E0B",padding:"3px 8px",borderRadius:8}}>À faire</span>:null}/>
  {backupOpen&&<div style={{...SV_BODY,display:"flex",flexDirection:"column",gap:8}}>
   
   <button onClick={downloadBackup} disabled={backingUp} style={{height:46,borderRadius:12,border:"none",background:"linear-gradient(135deg,#22C55E,#22C55E)",color:"#04130a",fontWeight:900,fontSize:14,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{backingUp?"Sauvegarde en cours…":"Télécharger la sauvegarde"}</button>
   <label style={{height:42,borderRadius:12,border:"1px solid #1F2937",background:"#0b1120",color:"#cbd5e1",fontWeight:700,fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
    Restaurer depuis un fichier
    <input type="file" accept=".json,application/json" style={{display:"none"}} onChange={e=>{if(e.target.files[0])importJSON(e.target.files[0]);e.target.value="";}}/>
   </label>
   
   <div style={{fontSize:12,fontWeight:800,color:"#cbd5e1",marginTop:6}}>Copies automatiques (sur ce téléphone, 1 par jour)</div>
   
   {autoBks.map(x=>(<div key={x.k} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",borderRadius:10,background:"#0b1120",border:"1px solid #1F2937"}}>
    <span style={{flex:1,fontSize:13,color:"#e5e7eb"}}>{new Date(x.at).toLocaleString("fr-CA",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})} · {x.n} paris</span>
    <button onClick={()=>{if(window.confirm("Restaurer les paris manquants depuis cette copie ?"))restoreAuto(x.k);}} style={{height:30,padding:"0 10px",borderRadius:8,border:"1px solid rgba(34,197,94,.35)",background:"rgba(34,197,94,.1)",color:"#22C55E",fontSize:12,fontWeight:800,cursor:"pointer"}}>Restaurer</button>
   </div>))}
  </div>}
 </div>
 <div style={{marginBottom:8}}>
 <SuiviHead n="trash" color="#EF4444" title="Corbeille & suppressions" sub={(srvTrash?srvTrash.length:deletedBets.length)+" pari(s) supprimé(s)"} open={showCorbeille} onClick={()=>{setShowCorbeille(v=>{if(!v)loadTrash();return !v;});}}/>
 {showCorbeille&&(
 <div style={{...SV_BODY,display:"flex",flexDirection:"column",gap:6}}>
 {(srvTrash||deletedBets).length===0&&(
 <div style={{textAlign:"center",color:"#4B5563",fontSize:12,padding:"16px 0"}}>Aucun pari supprimé</div>
 )}
 {(srvTrash||deletedBets).map((b,i)=>(
 <div key={b.id+"_"+i} style={{background:"#111827",border:"1px solid #1F2937",borderRadius:10,padding:"10px 13px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
 <div style={{flex:1,minWidth:0}}>
 <div style={{display:"flex",alignItems:"center",gap:6}}>
 <GameLogo game={b.game} size={13}/>
 <span style={{fontSize:13,fontWeight:700,color:"#9CA3AF"}}>{b.player}</span>
 <span style={{fontSize:11,color:"#6B7280"}}>— {b.description}</span>
 </div>
 <div style={{fontSize:10,color:"#4B5563",marginTop:2}}>@{b.odds} · {b.stake}$ · {b.bookmaker||"—"}</div>
 <div style={{fontSize:9,color:"#374151",marginTop:1}}>Supprimé {b.deletedAt?new Date(b.deletedAt).toLocaleString("fr-CA",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):""}</div>
 </div>
 <button onClick={async()=>{if(await restoreBet(b))showToast("Pari restauré","#22C55E");}} style={{padding:"6px 12px",background:"rgba(34,197,94,0.1)",border:"1px solid rgba(34,197,94,0.3)",borderRadius:7,color:"#22C55E",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'Inter',sans-serif",flexShrink:0}}>
 ↩ Restaurer
 </button>
 </div>
 ))}
 <div style={{marginTop:8}}><TourDeletePanel bets={bets} setBets={setBets} savedTourneys={savedTourneys} setSavedTourneys={setSavedTourneys} activeTourneys={activeTourneys} setActiveTourneys={setActiveTourneys} mediaStore={mediaStore} setMediaStore={setMediaStore} showToast={showToast}/></div>
 </div>
 )}
 </div>
 </>);
}

export function ecranSuivi(ctx){
 const {activeTourneys,addMenu,allPlayers,autoBks,backingUp,backupAge,backupOpen,bankroll,bets,betsForDisplay,bkBal,bkCap,bkFlows,bkList,bkPhotos,bkrolls,bookmakers,botSt,curBk,customClubs,deletedBets,downloadBackup,editP,editPForm,editPPhotoUrl,editPSaving,editTeam,entityEd,evAlerts,evErr,evFilter,evFocus,evGames,evHide,evIsNew,evLaunch,evLogo,evOddsFrom,evOpenAdd,evOpenM,evPick,evQuick,evRun,evRunning,evSel,evSetStatus,evSort,evTab,evTeams,evToBet,evTog,evVis,findPlayer,form,goBoard,hiddenBKs,importJSON,isMuted,loadTrash,mediaStore,pendingSync,players,quickUnits,restoreAuto,restoreBet,rosterGame,rosterHierarchy,rosterLeague,rosterOpen,rosterTeam,savedTourneys,season,setActiveTourneys,setAddMenu,setBackupOpen,setBets,setBkCap,setBkFlows,setBkList,setBkPhotos,setBkrolls,setCustomClubs,setEditP,setEditPForm,setEditPPhotoUrl,setEditPSaving,setEditTeam,setEntityEd,setEvFilter,setEvGames,setEvOpenM,setEvPick,setEvQuick,setEvSel,setEvSort,setEvTab,setLineBets,setMediaStore,setModalPlayer,setModalTourney,setPform,setPlayers,setQuickUnits,setRosterGame,setRosterLeague,setRosterOpen,setRosterTeam,setSavedTourneys,setSeason,setShowCorbeille,setSuiviOpen,setSuiviTab,setSupaModal,setTaxDeposits,setTeamLogoSaving,setTeamLogoUrl,setTeamLogos,setTourneyCal,settledFiltered,showCorbeille,showToast,srvTrash,suiviOpen,suiviTab,supaOk,syncing,taxDeposits,teamLogoSaving,teamLogoUrl,teamLogos,toggleHideBK,totalProfit,tourneyCal,unitValue}=ctx;
 return (<div className="view-enter" style={{paddingBottom:20}}>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",margin:"4px 2px 4px"}}>
 <div>
 <div style={{fontSize:28,fontWeight:800,color:"#f4f6fb",letterSpacing:-.8,lineHeight:1.05}}>Suivi</div>
 
 </div>
 <div style={{position:"relative"}}>
 <button onClick={()=>setAddMenu(v=>!v)}
 style={{display:"flex",alignItems:"center",gap:6,background:"#7c3aed",border:"none",borderRadius:12,padding:"10px 14px",color:"#fff",fontWeight:700,fontSize:13,fontFamily:"Inter,sans-serif",cursor:"pointer"}}>
 <Ic n="plus" s={14} w={2.6}/>Ajouter
 </button>
 {addMenu&&<><div onClick={()=>setAddMenu(false)} style={{position:"fixed",inset:0,zIndex:60}}/>
 <div style={{position:"absolute",right:0,top:"calc(100% + 6px)",zIndex:61,width:200,background:"#111827",border:"1px solid #1F2937",borderRadius:14,overflow:"hidden",boxShadow:"0 12px 40px rgba(0,0,0,.5)"}}>
  {[["users","Joueur",()=>{setPform({name:"",game:"LoL",league:"",role:"",team:""});setModalPlayer(true);}],["trophy","Club",()=>setEntityEd("club")],["wallet","Bookmaker",()=>setEntityEd("bk")]].map(([ic,l,fn],i)=>(
   <button key={l} onClick={()=>{setAddMenu(false);fn();}} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"13px 14px",background:"transparent",border:"none",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",color:"#eef1f7",fontSize:15,fontWeight:700,cursor:"pointer",textAlign:"left"}}><Ic n={ic} s={16} c="#c4b5fd"/>{l}</button>))}
 </div></>}
 </div>
 </div>
 {entityEd&&<EntityEditor kind={entityEd} onClose={()=>setEntityEd(null)} teamLogos={teamLogos} setTeamLogos={setTeamLogos} customClubs={customClubs} setCustomClubs={setCustomClubs} bkPhotos={bkPhotos} setBkPhotos={setBkPhotos} bookmakers={bkList} setBookmakers={setBkList} showToast={showToast}/>}

 <div style={{display:"flex",gap:4,padding:3,borderRadius:12,background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.06)",margin:"10px 0 6px"}}>
 {[["suivi","Suivi"],["reglages","Réglages"]].map(([k,l])=><button key={k} onClick={()=>setSuiviTab(k)} style={{flex:1,height:38,borderRadius:9,border:"none",background:suiviTab===k?"#7c3aed":"transparent",color:suiviTab===k?"#fff":"#9ca3af",fontWeight:800,fontSize:14,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}</button>)}
 </div>
 {suiviTab==="suivi"&&<>
 {(()=>{const nAct=["CS2","Dota2","LoL","Valorant"].filter(g=>{const t=activeTourneys[g];return t&&t.name&&!(t.end&&new Date(t.end)<new Date());}).length;const nEv=evAlerts.filter(evVis).length;
  const go=k=>{setSuiviOpen(s=>({...s,[k]:true}));setTimeout(()=>{const el=document.getElementById("sv-"+k);if(el){const y=el.getBoundingClientRect().top+window.scrollY-66;window.scrollTo({top:y,behavior:"smooth"});}},60);};
  const It=[["tournois","trophy","Tournois","#fbbf24",nAct||null],["roster","users","Joueurs","#a78bfa",null],["ev","bolt","Bot EV","#22C55E",nEv||null],["res","list","Résultats","#60A5FA",null]];
  return <div style={{position:"sticky",top:0,zIndex:40,margin:"0 -14px 10px",padding:"8px 14px",background:"rgba(11,18,32,.88)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",borderBottom:"1px solid rgba(255,255,255,.05)"}}>
   <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6}}>{It.map(([k,ic,l,c,n])=>{const on=!!suiviOpen[k];return <button key={k} onClick={()=>go(k)} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,height:34,padding:"0 6px",borderRadius:17,minWidth:0,border:"1px solid "+(on?c+"66":"rgba(255,255,255,.08)"),background:on?c+"1a":"rgba(255,255,255,.03)",color:on?"#fff":"#aeb6c6",fontSize:12.5,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",overflow:"hidden",fontFamily:"Inter,sans-serif"}}>
    <Ic n={ic} s={14} c={c} w={2.2}/>{l}{n!=null&&<span style={{minWidth:18,height:18,padding:"0 5px",borderRadius:9,background:c+"2e",color:c,fontSize:11,fontWeight:800,display:"inline-flex",alignItems:"center",justifyContent:"center"}}>{n}</span>}</button>;})}</div></div>;})()}
 {/* TOURNOIS ACTIFS */}
 <div id="sv-tournois" style={{marginBottom:8,scrollMarginTop:66}}>
 <SuiviHead n="trophy" color="#fbbf24" title="Tournois actifs" open={suiviOpen.tournois} onClick={()=>setSuiviOpen(s=>({...s,tournois:!s.tournois}))}
  sub={(()=>{const act=["CS2","Dota2","LoL","Valorant"].map(g=>activeTourneys[g]).filter(t=>t&&t.name&&!(t.end&&new Date(t.end)<new Date()));return act.length?act.map(t=>t.name).join(" · "):"Aucun";})()}/>
 {suiviOpen.tournois&&<div style={{...SV_BODY,padding:"4px 0"}}>
 {["CS2","Dota2","LoL","Valorant"].map((game,gi)=>{
 const t=activeTourneys[game];
 const cfg=GAME_CFG[game]||{};
 const isExpired=t&&t.end&&new Date(t.end)<new Date();
 const saved=savedTourneys[game]||[];
 const hasActive=t&&t.name&&!isExpired;
 return(
 <div key={game} style={{padding:"10px 14px",borderTop:gi?"1px solid "+SV.line:"none"}}>
 <div style={{display:"flex",alignItems:"center",gap:10}}>
 <span style={{width:28,height:28,borderRadius:8,overflow:"hidden",flexShrink:0,background:"rgba(255,255,255,.04)"}}><GameLogo game={game} size={28}/></span>
 <div style={{flex:1,minWidth:0,position:"relative"}}>
 <div style={{fontSize:11,fontWeight:700,color:cfg.accent||"#A78BFA",marginBottom:2}}>{game}</div>
 <div style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}>
 {hasActive&&(()=>{const u=tourLogoSrc(t.name);return u?<img src={u} alt="" style={{width:18,height:18,objectFit:"contain",flexShrink:0,borderRadius:3}}/>:null;})()}
 <select value={hasActive?t.name:""}
 onChange={e=>{const val=e.target.value;if(!val){setActiveTourneys(prev=>{const n={...prev};delete n[game];return n;});}else{setActiveTourneys(prev=>({...prev,[game]:{name:val,end:"",start:new Date().toISOString()}}));}}}
 style={{width:"100%",background:"transparent",border:"none",padding:0,color:hasActive?"#eef1f7":"#5b6478",fontWeight:hasActive?600:500,fontSize:14,fontFamily:"Inter,sans-serif",outline:"none",cursor:"pointer",textOverflow:"ellipsis"}}>
 <option value="">Aucun</option>
 {[...new Set([...(t&&t.name?[t.name]:[]),...saved])].map(x=><option key={x} value={x}>{x}</option>)}
 </select>
 </div>
 </div>
 {hasActive&&<span style={{display:"flex",alignItems:"center",gap:5,fontSize:11,fontWeight:700,color:"#34d399",background:"rgba(52,211,153,.1)",padding:"3px 8px",borderRadius:20,flexShrink:0}}><span style={{width:6,height:6,borderRadius:3,background:"#34d399"}}/>Actif{t.end?" · "+new Date(t.end).toLocaleDateString("fr-CA",{day:"numeric",month:"short"}):""}</span>}
 {isExpired&&<span style={{fontSize:11,fontWeight:700,color:"#EF4444",background:"rgba(239,68,68,.1)",padding:"3px 8px",borderRadius:20,flexShrink:0}}>Expiré</span>}
 {hasActive&&<button title="Retirer" onClick={()=>setActiveTourneys(prev=>{const n={...prev};delete n[game];return n;})}
 style={{width:30,height:30,borderRadius:9,border:"1px solid "+SV.line,background:"transparent",color:"#8b93a7",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Ic n="x" s={13}/></button>}
 <button title="Ajouter un tournoi" onClick={()=>setModalTourney(game)}
 style={{width:30,height:30,borderRadius:9,border:"none",background:"rgba(124,58,237,.15)",color:"#c4b5fd",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Ic n="plus" s={14} w={2.6}/></button>
 </div>
 </div>
 );
 })}
 </div>}
 </div>

 <div id="sv-roster" style={{marginBottom:8}}><SuiviHead n="users" color="#a78bfa" title="Joueurs & tournois" sub={Object.keys(allPlayers).length+" joueurs"} open={!!suiviOpen.roster} onClick={()=>setSuiviOpen(s=>({...s,roster:!s.roster}))}/></div>
 {suiviOpen.roster&&<div style={{paddingLeft:6,borderLeft:"2px solid rgba(167,139,250,.25)",marginBottom:8}}>
 {/* ── Edit roster ── */}
 <RosterEditor
  mediaStore={mediaStore} setMediaStore={setMediaStore} tourneyCal={tourneyCal} setTourneyCal={setTourneyCal} savedTourneys={savedTourneys}
  players={players} setPlayers={setPlayers} allPlayers={allPlayers}
  bets={settledFiltered}
  rosterOpen={rosterOpen} setRosterOpen={setRosterOpen}
  rosterGame={rosterGame} setRosterGame={setRosterGame}
  rosterLeague={rosterLeague} setRosterLeague={setRosterLeague}
  rosterTeam={rosterTeam} setRosterTeam={setRosterTeam}
  editP={editP} setEditP={setEditP}
  editPForm={editPForm} setEditPForm={setEditPForm}
  editPPhotoUrl={editPPhotoUrl} setEditPPhotoUrl={setEditPPhotoUrl}
  editPSaving={editPSaving} setEditPSaving={setEditPSaving}
  editTeam={editTeam} setEditTeam={setEditTeam}
  teamLogoUrl={teamLogoUrl} setTeamLogoUrl={setTeamLogoUrl}
  teamLogoSaving={teamLogoSaving} setTeamLogoSaving={setTeamLogoSaving}
  rosterHierarchy={rosterHierarchy} showToast={showToast}
  teamLogos={teamLogos} setTeamLogos={setTeamLogos}
  customClubs={customClubs} setCustomClubs={setCustomClubs}
  setBets={setBets} supaPushBets={supaPushBets}
 />

 <TourneyLogos {...(()=>{const m={},st={};const add=(g,n)=>{(m[g]=m[g]||new Set()).add(n);};bets.forEach(b=>{if(!b.game)return;
   if(b.tournament)add(b.game,b.tournament);if(b.league&&(b.game==="LoL"||b.game==="Valorant"))add(b.game,b.league);
   if(b.status==="won"||b.status==="lost")[b.tournament,b.league].filter(Boolean).forEach(n=>{const k=b.game+"||"+n;const x=st[k]||(st[k]={w:0,l:0});b.status==="won"?x.w++:x.l++;});});
   const o={};Object.keys(m).forEach(g=>o[g]=[...m[g]]);return {leagues:o,stats:st};})()}
  mediaStore={mediaStore} setMediaStore={setMediaStore}
  showToast={showToast} activeTourneys={activeTourneys}
  savedTourneys={savedTourneys}
  onDeleteTourney={(game,name)=>{const n=bets.filter(b=>b.game===game&&(b.tournament===name||b.league===name)).length;
   if(!window.confirm("Supprimer « "+name+" » ("+game+") ?\n"+(n?n+" pari(s) perdront ce nom (les paris restent).":"Aucun pari lié.")))return;
   setSavedTourneys(p=>{const x={...(p||{})};x[game]=(x[game]||[]).filter(t=>t!==name);return x;});
   if(activeTourneys[game]&&activeTourneys[game].name===name)setActiveTourneys(p=>{const x={...p};delete x[game];return x;});
   const k="tourney_"+game+"_"+name;if(mediaStore[k]){const st={...mediaStore};delete st[k];setMediaStore(st);}
   if(n)setBets(prev=>prev.map(b=>{if(b.game!==game)return b;let nb=b;if(b.tournament===name)nb={...nb,tournament:"",updatedAt:Date.now()};if(b.league===name)nb={...nb,league:"",updatedAt:Date.now()};return nb;}));
   showToast(name+" supprimé","#EF4444");}}
 />


 </div>}
 {suiviBotEV({allPlayers,bets,botSt,evAlerts,evErr,evFilter,evFocus,evGames,evHide,evIsNew,evLaunch,evLogo,evOddsFrom,evOpenM,evPick,evRun,evRunning,evSel,evSetStatus,evSort,evTab,evTeams,evTog,evVis,form,goBoard,isMuted,setEvFilter,setEvGames,setEvOpenM,setEvPick,setEvQuick,setEvSel,setEvSort,setEvTab,setSuiviOpen,suiviOpen,teamLogos,unitValue})}
 <div id="sv-res" style={{marginBottom:8}}><SuiviHead n="list" color="#60A5FA" title="Résultats" open={suiviOpen.res} onClick={()=>setSuiviOpen(s=>({...s,res:!s.res}))}/>
  {suiviOpen.res&&<div style={{...SV_BODY,padding:0}}><ResultsTab allPlayers={allPlayers} teamLogos={teamLogos} bets={bets} setBets={setBets} tours={(()=>{const o={};["CS2","Dota2","LoL","Valorant"].forEach(g=>{const n=[];const add=x=>{if(x&&!n.includes(x))n.push(x);};add(activeTourneys&&activeTourneys[g]&&activeTourneys[g].name);((savedTourneys||{})[g]||[]).forEach(add);(tourneyCal||[]).forEach(t=>{if(t&&GNORM(t.game||"")===g)add(t.name);});o[g]=n;});return o;})()}/></div>}</div>
 {evSel&&evSel.length>0&&!evQuick&&<div style={{position:"fixed",left:12,right:12,bottom:"calc(92px + env(safe-area-inset-bottom))",zIndex:590,display:"flex",justifyContent:"center"}}>
  <div style={{width:"100%",maxWidth:500,display:"flex",gap:8,padding:8,borderRadius:16,background:"#1F2937",border:"1px solid rgba(124,58,237,.5)",boxShadow:"0 12px 40px rgba(0,0,0,.6)"}}>
   <button onClick={()=>setEvSel(evAlerts.filter(a=>evFilter==="all"||evIsNew(a)).map(a=>a.key))} style={{height:44,padding:"0 12px",borderRadius:11,border:"1px solid rgba(255,255,255,.12)",background:"transparent",color:"#cbd5e1",fontWeight:800,fontSize:13,cursor:"pointer"}}>Tout</button>
   <button onClick={()=>setEvQuick({multi:evAlerts.filter(a=>evSel.includes(a.key)),bk:form.bookmaker||"",stake:String(Math.round(unitValue))})} style={{flex:1,height:44,borderRadius:11,border:"none",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",color:"#fff",fontWeight:900,fontSize:14.5,cursor:"pointer"}}>Ajouter {evSel.length} bet{evSel.length>1?"s":""}</button>
  </div></div>}
 {evQuick&&evQuick.multi&&(()=>{const M=evQuick.multi;const ok=evQuick.bk&&parseFloat(evQuick.stake)>0&&M.length;
  return <div onClick={()=>setEvQuick(null)} style={{position:"fixed",inset:0,zIndex:600,background:"rgba(0,0,0,.7)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
   <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,background:"#111827",borderRadius:"20px 20px 0 0",padding:"14px 16px calc(96px + env(safe-area-inset-bottom))",maxHeight:"88vh",overflowY:"auto",boxSizing:"border-box"}}>
    <div style={{width:36,height:4,borderRadius:2,background:"#374151",margin:"0 auto 12px"}}/>
    <div style={{fontSize:17,fontWeight:900,color:"#fff"}}>{M.length} bets · même bookmaker et mise</div>
    <div style={{marginTop:10,borderRadius:12,background:"#0B1220",border:"1px solid rgba(255,255,255,.05)",maxHeight:220,overflowY:"auto"}}>
     {M.map(a=><div key={a.key} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",borderTop:"1px solid rgba(255,255,255,.04)",fontSize:12.5,color:"#cbd5e1"}}>
      <GameLogo game={({"League of Legends":"LoL","Dota 2":"Dota2"})[a.game]||a.game} size={18}/>
      <span style={{flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><b style={{color:"#fff"}}>{a.player}</b> · Map {a.map} · {a.side==="over"?"O":"U"} {a.book_line}</span>
      <b style={{color:"#fff"}}>@{a.book_odds}</b>
      <button onClick={()=>setEvQuick(q=>({...q,multi:q.multi.filter(x=>x.key!==a.key)}))} style={{border:"none",background:"transparent",color:"#EF4444",fontSize:15,cursor:"pointer"}}>×</button></div>)}
    </div>
    <div style={{fontSize:12,fontWeight:800,color:"#9ca3af",margin:"12px 0 6px"}}>Bookmaker</div>
    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{bookmakers.filter(b=>!hiddenBKs.has(b)).map(b=>{const on=evQuick.bk===b;const lg=BK_LOGOS[b]||bkPhotos[b];return(
     <button key={b} onClick={()=>setEvQuick(q=>({...q,bk:b}))} style={{display:"flex",alignItems:"center",gap:6,height:36,padding:"0 11px",borderRadius:10,border:"1px solid "+(on?"#7C3AED":"#1F2937"),background:on?"rgba(124,58,237,.2)":"transparent",color:on?"#fff":"#9CA3AF",fontWeight:800,fontSize:13,cursor:"pointer"}}>{lg&&<img src={lg} alt="" style={{width:16,height:16,objectFit:"contain",borderRadius:4}}/>}{b}</button>);})}</div>
    <div style={{fontSize:12,fontWeight:800,color:"#9ca3af",margin:"12px 0 6px"}}>Mise par bet ($)</div>
    <div style={{display:"flex",gap:6}}>
     <input inputMode="decimal" value={evQuick.stake} onChange={e=>setEvQuick(q=>({...q,stake:e.target.value}))} style={{width:96,height:42,borderRadius:11,border:"1px solid #1F2937",background:"#0B1220",color:"#fff",fontSize:17,fontWeight:800,padding:"0 10px",boxSizing:"border-box"}}/>
     {quickUnits.map(u=><button key={u} onClick={()=>setEvQuick(q=>({...q,stake:String(Math.round(unitValue*u*100)/100)}))} style={{flex:1,height:42,borderRadius:10,border:"1px solid #1F2937",background:"transparent",color:"#cbd5e1",fontWeight:800,fontSize:13,cursor:"pointer"}}>{u}u</button>)}
    </div>
    <button disabled={!ok} onClick={()=>{M.forEach((a,i)=>evToBet(a,evQuick.bk,evQuick.stake,a.book_odds,"Map "+(a.map||1),i,true));showToast(M.length+" paris ajoutés · "+evQuick.bk,"#22C55E");setEvQuick(null);setEvSel(null);}}
     style={{width:"100%",marginTop:14,height:52,borderRadius:14,border:"none",background:ok?"linear-gradient(135deg,#22C55E,#16a34a)":"rgba(255,255,255,.06)",color:ok?"#05231A":"#6b7280",fontWeight:900,fontSize:16,cursor:ok?"pointer":"default"}}>{ok?"Ajouter "+M.length+" bets · "+evQuick.stake+"$ chacun · total "+(Math.round(parseFloat(evQuick.stake)*M.length*100)/100)+CURS():"Choisis bookmaker et mise"}</button>
   </div></div>;})()}
 {evQuick&&!evQuick.multi&&(()=>{const a=evQuick.a;const hs=a.stat==="headshots";const W=hs?"Headshots":"Kills";const st=parseFloat(evQuick.stake);const ok=evQuick.bk&&st>0;
  const G=({"League of Legends":"LoL","Dota 2":"Dota2"})[a.game]||a.game;const [t1,t2]=evTeams(a);
  const pl=findPlayer(a.player,a.game)||{};const photo=pl.photo_url||pl.avatar_url;const odds=Number(a.book_odds);
  const gain=st>0?Math.round(st*(odds-1)*100)/100:null;
  const F={fontFamily:"Inter,system-ui,sans-serif",fontVariantNumeric:"tabular-nums"};
  const muted="#8a93a3",line="rgba(255,255,255,.08)",surf="#151a23";
  const Logo=({t})=>{const u=evLogo(t,a.game);return u?<img src={u} alt="" style={{width:16,height:16,objectFit:"contain"}}/>:null;};
  const Sec=({children})=><div style={{fontSize:12,fontWeight:600,color:muted,margin:"18px 0 8px"}}>{children}</div>;
  return <div onClick={()=>setEvQuick(null)} style={{position:"fixed",inset:0,zIndex:600,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
   <div onClick={e=>e.stopPropagation()} role="dialog" aria-label="Ajouter le pari" style={{...F,width:"100%",maxWidth:440,background:"#0e1218",borderRadius:"20px 20px 0 0",borderTop:"1px solid "+line,padding:"8px 18px calc(92px + env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
    <div style={{width:36,height:4,borderRadius:2,background:"rgba(255,255,255,.14)",margin:"0 auto 14px"}}/>
    <div style={{display:"flex",alignItems:"center",gap:8,fontSize:12.5,fontWeight:500,color:muted}}>
     <span style={{width:16,height:16,borderRadius:4,overflow:"hidden",display:"inline-flex"}}><GameLogo game={G} size={16}/></span>
     <Logo t={t1}/><span style={{color:"#d1d5db"}}>{teamAbbr(t1)}</span><span>vs</span><Logo t={t2}/><span style={{color:"#d1d5db"}}>{t2?teamAbbr(t2):""}</span>
     <span style={{flex:1}}/>
     <button onClick={()=>setEvQuick(null)} aria-label="Fermer" style={{width:30,height:30,borderRadius:8,border:"none",background:"transparent",color:muted,cursor:"pointer",fontSize:18,lineHeight:1}}>×</button>
    </div>
    <div style={{display:"flex",alignItems:"center",gap:14,marginTop:12}}>
     <div style={{width:56,height:56,borderRadius:12,overflow:"hidden",background:surf,border:"1px solid "+line,flexShrink:0,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
      {photo?<img src={photo} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:<span style={{alignSelf:"center",fontSize:20,fontWeight:700,color:muted}}>{(a.player||"?")[0].toUpperCase()}</span>}</div>
     <div style={{flex:1,minWidth:0}}>
      <div style={{fontSize:20,fontWeight:700,color:"#f3f4f6",letterSpacing:-.2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.player}</div>
      <div style={{fontSize:13,color:muted,marginTop:2}}>{[pl.team,pl.role].filter(Boolean).join(" · ")||teamAbbr(t1)}</div>
     </div>
    </div>
    <div style={{marginTop:16,borderRadius:14,background:surf,border:"1px solid "+line}}>
     <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 14px 12px"}}>
      <div style={{flex:1,minWidth:0}}>
       <div style={{fontSize:16,fontWeight:600,color:"#f3f4f6"}}>{a.side==="over"?"Over":"Under"} {a.book_line} {W}</div>
       <div style={{fontSize:12.5,color:muted,marginTop:3}}>Map {a.map||"?"}{a.start?" · "+new Date(a.start).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):""}</div>
      </div>
      <div style={{minWidth:64,textAlign:"center",padding:"8px 12px",borderRadius:10,background:"rgba(255,255,255,.06)",fontSize:18,fontWeight:700,color:"#fff"}}>{odds.toFixed(2)}</div>
     </div>
     <div style={{display:"flex",borderTop:"1px solid "+line,fontSize:12.5,color:muted}}>
      {[["PrizePicks",a.pp_line+" · "+String(a.pp_maps||"").replace("Map ","M")],["Écart","+"+a.edge],["ML",a.team_ml?Number(a.team_ml).toFixed(2):"—"]].map(([l,v],i)=>
       <div key={l} style={{flex:1,padding:"9px 12px",borderLeft:i?"1px solid "+line:"none"}}><div>{l}</div><div style={{color:"#e5e7eb",fontWeight:600,marginTop:2}}>{v}</div></div>)}
     </div>
    </div>
    <Sec>Bookmaker</Sec>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8}}>{bookmakers.filter(b=>!hiddenBKs.has(b)).map(b=>{const on=evQuick.bk===b;const lg=BK_LOGOS[b]||bkPhotos[b];return(
     <button key={b} onClick={()=>setEvQuick(q=>({...q,bk:b}))} aria-pressed={on} title={b} style={{...F,height:56,borderRadius:12,border:"1px solid "+(on?"#f3f4f6":line),background:on?"rgba(255,255,255,.06)":"transparent",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4,color:on?"#f3f4f6":muted,fontSize:11,fontWeight:500}}>
      {lg?<img src={lg} alt="" style={{width:22,height:22,objectFit:"contain",borderRadius:6}}/>:null}<span style={{maxWidth:"90%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b}</span></button>);})}</div>
    <Sec>Mise</Sec>
    <div style={{display:"flex",alignItems:"center",height:52,borderRadius:12,border:"1px solid "+line,background:surf,padding:"0 14px"}}>
     <input inputMode="decimal" aria-label="Mise" value={evQuick.stake} onChange={e=>setEvQuick(q=>({...q,stake:e.target.value}))} placeholder="0" style={{...F,flex:1,minWidth:0,border:"none",outline:"none",background:"transparent",color:"#f3f4f6",fontSize:20,fontWeight:600}}/>
     <span style={{color:muted,fontSize:15}}>$</span>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8,marginTop:8}}>{[...new Set(quickUnits.map(u=>Math.round(unitValue*u)))].slice(0,4).map(n=>{const on=evQuick.stake===String(n);return <button key={n} onClick={()=>setEvQuick(q=>({...q,stake:String(n)}))} style={{...F,height:36,borderRadius:10,border:"1px solid "+(on?"#f3f4f6":line),background:on?"rgba(255,255,255,.06)":"transparent",color:on?"#f3f4f6":"#c5cad3",fontSize:13,fontWeight:500,cursor:"pointer"}}>{n} {CUR}</button>;})}</div>
    <div style={{display:"flex",justifyContent:"space-between",marginTop:14,fontSize:13,color:muted}}><span>Gain potentiel</span><span style={{color:gain?"#f3f4f6":muted,fontWeight:600}}>{gain?"+"+gain.toFixed(2)+" "+CUR:"—"}</span></div>
    <button disabled={!ok} onClick={()=>{evToBet(a,evQuick.bk,evQuick.stake,a.book_odds,"Map "+(a.map||1));setEvQuick(null);}} style={{...F,width:"100%",marginTop:14,height:52,borderRadius:12,border:"none",background:ok?"#22c55e":"rgba(255,255,255,.06)",color:ok?"#052e14":"#6b7280",fontWeight:600,fontSize:15.5,cursor:ok?"pointer":"default"}}>
     {ok?"Ajouter le pari · "+evQuick.stake+" "+CUR:"Choisis un bookmaker et une mise"}</button>
    <button onClick={()=>{const x=evQuick.a;setEvQuick(null);evOpenAdd(x);}} style={{...F,width:"100%",marginTop:8,height:40,border:"none",background:"transparent",color:muted,fontSize:13,fontWeight:500,cursor:"pointer"}}>Modifier les détails</button>
   </div></div>;})()}


 </>}
 {suiviTab==="reglages"&&suiviReglages({activeTourneys,allPlayers,autoBks,backingUp,backupAge,backupOpen,bankroll,bets,betsForDisplay,bkBal,bkCap,bkFlows,bkList,bkPhotos,bkrolls,bookmakers,curBk,deletedBets,downloadBackup,hiddenBKs,importJSON,loadTrash,mediaStore,pendingSync,quickUnits,restoreAuto,restoreBet,savedTourneys,season,setActiveTourneys,setBackupOpen,setBets,setBkCap,setBkFlows,setBkList,setBkPhotos,setBkrolls,setLineBets,setMediaStore,setQuickUnits,setSavedTourneys,setSeason,setShowCorbeille,setSupaModal,setTaxDeposits,showCorbeille,showToast,srvTrash,supaOk,syncing,taxDeposits,teamLogos,toggleHideBK,totalProfit,tourneyCal})}



 </div>);
}
