// Écran Stats
import React from "react";
import { BK_LOGOS, _B64_PP_LOGO_B64 } from "../donnees/images.js";
import { ALL_GAMES, GAME_CFG } from "../donnees/reglages.js";
import { CUR, CURS, GNORM, cutNorm, fmtM, isAdjBet, normalizeRole, toDateKey } from "../logique/calculs.js";
import { cloudDb } from "../donnees/supabase.js";
import { _GLOBAL_MEDIA_STORE, definir__GLOBAL_MEDIA_STORE, getAvatarSrc, supaUploadPhoto, supaUploadPhotoFromUrl } from "../donnees/photos.js";
import { FmtProfit, GameLogo, Ic, SV, SuiviLabel } from "../composants/base.jsx";
import { JHd, JRow, JSec, LeagueLogo, LinesBlock, TOUR_ALIAS, applyMediaStore, bpl, capName, definir_TOUR_ALIAS,
  effectiveTournament, openPlayerSheet } from "../composants/logos.jsx";
import { PosIcon } from "../joueurs/roles.jsx";
import { BankrollChart, CandleChart } from "../composants/graphiques.jsx";
import { ClubsTab, GamePlayerSearch } from "../clubs/Clubs.jsx";
import { ChampSimple, ChampStats } from "../stats/Champions.jsx";
import { SimGameExtra, SimOUStats, SimSummary, SimTagStats, SimulationTab } from "../simulation/Simulation.jsx";

export function statsApercu(ctx){
 const {bkPhotos,candleTF,ppBetsDrill,ppMapFilterApplied,ppOUApplied,ppSecOpen,ppSort,ppStatsDrill,ppStatsTab,setCandleTF,setPpBetsDrill,setPpMapFilter,setPpMapFilterApplied,setPpOU,setPpOUApplied,setPpSecOpen,setPpSort,setPpSortByCount,setPpStatsDrill,setPpStatsTab,setStatsChartMode,settledFiltered,statsChartMode}=ctx;
 return (<>
 {(()=>{const S=settledFiltered.filter(b=>!isAdjBet(b));if(!S.length)return <div style={{textAlign:"center",color:"#6b7280",padding:30}}>Aucun pari réglé sur cette période</div>;
  const agg=L=>{const w=L.filter(b=>b.status==="won").length,l=L.filter(b=>b.status==="lost").length,st=L.reduce((a,b)=>a+(b.stake||0),0),p=L.reduce((a,b)=>a+(b.profit||0),0);return {n:L.length,w,l,st,p,wr:w+l?w/(w+l)*100:0,roi:st?p/st*100:0};};
  const T=agg(S);const col=v=>v>=0?"#22C55E":"#EF4444";const f2=v=>(v>=0?"+":"")+v.toFixed(1)+"%";
  const isHS=b=>!!b.isHeadshot||/headshot/i.test(b.description||"");
  const card={background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:16};
  const H=t=><div style={{fontSize:12,color:"#9ca3af",fontWeight:800,letterSpacing:"1.5px",margin:"18px 2px 8px"}}>{t}</div>;
  const Row=({icon,l,a,last,onClick})=><button onClick={onClick} style={{width:"100%",display:"grid",gridTemplateColumns:"minmax(0,1fr) 62px 54px 84px",alignItems:"center",gap:8,padding:"12px 14px",border:"none",borderBottom:last?"none":"1px solid rgba(255,255,255,.06)",background:"transparent",color:"#e5e7eb",cursor:onClick?"pointer":"default",fontFamily:"Inter,sans-serif",textAlign:"left",fontSize:14}}>
   <span style={{display:"flex",alignItems:"center",gap:9,minWidth:0}}>{icon}<b style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l}</b></span>
   <span style={{textAlign:"right",color:"#9ca3af",fontSize:13}}>{a.w}-{a.l}</span>
   <span style={{textAlign:"right",fontWeight:700,color:a.wr>=55?"#22C55E":a.wr<50?"#EF4444":"#e5e7eb"}}>{Math.round(a.wr)}%</span>
   <b style={{textAlign:"right",color:col(a.p)}}>{fmtM(a.p)}</b></button>;
  const Head=()=><div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 62px 54px 84px",gap:8,padding:"9px 14px",fontSize:10.5,fontWeight:800,color:"#6b7280",letterSpacing:".5px",borderBottom:"1px solid rgba(255,255,255,.06)"}}><span/><span style={{textAlign:"right"}}>BILAN</span><span style={{textAlign:"right"}}>WR</span><span style={{textAlign:"right"}}>PROFIT</span></div>;
  const Tbl=({rows})=><div style={{...card,overflow:"hidden"}}><Head/>{rows.map((r,i)=><Row key={r.l} {...r} last={i===rows.length-1}/>)}</div>;
  const games=["CS2","LoL","Valorant","Dota2"].map(g=>({g,a:agg(S.filter(b=>GNORM(b.game)===GNORM(g)))})).filter(x=>x.a.n);
  const bks=[...new Set(S.map(b=>b.bookmaker).filter(Boolean))].map(k=>({k,a:agg(S.filter(b=>b.bookmaker===k))})).sort((x,y)=>y.a.p-x.a.p);
  const maps=["Map 1","Map 2","Map 3"].map(m=>({m,a:agg(S.filter(b=>b.mapTag===m))})).filter(x=>x.a.n);
  const Bar=({l,a})=>!a.n?null:<div style={{padding:"12px 14px",borderBottom:"1px solid rgba(255,255,255,.06)"}}>
   <div style={{display:"flex",justifyContent:"space-between",fontSize:13.5,marginBottom:7}}><b style={{color:"#e5e7eb"}}>{l}</b><span style={{color:"#9ca3af"}}>{a.w}-{a.l} · <b style={{color:col(a.p)}}>{fmtM(a.p)}</b></span></div>
   <div style={{height:8,borderRadius:4,background:"rgba(255,255,255,.06)",overflow:"hidden"}}><div style={{width:Math.min(100,a.wr)+"%",height:"100%",borderRadius:4,background:a.wr>=55?"#22C55E":a.wr<50?"#EF4444":"#a78bfa"}}/></div>
   <div style={{fontSize:11.5,color:"#6b7280",marginTop:5}}>{Math.round(a.wr)}% réussite · ROI {f2(a.roi)}</div></div>;
  const pts=(()=>{const P=[{v:0,dt:""}];let run=0;[...S].sort((x,y)=>String(x.datetime||"").localeCompare(String(y.datetime||""))).forEach(b=>{run+=b.profit||0;P.push({v:run,dt:toDateKey(b.datetime)});});return P;})();
  const pc=col(T.p);
  const mini=(l,v,c)=><div style={{minWidth:0}}><div style={{fontSize:10.5,color:"#7c8599",fontWeight:800,letterSpacing:".6px"}}>{l}</div><div style={{fontSize:14.5,fontWeight:850,color:c||"#eef1f7",marginTop:2,whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums",letterSpacing:"-.2px"}}>{v}</div></div>;
  const OU=({side,a})=>{const up=side==="Over";const ac=up?"#22C55E":"#60A5FA";return <div style={{...card,padding:"14px 14px 13px",position:"relative",overflow:"hidden",background:"radial-gradient(130% 120% at 100% 0%,"+ac+"22 0%,rgba(17,24,39,0) 55%),#111827",borderColor:ac+"40"}}>
   <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{width:28,height:28,borderRadius:9,background:ac+"22",color:ac,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:15}}>{up?"↑":"↓"}</span><b style={{fontSize:14,color:"#eef1f7",letterSpacing:".5px"}}>{side.toUpperCase()}</b><span style={{marginLeft:"auto",fontSize:11.5,color:"#9ca3af",fontWeight:700}}>{a.w}-{a.l}</span></div>
   <div style={{fontSize:10.5,color:"#7c8599",fontWeight:800,letterSpacing:".6px",marginTop:12}}>BÉNÉFICE</div>
   <div style={{fontSize:26,fontWeight:900,color:col(a.p),letterSpacing:"-.5px",lineHeight:1.1}}>{fmtM(a.p)}</div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(3,auto)",justifyContent:"space-between",gap:6,marginTop:10}}>{mini("PARIS",a.n.toLocaleString("fr-CA"))}{mini("ROI",f2(a.roi),col(a.roi))}{mini("WR",Math.round(a.wr)+"%",a.wr>=55?"#22C55E":a.wr<50?"#EF4444":null)}</div>
   <div style={{height:6,borderRadius:3,background:"rgba(255,255,255,.06)",marginTop:10,overflow:"hidden"}}><div style={{width:Math.min(100,a.wr)+"%",height:"100%",background:ac,borderRadius:3}}/></div>
   <div style={{fontSize:11,color:"#6b7280",marginTop:5}}>{T.n?Math.round(a.n/T.n*100):0}% de tes paris</div>
  </div>;};
  const ouA=[["Over",agg(S.filter(b=>b.overUnder==="Over"))],["Under",agg(S.filter(b=>b.overUnder==="Under"))]].filter(([,a])=>a.n);
  return <>
   <div style={{...card,padding:"18px 16px 12px",borderBottom:"3px solid "+pc,background:"radial-gradient(120% 140% at 90% 0%,"+pc+"26 0%,rgba(11,18,32,0) 60%),linear-gradient(180deg,#0d1830,#09101f)"}}>
    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:10}}>
     <div><div style={{fontSize:12,fontWeight:800,color:"#9ca3af"}}>Profit</div>
      <div style={{fontSize:"clamp(32px,10vw,48px)",fontWeight:900,letterSpacing:-1.2,color:pc,lineHeight:1.05}}>{fmtM(T.p)}</div>
      <div style={{fontSize:13,color:"#cbd5e1",fontWeight:600,marginTop:4}}>{T.w} - {T.l} · ROI <b style={{color:col(T.roi)}}>{f2(T.roi)}</b></div></div>
     <div style={{display:"flex",gap:4,background:"rgba(0,0,0,.3)",borderRadius:9,padding:3}}>{[["line","Ligne"],["candle","Bougies"]].map(([k,l])=><button key={k} onClick={()=>setStatsChartMode(k)} style={{padding:"5px 10px",borderRadius:7,border:"none",background:statsChartMode===k?"rgba(96,165,250,.2)":"transparent",color:statsChartMode===k?"#93c5fd":"#6b7280",fontSize:11.5,fontWeight:700,cursor:"pointer"}}>{l}</button>)}</div>
    </div>
    <div style={{margin:"14px -4px 0"}}>{pts.length>=3?(statsChartMode==="line"?<BankrollChart points={pts} h={230}/>:<>
     <div style={{display:"flex",gap:4,marginBottom:8}}>{[["day","1J"],["week","1S"],["month","1M"]].map(([k,l])=><button key={k} onClick={()=>setCandleTF(k)} style={{padding:"3px 10px",borderRadius:6,border:"1px solid "+(candleTF===k?"rgba(167,139,250,.4)":"rgba(255,255,255,.07)"),background:candleTF===k?"rgba(124,58,237,.15)":"transparent",color:candleTF===k?"#c4b5fd":"#6b7280",fontSize:11.5,fontWeight:700,cursor:"pointer"}}>{l}</button>)}</div>
     <CandleChart points={pts} h={230} tf={candleTF}/></>):<div style={{color:"#6b7280",fontSize:12,padding:20,textAlign:"center"}}>Pas assez de paris pour le graphique</div>}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,auto)",justifyContent:"space-between",gap:8,borderTop:"1px solid rgba(255,255,255,.07)",marginTop:10,paddingTop:12}}>{mini("PARIS",T.n.toLocaleString("fr-CA"))}{mini("RÉUSSITE",Math.round(T.wr)+"%",T.wr>=55?"#22C55E":T.wr<50?"#EF4444":null)}{mini("MISÉ",Math.round(T.st).toLocaleString("fr-CA")+" "+CUR)}{mini("ROI",f2(T.roi),col(T.roi))}</div>
   </div>
   {(()=>{const srt=S.filter(b=>b.status==="won"||b.status==="lost").sort((x,y)=>String(x.datetime||"").localeCompare(String(y.datetime||"")));if(srt.length<5)return null;
    const last=srt.slice(-20);let cur=0,curW=null;for(let i=srt.length-1;i>=0;i--){const w=srt[i].status==="won";if(curW===null){curW=w;cur=1;}else if(w===curW)cur++;else break;}
    let bw=0,bl=0,rw=0,rl=0;srt.forEach(b=>{if(b.status==="won"){rw++;rl=0;}else{rl++;rw=0;}if(rw>bw)bw=rw;if(rl>bl)bl=rl;});
    let run=0,peak=0,dd=0;[...S].sort((x,y)=>String(x.datetime||"").localeCompare(String(y.datetime||""))).forEach(b=>{run+=b.profit||0;if(run>peak)peak=run;if(peak-run>dd)dd=peak-run;});
    const now=Date.now();const per=d=>agg(S.filter(b=>{const t=new Date(b.datetime).getTime();return !isNaN(t)&&now-t<=d*864e5;}));const d7=per(7),d30=per(30);
    const avgO=srt.reduce((t,b)=>t+(+b.odds||0),0)/srt.length;
    const tile=(l,v,c,sub)=><div style={{minWidth:0,padding:"10px 10px 9px",borderRadius:12,background:"rgba(255,255,255,.025)",border:"1px solid rgba(255,255,255,.05)"}}><div style={{fontSize:10,color:"#7c8599",fontWeight:800,letterSpacing:".6px",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{l}</div><div style={{fontSize:16,fontWeight:850,color:c||"#eef1f7",marginTop:3,whiteSpace:"nowrap",fontVariantNumeric:"tabular-nums",letterSpacing:"-.3px"}}>{v}</div>{sub!=null&&<div style={{fontSize:10.5,color:"#6b7280",marginTop:1,whiteSpace:"nowrap"}}>{sub}</div>}</div>;
    return <>{H("FORME")}<div style={{...card,padding:"14px 12px 12px"}}>
     <div style={{display:"flex",gap:3,marginBottom:12}} aria-label="20 derniers paris">{last.map((b,i)=><span key={b.id||i} title={capName(b.player||"")+" · "+(b.status==="won"?"gagné":"perdu")+" · "+fmtM(b.profit||0)} style={{flex:1,height:20,borderRadius:4,background:b.status==="won"?"#22C55E":"#EF4444",opacity:.4+.6*(i+1)/last.length}}/>)}</div>
     <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:6}}>
      {tile("SÉRIE",cur+(curW?" G":" P"),curW?"#22C55E":"#EF4444")}
      {tile("MEILL. SÉRIE",bw+" G","#22C55E")}
      {tile("PIRE SÉRIE",bl+" P","#EF4444")}
      {tile("7 JOURS",d7.n?fmtM(d7.p):"—",d7.n?col(d7.p):"#6b7280",d7.n?d7.n+" paris · "+Math.round(d7.wr)+"%":null)}
      {tile("30 JOURS",d30.n?fmtM(d30.p):"—",d30.n?col(d30.p):"#6b7280",d30.n?d30.n+" paris · "+Math.round(d30.wr)+"%":null)}
      {tile("DRAWDOWN",dd>0?"−"+Math.round(dd).toLocaleString("fr-CA")+CURS():"0"+CURS(),dd>0?"#F59E0B":"#eef1f7")}
      {tile("COTE MOY.","@"+avgO.toFixed(2))}
      {tile("MISE MOY.",Math.round(T.st/T.n).toLocaleString("fr-CA")+CURS())}
      {tile("PROFIT/PARI",fmtM(T.p/T.n),col(T.p))}
     </div></div></>;})()}
   {ouA.length>0&&<>{H("OVER / UNDER")}<div style={{display:"grid",gridTemplateColumns:"repeat("+ouA.length+",minmax(0,1fr))",gap:8}}>{ouA.map(([k,a])=><OU key={k} side={k} a={a}/>)}</div></>}
  </>;})()}
 {/* PP ANALYTICS HUB */}
 {(()=>{
 // Edge recalculé à partir des lignes (plus fiable que la valeur stockée, arrondie à 2 décimales)
 const edgeOf=b=>{const m=String(b.description||"").replace(",",".").match(/-?\d+(\.\d+)?/);const bk=m?parseFloat(m[0]):NaN;const pp=parseFloat(String(b.ppLine||"").replace(",","."));
  const n=b.ppMapType==="Map 1+2"?2:b.ppMapType==="Map 1+2+3"?3:1;
  if(isNaN(bk)||isNaN(pp))return b.ppEdge!=null?Number(b.ppEdge):null;
  return b.overUnder==="Over"?pp/n-bk:bk-pp/n;};
 const ppBets=settledFiltered.filter(b=>b.ppLine&&b.ppMapType&&(b.status==="won"||b.status==="lost")&&!b.isLive&&edgeOf(b)!=null);
 if(ppBets.length===0)return null;

 const mkS=()=>({cnt:0,won:0,profit:0,staked:0,oddsSum:0});
 const addS=(t,b)=>{t.cnt++;t.profit+=b.profit;t.staked+=b.stake;t.oddsSum+=(b.odds||0);if(b.status==="won")t.won++;};
 const calc=(t)=>{
 if(!t||t.cnt===0)return null;
 const wrX=t.won*100/t.cnt;const wr=Math.round(wrX);
 const roi=t.staked>0?Math.round(t.profit*1000/t.staked)/10:0;
 const avgOdds=t.cnt>0?Math.round(t.oddsSum*100/t.cnt)/100:0;
 const avgStake=t.cnt>0?Math.round(t.staked/t.cnt):0;
 const ev=Math.round(((wrX/100)*(t.oddsSum/t.cnt)-1)*1000)/10;
 return{cnt:t.cnt,wr,roi,profit:t.profit,staked:t.staked,avgOdds,avgStake,ev};
 };
 const roiColor=r=>r>=0?"#22C55E":"#EF4444";
 const roiBg=r=>r>=0?"rgba(34,197,94,.13)":"rgba(239,68,68,.13)";
 function snapE(e){return Math.round(e*4)/4;}
 function snapE6(e){return Math.round(e*6)/6;}
 const fmt=(v,unit)=>(v>=0?"+":"-")+Math.abs(unit==="$"?Math.round(v):unit==="%"?Math.abs(v).toFixed(1):Math.abs(v).toFixed(2))+(unit||"");

 const GAMES=["CS2","Dota2","LoL","Valorant"].filter(g=>ppBets.some(b=>b.game===g));
 const MAP_TYPES=["Map 1+2","Map 3","Map 1+2+3"];

 // Apply filters to ppBets for matrix
 const ppBetsFiltered=ppBets.filter(function(b){
 if(ppOUApplied&&String(b.overUnder||"").toLowerCase()!==ppOUApplied.toLowerCase())return false;
 if(ppMapFilterApplied&&b.mapTag!==ppMapFilterApplied)return false;
 return true;
 });
 // matrix[mt][game][edgeKey] = stats
 const matrix={};
 MAP_TYPES.forEach(mt=>{matrix[mt]={};GAMES.forEach(g=>{matrix[mt][g]={};});});
 ppBetsFiltered.forEach(b=>{
 const mt=b.ppMapType;if(!matrix[mt])return;
 const g=b.game||"?";if(!matrix[mt][g])return;
 const rawE=edgeOf(b);
 const e=mt==="Map 1+2+3"?snapE6(rawE):snapE(rawE);
 if(e<0)return;
 const key=e.toFixed(2);
 if(!matrix[mt][g][key])matrix[mt][g][key]=mkS();
 addS(matrix[mt][g][key],b);
 });
 const ppBetsForDisplay=ppBetsFiltered;

 // edgeDrill state: {mt, game, edge} or null
 const edgeDrill=(ppStatsDrill&&ppStatsDrill.edgeDrill)||null;
 const setEdgeDrill=v=>setPpStatsDrill(prev=>({...(prev||{}),edgeDrill:v,heatDrill:null}));

 const tabStyle=(active)=>({padding:"7px 14px",borderRadius:8,border:"1px solid "+(active?"rgba(139,92,246,.6)":"rgba(255,255,255,.07)"),background:active?"rgba(139,92,246,.15)":"transparent",color:active?"#c4b5fd":"#4a5a6e",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",flexShrink:0});

 const COLHDR=["Edge","N","Cote","WR","ROI","EV","Mise","Profit"];
 const GRIDCOLS="58px 32px 42px 42px 50px 50px 44px 56px";

 const SORTK={Edge:"edge",N:"cnt",Cote:"avgOdds",WR:"wr",ROI:"roi",EV:"ev",Mise:"avgStake",Profit:"profit"};
 const sortEdges=(obj)=>{const ks=Object.keys(obj||{}).map(Number);const k=ppSort.k,d=ppSort.dir;
  const v=e=>{if(k==="edge")return e;const st=calc(obj[e.toFixed(2)]||obj[e]);return st?st[k]:-1e9;};
  return ks.sort((a,b)=>(v(a)-v(b))*d||(a-b));};
 const ColHeaders=()=>(
 <div style={{display:"grid",gridTemplateColumns:GRIDCOLS,padding:"10px 14px",borderBottom:"1px solid rgba(139,92,246,.2)",background:"rgba(124,58,237,.08)"}}>
 {COLHDR.map(h=>{const k=SORTK[h],on=ppSort.k===k;return(<button key={h} onClick={()=>setPpSort(p=>p.k===k?{k,dir:-p.dir}:{k,dir:k==="edge"?1:-1})} style={{background:"none",border:"none",padding:0,cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:10.5,color:on?"#c4b5fd":"#7c8599",fontWeight:800,textTransform:"none",letterSpacing:0,textAlign:h==="Edge"?"left":"center",whiteSpace:"nowrap"}}>{h}{on?(ppSort.dir>0?" ↑":" ↓"):""}</button>);})}
 </div>
 );

 // Profit formaté : signe fixe + chiffres tabulaires + $ aligné 

 const StatRow=({s,label,isEdge,onClick,noLine})=>{
 if(!s)return null;
 return(
 <div onClick={onClick} style={{display:"grid",gridTemplateColumns:GRIDCOLS,padding:"9px 14px",borderBottom:noLine?"none":"1px solid #0d1628",alignItems:"center",background:roiBg(s.roi),cursor:onClick?"pointer":"default"}}>
 <span style={{fontSize:isEdge?15:13,fontWeight:900,color:"#FFFFFF"}}>{label}</span>
 <span style={{fontSize:11,color:"#cbd5e1",textAlign:"center"}}>{s.cnt}</span>
 <span style={{fontSize:11,color:"#cbd5e1",textAlign:"center"}}>{s.avgOdds.toFixed(2)}</span>
 <span style={{fontSize:11,fontWeight:700,color:roiColor(s.roi),textAlign:"center"}}>{s.wr}%</span>
 <span style={{fontSize:11,fontWeight:700,color:roiColor(s.roi),textAlign:"center"}}>{fmt(s.roi,"%")}</span>
 <span style={{fontSize:11,fontWeight:800,color:roiColor(s.ev),textAlign:"center"}}>{fmt(s.ev,"%")}</span>
 <span style={{fontSize:11,color:"#cbd5e1",textAlign:"center"}}>{s.avgStake}{CURS()}</span>
 <div style={{display:"flex",justifyContent:"flex-end"}}><FmtProfit v={s.profit}/></div>
 </div>
 );
 };

 // EDGE DRILL VIEW 
 if(edgeDrill){
 const {mt,game,edge}=edgeDrill;
 // Get all statsBets with this exact edge+mt+game
 const drillBets=ppBets.filter(b=>{
 const rawE2=edgeOf(b);
 const e=mt==="Map 1+2+3"?snapE6(rawE2):snapE(rawE2);
 return b.ppMapType===mt&&b.game===game&&Math.abs(e-edge)<0.02;
 });
 // Over/Under summary
 const overS=mkS(),underS=mkS();
 drillBets.forEach(b=>{if(b.overUnder==="Over")addS(overS,b);else addS(underS,b);});
 // Group by bkLine (from description) + ppLine
 const lineGroups={};
 drillBets.forEach(b=>{
 // description = "Over 14.5 Kills" → extract number
 const descParts=(b.description||"").split(" ");
 const bkLine=parseFloat(descParts.find(p=>!isNaN(parseFloat(p)))||"");
 const ppLine=parseFloat(b.ppLine);
 const ou=b.overUnder||"?";
 if(isNaN(bkLine)||isNaN(ppLine))return;
 const key=ou+"||"+bkLine.toFixed(1)+"||"+ppLine.toFixed(1);
 if(!lineGroups[key])lineGroups[key]={ou,bkLine,ppLine,data:mkS()};
 addS(lineGroups[key].data,b);
 });
 const sortedLines=Object.values(lineGroups).sort((a,b)=>a.ou.localeCompare(b.ou)||a.bkLine-b.bkLine);
 const soS=calc(overS),suS=calc(underS);

 return(
 <div style={{marginBottom:16}}>
 {/* Back button */}
 <button onClick={()=>setEdgeDrill(null)}
 style={{display:"flex",alignItems:"center",gap:6,background:"none",border:"none",color:"#c4b5fd",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",marginBottom:12,padding:0}}>
 ← {mt} · {game} · Edge +{edge.toFixed(2)}
 </button>

 {/* Over / Under summary */}
 <div style={{background:"rgba(6,10,20,.99)",border:"1px solid rgba(139,92,246,.25)",borderRadius:14,overflow:"hidden",marginBottom:10}}>
 <div style={{padding:"9px 14px",background:"rgba(139,92,246,.07)",borderBottom:"1px solid rgba(139,92,246,.15)"}}>
 <span style={{fontSize:11,fontWeight:800,color:"#c4b5fd",textTransform:"none",letterSpacing:0}}>Over / Under — Edge +{edge.toFixed(2)}</span>
 </div>
 <ColHeaders/>
 {soS&&<StatRow s={soS} label="Over" isEdge={false} noLine={!suS}/>}
 {suS&&<StatRow s={suS} label="Under" isEdge={false} noLine={true}/>}
 </div>

 {/* All lines played at this edge */}
 <div style={{background:"rgba(6,10,20,.99)",border:"1px solid rgba(139,92,246,.2)",borderRadius:14,overflow:"hidden"}}>
 <div style={{padding:"9px 14px",background:"rgba(0,0,0,.3)",borderBottom:"1px solid #0d1628"}}>
 <span style={{fontSize:11,fontWeight:700,color:"#7a9cbd",textTransform:"none",letterSpacing:0}}>Lignes jouées</span>
 </div>
 <div style={{display:"grid",gridTemplateColumns:"40px 44px 44px 28px 38px 38px 44px 44px 40px 54px",padding:"5px 14px",borderBottom:"1px solid #0d1628",background:"rgba(0,0,0,.3)"}}>
 {["O/U","BK","PP","N","Cote","WR","ROI","EV","Mise","Profit"].map(h=>(<span key={h} style={{fontSize:10.5,color:"#3a4a5e",fontWeight:700,textTransform:"none",letterSpacing:0,textAlign:"center"}}>{h}</span>))}
 </div>
 {sortedLines.length===0&&(<div style={{padding:"16px",textAlign:"center",color:"#3a4a5e",fontSize:12}}>Aucune ligne trouvée</div>)}
 {sortedLines.map((l,i)=>{
 const s=calc(l.data);if(!s)return null;
 const isLast=i===sortedLines.length-1;
 // Get the actual bet objects for this line
 const matchBets=drillBets.filter(b=>{
 const descParts2=(b.description||"").split(" ");
 const bkL=parseFloat(descParts2.find(p=>!isNaN(parseFloat(p)))||"");
 const ppL=parseFloat(b.ppLine);
 return b.overUnder===l.ou&&Math.abs(bkL-l.bkLine)<0.05&&Math.abs(ppL-l.ppLine)<0.05;
 });
 return(
 <div key={l.ou+l.bkLine+l.ppLine}>
 <div onClick={()=>setPpBetsDrill(ppBetsDrill&&ppBetsDrill.key===l.ou+l.bkLine+l.ppLine?null:{key:l.ou+l.bkLine+l.ppLine,statsBets:matchBets,label:l.ou+" "+l.bkLine.toFixed(1)+" → PP "+l.ppLine.toFixed(1)})}
 style={{display:"grid",gridTemplateColumns:"40px 44px 44px 28px 38px 38px 44px 44px 40px 44px 20px",padding:"9px 14px",borderBottom:"none",alignItems:"center",background:roiBg(s.roi),cursor:"pointer"}}>
 <span style={{fontSize:11,fontWeight:700,color:l.ou==="Over"?"#22C55E":"#60a5fa",textAlign:"center"}}>{l.ou}</span>
 <span style={{fontSize:12,fontWeight:800,color:"#e0e8f0",textAlign:"center"}}>{l.bkLine.toFixed(1)}</span>
 <span style={{fontSize:12,fontWeight:800,color:"#c4b5fd",textAlign:"center"}}>{l.ppLine.toFixed(1)}</span>
 <span style={{fontSize:11,color:"#cbd5e1",textAlign:"center"}}>{s.cnt}</span>
 <span style={{fontSize:11,color:"#cbd5e1",textAlign:"center"}}>{s.avgOdds.toFixed(2)}</span>
 <span style={{fontSize:11,fontWeight:700,color:roiColor(s.roi),textAlign:"center"}}>{s.wr}%</span>
 <span style={{fontSize:11,fontWeight:700,color:roiColor(s.roi),textAlign:"center"}}>{fmt(s.roi,"%")}</span>
 <span style={{fontSize:11,fontWeight:800,color:roiColor(s.ev),textAlign:"center"}}>{fmt(s.ev,"%")}</span>
 <span style={{fontSize:11,color:"#cbd5e1",textAlign:"center"}}>{s.avgStake}{CURS()}</span>
 <div style={{display:"flex",justifyContent:"flex-end"}}><FmtProfit v={s.profit} fontSize={12}/></div>
 <span style={{fontSize:11,color:"#4a5a6e",textAlign:"center"}}>{(ppBetsDrill&&ppBetsDrill.key)===l.ou+l.bkLine+l.ppLine?<Ic n="up" s={10}/>:<Ic n="down" s={10}/>}</span>
 </div>
 {/* Inline statsBets view */}
 {(ppBetsDrill&&ppBetsDrill.key)===l.ou+l.bkLine+l.ppLine&&matchBets.length>0&&(
 <div style={{background:"rgba(0,0,0,.4)",borderTop:"1px solid #0d1628",borderBottom:isLast?"none":"1px solid #0d1628"}}>
 {matchBets.map((b,bi)=>{
 const isWon=b.status==="won";
 const bkLogo=BK_LOGOS[b.bookmaker]||bkPhotos[b.bookmaker]||null;
 const profitVal=b.profit!=null?b.profit:(isWon?(b.stake||0)*(b.odds-1):-(b.stake||0));
 return(
 <div key={b.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderTop:bi>0?"1px solid rgba(255,255,255,.04)":"none",borderLeft:"2.5px solid "+(isWon?"#22C55E":"#f43f5e")}}>
 <div style={{width:32,height:32,borderRadius:8,overflow:"hidden",flexShrink:0,background:"rgba(255,255,255,.04)"}}>
 <GameLogo game={b.game} size={32}/>
 </div>
 <div style={{flex:1,minWidth:0}}>
 <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:3,flexWrap:"wrap"}}>
 <span style={{fontWeight:800,fontSize:13,color:"#f0f4ff",flexShrink:0}}>{b.player}</span>
 <span style={{color:"#2e3d50",fontSize:11,margin:"0 1px"}}>-</span>
 <span style={{fontSize:11,color:"#8a9eb8",fontWeight:500}}>{(b.description||"").replace(/^(Over|Under)\s/,"")}</span>
 {b.mapTag&&<><span style={{color:"#2e3d50",fontSize:11}}>-</span><span style={{fontSize:10.5,fontWeight:700,color:"#fbbf24",background:"rgba(251,191,36,.1)",padding:"1px 4px",borderRadius:3,border:"1px solid rgba(251,191,36,.2)"}}>{b.mapTag}</span></>}
 </div>
 <div style={{display:"flex",alignItems:"center",gap:0,flexWrap:"wrap"}}>
 <span style={{fontSize:11,fontWeight:700,color:"#7a9cbd"}}>@{b.odds}</span>
 {(bkLogo||b.bookmaker)&&<span style={{color:"#3a4e62",margin:"0 5px",fontSize:11}}>·</span>}
 {bkLogo?<img src={bkLogo} alt={b.bookmaker} style={{width:14,height:14,borderRadius:3,objectFit:"cover"}}/>:<span style={{fontSize:11,color:"#7a9cbd"}}>{b.bookmaker}</span>}
 {b.stake&&<><span style={{color:"#3a4e62",margin:"0 5px",fontSize:11}}>·</span><span style={{fontSize:11,color:"#7a9cbd"}}>{b.stake}{CURS()}</span></>}
 {b.tournament&&(()=>{const tl=_GLOBAL_MEDIA_STORE&&_GLOBAL_MEDIA_STORE["tourney_"+(b.game||"")+"_"+b.tournament];return <><span style={{color:"#3a4e62",margin:"0 5px",fontSize:11}}>·</span>{tl?<img src={tl.replace('__FAILED__','')} alt={b.tournament} style={{width:14,height:14,objectFit:"contain",borderRadius:2,verticalAlign:"middle"}} onError={e=>e.target.style.display="none"}/>:null}<span style={{fontSize:11,color:"#7a9cbd",marginLeft:tl?3:0}}>{b.tournament.split(" ")[0]}</span></>;})()}
 </div>
 </div>
 <div style={{flexShrink:0,textAlign:"right"}}>
 <FmtProfit v={profitVal} fontSize={13}/>
 <div style={{fontSize:10.5,color:isWon?"rgba(110,231,160,.5)":"rgba(239,68,68,.5)",fontWeight:700}}>{isWon?" WIN":" LOSS"}</div>
 </div>
 </div>
 );
 })}
 </div>
 )}
 {!isLast&&<div style={{height:1,background:"#0d1628"}}/>}
 </div>
 );
 })}
 </div>
 </div>
 );
 }

 // MAP TAB 
 const MapTab=({mt})=>{
 const gamesInMt=GAMES.filter(g=>ppBets.some(b=>b.ppMapType===mt&&b.game===g));
 if(gamesInMt.length===0)return(<div style={{padding:24,textAlign:"center",color:"#3a4a5e",fontSize:13}}>Aucun pari {mt}</div>);
 return(
 <div style={{display:"flex",flexDirection:"column",gap:10}}>
 {gamesInMt.map(game=>{
 const gameEdges=sortEdges(matrix[mt][game]);
 if(gameEdges.length===0)return null;
 const tot=mkS();
 gameEdges.forEach(e=>{const d=matrix[mt][game][e.toFixed(2)];if(d){tot.cnt+=d.cnt;tot.won+=d.won;tot.profit+=d.profit;tot.staked+=d.staked;tot.oddsSum+=d.oddsSum;}});
 const gT=calc(tot);
 return(
 <div key={game} style={{background:"rgba(6,10,20,.99)",border:"1px solid rgba(139,92,246,.2)",borderRadius:16,overflow:"hidden"}}>
 <div style={{display:"flex",alignItems:"center",gap:10,padding:"11px 14px",background:"rgba(139,92,246,.06)",borderBottom:"1px solid rgba(139,92,246,.15)"}}>
 <GameLogo game={game} size={20}/>
 <span style={{fontSize:14,fontWeight:800,color:"#e0e8f0"}}>{game}</span>
 {gT&&<>
 <span style={{marginLeft:"auto",fontSize:11,color:"#5a6a7e"}}>{gT.cnt}p</span>
 <span style={{fontSize:12,fontWeight:700,color:roiColor(gT.roi),marginLeft:6}}>{fmt(gT.roi,"%")} ROI</span>
 <span style={{fontSize:12,fontWeight:800,color:gT.ev>=0?"#22C55E":"#EF4444",marginLeft:6}}>{fmt(gT.ev,"%")} EV</span>
 <FmtProfit v={gT.profit} fontSize={12}/>
 </>}
 </div>
 <ColHeaders/>
 {gameEdges.map((e,i)=>{
 const s=calc(matrix[mt][game][e.toFixed(2)]);
 if(!s)return null;
 const isExpanded=edgeDrill&&edgeDrill.mt===mt&&edgeDrill.game===game&&Math.abs(edgeDrill.edge-e)<0.01&&!edgeDrill.fromHeat;
 // Get ppLines for this edge
 const edgeBets=ppBets.filter(function(b){
 var rawE=edgeOf(b);
 var snap=mt==="Map 1+2+3"?snapE6(rawE):snapE(rawE);
 return b.ppMapType===mt&&b.game===game&&Math.abs(snap-e)<0.02;
 });
 const ppLineGroups={};
 edgeBets.forEach(function(b){
 var pl=b.ppLine!=null?parseFloat(b.ppLine):null;
 if(pl===null||isNaN(pl))return;
 var k=pl.toFixed(1);
 if(!ppLineGroups[k])ppLineGroups[k]={ppLine:pl,bets:[],data:mkS()};
 ppLineGroups[k].bets.push(b);
 addS(ppLineGroups[k].data,b);
 });
 const sortedPPLines=Object.values(ppLineGroups).sort(function(a,b){return a.ppLine-b.ppLine;});
 return(
 <div key={e}>
 <StatRow key={e} s={s} label={mt==="Map 1+2+3"?<span>+{e.toFixed(2)}<span style={{display:"block",fontSize:9.5,color:"#8b93a7",fontWeight:700}}>≈ +{(Math.round(e*6)*0.25).toFixed(2)} (1+2)</span></span>:"+"+e.toFixed(2)} isEdge={true} noLine={false} onClick={function(){setEdgeDrill(isExpanded?null:{mt,game,edge:e,fromHeat:false});}}/>
 {/* PP Lines breakdown when expanded */}
 {isExpanded&&sortedPPLines.length>0&&(
 <div style={{background:"rgba(0,0,0,.3)",borderBottom:"1px solid rgba(139,92,246,.1)"}}>
 <div style={{padding:"6px 14px 4px",display:"flex",alignItems:"center",gap:6}}>
 <img src={_B64_PP_LOGO_B64} style={{width:12,height:12,objectFit:"contain"}}/>
 <span style={{fontSize:10.5,color:"#6a5a8e",fontWeight:700,textTransform:"none",letterSpacing:0}}>Lignes PP</span>
 </div>
 {sortedPPLines.map(function(lg){
 var ls=calc(lg.data);
 if(!ls)return null;
 var isLineDrill=ppBetsDrill&&ppBetsDrill.key==="ppline_"+mt+"_"+game+"_"+e.toFixed(2)+"_"+lg.ppLine.toFixed(1);
 return(
 <div key={lg.ppLine}>
 <div onClick={function(){setPpBetsDrill(isLineDrill?null:{key:"ppline_"+mt+"_"+game+"_"+e.toFixed(2)+"_"+lg.ppLine.toFixed(1),statsBets:lg.bets,label:game+" "+mt+" PP "+lg.ppLine.toFixed(1)});}}
 style={{display:"flex",alignItems:"center",gap:8,padding:"8px 14px",cursor:"pointer",background:isLineDrill?"rgba(124,58,237,.12)":"transparent",borderTop:"1px solid rgba(255,255,255,.03)"}}>
 <img src={_B64_PP_LOGO_B64} style={{width:13,height:13,objectFit:"contain",flexShrink:0}}/>
 <span style={{fontSize:13,fontWeight:800,color:"#c4b5fd",minWidth:40}}>{lg.ppLine.toFixed(1)}</span>
 <span style={{fontSize:11,color:"#4a5a6e"}}>{ls.cnt} paris</span>
 <span style={{fontSize:11,fontWeight:700,color:roiColor(ls.roi),marginLeft:"auto"}}>{fmt(ls.roi,"%")}</span>
 <span style={{fontSize:11,fontWeight:700,color:ls.wr>=55?"#22C55E":ls.wr<45?"#EF4444":"#9CA3AF"}}>{ls.wr}%</span>
 <FmtProfit v={ls.profit} fontSize={12}/>
 <span style={{fontSize:11,color:"#4a5a6e"}}><Ic n={isLineDrill?"up":"down"} s={10}/></span>
 </div>
 {isLineDrill&&lg.bets.length>0&&(
 <div style={{background:"rgba(0,0,0,.5)",borderTop:"1px solid #0d1628"}}>
 {lg.bets.map(function(b,bi){
 var isWon=b.status==="won";
 var bkLogo=BK_LOGOS[b.bookmaker]||bkPhotos[b.bookmaker]||null;
 var profitVal=b.profit!=null?b.profit:(isWon?(b.stake||0)*(b.odds-1):-(b.stake||0));
 return(
 <div key={b.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderTop:bi>0?"1px solid rgba(255,255,255,.03)":"none",borderLeft:"2.5px solid "+(isWon?"#22C55E":"#f43f5e")}}>
 <div style={{width:28,height:28,borderRadius:7,overflow:"hidden",flexShrink:0}}>
 <GameLogo game={b.game} size={28}/>
 </div>
 <div style={{flex:1,minWidth:0}}>
 <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:2,flexWrap:"wrap"}}>
 <span style={{fontWeight:800,fontSize:12,color:"#f0f4ff"}}>{b.player}</span>
 <span style={{fontSize:11,color:"#8a9eb8"}}>{(b.description||"").replace(/^(Over|Under)\s/,"")}</span>
 {b.mapTag&&<span style={{fontSize:10.5,fontWeight:700,color:"#fbbf24",background:"rgba(251,191,36,.1)",padding:"1px 4px",borderRadius:3}}>{b.mapTag}</span>}
 {b.overUnder&&<span style={{fontSize:10.5,fontWeight:700,color:b.overUnder==="Over"?"#22C55E":"#60a5fa",background:b.overUnder==="Over"?"rgba(34,197,94,.1)":"rgba(96,165,250,.1)",padding:"1px 5px",borderRadius:3}}>{b.overUnder}</span>}
 </div>
 <div style={{display:"flex",alignItems:"center",gap:0}}>
 <span style={{fontSize:11,color:"#7a9cbd"}}>@{b.odds}</span>
 {bkLogo?<><span style={{color:"#3a4e62",margin:"0 4px",fontSize:11}}>·</span><img src={bkLogo} alt={b.bookmaker} style={{width:12,height:12,borderRadius:3,objectFit:"cover"}}/></>:b.bookmaker?<span style={{color:"#3a4e62",margin:"0 4px",fontSize:11}}>·</span>:null}
 {b.stake&&<><span style={{color:"#3a4e62",margin:"0 4px",fontSize:11}}>·</span><span style={{fontSize:11,color:"#7a9cbd"}}>{b.stake}{CURS()}</span></>}
 {b.datetime&&<><span style={{color:"#3a4e62",margin:"0 4px",fontSize:11}}>·</span><span style={{fontSize:10.5,color:"#3a4a5e"}}>{String(b.datetime).slice(5,10)}</span></>}
 </div>
 </div>
 <div style={{flexShrink:0,textAlign:"right"}}>
 <FmtProfit v={profitVal} fontSize={12}/>
 <div style={{fontSize:10.5,color:isWon?"rgba(110,231,160,.5)":"rgba(239,68,68,.5)",fontWeight:700}}>{isWon?" WIN":" LOSS"}</div>
 </div>
 </div>
 );
 })}
 </div>
 )}
 </div>
 );
 })}
 </div>
 )}
 {i<gameEdges.length-1&&<div style={{height:1,background:"#0d1628"}}/>}
 </div>
 );
 })}
 </div>
 );
 })}
 </div>
 );
 };

 // HEATMAP TAB 
 const HEAT_METRICS=[
 {k:"roi",l:"ROI",fmt:(s)=>fmt(s.roi,"%"),color:(s)=>roiColor(s.roi),bg:(s)=>roiBg(s.roi)},
 {k:"prog",l:"% Prog",fmt:(s)=>fmt(s.roi,"%"),color:(s)=>roiColor(s.roi),bg:(s)=>roiBg(s.roi)},
 {k:"profit",l:"Profit",fmt:(s)=>fmt(s.profit,"$"),color:(s)=>s.profit>=0?"#22C55E":"#EF4444",bg:(s)=>s.profit>=0?"rgba(110,231,160,.07)":"rgba(239,68,68,.08)"},
 {k:"ev",l:"EV",fmt:(s)=>fmt(s.ev,"%"),color:(s)=>s.ev>=0?"#22C55E":"#EF4444",bg:(s)=>s.ev>=0?"rgba(110,231,160,.07)":"rgba(239,68,68,.08)"},
 {k:"wr",l:"WR",fmt:(s)=>s.wr+"%",color:(s)=>s.wr>=55?"#22C55E":s.wr<45?"#EF4444":"#fbbf24",bg:(s)=>s.wr>=55?"rgba(110,231,160,.07)":s.wr<45?"rgba(239,68,68,.08)":"rgba(251,191,36,.05)"},
 {k:"cnt",l:"Paris",fmt:(s)=>String(s.cnt),color:(s)=>"#c4b5fd",bg:(s)=>"rgba(139,92,246,.05)"},
 ];
 const heatMetric=(ppStatsDrill&&ppStatsDrill.heatMetric)||"roi";
 const setHeatMetric=v=>setPpStatsDrill(prev=>({...(prev||{}),heatMetric:v}));
 const HeatTab=()=>{
 const heatDrill=(ppStatsDrill&&ppStatsDrill.heatDrill)||null;
 const metric=HEAT_METRICS.find(m=>m.k===heatMetric)||HEAT_METRICS[0];
 if(heatDrill){
 const {mt,game}=heatDrill;
 const gameEdges=sortEdges((matrix[mt]&&matrix[mt][game])||{});
 return(
 <div>
 <button onClick={()=>setPpStatsDrill(prev=>({...(prev||{}),heatDrill:null}))}
 style={{display:"flex",alignItems:"center",gap:6,background:"none",border:"none",color:"#c4b5fd",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",marginBottom:10,padding:0}}>
 ← {mt} — {game}
 </button>
 <div style={{background:"rgba(6,10,20,.99)",border:"1px solid rgba(139,92,246,.2)",borderRadius:14,overflow:"hidden"}}>
 <ColHeaders/>
 {gameEdges.map((e,i)=>{
 const s=calc(matrix[mt][game][e.toFixed(2)]);if(!s)return null;
 return(<StatRow key={e} s={s} label={mt==="Map 1+2+3"?<span>+{e.toFixed(2)}<span style={{display:"block",fontSize:9.5,color:"#8b93a7",fontWeight:700}}>≈ +{(Math.round(e*6)*0.25).toFixed(2)} (1+2)</span></span>:"+"+e.toFixed(2)} isEdge={true} noLine={i===gameEdges.length-1} onClick={()=>setEdgeDrill({mt,game,edge:e})}/>);
 })}
 </div>
 </div>
 );
 }
 // 4 separate tables by game
 return(
 <div>
 {/* Metric selector dropdown */}
 <div style={{display:"flex",justifyContent:"flex-end",marginBottom:10}}>
 <div style={{position:"relative",display:"inline-block"}}>
 <select value={heatMetric} onChange={e=>setHeatMetric(e.target.value)}
 style={{appearance:"none",WebkitAppearance:"none",background:"rgba(139,92,246,.15)",border:"1px solid rgba(139,92,246,.4)",borderRadius:8,color:"#c4b5fd",fontSize:11,fontWeight:700,padding:"5px 28px 5px 10px",cursor:"pointer",fontFamily:"Inter,sans-serif",outline:"none"}}>
 {HEAT_METRICS.map(m=>(<option key={m.k} value={m.k}>{m.l}</option>))}
 </select>
 <span style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:"#c4b5fd",fontSize:11}}><Ic n="down" s={10}/></span>
 </div>
 </div>
 {/* One table per game */}
 <div style={{display:"flex",flexDirection:"column",gap:12}}>
 {GAMES.filter(game=>ppBets.some(b=>b.game===game)).map(game=>{
 // Collect all edges for this game across all map types
 const gameAllEdges=new Set();
 MAP_TYPES.forEach(mt=>Object.keys(((matrix[mt]&&matrix[mt][game])||{})).forEach(e=>gameAllEdges.add(parseFloat(e))));
 const edgeCols=[...gameAllEdges].sort((a,b)=>a-b);
 if(edgeCols.length===0)return null;
 return(
 <div key={game} style={{borderRadius:14,overflow:"hidden",border:"1px solid rgba(139,92,246,.2)"}}>
 {/* Game header */}
 {(()=>{
 const gTot=mkS();
 MAP_TYPES.forEach(mt2=>Object.values((matrix[mt2]&&matrix[mt2][game])||{}).forEach(d=>{gTot.cnt+=d.cnt;gTot.won+=d.won;gTot.profit+=d.profit;gTot.staked+=d.staked;gTot.oddsSum+=d.oddsSum;}));
 const gS=calc(gTot);
 return(
 <div style={{display:"flex",alignItems:"center",gap:6,padding:"9px 12px",background:"rgba(139,92,246,.07)",borderBottom:"1px solid rgba(139,92,246,.15)",flexWrap:"wrap"}}>
 <GameLogo game={game} size={16}/>
 <span style={{fontSize:13,fontWeight:800,color:"#e0e8f0"}}>{game}</span>
 {gS&&<>
 <span style={{fontSize:11,color:"#5a6a7e",marginLeft:4}}>{gS.cnt}p</span>
 <span style={{fontSize:11,fontWeight:700,color:roiColor(gS.roi)}}>{fmt(gS.roi,"%")} ROI</span>
 <span style={{fontSize:11,fontWeight:700,color:gS.ev>=0?"#22C55E":"#EF4444"}}>{fmt(gS.ev,"%")} EV</span>
 <span style={{fontSize:11,fontWeight:800,color:gS.profit>=0?"#22C55E":"#EF4444",marginLeft:"auto"}}>{fmt(gS.profit,"$")}</span>
 </>}
 {!gS&&<span style={{fontSize:10.5,color:"#4a5a6e",marginLeft:"auto"}}>{metric.l}</span>}
 </div>
 );
 })()}
 <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}>
 <table style={{borderCollapse:"collapse",tableLayout:"fixed",width:"max-content",minWidth:"100%"}}>
 <thead>
 <tr>
 <th style={{position:"sticky",left:0,zIndex:2,background:"rgba(8,10,20,.98)",width:82,padding:"5px 10px",borderBottom:"1px solid #0d1628",borderRight:"1px solid #0d1628",fontSize:10.5,color:"#3a4a5e",fontWeight:700,textAlign:"left"}}>Map</th>
 {edgeCols.map(e=>(<th key={e} style={{minWidth:44,padding:"5px 4px",borderBottom:"1px solid #0d1628",borderRight:"1px solid #0d1628",fontSize:10.5,color:"#3a4a5e",fontWeight:700,textAlign:"center",background:"rgba(0,0,0,.3)"}}>+{e.toFixed(2)}</th>))}
 </tr>
 </thead>
 <tbody>
 {MAP_TYPES.filter(mt=>ppBets.some(b=>b.ppMapType===mt&&b.game===game)).map((mt,ri,arr)=>(
 <tr key={mt}>
 <td style={{position:"sticky",left:0,zIndex:2,background:"rgba(8,10,20,.98)",padding:"7px 10px",borderBottom:ri<arr.length-1?"1px solid #0d1628":"none",borderRight:"1px solid #0d1628"}}>
 <span style={{fontSize:10.5,color:"#7a9cbd",fontWeight:700,whiteSpace:"nowrap"}}>{mt}</span>
 </td>
 {edgeCols.map(e=>{
 const d=matrix[mt]&&matrix[mt][game]&&matrix[mt][game][e.toFixed(2)];
 const s=d?calc(d):null;
 const cellBg=s?metric.bg(s):"transparent";
 const cellColor=s?metric.color(s):"#151e2c";
 const cellVal=s?metric.fmt(s):"—";
 return(
 <td key={e} onClick={()=>s&&setEdgeDrill({mt,game,edge:e})}
 style={{background:cellBg,borderRight:"1px solid #0d1628",borderBottom:ri<arr.length-1?"1px solid #0d1628":"none",padding:"5px 3px",cursor:s?"pointer":"default",textAlign:"center",verticalAlign:"middle",minWidth:44}}>
 <div style={{fontSize:11,fontWeight:800,color:cellColor}}>{cellVal}</div>
 {s&&<div style={{fontSize:10.5,color:"#3a4a5e"}}>{s.cnt}p</div>}
 </td>
 );
 })}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 );
 })}
 </div>
 {/* Legend */}
 <div style={{display:"flex",gap:8,marginTop:8,flexWrap:"wrap",alignItems:"center"}}>
 {heatMetric==="roi"||heatMetric==="prog"||heatMetric==="ev"?[["#22C55E","≥+15%"],["rgba(163,228,188,.8)","+5-15%"],["rgba(251,191,36,.8)","±5%"],["rgba(249,115,22,.8)","-5-15%"],["#EF4444","≤-15%"]].map(([col,lbl])=>(
 <div key={lbl} style={{display:"flex",alignItems:"center",gap:3}}><div style={{width:10,height:10,borderRadius:2,background:col}}/><span style={{fontSize:10.5,color:"#4a5a6e"}}>{lbl}</span></div>
 )):null}
 
 </div>
 </div>
 );
 };

 return(
 <div style={{marginBottom:16}}>
 <button onClick={()=>setPpSecOpen(v=>!v)} style={{display:"flex",alignItems:"center",gap:8,marginBottom:10,width:"100%",background:"transparent",border:"none",padding:0,cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
 <img src={_B64_PP_LOGO_B64} alt="PP" style={{width:20,height:20,borderRadius:5,objectFit:"cover",flexShrink:0}}/>
 <span style={{fontSize:13,fontWeight:700,color:"#c4b5fd",flex:1}}>Analyse PrizePicks</span>
 <span style={{fontSize:11,color:"#6a5a8e"}}>{ppBetsFiltered?ppBetsFiltered.length:ppBets.length} paris PP</span>
 <span style={{width:26,height:26,borderRadius:8,background:"rgba(124,58,237,.12)",border:"1px solid rgba(124,58,237,.3)",display:"flex",alignItems:"center",justifyContent:"center",color:"#c4b5fd"}}><Ic n={ppSecOpen?"up":"down"} s={12}/></span>
 </button>
 {ppSecOpen&&<>
 {(function(){
 var seg=function(opts,val,set,col){return(<div style={{flex:1,display:"flex",gap:3,background:"#070b16",border:"1px solid rgba(255,255,255,.06)",borderRadius:12,padding:3}}>
 {opts.map(function(o){var on=val===o.k;return <button key={o.l} onClick={function(){set(o.k);}} style={{flex:1,padding:"8px 2px",borderRadius:9,border:"none",background:on?"linear-gradient(135deg,"+col[0]+","+col[1]+")":"transparent",boxShadow:on?"0 3px 12px "+col[0]+"55":"none",color:on?"#fff":"#6b7489",fontSize:12.5,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap",transition:"all .15s"}}>{o.l}</button>;})}
 </div>);};
 var row=function(t,el){return <div style={{display:"flex",alignItems:"center",gap:10}}><div style={{width:44,fontSize:10.5,color:"#8b7fb0",fontWeight:800,textTransform:"none",letterSpacing:0}}>{t}</div>{el}</div>;};
 var setOU=function(v){setPpOU(v);setPpOUApplied(v);};
 var setMap=function(v){setPpMapFilter(v);setPpMapFilterApplied(v);};
 var active=false;
 return(
 <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:12,padding:"12px 12px 10px",background:"linear-gradient(160deg,rgba(124,58,237,.10),rgba(15,21,36,.9) 60%)",border:"1px solid rgba(139,92,246,.22)",borderRadius:16}}>
 {row("Sens",seg([{k:"",l:"Tous"},{k:"Over",l:"Over"},{k:"Under",l:"Under"}],ppOUApplied,setOU,["#7c3aed","#a855f7"]))}
 {active&&<button onClick={function(){setOU("");setMap("");setPpSortByCount(false);}} style={{alignSelf:"flex-end",background:"transparent",border:"none",color:"#EF4444",fontSize:11.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",padding:"2px 0 0"}}>✕ Réinitialiser</button>}
 </div>);
 })()}
 <div style={{display:"flex",gap:5,marginBottom:12,overflowX:"auto",paddingBottom:2}}>
 {[{k:"combiner",l:" Combiner"},{k:"Map 1+2",l:"Map 1+2"},{k:"Map 3",l:"Map 3"},{k:"Map 1+2+3",l:"Map 1+2+3"},{k:"heat",l:" Heatmap"}].map(t=>(
 <button key={t.k} onClick={()=>{setPpStatsTab(t.k);setPpStatsDrill(null);}} style={tabStyle(ppStatsTab===t.k)}>{t.l}</button>
 ))}
 </div>
 {ppStatsTab==="combiner"&&(()=>{
 // Combine Map 1+2 + Map 3 stats per game per edge
 const combined={};
 GAMES.forEach(game=>{
 combined[game]={};
 ["Map 1+2","Map 3"].forEach(mt=>{
 if(!matrix[mt]||!matrix[mt][game])return;
 Object.entries(matrix[mt][game]).forEach(([eKey,d])=>{
 if(!combined[game][eKey])combined[game][eKey]=mkS();
 if(d){combined[game][eKey].cnt+=d.cnt;combined[game][eKey].won+=d.won;combined[game][eKey].profit+=d.profit;combined[game][eKey].staked+=d.staked;combined[game][eKey].oddsSum+=d.oddsSum;}
 });
 });
 });
 const gamesWithData=GAMES.filter(g=>Object.keys(combined[g]||{}).length>0);
 if(gamesWithData.length===0)return <div style={{padding:24,textAlign:"center",color:"#3a4a5e",fontSize:13}}>Aucun pari Map 1+2 ou Map 3</div>;
 return(
 <div style={{display:"flex",flexDirection:"column",gap:10}}>
 {gamesWithData.map(game=>{
 const gameEdges=sortEdges(combined[game]);
 const tot=mkS();
 gameEdges.forEach(e=>{const d=combined[game][e.toFixed(2)];if(d){tot.cnt+=d.cnt;tot.won+=d.won;tot.profit+=d.profit;tot.staked+=d.staked;tot.oddsSum+=d.oddsSum;}});
 const gT=calc(tot);
 return(
 <div key={game} style={{background:"rgba(6,10,20,.99)",border:"1px solid rgba(139,92,246,.2)",borderRadius:16,overflow:"hidden"}}>
 <div style={{display:"flex",alignItems:"center",gap:10,padding:"11px 14px",background:"rgba(139,92,246,.06)",borderBottom:"1px solid rgba(139,92,246,.15)"}}>
 <GameLogo game={game} size={20}/>
 <span style={{fontSize:14,fontWeight:800,color:"#e0e8f0"}}>{game}</span>
 <span style={{fontSize:11,color:"#5a6a7e",marginLeft:4}}>Map 1+2 + Map 3</span>
 {gT&&<>
 <span style={{marginLeft:"auto",fontSize:11,color:"#5a6a7e"}}>{gT.cnt}p</span>
 <span style={{fontSize:12,fontWeight:700,color:roiColor(gT.roi),marginLeft:6}}>{fmt(gT.roi,"%")} ROI</span>
 <span style={{fontSize:12,fontWeight:800,color:gT.profit>=0?"#22C55E":"#EF4444",marginLeft:6}}>{fmt(gT.profit,"$")}</span>
 </>}
 </div>
 <ColHeaders/>
 {gameEdges.map((e,i)=>{
 const s=calc(combined[game][e.toFixed(2)]);
 if(!s)return null;
 return(
 <div key={e}>
 <StatRow s={s} label={"+"+e.toFixed(2)} isEdge={true} noLine={i===gameEdges.length-1}/>
 {i<gameEdges.length-1&&<div style={{height:1,background:"#0d1628"}}/>}
 </div>
 );
 })}
 </div>
 );
 })}
 </div>
 );
 })()}
 {ppStatsTab==="Map 1+2"&&(<MapTab mt="Map 1+2"/>)}
 {ppStatsTab==="Map 3"&&(<MapTab mt="Map 3"/>)}
 {ppStatsTab==="Map 1+2+3"&&(<MapTab mt="Map 1+2+3"/>)}
 {ppStatsTab==="heat"&&(<HeatTab/>)}
 </>}
 </div>
 );
 })()}
 </>);
}

export function statsJeux(ctx){
 const {allPlayers,bankroll,betsForDisplay,openDrill,perGameStats,playersExpanded,playersWorst,setExplore,setPlayersExpanded,setPlayersWorst,setSimF,setStatFilt,setStatsGameOpen,settledFiltered,sfOf,simF,simMode,statFilt,statsBets,statsGameOpen,teamLogos}=ctx;
 return (<>
 {/* PAR JEU — accordéons, du plus payant au moins payant */}
 {(()=>{const mx=Math.max(1,...ALL_GAMES.map(g=>Math.abs((perGameStats[g]||{}).profit||0)));window.__gMx=mx;return null;})()}
 {[...ALL_GAMES].sort((a,b)=>(perGameStats[b]?perGameStats[b].profit:-1e12)-(perGameStats[a]?perGameStats[a].profit:-1e12)).map(game=>{
 const gs=perGameStats[game];
 const fOn=statFilt[game]&&Object.values(sfOf(game)).some(v=>!v);
 if(!gs&&fOn&&settledFiltered.some(b=>b.game===game))return(
  <div key={game} style={{display:"flex",alignItems:"center",gap:10,padding:"14px 16px",marginBottom:10,borderRadius:16,background:"#111827",border:"1px solid #1F2937"}}>
   <GameLogo game={game} size={22}/><span style={{flex:1,fontSize:14,fontWeight:700,color:"#e5e7eb"}}>{game} <span style={{color:"#6b7280",fontWeight:500}}>· aucun pari avec ces filtres</span></span>
   <button onClick={()=>setStatFilt(o=>{const r={...o};delete r[game];try{localStorage.setItem("stat_filt",JSON.stringify(r));}catch(e){}return r;})} style={{height:32,padding:"0 12px",borderRadius:9,border:"1px solid rgba(124,58,237,.5)",background:"rgba(124,58,237,.15)",color:"#ddd6fe",fontSize:12.5,fontWeight:700,cursor:"pointer"}}>Réinitialiser</button>
  </div>);
 if(!gs)return null;
 const cfg=GAME_CFG[game]||{accent:"#9CA3AF"};
 const isOpen=!!statsGameOpen[game];
 const toggle=()=>setStatsGameOpen(s=>({...s,[game]:!s[game]}));
 
 return(
 <div key={game} style={{marginBottom:10}}>
 {/* Accordéon header */}
 <button onClick={toggle} style={{width:"100%",display:"flex",flexDirection:"column",alignItems:"stretch",background:"#111827",border:"1px solid "+(isOpen?cfg.accent+"55":"#1F2937"),borderRadius:isOpen?"14px 14px 0 0":"14px",padding:"12px 14px",cursor:"pointer",fontFamily:"'Inter',sans-serif",transition:"all .2s ease",textAlign:"left"}}>
 {/* Top row */}
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
 <div style={{display:"flex",alignItems:"center",gap:8}}>
 <GameLogo game={game} size={18}/>
 <span style={{fontSize:14,fontWeight:700,color:cfg.accent}}>{game}</span>
 <span style={{fontSize:11,color:"#6B7280"}}>{gs.count} paris</span>
 </div>
 <div style={{display:"flex",alignItems:"center",gap:8}}>
 <span style={{padding:"2px 8px",borderRadius:6,background:gs.profit>=0?"rgba(34,197,94,0.1)":"rgba(239,68,68,0.1)",fontSize:11,fontWeight:700,color:gs.profit>=0?"#22C55E":"#EF4444"}}>{fmtM(gs.profit)}</span>
 <span style={{fontSize:11,color:"#6B7280",transform:isOpen?"rotate(180deg)":"none",transition:"transform .2s",flexShrink:0}}><Ic n="down" s={12}/></span>
 </div>
 </div>
 {/* Stats row */}
 <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
 <span style={{fontSize:12,color:"#9CA3AF",fontWeight:600}}>{gs.won}-{gs.count-gs.won} · {gs.wr.toFixed(0)}%</span>
 <span style={{fontSize:11,color:"#6B7280"}}>·</span>
 <span style={{fontSize:11,fontWeight:700,color:gs.roi>=0?"#22C55E":"#EF4444"}}>{gs.roi>=0?"+":""}{gs.roi.toFixed(1)}% ROI</span>
 </div>
 {(()=>{const pg=bankroll>0?gs.profit/bankroll*100:0;const w=Math.min(100,Math.abs(gs.profit)/(window.__gMx||1)*100);const c=gs.profit>=0?"#22C55E":"#EF4444";return <div style={{display:"flex",alignItems:"center",gap:8,marginTop:2}}><div style={{flex:1,height:7,borderRadius:4,background:"rgba(255,255,255,.06)",overflow:"hidden"}}><div style={{width:w+"%",height:"100%",borderRadius:4,background:c}}/></div><span style={{fontSize:11.5,fontWeight:800,color:c,minWidth:52,textAlign:"right",whiteSpace:"nowrap"}}>{pg>=0?"+":""}{Math.abs(pg)>=100?Math.round(pg):pg.toFixed(1)}%<span style={{color:"#6b7280",fontWeight:700,fontSize:10,marginLeft:3}}>BK</span></span></div>;})()}
 </button>

 {isOpen&&(
 <div style={{background:"#111827",border:"1px solid #1F2937",borderTop:"none",borderRadius:"0 0 14px 14px",overflow:"hidden",fontVariantNumeric:"tabular-nums"}}>
 <GamePlayerSearch game={game} bets={statsBets} allPlayers={allPlayers} teamLogos={teamLogos}/>
 {simMode&&<SimGameExtra game={game} bets={betsForDisplay} f={simF[GNORM(game)]||{}} setF={v=>setSimF(o=>{const n={...o},g=GNORM(game);if(!v.ou&&!(v.tags||[]).length)delete n[g];else n[g]=v;return n;})}/>}
 {(()=>{
 const Hd=JHd,Row=JRow;
 const lineNum=x=>parseFloat(String(x).replace(/[^0-9.]/g,""))||0;
 return(<>
 {(gs.overS||gs.underS)&&<><JSec t="Over / Under"/>
 <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8,padding:"0 14px 12px"}}>
 {[{l:"Over",s:gs.overS},{l:"Under",s:gs.underS}].filter(x=>x.s).map(x=>{const r=x.s;const n=r.count!=null?r.count:r.n;const w=r.won!=null?r.won:Math.round((r.wr||0)*n/100);const wr=n?w/n*100:0;const roi=r.staked?r.profit/r.staked*100:null;return(
  <button key={x.l} onClick={()=>setExplore({title:game+" · "+x.l,initial:[{k:"game",label:"Jeu : "+game,fn:b=>b.game===game},{k:"sens",label:"Sens : "+x.l,fn:b=>b.overUnder===x.l}]})} style={{textAlign:"left",padding:"12px",borderRadius:14,border:"1px solid rgba(255,255,255,.08)",background:"#0b1120",cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
   <div style={{fontSize:11,fontWeight:800,color:"#9ca3af",letterSpacing:"1px"}}>{x.l.toUpperCase()}</div>
   <div style={{fontSize:21,fontWeight:900,color:r.profit>=0?"#22C55E":"#EF4444",margin:"4px 0 2px"}}>{fmtM(r.profit)}</div>
   <div style={{fontSize:12,color:"#9ca3af"}}>{w}-{n-w} · {Math.round(wr)}%{roi!=null?" · ROI "+(roi>=0?"+":"")+roi.toFixed(1)+"%":""}</div></button>);})}
 </div></>}
 {((gs.duels&&gs.duels.length)||(gs.liveS&&gs.liveS.count)||(game==="CS2"&&(gs.hsS||gs.hsNonS)))?<><JSec t="Type de pari"/><Hd a="Type"/></>:null}
 {gs.duels&&gs.duels.length>0&&gs.duels.map(r=><Row key="duel" l={<span style={{display:"inline-flex",alignItems:"center",gap:6}}><Ic n="swords" s={13}/>Duel</span>} r={r} col="#FBBF24"/>)}
 {gs.liveS&&gs.liveS.count>0&&<Row key="live" l={<span style={{display:"inline-flex",alignItems:"center",gap:6}}><span style={{width:7,height:7,borderRadius:4,background:"#FF4757"}}/>Live</span>} r={gs.liveS}/>}
 {gs.liveS&&gs.liveS.count>0&&gs.nonLiveS&&<Row key="nonlive" l="Non-live" r={gs.nonLiveS}/>}
 {game==="CS2"&&gs.hsS&&<Row key="hs" l="Headshots" r={gs.hsS}/>}
 {game==="CS2"&&gs.hsNonS&&<Row key="kl" l="Kills" r={gs.hsNonS}/>}
 <LinesBlock game={game} bets={settledFiltered} allPlayers={allPlayers} onPlayer={openPlayerSheet}/>
 </>);
 })()}

 {/* Maps */}
 {gs.maps.length>0&&<><JSec t="Maps"/><JHd a="Map"/>{gs.maps.map(m=><JRow key={m.tag} l={m.tag} r={m} onClick={()=>openDrill({game,league:null,filterType:"map",filterValue:m.tag})}/>)}</>}
 {/* Top / Pires joueurs */}
 {gs.topP.length>0&&(()=>{
 var showAll=playersExpanded===game;
 var worst=playersWorst;
 var sorted=[...(gs.allPlayers||[])].sort(function(a,b){return worst?a.profit-b.profit:b.profit-a.profit;});
 var displayList=showAll?sorted.slice(0,50):sorted.slice(0,5);
 var col="#A78BFA";
 return(<>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"20px 14px 10px",borderTop:"1px solid #1F2937"}}>
 <span style={{display:"flex",alignItems:"center",gap:10,fontSize:17,color:"#fff",fontWeight:900,fontFamily:"'Inter',sans-serif"}}><span style={{width:4,height:18,borderRadius:2,background:"#a78bfa"}}/>{worst?"Pires":"Top"} {showAll?"50":"5"} joueurs</span>
 <div style={{display:"flex",gap:6,alignItems:"center"}}>
 <div style={{display:"flex",background:"#070b16",border:"1px solid rgba(255,255,255,.07)",borderRadius:9,padding:2}}>
 {[[false,"Meilleurs"],[true,"Pires"]].map(function(o){var on=worst===o[0];return <button key={o[1]} onClick={function(){setPlayersWorst(o[0]);}} style={{padding:"4px 9px",borderRadius:7,border:"none",background:on?(o[0]?"rgba(239,68,68,.25)":"rgba(34,197,94,.22)"):"transparent",color:on?"#fff":"#6B7280",fontSize:11,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{o[1]}</button>;})}
 </div>
 <button onClick={function(){setPlayersExpanded(showAll?null:game);}} style={{background:"none",border:"none",color:"#8b93a7",fontSize:11,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{showAll?"Réduire":"Voir 50"}</button>
 </div>
 </div>
 {displayList.map(function(p,i){
 var pl=bpl(allPlayers,p.player,p.game);
 var src=getAvatarSrc(pl);
 return(
 <div key={p.player} onClick={function(){openDrill({game,league:null,filterType:"player",filterValue:p.player});}} style={{display:"flex",alignItems:"center",gap:11,padding:"9px 14px",borderBottom:"1px solid #1F2937",cursor:"pointer"}}>
 <span style={{fontSize:12,color:i<3?(worst?"#EF4444":"#fbbf24"):"#6B7280",fontWeight:800,width:20,textAlign:"center"}}>{i+1}</span>
 <div style={{width:38,height:38,borderRadius:"50%",overflow:"hidden",background:"#1f2937",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",border:"1px solid rgba(255,255,255,.08)"}}>
 {src?<img src={src} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:<span style={{fontSize:14,fontWeight:800,color:"#9ca3af"}}>{(p.player||"?")[0].toUpperCase()}</span>}
 </div>
 <div onClick={function(e){e.stopPropagation();openPlayerSheet(p.player);}} style={{flex:1,minWidth:0,fontWeight:700,fontSize:14.5,color:"#F3F4F6",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><span style={{display:"inline-flex",alignItems:"center",gap:7,maxWidth:"100%"}}><span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.player}</span>{(function(){var lg=pl&&pl.team&&(teamLogos[pl.team+"__"+game]||pl.team_logo_url);return lg?<img src={lg} alt="" style={{width:18,height:18,objectFit:"contain",flexShrink:0}}/>:null;})()}</span></div>
 <span style={{fontWeight:800,fontSize:15,color:p.profit>=0?"#22C55E":"#EF4444"}}>{fmtM(p.profit)}</span>
 </div>
 );
 })}
 </>);
 })()}

 {/* Positions */}
 {gs.roles.some(r=>r.role&&r.role!=="Inconnu")&&<><JSec t="Positions"/><JHd a="Position"/>{gs.roles.map(r=><JRow key={r.role} l={r.role} r={r} icon={<PosIcon role={r.role} game={game} size={18}/>} onClick={()=>openDrill({game,league:null,filterType:"role",filterValue:r.role})}/>)}</>}
 {/* Tournois (retiré) */}
 {gs.tourneys.length>0&&<><JSec t={game==="LoL"||game==="Valorant"?"Tournois / ligues":"Tournois"}/><JHd a="Tournoi"/>{gs.tourneys.map(t=><JRow key={t.name} l={t.name} r={t} icon={t.name==="Hors tournoi"?<Ic n="ban" s={14} c="#6B7280"/>:<LeagueLogo league={t.name} size={18}/>} onClick={()=>openDrill({game,league:null,filterType:"tourney",filterValue:t.name})}/>)}</>}
 {game==="LoL"&&<ChampSimple bets={settledFiltered} allPlayers={allPlayers}/>}
 </div>
 )}
 </div>
 );
 })}

 </>);
}

export function statsBookmakers(ctx){
 const {bkDrillGame,bkDrillOpen,bkDrillStats,bkPhotos,bkStatsSorted,openDrill,setBkDrillGame,setBkDrillOpen}=ctx;
 return (<div style={{display:"flex",flexDirection:"column",gap:12}}>
  <div style={{background:"rgba(10,12,28,.99)",border:"1px solid rgba(255,255,255,.07)",borderRadius:16,overflow:"hidden"}}>
   <div style={{padding:"13px 16px",borderBottom:"1px solid rgba(255,255,255,.06)",display:"flex",alignItems:"center",gap:8}}>
    <span style={{fontSize:11,color:"#A78BFA",fontWeight:800,letterSpacing:0,textTransform:"none"}}>
     {bkDrillGame?bkDrillOpen+" → "+bkDrillGame:bkDrillOpen||"Bookmakers"}
    </span>
    {bkDrillOpen&&(
     <div style={{display:"flex",alignItems:"center",gap:6,marginLeft:"auto"}}>
      {bkDrillGame&&<button onClick={()=>setBkDrillGame(null)} style={{fontSize:11,color:"#6B7280",background:"rgba(255,255,255,.06)",border:"none",borderRadius:6,padding:"3px 8px",cursor:"pointer",fontFamily:"Inter,sans-serif"}}>← {bkDrillOpen}</button>}
      <button onClick={()=>{setBkDrillOpen(null);setBkDrillGame(null);}} style={{fontSize:11,color:"#EF4444",background:"rgba(239,68,68,.1)",border:"none",borderRadius:6,padding:"3px 8px",cursor:"pointer",fontFamily:"Inter,sans-serif"}}>✕</button>
     </div>
    )}
   </div>
   {/* Niveau 1 — liste bookmakers */}
   {!bkDrillOpen&&(
    <div>
     {bkStatsSorted.map(([bk,s])=>{
      const wr=s.count>0?(s.won/s.count*100).toFixed(0):0;
      const roi=s.staked>0?(s.profit/s.staked*100):0;
      const avgOdds=s.count>0?(s.oddsSum/s.count).toFixed(2):0;
      const logo=BK_LOGOS[bk]||bkPhotos[bk];
      return(
       <button key={bk} onClick={()=>openDrill({filterType:"bk",filterValue:bk})} style={{width:"100%",padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",background:"transparent",border:"none",borderBottom:"1px solid #1F2937",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
        <div style={{display:"flex",alignItems:"center",gap:9}}>
         {logo?<img src={logo} alt={bk} style={{width:34,height:34,borderRadius:9,objectFit:"cover",flexShrink:0}}/>:<span style={{width:34,height:34,borderRadius:9,background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.08)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:900,color:"#cbd5e1",flexShrink:0}}>{String(bk||"?").charAt(0).toUpperCase()}</span>}
         <div style={{minWidth:0}}>
          <div style={{fontWeight:700,fontSize:14,color:"#E5E7EB"}}>{bk}</div>
          <div style={{fontSize:12,color:"#9CA3AF",whiteSpace:"nowrap"}}>{s.won}-{s.count-s.won} · {wr}% · @{avgOdds} · {Math.round(s.staked).toLocaleString("fr-CA")}$ misés</div>
         </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
         <div style={{textAlign:"right"}}>
          <div style={{fontWeight:700,fontSize:14,color:s.profit>=0?"#22C55E":"#EF4444"}}>{fmtM(s.profit)}</div>
          <div style={{fontSize:11,color:roi>=0?"#22C55E":"#EF4444"}}>{roi>=0?"+":""}{roi.toFixed(1)}% ROI</div>
         </div>
         <span style={{color:"#4a5a6e",fontSize:18}}>›</span>
        </div>
       </button>
      );
     })}
    </div>
   )}
   {/* Niveau 2 — bookmaker → jeux */}
   {bkDrillOpen&&!bkDrillGame&&(()=>{
    const bkData=bkDrillStats[bkDrillOpen]||{};
    const games=ALL_GAMES.filter(g=>bkData[g]&&bkData[g].count>0);
    if(games.length===0)return <div style={{padding:"30px",textAlign:"center",color:"#4a5a6e"}}>Aucun paris</div>;
    return(
     <div>
      
      {games.map(g=>{
       const s=bkData[g];
       const cfg=GAME_CFG[g]||{accent:"#9CA3AF"};
       const wr=s.count>0?(s.won/s.count*100).toFixed(0):0;
       const roi=s.staked>0?(s.profit/s.staked*100):0;
       return(
        <button key={g} onClick={()=>setBkDrillGame(g)} style={{width:"100%",padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",background:"transparent",border:"none",borderBottom:"1px solid #1F2937",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
         <div>
          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
           <GameLogo game={g} size={16}/>
           <span style={{fontWeight:700,fontSize:13,color:cfg.accent}}>{g}</span>
           <span style={{fontSize:11,color:"#6B7280"}}>{s.count} paris</span>
          </div>
          <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
           {[["WR",wr+"%",parseFloat(wr)>55?"#22C55E":parseFloat(wr)<45?"#EF4444":"#9CA3AF"],["ROI",(roi>=0?"+":"")+roi.toFixed(1)+"%",roi>=0?"#22C55E":"#EF4444"],["@"+(s.count>0?(s.oddsSum/s.count).toFixed(2):"?"),"cote moy","#9CA3AF"],["Over",s.over.c+"p","#60A5FA"],["Under",s.under.c+"p","#818CF8"],["Live",s.live.c+"p","#F59E0B"],["HS",s.hs.c+"p","#EC4899"]].map(([v,l,c])=>(
            <span key={l} style={{fontSize:11,color:"#4a5a6e"}}><span style={{color:c,fontWeight:700}}>{v}</span> {l}</span>
           ))}
          </div>
         </div>
         <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontWeight:700,fontSize:14,color:s.profit>=0?"#22C55E":"#EF4444"}}>{fmtM(s.profit)}</span>
          <span style={{color:"#4a5a6e",fontSize:18}}>›</span>
         </div>
        </button>
       );
      })}
     </div>
    );
   })()}
   {/* Niveau 3 — bookmaker + jeu → détail complet */}
   {bkDrillOpen&&bkDrillGame&&(()=>{
    const s=(bkDrillStats[bkDrillOpen]||{})[bkDrillGame];
    if(!s)return null;
    const wr=s.count>0?(s.won/s.count*100):0;
    const roi=s.staked>0?(s.profit/s.staked*100):0;
    const statRow=(label,data,color)=>{
     if(!data||data.c===0)return null;
     const w2=data.c>0?(data.w/data.c*100).toFixed(0):0;
     const wc=parseFloat(w2)>55?"#22C55E":parseFloat(w2)<45?"#EF4444":"#9CA3AF";
     return(
      <div key={label} style={{display:"grid",gridTemplateColumns:"90px 44px 44px 1fr",gap:"0 8px",padding:"7px 16px",borderTop:"1px solid rgba(255,255,255,.03)",alignItems:"center"}}>
       <span style={{fontSize:11,fontWeight:700,color:color||"#9CA3AF"}}>{label}</span>
       <span style={{fontSize:11,color:"#6B7280",textAlign:"center"}}>{data.c}p</span>
       <span style={{fontSize:11,fontWeight:700,color:wc,textAlign:"center"}}>{w2}%</span>
       <span style={{fontSize:11,fontWeight:700,color:data.p>=0?"#22C55E":"#EF4444",textAlign:"right"}}>{fmtM(data.p)}</span>
      </div>
     );
    };
    const ppRows=Object.values(s.ppEdges).sort((a,b)=>a.edge-b.edge);
    const oddsRows=Object.values(s.oddsRanges).sort((a,b)=>a.lo-b.lo).filter(r=>r.count>0);
    return(
     <div>
      <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(255,255,255,.06)",display:"flex",gap:8,flexWrap:"wrap"}}>
       {[
        {l:"Paris",v:s.count,c:"#c4b5fd"},
        {l:"WR",v:wr.toFixed(0)+"%",c:wr>55?"#22C55E":wr<45?"#EF4444":"#9CA3AF"},
        {l:"ROI",v:(roi>=0?"+":"")+roi.toFixed(1)+"%",c:roi>=0?"#22C55E":"#EF4444"},
        {l:"Profit",v:fmtM(s.profit),c:s.profit>=0?"#22C55E":"#EF4444"},
        {l:"Cote moy",v:"@"+(s.count>0?(s.oddsSum/s.count).toFixed(2):"?"),c:"#9CA3AF"},
       ].map(x=>(
        <div key={x.l} style={{flex:"1 1 auto",background:"rgba(124,58,237,.06)",border:"1px solid rgba(124,58,237,.1)",borderRadius:8,padding:"6px 10px",minWidth:60}}>
         <div style={{fontSize:14,fontWeight:900,color:x.c}}>{x.v}</div>
         <div style={{fontSize:10.5,color:"#4a5a6e",textTransform:"none",letterSpacing:0}}>{x.l}</div>
        </div>
       ))}
      </div>
      <div style={{padding:"4px 0"}}>
       <div style={{display:"grid",gridTemplateColumns:"90px 44px 44px 1fr",gap:"0 8px",padding:"5px 16px"}}>
        {[["Catégorie","left"],["Paris","center"],["WR%","center"],["Profit","right"]].map(([l,a])=>(
         <span key={l} style={{fontSize:10.5,color:"#374151",fontWeight:600,textTransform:"none",letterSpacing:0,textAlign:a}}>{l}</span>
        ))}
       </div>
       {statRow("Over",s.over,"#60A5FA")}
       {statRow("Under",s.under,"#818CF8")}
       {statRow("Live",s.live,"#F59E0B")}
       {statRow("Headshot",s.hs,"#EC4899")}
       {statRow("Non-HS",s.nonHs,"#9CA3AF")}
      </div>
      {ppRows.length>0&&(
       <div style={{borderTop:"1px solid rgba(255,255,255,.06)",padding:"10px 16px 6px"}}>
        <div style={{fontSize:11,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:6}}>PP Edge</div>
        <div style={{display:"grid",gridTemplateColumns:"90px 44px 44px 1fr",gap:"0 8px",padding:"3px 0",marginBottom:2}}>
         {[["Edge","left"],["Paris","center"],["WR%","center"],["Profit","right"]].map(([l,a])=>(
          <span key={l} style={{fontSize:10.5,color:"#374151",fontWeight:600,textTransform:"none",letterSpacing:0,textAlign:a}}>{l}</span>
         ))}
        </div>
        {ppRows.map(r=>{
         const w3=r.count>0?(r.won/r.count*100).toFixed(0):0;
         return(
          <div key={r.edge} style={{display:"grid",gridTemplateColumns:"90px 44px 44px 1fr",gap:"0 8px",padding:"5px 0",borderTop:"1px solid rgba(255,255,255,.03)",alignItems:"center"}}>
           <span style={{fontSize:12,fontWeight:800,color:"#c4b5fd"}}>+{r.edge}</span>
           <span style={{fontSize:11,color:"#6B7280",textAlign:"center"}}>{r.count}p</span>
           <span style={{fontSize:11,fontWeight:700,color:parseFloat(w3)>55?"#22C55E":parseFloat(w3)<45?"#EF4444":"#9CA3AF",textAlign:"center"}}>{w3}%</span>
           <span style={{fontSize:11,fontWeight:700,color:r.profit>=0?"#22C55E":"#EF4444",textAlign:"right"}}>{fmtM(r.profit)}</span>
          </div>
         );
        })}
       </div>
      )}
      {oddsRows.length>0&&(
       <div style={{borderTop:"1px solid rgba(255,255,255,.06)",padding:"10px 16px 6px"}}>
        <div style={{fontSize:11,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:6}}>Cotes par tranches</div>
        <div style={{display:"grid",gridTemplateColumns:"90px 44px 44px 1fr",gap:"0 8px",padding:"3px 0",marginBottom:2}}>
         {[["Tranche","left"],["Paris","center"],["WR%","center"],["Profit","right"]].map(([l,a])=>(
          <span key={l} style={{fontSize:10.5,color:"#374151",fontWeight:600,textTransform:"none",letterSpacing:0,textAlign:a}}>{l}</span>
         ))}
        </div>
        {oddsRows.map(r=>{
         const w4=r.count>0?(r.won/r.count*100).toFixed(0):0;
         return(
          <div key={r.label} style={{display:"grid",gridTemplateColumns:"90px 44px 44px 1fr",gap:"0 8px",padding:"5px 0",borderTop:"1px solid rgba(255,255,255,.03)",alignItems:"center"}}>
           <span style={{fontSize:11,color:"#c8d4e8",fontWeight:700}}>{r.label}</span>
           <span style={{fontSize:11,color:"#6B7280",textAlign:"center"}}>{r.count}p</span>
           <span style={{fontSize:11,fontWeight:700,color:parseFloat(w4)>55?"#22C55E":parseFloat(w4)<45?"#EF4444":"#9CA3AF",textAlign:"center"}}>{w4}%</span>
           <span style={{fontSize:11,fontWeight:700,color:r.profit>=0?"#22C55E":"#EF4444",textAlign:"right"}}>{fmtM(r.profit)}</span>
          </div>
         );
        })}
       </div>
      )}
     </div>
    );
   })()}
  </div>

 </div>);
}

export function statsTest(ctx){
 const {DEFAULT_TEST_FILTER,setTestFilter,setTestFilterDraft,statsSettled,testFilter,testFilterDraft}=ctx;
 return ((()=>{
       const allTourneys=[...new Set(statsSettled.map(b=>b.tournament||"Hors tournoi"))].sort();
       const allLeagues=[...new Set(statsSettled.map(b=>b.league).filter(Boolean))].sort();
 const f=testFilterDraft;

 // Check if draft differs from applied
 const setsEqual=(a,b)=>a.size===b.size&&[...a].every(v=>b.has(v));
 const isDirty=(
 !setsEqual(f.games,testFilter.games)||
 f.headshot!==testFilter.headshot||
 f.live!==testFilter.live||
 f.overUnder!==testFilter.overUnder||
 f.oddsMin!==testFilter.oddsMin||
 f.oddsMax!==testFilter.oddsMax||
 f.ppEdgeMin!==testFilter.ppEdgeMin||
 f.ppEdgeMax!==testFilter.ppEdgeMax||
 !setsEqual(f.hideTourneys,testFilter.hideTourneys)||
 !setsEqual(f.hideLeagues,testFilter.hideLeagues)||
 !setsEqual(f.hideRoles,testFilter.hideRoles)
 );

 // Count applied filters
 const appliedCount=[
 testFilter.games.size<4,
 testFilter.headshot!=="all",
 testFilter.live!=="all",
 testFilter.overUnder!=="all",
 testFilter.oddsMin||testFilter.oddsMax,
 testFilter.hideTourneys.size>0,
 testFilter.hideLeagues.size>0,
 testFilter.hideRoles.size>0,
 testFilter.ppEdgeMin||testFilter.ppEdgeMax,
 ].filter(Boolean).length;

 const Sec=({label,children})=>(
 <div style={{marginBottom:12}}>
 <div style={{fontSize:11,color:"#fcd34d",fontWeight:800,letterSpacing:".6px",marginBottom:7,textTransform:"uppercase"}}>{label}</div>
 {children}
 </div>
 );
 const chip=(on)=>({minHeight:34,padding:"6px 13px",borderRadius:10,border:"1px solid "+(on?"rgba(251,191,36,.5)":"rgba(255,255,255,.08)"),background:on?"rgba(251,191,36,.15)":"rgba(255,255,255,.02)",color:on?"#fbbf24":"#6B7280",fontSize:11,fontWeight:on?700:500,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"});
 const redChip=(on)=>({minHeight:32,padding:"6px 12px",borderRadius:10,border:"1px solid "+(on?"rgba(239,68,68,.5)":"rgba(255,255,255,.08)"),background:on?"rgba(239,68,68,.12)":"rgba(255,255,255,.02)",color:on?"#EF4444":"#6B7280",fontSize:11,fontWeight:on?700:500,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"});
 const inp={background:"rgba(0,0,0,.35)",border:"1px solid rgba(251,191,36,.22)",borderRadius:10,height:40,padding:"0 12px",color:"#fde68a",fontSize:14,fontFamily:"Inter,sans-serif",outline:"none",width:"100%",boxSizing:"border-box"};
 const set=(key,val)=>setTestFilterDraft(prev=>({...prev,[key]:val}));
 const toggleSet=(key,val)=>setTestFilterDraft(prev=>{const s=new Set(prev[key]);s.has(val)?s.delete(val):s.add(val);return{...prev,[key]:s};});

 return(
 <div style={{marginBottom:16,padding:16,background:"radial-gradient(120% 80% at 100% 0%,rgba(251,191,36,.12),rgba(0,0,0,0) 55%),linear-gradient(180deg,#14110a,#0d0b07)",border:"1px solid rgba(251,191,36,.3)",borderRadius:18,boxShadow:"0 12px 40px rgba(0,0,0,.35)"}}>

 {/* Header */}
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,paddingBottom:10,borderBottom:"1px solid rgba(251,191,36,.1)"}}>
 <div style={{display:"flex",alignItems:"center",gap:8}}>
 <span style={{fontSize:18}}><Ic n="flask" s={18} c="#fbbf24"/></span>
 <div>
 <div style={{fontSize:16,color:"#fde68a",fontWeight:900}}>Filtres du test</div>
 
 </div>
 </div>
 {appliedCount>0&&(
 <div style={{display:"flex",alignItems:"center",gap:5}}>
 <div style={{width:7,height:7,borderRadius:"50%",background:"#22C55E",boxShadow:"0 0 6px #22C55E"}}/>
 <span style={{fontSize:10,color:"#22C55E",fontWeight:700}}>{appliedCount} filtre{appliedCount>1?"s":""} actif{appliedCount>1?"s":""}</span>
 </div>
 )}
 </div>

 {/* JEUX */}
 <Sec label="Jeux inclus">
 <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
 {["CS2","LoL","Dota2","Valorant"].map(g=>{
 const on=f.games.has(g);
 return(
 <button key={g} onClick={()=>{const ng=new Set(f.games);on?ng.delete(g):ng.add(g);set("games",ng);}}
 style={{...chip(on),display:"flex",alignItems:"center",gap:4}}>
 <GameLogo game={g} size={15}/>{g}
 </button>
 );
 })}
 </div>
 </Sec>

 {/* DIRECTION */}
 <Sec label="Direction">
 <div style={{display:"flex",gap:5}}>
 {[["all","Tous"],["over","↑ Over"],["under","↓ Under"]].map(([v,l])=>(
 <button key={v} onClick={()=>set("overUnder",v)} style={chip(f.overUnder===v)}>{l}</button>
 ))}
 </div>
 </Sec>

 {/* HEADSHOT + LIVE */}
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
 <Sec label="Headshots">
 <div style={{display:"flex",gap:4}}>
 {[["all","Tous"],["yes","Avec HS"],["no","Sans HS"]].map(([v,l])=>(
 <button key={v} onClick={()=>set("headshot",v)} style={{...chip(f.headshot===v),flex:1,textAlign:"center",padding:"6px 0"}}>{l}</button>
 ))}
 </div>
 </Sec>
 <Sec label="Live">
 <div style={{display:"flex",gap:4}}>
 {[["all","Tous"],["yes",""],["no",""]].map(([v,l])=>(
 <button key={v} onClick={()=>set("live",v)} style={{...chip(f.live===v),flex:1,textAlign:"center",padding:"6px 0"}}>{v==="yes"?"Live":v==="no"?"Pré-match":l}</button>
 ))}
 </div>
 </Sec>
 </div>

 {/* COTES */}
 <Sec label="Cote (min → max)">
 <div style={{display:"flex",gap:6,alignItems:"center"}}>
 <input type="number" inputMode="decimal" step="0.01" placeholder="Min 1.5" value={f.oddsMin} onChange={e=>set("oddsMin",e.target.value)} style={{...inp,flex:1}}/>
 <span style={{color:"#4a5a6e",flexShrink:0}}>→</span>
 <input type="number" inputMode="decimal" step="0.01" placeholder="Max 2.0" value={f.oddsMax} onChange={e=>set("oddsMax",e.target.value)} style={{...inp,flex:1}}/>
 </div>
 </Sec>

 {/* PP EDGE */}
 <Sec label="Edge PP (valeur abs. min → max)">
 <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:4}}>
 <input type="number" inputMode="decimal" step="0.1" placeholder="Min 0.5" value={f.ppEdgeMin} onChange={e=>set("ppEdgeMin",e.target.value)} style={{...inp,flex:1}}/>
 <span style={{color:"#4a5a6e",flexShrink:0}}>→</span>
 <input type="number" inputMode="decimal" step="0.1" placeholder="Max 3.0" value={f.ppEdgeMax} onChange={e=>set("ppEdgeMax",e.target.value)} style={{...inp,flex:1}}/>
 </div>
 
 </Sec>

 {/* POSITIONS */}
 {(()=>{
 const PRESET=["Top Laner","Jungler","Mid Laner","Bot Laner","Support","Carry","Offlane","Hard Support","AWPer","Rifler","IGL","Duelist","Initiator","Sentinel","Entry"];
 const extra=[...new Set(statsSettled.map(b=>b.role).filter(Boolean))];
 const merged=[...new Set([...PRESET,...extra])].sort();
 return(
 <Sec label={`Masquer positions${f.hideRoles.size>0?` · ${f.hideRoles.size} `:""}`}>
 <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
 {merged.map(r=>{
 const on=f.hideRoles.has(r);
 return <button key={r} onClick={()=>toggleSet("hideRoles",r)} style={redChip(on)}>{on?"✕ ":""}{r}</button>;
 })}
 </div>
 </Sec>
 );
 })()}

 {/* LIGUES */}
 {allLeagues.length>0&&(
 <Sec label={`Masquer ligues${f.hideLeagues.size>0?` · ${f.hideLeagues.size} `:""}`}>
 <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
 {allLeagues.map(l=>{
 const on=f.hideLeagues.has(l);
 return <button key={l} onClick={()=>toggleSet("hideLeagues",l)} style={redChip(on)}>{on?"✕ ":""}{l}</button>;
 })}
 </div>
 </Sec>
 )}

 {/* TOURNOIS */}
 {allTourneys.length>0&&(
 <Sec label={`Masquer tournois${f.hideTourneys.size>0?` · ${f.hideTourneys.size} `:""}`}>
 <div style={{display:"flex",gap:5,flexWrap:"wrap",maxHeight:130,overflowY:"auto"}}>
 {allTourneys.map(t=>{
 const on=f.hideTourneys.has(t);
 return <button key={t} onClick={()=>toggleSet("hideTourneys",t)} style={redChip(on)}>{on?"✕ ":""}{t}</button>;
 })}
 </div>
 </Sec>
 )}

 {/* BOUTONS APPLY + RESET */}
 <div style={{display:"flex",gap:8,marginTop:8}}>
 <button onClick={()=>{setTestFilter({...testFilterDraft,games:new Set(testFilterDraft.games),hideTourneys:new Set(testFilterDraft.hideTourneys),hideLeagues:new Set(testFilterDraft.hideLeagues),hideRoles:new Set(testFilterDraft.hideRoles)});}}
 style={{flex:1,padding:"13px",borderRadius:12,border:"none",background:isDirty?"linear-gradient(135deg,#d4a017,#f5c842)":"rgba(251,191,36,.15)",color:isDirty?"#1a1000":"#6a5a3e",fontSize:13,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif",letterSpacing:.3,boxShadow:isDirty?"0 2px 12px rgba(212,160,23,.4)":"none",transition:"all .2s"}}>
 {isDirty?"Appliquer le test":"✓ Appliqué"}
 </button>
 <button onClick={()=>{setTestFilterDraft(DEFAULT_TEST_FILTER);setTestFilter(DEFAULT_TEST_FILTER);}}
 style={{padding:"13px 16px",borderRadius:12,border:"1px solid rgba(251,191,36,.3)",background:"transparent",color:"#fcd34d",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
 ↺ Reset
 </button>
 </div>

 {isDirty&&<div style={{marginTop:8,fontSize:11.5,color:"#f59e0b",textAlign:"center"}}>Modifications non appliquées</div>}
 </div>
 );
 })());
}

export function ecranStats(ctx){
 const {DEFAULT_TEST_FILTER,allPlayers,backingUp,bankroll,bets,betsForDisplay,bkDrillGame,bkDrillOpen,bkDrillStats,bkPhotos,bkStatsSorted,bkrolls,candleTF,cloudBks,downloadBackup,exportCSV,exportJSON,importJSON,mediaStore,openDrill,perGameStats,playersExpanded,playersWorst,ppBetsDrill,ppMapFilterApplied,ppOUApplied,ppSecOpen,ppSort,ppStatsDrill,ppStatsTab,restoreCloud,setActiveTourneys,setBets,setBkDrillGame,setBkDrillOpen,setCandleTF,setExplore,setMediaStore,setPlayersExpanded,setPlayersWorst,setPpBetsDrill,setPpMapFilter,setPpMapFilterApplied,setPpOU,setPpOUApplied,setPpSecOpen,setPpSort,setPpSortByCount,setPpStatsDrill,setPpStatsTab,setSavedTourneys,setSimF,setStatFilt,setStatsChartMode,setStatsGameOpen,setStatsMonth,setStatsSim,setStatsTab,setTestFilter,setTestFilterDraft,setTestingOpen,settledFiltered,sfOf,showToast,simF,simMode,statFilt,statsBets,statsChartMode,statsDrill,statsGameOpen,statsMonth,statsMonths,statsSettled,statsTab,teamLogos,testFilter,testFilterDraft,testingOpen}=ctx;
 return (<div className="view-enter" style={{display:statsDrill?"none":"block"}}>
 <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
 <div style={{fontSize:16,fontWeight:800,textTransform:"none",letterSpacing:0,color:"#dce8ff"}}>{simMode?"Stats Simulation":"Statistiques"}</div>
 {simMode?<button onClick={()=>{setStatsSim(null);setStatsMonth("");setStatsTab("sim");}} style={{height:36,padding:"0 12px",borderRadius:10,border:"1px solid rgba(56,189,248,.6)",background:"rgba(56,189,248,.15)",color:"#e0f2fe",fontSize:13,fontWeight:800,cursor:"pointer",whiteSpace:"nowrap"}}>← Retour</button>:null}
 <select value={statsMonth} onChange={e=>setStatsMonth(e.target.value)} aria-label="Mois"
  style={{marginLeft:"auto",height:36,padding:"0 12px",borderRadius:10,border:"1px solid "+(statsMonth?"rgba(167,139,250,.6)":"rgba(255,255,255,.1)"),background:statsMonth?"rgba(124,58,237,.18)":"#0f1524",color:"#fff",fontSize:13,fontWeight:700,fontFamily:"Inter,sans-serif",colorScheme:"dark"}}>
  <option value="">Tous les mois</option>
  {statsMonths.map(k=>{const l=new Date(k+"-15").toLocaleDateString("fr-FR",{month:"long",year:"numeric"});return <option key={k} value={k}>{l.charAt(0).toUpperCase()+l.slice(1)}</option>;})}
 </select>
 </div>

 {/* TAB BAR : APERÇU / JEUX / JOUEURS / TOURNOIS / PLUS */}
 <div className="st-tabs" style={{display:"flex",gap:18,marginBottom:16,borderBottom:"1px solid rgba(255,255,255,.07)",overflowX:"auto",WebkitOverflowScrolling:"touch",scrollbarWidth:"none",WebkitMaskImage:"linear-gradient(90deg,#000 0,#000 calc(100% - 28px),transparent)",maskImage:"linear-gradient(90deg,#000 0,#000 calc(100% - 28px),transparent)",paddingRight:24}}>
 {[{k:"apercu",l:"Aperçu"},{k:"jeux",l:"Jeux"},{k:"clubs",l:"Clubs"},{k:"tournois",l:"Tournois"},{k:"cote_bk",l:"Bookmakers"},{k:"resume",l:"Résumé"},{k:"tags",l:"Tags"},{k:"ou",l:"Over/Under"},{k:"sim",l:"Simulation"},{k:"plus",l:"Plus"}].filter(t=>simMode?(t.k!=="sim"&&t.k!=="cote_bk"):(t.k!=="tags"&&t.k!=="ou"&&t.k!=="resume")).map(t=>{
 const on=statsTab===t.k;
 return(
 <button key={t.k} aria-selected={on} onClick={()=>setStatsTab(t.k)}
 style={{background:"none",border:"none",padding:"0 0 10px",color:on?"#A78BFA":"#6B7280",fontSize:12,fontWeight:800,letterSpacing:0,textTransform:"none",cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap",borderBottom:"2px solid "+(on?"#A78BFA":"transparent"),transition:"all .15s"}}>
 {t.l}
 </button>
 );
 })}
 </div>

 {statsTab==="plus"&&(()=>{const nF=[testFilter.games.size<4,testFilter.headshot!=="all",testFilter.live!=="all",testFilter.overUnder!=="all",testFilter.oddsMin||testFilter.oddsMax,testFilter.hideTourneys.size>0,testFilter.hideLeagues.size>0,testFilter.hideRoles.size>0,testFilter.ppEdgeMin||testFilter.ppEdgeMax].filter(Boolean).length;
  return <button onClick={()=>setTestingOpen(v=>!v)} style={{width:"100%",display:"flex",alignItems:"center",gap:14,padding:"16px",marginBottom:testingOpen?10:16,borderRadius:18,border:"1px solid "+(testingOpen?"rgba(251,191,36,.55)":"rgba(251,191,36,.25)"),background:"radial-gradient(130% 150% at 100% 0%,rgba(251,191,36,"+(testingOpen?.28:.14)+"),rgba(17,24,39,0) 60%),#111827",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
   <span style={{width:50,height:50,borderRadius:15,background:"linear-gradient(135deg,#f5c842,#d4a017)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,boxShadow:"0 6px 18px rgba(212,160,23,.35)"}}><Ic n="flask" s={24} c="#1a1000"/></span>
   <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:17,fontWeight:900,color:"#fde68a"}}>Mode Test</span><span style={{display:"block",fontSize:12.5,color:"#c9b88a",marginTop:2}}>{nF?nF+" filtre"+(nF>1?"s":"")+" actif"+(nF>1?"s":"")+" sur toutes les stats":"Désactivé"}</span></span>
   <span role="switch" aria-checked={testingOpen} style={{width:50,height:30,borderRadius:15,background:testingOpen?"#f5c842":"#374151",position:"relative",flexShrink:0,transition:"background .2s"}}><span style={{position:"absolute",top:3,left:testingOpen?23:3,width:24,height:24,borderRadius:12,background:"#fff",boxShadow:"0 1px 3px rgba(0,0,0,.4)",transition:"left .2s"}}/></span>
  </button>;})()}
 {/* TESTING PANEL */}
 {statsTab==="plus"&&testingOpen&&statsTest({DEFAULT_TEST_FILTER,setTestFilter,setTestFilterDraft,statsSettled,testFilter,testFilterDraft})}

 {statsTab==="plus"&&(()=>{
 const Item=({icon,color,title,sub,onClick,children,danger,right})=>{const Tag=children?"label":"button";return(
  <Tag onClick={onClick} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 14px",background:"transparent",border:"none",borderTop:"1px solid "+SV.line,cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif",boxSizing:"border-box"}}>
   <span style={{width:36,height:36,borderRadius:11,background:color+"1f",color,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Ic n={icon} s={17}/></span>
   <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:14.5,fontWeight:700,color:danger?"#EF4444":SV.text}}>{title}</span><span style={{display:"block",fontSize:12,color:SV.sub,marginTop:2}}>{sub}</span></span>
   {right||<span style={{color:"#4b5563",fontSize:18}}>›</span>}
   {children}
  </Tag>);};
 const Group=({t,children})=>(<><SuiviLabel>{t}</SuiviLabel><div style={{background:SV.card,border:"1px solid "+SV.line,borderRadius:16,overflow:"hidden",marginTop:-1}}><div style={{marginTop:-1}}>{children}</div></div></>);
 return(
 <div style={{marginBottom:16}}>
  <Group t="SAUVEGARDE">
   <Item icon="cloud" color="#22C55E" title={backingUp?"Sauvegarde en cours…":"Sauvegarde complète"} onClick={downloadBackup}/>
   <Item icon="down" color="#60A5FA" title="Exporter en CSV" onClick={exportCSV}/>
  </Group>
  {cloudBks.length>0&&<Group t="RESTAURER">
   {cloudBks.slice(0,3).map(b=><Item key={b.k} icon="cloud" color="#38BDF8" title={"Sauvegarde du "+b.d.split("-").reverse().join("/")} sub="Supabase · hebdomadaire" onClick={()=>{if(window.confirm("Remettre les paris et logos manquants depuis la sauvegarde du "+b.d+" ?"))restoreCloud(b.k);}}/>)}
  </Group>}
  <details style={{marginTop:14}}><summary style={{cursor:"pointer",listStyle:"none",fontSize:12,fontWeight:800,color:"#6b7280",letterSpacing:"1px",padding:"6px 2px"}}>AVANCÉ ▾</summary>
  <div style={{background:SV.card,border:"1px solid "+SV.line,borderRadius:16,overflow:"hidden",marginTop:6}}><div style={{marginTop:-1}}>
   <Item icon="down" color="#A78BFA" title="Exporter en JSON" onClick={exportJSON}/>
   <Item icon="up" color="#F59E0B" title="Importer un JSON">
    <input type="file" accept=".json" style={{display:"none"}} onChange={e=>{if(e.target.files[0])importJSON(e.target.files[0]);e.target.value="";}}/>
   </Item>
   <Item icon="upload" color="#22C55E" title="Renvoyer les logos de cet appareil" onClick={async()=>{
    let local={};try{local=JSON.parse(localStorage.getItem("v7_media_store")||"{}");}catch(e){}
    const all={...local,..._GLOBAL_MEDIA_STORE};const rows=Object.entries(all).filter(([k,v])=>v&&!String(v).includes("__FAILED__")).map(([k,v])=>({key:"logo:"+k,value:JSON.stringify(v),updated_at:Date.now()}));
    try{for(let i=0;i<rows.length;i+=40)await cloudDb("media_store?on_conflict=key",{method:"POST",body:rows.slice(i,i+40),prefer:"resolution=merge-duplicates"});
     const nT=rows.filter(r=>r.key.startsWith("logo:tourney_")).length;showToast(rows.length+" logo(s) envoyés · dont "+nT+" tournois","#22C55E");}catch(e){showToast("Erreur : "+((e&&e.message)||e),"#EF4444");}}}/>
  </div></div></details>
 </div>);
 })()}

 {statsTab==="sim"&&!simMode&&<SimulationTab allPlayers={allPlayers} cap={(bkrolls[0]&&Number(bkrolls[0].start))||1000} realBets={bets} onStats={L=>{setStatsSim(L);setStatsMonth("");setStatsTab("apercu");try{window.scrollTo(0,0);}catch(e){}}}
  onTour={(g,name,target,opts)=>{const G=GNORM(g)||g;let t=target;
   if(!t){t=(opts&&opts.name)||name;setSavedTourneys(p=>({...p,[G]:[...new Set([...((p||{})[G]||[]),t])]}));
    if(opts&&opts.logo){(async()=>{let u=opts.logo;try{if(u.startsWith("data:")){const bl=await (await fetch(u)).blob();u=await supaUploadPhoto(new File([bl],"logo.png",{type:bl.type||"image/png"}),"tourneys");}else if(u.startsWith("http")&&!u.includes("/storage/v1/object/public/"))u=await supaUploadPhotoFromUrl(u,"tourneys");}catch(e){}
     const st={..._GLOBAL_MEDIA_STORE,...mediaStore,["tourney_"+G+"_"+t]:u};definir__GLOBAL_MEDIA_STORE(st);setMediaStore(st);try{applyMediaStore(st);}catch(e){}})();}}
   if(t!==name){definir_TOUR_ALIAS({...TOUR_ALIAS,[cutNorm(name)]:t});try{localStorage.setItem("v7_tour_alias",JSON.stringify(TOUR_ALIAS));}catch(e){}
    cloudDb("settings?on_conflict=key",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{key:"tour_alias",value:TOUR_ALIAS}]}).catch(()=>{});
    setBets(prev=>prev.map(b=>b.tournament&&cutNorm(b.tournament)===cutNorm(name)?{...b,tournament:t,updatedAt:Date.now()}:b));}
   setActiveTourneys(p=>({...(p||{}),[G]:{name:t}}));showToast("Tournoi « "+t+" » actif pour "+G,"#22C55E");}}/>}
 {statsTab==="apercu"&&statsApercu({bkPhotos,candleTF,ppBetsDrill,ppMapFilterApplied,ppOUApplied,ppSecOpen,ppSort,ppStatsDrill,ppStatsTab,setCandleTF,setPpBetsDrill,setPpMapFilter,setPpMapFilterApplied,setPpOU,setPpOUApplied,setPpSecOpen,setPpSort,setPpSortByCount,setPpStatsDrill,setPpStatsTab,setStatsChartMode,settledFiltered,statsChartMode})}

 {/* ONGLET ANALYSE */}
 {statsTab==="clubs"&&<ClubsTab bets={statsBets} allPlayers={allPlayers} teamLogos={teamLogos}/>}

 


 {statsTab==="jeux"&&statsJeux({allPlayers,bankroll,betsForDisplay,openDrill,perGameStats,playersExpanded,playersWorst,setExplore,setPlayersExpanded,setPlayersWorst,setSimF,setStatFilt,setStatsGameOpen,settledFiltered,sfOf,simF,simMode,statFilt,statsBets,statsGameOpen,teamLogos})}

 {/* Over / Under */}
  {statsTab==="champs"&&<ChampStats allPlayers={allPlayers} bets={settledFiltered}/>}
 {statsTab==="resume"&&simMode&&<SimSummary bets={betsForDisplay}/>}
 {statsTab==="tags"&&simMode&&<SimTagStats bets={betsForDisplay}/>}
 {statsTab==="ou"&&simMode&&<SimOUStats bets={betsForDisplay}/>}
 {statsTab==="cote_bk"&&!simMode&&(
  statsBookmakers({bkDrillGame,bkDrillOpen,bkDrillStats,bkPhotos,bkStatsSorted,openDrill,setBkDrillGame,setBkDrillOpen})
 )}

 {statsTab==="tournois"&&(()=>{
 const byGame={};
 ALL_GAMES.forEach(game=>{
 const gs=perGameStats[game];
 if(!gs)return;
 const list=(gs.tourneys||[]).map(t=>({...t,game}));
 if(list.length>0)byGame[game]=list.sort((a,b)=>b.profit-a.profit);
 });
 const hasAny=Object.keys(byGame).length>0;
 if(!hasAny)return <div style={{fontSize:12,color:"#4a5a6e",textAlign:"center",padding:"30px 0"}}>Aucun tournoi pour l'instant</div>;
 const GAME_ACCENT={CS2:"#F97316",Dota2:"#EF4444",LoL:"#A78BFA",Valorant:"#EF4444"};
 return(
 <div style={{display:"flex",flexDirection:"column",gap:16}}>
 {ALL_GAMES.filter(g=>byGame[g]).sort((a,b)=>byGame[b].reduce((t,x)=>t+x.profit,0)-byGame[a].reduce((t,x)=>t+x.profit,0)).map(game=>{
 const list=byGame[game];const gp=list.reduce((t,x)=>t+x.profit,0);
 const accent=GAME_ACCENT[game]||"#A78BFA";
 return(
 <div key={game}>
 {/* Header jeu */}
 <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:8,paddingBottom:6,borderBottom:`1.5px solid ${accent}33`}}>
 <GameLogo game={game} size={16}/>
 <span style={{fontSize:12,fontWeight:800,color:accent,textTransform:"none",letterSpacing:0}}>{game}</span>
 <span style={{fontSize:11,color:"#4a5a6e",marginLeft:"auto"}}>{list.reduce((s,t)=>s+t.count,0)} paris</span>
 <span style={{fontSize:12.5,fontWeight:800,color:gp>=0?"#22C55E":"#EF4444"}}>{fmtM(gp)}</span>
 </div>
 <div className="stat-bloc">
 {list.map(t=>{
 const wr=t.count>0?(t.won/t.count*100):0;
 const roi=t.staked>0?(t.profit/t.staked*100):0;
 return(
 <div key={t.name} className="stat-row" onClick={()=>openDrill({game,filterType:"tourney",filterValue:t.name})} style={{cursor:"pointer",opacity:t.count<5?.45:1}}>
 <div style={{display:"flex",alignItems:"center",gap:9}}>
 {t.name==="Hors tournoi"?<span style={{fontSize:14}}><Ic n="ban" s={14} c="#6B7280"/></span>:<LeagueLogo league={t.name} size={20}/>}
 <div>
 <div style={{fontWeight:700,fontSize:13,color:t.name==="Hors tournoi"?"#9CA3AF":"#E5E7EB"}}>{t.name}</div>
 <div style={{fontSize:11,color:"#6B7280"}}>{t.won}-{t.count-t.won} · {wr.toFixed(0)}%</div>
 </div>
 </div>
 <div style={{textAlign:"right"}}>
 <div style={{fontWeight:700,fontSize:13,color:t.profit>=0?"#22C55E":"#EF4444"}}>{fmtM(t.profit)}</div>
 <div style={{fontSize:11,color:roi>=0?"#22C55E":"#EF4444"}}>{roi>=0?"+":""}{roi.toFixed(1)}%</div>
 </div>
 </div>
 );
 })}
 </div>
 </div>
 );
 })}
 </div>
 );
 })()}
 </div>);
}

export function detailStats(ctx){
 const {allPlayers,drillPeriod,openDrill,ppKillMetric,setDrillPeriod,setLineBets,setPpKillMetric,setStatsDrill,statsDrill,statsSettled}=ctx;
 return ((()=>{
 const {game,league,filterType,filterValue}=statsDrill;
 const mk=()=>({cnt:0,won:0,profit:0,staked:0,oddsSum:0});
 const add=(t,b)=>{t.cnt++;t.profit+=b.profit;t.staked+=b.stake;t.oddsSum+=b.odds;if(b.status==="won")t.won++;};
 const toS=t=>(!t||!t.cnt)?null:{n:t.cnt,wr:t.won/t.cnt*100,profit:t.profit,roi:t.staked>0?t.profit/t.staked*100:0,avg:t.oddsSum/t.cnt};
 let betsF=statsSettled.filter(b=>(!game||b.game===game)&&(!league||b.league===league));
 if(filterType==="role")betsF=betsF.filter(b=>(b.role||"Inconnu")===filterValue);
 if(filterType==="map")betsF=betsF.filter(b=>(b.mapTag||"Sans tag")===filterValue);
 if(filterType==="tourney")betsF=betsF.filter(b=>(effectiveTournament(b,allPlayers)||"Hors tournoi")===filterValue);
 if(filterType==="bk")betsF=betsF.filter(b=>(b.bookmaker||"Autre")===filterValue);
 if(filterType==="kill")betsF=betsF.filter(b=>b.description&&b.description.includes(filterValue));
 if(filterType==="player")betsF=betsF.filter(b=>b.player&&b.player.toLowerCase()===filterValue.toLowerCase());
 if(!betsF.length)return null;

 const cfg=GAME_CFG[game]||{accent:"#A78BFA"};
 const isCS2=game==="CS2",isLoL=game==="LoL";
 const over=mk(),under=mk(),overLive=mk(),overNL=mk(),underLive=mk(),underNL=mk();
 const overHS=mk(),underHS=mk();
 const byMap={},byBK={},byOdds={},byMonth={};
 // Live/NonLive full breakdowns
 const liveOver=mk(),liveUnder=mk(),nlOver=mk(),nlUnder=mk();
 const liveByMap={},liveByRole={},liveByKill={};
 const nlByMap={},nlByRole={},nlByKill={};
 const oddsOrder=["<1.50","1.50-1.74","1.75-1.99","2.00-2.49","≥2.50"];
 const bk2=o=>o<1.5?"<1.50":o<1.75?"1.50-1.74":o<2.0?"1.75-1.99":o<2.5?"2.00-2.49":"≥2.50";

 betsF.forEach(b=>{
 const isO=b.overUnder==="Over",isU=b.overUnder==="Under";
 const map=b.mapTag||"Sans tag",bk=b.bookmaker||"Autre";
 const rawRole=normalizeRole(b.role||"");const roleKey=rawRole||"Inconnu";
 // Normalize LoL roles to 5 standard positions
 const LOL_ROLE_MAP={"Top":"Top Laner","Toplaner":"Top Laner","Top laner":"Top Laner","Top Laner":"Top Laner","Jungle":"Jungler","Jng":"Jungler","Jngl":"Jungler","Jungler":"Jungler","Mid":"Mid Laner","Midlaner":"Mid Laner","Mid laner":"Mid Laner","Mid Laner":"Mid Laner","Adc":"Bot Laner","Bot":"Bot Laner","Carry":"Bot Laner","Botlaner":"Bot Laner","Bot laner":"Bot Laner","Bot Laner":"Bot Laner","Support":"Support","Sup":"Support","Supp":"Support","Bot Support":"Support","Marksman":"Bot Laner","Roamer":"Support"};
 const role=(b.game==="LoL"||b.game==="Valorant")?
 (LOL_ROLE_MAP[rawRole]||LOL_ROLE_MAP[rawRole.charAt(0).toUpperCase()+rawRole.slice(1).toLowerCase()]||rawRole):rawRole;
 const mo=b.datetime?String(b.datetime).slice(0,7):"?";
 const bkt=bk2(b.odds||1);
 if(!byMap[map])byMap[map]=mk(); add(byMap[map],b);
 if(!byBK[bk])byBK[bk]=mk(); add(byBK[bk],b);
 if(!byOdds[bkt])byOdds[bkt]=mk(); add(byOdds[bkt],b);
 if(!byMonth[mo])byMonth[mo]=mk(); add(byMonth[mo],b);
 if(isO){add(over,b);b.isLive?add(overLive,b):add(overNL,b);}
 if(isU){add(under,b);b.isLive?add(underLive,b):add(underNL,b);}
 if(isCS2&&b.isHeadshot){isO?add(overHS,b):isU?add(underHS,b):null;}
 // Live full breakdown
 if(b.isLive){
 isO?add(liveOver,b):isU?add(liveUnder,b):null;
 if(!liveByMap[map])liveByMap[map]=mk(); add(liveByMap[map],b);
 if(!liveByRole[role])liveByRole[role]=mk(); add(liveByRole[role],b);
 if(b.description){const p=b.description.split(" ");if(p.length>=3){const k=p[1]+" "+p[2];if(!liveByKill[k])liveByKill[k]=mk();add(liveByKill[k],b);}}
 } else {
 isO?add(nlOver,b):isU?add(nlUnder,b):null;
 if(!nlByMap[map])nlByMap[map]=mk(); add(nlByMap[map],b);
 if(!nlByRole[role])nlByRole[role]=mk(); add(nlByRole[role],b);
 if(b.description){const p=b.description.split(" ");if(p.length>=3){const k=p[1]+" "+p[2];if(!nlByKill[k])nlByKill[k]=mk();add(nlByKill[k],b);}}
 }
 });
 const sortP=obj=>Object.entries(obj).map(([k,v])=>({key:k,s:toS(v)})).filter(x=>x.s).sort((a,b)=>b.s.profit-a.s.profit);
 const liveByMapArr=Object.entries(liveByMap).map(([k,v])=>({key:k,s:toS(v)})).filter(x=>x.s).sort((a,b)=>a.key.localeCompare(b.key));
 const nlByMapArr=Object.entries(nlByMap).map(([k,v])=>({key:k,s:toS(v)})).filter(x=>x.s).sort((a,b)=>a.key.localeCompare(b.key));

 const mapsArr=Object.entries(byMap).map(([k,v])=>({key:k,s:toS(v)})).filter(x=>x.s).sort((a,b)=>a.key.localeCompare(b.key));
 const bkArr=Object.entries(byBK).map(([k,v])=>({key:k,s:toS(v)})).filter(x=>x.s).sort((a,b)=>b.s.profit-a.s.profit);
 const oddsArr=oddsOrder.map(k=>byOdds[k]?{key:k,s:toS(byOdds[k])}:null).filter(Boolean);
 // Positions breakdown for kills drill
 const byKillRole={};
 if(filterType==="kill"){
 betsF.forEach(b=>{
 const r=b.role||"Inconnu";
 if(!byKillRole[r])byKillRole[r]=mk();
 add(byKillRole[r],b);
 });
 }
 const killRoleArr=Object.entries(byKillRole).map(([k,v])=>({key:k,s:toS(v)})).filter(x=>x.s).sort((a,b)=>a.s.profit-b.s.profit);
 const lineKey=b=>{const p=(b.description||"").split(" ");return p.length>=3?p[1]+" "+p[2]:"";};
 const splitKH=obj=>{const k={},h={};Object.entries(obj).forEach(([key,v])=>{(/headshot/i.test(key)?h:k)[key]=v;});return [k,h];};
 const openLine=(key,live)=>setLineBets({title:(live?"Live · ":"")+key+(league?" · "+league:" · "+game),ids:new Set(betsF.filter(b=>!!b.isLive===live&&lineKey(b)===key).map(b=>String(b.id)))});
 const LineBlocks=({obj,live})=>{const [k,h]=splitKH(obj);return(<>
  {[["Lignes Kills",k,"#A78BFA"],["Lignes Headshots",h,"#F472B6"]].map(([t,o,c])=>sortP(o).length>0&&<React.Fragment key={t}>
   <div style={{padding:"8px 14px 4px",borderTop:"1px solid #1F2937",background:"#0A1020"}}>
    <span style={{fontSize:9,color:c,fontWeight:800,letterSpacing:0,textTransform:"none"}}>{t}</span>
   </div>
   <Header/>
   {sortP(o).map(({key,s})=><TRow key={key} label={key} s={s} onOpen={()=>openLine(key,live)}/>)}
  </React.Fragment>)}</>);};
 const monthArr=Object.entries(byMonth).map(([k,v])=>({key:k,s:toS(v)})).filter(x=>x.s).sort((a,b)=>b.key.localeCompare(a.key)).slice(0,4);

 const totalP=betsF.reduce((s,b)=>s+(b.profit||0),0);
 const totalStk=betsF.reduce((s,b)=>s+(b.stake||0),0);
 const gWR=betsF.length>0?(betsF.filter(b=>b.status==="won").length/betsF.length*100):0;
 const gROI=totalStk>0?(totalP/totalStk*100):0;
 const pageTitle=filterType?({role:"Position",map:"Map",tourney:"Tournoi",bk:"Bookmaker",kill:"Kills",player:"Joueur"}[filterType]||filterType)+" — "+filterValue:(league?game+" · "+league:game);

 const pc=v=>(v||0)>=0?"#22C55E":"#EF4444";
 const wrc=v=>(v||0)>=55?"#22C55E":(v||0)<45?"#EF4444":"#9CA3AF";

 // Simple table row — label | N paris | WR% | Profit
 // Composants drill-down 
 const TRow=({label,s,indent=false,onOpen})=>!s?null:(
 <div onClick={onOpen} style={{display:"flex",alignItems:"center",padding:indent?"7px 12px 7px 24px":"9px 12px",borderBottom:"1px solid #1A2235",background:indent?"rgba(255,255,255,0.01)":"transparent",cursor:onOpen?"pointer":"default"}}>
 <div style={{flex:1,minWidth:0}}>
 <div style={{fontSize:indent?11:13,fontWeight:indent?500:600,color:indent?"#9CA3AF":"#E5E7EB"}}>{label}{onOpen&&<span style={{color:"#4b5563",marginLeft:6}}>›</span>}</div>
 </div>
 <span style={{fontSize:11,color:"#6B7280",minWidth:36,textAlign:"right"}}>{s.n}p</span>
 <span style={{fontSize:12,fontWeight:700,color:wrc(s.wr),minWidth:44,textAlign:"right"}}>{s.wr.toFixed(0)}%</span>
 <span style={{fontSize:13,fontWeight:800,color:pc(s.profit),minWidth:66,textAlign:"right"}}>{fmtM(s.profit)}</span>
 </div>
 );

 const Header=()=>(
 <div style={{display:"flex",padding:"5px 12px",background:"#0A1020",borderBottom:"1px solid #1A2235"}}>
 <div style={{flex:1}}/>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,minWidth:36,textAlign:"right",textTransform:"none",letterSpacing:0}}>N</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,minWidth:44,textAlign:"right",textTransform:"none",letterSpacing:0}}>WR</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,minWidth:66,textAlign:"right",textTransform:"none",letterSpacing:0}}>Profit</span>
 </div>
 );

 

 const Sec=({title,children})=>(
 <div style={{marginBottom:12,borderRadius:12,overflow:"hidden",border:"1px solid #1A2235"}}>
 <div style={{fontSize:9,color:"#9CA3AF",fontWeight:700,letterSpacing:0,textTransform:"none",padding:"9px 12px",background:"#0D1626",borderBottom:"1px solid #1A2235"}}>{title}</div>
 <Header/>
 {children}
 </div>
 );

 // Top 5 pertes par position+kills (LoL only)
 let top5Losses=[];
 if(isLoL){
 const byPosKill={};
 betsF.forEach(b=>{
 if(!b.role||!b.description)return;
 const parts=b.description.split(" ");
 if(parts.length<3)return;
 const k=b.role+" · "+parts[1]+" "+parts[2];
 if(!byPosKill[k])byPosKill[k]={key:k,...mk()};
 add(byPosKill[k],b);
 });
 top5Losses=Object.values(byPosKill)
 .map(v=>({...v,...toS(v)}))
 .filter(v=>v&&v.n>=3)
 .sort((a,b)=>a.profit-b.profit)
 .slice(0,5);
 }

 return(
 <div style={{position:"fixed",inset:0,background:"#0B1220",zIndex:450,overflowY:"auto",fontFamily:"'Inter',sans-serif"}}>
 <div style={{padding:"16px 16px 40px",maxWidth:500,margin:"0 auto"}}>

 {/* Header */}
 <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
 <button onClick={()=>filterType?(openDrill({game,league}),setDrillPeriod(null)):(setStatsDrill(null),setDrillPeriod(null))}
 style={{background:"rgba(255,255,255,0.06)",border:"none",borderRadius:9,padding:"8px 14px",color:"#E5E7EB",cursor:"pointer",fontSize:15,fontWeight:700,flexShrink:0}}>←</button>
 <div>
 <div style={{display:"flex",alignItems:"center",gap:7}}>
 {game&&<GameLogo game={game} size={16}/>}
 <span style={{fontSize:16,fontWeight:700,color:"#E5E7EB"}}>{pageTitle}</span>
 </div>
 <div style={{fontSize:10,color:"#6B7280",marginTop:2}}>{betsF.length} paris</div>
 </div>
 </div>

 {/* Global */}
 <div style={{marginBottom:12,borderRadius:12,overflow:"hidden",border:"1px solid #1A2235"}}>
 <div style={{fontSize:9,color:"#9CA3AF",fontWeight:700,letterSpacing:0,textTransform:"none",padding:"9px 12px",background:"#0D1626",borderBottom:"1px solid #1A2235"}}>Global</div>
 <div style={{display:"flex",justifyContent:"space-around",padding:"14px 12px"}}>
 {[{l:"WR",v:gWR.toFixed(0)+"%",c:wrc(gWR)},{l:"ROI",v:(gROI>=0?"+":"")+gROI.toFixed(1)+"%",c:pc(gROI)},{l:"Profit",v:fmtM(totalP),c:pc(totalP)},{l:"Cote moy.",v:"@"+(betsF.reduce((s,b)=>s+(b.odds||0),0)/betsF.length).toFixed(2),c:"#9CA3AF"}].map(x=>(
 <div key={x.l} style={{textAlign:"center"}}>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:600,textTransform:"none",letterSpacing:0,marginBottom:4}}>{x.l}</div>
 <div style={{fontSize:17,fontWeight:800,color:x.c}}>{x.v}</div>
 </div>
 ))}
 </div>
 </div>

 {(toS(nlOver)||toS(nlUnder))&&(
 <div style={{marginBottom:12,background:"#111827",border:"1px solid #1F2937",borderRadius:14,overflow:"hidden"}}>
 {/* Title */}
 <div style={{padding:"12px 14px",borderBottom:"1px solid #1F2937"}}>
 <span style={{fontSize:15,fontWeight:700,color:"#FFFFFF"}}>Non-live</span>
 </div>
 {/* Over/Under */}
 <Header/>
 {toS(nlOver)&&<TRow label=" Over" s={toS(nlOver)}/>}
 {toS(nlUnder)&&<TRow label=" Under" s={toS(nlUnder)}/>}
 {isCS2&&(toS(overHS)||toS(underHS))&&<>
 <TRow label=" Over HS" s={toS(overHS)}/>
 <TRow label=" Under HS" s={toS(underHS)}/>
 </>}
 {/* POSITIONS */}
 {sortP(nlByRole).length>0&&<>
 <div style={{padding:"8px 14px 4px",borderTop:"1px solid #1F2937",background:"#0A1020"}}>
 <span style={{fontSize:9,color:"#A78BFA",fontWeight:800,letterSpacing:0,textTransform:"none"}}>Positions</span>
 </div>
 <Header/>
 {sortP(nlByRole).map(({key,s})=><TRow key={key} label={key} s={s}/>)}
 </>}
 {/* MAPS */}
 {nlByMapArr.length>0&&<>
 <div style={{padding:"8px 14px 4px",borderTop:"1px solid #1F2937",background:"#0A1020"}}>
 <span style={{fontSize:9,color:"#A78BFA",fontWeight:800,letterSpacing:0,textTransform:"none"}}>Maps</span>
 </div>
 <Header/>
 {nlByMapArr.map(({key,s})=><TRow key={key} label={key} s={s}/>)}
 </>}
 {/* LIGNES KILLS / HEADSHOTS */}
 <LineBlocks obj={nlByKill} live={false}/>
 </div>
 )}
 {(toS(liveOver)||toS(liveUnder))&&(
 <div style={{marginBottom:12,background:"#111827",border:"1px solid #1F2937",borderRadius:14,overflow:"hidden"}}>
 {/* Title */}
 <div style={{padding:"12px 14px",borderBottom:"1px solid #1F2937"}}>
 <span style={{fontSize:15,fontWeight:700,color:"#FFFFFF"}}> Live</span>
 </div>
 {/* Over/Under */}
 <Header/>
 {toS(liveOver)&&<TRow label=" Over" s={toS(liveOver)}/>}
 {toS(liveUnder)&&<TRow label=" Under" s={toS(liveUnder)}/>}
 
 {/* POSITIONS */}
 {sortP(liveByRole).length>0&&<>
 <div style={{padding:"8px 14px 4px",borderTop:"1px solid #1F2937",background:"#0A1020"}}>
 <span style={{fontSize:9,color:"#A78BFA",fontWeight:800,letterSpacing:0,textTransform:"none"}}>Positions</span>
 </div>
 <Header/>
 {sortP(liveByRole).map(({key,s})=><TRow key={key} label={key} s={s}/>)}
 </>}
 {/* MAPS */}
 {liveByMapArr.length>0&&<>
 <div style={{padding:"8px 14px 4px",borderTop:"1px solid #1F2937",background:"#0A1020"}}>
 <span style={{fontSize:9,color:"#A78BFA",fontWeight:800,letterSpacing:0,textTransform:"none"}}>Maps</span>
 </div>
 <Header/>
 {liveByMapArr.map(({key,s})=><TRow key={key} label={key} s={s}/>)}
 </>}
 {/* LIGNES KILLS / HEADSHOTS */}
 <LineBlocks obj={liveByKill} live={true}/>
 </div>
 )}


 {/* Top 5 pertes position+kills — LoL uniquement */}
 {isLoL&&top5Losses.length>0&&(
 <div style={{marginBottom:12,borderRadius:12,overflow:"hidden",border:"1px solid rgba(239,68,68,0.2)"}}>
 <div style={{fontSize:9,color:"#EF4444",fontWeight:700,letterSpacing:0,textTransform:"none",padding:"9px 12px",background:"rgba(239,68,68,0.06)",borderBottom:"1px solid rgba(239,68,68,0.15)"}}> Top 5 pertes — Position · Ligne</div>
 <Header/>
 {top5Losses.map((r,i)=>(
 <div key={r.key} style={{display:"flex",alignItems:"center",padding:"9px 12px",borderBottom:"1px solid #1A2235",background:i===0?"rgba(239,68,68,0.04)":"transparent"}}>
 <div style={{flex:1,minWidth:0}}>
 <div style={{fontSize:12,fontWeight:600,color:"#E5E7EB"}}>{r.key}</div>
 </div>
 <span style={{fontSize:11,color:"#6B7280",minWidth:36,textAlign:"right"}}>{r.n}p</span>
 <span style={{fontSize:12,fontWeight:700,color:wrc(r.wr),minWidth:44,textAlign:"right"}}>{r.wr.toFixed(0)}%</span>
 <span style={{fontSize:13,fontWeight:800,color:"#EF4444",minWidth:66,textAlign:"right"}}>{(r.profit||0).toFixed(0)}{CURS()}</span>
 </div>
 ))}
 </div>
 )}

 {/* Positions par ligne kills */}
 {filterType==="kill"&&killRoleArr.length>0&&(
 <div style={{marginBottom:12,borderRadius:12,overflow:"hidden",border:"1px solid #1A2235"}}>
 <div style={{fontSize:9,color:"#818CF8",fontWeight:700,letterSpacing:0,textTransform:"none",padding:"9px 12px",background:"#0D1626",borderBottom:"1px solid #1A2235"}}>Positions</div>
 <Header/>
 {killRoleArr.map(({key,s})=>(
 <div key={key} style={{display:"flex",alignItems:"center",padding:"9px 12px",borderBottom:"1px solid #1A2235"}}>
 <div style={{flex:1}}>
 <div style={{fontSize:13,fontWeight:600,color:"#E5E7EB"}}>{key}</div>
 </div>
 <span style={{fontSize:11,color:"#6B7280",minWidth:36,textAlign:"right"}}>{s.n}p</span>
 <span style={{fontSize:12,fontWeight:700,color:wrc(s.wr),minWidth:44,textAlign:"right"}}>{s.wr.toFixed(0)}%</span>
 <span style={{fontSize:13,fontWeight:800,color:pc(s.profit),minWidth:66,textAlign:"right"}}>{fmtM(s.profit)}</span>
 </div>
 ))}
 </div>
 )}

 {/* Maps */}
 {mapsArr.length>0&&<Sec title="Maps">{mapsArr.map(({key,s})=><TRow key={key} label={key} s={s}/>)}</Sec>}

 {/* Bookmakers */}
 {bkArr.length>0&&<Sec title="Bookmakers">{bkArr.map(({key,s})=><TRow key={key} label={key} s={s}/>)}</Sec>}

 {/* Tranches de cote */}
 {oddsArr.length>0&&<Sec title="Tranches de cote">{oddsArr.map(({key,s})=><TRow key={key} label={key} s={s}/>)}</Sec>}

 {/* Période */}
 {(()=>{
 const PERIODS=[{d:3,l:"3j"},{d:7,l:"7j"},{d:14,l:"2 sem."},{d:30,l:"1 mois"}];
 const activePeriod=drillPeriod;
 const now=new Date();
 const periodBets=activePeriod?betsF.filter(b=>{
 if(!b.datetime)return false;
 const diff=(now-new Date(b.datetime))/(1000*60*60*24);
 return diff<=activePeriod;
 }):null;
 const ps=periodBets&&periodBets.length>0?{
 n:periodBets.length,
 wr:periodBets.length>0?(periodBets.filter(b=>b.status==="won").length/periodBets.length*100):0,
 profit:periodBets.reduce((s,b)=>s+(b.profit||0),0),
 roi:periodBets.reduce((s,b)=>s+(b.stake||0),0)>0?(periodBets.reduce((s,b)=>s+(b.profit||0),0)/periodBets.reduce((s,b)=>s+(b.stake||0),0)*100):0,
 avg:periodBets.length>0?(periodBets.reduce((s,b)=>s+(b.odds||0),0)/periodBets.length):0,
 }:null;
 return(
 <div style={{marginBottom:12,borderRadius:12,overflow:"hidden",border:"1px solid #1A2235"}}>
 <div style={{fontSize:9,color:"#9CA3AF",fontWeight:700,letterSpacing:0,textTransform:"none",padding:"9px 12px",background:"#0D1626",borderBottom:"1px solid #1A2235"}}>Période</div>
 <div style={{display:"flex",gap:6,padding:"10px 12px",borderBottom:"1px solid #1A2235",background:"#0A1020"}}>
 {PERIODS.map(({d,l})=>(
 <button key={d} onClick={()=>setDrillPeriod(drillPeriod===d?null:d)}
 style={{flex:1,padding:"7px 0",borderRadius:8,border:"1.5px solid "+(drillPeriod===d?"#60A5FA":"#1A2235"),background:drillPeriod===d?"rgba(96,165,250,0.12)":"rgba(255,255,255,0.02)",color:drillPeriod===d?"#60A5FA":"#6B7280",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'Inter',sans-serif",transition:"all .15s"}}>
 {l}
 </button>
 ))}
 </div>
 {ps?(
 <div>
 <div style={{display:"flex",justifyContent:"space-around",padding:"14px 12px",borderBottom:"1px solid #1A2235"}}>
 {[{l:"Paris",v:ps.n,c:"#E5E7EB"},{l:"WR",v:ps.wr.toFixed(0)+"%",c:ps.wr>=55?"#22C55E":ps.wr<45?"#EF4444":"#9CA3AF"},{l:"ROI",v:(ps.roi>=0?"+":"")+ps.roi.toFixed(1)+"%",c:ps.roi>=0?"#22C55E":"#EF4444"},{l:"Profit",v:fmtM(ps.profit),c:ps.profit>=0?"#22C55E":"#EF4444"}].map(x=>(
 <div key={x.l} style={{textAlign:"center"}}>
 <div style={{fontSize:9,color:"#6B7280",fontWeight:600,textTransform:"none",letterSpacing:0,marginBottom:3}}>{x.l}</div>
 <div style={{fontSize:16,fontWeight:800,color:x.c}}>{x.v}</div>
 </div>
 ))}
 </div>
 <Header/>
 {(()=>{
 const mk2=()=>({n:0,won:0,profit:0,staked:0,oddsSum:0});
 const add2=(t,b)=>{t.n++;t.profit+=b.profit;t.staked+=b.stake;t.oddsSum+=b.odds;if(b.status==="won")t.won++;};
 const toS2=t=>t.n>0?{n:t.n,wr:Math.round(t.won*100/t.n),profit:t.profit,roi:t.staked>0?Math.round(t.profit*1000/t.staked)/10:0,avg:t.n>0?Math.round(t.oddsSum*100/t.n)/100:0}:null;
 const over=mk2(),under=mk2(),live=mk2(),nonLive=mk2();
 const byRoleP={},byMapP={};
 periodBets.forEach(b=>{
 if(b.overUnder==="Over")add2(over,b);
 if(b.overUnder==="Under")add2(under,b);
 if(b.isLive)add2(live,b); else add2(nonLive,b);
 const r=b.role||"Inconnu";
 if(!byRoleP[r])byRoleP[r]=mk2(); add2(byRoleP[r],b);
 const m=b.mapTag||"Sans tag";
 if(!byMapP[m])byMapP[m]=mk2(); add2(byMapP[m],b);
 });
 const rolesP=Object.entries(byRoleP).map(([k,v])=>({key:k,s:toS2(v)})).filter(x=>x.s).sort((a,b)=>b.s.profit-a.s.profit);
 const mapsP=Object.entries(byMapP).map(([k,v])=>({key:k,s:toS2(v)})).filter(x=>x.s).sort((a,b)=>a.key.localeCompare(b.key));
 return(<>
 <TRow label=" Over" s={toS2(over)}/>
 <TRow label=" Under" s={toS2(under)}/>
 <TRow label=" Live" s={toS2(live)}/>
 <TRow label="Non-live" s={toS2(nonLive)}/>
 {rolesP.length>0&&rolesP.map(({key,s})=><TRow key={key} label={key} s={s}/>)}
 {mapsP.length>1&&mapsP.map(({key,s})=><TRow key={key} label={key} s={s}/>)}
 </>);
 })()}
 </div>
 ):(
 <div style={{padding:"14px 12px",fontSize:11,color:"#4B5563",textAlign:"center"}}>Sélectionne une période</div>
 )}
 </div>
 );
 })()}

 </div>

 {/* PP KILLS ANALYSIS */}
 {filterType==="kill"&&(()=>{
 // killVal2 = numeric value for display (e.g. 17.5)
 const killVal2=parseFloat(filterValue.replace(" Kills","").replace(" Headshots",""));
 if(isNaN(killVal2))return null;
 const metric2=ppKillMetric;
 const METRICS2=[{k:"roi",label:"ROI"},{k:"profit",label:"Profit"},{k:"wr",label:"WR"},{k:"n",label:"Paris"}];
 // Collect PP statsBets for this game + kill value
 const ppBets2=statsSettled.filter(b=>
 b.ppMapType==="Map 1+2"&&
 b.ppLine&&
 b.description&&
 (!game||b.game===game)&&
 b.status!=="pending"
 );
 // filterValue = "17.5 Kills", b.description = "Over 17.5 Kills"
 // Use same logic as betsF filter: description.includes(filterValue)
 const matchedBets=ppBets2.filter(b=>
 b.description&&b.description.includes(filterValue)
 );
 if(matchedBets.length===0)return null;
 // Group by overUnder -> ppLine (only lines actually played)
 const overByLine={},underByLine={};
 matchedBets.forEach(b=>{
 const pp=parseFloat(b.ppLine);
 if(isNaN(pp))return;
 const key=pp.toFixed(1);
 const target=b.overUnder==="Over"?overByLine:underByLine;
 if(!target[key])target[key]={cnt:0,won:0,profit:0,staked:0};
 target[key].cnt++;
 target[key].profit+=b.profit;
 target[key].staked+=b.stake;
 if(b.status==="won")target[key].won++;
 });
 const sortedLines=(obj)=>Object.keys(obj).map(Number).sort((a,b)=>a-b);
 const mv2=(d,m)=>{
 if(!d||d.cnt===0)return{txt:"—",color:"#3a4a5e"};
 const wr=Math.round(d.won*100/d.cnt);
 const roi=d.staked>0?Math.round(d.profit*1000/d.staked)/10:0;
 if(m==="roi")return{txt:(roi>=0?"+":"")+roi.toFixed(1)+"%",color:roi>=0?"#22C55E":"#EF4444"};
 if(m==="profit")return{txt:fmtM(d.profit),color:d.profit>=0?"#22C55E":"#EF4444"};
 if(m==="wr")return{txt:wr+"%",color:wr>=55?"#22C55E":wr<45?"#EF4444":"#9CA3AF"};
 if(m==="n")return{txt:String(d.cnt),color:"#7a9cbd"};
 return{txt:"—",color:"#3a4a5e"};
 };
 const colLabel=METRICS2.find(function(mx){return mx.k===metric2;})?METRICS2.find(function(mx){return mx.k===metric2;}).label:"ROI";
 const hasOver=sortedLines(overByLine).length>0;
 const hasUnder=sortedLines(underByLine).length>0;
 if(!hasOver&&!hasUnder)return null;
 return(
 <div style={{marginTop:16}}>
 {/* Metric selector */}
 <div style={{display:"flex",gap:6,marginBottom:10,overflowX:"auto"}}>
 {METRICS2.map(m=>(
 <button key={m.k} onClick={()=>setPpKillMetric(m.k)}
 style={{padding:"5px 12px",borderRadius:7,border:"1px solid "+(metric2===m.k?"rgba(139,92,246,.6)":"rgba(255,255,255,.07)"),background:metric2===m.k?"rgba(139,92,246,.15)":"transparent",color:metric2===m.k?"#c4b5fd":"#4a5a6e",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",flexShrink:0}}>
 {m.label}
 </button>
 ))}
 </div>
 {/* OVER table */}
 {hasOver&&(
 <div style={{marginBottom:10,borderRadius:12,overflow:"hidden",border:"1px solid rgba(139,92,246,.25)"}}>
 <div style={{display:"flex",alignItems:"center",gap:8,padding:"9px 12px",background:"rgba(107,33,245,.1)",borderBottom:"1px solid rgba(139,92,246,.2)"}}>
 <img src={_B64_PP_LOGO_B64} alt="PP" style={{width:16,height:16,borderRadius:3,objectFit:"cover",flexShrink:0}}/>
 <span style={{fontSize:10,color:"#c4b5fd",fontWeight:700,letterSpacing:0,textTransform:"none"}}>OVER {killVal2.toFixed(1)} — Lignes PP jouées</span>
 </div>
 <div style={{display:"grid",gridTemplateColumns:"70px 1fr 40px 80px",padding:"5px 12px",background:"#0A1020",borderBottom:"1px solid #1A2235"}}>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0}}>Ligne PP</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0,textAlign:"center"}}>Paris</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0,textAlign:"center"}}>WR</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0,textAlign:"right"}}>{colLabel}</span>
 </div>
 {sortedLines(overByLine).map((ppLine,i)=>{
 const key=ppLine.toFixed(1);
 const d=overByLine[key];
 const wr=d.cnt>0?Math.round(d.won*100/d.cnt):0;
 const mv=mv2(d,metric2);
 return(
 <div key={key} style={{display:"grid",gridTemplateColumns:"70px 1fr 40px 80px",padding:"9px 12px",borderBottom:i<sortedLines(overByLine).length-1?"1px solid #111827":"none",alignItems:"center"}}>
 <span style={{fontSize:14,fontWeight:800,color:"#c4b5fd"}}>{key}</span>
 <span style={{fontSize:11,color:"#7a9cbd",textAlign:"center"}}>{d.cnt}</span>
 <span style={{fontSize:11,fontWeight:600,color:wr>=55?"#22C55E":wr<45?"#EF4444":"#9CA3AF",textAlign:"center"}}>{wr}%</span>
 <span style={{fontSize:12,fontWeight:800,color:mv.color,textAlign:"right"}}>{mv.txt}</span>
 </div>
 );
 })}
 </div>
 )}
 {/* UNDER table */}
 {hasUnder&&(
 <div style={{marginBottom:10,borderRadius:12,overflow:"hidden",border:"1px solid rgba(139,92,246,.25)"}}>
 <div style={{display:"flex",alignItems:"center",gap:8,padding:"9px 12px",background:"rgba(107,33,245,.1)",borderBottom:"1px solid rgba(139,92,246,.2)"}}>
 <img src={_B64_PP_LOGO_B64} alt="PP" style={{width:16,height:16,borderRadius:3,objectFit:"cover",flexShrink:0}}/>
 <span style={{fontSize:10,color:"#c4b5fd",fontWeight:700,letterSpacing:0,textTransform:"none"}}>UNDER {killVal2.toFixed(1)} — Lignes PP jouées</span>
 </div>
 <div style={{display:"grid",gridTemplateColumns:"70px 1fr 40px 80px",padding:"5px 12px",background:"#0A1020",borderBottom:"1px solid #1A2235"}}>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0}}>Ligne PP</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0,textAlign:"center"}}>Paris</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0,textAlign:"center"}}>WR</span>
 <span style={{fontSize:9,color:"#3D4A5C",fontWeight:700,textTransform:"none",letterSpacing:0,textAlign:"right"}}>{colLabel}</span>
 </div>
 {sortedLines(underByLine).map((ppLine,i)=>{
 const key=ppLine.toFixed(1);
 const d=underByLine[key];
 const wr=d.cnt>0?Math.round(d.won*100/d.cnt):0;
 const mv=mv2(d,metric2);
 return(
 <div key={key} style={{display:"grid",gridTemplateColumns:"70px 1fr 40px 80px",padding:"9px 12px",borderBottom:i<sortedLines(underByLine).length-1?"1px solid #111827":"none",alignItems:"center"}}>
 <span style={{fontSize:14,fontWeight:800,color:"#c4b5fd"}}>{key}</span>
 <span style={{fontSize:11,color:"#7a9cbd",textAlign:"center"}}>{d.cnt}</span>
 <span style={{fontSize:11,fontWeight:600,color:wr>=55?"#22C55E":wr<45?"#EF4444":"#9CA3AF",textAlign:"center"}}>{wr}%</span>
 <span style={{fontSize:12,fontWeight:800,color:mv.color,textAlign:"right"}}>{mv.txt}</span>
 </div>
 );
 })}
 </div>
 )}
 </div>
 );
 })()}

 </div>
 );
 })());
}
