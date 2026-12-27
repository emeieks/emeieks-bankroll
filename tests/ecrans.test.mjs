// Ouvre le site complet avec une fausse base et passe sur chaque écran : aucun ne doit planter
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";
import { charger } from "./preparer.mjs";
const attendre = ms => new Promise(r => setTimeout(r, ms));
const js = readFileSync(await charger(`import React from "react";import {createRoot} from "react-dom/client";import App from "../../src/App.jsx";createRoot(document.getElementById("root")).render(<App/>);`, "iife"), "utf8");
const jour = d => new Date(Date.now() - d * 864e5).toISOString();
const J = ["CS2", "LoL", "Dota2", "Valorant"], JL = ["CS2", "League of Legends", "Dota 2", "Valorant"];
const base = {
  players: Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: "Joueur" + i, game: J[i % 4], team: "Club" + (i % 6) })),
  teams: Array.from({ length: 6 }, (_, i) => ({ name: "Club" + i, game: J[i % 4], logo_url: null })),
  bookmakers: [{ name: "Betby", position: 0 }],
  bets: Array.from({ length: 24 }, (_, i) => ({ id: 1000 + i, player: "Joueur" + (i % 12), description: "Under 14.5 Kills", overUnder: "Under", odds: 1.7, stake: 50, bookmaker: "Betby",
    status: i < 3 ? "pending" : i % 2 ? "won" : "lost", profit: i < 3 ? 0 : i % 2 ? 35 : -50, game: J[i % 4], datetime: jour(i), mapTag: "Map 1", updatedAt: Date.now() - i })),
  pot_bets: Array.from({ length: 60 }, (_, i) => ({ key: "p" + i, pkey: "joueur" + (i % 12), player: "Joueur" + (i % 12), game: JL[i % 4], stat: i % 5 ? "kills" : "headshots", side: i % 2 ? "under" : "over", map: 1 + (i % 3), line: 14.5, odds: 1.7,
    edge: 1.5, stake_pct: 1.5, pp_line: 30, pp_maps: "1+2", match: "Club" + (i % 6) + " vs Club" + ((i + 1) % 6), team: "Club" + (i % 6), start: jour(i / 6), at: jour(i / 6 + 0.2), day: jour(i / 6).slice(0, 10), mode: i % 4 ? "pre" : "live", kind: "sim", is_ev: i % 3 === 0,
    result: i < 9 ? null : i % 2 ? "won" : "lost", profit: null })),
};
const erreurs = [];
const vc = new VirtualConsole(); vc.on("jsdomError", e => { if (!/Not implemented|Could not (load|parse)/.test(e.message)) erreurs.push(e.message); });
vc.on("error", (...a) => { const m = a.map(x => (x && x.stack) || String(x)).join(" "); if (/Error|is not defined|undefined/.test(m)) erreurs.push(m.slice(0, 300)); });
const dom = new JSDOM(`<!doctype html><body><div id="root"></div></body>`, { url: "https://test.local/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;
w.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {}; w.Element.prototype.scrollTo = () => {};
w.HTMLCanvasElement.prototype.getContext = () => null;
for (const k of ["ResizeObserver", "IntersectionObserver"]) w[k] ||= class { observe() {} unobserve() {} disconnect() {} };
w.structuredClone ||= structuredClone; w.Response = Response; w.Request = Request; w.Headers = Headers;
w.fetch = async (u, o = {}) => { const m = /\/rest\/v1\/([a-z_]+)/.exec(String(u)); if (!m) return new Response("", { status: 404 });
  const L = (o.method || "GET") === "GET" ? (/result=not\.is\.null/.test(u) ? base[m[1]].filter(x => x.result) : base[m[1]] || []) : []; const lt = /[?&]id=lt\.(\d+)/.exec(u); const X = (lt ? L.filter(x => x.id < +lt[1]) : L.slice()); if (m[1] === "bets") X.sort((a, b) => b.id - a.id); const off = +(/offset=(\d+)/.exec(u) || [0, 0])[1];
  return new Response(JSON.stringify(X.slice(off)), { status: 200, headers: { "content-type": "application/json", "content-range": `0-${L.length}/${L.length}` } }); };
const texte = () => { const c = w.document.body.cloneNode(true); c.querySelectorAll("style,script").forEach(x => x.remove()); return c.textContent; };
const bouton = (nom, dans = w.document) => { const B = [...dans.querySelectorAll("button,a,[role=button]")]; return B.find(b => b.textContent.trim() === nom || b.getAttribute("aria-label") === nom) || B.find(b => b.textContent.trim().startsWith(nom)); };
const aller = async (nom, dernier) => { const L = [...w.document.querySelectorAll("button,a,[role=button]")].filter(b => b.textContent.trim() === nom || b.getAttribute("aria-label") === nom); const b = dernier ? L.at(-1) : bouton(nom);
  assert.ok(b, "bouton introuvable : " + nom); b.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await attendre(350); };
const menu = nom => { const b = [...w.document.querySelectorAll(".navitem")].find(x => x.textContent.includes(nom)); assert.ok(b, "menu introuvable : " + nom); b.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); return attendre(450); };
const sain = () => { assert.deepEqual(erreurs, []); assert.ok(!/NaN|Invalid Date|undefined|\[object Object\]/.test(texte()), "texte cassé : " + (texte().match(/.{30}(NaN|Invalid Date|undefined|\[object Object\]).{30}/) || [""])[0]); };

test("le site s'ouvre sur l'Accueil", async () => { w.eval(js); await attendre(2500); assert.ok(w.document.querySelector(".navitem"), "menu du bas absent"); sain(); });
test("Mes Paris", async () => { await menu("Mes Paris"); assert.match(texte(), /Joueur\d/); sain(); });
test("la pastille Mes Paris compte tes vrais paris en cours", async () => { const b = [...w.document.querySelectorAll(".navitem")].find(x => x.textContent.includes("Mes Paris")); assert.match(b.textContent, /^3Mes Paris$/); });
test("Stats : chaque onglet", async () => { await menu("Stats"); for (const o of ["Jeux", "Clubs", "Tournois", "Bookmakers", "Plus"]) { await aller(o); sain(); } });
test("Simulation : Aperçu, Paris, réglages", async () => { await aller("Simulation"); await attendre(800); await aller("Paris"); assert.match(texte(), /En attente/); sain(); await aller("Réglages Simulation"); sain(); });
test("Stats Simulation : chaque onglet, et la pastille ne bouge pas", async () => {
  await aller("Stats", true).catch(() => {}); const b = [...w.document.querySelectorAll("button")].filter(x => x.textContent.trim() === "Stats" && !x.classList.contains("navitem")).at(-1); if (!/Stats Simulation/.test(texte())) { b.click(); await attendre(500); }
  assert.match(texte(), /Stats Simulation/); for (const o of ["Jeux", "Résumé", "Tags", "Over/Under", "Clubs"]) { await aller(o); sain(); }
  const p = [...w.document.querySelectorAll(".navitem")].find(x => x.textContent.includes("Mes Paris")).textContent.replace(/\D/g, ""); assert.equal(p, "3"); });
test("Suivi : Bot EV, Board, Historique, Résultats, Réglages", async () => { await menu("Suivi"); for (const o of ["Bot EV", "Résultats"]) { await aller(o); sain(); }
  for (const o of ["Board", "Historique", "Dota · par équipe", "Calendrier"]) { await aller(o); sain(); } await aller("Réglages"); sain(); });
test("Ajouter un pari", async () => { const b = [...w.document.querySelectorAll("button")].find(x => /ajout/i.test(x.getAttribute("aria-label") || "") && x.closest("nav,.bnav,.navbar")) || [...w.document.querySelectorAll("button")].filter(x => x.textContent.trim() === "+" || x.textContent.trim() === "＋").at(-1); assert.ok(b, "bouton + introuvable"); b.click(); await attendre(500); assert.match(texte(), /Cote/i); sain(); w.close(); });
