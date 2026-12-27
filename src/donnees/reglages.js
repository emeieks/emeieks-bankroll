// Constantes : jeux, ligues, couleurs, mois, taux d'impôt
import { _B64_CBLOL, _B64_CHAMPIONS, _B64_EWC, _B64_LCP, _B64_PGL, _B64_THEINTERNATIONAL } from "./images.js";

export const DEFAULT_BK=["Stake","Roobet","Rainbet","BCGame","Duelbits","Duel","Yeet","Thunderpick","Winna","Thrill","Spartans","Gambana","Betpanda","Toshi","Shock","Qzino","Wager","LuckyFun","Betbolt"];

export const ALL_GAMES=["LoL","Dota2","CS2","Valorant"];
export const LEAGUES_BY_GAME={
 LoL:["LCK","LPL","LEC","LCS","LCP","CBLOL"],
 Valorant:["VCT Americas","VCT EMEA","VCT Pacific","VCT China"],
};

// LoL Role Logos 
export let LOL_ROLE_TOP=null;
export let LOL_ROLE_MID=null;
export let LOL_ROLE_BOT=null;
export let LOL_ROLE_SUP=null;
export let LOL_ROLE_JUN=null;
export const FR_MONTHS=["Janvier","Fevrier","Mars","Avril","Mai","Juin","Juillet","Aout","Septembre","Octobre","Novembre","Decembre"];
export const FR_DAYS=["Dim","Lun","Mar","Mer","Jeu","Ven","Sam"];
export const MAP_TAGS=["Map 1","Map 2","Map 3","Map 4","Map 5"];
export const QUICK_STAKES=[25,50,62,75,87,100];
export const GAME_CFG={
 LoL:{accent:"#C89B3C",bg:"rgba(200,155,60,0.08)",border:"rgba(200,155,60,0.25)",logo:"https://mtgryzsovqiolinobbjw.supabase.co/storage/v1/object/public/players/game-logos/lol.png"},
 Dota2:{accent:"#C23C2A",bg:"rgba(194,60,42,0.08)",border:"rgba(194,60,42,0.25)",logo:"https://mtgryzsovqiolinobbjw.supabase.co/storage/v1/object/public/players/game-logos/dota2.png"},
 CS2:{accent:"#F0A500",bg:"rgba(240,165,0,0.08)",border:"rgba(240,165,0,0.25)",logo:"https://mtgryzsovqiolinobbjw.supabase.co/storage/v1/object/public/players/game-logos/cs2.webp"},
 Valorant:{accent:"#FF4655",bg:"rgba(255,70,85,0.08)",border:"rgba(255,70,85,0.25)",logo:"https://mtgryzsovqiolinobbjw.supabase.co/storage/v1/object/public/players/game-logos/valorant.jpg"},
};
export const STATUS_CFG={
 pending:{label:"En attente",color:"#3B82F6",bg:"rgba(96,165,250,0.1)"},
 won:{label:"Gagné",color:"#22C55E",bg:"rgba(34,197,94,0.1)"},
 lost:{label:"Perdu",color:"#EF4444",bg:"rgba(239,68,68,0.1)"},
};




// PlayerSearchPanel 


// EditBetModal component 


// BetRow component 
export const EMPTY_OBJ={};export const EMPTY_ARR=[];export const EMPTY_SET=new Set();
export const LEAGUE_LOGOS={
 "Americas":null,
 "EMEA":null,
 "Pacific":null,
 "LCS":null,
 "LEC":null,
 "LCK":null,
 "EWC":_B64_EWC,
 "Esports World Cup":_B64_EWC,
 "PGL":_B64_PGL,
 "ESL":null,
 "BLAST":null,
 "Riyadh Masters":null,
 "DreamLeague":null,
 "TheInternational":_B64_THEINTERNATIONAL,
 "IEM":null,
 "The International":_B64_THEINTERNATIONAL,
 "XSE Pro League":null,
 "Stake Ranked":null,
 "MSI":null,
 "Valorant Champions":_B64_CHAMPIONS,
 "Worlds":null,
 "LPL":null,
 "LCP":_B64_LCP,
 "CBLOL":_B64_CBLOL,
};

// Impôt estimé au Québec — travailleur autonome (paris sportifs), barèmes officiels progressifs
// Fédéral (taux le plus bas 14 %) avec abattement du Québec 16,5 %, Québec 2025, RRQ + RQAP autonome,
// puis +2,5 points de marge de sécurité. Profit converti en $ CA à 1,42.
export const USD_CAD=1.42, TAX_MARGIN=0.025;









export const ROLES_BY_GAME={
  CS2:["Rifler","AWPer","Entry","Lurker","Support","IGL","Coach"],
  LoL:["Top","Jungle","Mid","ADC","Support","Coach"],
  Valorant:["Duelist","Sentinel","Controller","Initiator","IGL","Coach"],
  Dota2:["Carry","Midlaner","Offlaner","Soft Support","Hard Support","Coach"],
 };

// ── Sélection rapide d'un effectif LoL : 5 cases (Top, Jungle, Mid, Bot, Support) + recherche intelligente ──
export const PICK5_ROLES=[["Top","Top","TOP"],["Jungle","Jungle","JGL"],["Mid","Mid","MID"],["ADC","Bot","ADC"],["Support","Support","SUP"]];

// ── Résultats des matchs (saisie à la main) + Statistiques / backtesting ──
// Le cut PP et la ligne Betby sont figés dans player_results au moment de la saisie → les stats ne lisent que 3 petites tables.
export const CS_MAPS=["Dust2","Mirage","Inferno","Nuke","Ancient","Anubis","Train","Overpass","Vertigo","Cache"];
export const VAL_MAPS=["Abyss","Ascent","Bind","Breeze","Corrode","Fracture","Haven","Icebox","Lotus","Pearl","Split","Sunset"];
// Champions LoL au 3 novembre 2026 (173, dernier : Locke, juin 2026)
export const LOL_CHAMPS=["Aatrox", "Ahri", "Akali", "Akshan", "Alistar", "Ambessa", "Amumu", "Anivia", "Annie", "Aphelios", "Ashe", "Aurelion Sol", "Aurora", "Azir", "Bard", "Bel'Veth", "Blitzcrank", "Brand", "Braum", "Briar", "Caitlyn", "Camille", "Cassiopeia", "Cho'Gath", "Corki", "Darius", "Diana", "Dr. Mundo", "Draven", "Ekko", "Elise", "Evelynn", "Ezreal", "Fiddlesticks", "Fiora", "Fizz", "Galio", "Gangplank", "Garen", "Gnar", "Gragas", "Graves", "Gwen", "Hecarim", "Heimerdinger", "Hwei", "Illaoi", "Irelia", "Ivern", "Janna", "Jarvan IV", "Jax", "Jayce", "Jhin", "Jinx", "K'Sante", "Kai'Sa", "Kalista", "Karma", "Karthus", "Kassadin", "Katarina", "Kayle", "Kayn", "Kennen", "Kha'Zix", "Kindred", "Kled", "Kog'Maw", "LeBlanc", "Lee Sin", "Leona", "Lillia", "Lissandra", "Locke", "Lucian", "Lulu", "Lux", "Malphite", "Malzahar", "Maokai", "Master Yi", "Mel", "Milio", "Miss Fortune", "Mordekaiser", "Morgana", "Naafiri", "Nami", "Nasus", "Nautilus", "Neeko", "Nidalee", "Nilah", "Nocturne", "Nunu & Willump", "Olaf", "Orianna", "Ornn", "Pantheon", "Poppy", "Pyke", "Qiyana", "Quinn", "Rakan", "Rammus", "Rek'Sai", "Rell", "Renata Glasc", "Renekton", "Rengar", "Riven", "Rumble", "Ryze", "Samira", "Sejuani", "Senna", "Seraphine", "Sett", "Shaco", "Shen", "Shyvana", "Singed", "Sion", "Sivir", "Skarner", "Smolder", "Sona", "Soraka", "Swain", "Sylas", "Syndra", "Tahm Kench", "Taliyah", "Talon", "Taric", "Teemo", "Thresh", "Tristana", "Trundle", "Tryndamere", "Twisted Fate", "Twitch", "Udyr", "Urgot", "Varus", "Vayne", "Veigar", "Vel'Koz", "Vex", "Vi", "Viego", "Viktor", "Vladimir", "Volibear", "Warwick", "Wukong", "Xayah", "Xerath", "Xin Zhao", "Yasuo", "Yone", "Yorick", "Yunara", "Yuumi", "Zaahen", "Zac", "Zed", "Zeri", "Ziggs", "Zilean", "Zoe", "Zyra"];
// Agents Valorant et leur rôle
// 30 agents (nov. 2026) : classes officielles Riot / vlr.gg
export const VAL_AGENTS={Duelist:["Jett","Raze","Reyna","Phoenix","Yoru","Neon","Iso","Waylay","Hush"],Initiator:["Sova","Skye","Breach","KAY/O","Fade","Gekko","Tejo"],Controller:["Omen","Brimstone","Viper","Astra","Harbor","Clove","Miks"],Sentinel:["Sage","Cypher","Killjoy","Chamber","Deadlock","Vyse","Veto"]};
export const VAL_ROLE_C={Duelist:"#FF4655",Initiator:"#4AE0A1",Controller:"#B48CFF",Sentinel:"#5AB4FF"};
export function definir_LOL_ROLE_TOP(v){LOL_ROLE_TOP=v;return v;}
export function definir_LOL_ROLE_MID(v){LOL_ROLE_MID=v;return v;}
export function definir_LOL_ROLE_BOT(v){LOL_ROLE_BOT=v;return v;}
export function definir_LOL_ROLE_SUP(v){LOL_ROLE_SUP=v;return v;}
export function definir_LOL_ROLE_JUN(v){LOL_ROLE_JUN=v;return v;}
