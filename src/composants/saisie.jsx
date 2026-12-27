// Pavé numérique, choix du joueur, collage d'images
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { APP_ICON } from "../donnees/images.js";
import { blobToSmallDataUrl, checkImage, supaUploadPhoto, supaUploadPhotoFromUrl } from "../donnees/photos.js";
import { Ic } from "./base.jsx";
import { Avatar, LeagueLogo, TeamLogo, capName, tourLogoSrc } from "./logos.jsx";
import { PosIcon } from "../joueurs/roles.jsx";

// NumPad 
export function NumPad({value,onChange,placeholder,step,id}){
 const isDecimal=step==="0.01"||step==="0.5"||step==="1"; // all fields allow decimals
 return(
 <div style={{position:"relative"}}>
 <input
 id={id}
 type="text"
 inputMode="decimal"
 placeholder={placeholder}
 value={value||""}
 onChange={e=>{
 // Accept both . and , as decimal separator
 let v=e.target.value.replace(/,/g,".");
 v=v.replace(/[^0-9.]/g,"");
 const parts=v.split(".");
 if(parts.length>2)return;
 onChange(v);
 }}
 onBlur={e=>{
 // Convert shorthand odds only (e.g. 175 → 1.75) — NOT for stake fields (step="1")
 if(step==="1")return;
 if(step!=="0.01")return;
 let v=e.target.value.replace(/,/g,".").replace(/[^0-9.]/g,"");
 if(v&&!v.includes(".")&&parseInt(v)>=100){
 onChange((parseInt(v)/100).toFixed(2));
 }
 }}
 style={{
 width:"100%",
 background:"transparent",
 WebkitAppearance:"none",
 MozAppearance:"textfield",
 border:"none",
 padding:"12px 14px",
 color:value?"#eef3ff":"#5a6478",
 fontSize:20,
 fontFamily:"'Inter',system-ui,sans-serif",
 fontWeight:value?700:400,
 outline:"none",
 boxSizing:"border-box",
 paddingRight:value?42:14,
 WebkitTextFillColor:value?"#E5E7EB":"#6B7280",
 }}
 />
 {value&&(
 <button onMouseDown={e=>{e.preventDefault();onChange("");}}
 style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"rgba(255,255,255,0.1)",border:"none",borderRadius:"50%",width:22,height:22,color:"rgba(255,255,255,0.5)",cursor:"pointer",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Inter"}}>
 ×
 </button>
 )}
 </div>
 );
}

// PlayerAC 
// Récents: stockés dans localStorage "v7_recent_players" (max 6)
export function getRecentPlayers(){try{return JSON.parse(localStorage.getItem("v7_recent_players")||"[]");}catch(e){return[];}}
export function addRecentPlayer(key){
 try{
 const prev=getRecentPlayers().filter(k=>k!==key);
 localStorage.setItem("v7_recent_players",JSON.stringify([key,...prev].slice(0,6)));
 }catch(e){}
}

export const PlayerAC=forwardRef(function PlayerAC({value,onChange,allPlayers,onConfirm,activeTourneys={},betFreq={}},fwdRef){
 const [open,setOpen]=useState(false);
 const [inputVal,setInputVal]=useState(value);
 const ref=useRef(null);
 const inputRef=useRef(null);
 const debounceRef=useRef(null);
 const [recents,setRecents]=useState(()=>getRecentPlayers());
 useImperativeHandle(fwdRef,()=>({focus:()=>{if(inputRef.current){inputRef.current.focus();setOpen(true);}}}));

 useEffect(()=>{setInputVal(value);},[value]);

 const isConfirmed=useMemo(()=>{const p=allPlayers[inputVal.toLowerCase().trim()];return !!(p&&String(p.team||"").trim());},[allPlayers,inputVal]);

 const sugg=useMemo(function(){
 const q=inputVal.toLowerCase().trim();
 if(q.length<1){
 // Sans query → joueurs les plus betés en premier (fusion récents + fréquence)
 // Prendre top 8 par fréquence de bets
 const topByFreq=Object.entries(betFreq)
 .filter(([k])=>allPlayers[k]&&String(allPlayers[k].team||"").trim())
 .sort((a,b)=>b[1]-a[1])
 .slice(0,8)
 .map(([k])=>k);
 // Fusionner: récents d'abord, puis top fréquence, dédupliqué
 const merged=[...recents,...topByFreq.filter(k=>!recents.includes(k))].slice(0,7);
 return merged
 .filter(k=>allPlayers[k]&&String(allPlayers[k].team||"").trim())
 .map(k=>[k,allPlayers[k],recents.includes(k)?'recent':'freq']);
 }
 // Agents libres cachés : seuls les joueurs avec un club sont proposés
 const all=Object.entries(allPlayers).filter(([k,p])=>p&&String(p.team||"").trim());
 // Priorité 1: commence par q, trié par fréquence desc (cherche aussi par nom sans préfixe)
 const starts=all
 .filter(([k,p])=>k.startsWith(q)||k.includes(":"+q)||(p.name&&p.name.toLowerCase().startsWith(q)))
 .sort((a,b)=>(betFreq[b[0]]||0)-(betFreq[a[0]]||0));
 // Priorité 2: contient q
 const contains=all
 .filter(([k,p])=>!starts.find(s=>s[0]===k)&&(k.includes(q)||(p.name&&p.name.toLowerCase().includes(q))))
 .sort((a,b)=>(betFreq[b[0]]||0)-(betFreq[a[0]]||0));
 return [...starts,...contains].slice(0,7).map(([k,p])=>[k,p,'search']);
 },[allPlayers,inputVal,recents,betFreq]);

 useEffect(()=>{
 function h(e){if(ref.current&&!ref.current.contains(e.target))setOpen(false);}
 document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h);
 },[]);

 const handleChange=useCallback(function(e){
 const v=e.target.value;
 setInputVal(v);setOpen(true);
 clearTimeout(debounceRef.current);
 debounceRef.current=setTimeout(()=>{
 onChange(v);
 // Auto-select only if exactly 1 match and not already exact
 const q=v.toLowerCase().trim();
 if(q.length>=2){
 var matches=Object.keys(allPlayers).filter(function(k){return String(k).toLowerCase().includes(q);});
 // Only auto-select if exactly 1 match and input is not already a complete name
 if(matches.length===1&&String(matches[0]).toLowerCase()!==q){
 const key=matches[0];
 setInputVal(key);onChange(key,{confirmed:true});setOpen(false);
 addRecentPlayer(key);setRecents(getRecentPlayers());
 setTimeout(()=>onConfirm&&onConfirm(),60);
 }
 }
 },300);
 },[onChange,allPlayers,onConfirm]);

 const handleSelect=useCallback(function(key){
 {const pp=allPlayers[key];setInputVal(String(key).includes("|")&&pp&&pp.name?pp.name:key);}onChange(key,{confirmed:true});setOpen(false);
 addRecentPlayer(key);
 setRecents(getRecentPlayers());
 // Focus auto sur champ cote après sélection joueur
 setTimeout(()=>onConfirm&&onConfirm(),60);
 },[onChange,onConfirm,allPlayers]);

 return(
 <div ref={ref} style={{position:"relative"}}>
 <div style={{position:"relative"}}>
 <input ref={inputRef} className="add-ifield" placeholder="Rechercher un joueur" value={inputVal} autoComplete="off"
 onChange={handleChange} onFocus={()=>{setRecents(getRecentPlayers());setOpen(true);}}
 style={{paddingRight:isConfirmed?42:14,height:48,background:"transparent",border:"none",outline:"none",borderRadius:0,boxShadow:"none"}}/>
 {isConfirmed&&(
 <div style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",display:"flex",alignItems:"center",justifyContent:"center",width:24,height:24,background:"rgba(34,197,94,0.15)",borderRadius:"50%",border:"1.5px solid #22C55E",pointerEvents:"none"}}>
 <span style={{color:"#22C55E",fontSize:14,lineHeight:1}}><Ic n="check" s={13}/></span>
 </div>
 )}
 </div>
 {open&&sugg.length>0&&(
 <div style={{position:"absolute",top:"calc(100% + 4px)",left:0,right:0,background:"#111827",border:"1px solid #1F2937",borderRadius:10,zIndex:500,overflow:"hidden",boxShadow:"0 8px 28px rgba(0,0,0,0.7)"}}>
 {inputVal.trim().length<1&&<div style={{padding:"8px 13px 4px",fontSize:10.5,color:"#6B7280",fontWeight:700,letterSpacing:.4}}>MES JOUEURS</div>}
 {sugg.map(([key,p,tag])=>{
 const isSelected=key===inputVal.toLowerCase().trim();
 const freq=betFreq[key]||0;
 return(
 <div key={key} onMouseDown={e=>{e.preventDefault();handleSelect(key);}}
 style={{display:"flex",alignItems:"center",gap:9,padding:"9px 13px",cursor:"pointer",borderBottom:"1px solid #1F2937",background:isSelected?"rgba(124,58,237,0.08)":"transparent"}}
 onMouseEnter={e=>e.currentTarget.style.background="rgba(124,58,237,0.1)"}
 onMouseLeave={e=>e.currentTarget.style.background=isSelected?"rgba(124,58,237,0.08)":"transparent"}>
 <Avatar name={p.name||key} game={p.game} size={32}/>
 <div style={{flex:1,minWidth:0}}>
 <div style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}>
 <span style={{fontWeight:750,fontSize:14,color:"#E5E7EB",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{capName(p.name||key)}</span>
 <PosIcon role={p.role} game={p.game} size={14}/>
 </div>
 <div style={{display:"flex",alignItems:"center",gap:5,marginTop:2,minWidth:0,fontSize:11.5,color:"#9CA3AF",whiteSpace:"nowrap"}}>
 {p.team?<><TeamLogo team={p.team} game={p.game} size={15}/><span style={{overflow:"hidden",textOverflow:"ellipsis",color:"#cbd5e1",fontWeight:600}}>{p.team}</span></>:<span style={{color:"#6B7280"}}>Agent libre</span>}
 {p.league&&tourLogoSrc(p.league)&&<span title={p.league} style={{display:"inline-flex",alignItems:"center",flexShrink:0,marginLeft:2}}><LeagueLogo league={p.league} size={15}/></span>}
 </div>
 </div>
 {(()=>{
 const t=activeTourneys[p.game];
 const hasTourney=t&&(!t.end||new Date(t.end)>=new Date());
 return(
 <div style={{display:"flex",gap:4,alignItems:"center"}}>
 {freq>0&&<span style={{fontSize:11.5,fontWeight:800,color:"#c4b5fd",background:"rgba(124,58,237,.12)",border:"1px solid rgba(124,58,237,.25)",padding:"2px 7px",borderRadius:6,fontVariantNumeric:"tabular-nums"}}>{freq}p</span>}
 {isSelected&&<span style={{color:"#22C55E",fontSize:14,fontWeight:700,marginLeft:2}}><Ic n="check" s={13}/></span>}
 </div>
 );
 })()}
 </div>
 );
 })}
 </div>
 )}
 </div>
 );
});
// Set PWA icon
(()=>{
 const existing=document.querySelector('link[rel="apple-touch-icon"]');
 if(existing)existing.remove();
 const link=document.createElement('link');
 link.rel='apple-touch-icon';
 link.href=APP_ICON;
 document.head.appendChild(link);
 // Also set favicon
 const fav=document.querySelector('link[rel="icon"]')||document.createElement('link');
 fav.rel='icon';fav.href=APP_ICON;
 document.head.appendChild(fav);
})();


// Lecture robuste du presse-papiers : image directe, image dans du HTML (copie depuis un site), lien ou data:image
export async function readClipboardImage(){
 let htmlSrc="",txt="";
 if(navigator.clipboard&&navigator.clipboard.read){
  let items=[];
  try{items=await navigator.clipboard.read({unsanitized:["image/svg+xml","text/html"]});}
  catch(e){try{items=await navigator.clipboard.read();}catch(e2){items=[];}}
  for(const it of items){
   const t=it.types.find(x=>/image/i.test(x));
   if(t){const blob=await it.getType(t);const type=(blob.type&&blob.type.startsWith("image/"))?blob.type:"image/png";
    return{blob:new Blob([blob],{type}),type};}
   if(!htmlSrc&&it.types.includes("text/html")){
    try{const h=await (await it.getType("text/html")).text();const m=h.match(/<img[^>]+src=["']([^"']+)["']/i);if(m)htmlSrc=m[1].replace(/&amp;/g,"&");
     else if(/<svg[\s>]/i.test(h)){const sv=h.slice(h.search(/<svg[\s>]/i),h.toLowerCase().lastIndexOf("</svg>")+6);return{blob:new Blob([sv],{type:"image/svg+xml"}),type:"image/svg+xml"};}}catch(e){}
   }
   if(!txt&&it.types.includes("text/plain")){try{txt=(await (await it.getType("text/plain")).text()).trim();}catch(e){}}
  }
 }
 if(!txt&&navigator.clipboard&&navigator.clipboard.readText){try{txt=(await navigator.clipboard.readText()).trim();}catch(e){}}
 const src=htmlSrc||(/^(https?:\/\/|data:image)/i.test(txt)?txt:"");
 if(src.startsWith("data:image")){const b=await (await fetch(src)).blob();return{blob:b,type:b.type||"image/png"};}
 if(src)return{url:src};
 // Dernier recours : le navigateur refuse de lire (ex. logo SVG copié depuis HLTV) → on attend un Ctrl+V / Coller
 return await waitPasteEvent();
}
export function waitPasteEvent(){
 return new Promise((res,rej)=>{
  const tip=document.createElement("div");
  tip.textContent="Ctrl+V";
  Object.assign(tip.style,{position:"fixed",left:"50%",top:"20px",transform:"translateX(-50%)",zIndex:99999,background:"#7C3AED",color:"#fff",
   padding:"12px 18px",borderRadius:"14px",fontWeight:"700",fontSize:"14px",boxShadow:"0 8px 30px rgba(0,0,0,.5)"});
  document.body.appendChild(tip);
  const done=(fn,v)=>{clearTimeout(t);window.removeEventListener("paste",on,true);tip.remove();fn(v);};
  const on=async ev=>{
   ev.preventDefault();
   const dt=ev.clipboardData;if(!dt)return done(rej,new Error("Aucune image dans le presse-papiers"));
   const f=[...dt.files].find(x=>/image/.test(x.type));
   if(f)return done(res,{blob:f,type:f.type||"image/png"});
   const h=dt.getData("text/html")||"";const m=h.match(/<img[^>]+src=["']([^"']+)["']/i);
   if(m)return done(res,{url:m[1].replace(/&amp;/g,"&")});
   const tx=(dt.getData("text/plain")||"").trim();
   if(/^https?:\/\//.test(tx))return done(res,{url:tx});
   done(rej,new Error("Aucune image dans le presse-papiers"));
  };
  window.addEventListener("paste",on,true);
  const t=setTimeout(()=>done(rej,new Error("Aucune image collée (délai dépassé)")),15000);
 });
}

// Colle une image du presse-papiers → Supabase Storage → URL publique
// SVG → PNG 512px (Supabase Storage et les <img> gèrent mieux le PNG)
export async function svgToPng(blob){
 const u=URL.createObjectURL(blob);
 try{
  const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=u;});
  const w=img.naturalWidth||512,h=img.naturalHeight||512,k=512/Math.max(w,h);
  const c=document.createElement("canvas");c.width=Math.round(w*k);c.height=Math.round(h*k);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  return await new Promise(ok=>c.toBlob(ok,"image/png"));
 }finally{URL.revokeObjectURL(u);}
}
export async function clipboardImageToUrl(folder){
 const r=await readClipboardImage();
 if(r.blob&&/svg/.test(r.type)){try{r.blob=await svgToPng(r.blob);r.type="image/png";}catch(e){}}
 if(r.blob)return await supaUploadPhoto(new File([r.blob],"image."+((r.type.split("/")[1]||"png").replace(/\+.*/,"")),{type:r.type}),folder);
 try{return await supaUploadPhotoFromUrl(r.url,folder);}catch(e){return r.url;}
}

// Ligne "équipe · rôle · jeu" avec IGL / AWPer en gras blanc
export function roleLine(parts,role){
 const list=parts.filter(Boolean);if(!list.length)return "—";
 const hi=/^(igl|awp(er)?)$/i.test(String(role||"").trim());
 return list.map((x,i)=><React.Fragment key={i}>{i?" · ":""}{hi&&x===role?<b style={{color:"#fff",fontWeight:800}}>{x}</b>:x}</React.Fragment>);
}

export function ImageInput({value, onChange, folder, placeholder, size=28, radius="6px", showToast, onVerify}){
 const [phase,setPhase]=useState("idle"); // idle · upload · check · saved · ok · local · error
 const [msg,setMsg]=useState("");const [drag,setDrag]=useState(false);const [showUrl,setShowUrl]=useState(false);const [url,setUrl]=useState("");
 const inputRef=useRef(null);
 const displayUrl=value?String(value).replace("__FAILED__",""):"";
 const isSupa=displayUrl.includes("/storage/v1/object/public/");const isLocal=displayUrl.startsWith("data:");
 const finish=async u=>{
  setPhase("check");setMsg("Vérification de l'image…");
  const ok=await checkImage(u);
  if(!ok){setPhase("error");setMsg("L'image ne s'affiche pas (lien cassé ou bloqué). Réessaie avec un fichier.");return;}
  onChange(u);
  if(onVerify){setPhase("check");setMsg("Enregistrement dans la base…");let saved=false;for(let i=0;i<4&&!saved;i++){await new Promise(r=>setTimeout(r,1500));try{saved=await onVerify(u);}catch(e){}}
   if(saved){setPhase("saved");setMsg("Enregistré et synchronisé ✓");}else{setPhase("local");setMsg("Affiché ici, mais pas encore confirmé dans la base. Garde l'app ouverte quelques secondes.");}}
  else{setPhase(u.startsWith("data:")?"local":"ok");setMsg(u.startsWith("data:")?"Gardé en petit format (stockage en ligne indisponible).":"Envoyé sur Supabase ✓");}
  if(showToast)showToast(u.startsWith("data:")?"Image gardée (petit format)":"✓ Image enregistrée","#22C55E");};
 const [pending,setPending]=useState(null);
 const askBlob=blob=>{if(!blob)return;if(!/^image\//.test(blob.type||""))return showToast&&showToast("Ce n'est pas une image","#EF4444");setPending({blob,src:URL.createObjectURL(blob)});};
 const fromBlob=async blob=>{if(!blob)return;if(!/^image\//.test(blob.type||""))return showToast&&showToast("Ce n'est pas une image","#EF4444");
  setPhase("upload");setMsg("Envoi en cours…");
  try{let u;try{u=await supaUploadPhoto(new File([blob],"image."+((blob.type||"image/png").split("/")[1]||"png").replace(/\+.*/,""),{type:blob.type||"image/png"}),folder);}
   catch(e){setMsg("Stockage en ligne refusé ("+String(e.message||e).slice(0,60)+") → image gardée en petit format…");u=await blobToSmallDataUrl(blob);}
   await finish(u);}catch(e){setPhase("error");setMsg("Échec : "+(e.message||e));}};
 const fromUrl=async raw=>{const t=(raw||"").trim();if(!t)return;setShowUrl(false);setUrl("");
  if(t.startsWith("data:")||t.includes("/storage/v1/object/public/"))return finish(t);
  setPhase("upload");setMsg("Copie de l'image sur Supabase…");let u=t;try{u=await supaUploadPhotoFromUrl(t,folder);}catch(e){}
  await finish(u);};
 const onPasteBtn=async()=>{try{const r=await readClipboardImage();if(r&&r.blob)return askBlob(r.blob);if(r&&r.url)return fromUrl(r.url);setPhase("error");setMsg("Rien à coller : copie d'abord une image.");}catch(e){setPhase("error");setMsg("Le navigateur bloque le presse-papiers : clique dans la zone puis Ctrl+V.");}};
 const C={upload:"#60A5FA",check:"#60A5FA",saved:"#22C55E",ok:"#22C55E",local:"#F59E0B",error:"#EF4444"}[phase];
 const busy=phase==="upload"||phase==="check";
 return(<div style={{display:"flex",flexDirection:"column",gap:6}}>
  <div tabIndex={0} onClick={()=>!busy&&inputRef.current&&inputRef.current.click()}
   onPaste={e=>{const it=[...((e.clipboardData&&e.clipboardData.items)||[])].find(x=>x.type&&x.type.startsWith("image/"));if(it){e.preventDefault();askBlob(it.getAsFile());return;}const tx=e.clipboardData&&e.clipboardData.getData("text");if(tx&&/^https?:|^data:image/.test(tx.trim())){e.preventDefault();fromUrl(tx);}}}
   onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)}
   onDrop={e=>{e.preventDefault();setDrag(false);const f=e.dataTransfer.files&&e.dataTransfer.files[0];if(f)return fromBlob(f);const u=e.dataTransfer.getData("text/uri-list")||e.dataTransfer.getData("text");if(u)fromUrl(u);}}
   style={{display:"flex",alignItems:"center",gap:12,padding:10,borderRadius:12,border:"1.5px dashed "+(drag?"#A78BFA":C||"rgba(255,255,255,.14)"),background:drag?"rgba(167,139,250,.08)":"rgba(255,255,255,.02)",cursor:busy?"progress":"pointer",outline:"none",transition:"border-color .15s"}}>
   <div style={{width:Math.max(size,48),height:Math.max(size,48),borderRadius:radius==="50%"?"50%":10,overflow:"hidden",flexShrink:0,background:"#0b1120",border:"1px solid rgba(255,255,255,.08)",display:"flex",alignItems:"center",justifyContent:"center",position:"relative"}}>
    {displayUrl?<img src={displayUrl} alt="" style={{width:"100%",height:"100%",objectFit:"contain"}}/>:<Ic n="folder" s={18} c="#4b5563"/>}
    {busy&&<span style={{position:"absolute",inset:0,background:"rgba(0,0,0,.55)",display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{width:18,height:18,borderRadius:9,border:"2px solid rgba(255,255,255,.25)",borderTopColor:"#fff",animation:"spin .8s linear infinite"}}/></span>}
   </div>
   <div style={{flex:1,minWidth:0}}>
    <div style={{fontSize:13,fontWeight:700,color:"#e5e7eb"}}>{busy?"Patiente…":displayUrl?"Changer l'image":"Ajouter une image"}</div>
    <div style={{fontSize:11.5,color:phase==="idle"?"#6b7280":C,marginTop:2,lineHeight:1.35}}>{phase==="idle"?(displayUrl?(isSupa?"● En ligne (Supabase)":isLocal?"● Petit format (local)":"● Lien externe — peut casser"):"Ctrl+V"):msg}</div>
   </div>
   {displayUrl&&!busy&&<button onClick={e=>{e.stopPropagation();onChange("");setPhase("idle");setMsg("");}} aria-label="Retirer l'image" style={{width:30,height:30,borderRadius:8,border:"1px solid rgba(239,68,68,.3)",background:"rgba(239,68,68,.08)",color:"#EF4444",cursor:"pointer",flexShrink:0}}>✕</button>}
  </div>
  {pending&&<div style={{display:"flex",alignItems:"center",gap:10,padding:10,borderRadius:12,background:"rgba(96,165,250,.08)",border:"1px solid rgba(96,165,250,.35)"}}>
   <img src={pending.src} alt="" style={{width:52,height:52,objectFit:"contain",borderRadius:8,background:"#0b1120"}}/>
   <span style={{flex:1,fontSize:12.5,fontWeight:600,color:"#cbd5e1"}}>Utiliser cette image ?</span>
   <button onClick={()=>{const b=pending.blob;URL.revokeObjectURL(pending.src);setPending(null);fromBlob(b);}} style={{height:34,padding:"0 12px",borderRadius:9,border:"none",background:"#22C55E",color:"#04210f",fontWeight:800,cursor:"pointer"}}>Oui</button>
   <button onClick={()=>{URL.revokeObjectURL(pending.src);setPending(null);}} style={{height:34,padding:"0 10px",borderRadius:9,border:"1px solid rgba(255,255,255,.12)",background:"transparent",color:"#cbd5e1",fontWeight:700,cursor:"pointer"}}>Non</button>
  </div>}
  <input ref={inputRef} type="file" accept="image/*" style={{display:"none"}} onChange={e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(f)fromBlob(f);}}/>
  <div style={{display:"flex",gap:6}}>
   <button onClick={onPasteBtn} disabled={busy} style={{flex:1,height:34,borderRadius:9,border:"1px solid rgba(96,165,250,.3)",background:"rgba(96,165,250,.06)",color:"#60A5FA",fontSize:12,fontWeight:700,cursor:busy?"default":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:5}}><Ic n="clip" s={13}/>Coller</button>
   <button onClick={()=>setShowUrl(v=>!v)} disabled={busy} style={{flex:1,height:34,borderRadius:9,border:"1px solid rgba(255,255,255,.1)",background:"transparent",color:"#cbd5e1",fontSize:12,fontWeight:700,cursor:busy?"default":"pointer"}}>Lien</button>
  </div>
  {showUrl&&<div style={{display:"flex",gap:6}}><input autoFocus value={url} onChange={e=>setUrl(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")fromUrl(url);}} placeholder={placeholder||"https://…"} style={{flex:1,minWidth:0,height:36,background:"#0b1120",border:"1px solid #374151",borderRadius:9,padding:"0 10px",color:"#E5E7EB",fontSize:12.5,boxSizing:"border-box"}}/>
   <button onClick={()=>fromUrl(url)} style={{height:36,padding:"0 12px",borderRadius:9,border:"none",background:"#7c3aed",color:"#fff",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>OK</button></div>}
 </div>);
}

// SelectionModal — sélection multiple + date + tournoi 
export const SelSec=({t,children})=>(<><div style={{fontSize:13,fontWeight:700,color:"#8b93a7",margin:"18px 2px 9px"}}>{t}</div>{children}</>);
export const SelSheet=({title,onClose:close,children,footer})=>(
  <div onClick={e=>{if(e.target===e.currentTarget)close();}} style={{position:"fixed",inset:0,zIndex:1010,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
   <div style={{width:"100%",maxWidth:560,maxHeight:"88vh",background:"#0f1524",borderRadius:"22px 22px 0 0",border:"1px solid "+"rgba(255,255,255,.07)",display:"flex",flexDirection:"column",padding:"8px 16px calc(16px + env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
    <div style={{width:38,height:5,borderRadius:3,background:"rgba(255,255,255,.18)",margin:"4px auto 12px"}}/>
    <div style={{fontSize:19,fontWeight:800,color:"#fff"}}>{title}</div>
    <div style={{overflowY:"auto",flex:1,paddingBottom:8}}>{children}</div>
    {footer}
   </div>
  </div>);
