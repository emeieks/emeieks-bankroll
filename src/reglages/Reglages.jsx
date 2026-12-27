// Bankroll, bookmakers, impôts, clubs liés, pseudos non reconnus
import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { EMPTY_ARR, EMPTY_SET } from "../donnees/reglages.js";
import { ADJ_DESC, CUR, GNORM, adjToBet, cutNorm, fmtM, isAdjBet, localYMD, setCur, taxQcBreakdown, teamKey } from "../logique/calculs.js";
import { cloudDb, supaDeleteManyBets } from "../donnees/supabase.js";
import { supaUploadPhotoFromUrl } from "../donnees/photos.js";
import { GameLogo, Ic, SV, SV_BODY, SuiviHead } from "../composants/base.jsx";
import { CLUB_ALIAS, TEAM_LINK, bpl, buildLogoIdx, findLogo, loadClubAlias, loadTeamLink, saveClubAlias, saveTeamLink,
  teamAbbr, teamLogoOf, tlKey, tourOfBet, useSharedSetting } from "../composants/logos.jsx";
import { ImageInput } from "../composants/saisie.jsx";
import { rankNames } from "../resultats/lecture.js";

export function BkAccountsBox({bk}){
 const [acc,setAcc]=useSharedSetting("bk_accounts",{});const L=(acc||{})[bk]||[];
 const put=list=>setAcc(a=>({...(a||{}),[bk]:list}));
 const add=()=>{const base=L.length?L:[{id:"c1",name:"Compte 1",on:true}];const nm=window.prompt("Nom du nouveau compte","Compte "+(base.length+1));if(!nm||!nm.trim())return;put([...base,{id:"c"+Date.now(),name:nm.trim(),on:true}]);};
 const row={display:"flex",alignItems:"center",gap:8,padding:"8px 10px",borderRadius:10,background:"#0b1120",border:"1px solid #1F2937",marginBottom:6};
 return <div style={{marginTop:4}}>
  <div style={{fontSize:11,fontWeight:800,color:"#9CA3AF",letterSpacing:".6px",margin:"12px 0 6px"}}>COMPTES</div>
  {!L.length&&<div style={{fontSize:12,color:"#6b7280",marginBottom:6}}>Un seul compte pour l'instant. Ajoute-en un autre pour choisir le compte quand tu paries.</div>}
  {L.map((a,i)=><div key={a.id} style={row}>
   <button onClick={()=>put(L.map(x=>x.id===a.id?{...x,on:x.on===false}:x))} aria-label={(a.on!==false?"Désactiver ":"Activer ")+a.name} style={{width:42,height:24,borderRadius:12,border:"none",cursor:"pointer",position:"relative",background:a.on!==false?"#22C55E":"#374151",flexShrink:0}}><span style={{position:"absolute",top:3,left:a.on!==false?21:3,width:18,height:18,borderRadius:"50%",background:"#fff",transition:"left .15s"}}/></button>
   <b style={{flex:1,minWidth:0,fontSize:13.5,color:a.on!==false?"#fff":"#6b7280",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.name}</b>
   <button onClick={()=>{const nm=window.prompt("Nouveau nom",a.name);if(nm&&nm.trim())put(L.map(x=>x.id===a.id?{...x,name:nm.trim()}:x));}} style={{height:28,padding:"0 9px",borderRadius:8,border:"1px solid #1F2937",background:"transparent",color:"#cbd5e1",fontSize:12,cursor:"pointer"}}>Renommer</button>
   <button onClick={()=>{if(window.confirm("Supprimer "+a.name+" ?"))put(L.filter(x=>x.id!==a.id));}} aria-label={"Supprimer "+a.name} style={{width:28,height:28,borderRadius:8,border:"1px solid rgba(239,68,68,.25)",background:"transparent",color:"#f87171",cursor:"pointer"}}>✕</button>
  </div>)}
  <button onClick={add} style={{width:"100%",height:38,borderRadius:10,border:"1px dashed #374151",background:"transparent",color:"#a78bfa",fontWeight:800,fontSize:13,cursor:"pointer"}}>+ Ajouter un compte</button>
 </div>;}


export const BookmarkersSection=memo(function BookmarkersSection({bookmakers,setBookmakers,bkPhotos,setBkPhotos,showToast,hiddenBKs=EMPTY_SET,toggleHideBK,bets=EMPTY_ARR}){
 const bkProfit=useMemo(()=>{const m={};bets.forEach(b=>{if(!b.bookmaker||b.status==="pending")return;const x=m[b.bookmaker]||(m[b.bookmaker]={p:0,n:0});x.p+=b.profit||0;x.n++;});return m;},[bets]);
 const bkSorted=useMemo(()=>[...bookmakers].sort((a,b)=>(hiddenBKs.has(a)?1:0)-(hiddenBKs.has(b)?1:0)||((bkProfit[b]||{}).p||0)-((bkProfit[a]||{}).p||0)),[bookmakers,hiddenBKs,bkProfit]);
 const [open,setOpen]=useState(false);
 const [editingBK,setEditingBK]=useState(null); // null=none, "new"=new, bkName=editing
 const [bkNameInput,setBkNameInput]=useState("");
 const [bkUrlInput,setBkUrlInput]=useState("");
 const [saving,setSaving]=useState(false);

 const saveBK=async()=>{
  if(!bkNameInput.trim())return showToast("Nom requis","#EF4444");
  setSaving(true);
  let url=bkUrlInput.trim();
  if(url&&url.startsWith('http')&&!url.includes('/storage/v1/object/public/')){
   try{url=await supaUploadPhotoFromUrl(url,'bookmakers');}catch(e){}
  }
  const updated={...bkPhotos,[bkNameInput.trim()]:url};
  setBkPhotos(updated);
  
  
  if(!bookmakers.includes(bkNameInput.trim())){
   setBookmakers(prev=>[...prev,bkNameInput.trim()].sort());
  }
  showToast("✓ "+bkNameInput.trim(),"#22C55E");
  setEditingBK(null);setBkNameInput("");setBkUrlInput("");setSaving(false);
 };

 const deleteBK=(bk)=>{
  if(!window.confirm("Supprimer "+bk+" ?"))return;
  setBookmakers(prev=>prev.filter(b=>b!==bk));
  const updated={...bkPhotos};delete updated[bk];
  setBkPhotos(updated);
  
  
  showToast(bk+" supprimé","#EF4444");
 };

 const startEdit=(bk)=>{
  setEditingBK(bk);
  setBkNameInput(bk);
  setBkUrlInput(bkPhotos[bk]||"");
 };

 const isStoraged=(url)=>url&&url.includes('/storage/v1/object/public/');

 const [sel,setSel]=useState(null);
 const [crypto,setCryptoRaw]=useState(()=>{try{return JSON.parse(localStorage.getItem("v7_bk_crypto")||"{}");}catch(e){return {};}});
 const setCrypto=(bk,v)=>setCryptoRaw(prev=>{const n={...prev,[bk]:{...(prev[bk]||{}),...v}};try{localStorage.setItem("v7_bk_crypto",JSON.stringify(n));}catch(e){}
  cloudDb("settings?on_conflict=key",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{key:"bk_crypto",value:n}]}).catch(()=>{});return n;});
 useEffect(()=>{cloudDb("settings?select=value&key=eq.bk_crypto").then(r=>{const v=r&&r[0]&&r[0].value;if(v&&typeof v==="object"){setCryptoRaw(prev=>{const m={...v,...prev};try{localStorage.setItem("v7_bk_crypto",JSON.stringify(m));}catch(e){}return m;});}}).catch(()=>{});},[]);
 const statsOf=bk=>{const L=bets.filter(b=>b.bookmaker===bk&&(b.status==="won"||b.status==="lost"));const w=L.filter(b=>b.status==="won").length,st=L.reduce((t,b)=>t+(b.stake||0),0),pr=L.reduce((t,b)=>t+(b.profit||0),0),od=L.reduce((t,b)=>t+(b.odds||0),0);
  const pend=bets.filter(b=>b.bookmaker===bk&&b.status==="pending");const last=L.map(b=>String(b.datetime||"")).sort().pop();
  const m30=L.filter(b=>new Date(b.datetime)>new Date(Date.now()-30*864e5));
  return {n:L.length,w,l:L.length-w,st,pr,roi:st?pr/st*100:0,wr:L.length?w/L.length*100:0,od:L.length?od/L.length:0,pend:pend.length,pendSt:pend.reduce((t,b)=>t+(b.stake||0),0),last,p30:m30.reduce((t,b)=>t+(b.profit||0),0),n30:m30.length};};
 const Logo=({bk,size=40})=>{const logo=bkPhotos[bk]||null;return <div style={{width:size,height:size,borderRadius:size*.27,background:"#0b1120",border:"1px solid rgba(255,255,255,.08)",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>{logo?<img src={logo.replace('__FAILED__','')} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}} onError={e=>e.target.style.opacity=".2"}/>:<span style={{fontSize:size*.32,fontWeight:800,color:"#6b7280"}}>{bk.slice(0,2).toUpperCase()}</span>}</div>;};
 const inp={width:"100%",height:42,background:"#0b1120",border:"1px solid #1F2937",borderRadius:10,padding:"0 12px",color:"#E5E7EB",fontSize:14,fontFamily:"Inter,sans-serif",boxSizing:"border-box",outline:"none"};
 const Lbl=({t})=><div style={{fontSize:11,fontWeight:800,color:"#8b93a7",letterSpacing:".6px",margin:"14px 0 6px"}}>{t}</div>;
 const [addr,setAddr]=useState("");const [net,setNet]=useState("SOL");
 const renderDetail=bk=>{const S=statsOf(bk);const c=crypto[bk]||{};const pc=v=>v>=0?"#22C55E":"#EF4444";
  return <div style={{padding:"4px 12px 14px",background:"rgba(96,165,250,.04)",borderTop:"1px solid rgba(96,165,250,.18)"}}>
   <Lbl t="STATS"/>
   <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:6}}>
    {[["PARIS",S.n,S.w+"-"+S.l],["PROFIT",fmtM(S.pr),"ROI "+(S.roi>=0?"+":"")+S.roi.toFixed(1)+"%",pc(S.pr)],["RÉUSSITE",Math.round(S.wr)+"%","cote @"+S.od.toFixed(2)],["MISÉ",Math.round(S.st).toLocaleString("fr-CA")+" "+CUR,null],["30 JOURS",fmtM(S.p30),S.n30+" paris",pc(S.p30)],["EN COURS",S.pend,S.pend?Math.round(S.pendSt)+" $ misés":null]].map(([l,v,sub,col])=><div key={l} style={{background:"#0b1120",border:"1px solid rgba(255,255,255,.06)",borderRadius:11,padding:"8px 6px",textAlign:"center",minHeight:58}}><div style={{fontSize:9.5,fontWeight:800,color:"#8b93a7"}}>{l}</div><div style={{fontSize:15,fontWeight:900,color:col||"#eef1f7"}}>{v}</div><div style={{fontSize:10.5,color:"#6b7280",minHeight:12}}>{sub||" "}</div></div>)}
   </div>
   {S.last&&<div style={{fontSize:11.5,color:"#6b7280",marginTop:6}}>Dernier pari : {new Date(S.last).toLocaleDateString("fr-CA",{day:"numeric",month:"short",year:"numeric"})}</div>}
   <button onClick={()=>{try{window.dispatchEvent(new CustomEvent("emeieks-explore",{detail:{filterType:"bk",filterValue:bk}}));}catch(e){}}} style={{width:"100%",marginTop:10,height:40,borderRadius:10,border:"1px solid rgba(96,165,250,.35)",background:"rgba(96,165,250,.1)",color:"#93c5fd",fontWeight:800,fontSize:13,cursor:"pointer"}}>Voir toutes les stats →</button>
   <Lbl t="PHOTO"/>
   <div style={{display:"flex",alignItems:"center",gap:10}}><Logo bk={bk} size={48}/><div style={{flex:1,minWidth:0}}><ImageInput value={bkUrlInput} onChange={setBkUrlInput} folder="bookmakers" size={32} placeholder="Photo ou URL du logo" showToast={showToast}/></div></div>
   {bkUrlInput!==(bkPhotos[bk]||"")&&<button onClick={saveBK} disabled={saving} style={{width:"100%",marginTop:8,height:40,borderRadius:10,border:"none",background:"#22C55E",color:"#04130a",fontWeight:900,fontSize:13.5,cursor:"pointer"}}>{saving?"Enregistrement…":"Enregistrer la photo"}</button>}
   <Lbl t="ADRESSE DE DÉPÔT CRYPTO"/>
   <div style={{display:"flex",gap:6}}>
    <select value={net} onChange={e=>setNet(e.target.value)} aria-label="Réseau" style={{...inp,width:96,colorScheme:"dark",padding:"0 8px"}}>{["SOL","USDT-TRC20","USDT-SOL","USDC-SOL","BTC","ETH","LTC"].map(x=><option key={x} value={x}>{x}</option>)}</select>
    <input value={addr} onChange={e=>setAddr(e.target.value.trim())} placeholder="Colle l'adresse de dépôt" aria-label="Adresse crypto" style={{...inp,flex:1,fontFamily:"ui-monospace,monospace",fontSize:12.5}}/>
   </div>
   {(addr!==(c.addr||"")||net!==(c.net||"SOL"))&&<button onClick={()=>{setCrypto(bk,{addr,net});showToast("Adresse enregistrée","#22C55E");}} style={{width:"100%",marginTop:8,height:40,borderRadius:10,border:"none",background:"#60A5FA",color:"#061226",fontWeight:900,fontSize:13.5,cursor:"pointer"}}>Enregistrer l'adresse</button>}
   <div style={{fontSize:11.5,color:"#6b7280",marginTop:6}}>{c.addr?"Adresse gardée · le suivi automatique des dépôts arrive bientôt.":"Pour suivre plus tard tes dépôts automatiquement sur la blockchain."}</div>
   <BkAccountsBox bk={bk}/>
   <Lbl t="OPTIONS"/>
   <div style={{display:"flex",gap:6}}>
    <button onClick={()=>toggleHideBK&&toggleHideBK(bk)} style={{flex:1,height:40,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:hiddenBKs.has(bk)?"#22C55E":"#cbd5e1",fontWeight:700,fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}><Ic n={hiddenBKs.has(bk)?"eye":"eyeOff"} s={14}/>{hiddenBKs.has(bk)?"Afficher":"Masquer"}</button>
    <button onClick={()=>{const nm=window.prompt("Nouveau nom",bk);if(nm&&nm.trim()&&nm.trim()!==bk){const n2=nm.trim();setBookmakers(prev=>[...prev.filter(x=>x!==bk),n2].sort());setBkPhotos({...bkPhotos,[n2]:bkPhotos[bk]||""});setSel(n2);showToast("Renommé : "+n2+" (les anciens paris gardent "+bk+")","#22C55E");}}} style={{flex:1,height:40,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:"#cbd5e1",fontWeight:700,fontSize:13,cursor:"pointer"}}>Renommer</button>
    <button onClick={()=>{deleteBK(bk);setSel(null);}} style={{flex:1,height:40,borderRadius:10,border:"1px solid rgba(239,68,68,.25)",background:"transparent",color:"#f87171",fontWeight:700,fontSize:13,cursor:"pointer"}}>Supprimer</button>
   </div>
  </div>;};
 return(
  <div style={{marginBottom:8}}>
   <SuiviHead n="wallet" color="#60a5fa" title="Bookmakers" sub={(()=>{const h=bookmakers.filter(b=>hiddenBKs.has(b)).length;return bookmakers.length+" bookmaker"+(bookmakers.length>1?"s":"")+(h?" · "+h+" masqué"+(h>1?"s":""):"");})()} open={open} onClick={()=>setOpen(o=>!o)}/>
   {open&&(
    <div style={{...SV_BODY,padding:0,overflow:"hidden"}}>
     {editingBK==="new"?(
      <div style={{padding:12,background:"rgba(34,197,94,.05)",borderBottom:"1px solid rgba(34,197,94,.2)"}}>
       <div style={{fontSize:13,color:"#22C55E",fontWeight:800,marginBottom:8}}>Nouveau bookmaker</div>
       <input value={bkNameInput} onChange={e=>setBkNameInput(e.target.value)} placeholder="Nom *" aria-label="Nom du bookmaker" style={{...inp,marginBottom:8}}/>
       <ImageInput value={bkUrlInput} onChange={setBkUrlInput} folder="bookmakers" size={32} placeholder="Logo (optionnel)" showToast={showToast}/>
       <div style={{display:"flex",gap:6,marginTop:10}}>
        <button onClick={saveBK} disabled={saving||!bkNameInput.trim()} style={{flex:1,height:42,borderRadius:10,border:"none",background:bkNameInput.trim()?"#22C55E":"rgba(255,255,255,.06)",color:bkNameInput.trim()?"#04130a":"#6b7280",fontWeight:900,fontSize:14,cursor:"pointer"}}>{saving?"…":"Ajouter"}</button>
        <button onClick={()=>{setEditingBK(null);setBkNameInput("");setBkUrlInput("");}} style={{height:42,padding:"0 14px",borderRadius:10,border:"1px solid #1F2937",background:"transparent",color:"#9ca3af",fontSize:13,fontWeight:700,cursor:"pointer"}}>Annuler</button>
       </div>
      </div>
     ):(
      <button onClick={()=>{setSel(null);setEditingBK("new");setBkNameInput("");setBkUrlInput("");}} style={{width:"100%",height:46,display:"flex",alignItems:"center",justifyContent:"center",gap:8,background:"rgba(34,197,94,.06)",border:"none",borderBottom:"1px solid #1F2937",color:"#22C55E",fontSize:14,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}><Ic n="plus" s={14} w={2.6}/>Ajouter un bookmaker</button>
     )}
     {bkSorted.map((bk,i)=>{const on=sel===bk;const P=bkProfit[bk];const hid=hiddenBKs.has(bk);
      return <div key={bk} style={{borderTop:i?"1px solid #1F2937":"none"}}>
       <button onClick={()=>{if(on){setSel(null);setEditingBK(null);}else{setSel(bk);setEditingBK(bk);setBkNameInput(bk);setBkUrlInput(bkPhotos[bk]||"");setAddr((crypto[bk]||{}).addr||"");setNet((crypto[bk]||{}).net||"SOL");}}} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"11px 12px",background:on?"rgba(96,165,250,.08)":"transparent",border:"none",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif",opacity:hid&&!on?.55:1}}>
        <Logo bk={bk}/>
        <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:15,fontWeight:800,color:"#eef1f7"}}>{bk}{hid&&<span style={{fontSize:10,fontWeight:800,color:"#9ca3af",marginLeft:6}}>MASQUÉ</span>}{crypto[bk]&&crypto[bk].addr&&<span title="Adresse crypto enregistrée" style={{fontSize:10,fontWeight:800,color:"#a78bfa",marginLeft:6}}>◎ {crypto[bk].net}</span>}</span>
         <span style={{fontSize:12,color:"#9ca3af"}}>{P?P.n+" paris":"Aucun pari"}</span></span>
        {P&&<b style={{fontSize:15,color:P.p>=0?"#22C55E":"#EF4444"}}>{fmtM(P.p)}</b>}
        <span style={{color:"#4b5563",fontSize:18,transform:on?"rotate(90deg)":"none",transition:"transform .2s"}}>›</span>
       </button>
       {on&&renderDetail(bk)}
      </div>;})}
    </div>
   )}
  </div>
 );
});

export function CleanupPanel({bets,setBets,allPlayers,tourneyCal=[],showToast,onShowBets,onPlayersReload}){
 const [open,setOpen]=useState(false);
 const [rows,setRows]=useState(null);
 const [busy,setBusy]=useState("");
 const load=async()=>{try{setRows(await cloudDb("players?select=id,name,game,team,role,league,photo_url,avatar_url,team_logo_url&limit=50000"));}catch(e){setRows([]);showToast&&showToast("Lecture des joueurs impossible","#EF4444");}};
 useEffect(()=>{if(open&&rows==null)load();},[open]);
 const dupGroups=useMemo(()=>{if(!rows)return [];const m={};rows.forEach(r=>{const k=(r.name||"").toLowerCase().trim()+"__"+(r.game||"");(m[k]=m[k]||[]).push(r);});return Object.values(m).filter(a=>a.length>1);},[rows]);
 const noClub=useMemo(()=>bets.filter(b=>(!b.team||b.team==="?")&&bpl(allPlayers,b.player,b.game)?.team),[bets,allPlayers]);
 const noTour=useMemo(()=>bets.filter(b=>tourOfBet(b,allPlayers)==="Hors tournoi"),[bets,allPlayers]);
 const calFor=b=>{const d=String(b.datetime||"").slice(0,10);if(!d)return null;const hits=(tourneyCal||[]).filter(t=>t&&t.game===b.game&&t.start&&t.end&&d>=String(t.start).slice(0,10)&&d<=String(t.end).slice(0,10));return hits.length===1?hits[0].name:null;};
 const autoTour=noTour.filter(b=>calFor(b));
 const caseMismatch=useMemo(()=>bets.filter(b=>{const p=bpl(allPlayers,b.player,b.game);return p&&p.name&&b.player!==p.name;}),[bets,allPlayers]);
 const merge=async grp=>{
  setBusy("dup");
  try{
   const score=r=>["team","role","league","photo_url","avatar_url","team_logo_url"].filter(k=>r[k]).length;
   const sorted=[...grp].sort((a,b)=>score(b)-score(a));const keep=sorted[0];
   for(const r of sorted.slice(1)){
    if(r.name!==keep.name)await cloudDb("bets?player=eq."+encodeURIComponent(r.name)+"&game=eq."+encodeURIComponent(r.game),{method:"PATCH",body:{player:keep.name}});
    await cloudDb("players?id=eq."+encodeURIComponent(r.id),{method:"DELETE"});
   }
   const drop=new Set(sorted.slice(1).map(r=>r.name));
   setBets(prev=>prev.map(b=>b.game===keep.game&&drop.has(b.player)?{...b,player:keep.name}:b));
   setRows(prev=>prev.filter(r=>!sorted.slice(1).some(x=>x.id===r.id)));
   showToast&&showToast(keep.name+" fusionné","#22C55E");onPlayersReload&&onPlayersReload();
  }catch(e){showToast&&showToast("Erreur : "+((e&&e.message)||e).slice(0,70),"#EF4444");}
  setBusy("");
 };
 const Row=({title,sub,n,color,action,onAction,extra})=>(
  <div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderTop:"1px solid "+SV.line}}>
   <span style={{minWidth:34,height:26,padding:"0 8px",borderRadius:8,background:n?color+"22":"rgba(255,255,255,.04)",color:n?color:"#4b5563",fontSize:13,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center"}}>{n}</span>
   <div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:700,color:SV.text}}>{title}</div><div style={{fontSize:12,color:SV.sub,marginTop:2}}>{sub}</div></div>
   {extra}
   {n>0&&action&&<button onClick={onAction} disabled={!!busy} style={{padding:"7px 12px",borderRadius:10,border:"none",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",color:"#fff",fontSize:12,fontWeight:800,cursor:"pointer",opacity:busy?.6:1,whiteSpace:"nowrap"}}>{action}</button>}
  </div>);
 const total=dupGroups.length+noClub.length+caseMismatch.length+autoTour.length;
 return(
  <div style={{marginBottom:8}}>
   <SuiviHead n="warn" color="#F59E0B" title="Nettoyage" sub={open?(rows==null?"Analyse…":total?total+" correction(s) possible(s)":"Tout est propre"):null} open={open} onClick={()=>setOpen(v=>!v)}/>
   {open&&<div style={{...SV_BODY,padding:0}}>
    <Row n={dupGroups.length} color="#EF4444" title="Joueurs en double" sub="Même pseudo et même jeu dans Supabase (ex : ZywOo / zywoo)"/>
    {dupGroups.map(g=>(<div key={g[0].id} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 14px 8px 60px",borderTop:"1px solid "+SV.line}}>
     <span style={{flex:1,fontSize:12.5,color:"#cbd5e1"}}>{g.map(r=>r.name).join(" · ")} <span style={{color:"#6b7280"}}>({g[0].game})</span></span>
     <button onClick={()=>merge(g)} disabled={!!busy} style={{padding:"5px 10px",borderRadius:8,border:"1px solid rgba(239,68,68,.35)",background:"rgba(239,68,68,.1)",color:"#EF4444",fontSize:11.5,fontWeight:800,cursor:"pointer"}}>Fusionner</button>
    </div>))}
    <Row n={caseMismatch.length} color="#A78BFA" title="Paris avec un pseudo mal écrit" sub="Le nom du pari diffère de la fiche joueur (majuscules)" action="Corriger"
     onAction={()=>{setBets(prev=>prev.map(b=>{const p=bpl(allPlayers,b.player,b.game);return p&&p.name&&b.player!==p.name?{...b,player:p.name}:b;}));showToast&&showToast(caseMismatch.length+" pari(s) corrigé(s)","#22C55E");}}/>
    <Row n={noClub.length} color="#60A5FA" title="Paris sans club" sub="On leur met le club actuel du joueur" action="Ajouter le club"
     onAction={()=>{setBets(prev=>prev.map(b=>{if(b.team&&b.team!=="?")return b;const p=bpl(allPlayers,b.player,b.game);return p&&p.team?{...b,team:p.team}:b;}));showToast&&showToast(noClub.length+" pari(s) mis à jour","#22C55E");}}/>
    <Row n={noTour.length} color="#FBBF24" title="Paris sans tournoi" sub={autoTour.length?autoTour.length+" trouvable(s) grâce au calendrier des tournois":"À corriger à la main depuis la liste"}
     action={autoTour.length?"Assigner "+autoTour.length:null}
     onAction={()=>{const ids=new Map(autoTour.map(b=>[String(b.id),calFor(b)]));setBets(prev=>prev.map(b=>ids.has(String(b.id))?{...b,tournament:ids.get(String(b.id))}:b));showToast&&showToast(ids.size+" pari(s) assigné(s)","#22C55E");}}
     extra={noTour.length>0&&<button onClick={()=>onShowBets&&onShowBets("Paris sans tournoi",noTour)} style={{padding:"7px 11px",borderRadius:10,border:"1px solid "+SV.line,background:"transparent",color:"#cbd5e1",fontSize:12,fontWeight:700,cursor:"pointer"}}>Voir</button>}/>
   </div>}
  </div>);
}
// ── Réglages : clubs liés entre jeux (un seul logo) ──
export const _GAMES4=["CS2","Dota2","LoL","Valorant"];
export const _box={background:"#111827",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,padding:14,marginBottom:12};
export const _inp={width:"100%",height:42,borderRadius:11,border:"1px solid #1F2937",background:"#0b1120",color:"#fff",padding:"0 12px",fontSize:16,fontFamily:"Inter,sans-serif",boxSizing:"border-box"};
export function ClubFind({clubs,value,onPick,exclude,label}){const [q,setQ]=useState("");
 const L=useMemo(()=>{const n=cutNorm(q);return clubs.filter(c=>!exclude||c.game!==exclude).filter(c=>!n||cutNorm(c.name).includes(n)).slice(0,30);},[clubs,q,exclude]);
 if(value)return <button onClick={()=>onPick(null)} style={{..._inp,display:"flex",alignItems:"center",gap:8,cursor:"pointer",textAlign:"left"}}>{teamLogoOf(value.name,value.game)&&<img src={teamLogoOf(value.name,value.game)} alt="" style={{width:20,height:20,objectFit:"contain"}}/>}<b style={{flex:1}}>{value.name}</b><span style={{fontSize:11,color:"#9ca3af"}}>{value.game} ✕</span></button>;
 return <div><input value={q} onChange={e=>setQ(e.target.value)} placeholder={label} aria-label={label} style={_inp}/>
  {q&&<div style={{maxHeight:220,overflowY:"auto",marginTop:6,borderRadius:11,border:"1px solid #1F2937"}}>{L.length?L.map(c=><button key={c.game+c.name} onClick={()=>{onPick(c);setQ("");}} style={{width:"100%",display:"flex",alignItems:"center",gap:8,padding:"9px 12px",background:"transparent",border:"none",borderBottom:"1px solid #1F2937",color:"#e5e7eb",cursor:"pointer",fontSize:14,textAlign:"left"}}>{teamLogoOf(c.name,c.game)?<img src={teamLogoOf(c.name,c.game)} alt="" style={{width:18,height:18,objectFit:"contain"}}/>:<span style={{width:18}}/>}<span style={{flex:1}}>{c.name}</span><span style={{fontSize:11,color:"#9ca3af"}}>{c.game}</span></button>):<div style={{padding:10,fontSize:13,color:"#9ca3af"}}>Aucun club</div>}</div>}</div>;}
export function useSiteClubs(){const [c,setC]=useState([]);useEffect(()=>{cloudDb("teams?select=name,game,logo_url&limit=5000").then(r=>setC((r||[]).filter(x=>x&&x.name).map(x=>({name:x.name,game:GNORM(x.game),logo:x.logo_url})))).catch(()=>{});},[]);return [c,setC];}
export function ClubLinks({showToast}){const [clubs,setClubs]=useSiteClubs();const [A,setA]=useState(null);const [B,setB]=useState(null);const [,force]=useState(0);
 useEffect(()=>{loadClubAlias().then(()=>force(x=>x+1));},[]);
 const links=Object.entries(CLUB_ALIAS||{});
 const link=async()=>{if(!A||!B)return;const k=B.game+":"+teamKey(B.name);await saveClubAlias({...CLUB_ALIAS,[k]:{t:A.name,g:A.game,n:B.name}});
  // le logo du 2e club ne sert plus : on libère la place
  try{await cloudDb("teams?name=eq."+encodeURIComponent(B.name)+"&game=eq."+encodeURIComponent(B.game),{method:"PATCH",body:{logo_url:null},prefer:"return=minimal"});}catch(e){}
  setClubs(p=>p.map(c=>c.name===B.name&&c.game===B.game?{...c,logo:null}:c));setA(null);setB(null);force(x=>x+1);showToast&&showToast("✓ "+B.name+" utilise le logo de "+A.name);};
 const unlink=async k=>{const n={...CLUB_ALIAS};delete n[k];await saveClubAlias(n);force(x=>x+1);};
 return <div style={_box}>
  <ClubFind clubs={clubs} value={A} onPick={setA} label="Club qui garde son logo"/>
  <div style={{height:8}}/>
  <ClubFind clubs={clubs} value={B} onPick={setB} exclude={A&&A.game} label="Même club, autre jeu"/>
  <button disabled={!A||!B} onClick={link} style={{width:"100%",height:46,marginTop:10,borderRadius:12,border:"none",background:A&&B?"linear-gradient(135deg,#7c3aed,#6366f1)":"#1f2937",color:"#fff",fontWeight:800,fontSize:14.5,cursor:A&&B?"pointer":"default"}}>Lier les clubs</button>
  {links.length>0&&<div style={{marginTop:12}}>{links.map(([k,v])=><div key={k} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderTop:"1px solid #1F2937",fontSize:13.5,color:"#e5e7eb"}}>
   {teamLogoOf(v.t,v.g)&&<img src={teamLogoOf(v.t,v.g)} alt="" style={{width:18,height:18,objectFit:"contain"}}/>}<span style={{flex:1}}><b>{v.t}</b> <span style={{color:"#9ca3af"}}>{v.g}</span> ↔ <b>{v.n||k.split(":")[1]}</b> <span style={{color:"#9ca3af"}}>{k.split(":")[0]}</span></span>
   <button onClick={()=>unlink(k)} aria-label="Délier" style={{height:30,padding:"0 10px",borderRadius:8,border:"1px solid #374151",background:"transparent",color:"#fca5a5",fontSize:12,cursor:"pointer"}}>Délier</button></div>)}</div>}
 </div>;}
// ── Réglages : ce que le bot (PrizePicks / Betby) ne reconnaît pas ──
export function BotUnmatched({allPlayers,teamLogos,showToast}){const [tab,setTab]=useState("j");const [clubs]=useSiteClubs();const [raw,setRaw]=useState(null);const [sel,setSel]=useState(null);const [tgt,setTgt]=useState(null);const [,force]=useState(0);
 useEffect(()=>{if(tab!=="c"||raw)return;(async()=>{await loadTeamLink();await loadClubAlias();let a=[],b=[];
  const since=new Date(Date.now()-72*3600e3).toISOString().slice(0,19)+"Z";try{a=[...(await cloudDb("betby_props?select=game,match&limit=5000")||[]),...(await cloudDb("cut_history?source=eq.betby&at=gte."+since+"&select=game,team,match&limit=8000")||[])];}catch(e){}try{b=await cloudDb("cut_history?select=game,team,match&source=eq.pp&at=gte."+since+"&order=at.desc&limit=8000")||[];}catch(e){}
  // Non reconnu = nom différent entre Betby et PrizePicks pour le MÊME match (l'adversaire est reconnu, lui pas)
  const near=(k,S)=>!!k&&[...S].some(o=>o===k||(k.length>=3&&o.length>=3&&(o.includes(k)||k.includes(o))));
  const BB={},PPk={},PPn={},BBn={},out=new Map();
  a.forEach(r=>{const g=GNORM(r.game);let T=String(r.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i).map(t=>t.trim()).filter(Boolean);if(r.team&&T.length===1)T=[String(r.team).trim(),T[0]];(BB[g]=BB[g]||new Set());(BBn[g]=BBn[g]||new Set());T.forEach(t=>{BB[g].add(teamKey(t));BBn[g].add(t);});(r._T=T);});
  b.forEach(r=>{const g=GNORM(r.game);(PPk[g]=PPk[g]||new Set()).add(teamKey(r.team));(PPn[g]=PPn[g]||new Set()).add(String(r.team||"").trim());});
  const add=(g,t,src,opts)=>{const k=g+":"+teamKey(t);if(!t||out.has(k)||(TEAM_LINK&&TEAM_LINK[tlKey(g,t)]))return;out.set(k,{game:g,name:t,src:new Set([src]),opts});};
  b.forEach(r=>{const g=GNORM(r.game);const t=String(r.team||"").trim(),o=teamKey(r.match);if(!t||!BB[g])return;if(near(o,BB[g])&&!near(teamKey(t),BB[g]))add(g,t,"PrizePicks",[...(BBn[g]||[])]);});
  a.forEach(r=>{const g=GNORM(r.game);if(!PPk[g]||(r._T||[]).length!==2)return;const [A,B]=r._T;const ia=near(teamKey(A),PPk[g]),ib=near(teamKey(B),PPk[g]);
   if(ia&&!ib)add(g,B,"Betby",[...(PPn[g]||[])]);if(ib&&!ia)add(g,A,"Betby",[...(PPn[g]||[])]);});
  setRaw([...out.values()]);})();},[tab,raw]);
 const known=c=>!!(TEAM_LINK&&TEAM_LINK[tlKey(c.game,c.name)]);
 const list=(raw||[]).filter(c=>!known(c)).sort((x,y)=>x.game.localeCompare(y.game)||x.name.localeCompare(y.name));
 const link=async()=>{await saveTeamLink(sel.game,sel.name,tgt.name);showToast&&showToast("✓ "+sel.name+" → "+tgt.name+"");setSel(null);setTgt(null);force(x=>x+1);};
 const T=(k,l)=><button onClick={()=>setTab(k)} style={{flex:1,height:38,borderRadius:10,border:"none",background:tab===k?"#7c3aed":"transparent",color:tab===k?"#fff":"#9ca3af",fontWeight:800,fontSize:13.5,cursor:"pointer"}}>{l}</button>;
 return <div style={_box}>
  <div style={{display:"flex",gap:4,background:"#0b1120",borderRadius:12,padding:4,marginBottom:12}}>{T("j","Joueurs")}{T("c","Clubs"+(raw?" · "+list.length:""))}</div>
  {tab==="j"&&<AliasManager allPlayers={allPlayers} teamLogos={teamLogos}/>}
  {tab==="c"&&(!raw?<div style={{fontSize:13,color:"#9ca3af"}}>Chargement…</div>:!list.length?<div style={{fontSize:13,color:"#22C55E"}}>✓ Tous les clubs du bot sont reconnus</div>:
   list.map(c=>{const k=c.game+":"+c.name;const on=sel&&sel.game===c.game&&sel.name===c.name;return <div key={k} style={{borderTop:"1px solid #1F2937"}}>
    <button onClick={()=>{setSel(on?null:c);setTgt(null);}} style={{width:"100%",display:"flex",alignItems:"center",gap:8,padding:"10px 2px",background:"transparent",border:"none",color:"#e5e7eb",cursor:"pointer",fontSize:14,textAlign:"left"}}>
     <span style={{width:16,height:16,borderRadius:"50%",background:"#E0533F",color:"#fff",font:"900 11px Inter,sans-serif",display:"inline-flex",alignItems:"center",justifyContent:"center"}}>!</span>
     <b style={{flex:1}}>{c.name}</b><span style={{fontSize:11,color:"#9ca3af"}}>{c.game} · {[...c.src].join(" + ")}</span></button>
    {on&&<div style={{padding:"0 0 12px"}}><ClubFind clubs={[...new Map([...clubs.filter(x=>x.game===c.game),...(c.opts||[]).map(n=>({name:n,game:c.game}))].map(x=>[teamKey(x.name),x])).values()]} value={tgt} onPick={setTgt} label={"Même club chez "+([...c.src][0]==="Betby"?"PrizePicks":"Betby")+" ("+c.game+")"}/>
     <button disabled={!tgt} onClick={link} style={{width:"100%",height:42,marginTop:8,borderRadius:11,border:"none",background:tgt?"#22C55E":"#1f2937",color:tgt?"#05210f":"#6b7280",fontWeight:900,fontSize:14,cursor:tgt?"pointer":"default"}}>Lier</button></div>}
   </div>;}))}
 </div>;}
// ── Bot EV : lanceur — cocher les options, copier la commande exacte ──

export function AliasManager({allPlayers={},teamLogos={}}){
 const [rows,setRows]=useState(null);const [sel,setSel]=useState(null);const [cand,setCand]=useState(null);const [f,setF]=useState("");const [note,setNote]=useState(null);
 const idx=useMemo(()=>buildLogoIdx(teamLogos,allPlayers),[teamLogos,allPlayers]);
 const load=useCallback(async()=>{try{setRows(await cloudDb("name_unmatched?select=*&order=game.asc,name.asc&limit=20000")||[]);}catch(e){setRows([]);}},[]);
 useEffect(()=>{load();},[load]);
 const flash=(ok,txt)=>{setNote({ok,txt});setTimeout(()=>setNote(null),3000);};
 const split=m=>String(m||"").replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i);
 const Teams=({m,game})=>{const [x,y]=split(m);const L=t=>{const u=findLogo(idx,t,game);return <span style={{display:"inline-flex",alignItems:"center",gap:4,minWidth:0}}>{u?<img src={u} alt="" style={{width:14,height:14,objectFit:"contain",flexShrink:0}}/>:null}<span style={{whiteSpace:"nowrap"}}>{teamAbbr(t)}</span></span>;};
  return <span style={{display:"inline-flex",alignItems:"center",gap:6,minWidth:0}}>{x?L(x):null}{y?<><span style={{color:"#4b5563"}}>vs</span>{L(y)}</>:null}</span>;};
 const G2={"League of Legends":"LoL","Dota 2":"Dota2"};
 const near=(t,ks)=>{const n=teamKey(String(t||"").replace(/\s*MAPS?\s*\d.*$/i,""));return n&&ks.some(k=>k&&(n.includes(k)||k.includes(n)||cutNorm(teamAbbr(k))===n));};
 const pick=async r=>{setSel(r);setCand(null);const ks=split(r.info).filter(Boolean).map(teamKey);const since=new Date(Date.now()-48*3600e3).toISOString().slice(0,19)+"Z";
  try{if(r.side==="betby"){const pp=(await cloudDb("cut_history?source=eq.pp&game=eq."+encodeURIComponent(r.game)+"&at=gte."+since+"&select=player,pkey,team,match&limit=3000"))||[];
    const m=new Map();pp.forEach(p=>{if(near(p.team,ks)||near(p.match,ks))m.set(p.pkey,{key:p.pkey,name:p.player,team:p.team});});setCand(rankNames(r.name,[...m.values()]));}
   else{const bb=(await cloudDb("betby_props?select=player,pkey,match&game=eq."+encodeURIComponent(r.game)+"&limit=3000"))||[];
    const m=new Map();bb.forEach(b=>{const [x,y]=split(b.match);if(near(x,ks)||near(y,ks))m.set(b.pkey,{key:b.pkey,name:b.player,team:b.match});});setCand(rankNames(r.name,[...m.values()]));}}catch(e){setCand([]);}};
 const link=async c=>{const pp=sel.side==="pp"?{k:sel.pkey,n:sel.name}:{k:c.key,n:c.name};const bt=sel.side==="betby"?{k:sel.pkey,n:sel.name}:{k:c.key,n:c.name};
  try{await cloudDb("name_alias?on_conflict=game,pp_key",{method:"POST",body:[{game:sel.game,pp_key:pp.k,pp_name:pp.n,betby_key:bt.k,betby_name:bt.n}],prefer:"resolution=merge-duplicates"});
   const chk=await cloudDb("name_alias?select=id&game=eq."+encodeURIComponent(sel.game)+"&pp_key=eq."+encodeURIComponent(pp.k));
   if(chk&&chk.length){setRows(rs=>(rs||[]).filter(x=>x.key!==sel.key));flash(true,pp.n+" ↔ "+bt.n+" · enregistré dans Supabase");}else flash(false,"Non confirmé par Supabase");
   setSel(null);setCand(null);}catch(e){flash(false,"Erreur Supabase : "+String(e.message||e).slice(0,80));}};
 // seulement les joueurs dont le match est À LA FOIS sur Betby et sur PrizePicks (pas les T4 qu'un seul site propose)
 const [both,setBoth]=useState(null);const [gF,setGF]=useState("");const [hid,setHid]=useState(()=>new Set());const [showHid,setShowHid]=useState(false);
 useEffect(()=>{(async()=>{const since=new Date(Date.now()-72*3600e3).toISOString().slice(0,19)+"Z";let bb=[],pp=[];
  try{bb=await cloudDb("betby_props?select=game,match&limit=5000")||[];}catch(e){}try{pp=await cloudDb("cut_history?source=eq.pp&at=gte."+since+"&select=game,team,match&limit=5000")||[];}catch(e){}
  const B={},P={};bb.forEach(b=>{const g=GNORM(b.game);(B[g]=B[g]||[]).push(...split(b.match).map(teamKey).filter(Boolean));});
  pp.forEach(p=>{const g=GNORM(p.game);(P[g]=P[g]||[]).push(...[p.team,...split(p.match)].map(teamKey).filter(Boolean));});setBoth({B,P});
  try{const r=await cloudDb("media_store?select=value&key=eq.aliashide");let v=r&&r[0]&&r[0].value;v=typeof v==="string"?JSON.parse(v):v;if(Array.isArray(v))setHid(new Set(v));}catch(e){}})();},[]);
 const hide=async k=>{const n=new Set(hid);n.has(k)?n.delete(k):n.add(k);setHid(n);try{await cloudDb("media_store?on_conflict=key",{method:"POST",body:[{key:"aliashide",value:JSON.stringify([...n])}],prefer:"resolution=merge-duplicates,return=minimal"});}catch(e){}};
 const onBoth=r=>{if(!both)return false;const g=GNORM(G2[r.game]||r.game);const other=r.side==="pp"?both.B[g]:both.P[g];const ks=split(r.info).map(teamKey).filter(Boolean);return !!other&&ks.length>0&&ks.some(k=>other.some(o=>o&&(o===k||o.includes(k)||k.includes(o))));};
 const base=(rows||[]).filter(onBoth).filter(r=>!gF||GNORM(G2[r.game]||r.game)===gF);
 const list=base.filter(r=>showHid?hid.has(r.key):!hid.has(r.key));const nHid=base.filter(r=>hid.has(r.key)).length;
 return(<div style={{padding:"12px 14px",borderBottom:"1px solid "+SV.line}}>
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}><span style={{fontSize:14,fontWeight:800,color:"#fff"}}>Pseudos à corriger</span><span style={{fontSize:12,color:"#8b93a7",fontWeight:700}}>{rows&&both?list.length:""}</span></div>
  {note&&<div role="status" style={{marginBottom:8,padding:"9px 12px",borderRadius:10,fontSize:12.5,fontWeight:700,background:note.ok?"rgba(34,197,94,.12)":"rgba(239,68,68,.12)",border:"1px solid "+(note.ok?"rgba(34,197,94,.4)":"rgba(239,68,68,.4)"),color:note.ok?"#86efac":"#fca5a5"}}>{note.ok?"✓ ":"⚠ "}{note.txt}</div>}
  {!sel&&<><div style={{display:"flex",gap:6,marginBottom:8,alignItems:"center"}}>{["CS2","LoL","Dota2","Valorant"].map(g=><button key={g} onClick={()=>setGF(gF===g?"":g)} aria-pressed={gF===g} aria-label={g} style={{width:40,height:40,borderRadius:11,border:"1.5px solid "+(gF===g?"#8b5cf6":"#1F2937"),background:gF===g?"rgba(124,58,237,.22)":"#0B1220",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",opacity:gF&&gF!==g?.45:1,padding:0}}><GameLogo game={g} size={24}/></button>)}
    <button onClick={()=>setShowHid(v=>!v)} style={{marginLeft:"auto",height:32,padding:"0 10px",borderRadius:9,border:"1px solid #1F2937",background:showHid?"rgba(255,255,255,.08)":"transparent",color:"#9ca3af",fontSize:12,fontWeight:700,cursor:"pointer"}}>{showHid?"← Retour":"Masqués ("+nHid+")"}</button></div>
   {!both&&<div style={{fontSize:12,color:"#6b7280",padding:8}}>Chargement…</div>}
   <div style={{display:"grid",gap:4,maxHeight:380,overflowY:"auto"}}>{list.map(r=><button key={r.key} onClick={()=>pick(r)} style={{display:"flex",alignItems:"center",gap:10,textAlign:"left",padding:"8px 10px",borderRadius:10,border:"1px solid rgba(255,255,255,.06)",background:"#0B1220",color:"#e5e7eb",cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
    <span style={{width:20,height:20,borderRadius:5,overflow:"hidden",flexShrink:0}}><GameLogo game={G2[r.game]||r.game} size={20}/></span>
    <span style={{flex:1,minWidth:0}}><span style={{display:"flex",alignItems:"center",gap:6}}><b style={{fontSize:13.5}}>{r.name}</b><span style={{fontSize:9.5,fontWeight:800,padding:"1px 5px",borderRadius:4,color:r.side==="pp"?"#c4b5fd":"#7dd3fc",background:r.side==="pp"?"rgba(167,139,250,.12)":"rgba(56,189,248,.12)"}}>{r.side==="pp"?"PP":"BETBY"}</span></span>
     <span style={{display:"block",fontSize:11.5,color:"#8b93a7",marginTop:2}}><Teams m={r.info} game={r.game}/></span></span><span role="button" tabIndex={0} aria-label={showHid?"Réafficher":"Masquer"} onClick={e=>{e.stopPropagation();hide(r.key);}} style={{height:28,padding:"0 9px",borderRadius:8,border:"1px solid #374151",color:"#9ca3af",fontSize:11.5,fontWeight:700,display:"inline-flex",alignItems:"center"}}>{showHid?"Réafficher":"Masquer"}</span><span style={{color:"#6b7280"}}>›</span></button>)}
    {rows&&!list.length&&<div style={{fontSize:12,color:"#6b7280",padding:8}}>✓</div>}</div></>}
  {sel&&<div style={{borderRadius:12,border:"1px solid rgba(255,255,255,.1)",background:"rgba(255,255,255,.02)",padding:10}}>
   <div style={{display:"flex",alignItems:"center",gap:8}}><button onClick={()=>{setSel(null);setCand(null);}} aria-label="Retour" style={{width:30,height:30,borderRadius:8,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#cbd5e1",cursor:"pointer"}}>‹</button>
    <div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:800,color:"#fff"}}>{sel.name} <span style={{fontSize:11,color:"#8b93a7"}}>· {sel.side==="pp"?"PrizePicks":"Betby"}</span></div><div style={{fontSize:12,color:"#8b93a7",marginTop:2}}><Teams m={sel.info} game={sel.game}/></div></div></div>
   <div style={{fontSize:12,fontWeight:700,color:"#cbd5e1",margin:"10px 2px 6px"}}>{sel.side==="pp"?"Joueur Betby":"Joueur PrizePicks"}</div>
   {!cand&&<div style={{fontSize:12,color:"#6b7280"}}>…</div>}
   {cand&&!cand.length&&<div style={{fontSize:12,color:"#6b7280"}}>Aucun joueur trouvé pour ce match.</div>}
   {cand&&cand.length>0&&<div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:6}}>{cand.map(c=>{const u=sel.side==="betby"?findLogo(idx,c.team,sel.game):null;return <button key={c.key} onClick={()=>link(c)} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 10px",borderRadius:10,border:"1px solid rgba(255,255,255,.08)",background:"#0B1220",color:"#e5e7eb",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
    {u?<img src={u} alt="" style={{width:18,height:18,objectFit:"contain",flexShrink:0}}/>:null}<span style={{fontSize:13,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1}}>{c.name}</span>{c.sim>=.6&&<span style={{fontSize:9.5,fontWeight:800,color:"#86efac",background:"rgba(34,197,94,.14)",padding:"1px 5px",borderRadius:4}}>{Math.round(c.sim*100)} %</span>}</button>;})}</div>}
  </div>}
 </div>);
}
export function Adjustments({bets,setBets,bookmakers}){
 const items=useMemo(()=>bets.filter(isAdjBet).sort((a,b)=>String(b.datetime).localeCompare(String(a.datetime))).map(b=>({id:b.id,date:String(b.datetime).slice(0,10),amount:Number(b.profit)||0,note:b.player===ADJ_DESC?"":b.player,bookmaker:b.bookmaker})),[bets]);
 const [bk,setBk]=useState("");
 const [open,setOpen]=useState(false);
 const [amt,setAmt]=useState("");
 const [sign,setSign]=useState(-1);
 const [note,setNote]=useState("");
 const [date,setDate]=useState(()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");});
 const [del,setDel]=useState(null);
 const tot=items.reduce((x,d)=>x+(Number(d.amount)||0),0);
 const f=v=>(v>0?"+":v<0?"−":"")+Math.abs(Math.round(v*100)/100).toLocaleString("fr-CA",{minimumFractionDigits:2,maximumFractionDigits:2})+" "+CUR;
 const add=()=>{const v=Math.abs(parseFloat(String(amt).replace(",",".")));if(!v)return;setBets(p=>[adjToBet({id:Date.now(),date,amount:sign*v,note:note.trim(),bookmaker:bk}),...p]);setAmt("");setNote("");};
 const segB=on=>({flex:1,height:38,borderRadius:9,border:"none",fontWeight:900,fontSize:13,cursor:"pointer",background:on?(sign<0?"#EF4444":"#16a34a"):"transparent",color:on?"#fff":"#8b93a7"});
 return(<div style={{marginBottom:8}}>
  <SuiviHead n="wallet" color="#a78bfa" title="Ajustements" sub={items.length?items.length+" ajustement(s) · "+f(tot)+" US":null} open={open} onClick={()=>setOpen(v=>!v)}/>
  {open&&<div style={SV_BODY}>
   <div style={{display:"flex",gap:4,padding:3,borderRadius:11,background:"rgba(255,255,255,.04)",marginBottom:8}}>
    <button onClick={()=>setSign(-1)} style={segB(sign<0)}>− Perte</button>
    <button onClick={()=>setSign(1)} style={segB(sign>0)}>+ Gain</button>
   </div>
   <div style={{display:"flex",gap:6,marginBottom:6}}>
    <input type="number" inputMode="decimal" placeholder="Montant $ US" value={amt} onChange={e=>setAmt(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} style={{flex:1,minWidth:0,height:42,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:"#fff",fontSize:16,fontWeight:700,padding:"0 12px",colorScheme:"dark"}}/>
    <input type="date" value={date} onChange={e=>setDate(e.target.value)} style={{width:140,height:42,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:"#cbd5e1",fontSize:13,padding:"0 8px",colorScheme:"dark"}}/>
   </div>
   <select value={bk} onChange={e=>setBk(e.target.value)} style={{width:"100%",height:42,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:bk?"#fff":"#6b7280",fontSize:14,padding:"0 10px",marginBottom:6,colorScheme:"dark"}}>
    <option value="">Bookmaker (aucun)</option>
    {(bookmakers||[]).map(x=><option key={x} value={x}>{x}</option>)}
   </select>
   <div style={{display:"flex",gap:6,marginBottom:12}}>
    <input placeholder="Note (ex. Toshi bet — compte banni)" value={note} onChange={e=>setNote(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} style={{flex:1,minWidth:0,height:42,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:"#fff",fontSize:14,padding:"0 12px"}}/>
    <button onClick={add} disabled={!amt} style={{height:42,padding:"0 14px",borderRadius:10,border:"none",background:amt?"#a78bfa":"#374151",color:"#111",fontWeight:900,cursor:amt?"pointer":"default"}}>Ajouter</button>
   </div>
   {items.length===0?<div style={{fontSize:12.5,color:"#8b93a7",textAlign:"center",padding:8}}>Aucun ajustement.</div>:
    items.map(d=>(<div key={d.id} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 4px",borderTop:"1px solid rgba(255,255,255,.06)"}}>
     <div style={{flex:1,minWidth:0}}>
      <div style={{fontSize:13,color:"#e5e7eb",fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{d.note||"Ajustement"}</div>
      <div style={{fontSize:11.5,color:"#8b93a7"}}>{new Date(d.date+"T12:00:00").toLocaleDateString("fr-CA",{day:"numeric",month:"short",year:"numeric"})}{d.bookmaker?" · "+d.bookmaker:""}</div>
     </div>
     <span style={{fontSize:14,fontWeight:800,color:d.amount<0?"#EF4444":"#22C55E"}}>{f(d.amount)}</span>
     {del===d.id
      ?<button onClick={()=>{setBets(p=>p.filter(x=>String(x.id)!==String(d.id)));supaDeleteManyBets([String(d.id)]).catch(()=>{});setDel(null);}} style={{padding:"5px 9px",borderRadius:8,border:"none",background:"#EF4444",color:"#fff",fontSize:11.5,fontWeight:800,cursor:"pointer"}}>Supprimer</button>
      :<button onClick={()=>setDel(d.id)} aria-label="Supprimer" style={{padding:"5px 8px",borderRadius:8,border:"1px solid rgba(239,68,68,.25)",background:"transparent",color:"#EF4444",fontSize:12,cursor:"pointer"}}>✕</button>}
    </div>))}
   
  </div>}
 </div>);
}

export function BkFlows({flows=[],setFlows,bookmakers=[],bets=[],season="all",cap=500,setCap=()=>{},bal={}}){
 const [open,setOpen]=useState(false);const [type,setType]=useState("depot");const [bk,setBk]=useState("");const [qty,setQty]=useState("");
 const [date,setDate]=useState(()=>localYMD(new Date()));const [del,setDel]=useState(null);const [px,setPx]=useState(null);
 useEffect(()=>{if(!open||px)return;fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd").then(r=>r.json()).then(j=>j&&j.solana&&setPx(j.solana.usd)).catch(()=>{});},[open,px]);
 const list=useMemo(()=>flows.filter(f=>season==="all"||String(f.date).slice(0,4)===season).sort((a,b)=>String(b.date).localeCompare(String(a.date))),[flows,season]);
 const solOf=f=>f.method==="SOL"&&f.qty!=null?Number(f.qty):null;
 const T=list.reduce((t,f)=>{const q=solOf(f);if(f.type==="depot"){t.dep+=f.amount||0;if(q!=null)t.ds+=q;}else if(f.type==="retrait"){t.ret+=f.amount||0;if(q!=null)t.rs+=q;}return t;},{dep:0,ret:0,ds:0,rs:0});
 const n2=v=>(Math.round(v*100)/100).toLocaleString("fr-CA",{maximumFractionDigits:2});
 const q=parseFloat(String(qty).replace(",","."));const ok=q>0&&bk&&date;
 const add=()=>{if(!ok)return;setFlows(p=>[{id:Date.now(),date,bk,type,amount:px?Math.round(q*px*100)/100:0,method:"SOL",qty:q,net:"Solana",tx:"",note:"",px:px||null},...(p||[])]);setQty("");};
 const inp={height:48,borderRadius:12,border:"1px solid #1F2937",background:"#0b1120",color:"#fff",fontSize:15,padding:"0 12px",colorScheme:"dark",minWidth:0,boxSizing:"border-box"};
 const per=useMemo(()=>{const o={};list.forEach(f=>{const x=o[f.bk]=o[f.bk]||{bk:f.bk,ds:0,rs:0,dep:0,ret:0};const s2=solOf(f);if(f.type==="depot"){x.dep+=f.amount||0;if(s2!=null)x.ds+=s2;}else if(f.type==="retrait"){x.ret+=f.amount||0;if(s2!=null)x.rs+=s2;}});return Object.values(o).sort((a,b)=>(b.rs-b.ds)-(a.rs-a.ds));},[list]);
 return(<div style={{marginBottom:8}}>
  <SuiviHead n="wallet" color="#22C55E" title="Dépôts & retraits" sub={list.length?"Déposé "+n2(T.ds)+" SOL · Retiré "+n2(T.rs)+" SOL":null} open={open} onClick={()=>setOpen(v=>!v)}/>
  {open&&<div style={SV_BODY}>
   <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginBottom:12}}>
    {[["DÉPOSÉ",T.ds,"#93C5FD"],["RETIRÉ",T.rs,"#22C55E"],["NET",T.rs-T.ds,T.rs-T.ds>=0?"#22C55E":"#EF4444"]].map(([l,v,c])=><div key={l} style={{background:"#0b1120",border:"1px solid #1F2937",borderRadius:12,padding:"10px 6px",textAlign:"center"}}><div style={{fontSize:10.5,fontWeight:800,color:"#9CA3AF"}}>{l}</div><div style={{fontSize:17,fontWeight:900,color:c}}>{(l==="NET"&&v>0?"+":"")+n2(v)}</div><div style={{fontSize:10.5,color:"#6b7280"}}>SOL{px?" · ≈ "+Math.round(v*px).toLocaleString("fr-CA")+" "+CUR:""}</div></div>)}
   </div>
   <div style={{display:"flex",gap:4,padding:3,borderRadius:12,background:"rgba(255,255,255,.04)",marginBottom:8}}>
    {[["depot","Dépôt","#3B82F6"],["retrait","Retrait","#22C55E"]].map(([k,l,c])=><button key={k} onClick={()=>setType(k)} style={{flex:1,height:42,borderRadius:10,border:"none",fontWeight:900,fontSize:14,cursor:"pointer",background:type===k?c:"transparent",color:type===k?"#fff":"#8b93a7"}}>{l}</button>)}
   </div>
   <select value={bk} onChange={e=>setBk(e.target.value)} aria-label="Bookmaker" style={{...inp,width:"100%",marginBottom:8,color:bk?"#fff":"#6b7280"}}><option value="">Bookmaker…</option>{bookmakers.map(x=><option key={x} value={x}>{x}</option>)}</select>
   <div style={{display:"flex",gap:8,marginBottom:8}}>
    <input type="date" value={date} onChange={e=>setDate(e.target.value)} aria-label="Date" style={{...inp,width:150,fontSize:14}}/>
    <div style={{...inp,flex:1,display:"flex",alignItems:"center",gap:6,padding:"0 12px"}}><input type="number" inputMode="decimal" placeholder="Montant" aria-label="Montant en SOL" value={qty} onChange={e=>setQty(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} style={{flex:1,minWidth:0,border:"none",outline:"none",background:"transparent",color:"#fff",fontSize:17,fontWeight:800}}/><b style={{color:"#a78bfa"}}>SOL</b></div>
   </div>
   <button onClick={add} disabled={!ok} style={{width:"100%",height:48,borderRadius:12,border:"none",background:ok?(type==="depot"?"#3B82F6":"#22C55E"):"#1f2937",color:ok?"#fff":"#6b7280",fontWeight:900,fontSize:15,cursor:ok?"pointer":"default",marginBottom:4}}>{ok?(type==="depot"?"Ajouter le dépôt":"Ajouter le retrait")+" · "+n2(q)+" SOL":"Choisis le bookmaker et le montant"}</button>
   <div style={{fontSize:11.5,color:"#6b7280",textAlign:"center",marginBottom:12}}>{px?"Prix SOL actuel : "+px.toFixed(2)+" $ US (gardé avec le mouvement)":"Prix SOL indisponible : le montant en $ sera vide"}</div>
   {per.length>1&&<div style={{border:"1px solid #1F2937",borderRadius:12,overflow:"hidden",marginBottom:12}}>
    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 64px 64px 70px",padding:"8px 10px",fontSize:10.5,fontWeight:800,color:"#9CA3AF",background:"#0f1524"}}><span>BOOKMAKER</span><span style={{textAlign:"right"}}>DÉPOSÉ</span><span style={{textAlign:"right"}}>RETIRÉ</span><span style={{textAlign:"right"}}>NET SOL</span></div>
    {per.map(x=><div key={x.bk} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 64px 64px 70px",padding:"9px 10px",fontSize:13,borderTop:"1px solid #1F2937"}}><b style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{x.bk}</b><span style={{textAlign:"right",color:"#93C5FD"}}>{n2(x.ds)}</span><span style={{textAlign:"right",color:"#22C55E"}}>{n2(x.rs)}</span><b style={{textAlign:"right",color:x.rs-x.ds>=0?"#22C55E":"#EF4444"}}>{(x.rs-x.ds>0?"+":"")+n2(x.rs-x.ds)}</b></div>)}
   </div>}
   {list.length===0?<div style={{fontSize:12.5,color:"#8b93a7",textAlign:"center",padding:8}}>Aucun mouvement pour l'instant.</div>:
    list.map(d=>{const sq=solOf(d);const c=d.type==="retrait"?"#22C55E":d.type==="depot"?"#60A5FA":"#EF4444";return(<div key={d.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 4px",borderTop:"1px solid rgba(255,255,255,.06)"}}>
     <span style={{width:34,height:34,borderRadius:10,background:c+"22",color:c,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,flexShrink:0}}>{d.type==="retrait"?"↓":d.type==="depot"?"↑":"!"}</span>
     <div style={{flex:1,minWidth:0}}><div style={{fontSize:13.5,color:"#e5e7eb",fontWeight:800}}>{d.type==="retrait"?"Retrait":d.type==="depot"?"Dépôt":"Bloqué"} · {d.bk}</div><div style={{fontSize:11.5,color:"#8b93a7"}}>{new Date(d.date+"T12:00:00").toLocaleDateString("fr-CA",{day:"numeric",month:"short",year:"numeric"})}{d.amount?" · ≈ "+Math.round(d.amount)+" "+CUR:""}</div></div>
     <b style={{fontSize:15,color:c}}>{sq!=null?(d.type==="retrait"?"+":"−")+n2(sq)+" SOL":(d.type==="retrait"?"+":"−")+Math.round(d.amount)+" "+CUR}</b>
     {del===d.id?<button onClick={()=>{setFlows(p=>p.filter(x=>x.id!==d.id));setDel(null);}} style={{height:30,padding:"0 10px",borderRadius:8,border:"none",background:"#EF4444",color:"#fff",fontSize:12,fontWeight:800,cursor:"pointer"}}>Confirmer</button>
      :<button onClick={()=>setDel(d.id)} aria-label="Supprimer" style={{width:30,height:30,borderRadius:8,border:"1px solid #1F2937",background:"transparent",color:"#6b7280",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="trash" s={13}/></button>}
    </div>);})}
  </div>}
 </div>);
}
export function BankrollManager({bkrolls=[],setBkrolls,season,setSeason,bets=[],bankroll=5000,quickUnits=[0.75,1,1.25,1.5,1.75,2],setQuickUnits=()=>{},bookmakers=[],tools=null,taxTool=null}){
 const [ask,setAsk]=useState(null);const [loading,setLoading]=useState(null);const [gear,setGear]=useState(null);
 const rows=bkrolls.map((x,i)=>{const to=bkrolls[i+1]?bkrolls[i+1].from:"9999";const L=bets.filter(b=>{const d=String(b.datetime||"").slice(0,10);return d>=x.from&&d<to&&b.status!=="pending";});const p=L.reduce((t,b)=>t+(Number(b.profit)||0),0);const unp=(x.unpaid||[]).reduce((t,u)=>t+(Number(u.amount)||0),0);return {...x,to,n:L.length,p,unp};}).reverse();
 const activate=id=>{setAsk(null);setLoading(id);setTimeout(()=>{setSeason(id);setTimeout(()=>setLoading(null),450);},900);};
 const upd=(id,patch)=>setBkrolls(prev=>prev.map(x=>x.id===id?{...x,...patch}:x));
 const allN=bets.filter(b=>b.status!=="pending").length,allP=bets.filter(b=>b.status!=="pending").reduce((t,b)=>t+(Number(b.profit)||0),0);
 const Card=({x,all})=>{const on=all?season==="all":season===x.id;const p=all?allP:x.p,n=all?allN:x.n;const c=p>=0?"#22C55E":"#EF4444";
  return <div style={{position:"relative",borderRadius:18,border:"1.5px solid "+(on?"#8b5cf6":"rgba(255,255,255,.08)"),background:on?"radial-gradient(130% 140% at 100% 0%,rgba(139,92,246,.3),rgba(17,24,39,0) 60%),#111827":"#111827",boxShadow:on?"0 10px 30px rgba(124,58,237,.25)":"none",marginBottom:10,overflow:"hidden"}}>
   <button onClick={()=>{}} style={{width:"100%",display:"block",padding:"16px 16px 14px",background:"transparent",border:"none",cursor:on?"default":"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
    <div style={{display:"flex",alignItems:"center",gap:8,paddingRight:all?0:44}}><b style={{fontSize:17,color:"#fff"}}>{all?"Tout l'historique":x.name}</b>
</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:12}}>
     <div style={{background:"rgba(0,0,0,.25)",borderRadius:12,padding:"10px 12px"}}><div style={{fontSize:10.5,fontWeight:800,color:"#9ca3af",letterSpacing:".6px"}}>PARIS</div><div style={{fontSize:22,fontWeight:900,color:"#eef1f7"}}>{n.toLocaleString("fr-CA")}</div></div>
     <div style={{background:"rgba(0,0,0,.25)",borderRadius:12,padding:"10px 12px"}}><div style={{fontSize:10.5,fontWeight:800,color:"#9ca3af",letterSpacing:".6px"}}>BÉNÉFICE</div><div style={{fontSize:22,fontWeight:900,color:c}}>{fmtM(p)}</div></div>
    </div>
    {!all&&x.unp>0&&<div style={{fontSize:12,color:"#fca5a5",marginTop:8,fontWeight:700}}>Impayés des books : −{Math.round(x.unp)} $ · net {fmtM(p-x.unp)}</div>}
   </button>
   {!all&&<button onClick={()=>setGear(x.id)} aria-label={"Réglages de "+x.name} title="Réglages" style={{position:"absolute",top:12,right:12,width:38,height:38,borderRadius:11,border:"1px solid rgba(255,255,255,.12)",background:"rgba(0,0,0,.3)",color:"#cbd5e1",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>⚙</button>}
  </div>;};
 const G=gear&&bkrolls.find(x=>x.id===gear);
 return(<div style={{marginBottom:12}}>
  {rows.slice(0,1).map(x=><Card key={x.id} x={x}/>)}
  {ask&&<div onClick={()=>setAsk(null)} style={{position:"fixed",inset:0,zIndex:90,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
   <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,background:"#0f1524",borderRadius:"22px 22px 0 0",border:"1px solid rgba(255,255,255,.08)",padding:"20px 18px 28px"}}>
    <div style={{width:40,height:4,borderRadius:2,background:"#374151",margin:"0 auto 16px"}}/>
    <div style={{fontSize:13,fontWeight:800,color:"#a78bfa"}}>CHANGER DE BANKROLL</div>
    <div style={{fontSize:21,fontWeight:900,color:"#fff",margin:"4px 0 6px"}}>Activer « {ask.name} » ?</div>
    
    <button onClick={()=>activate(ask.id)} style={{width:"100%",height:52,marginTop:18,borderRadius:14,border:"none",background:"linear-gradient(135deg,#7c3aed,#6366f1)",color:"#fff",fontWeight:900,fontSize:15.5,cursor:"pointer"}}>Activer</button>
    <button onClick={()=>setAsk(null)} style={{width:"100%",height:46,marginTop:8,borderRadius:14,border:"1px solid #1F2937",background:"transparent",color:"#cbd5e1",fontWeight:700,fontSize:14,cursor:"pointer"}}>Annuler</button>
   </div></div>}
  {loading&&<div style={{position:"fixed",inset:0,zIndex:95,background:"rgba(5,8,16,.88)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}>
   <style>{"@keyframes bkspin{to{transform:rotate(360deg)}}"}</style>
   <div style={{width:54,height:54,borderRadius:"50%",border:"4px solid rgba(167,139,250,.2)",borderTopColor:"#a78bfa",animation:"bkspin .8s linear infinite"}}/>
   <div style={{fontSize:16,fontWeight:800,color:"#fff"}}>Chargement de la bankroll…</div>
   <div style={{fontSize:13,color:"#9ca3af"}}>{loading==="all"?"Tout l'historique":(bkrolls.find(x=>x.id===loading)||{}).name}</div>
  </div>}
  {G&&<BkSettings bk={G} onClose={()=>setGear(null)} upd={patch=>upd(G.id,patch)} onDelete={null} quickUnits={quickUnits} setQuickUnits={setQuickUnits} bookmakers={bookmakers} tools={tools} taxTool={taxTool} stats={rows.find(r=>r.id===G.id)}/>}
 </div>);
}
export function BkSettings({bk,onClose,upd,onDelete,quickUnits,setQuickUnits,bookmakers=[],tools,taxTool,stats}){
 const [tab,setTab]=useState("cap");const [name,setName]=useState(bk.name);const [start,setStart]=useState(String(bk.start||""));const [unit,setUnit]=useState(String(bk.unitPct||1));const [tax,setTax]=useState(String(bk.taxPct??""));
 const [qu,setQu]=useState(quickUnits.map(String));const [ub,setUb]=useState("");const [ua,setUa]=useState("");const [un,setUn]=useState("");const [delTxt,setDelTxt]=useState("");
 const num=v=>parseFloat(String(v).replace(",","."));const st=num(start)||0,up=num(unit)||1;const u$=st*up/100;
 const dirty=name!==bk.name||st!==(bk.start||0)||String(tax)!==String(bk.taxPct??"");
 const save=()=>{const h=[...(bk.hist||[])];if(st!==(bk.start||0))h.push({date:localYMD(new Date()),type:"Capital",amount:st});if(String(tax)!==String(bk.taxPct??""))h.push({date:localYMD(new Date()),type:"Taux d'impôt",amount:tax===""?null:num(tax),pct:true});upd({name:name.trim()||bk.name,start:st,taxPct:tax===""?null:num(tax),hist:h});onClose();};
 const [ut,setUt]=useState("Impayé");const unpaid=bk.unpaid||[];const unT=unpaid.filter(u=>!u.type||u.type==="Impayé").reduce((t,u)=>t+(Number(u.amount)||0),0);
 const inp={height:46,borderRadius:12,border:"1px solid #1F2937",background:"#0b1120",color:"#fff",fontSize:16,fontWeight:700,padding:"0 12px",colorScheme:"dark",minWidth:0,boxSizing:"border-box",width:"100%"};
 const L=({t,sub})=><div style={{margin:"16px 0 7px"}}><div style={{fontSize:12,fontWeight:800,color:"#c4b5fd",letterSpacing:".5px"}}>{t}</div>{sub&&<div style={{fontSize:11.5,color:"#6b7280",marginTop:2}}>{sub}</div>}</div>;
 const tabs=[["cap","Capital"],["imp","Impôts & impayés"],["net","Nettoyage"]];const [cur,setCurS]=useState(CUR);
 return <div style={{position:"fixed",inset:0,zIndex:92,background:"rgba(0,0,0,.65)",display:"flex",alignItems:"flex-end",justifyContent:"center"}} onClick={onClose}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:560,maxHeight:"92vh",overflowY:"auto",background:"#0f1524",borderRadius:"22px 22px 0 0",border:"1px solid rgba(255,255,255,.08)",padding:"18px 16px 30px",boxSizing:"border-box"}}>
   <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}><span style={{width:40,height:40,borderRadius:12,background:"rgba(124,58,237,.2)",color:"#c4b5fd",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>⚙</span>
    <div style={{flex:1,minWidth:0}}><div style={{fontSize:11.5,fontWeight:800,color:"#9ca3af"}}>RÉGLAGES DE LA BANKROLL</div><div style={{fontSize:19,fontWeight:900,color:"#fff"}}>{bk.name}</div></div>
    <button onClick={onClose} style={{height:36,padding:"0 14px",borderRadius:10,border:"1px solid #1F2937",background:"transparent",color:"#cbd5e1",fontWeight:700,fontSize:13,cursor:"pointer"}}>Fermer</button></div>
   <div style={{display:"flex",gap:4,overflowX:"auto",paddingBottom:4,marginBottom:4}}>{tabs.map(([k,l])=><button key={k} onClick={()=>setTab(k)} style={{flexShrink:0,height:36,padding:"0 13px",borderRadius:10,border:"1px solid "+(tab===k?"#8b5cf6":"#1F2937"),background:tab===k?"rgba(124,58,237,.2)":"transparent",color:tab===k?"#fff":"#9ca3af",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>{l}</button>)}</div>
   {tab==="cap"&&<>
    <L t="NOM"/><input value={name} onChange={e=>setName(e.target.value)} aria-label="Nom" style={inp}/>
    <L t="CAPITAL DE DÉPART"/>
    <div style={{...inp,display:"flex",alignItems:"center"}}><input type="number" inputMode="decimal" value={start} onChange={e=>setStart(e.target.value)} aria-label="Capital de départ" style={{flex:1,minWidth:0,border:"none",outline:"none",background:"transparent",color:"#fff",fontSize:18,fontWeight:900}}/><span style={{color:"#9ca3af"}}>$</span></div>
    {stats&&<div style={{fontSize:12,color:"#9ca3af",marginTop:6}}>Actuel : {Math.round(st+stats.p-(stats.unp||0)).toLocaleString("fr-CA")} $ ({fmtM(stats.p)} sur {stats.n} paris{stats.unp?", −"+Math.round(stats.unp)+" $ impayés":""})</div>}
    <L t="DEVISE"/>
    <div style={{display:"flex",gap:6}}>{[["$","Dollar $"],["€","Euro €"]].map(([v,l])=><button key={v} onClick={()=>{if(v===CUR)return;setCurS(v);setCur(v);setTimeout(()=>{try{location.reload();}catch(e){}},250);}} aria-pressed={cur===v} style={{flex:1,height:46,borderRadius:12,border:"1.5px solid "+(cur===v?"#8b5cf6":"#1F2937"),background:cur===v?"rgba(124,58,237,.2)":"#0b1120",color:"#fff",fontWeight:800,fontSize:14.5,cursor:"pointer"}}>{l}</button>)}</div>
    <div style={{fontSize:11.5,color:"#6b7280",marginTop:6}}>Tous les montants du site passent dans cette devise (la page se recharge).</div>
   </>}
   {tab==="imp"&&<>
    <L t="TAUX D'IMPÔT ESTIMÉ (%)"/>
    <div style={{...inp,display:"flex",alignItems:"center"}}><input type="number" inputMode="decimal" value={tax} onChange={e=>setTax(e.target.value)} placeholder="Auto" aria-label="Taux d'impôt" style={{flex:1,minWidth:0,border:"none",outline:"none",background:"transparent",color:"#fff",fontSize:17,fontWeight:800}}/><span style={{color:"#9ca3af"}}>%</span></div>
    {stats&&tax!==""&&<div style={{fontSize:12.5,color:"#cbd5e1",marginTop:6}}>Impôt estimé : <b style={{color:"#fca5a5"}}>{Math.round(Math.max(0,stats.p-(stats.unp||0))*num(tax)/100)} {CUR}</b> sur {fmtM(stats.p-(stats.unp||0))}</div>}
    {taxTool&&<div style={{marginTop:10}}>{taxTool}</div>}
    <L t="DÉDUCTIONS : BOOKS IMPAYÉS"/>
    {unpaid.map((u,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 12px",borderRadius:12,background:"rgba(239,68,68,.06)",border:"1px solid rgba(239,68,68,.2)",marginBottom:6}}>
     <div style={{flex:1,minWidth:0}}><b style={{color:"#fff"}}>{u.bk}</b> <span style={{fontSize:11,fontWeight:800,color:"#fca5a5"}}>{u.type||"Impayé"}</span><div style={{fontSize:11.5,color:"#9ca3af"}}>{u.date?new Date(u.date+"T12:00:00").toLocaleDateString("fr-CA",{day:"numeric",month:"short",year:"numeric"}):""}{u.note?" · "+u.note:""}</div></div>
     <b style={{color:"#f87171"}}>−{Math.round(u.amount)} {CUR}</b>
     <button onClick={()=>upd({unpaid:unpaid.filter((_,j)=>j!==i)})} aria-label="Retirer" style={{width:30,height:30,borderRadius:8,border:"1px solid #1F2937",background:"transparent",color:"#6b7280",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="trash" s={13}/></button></div>)}
    {unT>0&&<div style={{fontSize:12.5,color:"#fca5a5",fontWeight:800,margin:"2px 0 8px"}}>Total impayé : −{Math.round(unT)} {CUR}</div>}
    <div style={{display:"flex",gap:6}}><select value={ub} onChange={e=>setUb(e.target.value)} aria-label="Bookmaker" style={{...inp,flex:1,fontSize:14,color:ub?"#fff":"#6b7280"}}><option value="">Bookmaker…</option>{bookmakers.map(x=><option key={x} value={x}>{x}</option>)}</select>
     <input type="number" inputMode="decimal" placeholder="$" value={ua} onChange={e=>setUa(e.target.value)} aria-label="Montant impayé" style={{...inp,width:100}}/></div>
    <div style={{display:"flex",gap:6,marginTop:6}}>{["Impayé","Retrait","Dépôt","Impôt payé"].map(t=><button key={t} onClick={()=>setUt(t)} aria-pressed={ut===t} style={{flex:1,height:36,borderRadius:10,border:"1px solid "+(ut===t?"#8b5cf6":"#1F2937"),background:ut===t?"rgba(124,58,237,.2)":"#0b1120",color:ut===t?"#fff":"#9ca3af",fontWeight:700,fontSize:12,cursor:"pointer"}}>{t}</button>)}</div>
    <input value={un} onChange={e=>setUn(e.target.value)} placeholder="Note (ex. compte fermé, solde gardé)" aria-label="Note" style={{...inp,fontSize:14,fontWeight:500,marginTop:6}}/>
    <button disabled={!ub||!(num(ua)>0)} onClick={()=>{const e={bk:ub,type:ut,amount:num(ua),date:localYMD(new Date()),note:un.trim()};upd({unpaid:[...unpaid,e],hist:[...(bk.hist||[]),{date:e.date,type:ut+" · "+ub,amount:-e.amount,note:e.note}]});setUb("");setUa("");setUn("");}} style={{width:"100%",height:46,marginTop:8,borderRadius:12,border:"none",background:ub&&num(ua)>0?"#EF4444":"#1f2937",color:ub&&num(ua)>0?"#fff":"#6b7280",fontWeight:900,fontSize:14,cursor:"pointer"}}>Ajouter la déduction</button>
   </>}
   {tab==="imp"&&<><L t="HISTORIQUE" sub="Date · type de transaction · montant"/>
    {(bk.hist||[]).length===0?<div style={{fontSize:12.5,color:"#6b7280"}}>Aucune transaction pour l'instant.</div>:
    <div style={{borderRadius:12,border:"1px solid #1F2937",overflow:"hidden"}}>{[...(bk.hist||[])].reverse().map((h,i)=><div key={i} style={{display:"grid",gridTemplateColumns:"86px minmax(0,1fr) auto",gap:8,alignItems:"center",padding:"9px 12px",borderTop:i?"1px solid #1F2937":"none",fontSize:13}}>
     <span style={{color:"#9ca3af",fontVariantNumeric:"tabular-nums"}}>{h.date?new Date(h.date+"T12:00:00").toLocaleDateString("fr-CA",{day:"numeric",month:"short",year:"2-digit"}):""}</span>
     <span style={{color:"#e5e7eb",fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.type}{h.note?<span style={{color:"#6b7280",fontWeight:500}}> · {h.note}</span>:null}</span>
     <b style={{color:h.pct?"#c4b5fd":Number(h.amount)<0?"#f87171":"#86efac",fontVariantNumeric:"tabular-nums"}}>{h.amount==null?"Auto":h.pct?h.amount+" %":(Number(h.amount)<0?"−":"")+Math.abs(Math.round(h.amount)).toLocaleString("fr-CA")+(CUR==="€"?" €":" $")}</b></div>)}</div>}</>}
   {tab==="net"&&<div style={{marginTop:12}}>{tools&&tools.clean}
    {onDelete&&<><L t="ZONE SENSIBLE"/>
    <div style={{padding:12,borderRadius:14,border:"1px solid rgba(239,68,68,.25)",background:"rgba(239,68,68,.04)"}}>
     <div style={{fontSize:13,color:"#fca5a5",fontWeight:700,marginBottom:8}}>Retirer cette bankroll (les paris restent, ils passent dans la bankroll précédente). Écris le nom pour confirmer.</div>
     <input value={delTxt} onChange={e=>setDelTxt(e.target.value)} placeholder={bk.name} aria-label="Confirmer le nom" style={{...inp,fontSize:14,fontWeight:500}}/>
     <button disabled={delTxt!==bk.name} onClick={onDelete} style={{width:"100%",height:44,marginTop:8,borderRadius:12,border:"none",background:delTxt===bk.name?"#EF4444":"#1f2937",color:delTxt===bk.name?"#fff":"#6b7280",fontWeight:900,fontSize:13.5,cursor:delTxt===bk.name?"pointer":"default"}}>Retirer la bankroll</button>
    </div></>}</div>}
   {tab==="cap"&&<button disabled={!dirty} onClick={save} style={{width:"100%",height:52,marginTop:20,borderRadius:14,border:"none",background:dirty?"linear-gradient(135deg,#7c3aed,#6366f1)":"#1f2937",color:dirty?"#fff":"#6b7280",fontWeight:900,fontSize:15.5,cursor:dirty?"pointer":"default"}}>{dirty?"Enregistrer":"Aucun changement"}</button>}
   {tab==="imp"&&String(tax)!==String(bk.taxPct??"")&&<button onClick={()=>upd({taxPct:tax===""?null:num(tax)})} style={{width:"100%",height:50,marginTop:16,borderRadius:14,border:"none",background:"linear-gradient(135deg,#7c3aed,#6366f1)",color:"#fff",fontWeight:900,fontSize:15,cursor:"pointer"}}>Enregistrer le taux</button>}
  </div></div>;
}
// Solde estimé par bookmaker (dépôts − retraits − bloqué + profit des paris depuis le 1er dépôt)
export function bkBalances(flows,bets){const o={};(flows||[]).forEach(f=>{const x=o[f.bk]=o[f.bk]||{bk:f.bk,dep:0,ret:0,blo:0,first:f.date};if(f.date<x.first)x.first=f.date;if(f.type==="depot")x.dep+=f.amount;else if(f.type==="retrait")x.ret+=f.amount;else x.blo+=f.amount;});
 Object.values(o).forEach(x=>{x.pl=(bets||[]).filter(b=>b.bookmaker===x.bk&&b.status!=="pending"&&String(b.datetime||"").slice(0,10)>=x.first).reduce((a,b)=>a+(Number(b.profit)||0),0);
  x.open=(bets||[]).filter(b=>b.bookmaker===x.bk&&b.status==="pending"&&String(b.datetime||"").slice(0,10)>=x.first).reduce((a,b)=>a+(Number(b.stake)||0),0);x.bal=x.dep-x.ret-x.blo+x.pl;});return o;}
export function TaxAccount({deposits,setDeposits,profitUsd}){
 const [open,setOpen]=useState(false);
 const [amt,setAmt]=useState("");
 const [date,setDate]=useState(()=>localYMD(new Date()));
 const [del,setDel]=useState(null);
 const t=taxQcBreakdown(profitUsd);
 const saved=deposits.reduce((x,d)=>x+(Number(d.amount)||0),0);
 const left=t.total-saved;
 const f=v=>Math.round(v).toLocaleString("fr-CA");
 const add=()=>{const v=parseFloat(String(amt).replace(",","."));if(!v)return;setDeposits(p=>[...p,{id:Date.now(),date,amount:Math.round(v*100)/100}].sort((a,b)=>String(b.date).localeCompare(String(a.date))));setAmt("");};
 const pct=t.total>0?Math.min(100,saved/t.total*100):100;
 return(<div style={{marginBottom:8}}>
  <SuiviHead n="wallet" color="#fbbf24" title="Compte impôt" sub={"Mis de côté "+f(saved)+" $ CA · "+(left>0?"reste "+f(left)+" "+CUR:"couvert ✓")} open={open} onClick={()=>setOpen(v=>!v)}/>
  {open&&<div style={SV_BODY}>
   <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6,marginBottom:12}}>
    {[["Impôt estimé",f(t.total)+" "+CUR,"#fbbf24"],["Mis de côté",f(saved)+" "+CUR,"#e5e7eb"],[left>0?"Reste":"D'avance",f(Math.abs(left))+" "+CUR,left>0?"#EF4444":"#22C55E"]].map(([l,v,c])=>(
     <div key={l} style={{padding:"10px 8px",borderRadius:10,background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.06)",textAlign:"center"}}>
      <div style={{fontSize:10.5,color:"#8b93a7",fontWeight:700}}>{l}</div>
      <div style={{fontSize:16,fontWeight:900,color:c,marginTop:2}}>{v}</div>
     </div>))}
   </div>
   <div style={{height:6,borderRadius:3,background:"rgba(255,255,255,.06)",overflow:"hidden",marginBottom:14}}><div style={{width:pct+"%",height:"100%",background:pct>=100?"#22C55E":"#fbbf24"}}/></div>
   <div style={{fontSize:12,fontWeight:700,color:"#8b93a7",marginBottom:6}}>Ajouter un dépôt (en $ CA)</div>
   <div style={{display:"flex",gap:6,marginBottom:12}}>
    <input type="number" inputMode="decimal" placeholder="2000" value={amt} onChange={e=>setAmt(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} style={{flex:1,minWidth:0,height:42,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:"#fff",fontSize:16,fontWeight:700,padding:"0 12px",colorScheme:"dark"}}/>
    <input type="date" value={date} onChange={e=>setDate(e.target.value)} style={{width:140,height:42,borderRadius:10,border:"1px solid #1F2937",background:"#0b1120",color:"#cbd5e1",fontSize:13,padding:"0 8px",colorScheme:"dark"}}/>
    <button onClick={add} disabled={!amt} style={{height:42,padding:"0 14px",borderRadius:10,border:"none",background:amt?"#fbbf24":"#374151",color:"#111",fontWeight:900,cursor:amt?"pointer":"default"}}>Ajouter</button>
   </div>
   {deposits.length===0?<div style={{fontSize:12.5,color:"#8b93a7",textAlign:"center",padding:8}}>Aucun dépôt.</div>:
    deposits.map(d=>(<div key={d.id} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 4px",borderTop:"1px solid rgba(255,255,255,.06)"}}>
     <span style={{flex:1,fontSize:13,color:"#cbd5e1"}}>{new Date(d.date+"T12:00:00").toLocaleDateString("fr-CA",{day:"numeric",month:"short",year:"numeric"})}</span>
     <span style={{fontSize:14,fontWeight:800,color:"#fbbf24"}}>{f(d.amount)} {CUR}</span>
     {del===d.id
      ?<button onClick={()=>{setDeposits(p=>p.filter(x=>x.id!==d.id));setDel(null);}} style={{padding:"5px 9px",borderRadius:8,border:"none",background:"#EF4444",color:"#fff",fontSize:11.5,fontWeight:800,cursor:"pointer"}}>Supprimer</button>
      :<button onClick={()=>setDel(d.id)} aria-label="Supprimer le dépôt" style={{padding:"5px 8px",borderRadius:8,border:"1px solid rgba(239,68,68,.25)",background:"transparent",color:"#EF4444",fontSize:12,cursor:"pointer"}}>✕</button>}
    </div>))}
   
  </div>}
 </div>);
}
// ── Paris en double (même joueur, ligne, map, cote, mise, bookmaker, date) ──
export function BetDupes({bets,setBets,showToast}){
 const [open,setOpen]=useState(false);
 const groups=useMemo(()=>{if(!open)return [];const m={};
  bets.forEach(b=>{if(!b||b.id==null)return;const k=[String(b.player||"").toLowerCase(),b.description,b.overUnder,b.mapTag||"",Number(b.odds),Number(b.stake),b.bookmaker||"",String(b.datetime||"").slice(0,16),b.game].join("|");(m[k]=m[k]||[]).push(b);});
  return Object.values(m).filter(g=>g.length>1);},[bets,open]);
 const extra=groups.reduce((t,g)=>t+g.length-1,0);
 const [exp,setExp]=useState(null);
 const fix=list=>{const del=[];list.forEach(g=>{const keep=[...g].sort((a,z)=>Number(a.id)-Number(z.id))[0];g.forEach(b=>{if(b!==keep)del.push(String(b.id));});});
  if(!del.length)return;if(!window.confirm(del.length+" doublon(s) vont aller à la corbeille (récupérables). Continuer ?"))return;
  const ds=new Set(del);setBets(prev=>prev.filter(b=>!ds.has(String(b.id))));supaDeleteManyBets(del).catch(()=>{});showToast&&showToast(del.length+" doublon(s) supprimé(s) ✓","#22C55E");};
 return(<div style={{marginBottom:8}}>
  <SuiviHead n="warn" color="#F59E0B" title="Paris en double" sub={open?(extra?extra+" doublon(s) trouvé(s)":"Aucun doublon"):null} open={open} onClick={()=>setOpen(v=>!v)}/>
  {open&&<div style={SV_BODY}>
   {!groups.length?<div style={{fontSize:13,color:"#8b93a7",textAlign:"center",padding:10}}>Aucun pari en double ✓</div>:<>
    <button onClick={()=>fix(groups)} style={{width:"100%",height:42,borderRadius:12,border:"none",background:"#F59E0B",color:"#111",fontWeight:900,fontSize:14,cursor:"pointer",marginBottom:10}}>Supprimer les {extra} doublon(s) (garder 1 de chaque)</button>
    {groups.map(g=>{const b=g[0];const gk=g.map(x=>x.id).join();const isX=exp===gk;return(<div key={gk} style={{borderTop:"1px solid rgba(255,255,255,.06)"}}><div onClick={()=>setExp(isX?null:gk)} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 4px",cursor:"pointer"}}>
     <GameLogo game={b.game} size={16}/><div style={{flex:1,minWidth:0}}><div style={{fontSize:13.5,fontWeight:700,color:"#e5e7eb"}}>{b.player} · {b.description} {b.mapTag?"· "+b.mapTag:""}</div>
     <div style={{fontSize:11.5,color:"#8b93a7"}}>{String(b.datetime||"").replace("T"," ").slice(0,16)} · @{b.odds} · {b.stake}$ · {b.bookmaker}</div></div>
     <span style={{fontSize:12,fontWeight:900,color:"#F59E0B"}}>×{g.length}</span>
     <button onClick={e=>{e.stopPropagation();fix([g]);}} style={{padding:"6px 10px",borderRadius:9,border:"1px solid rgba(245,158,11,.4)",background:"rgba(245,158,11,.1)",color:"#F59E0B",fontSize:12,fontWeight:800,cursor:"pointer"}}>Garder 1</button>
    </div>
    {isX&&<div style={{margin:"0 4px 10px",borderRadius:10,border:"1px solid rgba(255,255,255,.07)",overflow:"hidden"}}>
     {[...g].sort((a,z)=>Number(a.id)-Number(z.id)).map((x,k)=>{const sc=x.status==="won"?"#22C55E":x.status==="lost"?"#EF4444":"#93c5fd";return(
      <div key={x.id} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",borderTop:k?"1px solid rgba(255,255,255,.05)":"none",background:k?"transparent":"rgba(34,197,94,.05)"}}>
       <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:12.5,fontWeight:700,color:"#e5e7eb"}}>{x.player} · {x.description}{x.mapTag?" · "+x.mapTag:""}</div>
        <div style={{fontSize:11,color:"#8b93a7"}}>{String(x.datetime||"").replace("T"," ").slice(0,16)} · @{(+x.odds||0).toFixed(2)} · {x.stake}$ · {x.bookmaker}{x.tournament?" · "+x.tournament:""}</div>
        <div style={{fontSize:10,color:"#4b5563"}}>id {String(x.id)}{x.updatedAt?" · modifié "+new Date(Number(x.updatedAt)).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):""}</div>
       </div>
       <div style={{textAlign:"right"}}><div style={{fontSize:12,fontWeight:800,color:sc}}>{x.status==="won"?"Gagné":x.status==="lost"?"Perdu":"En cours"}</div>
        <div style={{fontSize:10,fontWeight:700,color:k?"#f59e0b":"#22C55E"}}>{k?"doublon":"gardé"}</div></div>
      </div>);})}
    </div>}
    </div>);})}
   </>}
  </div>}
 </div>);
}
