// Résultats : matchs du jour, saisie, bets potentiels
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { _B64_PP_LOGO_B64 } from "../donnees/images.js";
import { CS_MAPS, LOL_CHAMPS, VAL_AGENTS, VAL_MAPS, VAL_ROLE_C } from "../donnees/reglages.js";
import { GNORM, betProfit, cutNorm, fmtM, rsClean, rsDay, rsPair, rsTs, teamKey, teamKey0, toDateKey } from "../logique/calculs.js";
import { cloudDb, supaPushBets, unlinkTeam } from "../donnees/supabase.js";
import { getAvatarSrc, supaUploadPhoto } from "../donnees/photos.js";
import { GameLogo, Ic, SV } from "../composants/base.jsx";
import { Avatar, BET_ALIAS, SrcBadge, TEAM_LINK, aliasOf, anyTourLogo, buildLogoIdx, capName, clubLeague, definir_BET_ALIAS,
  findLogo, loadTeamLink, openPlayerEditor, removeTeamLink, saveTeamLink, teamAbbr, teamColors, teamLogoOf, tlKey,
  tlName } from "../composants/logos.jsx";
import { CheckIc, DD_VER, DOTA_POS, DOTA_POS_L, LOL_ROLES, PosIcon, ROLE_CD, ROLE_DATA, RoleIc, agentRole, champImg, ddVer,
  definir_ROLE_DATA, fitFs, heroImg, roleFixed } from "../joueurs/roles.jsx";
import { boardExtras, boardRows, dbScore, dbTeam, dotaGames, fetchOpenDota, isDotabuff, isOpenDota, loadTess, lolTeamStats,
  odMeta, parseBoard, parseDotabuff, parseHltvHtml, parseHltvMaps, parseOpenDota, parseVetos } from "./lecture.js";

export function ResultsTab({allPlayers={},teamLogos={},bets=[],setBets,tours={}}){
 const [view,setView]=useState("saisie");const [,setAl]=useState(0);
 useEffect(()=>{cloudDb("bet_alias?select=pkey,alias").then(r=>{const o={};(r||[]).forEach(x=>o[x.pkey]=x.alias);definir_BET_ALIAS(o);setAl(n=>n+1);}).catch(()=>{});},[]);
 return(<div style={{padding:"12px 14px",borderBottom:"1px solid "+SV.line}}>
  <ResultsEntry allPlayers={allPlayers} teamLogos={teamLogos} bets={bets} setBets={setBets} tours={tours}/>
 </div>);
}
// Style « site de résultats » (CS2 / Valorant) et « scoreboard broadcast » (LoL) — classes rs-*
export const RS_CSS=`@import url('https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@500;600;700;800&display=swap');
.rs{--pg:#2B3440;--pn:#36414E;--pn2:#3E4A58;--hd:#232A33;--rw:#323C48;--ln:#46525F;--fg:#D7DEE6;--sf:#A9B5C2;--dm:#7D8A98;--lk:#87A8DA;--wn:#6CC070;--ls:#E2564F;--ot:#E8A93A;
 font-family:"Barlow",Arial,Helvetica,sans-serif;color:var(--fg);display:flex;flex-direction:column;gap:10px}
.rs button{font-family:inherit}
.rs .nl{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:#E0533F;color:#fff;font:900 10px Inter,sans-serif;margin:0 4px;flex-shrink:0}
.rs .swp{margin-top:6px;height:26px;padding:0 10px;border-radius:6px;border:1px solid var(--ln);background:var(--pn2);color:var(--sf);font:700 11.5px Inter,sans-serif;cursor:pointer}
.rs .ok2{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#22C55E;color:#04130a;font:900 10px Inter,sans-serif;margin-left:5px;flex-shrink:0}
.rs .qm{width:42px;height:32px;border:none;border-radius:8px;background:#FBBF24;color:#1a1300;font:900 17px Inter,sans-serif;cursor:pointer;flex-shrink:0}
.rs .nl.dt{position:absolute;top:-5px;right:-6px;width:12px;height:12px;font-size:8px;margin:0}
.rs .tl{border:none;background:none;color:inherit;font:inherit;cursor:pointer;display:inline-flex;align-items:center;padding:0;max-width:100%}
.rs .rl{font:800 9px Inter,sans-serif;letter-spacing:.4px;padding:2px 4px;border-radius:3px;background:var(--pn2);color:var(--sf)}
.rs .stp{font-size:17px;font-weight:800;letter-spacing:0;color:#fff;text-transform:none;margin:18px 0 2px;display:flex;align-items:center;gap:10px}.rs .stp::before{content:"";width:6px;height:22px;border-radius:3px;background:linear-gradient(#A59BFF,#7C6CFF);flex-shrink:0}
.rs .sbd{border-top:3px solid var(--lk)}
.rs .sep{display:flex;align-items:center;gap:10px;padding:9px 12px;background:var(--hd);border-bottom:1px solid var(--ln)}
.rs .sep em{display:inline-flex;align-items:center;gap:7px}
.rs .sep span{font-size:11px;font-weight:800;color:var(--lk);letter-spacing:.8px}.rs .sep b{color:#fff;font-size:14px}.rs .sep em{margin-left:auto;font-style:normal;color:var(--sf);font-weight:700}
.rs.val{--pg:#1A2029;--pn:#1F2731;--pn2:#26303C;--hd:#161C24;--rw:#1C242E;--ln:#2C3846;--fg:#E3E8EE;--sf:#AAB6C3;--dm:#748294;--lk:#7FB8E8;--wn:#4AE0A1;--ls:#FF4655;font-family:Arial,Helvetica,sans-serif}
.rs.val .ban{height:30px;justify-content:flex-start;padding-left:64px;font-size:14px;text-shadow:none;border-bottom:2px solid var(--ls)}
.rs.val .sc,.rs.val .mh .big,.rs.val .rin,.rs.val .num{font-family:Arial,Helvetica,sans-serif}
.rs .days{display:flex;background:var(--pn);border-radius:3px;overflow:hidden}
.rs .days button{flex:1;border:none;background:none;color:var(--sf);padding:8px 2px;cursor:pointer;font-weight:600;font-size:12.5px;border-right:1px solid var(--ln)}
.rs .days button:last-child{border-right:none}.rs .days small{display:block;font-size:10.5px;color:var(--dm);font-weight:500}
.rs .days button[aria-pressed=true]{background:var(--pn2);color:#fff;box-shadow:inset 0 -2px 0 var(--lk)}
.rs .evt{background:var(--pn);border-radius:3px;overflow:hidden}
.rs .evt-h{display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--hd);font-weight:700;font-size:13px;color:#fff}
.rs .evt-h .c{margin-left:auto;font-weight:600;font-size:11.5px;color:var(--dm)}
.rs .res{display:grid;grid-template-columns:38px minmax(0,1fr) 46px minmax(0,1fr) auto;align-items:center;gap:6px;width:100%;border:none;border-top:1px solid var(--ln);background:var(--rw);color:var(--fg);padding:9px 10px;cursor:pointer;text-align:left}
.rs .res .tm{font:600 12px "Barlow Condensed",Arial,sans-serif;color:var(--dm)}
.rs .t1,.rs .t2{display:flex;align-items:center;gap:6px;min-width:0;font-weight:600;font-size:13.5px}.rs .t2{justify-content:flex-end}
.rs .t1 span,.rs .t2 span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rs .sc{font:800 17px "Barlow Condensed",Arial,sans-serif;text-align:center}.rs .w{color:var(--wn)}.rs .l{color:var(--ls)}.rs .p{color:var(--dm);font-size:13px}
.rs .ok{width:16px;height:16px;border-radius:50%;background:var(--wn);color:#13301A;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center}
.rs .mh{background:var(--pn);border-radius:3px;padding:38px 10px 12px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;position:relative}
.rs .mh .tn{display:flex;flex-direction:column;align-items:center;gap:6px;font-weight:700;font-size:14.5px;text-align:center;min-width:0}
.rs .mh .tn span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rs .mh .big{font:800 34px "Barlow Condensed",Arial,sans-serif;text-align:center;line-height:1}.rs .mh .big small{display:block;font:600 11.5px "Barlow",Arial,sans-serif;color:var(--dm);margin-top:4px}
.rs .back{position:absolute;left:8px;top:8px;width:30px;height:30px;border:none;border-radius:3px;background:var(--hd);color:var(--sf);cursor:pointer;font-size:16px}
.rs .series{display:flex;gap:4px;flex-wrap:wrap;background:var(--pn);padding:8px 10px;border-radius:3px;align-items:center}
.rs .series b{font:700 11.5px "Barlow Condensed",Arial,sans-serif;letter-spacing:.6px;color:var(--dm);text-transform:uppercase;margin-right:4px}
.rs .sb{height:28px;min-width:40px;border:1px solid var(--ln);border-radius:2px;background:var(--rw);color:var(--sf);font:700 14px "Barlow Condensed",Arial,sans-serif;cursor:pointer}
.rs .sb[aria-pressed=true]{background:var(--lk);border-color:var(--lk);color:#11161D}
.rs .mp{background:var(--pn);border-radius:6px;overflow:hidden;margin-bottom:14px}
.rs .mrow{padding:11px 12px!important;gap:10px!important}.rs .dec{padding:10px 12px!important;font-size:13px!important}
.rs .tog{font-size:15px!important;padding:14px 12px!important}.rs .tog .r{font-size:14px!important;font-weight:700!important}
.rs .ban .chg{position:absolute;right:8px;font:700 11.5px Inter,sans-serif;background:rgba(0,0,0,.55);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:3px 9px;cursor:pointer;text-shadow:none;z-index:2}
.rs .ban .cf{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(10,12,16,.88);font:700 13px Inter,sans-serif;z-index:3}
.rs .ban .cf button{border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:4px;padding:4px 12px;font-weight:700;cursor:pointer}.rs .ban .cf button.y{background:#E0533F;border-color:#E0533F}
.rs .ban{height:36px;display:flex;align-items:center;justify-content:center;gap:6px;position:relative;font-weight:700;font-size:15px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.rs .ban select{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}
.rs .ban .no{position:absolute;left:10px;font:700 12px "Barlow Condensed",Arial,sans-serif;letter-spacing:.6px;opacity:.85}
.rs .ban .otb{position:absolute;right:8px;font:800 11px "Barlow Condensed",Arial,sans-serif;background:var(--ot);color:#2A1C05;padding:1px 6px;border-radius:2px;text-shadow:none}
.rs .mrow{display:grid;grid-template-columns:1fr 54px;align-items:center;gap:8px;padding:7px 10px;border-top:1px solid var(--ln)}
.rs .who{display:flex;align-items:center;gap:7px;min-width:0;font-weight:600;font-size:14px}.rs .who span.n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rs .bdg{font:700 10px "Barlow Condensed",Arial,sans-serif;letter-spacing:.5px;padding:1px 5px;border-radius:2px;background:#4E6079;color:#DCE6F2;cursor:pointer;border:none}
.rs .bdg.off{background:transparent;border:1px dashed var(--ln);color:var(--dm)}.rs .bdg.ct{background:#3D5A73}
.rs .rin{width:54px;height:32px;border:1px solid var(--ln);border-radius:2px;background:var(--hd);color:#fff;font:800 18px "Barlow Condensed",Arial,sans-serif;text-align:center}
.rs .rin.w{color:var(--wn)}.rs .rin.l{color:var(--ls)}
.rs .dec{display:flex;justify-content:space-between;padding:6px 10px;border-top:1px solid var(--ln);font-size:12px;color:var(--dm)}
.rs .dec button{border:none;background:none;color:var(--lk);font-weight:600;font-size:12px;cursor:pointer;padding:0}.rs .dec button[aria-pressed=true]{color:#fff;text-decoration:underline}
.rs .tog{width:100%;border:none;border-top:1px solid var(--ln);background:var(--pn2);color:var(--lk);font-weight:700;font-size:13px;padding:9px 10px;display:flex;justify-content:space-between;cursor:pointer}
.rs .tog .r{color:var(--sf);font-weight:600}
.rs table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.rs .st th{background:var(--hd);font:700 11px "Barlow Condensed",Arial,sans-serif;letter-spacing:.5px;text-transform:uppercase;color:var(--sf);padding:6px 4px;text-align:center;white-space:nowrap}
.rs .st th:first-child{text-align:left;padding-left:10px}
.rs .st td{padding:8px 4px;border-top:1px solid var(--ln);text-align:center;white-space:nowrap;font-size:13.5px}
.rs .st td:first-child{text-align:left;padding-left:10px;font-weight:600;max-width:190px;overflow:hidden;text-overflow:ellipsis}
/* Dota : tableau bleu nuit, en-tête de colonnes en bandeau, équipe en titre */
.rs.dota .st{background:#141c30;border-radius:8px;overflow:hidden}
.rs.dota .st th{background:#1c2a47;color:#c8d3e6;font:600 12px Inter,sans-serif;letter-spacing:.3px;padding:10px 4px}
.rs.dota .st td{border-top:1px solid #22304f;background:#141c30;padding:11px 4px}
.rs.dota .st tr:hover td{background:#192440}
.rs.dota .st tr.team td{background:transparent;color:#e6ecf7;font:600 15px Inter,sans-serif;padding:14px 10px 8px;border-top:none}
.rs.dota .st tr.tot td{background:#1a2440;color:#9fb0cf;font-weight:600}
.rs.dota .st .kk,.rs.dota .st input{background:transparent!important;border:none!important;color:#7bd88f!important;font-weight:700}
/* Valorant : lignes grises, chaque chiffre dans une petite case */
.rs.val .st{background:#2a2f38;border-radius:6px;overflow:hidden}
.rs.val .st th{background:#2a2f38;color:#9aa4b2;font:600 11.5px Inter,sans-serif;text-transform:none;padding:10px 4px}
.rs.val .st td{background:#2a2f38;border-top:1px solid #343a45;padding:7px 4px}
.rs.val .st td:not(:first-child)>*,.rs.val .st td:not(:first-child) input{background:#3a404b!important;border:none!important;border-radius:3px;padding:5px 8px;color:#e8ecf1;display:inline-block;min-width:30px}
.rs.val .st tr.team td{background:#232830;color:#e8ecf1;font-size:13.5px}
.rs.val .st tr.tot td{background:#232830;color:#c5ccd6}
.rs .st tr.tot td{background:var(--pn2);font-weight:700;color:#fff}.rs .st tr.team td{background:var(--hd);font-weight:700;font-size:13px;color:#fff;text-align:left;padding:6px 10px}
.rs .num{width:44px;height:30px;border:1px solid var(--ln);border-radius:2px;background:var(--hd);color:#fff;font:700 15px "Barlow Condensed",Arial,sans-serif;text-align:center}
.rs .cut{font-size:12px;color:var(--sf)}.rs .u{color:var(--wn);font-weight:700}.rs .o{color:var(--ls);font-weight:700}
.rs .next{width:100%;border:none;border-top:1px solid var(--ln);background:linear-gradient(90deg,#7C6CFF,#9D8FFF);color:#fff;font-weight:800;font-size:15px;padding:14px;cursor:pointer}
.rs .warn{margin:0 10px 8px;padding:6px 8px;border-radius:2px;background:rgba(232,169,58,.1);border-left:3px solid var(--ot);font-size:12px;color:#F1D39B}
.rs .bx{background:var(--pn);border-radius:3px;overflow:hidden}
.rs .bx-h{display:flex;align-items:center;gap:6px;padding:8px 12px;background:var(--hd);font-weight:700;font-size:13.5px;color:#fff}
.rs .bx-h .go{margin-left:auto;border:none;border-radius:2px;background:var(--lk);color:#11161D;font-weight:700;font-size:12.5px;padding:5px 10px;cursor:pointer}
.rs .pill{font:700 11px "Barlow Condensed",Arial,sans-serif;letter-spacing:.4px;padding:1px 6px;border-radius:2px}
.rs .pill.won{background:rgba(108,192,112,.18);color:var(--wn)}.rs .pill.lost{background:rgba(226,86,79,.18);color:var(--ls)}.rs .pill.void{background:rgba(169,181,194,.15);color:var(--sf)}.rs .pill.wait{color:var(--dm)}
.rs .save{height:44px;border:none;border-radius:3px;background:var(--lk);color:#11161D;font-weight:700;font-size:15px;cursor:pointer}.rs .save:disabled{background:var(--pn);color:var(--dm);cursor:default}
.rs .msg{font-weight:600;font-size:13px;min-height:16px}
/* thèmes par ligue — couleurs prélevées sur les broadcasts officiels (LEC / LCK / LCS / LPL) */
.rs.lx .lol.lg-lec{background:#0A2028!important;border-color:#1E3A40!important}
.rs.lx .lol.lg-lec .lol-h{background:linear-gradient(90deg,#0B4846 0%,#0A2028 42%,#31121B 58%,#561D1B 100%)!important;border-bottom:2px solid #81D3CA!important}
.rs.lx .lol.lg-lec .lol-h .s,.rs.lx .lol.lg-lec .lol-h .s:first-child,.rs.lx .lol.lg-lec .lol-h .s.r{color:#fff!important;font-family:'Barlow Condensed',Inter,sans-serif!important;letter-spacing:.5px}
.rs.lx .lol.lg-lec .lol-h .k input:first-child{color:#81D3CA!important}.rs.lx .lol.lg-lec .lol-h .k input:last-child{color:#E8A08C!important}
.rs.lx .lol.lg-lec .lol-h .kc small{color:#81D3CA!important}
.rs.lx .lol.lg-lec .lol-o{background:#11222B!important;border-bottom-color:#1E3A40!important}.rs.lx .lol.lg-lec .lol-o .l b{color:#81D3CA!important}.rs.lx .lol.lg-lec .lol-o .r b{color:#E8A08C!important}
.rs.lx .lol.lg-lec .lol-w.top{background:#11222B!important;border-bottom-color:#1E3A40!important}
.rs.lx .lol.lg-lec .lol-w.top button.b{border-color:#2F736E;color:#fff;background:transparent}.rs.lx .lol.lg-lec .lol-w.top button.b[aria-pressed=true]{background:#2F736E;color:#fff}
.rs.lx .lol.lg-lec .lol-w.top button.rd{border-color:#68281D;color:#fff;background:transparent}.rs.lx .lol.lg-lec .lol-w.top button.rd[aria-pressed=true]{background:#68281D;color:#fff}
.rs.lx .lol.lg-lec .lol-r{background:#0E1A22!important;border-top-color:#1E3A40!important}.rs.lx .lol.lg-lec .lol-r:nth-child(even){background:#11222B!important}
.rs.lx .lol.lg-lec .lol-r .ro:before,.rs.lx .lol.lg-lec .lol-r .ro:after{background:#81D3CA!important}
.rs.lx .lol.lg-lec .lol-p .ic{box-shadow:0 0 0 2px #2F736E!important}.rs.lx .lol.lg-lec .lol-p.r .ic{box-shadow:0 0 0 2px #68281D!important}
.rs.lx .lol.lg-lec .lol-r .kk{color:#fff}.rs.lx .lol.lg-lec .kda{color:#81D3CA}
.rs.lx .lol.lg-lck{background:#14063A!important;border-color:#2F2667!important}
.rs.lx .lol.lg-lck .lol-h{background:linear-gradient(90deg,#2F2667 0%,#160740 42%,#240A34 62%,#4F1B46 100%)!important;border-bottom:2px solid #B1A8CF!important}
.rs.lx .lol.lg-lck .lol-h .s,.rs.lx .lol.lg-lck .lol-h .s:first-child,.rs.lx .lol.lg-lck .lol-h .s.r{color:#fff!important;font-family:'Barlow Condensed',Inter,sans-serif!important;letter-spacing:.5px}
.rs.lx .lol.lg-lck .lol-h .k input:first-child{color:#B1A8CF!important}.rs.lx .lol.lg-lck .lol-h .k input:last-child{color:#E58BC4!important}
.rs.lx .lol.lg-lck .lol-h .kc small{color:#B1A8CF!important}
.rs.lx .lol.lg-lck .lol-o{background:#1A0F41!important;border-bottom-color:#2F2667!important}.rs.lx .lol.lg-lck .lol-o .l b{color:#B1A8CF!important}.rs.lx .lol.lg-lck .lol-o .r b{color:#E58BC4!important}
.rs.lx .lol.lg-lck .lol-w.top{background:#1A0F41!important;border-bottom-color:#2F2667!important}
.rs.lx .lol.lg-lck .lol-w.top button.b{border-color:#4B3FB0;color:#fff;background:transparent}.rs.lx .lol.lg-lck .lol-w.top button.b[aria-pressed=true]{background:#4B3FB0;color:#fff}
.rs.lx .lol.lg-lck .lol-w.top button.rd{border-color:#9A2C78;color:#fff;background:transparent}.rs.lx .lol.lg-lck .lol-w.top button.rd[aria-pressed=true]{background:#9A2C78;color:#fff}
.rs.lx .lol.lg-lck .lol-r{background:#160740!important;border-top-color:#2F2667!important}.rs.lx .lol.lg-lck .lol-r:nth-child(even){background:#1A0F41!important}
.rs.lx .lol.lg-lck .lol-r .ro:before,.rs.lx .lol.lg-lck .lol-r .ro:after{background:#B1A8CF!important}
.rs.lx .lol.lg-lck .lol-p .ic{box-shadow:0 0 0 2px #4B3FB0!important}.rs.lx .lol.lg-lck .lol-p.r .ic{box-shadow:0 0 0 2px #9A2C78!important}
.rs.lx .lol.lg-lck .lol-r .kk{color:#fff}.rs.lx .lol.lg-lck .kda{color:#B1A8CF}
.rs.lx .lol.lg-lcs{background:#0C0D0E!important;border-color:#2A2F38!important}
.rs.lx .lol.lg-lcs .lol-h{background:linear-gradient(90deg,#2E2920 0%,#0E0D09 42%,#06070A 58%,#091F2D 100%)!important;border-bottom:2px solid #BDB19C!important}
.rs.lx .lol.lg-lcs .lol-h .s,.rs.lx .lol.lg-lcs .lol-h .s:first-child,.rs.lx .lol.lg-lcs .lol-h .s.r{color:#fff!important;font-family:'Barlow Condensed',Inter,sans-serif!important;letter-spacing:.5px}
.rs.lx .lol.lg-lcs .lol-h .k input:first-child{color:#BDB19C!important}.rs.lx .lol.lg-lcs .lol-h .k input:last-child{color:#5EA9C4!important}
.rs.lx .lol.lg-lcs .lol-h .kc small{color:#BDB19C!important}
.rs.lx .lol.lg-lcs .lol-o{background:#131D24!important;border-bottom-color:#2A2F38!important}.rs.lx .lol.lg-lcs .lol-o .l b{color:#BDB19C!important}.rs.lx .lol.lg-lcs .lol-o .r b{color:#5EA9C4!important}
.rs.lx .lol.lg-lcs .lol-w.top{background:#131D24!important;border-bottom-color:#2A2F38!important}
.rs.lx .lol.lg-lcs .lol-w.top button.b{border-color:#8C7A55;color:#fff;background:transparent}.rs.lx .lol.lg-lcs .lol-w.top button.b[aria-pressed=true]{background:#8C7A55;color:#fff}
.rs.lx .lol.lg-lcs .lol-w.top button.rd{border-color:#2A6F8E;color:#fff;background:transparent}.rs.lx .lol.lg-lcs .lol-w.top button.rd[aria-pressed=true]{background:#2A6F8E;color:#fff}
.rs.lx .lol.lg-lcs .lol-r{background:#101214!important;border-top-color:#2A2F38!important}.rs.lx .lol.lg-lcs .lol-r:nth-child(even){background:#131D24!important}
.rs.lx .lol.lg-lcs .lol-r .ro:before,.rs.lx .lol.lg-lcs .lol-r .ro:after{background:#BDB19C!important}
.rs.lx .lol.lg-lcs .lol-p .ic{box-shadow:0 0 0 2px #8C7A55!important}.rs.lx .lol.lg-lcs .lol-p.r .ic{box-shadow:0 0 0 2px #2A6F8E!important}
.rs.lx .lol.lg-lcs .lol-r .kk{color:#fff}.rs.lx .lol.lg-lcs .kda{color:#BDB19C}
.rs.lx .lol.lg-lpl{background:#06050A!important;border-color:#2C2C2D!important}
.rs.lx .lol.lg-lpl .lol-h{background:linear-gradient(90deg,#141717 0%,#040304 50%,#0F1013 100%)!important;border-bottom:2px solid #F60909!important}
.rs.lx .lol.lg-lpl .lol-h .s,.rs.lx .lol.lg-lpl .lol-h .s:first-child,.rs.lx .lol.lg-lpl .lol-h .s.r{color:#fff!important;font-family:'Barlow Condensed',Inter,sans-serif!important;letter-spacing:.5px}
.rs.lx .lol.lg-lpl .lol-h .k input:first-child{color:#5FE0DA!important}.rs.lx .lol.lg-lpl .lol-h .k input:last-child{color:#F2CF1E!important}
.rs.lx .lol.lg-lpl .lol-h .kc small{color:#F60909!important}
.rs.lx .lol.lg-lpl .lol-o{background:#121317!important;border-bottom-color:#2C2C2D!important}.rs.lx .lol.lg-lpl .lol-o .l b{color:#5FE0DA!important}.rs.lx .lol.lg-lpl .lol-o .r b{color:#F2CF1E!important}
.rs.lx .lol.lg-lpl .lol-w.top{background:#121317!important;border-bottom-color:#2C2C2D!important}
.rs.lx .lol.lg-lpl .lol-w.top button.b{border-color:#1A9C98;color:#fff;background:transparent}.rs.lx .lol.lg-lpl .lol-w.top button.b[aria-pressed=true]{background:#1A9C98;color:#fff}
.rs.lx .lol.lg-lpl .lol-w.top button.rd{border-color:#B89A14;color:#fff;background:transparent}.rs.lx .lol.lg-lpl .lol-w.top button.rd[aria-pressed=true]{background:#B89A14;color:#fff}
.rs.lx .lol.lg-lpl .lol-r{background:#0C0C10!important;border-top-color:#2C2C2D!important}.rs.lx .lol.lg-lpl .lol-r:nth-child(even){background:#121317!important}
.rs.lx .lol.lg-lpl .lol-r .ro:before,.rs.lx .lol.lg-lpl .lol-r .ro:after{background:#F60909!important}
.rs.lx .lol.lg-lpl .lol-p .ic{box-shadow:0 0 0 2px #1A9C98!important}.rs.lx .lol.lg-lpl .lol-p.r .ic{box-shadow:0 0 0 2px #B89A14!important}
.rs.lx .lol.lg-lpl .lol-r .kk{color:#fff}.rs.lx .lol.lg-lpl .kda{color:#F60909}
/* LoL : scoreboard façon broadcast, bleu à gauche, rouge à droite */
.rs.dota{--pg:#131B2A;--pn:#192133;--pn2:#1E2A40;--hd:#22304A;--rw:#1B2538;--ln:#2C3B57;--fg:#E6ECF7;--sf:#B4C2DA;--dm:#7F8FAD;--lk:#66B2FF;--wn:#66BB6A;--ls:#FF4C4C;font-family:Inter,Arial,sans-serif}
.rs.dota .ban{background:linear-gradient(100deg,#22304A,#192133 70%)!important;border-bottom:2px solid #66B2FF}
.rs.dota .ban .no{color:#8EC8FF}
.rs.dota .dbf{padding:4px 0 0}
.rs.dota .dbf-r{display:grid;grid-template-columns:1fr 64px 92px;align-items:center;gap:10px;padding:11px 14px;border-bottom:1px solid var(--ln);border-left:3px solid transparent}
.rs.dota .dbf-r.rad{border-left-color:#66BB6A;background:linear-gradient(90deg,rgba(102,187,106,.08),transparent 60%)}
.rs.dota .dbf-r.dire{border-left-color:#E0301E;background:linear-gradient(90deg,rgba(224,48,30,.08),transparent 60%)}
.rs.dota .dbf-r .who{display:flex;align-items:center;gap:8px;min-width:0}
.rs.dota .dbf-r .n{font-weight:800;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rs.dota .dbf-side{font-size:10px;font-weight:900;letter-spacing:.6px;padding:3px 7px;border-radius:4px;border:1px solid var(--ln);background:transparent;color:var(--dm);cursor:pointer;flex-shrink:0}
.rs.dota .dbf-side.rad{color:#A5D6A7;border-color:#2E7D32;background:rgba(102,187,106,.12)}
.rs.dota .dbf-side.dire{color:#FF8A70;border-color:#8E1E12;background:rgba(224,48,30,.12)}
.rs.dota .dbf-k{width:64px;height:40px;text-align:center;font-size:20px;font-weight:900;background:var(--rw);color:var(--fg);border:1px solid var(--ln);border-radius:6px}
.rs.dota .dbf-w{height:34px;border-radius:6px;border:1px solid var(--ln);background:transparent;color:var(--dm);font-weight:900;font-size:12px;letter-spacing:.5px;cursor:pointer}
.rs.dota .dbf-w.on{background:#5BD38A;border-color:#5BD38A;color:#0E2A17}
.rs.dota .dbf-f{display:flex;justify-content:space-between;padding:10px 14px;font-size:12.5px;color:var(--dm);font-weight:700}
.rs.dota .dbf-f .rad{color:#81C784;font-weight:900}.rs.dota .dbf-f .dire{color:#FF6E55;font-weight:900}
.rs.dota .stp::before{background:linear-gradient(#FF5A3C,#B81D13)!important}
.rs.dota .mp{border:1px solid #3A1F1A!important;box-shadow:0 10px 30px -18px rgba(224,48,30,.45)}
.rs.dota .st tr.team td{background:linear-gradient(90deg,rgba(224,48,30,.18),transparent 60%)!important}
.rs.dota .next{background:linear-gradient(90deg,#B81D13,#E0301E)!important}
.rs.dota .tog{color:#FF8A70!important}
.rs.lx{--pg:#0A0C10;--pn:#111419;--pn2:#1A1F27;--hd:#0D1015;--rw:#151920;--ln:#252B35;--fg:#E8EAED;--sf:#A3ABB8;--dm:#6B7380;--lk:#0AC8B9;--wn:#0AC8B9;--ls:#FF4E50;font-family:Inter,Arial,sans-serif}
.rs.lx .mh,.rs.lx .series,.rs.lx .mp,.rs.lx .bx{border-radius:12px}
/* tableau LoL : style maison sombre, côté bleu à gauche / rouge à droite, choix du vainqueur en haut */
.rs.lx .lol{background:#0a1219;border:1px solid #1e2d35;border-radius:12px;overflow:hidden}
.rs.lx .lol-h{background:linear-gradient(90deg,rgba(43,110,214,.18),transparent 35%,transparent 65%,rgba(214,51,51,.18))!important;padding:14px 14px!important;border-bottom:1px solid #1e2d35!important}
.rs.lx .lol-h .s{font:900 16px Inter,sans-serif!important}.rs.lx .lol-h .s:first-child{color:#5ea1ff!important}.rs.lx .lol-h .s.r{color:#ff6666!important}
.rs.lx .lol-h .kc{display:flex;flex-direction:column;align-items:center;gap:3px}.rs.lx .lol-h .kc small{font:700 10px Inter,sans-serif;color:#7d8c96;letter-spacing:.6px}
.rs.lx .lol-h .k input{background:transparent!important;box-shadow:none!important;font:900 28px Inter,sans-serif!important;width:56px!important}
.rs.lx .lol-h .k input:first-child{color:#5ea1ff!important}.rs.lx .lol-h .k input:last-child{color:#ff6666!important}
.rs.lx .lol-o{display:grid;grid-template-columns:repeat(4,1fr) 8px repeat(4,1fr);padding:8px 10px;border-bottom:1px solid #1e2d35;background:#0c151d;text-align:center}
.rs.lx .lol-o div b{display:block;font:800 14px Inter,sans-serif}.rs.lx .lol-o .l b{color:#5ea1ff}.rs.lx .lol-o .r b{color:#ff6666}
.rs.lx .lol-o i{font-style:normal;color:#6d7c86;font-size:10px;display:flex;justify-content:center}.rs.lx .lol-o img{height:15px}
.rs.lx .lol-w.top{border-top:none!important;border-bottom:1px solid #1e2d35;background:transparent!important;padding:10px!important}
.rs.lx .lol-w.top button{flex:1;max-width:none;height:40px;border-radius:9px;display:flex;align-items:center;justify-content:center;gap:8px;font:800 13.5px Inter,sans-serif}
.rs.lx .lol-w.top button.b{border:1.5px solid #2b6ed6;color:#8fbfff;background:rgba(43,110,214,.08)}.rs.lx .lol-w.top button.b[aria-pressed=true]{background:#2b6ed6;color:#fff}
.rs.lx .lol-w.top button.rd{border:1.5px solid #d63333;color:#ff9a9a;background:rgba(214,51,51,.08)}.rs.lx .lol-w.top button.rd[aria-pressed=true]{background:#d63333;color:#fff}
.rs.lx .lol-r{grid-template-columns:1fr 24px 1fr!important}
.rs.lx .lol-p,.rs.lx .lol-p.r{flex-direction:row!important;text-align:left!important;border:none!important}
.rs.lx .lol-p.r .nm{align-items:flex-start!important}
.rs.lx .lol-p .ic{box-shadow:0 0 0 2px #2b6ed6!important}.rs.lx .lol-p.r .ic{box-shadow:0 0 0 2px #d63333!important}
/* lignes LoL proportionnelles : champion | joueur (nom entier, champion dessous) | K/D/A — tout s'adapte à la largeur */
.rs.lx .lol-r{grid-template-columns:minmax(0,1fr) 22px minmax(0,1fr)!important}
.rs.lx .lol-p{display:grid!important;grid-template-columns:clamp(30px,8.5vw,40px) minmax(0,1fr) auto;align-items:center;column-gap:clamp(5px,1.4vw,9px);padding:7px clamp(5px,1.6vw,10px)!important;min-height:52px}
.rs.lx .lol-p .ic{width:clamp(30px,8.5vw,40px)!important;height:clamp(30px,8.5vw,40px)!important}
.rs.lx .lol-p .nm{min-width:0}
.rs.lx .lol-p .nm b{overflow:visible!important;white-space:nowrap;flex-shrink:0;min-width:auto!important}
.rs.lx .lol-p .nm button{font-size:clamp(10px,2.6vw,11.5px)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.rs.lx .lol-p .nm b span[style*="border-radius: 3px"]{display:none}
.rs.lx .lol-p .kda{font:800 clamp(12px,3.6vw,16px) Inter,sans-serif;color:#f0e6d2;text-align:right;white-space:nowrap;letter-spacing:-.2px}
.rs.lx .lol-r .ro svg,.rs.lx .lol-r .ro img{width:clamp(13px,3.6vw,18px)!important;height:clamp(13px,3.6vw,18px)!important}
.rs.lx .lol-p:has(.kda) .kk{position:absolute;width:1px!important;height:1px!important;opacity:0;pointer-events:none}
.rs.lx .lol-p{position:relative}
.rs.lx .lol-r .ro{position:relative;display:flex;align-items:center;justify-content:center;align-self:stretch}
.rs.lx .lol-r .ro:before,.rs.lx .lol-r .ro:after{content:"";position:absolute;top:18%;bottom:18%;width:1px;background:#C8AA6E;opacity:.55}
.rs.lx .lol-r .ro:before{left:0}.rs.lx .lol-r .ro:after{right:0}
.rs.lx .lol-w.top{display:flex;gap:8px;justify-content:center;padding:8px 10px;border-bottom:1px solid #1f2a36;background:#0f151c}
.rs.lx .lol-w.top button{flex:1;max-width:200px}
.rs.lx .lol-r{background:#0c1117;border-top:1px solid #18212b}
.rs.lx .lol-r:nth-child(even){background:#0e141b}
.rs.lx .lol-r .kk{background:transparent!important;border:none!important;font:800 17px Inter,sans-serif;color:#f1f5f9}
.rs.lx .ban{height:34px!important;background:linear-gradient(90deg,#123A6B,#0D1015 45%,#0D1015 55%,#6B1A20)!important;font:800 13px Inter,sans-serif;letter-spacing:.6px;text-shadow:none}
.rs .lol{background:#0D1015;border-top:1px solid #252B35}
.rs .lol-h{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:12px;background:#0D1015;border-bottom:1px solid #252B35}
.rs .lol-h .s{display:flex;align-items:center;gap:8px;font:800 15px Inter,sans-serif;color:#fff;min-width:0}
.rs .lol-h .s:first-child{color:#5AA8FF}.rs .lol-h .s.r{justify-content:flex-end;color:#FF6B6E}
.rs .lol-h .k{font:900 22px Inter,sans-serif;color:#fff;display:flex;align-items:center;gap:8px}
.rs .lol-h .k input{width:52px;height:36px;border:none;border-radius:8px;background:#1A1F27;color:#fff;font:900 20px Inter,sans-serif;text-align:center}
.rs .lol-h .k input:first-child{box-shadow:inset 0 -3px 0 #3B8BFF}.rs .lol-h .k input:last-child{box-shadow:inset 0 -3px 0 #FF4E50}
.rs .lol-r{display:grid;grid-template-columns:1fr 34px 1fr;align-items:center;border-top:1px solid #1A1F27}
.rs .lol-p{display:flex;align-items:center;gap:8px;padding:7px 8px;min-width:0;border-left:3px solid #3B8BFF}
.rs .lol-p.r{flex-direction:row-reverse;text-align:right;border-left:none;border-right:3px solid #FF4E50}
.rs .lol-p .ic{width:34px;height:34px;border-radius:50%;background:#1A1F27;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;font:800 11px Inter,sans-serif;color:#6B7380;position:relative;box-shadow:0 0 0 2px #252B35}
.rs .lol-p .ic img{width:100%;height:100%;object-fit:cover}
.rs .lol-p .ic select{position:absolute;inset:0;opacity:0;cursor:pointer}
.rs .lol-p .nm{flex:1;min-width:0;display:flex;flex-direction:column}
.rs .lol-p.r .nm{align-items:flex-end}
.rs .lol-p .nm b{font-size:13.5px;font-weight:800;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rs .lol-p .nm small{font-size:11px;color:#6B7380;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rs .lol-p .kk{width:42px;height:32px;border:none;border-radius:8px;background:#1A1F27;color:#fff;font:800 16px Inter,sans-serif;text-align:center}
.rs .lol-r .ro{font:800 9.5px Inter,sans-serif;color:#0AC8B9;text-align:center;letter-spacing:.6px}
.rs .lol-w{display:flex;justify-content:center;gap:8px;padding:10px;border-top:1px solid #1A1F27;background:#0A0C10}
.rs .lol-w button{height:34px;padding:0 14px;border-radius:17px;border:1px solid #252B35;background:transparent;color:#A3ABB8;font:800 12.5px Inter,sans-serif;cursor:pointer}
.rs .lol-w button[aria-pressed=true]{background:#0AC8B9;border-color:#0AC8B9;color:#04201E}
`;
// stockage Supabase (comme logos et photos) : media_store « role_icons » = {TOP:url,…}, copiées une seule fois puis servies par ton Supabase
/* copie auto retirée : les fichiers sont dans photos/roles (top, jungle, middle, bottom, utility) */
if(typeof window!=="undefined"&&Object.keys(ROLE_DATA).length<5)setTimeout(()=>{Object.keys(ROLE_CD).forEach(async r=>{if(ROLE_DATA[r])return;try{const rs=await fetch(roleFixed(r));if(!rs.ok)return;const b=await rs.blob();if(!/^image\//.test(b.type))return;const d=await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b);});
 if(String(d).startsWith("data:image")){definir_ROLE_DATA({...ROLE_DATA,[r]:d});try{localStorage.setItem("role_ic_v1",JSON.stringify(ROLE_DATA));}catch(e){}}}catch(e){}});},0);
export const MAPC={Dust2:["#B98A52","#7A5631"],Mirage:["#C2A06A","#7D6440"],Inferno:["#B5553D","#6E2E22"],Nuke:["#5E7F95","#33495A"],Ancient:["#5E8C5A","#344F33"],Anubis:["#C5A25A","#7A5F2E"],Train:["#7B8694","#454C55"],Overpass:["#6A8E7E","#3B5248"],Vertigo:["#8A8FA6","#4C5063"],
 Abyss:["#5A6A8C","#2F3850"],Ascent:["#A6956F","#5E533B"],Bind:["#B28A5A","#674C2E"],Breeze:["#5FA6A0","#2F5C58"],Corrode:["#7C8A6A","#454E3A"],Fracture:["#9B6A5A","#563A31"],Haven:["#9C8A64","#584D37"],Icebox:["#7FA9C4","#44627A"],Lotus:["#8C7AA8","#4C4161"],Pearl:["#5E8AA8","#33506A"],Split:["#8A7A9C","#4D4459"],Sunset:["#C48A5A","#6E4A2E"]};
// Photos des cartes (media_store « mapimg:<carte> »), chargées une fois
export let MAP_IMG=null;export const loadMapImg=()=>MAP_IMG?Promise.resolve(MAP_IMG):cloudDb("media_store?select=key,value&key=like.mapimg:*").then(r=>{const o={};(r||[]).forEach(x=>{try{o[x.key.slice(7)]=JSON.parse(x.value);}catch(e){o[x.key.slice(7)]=x.value;}});MAP_IMG=o;return o;}).catch(()=>({}));

export let RS_TOURS=[];

// Ciblage : le bot ne lit sur Betby QUE les matchs choisis (tour beaucoup plus court) jusqu'à ce que tu arrêtes


// Cache partagé : une seule lecture des duels pour toute la page (liste générale + duels dans chaque match)
export const DUEL_CACHE={t:0,rows:null,p:null};
export const loadDuels=()=>{if(DUEL_CACHE.rows&&Date.now()-DUEL_CACHE.t<55000)return Promise.resolve(DUEL_CACHE.rows);if(DUEL_CACHE.p)return DUEL_CACHE.p;
 const since=new Date(Date.now()-36*3600e3).toISOString();DUEL_CACHE.p=cloudDb("duel_alerts?updated_at=gte."+since+"&order=gap.desc&limit=200").then(r=>{DUEL_CACHE.rows=Array.isArray(r)?r:[];DUEL_CACHE.t=Date.now();DUEL_CACHE.p=null;return DUEL_CACHE.rows;}).catch(e=>{DUEL_CACHE.p=null;throw e;});return DUEL_CACHE.p;};
export const duelSame=(a,b)=>{const x=cutNorm(a||""),y=cutNorm(b||"");return !!x&&!!y&&(x===y||x.includes(y)||y.includes(x));};
export const duelInMatch=(d,t1,t2)=>{const [A,B]=String(d.match||"").split(/\s+vs\.?\s+/i);return (duelSame(A,t1)&&duelSame(B,t2))||(duelSame(A,t2)&&duelSame(B,t1));};
export function DuelAlerts({teamLogos={},allPlayers={},teams=null,map=null,inline=false,exclude=null}){
 const idx=useMemo(()=>buildLogoIdx(teamLogos,allPlayers),[teamLogos,allPlayers]);
 const [rows0,setRows]=useState(null);
 useEffect(()=>{let stop=false;const ld=()=>loadDuels().then(r=>{if(!stop)setRows(r);}).catch(()=>{if(!stop)setRows([]);});ld();const t=setInterval(()=>{if(!document.hidden)ld();},180000);return()=>{stop=true;clearInterval(t);};},[]);
 const rows=(rows0||[]).map(d=>({...d,gap:(d.pp_me!=null&&d.pp_vs!=null)?Math.round((Number(d.pp_me)-Number(d.pp_vs))*100)/100:d.gap}))
  .filter(d=>!teams||(duelInMatch(d,teams[0],teams[1])&&(map==null||String(d.map)===String(map))))
  .filter(d=>!exclude||!exclude.some(([a,b])=>duelInMatch(d,a,b)));
 const [open,setOpen]=useState(()=>{try{return localStorage.getItem("v7_duels_open")!=="0";}catch(e){return true;}});
 const tog=()=>setOpen(v=>{try{localStorage.setItem("v7_duels_open",v?"0":"1");}catch(e){}return !v;});
 if(!rows||!rows.length)return null;
 const GI={"CS2":"CS2","Valorant":"Valorant","Dota 2":"Dota2","League of Legends":"LoL"};
 return <div style={{borderBottom:"1px solid rgba(255,255,255,.06)"}}>
  {inline?<div style={{display:"flex",alignItems:"center",gap:6,padding:"8px 14px 4px",fontSize:10.5,fontWeight:900,color:"#fbbf24",letterSpacing:.5}}>DUELS<span style={{color:"#4b5563"}}>{rows.length}</span></div>:<button onClick={tog} aria-expanded={open} style={{width:"100%",display:"flex",alignItems:"center",gap:8,padding:"12px 14px",background:"transparent",border:"none",cursor:"pointer",fontFamily:"Inter,sans-serif",textAlign:"left"}}><b style={{fontSize:14,color:"#F3F4F6"}}>Duels</b><span style={{fontSize:11,fontWeight:800,padding:"1px 7px",borderRadius:6,background:"rgba(251,191,36,.15)",color:"#FBBF24"}}>{rows.length}</span><span style={{fontSize:11.5,color:"#6B7280",flex:1}}>most kills · écart PP par map</span><span style={{color:"#6B7280",display:"inline-block",transition:"transform .2s",transform:open?"rotate(180deg)":"none"}}><Ic n="down" s={12}/></span></button>}
  {(open||inline)&&rows.map(d=><div key={d.key} role="button" tabIndex={0} title="Ajouter ce duel" onClick={()=>{try{window.dispatchEvent(new CustomEvent("emeieks-add-duel",{detail:d}));}catch(e){}}} style={{borderBottom:"1px solid rgba(255,255,255,.08)",borderLeft:"2.5px solid #FBBF24",padding:"11px 13px 11px 12px",cursor:"pointer",display:"flex",alignItems:"center",gap:11}}>
   <div style={{width:37,height:37,borderRadius:10,overflow:"hidden",flexShrink:0,background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.06)"}}><GameLogo game={GI[d.game]||d.game} size={37}/></div>
   <div style={{flex:1,minWidth:0}}>
    <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:4,minWidth:0}}>
     <span style={{fontWeight:800,fontSize:14.5,color:"#f0f4ff",letterSpacing:"-.4px",lineHeight:1,flexShrink:0}}>{d.player}</span>
     <span style={{fontSize:10.5,fontWeight:700,lineHeight:1,color:"#fbbf24",background:"rgba(251,191,36,.1)",padding:"2px 5px",borderRadius:4,border:"1px solid rgba(251,191,36,.25)",flexShrink:0,marginLeft:4}}>Map {d.map}</span>
     <span style={{color:"#2e3d50",fontSize:10,flexShrink:0}}>-</span>
     <span style={{fontSize:12,color:"#8a9eb8",fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>Over {d.vs}</span>
    </div>
    <div style={{display:"flex",alignItems:"center",whiteSpace:"nowrap",overflow:"hidden",fontSize:12,fontWeight:700,color:"#7a9cbd"}}>
     <span>@{Number(d.odds).toFixed(2)}</span><span style={{color:"#5a6e84",margin:"0 4px"}}>·</span>
     <img src={_B64_PP_LOGO_B64} alt="PrizePicks" style={{width:12,height:12,borderRadius:2,marginRight:4}}/><span style={{color:"rgba(167,139,250,.95)"}}>{Number(d.gap).toFixed(2).replace(".",",")}</span><span style={{color:"#5a6e84",margin:"0 4px"}}>·</span>
     {(()=>{const [A,B]=String(d.match||"").split(/\s+vs\.?\s+/i);const T=t=>{const u=t&&findLogo(idx,t,GI[d.game]||d.game);return u?<img src={u} alt={t} title={t} style={{width:16,height:16,objectFit:"contain",borderRadius:3,flexShrink:0}}/>:<span style={{color:"#9ca3af"}}>{teamAbbr(t||"?")}</span>;};return <span style={{display:"inline-flex",alignItems:"center",gap:4}}>{T(A)}<span style={{color:"#5a6e84",fontSize:10.5}}>vs</span>{T(B)}</span>;})()}
     {d.start&&(()=>{const t=new Date(/^\d+$/.test(String(d.start))?Number(d.start)*(Number(d.start)<1e12?1000:1):d.start);return isNaN(t)?null:<><span style={{color:"#5a6e84",margin:"0 4px"}}>·</span><span style={{color:"#9ca3af"}}>{t.toLocaleString("fr-CA",{weekday:"short",hour:"2-digit",minute:"2-digit"})}</span></>;})()}
    </div>
   </div>
   <span style={{width:30,height:30,borderRadius:9,background:"rgba(251,191,36,.14)",color:"#FBBF24",display:"inline-flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:17,flexShrink:0}}>+</span>
  </div>)}
 </div>;
}
export const clubsOf=(g,allPlayers,teamLogos)=>[...new Set([...Object.values(allPlayers||{}).filter(p=>p&&p.team&&GNORM(p.game)===GNORM(g)).map(p=>p.team),...Object.keys(teamLogos||{}).filter(k=>k.includes("__")&&GNORM(k.split("__")[1])===GNORM(g)).map(k=>k.split("__")[0])])].filter(Boolean).sort((a,b)=>a.localeCompare(b));
export const clubKnown=(t,list)=>{const a=teamKey(t);return !!a&&list.some(c=>{const b=teamKey(c);return b&&(a===b||((a.length>=4&&b.length>=4)&&(a.includes(b)||b.includes(a))));});};
export function ClubPick({g,name,list,onPick,onClose,logo,top}){const [q,setQ]=useState("");const f=list.filter(c=>!q||cutNorm(c).includes(cutNorm(q)));
 return <div role="dialog" aria-label="Lier" onClick={onClose} style={{position:"fixed",inset:0,zIndex:220,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"60px 12px"}}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:460,maxHeight:"75vh",display:"flex",flexDirection:"column",background:"#12161D",border:"1px solid #2A3240",borderRadius:10,overflow:"hidden",fontFamily:"Inter,sans-serif"}}>
   <div style={{padding:"12px 12px 8px",color:"#fff",fontSize:14,fontWeight:800}}>{top?"Changer « "+name+" »":"Lier « "+name+" »"}</div>{top}
   <div style={{padding:"0 12px 10px"}}><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher" style={{width:"100%",boxSizing:"border-box",height:38,background:"#0B0E13",color:"#fff",border:"1px solid #2A3240",borderRadius:8,padding:"0 10px",fontSize:15}}/></div>
   <div style={{overflow:"auto",borderTop:"1px solid #2A3240"}}>{f.slice(0,80).map(c=><button key={c} onClick={()=>onPick(c)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",textAlign:"left",padding:"9px 14px",border:"none",borderBottom:"1px solid #1E242E",background:"transparent",color:"#E5E7EB",fontSize:14,cursor:"pointer"}}>{logo?<span style={{width:24,display:"inline-flex",justifyContent:"center"}}>{logo(c)}</span>:null}{c}</button>)}
    {!f.length&&<div style={{padding:14,color:"#8A94A3",fontSize:13}}>Aucun résultat</div>}</div></div></div>;}
// ⚙ Associer un joueur du scoreboard (pseudo Dotabuff bizarre, etc.) à un joueur existant — ou le créer
export function PlayerLinkSheet({name,team,game,players,onPick,onClose,onCreate}){const [q,setQ]=useState("");
 const G=GNORM(game);const qq=cutNorm(q);const nn=cutNorm(String(name||"").split("·")[0]);
 const sub=(a,b)=>{let j=0;for(const c of a){if(c===b[j])j++;if(j===b.length)return true;}return !b.length;};
 const sim=(n,k)=>{if(!k)return 0;if(n===k)return 5;if(n.startsWith(k)||k.startsWith(n))return 4;if(n.includes(k)||k.includes(n))return 3;return k.length>=3&&(sub(n,k)||sub(k,n))?2:0;};
 const same=p=>teamKey(p.team||"")===teamKey(team||"")&&!!team;
 const all=Object.values(players||{}).filter(p=>p&&p.name&&GNORM(p.game)===G);
 // joueurs potentiels : pseudo identique ou proche du nom du collage, puis les joueurs du club
 const pot=(qq?all.map(p=>({p,sc:sim(cutNorm(p.name),qq)*2+(same(p)?1:0)})):all.map(p=>({p,sc:(nn.length>=2?sim(cutNorm(p.name),nn)*2:0)+(same(p)?1:0)})))
  .filter(x=>x.sc>(qq?1:0)).sort((a,b)=>b.sc-a.sc||String(a.p.name).localeCompare(String(b.p.name))).slice(0,12).map(x=>x.p);
 const inPot=new Set(pot.map(p=>p.id||p.name));
 const rest=all.filter(p=>!inPot.has(p.id||p.name)&&(!qq||cutNorm(p.name).includes(qq)||cutNorm(p.team||"").startsWith(qq))).sort((a,b)=>String(a.name).localeCompare(String(b.name),"fr",{sensitivity:"base"})).slice(0,300);
 const Row=p=>{const cur=!!nn&&cutNorm(p.name)===nn;const lg=p.team_logo_url||teamLogoOf(p.team,p.game);const ro=String(p.role||"").trim();
  return <button key={p.id||p.name+p.team} type="button" onClick={()=>onPick(p.name)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",textAlign:"left",padding:"8px 14px",border:"none",borderBottom:"1px solid #1E242E",background:cur?"rgba(34,197,94,.07)":"transparent",color:"#E5E7EB",fontSize:14,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>
     <Avatar name={p.name} game={p.game} src={getAvatarSrc(p)} size={34} badge={false}/>
     <span style={{flex:1,minWidth:0,display:"flex",alignItems:"center",gap:6}}><b style={{fontWeight:700,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.name}</b><PosIcon role={ro} game={p.game} size={14}/>{ro&&!["LoL","Dota2"].includes(G)&&!/player|joueur/i.test(ro)&&<span style={{fontSize:10,fontWeight:700,color:"#93c5fd",background:"rgba(96,165,250,.1)",padding:"1px 5px",borderRadius:4,flexShrink:0}}>{ro}</span>}{cur&&<CheckIc s={14}/>}</span>
     <span style={{display:"inline-flex",alignItems:"center",gap:6,color:p.team?"#8A94A3":"#6b7280",fontSize:12,flexShrink:0,maxWidth:130,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{lg?<img src={lg} alt="" style={{width:18,height:18,objectFit:"contain",flexShrink:0}} onError={e=>{e.target.style.display="none";}}/>:null}{p.team||"Agent libre"}</span></button>;};
 const H=t=><div style={{padding:"8px 14px 4px",color:"#8A94A3",fontSize:11.5,fontWeight:800}}>{t}</div>;
 return <div role="dialog" aria-label="Choisir le joueur" onClick={onClose} style={{position:"fixed",inset:0,zIndex:230,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"60px 12px"}}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:460,maxHeight:"75vh",display:"flex",flexDirection:"column",background:"#12161D",border:"1px solid #2A3240",borderRadius:10,overflow:"hidden",fontFamily:"Inter,sans-serif"}}>
   <div style={{padding:"12px 12px 8px",color:"#fff",fontSize:14,fontWeight:800}}>{name}</div>
   <div style={{padding:"0 12px 10px"}}><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher un joueur" style={{width:"100%",boxSizing:"border-box",height:38,background:"#0B0E13",color:"#fff",border:"1px solid #2A3240",borderRadius:8,padding:"0 10px",fontSize:15}}/></div>
   <div style={{overflow:"auto",borderTop:"1px solid #2A3240"}}>
    {pot.length>0&&H("JOUEURS POTENTIELS")}{pot.map(Row)}
    {onCreate&&(()=>{const nm=(q.trim()||String(name||"").split("·")[0].trim());if(!nm||/^joueur$/i.test(nm))return null;const exact=all.some(p=>cutNorm(p.name)===cutNorm(nm));if(exact)return null;
     return <button type="button" onClick={()=>onCreate(nm)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",textAlign:"left",padding:"10px 14px",border:"none",borderBottom:"1px solid #1E242E",background:"rgba(124,58,237,.08)",color:"#E5E7EB",fontSize:14,cursor:"pointer"}}>
      <span style={{width:32,height:32,borderRadius:16,background:"rgba(124,58,237,.25)",color:"#c4b5fd",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,flexShrink:0}}>＋</span>
      <span style={{flex:1,minWidth:0}}><b style={{display:"block",color:"#fff"}}>Créer « {nm} »</b><span style={{fontSize:12,color:"#a78bfa"}}>{[GNORM(game),team].filter(Boolean).join(" · ")}</span></span></button>;})()}
    {rest.length>0&&H("TOUS LES JOUEURS "+String(G||"").toUpperCase())}{rest.map(Row)}
    {!pot.length&&!rest.length&&<div style={{padding:14,color:"#8A94A3",fontSize:13}}>Aucun joueur.</div>}</div></div></div>;}
export const PI=({n,s=14,c="currentColor"})=>{const P={trophy:<><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></>,globe:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></>,lock:<><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></>,alert:<><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/></>,check:<path d="m5 12 5 5 9-10"/>,search:<><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></>};
 return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{flexShrink:0,verticalAlign:"-2px"}}>{P[n]}</svg>;};
export const _RSC={};   // Résultats : cache par jour → affichage immédiat, rafraîchi en fond
export function ResultsEntry({allPlayers,teamLogos,bets=[],setBets,tours={}}){
 const [tEdit,setTEdit]=useState(false);const [newM,setNewM]=useState(null);const [mpOf,setMpOf]=useState({});const [lockB,setLockB]=useState(null);const [tErr,setTErr]=useState("");
 const setTourOf=async(m,A,B,t)=>{setTErr("");setDone(o=>({...o,[m.key]:{...(o[m.key]||{key:m.key}),tournament:t||null}}));
  try{await cloudDb("match_results?on_conflict=key",{method:"POST",body:[{key:m.key,game:m.game,day:m.day,team1:A,team2:B,tournament:t||null,updated_at:new Date().toISOString()}],prefer:"resolution=merge-duplicates"});}
  catch(e){const x=String(e&&e.message||e);setTErr(/tournament|PGRST204/.test(x)?"Lance stats_tournoi.sql dans Supabase pour enregistrer les tournois":"Erreur : "+x.slice(0,80));}};
 const [bb,setBb]=useState(null);const [allM,setAllM]=useState(false);
 const [day,setDay]=useState(()=>rsDay(new Date()));const [rows,setRows]=useState(null);const [done,setDone]=useState({});const [sel,setSel]=useState(null);const [cnt,setCnt]=useState({});
 const idx=useMemo(()=>buildLogoIdx(teamLogos,allPlayers),[teamLogos,allPlayers]);
 const [tlv,setTlv]=useState(0);useEffect(()=>{loadTeamLink().then(()=>setTlv(v=>v+1));},[]);
 const clubL=useMemo(()=>{const o={};["CS2","Valorant","LoL","Dota2"].forEach(g=>o[g]=clubsOf(g,allPlayers,teamLogos));return o;},[allPlayers,teamLogos]);
 const today=rsDay(new Date());const days=[-2,-1,0,1,2].map(o=>rsDay(new Date(new Date(today+"T12:00:00Z").getTime()+o*864e5)));
 const load=useCallback(async()=>{const C=_RSC[day];if(C){setRows(C.rows);setDone(C.done);if(C.bb)setBb(C.bb);}else setRows(null);const nx=rsDay(new Date(new Date(day+"T12:00:00Z").getTime()+864e5));
  const pv=rsDay(new Date(new Date(day+"T12:00:00").getTime()-864e5)),n2=rsDay(new Date(new Date(day+"T12:00:00").getTime()+2*864e5));
  cloudDb("cut_history?source=eq.betby&at=gte."+rsDay(new Date(new Date(pv+"T12:00:00").getTime()-3*864e5))+"&at=lt."+n2+"&select=pkey,team,match,start,tournament&order=at.desc&limit=8000").catch(()=>cloudDb("cut_history?source=eq.betby&at=gte."+pv+"&select=pkey,team,match,start&limit=8000")).then(r=>setBb(Array.isArray(r)?r:[])).catch(()=>setBb(null));
  try{const [r,d]=await Promise.all([cloudDb("cut_history?source=eq.pp&start=gte."+pv+"&start=lt."+n2+"&select=player,pkey,game,team,match,start,tournament&limit=6000"),cloudDb("match_results?day=gte."+pv+"&day=lt."+n2+"&select=key,score1,score2,team1,team2,game,day,tournament").catch(()=>cloudDb("match_results?day=gte."+pv+"&day=lt."+n2+"&select=key,score1,score2,team1,team2,game,day").catch(()=>[]))]);
   setRows(Array.isArray(r)?r:[]);_RSC[day]={...(_RSC[day]||{}),rows:Array.isArray(r)?r:[]};const o={};(d||[]).forEach(x=>{o[x.key]=x;const pair=x.key.split("|")[0];if(Math.abs(new Date(x.day+"T12:00:00")-new Date(day+"T12:00:00"))<=864e5&&!o[pair+"|"+day])o[pair+"|"+day]=x;});setDone(o);_RSC[day]={..._RSC[day],done:o};
   const ks=(d||[]).map(x=>x.key);if(ks.length)cloudDb("map_results?match_key=in.("+ks.map(encodeURIComponent).join(",")+")&select=match_key,map_no,map_name,ot").then(r=>{const q={};(r||[]).forEach(x=>{(q[x.match_key]=q[x.match_key]||[]).push(x);});Object.values(o).forEach(x=>{const pair=x.key.split("|")[0];if(q[x.key])q[pair+"|"+day]=q[pair+"|"+day]||q[x.key];});setMpOf(q);}).catch(()=>{});}catch(e){setRows([]);}},[day]);
 useEffect(()=>{load();},[load]);
 // lien direct depuis Simulation › À régler : ouvre le jour puis le match
 const [focusM,setFocusM]=useState(()=>window.__openResult||null);
 useEffect(()=>{const h=()=>{const d=window.__openResult;if(d){setFocusM({...d,t:Date.now()});if(d.day)setDay(d.day);}};window.addEventListener("emeieks-open-result-go",h);if(window.__openResult)h();return()=>window.removeEventListener("emeieks-open-result-go",h);},[]);
 useEffect(()=>{const ids=(bets||[]).filter(b=>String(b.datetime||"").slice(0,10)===day).map(b=>String(b.id));if(!ids.length){setLockB(new Set());return;}cloudDb("bet_match?id=in.("+ids.map(encodeURIComponent).join(",")+")&select=id,team1").then(r=>setLockB(new Set((r||[]).filter(x=>x.team1&&x.team1!=="__exclu__").map(x=>String(x.id))))).catch(()=>setLockB(new Set()));},[day,bets]);
 // un match = même paire d'équipes + heures de début à moins de 8 h ; son jour = date LOCALE de son début (le plus tard vu, en cas de report)
 const matches=useMemo(()=>{const cl=[];(rows||[]).forEach(r=>{const A=rsClean(r.team),B=rsClean(r.match);if(!A||!B)return;if(/[+&\/]/.test(String(r.player||"")))return;
   // lignes « combo » PrizePicks (2 joueurs de 2 matchs : « Aurora/PARIVISION ») ou marchés spéciaux : pas un vrai match
   if(/[\/+&]/.test(String(r.team||"")+String(r.match||""))||/\b(props?\s*\d|winner|outright|combo)\b/i.test(A+" "+B)||teamKey(A)===teamKey(B))return;const pr=rsPair(A,B);const t=rsTs(r.start);if(isNaN(t))return;
   let o=cl.find(c=>c.pair===pr&&Math.abs(c.t-t)<8*3600e3);if(!o){o={pair:pr,t,game:r.game,start:r.start,teams:{},players:{},tc:{}};cl.push(o);}if(t>o.t){o.t=t;o.start=r.start;}
   o.teams[teamKey(A)]=o.teams[teamKey(A)]||tlName(r.game,A);o.teams[teamKey(B)]=o.teams[teamKey(B)]||tlName(r.game,B);o.players[r.pkey]={name:r.player,pkey:r.pkey,team:A};if(r.tournament)o.tc[r.tournament]=(o.tc[r.tournament]||0)+1;});
  const g={};cl.forEach(o=>{const d=rsDay(new Date(o.t));if(d!==day)return;const k=o.pair+"|"+d;g[k]={...o,key:k,day:d};});
  // matchs créés à la main (sans cut PrizePicks) : seulement dans match_results
  Object.values(done).forEach(x=>{if(!x||x.day!==day||!x.team1||!x.team2||g[x.key])return;if(/[\/+&]/.test(x.team1+x.team2))return;const pair=x.key.split("|")[0];if(Object.values(g).some(o=>o.pair===pair))return;g[x.key]={manual:true,pair,t:new Date(day+"T12:00:00").getTime(),game:x.game||"CS2",start:day+"T12:00:00",teams:{[teamKey(x.team1)]:x.team1,[teamKey(x.team2)]:x.team2},players:{},tc:x.tournament?{[x.tournament]:1}:{},key:x.key,day};});
  return Object.values(g).filter(m=>Object.keys(m.teams).length>=2).map(m=>{const near=r=>{const t=rsTs(r.start);return isNaN(t)||Math.abs(t-m.t)<12*3600e3;};const hit=(bb||[]).filter(r=>{const [x,y]=String(r.match||"").split(/\s+vs\.?\s+/i).map(rsClean);if(x&&y&&rsPair(x,y)===m.pair&&near(r))return true;return !!m.players[r.pkey]&&near(r);});
   const bt={};hit.forEach(r=>{if(r.tournament)bt[r.tournament]=(bt[r.tournament]||0)+1;});const btour=Object.keys(bt).sort((a,b)=>bt[b]-bt[a])[0];
   return {...m,bb:m.manual||!bb?true:hit.length>0,tour:(done[m.pair+"|"+m.day]&&done[m.pair+"|"+m.day].tournament)||btour||Object.keys(m.tc).sort((a,b)=>m.tc[b]-m.tc[a])[0]||""};}).sort((a,b)=>String(a.start).localeCompare(String(b.start)));},[rows,day,done,bb,tlv]);
 useEffect(()=>{RS_TOURS=[...new Set([...(RS_TOURS||[]),...(rows||[]).map(r=>r.tournament).filter(Boolean),...Object.values(done).map(x=>x.tournament).filter(Boolean)])].sort();},[rows,done]);
 useEffect(()=>{if(!focusM||!rows)return;const T=(focusM.teams||[]).map(teamKey).filter(Boolean);
  // les 2 équipes doivent correspondre (avant : une seule suffisait parfois → « GamerLegion vs CyberHero » ouvrait « BetBoom vs GamerLegion »)
  const ab=(sh,lg)=>sh.length>=2&&sh.length<=4&&lg.length>sh.length&&lg[0]===sh[0]&&new RegExp("^"+sh.split("").join(".*")).test(lg);   // « yes » ↔ « yellowsubmarine »
  const eq=(k,t)=>k===t||(Math.min(k.length,t.length)>=4&&(k.includes(t)||t.includes(k)))||ab(k,t)||ab(t,k);
  const hit=(matches||[]).find(m=>{const K=Object.keys(m.teams||{});return T.length>=2&&T.every(t=>K.some(k=>eq(k,t)))&&K.every(k=>T.some(t=>eq(k,t)));});
  if(hit){setSel(hit);setFocusM(null);window.__openResult=null;return;}
  // pas encore trouvé : les matchs du jour chargent peut-être encore → on réessaie, puis on tente la veille / le lendemain, puis on abandonne
  const age=Date.now()-(focusM.t||0);const sh=n=>{const d=new Date(focusM.day+"T12:00:00");d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
  if(age>2500&&!focusM.tried){setFocusM(f=>({...f,tried:1,t:Date.now()}));setDay(sh(-1));}
  else if(age>2500&&focusM.tried===1){setFocusM(f=>({...f,tried:2,t:Date.now()}));setDay(sh(1));}
  else if(age>2500&&focusM.tried===2){const tm=focusM.teams||[];setDay(focusM.day);
   if(tm.length>=2){const st=focusM.start||focusM.day+"T12:00:00";setSel({manual:true,pair:rsPair(tm[0],tm[1]),key:rsPair(tm[0],tm[1])+"|"+focusM.day,day:focusM.day,t:rsTs(st)||Date.now(),game:focusM.game||"CS2",start:st,teams:{[teamKey(tm[0])]:tm[0],[teamKey(tm[1])]:tm[1]},players:{},tc:{},tour:"",bb:true});}
   setFocusM(null);window.__openResult=null;}
  else{const id=setTimeout(()=>setFocusM(f=>f?{...f}:f),700);return()=>clearTimeout(id);}},[focusM,matches,rows,day]);
 // marchés spéciaux Betby (« Aurora/PARIVISION vs GL/DO KONCA », « Props 1 », « Winner »…) : ce ne sont pas des matchs
 const isFake=m=>{const T=m.teams||{};const nm=(Array.isArray(T)?T:[...Object.keys(T),...Object.values(T).filter(v=>typeof v==="string")]).join(" ")+" "+String(m.pair||"").replace(/~/g," ");const t=nm+" "+String(m.name||m.match||"");return /\//.test(nm)||/\b(props?\s*\d|winner|outright)\b/i.test(t);};
 const myDay=useMemo(()=>(bets||[]).filter(b=>{const k=toDateKey(b.datetime);return k===day;}),[bets,day]);
 const mine=m=>myDay.some(b=>m.players&&m.players[cutNorm(b.player)]);
 const shownM=useMemo(()=>matches.filter(m=>(m.bb||mine(m))&&!isFake(m)),[matches,myDay]);
 const unassigned=useMemo(()=>myDay.filter(b=>!shownM.some(m=>m.players&&m.players[cutNorm(b.player)])),[myDay,shownM]);
 useEffect(()=>{if(rows)setCnt(c=>({...c,[day]:{n:shownM.length,d:shownM.filter(m=>done[m.key]&&done[m.key].score1!=null).length}}));},[shownM,done]);
 // « ! » : match de tournoi terminé (début + 3 h passé) sans résultat, sur les 7 derniers jours, posé sur le bon jour
 const [todo,setTodo]=useState({});
 useEffect(()=>{let off=false;(async()=>{try{const from=rsDay(new Date(Date.now()-60*864e5));const to=rsDay(new Date(Date.now()+864e5));
  const r=await cloudDb("cut_history?source=eq.pp&start=gte."+from+"&start=lt."+to+"&tournament=not.is.null&select=player,game,team,match,start,tournament&limit=8000");
  const mr=await cloudDb("match_results?day=gte."+from+"&select=key,score1").catch(()=>[]);const okK=new Set((mr||[]).filter(x=>x.score1!=null).map(x=>x.key));
  const cl=[];(r||[]).forEach(x=>{const A=rsClean(x.team),B=rsClean(x.match);if(!A||!B||/[\/+&]/.test(String(x.player||"")+A+B)||/\b(props?\s*\d|winner|outright|combo)\b/i.test(A+" "+B)||teamKey(A)===teamKey(B))return;
   const t=rsTs(x.start);if(isNaN(t)||t>Date.now()-3*3600e3)return;const pr=rsPair(A,B);let o=cl.find(c=>c.pair===pr&&Math.abs(c.t-t)<8*3600e3);if(!o){o={pair:pr,t,A,B,g:GNORM(x.game),tour:x.tournament};cl.push(o);}if(t>o.t)o.t=t;});
  const T={},TL=[];cl.forEach(o=>{const d=rsDay(new Date(o.t));const k=o.pair+"|"+d;const near=[-1,0,1].some(n=>okK.has(o.pair+"|"+rsDay(new Date(new Date(d+"T12:00:00").getTime()+n*864e5))));if(!near){T[d]=(T[d]||0)+1;TL.push({...o,d});}});
  if(!off){setTodo(T);setTodoL(TL);}}catch(e){}})();return()=>{off=true;};},[sel,Object.keys(done||{}).length]);
 const [calO,setCalO]=useState(false);const [todoL,setTodoL]=useState([]);const [dotaO,setDotaO]=useState(false);const [dotaT,setDotaT]=useState("");const [odTxt,setOdTxt]=useState({});
 const todoOld=Object.entries(todo).filter(([d])=>d<days[0]).reduce((a,[,n])=>a+n,0);
 const L=(t,g,s=24)=>{const u=findLogo(idx,t,g);return u?<img src={u} alt="" style={{width:s,height:s,objectFit:"contain",flexShrink:0}}/>:<span style={{width:s,height:s,borderRadius:3,background:teamColors(t)[0],color:"#14181E",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:s>30?13:9,fontWeight:800,flexShrink:0}}>{teamAbbr(t).slice(0,3)}</span>;};
 return(<div className={"rs"+(sel&&GNORM(sel.game)==="Valorant"?" val":"")+(sel&&GNORM(sel.game)==="LoL"?" lx":"")+(sel&&GNORM(sel.game)==="Dota2"?" dota":"")}><style>{RS_CSS}</style>
  {sel?<ResultForm m={sel} allPlayers={allPlayers} clubs={clubL[GNORM(sel.game)]||[]} tours={tours[GNORM(sel.game)]||[]} L={L} bets={bets} setBets={setBets} onClose={()=>{setSel(null);load();}}/>:<>
  <div className="days"><button aria-label="Jour précédent" title={todoOld?todoOld+" match(s) de tournoi sans résultat plus tôt":undefined} onClick={()=>{const old=Object.keys(todo).filter(d=>d<days[0]).sort().pop();if(old&&day<=days[0]===false)setDay(old);else setDay(d=>rsDay(new Date(new Date(d+"T12:00:00Z").getTime()-864e5)));}} style={{flex:"0 0 40px",position:"relative"}}>‹{todoOld?<span style={{position:"absolute",top:4,right:4,width:14,height:14,borderRadius:7,background:"#EF4444",color:"#fff",fontSize:10,fontWeight:900,lineHeight:"14px"}}>!</span>:null}</button>{days.map((d,i)=>{const c=cnt[d];return <button key={d} aria-pressed={d===day} onClick={()=>setDay(d)} style={{position:"relative"}}>{todo[d]?<span title={todo[d]+" match(s) de tournoi sans résultat"} style={{position:"absolute",top:4,right:6,minWidth:16,height:16,borderRadius:8,background:"#EF4444",color:"#fff",fontSize:11,fontWeight:900,lineHeight:"16px",textAlign:"center",padding:"0 3px"}}>!</span>:null}{i===2?"Aujourd'hui":i===1?"Hier":i===3?"Demain":new Date(d+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric"})}<small>{i>2?(c?c.n+" à venir":"à venir"):c?c.d+"/"+c.n+" saisis":" "}</small></button>;})}</div>
  {!days.includes(day)&&<div style={{fontSize:12.5,color:"var(--sf)",textAlign:"center"}}>{new Date(day+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}</div>}
  {!rows&&<div style={{fontSize:12,color:"var(--dm)"}}>…</div>}
  <div style={{display:"flex",alignItems:"center",gap:8,margin:"0 0 8px",flexWrap:"wrap"}}><button onClick={()=>setDotaO(v=>!v)} aria-expanded={dotaO} style={{height:32,padding:"0 12px",border:"1px solid var(--ln)",borderRadius:4,background:dotaO?"var(--pn)":"transparent",color:"var(--fg)",fontSize:12.5,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:6}}><GameLogo game="Dota2" size={14}/>Dota · par équipe</button><button onClick={()=>setCalO(v=>!v)} aria-expanded={calO} style={{height:32,padding:"0 12px",border:"1px solid var(--ln)",borderRadius:4,background:calO?"var(--pn)":"transparent",color:"var(--fg)",fontSize:12.5,fontWeight:700,cursor:"pointer"}}>Calendrier{Object.values(todo).reduce((a,n)=>a+n,0)?" · "+Object.values(todo).reduce((a,n)=>a+n,0)+" à saisir":""}</button><button onClick={()=>setNewM(v=>v?null:{game:"CS2",a:"",b:"",tour:((tours.CS2||[])[0])||""})} style={{height:32,padding:"0 12px",border:"1px solid var(--ln)",borderRadius:2,background:newM?"rgba(96,165,250,.15)":"transparent",color:"var(--sf)",fontWeight:700,fontSize:12.5,cursor:"pointer"}}>{newM?"Annuler":"+ Match"}</button>{rows&&matches.length>0&&<><button onClick={()=>setTEdit(v=>!v)} aria-pressed={tEdit} style={{height:32,padding:"0 12px",border:"1px solid "+(tEdit?"#60A5FA":"var(--ln)"),borderRadius:2,background:tEdit?"rgba(96,165,250,.15)":"transparent",color:tEdit?"#fff":"var(--sf)",fontWeight:700,fontSize:12.5,cursor:"pointer"}}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><PI n={tEdit?"check":"trophy"}/>{tEdit?"OK":"Tournois"}</span></button></>}</div>
  {dotaO&&(()=>{const L=todoL.filter(x=>x.g==="Dota2");const teams=[...new Set(L.flatMap(x=>[x.A,x.B]))].sort((a,b)=>a.localeCompare(b));
   const M=L.filter(x=>!dotaT||teamKey(x.A)===teamKey(dotaT)||teamKey(x.B)===teamKey(dotaT)).sort((a,b)=>b.t-a.t);
   const Lg=t=>{const u=teamLogoOf(t,"Dota2");return u?<img src={u} alt="" style={{width:22,height:22,objectFit:"contain"}}/>:<span style={{width:22,height:22,borderRadius:4,background:"#1f2937",color:"#9ca3af",fontSize:8,fontWeight:900,display:"inline-flex",alignItems:"center",justifyContent:"center"}}>{teamAbbr(t)}</span>;};
   return <div style={{border:"1px solid rgba(30,159,90,.45)",borderRadius:8,background:"var(--pn)",padding:12,margin:"0 0 10px",display:"flex",flexDirection:"column",gap:10}}>
    <div style={{display:"flex",alignItems:"center",gap:8}}><GameLogo game="Dota2" size={20}/><b style={{fontSize:15,color:"var(--fg)"}}>Dota · matchs à saisir</b><span style={{marginLeft:"auto",fontSize:13,fontWeight:900,color:M.length?"#F87171":"#22C55E"}}>{M.length}</span></div>
    <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:2}}>{["",...teams].map(t=><button key={t||"all"} onClick={()=>setDotaT(t)} aria-pressed={dotaT===t} style={{flexShrink:0,height:30,padding:"0 10px",borderRadius:15,border:"1px solid "+(dotaT===t?"#1E9F5A":"var(--ln)"),background:dotaT===t?"rgba(30,159,90,.2)":"transparent",color:dotaT===t?"#fff":"var(--sf)",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>{t||"Toutes"}</button>)}</div>
    {!M.length&&<div style={{fontSize:13,color:"#22C55E",fontWeight:700,padding:"6px 0"}}>✓ Tous les matchs Dota sont saisis</div>}
    {M.map(x=>{const k=x.pair+"|"+x.d;const v=(odTxt[k]||"").trim();const n=new Set((v.match(/matches\/(\d{8,12})|(?:^|\D)(\d{9,12})(?!\d)/g)||[])).size;return <div key={k} style={{border:"1px solid var(--ln)",borderRadius:6,padding:10,background:"var(--rw)"}}>
     <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto minmax(0,1fr)",alignItems:"center",gap:8}}>
      <span style={{display:"flex",alignItems:"center",gap:6,minWidth:0}}>{Lg(x.A)}<b style={{fontSize:13.5,color:"var(--fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{x.A}</b></span>
      <span style={{fontSize:11,color:"var(--dm)",fontWeight:700}}>vs</span>
      <span style={{display:"flex",alignItems:"center",gap:6,minWidth:0,justifyContent:"flex-end"}}><b style={{fontSize:13.5,color:"var(--fg)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{x.B}</b>{Lg(x.B)}</span></div>
     <div style={{fontSize:11.5,color:"var(--dm)",margin:"4px 0 8px",textAlign:"center"}}>{new Date(x.t).toLocaleDateString("fr-CA",{weekday:"short",day:"numeric",month:"short"})} · {new Date(x.t).toLocaleTimeString("fr-CA",{hour:"2-digit",minute:"2-digit"})}{x.tour?" · "+x.tour:""}</div>
     <textarea value={odTxt[k]||""} onChange={e=>setOdTxt(o=>({...o,[k]:e.target.value}))} placeholder="Liens OpenDota des games (1 par ligne, dans l'ordre)" aria-label={"Liens OpenDota "+x.A+" vs "+x.B} rows={2} style={{width:"100%",boxSizing:"border-box",background:"#0b1120",color:"#fff",border:"1px solid var(--ln)",borderRadius:4,fontSize:16,padding:8,resize:"vertical"}}/>
     <button disabled={!v} onClick={()=>{window.__odAuto={pair:x.pair,text:odTxt[k]};setDotaO(false);setDay(x.d);setFocusM({teams:[x.A,x.B],day:x.d,start:new Date(x.t).toISOString(),game:"Dota2",t:Date.now()});}}
      style={{marginTop:6,width:"100%",height:40,border:"none",borderRadius:4,background:v?"#1E9F5A":"#374151",color:"#fff",fontWeight:800,fontSize:14,cursor:v?"pointer":"default"}}>{v?"Remplir "+(n||"")+(n?" game"+(n>1?"s":""):"")+" →":"Colle les liens pour remplir"}</button></div>;})}
   </div>;})()}
  {calO&&(()=>{const end=new Date(rsDay(new Date())+"T12:00:00");const start=new Date(end.getTime()-34*864e5);start.setDate(start.getDate()-((start.getDay()+6)%7));
   const cells=[];for(let d=new Date(start);d<=new Date(end.getTime()+2*864e5);d=new Date(d.getTime()+864e5))cells.push(rsDay(d));
   return <div style={{border:"1px solid var(--ln)",borderRadius:6,background:"var(--pn)",padding:10,margin:"0 0 10px"}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:4,fontSize:10.5,color:"var(--dm)",fontWeight:700,textAlign:"center",marginBottom:4}}>{["L","M","M","J","V","S","D"].map((x,i)=><span key={i}>{x}</span>)}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:4}}>{cells.map(d=>{const n=todo[d]||0;const on=d===day;const fut=d>rsDay(new Date());
     return <button key={d} onClick={()=>{setDay(d);setCalO(false);}} aria-label={new Date(d+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})+(n?" · "+n+" à saisir":"")} style={{height:44,borderRadius:6,border:"1px solid "+(on?"#60A5FA":"var(--ln)"),background:on?"rgba(96,165,250,.18)":n?"rgba(239,68,68,.12)":"transparent",color:fut?"var(--dm)":"var(--fg)",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:1,padding:0}}>
      <span style={{fontSize:13,fontWeight:800}}>{Number(d.slice(8))}</span>{n?<span style={{fontSize:10,fontWeight:900,color:"#F87171"}}>{n}</span>:<span style={{fontSize:10,color:"transparent"}}>·</span>}</button>;})}</div>
</div>;})()}
  {newM&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:8,padding:10,margin:"0 0 10px",border:"1px solid var(--ln)",borderRadius:4,background:"var(--pn)"}}>
   <datalist id="rs-teams">{[...new Set(Object.values(allPlayers||{}).filter(p=>p&&p.team&&GNORM(p.game)===newM.game).map(p=>p.team))].sort().map(t=><option key={t} value={t}/>)}</datalist>
   <select value={newM.game} onChange={e=>setNewM(o=>({...o,a:"",b:"",ax:0,bx:0,game:e.target.value,tour:((tours[e.target.value]||[])[0])||""}))} aria-label="Jeu" style={{height:34,background:"var(--rw)",color:"var(--fg)",border:"1px solid var(--ln)",borderRadius:2}}>{["CS2","Valorant","LoL","Dota2"].map(x=><option key={x}>{x}</option>)}</select>
   {["a","b"].map((f,ix)=>{const teams=[...new Set([...Object.values(allPlayers||{}).filter(p=>p&&p.team&&GNORM(p.game)===newM.game).map(p=>p.team),...Object.keys(teamLogos||{}).filter(k=>k.includes("__")&&GNORM(k.split("__")[1])===newM.game).map(k=>k.split("__")[0])])].filter(t=>t&&t!==newM[ix?"a":"b"]).sort((x,y)=>x.localeCompare(y));const other=newM[f+"x"];
    return other?<input key={f} autoFocus value={newM[f]} onChange={e=>setNewM(o=>({...o,[f]:e.target.value}))} placeholder={"Équipe "+(ix+1)} aria-label={"Équipe "+(ix+1)} style={{height:34,background:"var(--rw)",color:"var(--fg)",border:"1px solid var(--ln)",borderRadius:2,padding:"0 8px"}}/>
     :<select key={f} value={newM[f]} onChange={e=>{const v=e.target.value;setNewM(o=>v==="__autre"?{...o,[f]:"",[f+"x"]:1}:{...o,[f]:v});}} aria-label={"Équipe "+(ix+1)} style={{height:34,background:"var(--rw)",color:newM[f]?"var(--fg)":"var(--dm)",border:"1px solid var(--ln)",borderRadius:2}}><option value="">{"Équipe "+(ix+1)}</option>{teams.map(t=><option key={t} value={t}>{t}</option>)}<option value="__autre">Autre…</option></select>;})}
   <select value={newM.tour} onChange={e=>setNewM(o=>({...o,tour:e.target.value}))} aria-label="Tournoi" style={{height:34,background:"var(--rw)",color:"var(--fg)",border:"1px solid var(--ln)",borderRadius:2}}><option value="">Sans tournoi</option>{(tours[newM.game]||[]).map(t=><option key={t}>{t}</option>)}</select>
   <button disabled={!newM.a.trim()||!newM.b.trim()} onClick={async()=>{const A=newM.a.trim(),B=newM.b.trim();const key=rsPair(A,B)+"|"+day;try{await cloudDb("match_results?on_conflict=key",{method:"POST",body:[{key,game:newM.game,day,team1:A,team2:B,tournament:newM.tour||null,updated_at:new Date().toISOString()}],prefer:"resolution=merge-duplicates"});setNewM(null);load();}catch(e){setTErr("Erreur : "+String(e.message||e).slice(0,80));}}} className="go" style={{height:34}}>Créer</button></div>}
  {tErr&&<div role="alert" style={{fontSize:12.5,color:"#FCA5A5",margin:"0 0 8px"}}>{tErr}</div>}
  {(()=>{const GO={CS2:0,Valorant:1,LoL:2,Dota2:3};const by={};shownM.forEach(m=>{const k=GNORM(m.game)+"|"+(m.tour||"Autres");(by[k]=by[k]||[]).push(m);});
   return Object.entries(by).sort((a,b)=>{const [ga,ta]=a[0].split("|"),[gb,tb]=b[0].split("|");return (GO[ga]??9)-(GO[gb]??9)||(ta==="Autres")-(tb==="Autres")||ta.localeCompare(tb);}).map(([k,l])=>{const t=k.split("|").slice(1).join("|");return(
   <section className="evt" key={k}><div className="evt-h"><span style={{width:18,height:18,borderRadius:4,overflow:"hidden",flexShrink:0}}><GameLogo game={GNORM(l[0].game)} size={18}/></span>{t}<span className="c">{l.filter(m=>done[m.key]&&done[m.key].score1!=null).length}/{l.length}</span></div>
    {l.map(m=>{const [A,B]=Object.values(m.teams);const r=done[m.key]&&done[m.key].score1!=null?done[m.key]:null;const s1=r?(teamKey(r.team1)===teamKey(A)?r.score1:r.score2):null,s2=r?(teamKey(r.team1)===teamKey(A)?r.score2:r.score1):null;
     const tt=new Date(m.start);const hh=isNaN(tt)?"":tt.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
     if(tEdit){const opts=[...new Set([...(tours[GNORM(m.game)]||[]),...(m.tour?[m.tour]:[])])];return <div key={m.key} className="res" style={{cursor:"default"}}><span className="tm">{hh}</span><span className="t1">{L(A,m.game)}<span>{teamAbbr(A)} – {teamAbbr(B)}</span></span>
      <select value={m.tour||""} onChange={e=>setTourOf(m,A,B,e.target.value)} aria-label={"Tournoi de "+A+" vs "+B} style={{gridColumn:"3 / span 3",height:32,background:"var(--rw)",color:"var(--fg)",border:"1px solid var(--ln)",borderRadius:2,fontSize:13,padding:"0 6px",minWidth:0}}><option value="">Autres (sans tournoi)</option>{opts.map(t=><option key={t} value={t}>{t}</option>)}</select></div>;}
     return <button key={m.key} className="res" onClick={()=>setSel(m)}><span className="tm">{hh}</span><span className="t1"><span style={{position:"relative",display:"inline-flex",flexShrink:0}}>{L(A,m.game)}{!clubKnown(A,clubL[GNORM(m.game)]||[])&&<span title="Club non lié" className="nl dt">!</span>}</span><span>{A}</span></span>
      <span className="sc">{r?<><span className={s1>s2?"w":"l"}>{s1}</span><span className="p"> - </span><span className={s2>s1?"w":"l"}>{s2}</span></>:<span className="p">vs</span>}</span>
      <span className="t2"><span>{B}</span><span style={{position:"relative",display:"inline-flex",flexShrink:0}}>{L(B,m.game)}{!clubKnown(B,clubL[GNORM(m.game)]||[])&&<span title="Club non lié" className="nl dt">!</span>}</span></span><span style={{display:"inline-flex",alignItems:"center",gap:4,justifyContent:"flex-end"}}>{(()=>{const mm=mpOf[m.key]||[];const nOT=mm.filter(x=>x.ot).length;const noMap=r&&["CS2","Valorant"].includes(GNORM(m.game))&&(mm.length===0||mm.some(x=>!x.map_name));
        const pk=new Set(Object.keys(m.players));const pend=!!lockB&&(bets||[]).some(b=>GNORM(b.game)===GNORM(m.game)&&pk.has(aliasOf(b.player))&&String(b.datetime||"").slice(0,10)===m.day&&!lockB.has(String(b.id)));
        const gg=GNORM(m.game);const site=gg==="CS2"?["HLTV","https://www.hltv.org/search?query="+encodeURIComponent(A),"#2D6DA3"]:gg==="Valorant"?["VLR","https://www.vlr.gg/search/?q="+encodeURIComponent(A),"#E34A4A"]:gg==="Dota2"?["OPENDOTA","https://www.opendota.com/search?q="+encodeURIComponent(A),"linear-gradient(90deg,#1E9F5A,#2FB57D)"]:null;
        return <>{site&&<span role="link" tabIndex={0} title={"Ouvrir sur "+site[0]} onClick={e=>{e.stopPropagation();window.open(site[1],"_blank","noopener");}} style={{font:"900 9px Inter,sans-serif",letterSpacing:.3,padding:"2px 5px",borderRadius:3,background:site[2],color:"#fff",cursor:"pointer"}}>{site[0]}</span>}{Array.from({length:nOT}).map((_,j)=><span key={j} style={{font:"800 10px Inter,sans-serif",background:"var(--ot)",color:"#2A1C05",padding:"1px 5px",borderRadius:3}}>OT</span>)}
         {noMap&&<span title="Carte non assignée" style={{width:16,height:16,borderRadius:"50%",background:"#E0533F",color:"#fff",font:"900 11px Inter,sans-serif",display:"inline-flex",alignItems:"center",justifyContent:"center"}}>!</span>}
         {pend&&<span title="Paris pas verrouillés" style={{width:16,height:16,borderRadius:"50%",background:"#3B82F6",color:"#fff",font:"900 11px Inter,sans-serif",display:"inline-flex",alignItems:"center",justifyContent:"center"}}>!</span>}
         {(()=>{let S={};try{S=JSON.parse(localStorage.getItem("v7_res_incomplete")||"{}");}catch(e){}const mi=S[m.key];return mi?<span title={"Scoreboard manquant : map "+mi.join(", ")} style={{width:16,height:16,borderRadius:"50%",background:"#F59E0B",color:"#1a1000",font:"900 11px Inter,sans-serif",display:"inline-flex",alignItems:"center",justifyContent:"center"}}>!</span>:null;})()}</>;})()}{r?<span className="ok" aria-label="Saisi">✓</span>:null}</span></button>;})}</section>);});})()}
  {rows&&unassigned.length>0&&<section className="evt"><div className="evt-h"><span style={{width:8,height:8,borderRadius:"50%",background:"#F59E0B",flexShrink:0}}/>Non attribués<span style={{marginLeft:"auto",fontSize:12,color:"var(--dm)"}}>{unassigned.length}</span></div>
   {["CS2","Valorant","LoL","Dota2"].map(g=>{const L=unassigned.filter(b=>GNORM(b.game)===g);return L.length?<div key={g}>{L.map(b=><div key={b.id} style={{display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderTop:"1px solid var(--ln)",fontSize:13}}>
    <GameLogo game={g} size={16}/><b style={{color:"var(--fg)"}}>{b.player}</b><span style={{color:"var(--dm)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.mapTag||""} · {b.description||""}</span>
    <span style={{marginLeft:"auto",color:"var(--dm)",fontSize:12,flexShrink:0}}>{b.datetime?new Date(b.datetime).toLocaleTimeString("fr-CA",{hour:"2-digit",minute:"2-digit"}):""}</span></div>)}</div>:null;})}
</section>}
  {rows&&!shownM.length&&<div style={{fontSize:12.5,color:"var(--dm)",textAlign:"center",padding:12}}>Aucun match avec des props Betby</div>}</>}
 </div>);
}
export function HltvMapsPaste({pool,A,B,onApply,onVetos,vetos}){const [v,setV]=useState("");const [msg,setMsg]=useState("");const [ok,setOk]=useState(false);
 const go=(t,html)=>{let r=parseHltvMaps(t,pool,A,B);const ve=parseVetos(t,pool,A,B);
  if(html&&(!r.length||r.some(x=>x.a===""))){const h=parseHltvHtml(html,pool,A,B);if(h.length){const P={};r.forEach(x=>{if(x.pick)P[x.name]=x.pick;});ve.forEach(v=>{if(v.act==="pick"&&v.team)P[v.map]=v.team;if(v.act==="decider")P[v.map]="Decider";});r=h.map(x=>({...x,pick:P[x.name]||x.pick}));}}
  if(!r.length&&ve.length){r=ve.filter(x=>x.act!=="ban").map(x=>({name:x.map,a:"",b:"",pick:x.act==="decider"?"Decider":x.team||""}));}
  if(ve.length)onVetos&&onVetos(ve);
  if(!r.length&&ve.length){setOk(true);setMsg("Vetos enregistrés ✓ Maps : "+ve.filter(x=>x.act!=="ban").map(x=>x.map).join(", "));return;}
  if(!r.length){setOk(false);setMsg("Aucune map reconnue. Équipes : « "+A+" » / « "+B+" ». Texte lu ("+String(t).length+" car.) : « "+String(t).replace(/\s+/g," ").slice(0,160)+"… »");return;}onApply(r);const noSc=r.some(x=>x.a===""||x.b==="");setOk(!noSc);setMsg(noSc?"Maps et picks OK, mais scores pas lus. Texte reçu : « "+String(t).replace(/\s+/g," ").slice(0,220)+"… » (envoie-moi ce message)":r.length+" map"+(r.length>1?"s":"")+" remplie"+(r.length>1?"s":"")+" ✓  "+r.map(x=>x.name+" "+x.a+"-"+x.b).join(" · "));if(!noSc)setV("");};
 return <div style={{margin:"8px 0 12px"}}>
  <textarea value={v} onChange={e=>setV(e.target.value)} onPaste={e=>{const t=e.clipboardData&&(e.clipboardData.getData("text/plain")||e.clipboardData.getData("text"));const h=e.clipboardData&&e.clipboardData.getData("text/html");if(t||h){e.preventDefault();setV(t||"");go(t||"",h);}}} rows={3} placeholder="Colle les maps ici" aria-label="Coller les maps HLTV" style={{width:"100%",padding:"18px 14px",borderRadius:12,background:"rgba(124,108,255,.07)",color:"inherit",border:"2px dashed rgba(165,155,255,.55)",fontSize:16,fontWeight:600,textAlign:"center",fontFamily:"inherit",boxSizing:"border-box",minHeight:84,resize:"vertical"}}/>
  {v&&<button type="button" className="sb" style={{marginTop:6,width:"100%",height:40,fontSize:14,fontWeight:800}} onClick={()=>go(v)}>Remplir les maps</button>}
  {msg&&<div style={{marginTop:6,fontSize:13,fontWeight:700,color:ok?"#4ADE80":"#FBBF24"}}>{msg}</div>}
  {false&&Array.isArray(vetos)&&vetos.length>0&&<div style={{marginTop:10,display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
   {vetos.map((x,k)=>{const c=x.act==="pick"?"#4ADE80":x.act==="ban"?"#F87171":"#FBBF24";return <div key={k} style={{display:"flex",alignItems:"center",gap:7,padding:"8px 10px",borderRadius:10,background:c+"14",border:"1px solid "+c+"40",fontSize:13,gridColumn:x.act==="decider"?"1 / -1":undefined}}>
    <span style={{fontSize:10.5,fontWeight:800,color:c,minWidth:52}}>{x.act==="pick"?"PICK":x.act==="ban"?"BAN":"DECIDER"}</span><b style={{flex:1}}>{x.map}</b><span style={{color:"var(--dm)",fontSize:12,fontWeight:700}}>{x.team?teamAbbr(x.team):""}</span></div>;})}
  </div>}
 </div>;}
export function ScorePaste({known=null,onDur=null,i,roster,A,B,setP,hsOn,locked,onExtra,onMiss,onWin,onUnknown,onTeamStats,dota=false,srcName="",filled=false}){const [st,setSt]=useState("");const [odId,setOdId]=useState("");const [odBusy,setOdBusy]=useState(false);
 // un ID, un lien, ou la page « série » OpenDota collée (Game 1 #…, Game 2 #…) → chaque game dans l'ordre
 const odIds=t=>{const s=String(t||"");const L=[...s.matchAll(/matches\/(\d{8,12})/g)].map(m=>m[1]);const ids=L.length?L:[...s.matchAll(/(?:^|[^\d])(\d{9,12})(?!\d)/g)].map(m=>m[1]);return [...new Set(ids)];};
 useEffect(()=>{const q=window.__odAuto;const nR=Object.values(roster||{}).reduce((t,x)=>t+Object.keys(x||{}).length,0);if(dota&&i===0&&q&&q.pair===rsPair(A,B)&&nR>0){window.__odAuto=null;setOdId(q.text);loadOD(q.text);}},[roster]);
 const loadOD=async(src)=>{const ids=odIds(src!=null?src:odId);if(!ids.length){setSt("Mets l'ID du match (ex. 8088267544), le lien, ou colle la page de la série OpenDota");return;}setOdBusy(true);
  const rep=[];for(let j=0;j<ids.length;j++){const ii=i+j;setSt("Lecture OpenDota… game "+(ii+1));
   try{const r=await fetchOpenDota(ids[j],roster,A,B);let n=0;Object.entries(r.out).forEach(([k,v])=>{if(k.startsWith("?"))return;n++;setP(ii,k,"k",v.k);setP(ii,k,"d",v.d);setP(ii,k,"as",v.as);if(v.c)setP(ii,k,"c",v.c);});
    if(onWin)onWin(ii,r.win,r.kills,r.radiant,ids.length);if(onDur&&r.dur)onDur(ii,r.dur);if(onUnknown)onUnknown(ii,Object.entries(r.out).filter(([k])=>k.startsWith("?")).map(([k,v])=>({...v,id:k})));
    const u=Object.keys(r.out).length-n;rep.push("G"+(ii+1)+" ✓ "+(r.kills?Object.values(r.kills).join("-"):"")+(u?" ("+u+" à attribuer)":""));}
   catch(e){rep.push("G"+(ii+1)+" : "+(e.message||e));}}
  setSt((ids.length>1?"✓ Série : ":"✓ OpenDota : ")+rep.join(" · "));setOdBusy(false);};const [txt,setTxt]=useState("");const [again,setAgain]=useState(false);
 const total=Object.keys(roster[A]).length+Object.keys(roster[B]).length;
 const apply=(t0,ii=i)=>{
  // Liquipedia : le bloc « Team Stats » (4/19/12, 19/4/61…) ne doit jamais être lu comme un joueur → joueurs lus à partir de « Player Performance »
  const tsTxt=t0;const t=/Player Performance/i.test(t0)?t0.slice(t0.search(/Player Performance/i)):t0;
  if(ii===i&&isDotabuff(t)){const gs=dotaGames(t);if(gs.length>1){gs.forEach((g,j)=>apply(g.text,i+j));setSt("✓ "+gs.length+" games remplies (games "+(i+1)+" à "+(i+gs.length)+") — vérifie les chiffres");return;}}
  if(isDotabuff(t)&&onWin){const w=dotaGames(t)[0].win;const sc=dbScore(t);const Ls=String(t).split(/\r?\n/);const hd=[];Ls.forEach((l,j)=>{if(/^Hero\tR\tL\tPlayer/.test(l))hd.push(dbTeam(Ls[j-1],A,B));});
   if(hd.length===2&&!hd[0]&&hd[1])hd[0]=hd[1]===A?B:A;if(hd.length===2&&!hd[1]&&hd[0])hd[1]=hd[0]===A?B:A;
   const kills=sc&&hd[0]&&hd[1]?{[hd[0]]:sc.l,[hd[1]]:sc.r}:null;onWin(ii,w,kills);}
  if(isOpenDota(t)){const md=odMeta(t,A,B);if(onWin&&(md.win||md.kills))onWin(ii,md.win,md.kills);if(onUnknown){const d=parseOpenDota(t,roster,A,B);onUnknown(ii,Object.entries(d).filter(([k])=>k.startsWith("?")).map(([k,v])=>({...v,id:k})));}}
  if(isDotabuff(t)&&onUnknown){const d=parseDotabuff(t,roster,A,B);onUnknown(ii,Object.entries(d).filter(([k])=>k.startsWith("?")).map(([k,v])=>({...v,id:k})));}
  if(onDur){const dm=String(t).match(/(?:^|[\s>])(\d{2}):(\d{2})(?=\s|$)/m);if(dm&&+dm[1]>=10&&+dm[1]<=90)onDur(ii,(+dm[1])*60+(+dm[2]));}const r=parseBoard(t,roster,A,B);let TK=null,RN="",addN=0;
  // tableau structuré reconnu (Liquipedia / vlr / HLTV) → il prime : nom exact, sans risque de prendre un autre endroit du texte
  {const rows0=boardRows(t);if(rows0.length>=4){const nm=k=>cutNorm(roster[A][k]||roster[B][k]);const all=[A,B].flatMap(tt=>Object.keys(roster[tt]));const taken=new Set();
   const pick=(k,f)=>rows0.find(x=>!taken.has(x)&&f(x,k));
   // on se fie au collage : nom identique, ou pseudo relié à la main avec le ⚙ (jamais pour un nom qui est déjà un vrai joueur)
   const tests=[(x,k)=>x.k===k||x.k===nm(k),(x,k)=>BET_ALIAS[x.k]===k&&!(known&&known.has(x.k))];
   const got={};tests.forEach(f=>all.forEach(k=>{if(got[k])return;const x=pick(k,f);if(x){taken.add(x);got[k]=x;}}));TK=new Set([...taken].map(x=>x.name+"|"+x.kills));
   if(Object.keys(got).length<3){TK=null;RN=rows0.slice(0,4).map(x=>x.name).join(", ");}else all.forEach(k=>{if(got[k]){const x=got[k];r[k]={k:x.kills,h:x.hs!=null?x.hs:"",src:x.k===k?"":x.name,...(x.champ?{c:x.champ}:{}),...(x.adv?{adv:x.adv}:{})};}else delete r[k];});}}const bx=boardExtras(t,roster,A,B,known),ex=bx.extras;
  if(onTeamStats&&/Team Stats/i.test(tsTxt)){try{const ts=lolTeamStats(tsTxt);if(ts){const br=boardRows(t);const inT=k=>[A,B].find(tt=>Object.keys(roster[tt]||{}).some(z=>z===k));const c={};br.slice(0,5).forEach(x=>{const tt=inT(x.k);if(tt)c[tt]=(c[tt]||0)+1;});
   const first=Object.keys(c).sort((p,q)=>c[q]-c[p])[0]||A;const second=first===A?B:A;onTeamStats(ii,{[first]:ts.l,[second]:ts.r});}}catch(e){}}
  // LoL (Liquipedia) : un joueur du collage absent du match (ex. un support FA dans ta base) est ajouté à son équipe et rempli
  // équipe = celle des autres joueurs du même bloc (les 5 premiers / les 5 suivants)
  if(onExtra&&!bx.rows.length){try{const br=boardRows(t);if(br.length>=6){const inT=k=>[A,B].find(tt=>Object.keys(roster[tt]||{}).some(z=>z===k||(BET_ALIAS[k]&&z===BET_ALIAS[k])));
   const blk=[br.slice(0,5),br.slice(5,10)];const tm=blk.map(b=>{const c={};b.forEach(x=>{const tt=inT(x.k);if(tt)c[tt]=(c[tt]||0)+1;});return Object.keys(c).sort((p,q)=>c[q]-c[p])[0]||null;});
   if(tm[0]&&!tm[1])tm[1]=tm[0]===A?B:A;if(tm[1]&&!tm[0])tm[0]=tm[1]===A?B:A;
   const add=[];blk.forEach((b,bi)=>b.forEach(x=>{if(!inT(x.k)&&tm[bi])add.push({team:tm[bi],k:x.k,name:x.name,kills:x.kills,champ:x.champ,adv:x.adv});}));
   if(add.length){addN=add.length;onExtra(add);add.forEach(x=>{setP(ii,x.k,"k",x.kills);if(x.champ)setP(ii,x.k,"c",x.champ);if(x.adv)setP(ii,x.k,"adv",x.adv);});}}}catch(e){}}
  if(onExtra&&bx.rows.length){onExtra(ex,bx.present);bx.rows.forEach(x=>{const kk=Object.keys(roster[x.team]||{}).find(z=>z===x.k)||x.k;setP(ii,kk,"k",x.kills);if(hsOn)setP(ii,kk,"h",x.hs);});}const n=Math.max(Object.keys(r).length,bx.rows.length)+addN;const tot=Math.max(total+addN,n);Object.entries(r).forEach(([k,v])=>{setP(ii,k,"k",v.k);setP(ii,k,"src",v.src||"");if(v.pos)setP(ii,k,"pos",v.pos);if(v.c)setP(ii,k,"c",v.c);if(v.adv)setP(ii,k,"adv",v.adv);if(hsOn&&v.h!=="")setP(ii,k,"h",v.h);});
  {const got=new Set([...Object.keys(r),...bx.rows.map(x=>x.k)]);const all=[A,B].flatMap(tt=>Object.keys(roster[tt]));const nm=k=>cutNorm(roster[A][k]||roster[B][k]);
   const hit=(x,k)=>k===x.k||nm(k)===x.k||BET_ALIAS[x.k]===k||(x.k.length>=4&&k.startsWith(x.k))||(k.length>=4&&x.k.startsWith(k));
   const rows=boardRows(t);const used=new Set();
   all.forEach(k=>{if(!got.has(k))return;const x=rows.find(y=>!used.has(y)&&hit(y,k));if(x){used.add(x);if(x.adv)setP(ii,k,"adv",{...((r[k]&&r[k].adv)||{}),...x.adv});}});
   if(onMiss)onMiss(ii,TK?rows.filter(x=>!TK.has(x.name+"|"+x.kills)&&!bx.rows.some(y=>y.k===x.k)):rows.filter(x=>!used.has(x)&&!got.has(x.k)));}setSt(n?"✓ "+n+"/"+tot+" joueurs remplis":"Aucun joueur reconnu"+(RN?" (lu : "+RN+")":""));};
 const onPaste=async e=>{const it=[...(e.clipboardData&&e.clipboardData.items||[])].find(x=>x.type.startsWith("image/"));if(!it){const t=e.clipboardData&&e.clipboardData.getData("text/plain");if(t&&t.trim()){e.preventDefault();apply(t);setTxt("");setAgain(false);}return;}e.preventDefault();setSt("Lecture de l'image…");
  try{const T=await loadTess();const f=it.getAsFile();const url=URL.createObjectURL(f);const im=await new Promise((ok,ko)=>{const x=new Image();x.onload=()=>ok(x);x.onerror=()=>ko(new Error("image illisible"));x.src=url;});
   const cv=document.createElement("canvas");const z=im.width<1400?2:1;cv.width=im.width*z;cv.height=im.height*z;const cx=cv.getContext("2d");cx.drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(url);
   const px=cx.getImageData(0,0,cv.width,cv.height),d=px.data;let sum=0;for(let p=0;p<d.length;p+=4)sum+=d[p]*.3+d[p+1]*.59+d[p+2]*.11;const dark=sum/(d.length/4)<128;
   for(let p=0;p<d.length;p+=4){let g=d[p]*.3+d[p+1]*.59+d[p+2]*.11;if(dark)g=255-g;d[p]=d[p+1]=d[p+2]=g;}cx.putImageData(px,0,0);
   const {data}=await T.recognize(cv.toDataURL("image/png"),"eng");apply(data.text);setTxt("");}catch(err){setSt("Erreur : "+String(err.message||err).slice(0,60));}};
 if(locked)return <div style={{padding:"12px",borderBottom:"1px solid var(--ln)",fontSize:13,color:"var(--dm)",textAlign:"center"}}>Choisis la carte avant de coller</div>;
 if(filled&&!again)return <div style={{padding:"10px 12px",borderBottom:"1px solid var(--ln)",display:"flex",alignItems:"center",gap:10}}>
  <div style={{flex:1,display:"flex",alignItems:"center",gap:10,padding:"14px",borderRadius:12,background:"rgba(34,197,94,.12)",border:"2px solid rgba(34,197,94,.5)",fontSize:16,fontWeight:800,color:"#4ADE80"}}>✅ Collé{st&&<span style={{fontSize:12,fontWeight:600,color:"var(--dm)"}}>{st.replace(/^✓\s*/,"")}</span>}</div>
  <button type="button" onClick={()=>setAgain(true)} style={{height:48,padding:"0 12px",borderRadius:12,border:"1px solid var(--ln)",background:"transparent",color:"var(--dm)",fontWeight:700,fontSize:12.5,cursor:"pointer"}}>Recoller</button></div>;
 return <div style={{padding:"10px 12px",borderBottom:"1px solid var(--ln)"}}>
  {dota&&<div style={{display:"flex",gap:8,marginBottom:8}}><input value={odId} onChange={e=>setOdId(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")loadOD();}} inputMode="numeric" placeholder="ID du match (ex. 9088001992)" aria-label="ID du match Dota" style={{flex:1,minWidth:0,height:42,boxSizing:"border-box",background:"var(--rw)",color:"var(--fg)",border:"1px solid var(--ln)",borderRadius:10,padding:"0 12px",fontSize:14}}/>
   <button type="button" disabled={odBusy} onClick={()=>loadOD()} style={{height:42,padding:"0 14px",borderRadius:10,border:"none",background:"#E0301E",color:"#fff",fontWeight:800,fontSize:13.5,cursor:"pointer",whiteSpace:"nowrap"}}>{odBusy?"…":"Charger"}</button></div>}
  <textarea value={txt} onChange={e=>setTxt(e.target.value)} onPaste={onPaste} rows={3} placeholder={dota?"…ou colle la page OpenDota ici":"Colle le scoreboard "+(srcName||"")+" ici"} aria-label="Coller le scoreboard" style={{width:"100%",boxSizing:"border-box",background:"rgba(124,108,255,.07)",color:"var(--fg)",border:"2px dashed rgba(165,155,255,.55)",borderRadius:12,padding:"16px 14px",fontSize:16,fontWeight:600,textAlign:"center",resize:"vertical",minHeight:84}}/>
  <div style={{display:"flex",alignItems:"center",gap:8,marginTop:4}}><button className="go" onClick={()=>{apply(txt);setTxt("");setAgain(false);}} disabled={!txt.trim()}>Remplir</button><span style={{fontSize:12,color:st.startsWith("✓")?"var(--wn)":"var(--dm)"}}>{st}</span></div></div>;}
// Paris fictifs (Simulation) reliés à ce match + bouton pour en relier d'autres (noms d'équipe différents selon la source)
export function SimLinkBox({mk,m,G}){const [lk,setLk]=useState(null);const [open,setOpen]=useState(false);const [cand,setCand]=useState(null);const [busy,setBusy]=useState("");const [msg,setMsg]=useState("");
 const d0=new Date(m.day+"T12:00:00");const f=n=>{const d=new Date(d0);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
 const load=useCallback(async()=>{try{const r=await cloudDb("pot_bets?result_key=eq."+encodeURIComponent(mk)+"&select=key,result,profit&limit=2000");setLk(Array.isArray(r)?r:[]);}catch(e){setLk([]);}},[mk]);
 useEffect(()=>{load();},[load]);
 const openList=async()=>{setOpen(true);setCand(null);try{const r=await cloudDb("pot_bets?day=gte."+f(-1)+"&day=lte."+f(1)+"&select=key,match,day,game,result_key,result&limit=5000");
  const g={};(Array.isArray(r)?r:[]).filter(x=>GNORM(x.game||G)===G&&x.result_key!==mk&&!/[+&\/]/.test(String(x.match||""))).forEach(x=>{const k=String(x.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").trim()+"|"+x.day;(g[k]=g[k]||{name:k.split("|")[0],day:x.day,keys:[],other:0,pend:0}).keys.push(x.key);if(x.result_key)g[k].other++;if(!x.result)g[k].pend++;});
  setCand(Object.values(g).sort((a,b)=>b.pend-a.pend||b.keys.length-a.keys.length));}catch(e){setCand([]);}};
 const linkG=async c=>{setBusy(c.name);setMsg("");try{const ex=await cloudDb("match_results?key=eq."+encodeURIComponent(mk)+"&select=key").catch(()=>[]);if(!Array.isArray(ex)||!ex.length){setMsg("Enregistre d'abord le match (bouton plus bas), puis relie les paris.");setBusy("");return;}
  for(let i=0;i<c.keys.length;i+=60)await cloudDb("pot_bets?key=in.("+c.keys.slice(i,i+60).map(k=>encodeURIComponent('"'+String(k).replace(/"/g,'\\"')+'"')).join(",")+")",{method:"PATCH",prefer:"return=minimal",body:{result_key:mk}});
  await cloudDb("rpc/pot_resettle",{method:"POST",body:{d:m.day}}).catch(()=>{});setMsg("✓ "+c.keys.length+" paris de « "+c.name+" » reliés à ce match");setOpen(false);load();}catch(e){setMsg("Lien impossible : "+String(e.message||e).slice(0,120));}setBusy("");};
 const n=(lk||[]).length,ok=(lk||[]).filter(x=>x.result).length,u=(lk||[]).reduce((a,x)=>a+(Number(x.profit)||0),0);
 return <section className="mp" style={{marginTop:10}}><div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 12px",borderBottom:"1px solid var(--ln)"}}>
  <b style={{fontSize:14}}>Paris Simulation</b><span style={{color:"var(--dm)",fontSize:13}}>{lk==null?"…":n?n+" reliés · "+(lk||[]).filter(x=>x.result==="won").length+"-"+(lk||[]).filter(x=>x.result==="lost").length+(ok?" · "+fmtM(u):""):"aucun relié"}</span>
  <button type="button" onClick={openList} style={{marginLeft:"auto",height:30,padding:"0 10px",borderRadius:6,border:"1px solid var(--lk)",background:"transparent",color:"var(--lk)",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>🔗 Lier des paris</button></div>
  {msg&&<div style={{padding:"8px 12px",fontSize:12.5,color:msg.startsWith("✓")?"#4ADE80":"#FBBF24"}}>{msg}</div>}
  {open&&<div role="dialog" aria-label="Lier des paris de la Simulation" onClick={()=>setOpen(false)} style={{position:"fixed",inset:0,zIndex:230,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"60px 12px"}}>
   <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:460,maxHeight:"75vh",display:"flex",flexDirection:"column",background:"#12161D",border:"1px solid #2A3240",borderRadius:10,overflow:"hidden",fontFamily:"Inter,sans-serif"}}>
    <div style={{padding:"12px 14px 4px",color:"#fff",fontSize:14,fontWeight:800}}>Lier des paris Simulation à ce match</div>
    <div style={{padding:"0 14px 10px",color:"#8A94A3",fontSize:12}}>Matchs de la Simulation du {f(-1).slice(5)} au {f(1).slice(5)} ({G}). Touche celui qui correspond.</div>
    <div style={{overflow:"auto",borderTop:"1px solid #2A3240"}}>{cand==null?<div style={{padding:14,color:"#8A94A3",fontSize:13}}>Chargement…</div>:!cand.length?<div style={{padding:14,color:"#8A94A3",fontSize:13}}>Aucun autre pari fictif ces jours-là.</div>:
     cand.map(c=><button key={c.name+c.day} type="button" disabled={!!busy} onClick={()=>linkG(c)} style={{display:"flex",justifyContent:"space-between",gap:10,width:"100%",textAlign:"left",padding:"10px 14px",border:"none",borderBottom:"1px solid #1E242E",background:"transparent",color:"#E5E7EB",fontSize:14,cursor:"pointer"}}>
      <span><b>{c.name}</b><span style={{color:"#8A94A3",fontSize:12}}> · {c.day.slice(5)}</span>{c.other?<span style={{color:"#FBBF24",fontSize:11.5}}> · {c.other} déjà liés ailleurs</span>:null}</span><span style={{color:"#8A94A3",fontSize:12.5,whiteSpace:"nowrap"}}>{busy===c.name?"…":c.keys.length+" paris"+(c.pend?" · "+c.pend+" en attente":"")}</span></button>)}</div></div></div>}
 </section>;}
export function ResultForm({m,allPlayers,clubs=[],tours=[],L,onClose,bets=[],setBets}){
 const [evM,setEvM]=useState(null);const [forceSave,setForceSave]=useState(false);
 useEffect(()=>{const t0=rsTs(m.start);const since=new Date((isNaN(t0)?Date.now():t0)-3*864e5).toISOString();
  cloudDb("ev_alerts?created_at=gte."+since+"&select=key,player,game,stat,side,map,book_line,book_odds,edge,match,start&limit=2000").then(r=>setEvM(Array.isArray(r)?r:[])).catch(()=>setEvM([]));},[m.key]);
 const [A0,B0]=Object.values(m.teams);const [lnk,setLnk]=useState({});const [clubFor,setClubFor]=useState(null);const A=lnk[A0]||A0,B=lnk[B0]||B0;
 const lgK=(()=>{const re=/\b(LEC|LCK|LCS|LPL)\b/i;const f=x=>{const r=re.exec(String(x||""));return r?r[1].toLowerCase():null;};return f(m.tour)||f(m.league)||f(clubLeague(A,m.game,allPlayers,bets))||f(clubLeague(B,m.game,allPlayers,bets));})();
 const [teamSt,setTeamSt]=useState(()=>{try{return JSON.parse(localStorage.getItem("v7_lol_ts|"+m.key)||"{}");}catch(e){return {};}});
 useEffect(()=>{try{localStorage.setItem("v7_lol_ts|"+m.key,JSON.stringify(teamSt));}catch(e){}},[teamSt]);
 const [unkR,setUnkR]=useState({});const [,setTeqV]=useState(0);const [clubAlways,setClubAlways]=useState(false);
 const [plFor,setPlFor]=useState(null);const [vetos,setVetos]=useState([]);const [miss,setMiss]=useState({});const [missFor,setMissFor]=useState(null);const [advFor,setAdvFor]=useState(null);const G=GNORM(m.game);const rounds=G==="CS2"||G==="Valorant";const pool=G==="CS2"?CS_MAPS:G==="Valorant"?VAL_MAPS:null;const hsOn=G==="CS2";const lol=G==="LoL";
 const [mapImg,setMapImg]=useState(MAP_IMG||{});useEffect(()=>{loadMapImg().then(setMapImg);},[]);
 const [s,setS]=useState({s1:null,s2:null});const [bo,setBo]=useState(3);const [maps,setMaps]=useState([]);const [pk,setPk]=useState({});const [open,setOpen]=useState(0);const [msg,setMsg]=useState(null);const [busy,setBusy]=useState(false);const [ver,setVer]=useState(DD_VER);
 useEffect(()=>{if(lol)ddVer().then(setVer);},[lol]);
 const same=(x,y)=>{const a=teamKey(x),b=teamKey(y);return !!(a&&b&&(a===b||a.includes(b)||b.includes(a)));};
 const knownP=useMemo(()=>new Set(Object.values(allPlayers||{}).filter(p=>p&&GNORM(p.game)===GNORM(m.game)).map(p=>cutNorm(p.name))),[allPlayers,m.game]);
 const linkRef=useRef(null);const createReq=useRef(null);
 useEffect(()=>{const h=e=>{const d=e.detail||{};const r=createReq.current;if(!r||d.req!==r.id||!d.name)return;createReq.current=null;try{linkRef.current&&linkRef.current(d.name,r.pf,true);}catch(err){}};window.addEventListener("emeieks-player-created",h);return()=>window.removeEventListener("emeieks-player-created",h);},[]);
 const plIdxG=useMemo(()=>{const mm=new Map();Object.values(allPlayers||{}).forEach(p=>{if(p&&p.name&&GNORM(p.game)===GNORM(m.game)){const c=cutNorm(p.name);if(!mm.has(c))mm.set(c,p);}});return mm;},[allPlayers,m.game]); const [durs,setDurs]=useState(()=>{const o={};for(let k=0;k<5;k++){try{const v=localStorage.getItem("v7_dur|"+m.key+"|"+k);if(v)o[k]=+v;}catch(e){}}return o;}); const [extraP,setExtraP]=useState({});const [hideP,setHideP]=useState({});const addExtra=(ex,pr)=>{if(pr)setHideP(o=>{const n={...o};Object.entries(pr).forEach(([t,ks])=>{if(ks.length>=5)n[t]=ks;});return n;});setExtraP(o=>{const n={...o};ex.forEach(x=>{n[x.team]={...(n[x.team]||{}),[x.k]:x.name};});return n;});};
 const roster=useMemo(()=>{const out={[A]:{},[B]:{}};
  // l'équipe du roster (club du joueur dans l'app) passe avant celle de PrizePicks, parfois inversée ; un joueur n'est jamais dans les 2 équipes ; pas de coach
  const club=k=>plIdxG.get(k);
  Object.values(m.players).forEach(p=>{const c=club(p.pkey);if(c&&/coach|analy|manager|staff/i.test(String(c.role||"")))return;const tm=c&&c.team&&(same(c.team,A)||same(c.team,B))?c.team:p.team;const t=same(tm,A)?A:same(tm,B)?B:null;if(t){const o=t===A?B:A;delete out[o][p.pkey];out[t][p.pkey]=p.name;}});
  // un joueur des paris qui n'est plus dans ce club (FA ou parti) laisse sa place aux joueurs actuels du club (ex. Satanic → rincyq chez PARIVISION)
  [A,B].forEach(t=>{const inClub=Object.values(allPlayers||{}).filter(p=>p&&p.team&&GNORM(p.game)===G&&same(p.team,t)&&!/coach|analy|manager|staff|bench|sub/i.test(String(p.role||"")));
   if(inClub.length<5)return;const ck=new Set(inClub.map(p=>cutNorm(p.name)));Object.keys(out[t]).forEach(k=>{if(!ck.has(k)){const c=club(k)||club(BET_ALIAS[k]||"");if(c&&(!c.team||!same(c.team,t)))delete out[t][k];}});});
  [A,B].forEach(t=>Object.entries(extraP[t]||{}).forEach(([k,n])=>{out[t][k]=n;}));
  Object.values(allPlayers||{}).forEach(p=>{if(!p||!p.team||GNORM(p.game)!==G||/coach|analy|manager|staff|bench|sub/i.test(String(p.role||"")))return;const t=same(p.team,A)?A:same(p.team,B)?B:null;if(t&&!out[t][cutNorm(p.name)]&&!out[t===A?B:A][cutNorm(p.name)])out[t][cutNorm(p.name)]=p.name;});
  if(lol){const RO=["top","jungle","jgl","mid","adc","bot","support","sup"];const rk=k=>{const pl=Object.values(allPlayers||{}).find(p=>p&&cutNorm(p.name)===k);const r=String((pl&&pl.role)||"").toLowerCase();const i=RO.findIndex(x=>r.startsWith(x));return i<0?99:i;};
   [A,B].forEach(t=>{out[t]=Object.fromEntries(Object.entries(out[t]).sort((x,y)=>rk(x[0])-rk(y[0])));});}
  [A,B].forEach(t=>{const keep=hideP[t];if(keep)out[t]=Object.fromEntries(Object.entries(out[t]).filter(([k])=>keep.includes(k)||!!(extraP[t]&&extraP[t][k])));});
  return out;},[m,allPlayers,extraP,hideP,A,B]);
 useEffect(()=>{(async()=>{try{const pair=m.key.split("|")[0];const vs=[-1,0,1].map(n=>pair+"|"+rsDay(new Date(new Date(m.day+"T12:00:00").getTime()+n*864e5)));
  const ex=await cloudDb("match_results?key=in.("+vs.map(encodeURIComponent).join(",")+")&select=key")||[];const K=(ex.find(x=>x.key===m.key)||ex[0]||{}).key||m.key;setMk(K);
  const [mr,mp,pr]=await Promise.all([cloudDb("match_results?key=eq."+encodeURIComponent(K)),cloudDb("map_results?match_key=eq."+encodeURIComponent(K)+"&order=map_no.asc"),cloudDb("player_results?match_key=eq."+encodeURIComponent(K)+"&select=*")]);
  setPotRows(pr||[]);let flip=false;if(mr&&mr[0]){const x=mr[0];if(Array.isArray(x.vetos))setVetos(x.vetos);flip=teamKey(x.team1)!==teamKey(A);setS({s1:flip?x.score2:x.score1,s2:flip?x.score1:x.score2});if(x.score1!=null)setBo(Math.max(1,2*Math.max(x.score1||0,x.score2||0)-1));}
  if(mp&&mp.length)setMaps(mp.map(x=>{const a=flip?x.score2:x.score1,b=flip?x.score1:x.score2;return {name:x.map_name||"",pick:x.picked_by||"",ct:x.first_ct||"",a:a==null?"":String(a),b:b==null?"":String(b),win:x.winner?(same(x.winner,A)?A:B):(a>b?A:b>a?B:"")};}));
  if(mp&&mp.some(x=>x.team_stats)){const T={};mp.forEach(x=>{if(x.team_stats)T[(x.map_no||1)-1]=x.team_stats;});setTeamSt(o=>({...T,...o}));}
  const o={};(pr||[]).forEach(x=>{o[x.map_no+"|"+x.pkey]={k:x.kills==null?"":String(x.kills),h:x.hs==null?"":String(x.hs),c:x.champion||"",...(x.adv?{adv:x.adv}:{})};});setPk(o);
  // joueurs déjà enregistrés pour ce match mais absents de l'effectif (ex. support FA ou d'un autre club) → remis dans leur équipe
  {const ex=[];(pr||[]).forEach(x=>{if(!x||!x.pkey)return;const t=same(x.team,A)?A:same(x.team,B)?B:null;if(t)ex.push({team:t,k:x.pkey,name:x.player||x.pkey});});if(ex.length)setExtraP(o2=>{const n={...o2};ex.forEach(x=>{n[x.team]={...(n[x.team]||{}),[x.k]:x.name};});return n;});}
  }catch(e){setMsg("Lance resultats.sql dans Supabase");}})();},[m.key]);
 const [mk,setMk]=useState(m.key);useEffect(()=>{if(Object.keys(lnk).length)setMk(rsPair(A,B)+"|"+m.day);},[A,B]);const [cp,setCp]=useState(null);const [chg,setChg]=useState(null);const [tourV,setTourV]=useState(m.tour||"");const [tourX,setTourX]=useState(false);useEffect(()=>{setTourV(m.tour||"");},[m.key,m.tour]);const [bm,setBm]=useState({});const [potRows,setPotRows]=useState([]);const [pots,setPots]=useState([]);
 useEffect(()=>{const keys=[...new Set(Object.values(m.players).map(p=>p.pkey))];if(!keys.length)return;const d0=rsDay(new Date(new Date(m.day+"T12:00:00Z").getTime()-864e5)),d2=rsDay(new Date(new Date(m.day+"T12:00:00Z").getTime()+864e5));
  cloudDb("pot_bets?pkey=in.("+keys.map(encodeURIComponent).join(",")+")&day=gte."+d0+"&day=lte."+d2+"&select=pkey,player,stat,side,map,line,odds,edge,day,match,start,at,is_ev&limit=2000").then(r=>setPots(Array.isArray(r)?r:[])).catch(()=>{});},[m.key]);
 useEffect(()=>{const ids=(bets||[]).filter(b=>GNORM(b.game)===G).map(b=>String(b.id)).slice(0,400);if(!ids.length)return;
  cloudDb("bet_match?id=in.("+ids.join(",")+")&select=id,team1,team2,day").then(r=>{const o={};(r||[]).forEach(x=>o[x.id]=x);setBm(o);}).catch(()=>{});},[m.key]);
 const wOf=x=>{if(!x)return "";if(rounds){const a=parseInt(x.a),b=parseInt(x.b);return isNaN(a)||isNaN(b)||a===b?"":a>b?A:B;}return x.win||"";};
 // score de la série calculé depuis les maps : la série s'arrête dès qu'une équipe a assez de maps
 const prog=(()=>{const need=Math.ceil(bo/2);let wA=0,wB=0,n=0;for(const x of maps){const w=wOf(x);if(!w)break;n++;if(w===A)wA++;else wB++;if(wA>=need||wB>=need)break;}return {wA,wB,n,done:wA>=need||wB>=need};})();
 useEffect(()=>{if(prog.n)setS({s1:prog.wA,s2:prog.wB});},[prog.wA,prog.wB,prog.n]);
 const nMaps=prog.n||(s.s1==null?0:s.s1+s.s2);const shownN=prog.done?prog.n:Math.max(bo,maps.length&&prog.n?prog.n:0);
 useEffect(()=>{setMaps(l=>{const x=l.slice();while(x.length<bo)x.push({name:"",pick:"",ct:"",a:"",b:"",win:""});return x.length>bo&&!x.slice(bo).some(y=>y.name||y.a||y.win)?x.slice(0,bo):x;});},[bo]);
 // côté de départ : l'équipe adverse au pick commence en défense (CT), sauf sur Anubis où c'est l'équipe qui pick
 const sideOf=x=>!rounds||!x||!x.pick||x.pick==="Decider"?null:(String(x.name)==="Anubis"?x.pick:(x.pick===A?B:A));
 const upd=(i,k,v)=>setMaps(l=>l.map((x,j)=>{if(j!==i)return x;const n={...x,[k]:v};if(k==="name"&&n.pick&&n.pick!=="Decider"){const sd=sideOf(n);if(sd)n.ct=sd;}return n;}));
 // pick : si la Map 1 est pickée par une équipe, la Map 2 est le pick de l'autre, la dernière map est le decider (BO3/BO5)
 const setPick=(i,t)=>setMaps(l=>{const v=l[i].pick===t?"":t;const n=l.map((x,j)=>j===i?{...x,pick:v}:x);
  if(v&&v!=="Decider"&&(i===0||i===1)){const o=v===A?B:A;const j=i===0?1:0;if(n[j]&&!n[j].pick)n[j]={...n[j],pick:o};const last=n.length-1;if(n.length>=3&&n.length%2===1&&!n[last].pick)n[last]={...n[last],pick:"Decider"};}
  n.forEach((x,j)=>{if(x.pick!==(l[j]||{}).pick){const sd=sideOf(x);n[j]={...x,ct:sd||x.ct};}});return n;});
 const rnd=x=>(parseInt(x.a)||0)+(parseInt(x.b)||0);const isOT=x=>rounds&&rnd(x)>24;
 const val=(i,k,f)=>{const v=(pk[(i+1)+"|"+k]||{})[f];return v===""||v==null?null:parseInt(v);};
 const tot=(i,t,f)=>Object.keys(roster[t]).reduce((a,k)=>a+(val(i,k,f)||0),0)+(f==="k"?(unkR[i]||[]).filter(u=>u.t===t).reduce((a,u)=>a+(parseInt(u.k)||0),0):0);
 // stats d'une ligne inconnue (pseudo Dotabuff) → attribuées à un joueur, et pseudo mémorisé pour les prochains collages
 const assignUnk=async(i,u,k)=>{setP(i,k,"k",u.k);if(u.c)setP(i,k,"c",u.c);if(u.d!=null)setP(i,k,"d",u.d);if(u.as!=null)setP(i,k,"as",u.as);
  setUnkR(o=>({...o,[i]:(o[i]||[]).filter(x=>x.id!==u.id)}));if(u.acc){definir_BET_ALIAS({...BET_ALIAS,[u.acc]:k});cloudDb("bet_alias?on_conflict=pkey",{method:"POST",body:[{pkey:u.acc,alias:k,updated_at:new Date().toISOString()}],prefer:"resolution=merge-duplicates"}).catch(()=>{});}
  const from=cutNorm(u.raw||"")||String(u.raw||"").toLowerCase().replace(/\s+/g,"");if(from&&from!==k){definir_BET_ALIAS({...BET_ALIAS,[from]:k});try{await cloudDb("bet_alias?on_conflict=pkey",{method:"POST",body:[{pkey:from,alias:k,updated_at:new Date().toISOString()}],prefer:"resolution=merge-duplicates"});}catch(e){}}};
 // Dota 2 : le score de chaque game = kills de chaque équipe, vainqueur = plus de kills (si rien n'est saisi)
 useEffect(()=>{if(G!=="Dota2")return;setMaps(l=>{let ch=false;const n=l.map((x,i)=>{const ka=tot(i,A,"k"),kb=tot(i,B,"k");if(!(ka>0||kb>0))return x;const y={...x};if(y.a===""||y.a==null){y.a=String(ka);ch=true;}if(y.b===""||y.b==null){y.b=String(kb);ch=true;}if(!y.win&&ka!==kb){y.win=ka>kb?A:B;ch=true;}return y;});return ch?n:l;});},[pk]);
 const setP=(i,k,f,v)=>setPk(o=>({...o,[(i+1)+"|"+k]:{...(o[(i+1)+"|"+k]||{}),[f]:v}}));
 // association automatique d'un joueur du match au joueur de ta base (même jeu) : nom exact > pseudo mémorisé > début de nom unique dans le même club
 const findPlG=(k,t)=>{const P=Object.values(allPlayers||{}).filter(p=>p&&p.name&&GNORM(p.game)===G);let p=P.find(x=>cutNorm(x.name)===k);if(p)return p;
  const al=BET_ALIAS[k];if(al){p=P.find(x=>cutNorm(x.name)===al);if(p)return p;}
  if(k&&k.length>=3){const c=P.filter(x=>{const n=cutNorm(x.name);return n.length>=3&&(n.startsWith(k)||k.startsWith(n));});const sameT=c.filter(x=>teamKey(x.team||"")===teamKey(t||""));if(sameT.length===1)return sameT[0];if(c.length===1)return c[0];}
  return null;};
 // saisie rapide : Entrée passe à la case suivante
 const nextField=e=>{if(e.key!=="Enter")return;e.preventDefault();const all=[...document.querySelectorAll(".rs [data-q]")];const i=all.indexOf(e.target);if(i>=0&&all[i+1]){all[i+1].focus();all[i+1].select&&all[i+1].select();}else e.target.blur();};
 // vérifications d'une map
 const checks=i=>{const x=maps[i];if(!x)return [];const w=[];const r=rnd(x);const n=[A,B].reduce((t,tm)=>t+Object.keys(roster[tm]).filter(k=>val(i,k,"k")!=null).length,0);const all=[A,B].reduce((t,tm)=>t+Math.min(5,Object.keys(roster[tm]).length),0);/* 5 joueurs par équipe et par map : les remplaçants non joués ne comptent pas */
  if(n&&n<all)w.push((all-n)+" joueur(s) sans kills");
  if(rounds){const k=tot(i,A,"k")+tot(i,B,"k");if(r&&k&&n===all&&(k/r<5.2||k/r>8.6))w.push("Total "+k+" kills pour "+r+" rounds ("+(k/r).toFixed(2)+"/round) : à vérifier");
   const a=parseInt(x.a),b=parseInt(x.b);if(!isNaN(a)&&!isNaN(b)&&Math.max(a,b)<13)w.push("Score incomplet : une équipe doit atteindre 13");
   if(hsOn)[A,B].forEach(t=>Object.keys(roster[t]).forEach(k=>{const kk=val(i,k,"k"),h=val(i,k,"h");if(kk!=null&&h!=null&&h>kk)w.push(roster[t][k]+" : plus de HS que de kills");}));}
  if(lol){[["a",A],["b",B]].forEach(([f,t])=>{const tk=parseInt(x[f]);const sm=tot(i,t,"k");if(!isNaN(tk)&&n===all&&sm!==tk)w.push(teamAbbr(t)+" : "+sm+" kills joueurs ≠ "+tk+" kills équipe");});if(!x.win)w.push("Gagnant de la game non choisi");}
  return w;};
 const save=async()=>{const _G=GNORM(m.game);const _n=s.s1==null?0:Number(s.s1)+Number(s.s2);if(!_n){setMsg("Score de la série manquant");return;}const _ms=maps.slice(0,_n);
  if(_ms.length<_n){setMsg("Maps manquantes");return;}
  if(["CS2","Valorant"].includes(_G)){const bad=_ms.findIndex(x=>!String(x.name||"").trim()||x.a===""||x.b==="");if(bad>=0){setMsg("Map "+(bad+1)+" incomplète (carte ou score)");return;}}
  else{const bad=_ms.findIndex(x=>!x.win);if(bad>=0){setMsg((_G==="LoL"||_G==="Dota2"?"Game ":"Map ")+(bad+1)+" : vainqueur manquant");return;}}
  // scoreboard de chaque map jouée (ex. 2-0 → 2 scoreboards) : sinon on prévient, 2e appui = enregistrer quand même
  {const miss=_ms.map((x,i)=>(tot(i,A,"k")>0&&tot(i,B,"k")>0)?null:i+1).filter(Boolean);
   const IK="v7_res_incomplete";let S={};try{S=JSON.parse(localStorage.getItem(IK)||"{}");}catch(e){}
   if(miss.length&&!forceSave){setForceSave(true);setMsg("⚠️ Scoreboard manquant : "+(_G==="LoL"||_G==="Dota2"?"Game ":"Map ")+miss.join(", ")+" · enregistrer quand même ?");return;}
   if(miss.length)S[m.key]=miss;else delete S[m.key];try{localStorage.setItem(IK,JSON.stringify(S));}catch(e){}setForceSave(false);}
  setBusy(true);setMsg(null);const now=new Date().toISOString();
  const _kA=i=>tot(i,A,"k"),_kB=i=>tot(i,B,"k");
  try{const keys=[...new Set([...Object.keys(roster[A]),...Object.keys(roster[B])])];const d0=rsDay(new Date(new Date(m.day+"T12:00:00Z").getTime()-864e5)),d2=rsDay(new Date(new Date(m.day+"T12:00:00Z").getTime()+2*864e5));
   const ch=keys.length?await cloudDb("cut_history?pkey=in.("+keys.map(encodeURIComponent).join(",")+")&at=gte."+d0+"&at=lt."+d2+"&select=source,pkey,stat,maps,line,odds_over,odds_under,match,at&order=at.desc&limit=2000").catch(()=>[]):[];
   const mine=c=>c.source==="pp"?true:(!c.match||String(c.match).split(/\s+vs\.?\s+/i).some(t=>same(t,A)||same(t,B)));
   const t0=rsTs(m.start);const pre=c=>c.source==="pp"||isNaN(t0)||new Date(c.at).getTime()<=t0+5*60e3;   // Betby : avant le début du match seulement
   const pick=(k,st,mapNo)=>{const C=(ch||[]).filter(c=>c.pkey===k&&c.stat===st&&mine(c)&&pre(c));const fmt=mapNo<=2?"1+2":String(mapNo);
    const pp=C.find(c=>c.source==="pp"&&c.maps===fmt)||(mapNo<=3?C.find(c=>c.source==="pp"&&c.maps==="1+2+3"):null);const bb=C.find(c=>c.source==="betby"&&String(c.maps)===String(mapNo));return {pp,bb};};
   {const _r={key:mk,game:m.game,day:m.day,team1:A,team2:B,score1:s.s1,score2:s.s2,tournament:tourV.trim()||null,updated_at:now};try{await cloudDb("match_results?on_conflict=key",{method:"POST",body:[_r],prefer:"resolution=merge-duplicates"});if(vetos.length)cloudDb("match_results?key=eq."+encodeURIComponent(mk),{method:"PATCH",body:{vetos}}).catch(()=>{});}catch(e){if(!/tournament|PGRST204/.test(String(e&&e.message||e)))throw e;delete _r.tournament;await cloudDb("match_results?on_conflict=key",{method:"POST",body:[_r],prefer:"resolution=merge-duplicates"});}}
   const mr=_ms.map((x,i)=>{let a=parseInt(x.a),b=parseInt(x.b);if(lol){if(_kA(i)||_kB(i)){a=_kA(i)||0;b=_kB(i)||0;}}/* LoL : kills d'équipe = somme des joueurs */const win=rounds?(a>b?A:b>a?B:null):(x.win||null);
    return {key:mk+"|"+(i+1),match_key:mk,map_no:i+1,map_name:x.name||null,picked_by:x.pick||null,first_ct:x.ct||null,score1:isNaN(a)?null:a,score2:isNaN(b)?null:b,rounds:rounds&&rnd(x)?rnd(x):null,ot:isOT(x),winner:win,updated_at:now};});
   if(mr.length)await cloudDb("map_results?on_conflict=key",{method:"POST",body:mr,prefer:"resolution=merge-duplicates"});
   // stats d'équipe LoL (or, tours, dragons…) : envoi à part, pour ne jamais bloquer l'enregistrement si la colonne n'existe pas encore
   {const ts=mr.map((r,i)=>teamSt[i]?{key:r.key,match_key:r.match_key,map_no:r.map_no,team_stats:teamSt[i]}:null).filter(Boolean);
    if(ts.length)await cloudDb("map_results?on_conflict=key",{method:"POST",body:ts,prefer:"resolution=merge-duplicates,return=minimal"}).catch(()=>{});}
   // durée de chaque game (Dota / LoL) → kills par minute dans les stats ; colonne duration (sim_stats.sql)
   {const du=mr.map((r,i)=>durs[i]?{key:r.key,match_key:r.match_key,map_no:r.map_no,duration:Math.round(durs[i])}:null).filter(Boolean);
    if(du.length)await cloudDb("map_results?on_conflict=key",{method:"POST",body:du,prefer:"resolution=merge-duplicates,return=minimal"}).catch(()=>{});}
   const pr=[];_ms.forEach((x,i)=>[A,B].forEach(t=>Object.entries(roster[t]).forEach(([k,n])=>{const kv=val(i,k,"k");if(kv==null)return;const K=pick(k,"kills",i+1),H=pick(k,"headshots",i+1);
    pr.push({key:mk+"|"+(i+1)+"|"+k,match_key:mk,map_no:i+1,player:n,pkey:k,team:t,game:m.game,day:m.day,kills:kv,hs:val(i,k,"h"),champion:((pk[(i+1)+"|"+k]||{}).c)||null,...(((pk[(i+1)+"|"+k]||{}).adv)?{adv:(pk[(i+1)+"|"+k]||{}).adv}:{}),rounds:rounds&&rnd(x)?rnd(x):null,map_name:x.name||null,ot:isOT(x),
     pp_line:K.pp?Number(K.pp.line):null,pp_maps:K.pp?K.pp.maps:null,bb_line:K.bb?Number(K.bb.line):null,bb_over:K.bb?K.bb.odds_over:null,bb_under:K.bb?K.bb.odds_under:null,
     pp_hs_line:H.pp?Number(H.pp.line):null,pp_hs_maps:H.pp?H.pp.maps:null,bb_hs_line:H.bb?Number(H.bb.line):null,bb_hs_over:H.bb?H.bb.odds_over:null,bb_hs_under:H.bb?H.bb.odds_under:null,updated_at:now});})));
   // lien explicite pari fictif → ce match (avant les scores) : mêmes 2 équipes ET début à moins de 8 h ; le règlement ne se fera QUE avec ce match
   try{const ks=[...new Set(pr.map(x=>x.pkey))];const d0=new Date(m.day+"T12:00:00");const f=n=>{const d=new Date(d0);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
    const cand=ks.length?await cloudDb("pot_bets?pkey=in.("+ks.map(k=>encodeURIComponent('"'+k+'"')).join(",")+")&day=gte."+f(-1)+"&day=lte."+f(1)+"&select=key,pkey,match,start,result_key"):[];
    const tm=x=>{const n=String(x||"").replace(/\s*MAPS?\s*\d.*$/i,"");const L=n.split(/\s+(?:vs\.?|-|–)\s+/i).map(t=>teamKey(t));return L;};const near=x=>{const t=rsTs(x.start);return isNaN(t)||!m.t||Math.abs(t-m.t)<8*3600e3;};
    const okT=x=>{const L=tm(x.match);const has=t=>{const k=teamKey(t);return L.some(y=>y&&k&&(y===k||y.includes(k)||k.includes(y)||(k.length<=3&&new RegExp("^"+k.split("").join(".*")).test(y))));};return has(A)&&has(B);};
    // noms différents selon la source (« PARIVISION vs Yellow Submarine » ≠ « Vision vs YeS ») : si au moins 3 joueurs de CE match ont des paris
    // sur un même nom de match, à moins de 8 h, c'est le même match (un joueur ne joue pas 2 matchs en 8 h)
    const C=(Array.isArray(cand)?cand:[]).filter(x=>(!x.result_key||x.result_key===mk)&&near(x));const byM={};C.forEach(x=>{const k=String(x.match||"");(byM[k]=byM[k]||new Set()).add(x.pkey);});
    const mine=C.filter(x=>okT(x)||(byM[String(x.match||"")]||new Set()).size>=3).map(x=>x.key);
    window.__lastLinked=mine.length;
    for(let i=0;i<mine.length;i+=60)await cloudDb("pot_bets?key=in.("+mine.slice(i,i+60).map(k=>encodeURIComponent('"'+String(k).replace(/"/g,'\\"')+'"')).join(",")+")",{method:"PATCH",prefer:"return=minimal",body:{result_key:mk}});}catch(e){}
   if(pr.length){const hasAdv=pr.some(x=>x.adv);if(hasAdv)pr.forEach(x=>{if(!("adv" in x))x.adv=null;});
    try{await cloudDb("player_results?on_conflict=key",{method:"POST",body:pr,prefer:"resolution=merge-duplicates"});}
    catch(e){if(!hasAdv||!/adv|PGRST204|column/i.test(String(e&&e.message||e)))throw e;pr.forEach(x=>delete x.adv);await cloudDb("player_results?on_conflict=key",{method:"POST",body:pr,prefer:"resolution=merge-duplicates"});setTimeout(()=>setMsg(m=>(m||"")+" · stats avancées non gardées : lance adv.sql"),50);}}
   setPotRows(pr);const nb=pr.filter(x=>x.bb_line!=null).length;setMsg("✓ Enregistré · "+mr.length+" map(s) · "+pr.length+" joueur(s) · "+nb+" ligne(s) Betby retrouvée(s)");setTimeout(()=>{try{onClose&&onClose();}catch(_){}},1200);}catch(e){setMsg("Erreur : "+String(e.message||e).slice(0,90));}setBusy(false);};
 const SC=[[2,0],[2,1],[1,2],[0,2],[1,0],[0,1],[3,0],[3,1],[3,2],[2,3],[1,3],[0,3]];
 const cutOf=(k,i,f)=>{const pl=m.players[k];return null;};
 // paris du match
 const keysT={};[A,B].forEach(t=>Object.keys(roster[t]).forEach(k=>keysT[k]=t));Object.values(allPlayers||{}).forEach(p=>{if(p&&p.name&&p.team&&GNORM(p.game)===G){const t=same(p.team,A)?A:same(p.team,B)?B:null;if(t&&!keysT[cutNorm(p.name)])keysT[cutNorm(p.name)]=t;}});const d0=new Date(m.day+"T12:00:00Z").getTime();
 // un pari appartient à CE match s'il a été posé entre 24 h avant son début et 5 h après (live) — l'équipe rejoue souvent le lendemain
 const mStart=rsTs(m.start);
 const prevDay=rsDay(new Date(new Date(m.day+"T12:00:00").getTime()-864e5));
 const inMatch=b=>{const k=aliasOf(b.player);if(keysT[k])return true;if(Object.keys(keysT).some(x=>x.length>=4&&(x.includes(k)||k.includes(x))&&k.length>=4))return true;return !!(b.team&&(same(b.team,A)||same(b.team,B)));};
 const mineB=(bets||[]).filter(b=>{if(GNORM(b.game)!==G)return false;if(!inMatch(b))return false;const bt=rsTs(b.datetime);if(isNaN(bt))return false;
  // lien = même joueur/équipe + même date que le match
  if(rsDay(new Date(bt))===m.day||String(b.datetime||"").slice(0,10)===m.day)return true;
  // pari pris à l'avance (ex. la veille d'un match de demain) : de 36 h avant le début à 8 h après
  return !isNaN(mStart)&&bt>=mStart-36*3600e3&&bt<=mStart+8*3600e3;}).concat((bets||[]).filter(b=>{const x=bm[String(b.id)];return x&&x.team1&&x.team1!=="__exclu__";})).filter((b,i,arr)=>arr.findIndex(y=>y.id===b.id)===i).filter(b=>{
  // choix manuel prioritaire : rattaché à un match précis (bet_match) ou retiré de ce match
  const x=bm[String(b.id)];if(x&&x.team1==="__exclu__")return x.team2!==mk&&x.team2!==m.key;
  if(x&&x.team1){const ok=[x.team1,x.team2].every(t=>same(t,A)||same(t,B));const dd=x.day?Math.abs(new Date(x.day+"T12:00:00Z")-d0):0;return ok&&dd<=864e5;}
  if(b.team&&!same(b.team,A)&&!same(b.team,B))return false;return true;})
  .map(b=>{const n=parseInt(String(b.mapTag||"").replace(/\D/g,""))||1;const k=cutNorm(b.player);const hs=!!b.isHeadshot;const v=val(n-1,k,hs?"h":"k");const line=parseFloat((String(b.description||"").match(/\d+(?:[.,]\d+)?/)||[""])[0].replace(",","."));const ov=b.overUnder==="Over";
   const res=v==null||isNaN(line)||n>maps.length?null:v===line?"void":(ov?v>line:v<line)?"won":"lost";return {b,n,v,line,res,ot:maps[n-1]?isOT(maps[n-1]):false};}).sort((x,y)=>x.n-y.n);
 const todo=mineB.filter(x=>x.res&&x.res!==x.b.status);
 const settle=()=>{if(!setBets)return;const now=Date.now();const ch=todo.map(x=>{const nb={...x.b,status:x.res,updatedAt:now,settledAt:x.b.settledAt||now};nb.profit=x.res==="void"?0:Math.round(betProfit(nb,x.res)*100)/100;return nb;});
  setBets(prev=>prev.map(b=>{const c=ch.find(x=>String(x.id)===String(b.id));return c?{...c,_ot:todo.find(t=>String(t.b.id)===String(c.id)).ot}:b;}));try{supaPushBets(ch).catch(()=>{});}catch(e){}
  cloudDb("bet_match?on_conflict=id",{method:"POST",body:todo.map(x=>({id:String(x.b.id),game:m.game,team1:A,team2:B,day:m.day,actual:x.v,ot:!!x.ot,updated_at:new Date().toISOString()})),prefer:"resolution=merge-duplicates"}).catch(()=>{});
  setMsg("✓ "+ch.length+" pari(s) réglé(s)");};
 const LB={won:"GAGNÉ",lost:"PERDU",void:"REMB."};
 const [addOpen,setAddOpen]=useState(false);const [delStep,setDelStep]=useState(0);
 const link=async(b,on)=>{const row=on?{id:String(b.id),game:m.game,team1:A,team2:B,day:m.day,start:m.start?String(m.start):null,updated_at:new Date().toISOString()}:{id:String(b.id),team1:"__exclu__",team2:mk,updated_at:new Date().toISOString()};
  setBm(o=>({...o,[row.id]:row}));try{await cloudDb("bet_match?on_conflict=id",{method:"POST",body:[row],prefer:"resolution=merge-duplicates"});}catch(e){setMsg("Erreur Supabase : "+String(e.message||e).slice(0,80));}};
 const others=(bets||[]).filter(b=>GNORM(b.game)===G&&keysT[cutNorm(b.player)]&&!mineB.some(x=>x.b.id===b.id)).filter(b=>{const bt=new Date(String(b.datetime||"")).getTime();return !isNaN(bt)&&Math.abs(bt-(isNaN(mStart)?d0:mStart))<5*864e5;})
  .sort((a,b)=>String(b.datetime).localeCompare(String(a.datetime)));
 const wrong=mineB.filter(x=>x.b.status!=="pending"&&x.res&&x.res!==x.b.status);
 const shown=mineB.slice().sort((x,y)=>(x.b.status==="pending"?0:1)-(y.b.status==="pending"?0:1)||x.n-y.n);   // paris en cours + paris réglés en erreur
 const delMatch=async()=>{try{const pair=m.key.split("|")[0];const vs=[-1,0,1].map(n=>pair+"|"+rsDay(new Date(new Date(m.day+"T12:00:00").getTime()+n*864e5)));if(!vs.includes(mk))vs.push(mk);
  const L="("+vs.map(encodeURIComponent).join(",")+")";
  await cloudDb("player_results?match_key=in."+L,{method:"DELETE",prefer:"return=minimal"});await cloudDb("map_results?match_key=in."+L,{method:"DELETE",prefer:"return=minimal"});
  const left=await cloudDb("match_results?key=in."+L,{method:"DELETE",prefer:"return=representation"});setMsg("✓ Match effacé ("+((left||[]).length)+")");setTimeout(onClose,700);}
  catch(e){setMsg("Erreur : "+String(e.message||e).slice(0,90));setDelStep(0);}};
 return(<>
  <div className="mh"><button className="back" onClick={onClose} aria-label="Retour">‹</button>
   <div className="tn">{L(A,m.game,48)}<button className="tl" onClick={()=>setClubFor(A0)}><span>{A}</span>{clubKnown(A,clubs)?<CheckIc title="Club enregistré"/>:<span className="nl">!</span>}</button><button type="button" className="swp" onClick={()=>setClubFor(A0)}>⇄ Remplacer</button></div>
   <div className="big">{s.s1==null?<span style={{color:"var(--dm)"}}>– : –</span>:<><span className={s.s1>s.s2?"w":"l"}>{s.s1}</span>:<span className={s.s2>s.s1?"w":"l"}>{s.s2}</span></>}<small>{m.tour?m.tour+" · ":""}{new Date(m.day+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"})}</small></div>
   <div className="tn">{L(B,m.game,48)}<button className="tl" onClick={()=>setClubFor(B0)}><span>{B}</span>{clubKnown(B,clubs)?<CheckIc title="Club enregistré"/>:<span className="nl">!</span>}</button><button type="button" className="swp" onClick={()=>setClubFor(B0)}>⇄ Remplacer</button></div></div>
  {missFor&&<div role="dialog" aria-label="Attribuer" onClick={()=>setMissFor(null)} style={{position:"fixed",inset:0,zIndex:220,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"80px 12px"}}>
   <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:420,background:"#12161D",border:"1px solid #2A3240",borderRadius:12,overflow:"hidden",fontFamily:"Inter,sans-serif"}}>
    <div style={{padding:"12px 14px",color:"#fff",fontWeight:800,fontSize:14}}>Qui est {missFor.n} dans le collage ?</div>
    {(miss[missFor.i]||[]).map((x,j)=><button key={j} onClick={async()=>{const {i,k}=missFor;setP(i,k,"k",x.kills);if(x.hs!=null&&hsOn)setP(i,k,"h",x.hs);if(x.champ)setP(i,k,"c",x.champ);if(x.adv)setP(i,k,"adv",x.adv);
      setMiss(o=>({...o,[i]:(o[i]||[]).filter((_,z)=>z!==j)}));setMissFor(null);
      if(x.k&&x.k!==k){definir_BET_ALIAS({...BET_ALIAS,[x.k]:k});try{await cloudDb("bet_alias?on_conflict=pkey",{method:"POST",body:[{pkey:x.k,alias:k,updated_at:new Date().toISOString()}],prefer:"resolution=merge-duplicates"});}catch(e){}}}}
      style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"11px 14px",border:"none",borderTop:"1px solid #1E242E",background:"transparent",color:"#E5E7EB",fontSize:14,cursor:"pointer",textAlign:"left"}}>
      {champImg(x.champ,ver)?<img src={champImg(x.champ,ver)} alt="" style={{width:28,height:28,borderRadius:"50%"}}/>:null}<b style={{flex:1}}>{x.name}</b><span style={{color:"#9CA3AF"}}>{x.champ?x.champ+" · ":""}{x.kills}/{x.adv&&x.adv.d!=null?x.adv.d:"?"}/{x.adv&&x.adv.a!=null?x.adv.a:"?"}{x.hs!=null?" · "+x.hs+" HS":""}</span></button>)}
    <button onClick={()=>{setMiss(o=>({...o,[missFor.i]:[]}));setMissFor(null);}} style={{width:"100%",padding:"11px 14px",border:"none",borderTop:"1px solid #1E242E",background:"transparent",color:"#A78BFA",fontSize:13.5,fontWeight:700,cursor:"pointer",textAlign:"left"}}>Saisir à la main</button>
    </div></div>}
  {advFor&&(()=>{const v=pk[(advFor.i+1)+"|"+advFor.k]||{};const a=v.adv||{};const kk=parseInt(v.k);const kda=(isNaN(kk)?0:kk)+(a.a||0);const hh=parseInt(v.h);const S=lol?[["K / D / A",(isNaN(kk)?"–":kk)+" / "+(a.d??"–")+" / "+(a.a??"–")],["KDA",a.d!=null?(a.d?(kda/a.d).toFixed(2):"Parfait"):"–"],["KP",a.kp!=null?a.kp+" %":"–"],["CS",a.cs??"–"],["Gold",a.gold!=null?(a.gold/1000).toFixed(1)+"k":"–"],["Dégâts",a.dmg!=null?a.dmg.toLocaleString("fr-CA"):"–"]]
    :[["K / D / A",(isNaN(kk)?"–":kk)+" / "+(a.d??"–")+" / "+(a.a??"–")],["Rating",a.rating!=null?a.rating.toFixed(2):"–"],[G==="Valorant"?"ACS":"K/D",G==="Valorant"?(a.acs??"–"):(a.d&&!isNaN(kk)?(kk/a.d).toFixed(2):"–")],["ADR",a.adr??"–"],["KAST",a.kast!=null?a.kast+" %":"–"],["HS %",a.hsp!=null?a.hsp+" %":(!isNaN(hh)&&kk?Math.round(hh/kk*100)+" %":"–")]];
   return <div role="dialog" aria-label={"Stats de "+advFor.n} onClick={()=>setAdvFor(null)} style={{position:"fixed",inset:0,zIndex:220,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"80px 12px"}}>
    <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:380,background:"#0D1015",border:"1px solid #252B35",borderRadius:14,overflow:"hidden",fontFamily:"Inter,sans-serif"}}>
     <div style={{display:"flex",alignItems:"center",gap:10,padding:14,borderBottom:"1px solid #252B35"}}>{champImg(v.c,ver)?<img src={champImg(v.c,ver)} alt="" style={{width:44,height:44,borderRadius:"50%"}}/>:null}
      <div style={{flex:1}}><div style={{color:"#fff",fontWeight:900,fontSize:17}}>{advFor.n}</div><div style={{color:"#0AC8B9",fontSize:12.5,fontWeight:700}}>{lol?(v.c||"Champion ?")+" · Game ":(v.c?v.c+" · ":"")+"Map "}{advFor.i+1}</div></div>
      <button onClick={()=>setAdvFor(null)} aria-label="Fermer" style={{border:"none",background:"none",color:"#8A94A3",fontSize:22,cursor:"pointer"}}>×</button></div>
     <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:1,background:"#252B35"}}>{S.map(([l,x])=><div key={l} style={{background:"#0D1015",padding:"12px 6px",textAlign:"center"}}><div style={{fontSize:10.5,color:"#6B7380",fontWeight:800,letterSpacing:.5}}>{l}</div><div style={{fontSize:17,fontWeight:900,color:"#fff",marginTop:3}}>{x}</div></div>)}</div>
     {!v.adv&&<div style={{padding:12,fontSize:12.5,color:"#8A94A3"}}>{lol?"Colle le tableau Liquipedia de la game":G==="Valorant"?"Colle le tableau vlr.gg de la map":G==="Dota2"?"Colle l'ID ou le lien OpenDota de la game":"Colle le tableau HLTV de la map"} pour avoir les stats avancées.</div>}</div></div>;})()}
  {clubFor&&<ClubPick g={m.game} name={lnk[clubFor]||clubFor} list={clubs} logo={c=>L(c,m.game,22)} onClose={()=>setClubFor(null)}
   top={<div style={{padding:"0 12px 10px",display:"flex",flexDirection:"column",gap:8}}>
    <label style={{display:"flex",alignItems:"center",gap:8,color:"#C9D1DB",fontSize:13,cursor:"pointer"}}><input type="checkbox" checked={!!clubAlways} onChange={e=>setClubAlways(e.target.checked)}/>Toujours ({G}) : « {clubFor} » = ce club pour les prochains matchs</label>
    
    {(TEAM_LINK&&TEAM_LINK[tlKey(m.game,clubFor)]||lnk[clubFor])&&<button type="button" onClick={async()=>{await removeTeamLink(m.game,clubFor);setLnk(o=>{const n={...o};delete n[clubFor];return n;});setClubFor(null);}} style={{height:34,borderRadius:8,border:"1px solid #F59E0B",background:"rgba(245,158,11,.12)",color:"#FBBF24",fontWeight:800,fontSize:13,cursor:"pointer"}}>🔗 Délier « {clubFor} » (retour au nom d'origine)</button>}
   </div>}
   onPick={c=>{if(clubAlways)saveTeamLink(m.game,clubFor,c);setLnk(o=>({...o,[clubFor]:c}));setClubFor(null);}}/>}
  {plFor&&(()=>{const mi=plFor.unk?plFor.unk.i:(open>=0?open:0);const linkTo=async(nm,plFor,silent)=>{const to=cutNorm(nm),from=plFor.k;if(plFor.add){setExtraP(o=>({...o,[plFor.t]:{...(o[plFor.t]||{}),[to]:nm}}));setHideP(o=>o[plFor.t]?{...o,[plFor.t]:[...o[plFor.t],to]}:o);setPlFor(null);return;}if(plFor.unk){setExtraP(o=>({...o,[plFor.t]:{...(o[plFor.t]||{}),[to]:nm}}));setHideP(o=>o[plFor.t]?{...o,[plFor.t]:[...o[plFor.t],to]}:o);assignUnk(plFor.unk.i,plFor.unk.u,to);setPlFor(null);return;}if(to===from){setPlFor(null);return;}
   {const known0=plIdxG.has(from);
    if(!known0&&!silent&&!window.confirm("Relier « "+(plFor.n||from)+" » à "+nm+" ?\n\nCe pseudo sera reconnu comme "+nm+" dans ce match, dans tes anciens résultats déjà enregistrés et dans les prochains collages."))return;}
   // joueur déjà reconnu (ex. masvai pris pour lattykk) : on redirige seulement les pseudos du collage reliés à lui, sans faire de « masvai » un alias
   {const known=plIdxG.has(from);const bad=Object.entries(BET_ALIAS).filter(([f,x])=>x===from&&f!==from).map(([f])=>f);
    // joueur connu remplacé (ex. jcobbb → enkay J) : aucun alias, juste un échange dans CE match
    const keys=known?bad:[from];const now=new Date().toISOString();
    if(known&&BET_ALIAS[from]){const nA={...BET_ALIAS};delete nA[from];definir_BET_ALIAS(nA);cloudDb("bet_alias?pkey=eq."+encodeURIComponent(from),{method:"DELETE"}).catch(()=>{});}
    if(keys.length){try{await cloudDb("bet_alias?on_conflict=pkey",{method:"POST",body:keys.map(f=>({pkey:f,alias:to,updated_at:now})),prefer:"resolution=merge-duplicates"});}catch(e){}const nA={...BET_ALIAS};keys.forEach(f=>{nA[f]=to;});definir_BET_ALIAS(nA);}
    {const t=plFor.t;setExtraP(o=>{const x={...(o[t]||{})};delete x[from];x[to]=nm;return {...o,[t]:x};});setHideP(o=>({...o,[t]:[...Object.keys(roster[t]||{}).filter(z=>z!==from),to]}));}
    // pseudo inconnu relié : passé (résultats déjà enregistrés) + futur (alias)
    if(!known){const gq="&game=eq."+encodeURIComponent(m.game||"");cloudDb("player_results?pkey=eq."+encodeURIComponent(from)+gq,{method:"PATCH",prefer:"return=minimal",body:{pkey:to,player:nm}}).catch(()=>cloudDb("player_results?pkey=eq."+encodeURIComponent(from),{method:"PATCH",prefer:"return=minimal",body:{pkey:to,player:nm}}).catch(()=>{}));}}
   setPk(o=>{const n={...o};Object.keys(o).forEach(key=>{const [mn,kk]=key.split("|");if(kk===from){n[mn+"|"+to]={...(o[mn+"|"+to]||{}),...o[key]};delete n[key];}});return n;});
   setExtraP(o=>{const n={...o};Object.keys(n).forEach(t=>{if(n[t]&&n[t][from]){const x={...n[t]};delete x[from];x[to]=nm;n[t]=x;}});return n;});setHideP(o=>{const n={...o};Object.keys(n).forEach(t=>{n[t]=(n[t]||[]).map(k=>k===from?to:k);});return n;});setPlFor(null);};linkRef.current=linkTo;return <PlayerLinkSheet game={m.game} name={plFor.n} team={plFor.t} players={allPlayers}
    roster={Object.entries(roster[plFor.t]||{}).map(([k,n])=>({k,n,has:val(mi,k,"k")!=null}))}
    unk={plFor.unk?[]:(unkR[mi]||[]).filter(u=>!u.t||u.t===plFor.t)} onAssign={u=>{assignUnk(mi,u,plFor.k);setPlFor(null);}}
    onRoster={plFor.unk?(k=>{assignUnk(plFor.unk.i,plFor.unk.u,k);setPlFor(null);}):undefined}
    onUnlink={plFor.k&&!plFor.unk&&!plFor.add?async()=>{const k=plFor.k,t=plFor.t;
     // pseudos du collage reliés par erreur à ce joueur → on enlève le lien (le joueur lui-même n'est pas touché)
     const bad=Object.entries(BET_ALIAS).filter(([f,to])=>to===k&&f!==k).map(([f])=>f);if(bad.length){const nA={...BET_ALIAS};bad.forEach(f=>delete nA[f]);definir_BET_ALIAS(nA);for(const f of bad){try{await cloudDb("bet_alias?pkey=eq."+encodeURIComponent(f),{method:"DELETE"});}catch(e){}}}
     setPk(o=>{const n={...o};Object.keys(o).forEach(key=>{if(key.split("|")[1]===k)delete n[key];});return n;});
     setExtraP(o=>{const n={...o};if(n[t]&&n[t][k]){const x={...n[t]};delete x[k];n[t]=x;}return n;});setHideP(o=>({...o,[t]:Object.keys(roster[t]||{}).filter(z=>z!==k)}));setPlFor(null);}:null}
    onClose={()=>setPlFor(null)} onPick={nm=>linkTo(nm,plFor)} onCreate={nm=>{const v=pk[(mi+1)+"|"+plFor.k]||{};const role=G==="Dota2"&&v.pos?DOTA_POS_L["P"+v.pos]:"";createReq.current={id:Date.now(),pf:plFor};openPlayerEditor({name:nm,game:m.game,team:plFor.t||"",role,req:createReq.current.id});}}/>;})()}
  {cp&&<div role="dialog" aria-label={"Champion de "+cp.n} onClick={()=>setCp(null)} style={{position:"fixed",inset:0,zIndex:200,background:"rgba(0,0,0,.6)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:"60px 12px"}}>
   <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:560,maxHeight:"75vh",display:"flex",flexDirection:"column",background:"#12161D",border:"1px solid #2A3240",borderRadius:10,overflow:"hidden"}}>
    <div style={{display:"flex",alignItems:"center",gap:8,padding:10,borderBottom:"1px solid #2A3240"}}><b style={{color:"#fff",fontSize:14}}>{cp.n}</b>
     <input autoFocus={cp.s} value={cp.q} onChange={e=>setCp(c=>({...c,q:e.target.value}))} onKeyDown={e=>{if(e.key==="Enter"){const f=LOL_CHAMPS.filter(c=>c.toLowerCase().includes(cp.q.toLowerCase()));if(f[0]){setP(cp.i,cp.k,"c",f[0]);setCp(null);}}}} placeholder="Champion" aria-label="Rechercher un champion" style={{flex:1,height:34,background:"#0B0E13",color:"#fff",border:"1px solid #2A3240",borderRadius:6,padding:"0 10px",fontSize:14}}/>
     <button onClick={()=>setCp(null)} aria-label="Fermer" style={{border:"none",background:"none",color:"#8A94A3",fontSize:20,cursor:"pointer"}}>×</button></div>
    <div style={{overflow:"auto",padding:10,display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(70px,1fr))",gap:6}}>
     {LOL_CHAMPS.filter(c=>!cp.q||cutNorm(c).includes(cutNorm(cp.q))).map(c=><button key={c} onClick={()=>{setP(cp.i,cp.k,"c",c);setCp(null);}} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:4,border:"1px solid transparent",borderRadius:6,background:"#171C25",color:"#E7EBF0",fontSize:10.5,cursor:"pointer"}}>
      {champImg(c,ver)?<img src={champImg(c,ver)} alt="" loading="lazy" style={{width:44,height:44,borderRadius:4}}/>:<span style={{width:44,height:44,borderRadius:4,background:"#232A35"}}/>}<span style={{maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c}</span></button>)}
    </div></div></div>}
  <div className="series"><b>Tournoi</b>{(()=>{const lg=tourV&&anyTourLogo(tourV,m.game);return tourV?<span style={{display:"inline-flex",alignItems:"center",gap:4,flexShrink:0}}>{lg?<img src={lg} alt="" style={{width:26,height:26,objectFit:"contain"}} onError={e=>{e.target.style.display="none";}}/>:null}{lg||(tours||[]).includes(tourV)?<CheckIc title="Tournoi enregistré"/>:<span className="nl" title="Tournoi inconnu dans ta base">!</span>}</span>:null;})()}{tourX?<input autoFocus value={tourV} onChange={e=>setTourV(e.target.value)} list="rs-tours" placeholder="Nom du tournoi" aria-label="Tournoi" style={{flex:1,minWidth:160,height:32,background:"var(--rw)",color:"var(--fg)",border:"1px solid var(--ln)",borderRadius:4,padding:"0 8px",fontSize:13}}/>
   :<select value={tourV} onChange={e=>{const v=e.target.value;if(v==="__x"){setTourX(true);setTourV("");}else setTourV(v);}} aria-label="Tournoi" style={{flex:1,minWidth:160,height:32,background:"var(--rw)",color:"var(--fg)",border:"1px solid var(--ln)",borderRadius:4,padding:"0 6px",fontSize:13}}>
    <option value="">Sans tournoi</option>{[...new Set([...(tours||[]),tourV].filter(Boolean))].map(t=><option key={t} value={t}>{t}</option>)}<option value="__x">Autre…</option></select>}
   <datalist id="rs-tours">{(RS_TOURS||[]).map(t=><option key={t} value={t}/>)}</datalist></div>
  <div className="series"><b>Format</b>{[1,3,5].map(n=><button key={n} className="sb" aria-pressed={bo===n} onClick={()=>setBo(n)}>BO{n}</button>)}
   <span style={{marginLeft:"auto",fontSize:12.5,color:prog.done?"var(--wn)":"var(--dm)",fontWeight:700}}>{prog.n?(prog.wA>prog.wB?teamAbbr(A):prog.wB>prog.wA?teamAbbr(B):"")+" "+Math.max(prog.wA,prog.wB)+"-"+Math.min(prog.wA,prog.wB)+(prog.done?" ✓":" …"):""}</span></div>
  {!lol&&<div className="stp">{G==="Dota2"?"Games":"Maps"} · <SrcBadge g={G}/></div>}
  {!lol&&pool&&<HltvMapsPaste pool={pool} A={A} B={B} vetos={vetos} onVetos={setVetos} onApply={r=>{setMaps(l=>{const n=[...l];while(n.length<r.length)n.push({name:"",pick:"",ct:"",a:"",b:"",win:""});r.forEach((x,i)=>{n[i]={...n[i],name:x.name,a:x.a,b:x.b,pick:x.pick||n[i].pick};});return n;});setBo(r.length>=4?5:r.length>=2?3:Math.max(1,bo));}}/>}
  {maps.slice(0,shownN).map((x,i)=>{const ot=isOT(x);const isO=open===i;const r=rnd(x);const a=parseInt(x.a),b=parseInt(x.b);const kA=tot(i,A,"k"),kB=tot(i,B,"k");const [c1,c2]=MAPC[x.name]||(lol?["#163654","#3A1418"]:["#55606C","#3A434D"]);const W=checks(i);
   return <section className="mp" key={i}>
   <div className="ban" style={{background:mapImg[x.name]?"linear-gradient(0deg,rgba(0,0,0,.45),rgba(0,0,0,.15)),center/cover no-repeat url("+mapImg[x.name]+")":"linear-gradient(100deg,"+c1+","+c2+")",height:mapImg[x.name]?52:36}}><span className="no">{lol||G==="Dota2"?"GAME":"MAP"} {i+1}</span>{pool?(x.name||"Choisir la carte ▾"):(lol||G==="Dota2")?(x.win?<span style={{display:"inline-flex",alignItems:"center",gap:6}}>{L(x.win,m.game,18)}Victoire {teamAbbr(x.win)}</span>:"Game "+(i+1)):"Map "+(i+1)}{ot&&<span className="otb" style={{right:x.name&&pool?84:8}}>OT</span>}
    {pool&&!x.name&&<select value={x.name} onChange={e=>upd(i,"name",e.target.value)} aria-label={"Carte de la map "+(i+1)}><option value="">Choisir…</option>{pool.map(n=><option key={n}>{n}</option>)}</select>}
    {pool&&x.name&&chg!==i&&<button className="chg" onClick={()=>setChg(i)}>Changer</button>}
    {pool&&x.name&&chg===i&&<div className="cf">Changer {x.name} ?<button className="y" onClick={()=>{upd(i,"name","");setChg(null);}}>Oui</button><button onClick={()=>setChg(null)}>Non</button></div>}</div>
   {false&&!lol&&G==="Dota2"&&<div className="dbf">
    {[[A,"a",a,b],[B,"b",b,a]].map(([t,f,me,op])=>{const rad=x.ct===t;const won=x.win===t;return <div className={"dbf-r"+(rad?" rad":x.ct?" dire":"")} key={f}>
     <div className="who">{L(t,m.game,22)}<span className="n">{t}</span>
      <button type="button" className={"dbf-side"+(x.ct?(rad?" rad":" dire"):" off")} onClick={()=>upd(i,"ct",rad?(t===A?B:A):t)} aria-label={"Côté de "+t}>{x.ct?(rad?"RADIANT":"DIRE"):"CÔTÉ ?"}</button></div>
     <input className="dbf-k" type="number" inputMode="numeric" enterKeyHint="next" data-q value={x[f]} onChange={e=>upd(i,f,e.target.value)} onKeyDown={nextField} placeholder="–" aria-label={"Kills "+t}/>
     <button type="button" className={"dbf-w"+(won?" on":"")} aria-pressed={won} onClick={()=>upd(i,"win",t)}>{won?"VICTOIRE":"WIN"}</button></div>;})}
    <div className="dbf-f">{x.win?<span className={x.ct?(x.win===x.ct?"rad":"dire"):""}>{x.ct?(x.win===x.ct?"Radiant Victory":"Dire Victory"):"Victoire "+teamAbbr(x.win)}</span>:<span>Kills d'équipe · gagnant</span>}{!isNaN(a)&&!isNaN(b)?<span>{a+b} kills au total</span>:null}</div>
   </div>}
   {!lol&&G!=="Dota2"&&<>{[[A,"a",a,b],[B,"b",b,a]].map(([t,f,me,op])=><div className="mrow" key={f}><div className="who">{L(t,m.game,22)}<span className="n">{t}</span>
     <button className={"bdg"+(x.pick===t?"":" off")} aria-pressed={x.pick===t} onClick={()=>setPick(i,t)}>PICK</button>
     {rounds&&<button className={"bdg ct"+(x.ct===t?"":" off")} aria-pressed={x.ct===t} onClick={()=>upd(i,"ct",x.ct===t?"":t)}>CT</button>}</div>
     {rounds?<input className={"rin "+(!isNaN(me)&&!isNaN(op)&&me!==op?(me>op?"w":"l"):"")} type="number" inputMode="numeric" enterKeyHint="next" data-q value={x[f]} onChange={e=>upd(i,f,e.target.value)} onKeyDown={nextField} placeholder="–" aria-label={"Rounds "+t}/>
      :<button className="bdg" aria-pressed={x.win===t} style={{justifySelf:"end",background:x.win===t?"var(--wn)":"transparent",color:x.win===t?"#13301A":"var(--dm)",border:"1px solid var(--ln)"}} onClick={()=>upd(i,"win",t)}>WIN</button>}</div>)}
    <div className="dec"><span>{r?r+" rounds"+(ot?" · prolongation":""):rounds?"Score en rounds":""}</span><button aria-pressed={x.pick==="Decider"} onClick={()=>setPick(i,"Decider")}>Decider</button></div></>}
   {lol&&<div className={"lol"+(lgK?" lg-"+lgK:"")}>
    <div className="lol-h"><span className="s">{L(A,m.game,22)}{teamAbbr(A)}</span>
     <span className="kc"><span className="k"><input type="number" readOnly tabIndex={-1} title="Somme des kills des joueurs" value={kA||kB?String(kA):""} onKeyDown={nextField} placeholder="–" aria-label={"Kills équipe "+A}/><span style={{fontSize:14,color:"#6B7C90"}}>⚔</span><input type="number" readOnly tabIndex={-1} title="Somme des kills des joueurs" value={kA||kB?String(kB):""} placeholder="–" aria-label={"Kills équipe "+B}/></span><small>KILLS · GAME {i+1}</small></span>
     <span className="s r">{teamAbbr(B)}{L(B,m.game,22)}</span></div>
    <div className="lol-w top">{[A,B].map((t,ti)=><button key={t} className={ti?"rd":"b"} aria-pressed={x.win===t} onClick={()=>upd(i,"win",t)}>{L(t,m.game,20)}Victoire {teamAbbr(t)}{x.win===t?" ✓":""}</button>)}</div>

    {Array.from({length:Math.max(Object.keys(roster[A]).length,Object.keys(roster[B]).length,5)}).map((_,j)=>{const side=(t,cls)=>{const e=Object.entries(roster[t])[j];
      if(!e)return <div className={"lol-p "+cls}><button type="button" onClick={()=>setPlFor({k:null,n:({0:"Top",1:"Jungle",2:"Mid",3:"Bot",4:"Support"})[j]+" · "+t,t,add:true})} style={{height:34,padding:"0 12px",borderRadius:8,border:"1px dashed #F59E0B",background:"rgba(245,158,11,.08)",color:"#FBBF24",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>＋ Ajouter le joueur</button></div>;
      const [k,n]=e;const v=pk[(i+1)+"|"+k]||{};const img=champImg(v.c,ver);
      const plL=findPlG(k,t);const ph=plL?getAvatarSrc(plL):null;
      return <div className={"lol-p "+cls}><button type="button" className="ic" onClick={()=>setCp({i,k,n,q:"",s:false})} aria-label={"Choisir le champion de "+n} style={{border:"none",padding:0,cursor:"pointer"}}>{img?<img src={img} alt={v.c} onError={ev=>{ev.target.style.display="none";}}/>:"?"}</button>
       <span className="nm"><span style={{display:"flex",alignItems:"center",gap:4,flexWrap:"nowrap",minWidth:0}}><b role="button" tabIndex={0} onClick={()=>setAdvFor({i,k,n,t})} style={{cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5,minWidth:0}}>
        <span style={{fontSize:fitFs(plL?plL.name:n,14,9)}}>{plL?plL.name:n}</span>{v.adv?<span style={{width:5,height:5,borderRadius:3,background:"#0AC8B9"}}/>:null}</b>
        {plL&&plL.team?<span title={"Club dans ta base : "+plL.team} style={{display:"inline-flex"}}>{L(plL.team,m.game,16)}</span>:null}
        {plL?<CheckIc s={14} title={"Associé à "+plL.name+" ("+G+")"}/>:<button type="button" title="Associer ce joueur" aria-label={"Associer "+n} onClick={()=>setPlFor({k,n,t})} style={{border:"none",background:"rgba(245,158,11,.14)",borderRadius:5,color:"#FBBF24",cursor:"pointer",fontSize:12,padding:"0 4px"}}>⚙</button>}</span><button type="button" onClick={()=>setCp({i,k,n,q:"",s:true})} aria-label={"Rechercher un champion pour "+n} style={{display:"flex",alignItems:"center",gap:4,marginTop:2,padding:0,border:"none",background:"none",color:v.c?"#E5E7EB":"#8A94A3",fontSize:11.5,cursor:"pointer"}}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span style={{fontSize:fitFs(v.c||"Champion",11.5,12)}}>{v.c||"Champion"}</span></button></span>
       {(v.k===undefined||v.k==="")&&(miss[i]||[]).length>0?<button type="button" className="qm" onClick={()=>setMissFor({i,k,n,t})} aria-label={"Attribuer les stats de "+n}>?</button>
       :<input className="kk" type="number" inputMode="numeric" enterKeyHint="next" data-q value={v.k||""} onChange={ev=>setP(i,k,"k",ev.target.value)} onKeyDown={nextField} placeholder="K" aria-label={"Kills "+n}/>}
       {v.adv&&v.adv.d!=null?<span className="kda" title="K / D / A (kills = 1er chiffre)">{(v.k||0)+"/"+v.adv.d+"/"+v.adv.a}</span>:null}</div>;};
     return <div className="lol-r" key={j}>{side(A,"")}<span className="ro"><RoleIc r={LOL_ROLES[j]} s={18}/></span>{side(B,"r")}</div>;})}
    <ScorePaste known={knownP} onDur={(ii,sec)=>{setDurs(o=>({...o,[ii]:sec}));try{localStorage.setItem("v7_dur|"+m.key+"|"+ii,String(sec));}catch(e){}}} i={i} roster={roster} A={A} B={B} setP={setP} hsOn={false} srcName="Liquipedia"  onExtra={addExtra} onMiss={(ii,l)=>setMiss(o=>({...o,[ii]:l}))}/>
   </div>}
   {lol&&W.length>0&&<div className="warn" style={{marginTop:8}}>{W.map((w,j)=><div key={j}><PI n="alert" s={12}/> {w}</div>)}</div>}
  </section>;})}
  {!lol&&<div className="stp">{G==="Dota2"?"Matchs OpenDota":"Scoreboards"} · <SrcBadge g={G}/></div>}
  {!lol&&maps.slice(0,shownN).map((x,i)=>{const isO=open===i;const r=rnd(x);const kA=tot(i,A,"k"),kB=tot(i,B,"k");const W=checks(i);
   return <section className="mp sbd" key={"sb"+i}>
   <div className="sep" style={mapImg[x.name]?{backgroundImage:"linear-gradient(90deg,rgba(13,16,21,.92),rgba(13,16,21,.55)),url("+mapImg[x.name]+")",backgroundSize:"cover",backgroundPosition:"center"}:x.name&&MAPC[x.name]?{background:"linear-gradient(90deg,"+MAPC[x.name][1]+",var(--hd))"}:undefined}><span>MAP {i+1}</span>{G==="Dota2"&&!x.name?<><b>{x.a!==""&&x.b!==""?x.a+" - "+x.b:"–"}</b><em>{wOf(x)?<>{L(wOf(x),m.game,20)}<b style={{color:"#66BB6A",fontSize:13.5}}>{wOf(x)} win</b></>:null}</em></>:<><b>{x.name||"?"}</b><em>{wOf(x)?<>{L(wOf(x),m.game,20)}</>:null}{x.a!==""&&x.b!==""?x.a+" - "+x.b:""}</em></>}</div>
   {<button className="tog" onClick={()=>setOpen(isO?-1:i)}><span>{kA+kB?"✓ Scoreboard rempli":"👉 Coller le scoreboard de la map "+(i+1)}</span><span className="r">{kA+kB?(kA+kB)+" kills"+((G==="Dota2"||G==="LoL")?(durs[i]?" · "+((kA+kB)/(durs[i]/60)).toFixed(2)+" / min ("+Math.floor(durs[i]/60)+":"+String(durs[i]%60).padStart(2,"0")+")":""):(r?" · "+((kA+kB)/r).toFixed(2)+" / round":"")):"à remplir"} {isO?"▴":"▾"}</span></button>}
   {!lol&&isO&&<ScorePaste known={knownP} onDur={(ii,sec)=>{setDurs(o=>({...o,[ii]:sec}));try{localStorage.setItem("v7_dur|"+m.key+"|"+ii,String(sec));}catch(e){}}} i={i} filled={kA+kB>0} roster={roster} A={A} B={B} setP={setP} hsOn={hsOn} locked={!!pool&&!x.name} onExtra={addExtra} onMiss={(ii,l)=>setMiss(o=>({...o,[ii]:l}))} onUnknown={(ii,l)=>{/* pseudo du collage = joueur de ta base (même jeu) → relié tout seul, même s'il n'est pas dans ce club */const rest=[];l.forEach(u=>{const rk=cutNorm(u.raw||"");const pl=rk.length>=3?Object.values(allPlayers||{}).find(p=>p&&GNORM(p.game)===G&&cutNorm(p.name)===rk):null;const tm=u.t||null;if(pl&&tm){const kk=cutNorm(pl.name);setExtraP(o=>({...o,[tm]:{...(o[tm]||{}),[kk]:pl.name}}));setHideP(o=>o[tm]?{...o,[tm]:[...o[tm],kk]}:o);setTimeout(()=>assignUnk(ii,u,kk),0);}else rest.push(u);});setUnkR(o=>({...o,[ii]:rest}));}} dota={G==="Dota2"} srcName={(G==="Dota2"?"OpenDota":G==="Valorant"?"vlr.gg":G==="LoL"?"Liquipedia":"HLTV")}
     onWin={G==="Dota2"?(ii,w,kills,rad,nG)=>{if(nG>1)setBo(nG>=4?5:nG>=2?3:1);setMaps(l=>{const n=[...l];while(n.length<=ii)n.push({name:"",pick:"",ct:"",a:"",b:"",win:""});const t=dbTeam(w,A,B);
      n[ii]={...n[ii],a:kills&&kills[A]!=null?String(kills[A]):"",b:kills&&kills[B]!=null?String(kills[B]):"",...(t?{win:t}:{}),...(rad?{ct:rad}:{})};return n;});}:undefined}/>}
   {!lol&&isO&&(()=>{const rows=[];[A,B].forEach(t=>Object.keys(roster[t]||{}).forEach(k=>{if(val(i,k,"k")!=null)rows.push({k,t,n:roster[t][k]});}));const un=(unkR[i]||[]).length;if(!rows.length&&!un)return null;
     const bad=rows.filter(r=>!plIdxG.get(r.k));const ok=rows.length-bad.length;const pos=G==="Dota2"?rows.filter(r=>{const p=plIdxG.get(r.k);const v=pk[(i+1)+"|"+r.k]||{};return p&&v.pos&&DOTA_POS(p.role)!=="P"+v.pos;}).length:0;
     const pill=(c,bg)=>({display:"inline-flex",alignItems:"center",gap:5,height:26,padding:"0 10px",borderRadius:13,fontSize:12.5,fontWeight:800,color:c,background:bg,border:"none",fontFamily:"Inter,sans-serif",whiteSpace:"nowrap"});
     const all=bad.length===0&&!un&&!pos;
     return <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",padding:"8px 10px",margin:"0 0 6px",borderRadius:10,background:all?"rgba(34,197,94,.07)":"rgba(245,158,11,.07)",border:"1px solid "+(all?"rgba(34,197,94,.22)":"rgba(245,158,11,.25)")}}>
      <span style={pill("#86efac","rgba(34,197,94,.14)")}><CheckIc s={13}/>{ok} reconnu{ok>1?"s":""}</span>
      {bad.length>0&&<button type="button" onClick={()=>setPlFor({k:bad[0].k,n:bad[0].n,t:bad[0].t})} style={{...pill("#1a1000","#F59E0B"),cursor:"pointer"}}>! {bad.length} à relier</button>}
      {un>0&&<span style={pill("#FBBF24","rgba(251,191,36,.14)")}>{un} sans joueur</span>}
      {pos>0&&<span style={pill("#7dd3fc","rgba(56,189,248,.14)")}>? {pos} poste{pos>1?"s":""}</span>}
      {all&&<span style={{marginLeft:"auto",fontSize:12,fontWeight:700,color:"#86efac"}}>{rows.length}/{rows.length}</span>}
     </div>;})()}
   {!lol&&isO&&<div style={{overflowX:"auto"}}><table className="st"><thead><tr><th>Joueur</th><th>K</th>{hsOn&&<th>HS</th>}<th>K/R{hsOn&&<span style={{display:"block",opacity:.65,fontSize:10}}>HS %</span>}</th></tr></thead><tbody>
    {[A,B].map(t=><React.Fragment key={t}><tr className="team"><td colSpan={hsOn?4:3}><span style={{display:"flex",alignItems:"center",gap:9}}><label title="Changer le logo de l'équipe" style={{cursor:"pointer",display:"inline-flex"}}>{L(t,m.game,26)}<input type="file" accept="image/*" style={{display:"none"}} onChange={async e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;try{const u=await supaUploadPhoto(f,"teams");await cloudDb("players?team=eq."+encodeURIComponent(t)+"&game=eq."+encodeURIComponent(m.game),{method:"PATCH",body:{team_logo_url:u}});try{window.dispatchEvent(new CustomEvent("emeieks-team-logo",{detail:{team:t,game:m.game,url:u}}));}catch(_){}alert("Logo de "+t+" changé ✓ (visible partout au prochain chargement)");}catch(err){alert("Envoi impossible : "+(err.message||err));}}}/></label><span style={{fontSize:15.5,fontWeight:800}}>{t}</span>{Object.values(allPlayers||{}).some(p=>p&&GNORM(p.game)===G&&p.team&&teamKey0(p.team)===teamKey0(t))?<CheckIc title={"Club enregistré ("+G+")"}/>:null}
     {teamKey(t)!==teamKey0(t)&&<button type="button" title="Équipe liée à une autre : délier" onClick={()=>{if(window.confirm("Délier « "+t+" » de l'équipe à laquelle elle a été liée ?")){unlinkTeam(t);setTeqV(v=>v+1);}}} style={{height:24,padding:"0 8px",borderRadius:6,border:"1px solid #F59E0B",background:"rgba(245,158,11,.12)",color:"#FBBF24",fontSize:11,fontWeight:800,cursor:"pointer"}}>🔗 Délier</button>}<button type="button" onClick={()=>{/* téléportation : on ferme la fiche résultat puis on saute directement au club */try{onClose&&onClose();}catch(e){}setTimeout(()=>{try{window.dispatchEvent(new CustomEvent("emeieks-open-roster",{detail:{team:t,game:G}}));}catch(e){}},60);}} style={{marginLeft:"auto",height:30,padding:"0 12px",borderRadius:9,border:"1px solid rgba(167,139,250,.45)",background:"rgba(124,108,255,.14)",color:"#c4b5fd",fontWeight:800,fontSize:12.5,cursor:"pointer"}}>Équipe ›</button></span></td></tr>
     {Object.entries(roster[t]).filter(([k])=>!((unkR[i]||[]).some(u=>u.t===t)&&val(i,k,"k")==null)).filter(([k],_,arr)=>{/* 5 joueurs déjà remplis sur CETTE map → le remplaçant sans stats n'apparaît pas (il reste dans les autres maps) */const full=Object.keys(roster[t]).filter(z=>val(i,z,"k")!=null).length>=5;return !full||val(i,k,"k")!=null;}).map(([k,n])=>{const v=pk[(i+1)+"|"+k]||{};const kv=val(i,k,"k");const pl=plIdxG.get(k);const ro=String((pl&&pl.role)||"").trim();const unk=!pl&&!m.players[k];const ar=agentRole(v.c);
      return <tr key={k}><td><span style={{display:"inline-flex",alignItems:"center",gap:6,flexWrap:"nowrap",maxWidth:"100%",overflow:"hidden"}}>{(()=>{const src=pl?getAvatarSrc(pl):null;return <span role="button" tabIndex={0} title="Modifier la photo du joueur" onClick={()=>pl?openPlayerEditor(pl.name):setPlFor({k,n,t})} style={{cursor:"pointer",width:32,height:32,borderRadius:16,overflow:"hidden",background:"#1f2937",flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:800,color:"#9ca3af",border:"1px solid rgba(255,255,255,.08)"}}>{src?<img src={src} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top"}} onError={ev=>{ev.target.style.display="none";}}/>:(n||"?")[0].toUpperCase()}</span>;})()}<span role="button" tabIndex={0} onClick={()=>setAdvFor({i,k,n,t})} style={{cursor:"pointer",fontSize:14.5,fontWeight:700,maxWidth:118,overflow:"hidden",textOverflow:"ellipsis",textDecoration:v.adv?"underline dotted #60A5FA":"none",textUnderlineOffset:3}}>{n}</span>{G==="Dota2"&&pl&&v.pos&&DOTA_POS(pl.role)!=="P"+v.pos&&<button type="button" onClick={async()=>{const nr=DOTA_POS_L["P"+v.pos];if(!window.confirm("OpenDota met "+pl.name+" en position "+v.pos+" ("+nr+").\nDans ta base : "+(pl.role||"aucune position")+".\n\nMettre "+nr+" dans sa fiche ?"))return;try{await cloudDb("players?id=eq."+encodeURIComponent(pl.id),{method:"PATCH",prefer:"return=minimal",body:{role:nr}});pl.role=nr;setP(i,k,"pos",v.pos);}catch(e){alert("Erreur : "+((e&&e.message)||e));}}} title={"OpenDota : position "+v.pos+" ("+DOTA_POS_L["P"+v.pos]+") · ta base : "+(pl.role||"aucune")+" — touche pour corriger"} aria-label={"Position différente pour "+n} style={{flexShrink:0,height:20,padding:"0 6px",borderRadius:10,border:"none",background:"#38BDF8",color:"#06202c",fontSize:11,fontWeight:900,cursor:"pointer"}}>? POS {v.pos}</button>}{!pl&&<button type="button" onClick={()=>setPlFor({k,n,t})} title="Joueur pas reconnu dans ta base : touche pour le relier" aria-label={n+" pas reconnu, le relier"} style={{flexShrink:0,width:20,height:20,borderRadius:10,border:"none",padding:0,background:"#F59E0B",color:"#111",fontSize:13,fontWeight:900,cursor:"pointer"}}>!</button>}{pl&&pl.team&&teamKey(pl.team)!==teamKey(t)&&<span title={"Club dans ta base : "+pl.team} style={{display:"inline-flex",flexShrink:0}}>{L(pl.team,m.game,18)}</span>}{pl&&<CheckIc s={15} title={"Joueur enregistré ("+G+(pl.team?" · "+pl.team:"")+")"}/>}{v.src&&cutNorm(v.src)!==k&&<span title={"Dans le collage, ce joueur s'appelle « "+v.src+" » : vérifie que c'est bien lui"} style={{flexShrink:0,display:"inline-flex",alignItems:"center",gap:3,height:20,padding:"0 6px",borderRadius:10,background:"#F59E0B",color:"#111",fontSize:11,fontWeight:900}}>! {v.src}</span>}<button type="button" title={pl?"Changer / désattribuer ce joueur":"Associer ce joueur"} aria-label={(pl?"Changer ":"Associer ")+n} onClick={()=>setPlFor({k,n,t})} style={{flexShrink:0,width:24,height:24,border:"none",borderRadius:6,background:"transparent",color:"#8A94A3",opacity:pl?.55:1,cursor:"pointer",fontSize:14,padding:0}}>⚙</button>{G==="Dota2"&&v.c&&<img src={heroImg(v.c)} alt={v.c} title={v.c} style={{width:40,height:23,objectFit:"cover",borderRadius:5,border:"1px solid rgba(224,48,30,.35)",flexShrink:0}} onError={e=>{e.target.style.display="none";}}/>}
       {ro&&!/player|joueur/i.test(ro)&&((G==="LoL"||G==="Dota2")?<span title={ro} style={{display:"inline-flex",flexShrink:0}}><PosIcon role={ro} game={G} size={16}/></span>:G==="CS2"&&/awp|igl/i.test(ro)?<span className="rl" title={ro} style={{flexShrink:0}}>{/awp/i.test(ro)?"AWP":"IGL"}</span>:null)}
       {G==="Valorant"&&<select value={v.c||""} onChange={e=>setP(i,k,"c",e.target.value)} aria-label={"Agent de "+n} style={{height:22,maxWidth:96,background:ar?VAL_ROLE_C[ar]+"22":"var(--rw)",color:ar?VAL_ROLE_C[ar]:"var(--dm)",border:"1px solid "+(ar?VAL_ROLE_C[ar]:"var(--ln)"),borderRadius:3,fontSize:11,fontWeight:700}}><option value="">Agent</option>{Object.entries(VAL_AGENTS).map(([r,l])=><optgroup key={r} label={r}>{l.map(a=><option key={a}>{a}</option>)}</optgroup>)}</select>}
       {ar&&<span className="rl" style={{background:VAL_ROLE_C[ar],color:"#111"}}>{ar.toUpperCase()}</span>}</span></td>
      <td style={{whiteSpace:"nowrap"}}>{(v.k===undefined||v.k==="")&&(miss[i]||[]).length>0?<button type="button" className="qm" style={{width:36,height:28}} onClick={()=>setMissFor({i,k,n,t})} aria-label={"Attribuer les stats de "+n}>?</button>:<input className="num" type="number" inputMode="numeric" enterKeyHint="next" data-q value={v.k||""} onChange={e=>setP(i,k,"k",e.target.value)} onKeyDown={nextField} aria-label={"Kills "+n}/>}</td>
      {hsOn&&<td><input className="num" type="number" inputMode="numeric" enterKeyHint="next" data-q value={v.h||""} onChange={e=>setP(i,k,"h",e.target.value)} onKeyDown={nextField} aria-label={"Headshots "+n}/></td>}
      <td className="cut">{r&&kv!=null?(kv/r).toFixed(2):"–"}{hsOn&&<span style={{display:"block",fontSize:11,opacity:.7,marginTop:1}}>{kv&&val(i,k,"h")!=null?Math.round(val(i,k,"h")/kv*100)+"%":"–"}</span>}</td></tr>;})}
     {(unkR[i]||[]).filter(u=>u.t===t||(!u.t&&t===B&&false)).map(u=><tr key={u.id} style={{background:"rgba(251,191,36,.05)"}}><td><span style={{display:"inline-flex",alignItems:"center",gap:8}}>
       {u.c?<img src={heroImg(u.c)} alt="" style={{width:44,height:25,objectFit:"cover",borderRadius:4}} onError={e=>{e.target.style.display="none";}}/>:null}
       {!u.c&&<span style={{fontSize:14.5,fontWeight:700}}>Héros ?</span>}<span style={{fontSize:12,color:"#FBBF24"}} title={u.raw}>{u.raw?u.raw+" · ":""}pas reconnu</span>
       <button type="button" title="Attribuer à un joueur" aria-label={"Attribuer "+(u.c||u.raw)} onClick={()=>setPlFor({k:null,n:(u.c||"Héros")+" · "+u.k+" kills",t,unk:{i,u}})} style={{border:"none",background:"transparent",color:"#8A94A3",cursor:"pointer",fontSize:14}}>⚙</button></span></td>
      <td>{u.k}</td>{hsOn&&<td>–</td>}<td className="cut">{r?(u.k/r).toFixed(2):"–"}</td></tr>)}
     {Object.keys(roster[t]||{}).length<5&&<tr><td colSpan={hsOn?4:3} style={{padding:"4px 10px"}}><button type="button" onClick={()=>setPlFor({k:null,n:"Joueur · "+teamAbbr(t),t,add:true})} style={{height:30,padding:"0 12px",borderRadius:8,border:"1px dashed rgba(251,191,36,.5)",background:"transparent",color:"#FBBF24",fontSize:12.5,fontWeight:800,cursor:"pointer"}}>＋ Ajouter un joueur ({teamAbbr(t)})</button></td></tr>}
     <tr className="tot"><td>Total {teamAbbr(t)}</td><td>{tot(i,t,"k")}</td>{hsOn&&<td>{tot(i,t,"h")}</td>}<td>{r?(tot(i,t,"k")/r).toFixed(2):"–"}{hsOn&&<span style={{display:"block",fontSize:11,opacity:.7,marginTop:1}}>{tot(i,t,"k")?Math.round(tot(i,t,"h")/tot(i,t,"k")*100)+"%":"–"}</span>}</td></tr></React.Fragment>)}
    <tr className="tot"><td>Total map</td><td>{kA+kB}</td>{hsOn&&<td>{tot(i,A,"h")+tot(i,B,"h")}</td>}<td>{r?((kA+kB)/r).toFixed(2):"–"}{hsOn&&<span style={{display:"block",fontSize:11,opacity:.7,marginTop:1}}>{kA+kB?Math.round((tot(i,A,"h")+tot(i,B,"h"))/(kA+kB)*100)+"%":"–"}</span>}</td></tr></tbody></table></div>}
   {W.length>0&&isO&&<div className="warn" style={{marginTop:8}}>{W.map((w,j)=><div key={j}><PI n="alert" s={12}/> {w}</div>)}</div>}
   {!lol&&isO&&i<shownN-1&&<button className="next" onClick={()=>setOpen(i+1)}>Map {i+2} ›</button>}
  </section>;})}
  {wrong.length>0&&<div role="alert" style={{background:"rgba(226,86,79,.12)",borderLeft:"3px solid var(--ls)",padding:"9px 12px",fontSize:13,color:"#F5B4AF",lineHeight:1.45}}>
   <b style={{color:"#fff"}}>{wrong.length} pari{wrong.length>1?"s":""} ne correspond{wrong.length>1?"ent":""} pas au résultat saisi</b>
   {wrong.map(x=><div key={x.b.id}>· {capName(x.b.player)} Map {x.n} {x.b.overUnder==="Over"?"Over":"Under"} {x.line}{x.b.isHeadshot?" HS":""} : enregistré <b>{LB[x.b.status]||x.b.status}</b>, le résultat ({x.v}) dit <b>{LB[x.res]}</b></div>)}
   </div>}
  {(()=>{const taken=b=>(bets||[]).some(x=>aliasOf(x.player)===aliasOf(b.player)&&String(x.mapTag||"").replace(/\D/g,"")===String(b.map)&&Math.abs((parseFloat(String(x.description||"").split(" ")[1])||-99)-Number(b.book_line))<.01&&String(x.overUnder||"").toLowerCase()===b.side);
   const L=(evM||[]).filter(a=>{const [t1,t2]=String(a.match||"").split(/\s+vs\.?\s+/i);return [t1,t2].filter(Boolean).every(t=>same(t,A)||same(t,B));}).filter(a=>!taken(a));
   if(!L.length)return null;return <section className="bx"><div className="bx-h">Envoyés par le bot · pas pris<span style={{color:"var(--dm)",fontWeight:600}}>{L.length}</span></div>
    <div style={{overflowX:"auto"}}><table className="st"><thead><tr><th>Joueur</th><th>Map</th><th>Pari</th><th>Cote</th><th>Écart</th><th></th></tr></thead><tbody>
     {L.sort((x,y)=>Number(y.edge)-Number(x.edge)).map(a=><tr key={a.key}><td>{capName(a.player)}</td><td>{a.map}</td><td>{a.side==="over"?"O":"U"} {a.book_line}{a.stat==="headshots"?" HS":""}</td><td>{Number(a.book_odds).toFixed(2)}</td><td>{a.edge}</td><td><span className="pill" style={{background:"rgba(124,58,237,.22)",color:"#c4b5fd"}}>BOT</span></td></tr>)}
    </tbody></table></div></section>;})()}
  <section className="bx"><div className="bx-h">Paris sur ce match<span style={{color:"var(--dm)",fontWeight:600}}>{shown.length}</span>
   <button onClick={()=>setAddOpen(v=>!v)} style={{marginLeft:"auto",border:"1px solid var(--ln)",borderRadius:2,background:"transparent",color:"var(--lk)",fontWeight:700,fontSize:12,padding:"4px 8px",cursor:"pointer"}}>{addOpen?"Fermer":"+ Ajouter"}</button>
   {mineB.some(x=>!(bm[String(x.b.id)]&&bm[String(x.b.id)].team1&&bm[String(x.b.id)].team1!=="__exclu__"))&&<button onClick={()=>shown.forEach(x=>link(x.b,true))} title="Confirme que ces paris sont bien sur ce match : ils y restent attachés pour de bon" style={{marginLeft:6,border:"1px solid var(--wn)",borderRadius:2,background:"transparent",color:"var(--wn)",fontWeight:700,fontSize:12,padding:"4px 8px",cursor:"pointer"}}>Valider</button>}
   {todo.length>0&&<button className="go" style={{marginLeft:6}} onClick={settle}>Régler {todo.length}</button>}</div>
   
   {addOpen&&<div style={{padding:"6px 10px 10px",borderBottom:"1px solid var(--ln)"}}>
    {others.length?others.slice(0,30).map(b=><button key={b.id} onClick={()=>link(b,true)} style={{display:"flex",width:"100%",gap:8,alignItems:"center",padding:"7px 8px",marginBottom:4,border:"1px solid var(--ln)",borderRadius:2,background:"var(--rw)",color:"var(--fg)",cursor:"pointer",textAlign:"left",fontSize:13}}>
     <b>{capName(b.player)}</b><span style={{color:"#FBBF24",fontSize:11.5,fontWeight:700}}>{b.mapTag}</span><span style={{color:"var(--sf)"}}>{b.description}</span><span style={{marginLeft:"auto",color:"var(--dm)",fontSize:12}}>{String(b.datetime||"").slice(5,16).replace("T"," ")}</span></button>)
     :<div style={{fontSize:12.5,color:"var(--dm)"}}>Aucun autre pari trouvé.</div>}</div>}
   {wrong.length>0&&<div role="alert" style={{margin:8,padding:"8px 10px",borderRadius:4,background:"rgba(239,68,68,.15)",border:"1px solid #EF4444",color:"#FCA5A5",fontSize:12.5,fontWeight:700}}><PI n="alert" s={13}/> {wrong.length} erreur{wrong.length>1?"s":""} : {wrong.map(x=>capName(x.b.player)+" "+(x.b.overUnder==="Over"?"O":"U")+x.line+" (enregistré "+x.b.status+", réel "+x.res+")").join(" · ")}</div>}
   {shown.length===0&&<div style={{padding:"10px 12px",fontSize:12.5,color:"var(--dm)"}}>Aucun pari</div>}
   {shown.length>0&&<>
   <div style={{overflowX:"auto"}}><table className="st"><thead><tr><th>Joueur</th><th>Map</th><th>Pari</th><th>Cote</th><th>Réel</th><th></th></tr></thead><tbody>
    {shown.map(x=>{const lk=bm[String(x.b.id)];const sure=lk&&lk.team1&&lk.team1!=="__exclu__";return <tr key={x.b.id}><td>{capName(x.b.player)} {sure?<span title="Rattaché" style={{color:"#22C55E"}}><PI n="lock" s={11}/></span>:<span style={{fontSize:10,fontWeight:700,color:"#E8A93A"}}>auto</span>}</td><td>{x.n}{x.ot?<span className="pill" style={{background:"var(--ot)",color:"#2A1C05",marginLeft:4}}>OT</span>:null}</td>
     <td>{x.b.overUnder==="Over"?"O":"U"} {isNaN(x.line)?"?":x.line}{x.b.isHeadshot?" HS":""}</td><td>{Number(x.b.odds).toFixed(2)}</td><td style={{fontWeight:700,color:"#fff"}}>{x.v==null?"–":x.v}</td>
     <td><span className={"pill "+(x.res||"wait")}>{x.res?LB[x.res]:"…"}</span>{x.b.status!=="pending"&&x.res&&x.res!==x.b.status&&<span title={"Enregistré : "+x.b.status} style={{color:"var(--ls)",marginLeft:4,fontWeight:900}}>!</span>}
      <button onClick={()=>link(x.b,false)} aria-label={"Retirer ce pari du match"} title="Ce pari n'est pas sur ce match" style={{marginLeft:6,border:"none",background:"none",color:"var(--dm)",cursor:"pointer",fontSize:14}}>×</button></td></tr>;})}</tbody></table></div></>}
   {!mineB.length&&!addOpen&&<div style={{padding:"10px 12px",fontSize:12.5,color:"var(--dm)"}}>Aucun pari relié à ce match.</div>}
  </section>
  <SimLinkBox mk={mk} m={m} G={G}/>
  {(()=>{// lignes Betby au-dessus du seuil pour ce match, réglées avec ce que tu viens de taper
   const live=[];maps.forEach((x,i)=>[A,B].forEach(t=>Object.entries(roster[t]).forEach(([k])=>{const kv=val(i,k,"k");if(kv==null)return;live.push({pkey:k,map_no:i+1,day:m.day,team:t,match_key:mk,kills:kv,hs:val(i,k,"h"),ot:isOT(x)});})));
   const P=potJoin(pots.filter(x=>hsOn||x.stat!=="headshots"),live).map(x=>({...x,hs:x.stat==="headshots",n:x.player,ot:x.r.ot})).filter(x=>x.res!=="void");
   const got=new Set(P.map(x=>x.r.map_no+"|"+x.r.pkey));potRows.forEach(x=>{if(got.has(x.map_no+"|"+x.pkey))return;const cur=live.find(l=>l.pkey===x.pkey&&l.map_no===x.map_no);if(!cur)return;
    [false,true].forEach(hs=>{if(hs&&!hsOn)return;potOf({...x,kills:cur.kills,hs:cur.hs},hs).forEach(p=>{if(p.res!=="void")P.push({...p,hs,n:x.player,map:x.map_no,ot:cur.ot});});});});P.sort((a,b)=>a.map-b.map||b.e-a.e);
   if(!P.length)return null;const w=P.filter(p=>p.res==="won").length,l=P.filter(p=>p.res==="lost").length;const pr=P.reduce((t,p)=>t+(p.res==="won"?p.o-1:p.res==="lost"?-1:0),0);
   return <section className="bx"><div className="bx-h">Bets potentiels du match<span style={{color:"var(--dm)",fontWeight:600}}>{P.length}</span><span style={{marginLeft:"auto",fontSize:12.5,color:pr>=0?"var(--wn)":"var(--ls)"}}>{w}-{l} · {(pr>0?"+":"")+pr.toFixed(2)} u</span></div>
    <div style={{overflowX:"auto"}}><table className="st"><thead><tr><th>Joueur</th><th>Map</th><th>Bet</th><th>Cote</th><th>Écart</th><th>Réel</th><th></th></tr></thead><tbody>
     {P.map((p,i)=><tr key={i}><td>{p.n} <span className="pill" style={{marginLeft:4,fontSize:9.5,background:p.is_ev?"rgba(167,139,250,.18)":"rgba(156,163,175,.15)",color:p.is_ev?"#c4b5fd":"#cbd5e1",border:"1px solid "+(p.is_ev?"rgba(167,139,250,.45)":"rgba(156,163,175,.35)")}}>{p.is_ev?"BOT":"SIM"}</span></td><td>{p.map}{p.ot?<span className="pill" style={{background:"var(--ot)",color:"#2A1C05",marginLeft:4}}>OT</span>:null}</td><td>{p.side==="under"?"U":"O"} {p.L}{p.hs?" HS":""}</td><td>{p.o.toFixed(2)}</td><td>+{Number(p.e.toFixed(2))}</td><td style={{fontWeight:700,color:"#fff"}}>{p.v}</td><td><span className={"pill "+p.res}>{LB[p.res]}</span></td></tr>)}</tbody></table></div></section>;})()}
  {msg&&<div className="msg" role="status" style={{color:msg.startsWith("✓")?"var(--wn)":"var(--ls)"}}>{msg}</div>}
  <button className="save" onClick={save} disabled={busy||!nMaps} style={forceSave?{background:"#B45309"}:undefined}>{busy?"…":forceSave?"! Enregistrer quand même":"Enregistrer le match"}</button>
  {delStep===0?<button onClick={()=>setDelStep(1)} style={{height:38,border:"1px solid var(--ln)",borderRadius:3,background:"transparent",color:"var(--ls)",fontWeight:700,fontSize:13.5,cursor:"pointer"}}>Effacer ce match</button>
   :<div style={{display:"flex",gap:6,alignItems:"center",padding:"8px 10px",background:"rgba(226,86,79,.12)",borderRadius:3}}><span style={{flex:1,fontSize:13,color:"#F5B4AF"}}>Effacer le score, les maps et les stats joueurs de ce match ? Tes paris ne sont pas touchés.</span>
    <button onClick={()=>setDelStep(0)} style={{height:32,padding:"0 10px",border:"1px solid var(--ln)",borderRadius:2,background:"transparent",color:"var(--sf)",cursor:"pointer"}}>Annuler</button>
    <button onClick={delMatch} style={{height:32,padding:"0 10px",border:"none",borderRadius:2,background:"var(--ls)",color:"#fff",fontWeight:700,cursor:"pointer"}}>Effacer</button></div>}
 </>);
}

// Bets potentiels = chaque joueur × map saisi dans Résultats dont l'écart (ligne Betby figée vs cut PP par map) passe le seuil
export const POT_MIN={LoL:{under:.5,over:.75},CS2:{under:1,over:1.5},Dota2:{under:1,over:1.5},Valorant:{under:1,over:1.5}};
export const potOf=(x,hs)=>{const G=GNORM(x.game);const T=POT_MIN[G];if(!T)return [];const line=hs?x.bb_hs_line:x.bb_line;const ppl=hs?x.pp_hs_line:x.pp_line,ppm=hs?x.pp_hs_maps:x.pp_maps;const v=hs?x.hs:x.kills;
 if(line==null||ppl==null||!ppm||v==null)return [];const per=Number(ppl)/String(ppm).split("+").length;const L=Number(line);const out=[];
 [["under",L-per,Number(hs?x.bb_hs_under:x.bb_under)],["over",per-L,Number(hs?x.bb_hs_over:x.bb_over)]].forEach(([side,e,o])=>{if(e>=T[side]-1e-9&&o>1)out.push({side,e:Math.round(e*100)/100,o,L,v,per,res:v===L?"void":(side==="under"?v<L:v>L)?"won":"lost"});});return out;};
// relie une ligne pot_bets au résultat saisi du joueur sur cette map (même joueur, même n° de map, jour ±1, mêmes équipes)
// pré-match seulement : une ligne mise à jour après le début du match (cote live) est écartée
export const potPre=x=>true;   // avant-match ET live : tous les paris Simulation du match (les live étaient masqués → maps 2-3 manquantes)
export function potJoin(pots,pr){pots=pots.filter(potPre);const idx={};pr.forEach(x=>{(idx[x.pkey+"|"+x.map_no]=idx[x.pkey+"|"+x.map_no]||[]).push(x);});const out=[];const seen=new Set();
 pots.forEach(x=>{const C=idx[x.pkey+"|"+x.map]||[];const d=new Date(String(x.day)+"T12:00:00Z").getTime();
  // mêmes DEUX équipes (la clé du match = équipes triées | jour) : évite le match du lendemain de la même équipe
  const pairOk=c=>{const P=String(c.match_key||"").split("|")[0].split("~").filter(Boolean);if(!x.match||P.length<2)return true;const T=String(x.match).replace(/\s*MAPS?\s*\d.*$/i,"").split(/\s+vs\.?\s+/i).map(teamKey);
   return T.length===2&&T.every(t=>P.some(q=>t&&q&&(t===q||t.includes(q)||q.includes(t))));};
  const r=C.find(c=>Math.abs(new Date(c.day+"T12:00:00Z")-d)<=864e5&&pairOk(c));
  if(!r)return;const v=x.stat==="headshots"?r.hs:r.kills;if(v==null)return;const k=x.pkey+"|"+x.stat+"|"+x.side+"|"+x.map+"|"+x.line+"|"+r.match_key;if(seen.has(k))return;seen.add(k);
  const L=Number(x.line);out.push({...x,v,L,o:Number(x.odds),e:Number(x.edge),r,res:v===L?"void":(x.side==="under"?v<L:v>L)?"won":"lost"});});return out;}
