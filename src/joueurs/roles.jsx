// Rôles, agents, héros et champions : images et noms
import React, { memo, useState } from "react";
import { LOL_ROLE_BOT, LOL_ROLE_JUN, LOL_ROLE_MID, LOL_ROLE_SUP, LOL_ROLE_TOP, VAL_AGENTS } from "../donnees/reglages.js";
import { GNORM, normalizeRole } from "../logique/calculs.js";
import { SUPA_URL } from "../donnees/supabase.js";

export function getLolRoleLogo(role){
 if(!role)return null;
 const r=role.toLowerCase().replace(/[^a-z]/g,"");
 if(r==="top"||r==="toplaner")return LOL_ROLE_TOP;
 if(r==="mid"||r==="midlaner"||r==="midlane")return LOL_ROLE_MID;
 if(r==="bot"||r==="botlaner"||r==="botlane"||r==="adc")return LOL_ROLE_BOT;
 if(r==="support"||r==="sup")return LOL_ROLE_SUP;
 if(r==="jungle"||r==="jungler"||r==="jun"||r==="jgl")return LOL_ROLE_JUN;
 return null;
}
export const RoleLogo=memo(function RoleLogo({role,size=16}){
 // icônes officielles (Supabase photos/roles) en priorité, comme partout ailleurs
 const rk=typeof ROLE_OF==="function"?ROLE_OF(role):null;if(rk)return <RoleIc r={rk} s={size}/>;
 const src=getLolRoleLogo(role);
 if(!src)return null;
 return <img src={src} alt={role} style={{width:size,height:size,borderRadius:3,objectFit:"contain",flexShrink:0}}/>;
});
// Icônes champions (Data Dragon de Riot) : nom affiché → identifiant d'image
export const CHAMP_ID={"Wukong":"MonkeyKing","Nunu & Willump":"Nunu","Renata Glasc":"Renata","LeBlanc":"Leblanc","Dr. Mundo":"DrMundo","Jarvan IV":"JarvanIV","Kog'Maw":"KogMaw","Rek'Sai":"RekSai","Bel'Veth":"Belveth","Cho'Gath":"Chogath","Kha'Zix":"Khazix","Vel'Koz":"Velkoz","Kai'Sa":"Kaisa","K'Sante":"KSante","Aurelion Sol":"AurelionSol","Lee Sin":"LeeSin","Master Yi":"MasterYi","Miss Fortune":"MissFortune","Tahm Kench":"TahmKench","Twisted Fate":"TwistedFate","Xin Zhao":"XinZhao"};
export let DD_VER=null;export const ddVer=()=>DD_VER?Promise.resolve(DD_VER):fetch("https://ddragon.leagueoflegends.com/api/versions.json").then(r=>r.json()).then(v=>(DD_VER=v[0])).catch(()=>null);
// Dota 2 : portrait du héros (CDN Valve) depuis son nom affiché (« Dragon Knight » → dragon_knight)
export const HERO_EX={"io":"wisp","nature's prophet":"furion","natures prophet":"furion","windranger":"windrunner","zeus":"zuus","queen of pain":"queenofpain","necrophos":"necrolyte","outworld destroyer":"obsidian_destroyer","timbersaw":"shredder","clockwerk":"rattletrap","lifestealer":"life_stealer","doom":"doom_bringer","shadow fiend":"nevermore","vengeful spirit":"vengefulspirit","wraith king":"skeleton_king","treant protector":"treant","underlord":"abyssal_underlord","centaur warrunner":"centaur","magnus":"magnataur","anti-mage":"antimage","anti mage":"antimage"};
export const heroImg=c=>{if(!c)return null;const k=String(c).toLowerCase().trim();const slug=HERO_EX[k]||k.replace(/'/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");return "https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/"+slug+".png";};

export const champImg=(c,v)=>c&&v?"https://ddragon.leagueoflegends.com/cdn/"+v+"/img/champion/"+(CHAMP_ID[c]||c.replace(/[^A-Za-z]/g,""))+".png":null;
export const LOL_ROLES=["TOP","JGL","MID","ADC","SUP"];
// police qui rétrécit avec la longueur du nom, pour qu'il reste lisible en entier (base = taille normale, max = nb de lettres qui tiennent à la taille normale)
export const fitFs=(t,base,max)=>{const n=String(t||"").length;return Math.max(base*0.62,Math.min(base,base*max/Math.max(n,1)))+"px";};
// Icônes de position LoL (dessin original) : cadre de carte + symbole, dégradé or
// Dota : positions 1 à 5 (Carry = safe lane / pos 1 …) + icônes dessinées maison
export const DOTA_POS=r=>{const x=String(normalizeRole(r||"","Dota2")||"").toLowerCase();return x==="carry"?"P1":x==="midlaner"?"P2":x==="offlaner"?"P3":x==="soft support"?"P4":x==="hard support"?"P5":null;};
export const DOTA_POS_L={P1:"Carry",P2:"Midlaner",P3:"Offlaner",P4:"Soft Support",P5:"Hard Support"};
export function DotaPosIc({r,s=18}){const c="#C9D1E0";const P={stroke:c,strokeWidth:2,fill:"none",strokeLinecap:"round",strokeLinejoin:"round"};
 const g={P1:<><path d="M5 19l10-10" {...P}/><path d="M13 5h6v6" {...P}/><path d="M4 16l4 4" {...P}/></>,
  P2:<><circle cx="12" cy="12" r="7" {...P}/><path d="M12 5v14M5 12h14" {...P} strokeWidth={1.4}/><circle cx="12" cy="12" r="2" fill={c}/></>,
  P3:<><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" {...P}/><path d="M12 8v8" {...P}/></>,
  P4:<><path d="M12 4l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 9.3l5-.7z" {...P}/></>,
  P5:<><rect x="4" y="4" width="16" height="16" rx="4" {...P}/><path d="M12 8v8M8 12h8" {...P}/></>}[r];
 return <svg width={s} height={s} viewBox="0 0 24 24" aria-label={DOTA_POS_L[r]||""} style={{flexShrink:0}}>{g}</svg>;}
export function PosIcon({role,game,size=16}){const r=String(role||"").trim();if(!r)return null;const g=game?GNORM(game):"";
 if(g==="Dota2"||(!g&&/^(carry|midlaner|offlaner|soft support|hard support|pos ?[1-5])$/i.test(r))){const k=DOTA_POS(r);return k?<DotaPosIc r={k} s={size}/>:null;}
 if(g==="LoL"||!g){const k=ROLE_OF(r);return k?<RoleIc r={k} s={size}/>:null;}return null;}
export const ROLE_OF=r=>{const x=String(r||"").toLowerCase();return /^top/.test(x)?"TOP":/^(jun|jgl|jng)/.test(x)?"JGL":/^mid/.test(x)?"MID":/^(adc|bot|ad )/.test(x)?"ADC":/^sup/.test(x)?"SUP":null;};
// Icônes officielles de Riot, chargées depuis Community Dragon (comme les images de champions) ; si elles ne chargent pas → dessin de secours
export const ROLE_CD={TOP:"top",JGL:"jungle",MID:"middle",ADC:"bottom",SUP:"utility"};
export const roleFixed=r=>SUPA_URL+"/storage/v1/object/public/photos/roles/"+ROLE_CD[r]+".png";   // tes fichiers Supabase
// gardées dans le navigateur (localStorage) après le 1er chargement → affichage immédiat ensuite
export let ROLE_DATA=(()=>{try{return JSON.parse(localStorage.getItem("role_ic_v1")||"{}");}catch(e){return {};}})();
export function RoleIc({r,s=18}){const [lv,setLv]=useState(0);
 const srcs=ROLE_CD[r]?[ROLE_DATA[r],roleFixed(r)].filter(Boolean):[];const bad=lv>=srcs.length;
 if(ROLE_CD[r]&&!bad)return <img key={lv} src={srcs[lv]} alt={r} title={({TOP:"Top",JGL:"Jungle",MID:"Mid",ADC:"Bot",SUP:"Support"})[r]} width={s} height={s} onError={()=>setLv(v=>v+1)} style={{flexShrink:0,verticalAlign:"-3px",objectFit:"contain"}}/>;
 return <RoleIcSvg r={r} s={s}/>;}
export function RoleIcSvg({r,s=18}){const id="rg"+r;const G=<linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E8C062"/><stop offset="1" stopColor="#B07A1E"/></linearGradient>;
 const f="url(#"+id+")";
 const P={TOP:<path d="M12 2.5l8 3v6c0 4.6-3.3 8.4-8 10-4.7-1.6-8-5.4-8-10v-6z M12 6.2v12.4c2.9-1.3 4.8-3.9 4.8-7V8z" fill={f} fillRule="evenodd"/>,
  JGL:<path d="M12 21c-4.6-2.4-6.6-6.4-5.6-11.6 1.6 2.4 3 3.6 4.4 4.2-.6-3.6.2-7 2.6-10.6.4 3.6 1.6 6.2 3.6 7.8.8-1.4 1.2-2.6 1.4-4 1.6 5.6-.6 11.4-6.4 14.2z" fill={f}/>,
  MID:<path d="M14.5 2L5 13.5h6L9.5 22 19 10.5h-6z" fill={f}/>,
  ADC:<><circle cx="12" cy="12" r="7.2" fill="none" stroke={f} strokeWidth="2.4"/><circle cx="12" cy="12" r="2.2" fill={f}/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" stroke={f} strokeWidth="2.4" strokeLinecap="round"/></>,
  SUP:<path d="M12 20.5l-1.3-1.2C6 15 3 12.3 3 8.9 3 6.2 5.1 4 7.8 4c1.5 0 3 .7 4.2 1.9C13.2 4.7 14.7 4 16.2 4 18.9 4 21 6.2 21 8.9c0 3.4-3 6.1-7.7 10.4z M10.6 8.2h2.8v2.4h2.4v2.8h-2.4v2.4h-2.8v-2.4H8.2v-2.8h2.4z" fill={f} fillRule="evenodd"/>};
 if(!P[r])return null;return <svg width={s} height={s} viewBox="0 0 24 24" role="img" aria-label={r} style={{flexShrink:0,verticalAlign:"-3px"}}><title>{({TOP:"Top",JGL:"Jungle",MID:"Mid",ADC:"Bot",SUP:"Support"})[r]}</title><defs>{G}</defs>{P[r]}</svg>;}
export const agentRole=a=>{const n=String(a||"").toLowerCase().replace(/[^a-z]/g,"");return Object.keys(VAL_AGENTS).find(r=>VAL_AGENTS[r].some(x=>x.toLowerCase().replace(/[^a-z]/g,"")===n))||"";};
// Liens club des résultats → club enregistré sur le site (media_store « teamlink:<jeu>:<clé> »), gardés pour toujours
// ✓ vert du site (cercle + coche)
export const CheckIc=({s=16,title})=><svg width={s} height={s} viewBox="0 0 24 24" role="img" aria-label={title||"Enregistré"} style={{flexShrink:0,verticalAlign:"-3px",marginLeft:4}}>{title?<title>{title}</title>:null}<circle cx="12" cy="12" r="10" fill="none" stroke="#22C55E" strokeWidth="2.6"/><path d="M7 12.4l3.3 3.3L17.2 8.6" fill="none" stroke="#22C55E" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
export function definir_ROLE_DATA(v){ROLE_DATA=v;return v;}
