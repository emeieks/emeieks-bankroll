// Fiche joueur et modification
import React, { useEffect, useMemo, useState } from "react";
import { GAME_CFG, ROLES_BY_GAME } from "../donnees/reglages.js";
import { CUR, GNORM, _maxDe, _minDe, cutNorm, fmtM, localYMD, psAgg } from "../logique/calculs.js";
import { cloudDb } from "../donnees/supabase.js";
import { AVATARS_BUCKET, _CUSTOM_CLUBS, removeWhiteBgBlob, supaUploadPhoto, supaUploadPhotoFromUrl } from "../donnees/photos.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { BET_ALIAS, LeagueLogo, capName, definir_BET_ALIAS, openClubSheet, openTourSheet, useLogoColor } from "../composants/logos.jsx";
import { stakeAdvice } from "../logique/simulation.js";
import { readClipboardImage, svgToPng } from "../composants/saisie.jsx";
import { LeagueSelect } from "../clubs/Clubs.jsx";
import { PlayerChamps } from "../stats/Champions.jsx";

export function AdviceChip({bets,game,hs,ou,edge,odds,bk,perMap,onPick,cur}){const a=useMemo(()=>stakeAdvice(bets,{game,hs,ou,edge,odds,bk,perMap}),[bets,game,hs,ou,edge,odds,bk,perMap]);const on=parseFloat(cur)===a.stake;
 return(<button type="button" onClick={()=>onPick(a.stake)} style={{width:"100%",display:"flex",alignItems:"center",gap:8,padding:"8px 10px",margin:"6px 0 8px",borderRadius:10,border:"1px solid "+(on?"rgba(34,197,94,.5)":"rgba(167,139,250,.35)"),background:on?"rgba(34,197,94,.1)":"rgba(124,58,237,.1)",color:"#e5e7eb",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
  <b style={{fontSize:15,color:on?"#22C55E":"#c4b5fd"}}>{String(a.stake).replace(".",",")} {CUR}</b>
  <span style={{flex:1,fontSize:11.5,color:"#9ca3af"}}>{a.stake===0?"EV négatif : passe":"Mise conseillée"} · {a.label}{a.roi!=null?" · "+(a.ev?"EV ":"ROI ")+(a.roi>=0?"+":"")+a.roi.toFixed(1)+" % sur "+a.n:""}</span>
  <span style={{fontSize:11.5,fontWeight:800,color:on?"#22C55E":"#a78bfa"}}>{on?"✓":"Appliquer"}</span></button>);}

export function PSStat({label,value,color,sub}){
 return(
  <div style={{flex:"1 1 0",minWidth:0,textAlign:"center",padding:"4px 2px"}}>
   <div style={{fontSize:11,fontWeight:700,color:"#8b93a7",letterSpacing:0,textTransform:"none"}}>{label}</div>
   <div style={{fontSize:22,fontWeight:800,color:color||"#f4f6fb",letterSpacing:-.6,marginTop:4,fontVariantNumeric:"tabular-nums",whiteSpace:"nowrap"}}>{value}</div>
   {sub&&<div style={{fontSize:11,color:"#6b7489",marginTop:2}}>{sub}</div>}
  </div>
 );
}

export function PlayerSheet({name,player,bets,teamLogos,allPlayers={},activeTourneys={},onClose,onSaved,showToast}){
 const [edit,setEdit]=useState(false);
 const [period,setPeriod]=useState("all");
 const key=(name||"").toLowerCase().trim();
 const p=player||{name};
 const game=p.game||(bets.find(b=>(b.player||"").toLowerCase().trim()===key)||{}).game||"";
 const cfg=GAME_CFG[game]||{accent:"#A78BFA"};
 const acc=cfg.accent||"#A78BFA";
 const teamLogo=(p.team&&teamLogos[p.team+"__"+game])||p.team_logo_url||null;
 const photo=p.photo_url||p.avatar_url||(p.avatar_file?AVATARS_BUCKET+encodeURIComponent(p.avatar_file):null);
 const mine=useMemo(()=>bets.filter(b=>(b.player||"").toLowerCase().trim()===key).sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||""))),[bets,key]);
 const all=psAgg(mine);
 const cutoff=(()=>{const d=new Date();d.setDate(d.getDate()-30);return localYMD(d);})();
 const last30=psAgg(mine.filter(b=>String(b.datetime||"").slice(0,10)>=cutoff));
 const pending=mine.filter(b=>b.status==="pending");
 const over=psAgg(mine.filter(b=>b.overUnder==="Over"));
 const under=psAgg(mine.filter(b=>b.overUnder==="Under"));
 const byMap={};mine.forEach(b=>{const k=b.mapTag||"Sans map";(byMap[k]=byMap[k]||[]).push(b);});
 const byLine={};mine.forEach(b=>{const m=/(\d+(?:\.\d+)?)\s+(Kills|Headshots)/.exec(b.description||"");if(!m)return;const k=(b.overUnder||"")+" "+m[1]+" "+m[2];(byLine[k]=byLine[k]||[]).push(b);});
 // Courbe du profit cumulé
 const pts=(()=>{let r=0;return [...mine].filter(b=>b.status!=="pending").reverse().map(b=>(r+=b.profit||0));})();
 const money=v=>fmtM(v);
 const pc=v=>v>0?"#22C55E":v<0?"#EF4444":"#9CA3AF";
 const displayName=p.name||name;

 useEffect(()=>{const k=e=>{if(e.key==="Escape")onClose();};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[onClose]);

 const Spark=()=>{
  if(pts.length<2)return null;
  const W=300,H=56,min=_minDe(pts,0),max=_maxDe(pts,0),rg=max-min||1;
  const x=i=>i/(pts.length-1)*W,y=v=>H-4-(v-min)/rg*(H-8);
  const d="M"+pts.map((v,i)=>x(i).toFixed(1)+","+y(v).toFixed(1)).join(" L");
  const col=pts[pts.length-1]>=0?"#22C55E":"#EF4444";
  return(<svg viewBox={"0 0 "+W+" "+H} width="100%" height={H} preserveAspectRatio="none" style={{display:"block"}}>
   <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="rgba(255,255,255,.12)" strokeDasharray="3,5"/>
   <path d={d} fill="none" stroke={col} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
  </svg>);
 };

 const Table=({title,groups})=>{
  const rows=Object.entries(groups).map(([k,l])=>[k,psAgg(l)]).filter(([,s])=>s.n>0).sort((a,b)=>b[1].n-a[1].n);
  if(!rows.length)return null;
  return(
   <div style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,overflow:"hidden",marginBottom:10}}>
    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 44px 54px 54px 70px",gap:6,padding:"11px 14px 8px",fontSize:11,fontWeight:700,color:"#6b7489",letterSpacing:.4}}>
     <span>{title}</span><span style={{textAlign:"right"}}>PARIS</span><span style={{textAlign:"right"}}>RÉUS.</span><span style={{textAlign:"right"}}>ROI</span><span style={{textAlign:"right"}}>Profit</span>
    </div>
    {rows.map(([k,s])=>(
     <div key={k} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 44px 54px 54px 70px",gap:6,padding:"10px 14px",borderTop:"1px solid rgba(255,255,255,.05)",fontSize:13,alignItems:"center"}}>
      <span style={{color:"#e5e7eb",fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{k}</span>
      <span style={{textAlign:"right",color:"#9ca3af"}}>{s.n}</span>
      <span style={{textAlign:"right",color:s.wr>=55?"#22C55E":s.wr<45?"#EF4444":"#cbd5e1",fontWeight:700}}>{s.wr.toFixed(0)}%</span>
      <span style={{textAlign:"right",color:pc(s.roi),fontWeight:600}}>{(s.roi>=0?"+":"")+s.roi.toFixed(0)}%</span>
      <span style={{textAlign:"right",color:pc(s.profit),fontWeight:800}}>{money(s.profit)}</span>
     </div>
    ))}
   </div>
  );
 };

 return(
  <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:450,background:"rgba(0,0,0,.72)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",overflowY:"auto",animation:"overlayIn .2s ease"}}>
   <div onClick={e=>e.stopPropagation()} style={{maxWidth:760,margin:"0 auto",minHeight:"100%",background:"#0B1220",boxShadow:"0 0 60px rgba(0,0,0,.6)"}}>

    {/* ── BANNIÈRE ── */}
    <PlayerBanner name={displayName} photo={photo} role={p.role} game={game} team={p.team} league={p.league} logo={teamLogo} profit={all.n?all.profit:null} onTeam={p.team?()=>{onClose();openClubSheet(p.team,game);}:null}>
     <div style={{position:"absolute",top:12,left:12,right:12,display:"flex",justifyContent:"space-between",zIndex:3}}>
      <button onClick={onClose} aria-label="Fermer" style={{width:36,height:36,borderRadius:18,border:"none",background:"rgba(0,0,0,.4)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={16} w={2.6}/></button>
      <button onClick={()=>setEdit(true)} aria-label="Modifier le joueur" title="Modifier club, position, photos" style={{height:36,padding:"0 14px",borderRadius:18,border:"none",background:"rgba(0,0,0,.4)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",gap:7,fontSize:13,fontWeight:700,fontFamily:"Inter,sans-serif"}}>
       <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
       Modifier
      </button>
     </div>
    </PlayerBanner>

    {/* ── STATS ── */}
    <div style={{padding:"14px 14px 30px"}}>
     {!player&&<div style={{fontSize:12,color:"#fbbf24",background:"rgba(251,191,36,.08)",border:"1px solid rgba(251,191,36,.2)",borderRadius:10,padding:"8px 12px",marginBottom:10}}>Joueur absent de ta liste</div>}
     {(()=>{
      const tourOf=b=>b.tournament||b.league||"";
      const actT=activeTourneys[game]&&activeTourneys[game].name&&!(activeTourneys[game].end&&new Date(activeTourneys[game].end)<new Date())?activeTourneys[game].name:"";
      const lastT=(mine.find(b=>tourOf(b))||{});
      const curT=actT||tourOf(lastT);
      const selT=period.startsWith("t:")?period.slice(2):"";
      const opts=[["all","Tout"],["30","30 jours"]].concat(curT?[["t:"+curT,curT]]:[]).concat(selT&&selT!==curT?[["t:"+selT,selT]]:[]);
      const pick=period==="30"?mine.filter(b=>String(b.datetime||"").slice(0,10)>=cutoff):selT?mine.filter(b=>(tourOf(b)||"Hors tournoi")===selT):mine;
      const s=psAgg(pick);
      const verdict=!s.n?"Aucun pari réglé sur cette période.":s.profit>=0?"Tu es gagnant sur "+capName(displayName)+" : "+money(s.profit)+" en "+s.n+" paris.":"Tu perds de l'argent sur "+capName(displayName)+" : "+money(s.profit)+" en "+s.n+" paris.";
      return(<>
       <div style={{display:"flex",gap:6,marginBottom:10,overflowX:"auto"}}>
        {opts.map(([k,l])=>{const on=period===k;return(
         <button key={k} onClick={()=>setPeriod(k)} style={{flexShrink:0,display:"flex",alignItems:"center",gap:6,padding:"8px 14px",borderRadius:20,border:"1px solid "+(on?"rgba(167,139,250,.5)":"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.18)":"transparent",color:on?"#e9e3ff":"#8b93a7",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"}}>
          {k.startsWith("t:")&&<Ic n="trophy" s={13} c={on?"#fbbf24":"#8b93a7"}/>}{l}
         </button>);})}
       </div>
       <div style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,padding:"14px 12px",marginBottom:10}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(96px,1fr))",rowGap:14}}>
         <PSStat label="Bilan" value={s.n?s.won+"-"+s.lost:"–"}/>
         <PSStat label="Réussite" value={s.n?s.wr.toFixed(0)+"%":"–"} color={s.n?(s.wr>=55?"#22C55E":s.wr<45?"#EF4444":undefined):undefined}/>
         <PSStat label="Profit" value={s.n?money(s.profit):"–"} color={s.n?pc(s.profit):undefined}/>
         <PSStat label="ROI" value={s.n?(s.roi>=0?"+":"")+s.roi.toFixed(1)+"%":"–"} color={s.n?pc(s.roi):undefined}/>
         <PSStat label="Cote moy." value={s.n?s.odds.toFixed(2):"–"}/>
        </div>
       </div>
       {/* Tournois */}
       {(()=>{
        const g={};mine.forEach(b=>{const k=tourOf(b)||"Hors tournoi";(g[k]=g[k]||[]).push(b);});
        const rows=Object.entries(g).map(([k,l])=>[k,psAgg(l),l]).filter(([,st])=>st.n>0).sort((x,y)=>(y[0]===curT)-(x[0]===curT)||String((y[2][0]||{}).datetime||"").localeCompare(String((x[2][0]||{}).datetime||"")));
        if(!rows.length)return null;
        return(
         <div style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,overflow:"hidden",marginBottom:10}}>
          <div style={{padding:"12px 14px 4px",display:"flex",alignItems:"center",gap:8}}>
           <Ic n="trophy" s={15} c="#fbbf24"/><span style={{fontSize:14,fontWeight:700,color:"#e5e7eb"}}>Par tournoi</span>
          </div>
          {rows.map(([k,st])=>{const cur=k===curT;const sel=selT===k;return(
           <div key={k} onClick={()=>setPeriod(sel?"all":"t:"+k)} style={{display:"flex",alignItems:"center",gap:10,padding:"11px 14px",borderTop:"1px solid rgba(255,255,255,.05)",background:sel?"rgba(124,58,237,.12)":cur?"rgba(251,191,36,.05)":"transparent",cursor:"pointer"}}>
            <div style={{flex:1,minWidth:0}}>
             <div style={{display:"flex",alignItems:"center",gap:6}}>
              {k!=="Hors tournoi"&&<LeagueLogo league={k} size={18}/>}<span style={{fontSize:14,fontWeight:700,color:"#e5e7eb",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{k}</span>
              {cur&&actT&&<span style={{fontSize:10,fontWeight:800,color:"#34d399",background:"rgba(52,211,153,.12)",padding:"2px 6px",borderRadius:5,flexShrink:0}}>EN COURS</span>}
             </div>
             <div style={{fontSize:12,color:"#8b93a7",marginTop:2}}>{st.won}-{st.lost} · {st.wr.toFixed(0)}%</div>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
             <div style={{fontSize:15,fontWeight:800,color:pc(st.profit)}}>{money(st.profit)}</div>
             <div style={{fontSize:11,color:pc(st.roi),fontWeight:600}}>ROI {(st.roi>=0?"+":"")+st.roi.toFixed(0)}%</div>
            </div>
            {k!=="Hors tournoi"&&<button onClick={e=>{e.stopPropagation();onClose();openTourSheet(k,game);}} title="Fiche du tournoi" aria-label={"Fiche "+k}
             style={{width:30,height:30,borderRadius:9,border:"1px solid rgba(251,191,36,.3)",background:"rgba(251,191,36,.08)",color:"#fbbf24",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Ic n="trophy" s={14}/></button>}
           </div>);})}
         </div>);
       })()}
      </>);
     })()}
     {pts.length>1&&<div style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,padding:"12px 14px",marginBottom:10}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:13,color:"#8b93a7",fontWeight:600,marginBottom:6}}><span>Profit</span><span style={{color:pc(all.profit),fontWeight:800}}>{money(all.profit)}</span></div>
      <Spark/>
     </div>}
     <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
      {[["Over",over,"#22C55E"],["Under",under,"#60a5fa"]].map(([l,s,c])=>(
       <div key={l} style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,padding:"12px 14px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}><span style={{fontSize:14,fontWeight:800,color:c}}>{l}</span></div>
        <div style={{fontSize:22,fontWeight:800,color:s.n?pc(s.profit):"#4b5366",marginTop:6}}>{s.n?money(s.profit):"–"}</div>
        <div style={{fontSize:12,color:"#8b93a7",marginTop:2}}>{s.n?s.won+"-"+s.lost+" · "+s.wr.toFixed(0)+"% · ROI "+(s.roi>=0?"+":"")+s.roi.toFixed(0)+"%":"–"}</div>
       </div>
      ))}
     </div>
     {(()=>{
      const isHS=b=>!!b.isHeadshot||/Headshot/i.test(b.description||"");
      const hasHS=game==="CS2";
      const hasLive=mine.some(b=>b.isLive);
      const pairs=[].concat(
       hasHS?[["Kills",mine.filter(b=>!isHS(b)),"#fbbf24"],["Headshots",mine.filter(isHS),"#818cf8"]]:[],
       hasLive?[["Live",mine.filter(b=>b.isLive),"#fb7185"],["Non-live",mine.filter(b=>!b.isLive),"#60a5fa"]]:[]);
      if(!pairs.length)return null;
      return(<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
       {pairs.map(([l,list,c])=>{const st=psAgg(list);return(
        <div key={l} style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,padding:"12px 14px"}}>
         <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}><span style={{fontSize:14,fontWeight:800,color:c}}>{l}</span></div>
         <div style={{fontSize:24,fontWeight:800,color:st.n?pc(st.profit):"#4b5366",marginTop:6}}>{st.n?money(st.profit):"–"}</div>
         <div style={{fontSize:12,color:"#8b93a7",marginTop:2}}>{st.n?st.won+"-"+st.lost+" · "+st.wr.toFixed(0)+"% · ROI "+(st.roi>=0?"+":"")+st.roi.toFixed(0)+"%":"–"}</div>
        </div>);})}
      </div>);
     })()}
     {GNORM(game)==="LoL"&&<PlayerChamps name={name} compact bets={bets} allPlayers={allPlayers}/>}
     <Table title="PAR LIGNE DE KILLS" groups={byLine}/>
     <Table title="PAR MAP" groups={byMap}/>
     {/* Derniers paris */}
     <div style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,overflow:"hidden"}}>
      <div style={{padding:"12px 14px 6px",fontSize:14,fontWeight:700,color:"#e5e7eb"}}>Derniers paris {pending.length>0&&<span style={{fontSize:12,color:"#60a5fa",fontWeight:600}}>· {pending.length} en cours</span>}</div>
      {mine.length===0&&<div style={{padding:"14px",fontSize:13,color:"#6b7489"}}>Aucun pari sur ce joueur.</div>}
      {mine.slice(0,15).map(b=>{
       const st=b.status;const col=st==="won"?"#22C55E":st==="lost"?"#EF4444":"#60a5fa";
       return(
        <div key={b.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderTop:"1px solid rgba(255,255,255,.05)",borderLeft:"3px solid "+col}}>
         <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13,fontWeight:600,color:"#e5e7eb"}}>{b.description} {b.mapTag&&<span style={{fontSize:11,color:"#fbbf24",marginLeft:4}}>{b.mapTag}</span>}</div>
          <div style={{fontSize:12,color:"#6b7489",marginTop:2}}>{String(b.datetime||"").slice(0,10)} · @{b.odds} · {b.stake}$ · {b.bookmaker}</div>
         </div>
         <div style={{fontSize:14,fontWeight:800,color:col}}>{st==="pending"?"En cours":money(b.profit||0)}</div>
        </div>
       );
      })}
     </div>
    </div>
   </div>

   {edit&&<PlayerEditSheet p={p} name={displayName} game={game} teamLogo={teamLogo} photo={photo} teamLogos={teamLogos} allPlayers={allPlayers} onClose={()=>setEdit(false)}
     onSaved={(np,logo)=>{setEdit(false);onSaved&&onSaved(np,logo);}} showToast={showToast}/>}
  </div>
 );
}

// ── Bannière joueur (fiche + éditeur) ──
export function PlayerBanner({name,photo,role,game,team,league,logo,children,profit,profitSub,onTeam}){
 const acc=(GAME_CFG[game]||{}).accent||"#A78BFA";
 const col=useLogoColor(logo,acc);
 return(
  <div style={{position:"relative",overflow:"hidden",containerType:"inline-size",background:"radial-gradient(120% 150% at 88% 30%,"+col+"55 0%,rgba(11,18,32,0) 58%),linear-gradient(180deg,#0d1830 0%,#09101f 100%)",borderBottom:"3px solid "+col,transition:"background .4s"}}>
   {team&&<div style={{position:"absolute",left:"2%",top:"50%",transform:"translateY(-50%)",fontSize:"min(150px, calc(96cqw / "+(Math.max(4,String(team).length)*0.66).toFixed(2)+"))",fontWeight:900,letterSpacing:-2,whiteSpace:"nowrap",color:"transparent",WebkitTextStroke:"1.5px "+col+"66",pointerEvents:"none",textTransform:"none",lineHeight:1,transition:"all .4s"}}>{team}</div>}
   {children}
   <div style={{position:"relative",zIndex:2,display:"flex",alignItems:"flex-end",gap:12,padding:"58px 14px 0",minHeight:190,maxWidth:900,margin:"0 auto"}}>
    <div style={{width:"clamp(92px,26vw,150px)",height:"clamp(120px,32vw,170px)",flexShrink:0,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
     {photo
      ?<img key={photo} src={photo} alt={name} style={{maxWidth:"100%",maxHeight:"100%",objectFit:"contain",objectPosition:"50% 100%",filter:"drop-shadow(0 6px 18px rgba(0,0,0,.5))"}}/>
      :<div style={{width:"clamp(72px,20vw,110px)",height:"clamp(72px,20vw,110px)",marginBottom:24,borderRadius:"50%",background:"linear-gradient(135deg,"+col+",#3B82F6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:44,fontWeight:900,color:"#fff"}}>{(name||"?").charAt(0).toUpperCase()}</div>}
    </div>
    <div style={{flex:1,minWidth:0,paddingBottom:20}}>
     {role&&<span style={{display:"inline-block",padding:"3px 9px",borderRadius:6,background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.16)",fontSize:12,fontWeight:700,color:"#fff",marginBottom:8}}>{role}</span>}
     <div style={{fontSize:"clamp(26px,7.5vw,40px)",fontWeight:900,color:"#fff",letterSpacing:-1,lineHeight:1.05,overflowWrap:"anywhere"}}>{capName(name)||"Nouveau joueur"}</div>
     <div style={{display:"flex",alignItems:"center",gap:7,marginTop:10,flexWrap:"wrap",fontSize:14,color:"#cbd5e1",fontWeight:600}}>
      {game&&<><GameLogo game={game} size={18}/><span style={{color:acc}}>{game}</span></>}
      <span style={{color:"#5b6478"}}>•</span>{onTeam&&team?<button onClick={onTeam} style={{background:"rgba(255,255,255,.08)",border:"1px solid rgba(255,255,255,.14)",borderRadius:8,padding:"2px 9px",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{team} ›</button>:<span>{team||"Agent libre"}</span>}
      {league&&<><span style={{color:"#5b6478"}}>•</span><span>{league}</span></>}
     </div>
    </div>
    {(logo||profit!=null)&&<div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",justifyContent:"space-between",alignSelf:"stretch",flexShrink:0,paddingBottom:20,gap:18}}>
     {logo?<img key={logo} src={logo} alt={team||""} style={{width:"clamp(48px,14vw,92px)",height:"clamp(48px,14vw,92px)",objectFit:"contain",marginTop:0,filter:"drop-shadow(0 4px 14px rgba(0,0,0,.5))"}}/>:<span/>}
     {profit!=null&&<div style={{textAlign:"right",lineHeight:1}}>
      <div style={{fontSize:"clamp(26px,7vw,42px)",fontWeight:900,letterSpacing:-1,color:profit>0?"#22C55E":profit<0?"#EF4444":"#cbd5e1",textShadow:"0 2px 14px rgba(0,0,0,.6)"}}>{fmtM(profit)}</div>
      {profitSub&&<div style={{fontSize:11.5,fontWeight:700,color:"#9ca3af",marginTop:5,letterSpacing:.3}}>{profitSub}</div>}
     </div>}
    </div>}
   </div>
  </div>
 );
}

// ── Éditeur de joueur : aperçu en direct en haut, modifications en dessous ──
// Fiche joueur : pseudos reliés à la main (⚙) → délier, et ramener leurs paris sur ce joueur
export function LinkedAliases({p,showToast}){const me=cutNorm(p&&p.name);const [,re]=useState(0);const [nb,setNb]=useState({});
 const list=Object.entries(BET_ALIAS).filter(([f,to])=>to===me&&f!==me).map(([f])=>f);
 useEffect(()=>{let st=false;(async()=>{const o={};for(const f of list){try{const r=await cloudDb("bets?select=id&player=ilike."+encodeURIComponent(f)+(p.game?"&game=eq."+encodeURIComponent(p.game):""));o[f]=(r||[]).length;}catch(e){o[f]=0;}}if(!st)setNb(o);})();return()=>{st=true;};},[list.join("|")]);
 if(!me||!list.length)return null;
 const unlink=async f=>{if(!window.confirm("Délier « "+f+" » de "+p.name+" ?\n\nLes prochains collages ne le reconnaîtront plus comme "+p.name+". Les résultats déjà enregistrés restent à son nom."))return;
  try{await cloudDb("bet_alias?pkey=eq."+encodeURIComponent(f),{method:"DELETE"});}catch(e){}const nA={...BET_ALIAS};delete nA[f];definir_BET_ALIAS(nA);re(x=>x+1);showToast&&showToast("« "+f+" » délié","#22C55E");};
 const move=async f=>{const n=nb[f]||0;if(!n||!window.confirm("Mettre les "+n+" pari(s) de « "+f+" » au nom de "+p.name+" ?"))return;
  try{await cloudDb("bets?player=ilike."+encodeURIComponent(f)+(p.game?"&game=eq."+encodeURIComponent(p.game):""),{method:"PATCH",prefer:"return=minimal",body:{player:p.name}});setNb(o=>({...o,[f]:0}));showToast&&showToast(n+" pari(s) passés à "+p.name,"#22C55E");}catch(e){showToast&&showToast("Erreur : "+((e&&e.message)||e),"#EF4444");}};
 return <div style={{margin:"14px 0 4px",padding:"12px 14px",borderRadius:14,background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.07)"}}>
  <div style={{fontSize:12,fontWeight:800,color:"#9CA3AF",letterSpacing:".5px",marginBottom:8}}>PSEUDOS RELIÉS À LA MAIN</div>
  {list.map(f=><div key={f} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 0",borderTop:"1px solid rgba(255,255,255,.05)"}}>
   <b style={{flex:1,fontSize:14,color:"#E5E7EB"}}>{f}<span style={{fontSize:11.5,fontWeight:600,color:"#6B7280",marginLeft:6}}>→ {p.name}</span></b>
   {nb[f]>0&&<button onClick={()=>move(f)} style={{height:30,padding:"0 10px",borderRadius:8,border:"1px solid rgba(124,58,237,.4)",background:"rgba(124,58,237,.12)",color:"#c4b5fd",fontSize:12,fontWeight:800,cursor:"pointer"}}>{nb[f]} pari{nb[f]>1?"s":""} → {p.name}</button>}
   <button onClick={()=>unlink(f)} style={{height:30,padding:"0 10px",borderRadius:8,border:"1px solid rgba(239,68,68,.4)",background:"rgba(239,68,68,.08)",color:"#F87171",fontSize:12,fontWeight:800,cursor:"pointer"}}>Délier</button></div>)}
 </div>;}
export function PlayerEditSheet({p,name,game:game0,teamLogo,photo,onClose,onSaved,showToast,teamLogos={},allPlayers={},onDelete,isNew}){
 const [f,setF]=useState({name:p.name||name||"",game:game0||p.game||"CS2",team:p.team||"",role:p.role||"",league:p.league||"",photo:photo||"",logo:teamLogo||""});
 const [busy,setBusy]=useState("");
 const [rolePick,setRolePick]=useState(null);
 const applyRolePick=async()=>{
  const rp=rolePick;setBusy("role");
  try{
   const ids=[...rp.sel];
   for(let i=0;i<ids.length;i+=150){const chunk=ids.slice(i,i+150);
    await cloudDb("bets?id=in.("+chunk.join(",")+")",{method:"PATCH",body:{role:rp.newRole}});}
   window.dispatchEvent(new CustomEvent("emeieks-bets-role",{detail:{ids:ids.map(String),role:rp.newRole}}));
   showToast&&showToast(ids.length+" pari(s) passés en "+rp.newRole,"#A78BFA");
  }catch(e){showToast&&showToast("Erreur : "+((e&&e.message)||e).slice(0,80),"#EF4444");}
  setBusy("");setRolePick(null);onSaved(rp.finalP,rp.finalLogo);
 };
 const [clubQ,setClubQ]=useState("");
 const [clubOpen,setClubOpen]=useState(false);
 const set=(k,v)=>setF(x=>({...x,[k]:v}));
 const roles=ROLES_BY_GAME[f.game]||[];
 // Clubs connus pour ce jeu (avec leur logo)
 const clubs=useMemo(()=>{
  const m={};
  Object.values(allPlayers).forEach(x=>{if(x&&x.team&&x.game===f.game){const k=x.team;if(!m[k])m[k]={name:k,logo:null,league:x.league||"",n:0};m[k].n++;if(!m[k].logo&&x.team_logo_url)m[k].logo=x.team_logo_url;}});
  Object.entries(teamLogos).forEach(([k,v])=>{const i=k.lastIndexOf("__");if(i<1)return;const t=k.slice(0,i),g=k.slice(i+2);if(g!==f.game)return;if(!m[t])m[t]={name:t,logo:null,league:"",n:0};if(v)m[t].logo=v;});
  ((_CUSTOM_CLUBS||{})[f.game]||[]).forEach(cl=>{if(!cl||!cl.name)return;if(!m[cl.name])m[cl.name]={name:cl.name,logo:cl.logoUrl||null,league:cl.league||"",n:0};});
  return Object.values(m).sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));
 },[allPlayers,teamLogos,f.game]);
 const shownClubs=clubs.filter(c=>!clubQ||c.name.toLowerCase().includes(clubQ.toLowerCase())).slice(0,40);
 const pickClub=c=>{setF(x=>({...x,team:c.name,logo:c.logo||"",league:c.name!==x.team?(c.league||""):(x.league||c.league||"")}));setClubOpen(false);setClubQ("");};
 const upload=async(file,folder,k)=>{
  if(!file)return;setBusy(k);
  try{const url=await supaUploadPhoto(file,folder);set(k,url);}catch(e){showToast&&showToast("Envoi impossible : "+((e&&e.message)||e),"#EF4444");}
  setBusy("");
 };
 const pasteImg=async(folder,k)=>{
  try{
   const r=await readClipboardImage();
   if(r.blob&&/svg/.test(r.type)){try{r.blob=await svgToPng(r.blob);r.type="image/png";}catch(e){}}
   if(r.blob){await upload(new File([r.blob],"image."+((r.type.split("/")[1]||"png").replace(/\+.*/,"")),{type:r.type}),folder,k);return;}
   set(k,r.url);
  }catch(e){showToast&&showToast((e&&e.message)||"Collage impossible ici : utilise « Fichier »","#F59E0B");}
 };
 const C={background:"#0f1524",border:"1px solid rgba(255,255,255,.07)",borderRadius:16,padding:"14px",marginBottom:10};
 const T={fontSize:14,fontWeight:700,color:"#eef1f7",marginBottom:10,display:"flex",alignItems:"center",gap:8};
 const L={fontSize:12,fontWeight:700,color:"#8b93a7",margin:"12px 2px 6px"};
 const I={width:"100%",background:"rgba(8,14,28,.95)",border:"1px solid rgba(255,255,255,.1)",borderRadius:11,padding:"11px 12px",color:"#E5E7EB",fontSize:14,fontFamily:"Inter,sans-serif",outline:"none"};
 const smallBtn={padding:"9px 12px",borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"rgba(255,255,255,.03)",color:"#cbd5e1",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",display:"inline-flex",alignItems:"center",gap:6,whiteSpace:"nowrap"};
 const imgField=(k,folder,round)=>(
  <div style={{display:"flex",gap:12,alignItems:"center"}}>
   <div style={{width:64,height:64,borderRadius:round?32:14,background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.1)",overflow:"hidden",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
    {f[k]?<img src={f[k]} alt="" style={{width:"100%",height:"100%",objectFit:round?"cover":"contain",objectPosition:"50% 15%"}}/>:<Ic n="plus" s={18} c="#5b6478"/>}
   </div>
   <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:7}}>
    <input style={I} placeholder="Lien de l'image (https://…)" value={f[k]} onChange={e=>set(k,e.target.value.trim())}/>
    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
     <label style={smallBtn}>{busy===k?"Envoi…":"Fichier"}<input type="file" accept="image/*" style={{display:"none"}} onChange={e=>upload(e.target.files&&e.target.files[0],folder,k)}/></label>
     <button type="button" style={smallBtn} onClick={()=>pasteImg(folder,k)}>Coller</button>
     {f[k]&&<button type="button" style={smallBtn} disabled={busy===k} onClick={async()=>{
      setBusy(k);
      try{const b=await removeWhiteBgBlob(f[k]);const url=await supaUploadPhoto(new File([b],"image."+((b.type||"image/png").split("/")[1]),{type:b.type||"image/png"}),folder);set(k,url);showToast&&showToast("Fond blanc retiré ✓","#22C55E");}
      catch(e){showToast&&showToast("Impossible de retirer le fond : "+((e&&e.message)||e),"#EF4444");}
      setBusy("");}}>{busy===k?"…":"Retirer le fond blanc"}</button>}
     {f[k]&&<button type="button" style={{...smallBtn,color:"#EF4444"}} onClick={()=>set(k,"")}>Retirer</button>}
    </div>
   </div>
  </div>
 );
 const save=async()=>{
  setBusy("save");
  try{
   let ph=f.photo, lg=f.logo;
   if(ph&&/^https?:/.test(ph)&&!ph.includes("/storage/v1/object/public/")){try{ph=await supaUploadPhotoFromUrl(ph,"players");}catch(e){}}
   if(lg&&/^https?:/.test(lg)&&!lg.includes("/storage/v1/object/public/")){try{lg=await supaUploadPhotoFromUrl(lg,"teams");}catch(e){}}
   const row={name:f.name.trim(),game:f.game,team:f.team.trim(),role:f.role,league:f.league.trim(),photo_url:ph||null,avatar_url:ph||null,team_logo_url:f.team.trim()?(lg||null):null};
   let saved=null;
   // Pas d'id connu (joueur venu d'un pari / ancienne liste) : on cherche la ligne existante avant d'en créer une
   let pid=p.id;
   if(!pid){
    const names=[...new Set([p.name,name,row.name].filter(Boolean))];
    for(const nm of names){
     const ex=await cloudDb("players?select=id,game&name=ilike."+encodeURIComponent(nm.replace(/[%_*]/g,"")));
     const hit=(ex||[]).find(x=>x.game===row.game)||(ex||[])[0];
     if(hit){pid=hit.id;break;}
    }
   }
   if(pid){const r=await cloudDb("players?id=eq."+encodeURIComponent(pid),{method:"PATCH",body:row,prefer:"return=representation"});saved=r&&r[0];}
   else{const r=await cloudDb("players",{method:"POST",body:row,prefer:"return=representation"});saved=r&&r[0];}
   if(row.team&&(lg||row.league)){const body={};if(lg)body.team_logo_url=lg;if(row.league)body.league=row.league;await cloudDb("players?team=eq."+encodeURIComponent(row.team)+"&game=eq."+encodeURIComponent(row.game),{method:"PATCH",body}).catch(()=>{});
    if(row.league&&typeof window!=="undefined")window.dispatchEvent(new CustomEvent("emeieks-club-league",{detail:{team:row.team,game:row.game,league:row.league}}));}
   const finalP={...p,...row,...(saved||{})},finalLogo=row.team?lg:null;
   // Position changée : les paris gardent la position du moment du pari (plus de menu)
   if(false){
    try{
     const names=[...new Set([row.name,p.name].filter(Boolean).map(x=>x.replace(/[%_*]/g,"")))];
     let list=[];
     for(const n of names){
      const r=await cloudDb("bets?select=id,datetime,description,overUnder,odds,stake,status,profit,role,tournament,league,mapTag&player=ilike."+encodeURIComponent(n)+"&game=eq."+encodeURIComponent(row.game)+"&order=datetime.desc");
      (r||[]).forEach(x=>{if(!list.some(y=>y.id===x.id))list.push(x);});
     }
     if(list.length){
      showToast&&showToast(capName(row.name)+" enregistré","#22C55E");
      setRolePick({list,newRole:row.role,oldRole:p.role||"",sel:new Set(list.filter(x=>x.role!==row.role).map(x=>x.id)),finalP,finalLogo});
      setBusy("");return;
     }
    }catch(e){}
   }
   showToast&&showToast(capName(row.name)+" enregistré","#22C55E");
   onSaved(finalP,finalLogo);
  }catch(e){showToast&&showToast("Erreur : "+((e&&e.message)||e).slice(0,80),"#EF4444");}
  setBusy("");
 };
 const dirty=JSON.stringify(f)!==JSON.stringify({name:p.name||name||"",game:game0||p.game||"CS2",team:p.team||"",role:p.role||"",league:p.league||"",photo:photo||"",logo:teamLogo||""});
 return(
  <div onClick={e=>{e.stopPropagation();onClose();}} style={{position:"fixed",inset:0,zIndex:470,background:"rgba(0,0,0,.75)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",overflowY:"auto",animation:"overlayIn .2s ease"}}>
   <div onClick={e=>e.stopPropagation()} style={{maxWidth:760,margin:"0 auto",minHeight:"100%",background:"#0B1220",display:"flex",flexDirection:"column"}}>
    {rolePick&&(()=>{
     const rp=rolePick;const toggle=id=>setRolePick(x=>{const n=new Set(x.sel);n.has(id)?n.delete(id):n.add(id);return{...x,sel:n};});
     const setAll=on=>setRolePick(x=>({...x,sel:new Set(on?x.list.map(b=>b.id):[])}));
     const mn=["jan","fév","mar","avr","mai","juin","juil","août","sep","oct","nov","déc"];
     const fd=d=>{const t=String(d||"");return t?parseInt(t.slice(8,10))+" "+mn[parseInt(t.slice(5,7))-1]+" "+t.slice(2,4):"";};
     let lastT=null;
     return(
      <div style={{position:"fixed",inset:0,zIndex:480,background:"rgba(0,0,0,.8)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
       <div style={{width:"100%",maxWidth:620,maxHeight:"88vh",background:"#0f1524",borderRadius:"20px 20px 0 0",border:"1px solid rgba(255,255,255,.08)",display:"flex",flexDirection:"column",fontFamily:"Inter,sans-serif"}}>
        <div style={{padding:"16px 16px 10px"}}>
         <div style={{fontSize:17,fontWeight:800,color:"#fff"}}>Quels paris passent en <span style={{color:"#a78bfa"}}>{rp.newRole}</span> ?</div>
         <div style={{fontSize:12.5,color:"#8b93a7",marginTop:4,lineHeight:1.45}}>Coché = {rp.newRole}. Décoché = garde sa position actuelle{rp.oldRole?" ("+rp.oldRole+")":""}.</div>
         <div style={{display:"flex",gap:8,marginTop:10}}>
          <button onClick={()=>setAll(true)} style={{padding:"6px 12px",borderRadius:9,border:"1px solid rgba(167,139,250,.35)",background:"rgba(124,58,237,.12)",color:"#c4b5fd",fontSize:12,fontWeight:700,cursor:"pointer"}}>Tout cocher</button>
          <button onClick={()=>setAll(false)} style={{padding:"6px 12px",borderRadius:9,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#9ca3af",fontSize:12,fontWeight:700,cursor:"pointer"}}>Tout décocher</button>
          <span style={{marginLeft:"auto",alignSelf:"center",fontSize:12,color:"#8b93a7"}}>{rp.sel.size}/{rp.list.length}</span>
         </div>
        </div>
        <div style={{overflowY:"auto",flex:1,borderTop:"1px solid rgba(255,255,255,.06)"}}>
         {rp.list.map(b=>{const on=rp.sel.has(b.id);const t=b.tournament||b.league||"Sans tournoi";const head=t!==lastT;lastT=t;
          const pr=Number(b.profit)||0;
          return(<React.Fragment key={b.id}>
           {head&&<div style={{padding:"9px 16px 5px",fontSize:11,fontWeight:800,letterSpacing:0,textTransform:"none",color:"#fbbf24",background:"rgba(251,191,36,.04)"}}>{t}</div>}
           <button onClick={()=>toggle(b.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"10px 16px",background:on?"rgba(124,58,237,.08)":"transparent",border:"none",borderTop:"1px solid rgba(255,255,255,.04)",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
            <span style={{width:22,height:22,borderRadius:7,border:"2px solid "+(on?"#7C3AED":"#374151"),background:on?"#7C3AED":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:"#fff"}}>{on&&<Ic n="check" s={13} w={3}/>}</span>
            <span style={{flex:1,minWidth:0}}>
             <span style={{display:"block",fontSize:13.5,fontWeight:700,color:"#e5e7eb",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{(b.overUnder&&!String(b.description||"").startsWith(b.overUnder)?b.overUnder+" ":"")+(b.description||"")}{b.mapTag?" · "+b.mapTag:""}</span>
             <span style={{fontSize:11.5,color:"#7c8599"}}>{fd(b.datetime)} · @{b.odds} · actuellement <b style={{color:"#cbd5e1"}}>{b.role||"—"}</b></span>
            </span>
            <span style={{fontSize:13,fontWeight:800,color:b.status==="pending"?"#9ca3af":pr>0?"#22C55E":pr<0?"#EF4444":"#9ca3af"}}>{b.status==="pending"?"en cours":fmtM(pr)}</span>
           </button></React.Fragment>);})}
        </div>
        <div style={{display:"flex",gap:10,padding:12,borderTop:"1px solid rgba(255,255,255,.06)"}}>
         <button onClick={()=>{const r=rolePick;setRolePick(null);onSaved(r.finalP,r.finalLogo);}} style={{flex:1,padding:13,borderRadius:13,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#cbd5e1",fontWeight:700,fontSize:14,cursor:"pointer"}}>Ne rien changer</button>
         <button onClick={applyRolePick} disabled={busy==="role"} style={{flex:2,padding:13,borderRadius:13,border:"none",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",color:"#fff",fontWeight:800,fontSize:14,cursor:"pointer",opacity:busy==="role"?.6:1}}>{busy==="role"?"Enregistrement…":"Passer "+rp.sel.size+" pari(s) en "+rp.newRole}</button>
        </div>
       </div>
      </div>);
    })()}
    <PlayerBanner name={f.name} photo={f.photo} role={f.role} game={f.game} team={f.team} league={f.league} logo={f.logo}>
     <div style={{position:"absolute",top:12,left:12,right:12,display:"flex",justifyContent:"space-between",alignItems:"center",zIndex:3}}>
      <button onClick={onClose} aria-label="Fermer" style={{width:36,height:36,borderRadius:18,border:"none",background:"rgba(0,0,0,.4)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={16} w={2.6}/></button>
      <span style={{fontSize:12,fontWeight:700,color:"#e9e3ff",background:"rgba(0,0,0,.4)",padding:"6px 12px",borderRadius:20}}>{isNew?"Nouveau joueur · aperçu en direct":"Aperçu en direct"}</span>
     </div>
    </PlayerBanner>

    <div style={{padding:"14px 14px 0",flex:1}}>
     {/* Identité */}
     <div style={C}>
      <div style={T}><Ic n="users" s={16} c="#a78bfa"/>Joueur</div>
      <div style={{...L,marginTop:0}}>Pseudo</div>
      <input style={I} value={f.name} onChange={e=>set("name",e.target.value)} placeholder="Ex : ZywOo"/>
      <div style={L}>Jeu</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6}}>
       {["CS2","LoL","Dota2","Valorant"].map(g=>{const on=f.game===g;const a=(GAME_CFG[g]||{}).accent||"#A78BFA";return(
        <button key={g} onClick={()=>set("game",g)} style={{padding:"9px 4px",borderRadius:11,border:"1.5px solid "+(on?a:"rgba(255,255,255,.08)"),background:on?a+"1f":"transparent",color:on?a:"#9ca3af",fontSize:12,fontWeight:700,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4,fontFamily:"Inter,sans-serif"}}>
         <GameLogo game={g} size={20}/>{g}</button>);})}
      </div>
      <div style={L}>Position</div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
       {[...new Set([...roles,...(f.role&&!roles.includes(f.role)?[f.role]:[])])].map(r=>{const on=f.role===r;return(
        <button key={r} onClick={()=>set("role",on?"":r)} style={{padding:"8px 13px",borderRadius:20,border:"1.5px solid "+(on?"#7C3AED":"rgba(255,255,255,.08)"),background:on?"rgba(124,58,237,.18)":"transparent",color:on?"#e9e3ff":"#9ca3af",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{r}</button>);})}
      </div>
      <div style={L}>Photo du joueur</div>
      {imgField("photo","players",true)}
     </div>

     {/* Club */}
     <div style={C}>
      <div style={T}><Ic n="trophy" s={16} c="#fbbf24"/>Club</div>
      <div style={{position:"relative"}}>
       <button type="button" onClick={()=>setClubOpen(o=>!o)} style={{...I,display:"flex",alignItems:"center",gap:10,cursor:"pointer",textAlign:"left"}}>
        {f.logo?<img src={f.logo} alt="" style={{width:26,height:26,objectFit:"contain"}}/>:<span style={{width:26,height:26,borderRadius:7,background:"rgba(255,255,255,.05)"}}/>}
        <span style={{flex:1,fontWeight:700,color:f.team?"#eef1f7":"#8b93a7"}}>{f.team||"Agent libre"}</span>
        <Ic n={clubOpen?"up":"down"} s={14} c="#8b93a7"/>
       </button>
       {clubOpen&&(
        <div style={{marginTop:6,background:"#0b1120",border:"1px solid rgba(255,255,255,.1)",borderRadius:12,overflow:"hidden"}}>
         <div style={{padding:8,borderBottom:"1px solid rgba(255,255,255,.06)"}}>
          <input autoFocus style={{...I,padding:"9px 11px"}} placeholder={"Chercher un club "+f.game+"… ou taper un nouveau nom"} value={clubQ} onChange={e=>setClubQ(e.target.value)}/>
         </div>
         <div style={{maxHeight:260,overflowY:"auto"}}>
          <button type="button" onClick={()=>{setF(x=>({...x,team:"",logo:""}));setClubOpen(false);}} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",border:"none",borderBottom:"1px solid rgba(255,255,255,.05)",background:"transparent",color:"#fbbf24",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
           <Ic n="ban" s={18} c="#fbbf24"/>Agent libre (sans club)
          </button>
          {clubQ.trim()&&!clubs.some(c=>c.name.toLowerCase()===clubQ.trim().toLowerCase())&&(
           <button type="button" onClick={()=>pickClub({name:clubQ.trim(),logo:"",league:""})} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",border:"none",borderBottom:"1px solid rgba(255,255,255,.05)",background:"rgba(124,58,237,.08)",color:"#c4b5fd",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
            <Ic n="plus" s={18} c="#c4b5fd"/>Nouveau club « {clubQ.trim()} »
           </button>
          )}
          {shownClubs.map(c=>{const on=c.name===f.team;return(
           <button type="button" key={c.name} onClick={()=>pickClub(c)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"9px 12px",border:"none",borderBottom:"1px solid rgba(255,255,255,.05)",background:on?"rgba(124,58,237,.12)":"transparent",color:"#e5e7eb",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
            {c.logo?<img src={c.logo} alt="" style={{width:24,height:24,objectFit:"contain"}}/>:<span style={{width:24,height:24,borderRadius:6,background:"rgba(255,255,255,.05)"}}/>}
            <span style={{flex:1}}>{c.name}</span>
            <span style={{fontSize:11,color:"#6b7489"}}>{c.league?c.league+" · ":""}{c.n} joueur(s)</span>
            {on&&<Ic n="check" s={14} c="#a78bfa"/>}
           </button>);})}
          {shownClubs.length===0&&!clubQ&&<div style={{padding:12,fontSize:12,color:"#6b7489"}}>Aucun club enregistré pour {f.game}.</div>}
         </div>
        </div>
       )}
      </div>
      <div style={L}>Ligue {f.team&&<span style={{fontWeight:500,color:"#6b7489"}}>· appliquée à tout {f.team}</span>}</div>
      <LeagueSelect game={f.game} value={f.league} onChange={v=>set("league",v)}/>
      {f.team&&<>
       <div style={L}>Logo du club <span style={{fontWeight:500,color:"#6b7489"}}>· appliqué à tous les joueurs de {f.team}</span></div>
       {imgField("logo","teams",false)}
      </>}
     </div>

     {p&&p.name&&<LinkedAliases p={p} showToast={showToast}/>}
     {onDelete&&p.id&&(
      <button onClick={()=>{if(window.confirm("Supprimer "+capName(f.name)+" de ta liste de joueurs ?"))onDelete(p);}}
       style={{width:"100%",padding:"12px",borderRadius:12,border:"1px solid rgba(239,68,68,.25)",background:"rgba(239,68,68,.06)",color:"#EF4444",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>
       <Ic n="trash" s={14}/>Supprimer ce joueur
      </button>
     )}
    </div>

    {/* Barre d'enregistrement */}
    <div style={{position:"sticky",bottom:0,zIndex:5,marginTop:14,background:"rgba(9,14,28,.97)",borderTop:"1px solid rgba(255,255,255,.07)",padding:"12px 14px calc(12px + env(safe-area-inset-bottom))"}}>
     <div style={{maxWidth:732,margin:"0 auto",display:"flex",gap:8}}>
      <button onClick={onClose} style={{flex:1,padding:"14px",borderRadius:14,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#cbd5e1",fontWeight:700,fontSize:14,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Annuler</button>
      <button onClick={save} disabled={!!busy||!f.name.trim()||(!dirty&&!isNew)}
       style={{flex:2,padding:"14px",borderRadius:14,border:"none",background:(dirty||isNew)&&f.name.trim()?"linear-gradient(135deg,#7C3AED,#3B82F6)":"rgba(255,255,255,.06)",color:(dirty||isNew)&&f.name.trim()?"#fff":"#6b7489",fontWeight:800,fontSize:15,cursor:(dirty||isNew)?"pointer":"default",fontFamily:"Inter,sans-serif",opacity:busy?.6:1}}>
       {busy==="save"?"Enregistrement…":isNew?(f.name.trim()?"Ajouter le joueur":"Entre un pseudo"):dirty?"Enregistrer les modifications":"Aucune modification"}
      </button>
     </div>
    </div>
   </div>
  </div>
 );
}
