// Point de départ du site : état général et navigation
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BK_LOGOS } from "./donnees/images.js";
import { ALL_GAMES, DEFAULT_BK, EMPTY_ARR, FR_MONTHS, STATUS_CFG } from "./donnees/reglages.js";
import { CUR, CURS, GNORM, adjToBet, betProfit, calcProfit, cutNorm, fmtM, isAdjBet, localYMD, normalizeRole, nowDT, psAgg,
  teamKey, toDateKey } from "./logique/calculs.js";
import { BET_SELECT, EMPTY_FORM, EMPTY_MAP_ROW, SOFT_DEL, SUPA_KEY, SUPA_URL, cloudDb, convRow, dqFlush, dqGet, dqSet, idbGet,
  idbSet, normalizeBet, sameJ, supaAllIds, supaBetsByIds, supaDeleteManyBets, supaDeleteOneBet, supaFetch,
  supaInsertNewBets, supaPullBets, supaPullSince, supaPushBets, supaRestoreBet } from "./donnees/supabase.js";
import { _CUSTOM_CLUBS, _GLOBAL_MEDIA_STORE, definir__CUSTOM_CLUBS, definir__GLOBAL_MEDIA_STORE, getAvatarSrc, parseMediaRows,
  supaDeletePlayer, supaFetchPlayers, supaUpdateMediaRow } from "./donnees/photos.js";
import { GameLogo, Ic } from "./composants/base.jsx";
import { ASSETS, _MEDIA_TOUCH, accOn, applyMediaStore, bpl, buildLogoIdx, capName, clubOfBet, effectiveTournament, findLogo,
  notifyAssets, ppEdgeEq, setAssets, teamAbbr, useLogoColor, useSharedSetting } from "./composants/logos.jsx";
import { _ouOf, evPerMap, simRuleOk } from "./logique/simulation.js";
import { BetRow, NavIconAnalyse, NavIconHome, NavIconParis } from "./paris/LignePari.jsx";
import { PPHistModal, muteMatch, ppRowsOf } from "./bot/Board.jsx";
import { NavIconSuivi } from "./joueurs/CarteJoueur.jsx";
import { TourSheet, _LEAGUES_SEEN, definir__LEAGUES_SEEN } from "./clubs/Clubs.jsx";
import { MesParisView } from "./paris/MesParis.jsx";
import { ClubSheet, Explorer, WeeklyRecap, exRole } from "./stats/Explorateur.jsx";
import { bkBalances } from "./reglages/Reglages.jsx";
import { AdviceChip, PlayerEditSheet, PlayerSheet } from "./joueurs/FicheJoueur.jsx";
import { detailStats, ecranStats } from "./ecrans/Stats.jsx";
import { ecranAccueil, fenetreCourbe } from "./ecrans/Accueil.jsx";
import { ecranAjouter } from "./ecrans/Ajouter.jsx";
import { ecranSuivi } from "./ecrans/Suivi.jsx";
import { ecranFiltres, fenetreCalendrier, fenetreDiviser, fenetreJoueur, fenetreSynchro, fenetreTournoi } from "./ecrans/Fenetres.jsx";

export function AppMain(){
 // Register Service Worker for image caching
 useEffect(()=>{
  if('serviceWorker' in navigator){
   navigator.serviceWorker.register('/sw.js').catch(()=>{});
  }
 },[]);

 const [bets,setBets]=useState([]);
 const [bankroll,setBankroll]=useState(5000);
 const [manualTier,setManualTier]=useState(()=>{try{const s=localStorage.getItem("v7_manual_tier");return s?parseInt(s):null;}catch(e){return null;}});
 const [quickUnits,setQuickUnits]=useState(()=>{try{const s=localStorage.getItem("v7_quick_units");if(s){const a=JSON.parse(s);if(Array.isArray(a)&&a.length===6)return a;}}catch(e){}return[0.75,1,1.25,1.5,1.75,2];});
 const [players,setPlayers]=useState(()=>(()=>{try{const v=JSON.parse(localStorage.getItem("emeieks_cache_players")||"null");return v||{};}catch(e){return {};}})()); // { name_lowercase: {id,name,game,league,role,team,avatar_url,avatar_file} }

 const [bookmakers,setBookmakers]=useState(()=>(()=>{try{const v=JSON.parse(localStorage.getItem("emeieks_cache_bk")||"null");return v||DEFAULT_BK;}catch(e){return DEFAULT_BK;}})());
 const [form,setForm]=useState({...EMPTY_FORM,datetime:nowDT()});const [ppHist,setPpHist]=useState(null);
 // Map 2 et plus → PrizePicks « Map 3 » automatiquement
 const evPrefillRef=useRef(false);
 useEffect(()=>{const t=form.mapTag;if(evPrefillRef.current){evPrefillRef.current=false;return;}if(!t||form.ppMapType==="HIDE")return;const n=parseInt(String(t).replace(/\D/g,""));
  if(n>=2&&form.ppMapType!=="Map 3")setForm(f=>({...f,ppMapType:"Map 3",ppDescription:""}));
  else if(n===1&&form.ppMapType==="Map 3")setForm(f=>({...f,ppMapType:"Map 1+2",ppDescription:""}));},[form.mapTag]);
 // Dernier cut PrizePicks du joueur : Map 1 → Map 1+2 / 1+2+3 · Map 2+ → Map 3 / 4 / 5 (le plus récent)
 const [ppOpp,setPpOpp]=useState(null);const [ppPrev,setPpPrev]=useState(null);const ppAutoRef=useRef("");
 useEffect(()=>{const nm=(form.autoInfo&&form.autoInfo.name)||form.player;if(!nm||nm.length<2||form.ppMapType==="HIDE"){setPpOpp(null);return;}
  const n=parseInt(String(form.mapTag||"Map 1").replace(/\D/g,""))||1;const fmts=n>=2?["3","4","5"]:["1+2","1+2+3"];const stat=form.isHeadshot?"headshots":"kills";let stop=false;
  const t=setTimeout(async()=>{try{const all=await ppRowsOf(nm);const r=all.filter(x=>x.stat===stat&&fmts.includes(String(x.maps)));
   if(stop)return;const x=r&&r[0];if(!x){setPpOpp(null);setPpPrev(null);return;}
   {const cl=t=>teamKey(String(t||"").replace(/\s*MAPS?\s*\d.*$/i,""));const pv=r.find(y=>String(y.maps)===String(x.maps)&&(cl(y.match)!==cl(x.match)||String(y.start||"").slice(0,10)!==String(x.start||"").slice(0,10)));
    setPpPrev(pv&&Number(pv.line)!==Number(x.line)?{line:Number(pv.line),opp:String(pv.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").trim(),now:Number(x.line)}:null);}
   const opp=String(x.match||"").replace(/\s*MAPS?\s*\d.*$/i,"").trim();setPpOpp(opp?{name:opp,cut:Number(x.line).toFixed(1)+" "+(x.maps==="1+2"?"Map 1+2":x.maps==="1+2+3"?"Map 1+2+3":"Map "+x.maps)}:null);
   const mt=x.maps==="1+2"?"Map 1+2":x.maps==="1+2+3"?"Map 1+2+3":"Map 3";const val=Number(x.line).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
   setForm(f=>{if(f.ppDescription&&f.ppDescription!==ppAutoRef.current)return f;ppAutoRef.current=val;return {...f,ppMapType:mt,ppDescription:val};});}catch(e){}},120);
  return()=>{stop=true;clearTimeout(t);};},[form.player,form.autoInfo,form.mapTag,form.isHeadshot]);
 const [stickyBK,setStickyBK]=useState(false);
 const [lockedStatus,setLockedStatus]=useState(null);
 const [view,setViewRaw]=useState("home");
 const [playerSheet,setPlayerSheet]=useState(null);
 const [addEditOpen,setAddEditOpen]=useState(false);
 const [playerEditor,setPlayerEditor]=useState(null);
 useEffect(()=>{const h=e=>setPlayerEditor(e.detail||null);window.addEventListener("emeieks-edit-player",h);return()=>window.removeEventListener("emeieks-edit-player",h);},[]);
 // Applique une fiche joueur modifiée partout (liste des joueurs + logos d'équipe)
 const applyPlayerSaved=(oldKey,np,logo)=>{
  const newKey=(np.name||"").toLowerCase().trim();
  setPlayers(prev=>{const n={...prev};if(oldKey&&oldKey!==newKey)delete n[oldKey];n[newKey]={...(prev[oldKey]||{}),...np};
   if(logo&&np.team)Object.keys(n).forEach(k=>{if(n[k].team===np.team&&n[k].game===np.game)n[k]={...n[k],team_logo_url:logo};});return n;});
  if(logo&&np.team)setTeamLogos(prev=>({...prev,[np.team+"__"+np.game]:logo}));
  return newKey;
 };
 useEffect(()=>{const h=e=>{setPform({name:"",game:"LoL",league:"",role:"",team:"",...(e.detail||{})});setModalPlayer(true);};window.addEventListener("emeieks-new-player",h);return()=>window.removeEventListener("emeieks-new-player",h);},[]);
 useEffect(()=>{const h=e=>{const d=e.detail||{};setPlayers(prev=>{const n={...prev};Object.keys(n).forEach(k=>{const p=n[k];if(p&&p.team===d.team&&p.game===d.game)n[k]={...p,league:d.league};});return n;});setCustomClubs(prev=>{const cl=(prev||{})[d.game];if(!cl||!cl.some(c=>c.name===d.team))return prev;return {...prev,[d.game]:cl.map(c=>c.name===d.team?{...c,league:d.league}:c)};});};window.addEventListener("emeieks-club-league",h);return()=>window.removeEventListener("emeieks-club-league",h);},[]);
 const [clubSheet,setClubSheet]=useState(null);
 const [addMenu,setAddMenu]=useState(false);const [entityEd,setEntityEd]=useState(null);
 useEffect(()=>{const h=e=>{const d=e.detail||{};const nm=String(d.name||"").toLowerCase().trim();if(!nm||!d.team)return;
  const ids=new Set((d.ids||[]).map(String));
  if(ids.size)setBets(prev=>prev.map(b=>ids.has(String(b.id))?{...b,team:d.team,updatedAt:Date.now()}:b));
  let pid=null;
  setPlayers(prev=>{const n={...prev};let hit=false;Object.keys(n).forEach(k=>{const p=n[k];if(p&&(p.name||"").toLowerCase().trim()===nm&&p.game===d.game){n[k]={...p,team:d.team};hit=true;pid=p.id||pid;}});if(!hit)n[nm]={name:nm,game:d.game,team:d.team};return n;});
  (async()=>{try{if(pid)await cloudDb("players?id=eq."+encodeURIComponent(pid),{method:"PATCH",body:{team:d.team}});
   else{const ex=await cloudDb("players?select=id&game=eq."+encodeURIComponent(d.game)+"&name=ilike."+encodeURIComponent(nm));if(ex&&ex[0])await cloudDb("players?id=eq."+ex[0].id,{method:"PATCH",body:{team:d.team}});else await cloudDb("players",{method:"POST",body:{name:nm,game:d.game,team:d.team}});}}catch(err){}})();
  showToast(capName(nm)+" → "+d.team+(ids.size?" · "+ids.size+" pari(s)":""));};
  window.addEventListener("emeieks-player-team",h);return()=>window.removeEventListener("emeieks-player-team",h);},[]);
 const [tourSheet,setTourSheet]=useState(null);
 useEffect(()=>{const h=e=>{const d=e.detail||{};setDuelMode(true);setDuelForm(f=>({...f,player1:d.player||"",player2:d.vs||"",winner:"player1",odds:d.odds!=null?String(d.odds):"",mapTag:"Map "+(d.map||1),ppMapType:"Map 1+2",ppLine_player1:d.pp_me!=null?String(Math.round(d.pp_me*2*2)/2):"",ppLine_player2:d.pp_vs!=null?String(Math.round(d.pp_vs*2*2)/2):""}));setView("add");};window.addEventListener("emeieks-add-duel",h);return()=>window.removeEventListener("emeieks-add-duel",h);},[]);
 useEffect(()=>{const h=e=>setTourSheet(e.detail||null);window.addEventListener("emeieks-open-tour",h);return()=>window.removeEventListener("emeieks-open-tour",h);},[]);
 const [lineBets,setLineBets]=useState(null);
 useEffect(()=>{const h=e=>{const d=e.detail||{};const ids=d.ids?new Set(d.ids):null;setBets(prev=>prev.map(b=>((ids?ids.has(String(b.id)):(b.game===d.game&&d.names.includes((b.player||"").toLowerCase().trim())))&&b.role!==d.role)?{...b,role:d.role}:b));};
  window.addEventListener("emeieks-bets-role",h);return()=>window.removeEventListener("emeieks-bets-role",h);},[]);
 useEffect(()=>{const h=e=>setClubSheet(e.detail||null);window.addEventListener("emeieks-open-club",h);return()=>window.removeEventListener("emeieks-open-club",h);},[]);
 useEffect(()=>{const h=e=>setPlayerSheet(e.detail||null);window.addEventListener("emeieks-open-player",h);return()=>window.removeEventListener("emeieks-open-player",h);},[]);
 
 const setView=useCallback(v=>{
 try{window.scrollTo({top:0,behavior:"instant"});}catch(e){}
 setViewRaw(v);
 },[]);
 const [loaded,setLoaded]=useState(false);
 // Les joueurs viennent uniquement de Supabase — pas de localStorage
 const [toast,setToast]=useState(null);
 // betConfirm removed
 const [showCal,setShowCal]=useState(false);
 const [calMonth,setCalMonth]=useState(new Date().getMonth());
 const [calFrom,setCalFrom]=useState("");const [calTo,setCalTo]=useState("");
 const [calYear,setCalYear]=useState(new Date().getFullYear());
 const [calSelected,setCalSelected]=useState(null);
 const [calGames,setCalGames]=useState([]);
 
 
 
 
 
 
 
 
 
 const [editingBet,setEditingBet]=useState(null); // null or bet object being edited
 const [sessionMode,setSessionMode]=useState(false);
 const [duelMode,setDuelMode]=useState(false);
 const [casinoMode,setCasinoMode]=useState(false);
 const [duelForm,setDuelForm]=useState({player1:"",player2:"",odds:"",stake:"",winner:"",bookmaker:"",mapTag:"Map 1",isLive:false,datetime:"",ppMapType:"",ppLine_player1:"",ppLine_player2:""});
 const [sessionMaps,setSessionMaps]=useState([{...EMPTY_MAP_ROW},{...EMPTY_MAP_ROW},{...EMPTY_MAP_ROW}]);
 const [fGames,setFGames]=useState([]);
 const [fBKs,setFBKs]=useState([]);
 const [sortByMap,setSortByMap]=useState(false);
 const [fPlayer,setFPlayer]=useState("");

 const [fStatus,setFStatus]=useState("All");
 const [fTourneys,setFTourneys]=useState(new Set()); // Set vide = tous
 const [fOverUnder,setFOverUnder]=useState("All");
 const [filtresPage,setFiltresPage]=useState(1);
 const [fLive,setFLive]=useState(false);
 const [fHeadshot,setFHeadshot]=useState(false);
 const [fDuel,setFDuel]=useState(false);
 const [fDateFrom,setFDateFrom]=useState("");
 const [fDateTo,setFDateTo]=useState("");
 const [fMinOdds,setFMinOdds]=useState("");
 const [fMaxOdds,setFMaxOdds]=useState("");
 const [fMinStake,setFMinStake]=useState("");
 const [fMaxStake,setFMaxStake]=useState("");
 const [fMinPP,setFMinPP]=useState("");
 const [fMaxPP,setFMaxPP]=useState("");
 const [fMapFilter,setFMapFilter]=useState("all");
 const [deletedBets,setDeletedBets]=useState([]);
 const [showCorbeille,setShowCorbeille]=useState(false);
 
 const [settledOrder,setSettledOrder]=useState({});
 const [fRole,setFRole]=useState("All");
 const [fLeague,setFLeague]=useState("All");
 const FILTRES_PER_PAGE=30;
 const [modalBK,setModalBK]=useState(false);
 const [splitModal,setSplitModal]=useState(null); // bet to split
 const [legEdit,setLegEdit]=useState(null);
 useEffect(()=>{setLegEdit(null);},[splitModal&&splitModal.id]);
 const [splitForm,setSplitForm]=useState({bookmaker:"",stake:"",odds:""});
 const [splitLock,setSplitLockRaw]=useState(()=>{try{return localStorage.getItem("v7_split_lock")||"";}catch(e){return "";}});
 const setSplitLock=v=>{setSplitLockRaw(v);try{localStorage.setItem("v7_split_lock",v);}catch(e){}};
 const [newBK,setNewBK]=useState("");
 const [newBKPhoto,setNewBKPhoto]=useState("");
 const [bkPhotos,setBkPhotos]=useState(()=>(()=>{try{const v=JSON.parse(localStorage.getItem("emeieks_cache_bkphotos")||"null");return v||{};}catch(e){return {};}})());
 // Cache d'affichage : joueurs + bookmakers visibles instantanément à l'ouverture (Supabase reste la référence)
 useEffect(()=>{const t=setTimeout(()=>{
  try{if(Object.keys(players).length)localStorage.setItem("emeieks_cache_players",JSON.stringify(players));}catch(e){}
  try{if(bookmakers&&bookmakers.length)localStorage.setItem("emeieks_cache_bk",JSON.stringify(bookmakers));}catch(e){}
  try{if(Object.keys(bkPhotos).length)localStorage.setItem("emeieks_cache_bkphotos",JSON.stringify(bkPhotos));}catch(e){}
 },1500);return()=>clearTimeout(t);},[players,bookmakers,bkPhotos]);
 const [customClubs,setCustomClubs]=useState({}); // {game: [{name, league, logoUrl}]}
 definir__CUSTOM_CLUBS(customClubs);
 const [mediaStore,setMediaStore]=useState({});
 const mediaLoadedRef=useRef(false); // true after initial Supabase load
 const [teamLogos,setTeamLogos]=useState(()=>{try{return JSON.parse(localStorage.getItem("v7_team_logos")||"{}");}catch(e){return {};}});
 // Couleur du club du joueur choisi dans « Ajouter un pari » (contours des cases)
 const addClubLogo=form.autoInfo?(teamLogos[(form.autoInfo.team||"")+"__"+(form.autoInfo.game||"")]||form.autoInfo.team_logo_url||null):null;
 const addClubCol=useLogoColor(addClubLogo,null);
 const addBorder="rgba(139,92,246,.2)";
 const AC=(()=>{const c=addClubCol;if(!c)return "#8b5cf6";const h=String(c).replace("#","");if(h.length<6)return c;const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);const L=(0.2126*r+0.7152*g+0.0722*b)/255;return L<0.22?"#8b5cf6":c;})(); // couleur de sélection = couleur du club
 const DEFAULT_HIDDEN_BKS=[];
 const [hiddenBKs,setHiddenBKs]=useState(()=>{try{localStorage.removeItem("v7_hidden_bks");const saved=JSON.parse(localStorage.getItem("v8_hidden_bks")||"null");if(saved!==null)return new Set(saved);return new Set(DEFAULT_HIDDEN_BKS);}catch(e){return new Set(DEFAULT_HIDDEN_BKS);}});
 const toggleHideBK=useCallback(bk=>setHiddenBKs(prev=>{const n=new Set(prev);n.has(bk)?n.delete(bk):n.add(bk);const arr=[...n];localStorage.setItem("v8_hidden_bks",JSON.stringify(arr));return n;}),[]);
 const [bkAcc]=useSharedSetting("bk_accounts",{});const [,setBetAcc]=useSharedSetting("bet_accounts",{});
 const [modalPlayer,setModalPlayer]=useState(false);
 const [pform,setPform]=useState({name:"",game:"LoL",league:"",role:"",team:""});
 const [editingPlayer,setEditingPlayer]=useState(null); // {key, data}
 // Tournois actifs par jeu: {CS2: {name:"PGL Astana 2026", end:"2026-04-10"}, ...}
 const [activeTourneys,setActiveTourneys]=useState({});
 // Tous les tournois sauvegardés (historique + réactivation)
 const [savedTourneys,setSavedTourneys]=useState({CS2:[],Dota2:[],LoL:[],Valorant:[]});
 const [confirmDelete,setConfirmDelete]=useState(false);
 const [modalTourney,setModalTourney]=useState(false); // game string ou false
const [suiviOpen,setSuiviOpen]=useState({ev:true,res:true,roster:false,tournois:true,bookmakers:false,prizepicks:false});
 const [rosterOpen,setRosterOpen]=useState(false);
 const [rosterGame,setRosterGame]=useState(null);
 const [rosterLeague,setRosterLeague]=useState(null);
 const [rosterTeam,setRosterTeam]=useState(null);
 const [editP,setEditP]=useState(null);
 const [editPForm,setEditPForm]=useState({});
 const [editPPhotoUrl,setEditPPhotoUrl]=useState("");
 const [editPSaving,setEditPSaving]=useState(false);
 const [editTeam,setEditTeam]=useState(null);
 const [teamLogoUrl,setTeamLogoUrl]=useState("");
 const [teamLogoSaving,setTeamLogoSaving]=useState(false);
 // Tournoi actif : les paris importés (robot / Betby) arrivent avec le nom brut du bookmaker (« Russia »…).
 // Si un tournoi est actif pour ce jeu, on le pose à la place de ces noms inconnus.
 useEffect(()=>{
  const now=Date.now();let changed=0;
  const fix=bets.map(b=>{const t=activeTourneys&&activeTourneys[b.game];if(!t||!t.name||b.tournament===t.name)return b;
    if(t.end&&new Date(t.end)<new Date())return b;
    const bt=String(b.tournament||"").trim();const known=(savedTourneys&&savedTourneys[b.game]||[]).includes(bt);if(bt&&known)return b;
    const d=new Date(b.datetime||b.createdAt||0).getTime();if(!d)return b;
    const from=t.start?new Date(t.start).getTime()-12*3600e3:now-3*86400e3;if(d<from)return b;
    if(t.end&&d>new Date(t.end).getTime()+86400e3)return b;
    changed++;return {...b,tournament:t.name,updatedAt:Date.now()};});
  if(changed)setBets(fix);
 // eslint-disable-next-line
 },[bets.length,activeTourneys,savedTourneys]);
 const [tourneyCal,setTourneyCal]=useState(()=>{try{if(!localStorage.getItem("v8_tour_wipe")){localStorage.removeItem("v7_tourney_cal");localStorage.removeItem("v7_saved_tourneys");localStorage.removeItem("v7_active_tourneys");localStorage.setItem("v8_tour_wipe","1");}return JSON.parse(localStorage.getItem("v7_tourney_cal")||"[]");}catch(e){return[];}});
 
 
 const [ppData,setPpData]=useState(()=>{try{const s=localStorage.getItem("v7_pp_data");return s?JSON.parse(s):[];}catch(e){return[];}});
 // Une seule bankroll : Saison 2027 (plus de saisons 2026 / multi-bankrolls)
 const season="s2027";const setSeason=()=>{};
 // Bankrolls nommées : chaque bankroll va de sa date de début jusqu'au début de la suivante
 const [bkrolls,setBkrollsRaw]=useState(()=>{let old=null;try{old=JSON.parse(localStorage.getItem("v8_bk2027")||"null")||(JSON.parse(localStorage.getItem("v7_bkrolls")||"[]").slice(-1)[0]);}catch(e){}
  return [{...(old||{}),id:"s2027",name:"Bankroll",from:"2000-01-01"}];});
 const setBkrolls=v=>setBkrollsRaw(prev=>{const n=(typeof v==="function"?v(prev):v);const one={...(prev[0]||{}),...((n&&n.find(x=>x.id==="s2027"))||{}),id:"s2027",name:"Bankroll",from:"2000-01-01"};try{localStorage.setItem("v8_bk2027",JSON.stringify(one));localStorage.removeItem("v7_bkrolls");localStorage.removeItem("v7_season");}catch(e){}return [one];});
 const [bkFlows,setBkFlowsRaw]=useState(()=>{try{const s=localStorage.getItem("v7_bk_flows");return s?JSON.parse(s):[];}catch(e){return[];}});
 const setBkFlows=v=>setBkFlowsRaw(prev=>{const n=typeof v==="function"?v(prev):v;try{localStorage.setItem("v7_bk_flows",JSON.stringify(n));}catch(e){}return n;});
 const [bkCap,setBkCapRaw]=useState(()=>{try{return parseFloat(localStorage.getItem("v7_bk_cap"))||500;}catch(e){return 500;}});
 const setBkCap=v=>{setBkCapRaw(v);try{localStorage.setItem("v7_bk_cap",String(v));}catch(e){}};
 const [taxDeposits,setTaxDepositsRaw]=useState(()=>{try{const s=localStorage.getItem("v7_tax_deposits");return s?JSON.parse(s):[];}catch(e){return[];}});
 const [adjustments,setAdjRaw]=useState(()=>{try{const s=localStorage.getItem("v7_adjustments");return s?JSON.parse(s):[];}catch(e){return[];}});
 const setAdjustments=v=>setAdjRaw(prev=>{const n=typeof v==="function"?v(prev):v;try{localStorage.setItem("v7_adjustments",JSON.stringify(n));}catch(e){}return n;});
 const setTaxDeposits=v=>setTaxDepositsRaw(prev=>{const n=typeof v==="function"?v(prev):v;try{localStorage.setItem("v7_tax_deposits",JSON.stringify(n));}catch(e){}return n;});
 
 
 
 
 
 
 
 
 const [statsGameOpen,setStatsGameOpen]=useState({});
 const [lolLiveMode,setLolLiveMode]=useState("live");
 const [lolStatMode,setLolStatMode]=useState("all");
 const [statFilt,setStatFilt]=useState(()=>{try{return JSON.parse(localStorage.getItem("stat_filt")||"{}");}catch(e){return {};}});
 const sfOf=g=>({over:true,under:true,live:true,nonlive:true,...(statFilt[g]||{})});
 const sfSet=(g,k)=>setStatFilt(o=>{const cur={over:true,under:true,live:true,nonlive:true,...(o[g]||{})};const nx={...cur,[k]:!cur[k]};
  if(!nx.over&&!nx.under)nx[k==="over"?"under":"over"]=true;if(!nx.live&&!nx.nonlive)nx[k==="live"?"nonlive":"live"]=true;
  const r={...o,[g]:nx};try{localStorage.setItem("stat_filt",JSON.stringify(r));}catch(e){}return r;});
 const [bkDrillOpen,setBkDrillOpen]=useState(null); // selected bookmaker name
 const [bkDrillGame,setBkDrillGame]=useState(null); // selected game within bookmaker
 
 const [statsTab,setStatsTab]=useState("apercu");
 const [statsSim,setStatsSim]=useState(null);
 const [simF,setSimF]=useState({}); // {LoL:{ou:"over",tags:["+BET","SIM"]}} // paris Simulation affichés dans Stats (mêmes onglets)
 useEffect(()=>{if(view!=="statistiques")return;const id=requestAnimationFrame(()=>{try{const P=document.querySelector(".st-tabs");const el=P&&P.querySelector("[aria-selected=true]");if(!el)return;const l=el.offsetLeft-P.offsetLeft,r=l+el.offsetWidth;if(l<P.scrollLeft||r>P.scrollLeft+P.clientWidth-28)P.scrollTo({left:Math.max(0,l-40),behavior:"smooth"});}catch(e){}});return()=>cancelAnimationFrame(id);},[statsTab,view]);
 useEffect(()=>{try{window.scrollTo(0,0);}catch(e){}},[statsTab]);
 const [hideOver,setHideOver]=useState(()=>{try{return localStorage.getItem("emeieks_hide_over")==="1";}catch(e){return false;}});
 useEffect(()=>{try{localStorage.setItem("emeieks_hide_over",hideOver?"1":"0");}catch(e){}},[hideOver]);
 
 
 
  // masque les bets live LoL dans cote idéale
 
 
 
 
 // MODE NOUVEAU DÉPART (Men in Black) 
 const [statsPeriod,setStatsPeriod]=useState(null);
 const [posOpen,setPosOpen]=useState({});
 const [statsMonth,setStatsMonth]=useState("");
 const [statsChartMode,setStatsChartMode]=useState("line");
 const [playersExpanded,setPlayersExpanded]=useState(null);
 
 
 const [playersWorst,setPlayersWorst]=useState(false);
 const [tierOpen,setTierOpen]=useState(false);
 const [ppLineSort,setPpLineSort]=useState("n");
 const [ppLineAll,setPpLineAll]=useState({});
 const [testingOpen,setTestingOpen]=useState(false);
 const DEFAULT_TEST_FILTER={games:new Set(["CS2","LoL","Dota2","Valorant"]),headshot:"all",live:"all",oddsMin:"",oddsMax:"",hideTourneys:new Set(),hideLeagues:new Set(),hideRoles:new Set(),ppEdgeMin:"",ppEdgeMax:"",overUnder:"all"};
 const [testFilterDraft,setTestFilterDraft]=useState(DEFAULT_TEST_FILTER); // what user edits
 const [testFilter,setTestFilter]=useState(DEFAULT_TEST_FILTER); // what actually drives stats
 const [candleTF,setCandleTF]=useState("day");
  // jour | semaine
 const [homePeriod,setHomePeriod]=useState(null);
 const [homeChartModal,setHomeChartModal]=useState(false);
 const [homeChartFilters,setHomeChartFilters]=useState({games:[],overUnder:"All",live:"All",bookmakers:[],dateFrom:"",dateTo:""});
 const [statsDrill,setStatsDrill]=useState(null);
 const [explore,setExplore]=useState(null);
 // ── Bets EV (alertes du comparateur Betby ↔ PrizePicks, table Supabase ev_alerts) ──
 const [evAlerts,setEvAlerts]=useState([]);const [evOpenM,setEvOpenM]=useState([]);useEffect(()=>{setEvOpenM([]);},[view]);const [evErr,setEvErr]=useState("");const [evAdd,setEvAdd]=useState(null);
 const [evMute,setEvMute]=useState([]);
 const loadMute=useCallback(async()=>{try{const since=new Date(Date.now()-12*3600e3).toISOString().slice(0,19)+"Z";const r=await cloudDb("ev_mute?select=key,match,map&created_at=gte."+since);setEvMute(Array.isArray(r)?r:[]);}catch(e){}},[]);
 useEffect(()=>{loadMute();},[loadMute]);
 const isMuted=a=>evMute.some(m=>String(m.map)===String(a.map)&&muteMatch(m.match,a.match));
 // mêmes règles que la liste : aujourd'hui, ou encore ouvert jusqu'à 3 h après le début ; pas en silence
 const evTs=a=>new Date(/^\d+$/.test(String(a.start||""))?Number(a.start)*(Number(a.start)<1e12?1000:1):a.start).getTime();
 // Bot EV : seulement les bets encore valides (pas expirés) ET qui passent ta table (jamais les paris Simulation)
 const evRuleOk=a=>simRuleOk({game:a.game,side:a.side,odds:a.book_odds,edge:a.edge,pp_maps:String(a.pp_maps||"").replace(/^Map\s*/i,""),pp_line:a.pp_line,stat:a.stat});
 const evVis=a=>{if(isMuted(a))return false;if(a.status==="expired"||a.status==="ignored")return false;if(!evRuleOk(a))return false;const t=evTs(a);if(!isNaN(t)&&new Date(t).toDateString()===new Date().toDateString())return true;return a.status==="new"&&(isNaN(t)||t>Date.now()-3*3600e3);};
 useEffect(()=>{const h=()=>loadMute();window.addEventListener("emeieks-mute",h);return()=>window.removeEventListener("emeieks-mute",h);},[loadMute]);
 const loadEv=useCallback(async()=>{try{const since=new Date(Date.now()-36*3600e3).toISOString();const r=await cloudDb("ev_alerts?status=in.(new,added)&created_at=gte."+since+"&order=edge.desc&limit=300");{const n=Array.isArray(r)?r:[];setEvAlerts(p=>sameJ(p,n)?p:n);}setEvErr(e=>e?"":e);}catch(e){const m=String(e.message||e).slice(0,120);setEvErr(x=>x===m?x:m);}},[]);
 useEffect(()=>{loadEv();const i=setInterval(()=>{if(!document.hidden)loadEv();},120000);return()=>clearInterval(i);},[loadEv]);
 const evSetStatus=async(a,st)=>{setEvAlerts(l=>l.filter(x=>x.key!==a.key));try{await cloudDb("ev_alerts?key=eq."+encodeURIComponent(a.key),{method:"PATCH",body:{status:st}});}catch(e){}};
 const evToBet=(a,bk,stake,odds,mapTag,idx=0,silent=false)=>{
  const info=findPlayer(a.player,a.game)||{game:a.game,league:"?",role:"?",team:"?"};
  const hs=a.stat==="headshots";const word=hs?"Headshots":"Kills";
  const g={"League of Legends":"LoL","Dota 2":"Dota2"}[a.game]||a.game;
  const st=parseFloat(stake),od=parseFloat(String(odds).replace(",","."));
  const nb={id:Date.now()+idx,updatedAt:Date.now(),player:info.name||a.player,description:(a.side==="over"?"Over ":"Under ")+a.book_line+" "+word,overUnder:a.side==="over"?"Over":"Under",odds:od,stake:st,bookmaker:bk,status:"pending",
   game:info.game&&info.game!=="?"?info.game:g,league:info.league,role:info.role,team:info.team,datetime:nowDT(),isHeadshot:hs,isLive:false,
   mapTag:mapTag||"Map 1",profit:0,tournament:a.tournament||"",ppMapType:a.pp_maps||null,ppLine:a.pp_line!=null?(a.pp_line+" "+word):null,ppEdge:a.edge!=null?Number(a.edge):null};
  setBets(b=>[nb,...b]);lastPushRef.current=Date.now();supaPushBets([nb]).catch(()=>{});
  {const [t1,t2]=String(a.match||"").split(/\s+vs\.?\s+/i);cloudDb("bet_match?on_conflict=id",{method:"POST",body:[{id:String(nb.id),game:a.game,team1:t1||null,team2:t2||null,start:a.start?String(a.start):null,day:a.start?new Date(/^\d+$/.test(String(a.start))?Number(a.start)*(Number(a.start)<1e12?1000:1):a.start).toISOString().slice(0,10):null,tournament:a.tournament||null}],prefer:"resolution=merge-duplicates"}).catch(()=>{});}
  if(a.team_ml!=null)cloudDb("bet_ml",{method:"POST",body:[{id:nb.id,team_ml:a.team_ml,opp_ml:a.opp_ml,game:nb.game,player:nb.player}],prefer:"resolution=merge-duplicates"}).catch(()=>{});
  evSetStatus(a,"added");if(!silent)showToast("Pari ajouté · "+nb.player,"#22C55E");};
 // ── Bets potentiels (Suivi) : NEW, préremplissage de la page Ajouter, lancement d'un run ──
 const [evSeenAt]=useState(()=>{try{return Number(localStorage.getItem("ev_seen")||0);}catch(e){return 0;}});
 const [evRun,setEvRun]=useState(null);const [evPick,setEvPick]=useState(null);const [evFilter,setEvFilter]=useState("all");const [evSort,setEvSort]=useState(()=>{try{return localStorage.getItem("ev_sort")||"time";}catch(e){return "time";}});const [evQuick,setEvQuick]=useState(null);const [evHide,setEvHide]=useState([]);const [oldOpen,setOldOpen]=useState(false);const evTog=k=>setEvHide(h=>h.includes(k)?h.filter(x=>x!==k):[...h,k]);const [evSel,setEvSel]=useState(null);const [evTab,setEvTab]=useState("bets");const [evGames,setEvGames]=useState(["CS2","LoL","Dota2"]);
 const evPendingRef=useRef(null);
 const [botSt,setBotSt]=useState(null);
 const [ghCfg,setGhCfg]=useState(()=>{try{return JSON.parse(localStorage.getItem("gh_bot")||"{}");}catch(e){return {};}});const [ghOpen,setGhOpen]=useState(false);
 const saveGh=c=>{setGhCfg(c);try{localStorage.setItem("gh_bot",JSON.stringify(c));}catch(e){}};
 const loadEvRun=useCallback(async()=>{try{const r=await cloudDb("ev_runs?order=id.desc&limit=1");const n=Array.isArray(r)&&r[0]?r[0]:null;setEvRun(p=>sameJ(p,n)?p:n);}catch(e){}
  try{const b=await cloudDb("bot_status?id=eq.1");const n=Array.isArray(b)&&b[0]?b[0]:null;setBotSt(p=>sameJ(p,n)?p:n);}catch(e){}},[]);
 // NEW = apparu depuis le relistage précédent · COTE = cote différente du relistage précédent
 const [evSnap,setEvSnap]=useState(()=>{try{return JSON.parse(localStorage.getItem("ev_snap")||"null")||{at:"",keys:{},prev:null};}catch(e){return {at:"",keys:{},prev:null};}});
 useEffect(()=>{const at=String((botSt&&(botSt.betby_at||botSt.apify_at))||"");if(!at||!evAlerts.length)return;
  setEvSnap(s0=>{const cur={};evAlerts.forEach(a=>{cur[a.key]=Number(a.book_odds);});const n=s0.at!==at?{at,prev:s0.at?s0.keys:null,keys:cur}:{...s0,keys:{...s0.keys,...cur}};try{localStorage.setItem("ev_snap",JSON.stringify(n));}catch(e){}return n;});},[evAlerts,botSt]);
 const evIsNew=a=>!!(evSnap.prev&&!(a.key in evSnap.prev));
 const evOddsFrom=a=>{const p=evSnap.prev&&evSnap.prev[a.key];return p!=null&&Math.abs(p-Number(a.book_odds))>=0.01?p:null;};
 useEffect(()=>{loadEvRun();const i=setInterval(()=>{if(!document.hidden)loadEvRun();},180000);return()=>clearInterval(i);},[loadEvRun]);
 const evRunning=!!(evRun&&(evRun.status==="pending"||evRun.status==="running")&&!(evRun.created_at&&Date.now()-new Date(evRun.created_at).getTime()>15*60e3));
 useEffect(()=>{if(!evRunning)return;const i=setInterval(()=>{if(!document.hidden)loadEvRun();},5000);return()=>clearInterval(i);},[evRunning,loadEvRun]);
 useEffect(()=>{if(evRun&&evRun.status==="done")loadEv();},[evRun&&evRun.status,evRun&&evRun.id]);
 const evLaunch=async(betbyOnly)=>{if(!evGames.length)return;const codes={CS2:"cs2",LoL:"lol",Dota2:"dota",Valorant:"valo"};
  try{const r=await cloudDb("ev_runs",{method:"POST",body:{games:(betbyOnly===true?"betby:":"")+evGames.map(g=>codes[g]).join(","),status:"pending"},prefer:"return=representation"});
   setEvRun(Array.isArray(r)?r[0]:r);
   if(false&&ghCfg.repo&&ghCfg.token){const g=await fetch("https://api.github.com/repos/"+ghCfg.repo.trim()+"/actions/workflows/betby.yml/dispatches",{method:"POST",headers:{"Authorization":"Bearer "+ghCfg.token.trim(),"Accept":"application/vnd.github+json"},body:JSON.stringify({ref:ghCfg.branch||"main"})});
    showToast(g.ok?"Run lancé sur GitHub · ~1-2 min":"GitHub refuse ("+g.status+") · le run partira au prochain cycle",g.ok?"#7C3AED":"#F59E0B");}
   else showToast(betbyOnly===true?"Betby…":"Apify…","#7C3AED");}
  catch(e){const m=String(e.message||e);showToast("Run impossible : "+m.slice(0,140),"#EF4444");console.error("ev_runs",m);}};
 const evOpenAdd=a=>{const info=findPlayer(a.player,a.game)||null;const hs=a.stat==="headshots";const word=hs?"Headshots":"Kills";
  const live=false;
  evPrefillRef.current=true;evPendingRef.current=a;setEditingBet(null);
  setForm(f=>({...EMPTY_FORM,datetime:nowDT(),player:(info&&info.name)||a.player,overUnder:a.side==="over"?"Over":"Under",description:a.book_line+" "+word,odds:String(a.book_odds),
   stake:"",bookmaker:"",isHeadshot:hs,isLive:live,mapTag:"Map "+(a.map||(live?3:1)),tournament:a.tournament||"",autoInfo:info,
   ppMapType:a.pp_maps||"",ppDescription:Number(a.pp_line).toFixed(1)+" "+word}));
  setView("add");};
 const betsLenRef=useRef(0);
 useEffect(()=>{const n=bets.length;if(n>betsLenRef.current&&evPendingRef.current&&bets[0]&&String(bets[0].player||"").toLowerCase()===String(evPendingRef.current.player||"").toLowerCase()){evSetStatus(evPendingRef.current,"added");evPendingRef.current=null;}betsLenRef.current=n;},[bets]);
 const openDrill=d=>{const f=[];if(d.game)f.push({k:"game",label:"Jeu : "+d.game,fn:b=>b.game===d.game});
  if(d.league)f.push({k:"tour",label:"Ligue / tournoi : "+d.league,fn:b=>(effectiveTournament(b,allPlayers)||"Hors tournoi")===d.league||b.league===d.league});
  const v=d.filterValue;
  if(d.filterType==="role")f.push({k:"role",label:"Poste : "+v,fn:b=>exRole(b,allPlayers)===v||(b.role||"Inconnu")===v});
  if(d.filterType==="map")f.push({k:"map",label:"Map : "+v,fn:b=>(b.mapTag||"Sans tag")===v});
  if(d.filterType==="tourney")f.push({k:"tour",label:"Ligue / tournoi : "+v,fn:b=>(effectiveTournament(b,allPlayers)||"Hors tournoi")===v});
  if(d.filterType==="bk")f.push({k:"bk",label:"Bookmaker : "+v,fn:b=>(b.bookmaker||"Autre")===v});
  if(d.filterType==="kill")f.push({k:"line",label:v,fn:b=>!!b.description&&b.description.includes(v)});
  if(d.filterType==="player")f.push({k:"player",label:"Joueur : "+v,fn:b=>(b.player||"").toLowerCase()===String(v).toLowerCase()});
  if(d.filterType==="team")f.push({k:"club",label:"Club : "+v,fn:b=>teamKey(b.team||clubOfBet(b,allPlayers)||"")===teamKey(v)});
  setExplore({title:[d.game,v||d.league].filter(Boolean).join(" · "),initial:f});};
 useEffect(()=>{const h=e=>openDrill(e.detail||{});window.addEventListener("emeieks-explore",h);return()=>window.removeEventListener("emeieks-explore",h);});
  // {edge, mapType} or null // {game, league} or null
 const [ppStatsDrill,setPpStatsDrill]=useState(null); // {game, stat, ppLine} navigation state
 const [ppBetsDrill,setPpBetsDrill]=useState(null); // list of bets to show in drill view
 const [ppStatsTab,setPpStatsTab]=useState("combiner");
 const [ppOU,setPpOU]=useState("");
 const [ppMapFilter,setPpMapFilter]=useState("");
 const [ppSortByCount,setPpSortByCount]=useState(false);
 const [ppSort,setPpSort]=useState({k:"edge",dir:1});
 
 const [ppSecOpen,setPpSecOpen]=useState(()=>{try{return localStorage.getItem("emeieks_pp_open")==="1";}catch(e){return false;}});
 useEffect(()=>{try{localStorage.setItem("emeieks_pp_open",ppSecOpen?"1":"0");}catch(e){}},[ppSecOpen]);
 const [ppOUApplied,setPpOUApplied]=useState("");
 const [ppMapFilterApplied,setPpMapFilterApplied]=useState("");
 const [ppKillMetric,setPpKillMetric]=useState("roi");
 const [drillPeriod,setDrillPeriod]=useState(null); // 3/7/14/30 days
 const [collapsedMonths,setCollapsedMonths]=useState(new Set());
 


 // Supabase sync (sans login) 
 const [syncing,setSyncing]=useState(false);
 const [supaOk,setSupaOk]=useState(false);
 const [supaModal,setSupaModal]=useState(false);
 const [supaError,setSupaError]=useState("");
 const [integrityChecking,setIntegrityChecking]=useState(false);
 const [integrityReport,setIntegrityReport]=useState(null);

 // ════════════════════════════════════════════════════════════
 //  SYNCHRO CLOUD — Supabase est la seule source de vérité.
 //  Plus de copie des paris dans le navigateur : tout est lu et
 //  écrit dans Supabase, et le temps réel pousse les changements
 //  faits sur un autre appareil (ordi ↔ iPhone) instantanément.
 // ════════════════════════════════════════════════════════════
 const showToast=useCallback(function(msg,color){
 color=color||"#22C55E";
 setToast({msg,color});setTimeout(()=>setToast(null),2200);
 },[]);
 const showBetConfirm=useCallback(function(){},[]);
 const lastPushRef=useRef(0);
 const hydratedRef=useRef(false);
 // Copie locale (tout appareil) des joueurs / logos / clubs : visible même sans connexion à Supabase
 useEffect(()=>{if(!hydratedRef.current)return;const t=setTimeout(()=>{idbSet("live",{at:Date.now(),players,teamLogos,customClubs}).catch(()=>{});},1200);return()=>clearTimeout(t);},[players,teamLogos,customClubs]);
 const [syncErr,setSyncErr]=useState("");
 const [liveState,setLiveState]=useState("…");
 const [diag,setDiag]=useState(null);
 const errsRef=useRef({});
 const refreshErr=()=>{const v=Object.values(errsRef.current);setSyncErr(v[0]||"");setSupaOk(v.length===0);};
 const keyOf=w=>{const m=/(bets|paris|bookmakers|tournaments|settings|media_store|media|teams|players)/i.exec(w);return m?m[1].toLowerCase().replace("paris","bets").replace(/^media$/,"media_store"):w;};
 const fail=(where,e)=>{const m=where+" : "+((e&&e.message)||String(e)).slice(0,220);errsRef.current[keyOf(where)]=m;refreshErr();console.error("[SYNC]",m);};
 const good=where=>{if(errsRef.current[keyOf(where)]){delete errsRef.current[keyOf(where)];}refreshErr();};
 const [hydrated,setHydrated]=useState(false);
 const cloudSnap=useRef({});      // dernier état connu côté Supabase, par canal
 const cloudSkip=useRef({});
 const cloudBlocked=useRef({}); // chargement Supabase raté → on n'écrit RIEN sur ce canal (sinon on écrase le cloud avec une vieille copie)      // canal mis à jour depuis Supabase → ne pas renvoyer
 const cloudTimers=useRef({});
 const betSnap=useRef(new Map()); // id → JSON du pari tel qu'il est dans Supabase
 const betsRef=useRef(bets);betsRef.current=bets;

 // Joueurs (table players)
 const loadPlayers=useCallback(function(){
 return supaFetchPlayers().then(rows=>{
 if(!rows)return;
 const obj={};
 const RMIG={"Top Laner":"Top","Toplaner":"Top","Bot Laner":"Bot","Botlaner":"Bot","Mid Laner":"Mid","Midlaner":"Mid","Jungler":"Jungle","jungler":"Jungle","Jngl":"Jungle","Jng":"Jungle"};
 rows.forEach(p=>{
 // même pseudo dans 2 jeux (ex. « exit » CS2 et Valorant) : les deux sont gardés, le 2e sous « nom|jeu »
 let k=(p.name||"").toLowerCase();if(obj[k]&&obj[k].game!==p.game)k=k+"|"+GNORM(p.game);
 obj[k]={id:p.id,name:p.name,game:p.game,league:p.league,role:p.role&&RMIG[p.role]?RMIG[p.role]:p.role,team:p.team,
 photo_url:p.photo_url||null,team_logo_url:p.team_logo_url||null,avatar_url:p.avatar_url||null,avatar_file:p.avatar_file||null};
 });
 setPlayers(obj);
 return obj;
 }).catch(function(){return null;});
 },[]);

 // ── Conversion état ↔ tables ──
 const bkPayload=()=>bookmakers.map((n,i)=>({name:n,logo:bkPhotos[n]||null,hidden:hiddenBKs.has(n),position:i}));
 const applyBk=rows=>{
 const sorted=[...rows].sort((a,b)=>(a.position||0)-(b.position||0));
 setBookmakers(sorted.map(r=>r.name));
 const ph={};sorted.forEach(r=>{if(r.logo)ph[r.name]=r.logo;});
 setBkPhotos(ph);
 setHiddenBKs(new Set(sorted.filter(r=>r.hidden).map(r=>r.name)));
 };
 const tourPayload=()=>{
 const rows={};const pos={};
 const get=(game,name)=>{
 const k=game+"||"+name;
 if(!rows[k]){pos[game]=(pos[game]||0);rows[k]={game,name,position:pos[game]++,saved:false,active:false,active_end:null,cal_id:null,cal_start:null,cal_end:null};}
 return rows[k];
 };
 Object.entries(savedTourneys||{}).forEach(([g,list])=>(list||[]).forEach(n=>{if(n)get(g,n).saved=true;}));
 Object.entries(activeTourneys||{}).forEach(([g,t])=>{if(t&&t.name){const r=get(g,t.name);r.active=true;r.active_end=t.end||null;}});
 (tourneyCal||[]).forEach(c=>{if(c&&c.name&&c.game){const r=get(c.game,c.name);r.cal_id=c.id!=null?String(c.id):null;r.cal_start=c.start||null;r.cal_end=c.end||null;}});
 return Object.values(rows);
 };
 const applyTour=rows=>{
 const sorted=[...rows].sort((a,b)=>a.game.localeCompare(b.game)||(a.position||0)-(b.position||0));
 const saved={},active={},cal=[];
 sorted.forEach(r=>{
 if(r.saved){(saved[r.game]=saved[r.game]||[]).push(r.name);}
 if(r.active)active[r.game]={name:r.name,end:r.active_end||""};
 if(r.cal_id!=null&&r.cal_id!=="")cal.push({id:/^\d+$/.test(r.cal_id)?Number(r.cal_id):r.cal_id,name:r.name,game:r.game,start:r.cal_start||"",end:r.cal_end||""});
 });
 setSavedTourneys(saved);setActiveTourneys(active);
 setTourneyCal(cal.sort((a,b)=>String(a.start).localeCompare(String(b.start))));
 };
 const setPayload=()=>({
 bankroll,manual_tier:manualTier,quick_units:quickUnits,
 sticky_bk:{active:stickyBK,bk:stickyBK?form.bookmaker:""},
 locked_status:lockedStatus,pp_data:ppData,tax_deposits:taxDeposits,adjustments,bk_flows:bkFlows,bankrolls:bkrolls,
 });
 const applySettings=s=>{
 if(s.bankroll!=null)setBankroll(Number(s.bankroll)||5000);
 if("manual_tier" in s)setManualTier(s.manual_tier||null);
 if(Array.isArray(s.quick_units)&&s.quick_units.length===6)setQuickUnits(s.quick_units);
 if(s.sticky_bk){setStickyBK(!!s.sticky_bk.active);if(s.sticky_bk.active&&s.sticky_bk.bk)setForm(f=>({...f,bookmaker:s.sticky_bk.bk}));}
 if("locked_status" in s)setLockedStatus(s.locked_status||null);
 if(Array.isArray(s.pp_data))setPpData(s.pp_data);
 if(Array.isArray(s.tax_deposits))setTaxDeposits(s.tax_deposits);
 if(Array.isArray(s.bk_flows))setBkFlows(s.bk_flows);
 if(Array.isArray(s.bankrolls))setBkrolls(s.bankrolls);
 if(Array.isArray(s.adjustments))setAdjustments(s.adjustments);
 };
 const mediaPayload=()=>({mediaStore,customClubs});
 const applyMedia=m=>{
 if(m.mediaStore&&typeof m.mediaStore==="object"){
  // Les logos modifiés ici dans les 3 dernières minutes gagnent sur une lecture cloud plus ancienne (évite qu'un logo tout juste ajouté disparaisse)
  const ms={...m.mediaStore};const now=Date.now();Object.entries(_MEDIA_TOUCH).forEach(([k,t])=>{if(now-t<180000){const v=(_GLOBAL_MEDIA_STORE||{})[k];if(v)ms[k]=v;else delete ms[k];}});
  setMediaStore(ms);applyMediaStore(ms);definir__GLOBAL_MEDIA_STORE(ms);}
 if(m.customClubs&&typeof m.customClubs==="object")setCustomClubs(m.customClubs);
 };
 const teamPayload=()=>teamLogos;

 // ── Écriture vers Supabase ──
 const writers={
 bookmakers:async(rows,prev)=>{
 const pm=new Map((prev||[]).map(r=>[r.name,JSON.stringify(r)]));
 const ch=rows.filter(r=>pm.get(r.name)!==JSON.stringify(r));
 if(ch.length)await cloudDb("bookmakers",{method:"POST",body:ch,prefer:"resolution=merge-duplicates"});
 const keep=new Set(rows.map(r=>r.name));
 const gone=(prev||[]).map(r=>r.name).filter(n=>!keep.has(n));
 for(const n of gone)await cloudDb("bookmakers?name=eq."+encodeURIComponent(n),{method:"DELETE"});
 },
 tournaments:async(rows,prev)=>{
 if(rows.length)await cloudDb("tournaments?on_conflict=game,name",{method:"POST",body:rows,prefer:"resolution=merge-duplicates"});
 const keep=new Set(rows.map(r=>r.game+"||"+r.name));
 const gone=(prev||[]).filter(r=>!keep.has(r.game+"||"+r.name));
 for(const r of gone)await cloudDb("tournaments?game=eq."+encodeURIComponent(r.game)+"&name=eq."+encodeURIComponent(r.name),{method:"DELETE"});
 },
 settings:async(obj,prev)=>{
 const rows=Object.entries(obj).filter(([k,v])=>!prev||JSON.stringify(prev[k])!==JSON.stringify(v)).map(([key,value])=>({key,value:value===undefined?null:value}));
 if(rows.length)await cloudDb("settings",{method:"POST",body:rows,prefer:"resolution=merge-duplicates"});
 },
 media:async(obj,prev)=>{
 // Un logo = une ligne : on n'envoie que ce qui a changé, et on ne supprime que ce que TU as supprimé ici
 const cur=obj.mediaStore||{},before=(prev&&prev.mediaStore)||null;
 const up=Object.entries(cur).filter(([k,v])=>v&&(!before||before[k]!==v)).map(([k,v])=>({key:"logo:"+k,value:JSON.stringify(v),updated_at:Date.now()}));
 if(!prev||JSON.stringify(prev.customClubs)!==JSON.stringify(obj.customClubs))up.push({key:"customClubs",value:JSON.stringify(obj.customClubs||{}),updated_at:Date.now()});
 for(let i=0;i<up.length;i+=40)await cloudDb("media_store?on_conflict=key",{method:"POST",body:up.slice(i,i+40),prefer:"resolution=merge-duplicates"});
 // Les logos ne sont JAMAIS supprimés du cloud par la synchro : seulement par un clic « retirer » (voir remove())
 },
 teams:async(map,prev)=>{
 const changed=Object.entries(map).filter(([k,v])=>v&&(!prev||prev[k]!==v));
 for(const [k,url] of changed){
 const i=k.lastIndexOf("__");if(i<1)continue;
 const name=k.slice(0,i),game=k.slice(i+2);
 const upd=await cloudDb("teams?name=eq."+encodeURIComponent(name)+"&game=eq."+encodeURIComponent(game),{method:"PATCH",body:{logo_url:url},prefer:"return=representation"});
 if(!upd||!upd.length)await cloudDb("teams",{method:"POST",body:{name,game,logo_url:url}});
 }
 },
 };
 const channelState={
 bookmakers:[bookmakers,bkPhotos,hiddenBKs],
 tournaments:[savedTourneys,activeTourneys,tourneyCal],
 settings:[bankroll,manualTier,quickUnits,stickyBK,form.bookmaker,lockedStatus,ppData,taxDeposits,adjustments,bkrolls,bkFlows],
 media:[mediaStore,customClubs],
 teams:[teamLogos],
 };
 const builders={bookmakers:bkPayload,tournaments:tourPayload,settings:setPayload,media:mediaPayload,teams:teamPayload};
 const buildersRef=useRef(builders);buildersRef.current=builders;
 // Un effet par canal : dès qu'un réglage change ici, il part dans Supabase
 Object.keys(channelState).forEach(ch=>{
 useEffect(()=>{
 if(!hydratedRef.current)return;
 const payload=buildersRef.current[ch]();
 const json=JSON.stringify(payload);
 if(cloudSkip.current[ch]){cloudSkip.current[ch]=false;cloudSnap.current[ch]={json,payload};return;}
 const prev=cloudSnap.current[ch];
 if(prev&&prev.json===json)return;
 clearTimeout(cloudTimers.current[ch]);
 if(cloudBlocked.current[ch])return;
 cloudTimers.current[ch]=setTimeout(()=>{
 const p=buildersRef.current[ch]();const j=JSON.stringify(p);
 const before=cloudSnap.current[ch];
 if(before&&before.json===j)return;
 cloudSnap.current[ch]={json:j,payload:p};
 writers[ch](p,before&&before.payload).then(()=>good(ch)).catch(e=>{fail("Écriture "+ch,e);showToast("Synchro "+ch+" : "+(e.message||e).slice(0,60),"#EF4444");});
 },500);
 },[hydrated,...channelState[ch]]);
 });

 // ── Paris : on envoie tout pari ajouté / modifié / supprimé ──
 const betJson=b=>JSON.stringify([b.player,b.description,b.overUnder,b.odds,b.stake,b.bookmaker,b.status,b.game,b.league,b.role,b.team,b.datetime,!!b.isHeadshot,!!b.isLive,b.mapTag||"",b.profit,b.tournament||"",b.splits&&b.splits.length?b.splits:null,b.ppMapType||null,b.ppLine||null,b.ppEdge!=null?b.ppEdge:null]);
 // Cache : on ne re-sérialise un pari que s'il a vraiment changé (évite 3 800 JSON à chaque action)
 const jsonCache=useRef(new Map());
 const betJ=b=>{const id=String(b.id);const c=jsonCache.current.get(id);if(c&&c.r===b)return c.j;const j=betJson(b);jsonCache.current.set(id,{r:b,j});return j;};
 const betTimer=useRef(null);
 const inflight=useRef(new Set());
 // Paris envoyés récemment / en cours d'envoi : protégés de toute suppression par une relecture
 const recentPush=useRef(new Map());
 // Une version serveur PLUS VIEILLE que notre dernier envoi (relecture partie avant l'envoi) est ignorée : plus de modif qui « revient »
 const isStaleRow=r=>{const id=String(r.id);const t=recentPush.current.get(id);const u=Number(r.updatedAt)||0;if(t&&u<t-2)return true;
  const l=betsRef.current.find(x=>String(x.id)===id);return !!(l&&(Number(l.updatedAt)||0)>u);};
 
 const retryTimer=useRef(null);
 const [pendingSync,setPendingSync]=useState(0);
 const [saveState,setSaveState]=useState("idle");
 useEffect(()=>{if(saveState!=="ok")return;const t=setTimeout(()=>setSaveState("idle"),1800);return()=>clearTimeout(t);},[saveState]);
 const [advOpen,setAdvOpen]=useState(false);
 useEffect(()=>{if(!supaModal)return;const t=setTimeout(()=>{const el=document.getElementById("integ-btn");el&&el.click();},300);return()=>clearTimeout(t);},[supaModal]);
 // File d'attente hors-ligne : paris non envoyés gardés sur l'appareil jusqu'au retour du réseau
 const savePending=()=>{try{
  const snap=betSnap.current;const cur=betsRef.current;
  const ch=cur.filter(b=>b&&b.id!=null&&snap.get(String(b.id))!==betJ(b));
  const del=dqGet();
  const pend={bets:ch,del,at:Date.now()};
  try{localStorage.setItem("emeieks_pending",JSON.stringify(pend));}catch(e){}
  idbSet("pending",pend).catch(()=>{});
  setPendingSync(ch.length+del.length);
 }catch(e){}};
 const flushRef=useRef(null);
 const scheduleRetry=()=>{clearTimeout(retryTimer.current);retryTimer.current=setTimeout(()=>flushRef.current&&flushRef.current(),15000);};
 // Envoi auto aussi quand l'app revient au premier plan ; alerte si on quitte avec des paris non envoyés
 useEffect(()=>{const vis=()=>{if(document.visibilityState==="visible"&&flushRef.current)flushRef.current();};
  const bu=e=>{if(pendingRef.current>0){e.preventDefault();e.returnValue="";}};
  document.addEventListener("visibilitychange",vis);window.addEventListener("beforeunload",bu);
  return()=>{document.removeEventListener("visibilitychange",vis);window.removeEventListener("beforeunload",bu);};},[]);
 const pendingRef=useRef(0);pendingRef.current=pendingSync;
 const [pendingOld,setPendingOld]=useState(false);
 useEffect(()=>{if(!pendingSync){setPendingOld(false);return;}const t=setTimeout(()=>setPendingOld(true),90000);return()=>clearTimeout(t);},[pendingSync]);
 useEffect(()=>{const on=()=>flushRef.current&&flushRef.current();window.addEventListener("online",on);return()=>{window.removeEventListener("online",on);clearTimeout(retryTimer.current);};},[]);
 useEffect(()=>{
 if(!hydratedRef.current)return;
 clearTimeout(betTimer.current);
 // Modèle « basket » : chaque changement part tout de suite à Supabase.
 // Le pari n'est marqué « enregistré » QU'APRÈS la confirmation de Supabase (jamais avant).
 const flush=()=>{
 const snap=betSnap.current;
 const cur=betsRef.current;
 const changed=[];const fresh=[];const seen=new Set();
 cur.forEach(b=>{
 if(b==null||b.id==null)return;
 const id=String(b.id);seen.add(id);
 if(inflight.current.has(id))return;
 const j=betJ(b);
 if(snap.get(id)===j)return;
 (snap.has(id)?changed:fresh).push([b,j]);
 });
 // Un pari absent de l'écran n'est JAMAIS supprimé du serveur (seul le bouton Supprimer le fait)
 snap.forEach((j,id)=>{if(!seen.has(id)&&!inflight.current.has(id))snap.delete(id);});
 if(dqGet().length)dqFlush().then(()=>savePending()).catch(()=>{scheduleRetry();});
 const all=changed.concat(fresh);
 if(!all.length){savePending();return;}
 lastPushRef.current=Date.now();setSaveState("saving");
 all.forEach(([b])=>{inflight.current.add(String(b.id));recentPush.current.set(String(b.id),Date.now());});
 savePending();
 const now=Date.now();
 (async()=>{
  if(changed.length)await supaPushBets(changed.map(([b])=>({...b,updatedAt:now})));
  changed.forEach(([b,j])=>betSnap.current.set(String(b.id),j));
  if(fresh.length){
   const ins=await supaInsertNewBets(fresh.map(([b])=>({...b,updatedAt:now})));
   const conflict=fresh.filter(([b])=>!ins.has(String(b.id)));
   fresh.filter(([b])=>ins.has(String(b.id))).forEach(([b,j])=>betSnap.current.set(String(b.id),j));
   if(conflict.length){
    // Même id déjà sur Supabase = c'est CE pari (envoi précédent arrivé mais réponse perdue, ex. hors ligne).
    // On ne crée JAMAIS de nouvel id (c'était la cause des doublons) : on met simplement à jour la ligne.
    await supaPushBets(conflict.map(([b])=>({...b,updatedAt:now})));
    conflict.forEach(([b,j])=>betSnap.current.set(String(b.id),j));
   }
  }
 })().then(()=>{
  all.forEach(([b])=>{inflight.current.delete(String(b.id));recentPush.current.set(String(b.id),now);});
  {const ids=new Set(all.map(([b])=>String(b.id)));setBets(prev=>prev.map(x=>ids.has(String(x.id))&&(Number(x.updatedAt)||0)<now?{...x,updatedAt:now}:x));}
  good("bets");savePending();setSaveState("ok");
  if(betsRef.current.some(b=>b&&b.id!=null&&betSnap.current.get(String(b.id))!==betJ(b)))setTimeout(()=>flushRef.current&&flushRef.current(),60);
 }).catch(e=>{
  all.forEach(([b])=>inflight.current.delete(String(b.id)));
  fail("Envoi des paris",e);savePending();setSaveState("offline");scheduleRetry();
 });
 };
 flushRef.current=flush;
 betTimer.current=setTimeout(flush,150);
 },[bets,hydrated]);

 // Cache d'affichage pour une ouverture instantanée (Supabase reste la référence)
 useEffect(()=>{
 if(!hydratedRef.current)return;
 const t=setTimeout(()=>{const cur=betsRef.current;
  if(cur.length)idbSet("bets",{at:Date.now(),bets:cur}).catch(()=>{});
  try{localStorage.removeItem("emeieks_cache_bets");}catch(e){}},2500);
 return()=>clearTimeout(t);
 },[bets,hydrated]);

 // Relecture complète des paris (au retour sur l'app / bouton Sync)
 const pullFromSupaRef=useRef(null);
 // Un pari absent d'une relecture n'est JAMAIS retiré à l'aveugle (relecture en retard, pagination…) :
 // on redemande au serveur ces ids précis, et seuls ceux qu'il confirme supprimés disparaissent.
 const verifyMissing=useCallback(function(ids){if(ids&&ids.length)setTimeout(()=>integrityRef.current&&integrityRef.current(),2000);},[]);
 const pullFromSupa=useCallback(async function(){
 setSyncing(true);
 try{
 const dq=new Set(dqGet());
 const remote=(await supaPullBets()).filter(b=>!["__SETTINGS__","__TEAM_LOGOS__","__BK_PHOTOS__","__MEDIA_STORE__"].includes(b.player)&&!dq.has(String(b.id)));
 const snap=betSnap.current;
 const local=new Map(betsRef.current.map(b=>[String(b.id),b]));
 const next=remote.map(r=>{
 const l=local.get(String(r.id));
 // un pari modifié ici mais pas encore envoyé reste prioritaire
 if(l&&snap.get(String(r.id))!==betJson(l))return l;
 // relecture commencée avant un envoi récent : la version locale plus récente gagne
 if(l&&(Number(l.updatedAt)||0)>(Number(r.updatedAt)||0))return l;
 if(l&&isStaleRow(r))return l;
 return r;
 });
 const rIds=new Set(remote.map(r=>String(r.id)));
 const ns=new Map();remote.forEach(r=>ns.set(String(r.id),betJson(r)));
 const toCheck=[];
 // Grand ménage fait dans Supabase (réglage bets_reset_at) : les vieux paris gardés sur cet appareil sont oubliés une fois
 let resetAt=0;try{const rr=await cloudDb("settings?select=value&key=eq.bets_reset_at");let v=rr&&rr[0]&&rr[0].value;if(typeof v==="string")v=Number(v)||Date.parse(v)||0;resetAt=Number(v)||0;}catch(e){}
 let seen=0;try{seen=Number(localStorage.getItem("bets_reset_seen"))||0;}catch(e){}
 const wipe=resetAt>seen;
 betsRef.current.forEach(l=>{const id=String(l.id);if(rIds.has(id))return;
  if(wipe&&(Number(l.updatedAt)||Number(l.id)||0)<resetAt)return; // supprimé par le ménage
  next.push(l); // on garde toujours
  if(snap.has(id)){ns.set(id,snap.get(id));toCheck.push(id);}});
 next.sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));
 betSnap.current=ns;
 setBets(next);
 if(wipe){try{localStorage.setItem("bets_reset_seen",String(resetAt));}catch(e){}}
 verifyMissing(toCheck);
 good("bets");
 }catch(e){fail("Lecture des paris",e);}
 setSyncing(false);
 },[]);
 pullFromSupaRef.current=pullFromSupa;
 // ── Corbeille partagée (Supabase) ──
 const [srvTrash,setSrvTrash]=useState(null);
 const loadTrash=async()=>{if(!SOFT_DEL)return;try{const r=await supaFetch("/rest/v1/bets?select="+BET_SELECT+",deleted_at&deleted_at=not.is.null&order=deleted_at.desc&limit=150");setSrvTrash((r||[]).filter(x=>!String(x.player||"").startsWith("__")).map(x=>({...convRow(x),deletedAt:Number(x.deleted_at)})));}catch(e){}};
 const restoreBet=async b=>{
  const id=String(b.id);dqSet(dqGet().filter(x=>x!==id));
  try{await supaRestoreBet(b.id);}catch(e){showToast("Hors ligne : réessaie avec du réseau","#F59E0B");return false;}
  const clean={...b};delete clean.deletedAt;delete clean._deleted;
  betSnap.current.set(id,betJson(clean));
  setBets(prev=>prev.some(x=>String(x.id)===id)?prev:[clean,...prev]);
  setSrvTrash(t=>t&&t.filter(x=>String(x.id)!==id));setDeletedBets(p=>p.filter(x=>String(x.id)!==id));
  return true;
 };
 // ── Contrôle téléphone ↔ Supabase : liste précise des paris différents + actions ──
 const [integ,setInteg]=useState(null);
 const [integOpen,setIntegOpen]=useState(false);
 const integrityRef=useRef(null);
 const integBusy=useRef(false);const integLast=useRef(0);
 integrityRef.current=async function(force){
  if(integBusy.current)return;if(!force&&Date.now()-integLast.current<5*60*1000)return;
  integBusy.current=true;integLast.current=Date.now();
  try{
   const srv=new Set(await supaAllIds());
   const dq=new Set(dqGet());const snap=betSnap.current;
   const local=betsRef.current.filter(b=>b&&b.id!=null);
   const localIds=new Set(local.map(b=>String(b.id)));
   // sur le téléphone mais pas (actif) sur Supabase — hors paris en cours d'envoi normal
   const lo=local.filter(b=>{const id=String(b.id);return !srv.has(id)&&!inflight.current.has(id)&&snap.has(id);});
   let phoneOnly=[];
   if(lo.length){const rows=await supaBetsByIds(lo.map(b=>b.id));const m=new Map(rows.map(r=>[String(r.id),r]));
    phoneOnly=lo.map(b=>({bet:b,kind:m.get(String(b.id))&&m.get(String(b.id)).deleted_at?"deleted":"missing"}));}
   // sur Supabase mais pas sur le téléphone
   const mo=[...srv].filter(id=>!localIds.has(id)&&!dq.has(id));
   let srvOnly=[];
   if(mo.length){const rows=await supaBetsByIds(mo);srvOnly=rows.filter(r=>!r.deleted_at).map(convRow);}
   setInteg(phoneOnly.length||srvOnly.length?{phoneOnly,srvOnly,at:Date.now()}:null);
   if(force&&!phoneOnly.length&&!srvOnly.length)showToast("✓ Téléphone et Supabase identiques","#22C55E");
  }catch(e){if(force)showToast("Contrôle impossible (réseau)","#F59E0B");}
  integBusy.current=false;
 };
 const fixPhoneOnly=async x=>{
  if(x.kind==="deleted")return restoreBet(x.bet);
  try{await supaInsertNewBets([{...x.bet,updatedAt:Date.now()}]);betSnap.current.set(String(x.bet.id),betJson(x.bet));return true;}catch(e){showToast("Envoi impossible (réseau)","#F59E0B");return false;}
 };
 const dropFromPhone=b=>{const id=String(b.id);betSnap.current.delete(id);setBets(prev=>prev.filter(x=>String(x.id)!==id));};
 const addToPhone=b=>{betSnap.current.set(String(b.id),betJson(b));setBets(prev=>prev.some(x=>String(x.id)===String(b.id))?prev:[b,...prev].sort((a,z)=>String(z.datetime||"").localeCompare(String(a.datetime||""))));};
 const integDone=(kind,id)=>setInteg(v=>{if(!v)return v;const n={...v,phoneOnly:v.phoneOnly.filter(x=>kind!=="p"||String(x.bet.id)!==String(id)),srvOnly:v.srvOnly.filter(b=>kind!=="s"||String(b.id)!==String(id))};return n.phoneOnly.length||n.srvOnly.length?n:null;});
 // Relecture LÉGÈRE : seulement les paris modifiés récemment ailleurs, fusionnés (jamais de suppression)
 const pullRecentRef=useRef(null);
 pullRecentRef.current=async function(){
 try{
 const maxU=betsRef.current.reduce((m,b)=>Math.max(m,Number(b&&b.updatedAt)||0),0);
 const since=Math.max(0,maxU-10*60*1000);
 let rows=await supaPullSince(since);
 if(!rows.length)return;
 const snap=betSnap.current;
 const upd=[];
 const gone=new Set(rows.filter(r=>r._deleted&&!inflight.current.has(String(r.id))).map(r=>String(r.id)));
 if(gone.size){gone.forEach(id=>snap.delete(id));setBets(prev=>prev.filter(b=>!gone.has(String(b.id))));}
 rows=rows.filter(r=>!r._deleted);
 rows.forEach(r=>{const id=String(r.id);if(inflight.current.has(id))return;if(isStaleRow(r))return;
  const loc=betsRef.current.find(x=>String(x.id)===id);
  if(loc&&snap.has(id)&&snap.get(id)!==betJson(loc))return;
  snap.set(id,betJson(r));upd.push(r);});
 if(!upd.length)return;
 const m=new Map(upd.map(r=>[String(r.id),r]));
 setBets(prev=>{const seen=new Set();const n=prev.map(b=>{const r=m.get(String(b.id));if(r){seen.add(String(b.id));return {...b,...r};}return b;});
  upd.forEach(r=>{if(!seen.has(String(r.id)))n.unshift(r);});return n;});
 good("bets");
 }catch(e){}
 };



 // Sauvegarde complète téléchargeable (toutes les tables)
 const [backingUp,setBackingUp]=useState(false);
 const [backupAge,setBackupAge]=useState(()=>{try{const t=Number(localStorage.getItem("emeieks_last_backup")||0);return t?Math.floor((Date.now()-t)/86400000):999;}catch(e){return 0;}});
 const [backupOpen,setBackupOpen]=useState(false);
 const downloadBackup=async function(){
 setBackingUp(true);
 try{
 const all=async t=>{let out=[];for(let off=0;;off+=1000){const r=await cloudDb(t+"?select=*&limit=1000&offset="+off);out=out.concat(r||[]);if(!r||r.length<1000)break;}return out;};
 const data={app:"EMEIEKS",version:2,exportedAt:new Date().toISOString()};
 for(const t of ["bets","players","teams","bookmakers","tournaments","settings","media_store"]){
 try{data[t]=await all(t);}catch(e){data[t]={erreur:(e&&e.message)||String(e)};}
 }
 if(!Array.isArray(data.bets)){data.bets=betsRef.current;data.source="copie du téléphone (Supabase injoignable)";}
 data.bets_phone_count=betsRef.current.length;
 const nb=Array.isArray(data.bets)?data.bets.filter(b=>!String(b.player||"").startsWith("__")).length:0;
 const blob=new Blob([JSON.stringify(data)],{type:"application/json"});
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");
 a.href=url;a.download="emeieks-sauvegarde-"+localYMD(new Date())+".json";
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
 showToast("Sauvegarde téléchargée · "+nb+" paris","#22C55E");
 try{localStorage.setItem("emeieks_last_backup",String(Date.now()));}catch(e){}setBackupAge(0);
 }catch(e){showToast("Sauvegarde impossible : "+((e&&e.message)||e),"#EF4444");}
 setBackingUp(false);
 };
 // Test de connexion table par table (fenêtre Cloud)
 const runDiag=async function(){
 setDiag([{t:"Test en cours…",ok:null}]);
 const out=[];
 const test=async(label,fn)=>{try{const r=await fn();out.push({t:label,ok:true,m:r});}catch(e){out.push({t:label,ok:false,m:((e&&e.message)||String(e)).slice(0,200)});}setDiag([...out]);};
 await test("Lecture bets",async()=>{const r=await cloudDb("bets?select=id&limit=1");return (r||[]).length+" ligne(s)";});
 await test("Lecture players",async()=>{const r=await cloudDb("players?select=id&limit=1");return "ok";});
 for(const t of ["bookmakers","tournaments","settings","media_store","teams"])await test("Lecture "+t,async()=>{const r=await cloudDb(t+"?select=*&limit=500");return (r||[]).length+" ligne(s)";});
 await test("Écriture settings",async()=>{await cloudDb("settings",{method:"POST",body:[{key:"_test",value:Date.now()}],prefer:"resolution=merge-duplicates"});await cloudDb("settings?key=eq._test",{method:"DELETE"});return "ok";});
 await test("Temps réel",async()=>liveState);
 };

 // ── Chargement initial (+ récupération des anciens réglages une seule fois) ──
 useEffect(()=>{
 let alive=true;
 (async()=>{
 setSyncing(true);
 const ls=k=>{try{const v=localStorage.getItem(k);if(v==null)return undefined;try{return JSON.parse(v);}catch(e){return v;}}catch(e){return undefined;}};
 let loadFailed=false;
 const safe=(p,w)=>p.catch(e=>{loadFailed=true;fail(w||"Chargement",e);return null;});
try{localStorage.removeItem("v7_bets");localStorage.removeItem("v7_overrides");}catch(e){}
 // Affichage immédiat : dernière copie connue (simple cache d'affichage, remplacé par Supabase en quelques secondes)
 try{const ip=await Promise.race([idbGet("pending"),new Promise(r=>setTimeout(()=>r(null),1200))]);
  let lp=null;try{lp=JSON.parse(localStorage.getItem("emeieks_pending")||"null");}catch(e){}
  if(ip&&(ip.bets||[]).length+(ip.del||[]).length>0&&(!lp||(ip.at||0)>(lp.at||0)))localStorage.setItem("emeieks_pending",JSON.stringify(ip));
 }catch(e){}
 let idbCopy=null;try{idbCopy=await Promise.race([idbGet("bets"),new Promise(r=>setTimeout(()=>r(null),1500))]);}catch(e){}
 try{let c=JSON.parse(localStorage.getItem("emeieks_cache_bets")||"null");if((!Array.isArray(c)||!c.length)&&idbCopy&&Array.isArray(idbCopy.bets))c=idbCopy.bets;if(Array.isArray(c)&&c.length&&betsRef.current.length===0){
  // Le cache sert de référence tant que Supabase n'a pas répondu : on n'envoie QUE ce qui change ensuite (jamais tout le cache)
  const snap=new Map();c.forEach(b=>{if(b&&b.id!=null)snap.set(String(b.id),betJson(b));});
  try{const pd=JSON.parse(localStorage.getItem("emeieks_pending")||"null");(pd&&pd.bets||[]).forEach(b=>snap.delete(String(b.id)));}catch(e){}
  betSnap.current=snap;
  let shown=c;try{const pd=JSON.parse(localStorage.getItem("emeieks_pending")||"null");if(pd){const byId=new Map(c.map(b=>[String(b.id),b]));(pd.bets||[]).forEach(b=>byId.set(String(b.id),b));dqGet().forEach(id=>byId.delete(String(id)));shown=[...byId.values()].sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));}}catch(e){}
  setBets(shown);}}catch(e){}
 // Ouverture instantanée : dernière copie des réglages / logos / joueurs gardée sur le téléphone
 try{const boot=await Promise.race([idbGet("boot"),new Promise(r=>setTimeout(()=>r(null),1200))]);
  if(boot&&alive){
   if(boot.bkRows&&boot.bkRows.length)applyBk(boot.bkRows);
   if(boot.tourRows&&boot.tourRows.length)applyTour(boot.tourRows);
   if(boot.setRows){const o={};boot.setRows.forEach(r=>{o[r.key]=r.value;});applySettings(o);}
   if(boot.mediaRows){const m=parseMediaRows(boot.mediaRows);if(m.mediaStore||m.customClubs)applyMedia(m);}
   if(boot.players)setPlayers(boot.players);
   if(boot.teamLogos)setTeamLogos(boot.teamLogos);
  }
  // Dernières modifs faites sur cet appareil (postes, photos, joueurs par équipe, clubs, logos) : plus récentes que « boot »
  const live=await Promise.race([idbGet("live"),new Promise(r=>setTimeout(()=>r(null),800))]);
  if(live&&alive&&(!boot||!boot.at||(live.at||0)>=boot.at)){
   if(live.players&&Object.keys(live.players).length)setPlayers(live.players);
   if(live.teamLogos)setTeamLogos(live.teamLogos);
   if(live.customClubs)setCustomClubs(live.customClubs);
  }}catch(e){}
 const SPECIAL=["__SETTINGS__","__TEAM_LOGOS__","__BK_PHOTOS__","__MEDIA_STORE__"];
 // Les paris s'affichent dès qu'ils arrivent, sans attendre le reste
 // Copie complète déjà sur le téléphone → on ne télécharge QUE le mois en cours + ce qui a changé depuis la dernière fois
 // (les anciens mois viennent de la copie). Sinon : lecture complète (1re fois / nouveau téléphone).
 const quick=betsRef.current.length>200;
 const pullStart=Date.now();
 let quickGone=new Set();
 const pullBets=async()=>{
  if(!quick)return supaPullBets();
  let last=0;try{last=Number(localStorage.getItem("emeieks_last_pull")||0);}catch(e){}
  if(!last&&idbCopy&&idbCopy.at)last=idbCopy.at;
  const since=Math.max(0,(last||0)-15*60*1000);
  const d=new Date();const m0=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-01";
  const [chg,month]=await Promise.all([supaPullSince(since),
   cloudDb("bets?select="+BET_SELECT+(SOFT_DEL?"&deleted_at=is.null":"")+"&datetime=gte."+m0+"&order=datetime.desc&limit=20000").then(r=>(r||[]).map(convRow))]);
  const byId=new Map();month.forEach(b=>byId.set(String(b.id),b));
  chg.forEach(b=>{if(b._deleted){quickGone.add(String(b.id));byId.delete(String(b.id));}else byId.set(String(b.id),b);});
  return [...byId.values()];
 };
 const betsP=safe(pullBets(),"Lecture des paris").then(rb=>{
  if(rb&&alive){
   try{localStorage.setItem("emeieks_last_pull",String(pullStart));}catch(e){}
   const dq0=new Set([...dqGet(),...quickGone]);
   const real=rb.filter(b=>!SPECIAL.includes(b.player)&&!dq0.has(String(b.id)));
   const snap=new Map();real.forEach(b=>snap.set(String(b.id),betJson(b)));
   betSnap.current=snap;
   let merged=real;
   // paris déjà affichés (cache) absents de la lecture : gardés puis vérifiés un par un
   const rIds=new Set(real.map(b=>String(b.id)));const toCheck=[];
   let pend=new Set();try{const pd0=JSON.parse(localStorage.getItem("emeieks_pending")||"null");(pd0&&pd0.bets||[]).forEach(b=>pend.add(String(b.id)));}catch(e){}
   const kept=betsRef.current.filter(b=>!rIds.has(String(b.id))&&!dq0.has(String(b.id)));
   kept.filter(b=>!pend.has(String(b.id))).forEach(b=>{snap.set(String(b.id),betJson(b));toCheck.push(String(b.id));});
   if(kept.length)merged=[...real,...kept].sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));
   if(!quick)setTimeout(()=>verifyMissing(toCheck),1500);
   try{const pd=JSON.parse(localStorage.getItem("emeieks_pending")||"null");
    if(pd){const byId=new Map(merged.map(b=>[String(b.id),b]));(pd.bets||[]).forEach(b=>byId.set(String(b.id),b));
     (pd.del||[]).forEach(id=>byId.delete(String(id)));merged=[...byId.values()].sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));
     if((pd.bets||[]).length||(pd.del||[]).length)showToast("Envoi des paris faits hors ligne…","#A78BFA");}}catch(e){}
   setBets(merged);
   good("bets");
  }else if(alive){
   // Lecture ratée : on réessaie toutes les 20 s sans rien écraser
   const retry=()=>{if(!alive)return;supaPullBets().then(()=>pullFromSupaRef.current&&pullFromSupaRef.current()).catch(()=>setTimeout(retry,20000));};
   setTimeout(retry,20000);
  }
  return rb;
 });
 const [bkRows,tourRows,setRows,mediaRows,teamRows,playersObj]=await Promise.all([
 safe(cloudDb("bookmakers?select=*&order=name.asc&limit=2000"),"Table bookmakers"),
 safe(cloudDb("tournaments?select=*&order=game.asc,name.asc&limit=5000"),"Table tournaments"),
 safe(cloudDb("settings?select=key,value&and=(key.not.like.betby_*,key.not.like.edge_*,key.not.like.ev_*,key.not.like.apify_*,key.not.like.last_*,key.not.in.(bot_status,bot_focus,sim_live,cs2_guard,ui_sync))&limit=5000"),"Table settings"),
 safe(cloudDb("media_store?select=key,value&key=not.like.backup:*&limit=50000"),"Table media_store"),
 safe(cloudDb("teams?select=name,game,logo_url&order=name.asc,game.asc&limit=20000"),"Table teams"),
 loadPlayers(),
 ]);
 if(!alive)return;
 const media=parseMediaRows(mediaRows);
 const setKeys=new Set((setRows||[]).map(r=>r.key));
 // Anciennes lignes techniques : lues seulement si une migration est encore nécessaire
 const needLegacy=!(bkRows&&bkRows.length)||!(tourRows&&tourRows.length)||!setKeys.has("bankroll")||!media.mediaStore;
 const legacyRows=needLegacy?await safe(cloudDb("bets?select=player,description&player=in.(__SETTINGS__,__TEAM_LOGOS__,__BK_PHOTOS__,__MEDIA_STORE__)")):[];
 if(!alive)return;
 const legacy={};(legacyRows||[]).forEach(r=>{try{legacy[r.player]=JSON.parse(r.description||"{}");}catch(e){}});
 const oldSet=media.settings||legacy.__SETTINGS__||{};
 const seeded={};


 // Échec de lecture d'une table → on bloque l'écriture de ce canal pour la session
 const localMs={...(_GLOBAL_MEDIA_STORE||{})};
 if(bkRows===null)cloudBlocked.current.bookmakers=true;
 if(tourRows===null)cloudBlocked.current.tournaments=true;
 if(setRows===null)cloudBlocked.current.settings=true;
 if(mediaRows===null)cloudBlocked.current.media=true;
 if(bkRows===null||tourRows===null||setRows===null||mediaRows===null)showToast("Supabase lent : réglages/logos non synchronisés cette fois (rien n'est écrasé)","#F59E0B");
 // Bookmakers
 if(bkRows===null){}
 else if(bkRows&&bkRows.length){applyBk(bkRows);cloudSkip.current.bookmakers=true;}
 else{
 const list=[...new Set([...(ls("v7_bmakers")||oldSet.bookmakers||[]),...DEFAULT_BK])];
 setBookmakers(list);
 setBkPhotos({...(legacy.__BK_PHOTOS__||{}),...(media.bkPhotos||{}),...(ls("v7_bkphotos")||{})});
 setHiddenBKs(new Set(ls("v7_hidden_bks")||[]));
 seeded.bookmakers=true;
 }

 // Tournois
 if(tourRows===null){}
 else if(tourRows&&tourRows.length){applyTour(tourRows);cloudSkip.current.tournaments=true;}
 else{
 const at=(oldSet.activeTourneys&&Object.keys(oldSet.activeTourneys).length?oldSet.activeTourneys:ls("v7_tourneys"))||{};
 const st=(oldSet.savedTourneys&&Object.keys(oldSet.savedTourneys).length?oldSet.savedTourneys:ls("v7_saved_tourneys"))||null;
 const tc=(Array.isArray(oldSet.tourneyCal)&&oldSet.tourneyCal.length?oldSet.tourneyCal:ls("v7_tourney_cal"))||[];
 setActiveTourneys(at);if(st)setSavedTourneys(st);setTourneyCal(Array.isArray(tc)?tc:[]);
 seeded.tournaments=true;
 }

 // Réglages
 const sObj={};(setRows||[]).forEach(r=>{sObj[r.key]=r.value;});
 const need=setRows===null?[]:["bankroll","manual_tier","quick_units","sticky_bk","locked_status","pp_data","tax_deposits","adjustments"].filter(k=>!(k in sObj));
 if(need.length){
 const old={
 bankroll:ls("v7_bankroll")!=null?parseFloat(ls("v7_bankroll")):undefined,
 manual_tier:ls("v7_manual_tier")!=null?parseInt(ls("v7_manual_tier")):undefined,
 quick_units:ls("v7_quick_units"),sticky_bk:ls("v7_sticky_bk"),
 locked_status:ls("v7_locked_status")||undefined,pp_data:ls("v7_pp_data"),tax_deposits:ls("v7_tax_deposits"),adjustments:ls("v7_adjustments"),
 };
 need.forEach(k=>{if(old[k]!==undefined&&old[k]!==null&&!(typeof old[k]==="number"&&isNaN(old[k])))sObj[k]=old[k];});
 applySettings(sObj);
 seeded.settings=true;
 }else if(setRows!==null){applySettings(sObj);cloudSkip.current.settings=true;}

 // Médias (logos) + clubs perso
 if(media.mediaStore||media.customClubs){applyMedia(media);cloudSkip.current.media=!media.__legacyMedia;if(media.__legacyMedia)seeded.media=true;}
 const ms={...(ls("v7_media_store")||{}),...(media.mediaStore||{})};
 if(mediaRows!==null&&Object.keys(ms).length&&!media.mediaStore){applyMedia({mediaStore:ms});seeded.media=true;}
 // Récupération unique : logos encore présents sur ce téléphone mais disparus de Supabase → on les remet
 if(mediaRows!==null&&media.mediaStore){let done=false;try{done=localStorage.getItem("media_recover_v1")==="1";}catch(e){}
  if(!done){const lost=Object.keys({...localMs,...(ls("v7_media_store")||{})}).filter(k=>!(k in media.mediaStore));
   if(lost.length){const src={...(ls("v7_media_store")||{}),...localMs};const rec={...media.mediaStore};lost.forEach(k=>{if(src[k])rec[k]=src[k];});
    applyMedia({...media,mediaStore:rec});cloudSkip.current.media=false;showToast(lost.length+" logo(s) récupéré(s) depuis ce téléphone","#10B981");}
   try{localStorage.setItem("media_recover_v1","1");}catch(e){}}}

 // Logos d'équipes : table teams + anciens logos
 const tl={};
 Object.values(playersObj||{}).forEach(p=>{if(p.team&&p.game&&p.team_logo_url)tl[p.team+"__"+p.game]=p.team_logo_url;});
 // Supabase fait foi : le cache du navigateur ne sert que si la table teams n'a pas pu être lue (sinon un logo supprimé reviendrait)
 if(!Array.isArray(teamRows)||!teamRows.length)Object.assign(tl,legacy.__TEAM_LOGOS__||{},ls("v7_team_logos")||{});
 (teamRows||[]).forEach(t=>{if(t.logo_url&&t.name&&t.game)tl[t.name+"__"+t.game]=t.logo_url;});
 setTeamLogos(tl);cloudSkip.current.teams=true;
 if(bkRows&&setRows&&mediaRows)idbSet("boot",{at:Date.now(),bkRows,tourRows:tourRows||[],setRows,mediaRows,players:playersObj||null,teamLogos:tl}).catch(()=>{});

 // Les canaux récupérés de l'ancien site partent dans Supabase au 1er rendu
 Object.keys(seeded).forEach(ch=>{cloudSkip.current[ch]=false;});
 mediaLoadedRef.current=true;
 hydratedRef.current=true;
 setHydrated(true);
 setLoaded(true);
 setSyncing(false);
 })();
 return()=>{alive=false;};
 },[]);

 // ── Temps réel : les changements des autres appareils arrivent ici ──
 const applyRemote=useRef({});
 applyRemote.current={applyBk,applyTour,applySettings,applyMedia,loadPlayers};
 useEffect(()=>{
 if(!hydrated)return;
 let stop=null;const timers={};
 const later=(k,fn)=>{clearTimeout(timers[k]);timers[k]=setTimeout(fn,300);};
 const refetch={
 bookmakers:()=>cloudDb("bookmakers?select=*&order=name.asc&limit=2000").then(r=>{if(r){good("bookmakers");cloudSkip.current.bookmakers=true;applyRemote.current.applyBk(r);}}).catch(e=>fail("Relecture bookmakers",e)),
 tournaments:()=>cloudDb("tournaments?select=*&order=game.asc,name.asc&limit=5000").then(r=>{if(r){good("tournaments");cloudSkip.current.tournaments=true;applyRemote.current.applyTour(r);}}),
 settings:()=>cloudDb("settings?select=key,value&and=(key.not.like.betby_*,key.not.like.edge_*,key.not.like.ev_*,key.not.like.apify_*,key.not.like.last_*,key.not.in.(bot_status,bot_focus,sim_live,cs2_guard,ui_sync))&limit=5000").then(r=>{if(r){good("settings");const o={};r.forEach(x=>{o[x.key]=x.value;});cloudSkip.current.settings=true;applyRemote.current.applySettings(o);}}).catch(e=>fail("Relecture settings",e)),
 media_store:()=>cloudDb("media_store?select=key,value&key=not.like.backup:*&limit=50000").then(r=>{if(r){good("media_store");const o=parseMediaRows(r);cloudSkip.current.media=true;applyRemote.current.applyMedia(o);}}),
 teams:()=>cloudDb("teams?select=name,game,logo_url&order=name.asc,game.asc&limit=20000").then(r=>{if(r){good("teams");cloudSkip.current.teams=true;setTeamLogos(prev=>{const m={...prev};r.forEach(t=>{if(t.logo_url)m[t.name+"__"+t.game]=t.logo_url;});return m;});}}).catch(e=>fail("Relecture teams",e)),
 players:()=>applyRemote.current.loadPlayers(),
 };
 const onBet=(evt,row,old)=>{
 if(evt==="DELETE"){const id=String(old&&old.id);if(inflight.current.has(id))return;betSnap.current.delete(id);setBets(prev=>prev.filter(b=>String(b.id)!==id));return;}
 if(!row||["__SETTINGS__","__TEAM_LOGOS__","__BK_PHOTOS__","__MEDIA_STORE__"].includes(row.player))return;
 if(row.deleted_at){const id=String(row.id);if(inflight.current.has(id))return;betSnap.current.delete(id);setBets(prev=>prev.filter(b=>String(b.id)!==id));return;}
 let splits;try{splits=row.splits?(typeof row.splits==="string"?JSON.parse(row.splits):row.splits):undefined;}catch(e){}
 const b=normalizeBet({...row,id:Number(row.id),odds:Number(row.odds),stake:Number(row.stake),profit:Number(row.profit)||0,splits,ppMapType:row.pp_map_type||null,ppLine:row.pp_line||null,ppEdge:row.pp_edge!=null?Number(row.pp_edge):null});
 const lid=String(b.id);
 if(inflight.current.has(lid))return;
 if(isStaleRow(b))return;
 const loc=betsRef.current.find(x=>String(x.id)===lid);
 if(loc&&betSnap.current.has(lid)&&betSnap.current.get(lid)!==betJson(loc))return; // modif locale pas encore envoyée : elle gagne
 betSnap.current.set(lid,betJson(b));
 setBets(prev=>{
 const i=prev.findIndex(x=>String(x.id)===String(b.id));
 if(i===-1)return [b,...prev];
 const n=prev.slice();n[i]={...prev[i],...b};return n;
 });
 };
 (async()=>{
 try{
 const mod=await import(/* @vite-ignore */ "https://esm.sh/@supabase/supabase-js@2");
 const client=mod.createClient(SUPA_URL,SUPA_KEY,{auth:{persistSession:false}});
 const ch=client.channel("emeieks-live");
 ch.on("postgres_changes",{event:"*",schema:"public",table:"bets"},p=>onBet(p.eventType,p.new,p.old));
 ["bookmakers","tournaments","media_store","teams"].forEach(t=>{
 ch.on("postgres_changes",{event:"*",schema:"public",table:t},()=>later(t,refetch[t]));
 });
 // Réglages : le bot réécrit souvent ses propres clés (betby_events, edge_found…) → on ne relit PAS tous les réglages pour ça
 // (c'était une grosse source de Disk IO : chaque passage du bot = relecture complète sur chaque appareil ouvert)
 const BOT_KEYS=/^(betby_events|edge_found|bot_status|bot_focus|sim_live|ev_|apify_|last_)/;
 ch.on("postgres_changes",{event:"*",schema:"public",table:"settings"},p=>{const k=(p.new&&p.new.key)||(p.old&&p.old.key)||"";if(BOT_KEYS.test(k))return;timers.__s=setTimeout(()=>{},0);clearTimeout(timers.settings);timers.settings=setTimeout(refetch.settings,1500);});
 // Joueurs : on applique juste la ligne modifiée (plus de re-téléchargement de TOUS les joueurs à chaque ajout)
 ch.on("postgres_changes",{event:"*",schema:"public",table:"players"},pl=>{
  const r=pl.new&&pl.new.name?pl.new:null,o=pl.old||{};
  if(pl.eventType==="DELETE"){setPlayers(prev=>{const n={...prev};Object.keys(n).forEach(k=>{if(n[k]&&n[k].id===o.id)delete n[k];});return n;});return;}
  if(!r){later("players",refetch.players);return;}
  setPlayers(prev=>{const n={...prev};let K=Object.keys(n).find(k=>n[k]&&n[k].id===r.id);const base=r.name.toLowerCase();
   if(K&&K.split("|")[0]!==base){delete n[K];K=null;}
   if(!K)K=(n[base]&&n[base].id!==r.id&&n[base].game!==r.game)?base+"|"+GNORM(r.game):base; // même pseudo dans 2 jeux : les deux restent
   n[K]={...(n[K]||{}),id:r.id,name:r.name,game:r.game,league:r.league,role:r.role,team:r.team,photo_url:r.photo_url||null,team_logo_url:r.team_logo_url||null,avatar_url:r.avatar_url||null,avatar_file:r.avatar_file||null};return n;});
 });
 ch.subscribe(s=>{setLiveState(s);});
 stop=()=>client.removeChannel(ch);
 }catch(e){
 setLiveState("indisponible ("+((e&&e.message)||e).toString().slice(0,60)+")");
 // Pas de temps réel (réseau) → relecture toutes les 20 s
 const iv=setInterval(()=>{if(document.visibilityState==="visible"){pullRecentRef.current&&pullRecentRef.current();Object.values(refetch).forEach(f=>f());}},180000);
 stop=()=>clearInterval(iv);
 }
 })();
 timers._integrity=setTimeout(()=>integrityRef.current&&integrityRef.current(),9000);
 // Au retour sur l'app : relecture légère + contrôle (max toutes les 5 min)
 let _lastVis=Date.now();const onVisible=()=>{if(document.visibilityState!=="visible")return;dqFlush().catch(()=>{});pullRecentRef.current&&pullRecentRef.current();if(Date.now()-_lastVis<5*60000)return;_lastVis=Date.now();setTimeout(()=>integrityRef.current&&integrityRef.current(),4000);Object.values(refetch).forEach(f=>f());};
 document.addEventListener("visibilitychange",onVisible);
 return()=>{stop&&stop();document.removeEventListener("visibilitychange",onVisible);Object.values(timers).forEach(clearTimeout);};
 },[hydrated,pullFromSupa]);

 // Ref pour LeagueLogo
 useEffect(()=>{definir__GLOBAL_MEDIA_STORE(mediaStore);},[mediaStore]);

 // Reouvrir clavier iPhone au retour sur l'app 
 const lastFocusedRef = useRef(null);
 const playerACRef = useRef(null);
 useEffect(()=>{
 function onFocusIn(e){
 if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"||e.target.tagName==="SELECT")){
 lastFocusedRef.current = e.target;
 }
 }
 function onVisibilityChange(){
 if(document.visibilityState==="visible" && lastFocusedRef.current){
 setTimeout(()=>{
 try{ lastFocusedRef.current.focus(); }catch(e){}
 }, 300);
 }
 }
 document.addEventListener("focusin", onFocusIn);
 document.addEventListener("visibilitychange", onVisibilityChange);
 return ()=>{
 document.removeEventListener("focusin", onFocusIn);
 document.removeEventListener("visibilitychange", onVisibilityChange);
 };
 },[]);

 // allPlayers : uniquement depuis Supabase (table "players")
 useMemo(()=>{const m={};Object.values(players||{}).forEach(p=>{if(p&&p.game&&p.league)(m[p.game]=m[p.game]||new Set()).add(p.league);});const o={};Object.keys(m).forEach(g=>o[g]=[...m[g]].sort());definir__LEAGUES_SEEN(o);},[players]);
 // Valorant : Pacific / EMEA / Americas / China → VCT … (paris + joueurs)
 useEffect(()=>{
  if(!hydrated)return;
  const MAP={"pacific":"VCT Pacific","emea":"VCT EMEA","americas":"VCT Americas","china":"VCT China","vct americas":"VCT Americas","vct emea":"VCT EMEA","vct pacific":"VCT Pacific","vct china":"VCT China"};
  const fix=v=>{if(!v)return v;const m=MAP[String(v).toLowerCase().trim()];return m&&m!==v?m:v;};
  const need=bets.some(b=>b.game==="Valorant"&&(fix(b.league)!==b.league||fix(b.tournament)!==b.tournament));
  if(need)setBets(prev=>prev.map(b=>{if(b.game!=="Valorant")return b;const l=fix(b.league),t=fix(b.tournament);return l!==b.league||t!==b.tournament?{...b,league:l,tournament:t}:b;}));
  const badP=Object.values(players||{}).filter(p=>p&&p.game==="Valorant"&&fix(p.league)!==p.league);
  if(badP.length){
   const groups={};badP.forEach(p=>{(groups[p.league]=groups[p.league]||[]).push(p);});
   Object.entries(groups).forEach(([old,list])=>{cloudDb("players?game=eq.Valorant&league=eq."+encodeURIComponent(old),{method:"PATCH",body:{league:fix(old)}}).catch(()=>{});});
   setPlayers(prev=>{const n={...prev};Object.keys(n).forEach(k=>{const p=n[k];if(p&&p.game==="Valorant"&&fix(p.league)!==p.league)n[k]={...p,league:fix(p.league)};});return n;});
  }
 },[hydrated,bets.length,players]);
 const allPlayers=useMemo(function(){
 const merged={};
 Object.entries(players).forEach(([k,v])=>{
 merged[k]=v;
 });
 return merged;
 },[players]);
 const evLogoIdx=useMemo(()=>buildLogoIdx(teamLogos,allPlayers),[teamLogos,allPlayers]);
 useMemo(()=>{ASSETS.tl=teamLogos||{};setAssets(allPlayers,evLogoIdx);},[allPlayers,evLogoIdx,teamLogos]);useEffect(()=>{notifyAssets();},[allPlayers,evLogoIdx,teamLogos]);
 const evLogo=(t,g)=>findLogo(evLogoIdx,t,g);
 // Cote vainqueur enregistrée pour TOUS les paris en cours (bot ou manuels), dès que Betby a le match
 useEffect(()=>{let stop=false;const run=async()=>{try{
   const pend=bets.filter(b=>b.status==="pending"&&b.player);if(!pend.length)return;
   const have=new Set(((await cloudDb("bet_ml?select=id&id=in.("+pend.map(b=>b.id).join(",")+")"))||[]).map(x=>String(x.id)));
   const need=pend.filter(b=>!have.has(String(b.id)));if(!need.length)return;
   const keys=[...new Set(need.map(b=>cutNorm(b.player)))];
   const props=(await cloudDb("betby_props?select=pkey,match,ml1,ml2&ml1=not.is.null&pkey=in.("+keys.map(k=>encodeURIComponent(k)).join(",")+")&limit=2000"))||[];
   const out=[];need.forEach(b=>{const r=props.find(x=>x.pkey===cutNorm(b.player));if(!r)return;const pl=findPlayer(b.player,b.game)||{};const team=pl.team||b.team||"";
    const [h,aw]=String(r.match).split(/\s+vs\.?\s+/i);const k=teamKey(team);const same=x=>{const n=teamKey(x);return k&&n&&(n.includes(k)||k.includes(n));};
    const ml=same(h)?r.ml1:same(aw)?r.ml2:null;if(ml)out.push({id:b.id,team_ml:ml,opp_ml:same(h)?r.ml2:r.ml1,game:b.game,player:b.player});});
   if(out.length&&!stop)await cloudDb("bet_ml",{method:"POST",body:out,prefer:"resolution=ignore-duplicates"});}catch(e){}};
  const t=setTimeout(run,8000);const i=setInterval(run,10*60000);return()=>{stop=true;clearTimeout(t);clearInterval(i);};},[bets.length]);
 const evTeams=a=>{const [t1,t2]=String(a.match||"").split(/\s+vs\.?\s+/i);const pl=findPlayer(a.player,a.game)||{};const mine=pl.team||a.team||"";
  const k=teamKey(mine);const hit=t=>{const n=teamKey(t);return k&&n&&(n.includes(k)||k.includes(n)||cutNorm(teamAbbr(t))===cutNorm(mine));};
  return t2&&hit(t2)&&!hit(t1)?[t2,t1]:[t1,t2];};
 const [evFocus,setEvFocus]=useState(null);
 // Tag OT sur les paris : maps saisies en prolongation (table bet_match)
 const otIds=useRef(new Set());
 useEffect(()=>{cloudDb("bet_match?ot=eq.true&select=id&limit=5000").then(r=>{otIds.current=new Set((r||[]).map(x=>String(x.id)));setBets(p=>p.map(b=>otIds.current.has(String(b.id))&&!b._ot?{...b,_ot:true}:b));}).catch(()=>{});},[]);
 useEffect(()=>{if(!otIds.current.size)return;if(bets.some(b=>otIds.current.has(String(b.id))&&!b._ot))setBets(p=>p.map(b=>otIds.current.has(String(b.id))&&!b._ot?{...b,_ot:true}:b));},[bets]);
 useEffect(()=>{const h=e=>{const d=e.detail||{};setView("players");setSuiviTab("suivi");setSuiviOpen(s=>({...s,roster:true}));setRosterOpen(true);const g=d.game;if(g)setRosterGame(g);setRosterLeague(null);setRosterTeam(null);
  const tk=x=>String(x||"").toLowerCase().replace(/\b(team|esports?|gaming|club)\b/g,"").replace(/[^a-z0-9]/g,"");let n=0;const go=()=>{n++;const els=[...document.querySelectorAll('[id^="club-'+(g||"")+'-"]')];const el=els.find(x=>{const k=tk(x.id.slice(("club-"+g+"-").length));const t=tk(d.team);return k===t||k.startsWith(t)||t.startsWith(k);});if(el){const b=el.querySelector("button");if(b)b.click();const jump=()=>{const y=el.getBoundingClientRect().top+window.scrollY-70;window.scrollTo({top:y,behavior:"auto"});};jump();setTimeout(jump,150);setTimeout(jump,450);}else if(n<20)setTimeout(go,200);};setTimeout(go,150);};
  window.addEventListener("emeieks-open-roster",h);return()=>window.removeEventListener("emeieks-open-roster",h);},[]);
 useEffect(()=>{const h=e=>{setView("players");setSuiviTab("suivi");setSuiviOpen(s=>({...s,res:true}));window.__openResult=e.detail||null;setTimeout(()=>{try{window.dispatchEvent(new CustomEvent("emeieks-open-result-go"));}catch(x){}},350);};
  window.addEventListener("emeieks-open-result",h);return()=>window.removeEventListener("emeieks-open-result",h);},[setView]);
 useEffect(()=>{const h=e=>{const d=e.detail||{};setView("players");setSuiviTab("suivi");setSuiviOpen(s=>({...s,ev:true}));setEvFocus({player:d.player,teams:d.team?[d.team]:[],live:false,stat:d.hs?"headshots":"kills",t:Date.now()});setEvTab("board");};
  window.addEventListener("emeieks-goto-board",h);return()=>window.removeEventListener("emeieks-goto-board",h);},[setView]);
 const goBoard=a=>{const [x,y]=evTeams(a);setEvFocus({teams:[x,y].filter(Boolean),live:Number(a.map)>=2,stat:a.stat,t:Date.now()});setEvTab("board");};

 // Fréquence de bets par joueur — pour trier les suggestions PlayerAC
 const allBetsByPlayer=useMemo(function(){
 const m={};
 bets.forEach(b=>{const k=(b.player||"").toLowerCase().trim();if(k){if(!m[k])m[k]=[];m[k].push(b);}});
 return m;
 },[bets]);
 const betFreq=useMemo(function(){
 const freq={};
 // nombre de paris par joueur = ceux de la bankroll active seulement
 (()=>{const i=bkrolls.findIndex(x=>x.id===season);if(i<0)return bets;const fr=bkrolls[i].from,to=bkrolls[i+1]?bkrolls[i+1].from:"9999";return bets.filter(b=>{const d=String(b.datetime||"").slice(0,10);return d>=fr&&d<to;});})().forEach(b=>{
 if(b.player){
 const k=b.player.toLowerCase().trim();
 freq[k]=(freq[k]||0)+1;
 }
 });
 return freq;
 },[bets,bkrolls,season]);

 const findPlayer=useCallback(function(name,game){
 const key=String(name||"").toLowerCase().trim();if(!key)return null;
 // 1. Correspondance exacte
 if(game&&!key.includes("|")){const G=GNORM(game);const p0=allPlayers[key];if(p0&&(!p0.game||GNORM(p0.game)===G))return{name:key,...p0};
  const rk=Object.keys(allPlayers).find(k=>k.toLowerCase()===key+"|"+G.toLowerCase());if(rk){const pp=allPlayers[rk];return{...pp,name:pp.name||key};}}
 if(allPlayers[key])return{name:key,...allPlayers[key]};
 if(key.includes("|")){const rk=Object.keys(allPlayers).find(k=>k.toLowerCase()===key);if(rk){const pp=allPlayers[rk];return{...pp,name:pp.name||key.split("|")[0]};}}
 // 2. Clé préfixée par le jeu (ex: "dota2:bach")
 if(game){
 const gKey=String(game).toLowerCase()+":"+key;
 if(allPlayers[gKey])return{name:gKey,...allPlayers[gKey]};
 }
 // 3. Chercher n'importe quelle clé se terminant par :name (tous les jeux)
 const suffixKey=":"+key;
 const match=Object.keys(allPlayers).find(k=>k.endsWith(suffixKey));
 if(match)return{name:match,...allPlayers[match]};
 return null;
 },[allPlayers]);

 // Filtre Test + MIB 
 const isTestActive=useMemo(()=>{
 const f=testFilter;
 return f.games.size<4||f.headshot!=="all"||f.live!=="all"||f.overUnder!=="all"||!!f.oddsMin||!!f.oddsMax||f.hideTourneys.size>0||f.hideLeagues.size>0||f.hideRoles.size>0||!!f.ppEdgeMin||!!f.ppEdgeMax;
 },[testFilter]);

 // Filtre pur hors composant — pas de capture de closure React
 const filteredByTest=useCallback((base)=>{
 let r=base;
 // MIB filter
 // Test filters
 if(testFilter.games.size<4)r=r.filter(b=>testFilter.games.has(b.game));
 if(testFilter.headshot==="yes")r=r.filter(b=>b.isHeadshot);
 if(testFilter.headshot==="no")r=r.filter(b=>!b.isHeadshot);
 if(testFilter.live==="yes")r=r.filter(b=>b.isLive);
 if(testFilter.live==="no")r=r.filter(b=>!b.isLive);
 if(testFilter.overUnder==="over")r=r.filter(b=>b.overUnder==="Over");
 if(testFilter.overUnder==="under")r=r.filter(b=>b.overUnder==="Under");
 if(testFilter.oddsMin)r=r.filter(b=>(b.odds||0)>=parseFloat(testFilter.oddsMin));
 if(testFilter.oddsMax)r=r.filter(b=>(b.odds||0)<=parseFloat(testFilter.oddsMax));
 if(testFilter.hideTourneys.size>0)r=r.filter(b=>!testFilter.hideTourneys.has(b.tournament||"Hors tournoi"));
 if(testFilter.hideLeagues.size>0)r=r.filter(b=>!testFilter.hideLeagues.has(b.league||""));
 if(testFilter.hideRoles.size>0)r=r.filter(b=>!testFilter.hideRoles.has(b.role||""));
 if(testFilter.ppEdgeMin)r=r.filter(b=>!b.ppEdge||Math.abs(b.ppEdge)>=parseFloat(testFilter.ppEdgeMin));
 if(testFilter.ppEdgeMax)r=r.filter(b=>!b.ppEdge||Math.abs(b.ppEdge)<=parseFloat(testFilter.ppEdgeMax));
 return r;
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[isTestActive,testFilter]);

 const seasonYears=EMPTY_ARR; // saisons par année supprimées : une saison = une bankroll
 const curBk=useMemo(()=>{const i=bkrolls.findIndex(x=>x.id===season);if(i<0)return null;return {...bkrolls[i],to:bkrolls[i+1]?bkrolls[i+1].from:"9999"};},[bkrolls,season]);
 // Liste des bookmakers propre à la bankroll : une nouvelle bankroll repart avec une liste vide
 const bkInBk=curBk?(Array.isArray(curBk.books)?curBk.books:(curBk.to==="9999"?[]:null)):null;
 const bkList=bkInBk?bkInBk.slice():bookmakers;
 const visibleBKs=bkList.filter(bk=>!hiddenBKs.has(bk));
 const setBkList=v=>{const next=typeof v==="function"?v(bkList):v;if(!bkInBk){setBookmakers(next);return;}
  const add=next.filter(b=>!bookmakers.includes(b));if(add.length)setBookmakers(p=>[...p,...add.filter(b=>!p.includes(b))]);
  setBkrolls(p=>p.map(x=>x.id===curBk.id?{...x,books:next}:x));};
 const seasonBets=useMemo(()=>season==="all"?bets:curBk?bets.filter(b=>{const d=String(b.datetime||"").slice(0,10);return d>=curBk.from&&d<curBk.to;}):bets.filter(b=>String(b.datetime||"").slice(0,4)===season),[bets,season,curBk]);
 const seasonOpts=useMemo(()=>bkrolls.length?bkrolls.map(x=>[x.id,x.name]).reverse():[],[bkrolls]);
 const bkBal=useMemo(()=>bkBalances(curBk?(bkFlows||[]).filter(f=>String(f.date)>=curBk.from&&String(f.date)<curBk.to):bkFlows,curBk?bets.filter(b=>{const d=String(b.datetime||"").slice(0,10);return d>=curBk.from&&d<curBk.to;}):bets),[bkFlows,bets,curBk]);
 const bkOver=useMemo(()=>Object.values(bkBal).filter(x=>x.bal>bkCap).sort((a,b)=>b.bal-a.bal),[bkBal,bkCap]);
 // Nouvelle bankroll = on repart à zéro : les tournois actifs lancés avant son début ne sont plus actifs
 useEffect(()=>{if(!curBk||curBk.to!=="9999")return;setActiveTourneys(prev=>{let ch=false;const n={...(prev||{})};Object.entries(n).forEach(([g,t])=>{const st=t&&t.start?String(t.start).slice(0,10):"";if(st&&st<curBk.from){delete n[g];ch=true;}});return ch?n:prev;});},[curBk&&curBk.id]);
 const simMode=!!statsSim&&view==="statistiques";
 const betsForDisplay=useMemo(()=>{let B=simMode?statsSim:seasonBets;
  if(simMode&&Object.keys(simF).length)B=B.filter(b=>{const f=simF[GNORM(b.game)];if(!f)return true;
   if(f.ou&&_ouOf(b)!==f.ou)return false;
   if(f.tags&&f.tags.length){const T=(b.tags||[]).map(t=>t.t);if(!f.tags.every(t=>T.includes(t)))return false;}return true;});
  return isTestActive?filteredByTest(B):B;},[seasonBets,isTestActive,filteredByTest,simMode,statsSim,simF]);
 const settled=useMemo(()=>betsForDisplay.filter(b=>b.status!=="pending"),[betsForDisplay]);
 // Stats : filtre par mois (toute la section Stats)
 const periodCut=statsPeriod?(()=>{const c=new Date();c.setDate(c.getDate()-statsPeriod);return localYMD(c);})():null;
 const inMonth=b=>(!statsMonth||String(b.datetime||"").slice(0,7)===statsMonth)&&(!periodCut||String(b.datetime||"").slice(0,10)>=periodCut);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 const statsBets=useMemo(()=>(statsMonth||periodCut)?betsForDisplay.filter(inMonth):betsForDisplay,[betsForDisplay,statsMonth,periodCut]);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 const statsSettled=useMemo(()=>(statsMonth||periodCut)?settled.filter(inMonth):settled,[settled,statsMonth,periodCut]);
 const statsMonths=useMemo(()=>[...new Set((simMode?statsSim:seasonBets).map(b=>String(b.datetime||"").slice(0,7)).filter(k=>/^\d{4}-\d{2}$/.test(k)))].sort().reverse(),[seasonBets,simMode,statsSim]);
 const statsProfit=useMemo(()=>statsSettled.reduce((t,b)=>t+(b.profit||0),0),[statsSettled]);
 const statsChartPoints=useMemo(()=>{const pts=[{v:0,dt:""}];let run=0;[...statsSettled].sort((a,b2)=>String(a.datetime||"").localeCompare(String(b2.datetime||""))).forEach(b=>{run+=b.profit||0;pts.push({v:run,dt:toDateKey(b.datetime)});});return pts;},[statsSettled]);

 

 const betsForMesParis=useMemo(()=>betsForDisplay.filter(b=>!isAdjBet(b)),[betsForDisplay]);
 // Anciens ajustements (réglages) → convertis en paris
 useEffect(()=>{if(!adjustments.length)return;setBets(p=>[...adjustments.map((a,i)=>adjToBet({...a,id:a.id||Date.now()*10+i})),...p]);setAdjustments([]);},[adjustments]);

 const settledFiltered=useMemo(function(){
 let base=statsSettled;
 if(statsPeriod){const cutoff=new Date();cutoff.setDate(cutoff.getDate()-statsPeriod);const cutStr=localYMD(cutoff);base=base.filter(b=>b.datetime&&String(b.datetime).slice(0,10)>=cutStr);}
 return isTestActive?filteredByTest(base):base;
 },[statsSettled,statsPeriod,isTestActive,filteredByTest]);

 // ANALYSE AVANCÉE 
 

 

 // Stats
 const bkStats=useMemo(function(){if(view!=="statistiques")return {};
 const bk={};
 const add=(k,stake,profit,odds,won)=>{
 if(!bk[k])bk[k]={profit:0,count:0,staked:0,won:0,oddsSum:0};
 bk[k].profit+=profit;bk[k].count++;bk[k].staked+=stake;
 bk[k].oddsSum+=odds;
 if(won)bk[k].won++;
 };
 settledFiltered.forEach(b=>{
 const totalStake=b.stake;
 const splits=b.splits||[];
 if(splits.length===0){
 // No split — all goes to main bookmaker
 add(b.bookmaker||"Autre",totalStake,b.profit,b.odds,b.status==="won");
 } else {
 // Split — distribute proportionally by stake
 const splitStakeTotal=splits.reduce((s,sp)=>s+sp.stake,0);
 const mainStake=totalStake-splitStakeTotal;
 // Main bookmaker share
 const ratio=totalStake?mainStake/totalStake:0;
 add(b.bookmaker||"Autre",mainStake,b.profit*ratio,b.odds,b.status==="won");
 // Each split bookmaker share
 splits.forEach(sp=>{
 const spRatio=totalStake?sp.stake/totalStake:0;
 add(sp.bookmaker||"Autre",sp.stake,b.profit*spRatio,b.odds,b.status==="won");
 });
 }
 });
 return bk;
 },[settledFiltered,view]);

 const bkStatsSorted=useMemo(()=>Object.entries(bkStats).sort((a,z)=>z[1].profit-a[1].profit),[bkStats]);

 // Per-bookmaker detailed stats: bkDrillStats[bk][game] = {count,won,profit,staked,oddsSum,over,under,live,hs,nonHs,ppEdges,oddsRanges}
 const bkDrillStats=useMemo(function(){if(view!=="statistiques")return {};
  const res={};
  const mk=(bk,game)=>{
   if(!res[bk])res[bk]={};
   if(!res[bk][game])res[bk][game]={count:0,won:0,profit:0,staked:0,oddsSum:0,
    over:{c:0,w:0,p:0},under:{c:0,w:0,p:0},
    live:{c:0,w:0,p:0},hs:{c:0,w:0,p:0},nonHs:{c:0,w:0,p:0},
    ppEdges:{},oddsRanges:{}};
   return res[bk][game];
  };
  const addOdds=(s,odds,profit,won)=>{
   const bucket=Math.floor((odds-1)/0.05);
   const lo=(1+bucket*0.05).toFixed(2);
   const hi=(1+(bucket+1)*0.05-0.01).toFixed(2);
   const key=lo+"-"+hi;
   if(!s.oddsRanges[key])s.oddsRanges[key]={label:key,lo:parseFloat(lo),count:0,won:0,profit:0};
   s.oddsRanges[key].count++;s.oddsRanges[key].profit+=profit;
   if(won)s.oddsRanges[key].won++;
  };
  const addBet=(bk,b,stake,profit)=>{
   const game=b.game||"Autre";
   const s=mk(bk,game);
   const won=b.status==="won";
   s.count++;s.won+=(won?1:0);s.profit+=profit;s.staked+=stake;s.oddsSum+=b.odds||0;
   if(b.overUnder==="Over")s.over.c++,s.over.p+=profit,won&&s.over.w++;
   else if(b.overUnder==="Under")s.under.c++,s.under.p+=profit,won&&s.under.w++;
   if(b.isLive)s.live.c++,s.live.p+=profit,won&&s.live.w++;
   if(b.isHeadshot)s.hs.c++,s.hs.p+=profit,won&&s.hs.w++;
   else s.nonHs.c++,s.nonHs.p+=profit,won&&s.nonHs.w++;
   if(b.ppEdge!=null&&b.ppEdge!==0&&ppEdgeEq(b)!=null){
    const ek=Math.round(Math.abs(ppEdgeEq(b))*4)/4;
    if(!s.ppEdges[ek])s.ppEdges[ek]={edge:ek,count:0,won:0,profit:0};
    s.ppEdges[ek].count++;s.ppEdges[ek].profit+=profit;if(won)s.ppEdges[ek].won++;
   }
   if(b.odds&&b.odds>=1)addOdds(s,b.odds,profit,won);
  };
  settledFiltered.forEach(b=>{
   const splits=b.splits||[];
   const totalStake=b.stake;
   if(splits.length===0){addBet(b.bookmaker||"Autre",b,totalStake,b.profit);}
   else{
    const splitTotal=splits.reduce((s,sp)=>s+sp.stake,0);
    const mainStake=totalStake-splitTotal;
    const ratio=totalStake?mainStake/totalStake:0;
    addBet(b.bookmaker||"Autre",b,mainStake,b.profit*ratio);
    splits.forEach(sp=>{const r=totalStake?sp.stake/totalStake:0;addBet(sp.bookmaker||"Autre",b,sp.stake,b.profit*r);});
   }
  });
  return res;
 },[settledFiltered,view]);


 


 




 // Stats par jeu regroupées 
 const perGameStats=useMemo(function(){if(view!=="statistiques")return {};
 // Single pass: group by game first to avoid 4x full-array scans
 const byGame={};
 settledFiltered.forEach(b=>{if(!byGame[b.game])byGame[b.game]=[];byGame[b.game].push(b);});
 const result={};
 ALL_GAMES.forEach(game=>{
 let gb=byGame[game]||[];
 {const f=sfOf(game);gb=gb.filter(b=>(b.overUnder==="Over"?f.over:f.under)&&(b.isLive?f.live:f.nonlive));}
 if(gb.length===0){result[game]=null;return;}
 // Global - computed inline in single forEach
 let won=0,profit=0,staked=0,oddsSum=0;
 let liveCnt=0,liveWon=0,liveProfit=0,liveStaked=0;
 let nonLiveCnt=0,nonLiveWon=0,nonLiveProfit=0,nonLiveStaked=0;
 let hsCnt=0,hsWon=0,hsProfit=0,hsStaked=0;
 let hsNonCnt=0,hsNonWon=0,hsNonProfit=0,hsNonStaked=0;
 const isCS2=(game==="CS2");
 // Top joueurs
 const pm={};
 gb.forEach(b=>{
 const pk=String(b.player||"").trim().toLowerCase();
 if(!pm[pk])pm[pk]={player:b.player,count:0,won:0,profit:0,role:b.role||""};
 pm[pk].count++;pm[pk].profit+=b.profit;
 if(b.status==="won")pm[pk].won++;
 });
 const allPSorted=Object.values(pm).filter(p=>p.count>=1).sort((a,b)=>b.profit-a.profit);
 const topP=allPSorted.slice(0,5);
 const worstP=allPSorted.slice(-5).reverse();
 // Positions
 const rm={};
 gb.forEach(b=>{
 const k=normalizeRole(b.role||"",b.game)||"Inconnu";
 if(!rm[k])rm[k]={role:k,count:0,won:0,profit:0,staked:0};
 rm[k].count++;rm[k].profit+=b.profit;rm[k].staked+=b.stake;
 if(b.status==="won")rm[k].won++;
 });
 const roles=Object.values(rm).sort((a,b)=>b.profit-a.profit);
 // Ligues
 const lm={};
 gb.forEach(b=>{
 const k=b.league||"";if(!k)return;
 if(!lm[k])lm[k]={league:k,count:0,won:0,profit:0,staked:0};
 lm[k].count++;lm[k].profit+=b.profit;lm[k].staked+=b.stake;
 if(b.status==="won")lm[k].won++;
 });
 const leagues=Object.values(lm).sort((a,b)=>b.profit-a.profit);
 // Maps par jeu
 const mm={};
 gb.forEach(b=>{
 const k=b.mapTag||"Sans tag";
 if(!mm[k])mm[k]={tag:k,count:0,won:0,profit:0,staked:0};
 mm[k].count++;mm[k].profit+=b.profit;mm[k].staked+=b.stake;
 if(b.status==="won")mm[k].won++;
 });
 const maps=Object.values(mm).sort((a,b)=>{
 const na=parseInt(a.tag.replace("Map ",""))||99;
 const nb=parseInt(b.tag.replace("Map ",""))||99;
 return na-nb;
 });
 // Tournois pour ce jeu
 const tm={};
 gb.forEach(b=>{
 var effT=b.tournament;
 if(!effT&&(b.game==="LoL"||b.game==="Valorant")){
 effT=b.league;
 if(!effT&&allPlayers){var pi=bpl(allPlayers,b.player,b.game);if(pi&&pi.league)effT=pi.league;}
 }
 const k=effT||"Hors tournoi";
 if(!tm[k])tm[k]={name:k,count:0,won:0,profit:0,staked:0};
 tm[k].count++;tm[k].profit+=b.profit;tm[k].staked+=b.stake;
 if(b.status==="won")tm[k].won++;
 });
 const tourneys=Object.values(tm).sort((a,b)=>b.profit-a.profit);
 // Kills & HS
 const kills={};const hs={};const duels={};
 gb.forEach(b=>{
 if(!b.description)return;
 // Fast string split instead of regex: "Over 14.5 Kills" -> parts[1]="14.5", parts[2]="Kills"
 const parts=b.description.split(" ");
 const isKills=parts.length>=3&&parts[2]==="Kills";
 const isHS=parts.length>=3&&parts[2]==="Headshots";
 if(isHS){const k=parts[1]+" HS";if(!hs[k])hs[k]={line:k,count:0,won:0,profit:0,staked:0};hs[k].count++;hs[k].profit+=b.profit;hs[k].staked+=b.stake;if(b.status==="won")hs[k].won++;}
 else if(isKills&&!/Duel vs/.test(b.description)){const k=parts[1]+" K";if(!kills[k])kills[k]={line:k,count:0,won:0,profit:0,staked:0};kills[k].count++;kills[k].profit+=b.profit;kills[k].staked+=b.stake;if(b.status==="won")kills[k].won++;}
 // Duel bets
 const isDuel=b.description&&b.description.includes("Duel vs");
 if(isDuel){const dk="Duel";if(!duels[dk])duels[dk]={line:"Duel",count:0,won:0,profit:0,staked:0};duels[dk].count++;duels[dk].profit+=b.profit;duels[dk].staked+=b.stake;if(b.status==="won")duels[dk].won++;}
 // Live & HS inline
 if(b.isLive){liveCnt++;liveProfit+=b.profit;liveStaked+=b.stake;if(b.status==="won")liveWon++;}
 else{nonLiveCnt++;nonLiveProfit+=b.profit;nonLiveStaked+=b.stake;if(b.status==="won")nonLiveWon++;}
 if(isCS2&&b.isHeadshot){hsCnt++;hsProfit+=b.profit;hsStaked+=b.stake;if(b.status==="won")hsWon++;}
 if(isCS2&&!b.isHeadshot){hsNonCnt++;hsNonProfit+=b.profit;hsNonStaked+=b.stake;if(b.status==="won")hsNonWon++;}
 // Global totals
 if(b.status==="won")won++;
 profit+=b.profit;staked+=b.stake;oddsSum+=b.odds;
 });
 const killsArr=Object.values(kills).map(x=>({...x,wr:x.count>0?x.won/x.count*100:0})).sort((a,b)=>b.profit-a.profit).slice(0,10);
 const duelsArr=Object.values(duels).map(x=>({...x,wr:x.count>0?x.won/x.count*100:0}));
 const hsArr=Object.values(hs).map(x=>({...x,wr:x.count>0?x.won/x.count*100:0})).sort((a,b)=>b.profit-a.profit).slice(0,10);
 // Live & HS counted inline above during main forEach loop
 const liveS=liveCnt>0?{count:liveCnt,won:liveWon,profit:liveProfit,staked:liveStaked,wr:liveWon/liveCnt*100,roi:liveStaked>0?liveProfit/liveStaked*100:0}:null;
 const nonLiveS=nonLiveCnt>0?{count:nonLiveCnt,won:nonLiveWon,profit:nonLiveProfit,staked:nonLiveStaked,wr:nonLiveWon/nonLiveCnt*100,roi:nonLiveStaked>0?nonLiveProfit/nonLiveStaked*100:0}:null;
 const hsS=hsCnt>0?{count:hsCnt,won:hsWon,profit:hsProfit,staked:hsStaked,wr:hsWon/hsCnt*100,roi:hsStaked>0?hsProfit/hsStaked*100:0}:null;
 const hsNonS=hsNonCnt>0?{count:hsNonCnt,won:hsNonWon,profit:hsNonProfit,staked:hsNonStaked,wr:hsNonWon/hsNonCnt*100,roi:hsNonStaked>0?hsNonProfit/hsNonStaked*100:0}:null;
 // Over/Under stats
 let overCnt=0,overWon=0,overProfit=0,overStaked=0;
 let underCnt=0,underWon=0,underProfit=0,underStaked=0;
 gb.forEach(b=>{
 if(b.description&&/Duel vs/.test(b.description))return;
 if(b.overUnder==="Over"){overCnt++;overProfit+=b.profit;overStaked+=b.stake;if(b.status==="won")overWon++;}
 else if(b.overUnder==="Under"){underCnt++;underProfit+=b.profit;underStaked+=b.stake;if(b.status==="won")underWon++;}
 });
 const overS=overCnt>0?{count:overCnt,won:overWon,profit:overProfit,staked:overStaked,wr:overWon/overCnt*100,roi:overStaked>0?overProfit/overStaked*100:0}:null;
 const underS=underCnt>0?{count:underCnt,won:underWon,profit:underProfit,staked:underStaked,wr:underWon/underCnt*100,roi:underStaked>0?underProfit/underStaked*100:0}:null;
 result[game]={count:gb.length,won,profit,staked,oddsSum,wr:gb.length>0?won/gb.length*100:0,roi:staked>0?profit/staked*100:0,avgOdds:gb.length>0?oddsSum/gb.length:0,topP,worstP,allPlayers:allPSorted,roles,leagues,maps,tourneys,kills:killsArr,hs:hsArr,liveS,nonLiveS,hsS,hsNonS,duels:duelsArr,overS,underS};
 });
 return result;
 },[settledFiltered,allPlayers,view,lolStatMode,statFilt]);

 const rosterHierarchy=useMemo(()=>{
  const GAMES_R=["CS2","LoL","Dota2","Valorant"];
  const h={};GAMES_R.forEach(g=>{h[g]={};});
  Object.values(players).forEach(p=>{
   if(!p||!p.game||!p.team)return; // Skip free agents — shown in FA club
   const g=p.game;if(!h[g])h[g]={};
   const league=p.league||"(Sans ligue)";
   if(!h[g][league])h[g][league]={};
   const team=p.team;
   if(!h[g][league][team])h[g][league][team]=[];
   h[g][league][team].push(p);
  });
  // Add custom clubs (may have 0 players)
  Object.entries(customClubs||{}).forEach(([game,clubs])=>{
   if(!h[game])h[game]={};
   clubs.forEach(cl=>{
    const league=cl.league||"(Sans ligue)";
    if(!h[game][league])h[game][league]={};
    if(!h[game][league][cl.name])h[game][league][cl.name]=[];
    // Save logo if provided
    if(cl.logoUrl&&!teamLogos[cl.name+"__"+game]){
     // logo will be in teamLogos already from CreateSection
    }
   });
  });
  return h;
 },[players]);

  

 const exportCSV=useCallback(function(){
 const hdr="Date,Joueur,Jeu,Equipe,Role,Over/Under,Description,Cote,Mise,Bookmaker,Statut,Profit,Live,Headshot";
 const sorted=[...bets].sort((a,b2)=>(String(b2.datetime||"")).localeCompare(String(a.datetime||"")));
 const rows=sorted.map(b=>[
 b.datetime?String(b.datetime).slice(0,16):"",b.player,b.game,b.team||"",b.role||"",
 b.overUnder,b.description||"",b.odds,b.stake,b.bookmaker||"",b.status,(b.profit||0).toFixed(2),
 b.isLive?"Oui":"Non",b.isHeadshot?"Oui":"Non"
 ].map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(","));
 const csv=[hdr,...rows].join("\n");
 const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");
 a.href=url;a.download="emeieks_bankroll_"+localYMD(new Date())+".csv";
 a.click();URL.revokeObjectURL(url);
 showToast("CSV exporté ");
 },[bets,showToast]);

 const exportJSON=useCallback(function(){
 const data={version:7,exportedAt:new Date().toISOString(),bankroll,bets,bookmakers};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob);
 const a=document.createElement("a");
 a.href=url;a.download="emeieks_backup_"+localYMD(new Date())+".json";
 a.click();URL.revokeObjectURL(url);
 showToast("Sauvegarde JSON ");
 },[bets,bankroll,bookmakers,showToast]);

 const importJSON=useCallback(function(file){
 const reader=new FileReader();
 reader.onload=e=>{
 try{
 const data=JSON.parse(e.target.result);
 if(Array.isArray(data.bets)){
  const rows=data.bets.filter(b=>b&&b.id!=null&&!String(b.player||"").startsWith("__")&&!b.deleted_at).map(b=>("pp_map_type" in b||typeof b.splits==="string")?convRow(b):b);
  let added=0;
  setBets(prev=>{const have=new Set(prev.map(x=>String(x.id)));const add=rows.filter(b=>!have.has(String(b.id)));added=add.length;
   return add.length?[...prev,...add].sort((a,z)=>String(z.datetime||"").localeCompare(String(a.datetime||""))):prev;});
  setTimeout(()=>showToast(added+" pari(s) restauré(s) · envoi vers Supabase…","#22C55E"),50);
 }
 if(data.bankroll)setBankroll(data.bankroll);
 if(data.bookmakers)setBookmakers(data.bookmakers);
 }catch(e){showToast("Fichier invalide ","#EF4444");}
 };
 reader.readAsText(file);
 },[showToast]);
 const [suiviTab,setSuiviTab]=useState("suivi");
 const [showWeek,setShowWeek]=useState(false);
 const [pendSince,setPendSince]=useState(0);
 useEffect(()=>{if(pendingSync>0){if(!pendSince)setPendSince(Date.now());}else if(pendSince)setPendSince(0);},[pendingSync,pendSince]);
 const [tick,setTick]=useState(0);useEffect(()=>{if(!(pendingSync>0))return;const i=setInterval(()=>setTick(x=>x+1),30000);return()=>clearInterval(i);},[pendingSync>0]);
 const syncAlert=pendingSync>0&&(!supaOk||(pendSince&&Date.now()-pendSince>90000&&tick>=0));
 // Copie auto locale (IndexedDB) une fois par jour, 7 derniers jours gardés
 const [autoBks,setAutoBks]=useState([]);
 useEffect(()=>{idbGet("autobk_index").then(ix=>setAutoBks(Array.isArray(ix)?ix:[])).catch(()=>{});},[]);
 useEffect(()=>{if(!bets.length)return;const t=setTimeout(async()=>{try{
  const k=localYMD(new Date());let ix=await idbGet("autobk_index");ix=Array.isArray(ix)?ix:[];
  await idbSet("autobk_"+k,{at:Date.now(),bets:betsRef.current,players:Object.values(players||{}),bankroll,bookmakers});
  ix=[{k,at:Date.now(),n:betsRef.current.length},...ix.filter(x=>x.k!==k)];
  const old=ix.slice(7);ix=ix.slice(0,7);for(const o of old){try{await idbSet("autobk_"+o.k,null);}catch(e){}}
  await idbSet("autobk_index",ix);setAutoBks(ix);}catch(e){}},20000);return()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[bets.length>0]);
 // Sauvegarde cloud hebdomadaire (Supabase, 4 dernières semaines)
 const [cloudBks,setCloudBks]=useState([]);
 const loadCloudBks=async()=>{try{const r=await cloudDb("media_store?select=key,updated_at&key=like.backup:*&order=key.desc");const l=(r||[]).map(x=>({k:x.key,d:x.key.slice(7),at:x.updated_at}));setCloudBks(l);return l;}catch(e){return null;}};
 useEffect(()=>{if(!hydrated||!bets.length)return;const t=setTimeout(async()=>{try{
  const l=await loadCloudBks();if(l===null)return;
  const today=localYMD(new Date());const last=l[0]&&l[0].d;
  if(!last||(new Date(today)-new Date(last))/864e5>=7){
   const data={at:Date.now(),bets:betsRef.current,bookmakers,bkPhotos,mediaStore:_GLOBAL_MEDIA_STORE,savedTourneys,activeTourneys,tourneyCal,bankroll};
   await cloudDb("media_store?on_conflict=key",{method:"POST",body:[{key:"backup:"+today,value:JSON.stringify(data),updated_at:Date.now()}],prefer:"resolution=merge-duplicates"});
   const l2=await loadCloudBks()||[];for(const o of l2.slice(4))await cloudDb("media_store?key=eq."+encodeURIComponent(o.k),{method:"DELETE"});await loadCloudBks();
  }}catch(e){}},30000);return()=>clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[hydrated,bets.length>0]);
 const restoreCloud=async k=>{try{showToast("Restauration…","#F59E0B");const r=await cloudDb("media_store?select=value&key=eq."+encodeURIComponent(k));const d=r&&r[0]?JSON.parse(r[0].value):null;
  if(!d)return showToast("Sauvegarde introuvable","#EF4444");
  if(d.mediaStore){const cur=_GLOBAL_MEDIA_STORE||{};const add={};Object.entries(d.mediaStore).forEach(([kk,v])=>{if(v&&!cur[kk])add[kk]=v;});const n=Object.keys(add).length;if(n){const s2={...cur,...add};definir__GLOBAL_MEDIA_STORE(s2);setMediaStore(s2);try{applyMediaStore(s2);}catch(e){}}showToast(n+" logo(s) remis","#22C55E");}
  if(d.bkPhotos)setBkPhotos(p=>{const o={...p};Object.entries(d.bkPhotos).forEach(([kk,v])=>{if(v&&!o[kk])o[kk]=v;});return o;});
  if(Array.isArray(d.bets))importJSON(new File([JSON.stringify({bets:d.bets})],"cloud.json",{type:"application/json"}));
 }catch(e){showToast("Erreur : "+((e&&e.message)||e),"#EF4444");}};
 const restoreAuto=async k=>{try{const d=await idbGet("autobk_"+k);if(!d||!Array.isArray(d.bets))return showToast("Copie introuvable","#EF4444");
  importJSON(new File([JSON.stringify({bets:d.bets})],"auto.json",{type:"application/json"}));}catch(e){showToast("Erreur : "+((e&&e.message)||e),"#EF4444");}};

 const {dailyProfit,dailyPending,dailyCount}=useMemo(function(){
 const dp={},dpd={},dc={};
 // Utiliser fGames pour être cohérent avec MesParisView
 const gameFilter=calGames.length>0?calGames:fGames;
 betsForDisplay.forEach(b=>{
 if(gameFilter.length>0&&!gameFilter.includes(b.game))return;
 const dk=toDateKey(b.datetime);
 if(!dk)return;
 if(b.status!=="pending"){
 dp[dk]=(dp[dk]||0)+(b.profit||0);
 dc[dk]=(dc[dk]||0)+1;
 }
 else{dpd[dk]=(dpd[dk]||0)+1;}
 });
 return{dailyProfit:dp,dailyPending:dpd,dailyCount:dc};
 },[betsForDisplay,calGames,fGames]);

 const monthProfit=useMemo(function(){
 const mo=String(calMonth+1).padStart(2,"0");
 return Object.entries(dailyProfit)
 .filter(([d])=>d.startsWith(calYear+"-"+mo))
 .reduce((s,[,v])=>s+v,0);
 },[dailyProfit,calYear,calMonth]);

 const filteredBets=useMemo(function(){
 // Fast path: no active filters
 const noFilters=fGames.length===0&&fBKs.length===0&&!fPlayer&&fStatus==="All"&&fOverUnder==="All"&&!fLive&&!fHeadshot&&!fDuel&&!fMinOdds&&!fMaxOdds&&!fMinStake&&!fMaxStake&&fMapFilter==="all"&&fRole==="All"&&fLeague==="All"&&fTourneys.size===0&&!fDateFrom&&!fDateTo;
 if(noFilters)return betsForDisplay;
 return betsForDisplay.filter(b=>{
 if(fGames.length>0&&!fGames.includes(b.game))return false;
 if(fBKs.length>0&&!fBKs.includes(b.bookmaker||"Autre")&&!(b.splits||[]).some(sp=>fBKs.includes(sp.bookmaker)))return false;
 if(fPlayer&&!b.player.toLowerCase().includes(fPlayer.toLowerCase()))return false;
 if(fStatus!=="All"&&b.status!==fStatus)return false;
 if(fOverUnder!=="All"&&b.overUnder!==fOverUnder)return false;
 if(fLive&&!b.isLive)return false;
 if(fHeadshot&&!b.isHeadshot)return false;
 if(fDuel&&!(b.description&&b.description.includes("Duel vs")))return false;
 if(fDateFrom&&b.datetime&&b.datetime<fDateFrom)return false;
 if(fDateTo&&b.datetime&&b.datetime>fDateTo+"T23:59:59")return false;
 if(fMinOdds&&b.odds<parseFloat(fMinOdds))return false;
 if(fMaxOdds&&b.odds>parseFloat(fMaxOdds))return false;
 if(fMinStake&&b.stake<parseFloat(fMinStake))return false;
 if(fMaxStake&&b.stake>parseFloat(fMaxStake))return false;
 if(fMapFilter&&fMapFilter!=="all"&&(b.mapTag||"none")!==fMapFilter)return false;
 if(fRole!=="All"&&normalizeRole(b.role||"")!==normalizeRole(fRole,b.game))return false;
 if(fLeague!=="All"&&b.league!==fLeague)return false;
 if(fTourneys.size>0&&!fTourneys.has(effectiveTournament(b,allPlayers)||"Hors tournoi"))return false;
 return true;
 }).sort((a,b2)=>{
 if(a.status==="pending"&&b2.status!=="pending")return -1;
 if(b2.status==="pending"&&a.status!=="pending")return 1;
 // Sort by datetime (when bet was placed), not updatedAt
 return (String(b2.datetime||"")).localeCompare(String(a.datetime||""));
 });
 },[betsForDisplay,fGames,fBKs,fPlayer,fStatus,fOverUnder,fLive,fHeadshot,fDuel,fMinOdds,fMaxOdds,fMinStake,fMaxStake,fMapFilter,fRole,fLeague,fTourneys,fDateFrom,fDateTo]);

 const calFilteredBets=useMemo(function(){const gf=calGames.length>0?calGames:fGames;return gf.length>0?betsForDisplay.filter(b=>gf.includes(b.game)):betsForDisplay;},[betsForDisplay,calGames,fGames]);

 const {allSortedBets,byDay,byMonth,monthKeys}=useMemo(function(){
 const src=betsForDisplay;
 const now=Date.now();
 function mapNum(b){const m=b.mapTag?parseInt(b.mapTag.replace(/\D/g,""))||1:1;return m;}
 const sorted=[...src].sort((a,b2)=>{
 // Pending toujours en premier
 if(a.status==="pending"&&b2.status!=="pending")return -1;
 if(b2.status==="pending"&&a.status!=="pending")return 1;
 // Pending entre eux: map d'abord (Map 2 en haut, Map 1 en bas), puis date desc
 if(a.status==="pending"&&b2.status==="pending"){
 const mapCmp=mapNum(b2)-mapNum(a); // Map 2 avant Map 1
 if(mapCmp!==0)return mapCmp;
 return (String(b2.datetime||"")).localeCompare(String(a.datetime||"")); // à map égale, plus récent en haut
 }
 // Settled entre eux: trier par settledAt desc
 const sa=a.settledAt||0;
 const sb=b2.settledAt||0;
 if(sa!==sb)return sb-sa;
 return (String(b2.datetime||"")).localeCompare(String(a.datetime||""));
 });
 const bd={};
 sorted.forEach(b=>{
 const dk=toDateKey(b.datetime)||"?";
 if(!bd[dk])bd[dk]=[];
 bd[dk].push(b);
 });
 const dk=Object.keys(bd).sort((a,z)=>z.localeCompare(a));
 const bm={};
 dk.forEach(d=>{
 const mk=d.slice(0,7);
 if(!bm[mk])bm[mk]=[];
 bm[mk].push(d);
 });
 return{allSortedBets:sorted,byDay:bd,dayKeys:dk,byMonth:bm,monthKeys:Object.keys(bm).sort((a,z)=>z.localeCompare(a))};
 },[bets,betsForDisplay,isTestActive,season]);

 // Auto-collapse months older than 2 months to avoid rendering thousands of BetRows
 useEffect(()=>{
  if(!monthKeys||monthKeys.length<=2)return;
  const now=new Date();
  const keep=new Set();
  for(let i=0;i<2;i++){const d=new Date(now.getFullYear(),now.getMonth()-i,1);keep.add(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"));}
  setCollapsedMonths(prev=>{
   const next=new Set(prev);
   monthKeys.forEach(mk=>{if(!keep.has(mk))next.add(mk);});
   return next.size===prev.size&&[...next].every(v=>prev.has(v))?prev:next;
  });
 },[monthKeys]);

 const homeSettled=useMemo(function(){
 let s=isTestActive?filteredByTest(settled):settled;
 // Period filter
 if(homePeriod){
 const cutoff=new Date();cutoff.setDate(cutoff.getDate()-homePeriod);
 const cutStr=localYMD(cutoff);
 s=s.filter(b=>b.datetime&&String(b.datetime).slice(0,10)>=cutStr);
 }
 // Chart filters
 const {games,overUnder,live,bookmakers}=homeChartFilters;
 if(games.length>0)s=s.filter(b=>games.includes(b.game));
 if(overUnder!=="All")s=s.filter(b=>b.overUnder===overUnder);
 if(live==="Live")s=s.filter(b=>b.isLive);
 if(live==="Non-live")s=s.filter(b=>!b.isLive);
 if(live==="Headshot")s=s.filter(b=>b.isHeadshot);
 if(live==="Duel")s=s.filter(b=>b.description&&b.description.toLowerCase().includes("duel"));
 if(bookmakers.length>0)s=s.filter(b=>bookmakers.includes(b.bookmaker)||(b.splits||[]).some(sp=>bookmakers.includes(sp.bookmaker)));
 if(homeChartFilters.dateFrom)s=s.filter(b=>b.datetime&&String(b.datetime).slice(0,10)>=homeChartFilters.dateFrom);
 if(homeChartFilters.dateTo)s=s.filter(b=>b.datetime&&String(b.datetime).slice(0,10)<=homeChartFilters.dateTo);
 return s;
 },[settled,homePeriod,homeChartFilters,isTestActive,filteredByTest]);

 // betsForDisplay: bets filtrés par testFilter pour Mes Paris
 const totalProfit=useMemo(()=>homeSettled.reduce((s,b)=>s+(b.profit||0),0),[homeSettled]);
 
 
 const [homeN,setHomeN]=useState(6);
 const bkStart=curBk&&curBk.start>0?curBk.start:bankroll;
 const progression=useMemo(()=>bkStart>0?(totalProfit/bkStart)*100:0,[totalProfit,bkStart]);
 // Compound bankroll system: tier = floor(liveBK/2500)*2500 (min 5000), 1u = 1% of tier 
 // pastille de l'onglet Mes Paris : toujours tes vrais paris, même quand Stats affiche la Simulation
 const pendingCount=useMemo(()=>seasonBets.filter(b=>b.status==="pending").length,[seasonBets]);
 const settledCount=useMemo(()=>betsForDisplay.filter(b=>b.status!=="pending").length,[betsForDisplay]);
 const liveBankroll=useMemo(()=>bankroll+totalProfit,[bankroll,totalProfit]);
 useEffect(()=>{if(manualTier&&(bkrolls||[]).some(x=>x.start>0))setManualTier(null);},[manualTier,bkrolls]);
 const bkTier=useMemo(()=>{const act=(curBk&&curBk.start>0?curBk:null)||[...(bkrolls||[])].filter(x=>x.start>0).sort((a,b)=>String(a.from).localeCompare(String(b.from))).pop();return act?act.start:Math.max(5000,Math.floor(liveBankroll/2500)*2500);},[liveBankroll,manualTier,bkrolls,curBk]);
 const bkUnitPct=useMemo(()=>{const act=(curBk&&curBk.start>0?curBk:null)||[...(bkrolls||[])].filter(x=>x.start>0).sort((a,b)=>String(a.from).localeCompare(String(b.from))).pop();return (act&&Number(act.unitPct))||1;},[bkrolls,curBk]);
 const unitValue=useMemo(()=>bkTier*0.01*bkUnitPct,[bkTier,bkUnitPct]);
 // Mise en % → ligne PrizePicks ajustée selon tes règles (1% kills = écart 1.25 en CS2, etc.)
 const ppStakeRef=useRef("");
 useEffect(()=>{const st=parseFloat(form.stake);const bkL=parseFloat(form.description);const mt=form.ppMapType;
  if(!st||isNaN(bkL)||!mt||mt==="HIDE"||form.overUnder!=="Under"||!unitValue)return;const key=form.stake+"|"+form.description+"|"+mt+"|"+form.overUnder;if(ppStakeRef.current===key)return;ppStakeRef.current=key;
  const G=GNORM((form.autoInfo&&form.autoInfo.game)||"");let p=Math.round(st/(unitValue*100)*10000)/100;if(form.isHeadshot)p-=.25;if(G==="LoL"&&parseFloat(form.odds)>=1.75)p-=.25;p=Math.round(p*100)/100;
  const T=G==="LoL"?{1:.75,1.25:1,1.5:1.25,2:1.75}:{1:1.25,1.25:1.5,1.5:1.75,2:2};const e=T[p];if(e==null)return;
  const n=mt==="Map 1+2"?2:mt==="Map 1+2+3"?3:1;const raw=form.overUnder==="Over"?(bkL+e)*n:(bkL-e)*n;const v=form.overUnder==="Over"?Math.ceil(raw*2)/2:Math.floor(raw*2)/2;
  if(v>0)setForm(f=>({...f,ppDescription:v.toFixed(1)+(f.isHeadshot?" Headshots":" Kills")}));
 },[form.stake,form.description,form.ppMapType,form.overUnder,form.isHeadshot,form.odds,unitValue]);
 
 const chartPointsFiltered=useMemo(function(){
 // Rebuild chart from homeSettled (already filtered by period + filters)
 const sorted=[...homeSettled].sort((a,b2)=>String(a.datetime||"").localeCompare(String(b2.datetime||"")));
 if(!sorted.length)return [{v:0,dt:""}];
 const pts=[{v:0,dt:""}];
 let running=0;
 sorted.forEach(b=>{running+=b.profit;pts.push({v:running,dt:toDateKey(b.datetime)});});
 return pts;
 },[homeSettled]);

 

 function addBet(){
 if(!form.player||!form.odds||!form.stake||!form.bookmaker||!form.description||!form.mapTag)return;
 const info=(form.autoInfo&&form.autoInfo.team?form.autoInfo:findPlayer(form.player))||{game:"?",league:"?",role:"?",team:"?"};
 // Conversion devise si le casino a une devise différente de USD
 // CAD conversion removed
 
 const stake=parseFloat(form.stake);
 const odds=parseFloat(form.odds);
 const desc=form.description?form.overUnder+" "+form.description:form.overUnder;
 const tname=(()=>{const t=activeTourneys[info.game];return(t&&(!t.end||new Date(t.end)>=new Date()))?t.name:"";})();
 if(editingBet){
 // Mode édition — remplace le pari existant avec tous les champs
 const newDatetime=form.datetime||nowDT();
 const ppFinalLineEdit=form.ppDescription||(()=>{
 const bk=parseFloat(form.description);
 if(!bk||isNaN(bk)||!form.overUnder||!form.ppMapType)return null;
 const edge=form.overUnder==="Over"?2.0:2.5;
 if(form.ppMapType==="Map 1+2") return(Math.round((bk*2-edge)*2)/2).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
 if(form.ppMapType==="Map 3") return(Math.round((bk-1.5)*2)/2).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
 return null;
 })();
 const ppEdgeEdit=(()=>{
 if(!ppFinalLineEdit||!form.description)return null;
 const bk=parseFloat(form.description);
 const pp=parseFloat(ppFinalLineEdit);
 if(isNaN(bk)||isNaN(pp))return null;
 const ppPerMapE=form.ppMapType==="Map 1+2"?pp/2:form.ppMapType==="Map 1+2+3"?pp/3:pp;
 return parseFloat((form.overUnder==="Over"?ppPerMapE-bk:bk-ppPerMapE).toFixed(2));
 })();
 const updatedBet={
 ...editingBet,
 player:form.player,description:desc,overUnder:form.overUnder,
 odds,stake,bookmaker:form.bookmaker,
 game:info.game,league:info.league,role:info.role,team:info.team,
 datetime:newDatetime,isHeadshot:form.isHeadshot||false,isLive:form.isLive||false,
 mapTag:form.mapTag||"",
 profit:betProfit(editingBet,editingBet.status,stake,odds),
 tournament:form.tournament||tname,
 settledAt:editingBet.status!=="pending"?new Date(newDatetime).getTime():(editingBet.settledAt||null),
 ppMapType:form.ppMapType||null,
 ppLine:ppFinalLineEdit||null,
 ppEdge:ppEdgeEdit,
 };
 const editedBK=form.bookmaker;
 setBets(b=>{
 const updated=b.map(bet=>bet.id===editingBet.id?updatedBet:bet);
 // Override persistant pour survivre au pull Supabase
 try{
 const ovRaw=localStorage.getItem("v7_overrides");
 const ov=ovRaw?JSON.parse(ovRaw):{};
 ov[updatedBet.id]={datetime:updatedBet.datetime,settledAt:updatedBet.settledAt,bookmaker:updatedBet.bookmaker};
 localStorage.setItem("v7_overrides",JSON.stringify(ov));
 }catch(e){}
 setTimeout(()=>supaPushBets([updatedBet]).catch(function(){}),0);
 return updated;
 });
 setEditingBet(null);
 setForm(f=>({...EMPTY_FORM,datetime:nowDT(),bookmaker:stickyBK?f.bookmaker:"",mapTag:f.mapLocked?f.mapTag:"Map 1",mapLocked:f.mapLocked,status:lockedStatus||"pending"}));
 showToast("Pari modifié ");
 if(editedBK){setFBKs(prev=>prev.includes(editedBK)?prev:[...prev,editedBK]);}
 setView("mesparis");
 return;
 }
 // Calcul edge PP
 const ppFinalLine=form.ppDescription||(()=>{
 const bk=parseFloat(form.description);
 if(!bk||isNaN(bk)||!form.overUnder||!form.ppMapType)return null;
 const edge=form.overUnder==="Over"?2.0:2.5;
 if(form.ppMapType==="Map 1+2") return(Math.round((bk*2-edge)*2)/2).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
 if(form.ppMapType==="Map 3") return(Math.round((bk-1.5)*2)/2).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
 if(form.ppMapType==="Map 1+2+3") return(Math.round((bk*3-(form.overUnder==="Over"?3.0:4.0))*2)/2).toFixed(1)+(form.isHeadshot?" Headshots":" Kills");
 return null;
 })();
 const ppEdge=(()=>{
 if(!ppFinalLine||!form.description)return null;
 const bk=parseFloat(form.description);
 const pp=parseFloat(ppFinalLine);
 if(isNaN(bk)||isNaN(pp))return null;
 const ppPerMap=form.ppMapType==="Map 1+2"?pp/2:form.ppMapType==="Map 1+2+3"?pp/3:pp;
 // Over: edge = ppPerMap - bk (positive when PP line > bk line)
 // Under: edge = bk - ppPerMap (positive when bk line > PP line)
 return parseFloat((form.overUnder==="Over"?ppPerMap-bk:bk-ppPerMap).toFixed(2));
 })();
 const newBet={
 id:Date.now(),updatedAt:Date.now(),player:form.player,description:desc,overUnder:form.overUnder,
 odds,stake,bookmaker:form.bookmaker,status:form.status,
 game:info.game,league:info.league,role:info.role,team:info.team,
 datetime:form.datetime||nowDT(),isHeadshot:form.isHeadshot||false,isLive:form.isLive||false,
 mapTag:form.mapTag||"",profit:calcProfit(form.status,stake,odds),
 tournament:tname,
 ppMapType:form.ppMapType||null,
 ppLine:ppFinalLine||null,
 ppEdge:ppEdge,
 };
 if(form.bookmaker&&accOn(bkAcc,form.bookmaker).length>1){const aid=form.bkAccount||accOn(bkAcc,form.bookmaker)[0].id;setBetAcc(m=>({...(m||{}),[newBet.id]:aid}));}
 {const dk=String(newBet.datetime||"").slice(0,10);const dup=(bets||[]).find(x=>cutNorm(x.player)===cutNorm(newBet.player)&&GNORM(x.game)===GNORM(newBet.game)&&String(x.description||"").trim().toLowerCase()===String(newBet.description||"").trim().toLowerCase()&&String(x.mapTag||"")===String(newBet.mapTag||"")&&String(x.datetime||"").slice(0,10)===dk);
  if(dup&&!window.confirm("Pari identique déjà enregistré ce jour-là ("+dup.player+" · "+dup.mapTag+" · "+dup.description+"). Ajouter quand même ?"))return;}
 {const sig=[cutNorm(newBet.player),newBet.description,newBet.mapTag,newBet.overUnder,newBet.odds,newBet.stake,newBet.bookmaker].join("|");
  const L=window.__lastAdd;if(L&&L.sig===sig&&Date.now()-L.t<4000){showToast("Déjà ajouté (double appui ignoré)","#F59E0B");return;}window.__lastAdd={sig,t:Date.now()};}
 setBets(b=>b.some(x=>String(x.id)===String(newBet.id))?b:[newBet,...b]);
 // Mark push time to block auto-pull for 15s
 lastPushRef.current=Date.now();
 // Push immédiat vers Supabase (pas d'attente du debounce)
 supaPushBets([newBet]).then(()=>showToast("✓ Enregistré dans le cloud","#22C55E")).catch(function(){showToast("Hors ligne : gardé sur le téléphone, envoi automatique dès le retour du réseau","#F59E0B");});
 const addedBK=form.bookmaker;
 setForm(f=>({...EMPTY_FORM,datetime:nowDT(),bookmaker:stickyBK?f.bookmaker:"",mapTag:f.mapLocked?f.mapTag:"Map 1",mapLocked:f.mapLocked,status:lockedStatus||"pending"}));
 showBetConfirm(form.status);
 // Filtrer automatiquement par le bookmaker du pari ajouté
 if(addedBK){setFBKs(prev=>prev.includes(addedBK)?prev:[...prev,addedBK]);}
 setView("mesparis");
 }

 function addSession(){
 const info=(form.autoInfo&&form.autoInfo.team?form.autoInfo:findPlayer(form.player))||{game:"?",league:"?",role:"?",team:"?"};
 const desc=form.description?form.overUnder+" "+form.description:form.overUnder;
 const enabled=sessionMaps.filter(m=>m.enabled&&m.odds);
 if(!form.player||enabled.length===0)return;
 const now=Date.now();
 const tname=(()=>{const t=activeTourneys[info.game];return(t&&(!t.end||new Date(t.end)>=new Date()))?t.name:"";})();
 const newBets=enabled.map((m,i)=>({
 id:now+i,player:form.player,description:desc,overUnder:form.overUnder,
 odds:parseFloat(m.odds),stake:parseFloat(m.stake||form.stake||0),
 bookmaker:form.bookmaker,status:m.status,
 game:info.game,league:info.league,role:info.role,team:info.team,
 datetime:form.datetime||nowDT(),isHeadshot:form.isHeadshot||false,isLive:form.isLive||false,
 mapTag:"Map "+(i+1),
 profit:calcProfit(m.status,parseFloat(m.stake||form.stake||0),parseFloat(m.odds)),
 tournament:tname,
 ppMapType:"Map "+(i+1),
 ppLine:form.ppDescription||null,
 ppEdge:form.ppEdge||null,
 updatedAt:now+i,
 }));
 const sessionBK=form.bookmaker;
 setBets(b=>{
 const updated=[...newBets,...b];
 return updated;
 });
 lastPushRef.current=Date.now();
 // Push immédiat vers Supabase
 supaPushBets(newBets).catch(function(){});
 setForm(f=>({...EMPTY_FORM,datetime:nowDT(),bookmaker:stickyBK?f.bookmaker:"",mapTag:f.mapLocked?f.mapTag:"Map 1",mapLocked:f.mapLocked,status:lockedStatus||"pending"}));
 setSessionMaps([{...EMPTY_MAP_ROW},{...EMPTY_MAP_ROW},{...EMPTY_MAP_ROW}]);
 showToast(newBets.length+" paris enregistres");
 if(sessionBK){setFBKs(prev=>prev.includes(sessionBK)?prev:[...prev,sessionBK]);}
 setView("mesparis");
 }

 function addDuel(){
 if(!duelForm.player1||!duelForm.player2||!duelForm.odds||!duelForm.stake||!duelForm.bookmaker||!duelForm.winner)return;
 const winner=duelForm.winner; // "player1" or "player2"
 const winnerName=winner==="player1"?duelForm.player1:duelForm.player2;
 const loserName=winner==="player1"?duelForm.player2:duelForm.player1;
 const infoW=findPlayer(winnerName)||{game:"CS2",league:"",role:"",team:""};
 const now=Date.now();
 const stake=parseFloat(duelForm.stake);
 const odds=parseFloat(duelForm.odds);
 const tname=(()=>{const t=activeTourneys[infoW.game];return(t&&(!t.end||new Date(t.end)>=new Date()))?t.name:"";})();
 const bet={
 id:now,player:winnerName,
 description:"Duel vs "+loserName+" — Plus de kills"+(()=>{const n=duelForm.ppMapType==="Map 1+2"?2:duelForm.ppMapType==="Map 1+2+3"?3:1;const a1=parseFloat(String(duelForm.ppLine_player1||"").replace(",",".")),a2=parseFloat(String(duelForm.ppLine_player2||"").replace(",","."));if(!duelForm.ppMapType||isNaN(a1)||isNaN(a2))return "";const e=(winner==="player1"?a1-a2:a2-a1)/n;return " · PP "+(e>=0?"+":"")+e.toFixed(2);})(),
 overUnder:"Over",odds,stake,
 bookmaker:duelForm.bookmaker,status:"pending",
 game:infoW.game,league:infoW.league,role:infoW.role,team:infoW.team,
 datetime:duelForm.datetime||nowDT(),isHeadshot:false,isLive:duelForm.isLive,
 mapTag:duelForm.mapTag,profit:0,tournament:tname,
 ...(()=>{const a1=parseFloat(String(duelForm.ppLine_player1||"").replace(",",".")),a2=parseFloat(String(duelForm.ppLine_player2||"").replace(",","."));if(isNaN(a1)||isNaN(a2)||!duelForm.ppMapType)return {};const e=(winner==="player1"?a1-a2:a2-a1);return {ppMapType:duelForm.ppMapType,ppLine:(winner==="player1"?a1:a2)+" vs "+(winner==="player1"?a2:a1),ppEdge:Math.round(e*100)/100};})(),
 };
 const duelBK=duelForm.bookmaker;
 setBets(b=>[bet,...b]);
 supaPushBets([bet]).catch(function(){});
 setDuelForm({player1:"",player2:"",odds:"",stake:"",winner:"",bookmaker:duelForm.bookmaker,mapTag:"Map 1",isLive:false,datetime:"",ppMapType:"",ppLine_player1:"",ppLine_player2:""});
 showToast("Duel enregistré ");
 if(duelBK){setFBKs(prev=>prev.includes(duelBK)?prev:[...prev,duelBK]);}
 setView("mesparis");
 }

 const updateStatus=useCallback(function(id,status){
 const now=Date.now();
 setBets(b=>{
 const updated=b.map(bet=>{
 if(String(bet.id)!==String(id))return bet;
 const newBet={...bet,status,profit:betProfit(bet,status),settledAt:status!=="pending"?now:null,updatedAt:now};
 return newBet;
 });
 return updated;
 });
 // l'envoi à Supabase passe par la synchro automatique (évite les envois en double)
 if(status!=="pending"){setSettledOrder(prev=>({...prev,[id]:now}));}
 },[]);

 const openEdit=useCallback(function(b){
 setEditingBet({...b});
 setForm(f=>({
 ...f,
 player:b.player||"",
 overUnder:b.overUnder||"Over",
 description:(b.description||"").replace(/^(Over|Under)\s/,""),
 odds:String(b.odds||""),
 stake:String(b.stake||""),
 bookmaker:b.bookmaker||"",
 datetime:b.datetime||f.datetime,
 isHeadshot:b.isHeadshot||false,
 isLive:b.isLive||false,
 mapTag:b.mapTag||"Map 1",
 tournament:b.tournament||"",
 autoInfo:findPlayer(b.player,b.game)||null,
 ppMapType:b.ppMapType||"",
 ppDescription:b.ppLine||"",
 }));
 setView("add");
 },[findPlayer]);

 const deleteBet=useCallback(function(id){
 let found=null;
 setBets(prev=>{
 found=prev.find(b=>String(b.id)===String(id))||null;
 return prev.filter(bet=>String(bet.id)!==String(id));
 });
 setTimeout(()=>{
 if(found)setDeletedBets(p=>[{...found,deletedAt:Date.now()},...p].slice(0,50));
 supaDeleteOneBet(id).catch(function(){});
 },0);
 },[]);

 const duplicateBet=useCallback(function(bet){
 const mn=parseInt(String(bet.mapTag||"").replace(/\D/g,""))||0;const nm=mn?"Map "+Math.min(mn+1,5):"";
 const newBet={...bet,id:Date.now(),datetime:nowDT(),status:"pending",profit:0,mapTag:nm,ppMapType:bet.ppMapType&&/^Map \d$/.test(bet.ppMapType)&&nm?nm:bet.ppMapType};
 setBets(b=>[newBet,...b]);
 showToast("Pari duplique");
 },[showToast]);

 const splitScrollY=useRef(0);
 const keepScroll=()=>{const y=splitScrollY.current;const go=()=>{try{window.scrollTo({top:y,behavior:"instant"});}catch(e){window.scrollTo(0,y);}};requestAnimationFrame(()=>{go();requestAnimationFrame(go);});setTimeout(go,60);setTimeout(go,250);};
 const splitBet=useCallback(function(bet){
 splitScrollY.current=window.scrollY||document.documentElement.scrollTop||0;
 setSplitForm({bookmaker:(()=>{try{const l=localStorage.getItem("v7_split_lock")||"";return l&&l!==bet.bookmaker?l:"";}catch(e){return "";}})(),stake:"",odds:String(bet.odds||"")});
 setSplitModal(bet);
 },[]);







 
 function saveBookmaker(){
 if(!newBK.trim())return;
 setBkList(b=>[...b,newBK.trim()]);
 if(newBKPhoto){
 const updated={...bkPhotos,[newBK.trim()]:newBKPhoto};
 setBkPhotos(updated);
 
 supaUpdateMediaRow("__BK_PHOTOS__",updated).catch(()=>{});
 }
 setNewBK("");setNewBKPhoto("");setModalBK(false);
 showToast(newBK+" ajouté");
 }

 function toggleArr(arr,setter,val){
 setter(a=>a.includes(val)?a.filter(x=>x!==val):[...a,val]);
 }

 // SVG icons for nav 


 const NAV=[
 {id:"home",label:"Accueil"},
 {id:"mesparis",label:"Mes Paris"},
 {id:"add",label:"Pari"},
 {id:"statistiques",label:"Stats"},
 {id:"players",label:"Suivi"},
 ];

 
 
 
 const todayKey=useMemo(()=>toDateKey(nowDT()),[]);

 // Rafraîchir datetime Montréal à chaque ouverture du formulaire d'ajout 
 // (seulement pour un NOUVEAU pari : en modification on garde la date d'origine)
 useEffect(()=>{
 if(view==="add"&&!editingBet){
 setForm(f=>({...f,datetime:nowDT()}));
 }
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[view]);


 return(
 <div style={{minHeight:"100vh",background:"#0B1220",fontFamily:"Inter,system-ui,-apple-system,sans-serif",color:"#E5E7EB",paddingBottom:84}}>
 
 <style>{`
 @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Barlow:wght@400;500;600;700&display=swap');
 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
 input,textarea,select{background:transparent!important;-webkit-appearance:none;appearance:none;color-scheme:dark;}
 .bet-row-tap:active{background:rgba(255,255,255,.02)!important;transition:background .1s;}
 button:active{opacity:.8;transition:opacity .1s;}
 input:-webkit-autofill,input:-webkit-autofill:hover,input:-webkit-autofill:focus{-webkit-box-shadow:0 0 0 1000px rgba(8,14,28,.9) inset!important;-webkit-text-fill-color:#E5E7EB!important;}
 body{background:#0B1220;margin:0;font-family:'Inter',system-ui,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;}html{overflow-x:clip;overscroll-behavior-x:none;}body{max-width:100%;overflow-x:clip;}#root{overflow-x:clip;max-width:100vw;}
 .card{background:#111827;border:1px solid #1F2937;border-radius:14px;padding:14px;transition:border-color .2s ease;}
 .tag{display:inline-flex;align-items:center;padding:2px 7px;border-radius:5px;font-size:11px;font-weight:600;}
 .ifield{width:100%;background:#111827;border:1px solid #1F2937;border-radius:10px;padding:11px 14px;color:#E5E7EB;font-size:14px;font-family:'Inter',sans-serif;outline:none;transition:border-color .2s ease,box-shadow .2s ease;}
 .ifield:focus{border-color:#7C3AED;box-shadow:0 0 0 3px rgba(124,58,237,0.12);}
 .add-card{background:#111827;border:1px solid #1F2937;border-radius:14px;padding:8px 12px;margin-bottom:8px;transition:border-color .2s ease;}
 .add-label{font-size:11px;color:#9CA3AF;text-transform:none;letter-spacing:1.2px;margin-bottom:8px;display:block;font-weight:600;}
 .add-ifield{width:100%;background:rgba(255,255,255,0.04);border:1.5px solid #1F2937;border-radius:12px;padding:12px 16px;color:#E5E7EB;font-size:15px;font-family:'Inter',sans-serif;outline:none;transition:border-color .25s ease,box-shadow .25s ease;}
 .add-ifield:focus{border-color:rgba(124,58,237,0.6);box-shadow:0 0 0 3px rgba(124,58,237,0.12);}
 .ou-btn{padding:13px 0;border-radius:12px;border:1.5px solid #1F2937;background:rgba(255,255,255,0.03);color:#9CA3AF;font-size:14px;font-weight:600;cursor:pointer;font-family:'Inter',sans-serif;transition:all .25s ease;will-change:border-color,background,color,box-shadow;}
 .ou-btn:active{transform:scale(.97);}
 .ou-btn.over.on{border-color:#22C55E;background:rgba(34,197,94,0.1);color:#22C55E;box-shadow:0 0 16px rgba(34,197,94,0.15);}
 .ou-btn.under.on{border-color:#EF4444;background:rgba(239,68,68,0.1);color:#EF4444;box-shadow:0 0 16px rgba(239,68,68,0.12);}
 .navitem{display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:none;cursor:pointer;padding:8px 8px 4px;border-radius:12px;transition:color .2s ease,transform .15s ease;font-family:'Inter',sans-serif;color:#4a5a6e;min-width:56px;will-change:transform,color;}
 .navitem:active{transform:scale(.90);}
 .navitem.on{color:#c4b5fd;}
 .navitem.on svg{filter:drop-shadow(0 0 8px rgba(167,139,250,0.55));}
 .navitem .lbl{font-size:9px;font-weight:600;letter-spacing:.4px;text-transform:none;transition:color .2s ease;}
 .stat-bloc{background:#111827;border:1px solid #1F2937;border-radius:14px;overflow:hidden;}
 .stat-row{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #1F2937;transition:background .15s ease;}
 .stat-row:last-child{border-bottom:none;}
 .fchip{padding:7px 14px;border-radius:20px;border:1.5px solid #1F2937;background:#111827;color:#9CA3AF;font-size:12px;font-weight:600;cursor:pointer;font-family:'Inter',sans-serif;transition:border-color .2s ease,color .2s ease,background .2s ease;will-change:border-color,color,background;}
 .fchip:active{transform:scale(.95);}
 .fchip.on{border-color:#7C3AED;color:#A78BFA;background:rgba(124,58,237,0.1);}
 .editbtn{background:rgba(255,255,255,0.04);border:1px solid #1F2937;border-radius:8px;padding:5px 9px;color:#9CA3AF;cursor:pointer;font-family:'Inter',sans-serif;font-size:11px;font-weight:500;transition:all .2s ease;}
 .editbtn:active{transform:scale(.93);opacity:.75;}
 .bkchip{padding:9px 12px;border-radius:10px;border:2px solid #1F2937;cursor:pointer;font-family:'Inter',sans-serif;font-size:13px;font-weight:600;color:#9CA3AF;transition:all .2s ease;}
 .bkchip:active{transform:scale(.96);}
 .bkchip.on{border-color:#7C3AED;color:#A78BFA;background:rgba(124,58,237,0.08);}
 .moverlay{position:fixed;inset:0;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);z-index:400;display:flex;align-items:flex-end;justify-content:center;animation:overlayIn .2s ease;}
 @keyframes overlayIn{from{opacity:0;}to{opacity:1;}}
 .modal{background:#111827;border:1px solid #1F2937;border-top:1px solid #374151;border-radius:24px 24px 0 0;padding:24px 18px 36px;width:100%;max-width:500px;max-height:85vh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;animation:slideUp .25s cubic-bezier(.32,.72,0,1);}
 @keyframes slideUp{from{transform:translateY(100%);}to{transform:translateY(0);}}
 .betrow{border-bottom:1px solid #1F2937;transition:background .15s ease;contain:layout style;}
 .betrow:active{background:rgba(255,255,255,0.02);}
 .toggle-wrap{display:flex;align-items:center;gap:10px;padding:12px 14px;background:rgba(255,255,255,0.03);border:1.5px solid #1F2937;border-radius:12px;cursor:pointer;transition:all .2s ease;}
 .toggle-wrap.hs-on{border-color:rgba(124,58,237,0.4);background:rgba(124,58,237,0.05);}
 .toggle-track{width:36px;height:20px;border-radius:10px;background:#374151;position:relative;transition:background .25s ease;flex-shrink:0;}
 .toggle-track.on{background:linear-gradient(135deg,#7C3AED,#3B82F6);}
 .toggle-thumb{width:16px;height:16px;border-radius:50%;background:#fff;position:absolute;top:2px;left:2px;transition:left .25s cubic-bezier(.32,.72,0,1);box-shadow:0 1px 4px rgba(0,0,0,0.3);will-change:left;}
 .toggle-thumb.on{left:18px;}
 .cal-cell{border:1px solid #1F2937;border-radius:8px;padding:6px 4px;text-align:center;cursor:pointer;transition:all .2s ease;min-height:40px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;}
 .cal-cell:active{transform:scale(.94);}
 .cal-cell.today{border-color:rgba(124,58,237,.5);}
 .cal-cell.selected{background:rgba(124,58,237,.12);border-color:#7C3AED;}
 .view-enter{animation:fadeIn .12s ease-out;}
 @keyframes fadeUp{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}
 @keyframes fadeIn{from{opacity:0}to{opacity:1}}
 .month-header{font-size:13px;font-weight:700;color:#9CA3AF;text-transform:none;letter-spacing:1px;padding:14px 4px 6px;}
 .day-header{font-size:12px;color:#6B7280;font-weight:600;padding:8px 0 5px;display:flex;justify-content:space-between;align-items:center;}
 select option{background:#1F2937;color:#E5E7EB;}
 input::placeholder,textarea::placeholder{color:#6B7280;}
 *{-webkit-tap-highlight-color:transparent;}
 ::-webkit-scrollbar{width:0;background:transparent;}
 @keyframes betFlash{0%{opacity:0;transform:scale(.92);}15%{opacity:1;transform:scale(1.02);}70%{opacity:1;transform:scale(1);}100%{opacity:0;transform:scale(.96);}}
 .bet-confirm-overlay{position:fixed;inset:0;z-index:600;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:betFlash .9s ease forwards;}
 .bet-confirm-inner{display:flex;flex-direction:column;align-items:center;gap:14px;padding:36px 48px;border-radius:28px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);}
 button{-webkit-tap-highlight-color:transparent;}
 button:focus{outline:none;}
 input:focus{outline:none;}
 .br-cols,.br-strip{display:none;}
 .desk-logo{display:none;}

 `}</style>

 <style>{`.br-l2>*,.br-l2 .br-m{display:inline-flex;align-items:center;line-height:1}.br-l2 img{display:block}`}</style>
 <div className={"app-main wide"} style={{maxWidth:500,margin:"0 auto",padding:"16px 14px",WebkitOverflowScrolling:"touch"}}>


 {/* Toast */}
 {toast&&<div style={{position:"fixed",top:18,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",color:"#fff",padding:"10px 20px",borderRadius:12,fontWeight:700,fontSize:13,zIndex:500,boxShadow:"0 8px 24px rgba(124,58,237,0.4)",whiteSpace:"nowrap",fontFamily:"'Inter',sans-serif",animation:"fadeUp .2s ease"}}>{toast.msg}</div>}

 {/* CONFIRMATION VISUELLE BET */}

 {/* Syncing indicator */}
 {(saveState==="saving"||saveState==="ok"||saveState==="offline")&&<div onClick={()=>flushRef.current&&flushRef.current()} style={{position:"fixed",right:12,bottom:"calc(96px + env(safe-area-inset-bottom))",zIndex:497,display:"flex",alignItems:"center",gap:6,padding:"7px 12px",borderRadius:20,fontSize:12.5,fontWeight:800,fontFamily:"Inter,sans-serif",boxShadow:"0 6px 18px rgba(0,0,0,.45)",
  background:saveState==="ok"?"rgba(16,185,129,.95)":saveState==="offline"?"#F59E0B":"rgba(30,41,59,.95)",color:saveState==="offline"?"#111":"#fff",cursor:"pointer"}}>
  {saveState==="ok"?"✓ Enregistré":saveState==="offline"?"Hors ligne · "+pendingSync+" en attente":"Enregistrement…"}</div>}
 {integ&&!integOpen&&<div onClick={()=>setIntegOpen(true)} style={{position:"fixed",left:12,right:12,top:"calc(8px + env(safe-area-inset-top))",zIndex:499,background:"#EF4444",color:"#fff",borderRadius:12,padding:"9px 12px",fontSize:12.5,fontWeight:800,textAlign:"center",boxShadow:"0 6px 20px rgba(0,0,0,.4)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}><Ic n="warn" s={14}/> {integ.phoneOnly.length+integ.srvOnly.length} pari(s) différent(s) entre ce téléphone et Supabase — Voir</div>}
 {integOpen&&integ&&<div onClick={()=>setIntegOpen(false)} style={{position:"fixed",inset:0,zIndex:600,background:"rgba(0,0,0,.7)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
  <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:560,maxHeight:"85vh",overflowY:"auto",background:"#0b1120",borderRadius:"20px 20px 0 0",border:"1px solid #1F2937",padding:"18px 14px calc(18px + env(safe-area-inset-bottom))",fontFamily:"Inter,sans-serif"}}>
   <div style={{display:"flex",alignItems:"center",marginBottom:6}}><div style={{fontSize:17,fontWeight:900,color:"#fff"}}>Paris à vérifier</div>
    <button onClick={()=>setIntegOpen(false)} style={{marginLeft:"auto",background:"none",border:"none",color:"#9ca3af",fontSize:22,cursor:"pointer"}}>×</button></div>
   <div style={{fontSize:12.5,color:"#8b93a7",marginBottom:12}}>Rien n'a été supprimé : choisis quoi faire pour chaque pari.</div>
   <button onClick={async()=>{for(const x of integ.phoneOnly){if(await fixPhoneOnly(x))integDone("p",x.bet.id);}for(const b of integ.srvOnly){addToPhone(b);integDone("s",b.id);}showToast("Tout est réparé","#22C55E");}}
    style={{width:"100%",height:44,borderRadius:12,border:"none",background:"linear-gradient(135deg,#10B981,#059669)",color:"#fff",fontWeight:800,fontSize:14,cursor:"pointer",marginBottom:14}}>Tout réparer (garder tous les paris)</button>
   {(()=>{const Row=({b,tag,tagC,acts})=>(<div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:12,padding:"10px 12px",marginBottom:7}}>
     <div style={{display:"flex",alignItems:"center",gap:6}}><GameLogo game={b.game} size={14}/><b style={{color:"#e5e7eb",fontSize:13.5}}>{b.player}</b><span style={{fontSize:12,color:"#8b93a7",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.description}</span>
      <span style={{marginLeft:"auto",fontSize:10.5,fontWeight:800,color:tagC,whiteSpace:"nowrap"}}>{tag}</span></div>
     <div style={{fontSize:11.5,color:"#6b7280",margin:"3px 0 8px"}}>{String(b.datetime||"").replace("T"," ").slice(0,16)} · @{b.odds} · {b.stake}$ · {b.bookmaker||"—"} · {b.status==="won"?"Gagné":b.status==="lost"?"Perdu":"En cours"}</div>
     <div style={{display:"flex",gap:6}}>{acts.map(([l,f,c])=><button key={l} onClick={f} style={{flex:1,padding:"8px 4px",borderRadius:9,border:"1px solid "+c+"55",background:c+"18",color:c,fontSize:12,fontWeight:800,cursor:"pointer"}}>{l}</button>)}</div>
    </div>);
    return(<>
     {integ.phoneOnly.length>0&&<div style={{fontSize:11.5,fontWeight:800,letterSpacing:.8,color:"#9ca3af",margin:"4px 2px 8px"}}>SUR CE TÉLÉPHONE, PAS SUR SUPABASE ({integ.phoneOnly.length})</div>}
     {integ.phoneOnly.map(x=><Row key={"p"+x.bet.id} b={x.bet} tag={x.kind==="deleted"?"Supprimé ailleurs":"Absent du serveur"} tagC={x.kind==="deleted"?"#F59E0B":"#EF4444"}
       acts={[[x.kind==="deleted"?"↩ Remettre":"↑ Envoyer sur Supabase",async()=>{if(await fixPhoneOnly(x))integDone("p",x.bet.id);},"#10B981"],["Retirer du téléphone",()=>{dropFromPhone(x.bet);integDone("p",x.bet.id);},"#9ca3af"]]}/>)}
     {integ.srvOnly.length>0&&<div style={{fontSize:11.5,fontWeight:800,letterSpacing:.8,color:"#9ca3af",margin:"12px 2px 8px"}}>SUR SUPABASE, PAS SUR CE TÉLÉPHONE ({integ.srvOnly.length})</div>}
     {integ.srvOnly.map(b=><Row key={"s"+b.id} b={b} tag="Manquant ici" tagC="#60A5FA"
       acts={[["↓ Ajouter au téléphone",()=>{addToPhone(b);integDone("s",b.id);},"#10B981"],["Mettre à la corbeille",()=>{supaDeleteManyBets([b.id]).catch(()=>{});integDone("s",b.id);},"#EF4444"]]}/>)}
    </>);})()}
  </div>
 </div>}
 {pendingOld&&<div onClick={()=>flushRef.current&&flushRef.current()} style={{position:"fixed",left:12,right:12,top:"calc(8px + env(safe-area-inset-top))",zIndex:498,background:"#F59E0B",color:"#111",borderRadius:12,padding:"8px 12px",fontSize:12.5,fontWeight:800,textAlign:"center",boxShadow:"0 6px 20px rgba(0,0,0,.4)",cursor:"pointer"}}>{pendingSync} pari(s) pas encore envoyé(s) — gardés sur ce téléphone, nouvel essai automatique</div>}
 {syncing&&<><style>{"@keyframes syncPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.7)}}"}</style><div title="Synchronisation…" style={{position:"fixed",top:"calc(10px + env(safe-area-inset-top))",right:12,width:8,height:8,borderRadius:4,background:"#A78BFA",boxShadow:"0 0 8px #A78BFA",zIndex:499,pointerEvents:"none",animation:"syncPulse 1s ease-in-out infinite"}}/></>}

 {/* BANNIÈRE MODE TEST GLOBAL */}
 {isTestActive&&(
 <div style={{position:"fixed",top:0,left:0,right:0,zIndex:600,background:"linear-gradient(90deg,rgba(234,179,8,.95),rgba(202,138,4,.95))",padding:"5px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",boxShadow:"0 2px 12px rgba(234,179,8,.4)"}}>
 <div style={{display:"flex",alignItems:"center",gap:6}}>
 <span style={{fontSize:13}}><Ic n="flask" s={13}/></span>
 <span style={{fontSize:11,fontWeight:800,color:"#1a1000",letterSpacing:.3}}>MODE TEST ACTIF — simulation en cours</span>
 <span style={{fontSize:10,color:"rgba(0,0,0,.5)",marginLeft:2}}>
 {[testFilter.games.size<4&&`${testFilter.games.size} jeux`,testFilter.headshot!=="all"&&(testFilter.headshot==="yes"?"HS only":"sans HS"),testFilter.live!=="all"&&(testFilter.live==="yes"?"Live only":"sans Live"),testFilter.overUnder!=="all"&&testFilter.overUnder,testFilter.hideRoles.size>0&&`${testFilter.hideRoles.size} pos. masquées`,testFilter.hideTourneys.size>0&&`${testFilter.hideTourneys.size} tournois masqués`].filter(Boolean).join(" · ")}
 </span>
 </div>
 <button onClick={()=>{setTestFilter(DEFAULT_TEST_FILTER);setTestFilterDraft(DEFAULT_TEST_FILTER);}}
 style={{background:"rgba(0,0,0,.15)",border:"none",borderRadius:5,padding:"2px 8px",color:"#1a1000",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif",flexShrink:0}}>
 Reset
 </button>
 </div>
 )}

 {/* VUE EN CHARGEMENT */}

 {/* HOME */}
 {view==="home"&&(
 ecranAccueil({betsForDisplay,bkCap,bkOver,bkPhotos,chartPointsFiltered,deleteBet,duplicateBet,flushRef,homeN,homePeriod,homeSettled,isTestActive,openEdit,pendingSync,progression,setHomeN,setHomePeriod,setSuiviTab,setView,splitBet,syncAlert,totalProfit,updateStatus})
 )}
 {/* HOME CHART FILTER MODAL */}
 {homeChartModal&&(
 fenetreCourbe({bkPhotos,homeChartFilters,setHomeChartFilters,setHomeChartModal,setHomePeriod,visibleBKs})
 )}

 {/* MES PARIS */}
 {view==="mesparis"&&(
 <MesParisView
 bets={betsForMesParis}
 adjBets={betsForDisplay.filter(isAdjBet)}
 setBets={setBets}
 bookmakers={bookmakers}
 bkPhotos={bkPhotos}
 hiddenBKs={hiddenBKs}
 updateStatus={updateStatus}
 deleteBet={deleteBet}
 duplicateBet={duplicateBet}
 openEdit={openEdit}
 splitBet={splitBet}
 showToast={showToast}
 fGames={fGames} setFGames={setFGames}
 fBKs={fBKs} setFBKs={setFBKs}
 fStatus={fStatus} setFStatus={setFStatus}
 fOverUnder={fOverUnder} setFOverUnder={setFOverUnder}
 fMinOdds={fMinOdds} setFMinOdds={setFMinOdds}
 fMaxOdds={fMaxOdds} setFMaxOdds={setFMaxOdds}
 fMinStake={fMinStake} setFMinStake={setFMinStake}
 fMaxStake={fMaxStake} setFMaxStake={setFMaxStake}
 fMinPP={fMinPP} setFMinPP={setFMinPP}
 fMaxPP={fMaxPP} setFMaxPP={setFMaxPP}
 fTourneys={fTourneys} setFTourneys={setFTourneys}
 fPlayer={fPlayer} setFPlayer={setFPlayer}
 fMapFilter={fMapFilter} setFMapFilter={setFMapFilter}
 fDuel={fDuel} setFDuel={setFDuel}
 fLive={fLive} setFLive={setFLive}
 fHeadshot={fHeadshot} setFHeadshot={setFHeadshot}
 fRole={fRole} setFRole={setFRole}
 fLeague={fLeague} setFLeague={setFLeague}
 fDateFrom={fDateFrom} setFDateFrom={setFDateFrom}
 fDateTo={fDateTo} setFDateTo={setFDateTo}
 setView={setView}
 supaPushBets={supaPushBets}
 supaDeleteManyBets={supaDeleteManyBets}
 supaDeleteOneBet={supaDeleteOneBet}
 setDeletedBets={setDeletedBets}
 BK_LOGOS={BK_LOGOS}
 calcProfit={calcProfit}
 sortByMap={sortByMap} setSortByMap={setSortByMap}
 savedTourneys={savedTourneys}
 onMarkPush={function(){lastPushRef.current=Date.now();}}
 allPlayers={allPlayers}
 />
 )}
 {view==="ev"&&(()=>{const GL={"League of Legends":"LoL","Dota 2":"Dota2"};const ago=t=>{const m=Math.round((Date.now()-new Date(t).getTime())/60000);return m<1?"à l'instant":m<60?"il y a "+m+" min":"il y a "+Math.round(m/60)+" h";};
  return <div className="view-enter" style={{paddingBottom:100}}>
   <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
    <button onClick={()=>setView("home")} style={{width:36,height:36,borderRadius:18,border:"none",background:"rgba(255,255,255,.06)",color:"#fff",cursor:"pointer"}}>‹</button>
    <div style={{flex:1}}><div style={{fontSize:20,fontWeight:900}}>Bets EV</div></div>
    <button onClick={loadEv} style={{height:34,padding:"0 12px",borderRadius:10,border:"1px solid #1F2937",background:"transparent",color:"#A78BFA",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Actualiser</button>
   </div>
   {evErr&&<div style={{padding:12,borderRadius:12,background:"rgba(239,68,68,.1)",color:"#EF4444",fontSize:13,marginBottom:10}}>Table ev_alerts introuvable ou inaccessible : {evErr}</div>}
   {!evErr&&evAlerts.length===0&&<div style={{padding:"40px 10px",textAlign:"center",color:"#9CA3AF"}}>Aucun bet EV pour l'instant</div>}
   {evAlerts.map(a=>{const G=GL[a.game]||a.game;return(
    <div key={a.key} style={{background:"#111827",border:"1px solid #1F2937",borderRadius:16,padding:14,marginBottom:10}}>
     <div style={{display:"flex",alignItems:"center",gap:10}}>
      <GameLogo game={G} size={20}/>
      <div style={{flex:1,minWidth:0}}><div style={{fontSize:16,fontWeight:800,color:"#fff"}}>{a.player} <span style={{color:"#60A5FA",fontWeight:700}}>Under</span></div>
       <div style={{fontSize:12.5,color:"#9CA3AF",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{a.match} · {a.tournament}{a.tier?" ("+a.tier+")":""}</div></div>
      <span style={{padding:"5px 10px",borderRadius:9,background:"rgba(34,197,94,.15)",color:"#22C55E",fontWeight:900,fontSize:15}}>+{a.edge}</span>
     </div>
     <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:12}}>
      {[["PrizePicks",a.pp_line+" "+(a.stat==="headshots"?"HS":"kills"),a.pp_maps],["Betby / map",String(a.book_line),"@"+a.book_odds],["Détecté",ago(a.created_at),a.start?new Date(a.start).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):""]].map(([l,v,s2])=>
       <div key={l} style={{background:"#0B1220",borderRadius:10,padding:"8px 10px"}}><div style={{fontSize:11,color:"#6B7280",fontWeight:600}}>{l}</div><div style={{fontSize:15,fontWeight:800,color:"#E5E7EB"}}>{v}</div><div style={{fontSize:11.5,color:"#9CA3AF"}}>{s2}</div></div>)}
     </div>
     <div style={{display:"flex",gap:8,marginTop:12}}>
      <button onClick={()=>setEvAdd({a,bk:form.bookmaker||bookmakers[0]||"",stake:String(Math.round(unitValue*(Math.max(.5,Number(a.edge)||0)+(a.stat==="headshots"?.25:0))*2)/2||Math.round(unitValue)),odds:String(a.book_odds),map:"Map 1"})} style={{flex:1,height:44,borderRadius:12,border:"none",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",color:"#fff",fontWeight:800,fontSize:14.5,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Ajouter à mes paris</button>
      <button onClick={()=>evSetStatus(a,"ignored")} style={{height:44,padding:"0 14px",borderRadius:12,border:"1px solid #1F2937",background:"transparent",color:"#9CA3AF",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Ignorer</button>
     </div>
    </div>);})}
   {evAdd&&<div onClick={()=>setEvAdd(null)} style={{position:"fixed",inset:0,zIndex:520,background:"rgba(0,0,0,.75)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
    <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:520,background:"#111827",borderRadius:"20px 20px 0 0",padding:"16px 16px calc(100px + env(safe-area-inset-bottom))"}}>
     <div style={{fontSize:17,fontWeight:900,color:"#fff"}}>{evAdd.a.player} · Under {evAdd.a.book_line} {evAdd.a.stat==="headshots"?"Headshots":"Kills"}</div>
     <div style={{fontSize:12.5,color:"#9CA3AF",marginBottom:12}}>PP {evAdd.a.pp_line} ({evAdd.a.pp_maps}) · écart +{evAdd.a.edge}</div>
     <div style={{fontSize:12,fontWeight:700,color:"#9CA3AF",margin:"8px 0 6px"}}>Bookmaker</div>
     <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{bookmakers.filter(b=>!hiddenBKs.has(b)).map(b=><button key={b} onClick={()=>setEvAdd(x=>({...x,bk:b}))} style={{display:"flex",alignItems:"center",gap:6,padding:"7px 10px",borderRadius:10,border:"1px solid "+(evAdd.bk===b?"#7C3AED":"#1F2937"),background:evAdd.bk===b?"rgba(124,58,237,.18)":"transparent",color:evAdd.bk===b?"#DDD6FE":"#9CA3AF",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>{(BK_LOGOS[b]||bkPhotos[b])&&<img src={BK_LOGOS[b]||bkPhotos[b]} alt="" style={{width:16,height:16,objectFit:"contain",borderRadius:4}}/>}{b}</button>)}</div>
     <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:12}}>
      <label><div style={{fontSize:12,fontWeight:700,color:"#9CA3AF",marginBottom:4}}>Mise ($)</div><input inputMode="decimal" value={evAdd.stake} onChange={e=>setEvAdd(x=>({...x,stake:e.target.value}))} style={{width:"100%",boxSizing:"border-box",height:44,borderRadius:11,border:"1px solid #1F2937",background:"#0B1220",color:"#fff",fontSize:16,fontWeight:700,padding:"0 10px"}}/></label>
      <label><div style={{fontSize:12,fontWeight:700,color:"#9CA3AF",marginBottom:4}}>Cote</div><input inputMode="decimal" value={evAdd.odds} onChange={e=>setEvAdd(x=>({...x,odds:e.target.value}))} style={{width:"100%",boxSizing:"border-box",height:44,borderRadius:11,border:"1px solid #1F2937",background:"#0B1220",color:"#fff",fontSize:16,fontWeight:700,padding:"0 10px"}}/></label>
      <label><div style={{fontSize:12,fontWeight:700,color:"#9CA3AF",marginBottom:4}}>Map</div><select value={evAdd.map} onChange={e=>setEvAdd(x=>({...x,map:e.target.value}))} style={{width:"100%",height:44,borderRadius:11,border:"1px solid #1F2937",background:"#0B1220",color:"#fff",fontSize:15,fontWeight:700,padding:"0 8px"}}>{["Map 1","Map 2","Map 3"].map(m=><option key={m}>{m}</option>)}</select></label>
     </div>
     <AdviceChip bets={seasonBets} game={evAdd.a.game} hs={evAdd.a.stat==="headshots"} ou={evAdd.a.side==="over"?"Over":"Under"} edge={evAdd.a.edge} odds={evAdd.odds} bk={unitValue*100} perMap={evPerMap(evAdd.a)} cur={evAdd.stake} onPick={v=>setEvAdd(x=>({...x,stake:String(v)}))}/>
     <div style={{display:"flex",gap:6,marginTop:8}}>{quickUnits.map(u=><button key={u} onClick={()=>setEvAdd(x=>({...x,stake:String(Math.round(unitValue*u*100)/100)}))} style={{flex:1,height:34,borderRadius:9,border:"1px solid #1F2937",background:"transparent",color:"#9CA3AF",fontWeight:700,fontSize:12.5,cursor:"pointer"}}>{u}u</button>)}</div>
     <button disabled={!evAdd.bk||!parseFloat(evAdd.stake)||!parseFloat(String(evAdd.odds).replace(",","."))} onClick={()=>{evToBet(evAdd.a,evAdd.bk,evAdd.stake,evAdd.odds,evAdd.map);setEvAdd(null);}} style={{width:"100%",marginTop:14,height:52,borderRadius:14,border:"none",background:"linear-gradient(135deg,#22C55E,#16a34a)",color:"#05231A",fontWeight:900,fontSize:16,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Ajouter le pari</button>
    </div></div>}
  </div>;})()}

 {view==="calendrier"&&(
 <div className="view-enter">
 {/* Header */}
 <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
 <button onClick={()=>setView("home")} aria-label="Retour" style={{background:"none",border:"none",padding:"4px 6px",color:"#A78BFA",cursor:"pointer",fontSize:22,fontWeight:700,lineHeight:1}}>←</button>
 <div style={{fontSize:18,fontWeight:800,color:"#F3F4F6"}}>Calendrier des bénéfices</div>
 </div>

 {/* Nav mois */}
 <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
 <button onClick={()=>{let m=calMonth-1,y=calYear;if(m<0){m=11;y--;}setCalMonth(m);setCalYear(y);setCalSelected(null);}}
 style={{background:"#111827",border:"1px solid #1F2937",borderRadius:10,padding:"9px 14px",color:"#94A3B8",cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:16,fontWeight:700}}>‹</button>
 <div style={{minWidth:130,background:"#111827",border:"1px solid #1F2937",borderRadius:10,padding:"10px 14px",textAlign:"center",fontSize:15,fontWeight:700,color:"#E5E7EB"}}>{FR_MONTHS[calMonth]} {calYear}</div>
 <button onClick={()=>{let m=calMonth+1,y=calYear;if(m>11){m=0;y++;}setCalMonth(m);setCalYear(y);setCalSelected(null);}}
 style={{background:"#111827",border:"1px solid #1F2937",borderRadius:10,padding:"9px 14px",color:"#94A3B8",cursor:"pointer",fontFamily:"Inter,sans-serif",fontSize:16,fontWeight:700}}>›</button>
 <div style={{marginLeft:"auto",display:"flex",gap:4}}>
 {ALL_GAMES.map(g=>{const on=calGames.includes(g);return(
 <button key={g} title={g} aria-label={g} aria-pressed={on} onClick={()=>setCalGames(prev=>prev.includes(g)?prev.filter(x=>x!==g):[...prev,g])}
 style={{width:36,height:40,borderRadius:10,border:"1.5px solid "+(on?"#A78BFA":"#1F2937"),background:on?"rgba(124,58,237,.2)":"#111827",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",padding:0,opacity:calGames.length&&!on?.45:1}}>
 <GameLogo game={g} size={18}/></button>);})}
 </div>
 </div>

 {/* Calendrier grand format */}
 <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:16,padding:"12px 8px",marginBottom:14,"--calh":"max(64px, calc((100vh - 470px) / 6))"}}>
 {/* Jours de la semaine — commence Lundi */}
 <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:6}}>
 {["L","M","M","J","V","S","D"].map((d,i)=>(
 <div key={i} style={{textAlign:"center",fontSize:11,color:"#6B7280",fontWeight:700,padding:"4px 0",textTransform:"none"}}>{d}</div>
 ))}
 </div>
 {/* Cellules */}
 <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:4}}>
 {(()=>{
 // Lundi = 0, ..., Dimanche = 6 (format Bet Analytix)
 const firstDayJS = new Date(calYear,calMonth,1).getDay(); // 0=dim
 const firstDayMon = (firstDayJS===0?6:firstDayJS-1); // convertir: lun=0
 const daysInMonth = new Date(calYear,calMonth+1,0).getDate();
 // Jours du mois précédent
 const prevMonthDays = new Date(calYear,calMonth,0).getDate();
 const cells=[];
 // Cases mois précédent
 for(let i=0;i<firstDayMon;i++){
 const d=prevMonthDays-firstDayMon+1+i;
 cells.push(
 <div key={"prev"+i} style={{borderRadius:10,padding:"8px 2px",textAlign:"center",height:"var(--calh)",display:"flex",alignItems:"center",justifyContent:"center",opacity:.3}}>
 <div style={{fontSize:13,fontWeight:500,color:"#6B7280"}}>{d}</div>
 </div>
 );
 }
 // Cases du mois courant
 // Find max abs profit for intensity scaling
 const maxAbsProfit=Math.max(1,...Object.values(dailyProfit).map(function(v){return Math.abs(v);}));
 for(let d=1;d<=daysInMonth;d++){
 const dk=calYear+"-"+String(calMonth+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
 const profit=dailyProfit[dk];
 const pending=dailyPending[dk];
 const isToday=dk===todayKey;
 const isSel=calSelected===dk;
 const hasProfit=profit!==undefined&&profit!==0;
 const hasPending=pending>0;
 const isPositive=hasProfit&&profit>0;
 const isNegative=hasProfit&&profit<0;
 // Intensity 0→1 based on profit relative to max
 const intensity=hasProfit?Math.min(1,Math.abs(profit)/maxAbsProfit):0;
 // Color: green shades for profit, red shades for loss
 var bg,border,textColor;
 if(isSel){bg="rgba(124,58,237,0.3)";border="#7C3AED";textColor="#c4b5fd";}
 else if(isPositive){bg="rgba(34,197,94,0.12)";border="rgba(34,197,94,0.4)";textColor="#E5E7EB";}
 else if(isNegative){bg="rgba(239,68,68,0.12)";border="rgba(239,68,68,0.4)";textColor="#E5E7EB";}
 else if(hasPending){bg="rgba(59,130,246,0.08)";border="rgba(59,130,246,.2)";textColor="#E5E7EB";}
 else{bg="transparent";border="transparent";textColor="#E5E7EB";}
 cells.push(
 <div key={dk} onClick={()=>{if(!dailyCount[dk]&&!pending){setCalSelected(isSel?null:dk);return;}setFDateFrom(dk);setFDateTo(dk);setView("mesparis");try{window.scrollTo({top:0});}catch(e){}}}
 style={{
 borderRadius:10,padding:"6px 1px",textAlign:"center",height:"var(--calh)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4,
 cursor:"pointer",background:bg,
 border:"1px solid "+(isToday&&!isSel?"#A78BFA":border),
 transition:"all .15s ease",minWidth:0,overflow:"hidden"
 }}>
 <div style={{fontSize:12.5,fontWeight:isToday?800:500,color:isToday?"#C4B5FD":hasProfit?"#CBD5E1":textColor,lineHeight:1}}>{d}</div>
 {hasProfit&&(
 <div style={{fontSize:Math.abs(profit)>=100?12.5:14,fontWeight:700,color:isPositive?"#22C55E":"#EF4444",lineHeight:1,whiteSpace:"nowrap",letterSpacing:"-.4px"}}>
 {Math.abs(profit)>=1000?(profit/1000).toFixed(1)+"K $":Math.abs(profit)>=100?profit.toFixed(1)+CURS():profit.toFixed(0)+" "+CUR}
 </div>
 )}
 {hasPending&&!hasProfit&&<div style={{width:5,height:5,borderRadius:"50%",background:"#3B82F6",margin:"4px auto 0"}}/>}
 </div>
 );
 }
 // Compléter la grille avec cases suivant
 const totalCells=cells.length;
 const remaining=(7-totalCells%7)%7;
 for(let i=1;i<=remaining;i++){
 cells.push(
 <div key={"next"+i} style={{borderRadius:10,padding:"8px 2px",textAlign:"center",height:"var(--calh)",display:"flex",alignItems:"center",justifyContent:"center",opacity:.3}}>
 <div style={{fontSize:13,fontWeight:500,color:"#6B7280"}}>{i}</div>
 </div>
 );
 }
 return cells;
 })()}
 </div>
 </div>

 {/* Stats du mois */}
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
 <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,padding:"14px 16px"}}>
 <div style={{fontSize:11,color:"#9CA3AF",marginBottom:4}}>Bénéfice du mois</div>
 <div style={{fontSize:22,fontWeight:800,color:monthProfit>=0?"#22C55E":"#EF4444"}}>{fmtM(monthProfit)}</div>
 </div>
 <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,padding:"14px 16px"}}>
 <div style={{fontSize:11,color:"#9CA3AF",marginBottom:4}}>Progression du mois</div>
 <div style={{fontSize:22,fontWeight:800,color:monthProfit>=0?"#22C55E":"#EF4444"}}>
 {(monthProfit>=0?"+":"")+(bankroll>0?monthProfit/bankroll*100:0).toFixed(1)}%
 </div>
 </div>
 </div>
 {/* Détail jour sélectionné */}
 {calSelected&&(()=>{
 const selectedDayBets=(calGames.length>0?calFilteredBets.filter(b=>toDateKey(b.datetime)===calSelected):byDay[calSelected])||[];
 const dp=dailyProfit[calSelected];
 return(
 <div style={{background:"#111827",border:"1px solid #1F2937",borderRadius:14,padding:"12px 14px",marginBottom:14}}>
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
 <div style={{fontSize:13,fontWeight:700,color:"#E5E7EB"}}>{calSelected.split("-").reverse().join("/")} — {selectedDayBets.length} paris</div>
 {dp!==undefined&&<span style={{fontWeight:800,fontSize:14,color:dp>=0?"#22C55E":"#EF4444"}}>{dp>=0?"+":""}{dp.toFixed(2)}{CURS()}</span>}
 </div>
 <div style={{background:"#0B1220",borderRadius:10,overflow:"hidden",border:"1px solid #1F2937"}}>
 {selectedDayBets.map(b=>(
 <div key={b.id} style={{padding:"10px 12px",borderBottom:"1px solid #1F2937",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
 <div style={{display:"flex",alignItems:"center",gap:8}}>
 <GameLogo game={b.game} size={16}/>
 <div>
 <div style={{fontWeight:600,fontSize:13,color:"#E5E7EB"}}>{b.player}</div>
 <div style={{fontSize:10,color:"#9CA3AF"}}>{b.description}</div>
 </div>
 </div>
 <div style={{textAlign:"right"}}>
 <div style={{fontWeight:700,fontSize:13,color:b.status==="won"?"#22C55E":b.status==="lost"?"#EF4444":"#3B82F6"}}>
 {b.status==="pending"?"@"+b.odds:(b.profit>=0?"+":"")+(b.profit||0).toFixed(2)+CURS()}
 </div>
 <div style={{fontSize:10,color:STATUS_CFG[b.status]?STATUS_CFG[b.status].color:"#9CA3AF"}}>{STATUS_CFG[b.status]?STATUS_CFG[b.status].label:b.status}</div>
 </div>
 </div>
 ))}
 {selectedDayBets.length===0&&<div style={{padding:"14px",fontSize:12,color:"#6B7280",textAlign:"center"}}>Aucun pari ce jour</div>}
 </div>
 </div>
 );
 })()}

 </div>
 )}

 {/* VUE DÉPÔTS PAR BOOKMAKER */}

 {/* FILTRES */}
 {view==="filtres"&&(
 ecranFiltres({FILTRES_PER_PAGE,allPlayers,bets,bkPhotos,deleteBet,duplicateBet,fBKs,fDateFrom,fDateTo,fDuel,fGames,fHeadshot,fLeague,fLive,fMapFilter,fMaxOdds,fMaxPP,fMaxStake,fMinOdds,fMinPP,fMinStake,fOverUnder,fPlayer,fRole,fStatus,fTourneys,filteredBets,filtresPage,openEdit,setFBKs,setFDateFrom,setFDateTo,setFDuel,setFGames,setFHeadshot,setFLeague,setFLive,setFMapFilter,setFMaxOdds,setFMaxPP,setFMaxStake,setFMinOdds,setFMinPP,setFMinStake,setFOverUnder,setFPlayer,setFRole,setFStatus,setFTourneys,setFiltresPage,setView,splitBet,toggleArr,updateStatus,visibleBKs})
 )}


 {/* ADD BET */}
 {ppHist&&<PPHistModal player={ppHist} hs={!!form.isHeadshot} allPlayers={allPlayers} teamLogos={teamLogos} onClose={()=>setPpHist(null)}/>}
 {view==="add"&&(
 ecranAjouter({AC,activeTourneys,addBet,addBorder,addDuel,addSession,allBetsByPlayer,allPlayers,betFreq,betsForDisplay,bkAcc,bkBal,bkCap,bkPhotos,bkTier,duelForm,duelMode,editingBet,findPlayer,form,lockedStatus,playerACRef,ppOpp,ppPrev,quickUnits,sessionMaps,sessionMode,setAddEditOpen,setDuelForm,setDuelMode,setEditingBet,setForm,setLockedStatus,setModalBK,setPpHist,setSessionMaps,setSessionMode,setStickyBK,setView,stickyBK,teamLogos,unitValue,visibleBKs})
 )}


 {/* STATS */}
 {view==="statistiques"&&(
 ecranStats({DEFAULT_TEST_FILTER,allPlayers,backingUp,bankroll,bets,betsForDisplay,bkDrillGame,bkDrillOpen,bkDrillStats,bkPhotos,bkStatsSorted,bkrolls,candleTF,cloudBks,downloadBackup,exportCSV,exportJSON,importJSON,mediaStore,openDrill,perGameStats,playersExpanded,playersWorst,ppBetsDrill,ppMapFilterApplied,ppOUApplied,ppSecOpen,ppSort,ppStatsDrill,ppStatsTab,restoreCloud,setActiveTourneys,setBets,setBkDrillGame,setBkDrillOpen,setCandleTF,setExplore,setMediaStore,setPlayersExpanded,setPlayersWorst,setPpBetsDrill,setPpMapFilter,setPpMapFilterApplied,setPpOU,setPpOUApplied,setPpSecOpen,setPpSort,setPpSortByCount,setPpStatsDrill,setPpStatsTab,setSavedTourneys,setSimF,setStatFilt,setStatsChartMode,setStatsGameOpen,setStatsMonth,setStatsSim,setStatsTab,setTestFilter,setTestFilterDraft,setTestingOpen,settledFiltered,sfOf,showToast,simF,simMode,statFilt,statsBets,statsChartMode,statsDrill,statsGameOpen,statsMonth,statsMonths,statsSettled,statsTab,teamLogos,testFilter,testFilterDraft,testingOpen})
 )}


 {/* STATS DRILL-DOWN */}
 {lineBets&&(()=>{
  const list=statsBets.filter(b=>lineBets.ids.has(String(b.id))).sort((a,b)=>String(b.datetime||"").localeCompare(String(a.datetime||"")));
  const ag=psAgg(list);
  const saveOne=nb=>setBets(prev=>prev.map(x=>x.id===nb.id?nb:x));
  return(
   <div onClick={()=>setLineBets(null)} style={{position:"fixed",inset:0,zIndex:455,background:"rgba(0,0,0,.75)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",overflowY:"auto"}}>
    <div onClick={e=>e.stopPropagation()} style={{maxWidth:760,margin:"0 auto",minHeight:"100%",background:"#0B1220",padding:"14px 12px 40px"}}>
     <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
      <button onClick={()=>setLineBets(null)} aria-label="Fermer" style={{width:36,height:36,borderRadius:18,border:"none",background:"rgba(255,255,255,.06)",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" s={16} w={2.6}/></button>
      <div style={{flex:1,minWidth:0}}>
       <div style={{fontSize:18,fontWeight:900,color:"#fff"}}>{lineBets.title}</div>
       <div style={{fontSize:12.5,color:"#8b93a7"}}>{ag.wr.toFixed(0)}% · <span style={{color:ag.profit>=0?"#22C55E":"#EF4444",fontWeight:800}}>{fmtM(ag.profit)}</span> · ROI {ag.roi.toFixed(1)}%</div>
      </div>
     </div>
     
     {list.map(b=><BetRow key={b.id} bet={b} onStatus={updateStatus} onDelete={deleteBet} onDuplicate={duplicateBet} onEdit={x=>{setLineBets(null);openEdit(x);}} onSplit={splitBet} bkPhotos={bkPhotos} onSave={saveOne} allTourneys={[...new Set(statsBets.map(x=>x.tournament).filter(Boolean))].sort()} savedTourneys={savedTourneys}/>)}
     {list.length===0&&<div style={{padding:20,textAlign:"center",color:"#6b7280"}}>Plus aucun pari sur cette ligne.</div>}
    </div>
   </div>);
 })()}
 {statsDrill&&view==="statistiques"&&detailStats({allPlayers,drillPeriod,openDrill,ppKillMetric,setDrillPeriod,setLineBets,setPpKillMetric,setStatsDrill,statsDrill,statsSettled})}

 {/* JOUEURS */}

 {view==="players"&&(
 ecranSuivi({activeTourneys,addMenu,allPlayers,autoBks,backingUp,backupAge,backupOpen,bankroll,bets,betsForDisplay,bkBal,bkCap,bkFlows,bkList,bkPhotos,bkrolls,bookmakers,botSt,curBk,customClubs,deletedBets,downloadBackup,editP,editPForm,editPPhotoUrl,editPSaving,editTeam,entityEd,evAlerts,evErr,evFilter,evFocus,evGames,evHide,evIsNew,evLaunch,evLogo,evOddsFrom,evOpenAdd,evOpenM,evPick,evQuick,evRun,evRunning,evSel,evSetStatus,evSort,evTab,evTeams,evToBet,evTog,evVis,findPlayer,form,goBoard,hiddenBKs,importJSON,isMuted,loadTrash,mediaStore,pendingSync,players,quickUnits,restoreAuto,restoreBet,rosterGame,rosterHierarchy,rosterLeague,rosterOpen,rosterTeam,savedTourneys,season,setActiveTourneys,setAddMenu,setBackupOpen,setBets,setBkCap,setBkFlows,setBkList,setBkPhotos,setBkrolls,setCustomClubs,setEditP,setEditPForm,setEditPPhotoUrl,setEditPSaving,setEditTeam,setEntityEd,setEvFilter,setEvGames,setEvOpenM,setEvPick,setEvQuick,setEvSel,setEvSort,setEvTab,setLineBets,setMediaStore,setModalPlayer,setModalTourney,setPform,setPlayers,setQuickUnits,setRosterGame,setRosterLeague,setRosterOpen,setRosterTeam,setSavedTourneys,setSeason,setShowCorbeille,setSuiviOpen,setSuiviTab,setSupaModal,setTaxDeposits,setTeamLogoSaving,setTeamLogoUrl,setTeamLogos,setTourneyCal,settledFiltered,showCorbeille,showToast,srvTrash,suiviOpen,suiviTab,supaOk,syncing,taxDeposits,teamLogoSaving,teamLogoUrl,teamLogos,toggleHideBK,totalProfit,tourneyCal,unitValue})
 )}

 {modalTourney&&fenetreTournoi({activeTourneys,modalTourney,savedTourneys,setActiveTourneys,setModalTourney,setSavedTourneys,showToast})}

 {playerEditor&&(()=>{
 const pe=typeof playerEditor==="object"?playerEditor:{name:playerEditor};
 const found=findPlayer(pe.name,pe.game);const fp=found||{name:pe.name,game:pe.game,team:pe.team||"",role:pe.role||"",league:pe.league||""};
 const tl=teamLogos[(fp.team||"")+"__"+(fp.game||"")]||fp.team_logo_url||"";
 return <PlayerEditSheet p={fp} name={fp.name||pe.name} game={fp.game} isNew={!found} teamLogo={tl} photo={getAvatarSrc(fp)||""} teamLogos={teamLogos} allPlayers={allPlayers} showToast={showToast}
  onClose={()=>setPlayerEditor(null)}
  onDelete={async pl=>{try{await supaDeletePlayer(pl.id);setPlayers(prev=>{const n={...prev};delete n[(pl.name||"").toLowerCase().trim()];return n;});showToast(capName(pl.name)+" supprimé","#EF4444");}catch(e){showToast("Erreur : "+e.message,"#EF4444");}setPlayerEditor(null);}}
  onSaved={(np,logo)=>{applyPlayerSaved(String(pe.name||"").toLowerCase().trim(),np,logo);if(pe.req)try{window.dispatchEvent(new CustomEvent("emeieks-player-created",{detail:{req:pe.req,name:(np&&np.name)||pe.name}}));}catch(e){}setPlayerEditor(null);}}/>;
 })()}
 {addEditOpen&&form.autoInfo&&(()=>{
 const ai=form.autoInfo;
 const tl=teamLogos[(ai.team||"")+"__"+(ai.game||"")]||ai.team_logo_url||"";
 return <PlayerEditSheet p={ai} name={ai.name||form.player} game={ai.game} teamLogo={tl} photo={getAvatarSrc(ai)||""} teamLogos={teamLogos} allPlayers={allPlayers} showToast={showToast}
  onClose={()=>setAddEditOpen(false)}
  onSaved={(np,logo)=>{
   applyPlayerSaved((form.player||"").toLowerCase().trim(),np,logo);
   setAddEditOpen(false);
   setForm(f=>({...f,player:np.name||f.player,autoInfo:{...f.autoInfo,...np,team_logo_url:logo||np.team_logo_url||f.autoInfo.team_logo_url}}));
  }}/>;
 })()}
 {tourSheet&&<TourSheet name={tourSheet.name} game={tourSheet.game} bets={betsForDisplay} allPlayers={allPlayers} teamLogos={teamLogos} onClose={()=>setTourSheet(null)}/>}
 {explore&&<Explorer bets={betsForDisplay} allPlayers={allPlayers} teamLogos={teamLogos} bkPhotos={bkPhotos} initial={explore.initial||[]} title={explore.title} onClose={()=>setExplore(null)}/>}
{showWeek&&<WeeklyRecap bets={betsForDisplay} onClose={()=>setShowWeek(false)}/>}
 {clubSheet&&<ClubSheet team={clubSheet.team} game={clubSheet.game} bets={betsForDisplay} allPlayers={allPlayers} teamLogos={teamLogos} onClose={()=>setClubSheet(null)}/>}
 {playerSheet&&(()=>{
 const fp=findPlayer(playerSheet);
 return <PlayerSheet name={playerSheet} player={fp} bets={betsForDisplay} teamLogos={teamLogos} allPlayers={allPlayers} activeTourneys={activeTourneys} showToast={showToast}
  onClose={()=>setPlayerSheet(null)}
  onSaved={(np,logo)=>{
   applyPlayerSaved((playerSheet||"").toLowerCase().trim(),np,logo);
   if(np.name)setPlayerSheet(np.name);
  }}/>;
 })()}
 {/* BOTTOM NAV */}
 {(()=>{
 return(
 <div className="bottom-nav" style={{position:"fixed",bottom:0,left:0,right:0,transform:"translate3d(0,0,0)",WebkitTransform:"translate3d(0,0,0)",willChange:"transform",background:"rgba(9,14,28,.95)",borderTop:"1px solid rgba(255,255,255,.06)",zIndex:50,backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",boxShadow:"0 -4px 24px rgba(0,0,0,.4)",padding:"8px 4px calc(14px + env(safe-area-inset-bottom))"}}>
 <div className="bottom-nav-in" style={{maxWidth:500,margin:"0 auto",display:"flex",justifyContent:"space-around",alignItems:"center"}}>
 {(()=>{
 const navItems=NAV.filter(n=>n.id!=="add");
 const mid=Math.floor(navItems.length/2);
 const items=[];
 navItems.forEach((n,idx)=>{
 if(idx===mid){
 items.push(<button key="add-fab" className="nav-fab" onClick={()=>{setView("add");setTimeout(()=>playerACRef.current&&playerACRef.current.focus(),80);}}
 style={{width:56,height:56,borderRadius:"50%",background:"linear-gradient(135deg,#7C3AED,#3B82F6)",border:"none",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",boxShadow:"0 4px 16px rgba(124,58,237,0.45)",flexShrink:0,transform:view==="add"?"scale(0.93)":"scale(1)",transition:"transform .15s ease",marginBottom:4}}>
 <span style={{fontSize:30,color:"#fff",lineHeight:1,marginTop:-1}}>+</span>
 </button>);
 }
 const active=view===n.id;
 items.push(<button key={n.id} className={"navitem "+(active?"on":"")} onClick={()=>setView(n.id)} style={{position:"relative"}}>
 {n.id==="home"&&<NavIconHome active={active}/>}
 {n.id==="mesparis"&&<NavIconParis active={active} count={pendingCount}/>}
 {n.id==="statistiques"&&<NavIconAnalyse active={active}/>}
 {n.id==="players"&&<NavIconSuivi active={active}/>}
 <span className="lbl">{n.label}</span>
 </button>);
 });
 return items;
 })()}
 </div>
 </div>
 );
 })()}

 {/* CALENDRIER MODAL */}
 {showCal&&(
 fenetreCalendrier({byDay,calFilteredBets,calGames,calMonth,calSelected,calYear,dailyPending,dailyProfit,monthProfit,setCalGames,setCalMonth,setCalSelected,setCalYear,setShowCal,todayKey})
 )}

 {/* BULK MODAL */}






 {/* MODAL ADD BOOKMAKER */}
 {modalBK&&(
 <div className="moverlay" onClick={()=>{setModalBK(false);setNewBK("");setNewBKPhoto("");}}>
 <div className="modal" onClick={e=>e.stopPropagation()}>
 <div style={{fontSize:15,fontWeight:700,marginBottom:14}}>Nouveau bookmaker</div>
 {bkInBk&&bookmakers.some(b=>!bkList.includes(b))&&<div style={{marginBottom:12}}>
  <div style={{fontSize:11,color:"#9CA3AF",marginBottom:7}}>Remettre un bookmaker déjà utilisé (un toucher)</div>
  <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{bookmakers.filter(b=>!bkList.includes(b)).map(b=>{const lg=BK_LOGOS[b]||bkPhotos[b];return <button key={b} onClick={()=>{setBkList(l=>[...l,b]);showToast(b+" ajouté");}} style={{display:"flex",alignItems:"center",gap:6,height:34,padding:"0 10px",borderRadius:9,border:"1px solid #1F2937",background:"#0b1120",color:"#e5e7eb",fontSize:12.5,fontWeight:700,cursor:"pointer"}}>{lg&&<img src={lg} alt="" style={{width:18,height:18,borderRadius:4,objectFit:"contain"}}/>}{b}</button>;})}</div>
 </div>}
 <input className="ifield" placeholder="Nom du bookmaker..." value={newBK} onChange={e=>setNewBK(e.target.value)} style={{marginBottom:10}}/>
  <div style={{marginBottom:12}}>
  <div style={{fontSize:11,color:"#9CA3AF",marginBottom:7}}>Logo — URL (optionnel)</div>
  <div style={{display:"flex",alignItems:"center",gap:8}}>
   {newBKPhoto&&<img src={newBKPhoto} alt="preview" style={{width:36,height:36,borderRadius:8,objectFit:"cover",border:"1px solid #1F2937"}} onError={e=>e.target.style.display="none"}/>}
   <input className="ifield" placeholder="https://... (URL du logo)" value={newBKPhoto} onChange={e=>setNewBKPhoto(e.target.value)} style={{flex:1,marginBottom:0}}/>
  </div>
 </div>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
 <button onClick={()=>{setModalBK(false);setNewBK("");setNewBKPhoto("");}} style={{padding:"12px",background:"#1F2937",border:"none",borderRadius:10,color:"#94A3B8",fontWeight:600,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Annuler</button>
 <button onClick={saveBookmaker} disabled={!newBK.trim()} style={{padding:"12px",background:newBK.trim()?"linear-gradient(135deg,#22C55E,#0EA5E9)":"#1F2937",border:"none",borderRadius:10,color:newBK.trim()?"#0B1220":"#9CA3AF",fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}}>Ajouter</button>
 </div>
 </div>
 </div>
 )}

 {/* MODAL ADD PLAYER */}
 {modalPlayer&&(
 <PlayerEditSheet p={{name:pform.name||"",game:pform.game||"CS2",team:pform.team||"",league:pform.league||"",role:pform.role||""}}
  name={pform.name||""} game={pform.game||"CS2"} teamLogo={pform.team?(teamLogos[pform.team+"__"+(pform.game||"")]||""):""} photo="" isNew
  teamLogos={teamLogos} allPlayers={allPlayers} showToast={showToast}
  onClose={()=>setModalPlayer(false)}
  onSaved={(np,logo)=>{
   applyPlayerSaved("",np,logo);
   setModalPlayer(false);
   setPform({name:"",game:"LoL",league:"",role:"",team:""});
   if(view==="add")setForm(f=>({...f,player:np.name,autoInfo:{...np,name:np.name}}));
  }}/>
 )}

 {/* MODAL EDIT PLAYER */}
 {editingPlayer&&(
 fenetreJoueur({editingPlayer,setEditingPlayer,setPlayers,showToast})
 )}

 {/* MODAL SPLIT BET */}
 {splitModal&&(
 fenetreDiviser({bkPhotos,keepScroll,legEdit,setBets,setLegEdit,setSplitForm,setSplitLock,setSplitModal,showToast,splitForm,splitLock,splitModal,visibleBKs})
 )}

 {/* MODAL SUPABASE / CLOUD */}
 {supaModal&&(
 fenetreSynchro({advOpen,allPlayers,backingUp,betJson,betSnap,bets,betsRef,confirmDelete,diag,downloadBackup,flushRef,integrityChecking,integrityRef,integrityReport,liveState,pendingSync,pullFromSupa,runDiag,setAdvOpen,setBets,setConfirmDelete,setIntegOpen,setIntegrityChecking,setIntegrityReport,setPlayers,setSupaError,setSupaModal,setSupaOk,setSyncing,showToast,supaOk,syncErr,syncing})
 )}

 </div>
 </div>
 );















}

// ErrorBoundary — prevents full black screen on JS crash 
export class ErrorBoundary extends React.Component{
 constructor(props){super(props);this.state={hasError:false,error:null};}
 static getDerivedStateFromError(e){return{hasError:true,error:e};}
 componentDidCatch(e,info){console.error("BettingTracker crash:",e,info);}
 render(){
 if(this.state.hasError){
 return React.createElement("div",{style:{padding:24,color:"#EF4444",fontFamily:"Inter,sans-serif",background:"#0a0f1e",minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}},
 React.createElement("div",{style:{fontSize:24}},""),
 React.createElement("div",{style:{fontSize:16,fontWeight:700}},"Oups, un écran a planté"),
 React.createElement("div",{style:{fontSize:12,color:"#6B7280",maxWidth:300,textAlign:"center"}},(this.state.error&&this.state.error.message)||"Erreur inconnue"),
 React.createElement("button",{onClick:()=>{try{window.location.reload();}catch(e){this.setState({hasError:false,error:null});}},style:{padding:"10px 20px",background:"#7C3AED",border:"none",borderRadius:10,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"Inter,sans-serif"}},"Réessayer")
 );
 }
 return this.props.children;
 }
}

// ── Réglages du navigateur sauvegardés dans Supabase (settings « ui_sync », une seule petite ligne JSON) ──
// au démarrage : si Supabase a une version plus récente → on la remet dans le navigateur et on recharge une fois ; ensuite : envoi toutes les 15 s si quelque chose a changé
export const UI_SYNC_KEYS=["v7_bkrolls","v7_bk_flows","v7_bk_cap","v7_hidden_bks","v7_split_lock",   // bankroll (important)
 "v7_season","stat_filt","ev_sort","v7_sim_msort","v7_duels_open","emeieks_hide_over","emeieks_roster_open","emeieks_pp_open","emeieks_logo_mode","v7_recent_players","ev_seen"];   // dark_logos_v2 : cache recalculé sur chaque appareil, trop lourd à synchroniser
// Remise à zéro faite dans Supabase (réglage bets_reset_at) : on efface UNE fois toute la mémoire locale de cet appareil
// (paris, file d'envoi, copies hors ligne) puis on recharge — sinon l'appareil réafficherait l'ancienne saison
if(typeof window!=="undefined"&&!window.__resetChk){window.__resetChk=1;
 cloudDb("settings?select=value&key=eq.bets_reset_at").then(r=>{let v=r&&r[0]&&r[0].value;v=Number(v)||0;if(!v)return;
  let seen=0;try{seen=Number(localStorage.getItem("bets_reset_seen"))||0;}catch(e){}
  if(v<=seen)return;
  try{Object.keys(localStorage).forEach(k=>{if(k!=="bets_reset_seen")localStorage.removeItem(k);});localStorage.setItem("bets_reset_seen",String(v));}catch(e){}
  try{sessionStorage.clear();}catch(e){}
  const done=()=>location.reload();
  try{const q=indexedDB.deleteDatabase("emeieks");q.onsuccess=done;q.onerror=done;q.onblocked=()=>setTimeout(done,800);}catch(e){done();}
 }).catch(()=>{});}
if(typeof window!=="undefined"&&!window.__uiSync){window.__uiSync=1;
 const snap=()=>{const o={};UI_SYNC_KEYS.forEach(k=>{try{let v=localStorage.getItem(k);if(v==null)return;if(k==="ev_seen"&&v.length>8000)v=v.slice(-8000).replace(/^[^,]*,/,"[");if(v.length>40000)return;o[k]=v;}catch(e){}});return o;};
 let last=JSON.stringify(snap());
 setTimeout(async()=>{try{const r=await cloudDb("settings?key=eq.ui_sync&select=value");let v=r&&r[0]&&r[0].value;if(typeof v==="string")try{v=JSON.parse(v);}catch(e){}
   const lt=+(localStorage.getItem("ui_sync_at")||0);
   if(v&&v.data&&(v.at||0)>lt){let ch=false;Object.entries(v.data).forEach(([k,x])=>{if(UI_SYNC_KEYS.includes(k)&&localStorage.getItem(k)!==x){localStorage.setItem(k,x);ch=true;}});localStorage.setItem("ui_sync_at",String(v.at));last=JSON.stringify(snap());
    if(ch&&!sessionStorage.getItem("ui_sync_reloaded")){sessionStorage.setItem("ui_sync_reloaded","1");location.reload();return;}}}catch(e){}
  setInterval(()=>{const cur=JSON.stringify(snap());if(cur===last||document.hidden)return;last=cur;const at=Date.now();try{localStorage.setItem("ui_sync_at",String(at));}catch(e){}
   cloudDb("settings?on_conflict=key",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{key:"ui_sync",value:{at,data:JSON.parse(cur)}}]}).catch(()=>{});},60000);},2000);}
export default function App(){return <ErrorBoundary><AppMain/></ErrorBoundary>;}
