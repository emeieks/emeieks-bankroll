// Clubs, ligues, tournois et joueurs : logos, liens entre noms, ouverture des fiches
import React, { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { _B64_AMERICAS, _B64_CBLOL, _B64_CHAMPIONS, _B64_CHINA, _B64_EMEA, _B64_EWC, _B64_LCP, _B64_PACIFIC, _B64_PGL,
  _B64_PP_LOGO_B64, _B64_THEINTERNATIONAL, _B64_WAGER, definir__B64_AMERICAS, definir__B64_CHAMPIONS,
  definir__B64_CHINA, definir__B64_EMEA, definir__B64_EWC, definir__B64_PACIFIC, definir__B64_PGL,
  definir__B64_PP_LOGO_B64, definir__B64_THEINTERNATIONAL, definir__B64_WAGER } from "../donnees/images.js";
import { GAME_CFG, LEAGUE_LOGOS, LOL_ROLE_BOT, LOL_ROLE_JUN, LOL_ROLE_MID, LOL_ROLE_SUP, LOL_ROLE_TOP, definir_LOL_ROLE_BOT,
  definir_LOL_ROLE_JUN, definir_LOL_ROLE_MID, definir_LOL_ROLE_SUP, definir_LOL_ROLE_TOP } from "../donnees/reglages.js";
import { CUR, GNORM, cutNorm, fmtM, teamKey } from "../logique/calculs.js";
import { cloudDb } from "../donnees/supabase.js";
import { _GLOBAL_MEDIA_STORE, getAvatarSrc } from "../donnees/photos.js";
import { GameLogo } from "./base.jsx";

// ── Logos sombres : détection auto → passage en blanc ──
export const _LOGO_DARK={};           // src → true (sombre mono) / false
export const _LOGO_WAIT={};
export function logoOverride(){try{return JSON.parse(localStorage.getItem("emeieks_logo_mode")||"{}");}catch(e){return {};}}
export function setLogoOverride(src,mode){const m=logoOverride();if(!mode)delete m[src];else m[src]=mode;try{localStorage.setItem("emeieks_logo_mode",JSON.stringify(m));}catch(e){}
 document.querySelectorAll("img").forEach(el=>{if(el.currentSrc===src||el.getAttribute("src")===src)applyLogoMode(el,src);});}
export function analyzeLogo(src){
 if(src in _LOGO_DARK)return Promise.resolve(_LOGO_DARK[src]);
 if(_LOGO_WAIT[src])return _LOGO_WAIT[src];
 _LOGO_WAIT[src]=new Promise(res=>{
  const im=new Image();im.crossOrigin="anonymous";
  im.onload=()=>{try{
   const W=48,H=Math.max(1,Math.round(48*im.naturalHeight/Math.max(1,im.naturalWidth)));
   const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.drawImage(im,0,0,W,H);
   const d=x.getImageData(0,0,W,H).data;let tot=0,op=0,dark=0,col=0,lum=0;
   for(let i=0;i<d.length;i+=4){tot++;const a=d[i+3];if(a<40)continue;op++;
    const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    const L=.2126*r+.7152*g+.0722*b;lum+=L;if(L<.28)dark++;if(mx-mn>.22&&mx>.25)col++;}
   // Critères : fond transparent (au moins 10 %), presque pas de couleur (< 8 %), surtout sombre (> 70 %), luminosité moyenne basse
   const ok=op>0&&(tot-op)/tot>.10&&col/op<.08&&dark/op>.70&&lum/op<.25;
   _LOGO_DARK[src]=ok;res(ok);}catch(e){_LOGO_DARK[src]=false;res(false);}};
  im.onerror=()=>{_LOGO_DARK[src]=false;res(false);};
  im.src=src;});
 return _LOGO_WAIT[src];
}
export const LOGO_WHITE="brightness(0) invert(1)";
export function applyLogoMode(el,src){
 if(!el||el.dataset.keep==="1")return;
 const ov=logoOverride()[src];
 const setW=on=>{const f=el.style.filter||"";const base=f.replace(LOGO_WHITE,"").trim();el.style.filter=on?(LOGO_WHITE+" "+base).trim():base;};
 if(ov==="w")return setW(true);
 if(ov==="o")return setW(false);
 analyzeLogo(src).then(ok=>setW(ok));
}
if(typeof document!=="undefined"&&!window.__logoWatch){window.__logoWatch=1;
 document.addEventListener("load",e=>{const el=e.target;if(!el||el.tagName!=="IMG")return;const src=el.getAttribute("src")||"";
  if(!src||src.length<8)return;const w=el.naturalWidth,h=el.naturalHeight;if(!w||!h)return;
  // Photos de joueurs : jamais passées en blanc (sinon un maillot noir sur fond transparent devient une silhouette blanche)
  if(/players|photos?\/|avatar|headshot|portrait/i.test(src)||h>w*1.12){if(el.style.filter&&el.style.filter.includes(LOGO_WHITE))el.style.filter=el.style.filter.replace(LOGO_WHITE,"").trim();return;}
  applyLogoMode(el,src);},true);}

export const JG="1fr 44px 52px 84px";
export function JHd({a}){return(<div style={{display:"grid",gridTemplateColumns:JG,gap:4,padding:"6px 14px"}}>
  {[a,"N","WR","Profit"].map((h,i)=><span key={h} style={{fontSize:10,color:"#6B7280",fontWeight:800,textTransform:"none",letterSpacing:0,textAlign:i===0?"left":i===3?"right":"center"}}>{h}</span>)}</div>);}

// Interrupteur style iOS
export function JRow({l,r,col,onClick,icon}){const wr=r.wr!=null?r.wr:(r.count?r.won/r.count*100:0);const nn=r.count!=null?r.count:r.n;return(<div onClick={onClick} style={{display:"grid",gridTemplateColumns:JG,gap:4,padding:"9px 14px",borderTop:"1px solid #1F2937",alignItems:"center",cursor:onClick?"pointer":"default",opacity:nn!=null&&nn<5?.45:1}}>
  <span style={{fontSize:13.5,fontWeight:700,color:col||"#E5E7EB",display:"flex",alignItems:"center",gap:6,minWidth:0}}>{icon}<span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l}</span>{onClick&&<span style={{fontSize:11,color:"#4B5563"}}>›</span>}</span>
  <span style={{fontSize:13,color:"#9CA3AF",textAlign:"center"}}>{r.count}</span>
  <span style={{fontSize:13,fontWeight:700,color:wr>55?"#22C55E":wr<45?"#EF4444":"#9CA3AF",textAlign:"center"}}>{wr.toFixed(0)}%</span>
  <span style={{fontSize:14,fontWeight:800,color:r.profit>=0?"#22C55E":"#EF4444",textAlign:"right"}}>{fmtM(r.profit)}</span></div>);}
export function JSec({t,right}){return <div style={{display:"flex",alignItems:"center",gap:10,padding:"20px 14px 10px",borderTop:"1px solid #1F2937",fontFamily:"'Inter',sans-serif"}}><span style={{width:4,height:18,borderRadius:2,background:"#a78bfa"}}/><span style={{flex:1,fontSize:17,color:"#fff",fontWeight:900,letterSpacing:"-.2px"}}>{t}</span>{right}</div>;}

// ── Lignes par jeu : switch Kills / HS (CS2) + détail complet d'une ligne ──
export function LinesBlock({game,bets=[],allPlayers={},onPlayer}){
 const [kind,setKind]=useState("K");const [open,setOpen]=useState(null);
 const parse=b=>{const p=String(b.description||"").split(" ");if(p.length<3||/Duel vs/.test(b.description))return null;const t=p[2]==="Headshots"?"HS":p[2]==="Kills"?"K":null;const v=parseFloat(p[1]);return t&&!isNaN(v)?{t,v}:null;};
 const G=bets.filter(b=>b.game===game&&(b.status==="won"||b.status==="lost"));
 const hasHS=G.some(b=>{const x=parse(b);return x&&x.t==="HS";});
 const k=game==="CS2"&&hasHS?kind:"K";
 const agg=L=>{const w=L.filter(b=>b.status==="won").length,st=L.reduce((a,b)=>a+(b.stake||0),0),p=L.reduce((a,b)=>a+(b.profit||0),0),od=L.reduce((a,b)=>a+(b.odds||0),0);return {count:L.length,n:L.length,won:w,l:L.length-w,staked:st,profit:p,wr:L.length?w/L.length*100:0,roi:st?p/st*100:0,avgOdds:L.length?od/L.length:0};};
 const by={};G.forEach(b=>{const x=parse(b);if(!x||x.t!==k)return;(by[x.v]=by[x.v]||[]).push(b);});
 const lines=Object.keys(by).map(Number).sort((a,b)=>a-b).map(v=>({v,L:by[v],a:agg(by[v])}));
 if(!lines.length)return null;
 const best=lines.filter(x=>x.a.n>=5).sort((a,b)=>b.a.roi-a.a.roi)[0];
 const col=v=>v>=0?"#22C55E":"#EF4444";const pct=v=>(v>=0?"+":"")+v.toFixed(1)+"%";
 const Chip=({l,v,c})=><div style={{flex:1,minWidth:0,background:"#0b1120",border:"1px solid rgba(255,255,255,.07)",borderRadius:11,padding:"8px 8px"}}><div style={{fontSize:10,color:"#7c8599",fontWeight:800,letterSpacing:".5px"}}>{l}</div><div style={{fontSize:14,fontWeight:850,color:c||"#eef1f7",marginTop:2,whiteSpace:"nowrap"}}>{v}</div></div>;
 const Sub=({t})=><div style={{fontSize:11,fontWeight:800,color:"#a78bfa",letterSpacing:".6px",margin:"14px 0 6px"}}>{t}</div>;
 const Mini=({rows})=><div style={{border:"1px solid rgba(255,255,255,.06)",borderRadius:11,overflow:"hidden"}}>{rows.map(([l,a,ic],i)=><div key={l+i} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 40px 44px 46px 70px",gap:4,alignItems:"center",padding:"8px 10px",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",fontSize:12.5,opacity:a.n<3?.55:1}}>
  <span style={{display:"flex",alignItems:"center",gap:6,minWidth:0,fontWeight:700,color:"#e5e7eb"}}>{ic}<span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l}</span></span>
  <span style={{textAlign:"center",color:"#9ca3af"}}>{a.n}</span><span style={{textAlign:"center",color:a.wr>=55?"#22C55E":a.wr<45?"#EF4444":"#9ca3af",fontWeight:700}}>{Math.round(a.wr)}%</span>
  <span style={{textAlign:"center",color:col(a.roi),fontSize:11.5,fontWeight:700}}>{Math.round(a.roi)}%</span><b style={{textAlign:"right",color:col(a.profit)}}>{fmtM(a.profit)}</b></div>)}</div>;
 const Detail=({x})=>{const L=x.L,a=x.a;
  const grp=(fn,min)=>{const m={};L.forEach(b=>{const key=fn(b);if(key==null||key==="")return;(m[key]=m[key]||[]).push(b);});return Object.entries(m).map(([k2,v])=>[k2,agg(v)]).filter(([,q])=>q.n>=(min||1));};
  const ou=grp(b=>b.overUnder).sort((p,q)=>q[1].profit-p[1].profit);
  const ppN=b=>{const n=b.ppMapType==="Map 1+2"?2:b.ppMapType==="Map 1+2+3"?3:1;const pp=parseFloat(String(b.ppLine||"").replace(",","."));return isNaN(pp)?null:pp/n;};
  const cuts=grp(b=>{const pp=ppN(b);if(pp==null)return null;const e=b.overUnder==="Over"?pp-x.v:x.v-pp;return (e>=0?"+":"")+(Math.round(e*4)/4).toFixed(2);}).sort((p,q)=>parseFloat(p[0])-parseFloat(q[0]));
  const ppl=grp(b=>{const pp=parseFloat(String(b.ppLine||"").replace(",","."));return isNaN(pp)?null:(b.overUnder||"")+" PP "+pp.toFixed(1)+(b.ppMapType&&b.ppMapType!=="Map 3"?" ("+b.ppMapType+")":"");}).sort((p,q)=>q[1].n-p[1].n).slice(0,12);
  const maps=grp(b=>b.mapTag).sort((p,q)=>String(p[0]).localeCompare(String(q[0])));
  const pl=grp(b=>(b.player||"").trim().toLowerCase()).sort((p,q)=>q[1].profit-p[1].profit);
  const bks=grp(b=>b.bookmaker).sort((p,q)=>q[1].profit-p[1].profit);
  const roles=grp(b=>{const P=bpl(allPlayers,b.player,b.game);return b.role||(P&&P.role)||null;}).sort((p,q)=>q[1].profit-p[1].profit);
  const last=[...L].sort((p,q)=>String(q.datetime||"").localeCompare(String(p.datetime||""))).slice(0,8);
  const av=n=>{const P=allPlayers[n];const src=getAvatarSrc(P);return <span style={{width:20,height:20,borderRadius:10,overflow:"hidden",background:"#1f2937",flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#9ca3af"}}>{src?<img src={src} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:(n||"?")[0].toUpperCase()}</span>;};
  return <div style={{padding:"4px 14px 16px",background:"rgba(124,58,237,.05)",borderTop:"1px solid rgba(167,139,250,.2)"}}>
   <div style={{display:"flex",gap:6,marginTop:10}}><Chip l="BILAN" v={a.won+"-"+a.l}/><Chip l="WR" v={Math.round(a.wr)+"%"} c={a.wr>=55?"#22C55E":a.wr<45?"#EF4444":null}/><Chip l="ROI" v={pct(a.roi)} c={col(a.roi)}/><Chip l="PROFIT" v={fmtM(a.profit)} c={col(a.profit)}/></div>
   <div style={{display:"flex",gap:6,marginTop:6}}><Chip l="COTE MOY." v={a.avgOdds.toFixed(2)}/><Chip l="MISÉ" v={Math.round(a.staked).toLocaleString("fr-CA")+" "+CUR}/><Chip l="MISE MOY." v={Math.round(a.staked/(a.n||1))+" "+CUR}/></div>
   {ou.length>0&&<><Sub t="OVER / UNDER"/><Mini rows={ou.map(([k2,q])=>[k2,q,<span style={{color:k2==="Over"?"#22C55E":"#60A5FA",fontWeight:900}}>{k2==="Over"?"↑":"↓"}</span>])}/></>}
   {cuts.length>0&&<><Sub t="CUTS PRIZEPICKS (ÉCART PP − LIGNE)"/><Mini rows={cuts.map(([k2,q])=>[k2,q])}/></>}
   {ppl.length>0&&<><Sub t="LIGNES PRIZEPICKS JOUÉES"/><Mini rows={ppl.map(([k2,q])=>[k2,q])}/></>}
   {maps.length>1&&<><Sub t="PAR MAP"/><Mini rows={maps.map(([k2,q])=>[k2,q])}/></>}
   {roles.length>1&&<><Sub t="PAR POSITION"/><Mini rows={roles.map(([k2,q])=>[k2,q])}/></>}
   {pl.length>0&&<><Sub t={"MEILLEURS JOUEURS"+(pl.length>5?" · TOP 5":"")}/><Mini rows={pl.slice(0,5).map(([k2,q])=>[k2,q,av(k2)])}/>
    {pl.length>5&&<><Sub t="PIRES JOUEURS"/><Mini rows={pl.slice(-3).reverse().map(([k2,q])=>[k2,q,av(k2)])}/></>}</>}
   {bks.length>1&&<><Sub t="PAR BOOKMAKER"/><Mini rows={bks.map(([k2,q])=>[k2,q])}/></>}
   <Sub t="DERNIERS PARIS"/>
   <div style={{border:"1px solid rgba(255,255,255,.06)",borderRadius:11,overflow:"hidden"}}>{last.map((b,i)=><div key={b.id||i} onClick={()=>onPlayer&&onPlayer(b.player)} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",borderLeft:"3px solid "+(b.status==="won"?"#22C55E":"#EF4444"),fontSize:12.5,cursor:"pointer"}}>
    {av((b.player||"").toLowerCase().trim())}<b style={{color:"#f3f4f6",flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.player} <span style={{color:"#6b7280",fontWeight:600}}>{b.overUnder} {b.mapTag||""}</span></b>
    <span style={{color:"#9ca3af"}}>{String(b.datetime||"").slice(5,10).split("-").reverse().join("/")}</span><b style={{color:col(b.profit||0),minWidth:56,textAlign:"right"}}>{fmtM(b.profit)}</b></div>)}</div>
  </div>;};
 return <>
  <JSec t="Lignes" right={game==="CS2"&&hasHS?<div style={{display:"flex",background:"#070b16",border:"1px solid rgba(255,255,255,.08)",borderRadius:9,padding:2}}>{[["K","Kills"],["HS","Headshots"]].map(([v,l])=><button key={v} onClick={()=>{setKind(v);setOpen(null);}} aria-pressed={k===v} style={{padding:"5px 11px",borderRadius:7,border:"none",background:k===v?"rgba(167,139,250,.25)":"transparent",color:k===v?"#fff":"#6b7280",fontSize:12,fontWeight:800,cursor:"pointer"}}>{l}</button>)}</div>:null}/>
  {best&&<div style={{margin:"0 14px 8px",padding:"8px 11px",borderRadius:10,background:"rgba(34,197,94,.08)",border:"1px solid rgba(34,197,94,.25)",fontSize:12.5,color:"#bbf7d0"}}>Meilleure ligne (5+ paris) : <b>{best.v} {k==="HS"?"HS":"Kills"}</b> · ROI {pct(best.a.roi)} · {fmtM(best.a.profit)}</div>}
  <JHd a={k==="HS"?"Ligne HS":"Ligne Kills"}/>
  {lines.map(x=><div key={x.v}><JRow l={x.v+(k==="HS"?" HS":" K")+(open===x.v?"  ▴":"")} r={x.a} col="#a5b4fc" onClick={()=>setOpen(open===x.v?null:x.v)}/>{open===x.v&&<Detail x={x}/>}</div>)}
 </>;
}


// effectiveTournament: league counts as tournament for LoL/Valorant 
export function effectiveTournament(b,allPlayers){
 if(b.tournament)return b.tournament;
 // For LoL/Valorant: use league from bet, or from player data
 if(b.game==="LoL"||b.game==="Valorant"){
 if(b.league)return b.league;
 // Try to get league from allPlayers
 if(allPlayers&&b.player){
 var pi=bpl(allPlayers,b.player,b.game);
 if(pi&&pi.league)return pi.league;
 }
 }
 return null;
}


// LeagueLogo component 
// Couleur principale officielle des clubs (prioritaire sur la couleur détectée dans le logo)
export const CLUB_COLORS={"mouz": "#E30614", "vitality": "#F5D30F", "team vitality": "#F5D30F", "furia": "#1C1C1C", "aurora": "#16B7A6", "aurora gaming": "#16B7A6", "spirit": "#1F2A44", "team spirit": "#1F2A44", "betboom": "#E2232A", "team falcons": "#00A651", "fut esports": "#2B2B2B", "legacy": "#C9A227", "nemiga": "#D7262E", "nemiga gaming": "#D7262E", "g2": "#E10600", "g2 esports": "#E10600", "1win": "#1C1C1C", "natus vincere": "#F7D417", "navi": "#F7D417", "astralis": "#E21B23", "ninjas in pyjamas": "#C6D52B", "parivision": "#0FA89A", "the mongolz": "#B8862B", "heroic": "#E2152B", "mibr": "#1C1C1C", "faze": "#E31F25", "team liquid": "#0A2C5A", "eternal fire": "#E85D1E", "100 thieves": "#E2231A", "9z": "#7B2CBF", "m80": "#B9E000", "hotu": "#3A3A3A", "fnatic": "#FF5900", "b8": "#1C1C1C", "dendele": "#1E5AA8", "inner circle": "#E8353B", "virtus.pro": "#F26522", "big": "#1C1C1C", "sinners esports": "#C8102E", "k27": "#D7262E", "imperial": "#25B35B", "jijiehao": "#C8102E", "gamerlegion": "#5F5F5F", "wildcard": "#E4002B", "luminosity": "#3EA1D9", "team nemesis": "#2B2B2B", "bbl": "#C9A227", "bbl esports": "#C9A227", "magic": "#7B3FE4", "envy": "#1C1C1C", "sangal": "#B31B1B", "bc.game": "#26C281", "private": "#2B2B2B", "nrg": "#E4002B", "flyquest": "#0E9F55", "bestia": "#1C1C1C", "betclic apogee esports": "#E30613", "fokus": "#E30613", "alliance": "#3FBF3F", "pain": "#E4002B", "pain gaming": "#E4002B", "iberian soul": "#1C1C1C", "chinggis warriors": "#D7262E", "lynn vision": "#E0A100", "nuclear tigeres": "#E8591A", "metizport": "#2BA84A", "tyloo": "#D7262E", "fluxo": "#1C1C1C", "voca": "#2B2B2B", "team yandex": "#D7262E", "do konca": "#E30613", "1win team": "#1C1C1C", "team resilience": "#E4002B", "lgd gaming": "#1A3E8C", "cyberhero": "#2B2B2B", "og": "#0E7C66", "yakult brothers": "#E4002B", "xtreme gaming": "#8A8A8A", "froglings": "#6FBF3F", "astra invicta": "#2B2B2B", "yellow submarine": "#F2C200", "legion": "#6B5FA8", "power rangers": "#C8102E", "huligani": "#3E6B2A", "xipto esports": "#C8102E", "team lynx": "#1C1C1C", "playtime": "#F2A900", "execration": "#1E88E5", "royal bear": "#C9A227", "giantx": "#2B2B2B", "karmine corp": "#1C6BF0", "movistar koi": "#1F6FE5", "sk gaming": "#2B2B2B", "team heretics": "#1C1C1C", "dn soopers": "#1F5BD8", "hanjin brion": "#0F7A3E", "kt rolster": "#E30613", "nongshim redforce": "#D7262E", "t1": "#E2012D", "bnk fearx": "#C9A227", "dplus kia": "#1C1C1C", "gen.g": "#AA8A00", "hanwha life esports": "#F37321", "kiwoom drx": "#5A3FD8", "anyone's legend": "#C8102E", "bilibili gaming": "#00A1D6", "edward gaming": "#1C1C1C", "invictus gaming": "#2B2B2B", "jd gaming": "#C8102E", "lng esports": "#3A6FD8", "team we": "#C8102E", "thundertalk gaming": "#1FA8D8", "top esports": "#E8341C", "weibo gaming": "#E6162D", "cloud9": "#1EA3DC", "shopify rebellion": "#2B2B2B", "lyon": "#B8862B", "sentinels": "#CE0037", "disguised": "#C9A227", "optic gaming": "#5FAE2E", "loud": "#13D85C", "vivo keyd stars": "#6A2C91", "fluxo w7m": "#C8102E", "los": "#F04E23", "red canids kalunga": "#C8102E", "leviatán": "#3FA9F5", "ctbc flying oyster": "#C9A227", "deep cross gaming": "#1F5BD8", "gam esports": "#E0A100", "mvk esports": "#F26522", "softbank hawks": "#2B2B2B", "team secret whales": "#2B2B2B", "gentle mates": "#1C1C1C", "barça esports": "#A50044", "joblife": "#2B2B2B", "mandatory": "#D7262E", "ucam esports": "#1F5BD8", "eintracht frankfurt": "#E1000F", "krü esports": "#E5007E", "crazy raccoon": "#C8102E", "paper rex": "#7A3FD8", "zeta division": "#2B2B2B", "full sense": "#F26522", "rex regum qeon": "#E0A100", "qt dig∞": "#E4002B", "xi lai gaming": "#2B2B2B", "all gamers": "#E4002B", "trace esports": "#C9A227"};
export const clubColorOf=t=>CLUB_COLORS[String(t||"").toLowerCase().trim()]||null;
// Nom en gros qui rétrécit tout seul pour toujours tenir en entier sur une ligne
if(typeof document!=="undefined"&&!document.getElementById("pcardIn")){const st=document.createElement("style");st.id="pcardIn";st.textContent="@keyframes pcardIn{from{opacity:0;transform:translateY(4px) scale(.985)}to{opacity:1;transform:none}}";document.head.appendChild(st);const ln=document.createElement("link");ln.rel="stylesheet";ln.href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&display=swap";document.head.appendChild(ln);}
export const _LBG={};
// logo derrière le joueur : vraies couleurs, sauf si le logo a presque la couleur du fond → version noire (comme T1)
export function LogoBg({src,bg}){
 const ck=src+"|"+bg;const [r,setR]=useState(()=>_LBG[ck]||null);
 useEffect(()=>{if(_LBG[ck]){setR(_LBG[ck]);return;}let ok=true;const done=o=>{_LBG[ck]=o;ok&&setR(o);};const im=new Image();im.crossOrigin="anonymous";
  im.onload=()=>{try{const w=Math.min(800,im.naturalWidth),h=Math.round(im.naturalHeight*w/im.naturalWidth);const cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h);const D=d.data;
   const hx=String(bg||"").replace("#","");const br=parseInt(hx.slice(0,2),16),bgc=parseInt(hx.slice(2,4),16),bb=parseInt(hx.slice(4,6),16);
   let n=0,near=0,lt=0;for(let k=0;k<D.length;k+=4){if(D[k+3]<128)continue;n++;const dd=Math.abs(D[k]-br)+Math.abs(D[k+1]-bgc)+Math.abs(D[k+2]-bb);if(dd<150)near++;if(D[k]+D[k+1]+D[k+2]>540)lt++;}
   if(!n||D[3]>200&&D[D.length-1]>200)return done({url:src,dark:false});
   if(near/n<0.45&&lt/n<0.6)return done({url:src,dark:false});
   const bL=(.299*br+.587*bgc+.114*bb)/255;const uni=near/n>0.85;
   for(let k=0;k<D.length;k+=4){let al=D[k+3];if(!uni&&al>0){const dd=Math.abs(D[k]-br)+Math.abs(D[k+1]-bgc)+Math.abs(D[k+2]-bb);const pL=(.299*D[k]+.587*D[k+1]+.114*D[k+2])/255;
     if(dd<110||(bL<.35&&pL<.3))al=0;else if(dd<170)al=Math.round(al*(dd-110)/60);}D[k]=255;D[k+1]=255;D[k+2]=255;D[k+3]=al;}
   x.putImageData(d,0,0);done({url:cv.toDataURL("image/png"),white:true,nh:im.naturalHeight});}catch(e){done({url:src,dark:false});}};
  im.onerror=()=>done({url:src,dark:false});im.src=src;return()=>{ok=false;};},[ck]);
 const u=r?r.url:src;
 return <img src={u} alt="" aria-hidden="true" data-no-invert="1" onError={e=>e.target.style.display="none"} style={{position:"absolute",left:"calc(26px + 8%)",top:"50%",transform:"translateY(-50%)",height:r&&r.nh?"min(92%, "+Math.round(r.nh*1.3)+"px)":"92%",width:"44%",objectFit:"contain",opacity:r&&r.white?.82:.55,zIndex:1,pointerEvents:"none"}}/>;}
// Garde CS2 : ce que le bot a bloqué (pas de Headshots sur Betby / lignes louches), carte par carte

// Réglage partagé entre composants (même valeur partout, sauvée dans Supabase settings + localStorage)
export const _SH={};
export function useSharedSetting(key,def){
 const st=_SH[key]||(_SH[key]={v:(()=>{try{const x=localStorage.getItem("set_"+key);return x?JSON.parse(x):null;}catch(e){return null;}})(),subs:new Set(),loaded:false});
 const [,tick]=useState(0);
 useEffect(()=>{const f=()=>tick(t=>t+1);st.subs.add(f);
  if(!st.loaded){st.loaded=true;cloudDb("settings?select=value&key=eq."+key).then(r=>{let x=r&&r[0]&&r[0].value;if(typeof x==="string")try{x=JSON.parse(x);}catch(e){}if(x&&typeof x==="object"){st.v=x;try{localStorage.setItem("set_"+key,JSON.stringify(x));}catch(e){}st.subs.forEach(g=>g());}}).catch(()=>{});}
  return()=>{st.subs.delete(f);};},[key]);
 const set=x=>{const v=typeof x==="function"?x(st.v||def):x;st.v=v;try{localStorage.setItem("set_"+key,JSON.stringify(v));}catch(e){}st.subs.forEach(g=>g());
  cloudDb("settings?on_conflict=key",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{key,value:v}]}).catch(()=>{});};
 return [st.v||def,set];}
// Comptes d'un bookmaker : { Stake: [{id,name,on}] }
export const accOn=(acc,bk)=>((acc||{})[bk]||[]).filter(a=>a.on!==false);
export function FitName({text,max=40,min=16,suffix=null}){const box=useRef(null),sp=useRef(null);const [fs,setFs]=useState(max);const [ft,setFt]=useState(0);useEffect(()=>{let ok=true;try{document.fonts&&document.fonts.ready.then(()=>ok&&setFt(1));}catch(e){}return()=>{ok=false};},[]);
 useLayoutEffect(()=>{const b=box.current,t=sp.current;if(!b||!t)return;let f=max;t.style.fontSize=f+"px";const W=b.clientWidth;while(f>min&&t.offsetWidth>W){f-=1;t.style.fontSize=f+"px";}setFs(f);},[text,max,min,ft]);
 return <div ref={box} style={{width:"100%",height:Math.round(max*1.18),display:"flex",alignItems:"center",flexShrink:0,justifyContent:"center"}}><span ref={sp} style={{font:"800 "+fs+"px/1.1 'Barlow Condensed',Inter,sans-serif",color:"#fff",letterSpacing:.3,whiteSpace:"nowrap",display:"inline-flex",alignItems:"center",gap:Math.max(6,Math.round(fs*.18))}}>{text}{suffix}</span></div>;}
export const _TLC={ms:null,m:new Map()};
export function tourLogoSrc(league){
 if(!league)return null;
 if(_TLC.ms!==_GLOBAL_MEDIA_STORE){_TLC.ms=_GLOBAL_MEDIA_STORE;_TLC.m.clear();}
 if(_TLC.m.has(league))return _TLC.m.get(league);
 const r=_tourLogoSrc0(league);_TLC.m.set(league,r);return r;
}
export function _tourLogoSrc0(league){
 // Normalize league name to key
 var KEY_MAP={
 "LCK":"LCK","LPL":"LPL","LEC":"LEC","LCS":"LCS","LCP":"LCP","CBLOL":"CBLOL",
 "Americas":"Americas","EMEA":"EMEA","Pacific":"Pacific",
 "VCT Americas":"Americas","VCT EMEA":"EMEA","VCT Pacific":"Pacific",
 "LCK CL":"LCK","LEC Stage":"LEC","EWC":"EWC","Esports World Cup":"EWC","esports world cup":"EWC",
 "PGL":"PGL","ESL":"ESL","IEM":"IEM","BLAST":"BLAST",
 "DreamLeague":"DreamLeague","Dream League":"DreamLeague",
 "Riyadh Masters":"Riyadh Masters","The International":"TheInternational","TI":"TheInternational",
 "XSE Pro League":"XSE Pro League","XSE":"XSE Pro League",
 "Stake Ranked":"Stake Ranked","MSI":"MSI","Mid-Season Invitational":"MSI",
 "Valorant Champions":"Valorant Champions","VCT Champions":"Valorant Champions",
 };
 var lc=league.toLowerCase();
 // Exact match first
 var key=KEY_MAP[league]||KEY_MAP[lc]||null;
 if(!key){
 // Keyword matching for tournament names
 if(lc.includes("world cup")||lc.includes("ewc"))key="EWC";
 else if(lc.includes("the international")||lc==="ti"||lc.includes("ti ")&&lc.includes("dota"))key="TheInternational";
 else if(lc.includes("riyadh"))key="Riyadh Masters";
 else if(lc.includes("dreamleague")||lc.includes("dream league"))key="DreamLeague";
 else if(lc.includes("iem")||lc.includes("intel extreme"))key="IEM";
 else if(lc.includes("pgl"))key="PGL";
 else if(lc.includes("blast"))key="BLAST";
 else if(lc.includes("esl"))key="ESL";
 else if(lc.includes("xse pro")||lc.includes("xse"))key="XSE Pro League";
 else if(lc.includes("stake ranked")||lc.includes("ranked by starladder"))key="Stake Ranked";
 else if(lc.includes("msi")||lc.includes("mid-season")||lc.includes("mid season"))key="MSI";
 else if(lc.includes("valorant champions")||lc.includes("vct champions"))key="Valorant Champions";
 else key=Object.keys(KEY_MAP).find(function(k){return league.toLowerCase().includes(k.toLowerCase());})||null;
 }
 var src=null;
 {const games0=["LoL","CS2","Dota2","Valorant"];for(const g of games0){const mk="tourney_"+g+"_"+league;if(_GLOBAL_MEDIA_STORE[mk]){src=_GLOBAL_MEDIA_STORE[mk];break;}}}
 if(!src){const nl=lc.replace(/\s*20\d\d$/,"").trim();const hit=Object.keys(_GLOBAL_MEDIA_STORE||{}).find(k=>{if(!k.startsWith("tourney_"))return false;const v=_GLOBAL_MEDIA_STORE[k];if(!v||String(v).includes("__FAILED__"))return false;const tn=k.replace(/^tourney_[^_]+_/,"").toLowerCase().replace(/\s*20\d\d$/,"").trim();return tn===nl||(nl.length>=4&&(tn.startsWith(nl)||nl.startsWith(tn)));});if(hit)src=_GLOBAL_MEDIA_STORE[hit];}
 if(!src)src=key?LEAGUE_LOGOS[key]:null;
 if(!src){
  // Try all games
  const games=["CS2","LoL","Dota2","Valorant"];
  for(const g of games){
   const mkey="tourney_"+g+"_"+league;
   if(_GLOBAL_MEDIA_STORE[mkey]){src=_GLOBAL_MEDIA_STORE[mkey];break;}
  }
 }
 return src?src.replace('__FAILED__',''):null;
}
export const LeagueLogo=(function LeagueLogo({league,size=18}){
 if(!league)return null;
 var src=tourLogoSrc(league);
 if(!src)return <span style={{fontSize:size*0.65,color:"#4a5a6e",fontWeight:700,lineHeight:1}}>{league.slice(0,3).toUpperCase()}</span>;
 return <img src={src.replace('__FAILED__','')} alt={league} style={{width:size,height:size,objectFit:"contain",verticalAlign:"middle",borderRadius:2}} onError={e=>e.target.style.opacity=".2"}/>;
});

// Zone d'envoi d'image : glisser-déposer, coller (Ctrl+V), fichier ou lien — avec état visible à chaque étape
// Logos des sites de stats (HLTV, vlr.gg, OpenDota, Liquipedia) : collés par toi dans Réglages, gardés dans media_store « src_logo_… »
export const SRC_SITES=[["hltv","HLTV","CS2"],["vlr","vlr.gg","Valorant"],["opendota","OpenDota","Dota 2"],["liquipedia","Liquipedia","LoL"]];
export const srcKeyOf=g=>({Dota2:"opendota",Valorant:"vlr",LoL:"liquipedia"})[g]||"hltv";
export function SrcBadge({g,s=16}){const k=srcKeyOf(g);const nm=(SRC_SITES.find(x=>x[0]===k)||[])[1];let u=null;try{u=_GLOBAL_MEDIA_STORE&&_GLOBAL_MEDIA_STORE["src_logo_"+k];}catch(e){}
 return <span style={{display:"inline-flex",alignItems:"center",gap:5,verticalAlign:"middle"}}>{u&&!String(u).includes("__FAILED__")?<img src={u} alt="" style={{height:s,maxWidth:s*3,objectFit:"contain"}}/>:null}{nm}</span>;}

// Doublon probable : autre joueur du MÊME club (même jeu) au pseudo presque identique (Masvai / MaSvAl, l↔i, 0↔o, 1 lettre d'écart)
export const _twN=x=>String(x||"").toLowerCase().replace(/[l1|]/g,"i").replace(/0/g,"o").replace(/[^a-z0-9]/g,"");
export const _lev1=(a,b)=>{if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return d+(a.length-i)+(b.length-j)<=1;};
export function twinOf(p,all){if(!p||!p.team)return null;const n=_twN(p.name);if(n.length<3)return null;const tk=String(p.team).toLowerCase().trim();
 return Object.values(all||{}).find(q=>q&&q!==p&&(q.id==null||q.id!==p.id)&&q.game===p.game&&String(q.team||"").toLowerCase().trim()===tk&&String(q.name)!==String(p.name)&&(()=>{const m=_twN(q.name);return m===n||(n.length>=4&&_lev1(m,n));})())||null;}
export const TwinMark=({p,all})=>{const t=twinOf(p,all);return t?<span title={"Doublon possible : "+t.name+" (même club)"} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:20,height:20,borderRadius:10,background:"#F59E0B",color:"#111",fontSize:13,fontWeight:900,marginLeft:6,verticalAlign:"2px",textTransform:"none"}}>!</span>:null;};


// Apply media store to module-level vars
export var _MEDIA_TOUCH={};
export function applyMediaStore(store){
 if(!store)return;
 if(store._B64_PP_LOGO_B64)definir__B64_PP_LOGO_B64(store._B64_PP_LOGO_B64);
 if(store._B64_AMERICAS)definir__B64_AMERICAS(store._B64_AMERICAS);
 if(store._B64_CHINA)definir__B64_CHINA(store._B64_CHINA);
 if(store._B64_PACIFIC)definir__B64_PACIFIC(store._B64_PACIFIC);
 if(store._B64_EMEA)definir__B64_EMEA(store._B64_EMEA);
 if(store._B64_WAGER)definir__B64_WAGER(store._B64_WAGER);
 if(store._B64_EWC)definir__B64_EWC(store._B64_EWC);
 if(store._B64_PGL)definir__B64_PGL(store._B64_PGL);
 if(store._B64_THEINTERNATIONAL)definir__B64_THEINTERNATIONAL(store._B64_THEINTERNATIONAL);
 if(store._B64_CHAMPIONS)definir__B64_CHAMPIONS(store._B64_CHAMPIONS);
 {const L0=LEAGUE_LOGOS;if(_B64_EWC){L0.EWC=L0["Esports World Cup"]=_B64_EWC;}if(_B64_PGL)L0.PGL=_B64_PGL;if(_B64_THEINTERNATIONAL){L0.TheInternational=L0["The International"]=_B64_THEINTERNATIONAL;}if(_B64_CHAMPIONS)L0["Valorant Champions"]=_B64_CHAMPIONS;if(_B64_LCP)L0.LCP=_B64_LCP;if(_B64_CBLOL)L0.CBLOL=_B64_CBLOL;}
 if(store.LOL_ROLE_TOP)definir_LOL_ROLE_TOP(store.LOL_ROLE_TOP);
 if(store.LOL_ROLE_MID)definir_LOL_ROLE_MID(store.LOL_ROLE_MID);
 if(store.LOL_ROLE_BOT)definir_LOL_ROLE_BOT(store.LOL_ROLE_BOT);
 if(store.LOL_ROLE_SUP)definir_LOL_ROLE_SUP(store.LOL_ROLE_SUP);
 if(store.LOL_ROLE_JUN)definir_LOL_ROLE_JUN(store.LOL_ROLE_JUN);
 // League logos
 const LL=LEAGUE_LOGOS;
 if(store.league_Americas)LL.Americas=store.league_Americas;
 if(store.league_EMEA)LL.EMEA=store.league_EMEA;
 if(store.league_Pacific)LL.Pacific=store.league_Pacific;
 if(store.league_LCS)LL.LCS=store.league_LCS;
 if(store.league_LEC)LL.LEC=store.league_LEC;
 if(store.league_LCK)LL.LCK=store.league_LCK;
 if(store.league_ESL)LL.ESL=store.league_ESL;
 if(store.league_BLAST)LL.BLAST=store.league_BLAST;
 if(store["league_Riyadh Masters"])LL["Riyadh Masters"]=store["league_Riyadh Masters"];
 if(store.league_DreamLeague)LL.DreamLeague=store.league_DreamLeague;
 if(store["league_XSE Pro League"])LL["XSE Pro League"]=store["league_XSE Pro League"];
 if(store["league_Stake Ranked"])LL["Stake Ranked"]=store["league_Stake Ranked"];
 if(store.league_MSI)LL.MSI=store.league_MSI;
 if(store.league_LPL)LL.LPL=store.league_LPL;
}




// ════════════════════════════════════════════════════════════
//  FICHE JOUEUR (style NHL) — s'ouvre en touchant un nom de joueur
// ════════════════════════════════════════════════════════════
// Gamertag : écrit exactement comme dans la base (YEKINDAR, m0NESY, jL…)
export const capName=v=>{const x=String(v||"");if(!x)return x;try{const p=plOf(x);if(p&&p.name&&p.name.toLowerCase()===x.toLowerCase())return p.name;}catch(e){}return x;};

// ── CLUBS : top / flop par jeu + fiche équipe ─────────────────────────────
export function openClubSheet(team,game){try{window.dispatchEvent(new CustomEvent("emeieks-open-club",{detail:{team,game}}));}catch(e){}}
// Club au moment du pari (b.team) sinon club actuel du joueur
export function clubOfBet(b,allPlayers){if(b.team&&b.team!=="?")return b.team;const p=bpl(allPlayers,b.player,b.game);return p&&p.team?p.team:null;}
export const _clubLogoIdx=new WeakMap();
export function clubLogo(team,game,teamLogos,allPlayers){
 if(teamLogos&&teamLogos[team+"__"+game])return teamLogos[team+"__"+game];
 if(!allPlayers||typeof allPlayers!=="object")return null;
 let m=_clubLogoIdx.get(allPlayers);
 if(!m){m=new Map();Object.values(allPlayers).forEach(x=>{if(x&&x.team&&x.team_logo_url){const k=x.team+"__"+x.game;if(!m.has(k))m.set(k,x.team_logo_url);}});_clubLogoIdx.set(allPlayers,m);}
 return m.get(team+"__"+game)||null;
}

export const money$=v=>fmtM(v);
export const pcol=v=>v>0?"#22C55E":v<0?"#EF4444":"#9CA3AF";
// Ligue principale d'un club : ligue des joueurs du club, sinon ligue/tournoi le plus fréquent de mes paris
export function clubLeague(team,game,allPlayers={},bets=[]){const _g=GNORM(game);if(_g!=="LoL"&&_g!=="Valorant")return null;const tk=teamKey(team);if(!tk)return null;const c={};const add=(l,w)=>{if(l)c[l]=(c[l]||0)+w;};
 Object.values(allPlayers||{}).forEach(p=>{if(p&&p.team&&teamKey(p.team)===tk&&(!game||!p.game||GNORM(p.game)===GNORM(game)))add(p.league,3);});
 if(!Object.keys(c).length)(bets||[]).forEach(b=>{if(teamKey(b.team||"")===tk)add(b.league||b.tournament,1);});
 const e=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return e?e[0]:null;}
export function anyTourLogo(name,game){try{const st=typeof _GLOBAL_MEDIA_STORE!=="undefined"&&_GLOBAL_MEDIA_STORE;const ok=v=>v&&!String(v).includes("__FAILED__");
  let v=st&&(st["tourney_"+(game||"")+"_"+name]||st["tourney_"+name]);if(ok(v))return v;
  // jeu inconnu (vue « Tous les jeux ») ou casse différente : on cherche dans tous les jeux
  if(st&&name){const n=String(name).toLowerCase().trim();for(const g of ["CS2","LoL","Dota2","Valorant",""]){const x=st["tourney_"+g+"_"+name];if(ok(x))return x;}
    const k=Object.keys(st).find(k=>k.startsWith("tourney_")&&k.slice(k.indexOf("_",8)+1).toLowerCase().trim()===n&&ok(st[k]));if(k)return st[k];}
}catch(e){}return tourLogoSrc(name);}

// ── FICHE TOURNOI ─────────────────────────────────────────────────────────
export function tourOfBet(b,allPlayers){
 let t=b.tournament;
 if(!t&&(b.game==="LoL"||b.game==="Valorant")){t=b.league;if(!t&&allPlayers){const p=bpl(allPlayers,b.player,b.game);if(p&&p.league)t=p.league;}}
 return t||"Hors tournoi";
}
export function openTourSheet(name,game){try{window.dispatchEvent(new CustomEvent("emeieks-open-tour",{detail:{name,game}}));}catch(e){}}

// Nom du club en grosses lettres contour, aux couleurs du logo, sur tout le fond de la case
// Nom court pour les grosses lettres : sans « Team », « Gaming »… et abréviations connues
// Donne la couleur dominante du logo du club à ses enfants
export function ClubColor({logo,game,children}){const acc=(GAME_CFG[game]||{}).accent||"#A78BFA";const col=useLogoColor(logo,acc);return children(col);}


// PP Board Analyzer 
// Edge PP exact recalculé depuis les lignes ; Map 1+2+3 ramené en équivalent Map 1+2 (×1.5) pour comparer
export function ppEdgeEq(b){
 const m=String(b.description||"").replace(",",".").match(/-?\d+(\.\d+)?/);const bk=m?parseFloat(m[0]):NaN;const pp=parseFloat(String(b.ppLine||"").replace(",","."));
 const n=b.ppMapType==="Map 1+2"?2:b.ppMapType==="Map 1+2+3"?3:1;
 let e=(!isNaN(bk)&&!isNaN(pp)&&b.ppMapType)?(b.overUnder==="Over"?pp/n-bk:bk-pp/n):(b.ppEdge!=null?Number(b.ppEdge):null);
 if(e==null||isNaN(e))return null;
 return b.ppMapType==="Map 1+2+3"?e*1.5:e;
}

// ── Console du bot (journal en direct d'un run lancé depuis l'app) ──
export function EvConsole({text,live}){
 const ref=useRef(null);
 useEffect(()=>{if(ref.current)ref.current.scrollTop=ref.current.scrollHeight;},[text]);
 return(<div style={{marginTop:10,borderRadius:12,border:"1px solid rgba(34,197,94,.25)",background:"#05080d",overflow:"hidden"}}>
  <div style={{display:"flex",alignItems:"center",gap:6,padding:"6px 10px",borderBottom:"1px solid rgba(255,255,255,.06)",fontSize:11,fontWeight:700,color:"#8b93a7",fontFamily:"Inter,sans-serif"}}>
   <span style={{width:7,height:7,borderRadius:4,background:live?"#22C55E":"#4b5563",boxShadow:live?"0 0 8px #22C55E":"none"}}/>{live?"Bot en cours":"Dernier run"}</div>
  <pre ref={ref} style={{margin:0,padding:"8px 10px",maxHeight:190,overflowY:"auto",fontFamily:"ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",fontSize:11.5,lineHeight:1.55,color:"#a7f3d0",whiteSpace:"pre-wrap",wordBreak:"break-word"}}>
   {text.split("\n").map((l,i)=><div key={i} style={{color:/ERREUR|KO/.test(l)?"#fca5a5":/Terminé|bet\(s\)/.test(l)?"#86efac":"#9ca3af"}}>{l}</div>)}
   {live&&<span style={{color:"#22C55E"}}>▍</span>}</pre>
 </div>);
}

// ── Cartes « style fiche joueur » : maillot aux couleurs du club, abréviation, poste ──
export const TEAM_COLORS={tspirit:["#E8E8E8","#1C1C1C"],yandex:["#1A1A1A","#FF4B2B"],teamyandex:["#1A1A1A","#FF4B2B"],vitality:["#F5D90A","#111111"],natusvincere:["#F2D02C","#1B1B1B"],navi:["#F2D02C","#1B1B1B"],faze:["#E2231A","#111"],g2:["#1A1A1A","#E31E24"],mouz:["#E2001A","#1a1a1a"],furia:["#141414","#B8B8B8"],spirit:["#E8E8E8","#1C1C1C"],teamspirit:["#E8E8E8","#1C1C1C"],liquid:["#0A1F44","#3EB1E6"],teamliquid:["#0A1F44","#3EB1E6"],fnatic:["#FF5900","#111"],heroic:["#1B1B1B","#E21B23"],astralis:["#E3242B","#fff"],mongolz:["#C8102E","#F2C230"],themongolz:["#C8102E","#F2C230"],virtuspro:["#F37021","#1a1a1a"],eternalfire:["#E51C23","#111"],complexity:["#1C2C5B","#E31E24"],nemiga:["#C8102E","#F4F4F4"],nemigagaming:["#C8102E","#F4F4F4"],parivision:["#6D28D9","#F4F4F4"],og:["#2C2C2C","#F4F4F4"],teamog:["#2C2C2C","#F4F4F4"],t1:["#E2012D","#111"],geng:["#AA8B56","#111"],hanwhalifeesports:["#F37321","#111"],hle:["#F37321","#111"],blg:["#00B4E6","#111"],bilibiligaming:["#00B4E6","#111"],jdg:["#C8102E","#111"],tes:["#E23D2A","#111"],kt:["#E30613","#111"],ktrolster:["#E30613","#111"],dk:["#00B2A9","#111"],sentinels:["#CE0037","#111"],fut:["#1C1C1C","#E8E8E8"],paperrex:["#1F1F1F","#F25C05"],tundra:["#1A1A1A","#E6E6E6"],tundraesports:["#1A1A1A","#E6E6E6"],aurora:["#5B2C83","#F4F4F4"],falcons:["#00A859","#111"],teamfalcons:["#00A859","#111"],gamerlegion:["#1E4FA8","#F4F4F4"],flyquest:["#00A859","#111"],nrg:["#111","#E5E5E5"],"100thieves":["#E2231A","#111"],c9:["#1E9FD8","#fff"],cloud9:["#1E9FD8","#fff"],teamheretics:["#1C1C1C","#F2C230"],heretics:["#1C1C1C","#F2C230"],karminecorp:["#0A1A3B","#2AA5E0"],losgrandes:["#F2C230","#111"],pain:["#E30613","#111"],imperial:["#1C1C1C","#E4002B"],mibr:["#1C1C1C","#F4F4F4"],betboom:["#E10600","#111"],betboomteam:["#E10600","#111"],xtreme:["#E4002B","#111"]};
export const TEAM_ABBR={giantx:"GX",fnatic:"FNC",movistarkoi:"KOI",koi:"KOI",teambds:"BDS",shifters:"SHFT",rogue:"RGE",skgaming:"SK",nongshimredforce:"NS",dpluskia:"DK",drx:"DRX",kwangdongfreecs:"KDF",dnfreecs:"DNF",oksavingsbankbrion:"BRO",topesports:"TES",jdgaming:"JDG",weibogaming:"WBG",anyoneslegend:"AL",ninjasinpyjamas:"NIP",invictusgaming:"IG",flyquest:"FLY",teamliquidhonda:"TL",shopifyrebellion:"SR",dignitas:"DIG",gamsesports:"GAM",cttbankflashwolves:"CFO",ctbcflyingoyster:"CFO",psgtalon:"PSG",natusvincere:"NAVI",navi:"NAVI",mouz:"MOUZ",themongolz:"MGLZ",mongolz:"MGLZ",virtuspro:"VP",teamspirit:"TS",spirit:"TS",teamliquid:"TL",liquid:"TL",teamog:"OG",og:"OG",teamfalcons:"FLC",falcons:"FLC",hanwhalifeesports:"HLE",geng:"GEN",t1:"T1",g2:"G2",g2esports:"G2",faze:"FAZE",fazeclan:"FAZE",bilibiligaming:"BLG",ktrolster:"KT",cloud9:"C9",nemigagaming:"NEM",nemiga:"NEM",furiaesports:"FUR",furia:"FUR",teamvitality:"VIT",vitality:"VIT",gamerlegion:"GL",eternalfire:"EF",parivision:"PARI",tundraesports:"TUN",losgrandes:"LG",karminecorp:"KC",teamheretics:"TH",betboomteam:"BB"};
// Clés possibles d'un club : nom, abréviation (HLE, BLG, KC…), 3 premières lettres, initiales
export function teamLogoKeys(name){const k=teamKey(name);const out=new Set([k,cutNorm(name),cutNorm(teamAbbr(name))]);
 const w=String(name||"").replace(/\b(esports?|gaming|team|club)\b/gi," ").trim().split(/\s+/).filter(Boolean);
 if(w[0])out.add(cutNorm(w[0].slice(0,3)));const all=String(name||"").trim().split(/\s+/).filter(Boolean);if(all.length>=2)out.add(cutNorm(all.map(x=>x[0]).join("")));
 out.delete("");return [...out];}
export function buildLogoIdx(teamLogos,allPlayers){const exact={},extra={},byG={};
 const add=(t,u,g)=>{if(!t||!u)return;const ks=teamLogoKeys(t);if(!exact[ks[0]])exact[ks[0]]=u;ks.slice(1).forEach(k=>{if(!extra[k])extra[k]=u;});
  if(g){const G=byG[g]||(byG[g]={exact:{},extra:{}});G.exact[ks[0]]=u;ks.slice(1).forEach(k=>{if(!G.extra[k])G.extra[k]=u;});}};
 Object.entries(teamLogos||{}).forEach(([kk,u])=>{const [t,g]=kk.split("__");add(t,u,GNORM(g));});Object.values(allPlayers||{}).forEach(p=>{if(p)add(p.team,p.team_logo_url,GNORM(p.game));});
 return {exact,extra,byG};}
// Logo d'un club : d'abord celui du MÊME jeu (Falcons CS2 ≠ Falcons Dota), sinon n'importe lequel
// Club lié : nom Betby / PrizePicks relié à un club du site (TEAM_LINK), ou club lié à un club d'un autre jeu (CLUB_ALIAS → un seul logo)
export function clubResolve(t,game){let T=t,G=game;try{if(!_caLoaded)loadClubAlias();for(let i=0;i<3;i++){const g=G?GNORM(G):"";const k=g+":"+teamKey(T);
  const l=typeof TEAM_LINK!=="undefined"&&TEAM_LINK&&g&&TEAM_LINK[k];if(l&&typeof l==="string"&&l!==T){T=l;continue;}
  const a=CLUB_ALIAS[k];if(a&&a.t){T=a.t;G=a.g||G;continue;}break;}}catch(e){}return [T,G];}
export let CLUB_ALIAS={};export let _caLoaded=false;
export function loadClubAlias(){if(_caLoaded)return Promise.resolve(CLUB_ALIAS);_caLoaded=true;return cloudDb("media_store?select=value&key=eq.clubalias").then(r=>{let v=r&&r[0]&&r[0].value;try{v=typeof v==="string"?JSON.parse(v):v;}catch(e){v=null;}CLUB_ALIAS=v&&typeof v==="object"?v:{};if(typeof ASSETS!=="undefined"){ASSETS.lc=new Map();ASSETS.v++;notifyAssets();}return CLUB_ALIAS;}).catch(()=>CLUB_ALIAS);}
export async function saveClubAlias(next){CLUB_ALIAS=next;try{ASSETS.lc=new Map();ASSETS.v++;notifyAssets();}catch(e){}await cloudDb("media_store?on_conflict=key",{method:"POST",body:[{key:"clubalias",value:JSON.stringify(next)}],prefer:"resolution=merge-duplicates,return=minimal"});}
export function findLogo(idx,t,game){[t,game]=clubResolve(t,game);const n=teamKey(t),c=cutNorm(t);if(!n&&!c)return null;
 const look=I=>{if(!I)return null;if(I.exact[n])return I.exact[n];if(I.extra[c])return I.extra[c];if(I.extra[n])return I.extra[n];const hit=Object.keys(I.exact).find(x=>x.length>=3&&n.length>=3&&(x.includes(n)||n.includes(x)));return hit?I.exact[hit]:null;};
 return (game&&look(idx.byG&&idx.byG[GNORM(game)]))||look(idx);}
// ── Index global joueurs + logos : lecture instantanée partout (photos, logos d'équipe), mis à jour par AppMain ──
export const ASSETS={v:0,pl:{},cut:new Map(),logo:{exact:{},extra:{},byG:{}},lc:new Map(),subs:new Set()};
export function setAssets(pl,logo){const cut=new Map();Object.values(pl||{}).forEach(p=>{if(!p||!p.name)return;const k=cutNorm(p.name),g=GNORM(p.game);if(!cut.has(k+"|"+g))cut.set(k+"|"+g,p);if(!cut.has(k))cut.set(k,p);});
 ASSETS.pl=pl||{};ASSETS.cut=cut;if(logo)ASSETS.logo=logo;ASSETS.lc=new Map();ASSETS.v++;}
export function notifyAssets(){ASSETS.subs.forEach(f=>{try{f();}catch(e){}});}
export function useAssets(){const [v,setV]=useState(ASSETS.v);useEffect(()=>{const f=()=>setV(ASSETS.v);ASSETS.subs.add(f);if(ASSETS.v!==v)f();return()=>{ASSETS.subs.delete(f);};},[]);return v;}
export function bpl(AP,name,game){const k=String(name||"").toLowerCase().trim();if(!k||!AP)return undefined;const p=AP[k];if(!game||!p||!p.game||GNORM(p.game)===GNORM(game))return p;const t=k+"|"+GNORM(game).toLowerCase();const rk=Object.keys(AP).find(x=>x.toLowerCase()===t);return rk?AP[rk]:p;}
export function plOf(name,game){if(!name)return null;const k=String(name).toLowerCase().trim();const g=game?GNORM(game):"";const p=ASSETS.pl[k];if(p&&(!g||!p.game||GNORM(p.game)===g))return p;const c=cutNorm(name);return (g&&ASSETS.cut.get(c+"|"+g))||ASSETS.cut.get(c)||p||null;}
export function photoOf(name,game){const p=plOf(name,game);return p?getAvatarSrc(p):null;}
export function teamLogoOf(team,game){if(!team)return null;[team,game]=clubResolve(team,game);const k=team+"|"+(game?GNORM(game):"");if(ASSETS.lc.has(k))return ASSETS.lc.get(k);let u=null;try{const G=game?GNORM(game):"";u=(G&&ASSETS.tl&&ASSETS.tl[team+"__"+G])||(G&&typeof clubLogo==="function"?clubLogo(team,G,ASSETS.tl,ASSETS.pl):null)||(()=>{const tl=ASSETS.tl||{};const n=String(team).toLowerCase().trim();for(const g of ["CS2","LoL","Dota2","Valorant"]){const x=tl[team+"__"+g];if(x)return x;}const k=Object.keys(tl).find(x=>x.split("__")[0].toLowerCase().trim()===n);return k?tl[k]:null;})()||findLogo(ASSETS.logo,team,game)||null;}catch(e){}ASSETS.lc.set(k,u);return u;}
export const Avatar=memo(function Avatar({name,game,src,size=40,badge=true,radius="50%",ring,bgLogo}){useAssets();const u=src||photoOf(name,game);const [bad,setBad]=useState(false);useEffect(()=>{setBad(false);},[u]);
 const ini=String(name||"?").trim().charAt(0).toUpperCase()||"?";const bs=Math.max(12,Math.round(size*.42));const G=game?GNORM(game):"";
 return <span style={{position:"relative",width:size,height:G==="CS2"?Math.round(size*1.02):size,flexShrink:0,display:"inline-block"}}>
  <span style={{width:size,height:G==="CS2"?Math.round(size*1.02):size,borderRadius:G==="CS2"?Math.round(size*.18):radius,overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center",position:"relative",background:bgLogo?"radial-gradient(120% 90% at 50% 100%,#24324f 0%,#141c2e 55%,#0d1322 100%)":"linear-gradient(145deg,#1d2740,#121a2b)",boxShadow:ring?"0 0 0 2px "+ring:bgLogo?"inset 0 1px 0 rgba(255,255,255,.08),0 6px 18px rgba(0,0,0,.35)":"inset 0 0 0 1px rgba(255,255,255,.07)",color:"#a9b7d0",fontWeight:800,fontSize:Math.round(size*.4),letterSpacing:-.5}}>
   {bgLogo&&<img src={bgLogo} alt="" aria-hidden="true" style={{position:"absolute",left:"50%",top:"44%",width:"118%",height:"118%",objectFit:"contain",transform:"translate(-50%,-50%) rotate(-8deg)",opacity:.22,filter:"saturate(1.2) blur(.3px)",pointerEvents:"none"}}/>}
   {bgLogo&&<span aria-hidden="true" style={{position:"absolute",inset:0,background:"linear-gradient(180deg,transparent 55%,rgba(8,12,22,.55) 100%)",zIndex:2,pointerEvents:"none"}}/>}
   {u&&!bad?<img src={u} alt="" loading="lazy" decoding="async" onError={()=>setBad(true)} style={G==="CS2"?{position:"relative",zIndex:1,width:"100%",height:"100%",objectFit:"contain",objectPosition:"50% 100%",filter:"drop-shadow(0 4px 8px rgba(0,0,0,.45))"}:{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}}/>:ini}</span>
  {badge&&G&&<span style={{position:"absolute",right:-3,bottom:-3,width:bs,height:bs,borderRadius:Math.round(bs*.3),overflow:"hidden",boxShadow:"0 0 0 2px #0B1220",background:"#0B1220",display:"flex"}}><GameLogo game={G} size={bs}/></span>}
 </span>;});
export const TeamLogo=memo(function TeamLogo({team,game,size=16,src}){useAssets();const u=src||teamLogoOf(team,game);const [bad,setBad]=useState(false);useEffect(()=>{setBad(false);},[u]);
 if(!u||bad)return null;return <img src={u} alt="" title={team} loading="lazy" decoding="async" onError={()=>setBad(true)} style={{width:size,height:size,objectFit:"contain",flexShrink:0}}/>;});
export function teamAbbr(t){const n=cutNorm(t),k=teamKey(t);if(TEAM_ABBR[n])return TEAM_ABBR[n];if(TEAM_ABBR[k])return TEAM_ABBR[k];
 const w=String(t||"").replace(/\b(esports?|gaming|team|club)\b/gi,"").trim().split(/\s+/).filter(Boolean);if(!w.length)return "?";
 if(w.length>=2)return w.slice(0,3).map(x=>x[0]).join("").toUpperCase();return w[0].slice(0,3).toUpperCase();}
export function teamColors(t){const n=cutNorm(t),k=teamKey(t);let c=TEAM_COLORS[n]||TEAM_COLORS[k];
 if(!c&&k.length>=3){const hit=Object.keys(TEAM_COLORS).find(x=>x.length>=3&&(k.includes(x)||x.includes(k)));if(hit)c=TEAM_COLORS[hit];}if(c)return c;
 let h=0;for(const ch of n)h=(h*31+ch.charCodeAt(0))%360;return ["hsl("+h+",62%,46%)","hsl("+((h+40)%360)+",30%,14%)"];}
// Bouton SIM : au prochain passage du bot, la simulation prend aussi les cuts PP Map 3 / Map 5 en live (entre les maps), puis s'éteint
// réglage partagé app ↔ bot (table settings)
export const useSetting=key=>{const [v,setV0]=useState(()=>{try{const x=localStorage.getItem("set_"+key);return x?JSON.parse(x):null;}catch(e){return null;}});const setV=x=>{setV0(x);try{localStorage.setItem("set_"+key,JSON.stringify(x));}catch(e){}};
 useEffect(()=>{let st=false;const ld=()=>cloudDb("settings?select=value&key=eq."+key).then(r=>{let x=r&&r[0]&&r[0].value;if(typeof x==="string")try{x=JSON.parse(x);}catch(e){}if(!st)setV(x||{});}).catch(()=>{});ld();const i=setInterval(()=>{if(!document.hidden)ld();},180000);return()=>{st=true;clearInterval(i);};},[key]);
 const set=x=>{setV(x);cloudDb("settings?on_conflict=key",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{key,value:x}]}).catch(()=>{});};return [v,set];};
export let TEAM_LINK=null;export const loadTeamLink=()=>TEAM_LINK?Promise.resolve(TEAM_LINK):cloudDb("media_store?select=key,value&key=like.teamlink:*").then(r=>{const o={};(r||[]).forEach(x=>{let v=x.value;try{v=JSON.parse(v);}catch(e){}o[x.key.slice(9)]=v;});TEAM_LINK=o;return o;}).catch(()=>{TEAM_LINK={};return TEAM_LINK;});
export const tlKey=(g,t)=>GNORM(g)+":"+teamKey(t);export const tlName=(g,t)=>(TEAM_LINK&&TEAM_LINK[tlKey(g,t)])||t;
export const removeTeamLink=async(g,t)=>{const k=tlKey(g,t);if(!TEAM_LINK||!TEAM_LINK[k])return false;const o={...TEAM_LINK};delete o[k];TEAM_LINK=o;try{await cloudDb("media_store?key=eq."+encodeURIComponent("teamlink:"+k),{method:"DELETE"});}catch(e){}return true;};
export const saveTeamLink=async(g,t,club)=>{TEAM_LINK={...(TEAM_LINK||{}),[tlKey(g,t)]:club};try{await cloudDb("media_store?on_conflict=key",{method:"POST",body:[{key:"teamlink:"+tlKey(g,t),value:JSON.stringify(club)}],prefer:"resolution=merge-duplicates"});}catch(e){}};
export let BET_ALIAS={};export const aliasOf=n=>{const k=cutNorm(n);return BET_ALIAS[k]||k;};

// Alias de tournois : « BLAST Rivals Fall 2026 » (nom Betby/PP) → ton tournoi
export let TOUR_ALIAS=(()=>{try{return JSON.parse(localStorage.getItem("v7_tour_alias")||"{}");}catch(e){return {};}})();

// ── VÉRIF D'UN BET : je choisis le cut de mon book + le jeu → quels cuts PrizePicks m'ont le plus rapporté ──
// ── LABO EDGE : à partir de quel Edge PrizePicks je gagne ? (simple) ─────────
export function openPlayerSheet(name){try{window.dispatchEvent(new CustomEvent("emeieks-open-player",{detail:name}));}catch(e){}}


// ── Couleur dominante d'un logo (pour teinter la bannière) ──
export function useLogoColor(src,fallback){
 const [c,setC]=useState(fallback);
 useEffect(()=>{
  let dead=false;
  if(!src){setC(fallback);return;}
  const img=new Image();img.crossOrigin="anonymous";
  img.onload=()=>{
   try{
    const N=32,cv=document.createElement("canvas");cv.width=cv.height=N;
    const x=cv.getContext("2d");x.drawImage(img,0,0,N,N);
    const d=x.getImageData(0,0,N,N).data;const buckets={};
    for(let i=0;i<d.length;i+=4){
     const r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];if(a<200)continue;
     const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx<50||mn>225)continue;
     const sat=(mx-mn)/mx;if(sat<.3)continue;
     const k=(r>>5)+","+(g>>5)+","+(b>>5);
     const e=buckets[k]||(buckets[k]={n:0,r:0,g:0,b:0,s:0});e.n++;e.r+=r;e.g+=g;e.b+=b;e.s+=sat;
    }
    const best=Object.values(buckets).sort((p,q)=>(q.n*q.s/q.n*Math.sqrt(q.n))-(p.n*p.s/p.n*Math.sqrt(p.n)))[0];
    if(!dead)setC(best?"#"+[best.r,best.g,best.b].map(v=>Math.round(v/best.n).toString(16).padStart(2,"0")).join(""):fallback);
   }catch(e){if(!dead)setC(fallback);}
  };
  img.onerror=()=>{if(!dead)setC(fallback);};
  img.src=src;
  return()=>{dead=true;};
 },[src,fallback]);
 return c;
}
export function openPlayerEditor(name){try{window.dispatchEvent(new CustomEvent("emeieks-edit-player",{detail:name}));}catch(e){}}
export function definir_BET_ALIAS(v){BET_ALIAS=v;return v;}
export function definir_TOUR_ALIAS(v){TOUR_ALIAS=v;return v;}
