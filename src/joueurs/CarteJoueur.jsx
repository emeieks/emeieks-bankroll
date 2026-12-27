// Carte joueur et sélection de paris
import React, { memo, useMemo, useState } from "react";
import { HEADSHOT_LOGO_B64, _B64_PP_LOGO_B64 } from "../donnees/images.js";
import { ROLES_BY_GAME } from "../donnees/reglages.js";
import { betProfit, fmtM } from "../logique/calculs.js";
import { SUPA_KEY, SUPA_URL } from "../donnees/supabase.js";
import { GameLogo, Ic } from "../composants/base.jsx";
import { TwinMark, bpl, capName, effectiveTournament } from "../composants/logos.jsx";
import { ImageInput, SelSec, SelSheet } from "../composants/saisie.jsx";

export const PlayerCard=memo(function PlayerCard({p, bets, teamLogos, allPlayers, showToast, onEdit, onClose, onDelete, onFA, editMode:editModeProp, editP, editPForm, setEditPForm, editPPhotoUrl, setEditPPhotoUrl, editPSaving, savePlayer, closeEdit, inputStyle, accent}){
 const [editMode, setEditMode] = useState(editModeProp||false);
 // Compute stats for this player
 const playerBets = bets.filter(b=>
  b.player&&b.player.toLowerCase().trim()===(p.name||"").toLowerCase().trim()&&
  (b.status==="won"||b.status==="lost")
 );
 const total=playerBets.length;
 const won=playerBets.filter(b=>b.status==="won").length;
 const profit=playerBets.reduce((s,b)=>s+(b.profit||0),0);
 const staked=playerBets.reduce((s,b)=>s+(b.stake||0),0);
 const wr=total>0?(won/total*100):0;
 const roi=staked>0?(profit/staked*100):0;
 const avgOdds=total>0?(playerBets.reduce((s,b)=>s+(b.odds||0),0)/total):0;

 // Stats by Over/Under
 const byOU={};
 playerBets.forEach(b=>{
  const k=b.overUnder||"?";
  if(!byOU[k])byOU[k]={cnt:0,won:0,profit:0,staked:0};
  byOU[k].cnt++;byOU[k].profit+=b.profit;byOU[k].staked+=b.stake;
  if(b.status==="won")byOU[k].won++;
 });

 // Stats by map
 const byMap={};
 playerBets.forEach(b=>{
  const k=b.mapTag||"Sans tag";
  if(!byMap[k])byMap[k]={cnt:0,won:0,profit:0,staked:0};
  byMap[k].cnt++;byMap[k].profit+=b.profit;byMap[k].staked+=b.stake;
  if(b.status==="won")byMap[k].won++;
 });

 // Stats by kill line
 const byKill={};
 playerBets.filter(b=>b.description).forEach(b=>{
  const parts=b.description.split(" ");
  if(parts.length>=3){
   const k=parts[1]+" "+parts[2];
   if(!byKill[k])byKill[k]={cnt:0,won:0,profit:0,staked:0};
   byKill[k].cnt++;byKill[k].profit+=b.profit;byKill[k].staked+=b.stake;
   if(b.status==="won")byKill[k].won++;
  }
 });

 const teamLogo=teamLogos[(p.team||"")+"__"+(p.game||"")]||p.team_logo_url||null;
 const photo=p.photo_url||p.avatar_url||null;
 const pc=v=>v>=0?"#22C55E":"#EF4444";
 const wrc=v=>v>=55?"#22C55E":v<45?"#EF4444":"#9CA3AF";

 const StatRow=({label,n,wr,profit})=>(
  <div style={{display:"flex",alignItems:"center",padding:"8px 12px",borderBottom:"1px solid rgba(255,255,255,.04)"}}>
   <div style={{flex:1,fontSize:12,fontWeight:600,color:"#E5E7EB"}}>{label}</div>
   <div style={{width:36,textAlign:"right",fontSize:11,color:"#6B7280"}}>{n}p</div>
   <div style={{width:48,textAlign:"right",fontSize:11,fontWeight:700,color:wrc(wr)}}>{wr.toFixed(0)}%</div>
   <div style={{width:64,textAlign:"right",fontSize:11,fontWeight:700,color:pc(profit)}}>{fmtM(profit)}</div>
  </div>
 );

 if(editMode){
  // Edit form
  const roles=ROLES_BY_GAME[editPForm.game||"CS2"]||ROLES_BY_GAME.CS2;
  return(
   <div style={{display:"flex",flexDirection:"column",gap:10,padding:"4px 0"}}>
    <div style={{fontSize:10,color:"#A78BFA",fontWeight:700,textTransform:"none",letterSpacing:0}}>Modifier {p.name}</div>
    <div>
     <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:4}}>Photo joueur</div>
     <ImageInput value={editPPhotoUrl} onChange={setEditPPhotoUrl} folder="players" radius="50%" size={36} placeholder="https://... (photo joueur)" showToast={showToast}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
     <div>
      <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>Pseudo</div>
      <input value={editPForm.name||""} onChange={e=>setEditPForm(f=>({...f,name:e.target.value}))} style={inputStyle}/>
     </div>
     <div>
      <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>Poste</div>
      <select value={editPForm.role||""} onChange={e=>setEditPForm(f=>({...f,role:e.target.value}))} style={{...inputStyle,cursor:"pointer",appearance:"none"}}>
       <option value="">—</option>
       {roles.map(r=><option key={r} value={r}>{r}</option>)}
      </select>
     </div>
    </div>
    <div>
     <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>Équipe</div>
     {(()=>{
      const gameTeams={};
      Object.values(allPlayers).forEach(pl=>{
       if((pl.game||"")!==(editPForm.game||p?.game||""))return;
       const t=pl.team||"";if(!t)return;
       const l=pl.league||"";
       const key=t+"|||"+l;
       if(!gameTeams[key])gameTeams[key]={team:t,league:l,count:0};
       gameTeams[key].count++;
      });
      const sorted=Object.values(gameTeams).sort((a,b)=>a.team.localeCompare(b.team)||a.league.localeCompare(b.league));
      const curTeam=editPForm.team||"";const curLeague=editPForm.league||"";
      return(
       <select value={curTeam+"|||"+curLeague} onChange={e=>{const [t,l]=e.target.value.split("|||");setEditPForm(f=>({...f,team:t,league:l}));}} style={{...inputStyle,cursor:"pointer",appearance:"none"}}>
        <option value="|||">— Club —</option>
        {sorted.map(({team,league,count})=>(
         <option key={team+"|||"+league} value={team+"|||"+league}>{team}{league?" · "+league:""} ({count}p)</option>
        ))}
       </select>
      );
     })()}
    </div>
    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
     <button onClick={savePlayer} disabled={editPSaving}
      style={{flex:1,padding:"8px",background:"rgba(34,197,94,.15)",border:"1px solid rgba(34,197,94,.3)",borderRadius:8,color:"#22C55E",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
      {editPSaving?"...":"✓ Sauvegarder"}
     </button>
     <button onClick={()=>{setEditMode(false);if(closeEdit)closeEdit();}} style={{padding:"8px 12px",background:"transparent",border:"1px solid #1F2937",borderRadius:8,color:"#6B7280",fontSize:12,cursor:"pointer"}}>✕</button>
     <button onClick={()=>onDelete(p)} style={{padding:"8px 10px",background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.2)",borderRadius:8,color:"#EF4444",fontSize:12,cursor:"pointer"}}><Ic n="trash" s={13}/></button>
    </div>
    {/* Sync role to bets history */}
    {editPForm.role&&editPForm.role!==(p.role||"")&&(
     <SyncRoleBtn playerName={p.name} newRole={editPForm.role} oldRole={p.role||""} showToast={showToast}/>
    )}
   </div>
  );
 }

 return(
  <div>
   {/* Header — photo + info + actions */}
   <div style={{display:"flex",gap:12,marginBottom:12,position:"relative"}}>
    {/* Team logo background */}
    {teamLogo&&<img src={teamLogo.replace('__FAILED__','')} alt="" style={{position:"absolute",right:0,top:0,width:80,height:80,objectFit:"contain",opacity:.08,pointerEvents:"none"}} onError={e=>e.target.style.display="none"}/>}
    {/* Player photo */}
    <div style={{width:64,height:64,borderRadius:"50%",background:"#111827",flexShrink:0,overflow:"hidden",border:"2px solid rgba(167,139,250,.2)"}}>
     {photo?<img src={photo.replace('__FAILED__','')} alt={p.name} style={{width:"100%",height:"100%",objectFit:"cover"}} onError={e=>e.target.style.opacity=".2"}/>
      :<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,fontWeight:800,color:accent}}>{(p.name||"?")[0].toUpperCase()}</div>}
    </div>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontSize:18,fontWeight:800,color:"#E5E7EB",letterSpacing:-.3}}>{p.name}<TwinMark p={p} all={allPlayers}/></div>
     <div style={{display:"flex",alignItems:"center",gap:6,marginTop:3,flexWrap:"wrap"}}>
      {teamLogo&&<img src={teamLogo.replace('__FAILED__','')} alt={p.team} style={{width:16,height:16,objectFit:"contain",borderRadius:2}} onError={e=>e.target.style.display="none"}/>}
      {p.team&&<span style={{fontSize:11,color:"#c8d4e8",fontWeight:600}}>{p.team}</span>}
      {p.team&&p.role&&<span style={{color:"#4a5a6e",fontSize:10}}>·</span>}
      {p.role&&<span style={{fontSize:11,color:"#A78BFA",fontWeight:600}}>{p.role}</span>}
     </div>
     {total===0&&<div style={{fontSize:10,color:"#4a5a6e",marginTop:4}}>Aucun pari enregistré</div>}
    </div>
    {/* Action buttons */}
    <div style={{display:"flex",gap:5,flexShrink:0,alignSelf:"flex-start"}}>
     <button onClick={()=>{ setEditMode(true); if(onEdit)onEdit(); }} title="Modifier" style={{padding:"6px 10px",background:"rgba(167,139,250,.1)",border:"1px solid rgba(167,139,250,.2)",borderRadius:8,color:accent,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}><Ic n="edit" s={12}/></button>
     {p.team&&<button onClick={()=>onFA(p)} title="Free Agent" style={{padding:"6px 8px",background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.2)",borderRadius:8,color:"#F59E0B",fontSize:10,fontWeight:700,cursor:"pointer"}}>FA</button>}
    </div>
   </div>

   {total>0&&(
    <>
    {/* Global stats */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:10}}>
     {[["PARIS",total+"p","#E5E7EB"],["ROI",(roi>=0?"+":"")+roi.toFixed(1)+"%",pc(roi)],["PROFIT",fmtM(profit),pc(profit)],["COT. MOY.","@"+avgOdds.toFixed(2),"#9CA3AF"]].map(([l,v,c])=>(
      <div key={l} style={{background:"rgba(255,255,255,.03)",borderRadius:8,padding:"8px 6px",textAlign:"center",border:"1px solid rgba(255,255,255,.05)"}}>
       <div style={{fontSize:8,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>{l}</div>
       <div style={{fontSize:14,fontWeight:800,color:c}}>{v}</div>
      </div>
     ))}
    </div>

    {/* Over/Under */}
    {Object.keys(byOU).length>0&&(
     <div style={{background:"rgba(10,12,28,.8)",borderRadius:10,border:"1px solid rgba(255,255,255,.06)",marginBottom:8,overflow:"hidden"}}>
      <div style={{padding:"8px 12px",background:"rgba(167,139,250,.06)",borderBottom:"1px solid rgba(255,255,255,.04)"}}>
       <span style={{fontSize:10,fontWeight:700,color:"#A78BFA",textTransform:"none",letterSpacing:0}}>Over / Under</span>
      </div>
      {Object.entries(byOU).sort((a,b)=>b[1].profit-a[1].profit).map(([k,v])=>(
       <StatRow key={k} label={k} n={v.cnt} wr={v.won/v.cnt*100} profit={v.profit} roi={v.staked>0?v.profit/v.staked*100:0}/>
      ))}
     </div>
    )}

    {/* By Map */}
    {Object.keys(byMap).length>1&&(
     <div style={{background:"rgba(10,12,28,.8)",borderRadius:10,border:"1px solid rgba(255,255,255,.06)",marginBottom:8,overflow:"hidden"}}>
      <div style={{padding:"8px 12px",background:"rgba(167,139,250,.06)",borderBottom:"1px solid rgba(255,255,255,.04)"}}>
       <span style={{fontSize:10,fontWeight:700,color:"#A78BFA",textTransform:"none",letterSpacing:0}}>Maps</span>
      </div>
      {Object.entries(byMap).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>(
       <StatRow key={k} label={k} n={v.cnt} wr={v.won/v.cnt*100} profit={v.profit} roi={v.staked>0?v.profit/v.staked*100:0}/>
      ))}
     </div>
    )}

    {/* Kill lines — exclude headshot */}
    {(()=>{
     const killEntries=Object.entries(byKill).filter(([k])=>!k.toLowerCase().includes("hs")&&!k.toLowerCase().includes("headshot"));
     if(killEntries.length===0)return null;
     return(
      <div style={{background:"rgba(10,12,28,.8)",borderRadius:10,border:"1px solid rgba(255,255,255,.06)",marginBottom:8,overflow:"hidden"}}>
       <div style={{padding:"8px 12px",background:"rgba(167,139,250,.06)",borderBottom:"1px solid rgba(255,255,255,.04)"}}>
        <span style={{fontSize:10,fontWeight:700,color:"#A78BFA",textTransform:"none",letterSpacing:0}}>Lignes Kills</span>
       </div>
       {killEntries.sort((a,b)=>a[0].localeCompare(b[0])).slice(0,10).map(([k,v])=>(
        <StatRow key={k} label={k} n={v.cnt} wr={v.won/v.cnt*100} profit={v.profit}/>
       ))}
      </div>
     );
    })()}
    {/* CS2 only: Headshot section */}
    {p.game==="CS2"&&(()=>{
     const hsEntries=Object.entries(byKill).filter(([k])=>k.toLowerCase().includes("hs")||k.toLowerCase().includes("headshot"));
     // Also check isHeadshot bets
     const hsBets=playerBets.filter(b=>b.isHeadshot);
     const hsByOU={};
     hsBets.forEach(b=>{
      const k=b.overUnder||"?";
      if(!hsByOU[k])hsByOU[k]={cnt:0,won:0,profit:0};
      hsByOU[k].cnt++;hsByOU[k].profit+=b.profit;
      if(b.status==="won")hsByOU[k].won++;
     });
     if(hsEntries.length===0&&hsBets.length===0)return null;
     return(
      <div style={{background:"rgba(10,12,28,.8)",borderRadius:10,border:"1px solid rgba(255,255,255,.06)",marginBottom:8,overflow:"hidden"}}>
       <div style={{padding:"8px 12px",background:"rgba(239,68,68,.06)",borderBottom:"1px solid rgba(255,255,255,.04)"}}>
        <span style={{fontSize:10,fontWeight:700,color:"#EF4444",textTransform:"none",letterSpacing:0}}><Ic n="target" s={11}/> Headshots</span>
       </div>
       {hsBets.length>0&&Object.entries(hsByOU).map(([k,v])=>(
        <StatRow key={"hs_"+k} label={"HS "+k} n={v.cnt} wr={v.won/v.cnt*100} profit={v.profit}/>
       ))}
       {hsEntries.sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>(
        <StatRow key={k} label={k} n={v.cnt} wr={v.won/v.cnt*100} profit={v.profit}/>
       ))}
      </div>
     );
    })()}
    </>
   )}
  </div>
 );
});

export function SyncRoleBtn({playerName, newRole, oldRole, showToast}){
 const [syncing,setSyncing]=useState(false);
 const [done,setDone]=useState(false);

 const sync=async()=>{
  setSyncing(true);
  try{
   // PATCH all bets where player=name to update role
   const h={"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json"};
   const res=await fetch(
    SUPA_URL+"/rest/v1/bets?player=ilike."+encodeURIComponent(playerName)+"&role=eq."+encodeURIComponent(oldRole),
    {method:"PATCH",headers:{...h,"Prefer":"return=representation"},body:JSON.stringify({role:newRole})}
   );
   if(!res.ok)throw new Error(await res.text());
   const rows=await res.json();
   setDone(true);
   showToast("✓ "+rows.length+" paris mis à jour → "+newRole,"#22C55E");
  }catch(e){
   showToast("Erreur: "+e.message,"#EF4444");
  }
  setSyncing(false);
 };

 if(done)return(
  <div style={{padding:"8px 12px",background:"rgba(34,197,94,.06)",borderRadius:8,border:"1px solid rgba(34,197,94,.15)",fontSize:11,color:"#22C55E",textAlign:"center"}}>
   ✓ Historique mis à jour
  </div>
 );

 return(
  <button onClick={sync} disabled={syncing}
   style={{width:"100%",padding:"8px",background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.25)",borderRadius:8,color:"#F59E0B",fontSize:11,fontWeight:700,cursor:syncing?"not-allowed":"pointer",fontFamily:"Inter,sans-serif"}}>
   {syncing?"Mise à jour...":"Appliquer "+newRole+" sur tout l'historique (remplace "+oldRole+")"}
  </button>
 );
}

export const NavIconSuivi=memo(function NavIconSuivi({active}){
 const c=active?"#A78BFA":"#6B7280";
 return(<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
 <circle cx="12" cy="8" r="3" fill={active?"rgba(167,139,250,0.1)":"none"}/>
 <circle cx="5" cy="17" r="2.2" fill={active?"rgba(167,139,250,0.08)":"none"}/>
 <circle cx="19" cy="17" r="2.2" fill={active?"rgba(167,139,250,0.08)":"none"}/>
 <path d="M12 11c-4 0-6 2-6 4"/><path d="M12 11c4 0 6 2 6 4"/>
 </svg>);
});
export function SelectionModal({bets,scopeIds=null,scopeLabel="",onClose,setBets,supaPushBets,showToast,fmtDay,byDay,monthKeys,byMonth,allByDay,allByMonth,allMonthKeys,bookmakers=[],BK_LOGOS={},bkPhotos={},savedTourneys={},onAfterPush,allPlayers={},hiddenBKs=new Set()}){
 const [selected,setSelected]=useState(new Set());
 const [newDate,setNewDate]=useState("");
 const [scope,setScope]=useState(scopeIds);
 const [q,setQ]=useState("");
 const [newPlayer,setNewPlayer]=useState("");const [newTeam,setNewTeam]=useState("");const [newLeague,setNewLeague]=useState("");
 const [newTournament,setNewTournament]=useState("");
 const [newBK,setNewBK]=useState("");
 const [filterGame,setFilterGame]=useState("all");
 const [saving,setSaving]=useState(false);
 const [searchTournament,setSearchTournament]=useState("");
 
 const [searchBK,setSearchBK]=useState("");
 const [searchStatus,setSearchStatus]=useState("");
 const [searchDate,setSearchDate]=useState("");
 const [searchLive,setSearchLive]=useState(false);
 const [searchHasPP,setSearchHasPP]=useState(false);
 const [searchHeadshot,setSearchHeadshot]=useState(false);
 const [searchMap,setSearchMap]=useState("");
 const [newStatus,setNewStatus]=useState("");
 const [editOpen,setEditOpen]=useState(false);
 // Ajouter un bookmaker (part de mise) à plusieurs paris : même mise pour tous, ou mise / cote propre à chacun
 const [addBkOpen,setAddBkOpen]=useState(false);const [abBk,setAbBk]=useState("");const [abMode,setAbMode]=useState("same");const [abStake,setAbStake]=useState("");const [abOdds,setAbOdds]=useState("");const [abEach,setAbEach]=useState({});
 const applyAddBk=()=>{const selS=new Set([...selected].map(String));let n=0;
  const tf=b=>{const e=abMode==="same"?{stake:abStake,odds:abOdds}:(abEach[String(b.id)]||{});const st=parseFloat(e.stake);if(!abBk||isNaN(st)||st<=0)return b;
   const od=parseFloat(e.odds)||Number(b.odds);let nb;
   if(abBk===b.bookmaker){const sp=b.splits||[];const main=Number(b.stake)-sp.reduce((t,x)=>t+(Number(x.stake)||0),0);nb={...b,stake:Number(b.stake)+st,odds:main+st>0?Math.round(((main*Number(b.odds)+st*od)/(main+st))*100)/100:od};}
   else{const sp=(b.splits||[]).map(x=>({...x}));const i=sp.findIndex(x=>x.bookmaker===abBk);
    if(i>=0){const o=sp[i];const tot=o.stake+st;sp[i]={bookmaker:abBk,stake:tot,odds:Math.round(((o.stake*o.odds+st*od)/tot)*100)/100};}else sp.push({bookmaker:abBk,stake:st,odds:od});
    nb={...b,splits:sp,stake:Number(b.stake)+st};}
   nb.profit=nb.status==="void"?0:betProfit(nb);nb.updatedAt=Date.now();n++;return nb;};
  const out=[];bets.forEach(b=>{if(selS.has(String(b.id))){const nb=tf(b);if(nb!==b)out.push(nb);}});
  setBets(prev=>prev.map(b=>{const x=out.find(o=>String(o.id)===String(b.id));return x||b;}));
  if(supaPushBets&&out.length)supaPushBets(out).catch(()=>{});
  showToast(abBk+" ajouté à "+out.length+" pari"+(out.length>1?"s":""),"#A78BFA");setAddBkOpen(false);setAbEach({});setAbStake("");setAbOdds("");};
 const [filtOpen,setFiltOpen]=useState(false);

 const allGames=useMemo(function(){
 const gs=new Set();
 Object.values(byDay).flat().forEach(b=>{if(b.game)gs.add(b.game);});
 return["all",...gs];
 },[byDay]);

 const sortedByDay=useMemo(function(){
 const result={};
 Object.entries(allByDay).forEach(([dk,dayBets])=>{
 var filtered=filterGame==="all"?dayBets:dayBets.filter(b=>b.game===filterGame);
 if(scope)filtered=filtered.filter(b=>scope.has(String(b.id)));
 if(q.trim()){const qq=q.trim().toLowerCase();filtered=filtered.filter(b=>[b.player,b.team,b.tournament,b.league,b.description,b.bookmaker].some(x=>String(x||"").toLowerCase().includes(qq)));}
 if(searchTournament){
 const tOf=function(b){if(b.tournament)return b.tournament;if(b.league)return b.league;const pl=bpl(allPlayers,b.player,b.game);return (pl&&pl.league)||"";};
 if(searchTournament==="__NONE__")filtered=filtered.filter(function(b){return !tOf(b);});
 else filtered=filtered.filter(function(b){return tOf(b)===searchTournament;});
 }
 if(searchBK)filtered=filtered.filter(function(b){return b.bookmaker===searchBK;});
 if(searchStatus)filtered=filtered.filter(function(b){return b.status===searchStatus;});
 if(searchDate)filtered=filtered.filter(function(b){return b.datetime&&String(b.datetime).slice(0,10)===searchDate;});
 if(searchLive)filtered=filtered.filter(function(b){return b.isLive;});
 if(searchHasPP)filtered=filtered.filter(function(b){return b.ppEdge!=null&&b.ppEdge!==0;});
 if(searchHeadshot)filtered=filtered.filter(function(b){return b.isHeadshot;});
 if(searchMap)filtered=filtered.filter(function(b){return b.mapTag===searchMap;});
 if(filtered.length>0)
 result[dk]=[...filtered].sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));
 });
 return result;
 },[allByDay,filterGame,searchTournament,searchBK,searchStatus,searchDate,searchLive,searchHasPP,searchHeadshot,searchMap,scope,q,allPlayers]);

 const removePP=function(){
 setSaving(true);
 var toSync=[];
 var selS=new Set([...selected].map(String));
 var updated=bets.map(function(b){
 if(!selS.has(String(b.id)))return b;
 var nb=Object.assign({},b,{ppEdge:null,ppLine:null,ppMapType:null,updatedAt:Date.now()});
 toSync.push(nb);
 return nb;
 });
 var byId=new Map(toSync.map(function(x){return[String(x.id),x];}));
 setBets(function(prev){return prev.map(function(b){return byId.get(String(b.id))||b;});});
 if(supaPushBets&&toSync.length){supaPushBets(toSync).catch(function(){});if(onAfterPush)onAfterPush();}
 try{var stored=JSON.parse(localStorage.getItem("v7_bets")||"[]");var ids=new Set(toSync.map(function(b){return b.id;}));var merged=stored.map(function(b){return ids.has(b.id)?toSync.find(function(n){return n.id===b.id;})||b:b;});localStorage.setItem("v7_bets",JSON.stringify(merged));}catch(e){}
 setSaving(false);
 setSelected(new Set());
 onClose();
 };

 // One-click: remove PP from ALL live bets 
 const removeAllLivePP=function(){
 var livePPbets=bets.filter(function(b){return b.isLive&&(b.ppEdge!=null||b.ppMapType);});
 if(livePPbets.length===0){alert("Aucun pari live avec PP Edge trouvé.");return;}
 if(!window.confirm("Supprimer le PP edge sur "+livePPbets.length+" paris live ?"))return;
 setSaving(true);
 var toSync=livePPbets.map(function(b){return Object.assign({},b,{ppEdge:null,ppLine:null,ppMapType:null,updatedAt:Date.now()});});
 var ids=new Set(toSync.map(function(b){return b.id;}));
 setBets(function(prev){return prev.map(function(b){return ids.has(b.id)?toSync.find(function(n){return n.id===b.id;})||b:b;});});
 if(supaPushBets&&toSync.length)supaPushBets(toSync).catch(function(){});
 try{var stored=JSON.parse(localStorage.getItem("v7_bets")||"[]");var merged=stored.map(function(b){return ids.has(b.id)?toSync.find(function(n){return n.id===b.id;})||b:b;});localStorage.setItem("v7_bets",JSON.stringify(merged));}catch(e){}
 setSaving(false);
 onClose();
 };

 const toggle=id=>setSelected(prev=>{const n=new Set(prev);n.has(id)?n.delete(id):n.add(id);return n;});

 const toggleDay=dk=>{
 const ids=(sortedByDay[dk]||[]).map(b=>b.id);
 const allSel=ids.every(id=>selected.has(id));
 setSelected(prev=>{const n=new Set(prev);if(allSel){ids.forEach(id=>n.delete(id));}else{ids.forEach(id=>n.add(id));}return n;});
 };

 const canApply=selected.size>0&&(newDate||newTournament||newBK||newStatus||newPlayer.trim()||newTeam.trim()||newLeague.trim());

 const apply=function(){
 if(!canApply)return;
 setSaving(true);
 const toSync=[];
 const selS=new Set([...selected].map(String));
 const transform=b=>{
 const time=b.datetime?String(b.datetime).slice(11,16):"12:00";
 const newDatetime=newDate?newDate+"T"+time:b.datetime;
 const newSettledAt=b.status!=="pending"&&newDate?new Date(newDatetime).getTime():(b.settledAt||null);
 const nt=newTournament==="__AUCUN__"?"":newTournament;
 let nb={...b,...(newPlayer.trim()?{player:newPlayer.trim()}:{}),...(newTeam.trim()?{team:newTeam.trim()}:{}),...(newLeague.trim()?{league:newLeague.trim()}:{}),datetime:newDatetime,settledAt:newSettledAt,...(newTournament?{tournament:nt}:{}),...(newBK?{bookmaker:newBK}:{}),updatedAt:Date.now()};
 if(newStatus)nb={...nb,status:newStatus,profit:betProfit(nb,newStatus),settledAt:newStatus!=="pending"?(nb.settledAt||Date.now()):null};
 return nb;
 };
 bets.forEach(b=>{if(selS.has(String(b.id)))toSync.push(transform(b));});
 // appliqué sur la version la plus récente des paris (une mise à jour arrivée entre-temps n'est plus écrasée)
 setBets(prev=>prev.map(b=>selS.has(String(b.id))?transform(b):b));
 // Sauvegarder immédiatement en localStorage
 // Stocker les overrides séparément pour survivre au pull Supabase
 try{
 const ovRaw=localStorage.getItem("v7_overrides");
 const overrides=ovRaw?JSON.parse(ovRaw):{};
 toSync.forEach(b=>{
 overrides[b.id]={};
 if(newDate)overrides[b.id].datetime=b.datetime;
 if(newDate)overrides[b.id].settledAt=b.settledAt;
 if(newBK)overrides[b.id].bookmaker=b.bookmaker;
 });
 localStorage.setItem("v7_overrides",JSON.stringify(overrides));
 }catch(e){}
 // Push immédiat vers Supabase
 setSaving(false); // envoi via la synchro automatique
 const parts=[];
 if(newDate)parts.push("date → "+newDate);
 if(newTournament)parts.push("tournoi → "+newTournament);
 if(newBK)parts.push("bookmaker → "+newBK);
 if(newPlayer.trim())parts.push("joueur → "+newPlayer.trim());
 if(newTeam.trim())parts.push("équipe → "+newTeam.trim());
 if(newLeague.trim())parts.push("ligue → "+newLeague.trim());
 if(newStatus)parts.push({won:"gagné",lost:"perdu",void:"remboursé",pending:"en attente"}[newStatus]);
 showToast(selected.size+" paris : "+parts.join(", ")+" ");
 onClose();
 };

 const tourOptions=(()=>{
  const selBets=[...selected].map(id=>bets.find(b=>b.id===id)).filter(Boolean);
  const games=[...new Set(selBets.map(b=>b.game).filter(Boolean))];
  const byGame={};
  bets.forEach(b=>{const t=b.tournament||effectiveTournament(b);if(!t)return;(byGame[b.game]=byGame[b.game]||new Set()).add(t);});
  Object.entries(savedTourneys||{}).forEach(([g,ts])=>{(byGame[g]=byGame[g]||new Set());(ts||[]).forEach(t=>byGame[g].add(t));});
  const out=[];(games.length?games:Object.keys(byGame)).forEach(g=>[...(byGame[g]||[])].sort().forEach(t=>out.push({game:g,t})));
  return out;
 })();
 const visibleBets=Object.values(sortedByDay).flat();
 const allSel=visibleBets.length>0&&visibleBets.every(b=>selected.has(b.id));
 const activeF=(searchTournament?1:0)+(searchBK?1:0)+(searchStatus?1:0)+(searchLive?1:0)+(searchHasPP?1:0)+(searchHeadshot?1:0)+(searchMap?1:0)+(searchDate?1:0);
 const clearF=()=>{setSearchTournament("");setSearchBK("");setSearchDate("");setSearchStatus("");setSearchLive(false);setSearchHasPP(false);setSearchHeadshot(false);setSearchMap("");};
 const V="#8B5CF6",VL="#c4b5fd",LINE="rgba(255,255,255,.07)",CARD="#141a2a";
 const chip=(on,label,onClick,extra)=>(<button key={label} onClick={onClick} style={{display:"inline-flex",alignItems:"center",gap:6,height:38,padding:"0 14px",borderRadius:19,border:"1px solid "+(on?V:LINE),background:on?"rgba(139,92,246,.18)":CARD,color:on?"#fff":"#aab2c3",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap",flexShrink:0}}>{extra}{label}</button>);
 const mn=["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
 return(
 <div style={{position:"fixed",inset:0,background:"#0B1220",zIndex:1000,display:"flex",flexDirection:"column",fontFamily:"Inter,sans-serif",overflow:"hidden"}}>
  <style>{".bottom-nav{display:none!important}.view-enter{animation:none!important;transform:none!important;filter:none!important;will-change:auto!important}"}</style>
  {/* En-tête */}
  <div style={{padding:"14px 16px 10px",flexShrink:0}}>
   <div style={{display:"flex",alignItems:"center",gap:12}}>
    <button onClick={onClose} aria-label="Retour" style={{width:40,height:40,borderRadius:12,border:"1px solid "+LINE,background:CARD,color:"#e5e7eb",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>←</button>
    <div style={{flex:1,fontSize:22,fontWeight:800,color:"#fff",letterSpacing:-.3}}>Sélectionner</div>
    <button onClick={()=>setFiltOpen(true)} style={{position:"relative",height:40,padding:"0 14px",borderRadius:12,border:"1px solid "+(activeF?V:LINE),background:activeF?"rgba(139,92,246,.15)":CARD,color:activeF?VL:"#e5e7eb",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
     Filtres{activeF>0&&<span style={{position:"absolute",top:-6,right:-6,minWidth:18,height:18,padding:"0 5px",borderRadius:9,background:V,color:"#fff",fontSize:11,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{activeF}</span>}
    </button>
   </div>
   <div style={{display:"flex",gap:8,overflowX:"auto",margin:"14px -16px 0",padding:"0 16px 2px"}}>
    {allGames.map(g=>chip(filterGame===g,g==="all"?"Tous":g,()=>setFilterGame(g),g!=="all"?<GameLogo game={g} size={16}/>:null))}
   </div>
   <div style={{display:"flex",gap:8,marginTop:12}}>
    <div style={{flex:1,minWidth:0,display:"flex",alignItems:"center",gap:8,height:44,padding:"0 12px",borderRadius:12,background:CARD,border:"1px solid "+(q?V:LINE)}}>
     <Ic n="search" s={15} c="#8b93a7"/>
     <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Joueur, équipe, tournoi…" style={{flex:1,minWidth:0,background:"none",border:"none",outline:"none",color:"#fff",fontSize:15,fontFamily:"Inter,sans-serif"}}/>
     {q&&<button onClick={()=>setQ("")} aria-label="Effacer" style={{background:"none",border:"none",color:"#8b93a7",cursor:"pointer",padding:0,display:"flex"}}><Ic n="x" s={14}/></button>}
    </div>
    <input type="date" value={searchDate} onChange={e=>setSearchDate(e.target.value)} aria-label="Date" style={{width:searchDate?150:52,flexShrink:0,height:44,boxSizing:"border-box",padding:"0 8px",borderRadius:12,background:CARD,border:"1px solid "+(searchDate?V:LINE),color:searchDate?"#fff":"#8b93a7",fontSize:14,colorScheme:"dark"}}/>
   </div>
   {scope&&<div style={{display:"flex",alignItems:"center",gap:8,marginTop:10,padding:"8px 12px",borderRadius:12,background:"rgba(139,92,246,.12)",border:"1px solid rgba(139,92,246,.35)",fontSize:13,color:VL,fontWeight:700}}>
    <span style={{flex:1}}>Depuis Mes paris : {scopeLabel||"filtre"}</span>
    <button onClick={()=>setScope(null)} style={{border:"none",background:"transparent",color:VL,fontSize:13,fontWeight:800,cursor:"pointer"}}>Tout voir ✕</button>
   </div>}
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",margin:"12px 2px 0",fontSize:14}}>
    <span style={{color:"#8b93a7"}}>{activeF?visibleBets.length+" paris":""}</span>

    {false&&selected.size>0&&<button onClick={()=>setSelected(new Set())} style={{border:"none",background:"transparent",color:VL,fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Tout désélectionner</button>}
   </div>
  </div>
  {/* Liste */}
  <div style={{flex:"1 1 auto",overflowY:"auto",WebkitOverflowScrolling:"touch",overscrollBehavior:"contain",padding:"4px 16px 140px"}}>
   {visibleBets.length===0&&<div style={{padding:40,textAlign:"center",color:"#6b7280"}}>Aucun pari{activeF?" avec ces filtres":""}</div>}
   {allMonthKeys.map(mk=>(allByMonth[mk]||[]).filter(dk=>(sortedByDay[dk]||[]).length).map(dk=>{
    const dayBets=sortedByDay[dk];
    const daySel=dayBets.every(b=>selected.has(b.id));
    const dp=dayBets.reduce((t,b)=>t+(b.profit||0),0);
    return(
     <div key={dk} style={{marginBottom:16}}>
      <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",margin:"10px 2px 8px"}}>
       <span style={{fontSize:17,fontWeight:800,color:"#fff"}}>{fmtDay(dk)} <span style={{fontSize:13,fontWeight:700,color:dp>=0?"#22C55E":"#EF4444",marginLeft:6}}>{fmtM(dp)}</span></span>
       <button onClick={()=>toggleDay(dk)} style={{border:"none",background:"transparent",color:VL,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{daySel?"Désélectionner la journée":"Sélectionner la journée"}</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
       {dayBets.map(b=>{
        const on=selected.has(b.id);const pr=b.profit||0;
        const res=b.status==="pending"?{t:"En cours",c:"#60a5fa"}:b.status==="void"?{t:"Remb.",c:"#9ca3af"}:{t:fmtM(pr),c:pr>=0?"#22C55E":"#EF4444"};
        return(
         <div key={b.id} onClick={()=>toggle(b.id)} style={{display:"flex",alignItems:"center",gap:13,padding:"13px 14px",borderRadius:15,cursor:"pointer",userSelect:"none",WebkitUserSelect:"none",
          background:on?"linear-gradient(180deg,#221c3d,#1b1832)":"linear-gradient(180deg,#171d2c,#131827)",border:"1px solid "+(on?V:LINE),boxShadow:on?"0 0 0 1px "+V:"none",transition:"all .12s"}}>
          <span style={{width:24,height:24,borderRadius:12,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",border:on?"none":"2px solid #4B5260",background:on?V:"transparent",color:"#fff"}}>{on&&<Ic n="check" s={13} w={3.4}/>}</span>
          <GameLogo game={b.game} size={30}/>
          <div style={{flex:1,minWidth:0}}>
           <div style={{fontSize:15.5,fontWeight:800,color:"#fff",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{capName(b.player)}</div>
           <div style={{fontSize:13,color:"#aab2c3",marginTop:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{(b.overUnder&&!String(b.description||"").startsWith(b.overUnder)?b.overUnder+" ":"")+(b.description||"")}{b.mapTag?" · "+b.mapTag:""}{b.isLive?" · Live":""}</div>
           <div style={{fontSize:12,color:"#6b7280",marginTop:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>@{b.odds} · {b.stake}${b.bookmaker?" · "+b.bookmaker:""}{b.tournament?" · "+b.tournament:""}</div>
          </div>
          <span style={{fontSize:15,fontWeight:800,color:res.c,flexShrink:0}}>{res.t}</span>
         </div>);
       })}
      </div>
     </div>);
   }))}
  </div>
  {/* Barre du bas */}
  {selected.size>0&&(
   <div style={{position:"fixed",left:"50%",transform:"translateX(-50%)",bottom:"calc(18px + env(safe-area-inset-bottom))",width:"calc(100% - 32px)",maxWidth:520,zIndex:1005,display:"flex",alignItems:"center",gap:10,padding:"10px 10px 10px 16px",
    borderRadius:18,background:"rgba(24,28,44,.97)",border:"1px solid "+LINE,boxShadow:"0 16px 40px rgba(0,0,0,.55)",backdropFilter:"blur(12px)"}}>
    <span style={{flex:1,fontSize:15,fontWeight:700,color:"#fff"}}>{selected.size} pari{selected.size>1?"s":""} sélectionné{selected.size>1?"s":""}</span>
    <button onClick={()=>setSelected(new Set())} style={{height:42,padding:"0 12px",borderRadius:12,border:"1px solid "+LINE,background:"transparent",color:"#cbd5e1",fontSize:14,fontWeight:700,cursor:"pointer"}}>Annuler</button>
    <button onClick={()=>setEditOpen(true)} style={{height:42,padding:"0 18px",borderRadius:12,border:"none",background:V,color:"#fff",fontSize:15,fontWeight:800,cursor:"pointer"}}>Modifier</button>
   </div>
  )}
  {/* Feuille : filtres */}
  {filtOpen&&<SelSheet title="Filtres" onClose={()=>setFiltOpen(false)}
   footer={<div style={{display:"flex",gap:10,marginTop:10}}>
    {activeF>0&&<button onClick={clearF} style={{flex:1,height:52,borderRadius:16,border:"1px solid "+LINE,background:"transparent",color:"#cbd5e1",fontSize:15,fontWeight:700,cursor:"pointer"}}>Tout effacer</button>}
    <button onClick={()=>setFiltOpen(false)} style={{flex:2,height:52,borderRadius:16,border:"none",background:V,color:"#fff",fontSize:16,fontWeight:800,cursor:"pointer"}}>Voir {visibleBets.length} pari{visibleBets.length>1?"s":""}</button></div>}>
   <SelSec t="Résultat"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>{[["won","Gagné"],["lost","Perdu"],["pending","En cours"],["void","Remboursé"]].map(([k,l])=>chip(searchStatus===k,l,()=>setSearchStatus(searchStatus===k?"":k)))}</div></SelSec>
   <SelSec t="Type"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>
    {chip(searchLive,"Live",()=>setSearchLive(v=>!v),<span style={{width:8,height:8,borderRadius:4,background:"#fb7185"}}/>)}
    {chip(searchHasPP,"PP Edge",()=>setSearchHasPP(v=>!v),<img src={_B64_PP_LOGO_B64} alt="" style={{width:15,height:15,objectFit:"contain"}}/>)}
    {chip(searchHeadshot,"Headshot",()=>setSearchHeadshot(v=>!v),<img src={HEADSHOT_LOGO_B64} alt="" style={{width:15,height:15,objectFit:"contain",filter:"brightness(0) invert(1)"}}/>)}
   </div></SelSec>
   <SelSec t="Map"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>{["Map 1","Map 2","Map 3","Map 4","Map 5"].map(m=>chip(searchMap===m,m,()=>setSearchMap(searchMap===m?"":m)))}</div></SelSec>
   {bookmakers.length>0&&<SelSec t="Bookmaker"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>
    {bookmakers.filter(bk=>!(hiddenBKs instanceof Set?hiddenBKs.has(bk):false)).map(bk=>{const logo=BK_LOGOS[bk]||bkPhotos[bk]||null;return chip(searchBK===bk,logo?"":bk,()=>setSearchBK(searchBK===bk?"":bk),logo?<img src={logo} alt={bk} style={{width:24,height:24,borderRadius:6,objectFit:"cover"}}/>:null);})}
   </div></SelSec>}
   <SelSec t="Tournoi"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>
    {chip(searchTournament==="__NONE__","Sans tournoi",()=>setSearchTournament(searchTournament==="__NONE__"?"":"__NONE__"))}
    {[...new Set(bets.map(b=>b.tournament||b.league||((bpl(allPlayers,b.player,b.game)||{}).league)).filter(Boolean))].sort().map(t=>chip(searchTournament===t,t,()=>setSearchTournament(searchTournament===t?"":t)))}
   </div></SelSec>
   <SelSec t="Date"><input type="date" value={searchDate} onChange={e=>setSearchDate(e.target.value)} style={{width:"100%",boxSizing:"border-box",height:46,background:CARD,border:"1px solid "+LINE,borderRadius:12,padding:"0 14px",color:"#e5e7eb",fontSize:15,colorScheme:"dark"}}/></SelSec>
  </SelSheet>}
  {/* Feuille : modifier la sélection */}
  {editOpen&&<SelSheet title={"Modifier "+selected.size+" pari"+(selected.size>1?"s":"")} onClose={()=>setEditOpen(false)}
   footer={<button onClick={()=>{apply();setEditOpen(false);}} disabled={!canApply||saving} style={{width:"100%",marginTop:10,height:54,borderRadius:16,border:"none",background:canApply?V:"#262B35",color:canApply?"#fff":"#6b7280",fontSize:16,fontWeight:800,cursor:canApply?"pointer":"default"}}>
    {canApply?"Appliquer":"Choisis au moins une modification"}</button>}>
   <SelSec t="Résultat"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>{[["won","Gagné"],["lost","Perdu"],["void","Remboursé"],["pending","En cours"]].map(([k,l])=>chip(newStatus===k,l,()=>setNewStatus(newStatus===k?"":k)))}</div></SelSec>
   <SelSec t="Joueur · équipe · ligue"><div style={{display:"flex",flexDirection:"column",gap:8}}>
    {[["Nouveau nom du joueur",newPlayer,setNewPlayer],["Nouvelle équipe",newTeam,setNewTeam],["Nouvelle ligue",newLeague,setNewLeague]].map(([ph,v,set])=>(
     <input key={ph} value={v} onChange={e=>set(e.target.value)} placeholder={ph} style={{width:"100%",boxSizing:"border-box",height:46,background:CARD,border:"1px solid "+(v?V:LINE),borderRadius:12,color:"#fff",fontSize:15,padding:"0 12px",fontFamily:"Inter,sans-serif"}}/>))}
    
   </div></SelSec>
   <SelSec t="Date"><input type="date" value={newDate} onChange={e=>setNewDate(e.target.value)} style={{width:"100%",boxSizing:"border-box",height:46,background:CARD,border:"1px solid "+(newDate?V:LINE),borderRadius:12,padding:"0 14px",color:"#e5e7eb",fontSize:15,colorScheme:"dark"}}/></SelSec>
   {bookmakers.length>0&&<SelSec t="Bookmaker"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>
    {bookmakers.filter(bk=>!(hiddenBKs instanceof Set?hiddenBKs.has(bk):false)).map(bk=>{const logo=BK_LOGOS[bk]||bkPhotos[bk]||null;return chip(newBK===bk,logo?"":bk,()=>setNewBK(newBK===bk?"":bk),logo?<img src={logo} alt={bk} style={{width:24,height:24,borderRadius:6,objectFit:"cover"}}/>:null);})}
   </div></SelSec>}
   <SelSec t="Tournoi"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>
    {chip(newTournament==="__AUCUN__","Sans tournoi",()=>setNewTournament(newTournament==="__AUCUN__"?"":"__AUCUN__"))}
    {tourOptions.map(o=>chip(newTournament===o.t,o.t,()=>setNewTournament(newTournament===o.t?"":o.t),<GameLogo game={o.game} size={15}/>))}
   </div></SelSec>
   <SelSec t="Autres actions"><div style={{display:"flex",flexDirection:"column",gap:8}}>
    <button onClick={()=>{setEditOpen(false);setAddBkOpen(true);}} style={{height:46,borderRadius:12,border:"1px solid "+LINE,background:CARD,color:"#c4b5fd",fontSize:14,fontWeight:700,cursor:"pointer"}}>+ Ajouter un bookmaker aux paris</button>
    <button onClick={()=>{setEditOpen(false);removePP();}} style={{height:46,borderRadius:12,border:"1px solid "+LINE,background:CARD,color:"#fb7185",fontSize:14,fontWeight:700,cursor:"pointer"}}>Retirer le PP edge de la sélection</button>
    {bets.some(b=>b.isLive&&(b.ppEdge!=null||b.ppMapType))&&<button onClick={()=>{setEditOpen(false);removeAllLivePP();}} style={{height:46,borderRadius:12,border:"1px solid "+LINE,background:CARD,color:"#fb7185",fontSize:14,fontWeight:700,cursor:"pointer"}}>Retirer le PP edge de tous les paris live</button>}
   </div></SelSec>
  </SelSheet>}
  {addBkOpen&&(()=>{const sel=bets.filter(b=>selected.has(b.id));const inp={height:44,boxSizing:"border-box",background:CARD,border:"1px solid "+LINE,borderRadius:12,color:"#fff",fontSize:15,padding:"0 12px",fontFamily:"Inter,sans-serif",width:"100%"};
   const ok=abBk&&(abMode==="same"?parseFloat(abStake)>0:sel.some(b=>parseFloat((abEach[String(b.id)]||{}).stake)>0));
   return <SelSheet title={"Ajouter un bookmaker · "+sel.length+" pari"+(sel.length>1?"s":"")} onClose={()=>setAddBkOpen(false)}
    footer={<button onClick={applyAddBk} disabled={!ok} style={{width:"100%",marginTop:10,height:54,borderRadius:16,border:"none",background:ok?V:"#262B35",color:ok?"#fff":"#6b7280",fontSize:16,fontWeight:800,cursor:ok?"pointer":"default"}}>{ok?"Ajouter":"Choisis un bookmaker et une mise"}</button>}>
    <SelSec t="Bookmaker"><div style={{display:"flex",flexWrap:"wrap",gap:8}}>
     {bookmakers.filter(bk=>!(hiddenBKs instanceof Set?hiddenBKs.has(bk):false)).map(bk=>{const logo=BK_LOGOS[bk]||bkPhotos[bk]||null;return chip(abBk===bk,logo?"":bk,()=>setAbBk(abBk===bk?"":bk),logo?<img src={logo} alt={bk} style={{width:24,height:24,borderRadius:6,objectFit:"cover"}}/>:null);})}
    </div></SelSec>
    <SelSec t="Mise"><div style={{display:"flex",gap:8,marginBottom:10}}>{chip(abMode==="same","Même mise pour tous",()=>setAbMode("same"))}{chip(abMode==="each","Mise par pari",()=>setAbMode("each"))}</div>
     {abMode==="same"?<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
       <input type="number" inputMode="decimal" value={abStake} onChange={e=>setAbStake(e.target.value)} placeholder="Mise $" aria-label="Mise" style={inp}/>
       <input type="number" inputMode="decimal" step="0.01" value={abOdds} onChange={e=>setAbOdds(e.target.value)} placeholder="Cote (vide = même)" aria-label="Cote" style={inp}/></div>
      :<div style={{display:"flex",flexDirection:"column",gap:8}}>{sel.map(b=>{const e=abEach[String(b.id)]||{};const set=(k,v)=>setAbEach(x=>({...x,[String(b.id)]:{...(x[String(b.id)]||{}),[k]:v}}));
       return <div key={b.id} style={{display:"grid",gridTemplateColumns:"1fr 78px 78px",gap:6,alignItems:"center"}}>
        <span style={{minWidth:0}}><span style={{display:"block",fontSize:13.5,fontWeight:700,color:"#fff",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{capName(b.player)}</span><span style={{display:"block",fontSize:11.5,color:"#8b93a7",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{b.description} · @{b.odds}</span></span>
        <input type="number" inputMode="decimal" value={e.stake||""} onChange={ev=>set("stake",ev.target.value)} placeholder="Mise" aria-label={"Mise "+b.player} style={{...inp,height:40,fontSize:14,padding:"0 8px"}}/>
        <input type="number" inputMode="decimal" step="0.01" value={e.odds||""} onChange={ev=>set("odds",ev.target.value)} placeholder={String(b.odds)} aria-label={"Cote "+b.player} style={{...inp,height:40,fontSize:14,padding:"0 8px"}}/></div>;})}
       </div>}
    </SelSec>
   </SelSheet>;})()}
 </div>
 );
}
