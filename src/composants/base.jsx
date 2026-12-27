// Icônes, en-têtes et petits éléments réutilisés partout
import React, { memo, useEffect, useRef } from "react";
import { L } from "../donnees/images.js";

// Icônes (remplacent les emojis perdus)
export const IC_PATHS={
 camera:["M3 8.5h3.2l1.8-2.5h8l1.8 2.5H21V19H3z","C12 13.2 3.6"],
 bolt:["M13 2 4 14h7l-1 8 9-12h-7z"],list:["M9 6h12","M9 12h12","M9 18h12","M4.5 6h.01","M4.5 12h.01","M4.5 18h.01"],chart:["M4 20V10","M10 20V4","M16 20v-7","M21 20H3"],user:["C12 8 4","M4.5 20a7.5 7.5 0 0 1 15 0"],
 edit:["M12 20h9","M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"],
 folder:["M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.6 3.9A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"],
 clip:["R8 2 8 4 1","M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"],
 search:["C11 11 8","m21 21-4.3-4.3"],
 eye:["M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z","C12 12 3"],
 eyeOff:["M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.2","M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6","m2 2 20 20","M9.9 9.9a3 3 0 0 0 4.2 4.2"],
 refresh:["M21 12a9 9 0 0 1-15.5 6.2L3 16","M3 12a9 9 0 0 1 15.5-6.2L21 8","M21 3v5h-5","M3 21v-5h5"],
 wrench:["M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4Z"],
 book:["M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5a2.5 2.5 0 0 0 0 5H20"],
 home:["M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"],
 hourglass:["M6 2h12","M6 22h12","M7 2v4l5 6 5-6V2","M7 22v-4l5-6 5 6v4"],
 check:["M5 12.5l4.5 4.5L19 7.5"],x:["M6 6l12 12","M18 6L6 18"],down:["M6 9l6 6 6-6"],up:["M6 15l6-6 6 6"],
 plus:["M12 5v14","M5 12h14"],clock:["M12 7v5l3 2","C12 12 9"],trash:["M3 6h18","M8 6V4h8v2","M19 6l-1 14H6L5 6","M10 11v6","M14 11v6"],
 trophy:["M8 21h8","M12 17v4","M7 4h10v5a5 5 0 0 1-10 0z","M17 6h3v1.5A3.5 3.5 0 0 1 16.5 11","M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11"],
 ban:["C12 12 9","M5.6 5.6l12.8 12.8"],lock:["R5 11 14 10 2","M8 11V7a4 4 0 0 1 8 0v4"],unlock:["R5 11 14 10 2","M8 11V7a4 4 0 0 1 7.6-1.8"],
 warn:["M12 3.5l9.5 16.5h-19z","M12 10v4.5","M12 17.3v.2"],flask:["M9 3h6","M10 3v6.5L4.8 18.2A1.9 1.9 0 0 0 6.4 21h11.2a1.9 1.9 0 0 0 1.6-2.8L14 9.5V3","M7.5 15h9"],
 cloud:["M7 18.5h10.5a4 4 0 0 0 .4-8A6 6 0 0 0 6.3 9.6 4.5 4.5 0 0 0 7 18.5z"],calendar:["R3.5 5 17 15.5 2.5","M3.5 10h17","M8 3v4","M16 3v4"],
 target:["C12 12 8.5","C12 12 4","C12 12 .6"],trendUp:["M3 17l6-6 4 4 8-8","M16 7h5v5"],trendDown:["M3 7l6 6 4-4 8 8","M16 17h5v-5"],
 users:["C9 8 3.5","M2.5 20a6.5 6.5 0 0 1 13 0","M16 4.5a3.5 3.5 0 0 1 0 7","M18 14.5a6.5 6.5 0 0 1 3.5 5.5"],
 wallet:["R3 6 18 14 3","M3 10h18","M16 15h2"],
 swords:["M14.5 17.5L3 6V3h3l11.5 11.5","M13 19l6-6","M16 16l4 4","M19 21l2-2","M9.5 6.5L13 3h3v3l-3.5 3.5","M5 16l3 3","M7 21l-2-2"],
};
export const Ic=memo(function Ic({n,s=12,c="currentColor",w=2.2}){
 const ps=IC_PATHS[n]||[];
 return(<svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}>
  {ps.map((d,i)=>{
   if(d[0]==="C"){const [x,y,r]=d.slice(1).trim().split(/\s+/).map(Number);return <circle key={i} cx={x} cy={y} r={r}/>;}
   if(d[0]==="R"){const [x,y,w2,h,rx]=d.slice(1).trim().split(/\s+/).map(Number);return <rect key={i} x={x} y={y} width={w2} height={h} rx={rx}/>;}
   return <path key={i} d={d}/>;
  })}
 </svg>);
});


// ── Suivi : composants de mise en page ──
export const SV={card:"#0f1524",line:"rgba(255,255,255,.06)",sub:"#8b93a7",text:"#eef1f7"};
export function SuiviIcon({n,img,emoji,color="#a78bfa"}){
 return(<span style={{width:34,height:34,borderRadius:10,background:color+"1f",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
  {img?<img src={img} alt="" style={{width:20,height:20,objectFit:"contain",borderRadius:4}}/>:<Ic n={n} s={17} c={color} w={2}/>}
 </span>);
}
export function SuiviHead({n,img,color,title,sub,badge,open,onClick,right,flat}){
 const Tag=onClick?"button":"div";
 return(
  <Tag onClick={onClick} style={{width:"100%",display:"flex",alignItems:"center",gap:12,padding:"13px 14px",background:SV.card,border:"1px solid "+SV.line,borderRadius:open||flat?"16px 16px 0 0":16,cursor:onClick?"pointer":"default",textAlign:"left",fontFamily:"Inter,sans-serif",transition:"border-radius .15s"}}>
   <SuiviIcon n={n} img={img} color={color}/>
   <div style={{flex:1,minWidth:0}}>
    <div style={{display:"flex",alignItems:"center",gap:7}}>
     <span style={{fontSize:15,fontWeight:650,color:SV.text,letterSpacing:-.2}}>{title}</span>
     {badge}
    </div>
    {sub&&<div style={{fontSize:12,color:SV.sub,marginTop:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{sub}</div>}
   </div>
   {right}
   {onClick&&<span style={{color:"#5b6478",display:"flex",transition:"transform .2s",transform:open?"rotate(180deg)":"none"}}><Ic n="down" s={16} w={2.4}/></span>}
  </Tag>
 );
}
export const SV_BODY={background:SV.card,border:"1px solid "+SV.line,borderTop:"none",borderRadius:"0 0 16px 16px",padding:"12px 14px 14px"};
export function SuiviLabel({children}){return <div style={{fontSize:12,fontWeight:700,color:"#6b7489",letterSpacing:.4,margin:"22px 4px 8px"}}>{children}</div>;}
export const GameLogo=memo(function GameLogo({game,size=18}){
 const src=L[game];
 if(!src) return <span style={{fontSize:size-2,display:"block",width:size,height:size}}></span>;
 return <img src={src} alt={game} style={{width:size,height:size,objectFit:"cover",display:"block",flexShrink:0}}/>;
});
export const FmtProfit=memo(function FmtProfit({v,fontSize=12,fontWeight=800}){
 const pos=v>=0;
 const color=pos?"#22C55E":"#EF4444";
 const abs=Math.abs(Math.round(v));
 return(
 <span style={{display:"inline-flex",alignItems:"baseline",fontVariantNumeric:"tabular-nums",fontFeatureSettings:'"tnum"',fontSize,fontWeight,color,justifyContent:"flex-end",letterSpacing:"-0.2px"}}>
 <span style={{display:"inline-block",width:"0.65em",textAlign:"center",flexShrink:0}}>{pos?"+":"−"}</span>
 <span style={{minWidth:"3ch",textAlign:"right"}}>{abs.toLocaleString("fr-CA")}</span>
 <span style={{opacity:.7,marginLeft:1,fontSize:fontSize*0.85}}>$</span>
 </span>
 );
});



// Virtualized list for a single day's bets
// Affichage progressif : la suite se rend quand on arrive près du bas (ouverture instantanée des longues listes)
export function WhenVisible({onVisible,margin="900px"}){const r=useRef(null);const cb=useRef(onVisible);cb.current=onVisible;
 useEffect(()=>{const el=r.current;if(!el)return;if(typeof IntersectionObserver==="undefined"){cb.current();return;}
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))cb.current();},{rootMargin:margin});io.observe(el);return()=>io.disconnect();},[]);
 return <div ref={r} aria-hidden="true" style={{height:1}}/>;}
