// Page Mes Paris
import React, { memo, useCallback, useMemo, useRef, useState } from "react";
import { EMPTY_ARR, EMPTY_OBJ, EMPTY_SET } from "../donnees/reglages.js";
import { CUR, CURS, betProfit, fmtM, normalizeRole } from "../logique/calculs.js";
import { GameLogo, Ic, WhenVisible } from "../composants/base.jsx";
import { applyMediaStore, effectiveTournament } from "../composants/logos.jsx";
import { BetRow, VirtualizedDayBets } from "./LignePari.jsx";
import { SelectionModal } from "../joueurs/CarteJoueur.jsx";

export const DaysTab=memo(function DaysTab({settledFiltered}){
 const [open,setOpen]=useState(null);
 const D=["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"];
 const list=settledFiltered.filter(b=>(b.status==="won"||b.status==="lost")&&b.datetime);
 const dayOf=b=>{const d=new Date(b.datetime);return isNaN(d)?-1:(d.getDay()+6)%7;};
 const ag=arr=>{const n=arr.length,w=arr.filter(x=>x.status==="won").length,st=arr.reduce((t,x)=>t+(x.stake||0),0),pr=arr.reduce((t,x)=>t+(x.profit||0),0);return{n,w,l:n-w,roi:st?pr/st*100:0,pr};};
 const M=n=>{n=Math.round(n||0);return(n>=0?"+":"−")+String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g," ")+CURS();};
 const rows=D.map((nm,i)=>({nm,i,arr:list.filter(b=>dayOf(b)===i)})).map(r=>({...r,...ag(r.arr)}));
 const maxAbs=Math.max(1,...rows.map(r=>Math.abs(r.pr)));
 const pc=v=>v>=0?"#22C55E":"#EF4444";
 return(<div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:18,padding:14,fontVariantNumeric:"tabular-nums"}}>
  <div style={{fontSize:11,color:"#A78BFA",fontWeight:800,letterSpacing:0,textTransform:"none",marginBottom:12}}>Par jour de la semaine</div>
  {rows.map(r=>{const isO=open===r.i;return(<div key={r.nm} style={{borderTop:"1px solid #1F2937"}}>
   <div onClick={()=>setOpen(isO?null:r.i)} style={{display:"grid",gridTemplateColumns:"92px 1fr 64px 84px 14px",gap:8,alignItems:"center",padding:"12px 2px",cursor:"pointer"}}>
    <span style={{fontSize:15,fontWeight:800,color:"#fff"}}>{r.nm}</span>
    <div style={{height:6,borderRadius:3,background:"rgba(255,255,255,.05)",position:"relative"}}>
     <div style={{position:"absolute",left:"50%",top:-2,bottom:-2,width:1,background:"rgba(255,255,255,.2)"}}/>
     <div style={{position:"absolute",top:0,bottom:0,borderRadius:3,background:pc(r.pr),[r.pr>=0?"left":"right"]:"50%",width:(Math.abs(r.pr)/maxAbs*50)+"%"}}/></div>
    <span style={{fontSize:13,color:"#9CA3AF",textAlign:"center"}}>{r.w}-{r.l}</span>
    <span style={{fontSize:15,fontWeight:900,color:pc(r.pr),textAlign:"right"}}>{M(r.pr)}</span>
    <span style={{color:"#6B7280",transform:isO?"rotate(180deg)":"none"}}><Ic n="down" s={12}/></span>
   </div>
   {isO&&<div style={{background:"#0b1120",borderRadius:12,margin:"0 0 10px",padding:"4px 12px"}}>
    {["CS2","LoL","Dota2","Valorant"].map(g=>{const a=ag(r.arr.filter(b=>b.game===g));if(!a.n)return null;return(
     <div key={g} style={{display:"grid",gridTemplateColumns:"1fr 60px 64px 84px",gap:8,alignItems:"center",padding:"9px 0",borderTop:"1px solid rgba(255,255,255,.04)",opacity:a.n?1:.4}}>
      <span style={{display:"flex",alignItems:"center",gap:7,fontSize:13.5,fontWeight:700,color:"#E5E7EB"}}><GameLogo game={g} size={16}/>{g}</span>
      <span style={{fontSize:12.5,color:"#9CA3AF",textAlign:"center"}}>{a.n?a.w+"-"+a.l:"—"}</span>
      <span style={{fontSize:12.5,fontWeight:700,color:pc(a.roi),textAlign:"center"}}>{a.n?(a.roi>=0?"+":"")+a.roi.toFixed(1)+"%":""}</span>
      <span style={{fontSize:14,fontWeight:800,color:pc(a.pr),textAlign:"right"}}>{a.n?M(a.pr):""}</span>
     </div>);})}
   </div>}
  </div>);})}
 </div>);
});
export const CoteTab=memo(function CoteTab({settledFiltered}){
 const [game,setGame]=useState("all");
 const [dir,setDir]=useState("all");
 const list=settledFiltered.filter(b=>(b.status==="won"||b.status==="lost")&&parseFloat(b.odds)>1&&(game==="all"||b.game===game)&&(dir==="all"||b.overUnder===dir));
 const R=[[0,1.6,"Moins de 1.60"],[1.6,1.7,"1.60 – 1.69"],[1.7,1.8,"1.70 – 1.79"],[1.8,1.9,"1.80 – 1.89"],[1.9,2.0,"1.90 – 1.99"],[2.0,2.3,"2.00 – 2.29"],[2.3,99,"2.30 et +"]];
 const rows=R.map(([a,b,l])=>{const arr=list.filter(x=>{const o=parseFloat(x.odds);return o>=a&&o<b;});const n=arr.length,w=arr.filter(x=>x.status==="won").length,st=arr.reduce((t,x)=>t+(x.stake||0),0),pr=arr.reduce((t,x)=>t+(x.profit||0),0),od=n?arr.reduce((t,x)=>t+parseFloat(x.odds),0)/n:0;
  return{l,n,w,wr:n?w/n*100:0,need:od?100/od:0,roi:st?pr/st*100:0,pr};}).filter(r=>r.n>0);
 const MIN=20;const solid=rows.filter(r=>r.n>=MIN);
 const best=solid.length?solid.reduce((a,b)=>b.roi>a.roi?b:a):null,worst=solid.length?solid.reduce((a,b)=>b.roi<a.roi?b:a):null;
 const maxAbs=Math.max(1,...rows.map(r=>Math.abs(r.roi)));
 const M=n=>{n=Math.round(n||0);return(n>=0?"+":"−")+String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g," ")+CURS();};
 const chip=(on,l,f)=><button key={l} onClick={f} style={{flex:1,padding:"8px 4px",borderRadius:9,border:"none",background:on?"linear-gradient(135deg,#7c3aed,#a855f7)":"transparent",color:on?"#fff":"#7c8599",fontSize:12.5,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"}}>{l}</button>;
 const games=["CS2","LoL","Dota2","Valorant"].filter(g=>settledFiltered.some(b=>b.game===g));
 return(<div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:18,padding:14,fontVariantNumeric:"tabular-nums"}}>
  <div style={{fontSize:11,color:"#A78BFA",fontWeight:800,letterSpacing:0,textTransform:"none",marginBottom:12}}>Cotes</div>
  <div style={{display:"flex",gap:3,background:"#070b16",border:"1px solid rgba(255,255,255,.06)",borderRadius:12,padding:3,marginBottom:6}}>{chip(game==="all","Tous",()=>setGame("all"))}{games.map(g=>chip(game===g,g,()=>setGame(g)))}</div>
  <div style={{display:"flex",gap:3,background:"#070b16",border:"1px solid rgba(255,255,255,.06)",borderRadius:12,padding:3,marginBottom:14}}>{chip(dir==="all","Over + Under",()=>setDir("all"))}{chip(dir==="Over","Over",()=>setDir("Over"))}{chip(dir==="Under","Under",()=>setDir("Under"))}</div>
  {best&&<div style={{display:"flex",gap:8,marginBottom:14}}>
   {[[best,"Meilleure","#22C55E"],[worst,"Pire","#EF4444"]].filter((x,i)=>i===0||worst!==best).map(([r,t,c])=>(<div key={t} style={{flex:1,background:c+"12",border:"1px solid "+c+"40",borderRadius:14,padding:"11px 12px"}}>
    <div style={{fontSize:11,fontWeight:800,color:"#9ca3af",textTransform:"none",letterSpacing:0}}>{t}</div>
    <div style={{fontSize:17,fontWeight:900,color:"#fff",marginTop:3}}>{r.l}</div>
    <div style={{fontSize:13,fontWeight:800,color:c,marginTop:2}}>{M(r.pr)} · ROI {(r.roi>=0?"+":"")+r.roi.toFixed(1)}%</div></div>))}
  </div>}
  <div style={{display:"grid",gridTemplateColumns:"1fr 46px 78px 80px",gap:6,padding:"0 2px 6px",fontSize:10.5,fontWeight:800,color:"#6B7280",textTransform:"none"}}><span>Cote</span><span style={{textAlign:"center"}}>Paris</span><span style={{textAlign:"center"}}>WR / requis</span><span style={{textAlign:"right"}}>Profit</span></div>
  {rows.map(r=>(<div key={r.l} style={{padding:"11px 2px",borderTop:"1px solid #1F2937",opacity:r.n<MIN?.5:1}}>
   <div style={{display:"grid",gridTemplateColumns:"1fr 46px 78px 80px",gap:6,alignItems:"center"}}>
    <span style={{fontSize:15,fontWeight:800,color:"#fff"}}>{r.l}</span>
    <span style={{fontSize:13.5,color:"#9CA3AF",textAlign:"center"}}>{r.n}</span>
    <span style={{textAlign:"center",fontSize:13.5}}><b style={{color:r.wr>=r.need?"#22C55E":"#EF4444"}}>{r.wr.toFixed(0)}%</b><span style={{color:"#6B7280",fontSize:11.5}}> /{r.need.toFixed(0)}</span></span>
    <span style={{textAlign:"right",fontSize:15,fontWeight:900,color:r.pr>=0?"#22C55E":"#EF4444"}}>{M(r.pr)}</span>
   </div>
   <div style={{display:"flex",alignItems:"center",gap:8,marginTop:6}}>
    <div style={{flex:1,height:6,borderRadius:3,background:"rgba(255,255,255,.05)",position:"relative"}}>
     <div style={{position:"absolute",left:"50%",top:-2,bottom:-2,width:1,background:"rgba(255,255,255,.2)"}}/>
     <div style={{position:"absolute",top:0,bottom:0,borderRadius:3,background:r.roi>=0?"#22C55E":"#EF4444",[r.roi>=0?"left":"right"]:"50%",width:(Math.abs(r.roi)/maxAbs*50)+"%"}}/>
    </div>
    <span style={{fontSize:12,fontWeight:800,color:r.roi>=0?"#22C55E":"#EF4444",width:58,textAlign:"right"}}>{(r.roi>=0?"+":"")+r.roi.toFixed(1)}%</span>
   </div>
  </div>))}
 </div>);
});

// MesParisView 
export const MesParisView=memo(function MesParisView({
 bets,adjBets=EMPTY_ARR,setBets,bookmakers,bkPhotos,hiddenBKs=EMPTY_SET,updateStatus,deleteBet,duplicateBet,openEdit,splitBet,showToast,
 fBKs,setFBKs,setView,supaPushBets,supaDeleteManyBets,supaDeleteOneBet,setDeletedBets,BK_LOGOS,
 fGames,setFGames,fStatus,setFStatus,fOverUnder,setFOverUnder,
 fMinOdds,setFMinOdds,fMaxOdds,setFMaxOdds,fMinStake,setFMinStake,fMaxStake,setFMaxStake,
 fMinPP,setFMinPP,fMaxPP,setFMaxPP,
 fMapFilter,setFMapFilter,fDuel,setFDuel,fLive,setFLive,fHeadshot,setFHeadshot,
 fRole,setFRole,fLeague,setFLeague,fTourneys,setFTourneys,fDateFrom,setFDateFrom,fDateTo,setFDateTo,
 calcProfit,
 fPlayer,setFPlayer,
 sortByMap,setSortByMap,
 savedTourneys=EMPTY_OBJ,
 onMarkPush,
 allPlayers=EMPTY_OBJ,
}){
 const [collapsedMonths,setCollapsedMonths]=useState(new Set());
 const [selectOpen,setSelectOpen]=useState(false); // separate overlay
 const [globalSearch,setGlobalSearch]=useState("");
 const [searchOpen,setSearchOpen]=useState(false);
 const toggleMonth=mk=>setCollapsedMonths(prev=>{const n=new Set(prev);n.has(mk)?n.delete(mk):n.add(mk);return n;});


 const p=v=>String(v).padStart(2,"0");
 const idToDateStr=id=>{const d=new Date(Number(id));if(isNaN(d.getTime())||d.getFullYear()<2020)return null;return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes());};
 const getDateKey=b=>{let dt=b.datetime;if(!dt||!/^\d{4}-\d{2}-\d{2}/.test(String(dt))){dt=idToDateStr(b.id);}return dt?String(dt).slice(0,10):"?";};
 const FR_DAYS=["Dim","Lun","Mar","Mer","Jeu","Ven","Sam"];
 const FR_MONTHS=["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
 const FR_MONTHS_SHORT=["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];
 const fmtDay=dk=>{if(!dk||dk==="?")return "Date inconnue";try{const [y,m,d]=dk.split("-").map(Number);const wd=new Date(y,m-1,d).getDay();return FR_DAYS[wd]+" "+d+" "+FR_MONTHS_SHORT[m-1];}catch(e){return dk;}};
 const fmtMonth=mk=>{if(!mk||mk==="?")return "?";try{const [y,m]=mk.split("-").map(Number);return FR_MONTHS[m-1]+" "+y;}catch(e){return mk;}};
 const {allByDay,allByMonth,allMonthKeys}=useMemo(function(){
 var abd={};
 bets.forEach(function(b){var dk=getDateKey(b);if(!abd[dk])abd[dk]=[];abd[dk].push(b);});
 var adk=Object.keys(abd).sort(function(a,z){return z.localeCompare(a);});
 var abm={};
 adk.forEach(function(dk){var mk2=dk==="?"?"?":dk.slice(0,7);if(!abm[mk2])abm[mk2]=[];abm[mk2].push(dk);});
 var amk=Object.keys(abm).sort(function(a,z){return z.localeCompare(a);});
 return{allByDay:abd,allByMonth:abm,allMonthKeys:amk};
 },[bets]);

 const activeFilters=fGames.length+fBKs.length+(fMinOdds?1:0)+(fMaxOdds?1:0)+(fMinStake?1:0)+(fMaxStake?1:0)+(fMapFilter&&fMapFilter!=="all"?1:0)+(fDuel?1:0)+(fLive?1:0)+(fHeadshot?1:0)+(fStatus&&fStatus!=="All"?1:0)+(fOverUnder&&fOverUnder!=="All"?1:0)+(fRole&&fRole!=="All"?1:0)+(fLeague&&fLeague!=="All"?1:0)+(fTourneys&&fTourneys.size>0?1:0)+(fDateFrom?1:0)+(fDateTo?1:0);
 const clearFilters=()=>{setFGames([]);setFBKs([]);setFMinOdds("");setFMaxOdds("");setFMinStake("");setFMaxStake("");setFMapFilter("all");setFDuel(false);setFLive(false);setFHeadshot(false);setFStatus("All");setFOverUnder("All");setFRole("All");setFLeague("All");if(setFTourneys)setFTourneys(new Set());setFDateFrom("");setFDateTo("");if(setFPlayer)setFPlayer("");if(typeof setGlobalSearch==="function")setGlobalSearch("");};

 const filtered=useMemo(()=>bets.filter(b=>{
 if(fStatus&&fStatus!=="All"&&b.status!==fStatus)return false;
 if(fGames&&fGames.length>0&&!fGames.includes(b.game))return false;
 if(fBKs&&fBKs.length>0){const has=[b.bookmaker||"",...(b.splits||[]).map(sp=>sp.bookmaker)];if(!fBKs.every(k=>has.includes(k)))return false;}
 if(fOverUnder&&fOverUnder!=="All"&&b.overUnder!==fOverUnder)return false;
 if(fRole&&fRole!=="All"&&normalizeRole(b.role||"",b.game)!==normalizeRole(fRole,b.game))return false;
 if(fLeague&&fLeague!=="All"&&b.league!==fLeague)return false;
 if(fMinOdds&&b.odds<parseFloat(fMinOdds))return false;
 if(fMaxOdds&&b.odds>parseFloat(fMaxOdds))return false;
 if(fMinStake&&b.stake<parseFloat(fMinStake))return false;
 if(fMaxStake&&b.stake>parseFloat(fMaxStake))return false;
 if(fDuel&&!(b.description&&b.description.includes("Duel")))return false;
 if(fLive&&!b.isLive)return false;
 if(fHeadshot&&!b.isHeadshot)return false;
 if(fTourneys&&fTourneys.size>0&&!fTourneys.has(effectiveTournament(b,allPlayers)||"Hors tournoi"))return false;
 if(fPlayer&&!(b.player||"").toLowerCase().includes(fPlayer.toLowerCase()))return false;
 if(fMinPP!==""&&(b.ppEdge==null||b.ppEdge<parseFloat(fMinPP)))return false;
 if(fMaxPP!==""&&(b.ppEdge==null||b.ppEdge>parseFloat(fMaxPP)))return false;
 return true;
 }).map(b=>{
  // Filtre bookmaker : un pari réparti sur plusieurs books n'affiche que la mise et le profit des books choisis
  if(!fBKs||!fBKs.length||!(b.splits||[]).length)return b;
  const sp=b.splits;const spSt=sp.reduce((t,x)=>t+(Number(x.stake)||0),0);
  const legs=[{bookmaker:b.bookmaker||"",stake:Math.max(0,(Number(b.stake)||0)-spSt),odds:Number(b.odds)||0},...sp.map(x=>({bookmaker:x.bookmaker,stake:Number(x.stake)||0,odds:Number(x.odds)||Number(b.odds)||0}))].filter(l=>fBKs.includes(l.bookmaker)&&l.stake>0);
  if(!legs.length)return b;
  const st=legs.reduce((t,l)=>t+l.stake,0);const od=legs.reduce((t,l)=>t+l.stake*l.odds,0)/st;
  const pr=b.status==="void"?0:legs.reduce((t,l)=>t+calcProfit(b.status,l.stake,l.odds),0);
  return {...b,stake:st,odds:Math.round(od*100)/100,profit:Math.round(pr*100)/100,bookmaker:legs[0].bookmaker,splits:[],_orig:b};
 }),[bets,fStatus,fGames,fBKs,fOverUnder,fRole,fLeague,fMinOdds,fMaxOdds,fMinStake,fMaxStake,fDuel,fLive,fHeadshot,fTourneys,fPlayer,fMinPP,fMaxPP]);

 const allTourneys=useMemo(()=>[...new Set(bets.map(b=>b.tournament).filter(Boolean))].sort(),[bets]);
 const HR=useRef({});HR.current={updateStatus,deleteBet,duplicateBet,openEdit,splitBet};
 const hStatus=useCallback((...a)=>HR.current.updateStatus&&HR.current.updateStatus(...a),[]);
 const hDelete=useCallback((...a)=>HR.current.deleteBet&&HR.current.deleteBet(...a),[]);
 const hDup=useCallback(x=>HR.current.duplicateBet(x&&x._orig?x._orig:x),[]);
 const hEdit=useCallback(x=>HR.current.openEdit(x&&x._orig?x._orig:x),[]);
 const hSplit=useCallback(x=>HR.current.splitBet(x&&x._orig?x._orig:x),[]);
 const [pendLim,setPendLim]=useState(25);const [dayLim,setDayLim]=useState({});
 const onSave=useCallback(function(b){
 if(b&&b._orig){const o=b._orig;const nb={...b,stake:o.stake,odds:o.odds,bookmaker:o.bookmaker,splits:o.splits};delete nb._orig;
  nb.profit=nb.status==="void"?0:Math.round(betProfit(nb)*100)/100;b=nb;}
 setBets(function(prev){return prev.map(function(p){return p.id===b.id?b:p;});});
 if(supaPushBets)supaPushBets([b]).catch(function(){});
 try{const ov=JSON.parse(localStorage.getItem("v7_overrides")||"{}");ov[b.id]={tournament:b.tournament};localStorage.setItem("v7_overrides",JSON.stringify(ov));}catch(e){}
 },[setBets,supaPushBets]);

 const pending=useMemo(function(){
 const mapN=m=>{if(!m)return 0;const nums=(m||"").match(/\d+/g);return nums?Math.max(...nums.map(Number)):0;};
 return filtered.filter(b=>b.status==="pending").sort((a,b2)=>{
 if(sortByMap){const md=mapN(b2.mapTag)-mapN(a.mapTag);if(md!==0)return md;}
 return String(b2.datetime||"").localeCompare(String(a.datetime||""));
 });
 },[filtered,sortByMap]);
 const settled=useMemo(()=>filtered.filter(b=>b.status!=="pending").sort((a,b2)=>(b2.updatedAt||0)-(a.updatedAt||0)),[filtered]);

 const {dayKeys,byDay,monthKeys,byMonth}=useMemo(function(){
 const byDay={};
 settled.forEach(b=>{const dk=getDateKey(b);if(!byDay[dk])byDay[dk]=[];byDay[dk].push(b);});
 const dayKeys=Object.keys(byDay).sort((a,z)=>z.localeCompare(a));
 const byMonth={};
 dayKeys.forEach(dk=>{const mk=dk==="?"?"?":dk.slice(0,7);if(!byMonth[mk])byMonth[mk]=[];byMonth[mk].push(dk);});
 const monthKeys=Object.keys(byMonth).sort((a,z)=>z.localeCompare(a));
 return{dayKeys,byDay,monthKeys,byMonth};
 },[settled]);

 // (Seul le mois le plus récent est ouvert par défaut — calculé dès le 1er rendu, voir isCollapsed)

 return(
 <div className="view-enter" style={{position:"relative"}}>
 {/* Fond profondeur subtil */}
 <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,pointerEvents:"none",zIndex:0,overflow:"hidden"}}>
 <div style={{position:"absolute",top:"-10%",left:"50%",transform:"translateX(-50%)",width:"100%",height:"45%",background:"radial-gradient(ellipse at 50% 0%,rgba(124,58,237,.04),transparent 70%)"}}/>
 <div style={{position:"absolute",bottom:0,left:0,right:0,height:"25%",background:"linear-gradient(to top,rgba(7,10,20,.4),transparent)"}}/>
 </div>
 {/* TOP BAR */}
 <div style={{display:"flex",gap:6,marginBottom:10,alignItems:"center"}}>
 <button onClick={()=>setView("filtres")}
 style={{display:"flex",alignItems:"center",gap:5,padding:"7px 12px",borderRadius:10,border:"1px solid "+(activeFilters>0?"rgba(124,58,237,.4)":"rgba(255,255,255,.06)"),background:activeFilters>0?"rgba(124,58,237,.1)":"rgba(255,255,255,.02)",color:activeFilters>0?"#a78bfa":"#6a7a8a",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"}}>
 <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/></svg>
 Filtres{activeFilters>0&&<span style={{background:"#7C3AED",color:"#fff",borderRadius:8,fontSize:9,fontWeight:800,padding:"1px 6px",marginLeft:2}}>{activeFilters}</span>}
 </button>
 <button onClick={()=>{// Export tableur (CSV, s'ouvre dans Excel / Numbers / Google Sheets) des paris affichés
  const q=v=>{const x=String(v==null?"":v);return /[";\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;};
  const H=["Date","Jeu","Joueur","Équipe","Map","Pari","Cote","Mise","Bookmaker","Statut","Profit","OT","Edge PP","Format PP","Tournoi"];
  const rows=filtered.map(b=>[String(b.datetime||"").replace("T"," "),b.game,b.player,b.team,b.mapTag,(b.overUnder||"")+" "+String(b.description||"").replace(/^(Over|Under)\s/,""),String(b.odds).replace(".",","),String(b.stake).replace(".",","),[b.bookmaker,...(b.splits||[]).map(x=>x.bookmaker)].filter(Boolean).join(" + "),{won:"Gagné",lost:"Perdu",pending:"En cours",void:"Remboursé"}[b.status]||b.status,String(Math.round((b.profit||0)*100)/100).replace(".",","),b._ot?"OT":"",b.ppEdge==null?"":String(b.ppEdge).replace(".",","),b.ppMapType||"",b.tournament||""]);
  const csv="\ufeff"+[H,...rows].map(r=>r.map(q).join(";")).join("\n");const u=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const el=document.createElement("a");el.href=u;el.download="paris_esport_"+new Date().toISOString().slice(0,10)+".csv";document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);}}
  title="Exporter en tableur" aria-label="Exporter en tableur" style={{height:34,padding:"0 10px",borderRadius:10,border:"1px solid rgba(255,255,255,.06)",background:"rgba(255,255,255,.02)",color:"#9ca3af",cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:"Inter,sans-serif",flexShrink:0}}>CSV</button>
 {/* SEARCH BAR */}
 {searchOpen?(
 <div style={{flex:1,display:"flex",alignItems:"center",gap:6,background:"rgba(255,255,255,.04)",borderRadius:10,border:"1px solid rgba(255,255,255,.1)",padding:"0 10px",height:36}}>
 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6a7a8a" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
 <input autoFocus value={globalSearch} onChange={e=>{setGlobalSearch(e.target.value);setFPlayer(e.target.value);}}
 placeholder="Joueur, tournoi..."
 style={{flex:1,background:"none",border:"none",outline:"none",color:"#e0e8f0",fontSize:13,fontFamily:"Inter,sans-serif",fontWeight:500}}/>
 {globalSearch&&<button onClick={()=>{setGlobalSearch("");setFPlayer("");}} style={{background:"none",border:"none",color:"#6a7a8a",cursor:"pointer",fontSize:14,padding:0,display:"flex"}}><Ic n="x" s={13}/></button>}
 <button onClick={()=>{setSearchOpen(false);setGlobalSearch("");setFPlayer("");}} style={{background:"none",border:"none",color:"#6a7a8a",cursor:"pointer",fontSize:11,padding:0,fontFamily:"Inter,sans-serif"}}>Annuler</button>
 </div>
 ):(
 <button onClick={()=>setSearchOpen(true)}
 style={{width:34,height:34,borderRadius:10,border:"1px solid rgba(255,255,255,.06)",background:"rgba(255,255,255,.02)",color:"#6a7a8a",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
 <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
 </button>
 )}
 <div style={{flex:searchOpen?0:1}}/>
 {!searchOpen&&activeFilters>0&&<button onClick={clearFilters} style={{padding:"7px 11px",borderRadius:10,border:"1px solid rgba(239,68,68,.25)",background:"rgba(239,68,68,.05)",color:"#EF4444",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"}}> Effacer</button>}
 {<button onClick={()=>setSelectOpen(true)}
 style={{padding:"8px 14px",borderRadius:10,border:"1.5px solid rgba(255,255,255,.07)",background:"rgba(255,255,255,.03)",color:"#7a8a9a",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"}}>
 Sél.
 </button>}
 </div>

 {/* MAP SORT + BK LOGO FILTERS */}
 {bookmakers.length>0&&(
 <div style={{display:"flex",gap:5,flexWrap:"nowrap",overflowX:"auto",marginBottom:10,alignItems:"center",paddingTop:4,scrollbarWidth:"none"}}>

 {(()=>{const used=new Set((bets||[]).map(b=>b.bookmaker));return bookmakers.filter(bk=>used.has(bk)&&!(hiddenBKs instanceof Set?hiddenBKs.has(bk):false));})().map(bk=>{
 const on=fBKs.includes(bk);
 const logo=BK_LOGOS[bk]||bkPhotos[bk]||null;
 return(
 <button key={bk} onClick={()=>setFBKs(prev=>on?prev.filter(x=>x!==bk):[...prev,bk])} title={bk}
 style={{flexShrink:0,minWidth:36,width:logo?36:"auto",height:36,borderRadius:9,border:"1px solid "+(on?"rgba(34,197,94,.4)":"rgba(255,255,255,.06)"),background:on?"rgba(34,197,94,.08)":"rgba(255,255,255,.02)",cursor:"pointer",padding:logo?0:"0 11px",display:"flex",alignItems:"center",justifyContent:"center",position:"relative",fontFamily:"Inter,sans-serif"}}>
 {logo?(<img src={logo} alt={bk} style={{width:22,height:22,borderRadius:4,objectFit:"cover"}}/>):(<span style={{fontSize:12,color:on?"#22C55E":"#9CA3AF",fontWeight:700,whiteSpace:"nowrap"}}>{bk}</span>)}
 {on&&<div style={{position:"absolute",top:-3,right:-3,background:"#22C55E",borderRadius:"50%",width:10,height:10,display:"flex",alignItems:"center",justifyContent:"center",border:"1.5px solid #0B1220"}}><span style={{fontSize:6,color:"#000",fontWeight:900}}><Ic n="check" s={7} c="#000" w={4}/></span></div>}
 </button>
 );
 })}
 </div>
 )}

 {/* W/L quick filter shown when BK is active */}
 {fBKs.length>0&&(
 <div style={{display:"flex",gap:6,marginBottom:10,marginTop:-4}}>
 {[{s:"won",label:" Gagnés",col:"#22C55E",bg:"rgba(34,197,94,.1)",border:"rgba(34,197,94,.35)"},{s:"lost",label:" Perdus",col:"#EF4444",bg:"rgba(239,68,68,.1)",border:"rgba(239,68,68,.35)"}].map(({s,label,col,bg,border})=>{
 const active=fStatus===s;
 return(
 <button key={s} onClick={()=>setFStatus(active?"All":s)}
 style={{display:"flex",alignItems:"center",gap:5,padding:"5px 12px",borderRadius:8,border:"1px solid "+(active?border:"rgba(255,255,255,.07)"),background:active?bg:"transparent",color:active?col:"#4a5a6e",fontSize:12,fontWeight:active?700:500,cursor:"pointer",fontFamily:"Inter,sans-serif",transition:"all .15s"}}>
 {label}
 </button>
 );
 })}
 {fStatus!=="All"&&<button onClick={()=>setFStatus("All")} style={{padding:"5px 8px",borderRadius:8,border:"1px solid rgba(255,255,255,.07)",background:"transparent",color:"#4a5a6e",fontSize:11,cursor:"pointer",fontFamily:"Inter,sans-serif"}}><Ic n="x" s={11}/></button>}
 </div>
 )}

 {bets.length===0&&<div style={{color:"#6B7280",fontSize:14,padding:30,textAlign:"center"}}>Aucun pari enregistré</div>}
 {globalSearch&&filtered.length===0&&bets.length>0&&<div style={{color:"#6B7280",fontSize:13,padding:"20px",textAlign:"center"}}>Aucun résultat pour « {globalSearch} »</div>}
 {globalSearch&&filtered.length>0&&<div style={{fontSize:11,color:"#4a5a6e",marginBottom:8,fontWeight:600}}>{filtered.length} paris trouvé{filtered.length>1?"s":""} pour « {globalSearch} »</div>}

 {/* PENDING */}
 {pending.length>0&&(
 <div style={{marginBottom:16}}>
 <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,padding:"4px 2px"}}>
 <div style={{width:3,height:14,borderRadius:2,background:"#60a5fa",flexShrink:0}}/>
 <span style={{fontSize:11,fontWeight:800,color:"#60A5FA",textTransform:"none",letterSpacing:0}}>En attente</span>
 <span style={{background:"rgba(96,165,250,.18)",color:"#93c5fd",fontSize:10,fontWeight:700,padding:"1px 7px",borderRadius:6}}>{pending.length}</span>
 <span style={{fontSize:11,color:"#7a9cbd",marginLeft:"auto",fontWeight:600}}>{pending.reduce((s,b)=>s+(b.stake||0),0).toFixed(0)}$ en jeu</span>
 </div>
 <div style={{display:"flex",flexDirection:"column",gap:2}}>
 {pending.slice(0,pendLim).map(b=>(
 <BetRow key={b.id} bet={b} onStatus={hStatus} onDelete={hDelete} onDuplicate={hDup} onEdit={hEdit} onSplit={hSplit} bkPhotos={bkPhotos} onSave={onSave} allTourneys={allTourneys} savedTourneys={savedTourneys}/>
 ))}
 {pending.length>pendLim&&<WhenVisible onVisible={()=>setPendLim(n=>n+40)}/>}
 </div>
 </div>
 )}

 {/* SETTLED */}
 {settled.length>0&&(
 <div>
 {monthKeys.map((mk,mi)=>{
 // Par défaut seul le mois le plus récent est ouvert (rendu beaucoup plus rapide)
 const isCollapsed=k=>(k!==monthKeys[0])!==collapsedMonths.has(k);
 const days=byMonth[mk]||[];
 const allBets=days.flatMap(dk=>byDay[dk]||[]).concat((globalSearch||activeFilters>0)?[]:adjBets.filter(a=>String(a.datetime||"").slice(0,7)===mk));
 const profit=allBets.reduce((s,b)=>s+(b.profit||0),0);
 const staked=allBets.reduce((s,b)=>s+(b.stake||0),0);
 const won=allBets.filter(b=>b.status==="won").length;
 const total=allBets.length;
 const roi=staked>0?profit/staked*100:0;
 const wr=total>0?won/total*100:0;
 return(
 <div key={mk} style={{marginBottom:14}}>
 <button onClick={()=>toggleMonth(mk)} aria-expanded={!isCollapsed(mk)} style={{width:"100%",textAlign:"left",background:"linear-gradient(135deg,#0f1c3a,#0b1530)",border:"1px solid rgba(96,165,250,.22)",borderRadius:isCollapsed(mk)?16:"16px 16px 0 0",padding:"14px 16px",display:"flex",alignItems:"center",gap:12,cursor:"pointer",userSelect:"none",fontFamily:"Inter,sans-serif",color:"#F2F4F8"}}>
 <div style={{flex:1,minWidth:0}}>
  <div style={{fontSize:17,fontWeight:700,fontFamily:"'Space Grotesk',Inter,sans-serif"}}>{fmtMonth(mk)}</div>
  <div style={{fontSize:13,color:"#93a4c3",marginTop:3}}>{total} paris · {won}-{allBets.filter(b=>b.status==="lost").length} · {wr.toFixed(0)} %</div>
 </div>
 <div style={{textAlign:"right"}}>
  <div style={{fontSize:19,fontWeight:700,fontFamily:"'Space Grotesk',Inter,sans-serif",color:profit>=0?"#22C55E":"#EF4444",whiteSpace:"nowrap"}}>{(profit>=0?"+":"−")+Math.abs(profit).toFixed(2).replace(".",",")} {CUR}</div>
  <div style={{fontSize:12,color:roi>=0?"#22C55E":"#EF4444"}}>ROI {roi>=0?"+":"−"}{Math.abs(roi).toFixed(2).replace(".",",")} %</div>
 </div>
 <span style={{color:"#6b7280",display:"inline-block",transition:"transform .2s",transform:isCollapsed(mk)?"none":"rotate(180deg)"}}><Ic n="down" s={12}/></span>
 </button>
 {!isCollapsed(mk)&&(
 <div style={{borderRadius:"0 0 12px 12px",overflow:"hidden",border:"1px solid rgba(99,130,200,.14)",borderTop:"none",marginBottom:6,background:"rgba(8,12,24,.6)"}}>
 {days.slice(0,dayLim[mk]||5).map((dk,di)=>{
 const dayBets=byDay[dk]||[];
 const dayProfit=dayBets.reduce((s,b)=>s+(b.profit||0),0);
 return(
 <div key={dk} style={{borderTop:di>0?"1px solid #1F2937":"none"}}>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 14px",background:"rgba(10,16,32,.97)",borderTop:"1px solid rgba(255,255,255,.03)"}}>
 <span style={{fontSize:13,fontWeight:700,color:"#b8c8de"}}>{fmtDay(dk)}</span>
 <span style={{fontSize:13,fontWeight:700,color:dayProfit>=0?"#22C55E":"#EF4444"}}>{fmtM(dayProfit)}</span>
 </div>
   <VirtualizedDayBets bets={dayBets||[]} onStatus={hStatus} onDelete={hDelete} onDuplicate={hDup} onEdit={hEdit} onSplit={hSplit} bkPhotos={bkPhotos} onSave={onSave} allTourneys={allTourneys} savedTourneys={savedTourneys}/>
 </div>
 );
 })}
 {days.length>(dayLim[mk]||5)&&<WhenVisible onVisible={()=>setDayLim(o=>({...o,[mk]:(o[mk]||5)+7}))}/>}
 </div>
 )}
 </div>
 );
 })}
 </div>
 )}



 {selectOpen&&(
 <SelectionModal
 bets={bets}
 scopeIds={(globalSearch||activeFilters>0)?new Set(filtered.map(b=>String(b.id))):null}
 scopeLabel={[globalSearch?"« "+globalSearch+" »":"",activeFilters>0?activeFilters+" filtre"+(activeFilters>1?"s":""):""].filter(Boolean).join(" + ")}
 allByDay={allByDay} allByMonth={allByMonth} allMonthKeys={allMonthKeys}
 onClose={()=>setSelectOpen(false)}
 setBets={setBets}
 supaPushBets={supaPushBets}
 showToast={showToast}
 fmtDay={fmtDay}
 byDay={allByDay}
 monthKeys={allMonthKeys}
 byMonth={allByMonth}
 hiddenBKs={hiddenBKs}
 bookmakers={bookmakers}
 BK_LOGOS={BK_LOGOS}
 bkPhotos={bkPhotos}
 savedTourneys={savedTourneys}
 onAfterPush={function(){if(onMarkPush)onMarkPush();}}
 allPlayers={allPlayers||{}}
 />
 )}
 </div>
 );
});
// Apply on page load
try{applyMediaStore(JSON.parse(localStorage.getItem("v7_media_store")||"{}"));}catch(e){}
