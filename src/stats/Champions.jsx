// Stats par champion et par héros
import React, { useEffect, useMemo, useState } from "react";
import { GNORM, cutNorm, fmtM, isAdjBet, normalizeRole, teamKey } from "../logique/calculs.js";
import { JSec, aliasOf, bpl, teamAbbr } from "../composants/logos.jsx";
import { DD_VER, champImg, ddVer } from "../joueurs/roles.jsx";
import { exData } from "./Explorateur.jsx";

// ── Champions LoL : classes, kills, part d'équipe, et MES paris par champion ──
export let DD_TAGS=null;export const ddTags=()=>DD_TAGS?Promise.resolve(DD_TAGS):ddVer().then(v=>v?fetch("https://ddragon.leagueoflegends.com/cdn/"+v+"/data/fr_FR/champion.json").then(r=>r.json()).then(j=>{const o={};Object.values(j.data||{}).forEach(c=>{o[c.name]=c.tags||[];o[c.id]=c.tags||[];});DD_TAGS=o;return o;}):{}).catch(()=>({}));
export const CH_SUB={Hypercarry:["Jinx","Kog'Maw","Vayne","Twitch","Aphelios","Zeri","Kai'Sa","Smolder","Tristana","Kayle","Kassadin","Jax","Gangplank"],
 Enchanteur:["Lulu","Janna","Nami","Soraka","Yuumi","Karma","Milio","Sona","Seraphine","Renata Glasc","Ivern"],
 Engage:["Leona","Nautilus","Alistar","Rell","Rakan","Thresh","Blitzcrank","Braum","Taric","Poppy","Maokai"],
 Assassin:["Zed","Talon","Akali","Katarina","Qiyana","LeBlanc","Fizz","Ekko","Kha'Zix","Rengar","Evelynn","Naafiri","Pyke","Shaco","Kayn","Nocturne","Diana","Sylas"]};
export const CH_FR={Assassin:"Assassin",Fighter:"Combattant",Mage:"Mage",Marksman:"Tireur",Support:"Support",Tank:"Tank"};
export const champClass=(c,tags)=>{for(const k of ["Hypercarry","Enchanteur","Engage","Assassin"])if(CH_SUB[k].includes(c))return k;const t=(tags&&tags[c])||[];return t[0]?(CH_FR[t[0]]||t[0]):"";};
export function useChampData(bets,allPlayers){
 const [rows,setRows]=useState(null);const [win,setWin]=useState({});const [ver,setVer]=useState(DD_VER);const [tags,setTags]=useState(DD_TAGS||{});
 useEffect(()=>{exData().then(d=>{const W={};(d.mp||[]).forEach(m=>{if(m.winner)W[m.match_key+"|"+m.map_no]=m.winner;});setWin(W);setRows((d.pr||[]).filter(x=>GNORM(x.game)==="LoL"&&x.champion&&x.kills!=null));}).catch(()=>setRows([]));ddVer().then(v=>v&&setVer(v));ddTags().then(t=>t&&setTags(t));},[]);
 const data=useMemo(()=>{if(!rows)return null;
  const tk={};rows.forEach(x=>{const k=x.match_key+"|"+x.map_no+"|"+x.team;tk[k]=(tk[k]||0)+(Number(x.kills)||0);});
  const prI={};rows.forEach(r=>{prI[r.pkey+"|"+r.map_no+"|"+r.day]=r;});
  const nx=d=>{const t=new Date(d+"T12:00:00");t.setDate(t.getDate()+1);return t.toISOString().slice(0,10);};
  const prOf=b=>{const n=parseInt(String(b.mapTag||"").replace(/\D/g,""))||1;const k=typeof aliasOf==="function"?aliasOf(b.player):cutNorm(b.player);const d=String(b.datetime||"").slice(0,10);return prI[k+"|"+n+"|"+d]||prI[k+"|"+n+"|"+nx(d)]||null;};
  const roleOf=x=>{const p=bpl(allPlayers,x.player,x.game)||allPlayers[x.pkey];return String(normalizeRole((p&&p.role)||"","LoL")||"").toUpperCase();};
  const o={};const get=c=>o[c]=o[c]||{c,cls:champClass(c,tags),n:0,k:0,sh:0,shn:0,max:0,ks:[],pl:{},pls:{},roles:{},bets:[],ak:0,ad:0,aa:0,an:0,w:0,wn:0,kp:0,kpn:0,cs:0,csn:0,gold:0,gn:0,dmg:0,dn:0,games:[],teams:{}};
  rows.forEach(x=>{const a=get(x.champion);const k=Number(x.kills)||0;a.n++;a.k+=k;a.max=Math.max(a.max,k);a.ks.push(k);const t=tk[x.match_key+"|"+x.map_no+"|"+x.team];if(t>0){a.sh+=k/t;a.shn++;}
   const ad=x.adv&&x.adv.d!=null?x.adv:null;if(ad){a.ak+=k;a.ad+=Number(ad.d)||0;a.aa+=Number(ad.a)||0;a.an++;}
   const wn=win[x.match_key+"|"+x.map_no];const won=wn?teamKey(wn)===teamKey(x.team):null;if(won!=null){a.wn++;if(won)a.w++;}
   const P=a.pls[x.player]=a.pls[x.player]||{p:x.player,n:0,k:0,ak:0,ad:0,aa:0,an:0,max:0,w:0,wn:0};P.n++;P.k+=k;P.max=Math.max(P.max,k);if(ad){P.ak+=k;P.ad+=Number(ad.d)||0;P.aa+=Number(ad.a)||0;P.an++;}if(won!=null){P.wn++;if(won)P.w++;}
   a.pl[x.player]=(a.pl[x.player]||0)+1;const r=roleOf(x);if(r)a.roles[r]=(a.roles[r]||0)+1;
   const av=x.adv||{};if(av.kp!=null){a.kp+=+av.kp;a.kpn++;}if(av.cs!=null){a.cs+=+av.cs;a.csn++;}if(av.gold!=null){a.gold+=+av.gold;a.gn++;}if(av.dmg!=null){a.dmg+=+av.dmg;a.dn++;}
   if(x.team)a.teams[x.team]=(a.teams[x.team]||0)+1;a.games.push({k,d:ad?ad.d:null,as:ad?ad.a:null,day:x.day,p:x.player,t:x.team,won,mk:x.match_key,no:x.map_no,role:r});});
  const TOT=new Set(rows.map(x=>x.match_key+"|"+x.map_no)).size||1;
  (bets||[]).filter(b=>GNORM(b.game)==="LoL"&&(b.status==="won"||b.status==="lost")&&!isAdjBet(b)).forEach(b=>{const r=prOf(b);if(!r)return;const a=get(r.champion);
   const pi=bpl(allPlayers,b.player,b.game);a.bets.push({...b,_lg:b.tournament||b.league||(pi&&pi.league)||"",_k:Number(r.kills)||0});});
  return Object.values(o).map(a=>{const role=Object.entries(a.roles).sort((x,y)=>y[1]-x[1])[0];const ss=[...a.ks].sort((p,q)=>p-q);const med=ss.length?(ss.length%2?ss[(ss.length-1)/2]:(ss[ss.length/2-1]+ss[ss.length/2])/2):0;const gs=[...a.games].sort((p,q)=>String(q.day).localeCompare(String(p.day))||q.no-p.no);const l5=gs.slice(0,5);
   return {...a,games:gs,med,pick:a.n/TOT*100,dAvg:a.an?a.ad/a.an:null,aAvg:a.an?a.aa/a.an:null,kpAvg:a.kpn?a.kp/a.kpn:null,csAvg:a.csn?a.cs/a.csn:null,goldAvg:a.gn?a.gold/a.gn:null,dmgAvg:a.dn?a.dmg/a.dn:null,l5:l5.length?l5.reduce((t,g)=>t+g.k,0)/l5.length:null,over:[2,3,4,5,6,7].map(L=>({L:L+.5,p:a.ks.filter(k=>k>L).length/Math.max(1,a.ks.length)*100})),role:role?role[0]:"",avg:a.n?a.k/a.n:0,share:a.shn?a.sh/a.shn*100:null,kda:a.an?(a.ak+a.aa)/Math.max(1,a.ad):null,wr:a.wn?a.w/a.wn*100:null,
   players:Object.values(a.pls).map(P=>({...P,avg:P.k/P.n,kda:P.an?(P.ak+P.aa)/Math.max(1,P.ad):null,wr:P.wn?P.w/P.wn*100:null}))};});
 },[rows,bets,allPlayers,tags,win]);
 return {data,ver,loading:rows===null,rows:rows||[],win};
}
export const chAgg=L=>{const w=L.filter(b=>b.status==="won").length,l=L.length-w,st=L.reduce((t,b)=>t+(Number(b.stake)||0),0),p=L.reduce((t,b)=>t+(Number(b.profit)||0),0);return {n:L.length,w,l,p,wr:L.length?w/L.length*100:0,roi:st?p/st*100:0};};
export function ChampIcon({c,ver,size=28}){const im=champImg(c,ver);return im?<img src={im} alt="" style={{width:size,height:size,borderRadius:7,flexShrink:0}}/>:<span style={{width:size,height:size,borderRadius:7,background:"#1f2937",flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:size*.38,fontWeight:800,color:"#9ca3af"}}>{String(c||"?").slice(0,2)}</span>;}
// Top 5 dans Stats › Jeux › LoL
// Champions d'un joueur (fiche joueur + page Champions) — switch Kills / KDA
export const kdaF=v=>v==null?"–":(Math.round(v*100)/100).toFixed(2).replace(".",",");
export const f1c=v=>v==null?"–":(Math.round(v*10)/10).toLocaleString("fr-CA");
export function champsOfPlayer(rows,win,key){const o={};rows.filter(x=>cutNorm(x.player)===key||x.pkey===key).forEach(x=>{const c=x.champion;const a=o[c]=o[c]||{c,n:0,k:0,ak:0,ad:0,aa:0,an:0,max:0,w:0,wn:0,ks:[]};const k=Number(x.kills)||0;a.n++;a.k+=k;a.max=Math.max(a.max,k);a.ks.push({k,d:x.day,adv:x.adv});
 if(x.adv&&x.adv.d!=null){a.ak+=k;a.ad+=Number(x.adv.d)||0;a.aa+=Number(x.adv.a)||0;a.an++;}const wn=win[x.match_key+"|"+x.map_no];if(wn){a.wn++;if(teamKey(wn)===teamKey(x.team))a.w++;}});
 return Object.values(o).map(a=>({...a,avg:a.k/a.n,kda:a.an?(a.ak+a.aa)/Math.max(1,a.ad):null,wr:a.wn?a.w/a.wn*100:null}));}
export function PlayerChamps({name,compact,bets=[],allPlayers={}}){const {rows,win,ver,loading}=useChampData(bets,allPlayers);const [m,setM]=useState("k");const [all,setAll]=useState(false);
 const key=cutNorm(name||"");const L=useMemo(()=>champsOfPlayer(rows,win,key),[rows,win,key]);
 if(loading)return compact?null:<div style={{padding:12,color:"#6b7280",fontSize:12.5}}>Chargement…</div>;
 if(!L.length)return compact?null:<div style={{padding:12,color:"#6b7280",fontSize:12.5}}>Aucun champion enregistré pour ce joueur.</div>;
 const S=[...L].sort((x,y)=>m==="k"?y.avg-x.avg||y.n-x.n:m==="kda"?(y.kda??-1)-(x.kda??-1)||y.n-x.n:y.n-x.n);
 const T=L.reduce((t,a)=>({n:t.n+a.n,k:t.k+a.k,ak:t.ak+a.ak,ad:t.ad+a.ad,aa:t.aa+a.aa,an:t.an+a.an,w:t.w+a.w,wn:t.wn+a.wn}),{n:0,k:0,ak:0,ad:0,aa:0,an:0,w:0,wn:0});
 const top=S[0];const shown=all?S:S.slice(0,6);
 const Seg=()=><div style={{display:"flex",background:"#070b16",border:"1px solid rgba(255,255,255,.08)",borderRadius:9,padding:2}}>{[["k","Kills"],["kda","KDA"],["n","Joués"]].map(([v,l])=><button key={v} onClick={()=>setM(v)} aria-pressed={m===v} style={{padding:"5px 10px",borderRadius:7,border:"none",background:m===v?"rgba(10,200,185,.22)":"transparent",color:m===v?"#fff":"#6b7280",fontSize:12,fontWeight:800,cursor:"pointer"}}>{l}</button>)}</div>;
 const box={background:"#0b1120",border:"1px solid rgba(255,255,255,.07)",borderRadius:11,padding:"8px 6px",textAlign:"center"};
 return <div style={{background:"#0f1524",border:"1px solid rgba(255,255,255,.06)",borderRadius:16,overflow:"hidden",marginBottom:compact?12:0}}>
  <div style={{display:"flex",alignItems:"center",gap:8,padding:"12px 14px 8px"}}><b style={{flex:1,fontSize:14,color:"#e5e7eb"}}>Champions <span style={{color:"#6b7280",fontWeight:600,fontSize:12}}>· {L.length}</span></b><Seg/></div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,padding:"0 14px 10px"}}>
   {[["GAMES",T.n],["KILLS MOY.",f1c(T.k/T.n)],["KDA",kdaF(T.an?(T.ak+T.aa)/Math.max(1,T.ad):null)],["VICTOIRES",T.wn?Math.round(T.w/T.wn*100)+"%":"–"]].map(([l,v])=><div key={l} style={box}><div style={{fontSize:9.5,fontWeight:800,color:"#8b93a7"}}>{l}</div><b style={{fontSize:14.5,color:"#fff"}}>{v}</b></div>)}
  </div>
  {top&&<div style={{display:"flex",alignItems:"center",gap:10,margin:"0 14px 10px",padding:"10px 12px",borderRadius:12,background:"linear-gradient(90deg,rgba(10,200,185,.14),rgba(10,200,185,0))",border:"1px solid rgba(10,200,185,.3)"}}>
   <ChampIcon c={top.c} ver={ver} size={40}/><div style={{flex:1,minWidth:0}}><div style={{fontSize:10.5,fontWeight:800,color:"#5eead4"}}>{m==="kda"?"MEILLEUR KDA":m==="n"?"LE PLUS JOUÉ":"MEILLEUR EN KILLS"}</div><b style={{fontSize:16,color:"#fff"}}>{top.c}</b></div>
   <b style={{fontSize:20,color:"#fff"}}>{m==="kda"?kdaF(top.kda):m==="n"?top.n:f1c(top.avg)}</b></div>}
  <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 38px 44px 46px 40px 44px",gap:4,padding:"6px 14px",fontSize:10,fontWeight:800,color:"#6b7280"}}><span>CHAMPION</span><span style={{textAlign:"center"}}>G</span><span style={{textAlign:"center"}}>K MOY</span><span style={{textAlign:"center"}}>KDA</span><span style={{textAlign:"center"}}>MAX</span><span style={{textAlign:"right"}}>WIN</span></div>
  {shown.map(a=><div key={a.c} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 38px 44px 46px 40px 44px",gap:4,alignItems:"center",padding:"7px 14px",borderTop:"1px solid rgba(255,255,255,.05)",fontSize:13,opacity:a.n<2?.6:1}}>
   <span style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}><ChampIcon c={a.c} ver={ver} size={26}/><b style={{color:"#f3f4f6",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.c}</b></span>
   <span style={{textAlign:"center",color:"#9ca3af"}}>{a.n}</span><b style={{textAlign:"center",color:m==="k"?"#5eead4":"#e5e7eb"}}>{f1c(a.avg)}</b><b style={{textAlign:"center",color:m==="kda"?"#5eead4":"#e5e7eb"}}>{kdaF(a.kda)}</b>
   <span style={{textAlign:"center",color:"#9ca3af"}}>{a.max}</span><span style={{textAlign:"right",fontWeight:700,color:a.wr==null?"#6b7280":a.wr>=55?"#22C55E":a.wr<45?"#EF4444":"#e5e7eb"}}>{a.wr==null?"–":Math.round(a.wr)+"%"}</span></div>)}
  {S.length>6&&<button onClick={()=>setAll(v=>!v)} style={{width:"100%",padding:"10px",border:"none",borderTop:"1px solid rgba(255,255,255,.05)",background:"transparent",color:"#5eead4",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>{all?"Réduire":"Voir les "+S.length+" champions"}</button>}
 </div>;}
// Champions LoL — version simple dans la section LoL
export function ChampSimple({bets=[],allPlayers={}}){const {data,ver,loading}=useChampData(bets,allPlayers);const [m,setM]=useState("k");const [n,setN]=useState(10);
 if(loading||!data||!data.length)return null;
 const min=m==="n"?1:2;const L=[...data].filter(a=>a.n>=min&&(m!=="kda"||a.kda!=null)).sort((x,y)=>m==="k"?y.avg-x.avg:m==="kda"?y.kda-x.kda:y.n-x.n);
 const val=a=>m==="k"?f1c(a.avg):m==="kda"?kdaF(a.kda):a.n;const mx=Math.max(...L.map(a=>m==="k"?a.avg:m==="kda"?a.kda:a.n),1);
 return <><JSec t="Champions" right={<div style={{display:"flex",background:"#070b16",border:"1px solid rgba(255,255,255,.08)",borderRadius:9,padding:2}}>{[["k","Kills moy."],["kda","KDA"],["n","Joués"]].map(([v,l])=><button key={v} onClick={()=>setM(v)} aria-pressed={m===v} style={{padding:"5px 10px",borderRadius:7,border:"none",background:m===v?"rgba(167,139,250,.25)":"transparent",color:m===v?"#fff":"#6b7280",fontSize:12,fontWeight:800,cursor:"pointer"}}>{l}</button>)}</div>}/>
  {L.slice(0,n).map((a,i)=><div key={a.c} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 14px",borderTop:"1px solid rgba(255,255,255,.05)"}}>
   <span style={{width:16,fontSize:12,fontWeight:800,color:"#6b7280",textAlign:"center"}}>{i+1}</span><ChampIcon c={a.c} ver={ver} size={30}/>
   <span style={{flex:1,minWidth:0}}><b style={{display:"block",fontSize:14,color:"#eef1f7"}}>{a.c}</b><span style={{display:"block",height:4,borderRadius:2,background:"rgba(255,255,255,.06)",marginTop:5,overflow:"hidden"}}><span style={{display:"block",height:"100%",width:((m==="k"?a.avg:m==="kda"?a.kda:a.n)/mx*100)+"%",background:"#a78bfa",borderRadius:2}}/></span></span>
   <span style={{fontSize:11.5,color:"#6b7280",minWidth:30,textAlign:"right"}}>{a.n}g</span><b style={{fontSize:15,color:"#fff",minWidth:40,textAlign:"right"}}>{val(a)}</b></div>)}
  {L.length>n&&<button onClick={()=>setN(n+10)} style={{width:"100%",height:40,border:"none",borderTop:"1px solid rgba(255,255,255,.05)",background:"transparent",color:"#a78bfa",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>Voir plus</button>}</>;}

// Page complète
export function ChampStats({allPlayers={},bets=[]}){
 const {data,ver,loading,rows,win}=useChampData(bets,allPlayers);
 const [view,setView]=useState("ch");const [pq,setPq]=useState("");const [pSel,setPSel]=useState(null);const [rec,setRec]=useState("k");
 const [cls,setCls]=useState("all");const [role,setRole]=useState("all");const [lg,setLg]=useState("all");const [sort,setSort]=useState("avg");const [q,setQ]=useState("");const [open,setOpen]=useState(null);const [minN,setMinN]=useState(1);const [pm,setPm]=useState("k");
 const classes=[...new Set((data||[]).map(a=>a.cls))].filter(Boolean).sort();
 const leagues=[...new Set((data||[]).flatMap(a=>a.bets.map(b=>b._lg)).filter(Boolean))].sort();
 const list=(data||[]).map(a=>{const B=lg==="all"?a.bets:a.bets.filter(b=>b._lg===lg);return {...a,m:chAgg(B),B};})
  .filter(a=>(cls==="all"||a.cls===cls)&&(role==="all"||a.role===role)&&(!q||a.c.toLowerCase().includes(q.toLowerCase()))&&(["p","bwr"].includes(sort)?a.m.n>=minN:a.n>=minN)&&(lg==="all"||a.m.n>0))
  .sort((x,y)=>sort==="p"?y.m.p-x.m.p:sort==="bwr"?y.m.wr-x.m.wr||y.m.n-x.m.n:sort==="share"?(y.share||0)-(x.share||0):["pick","kp","dmg","gold","l5"].includes(sort)?(({pick:y.pick,kp:y.kpAvg,dmg:y.dmgAvg,gold:y.goldAvg,l5:y.l5})[sort]??-1)-(({pick:x.pick,kp:x.kpAvg,dmg:x.dmgAvg,gold:x.goldAvg,l5:x.l5})[sort]??-1):sort==="n"?y.n-x.n:sort==="kda"?(y.kda??-1)-(x.kda??-1):sort==="max"?y.max-x.max:sort==="wr"?(y.wr??-1)-(x.wr??-1):y.avg-x.avg);
 const sel=(v,set,opts,label)=><select value={v} onChange={e=>set(e.target.value)} aria-label={label} style={{flex:1,minWidth:0,height:38,borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"#0b1120",color:"#e5e7eb",fontSize:13,fontWeight:600,padding:"0 8px",colorScheme:"dark"}}>{opts.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>;
 const pc=v=>v>=0?"#22C55E":"#EF4444";
 const G="minmax(0,1fr) 30px 40px 42px 40px 60px";
 const seg=(v,set,opts)=><div style={{display:"flex",background:"#070b16",border:"1px solid rgba(255,255,255,.08)",borderRadius:11,padding:3,marginBottom:12}}>{opts.map(([k,l])=><button key={k} onClick={()=>set(k)} aria-pressed={v===k} style={{flex:1,height:34,borderRadius:8,border:"none",background:v===k?"#0AC8B9":"transparent",color:v===k?"#06201e":"#9ca3af",fontWeight:800,fontSize:13,cursor:"pointer"}}>{l}</button>)}</div>;
 const box={background:"#0b1120",borderRadius:10,padding:"7px 4px",textAlign:"center"};
 // Hero : leaders
 const ok=(data||[]).filter(a=>a.n>=3);const lead=[["Plus de kills",[...ok].sort((x,y)=>y.avg-x.avg)[0],a=>f1c(a.avg)+" k"],["Meilleur KDA",[...ok].filter(a=>a.kda!=null).sort((x,y)=>y.kda-x.kda)[0],a=>kdaF(a.kda)],["Le plus joué",[...(data||[])].sort((x,y)=>y.n-x.n)[0],a=>a.n+" g"],["Meilleur % victoire",[...ok].filter(a=>a.wr!=null).sort((x,y)=>y.wr-x.wr||y.n-x.n)[0],a=>Math.round(a.wr)+"%"],["Plus gros KP",[...ok].filter(a=>a.kpAvg!=null).sort((x,y)=>y.kpAvg-x.kpAvg)[0],a=>Math.round(a.kpAvg)+"%"],["Mon plus rentable",[...(data||[])].filter(a=>a.bets.length>=2).sort((x,y)=>chAgg(y.bets).p-chAgg(x.bets).p)[0],a=>fmtM(chAgg(a.bets).p)]].filter(x=>x[1]);
 // Joueurs
 const players=useMemo(()=>{const o={};rows.forEach(x=>{const k=cutNorm(x.player);const P=o[k]=o[k]||{k,name:x.player,team:x.team,n:0,k2:0,ch:{}};P.n++;P.k2+=Number(x.kills)||0;P.ch[x.champion]=(P.ch[x.champion]||0)+1;});return Object.values(o).sort((a,b)=>b.n-a.n);},[rows]);
 const recs=useMemo(()=>rows.map(x=>{const k=Number(x.kills)||0;const ad=x.adv&&x.adv.d!=null?x.adv:null;return {...x,k,kda:ad?(k+(Number(ad.a)||0))/Math.max(1,Number(ad.d)||0):null,dd:ad?ad.d:null,aa:ad?ad.a:null};}),[rows]);
 if(loading)return <div style={{color:"#9ca3af",fontSize:13,padding:12}}>Chargement…</div>;
 return(<div>
  {seg(view,v=>{setView(v);setPSel(null);},[["ch","Champions"],["pl","Joueurs"],["rec","Records"]])}
  {view==="ch"&&<>
  {lead.length>0&&<div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8,marginBottom:12}}>{lead.map(([l,a,f])=><button key={l} onClick={()=>{setQ("");setOpen(a.c);}} style={{display:"flex",alignItems:"center",gap:10,padding:"10px",borderRadius:14,border:"1px solid rgba(10,200,185,.25)",background:"radial-gradient(120% 140% at 100% 0%,rgba(10,200,185,.16),rgba(17,24,39,0) 60%),#111827",cursor:"pointer",textAlign:"left",color:"#e5e7eb",fontFamily:"Inter,sans-serif"}}><ChampIcon c={a.c} ver={ver} size={38}/><span style={{minWidth:0}}><span style={{display:"block",fontSize:10,fontWeight:800,color:"#5eead4",letterSpacing:".4px"}}>{l.toUpperCase()}</span><b style={{display:"block",fontSize:14,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.c}</b><span style={{fontSize:12,color:"#cbd5e1",fontWeight:700}}>{f(a)}</span></span></button>)}</div>}
  <div style={{display:"flex",gap:6,marginBottom:6}}>
   {sel(cls,setCls,[["all","Toutes classes"],...classes.map(c=>[c,c])],"Classe")}
   {sel(role,setRole,[["all","Tous postes"],["TOP","Top"],["JGL","Jungle"],["MID","Mid"],["ADC","ADC"],["SUP","Support"]],"Poste")}
  </div>
  <div style={{display:"flex",gap:6,marginBottom:6}}>
   {sel(lg,setLg,[["all","Toutes ligues"],...leagues.map(l=>[l,l])],"Ligue")}
   {sel(sort,setSort,[["avg","Tri : kills moyens"],["kda","Tri : KDA"],["max","Tri : kills max"],["wr","Tri : % victoire"],["share","Tri : % kills équipe"],["pick","Tri : % pick"],["kp","Tri : KP %"],["dmg","Tri : dégâts"],["gold","Tri : or"],["l5","Tri : forme (5 dern.)"],["n","Tri : parties"],["p","Tri : mon profit"],["bwr","Tri : ma réussite"]],"Tri")}
  </div>
  <div style={{display:"flex",gap:6,marginBottom:12}}>
   <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Champion (Rumble, K'Santé…)" aria-label="Rechercher un champion" style={{flex:1,minWidth:0,height:38,borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"#0b1120",color:"#fff",fontSize:14,padding:"0 12px"}}/>
   {sel(String(minN),v=>setMinN(+v),[["1","≥1 game"],["2","≥2"],["3","≥3"],["5","≥5"],["10","≥10"]],"Minimum")}
  </div>
  {!list.length?<div style={{color:"#9ca3af",fontSize:13,padding:12,textAlign:"center"}}>Aucun champion. Saisis les champions dans Suivi › Résultats.</div>:
  <div style={{border:"1px solid rgba(255,255,255,.08)",borderRadius:14,overflow:"hidden",background:"#111827"}}>
   <div style={{display:"grid",gridTemplateColumns:G,gap:6,padding:"8px 12px",fontSize:10.5,fontWeight:800,color:"#8b93a7",background:"#0f1524"}}><span>CHAMPION · {list.length}</span><span style={{textAlign:"right"}}>G</span><span style={{textAlign:"right"}}>KILLS</span><span style={{textAlign:"right"}}>KDA</span><span style={{textAlign:"right"}}>WIN</span><span style={{textAlign:"right"}}>MES PARIS</span></div>
   {list.map(a=>{const op=open===a.c;return(<div key={a.c} style={{borderTop:"1px solid rgba(255,255,255,.06)"}}>
    <button onClick={()=>setOpen(op?null:a.c)} style={{width:"100%",display:"grid",gridTemplateColumns:G,gap:6,alignItems:"center",padding:"9px 12px",background:op?"rgba(10,200,185,.08)":"transparent",border:"none",color:"#e5e7eb",cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:13.5,textAlign:"left"}}>
     <span style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}><ChampIcon c={a.c} ver={ver}/><span style={{minWidth:0}}><b style={{display:"block",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.c}</b><span style={{fontSize:11,color:"#9ca3af"}}>{a.cls}{a.role?" · "+a.role:""}</span></span></span>
     <span style={{textAlign:"right",color:"#9ca3af"}}>{a.n}</span>
     <b style={{textAlign:"right",color:sort==="avg"?"#5eead4":"#e5e7eb"}}>{f1c(a.avg)}</b>
     <b style={{textAlign:"right",color:sort==="kda"?"#5eead4":"#e5e7eb"}}>{kdaF(a.kda)}</b>
     <b style={{textAlign:"right",color:a.wr==null?"#6b7280":a.wr>=55?"#22C55E":a.wr<45?"#EF4444":"#e5e7eb",fontSize:12.5}}>{a.wr==null?"–":Math.round(a.wr)+"%"}</b>
     <b style={{textAlign:"right",color:a.m.n?pc(a.m.p):"#6b7280",fontSize:12.5}}>{a.m.n?fmtM(a.m.p):"–"}</b></button>
    {op&&<div style={{padding:"4px 12px 14px",fontSize:12.5,color:"#cbd5e1",background:"rgba(10,200,185,.04)"}}>
     <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,margin:"4px 0 6px"}}>
      {[["GAMES",a.n],["KILLS MOY.",f1c(a.avg)],["KDA",kdaF(a.kda)],["MAX",a.max]].map(([l,v])=><div key={l} style={box}><div style={{fontSize:9.5,fontWeight:800,color:"#8b93a7"}}>{l}</div><b style={{fontSize:14}}>{v}</b></div>)}
     </div>
     <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,marginBottom:10}}>
      {[["% VICTOIRE",a.wr==null?"–":Math.round(a.wr)+"%"],["% ÉQUIPE",a.share==null?"–":Math.round(a.share)+"%"],["D / A MOY.",a.an?f1c(a.ad/a.an)+" / "+f1c(a.aa/a.an):"–"],["MON ROI",a.m.n?(a.m.roi>=0?"+":"")+a.m.roi.toFixed(1)+"%":"–"]].map(([l,v])=><div key={l} style={box}><div style={{fontSize:9.5,fontWeight:800,color:"#8b93a7"}}>{l}</div><b style={{fontSize:13.5}}>{v}</b></div>)}
     </div>
     {(()=>{const U=a.B.filter(b=>b.overUnder==="Under"),O=a.B.filter(b=>b.overUnder==="Over");const u=chAgg(U),o=chAgg(O);return a.B.length?<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:10}}>{[["↓ Under",u,"#60A5FA"],["↑ Over",o,"#22C55E"]].map(([l,z,c])=><div key={l} style={{...box,textAlign:"left",padding:"8px 10px",border:"1px solid "+c+"33"}}><div style={{fontSize:11,fontWeight:800,color:c}}>{l}</div><b>{z.n?z.w+"-"+z.l:"–"}</b> <b style={{color:z.n?pc(z.p):"#6b7280"}}>{z.n?fmtM(z.p):""}</b></div>)}</div>:null;})()}
     <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,marginBottom:10}}>
      {[["% PICK",f1c(a.pick)+"%"],["MÉDIANE K",f1c(a.med)],["FORME 5 G.",a.l5==null?"–":f1c(a.l5),a.l5==null?null:a.l5>=a.avg?"#22C55E":"#EF4444"],["KP %",a.kpAvg==null?"–":Math.round(a.kpAvg)+"%"],["CS",a.csAvg==null?"–":Math.round(a.csAvg)],["OR",a.goldAvg==null?"–":f1c(a.goldAvg/1000)+"k"],["DÉGÂTS",a.dmgAvg==null?"–":f1c(a.dmgAvg/1000)+"k"],["V / D",a.wn?a.w+" / "+(a.wn-a.w):"–"]].map(([l,v,c])=><div key={l} style={box}><div style={{fontSize:9.5,fontWeight:800,color:"#8b93a7"}}>{l}</div><b style={{fontSize:13.5,color:c||"#fff"}}>{v}</b></div>)}
     </div>
     <div style={{fontSize:11,fontWeight:800,color:"#5eead4",letterSpacing:".5px",margin:"2px 0 6px"}}>OVER KILLS · % DES GAMES</div>
     <div style={{display:"grid",gridTemplateColumns:"repeat(6,minmax(0,1fr))",gap:4,marginBottom:10}}>{a.over.map(o=><div key={o.L} style={{...box,padding:"6px 2px"}}><div style={{fontSize:9.5,fontWeight:800,color:"#8b93a7"}}>O {String(o.L).replace(".",",")}</div><b style={{fontSize:13,color:o.p>=60?"#22C55E":o.p<=40?"#EF4444":"#e5e7eb"}}>{Math.round(o.p)}%</b></div>)}</div>
     {Object.keys(a.roles).length>1&&<div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>{Object.entries(a.roles).sort((x,y)=>y[1]-x[1]).map(([r,n])=>{const G2=a.games.filter(g=>g.role===r);return <span key={r} style={{...box,padding:"5px 9px",fontSize:12}}><b style={{color:"#fff"}}>{r}</b> <span style={{color:"#9ca3af"}}>{n}g · {f1c(G2.reduce((t,g)=>t+g.k,0)/Math.max(1,G2.length))}k</span></span>;})}</div>}
     <div style={{fontSize:11,fontWeight:800,color:"#5eead4",letterSpacing:".5px",margin:"2px 0 6px"}}>DERNIÈRES GAMES</div>
     <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:10}}>{a.games.slice(0,20).map((g,i)=><span key={i} title={(g.p||"")+" · "+String(g.day||"").split("-").reverse().join("/")+(g.won==null?"":g.won?" · victoire":" · défaite")} style={{minWidth:26,height:26,borderRadius:6,background:g.k>=a.avg?"rgba(34,197,94,.18)":"#1f2937",color:g.k>=a.avg?"#86efac":"#cbd5e1",display:"inline-flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:11.5,borderBottom:"2px solid "+(g.won==null?"transparent":g.won?"#22C55E":"#EF4444")}}>{g.k}</span>)}</div>
     <div style={{display:"flex",alignItems:"center",marginBottom:6}}><span style={{flex:1,fontSize:11,fontWeight:800,color:"#5eead4",letterSpacing:".5px"}}>JOUEURS SUR {a.c.toUpperCase()}</span>
      <div style={{display:"flex",background:"#070b16",borderRadius:8,padding:2}}>{[["k","Kills"],["kda","KDA"],["n","Games"]].map(([v,l])=><button key={v} onClick={()=>setPm(v)} style={{padding:"3px 8px",borderRadius:6,border:"none",background:pm===v?"rgba(10,200,185,.25)":"transparent",color:pm===v?"#fff":"#6b7280",fontSize:11,fontWeight:800,cursor:"pointer"}}>{l}</button>)}</div></div>
     {[...a.players].sort((x,y)=>pm==="k"?y.avg-x.avg:pm==="kda"?(y.kda??-1)-(x.kda??-1):y.n-x.n).slice(0,8).map(P=><div key={P.p} onClick={()=>{setView("pl");setPSel(P.p);}} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 34px 46px 46px 40px",gap:4,padding:"5px 0",borderTop:"1px solid rgba(255,255,255,.05)",cursor:"pointer"}}><b style={{color:"#f3f4f6",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{P.p}</b><span style={{textAlign:"right",color:"#9ca3af"}}>{P.n}g</span><b style={{textAlign:"right"}}>{f1c(P.avg)}k</b><b style={{textAlign:"right"}}>{kdaF(P.kda)}</b><span style={{textAlign:"right",color:P.wr==null?"#6b7280":P.wr>=50?"#22C55E":"#EF4444"}}>{P.wr==null?"–":Math.round(P.wr)+"%"}</span></div>)}
    </div>}
   </div>);})}
  </div>}</>}
  {view==="pl"&&(pSel?<>
   <button onClick={()=>setPSel(null)} style={{background:"none",border:"none",color:"#5eead4",fontWeight:800,fontSize:13,cursor:"pointer",padding:"0 0 10px"}}>← Tous les joueurs</button>
   <div style={{fontSize:20,fontWeight:900,color:"#fff",marginBottom:10}}>{pSel}</div>
   <PlayerChamps name={pSel} bets={bets} allPlayers={allPlayers}/></>:<>
   <input value={pq} onChange={e=>setPq(e.target.value)} placeholder="Joueur (Peyz, Faker…)" aria-label="Rechercher un joueur" style={{width:"100%",boxSizing:"border-box",height:40,borderRadius:10,border:"1px solid rgba(255,255,255,.1)",background:"#0b1120",color:"#fff",fontSize:14,padding:"0 12px",marginBottom:10}}/>
   <div style={{border:"1px solid rgba(255,255,255,.08)",borderRadius:14,overflow:"hidden",background:"#111827"}}>
    {players.filter(P=>!pq||P.name.toLowerCase().includes(pq.toLowerCase())).slice(0,60).map(P=>{const fav=Object.entries(P.ch).sort((x,y)=>y[1]-x[1]).slice(0,3);return <button key={P.k} onClick={()=>setPSel(P.name)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"9px 12px",border:"none",borderTop:"1px solid rgba(255,255,255,.05)",background:"transparent",color:"#e5e7eb",cursor:"pointer",textAlign:"left",fontFamily:"Inter,sans-serif"}}>
     <span style={{flex:1,minWidth:0}}><b style={{display:"block",fontSize:14}}>{P.name}</b><span style={{fontSize:11.5,color:"#9ca3af"}}>{P.team?teamAbbr(P.team)+" · ":""}{P.n} games · {f1c(P.k2/P.n)} kills moy.</span></span>
     <span style={{display:"flex",gap:3}}>{fav.map(([c])=><ChampIcon key={c} c={c} ver={ver} size={24}/>)}</span><span style={{color:"#4b5563"}}>›</span></button>;})}
   </div></>)}
  {view==="rec"&&<>
   {seg(rec,setRec,[["k","Kills en 1 game"],["kda","KDA en 1 game"]])}
   <div style={{border:"1px solid rgba(255,255,255,.08)",borderRadius:14,overflow:"hidden",background:"#111827"}}>
    {[...recs].filter(x=>rec==="k"||x.kda!=null).sort((x,y)=>rec==="k"?y.k-x.k:y.kda-x.kda).slice(0,25).map((x,i)=><div key={x.key||i} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",borderTop:i?"1px solid rgba(255,255,255,.05)":"none",fontSize:13}}>
     <span style={{width:20,textAlign:"center",fontWeight:800,color:i<3?"#fbbf24":"#6b7280"}}>{i+1}</span><ChampIcon c={x.champion} ver={ver} size={30}/>
     <span style={{flex:1,minWidth:0}}><b style={{display:"block",color:"#f3f4f6"}}>{x.player} <span style={{color:"#9ca3af",fontWeight:600}}>· {x.champion}</span></b><span style={{fontSize:11.5,color:"#6b7280"}}>{String(x.day||"").split("-").reverse().join("/")} · {teamAbbr(x.team)} · Game {x.map_no}</span></span>
     <b style={{fontSize:15,color:"#5eead4"}}>{rec==="k"?x.k+" k":kdaF(x.kda)}</b><span style={{fontSize:11.5,color:"#9ca3af",minWidth:54,textAlign:"right"}}>{x.k}/{x.dd??"–"}/{x.aa??"–"}</span></div>)}
   </div></>}
 </div>);
}
