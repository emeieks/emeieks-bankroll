// Fiches club, tournoi, effectifs et logos
import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { GAME_CFG, LEAGUES_BY_GAME, PICK5_ROLES, VAL_ROLE_C } from "../donnees/reglages.js";
import { GNORM, cutNorm, fmtM, localYMD, normalizeRole, psAgg } from "../logique/calculs.js";
import { SUPA_KEY, SUPA_URL, cloudDb } from "../donnees/supabase.js";
import { _CUSTOM_CLUBS, _GLOBAL_MEDIA_STORE, definir__GLOBAL_MEDIA_STORE, supaDeletePlayer, supaUploadPhoto,
  supaUploadPhotoFromUrl, supaUpsertPlayer } from "../donnees/photos.js";
import { GameLogo, Ic, SV, SV_BODY, SuiviHead } from "../composants/base.jsx";
import { Avatar, LeagueLogo, TwinMark, _MEDIA_TOUCH, applyMediaStore, capName, clubLeague, clubLogo, clubOfBet,
  effectiveTournament, money$, openClubSheet, openPlayerEditor, openPlayerSheet, pcol, teamColors, teamLogoOf,
  tourLogoSrc, tourOfBet, useLogoColor, useSetting } from "../composants/logos.jsx";
import { DOTA_POS, DOTA_POS_L, DotaPosIc, ROLE_OF, RoleIc, agentRole } from "../joueurs/roles.jsx";
import { ImageInput, clipboardImageToUrl, roleLine } from "../composants/saisie.jsx";
import { PlayerLinkSheet } from "../resultats/Resultats.jsx";
import { PlayerCard } from "../joueurs/CarteJoueur.jsx";

export let _LEAGUES_SEEN={};
export function leagueOptions(game){
 const base={LoL:["LCK","LPL","LEC","LCS","LCP","CBLOL"],Valorant:["VCT Americas","VCT EMEA","VCT Pacific","VCT China"],CS2:[],Dota2:[]}[game]||[];
 const out=[],seen=new Set();const add=n=>{if(!n)return;const k=n.toLowerCase().trim();if(seen.has(k))return;seen.add(k);out.push(n.trim());};
 base.forEach(add);(LEAGUES_BY_GAME[game]||[]).forEach(add);((_LEAGUES_SEEN||{})[game]||[]).forEach(add);
 ((_CUSTOM_CLUBS||{})[game]||[]).forEach(c=>add(c&&c.league));
 return out;
}
export function LeagueSelect({game,value,onChange,height=46}){
 const [open,setOpen]=useState(false);
 const opts=leagueOptions(game);
 const pick=v=>{onChange(v);setOpen(false);};
 return(<div style={{position:"relative"}}>
  <button type="button" onClick={()=>setOpen(o=>!o)} style={{width:"100%",height,borderRadius:12,border:"1px solid rgba(255,255,255,.1)",background:"#0b1120",color:value?"#fff":"#6b7489",fontSize:15,padding:"0 12px",fontFamily:"Inter,sans-serif",display:"flex",alignItems:"center",gap:10,cursor:"pointer",textAlign:"left",boxSizing:"border-box"}}>
   {value&&<LeagueLogo league={value} size={22}/>}<span style={{flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{value||"Choisir une ligue"}</span><Ic n={open?"up":"down"} s={14} c="#8b93a7"/>
  </button>
  {open&&<div style={{position:"absolute",left:0,right:0,top:height+4,zIndex:30,background:"#0f1524",border:"1px solid rgba(255,255,255,.12)",borderRadius:12,boxShadow:"0 14px 34px rgba(0,0,0,.6)",maxHeight:300,overflowY:"auto",padding:4}}>
   {opts.map(o=>{const on=(value||"").toLowerCase()===o.toLowerCase();return(<button key={o} type="button" onClick={()=>pick(o)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 10px",border:"none",borderRadius:9,background:on?"rgba(124,58,237,.18)":"transparent",color:"#fff",fontSize:14.5,fontWeight:on?800:600,cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
    <span style={{width:24,display:"flex",justifyContent:"center"}}><LeagueLogo league={o} size={20}/></span><span style={{flex:1}}>{o}</span>{on&&<Ic n="check" s={14} c="#a78bfa"/>}</button>);})}
   <div style={{height:1,background:"rgba(255,255,255,.07)",margin:"4px 6px"}}/>
   <button type="button" onClick={()=>{const v=window.prompt("Nouvelle ligue ("+game+")","");if(v&&v.trim())pick(v.trim());}} style={{width:"100%",padding:"10px",border:"none",borderRadius:9,background:"transparent",color:"#c4b5fd",fontSize:14,fontWeight:700,cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>+ Autre ligue…</button>
   {value&&<button type="button" onClick={()=>pick("")} style={{width:"100%",padding:"10px",border:"none",borderRadius:9,background:"transparent",color:"#EF4444",fontSize:14,fontWeight:700,cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>Aucune ligue</button>}
  </div>}
 </div>);
}
export function ClubEditSheet({team,game,logo:logo0,league:league0,onClose,onSave,showToast}){
 const [f,setF]=useState({name:team,logo:logo0||"",league:league0||""});
 const [saving,setSaving]=useState(false);
 const acc=(GAME_CFG[game]||{}).accent||"#A78BFA";
 const col=useLogoColor(f.logo||null,acc);
 useEffect(()=>{const k=e=>{if(e.key==="Escape")onClose();};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[onClose]);
 const L={fontSize:12,fontWeight:800,color:"#8b93a7",textTransform:"none",letterSpacing:0,margin:"16px 2px 6px"};
 const I={width:"100%",height:46,borderRadius:12,border:"1px solid rgba(255,255,255,.1)",background:"#0b1120",color:"#fff",fontSize:15,padding:"0 14px",fontFamily:"Inter,sans-serif",outline:"none",boxSizing:"border-box"};
 const dirty=f.name.trim()!==team||f.logo!==(logo0||"")||f.league.trim()!==(league0||"");
 const save=async()=>{if(!f.name.trim())return showToast&&showToast("Nom requis","#EF4444");setSaving(true);try{await onSave({name:f.name.trim(),logo:f.logo,league:f.league.trim()});}catch(e){showToast&&showToast("Erreur : "+((e&&e.message)||e).slice(0,60),"#EF4444");}setSaving(false);};
 const big=(f.name||team).toUpperCase();
 return(<div onClick={onClose} style={{position:"fixed",inset:0,zIndex:470,background:"rgba(0,0,0,.75)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",overflowY:"auto"}}>
  <style>{".bottom-nav{display:none!important}.view-enter{animation:none!important;transform:none!important}"}</style>
  <div onClick={e=>e.stopPropagation()} style={{maxWidth:760,margin:"0 auto",minHeight:"100%",background:"#0B1220"}}>
   <div style={{position:"relative",overflow:"hidden",containerType:"inline-size",padding:"56px 18px 22px",background:"radial-gradient(120% 140% at 85% 0%,"+col+"55,rgba(11,18,32,0) 60%),linear-gradient(180deg,#101a33,#0b1220)",borderBottom:"3px solid "+col}}>
    <div aria-hidden="true" style={{position:"absolute",left:"2%",top:"50%",transform:"translateY(-50%)",fontSize:"min(110px, calc(96cqw / "+Math.max(4,big.length)*0.62+"))",fontWeight:900,whiteSpace:"nowrap",color:"transparent",WebkitTextStroke:"1.5px "+col+"55",pointerEvents:"none"}}>{big}</div>
    <button onClick={onClose} aria-label="Fermer" style={{position:"absolute",left:14,top:12,width:40,height:40,borderRadius:20,border:"none",background:"rgba(0,0,0,.4)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={18} w={2.6}/></button>
    <div style={{position:"relative",display:"flex",alignItems:"center",gap:18}}>
     {f.logo?<img src={f.logo} alt="" style={{width:"clamp(72px,20vw,110px)",height:"clamp(72px,20vw,110px)",objectFit:"contain",filter:"drop-shadow(0 6px 18px rgba(0,0,0,.5))"}}/>
      :<div style={{width:90,height:90,borderRadius:22,background:col,display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,fontWeight:900,color:"#fff"}}>{(f.name||"?").slice(0,3).toUpperCase()}</div>}
     <div style={{minWidth:0}}>
      <div style={{fontSize:"clamp(26px,7vw,44px)",fontWeight:900,color:"#fff",lineHeight:1.05}}>{f.name||team}</div>
      <div style={{display:"flex",alignItems:"center",gap:8,marginTop:8,fontSize:15,fontWeight:700,color:"#cbd5e1"}}><GameLogo game={game} size={18}/><span style={{color:acc}}>{game}</span>{f.league&&<><span style={{color:"#5b6478"}}>•</span><span>{f.league}</span></>}</div>
     </div>
    </div>
   </div>
   <div style={{padding:"4px 16px 40px"}}>
    <div style={L}>Nom du club</div>
    <input style={I} value={f.name} onChange={e=>setF(x=>({...x,name:e.target.value}))}/>
    {f.name.trim()!==team&&<div style={{fontSize:12,color:"#8b93a7",margin:"6px 2px 0"}}>Les joueurs et les paris de « {team} » passeront sous « {f.name.trim()||"…"} ».</div>}
    <div style={L}>Ligue</div>
    <LeagueSelect game={game} value={f.league} onChange={v=>setF(x=>({...x,league:v}))}/>
    <div style={L}>Logo</div>
    <ImageInput value={f.logo} onChange={v=>setF(x=>({...x,logo:v}))} folder="teams" size={40} radius="10px" placeholder="URL ou fichier…" showToast={showToast}/>
    <button onClick={save} disabled={!dirty||saving} style={{width:"100%",height:50,marginTop:22,borderRadius:14,border:"none",background:dirty?"linear-gradient(135deg,#7C3AED,#3B82F6)":"rgba(255,255,255,.06)",color:dirty?"#fff":"#6b7280",fontSize:15,fontWeight:800,cursor:dirty?"pointer":"default",fontFamily:"Inter,sans-serif"}}>{saving?"Enregistrement…":"Enregistrer"}</button>
   </div>
  </div>
 </div>);
}

export function TourEditSheet({t,mediaStore,setMediaStore,tourneyCal,setTourneyCal,showToast,onClose}){
 const key="tourney_"+t.game+"_"+t.name;
 const cal=(tourneyCal||[]).find(c=>c.game===t.game&&c.name===t.name);
 const [url,setUrl]=useState("");const [busy,setBusy]=useState(false);
 const [start,setStart]=useState(cal?String(cal.start||"").slice(0,10):"");const [end,setEnd]=useState(cal?String(cal.end||"").slice(0,10):"");
 const fileRef=useRef(null);
 const logo=mediaStore[key]||tourLogoSrc(t.name);
 const setLogo=v=>{const s={..._GLOBAL_MEDIA_STORE,...mediaStore};if(v)s[key]=v;else delete s[key];definir__GLOBAL_MEDIA_STORE(s);setMediaStore(s);try{applyMediaStore(s);}catch(e){}};
 const saveUrl=async()=>{let u=url.trim();if(!u)return;setBusy(true);try{if(u.startsWith("http")&&!u.includes("/storage/v1/object/public/"))u=await supaUploadPhotoFromUrl(u,"tourneys");}catch(e){}setLogo(u);setUrl("");setBusy(false);showToast("Logo mis à jour ✓","#22C55E");};
 const onFile=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;setBusy(true);try{const u=await supaUploadPhoto(f,"tourneys");setLogo(u);showToast("Logo mis à jour ✓","#22C55E");}catch(err){showToast("Erreur upload : "+(err.message||err),"#EF4444");}setBusy(false);e.target.value="";};
 const saveDates=()=>{setTourneyCal(prev=>{const l=[...(prev||[])];const i=l.findIndex(c=>c.game===t.game&&c.name===t.name);
  if(!start&&!end){if(i>=0)l.splice(i,1);}else if(i>=0)l[i]={...l[i],start,end};else l.push({id:Date.now(),name:t.name,game:t.game,start,end});
  return l.sort((a,b)=>String(a.start).localeCompare(String(b.start)));});showToast("Dates enregistrées ✓","#22C55E");};
 const inp={width:"100%",boxSizing:"border-box",height:44,padding:"0 12px",borderRadius:11,border:"1px solid #1F2937",background:"#0B1220",color:"#E5E7EB",fontSize:14.5,outline:"none",fontFamily:"Inter,sans-serif",colorScheme:"dark"};
 const btn=(bg,c)=>({height:44,padding:"0 14px",borderRadius:11,border:"none",background:bg,color:c,fontWeight:800,fontSize:13.5,cursor:"pointer",fontFamily:"Inter,sans-serif"});
 return <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:520,background:"rgba(0,0,0,.75)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,background:"#111827",borderRadius:"20px 20px 0 0",padding:"16px 16px calc(100px + env(safe-area-inset-bottom))",maxHeight:"88vh",overflowY:"auto",fontFamily:"Inter,system-ui,sans-serif"}}>
   <div style={{display:"flex",alignItems:"center",gap:12}}>
    <span style={{width:56,height:56,borderRadius:12,background:"#0B1220",display:"flex",alignItems:"center",justifyContent:"center"}}>{logo?<img src={String(logo).replace("__FAILED__","")} alt="" style={{width:44,height:44,objectFit:"contain"}}/>:<span style={{fontWeight:800,color:"#6B7280"}}>{t.name.slice(0,3).toUpperCase()}</span>}</span>
    <div style={{flex:1,minWidth:0}}><div style={{fontSize:18,fontWeight:900,color:"#fff"}}>{t.name}</div><div style={{fontSize:12,color:"#9CA3AF",display:"flex",alignItems:"center",gap:5}}><GameLogo game={t.game} size={12}/>{t.game}{t.n?" · "+t.n+" paris":""}</div></div>
    <button onClick={onClose} style={{width:34,height:34,borderRadius:17,border:"none",background:"rgba(255,255,255,.07)",color:"#fff",cursor:"pointer"}}>✕</button>
   </div>
   <div style={{fontSize:12,fontWeight:800,color:"#9CA3AF",textTransform:"none",letterSpacing:0,margin:"18px 0 8px"}}>Logo</div>
   <div style={{display:"flex",gap:8}}><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="Coller l'URL de l'image" style={inp}/><button disabled={busy||!url} onClick={saveUrl} style={btn("#7C3AED","#fff")}>{busy?"…":"OK"}</button></div>
   <div style={{display:"flex",gap:8,marginTop:8}}>
    <button onClick={()=>fileRef.current&&fileRef.current.click()} style={{...btn("rgba(124,58,237,.15)","#DDD6FE"),flex:1}}>Choisir une photo</button>
    {mediaStore[key]&&<button onClick={()=>{setLogo(null);showToast("Logo retiré","#EF4444");}} style={btn("rgba(239,68,68,.12)","#EF4444")}>Retirer</button>}
    <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{display:"none"}}/>
   </div>
   <div style={{fontSize:12,fontWeight:800,color:"#9CA3AF",textTransform:"none",letterSpacing:0,margin:"18px 0 8px"}}>Dates du tournoi</div>
   <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
    <label><div style={{fontSize:11,color:"#6B7280",marginBottom:4}}>Début</div><input type="date" value={start} onChange={e=>setStart(e.target.value)} style={inp}/></label>
    <label><div style={{fontSize:11,color:"#6B7280",marginBottom:4}}>Fin</div><input type="date" value={end} min={start||undefined} onChange={e=>setEnd(e.target.value)} style={inp}/></label>
   </div>
   <button onClick={saveDates} style={{...btn("linear-gradient(135deg,#7C3AED,#3B82F6)","#fff"),width:"100%",marginTop:12,height:48}}>Enregistrer les dates</button>
  </div>
 </div>;
}
export function pick5Score(p,q){const n=cutNorm(p.name),k=cutNorm(q);if(!k)return 0;if(n===k)return 100;if(n.startsWith(k))return 80-n.length*.1;if(n.includes(k))return 60-n.length*.1;
 let i=0;for(const ch of n){if(ch===k[i])i++;if(i===k.length)break;}return i===k.length?30-n.length*.1:0;}
export function RosterPick5({team,game,league,players,teamLogos,onClose,onSave}){
 const pf=p=>p&&(p.photo_url||p.avatar_url||p.photo||"");
 const init=useMemo(()=>{const o={};const cur=Object.values(players||{}).filter(p=>p&&p.team===team&&p.game===game);
  PICK5_ROLES.forEach(([r])=>{const x=cur.find(p=>String(normalizeRole(p.role||"","LoL")||p.role||"").toLowerCase().startsWith(r.toLowerCase().slice(0,3))||String(p.role||"").toLowerCase()===r.toLowerCase());o[r]=x||null;});return o;},[]);
 const [slots,setSlots]=useState(init);const [cur,setCur]=useState(()=>(PICK5_ROLES.find(([r])=>!init[r])||PICK5_ROLES[0])[0]);const [q,setQ]=useState("");const [busy,setBusy]=useState(false);
 const used=new Set(Object.values(slots).filter(Boolean).map(p=>cutNorm(p.name)));
 const res=useMemo(()=>{if(!q.trim())return [];return Object.values(players||{}).filter(p=>p&&p.game===game&&!/coach|analy|manager|staff/i.test(String(p.role||""))).map(p=>({p,s:pick5Score(p,q)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,8).map(x=>x.p);},[q,players,game]);
 const slotOf=p=>{const r=String(normalizeRole(p.role||"","LoL")||p.role||"").toLowerCase();const m=PICK5_ROLES.find(([k,lab,ic])=>r===k.toLowerCase()||r===lab.toLowerCase()||r===ic.toLowerCase()||r.startsWith(k.toLowerCase().slice(0,3))||(k==="ADC"&&/^(bot|adc|ad carry)/.test(r))||(k==="Support"&&/^sup/.test(r))||(k==="Jungle"&&/^(jgl|jun)/.test(r)));return m?m[0]:null;};
 const choose=p=>{setSlots(o=>{const n={...o};Object.keys(n).forEach(r=>{if(n[r]&&cutNorm(n[r].name)===cutNorm(p.name))n[r]=null;});const r=slotOf(p)||PICK5_ROLES.map(x=>x[0]).find(k=>!n[k])||PICK5_ROLES[0][0];n[r]=p;return n;});setQ("");};
 const changed=PICK5_ROLES.some(([r])=>(slots[r]&&slots[r].name)!==(init[r]&&init[r].name));
 const Av=({p,size})=>{const u=pf(p);return u?<img src={u} alt="" style={{width:size,height:size,borderRadius:"50%",objectFit:"cover",flexShrink:0,background:"#111827"}}/>:<span style={{width:size,height:size,borderRadius:"50%",flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",background:"#1f2937",color:"#9ca3af",fontWeight:800,fontSize:size*.4}}>{p?String(p.name||"?").slice(0,1).toUpperCase():""}</span>;};
 return <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:9999,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,maxHeight:"92vh",overflowY:"auto",background:"#0f1524",borderRadius:"20px 20px 0 0",border:"1px solid rgba(255,255,255,.08)",padding:"16px 14px 22px",fontFamily:"Inter,sans-serif"}}>
   <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}><b style={{flex:1,fontSize:17,color:"#fff"}}>Effectif · {team}</b><button onClick={onClose} aria-label="Fermer" style={{background:"none",border:"none",color:"#9ca3af",fontSize:20,cursor:"pointer"}}>✕</button></div>
   <div style={{display:"grid",gap:6,marginBottom:12}}>{PICK5_ROLES.map(([r,lab,ic])=>{const p=slots[r];const on=cur===r;return <div key={r} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:12,border:"1.5px solid rgba(255,255,255,.07)",background:"#0b1120"}}>
     <span style={{width:22,display:"inline-flex",justifyContent:"center"}}><RoleIc r={ic} s={18}/></span>
     {p?<Av p={p} size={34}/>:<span style={{width:34,height:34,borderRadius:"50%",border:"1.5px dashed rgba(255,255,255,.2)",flexShrink:0}}/>}
     <span style={{flex:1,minWidth:0}}><b style={{display:"block",fontSize:14.5,color:p?"#fff":"#6b7280"}}>{p?p.name:lab+" — vide"}</b>{p&&p.team&&p.team!==team&&<span style={{fontSize:11,color:"#F59E0B"}}>vient de {p.team}</span>}{p&&!p.team&&<span style={{fontSize:11,color:"#9ca3af"}}>FA</span>}</span>
     
     {p&&<button onClick={e=>{e.stopPropagation();setSlots(o=>({...o,[r]:null}));}} aria-label={"Vider "+lab} style={{background:"none",border:"none",color:"#6b7280",fontSize:16,cursor:"pointer"}}>✕</button>}</div>;})}</div>
   <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher un joueur" style={{width:"100%",boxSizing:"border-box",height:44,borderRadius:12,border:"1px solid rgba(255,255,255,.12)",background:"#0b1120",color:"#fff",fontSize:15,padding:"0 14px",marginBottom:6}}/>
   {res.map(p=>{const lg=clubLogo(p.team,p.game,teamLogos,players);const u=used.has(cutNorm(p.name));return <button key={p.id||p.name} onClick={()=>choose(p)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"8px 10px",border:"none",borderBottom:"1px solid rgba(255,255,255,.05)",background:"transparent",color:"#e5e7eb",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
     <Av p={p} size={36}/><span style={{flex:1,minWidth:0}}><b style={{display:"block",fontSize:14.5}}>{p.name}</b><span style={{fontSize:11.5,color:"#9ca3af"}}>{p.team||"FA"}{p.role?" · "+p.role:""}{u?" · déjà dans l'effectif":""}</span></span>
     {lg&&<img src={lg} alt="" style={{width:22,height:22,objectFit:"contain"}}/>}</button>;})}
   {q.trim()&&!res.length&&<div style={{padding:10,color:"#6b7280",fontSize:13}}>Aucun joueur trouvé</div>}
   <button disabled={!changed||busy} onClick={async()=>{setBusy(true);try{await onSave(slots,init);onClose();}catch(e){}setBusy(false);}} style={{width:"100%",height:48,marginTop:12,borderRadius:14,border:"none",background:changed?"#7c3aed":"#1f2937",color:changed?"#fff":"#6b7280",fontWeight:900,fontSize:15,cursor:changed?"pointer":"default"}}>{busy?"Enregistrement…":"Sauvegarder les modifs"}</button>
  </div></div>;}
export const RosterEditor=memo(function RosterEditor({players,setPlayers,allPlayers,bets=[],customClubs={},setCustomClubs,rosterOpen,setRosterOpen,rosterGame,setRosterGame,rosterLeague,setRosterLeague,rosterTeam,setRosterTeam,editP,setEditP,editPForm,setEditPForm,editPPhotoUrl,setEditPPhotoUrl,editPSaving,setEditPSaving,editTeam,setEditTeam,teamLogoUrl,setTeamLogoUrl,teamLogoSaving,setTeamLogoSaving,rosterHierarchy,showToast,teamLogos={},setTeamLogos,setBets,supaPushBets,mediaStore={},setMediaStore,tourneyCal=[],setTourneyCal,savedTourneys={}}){
 // Changement de club : les anciens paris du joueur gardent son ancien club (stats et bankroll passées inchangées)
 const [slotPick,setSlotPick]=useState(null);
 // Valorant : rôle joué d'après les agents des scoreboards (player_results.champion), dès 5 maps
 const [valRoles,setValRoles]=useState(null);
 useEffect(()=>{if(rosterGame!=="Valorant"||valRoles)return;let ok=true;cloudDb("player_results?game=eq.Valorant&champion=not.is.null&select=pkey,champion&limit=50000").then(rows=>{if(!ok)return;const M={};(rows||[]).forEach(r=>{const ro=agentRole(r.champion);if(!ro)return;const o=M[r.pkey]=M[r.pkey]||{n:0,c:{}};o.n++;o.c[ro]=(o.c[ro]||0)+1;});setValRoles(M);}).catch(()=>setValRoles({}));return()=>{ok=false;};},[rosterGame]);
 const fillSlot=async(nm)=>{const sp=slotPick;if(!sp)return;setSlotPick(null);
  const G=GNORM(sp.game);const pl=Object.values(allPlayers||players||{}).find(x=>x&&x.name===nm&&GNORM(x.game)===G);if(!pl)return;
  const role=G==="Dota2"?DOTA_POS_L[sp.slot]:({TOP:"Top",JGL:"Jungle",MID:"Mid",ADC:"ADC",SUP:"Support"})[sp.slot];
  freezeTeam(pl,sp.team);const lg=sp.league&&sp.league!=="(Sans ligue)"?sp.league:pl.league;const u={...pl,team:sp.team,role,league:lg};
  setPlayers(prev=>{const n={...prev};const key=Object.keys(n).find(x=>n[x]&&n[x].id===pl.id)||(pl.name||"").toLowerCase();n[key]={...n[key],...u};return n;});
  try{await supaUpsertPlayer(u);showToast&&showToast(pl.name+" → "+sp.team+" · "+role,"#22C55E");}catch(e){showToast&&showToast("Erreur enregistrement","#EF4444");}};
 const freezeTeam=(p,newTeam)=>{if(!p||!p.team||p.team===newTeam||!setBets)return;const k=(p.name||"").toLowerCase().trim();const ch=[];setBets(prev=>prev.map(b=>{if((b.player||"").toLowerCase().trim()===k&&b.game===p.game&&(!b.team||b.team==="?")){const nb={...b,team:p.team};ch.push(nb);return nb;}return b;}));setTimeout(()=>{if(ch.length&&supaPushBets)supaPushBets(ch).catch(()=>{});},0);
  const today=localYMD(new Date());
  cloudDb("player_teams?player=ilike."+encodeURIComponent(p.name)+"&game=eq."+encodeURIComponent(p.game)+"&date_to=is.null",{method:"PATCH",prefer:"return=minimal",body:{date_to:today}})
   .then(()=>newTeam?cloudDb("player_teams",{method:"POST",prefer:"return=minimal",body:[{player:p.name,game:p.game,team:newTeam,date_from:today}]}):null).catch(()=>{});};
 const [tourEdit,setTourEdit]=useState(null);
 const GAMES_R=["CS2","LoL","Dota2","Valorant"];
 const accent="#A78BFA";
 const [searchQ,setSearchQ]=useState("");
 const [clubEdit,setClubEdit]=useState(null);const [mine,setMine]=useState(null);const [pick5,setPick5]=useState(null);
 // enregistre l'effectif choisi : chaque joueur → ce club + son poste ; ceux retirés d'une case → FA (l'historique des paris garde l'ancienne équipe)
 const savePick5=async(slots,init)=>{const {team,game,league}=pick5;const ups=[];
  Object.entries(slots).forEach(([r,p])=>{if(!p)return;if(p.team!==team||p.role!==r||(league&&p.league!==league)){if(p.team!==team)freezeTeam(p,team);ups.push({...p,team,role:r,...(league?{league}:{})});}});
  const kept=new Set(Object.values(slots).filter(Boolean).map(p=>cutNorm(p.name)));
  Object.values(init).forEach(p=>{if(p&&!kept.has(cutNorm(p.name))){freezeTeam(p,"");ups.push({...p,team:""});}});
  try{for(const u of ups)await supaUpsertPlayer(u);
   setPlayers(prev=>{const n={...prev};ups.forEach(u=>{n[(u.name||"").toLowerCase().trim()]={...u};});return n;});showToast("✓ Effectif "+team+" enregistré ("+ups.length+" joueur"+(ups.length>1?"s":"")+")","#22C55E");}
  catch(e){showToast("Erreur : "+((e&&e.message)||e),"#EF4444");throw e;}};
 const saveClub=async({name,logo,league})=>{
  const {team,game}=clubEdit;const h={"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json"};
  let url=logo||"";
  if(url&&url.startsWith("http")&&!url.includes("/storage/v1/object/public/")){try{url=await supaUploadPhotoFromUrl(url,"teams");}catch(e){}}
  const body={team:name,league:league||null,team_logo_url:url||null};
  const r=await fetch(SUPA_URL+"/rest/v1/players?team=eq."+encodeURIComponent(team)+"&game=eq."+encodeURIComponent(game),{method:"PATCH",headers:h,body:JSON.stringify(body)});
  if(!r.ok)throw new Error("Supabase "+r.status);
  setPlayers(prev=>{const n={...prev};Object.keys(n).forEach(k=>{const p=n[k];if(p&&p.team===team&&p.game===game)n[k]={...p,team:name,league:league||p.league||"",team_logo_url:url||null};});return n;});
  if(setTeamLogos)setTeamLogos(prev=>{const n={...prev};delete n[team+"__"+game];if(url)n[name+"__"+game]=url;return n;});
  if(setCustomClubs)setCustomClubs(prev=>{const cl=(prev||{})[game]||[];if(!cl.some(c=>c.name===team))return prev;return {...prev,[game]:cl.map(c=>c.name===team?{...c,name,league,logoUrl:url}:c)};});
  if(name!==team&&setBets)setBets(prev=>prev.map(b=>b.game===game&&b.team===team?{...b,team:name}:b));
  if(league)window.dispatchEvent(new CustomEvent("emeieks-club-league",{detail:{team:name,game,league}}));
  if(rosterTeam===team&&setRosterTeam)setRosterTeam(name);
  showToast(name+" enregistré","#22C55E");setClubEdit(null);
 };
 const [secOpen,setSecOpen]=useState(()=>{try{return localStorage.getItem("emeieks_roster_open")!=="0";}catch(e){return true;}});
 useEffect(()=>{try{localStorage.setItem("emeieks_roster_open",secOpen?"1":"0");}catch(e){}},[secOpen]);
 const [sortMode,setSortMode]=useState(""); // "asc" | "desc" | ""
 const [clubRanks]=useSetting("club_ranks");const [rkSort,setRkSort]=useState(true);
 const [filterNoPhoto,setFilterNoPhoto]=useState(false);
 const [filterNoLogo,setFilterNoLogo]=useState(false);
 const [addToTeam,setAddToTeam]=useState(null); // {team, league, game}
 const [addSearch,setAddSearch]=useState("");
 const [teamSearchQ,setTeamSearchQ]=useState("");
 const [teamSuggestions,setTeamSuggestions]=useState([]);

 const openEdit=p=>openPlayerEditor(p.name);
 const quickTeamLogo=async(team,game)=>{
  try{
   showToast("Envoi du logo…","#A78BFA");
   const url=await clipboardImageToUrl("teams");
   setTeamLogos(prev=>({...prev,[team+"__"+game]:url}));
   await fetch(SUPA_URL+"/rest/v1/players?team=eq."+encodeURIComponent(team)+"&game=eq."+encodeURIComponent(game),{method:"PATCH",headers:{"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json"},body:JSON.stringify({team_logo_url:url})});
   setPlayers(prev=>{const n={...prev};Object.keys(n).forEach(k=>{if(n[k].team===team&&n[k].game===game)n[k]={...n[k],team_logo_url:url};});return n;});
   showToast("Logo de "+team+" remplacé","#22C55E");
  }catch(e){showToast((e&&e.message)||"Collage impossible","#EF4444");}
 };
 const quickPlayerPhoto=async(p)=>{
  try{
   showToast("Envoi de la photo…","#A78BFA");
   const url=await clipboardImageToUrl("players");
   await fetch(SUPA_URL+"/rest/v1/players?id=eq."+encodeURIComponent(p.id),{method:"PATCH",headers:{"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json"},body:JSON.stringify({photo_url:url,avatar_url:url})});
   setPlayers(prev=>{const n={...prev};const k=(p.name||"").toLowerCase().trim();if(n[k])n[k]={...n[k],photo_url:url,avatar_url:url};return n;});
   showToast("Photo de "+p.name+" remplacée","#22C55E");
  }catch(e){showToast((e&&e.message)||"Collage impossible","#EF4444");}
 };
 const closeEdit=()=>{setEditP(null);setEditPForm({});setEditPPhotoUrl("");setTeamSearchQ("");setTeamSuggestions([]);};

 const deletePlayer=async(p)=>{
  if(!window.confirm("Supprimer "+p.name+" ?"))return;
  try{
   if(p.id)await supaDeletePlayer(p.id);
   setPlayers(prev=>{const n={...prev};delete n[(p.name||"").toLowerCase().trim()];return n;});
   showToast(p.name+" supprimé","#EF4444");
   if(editP&&editP.id===p.id)closeEdit();
  }catch(e){showToast("Erreur suppression: "+e.message,"#EF4444");}
 };

 const deleteTeam=async(team,game,tPlayers)=>{
  if(!window.confirm(tPlayers.length?"Supprimer le club "+team+" et ses "+tPlayers.length+" joueurs ?":"Supprimer le club "+team+" ?"))return;
  try{
   for(const p of tPlayers){if(p.id)await supaDeletePlayer(p.id);}
   setPlayers(prev=>{
    const n={...prev};
    tPlayers.forEach(p=>delete n[p.name.toLowerCase().trim()]);
    return n;
   });
   if(setCustomClubs)setCustomClubs(prev=>{const cl=(prev||{})[game]||[];if(!cl.some(c=>(c.name||"").toLowerCase()===team.toLowerCase()))return prev;return {...prev,[game]:cl.filter(c=>(c.name||"").toLowerCase()!==team.toLowerCase())};});
   if(setTeamLogos)setTeamLogos(prev=>{const k=team+"__"+game;if(!(k in (prev||{})))return prev;const n={...prev};delete n[k];try{localStorage.setItem("v7_team_logos",JSON.stringify(n));}catch(e){}return n;});
   cloudDb("teams?name=eq."+encodeURIComponent(team)+"&game=eq."+encodeURIComponent(game),{method:"DELETE"}).catch(()=>{});
   setRosterTeam(null);
   showToast(team+" supprimé","#EF4444");
  }catch(e){showToast("Erreur: "+e.message,"#EF4444");}
 };

 const savePlayer=async()=>{
  if(!editP)return;
  setEditPSaving(true);
  try{
   freezeTeam(editP,editPForm.team||"");
   const data={...editP,...editPForm,photo_url:editPPhotoUrl||editP.photo_url||null,avatar_url:editPPhotoUrl||editP.avatar_url||null};
   // Always resolve fresh id from players state (editP may be stale after creation)
   const freshKey=(editPForm.name||editP.name||"").toLowerCase().trim();
   const freshGame=editPForm.game||editP.game||"LoL";
   const fresh=Object.values(players).find(p=>(p.name||"").toLowerCase().trim()===freshKey&&p.game===freshGame&&p.id);
   if(fresh)data.id=fresh.id;
   // Upload photo permanently to Supabase Storage
   const _rawUrl=(data.photo_url||"").replace('__FAILED__','');
   if(_rawUrl&&_rawUrl.startsWith('http')&&!_rawUrl.includes('/storage/v1/object/public/')){
    try{
     const permUrl=await supaUploadPhotoFromUrl(_rawUrl,'players');
     if(permUrl===_rawUrl){data.photo_url='__FAILED__'+_rawUrl;data.avatar_url='__FAILED__'+_rawUrl;}
     else{data.photo_url=permUrl;data.avatar_url=permUrl;}
    }catch(e){data.photo_url='__FAILED__'+_rawUrl;data.avatar_url='__FAILED__'+_rawUrl;}
   }
   const result=await supaUpsertPlayer(data);
   if(result&&result.id)data.id=result.id;
   const oldName=editP.name||"";
   const newName=editPForm.name||editP.name||"";
   setPlayers(prev=>{
    const key=newName.toLowerCase().trim();
    const n={...prev};
    const oldKey=oldName.toLowerCase().trim();
    if(oldKey!==key)delete n[oldKey];
    n[key]={...data,id:editP.id};
    return n;
   });
   // Rename player in all bets if name changed
   if(oldName&&newName&&oldName.toLowerCase().trim()!==newName.toLowerCase().trim()){
    setBets(prev=>{
     const updated=prev.map(b=>b.player===oldName?{...b,player:newName,updatedAt:Date.now()}:b);
     const changed=updated.filter(b=>b.player===newName&&prev.find(p=>p.id===b.id&&p.player===oldName));
     if(changed.length>0)setTimeout(()=>supaPushBets(changed).catch(()=>{}),0);
     return updated;
    });
    showToast("Joueur renommé: "+oldName+" → "+newName,"#22C55E");
   } else {
    showToast("Joueur mis à jour ","#22C55E");
   }
   closeEdit();
  }catch(e){showToast("Erreur: "+e.message,"#EF4444");}
  setEditPSaving(false);
 };

 const saveTeamLogo=async()=>{
  if(!editTeam)return;
  setTeamLogoSaving(true);
  try{
   const key=editTeam.team+"__"+editTeam.game;
   let url=teamLogoUrl||"";
   // 1. Save to localStorage immediately
   setTeamLogos(prev=>{
    const updated={...prev,[key]:url};
    try{localStorage.setItem("v7_team_logos",JSON.stringify(updated));}catch(e){}
    return updated;
   });
   // 2. Upload logo to Supabase Storage if external URL
   let finalUrl=url;
   if(url&&url.startsWith('http')&&!url.includes('/storage/v1/object/public/')){
    try{finalUrl=await supaUploadPhotoFromUrl(url,'teams');}catch(e){finalUrl=url;}
   }
   // 3. PATCH team_logo_url directly on all players of this team in Supabase
   const h={"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json"};
   await fetch(SUPA_URL+"/rest/v1/players?team=eq."+encodeURIComponent(editTeam.team)+"&game=eq."+encodeURIComponent(editTeam.game),
    {method:"PATCH",headers:h,body:JSON.stringify({team_logo_url:finalUrl||null})}).catch(e=>console.warn(e));
   url=finalUrl;
   // 4. Update local players state so it reflects immediately
   setPlayers(prev=>{
    const n={...prev};
    Object.keys(n).forEach(k=>{
     if(n[k].team===editTeam.team&&n[k].game===editTeam.game){
      n[k]={...n[k],team_logo_url:url};
     }
    });
    return n;
   });
   showToast("Logo mis à jour ","#22C55E");
   setEditTeam(null);
   setTeamLogoUrl("");
  }catch(e){console.error("saveTeamLogo error:",e);showToast("Erreur: "+e.message,"#EF4444");}
  setTeamLogoSaving(false);
 };

 // All unique teams for autocomplete
 

 

 // Search filter: match player name or team name
 const searchLower=searchQ.toLowerCase();
 const filteredPlayerKeys=searchQ.length>0
  ? Object.keys(players).filter(k=>{
     const p=players[k];
     if(rosterGame&&p.game!==rosterGame)return false;
     return (p.name||"").toLowerCase().includes(searchLower)||(p.team||"").toLowerCase().includes(searchLower);
    })
  : null;

 const cardStyle={background:"rgba(10,12,28,.99)",border:"1px solid rgba(255,255,255,.07)",borderRadius:13,overflow:"hidden",marginBottom:8};
 const inputStyle={width:"100%",background:"#111827",border:"1px solid #374151",borderRadius:6,padding:"5px 8px",color:"#E5E7EB",fontSize:11,fontFamily:"Inter,sans-serif",boxSizing:"border-box"};

 return(
  <div style={{marginBottom:8}}>
   {slotPick&&<PlayerLinkSheet game={slotPick.game} name="" team={slotPick.team} players={allPlayers||players} onPick={fillSlot} onClose={()=>setSlotPick(null)}/>}
   {pick5&&<RosterPick5 team={pick5.team} game={pick5.game} league={pick5.league} players={allPlayers||players} teamLogos={teamLogos} onClose={()=>setPick5(null)} onSave={savePick5}/>}
   {clubEdit&&<ClubEditSheet team={clubEdit.team} game={clubEdit.game} logo={clubEdit.logo} league={clubEdit.league} onClose={()=>setClubEdit(null)} onSave={saveClub} showToast={showToast}/>}
   <SuiviHead n="users" color="#a78bfa" title="Joueurs"
    open={secOpen} onClick={()=>setSecOpen(v=>!v)}/>

   <div style={{...SV_BODY,display:secOpen?undefined:"none"}}>

     {/* Dédoublonnage */}
     {(()=>{
      const dups={};
      Object.values(players).forEach(p=>{
       const k=(p.name||"").toLowerCase().trim()+"__"+(p.game||"");
       if(!dups[k])dups[k]=[];
       dups[k].push(p);
      });
      const dupCount=Object.values(dups).filter(arr=>arr.length>1).length;
      if(dupCount===0)return null;
      return(
       <div style={{background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.2)",borderRadius:8,padding:"8px 12px",marginBottom:10,display:"flex",alignItems:"center",gap:10}}>
        <span style={{fontSize:11,color:"#EF4444",flex:1}}><Ic n="warn" s={12}/> {dupCount} club(s) en double détectés — certains joueurs ne peuvent pas être déplacés</span>
        <button onClick={async()=>{
         showToast("Fusion en cours...","#F59E0B");
         let fixed=0;
         const byKey={};
         Object.values(players).forEach(p=>{
          const k=(p.name||"").toLowerCase().trim()+"__"+(p.game||"");
          if(!byKey[k])byKey[k]=[];
          byKey[k].push(p);
         });
         for(const [k,arr] of Object.entries(byKey)){
          if(arr.length<2)continue;
          // Keep the one with the most data (most fields filled)
          arr.sort((a,b)=>Object.values(b).filter(Boolean).length-Object.values(a).filter(Boolean).length);
          const keep=arr[0];
          const toDelete=arr.slice(1);
          // Delete duplicates from Supabase
          for(const p of toDelete){
           if(p.id){
            await fetch(SUPA_URL+"/rest/v1/players?id=eq."+encodeURIComponent(p.id),{method:"DELETE",headers:{"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY}}).catch(()=>{});
            fixed++;
           }
          }
          // Update local state — remove duplicates
          setPlayers(prev=>{
           const n={...prev};
           toDelete.forEach(p=>delete n[(p.name||"").toLowerCase().trim()]);
           return n;
          });
         }
         showToast(fixed+" doublon(s) supprimé(s) ✓","#22C55E");
        }}
        style={{padding:"5px 10px",background:"rgba(239,68,68,.15)",border:"1px solid rgba(239,68,68,.3)",borderRadius:6,color:"#EF4444",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",flexShrink:0}}>
        Fusionner
        </button>
       </div>
      );
     })()}

     {/* Game selector */}
     <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,marginBottom:12}}>
      {GAMES_R.map(g=>{
       const count=Object.values(players).filter(p=>p.game===g).length;
       const isActive=rosterGame===g;
       return(
        <button key={g} onClick={()=>{setRosterGame(isActive?null:g);setRosterLeague(null);setRosterTeam(null);setSearchQ("");}}
         style={{height:46,padding:"0 6px",minWidth:0,borderRadius:13,border:"1.5px solid "+(isActive?accent:"#1F2937"),background:isActive?"rgba(167,139,250,.12)":"#111827",color:isActive?accent:"#9CA3AF",fontSize:15,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
         <GameLogo game={g} size={24}/>
         <span>{count}</span>
        </button>
       );
      })}
     </div>


     {/* Search bar */}
     <div style={{position:"relative",marginBottom:10}}>
      <input
       value={searchQ}
       onChange={e=>setSearchQ(e.target.value)}
       placeholder="Joueur, équipe ou tournoi"
       style={{...inputStyle,height:50,padding:"0 44px 0 16px",borderRadius:14,fontSize:16,background:"#111827",border:"1px solid #1F2937"}}
      />
      {searchQ&&<button onClick={()=>setSearchQ("")} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:"#9CA3AF",cursor:"pointer",fontSize:20,padding:6}}>✕</button>}
     </div>
     {/* bouton « Créés par moi » retiré */}
     {mine&&<div style={{marginBottom:12}}>{mine==="load"?<div style={{fontSize:12,color:"#6B7280",padding:6}}>Chargement…</div>:mine==="err"?<div style={{fontSize:12.5,color:"#FBBF24",padding:6}}>Lance players_origine.sql dans Supabase pour activer ce filtre.</div>:
      (()=>{const L=mine.filter(p=>!rosterGame||p.game===rosterGame);if(!L.length)return <div style={{fontSize:12.5,color:"#6B7280",padding:6}}>Aucun joueur créé depuis le site{rosterGame?" en "+rosterGame:""}.</div>;
       const nb={};(bets||[]).forEach(b=>{const k=String(b.player||"").toLowerCase().trim();if(k)nb[k]=(nb[k]||0)+1;});
       return L.map(p=>{const full=players[(p.name||"").toLowerCase().trim()]||p;const ph=full.photo_url||full.avatar_url||null;const lg=p.team?clubLogo(p.team,p.game,teamLogos,players):null;const n=nb[(p.name||"").toLowerCase().trim()]||0;
        return <button key={p.id} onClick={()=>openEdit(full)} style={{...cardStyle,marginBottom:5,width:"100%",display:"flex",alignItems:"center",gap:10,padding:"9px 12px",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
        {ph?<img src={String(ph).replace("__FAILED__","")} alt="" style={{width:40,height:40,borderRadius:"50%",objectFit:"cover",objectPosition:"top",flexShrink:0,background:"#111827"}}/>:<span style={{width:40,height:40,borderRadius:"50%",background:"rgba(167,139,250,.15)",display:"inline-flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:16,fontWeight:800,color:accent}}>{(p.name||"?")[0].toUpperCase()}</span>}
        <span style={{flex:1,minWidth:0}}><b style={{display:"flex",alignItems:"center",gap:6,fontSize:14.5,color:"#E5E7EB"}}>{p.name}<GameLogo game={GNORM(p.game)} size={14}/><TwinMark p={full} all={players}/></b>
         <span style={{display:"flex",alignItems:"center",gap:5,fontSize:11.5,color:"#9CA3AF",marginTop:2}}>{lg&&<img src={lg} alt="" style={{width:16,height:16,objectFit:"contain"}}/>}{[p.team||"FA",p.role,p.league].filter(Boolean).join(" · ")}</span></span>
        <span style={{textAlign:"right",flexShrink:0}}><b style={{display:"block",fontSize:13,color:n?"#E5E7EB":"#4B5563"}}>{n} pari{n>1?"s":""}</b><span style={{fontSize:10.5,color:"#6B7280"}}>{p.created_at?new Date(p.created_at).toLocaleDateString("fr-CA"):""}</span></span></button>;});})()}</div>}

     {tourEdit&&<TourEditSheet t={tourEdit} mediaStore={mediaStore} setMediaStore={setMediaStore} tourneyCal={tourneyCal} setTourneyCal={setTourneyCal} showToast={showToast} onClose={()=>setTourEdit(null)}/>}
     {/* Tournois trouvés */}
     {searchQ.length>0&&(()=>{
      const gs=rosterGame?[rosterGame]:["CS2","LoL","Dota2","Valorant"];const m={};
      const add=(g,n)=>{if(!n||!gs.includes(g))return;const k=g+"||"+n;if(!m[k])m[k]={game:g,name:n,n:0};return m[k];};
      Object.entries(savedTourneys||{}).forEach(([g,l])=>(l||[]).forEach(n=>add(g,n)));
      (tourneyCal||[]).forEach(c=>add(c.game,c.name));
      (bets||[]).forEach(b=>{const t=effectiveTournament(b,allPlayers);const r=t&&add(b.game,t);if(r)r.n++;});
      const hits=Object.values(m).filter(t=>t.name.toLowerCase().includes(searchLower)).sort((a,b)=>b.n-a.n).slice(0,8);
      if(!hits.length)return null;
      return <div style={{marginBottom:10}}>
       <div style={{fontSize:10.5,fontWeight:800,color:"#6B7280",letterSpacing:0,textTransform:"none",margin:"2px 2px 6px"}}>Tournois</div>
       {hits.map(t=>{const lg=mediaStore["tourney_"+t.game+"_"+t.name]||tourLogoSrc(t.name);const cal=(tourneyCal||[]).find(c=>c.game===t.game&&c.name===t.name);return(
        <div key={t.game+t.name} onClick={()=>setTourEdit(t)} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",borderRadius:10,background:"#111827",border:"1px solid #1F2937",marginBottom:6,cursor:"pointer"}}>
         <span style={{width:34,height:34,borderRadius:8,background:"#0B1220",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{lg?<img src={String(lg).replace("__FAILED__","")} alt="" style={{width:26,height:26,objectFit:"contain"}}/>:<span style={{fontSize:11,fontWeight:800,color:"#6B7280"}}>{t.name.slice(0,3).toUpperCase()}</span>}</span>
         <div style={{flex:1,minWidth:0}}><div style={{fontSize:13.5,fontWeight:700,color:"#E5E7EB",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{t.name}</div>
          <div style={{fontSize:11,color:"#6B7280",display:"flex",alignItems:"center",gap:5}}><GameLogo game={t.game} size={11}/>{t.game} · {t.n} paris{cal&&(cal.start||cal.end)?" · "+(cal.start||"?")+" → "+(cal.end||"?"):""}{!lg&&<span style={{color:"#F59E0B"}}> · sans logo</span>}</div></div>
         <span style={{fontSize:11.5,color:"#A78BFA",fontWeight:700}}>Modifier ›</span>
        </div>);})}
      </div>;})()}
     {/* Search results */}
     {searchQ.length>0&&(()=>{
      const all=(filteredPlayerKeys||[]).map(k=>players[k]).filter(Boolean);
      // 1) clubs · 2) joueurs dont le nom correspond · 3) joueurs des clubs trouvés
      const byName=all.filter(p=>(p.name||"").toLowerCase().includes(searchLower))
       .sort((a,b)=>((a.name||"").toLowerCase().startsWith(searchLower)?0:1)-((b.name||"").toLowerCase().startsWith(searchLower)?0:1)||(a.name||"").localeCompare(b.name||""));
      const byClub=all.filter(p=>!(p.name||"").toLowerCase().includes(searchLower))
       .sort((a,b)=>(a.team||"").localeCompare(b.team||"")||(a.game||"").localeCompare(b.game||"")||(a.name||"").localeCompare(b.name||""));
      const results=[...byName,...byClub];
      const clubMap={};
      Object.values(players).forEach(p=>{if(p&&p.team&&(!rosterGame||p.game===rosterGame)&&p.team.toLowerCase().includes(searchLower)){const k=p.team+"__"+p.game;if(!clubMap[k])clubMap[k]={team:p.team,game:p.game,league:p.league||"",n:0,logo:null};clubMap[k].n++;if(!clubMap[k].logo)clubMap[k].logo=teamLogos[k]||p.team_logo_url||null;}});
      Object.entries(customClubs||{}).forEach(([g,cls])=>{if(rosterGame&&g!==rosterGame)return;(cls||[]).forEach(cl=>{if(cl&&cl.name&&cl.name.toLowerCase().includes(searchLower)){const k=cl.name+"__"+g;if(!clubMap[k])clubMap[k]={team:cl.name,game:g,league:cl.league||"",n:0,logo:teamLogos[k]||cl.logoUrl||null};}});});
      Object.entries(teamLogos||{}).forEach(([k,v])=>{const i=k.lastIndexOf("__");if(i<1)return;const t=k.slice(0,i),g=k.slice(i+2);if(rosterGame&&g!==rosterGame)return;if(t.toLowerCase().includes(searchLower)&&!clubMap[k])clubMap[k]={team:t,game:g,league:"",n:0,logo:v||null};});
      const clubList=Object.values(clubMap).sort((a,b)=>b.n-a.n||a.team.localeCompare(b.team));
      if(results.length===0&&clubList.length===0)return <div style={{fontSize:11,color:"#4a5a6e",padding:"6px 0"}}>Aucun résultat pour "{searchQ}"</div>;
      const Sep=({t,n})=>(<div style={{display:"flex",alignItems:"center",gap:10,margin:"10px 2px 6px"}}>
       <span style={{fontSize:11,fontWeight:800,letterSpacing:0,textTransform:"none",color:"#8b93a7"}}>{t}</span>
       <span style={{fontSize:11,color:"#5b6478"}}>{n}</span><span style={{flex:1,height:1,background:"rgba(255,255,255,.07)"}}/></div>);
      return(
       <div style={{display:"flex",flexDirection:"column",gap:4,marginBottom:12}}>
        {clubList.length>0&&<Sep t="Clubs" n={clubList.length}/>}
        {clubList.map(c=>(
         <button key={c.team+c.game} onClick={()=>{
          const gh=rosterHierarchy[c.game]||{};
          const lg=Object.keys(gh).find(l=>gh[l]&&gh[l][c.team])??c.league;
          setRosterGame(c.game);setRosterLeague((c.game==="LoL"||c.game==="Valorant")?lg:null);
          setRosterTeam(c.team+lg);setSearchQ("");
          let tries=0;const go=()=>{const el=document.getElementById("club-"+c.game+"-"+c.team+lg);
           if(el){el.scrollIntoView({behavior:"smooth",block:"start"});}else if(tries++<20)setTimeout(go,60);};
          setTimeout(go,60);
         }}
          style={{...cardStyle,marginBottom:6,display:"flex",alignItems:"center",gap:14,padding:"14px 14px",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif",width:"100%"}}>
          <span style={{width:52,height:52,borderRadius:13,background:"rgba(255,255,255,.04)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
           {c.logo?<img src={c.logo} alt="" style={{width:42,height:42,objectFit:"contain"}}/>:<span style={{fontSize:14,fontWeight:800,color:"#9ca3af"}}>{c.team.slice(0,3).toUpperCase()}</span>}</span>
          <span style={{flex:1,minWidth:0}}>
           <span style={{display:"block",fontWeight:800,fontSize:17,color:"#E5E7EB"}}>{c.team}</span>
           <span style={{fontSize:13,color:"#9CA3AF"}}>{[c.game,c.league,c.n+" joueur"+(c.n>1?"s":"")].filter(Boolean).join(" · ")}</span></span>
          <GameLogo game={c.game} size={18}/>
          <span style={{color:"#6B7280",fontSize:16}}>›</span>
         </button>
        ))}
        {results.length>0&&<Sep t="Joueurs" n={results.length}/>}
        {results.map(p=>{
         const isEditing=editP&&editP.id===p.id;
         const avatar=p.photo_url||p.avatar_url||null;
         return(
          <div key={p.id||p.name} style={{...cardStyle,marginBottom:4}}>
           {!isEditing?(
            <div style={{display:"flex",alignItems:"center",gap:14,padding:"14px 14px",flexWrap:"wrap"}}>
             {avatar?<img src={avatar} alt={p.name} style={{width:60,height:60,borderRadius:"50%",objectFit:"cover",objectPosition:"top",flexShrink:0,border:"2px solid rgba(255,255,255,.08)"}}/>
              :<div style={{width:60,height:60,borderRadius:"50%",background:"rgba(167,139,250,.15)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:22,fontWeight:800,color:accent}}>{(p.name||"?")[0].toUpperCase()}</div>}
             <div style={{flex:1,minWidth:140}}>
              <div style={{fontWeight:800,fontSize:19,color:"#F3F4F6"}}>{p.name}<TwinMark p={p} all={players}/></div>
              <div style={{display:"flex",alignItems:"center",gap:7,marginTop:3,fontSize:13.5,color:"#9CA3AF"}}>{(()=>{const lg=clubLogo(p.team,p.game,teamLogos,players);return lg?<img src={lg} alt="" style={{width:20,height:20,objectFit:"contain"}}/>:null;})()}<span>{roleLine([p.team,p.role],p.role)}</span><GameLogo game={p.game} size={16}/></div>
             </div>
             <button onClick={()=>openEdit(p)} style={{height:42,padding:"0 16px",background:"rgba(167,139,250,.12)",border:"1px solid rgba(167,139,250,.35)",borderRadius:11,color:accent,fontSize:14,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Modifier</button>
             <button onClick={e=>{e.stopPropagation();quickPlayerPhoto(p);}} title="Coller une photo (remplace l'ancienne)" style={{height:42,padding:"0 14px",background:"rgba(96,165,250,.1)",border:"1px solid rgba(96,165,250,.35)",borderRadius:11,color:"#93c5fd",fontSize:14,fontWeight:800,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:4}}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/><rect x="8" y="2" width="12" height="14" rx="2"/></svg>Photo</button>
            </div>
           ):(
            <div style={{padding:"10px 12px"}}>
             <PlayerCard
              p={p} bets={bets} teamLogos={teamLogos} allPlayers={players}
              showToast={showToast} editMode={false}
              onEdit={()=>openEdit(p)} onDelete={deletePlayer}
              onFA={async(p)=>{freezeTeam(p,"");const u={...p,team:""};await supaUpsertPlayer(u);setPlayers(prev=>{const n={...prev};n[(p.name||"").toLowerCase().trim()]={...u,id:p.id};return n;});showToast(p.name+" → FA","#F59E0B");closeEdit();}}
              editP={editP} editPForm={editPForm} setEditPForm={setEditPForm}
              editPPhotoUrl={editPPhotoUrl} setEditPPhotoUrl={setEditPPhotoUrl}
              editPSaving={editPSaving} savePlayer={savePlayer} closeEdit={closeEdit}
              inputStyle={inputStyle} accent={accent}
             />
            </div>
           )}
          </div>
         );
        })}
       </div>
      );
     })()}

     {/* Game tree (only when no search) */}
     {!searchQ&&rosterGame&&(()=>{
      const gameH=rosterHierarchy[rosterGame]||{};
      const DEFL={LoL:["LCK","LPL","LEC","LCS","LCP","CBLOL"],Valorant:["VCT Americas","VCT EMEA","VCT Pacific","VCT China"]}[rosterGame]||[];
      const leagues=[...DEFL,...Object.keys(gameH).filter(l=>!DEFL.includes(l)).sort()];
      const needLeague=rosterGame==="LoL"||rosterGame==="Valorant";
      const activeLeagues=needLeague?(rosterLeague?[rosterLeague]:leagues):leagues;
      let teams=[];
      activeLeagues.forEach(lg=>{
       Object.entries(gameH[lg]||{}).forEach(([t,ps])=>teams.push({league:lg,team:t,players:ps}));
      });
      // Apply filters
      if(filterNoPhoto){
       teams=teams.map(t=>({...t,players:t.players.filter(p=>!p.photo_url&&!p.avatar_url)})).filter(t=>t.players.length>0);
      }
      if(filterNoLogo){
       teams=teams.filter(t=>!teamLogos[t.team+"__"+rosterGame]&&!t.players[0]?.team_logo_url);
      }
      // Sort
      if(sortMode==="asc")teams.sort((a,b)=>a.players.length-b.players.length);
      else if(sortMode==="desc")teams.sort((a,b)=>b.players.length-a.players.length);
      else teams.sort((a,b)=>a.team.localeCompare(b.team));
      const RK=(clubRanks&&clubRanks[rosterGame])||{};const rkOf=t=>RK[t]||RK[String(t).toLowerCase()]||null;const hasRK=Object.keys(RK).length>0;
      if(hasRK&&rkSort&&!sortMode)teams.sort((a,b)=>(rkOf(a.team)||9999)-(rkOf(b.team)||9999)||a.team.localeCompare(b.team));
      return(
       <div>
        {hasRK&&<div style={{display:"flex",gap:6,marginBottom:10}}>{[[true,"Classement"],[false,"A – Z"]].map(([v,l])=><button key={l} onClick={()=>setRkSort(v)} style={{height:32,padding:"0 12px",borderRadius:16,border:"1px solid "+(rkSort===v?"#60A5FA":"#1F2937"),background:rkSort===v?"rgba(96,165,250,.12)":"transparent",color:rkSort===v?"#93c5fd":"#9ca3af",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}</button>)}</div>}
        {needLeague&&(
         <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
          {leagues.map(l=>(
           <button key={l} onClick={()=>{setRosterLeague(rosterLeague===l?null:l);setRosterTeam(null);}}
            style={{height:36,padding:"0 12px",borderRadius:18,border:"1px solid "+(rosterLeague===l?"#60A5FA":"#1F2937"),background:rosterLeague===l?"rgba(96,165,250,.12)":"transparent",color:rosterLeague===l?"#93c5fd":"#9ca3af",fontSize:12.5,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",display:"inline-flex",alignItems:"center",gap:6}}>
            {l!=="(Sans ligue)"&&<LeagueLogo league={l} size={18}/>}{l}
           </button>
          ))}
         </div>
        )}
        {teams.length===0&&<div style={{fontSize:11,color:"#4a5a6e",padding:"8px 0"}}>Aucun joueur</div>}
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
         {teams.map(({league,team,players:tPlayers})=>{
          const key=team+league;
          const isOpen=rosterTeam===key;
          const logoUrl=teamLogos[team+"__"+rosterGame]||tPlayers[0]?.team_logo_url||teamLogoOf(team,rosterGame)||null; // même club dans un autre jeu = même logo
          return(
           <div key={key} id={"club-"+rosterGame+"-"+key} style={{...cardStyle,scrollMarginTop:80}}>
            <div style={{display:"flex",width:"100%",alignItems:"center"}}>
            <button onClick={()=>setRosterTeam(isOpen?null:key)}
             style={{flex:1,display:"flex",alignItems:"center",gap:10,padding:"10px 10px 10px 14px",background:"transparent",border:"none",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}>
             {logoUrl?<img src={logoUrl} alt={team} style={{width:42,height:42,borderRadius:10,objectFit:"contain",flexShrink:0}}/>
              :<div style={{width:42,height:42,borderRadius:10,background:"rgba(167,139,250,.12)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:16,color:accent,fontWeight:800}}>{team[0]||"?"}</div>}
             <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
               {rkOf(team)&&<span style={{fontSize:12,fontWeight:900,color:rkOf(team)<=10?"#FACC15":"#93a3b8",fontVariantNumeric:"tabular-nums",minWidth:22}}>#{rkOf(team)}</span>}
               <span style={{fontWeight:800,fontSize:16,color:"#F2F4F8"}}>{team}</span>
               {rosterGame==="CS2"&&!tPlayers.some(p=>(p.role||"").toLowerCase().includes("awp"))&&(
                <span title="Aucun AWPer" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:22,height:22,borderRadius:7,background:"rgba(245,158,11,.12)",border:"1px solid rgba(245,158,11,.35)",flexShrink:0}}>
                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.6" fill="#F59E0B" stroke="none"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/></svg></span>
               )}
               {rosterGame==="CS2"&&tPlayers.length>0&&!tPlayers.some(p=>/igl/i.test(p.role||""))&&(
                <span title="Aucun IGL" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:22,height:22,borderRadius:7,background:"rgba(167,139,250,.12)",border:"1px solid rgba(167,139,250,.35)",flexShrink:0}}>
                 <svg width="14" height="14" viewBox="0 0 24 24" fill="#A78BFA" stroke="#A78BFA" strokeWidth="1.4" strokeLinejoin="round"><path d="M3 8.5l4.6 3.6L12 5l4.4 7.1L21 8.5l-1.9 9.5H4.9z"/><path d="M5 20.5h14" fill="none" strokeWidth="2.2" strokeLinecap="round"/></svg></span>
               )}
               {(()=>{const n=tPlayers.filter(p=>!(p.photo_url||p.avatar_url||p.avatar_file)).length;return n>0&&(
                <span title={n+" joueur"+(n>1?"s":"")+" sans photo"} style={{display:"inline-flex",alignItems:"center",gap:3,height:22,padding:"0 6px",borderRadius:7,background:"rgba(148,163,184,.12)",border:"1px solid rgba(148,163,184,.35)",flexShrink:0}}>
                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.8 4.2-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>
                 <span style={{fontSize:11,fontWeight:800,color:"#cbd5e1"}}>{n}</span></span>);})()}
              </div>
              {needLeague&&<div style={{display:"flex",alignItems:"center",gap:5,marginTop:3,fontSize:12,color:"#9ca3af",fontWeight:600}}>{league!=="(Sans ligue)"&&<LeagueLogo league={league} size={16}/>}{league}</div>}
             </div>
             {(GNORM(rosterGame)==="LoL"||GNORM(rosterGame)==="Dota2")&&tPlayers.length>0&&(()=>{const _d=GNORM(rosterGame)==="Dota2";const miss=(_d?["P1","P2","P3","P4","P5"]:["TOP","JGL","MID","ADC","SUP"]).filter(r=>!tPlayers.some(p=>(_d?DOTA_POS(p.role):ROLE_OF(p.role))===r));return miss.length?<span title={"Poste(s) manquant(s) : "+miss.map(r=>({TOP:"Top",JGL:"Jungle",MID:"Mid",ADC:"ADC",SUP:"Support",...DOTA_POS_L})[r]).join(", ")} style={{width:18,height:18,borderRadius:9,background:"#EF4444",color:"#fff",fontSize:12,fontWeight:900,display:"inline-flex",alignItems:"center",justifyContent:"center"}}>!</span>:null;})()}
             <span style={{fontSize:12.5,color:"#9ca3af",fontWeight:700}}>{tPlayers.length} joueurs</span>
             <button onClick={e=>{e.stopPropagation();deleteTeam(team,rosterGame,tPlayers);}}
              style={{padding:"3px 7px",background:"rgba(239,68,68,.08)",border:"1px solid rgba(239,68,68,.2)",borderRadius:5,color:"#EF4444",fontSize:10,cursor:"pointer",flexShrink:0}}><Ic n="trash" s={12}/></button>
             <span style={{color:"#6B7280",fontSize:10,transform:isOpen?"rotate(180deg)":"none",display:"inline-block",transition:"transform .2s"}}>▼</span>
            </button>
            <button
             onClick={e=>{e.stopPropagation();setAddToTeam(addToTeam?.team===team&&addToTeam?.league===league?null:{team,league,game:rosterGame});setAddSearch("");}}
             style={{padding:"0 12px",height:"100%",minHeight:48,background:"transparent",border:"none",borderLeft:"1px solid rgba(255,255,255,.05)",cursor:"pointer",color:"#22C55E",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
             {addToTeam?.team===team&&addToTeam?.league===league?"✕":"+"}
            </button>
            </div>
            {/* Add player to team panel */}
            {addToTeam?.team===team&&addToTeam?.league===league&&(()=>{
             const q=addSearch.toLowerCase();
             const results=Object.values(players).filter(p=>
              p.game===rosterGame&&
              (p.team!==team||p.league!==league)&&
              (p.name||"").toLowerCase().includes(q)
             ).sort((a,b)=>a.name.localeCompare(b.name));
             return(
              <div style={{borderTop:"1px solid rgba(34,197,94,.15)",background:"rgba(34,197,94,.03)",padding:"10px 12px"}}>
               <input autoFocus value={addSearch} onChange={e=>setAddSearch(e.target.value)}
                placeholder={"Chercher un joueur "+rosterGame+"..."}
                style={{width:"100%",background:"#111827",border:"1px solid #374151",borderRadius:8,padding:"7px 12px",color:"#E5E7EB",fontSize:12,fontFamily:"Inter,sans-serif",marginBottom:8,boxSizing:"border-box"}}/>
               {addSearch.length>0&&(
                <div style={{maxHeight:200,overflowY:"auto",display:"flex",flexDirection:"column",gap:3}}>
                 {results.length===0&&<div style={{fontSize:11,color:"#4a5a6e",padding:"4px 0"}}>Aucun résultat</div>}
                 {results.map(p=>{
                  const av=p.photo_url||p.avatar_url||null;
                  return(
                   <div key={p.id||p.name} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 8px",background:"rgba(255,255,255,.03)",borderRadius:6,border:"1px solid rgba(255,255,255,.05)"}}>
                    {av?<img src={av} alt={p.name} style={{width:26,height:26,borderRadius:"50%",objectFit:"cover",flexShrink:0}}/>
                     :<div style={{width:26,height:26,borderRadius:"50%",background:"rgba(167,139,250,.15)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:11,fontWeight:800,color:accent}}>{(p.name||"?")[0].toUpperCase()}</div>}
                    <div style={{flex:1}}>
                     <div style={{fontSize:12,fontWeight:700,color:"#E5E7EB"}}>{p.name}</div>
                     <div style={{fontSize:10,color:"#6B7280"}}>{roleLine([p.team||"Free Agent",p.role],p.role)}</div>
                    </div>
                    <button onClick={async()=>{
                     freezeTeam(p,team);const updated={...p,team,league};
                     await supaUpsertPlayer(updated);
                     setPlayers(prev=>{const n={...prev};n[(p.name||"").toLowerCase().trim()]={...updated,id:p.id};return n;});
                     showToast(p.name+" → "+team,"#22C55E");
                    }} style={{padding:"4px 10px",background:"rgba(34,197,94,.15)",border:"1px solid rgba(34,197,94,.3)",borderRadius:6,color:"#22C55E",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",flexShrink:0}}>
                     + Ajouter
                    </button>
                   </div>
                  );
                 })}
                </div>
               )}
              </div>
             );
            })()}
            {isOpen&&(
             <div style={{borderTop:"1px solid #1F2937",padding:"8px 0"}}>
              {/* Logo équipe */}
              <div style={{padding:"6px 14px 10px",borderBottom:"1px solid rgba(255,255,255,.04)"}}>
               {editTeam?.team===team&&editTeam?.game===rosterGame?(
                <div style={{display:"flex",gap:6,alignItems:"center"}}>
                 <div onClick={e=>e.stopPropagation()} style={{flex:1}}>
                  <ImageInput value={teamLogoUrl} onChange={setTeamLogoUrl} folder="teams" size={32} placeholder="URL du logo" showToast={showToast}/>
                 </div>
                 <button onClick={e=>{e.stopPropagation();saveTeamLogo();}} disabled={teamLogoSaving} style={{padding:"6px 10px",background:"rgba(34,197,94,.15)",border:"1px solid rgba(34,197,94,.3)",borderRadius:6,color:"#22C55E",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{teamLogoSaving?"...":"✓"}</button>
                 <button onClick={e=>{e.stopPropagation();setEditTeam(null);setTeamLogoUrl("");}} style={{padding:"6px 10px",background:"transparent",border:"1px solid #1F2937",borderRadius:6,color:"#6B7280",fontSize:11,cursor:"pointer"}}>✕</button>
                </div>
               ):(
                <div className="club-bt" style={{display:"grid",gridTemplateColumns:"repeat("+(rosterGame==="LoL"?4:3)+",minmax(0,1fr))",gap:6}}>
                <style>{".club-bt>button{min-width:0;height:34px;padding:0 6px!important;border-radius:9px!important;font-size:11.5px!important;font-weight:700;display:inline-flex!important;align-items:center;justify-content:center;gap:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:Inter,sans-serif;cursor:pointer}"}</style>
                <button onClick={e=>{e.stopPropagation();const lg=(Object.values(allPlayers||players||{}).find(x=>x&&x.team===team&&x.game===rosterGame&&x.league)||{}).league||rosterLeague||"";
                  try{window.dispatchEvent(new CustomEvent("emeieks-new-player",{detail:{name:"",game:rosterGame,team,league:lg,role:""}}));}catch(err){}}}
                  title={"Créer un joueur dans "+team} style={{background:"rgba(34,197,94,.1)",border:"1px solid rgba(34,197,94,.3)",color:"#22C55E"}}><Ic n="plus" s={13} w={2.4}/>Joueur</button>
                {rosterGame==="LoL"&&<button onClick={e=>{e.stopPropagation();const lg=(Object.values(players||{}).find(x=>x&&x.team===team&&x.game===rosterGame&&x.league)||{}).league||(((customClubs||{})[rosterGame]||[]).find(c=>c.name===team)||{}).league||"";setPick5({team,game:rosterGame,league:lg});}} title="Choisir les 5 titulaires" style={{background:"rgba(250,204,21,.08)",border:"1px solid rgba(250,204,21,.3)",color:"#FACC15"}}><Ic n="list" s={13} w={2.2}/>Line-up</button>}
                <button onClick={e=>{e.stopPropagation();quickTeamLogo(team,rosterGame);}} title="Coller un logo (remplace l'ancien)" style={{background:"rgba(96,165,250,.08)",border:"1px solid rgba(96,165,250,.25)",color:"#93c5fd"}}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/><rect x="8" y="2" width="12" height="14" rx="2"/></svg>Logo</button>
                <button onClick={e=>{e.stopPropagation();const lg=(Object.values(players||{}).find(x=>x&&x.team===team&&x.game===rosterGame&&x.league)||{}).league||(((customClubs||{})[rosterGame]||[]).find(c=>c.name===team)||{}).league||"";setClubEdit({team,game:rosterGame,logo:logoUrl||"",league:lg});}} title="Modifier le club" style={{background:"rgba(167,139,250,.08)",border:"1px solid rgba(167,139,250,.25)",color:accent}}><Ic n="edit" s={12} w={2.2}/>Club</button>
                </div>
               )}
              </div>
              {/* Players */}
              {(()=>{const gg=GNORM(rosterGame);const isL=gg==="LoL"||gg==="Dota2";const RO=gg==="Dota2"?["P1","P2","P3","P4","P5"]:["TOP","JGL","MID","ADC","SUP"];const RF=gg==="Dota2"?(r=>DOTA_POS(r)):ROLE_OF;const ri=p=>{const x=RO.indexOf(RF(p.role));return x<0?9:x;};
               const sorted=[...tPlayers].sort((a,b)=>isL?(ri(a)-ri(b))||a.name.localeCompare(b.name):a.name.localeCompare(b.name));
               if(!isL)return sorted;const out=[];RO.forEach(r=>{const l=sorted.filter(p=>RF(p.role)===r);if(l.length)out.push(...l);else out.push({__empty:r,name:"",id:"empty-"+r});});out.push(...sorted.filter(p=>!RF(p.role)));return out;})().map(p=>{
               if(p.__empty)return <div key={p.id} role="button" tabIndex={0} title="Choisir le joueur" onClick={()=>setSlotPick({team,game:rosterGame,league,slot:p.__empty})} style={{padding:"12px 14px",borderTop:"1px solid rgba(255,255,255,.04)",display:"flex",alignItems:"center",gap:12,opacity:.8,cursor:"pointer"}}>
                {/^P\d$/.test(p.__empty)?<DotaPosIc r={p.__empty} s={24}/>:<RoleIc r={p.__empty} s={24}/>}<div style={{width:52,height:52,borderRadius:"50%",border:"2px dashed #374151",flexShrink:0}}/>
                <span style={{fontSize:14,fontWeight:700,color:"#F59E0B"}}>{({TOP:"Top",JGL:"Jungle",MID:"Mid",ADC:"ADC",SUP:"Support",...DOTA_POS_L})[p.__empty]} manquant</span></div>;
               const isEditing=editP&&editP.id===p.id;
               const avatar=p.photo_url||p.avatar_url||null;
               return(
                <div key={p.id||p.name} style={{padding:"12px 14px",borderTop:"1px solid rgba(255,255,255,.04)"}}>
                 {!isEditing?(
                  <div style={{display:"flex",alignItems:"center",gap:12}}>
                   {GNORM(p.game)==="LoL"&&ROLE_OF(p.role)?<RoleIc r={ROLE_OF(p.role)} s={24}/>:null}{GNORM(p.game)==="Dota2"&&DOTA_POS(p.role)?<DotaPosIc r={DOTA_POS(p.role)} s={24}/>:null}
                   <span onClick={()=>openEdit(p)} style={{cursor:"pointer",display:"inline-flex"}}><Avatar name={p.name} game={p.game} src={avatar} size={GNORM(p.game)==="CS2"?76:56} badge={false} bgLogo={GNORM(p.game)==="CS2"?(logoUrl||teamLogoOf(p.team,p.game)):null}/></span>
                   <div onClick={()=>openEdit(p)} style={{flex:1,minWidth:0,cursor:"pointer"}}>
                    <div style={{display:"flex",alignItems:"center",gap:7,fontWeight:800,fontSize:16,color:"#F3F4F6"}}><span style={{flex:"0 1 auto",minWidth:48,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name||"(sans nom)"}</span>
                     {p.league?<LeagueLogo league={p.league} size={20}/>:null}</div>
                    {GNORM(p.game)==="Valorant"&&(()=>{const st=valRoles&&valRoles[cutNorm(p.name)];if(!st||st.n<5)return p.role?<div style={{fontSize:11.5,color:"#6B7280",marginTop:2}}>{p.role}</div>:null;
                     const [ro,c]=Object.entries(st.c).sort((a,b)=>b[1]-a[1])[0];const pc=Math.round(c/st.n*100);const col=VAL_ROLE_C[ro]||"#9ca3af";const on=p.role===ro;
                     return <button title={capName(p.name)+" a joué "+pc+"% de ses "+st.n+" maps en "+ro+(on?"":" · toucher pour attribuer")} onClick={async e=>{e.stopPropagation();const u={...p,role:on?"":ro};setPlayers(prev=>{const n={...prev};const key=Object.keys(n).find(x=>n[x]&&n[x].id===p.id)||(p.name||"").toLowerCase();n[key]={...n[key],...u};return n;});try{await supaUpsertPlayer(u);}catch(err){}}}
                      style={{marginTop:6,height:26,padding:"0 10px",borderRadius:8,whiteSpace:"nowrap",border:"1.5px "+(on?"solid ":"dashed ")+col,background:on?col+"26":"transparent",color:col,fontSize:12,fontWeight:800,cursor:"pointer",fontFamily:"Inter,sans-serif",display:"inline-flex",alignItems:"center",gap:6}}>{ro}<span style={{opacity:.8,fontWeight:700}}>{pc}%</span></button>;})()}
                    {GNORM(p.game)==="CS2"?(()=>{const r=String(p.role||"").toLowerCase();const aw=/awp/.test(r),ig=/igl/.test(r);
                     const tog=async(e,k)=>{e.stopPropagation();const A=k==="awp"?!aw:aw,I=k==="igl"?!ig:ig;const role=A&&I?"AWPer/IGL":A?"AWPer":I?"IGL":"Rifler";const u={...p,role};
                      setPlayers(prev=>{const n={...prev};const key=Object.keys(n).find(x=>n[x]&&(p.id?n[x].id===p.id:n[x]===p))||(p.name||"").toLowerCase();n[key]={...n[key],...u};return n;});
                      try{await supaUpsertPlayer(u);}catch(err){showToast&&showToast("Erreur poste","#EF4444");}};
                     const B=(k,l,on,c)=><button onClick={e=>tog(e,k)} style={{height:28,minWidth:46,padding:"0 9px",borderRadius:8,border:"1.5px solid "+(on?c:"rgba(255,255,255,.1)"),background:on?c+"26":"rgba(255,255,255,.03)",color:on?c:"#6b7280",fontSize:13,fontWeight:900,letterSpacing:.5,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{l}</button>;
                     return <div style={{display:"flex",gap:6,marginTop:6}}>{B("awp","AWP",aw,"#F59E0B")}{B("igl","IGL",ig,"#A78BFA")}</div>;})()
                    :GNORM(p.game)!=="Valorant"&&!(GNORM(p.game)==="LoL"&&ROLE_OF(p.role))&&<div style={{fontSize:11.5,color:"#6B7280",marginTop:2}}>{roleLine([p.role,p.league],p.role)}</div>}
                   </div>
                   <button onClick={()=>openEdit(p)} aria-label={"Modifier "+p.name} title="Modifier" style={{width:32,height:32,flexShrink:0,background:"rgba(167,139,250,.08)",border:"1px solid rgba(167,139,250,.2)",borderRadius:9,color:accent,cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center"}}><Ic n="edit" s={14} w={2.2}/></button>
                   {p.team&&<button onClick={async e=>{e.stopPropagation();freezeTeam(p,"");const u={...p,team:""};await supaUpsertPlayer(u);setPlayers(prev=>{const n={...prev};n[(p.name||"").toLowerCase().trim()]={...u,id:p.id};return n;});showToast(p.name+" → Free Agent","#F59E0B");}} style={{padding:"5px 8px",background:"rgba(245,158,11,.08)",border:"1px solid rgba(245,158,11,.2)",borderRadius:6,color:"#F59E0B",fontSize:10,fontWeight:700,cursor:"pointer"}}>FA</button>}
                   <button onClick={e=>{e.stopPropagation();quickPlayerPhoto(p);}} title="Coller une photo (remplace l'ancienne)" aria-label="Coller une photo" style={{width:32,height:32,flexShrink:0,background:"rgba(96,165,250,.08)",border:"1px solid rgba(96,165,250,.25)",borderRadius:9,color:"#93c5fd",cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center"}}><Ic n="camera" s={15} w={2}/></button>
                  </div>
                 ):(
                  <div style={{padding:"10px 12px"}}>
                   <PlayerCard
                    p={p} bets={bets} teamLogos={teamLogos} allPlayers={players}
                    showToast={showToast} editMode={true}
                    onEdit={()=>openEdit(p)} onDelete={deletePlayer}
                    onFA={async(p)=>{freezeTeam(p,"");const u={...p,team:""};await supaUpsertPlayer(u);setPlayers(prev=>{const n={...prev};n[(p.name||"").toLowerCase().trim()]={...u,id:p.id};return n;});showToast(p.name+" → FA","#F59E0B");closeEdit();}}
                    editP={editP} editPForm={editPForm} setEditPForm={setEditPForm}
                    editPPhotoUrl={editPPhotoUrl} setEditPPhotoUrl={setEditPPhotoUrl}
                    editPSaving={editPSaving} savePlayer={savePlayer} closeEdit={closeEdit}
                    inputStyle={inputStyle} accent={accent}
                   />
                  </div>
                 )}
                </div>
               );
              })}
             </div>
            )}
           </div>
          );
         })}
        </div>
       </div>
      );
     })()}
    </div>
  </div>
 );

 
});




export const CreateSection=memo(function CreateSection({teamLogos,setTeamLogos,bkPhotos,setBkPhotos,bookmakers,setBookmakers,customClubs,setCustomClubs,showToast}){
 const [open,setOpen]=useState(false);
 const [tab,setTab]=useState("club");
 const [clubName,setClubName]=useState("");
 const [clubGame,setClubGame]=useState("CS2");
 const [clubUrl,setClubUrl]=useState("");
 const [clubSaving,setClubSaving]=useState(false);
 const [bkName,setBkName]=useState("");
 const [bkUrl,setBkUrl]=useState("");
 const [bkSaving,setBkSaving]=useState(false);

 const saveClub=async()=>{
  if(!clubName.trim())return showToast("Nom requis","#EF4444");
  setClubSaving(true);
  let logoUrl="";
  if(clubUrl.trim()){
   logoUrl=clubUrl.trim();
   if(logoUrl.startsWith('http')&&!logoUrl.includes('/storage/v1/object/public/')){
    try{logoUrl=await supaUploadPhotoFromUrl(logoUrl,'teams');}catch(e){}
   }
   const key=clubName.trim()+"__"+clubGame;
   setTeamLogos(prev=>{const m={...prev,[key]:logoUrl};localStorage.setItem("v7_team_logos",JSON.stringify(m));return m;});
   const h={"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json"};
   await fetch(SUPA_URL+"/rest/v1/players?team=eq."+encodeURIComponent(clubName.trim())+"&game=eq."+encodeURIComponent(clubGame),
    {method:"PATCH",headers:h,body:JSON.stringify({team_logo_url:logoUrl})}).catch(()=>{});
  }
  // Save club to customClubs for persistence
  if(setCustomClubs){
   setCustomClubs(prev=>{
    const g=clubGame;
    const existing=prev[g]||[];
    // Don't duplicate
    if(existing.some(cl=>cl.name.toLowerCase()===clubName.trim().toLowerCase()))return prev;
    return {...prev,[g]:[...existing,{name:clubName.trim(),league:"",logoUrl:logoUrl||""}]};
   });
  }
  showToast("Club "+clubName.trim()+" créé ✓","#22C55E");
  setClubName("");setClubUrl("");setClubSaving(false);
 };

 const saveBK=async()=>{
  if(!bkName.trim())return showToast("Nom requis","#EF4444");
  setBkSaving(true);
  let bkLogoUrl=bkUrl.trim();
  if(bkLogoUrl&&bkLogoUrl.startsWith('http')&&!bkLogoUrl.includes('/storage/v1/object/public/')){
   try{bkLogoUrl=await supaUploadPhotoFromUrl(bkLogoUrl,'bookmakers');}catch(e){}
  }
  const updated={...bkPhotos,[bkName.trim()]:bkLogoUrl||""};
  setBkPhotos(updated);
  
  if(!bookmakers.includes(bkName.trim()))setBookmakers(prev=>[...prev,bkName.trim()]);
  showToast("Bookmaker "+bkName.trim()+" ajouté ✓","#22C55E");
  setBkName("");setBkUrl("");setBkSaving(false);
 };

 const iStyle={width:"100%",background:"#111827",border:"1px solid #374151",borderRadius:6,padding:"7px 10px",color:"#E5E7EB",fontSize:12,fontFamily:"Inter,sans-serif",boxSizing:"border-box"};

 return(
  <div style={{marginBottom:8}}>
   <SuiviHead n="plus" color="#34d399" title="Créer" open={open} onClick={()=>setOpen(o=>!o)}/>
   {open&&(
    <div style={SV_BODY}>
     <div style={{display:"flex",gap:6,marginBottom:12}}>
      {[["club","Club"],["bk","Bookmaker"]].map(([id,label])=>(
       <button key={id} onClick={()=>setTab(id)}
        style={{flex:1,padding:"7px",borderRadius:8,border:"1px solid "+(tab===id?"rgba(167,139,250,.3)":"#1F2937"),background:tab===id?"rgba(167,139,250,.1)":"transparent",color:tab===id?"#A78BFA":"#6B7280",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
        {label}
       </button>
      ))}
     </div>
     {tab==="club"&&(
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
       <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6}}>
        <div>
         <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>Nom du club *</div>
         <input value={clubName} onChange={e=>setClubName(e.target.value)} placeholder="ex: Vitality" style={iStyle}/>
        </div>
        <div>
         <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>Jeu</div>
         <select value={clubGame} onChange={e=>setClubGame(e.target.value)}
          style={{background:"#111827",border:"1px solid #374151",borderRadius:6,padding:"7px 10px",color:"#E5E7EB",fontSize:12,fontFamily:"Inter,sans-serif",cursor:"pointer",appearance:"none"}}>
          {["CS2","LoL","Dota2","Valorant"].map(g=><option key={g} value={g}>{g}</option>)}
         </select>
        </div>
       </div>
       <div>
        <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>URL Logo</div>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
         {clubUrl&&<img src={clubUrl} alt="" style={{width:28,height:28,borderRadius:6,objectFit:"cover",flexShrink:0}} onError={e=>e.target.style.display="none"}/>}
         <input value={clubUrl} onChange={e=>setClubUrl(e.target.value)} placeholder="https://..." style={{...iStyle,flex:1,width:"auto"}}/>
         {clubUrl&&<button onClick={()=>setClubUrl("")} style={{padding:"5px 8px",background:"transparent",border:"1px solid #1F2937",borderRadius:5,color:"#6B7280",fontSize:11,cursor:"pointer"}}>✕</button>}
        </div>
       </div>
       <button onClick={saveClub} disabled={clubSaving||!clubName.trim()}
        style={{width:"100%",padding:"8px",background:clubName.trim()?"rgba(34,197,94,.15)":"rgba(255,255,255,.03)",border:"1px solid "+(clubName.trim()?"rgba(34,197,94,.3)":"#1F2937"),borderRadius:8,color:clubName.trim()?"#22C55E":"#374151",fontSize:12,fontWeight:700,cursor:clubName.trim()?"pointer":"default",fontFamily:"Inter,sans-serif"}}>
        {clubSaving?"Création...":"✓ Créer le club"}
       </button>
      </div>
     )}
     {tab==="bk"&&(
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
       <div>
        <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>Nom du bookmaker *</div>
        <input value={bkName} onChange={e=>setBkName(e.target.value)} placeholder="ex: Stake" style={iStyle}/>
       </div>
       <div>
        <div style={{fontSize:9,color:"#4a5a6e",fontWeight:700,textTransform:"none",letterSpacing:0,marginBottom:3}}>URL Logo</div>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
         {bkUrl&&<img src={bkUrl} alt="" style={{width:28,height:28,borderRadius:8,objectFit:"cover",flexShrink:0}} onError={e=>e.target.style.display="none"}/>}
         <input value={bkUrl} onChange={e=>setBkUrl(e.target.value)} placeholder="https://..." style={{...iStyle,flex:1,width:"auto"}}/>
         {bkUrl&&<button onClick={()=>setBkUrl("")} style={{padding:"5px 8px",background:"transparent",border:"1px solid #1F2937",borderRadius:5,color:"#6B7280",fontSize:11,cursor:"pointer"}}>✕</button>}
        </div>
       </div>
       <button onClick={saveBK} disabled={bkSaving||!bkName.trim()}
        style={{width:"100%",padding:"8px",background:bkName.trim()?"rgba(34,197,94,.15)":"rgba(255,255,255,.03)",border:"1px solid "+(bkName.trim()?"rgba(34,197,94,.3)":"#1F2937"),borderRadius:8,color:bkName.trim()?"#22C55E":"#374151",fontSize:12,fontWeight:700,cursor:bkName.trim()?"pointer":"default",fontFamily:"Inter,sans-serif"}}>
        {bkSaving?"Ajout...":"✓ Ajouter le bookmaker"}
       </button>
      </div>
     )}
    </div>
   )}
  </div>
 );
});

// ── Création club / bookmaker : page plein écran avec aperçu en direct ──
export function EntityEditor({kind,onClose,teamLogos,setTeamLogos,customClubs,setCustomClubs,bkPhotos,setBkPhotos,bookmakers,setBookmakers,showToast}){
 const isClub=kind==="club";
 const [name,setName]=useState("");const [game,setGame]=useState("CS2");const [league,setLeague]=useState("");const [logo,setLogo]=useState("");const [busy,setBusy]=useState(false);
 const acc=isClub?((GAME_CFG[game]||{}).accent||"#a78bfa"):"#60a5fa";
 const col=useLogoColor(logo||null,acc);
 useEffect(()=>{const o=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=o;};},[]);
 const lab={fontSize:13,fontWeight:700,color:"#9ca3af",margin:"14px 0 6px"};
 const inp={width:"100%",height:46,borderRadius:13,border:"1px solid rgba(255,255,255,.1)",padding:"0 14px",color:"#eef1f7",fontSize:15,outline:"none",boxSizing:"border-box"};
 const card={background:"#111827",border:"1px solid #1F2937",borderRadius:18,padding:"14px 16px",marginBottom:12};
 const nm=name.trim();
 const save=async()=>{if(!nm)return;setBusy(true);
  let url=(logo||"").trim();
  if(url.startsWith("http")&&!url.includes("/storage/v1/object/public/")){try{url=await supaUploadPhotoFromUrl(url,isClub?"teams":"bookmakers");}catch(e){}}
  try{
   if(isClub){
    if(url){const key=nm+"__"+game;setTeamLogos(prev=>{const m={...prev,[key]:url};try{localStorage.setItem("v7_team_logos",JSON.stringify(m));}catch(e){}return m;});}
    const body={};if(url)body.team_logo_url=url;if(league.trim())body.league=league.trim();
    if(Object.keys(body).length)await fetch(SUPA_URL+"/rest/v1/players?team=eq."+encodeURIComponent(nm)+"&game=eq."+encodeURIComponent(game),{method:"PATCH",headers:{"apikey":SUPA_KEY,"Authorization":"Bearer "+SUPA_KEY,"Content-Type":"application/json"},body:JSON.stringify(body)}).catch(()=>{});
    setCustomClubs(prev=>{const ex=(prev||{})[game]||[];const i=ex.findIndex(c=>c.name.toLowerCase()===nm.toLowerCase());const c={name:nm,league:league.trim(),logoUrl:url||""};return {...prev,[game]:i>=0?ex.map((x,j)=>j===i?{...x,...c}:x):[...ex,c]};});
   }else{
    const up={...bkPhotos,[nm]:url||bkPhotos[nm]||""};setBkPhotos(up);
    if(!bookmakers.includes(nm))setBookmakers(prev=>[...prev,nm]);
   }
   showToast((isClub?"Club ":"Bookmaker ")+nm+" créé ✓","#22C55E");onClose();
  }catch(e){showToast("Erreur : "+((e&&e.message)||e),"#EF4444");}
  setBusy(false);};
 return(<div style={{position:"fixed",inset:0,zIndex:470,background:"#0B1220",overflowY:"auto",WebkitOverflowScrolling:"touch",overscrollBehavior:"contain"}}>
  <div style={{maxWidth:760,margin:"0 auto",minHeight:"100%",display:"flex",flexDirection:"column"}}>
   <div style={{position:"relative",padding:"64px 20px 26px",background:"radial-gradient(120% 150% at 88% 30%,"+col+"55 0%,rgba(11,18,32,0) 58%),linear-gradient(180deg,#0d1830 0%,#09101f 100%)",borderBottom:"3px solid "+col}}>
    <button onClick={onClose} aria-label="Fermer" style={{position:"absolute",top:14,left:14,width:40,height:40,borderRadius:20,border:"none",background:"rgba(0,0,0,.45)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={16} w={2.6}/></button>
    <span style={{position:"absolute",top:16,right:14,fontSize:12.5,fontWeight:700,color:"#eef1f7",background:"rgba(0,0,0,.4)",padding:"6px 12px",borderRadius:20}}>{isClub?"Nouveau club":"Nouveau bookmaker"} · aperçu en direct</span>
    <div style={{display:"flex",alignItems:"center",gap:18}}>
     <div style={{width:96,height:96,borderRadius:isClub?24:22,background:logo?"rgba(255,255,255,.04)":"linear-gradient(135deg,"+acc+",#3b82f6)",display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",flexShrink:0}}>
      {logo?<img src={logo} alt="" style={{width:"86%",height:"86%",objectFit:"contain"}} onError={e=>{e.target.style.opacity=".2";}}/>:<span style={{fontSize:40,fontWeight:900,color:"#fff"}}>{nm?nm.slice(0,2).toUpperCase():"?"}</span>}
     </div>
     <div style={{minWidth:0}}>
      <div style={{fontSize:"clamp(26px,8vw,40px)",fontWeight:900,color:"#fff",letterSpacing:-1,lineHeight:1.05,overflow:"hidden",textOverflow:"ellipsis"}}>{nm||(isClub?"Nouveau club":"Nouveau bookmaker")}</div>
      {isClub&&<div style={{display:"flex",alignItems:"center",gap:8,marginTop:6,fontSize:15,fontWeight:700}}><GameLogo game={game} size={20}/><span style={{color:acc}}>{game}</span>{league.trim()&&<><span style={{color:"#6b7280"}}>•</span><span style={{color:"#e5e7eb"}}>{league.trim()}</span></>}</div>}
     </div>
    </div>
   </div>
   <div style={{padding:"14px 14px 120px",flex:1}}>
    <div style={card}>
     <div style={{fontSize:16,fontWeight:800,color:"#fff"}}>{isClub?"Club":"Bookmaker"}</div>
     <div style={lab}>Nom</div>
     <input value={name} onChange={e=>setName(e.target.value)} placeholder={isClub?"Ex : Vitality":"Ex : Stake"} style={inp}/>
     {isClub&&<><div style={lab}>Jeu</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6}}>{["CS2","LoL","Dota2","Valorant"].map(g=>{const on=g===game;const a=(GAME_CFG[g]||{}).accent||"#a78bfa";return(
       <button key={g} onClick={()=>{setGame(g);setLeague("");}} style={{padding:"10px 4px",borderRadius:13,border:"1.5px solid "+(on?a:"rgba(255,255,255,.08)"),background:on?a+"1f":"transparent",color:on?a:"#cbd5e1",fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:5}}><GameLogo game={g} size={22}/>{g}</button>);})}</div>
      <div style={lab}>Ligue</div>
      <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:8}}>{(LEAGUES_BY_GAME[game]||[]).map(l=>{const on=league===l;return <button key={l} onClick={()=>setLeague(on?"":l)} style={{padding:"7px 12px",borderRadius:20,border:"1.5px solid "+(on?acc:"rgba(255,255,255,.1)"),background:on?acc+"22":"transparent",color:on?acc:"#cbd5e1",fontSize:13,fontWeight:700,cursor:"pointer"}}>{l}</button>;})}</div>
      <input value={league} onChange={e=>setLeague(e.target.value)} placeholder="Ou écris une ligue" style={inp}/></>}
    </div>
    <div style={card}>
     <div style={{fontSize:16,fontWeight:800,color:"#fff",marginBottom:8}}>Logo</div>
     <ImageInput value={logo} onChange={setLogo} folder={isClub?"teams":"bookmakers"} size={40} radius="10px" placeholder="Lien de l'image (https://…)" showToast={showToast}/>
    </div>
   </div>
   <div style={{position:"fixed",left:0,right:0,bottom:0,display:"flex",gap:10,padding:"12px 14px calc(12px + env(safe-area-inset-bottom))",background:"rgba(11,18,32,.96)",borderTop:"1px solid rgba(255,255,255,.06)",maxWidth:760,margin:"0 auto"}}>
    <button onClick={onClose} style={{flex:1,height:50,borderRadius:14,border:"1px solid rgba(255,255,255,.12)",background:"transparent",color:"#eef1f7",fontWeight:800,fontSize:15,cursor:"pointer"}}>Annuler</button>
    <button onClick={save} disabled={!nm||busy} style={{flex:1.6,height:50,borderRadius:14,border:"none",background:nm?"#7c3aed":"#1f2937",color:nm?"#fff":"#6b7280",fontWeight:800,fontSize:15,cursor:nm?"pointer":"default"}}>{busy?"…":nm?(isClub?"Créer le club":"Créer le bookmaker"):"Entre un nom"}</button>
   </div>
  </div>
 </div>);
}
export function PhotoMigrator({allPlayers,setPlayers,showToast}){
 const [migrating,setMigrating]=useState(false);
 const [result,setResult]=useState(null);

 const migrate=async()=>{
  setMigrating(true);setResult(null);
  const toMigrate=Object.values(allPlayers).filter(p=>
   p.photo_url&&p.photo_url.startsWith('http')&&!p.photo_url.includes('/storage/v1/object/public/')
  );
  showToast("Migration de "+toMigrate.length+" photos...","#A78BFA");
  let done=0,skipped=0,failed=0;
  for(const p of toMigrate){
   try{
    const permUrl=await supaUploadPhotoFromUrl(p.photo_url,'players');
    if(permUrl!==p.photo_url){
     await supaUpsertPlayer({...p,photo_url:permUrl,avatar_url:permUrl});
     setPlayers(prev=>{const n={...prev};const k=(p.name||"").toLowerCase().trim();if(n[k])n[k]={...n[k],photo_url:permUrl,avatar_url:permUrl};return n;});
     done++;
    }else skipped++;
   }catch(e){failed++;console.warn("Migration failed for",p.name,e);}
  }
  setResult({done,skipped,failed});
  setMigrating(false);
  showToast("✓ "+done+" photos migrées","#22C55E");
 };

 return(
  <div style={{marginTop:10}}>
   <button onClick={migrate} disabled={migrating}
    style={{width:"100%",padding:"11px",background:"rgba(167,139,250,0.08)",border:"1px solid rgba(167,139,250,0.25)",borderRadius:10,color:"#A78BFA",fontWeight:700,fontSize:13,cursor:migrating?"not-allowed":"pointer",fontFamily:"'Inter',sans-serif",marginBottom:result?8:0}}>
    {migrating?"Migration en cours...":<><Ic n="cloud" s={13}/> Migrer toutes les photos vers Supabase Storage</>}
   </button>
   {result&&(
    <div style={{background:"rgba(167,139,250,.06)",border:"1px solid rgba(167,139,250,.15)",borderRadius:10,padding:"10px 14px",fontSize:12}}>
     <div style={{color:"#22C55E",fontWeight:700}}>✓ {result.done} photos migrées</div>
     {result.skipped>0&&<div style={{color:"#6B7280"}}>↷ {result.skipped} déjà en storage</div>}
     {result.failed>0&&<div style={{color:"#EF4444"}}>✗ {result.failed} échouées</div>}
    </div>
   )}
  </div>
 );
}

export const TourneyLogos=memo(function TourneyLogos({mediaStore,setMediaStore,showToast,activeTourneys={},savedTourneys={},leagues={},stats={},onDeleteTourney}){
 const GAMES=["CS2","LoL","Dota2","Valorant"];
 const [open,setOpen]=useState(false);
 const [activeGame,setActiveGame]=useState("CS2");
 const [urlInput,setUrlInput]=useState({});
 const [saving,setSaving]=useState({});
 const GAME_COLORS={CS2:"#F59E0B",LoL:"#A78BFA",Dota2:"#EF4444",Valorant:"#22C55E"};

 const getKey=(game,name)=>"tourney_"+game+"_"+name;
 const getLogo=(game,name)=>mediaStore[getKey(game,name)]||null;
 const isOK=(url)=>url&&url.includes('/storage/v1/object/public/');

 // Get all tourneys per game (active + saved)
 const getTourneys=(game)=>{
  const names=[];
  if(activeTourneys[game]&&activeTourneys[game].name) names.push(activeTourneys[game].name);
  if(savedTourneys&&savedTourneys[game]) savedTourneys[game].forEach(n=>{if(!names.includes(n))names.push(n);});
  const DEF={LoL:["LCK","LPL","LEC","LCS","LCP","CBLOL"],Valorant:["VCT Americas","VCT EMEA","VCT Pacific","VCT China"]};
  [...(DEF[game]||[]),...((leagues&&leagues[game])||[])].forEach(n=>{if(n&&!names.includes(n))names.push(n);});
  const has=n=>!!mediaStore["tourney_"+game+"_"+n];
  return names.map((n,i)=>[n,i]).sort((a,b)=>(has(a[0])?1:0)-(has(b[0])?1:0)||a[1]-b[1]).map(x=>x[0]);
 };

 const save=async(game,name,direct)=>{
  const k=game+"_"+name;
  const url=(direct||urlInput[k]||"").trim();
  if(!url)return showToast("URL requise","#EF4444");
  setSaving(s=>({...s,[k]:true}));
  let finalUrl=url;
  if(finalUrl.startsWith('http')&&!finalUrl.includes('/storage/v1/object/public/')){
   try{finalUrl=await supaUploadPhotoFromUrl(finalUrl,'tourneys');}catch(e){}
  }
  _MEDIA_TOUCH[getKey(game,name)]=Date.now();
  const s={..._GLOBAL_MEDIA_STORE,...mediaStore,[getKey(game,name)]:finalUrl};
  definir__GLOBAL_MEDIA_STORE(s);
  setMediaStore(s);
   applyMediaStore(s);
  
  showToast("✓ "+name,"#22C55E");
  setUrlInput(u=>({...u,[k]:""}));
  setSaving(s=>({...s,[k]:false}));
 };

 const remove=(game,name)=>{
  const key=getKey(game,name);_MEDIA_TOUCH[key]=Date.now();
  if(!window.confirm("Retirer le logo de « "+name+" » ?"))return;
  cloudDb("media_store?key=eq."+encodeURIComponent("logo:"+key),{method:"DELETE"}).catch(()=>{});
  const s={...mediaStore};delete s[key];definir__GLOBAL_MEDIA_STORE(s);
  setMediaStore(s);
  
  showToast("Logo supprimé","#EF4444");
 };

 const gamesWithTourneys=GAMES.filter(g=>getTourneys(g).length>0);
 if(gamesWithTourneys.length===0)return null;

 return(
  <div style={{marginBottom:8}}>
   <SuiviHead n="trophy" color="#fbbf24" title="Logos des tournois" sub={gamesWithTourneys.length+" jeu(x) · "+gamesWithTourneys.reduce((a,g)=>a+getTourneys(g).length,0)+" tournois"} open={open} onClick={()=>setOpen(o=>!o)}/>
   {open&&(
    <div style={SV_BODY}>
     {/* Game tabs */}
     <div style={{display:"flex",gap:6,marginBottom:12}}>
      {GAMES.map(g=>{
       const count=getTourneys(g).length;
       const isActive=activeGame===g;
       return(
        <button key={g} onClick={()=>setActiveGame(g)}
         style={{flex:1,padding:"8px 4px",borderRadius:10,border:"2px solid "+(isActive?GAME_COLORS[g]:"transparent"),background:isActive?"rgba(255,255,255,.05)":"rgba(255,255,255,.02)",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:3,opacity:count===0?.35:1}}>
         <GameLogo game={g} size={18}/>
         {count>0&&<span style={{fontSize:8,color:isActive?GAME_COLORS[g]:"#6B7280",fontWeight:700}}>{count}</span>}
        </button>
       );
      })}
     </div>

     {/* Tourneys for active game */}
     {(()=>{
      const tourneys=getTourneys(activeGame);
      if(tourneys.length===0)return(
       <div style={{textAlign:"center",fontSize:11,color:"#4a5a6e",padding:"20px 0"}}>
        Aucun tournoi pour {activeGame}
       </div>
      );
      return(
       <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {tourneys.map(name=>{
         const k=activeGame+"_"+name;
         const logo=getLogo(activeGame,name);
         const isActif=activeTourneys[activeGame]&&activeTourneys[activeGame].name===name;
         return(
          <div key={name} style={{background:"rgba(255,255,255,.03)",borderRadius:10,padding:"10px 12px",border:"1px solid rgba(255,255,255,.05)"}}>
           <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
            {logo
             ?<img src={logo.replace('__FAILED__','')} alt={name} style={{width:32,height:32,borderRadius:6,objectFit:"contain",flexShrink:0}} onError={e=>e.target.style.opacity=".2"}/>
             :<div style={{width:32,height:32,borderRadius:6,background:"#111827",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#374151"}}>?</div>}
            <div style={{flex:1}}>
             <div style={{fontSize:12,fontWeight:700,color:"#E5E7EB"}}>{name}</div>
             <div style={{display:"flex",gap:6,alignItems:"center",marginTop:2}}>
              {stats[activeGame+"||"+name]&&<span style={{fontSize:11,color:"#cbd5e1",fontWeight:800}}>{stats[activeGame+"||"+name].w}-{stats[activeGame+"||"+name].l}</span>}
              {isActif&&<span style={{fontSize:9,color:"#22C55E",fontWeight:700}}>● ACTIF</span>}
              {logo&&<span style={{fontSize:9,color:isOK(logo)?"#22C55E":"#F59E0B",fontWeight:700}}>{isOK(logo)?"● Supabase":"● Externe"}</span>}
             </div>
            </div>
            {logo&&<button onClick={()=>remove(activeGame,name)} title="Retirer le logo" style={{padding:"4px 7px",background:"rgba(239,68,68,.06)",border:"1px solid rgba(239,68,68,.15)",borderRadius:5,color:"#EF4444",fontSize:10,cursor:"pointer"}}>✕</button>}
            {onDeleteTourney&&<button onClick={()=>onDeleteTourney(activeGame,name)} title="Supprimer le tournoi" style={{width:32,height:32,background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.3)",borderRadius:9,color:"#EF4444",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="trash" s={14}/></button>}
           </div>
           <ImageInput
            value={urlInput[k]||logo||""}
            onVerify={async u=>{const r=await cloudDb("media_store?select=value&key=eq."+encodeURIComponent("logo:"+getKey(activeGame,name)));return !!(r&&r[0]&&String(r[0].value).includes(u.slice(-40)));}}
            onChange={v=>{setUrlInput(u=>({...u,[k]:v}));const t=(v||"").trim();if(!t){remove(activeGame,name);return;}save(activeGame,name,t);}}
            folder="tourneys" size={26} radius="6px"
            placeholder={logo?"Changer le logo...":"URL ou fichier..."}
            showToast={showToast}
           />
           {(urlInput[k]||"").trim()&&(
            <button onClick={()=>save(activeGame,name)} disabled={saving[k]}
             style={{width:"100%",marginTop:6,padding:"7px",background:"rgba(34,197,94,.15)",border:"1px solid rgba(34,197,94,.3)",borderRadius:8,color:"#22C55E",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
             {saving[k]?"Sauvegarde...":"✓ Sauvegarder"}
            </button>
           )}
          </div>
         );
        })}
       </div>
      );
     })()}
    </div>
   )}
  </div>
 );
});
// ── Logos sombres sur fond sombre : passés automatiquement en blanc ──
// Un logo (fond transparent) dont les pixels visibles sont presque tous foncés reçoit un filtre « blanc ».
// Les photos (sans transparence) ne sont jamais touchées. Résultat mémorisé par image.
(function(){
 if(typeof window==="undefined"||window.__darkLogoFix)return;window.__darkLogoFix=true;
 let cache={};try{cache=JSON.parse(localStorage.getItem("dark_logos_v2")||"{}");}catch(e){}
 const save=()=>{try{localStorage.setItem("dark_logos_v2",JSON.stringify(cache));}catch(e){}};
 const apply=(img,dark)=>{if(dark&&!img.dataset.noInvert){img.style.filter="brightness(0) invert(1)";img.dataset.whitened="1";}};
 const analyse=src=>new Promise(res=>{const im=new Image();if(!src.startsWith("data:"))im.crossOrigin="anonymous";
  im.onload=()=>{try{const W=48,H=Math.max(1,Math.round(48*im.naturalHeight/Math.max(1,im.naturalWidth)));const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.drawImage(im,0,0,W,H);
   const d=x.getImageData(0,0,W,H).data;let tr=0,vis=0,dark=0;for(let i=0;i<d.length;i+=4){const a=d[i+3];if(a<40){tr++;continue;}vis++;const l=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];if(l<70)dark++;}
   const n=W*H;res(tr/n>0.15&&vis>0&&dark/vis>0.82);}catch(e){res(null);}};im.onerror=()=>res(null);im.src=src;});
 document.addEventListener("load",async e=>{const img=e.target;if(!img||img.tagName!=="IMG")return;const src=img.currentSrc||img.src;if(!src||img.dataset.whitened)return;
  if(img.naturalWidth<8||img.naturalWidth>1200)return;
  if(/\/players\/|\/avatars?\//i.test(src)||img.closest("[data-photo]"))return;
  if(src in cache){apply(img,cache[src]);return;}
  const r=await analyse(src);if(r===null)return;cache[src]=r;save();apply(img,r);},true);
})();
// Vérifie qu'une image s'affiche vraiment (lien valide, fichier accessible)
if(typeof document!=="undefined"&&!document.getElementById("kf-spin")){const st=document.createElement("style");st.id="kf-spin";st.textContent="@keyframes spin{to{transform:rotate(360deg)}}";document.head.appendChild(st);}
export function ClubsTab({bets,allPlayers,teamLogos}){
 const [game,setGame]=useState("LoL");
 const [q,setQ]=useState("");const [topN,setTopN]=useState(5);
 const clubs=useMemo(()=>{
  const m={};
  bets.forEach(b=>{if(b.game!==game)return;const t=clubOfBet(b,allPlayers);if(!t)return;(m[t]=m[t]||[]).push(b);});
  return Object.entries(m).map(([t,l])=>({team:t,...psAgg(l)})).filter(x=>x.n>=3);
 },[bets,allPlayers,game]);
 const best=[...clubs].sort((a,b)=>b.profit-a.profit).filter(x=>x.profit>0).slice(0,topN);
 const worst=[...clubs].sort((a,b)=>a.profit-b.profit).filter(x=>x.profit<0).slice(0,topN);
 const qn=q.trim().toLowerCase();
 const found=qn?(()=>{const m={};bets.forEach(b=>{const t=clubOfBet(b,allPlayers);if(!t||!t.toLowerCase().includes(qn))return;const k=t+"__"+b.game;(m[k]=m[k]||{team:t,game:b.game,l:[]}).l.push(b);});
  Object.values(allPlayers).forEach(p=>{if(p&&p.team&&p.team.toLowerCase().includes(qn)){const k=p.team+"__"+p.game;if(!m[k])m[k]={team:p.team,game:p.game,l:[]};}});
  return Object.values(m).map(x=>({team:x.team,game:x.game,...psAgg(x.l)})).sort((a,b)=>b.n-a.n);})():null;
 const acc=(GAME_CFG[game]||{}).accent||"#A78BFA";
 const open=c=>{const g=c.game||game;try{window.dispatchEvent(new CustomEvent("emeieks-explore",{detail:{game:g,filterType:"team",filterValue:c.team}}));}catch(e){openClubSheet(c.team,g);}};
 const mxP=Math.max(1,...clubs.map(c=>Math.abs(c.profit)));
 const Row=({c,i})=>{const g=c.game||game;const lg=clubLogo(c.team,g,teamLogos,allPlayers);const L=clubLeague(c.team,g,allPlayers,bets);const tc=(typeof teamColors==="function"&&teamColors(c.team)[0])||acc;const w=Math.round(c.n*c.wr/100);return(
  <button onClick={()=>open(c)} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"11px 12px",background:"transparent",border:"none",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
   <span style={{width:18,fontSize:12.5,fontWeight:900,color:i<3?"#fbbf24":"#5b6478",textAlign:"center"}}>{i+1}</span>
   <span style={{position:"relative",width:40,height:40,borderRadius:11,background:"#0b1220",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,boxShadow:"0 0 0 1px rgba(255,255,255,.12)"}}>
    {lg?<img src={lg} alt="" style={{width:31,height:31,objectFit:"contain"}}/>:<span style={{fontSize:11,fontWeight:900,color:"#cbd5e1"}}>{c.team.slice(0,3).toUpperCase()}</span>}
    {L&&<span title={L} style={{position:"absolute",right:-6,bottom:-6,width:20,height:20,borderRadius:6,background:"#0b1220",border:"1px solid rgba(255,255,255,.18)",display:"flex",alignItems:"center",justifyContent:"center"}}><LeagueLogo league={L} size={14}/></span>}</span>
   <span style={{flex:1,minWidth:0}}>
    <span style={{display:"block",fontSize:14.5,fontWeight:800,color:"#eef1f7",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.team}</span>
    <span style={{display:"block",fontSize:11.5,color:"#9ca3af",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{L?L+" · ":c.game?c.game+" · ":""}{c.n?w+"-"+(c.n-w)+" · "+c.wr.toFixed(0)+"% · ROI "+(c.roi>=0?"+":"")+c.roi.toFixed(1)+"%":"–"}</span>
    {c.n>0&&<span style={{display:"block",height:4,borderRadius:2,background:"rgba(255,255,255,.06)",marginTop:6,overflow:"hidden"}}><span style={{display:"block",width:Math.min(100,Math.abs(c.profit)/mxP*100)+"%",height:"100%",background:pcol(c.profit),borderRadius:2}}/></span>}</span>
   <span style={{fontSize:15,fontWeight:900,color:pcol(c.profit)}}>{money$(c.profit)}</span>
  </button>);};
 const Hero=({c})=>{if(!c)return null;const g=c.game||game;const lg=clubLogo(c.team,g,teamLogos,allPlayers);const L=clubLeague(c.team,g,allPlayers,bets);const tc=(typeof teamColors==="function"&&teamColors(c.team)[0])||acc;const w=Math.round(c.n*c.wr/100);
  return <button onClick={()=>open(c)} style={{width:"100%",display:"flex",alignItems:"center",gap:14,padding:"16px",marginBottom:12,borderRadius:18,border:"1px solid rgba(251,191,36,.35)",background:"#111827",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
   <span style={{width:62,height:62,borderRadius:16,background:"rgba(255,255,255,.95)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{lg?<img src={lg} alt="" style={{width:50,height:50,objectFit:"contain"}}/>:<b style={{color:"#0b1220"}}>{c.team.slice(0,3).toUpperCase()}</b>}</span>
   <span style={{flex:1,minWidth:0}}><span style={{display:"block",fontSize:10.5,fontWeight:800,letterSpacing:1,color:"#fde68a"}}>🏆 CLUB LE PLUS RENTABLE · {game}</span>
    <span style={{display:"block",fontSize:20,fontWeight:900,color:"#fff",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.team}</span>
    <span style={{display:"flex",alignItems:"center",gap:6,fontSize:12,color:"#cbd5e1",marginTop:2}}>{L&&<LeagueLogo league={L} size={14}/>}{L?L+" · ":""}{w}-{c.n-w} · {c.wr.toFixed(0)}%</span></span>
   <span style={{textAlign:"right"}}><span style={{display:"block",fontSize:22,fontWeight:900,color:pcol(c.profit)}}>{money$(c.profit)}</span><span style={{fontSize:11.5,color:"#cbd5e1"}}>ROI {(c.roi>=0?"+":"")+c.roi.toFixed(1)}%</span></span></button>;};
 const Box=({title,list,col})=>(
  <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,marginBottom:12,overflow:"hidden"}}>
   <div style={{padding:"11px 14px",fontSize:12,fontWeight:800,letterSpacing:0,textTransform:"none",color:col,borderBottom:"1px solid rgba(255,255,255,.05)"}}>{title}</div>
   {list.length?list.map((c,i)=><Row key={c.team+(c.game||"")} c={c} i={i}/>):<div style={{padding:14,fontSize:13,color:"#6b7280"}}>{/trouv/i.test(String(title))?"Aucun club trouvé":!clubs.length?"Pas assez de paris (min. 3 par club)":/pire/i.test(String(title))?"Aucun club en perte":"Aucun club en profit"}</div>}
  </div>);
 return(<div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:14}}>
   {["LoL","CS2","Valorant","Dota2"].map(g=>{const on=g===game;const a=(GAME_CFG[g]||{}).accent||"#A78BFA";return(
    <button key={g} onClick={()=>setGame(g)} style={{padding:"9px 4px",borderRadius:11,border:"1.5px solid "+(on?a:"rgba(255,255,255,.08)"),background:on?a+"1f":"transparent",color:on?a:"#9ca3af",fontSize:12,fontWeight:700,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4,fontFamily:"Inter,sans-serif"}}>
     <GameLogo game={g} size={20}/>{g}</button>);})}
  </div>
  <div style={{display:"flex",gap:6,marginBottom:12}}>
   <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher un club (tous les jeux)…" style={{flex:1,minWidth:0,height:40,borderRadius:11,border:"1px solid rgba(255,255,255,.1)",padding:"0 12px",color:"#eef1f7",fontSize:14,outline:"none"}}/>
   {q&&<button onClick={()=>setQ("")} style={{width:40,height:40,borderRadius:11,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#9ca3af",cursor:"pointer"}}>✕</button>}
  </div>
  {found?<Box title={found.length+" club(s) trouvé(s)"} list={found} col="#a78bfa"/>:<>
  <div style={{display:"flex",gap:6,marginBottom:12}}>{[5,10,25,50].map(n=>(
   <button key={n} onClick={()=>setTopN(n)} style={{flex:1,height:34,borderRadius:10,border:"1.5px solid "+(topN===n?"#a78bfa":"rgba(255,255,255,.08)"),background:topN===n?"rgba(124,58,237,.15)":"transparent",color:topN===n?"#c4b5fd":"#9ca3af",fontSize:13,fontWeight:800,cursor:"pointer"}}>Top {n}</button>))}</div>
  {(()=>{const tp=clubs.reduce((t,c)=>t+c.profit,0),tn=clubs.reduce((t,c)=>t+c.n,0);return <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginBottom:12}}>{[["CLUBS",clubs.length,null],["PARIS",tn,null],["PROFIT",money$(tp),pcol(tp)]].map(([l,v,c])=><div key={l} style={{background:"#111827",border:"1px solid #1F2937",borderRadius:13,padding:"10px 6px",textAlign:"center"}}><div style={{fontSize:10.5,fontWeight:800,color:"#9ca3af",letterSpacing:".6px"}}>{l}</div><div style={{fontSize:17,fontWeight:900,color:c||"#eef1f7",marginTop:2}}>{v}</div></div>)}</div>;})()}
  <Box title={"Top "+topN+" meilleurs clubs"} list={best} col="#22C55E"/>
  <Box title={"Top "+topN+" pires clubs"} list={worst} col="#EF4444"/></>}
  
 </div>);
}
export function ClubBetPicker({pick,setPick,onClose}){
 const toggle=id=>setPick(x=>{const n=new Set(x.sel);n.has(id)?n.delete(id):n.add(id);return{...x,sel:n};});
 const all=on=>setPick(x=>({...x,sel:new Set(on?x.list.map(b=>String(b.id)):[])}));
 const ok=()=>{try{window.dispatchEvent(new CustomEvent("emeieks-player-team",{detail:{name:pick.name,game:pick.game,team:pick.team,ids:[...pick.sel]}}));}catch(e){}onClose();};
 return(<div onClick={onClose} style={{position:"fixed",inset:0,zIndex:490,background:"rgba(0,0,0,.8)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:620,maxHeight:"85vh",background:"#0f1524",borderRadius:"20px 20px 0 0",border:"1px solid rgba(255,255,255,.08)",display:"flex",flexDirection:"column",fontFamily:"Inter,sans-serif"}}>
   <div style={{padding:"16px 16px 10px"}}>
    <div style={{fontSize:17,fontWeight:800,color:"#fff"}}>{capName(pick.name)} → <span style={{color:"#a78bfa"}}>{pick.team}</span></div>
    <div style={{fontSize:12.5,color:"#9ca3af",marginTop:4}}>Paris à importer dans ce club</div>
    <div style={{display:"flex",gap:8,marginTop:10,alignItems:"center"}}>
     <button onClick={()=>all(true)} style={{padding:"6px 12px",borderRadius:9,border:"1px solid rgba(167,139,250,.35)",background:"rgba(124,58,237,.12)",color:"#c4b5fd",fontSize:12,fontWeight:700,cursor:"pointer"}}>Tout cocher</button>
     <button onClick={()=>all(false)} style={{padding:"6px 12px",borderRadius:9,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#9ca3af",fontSize:12,fontWeight:700,cursor:"pointer"}}>Aucun</button>
     <span style={{marginLeft:"auto",fontSize:12,color:"#9ca3af"}}>{pick.sel.size}/{pick.list.length}</span>
    </div>
   </div>
   <div style={{overflowY:"auto",flex:1,borderTop:"1px solid rgba(255,255,255,.06)"}}>
    {pick.list.length===0&&<div style={{padding:16,fontSize:13,color:"#9ca3af"}}>Aucun pari pour ce joueur. Il sera seulement ajouté au club.</div>}
    {pick.list.map(b=>{const on=pick.sel.has(String(b.id));return(
     <div key={b.id} onClick={()=>toggle(String(b.id))} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 16px",borderBottom:"1px solid rgba(255,255,255,.04)",cursor:"pointer"}}>
      <span style={{width:20,height:20,borderRadius:6,border:"2px solid "+(on?"#8b5cf6":"#4b5563"),background:on?"#8b5cf6":"transparent",color:"#fff",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{on?"✓":""}</span>
      <span style={{flex:1,minWidth:0,fontSize:13,color:"#e5e7eb"}}>{String(b.datetime||"").slice(0,10)} · {b.overUnder||""} {String(b.description||"").replace(/^(Over|Under)\s/,"")}<span style={{color:"#9ca3af"}}> · {b.team||"—"}</span></span>
      <span style={{fontSize:13,fontWeight:800,color:(b.profit||0)>=0?"#22C55E":"#EF4444"}}>{b.status==="pending"?"…":fmtM(b.profit||0)}</span>
     </div>);})}
   </div>
   <div style={{display:"flex",gap:8,padding:"12px 16px calc(12px + env(safe-area-inset-bottom))"}}>
    <button onClick={onClose} style={{flex:1,height:44,borderRadius:12,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#9ca3af",fontWeight:800,cursor:"pointer"}}>Annuler</button>
    <button onClick={ok} style={{flex:2,height:44,borderRadius:12,border:"none",background:"#7c3aed",color:"#fff",fontWeight:800,cursor:"pointer"}}>Confirmer</button>
   </div>
  </div>
 </div>);
}
// ── Map pool d'une équipe CS2 : winrate, % joué, picks, bans, rounds… par map ──
export const CS_ACTIVE=["Ancient","Anubis","Cache","Dust2","Inferno","Mirage","Nuke","Train"];

// Recherche d'un joueur dans un jeu (Stats → Jeux) → ouvre sa fiche
export function GamePlayerSearch({game,bets,allPlayers,teamLogos={}}){
 const [q,setQ]=useState("");
 const acc=(GAME_CFG[game]||{}).accent||"#A78BFA";
 const res=useMemo(()=>{
  const ql=q.toLowerCase().trim();if(!ql)return [];
  const m={};
  bets.forEach(b=>{if(b.game!==game)return;const k=(b.player||"").toLowerCase().trim();if(!k||!k.includes(ql))return;(m[k]=m[k]||[]).push(b);});
  Object.values(allPlayers).forEach(p=>{if(p&&p.game===game){const k=(p.name||"").toLowerCase().trim();if(k.includes(ql)&&!m[k])m[k]=[];}});
  return Object.entries(m).map(([k,l])=>{const p=allPlayers[k]||{name:l[0]?.player||k};return{k,p,...psAgg(l)};})
   .sort((a,b)=>(a.k.startsWith(ql)?0:1)-(b.k.startsWith(ql)?0:1)||b.n-a.n).slice(0,8);
 },[q,bets,allPlayers,game]);
 return(
  <div style={{padding:"12px 14px 8px",borderTop:"1px solid #1F2937"}}>
   <div style={{position:"relative"}}>
    <span style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",color:"#6b7280",display:"flex"}}><Ic n="target" s={14}/></span>
    <input value={q} onChange={e=>setQ(e.target.value)} placeholder={"Rechercher un joueur "+game+"…"}
     style={{width:"100%",boxSizing:"border-box",padding:"10px 34px",borderRadius:11,border:"1px solid "+(q?acc+"66":"#1F2937"),background:"#0b1120",color:"#e5e7eb",fontSize:13.5,fontFamily:"Inter,sans-serif",outline:"none"}}/>
    {q&&<button onClick={()=>setQ("")} aria-label="Effacer" style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:"#6b7280",cursor:"pointer",display:"flex"}}><Ic n="x" s={14}/></button>}
   </div>
   {q&&(res.length===0
    ?<div style={{fontSize:12,color:"#6b7280",padding:"10px 2px 4px"}}>Aucun joueur {game} pour « {q} »</div>
    :<div style={{marginTop:8,border:"1px solid #1F2937",borderRadius:11,overflow:"hidden"}}>
     {res.map((r,i)=>{const ph=r.p.photo_url||r.p.avatar_url;const lg=r.p.team&&(teamLogos[r.p.team+"__"+game]||r.p.team_logo_url);return(
      <button key={r.k} onClick={()=>openPlayerSheet(r.p.name)} style={{width:"100%",display:"flex",alignItems:"center",gap:11,padding:"9px 11px",background:"#0f1524",border:"none",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
       <span style={{width:36,height:36,borderRadius:18,overflow:"hidden",background:"rgba(255,255,255,.05)",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
        {ph?<img src={ph} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:<span style={{fontSize:14,fontWeight:800,color:"#9ca3af"}}>{(r.p.name||"?")[0].toUpperCase()}</span>}</span>
       <span style={{flex:1,minWidth:0}}>
        <span style={{display:"flex",alignItems:"center",gap:6,fontSize:14,fontWeight:800,color:"#eef1f7"}}>{capName(r.p.name)}{lg&&<img src={lg} alt="" style={{width:15,height:15,objectFit:"contain"}}/>}</span>
        <span style={{fontSize:11.5,color:"#7c8599"}}>{[r.p.team,r.p.role].filter(Boolean).join(" · ")}{r.n?(r.p.team||r.p.role?" · ":"")+r.n+" paris · "+r.wr.toFixed(0)+"%":""}</span>
       </span>
       <span style={{fontSize:14,fontWeight:800,color:r.n?pcol(r.profit):"#4b5563"}}>{r.n?money$(r.profit):"—"}</span>
       <span style={{color:"#6b7280"}}>›</span>
      </button>);})}
    </div>)}
  </div>);
}
export function TourSheet({name,game,bets,allPlayers,teamLogos,onClose}){
 const logo=tourLogoSrc(name);
 const acc=(GAME_CFG[game]||{}).accent||"#A78BFA";
 const col=useLogoColor(logo,acc);
 useEffect(()=>{const k=e=>{if(e.key==="Escape")onClose();};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[onClose]);
 const mine=useMemo(()=>bets.filter(b=>b.game===game&&tourOfBet(b,allPlayers)===name),[bets,game,name,allPlayers]);
 const tot=psAgg(mine);
 const pending=mine.filter(b=>b.status==="pending").length;
 const isHS=b=>!!b.isHeadshot||/headshot/i.test(b.description||"");
 const grp=(fn,list=mine)=>{const m={};list.forEach(b=>{const k=fn(b);if(k==null)return;(m[k]=m[k]||[]).push(b);});return Object.entries(m).map(([k,l])=>({k,l,...psAgg(l)})).filter(r=>r.n>0);};
 const lineK=b=>{const m=/(\d+(?:\.\d+)?)\s+(Kills|Headshots)/i.exec(b.description||"");return m?m[1]+" "+(/head/i.test(m[2])?"Headshots":"Kills"):null;};
 const players=grp(b=>b.player?capName(b.player):null).sort((a,b)=>b.profit-a.profit);
 const clubs=grp(b=>clubOfBet(b,allPlayers)).sort((a,b)=>b.profit-a.profit);
 const maps=grp(b=>b.mapTag||"Sans map").sort((a,b)=>a.k.localeCompare(b.k));
 const kl=grp(b=>{const k=lineK(b);return k&&!/Head/.test(k)?k:null;}).sort((a,b)=>parseFloat(a.k)-parseFloat(b.k));
 const hl=grp(b=>{const k=lineK(b);return k&&/Head/.test(k)?k:null;}).sort((a,b)=>parseFloat(a.k)-parseFloat(b.k));
 const Pair=({title,a,b,la,lb,ca,cb})=>{const A=psAgg(a),B=psAgg(b);if(!A.n&&!B.n)return null;const box=(l,x,c)=>(
  <div style={{flex:1,minWidth:0,background:"#0f1524",border:"1px solid rgba(255,255,255,.07)",borderRadius:14,padding:"12px 13px"}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}><span style={{fontSize:13,fontWeight:800,color:c}}>{l}</span><span style={{fontSize:11,color:"#6b7280"}}>{x.n} paris</span></div>
   <div style={{fontSize:22,fontWeight:900,color:x.n?pcol(x.profit):"#4b5563",marginTop:6}}>{x.n?money$(x.profit):"—"}</div>
   <div style={{fontSize:11.5,color:"#7c8599",marginTop:2}}>{x.n?x.wr.toFixed(0)+"% · ROI "+(x.roi>=0?"+":"")+x.roi.toFixed(1)+"%":"Aucun pari"}</div>
  </div>);
  return(<div style={{marginBottom:14}}>
   <div style={{fontSize:12,fontWeight:800,letterSpacing:0,textTransform:"none",color:"#9ca3af",margin:"4px 2px 8px"}}>{title}</div>
   <div style={{display:"flex",gap:8}}>{box(la,A,ca)}{box(lb,B,cb)}</div></div>);};
 const List=({title,rows,onPick,logoOf,limit=8})=>{const[all,setAll]=useState(false);if(!rows.length)return null;const shown=all?rows:rows.slice(0,limit);return(
  <div style={{marginBottom:14}}>
   <div style={{fontSize:12,fontWeight:800,letterSpacing:0,textTransform:"none",color:"#9ca3af",margin:"4px 2px 8px"}}>{title}</div>
   <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,overflow:"hidden"}}>
    {shown.map((r,i)=>{const lg=logoOf&&logoOf(r.k);return(
     <div key={r.k} onClick={onPick?()=>onPick(r.k):undefined} style={{display:"flex",alignItems:"center",gap:11,padding:"10px 13px",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",cursor:onPick?"pointer":"default"}}>
      {logoOf&&<span style={{width:28,height:28,borderRadius:8,background:"rgba(255,255,255,.04)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,overflow:"hidden"}}>{lg?<img src={lg} alt="" style={{width:24,height:24,objectFit:"contain"}}/>:<span style={{fontSize:10,fontWeight:800,color:"#9ca3af"}}>{r.k.slice(0,3).toUpperCase()}</span>}</span>}
      <span style={{flex:1,minWidth:0}}>
       <span style={{display:"block",fontSize:14,fontWeight:700,color:"#eef1f7",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.k}</span>
       <span style={{fontSize:11.5,color:"#7c8599"}}>{r.won}-{r.lost} · {r.wr.toFixed(0)}% · ROI {(r.roi>=0?"+":"")+r.roi.toFixed(1)}%</span>
      </span>
      <span style={{fontSize:15,fontWeight:800,color:pcol(r.profit)}}>{money$(r.profit)}</span>
     </div>);})}
    {rows.length>limit&&<button onClick={()=>setAll(v=>!v)} style={{width:"100%",padding:10,background:"transparent",border:"none",borderTop:"1px solid rgba(255,255,255,.05)",color:"#a78bfa",fontSize:12.5,fontWeight:700,cursor:"pointer"}}>{all?"Voir moins":"Voir les "+rows.length}</button>}
   </div></div>);};
 const Stat=({l,v,c})=>(<div style={{flex:1,minWidth:0,background:"#0f1524",border:"1px solid rgba(255,255,255,.07)",borderRadius:14,padding:"12px 8px",textAlign:"center"}}>
  <div style={{fontSize:11,color:"#7c8599",fontWeight:700,textTransform:"none",letterSpacing:0}}>{l}</div>
  <div style={{fontSize:19,fontWeight:900,color:c||"#eef1f7",marginTop:4}}>{v}</div></div>);
 const playerLogo=nm=>{const p=allPlayers[(nm||"").toLowerCase().trim()];return p?(p.photo_url||p.avatar_url||null):null;};
 return(
  <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:455,background:"rgba(0,0,0,.75)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",overflowY:"auto"}}>
   <div onClick={e=>e.stopPropagation()} style={{maxWidth:760,margin:"0 auto",minHeight:"100%",background:"#0B1220",paddingBottom:40}}>
    <div style={{position:"relative",overflow:"hidden",containerType:"inline-size",background:"radial-gradient(120% 150% at 88% 30%,"+col+"55 0%,rgba(11,18,32,0) 58%),linear-gradient(180deg,#0d1830 0%,#09101f 100%)",borderBottom:"3px solid "+col}}>
     <div style={{position:"absolute",left:"2%",top:"50%",transform:"translateY(-50%)",fontSize:"min(150px, calc(96cqw / "+(Math.max(4,name.length)*0.66).toFixed(2)+"))",fontWeight:900,letterSpacing:-2,whiteSpace:"nowrap",color:"transparent",WebkitTextStroke:"1.5px "+col+"66",pointerEvents:"none",textTransform:"none",lineHeight:1}}>{name}</div>
     <button onClick={onClose} aria-label="Fermer" style={{position:"absolute",top:12,left:12,zIndex:3,width:36,height:36,borderRadius:18,border:"none",background:"rgba(0,0,0,.4)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={16} w={2.6}/></button>
     <div style={{position:"relative",zIndex:2,display:"flex",alignItems:"center",gap:16,padding:"64px 18px 24px",minHeight:190}}>
      {logo?<img src={logo} alt={name} style={{width:"clamp(76px,20vw,112px)",height:"clamp(76px,20vw,112px)",objectFit:"contain",flexShrink:0,filter:"drop-shadow(0 6px 18px rgba(0,0,0,.5))"}}/>
       :<div style={{width:90,height:90,borderRadius:22,background:"rgba(251,191,36,.12)",border:"1px solid rgba(251,191,36,.3)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fbbf24",flexShrink:0}}><Ic n="trophy" s={40}/></div>}
      <div style={{flex:1,minWidth:0}}>
       <div style={{fontSize:"clamp(24px,7vw,38px)",fontWeight:900,color:"#fff",letterSpacing:-1,lineHeight:1.05}}>{name}</div>
       <div style={{display:"flex",alignItems:"center",gap:7,marginTop:10,flexWrap:"wrap",fontSize:14,color:"#cbd5e1",fontWeight:600}}>
        <GameLogo game={game} size={18}/><span style={{color:acc}}>{game}</span>
        <span style={{color:"#5b6478"}}>•</span><span>{tot.won} - {tot.lost}</span>
        {pending>0&&<><span style={{color:"#5b6478"}}>•</span><span>{pending} en cours</span></>}
       </div>
      </div>
      {tot.n>0&&<div style={{alignSelf:"flex-end",fontSize:"clamp(26px,7vw,42px)",fontWeight:900,letterSpacing:-1,color:pcol(tot.profit),textShadow:"0 2px 14px rgba(0,0,0,.6)"}}>{money$(tot.profit)}</div>}
     </div>
    </div>
    <div style={{padding:"14px 14px 0"}}>
     <div style={{display:"flex",gap:8,marginBottom:16}}>
      <Stat l="Paris" v={tot.n}/><Stat l="Réussite" v={tot.wr.toFixed(0)+"%"}/><Stat l="ROI" v={(tot.roi>=0?"+":"")+tot.roi.toFixed(1)+"%"} c={pcol(tot.roi)}/><Stat l="Cote moy." v={tot.odds?tot.odds.toFixed(2):"—"}/>
     </div>
     <Pair title="Over / Under" a={mine.filter(b=>b.overUnder==="Over")} b={mine.filter(b=>b.overUnder==="Under")} la="Over" lb="Under" ca="#22C55E" cb="#60A5FA"/>
     <Pair title="Live / Pas live" a={mine.filter(b=>b.isLive)} b={mine.filter(b=>!b.isLive)} la="Live" lb="Pas live" ca="#EF4444" cb="#cbd5e1"/>
     {(game==="CS2"||game==="Valorant")&&<Pair title="Headshots / Kills" a={mine.filter(isHS)} b={mine.filter(b=>!isHS(b))} la="Headshots" lb="Kills" ca="#F472B6" cb="#A78BFA"/>}
     <List title="Joueurs" rows={players} onPick={nm=>{onClose();openPlayerSheet(nm);}} logoOf={playerLogo}/>
     <List title="Clubs" rows={clubs} onPick={t=>{onClose();openClubSheet(t,game);}} logoOf={t=>clubLogo(t,game,teamLogos,allPlayers)} limit={6}/>
     <List title="Maps" rows={maps}/>
     <List title="Lignes Kills" rows={kl} limit={10}/>
     <List title="Lignes Headshots" rows={hl} limit={10}/>
     {mine.length===0&&<div style={{padding:24,textAlign:"center",color:"#6b7280"}}>Aucun pari sur ce tournoi.</div>}
    </div>
   </div>
  </div>);
}

// ── NETTOYAGE : doublons de joueurs, paris sans club / sans tournoi ──────────
export function TourDeletePanel({bets,setBets,savedTourneys,setSavedTourneys,activeTourneys,setActiveTourneys,mediaStore,setMediaStore,showToast}){
 const [open,setOpen]=useState(false);
 const [game,setGame]=useState("CS2");
 const items=useMemo(()=>{const m={};const add=(n,kind)=>{if(!n)return;const k=n;if(!m[k])m[k]={name:n,kind,n:0};};
  ((savedTourneys||{})[game]||[]).forEach(n=>add(n,"Tournoi"));if(activeTourneys&&activeTourneys[game]&&activeTourneys[game].name)add(activeTourneys[game].name,"Tournoi");
  const cT={},cL={};bets.forEach(b=>{if(b.game!==game)return;if(b.tournament){add(b.tournament,"Tournoi");cT[b.tournament]=(cT[b.tournament]||0)+1;}if(b.league){add(b.league,"Ligue");if(b.league!==b.tournament)cL[b.league]=(cL[b.league]||0)+1;}});
  Object.values(m).forEach(it=>{const t=cT[it.name]||0,l=cL[it.name]||0;it.n=t+l;it.kind=l>t?"Ligue":(t?"Tournoi":it.kind);it.detail=t&&l?t+" en tournoi · "+l+" en ligue":"";});
  return Object.values(m).sort((a,b)=>a.name.localeCompare(b.name));},[bets,savedTourneys,activeTourneys,game]);
 const del=it=>{
  if(!window.confirm("Supprimer « "+it.name+" » ("+game+") ?\n"+(it.n?it.n+" pari(s) perdront ce "+(it.kind==="Ligue"?"nom de ligue":"tournoi")+" (les paris restent).":"Aucun pari lié.")))return;
  setSavedTourneys&&setSavedTourneys(p=>{const n={...(p||{})};n[game]=(n[game]||[]).filter(x=>x!==it.name);return n;});
  if(activeTourneys&&activeTourneys[game]&&activeTourneys[game].name===it.name)setActiveTourneys&&setActiveTourneys(p=>{const n={...(p||{})};delete n[game];return n;});
  const k="tourney_"+game+"_"+it.name;if(mediaStore&&mediaStore[k]){const s={...mediaStore};delete s[k];setMediaStore(s);}
  setBets(prev=>prev.map(b=>{if(b.game!==game)return b;let nb=b;if(b.tournament===it.name)nb={...nb,tournament:""};if(b.league===it.name)nb={...nb,league:""};return nb;}));
  showToast&&showToast(it.name+" supprimé","#EF4444");
 };
 return(<div style={{marginBottom:8}}>
  <SuiviHead n="trash" color="#EF4444" title="Supprimer tournois / ligues" open={open} onClick={()=>setOpen(o=>!o)}/>
  {open&&<div style={SV_BODY}>
   <div style={{display:"flex",gap:6,marginBottom:10}}>{["CS2","LoL","Dota2","Valorant"].map(g=><button key={g} onClick={()=>setGame(g)} style={{flex:1,padding:"8px 4px",borderRadius:10,border:"2px solid "+(game===g?"#a78bfa":"transparent"),background:"rgba(255,255,255,.03)",cursor:"pointer",display:"flex",justifyContent:"center"}}><GameLogo game={g} size={18}/></button>)}</div>
   {items.length===0&&<div style={{fontSize:12,color:SV.sub,padding:10,textAlign:"center"}}>Rien pour {game}</div>}
   {items.map(it=>(<div key={it.name} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 4px",borderTop:"1px solid "+SV.line}}>
    <LeagueLogo league={it.name} size={22}/>
    <div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:700,color:SV.text}}>{it.name}</div><div style={{fontSize:11.5,color:SV.sub}}>{it.kind} · {it.n} pari(s){it.detail?" ("+it.detail+")":""}</div></div>
    <button onClick={()=>del(it)} style={{padding:"7px 11px",borderRadius:9,border:"1px solid rgba(239,68,68,.3)",background:"rgba(239,68,68,.1)",color:"#EF4444",fontSize:12,fontWeight:800,cursor:"pointer",display:"flex",alignItems:"center",gap:5}}><Ic n="trash" s={12}/>Supprimer</button>
   </div>))}
  </div>}
 </div>);
}
export function definir__LEAGUES_SEEN(v){_LEAGUES_SEEN=v;return v;}
