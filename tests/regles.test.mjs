// Règles de calcul : ce qui ne doit JAMAIS changer sans que tu le demandes
import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { charger } from "./preparer.mjs";
process.env.TZ = "America/Toronto";
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const f = await charger(`export * from "../../src/logique/simulation.js";export * from "../../src/logique/calculs.js";export * from "../../src/resultats/lecture.js";`);
const M = await import(pathToFileURL(f));
const S = { units: false, compound: false, tags: M.SIM_TAGS_DEF };
let n = 0;
const pari = p => ({ key: "k" + ++n, pkey: "zywoo", player: "ZywOo", game: "CS2", stat: "kills", side: "under", map: 2, line: 19.5, odds: 1.6, edge: 1.5, stake_pct: 1,
  match: "Team Vitality vs G2 Esports", team: "Team Vitality", day: "2026-12-05", start: "2026-12-05T18:00:00-05:00", at: "2026-12-05T10:00:0" + (n % 10) + "Z", mode: "pre", kind: "sim", is_ev: false, result: null, ...p });
const sim = (L, o = {}) => M.simMoney(L, o.cap || 5000, { ...S, ...o.S }, o.mesParis || [], 0, o.ot || null);
const tags = b => b.tags.map(t => t.t);
const mien = p => ({ player: "ZywOo", mapTag: "Map 2", overUnder: "Under", description: "Under 19.5 Kills", datetime: "2026-12-05T18:00", ...p });

test("bot : même ligne envoyée deux fois = 1 pari, la première cote reste", () => {
  const r = sim([pari({ is_ev: true, odds: 1.6 }), pari({ is_ev: true, odds: 1.7 })]).bets;
  assert.equal(r.length, 1); assert.equal(r[0].odds, 1.6);
});
test("bot : une autre ligne = un autre pari", () => {
  assert.equal(sim([pari({ is_ev: true }), pari({ is_ev: true, line: 18.5 })]).bets.length, 2);
});
test("SIM : un seul pari par joueur, stat, côté et map", () => {
  assert.equal(sim([pari(), pari({ line: 18.5 })]).bets.length, 1);
  assert.equal(sim([pari(), pari({ side: "over" }), pari({ stat: "headshots" }), pari({ map: 1 })]).bets.length, 4);
});
test("un pari BOT remplace le SIM de la même map", () => {
  const r = sim([pari(), pari({ is_ev: true, line: 18.5 })]).bets;
  assert.equal(r.length, 1); assert.deepEqual(tags(r[0]), ["BOT"]);
});
test("le sponsor dans le nom ne crée pas un 2e match", () => {
  assert.equal(sim([pari({ match: "100 Thieves Roobet vs FlyQuest" }), pari({ match: "FlyQuest vs 100 Thieves" })]).bets.length, 1);
});
test("les mêmes équipes un autre jour = un autre match", () => {
  assert.equal(sim([pari(), pari({ day: "2026-12-12", start: "2026-12-12T18:00:00-05:00" })]).bets.length, 2);
});
test("duels contre deux adversaires = deux paris", () => {
  const d = { kind: "duel", stat: "duel", side: "duel", line: 0, is_ev: true };
  assert.equal(sim([pari({ ...d, vs: "NiKo" }), pari({ ...d, vs: "m0NESY" })]).bets.length, 2);
});
test("tags : BOT ou SIM, jamais les deux ; LIVE s'ajoute", () => {
  assert.deepEqual(tags(sim([pari({ is_ev: true, mode: "live" })]).bets[0]), ["BOT", "LIVE"]);
  assert.deepEqual(tags(sim([pari({ mode: "live" })]).bets[0]), ["SIM", "LIVE"]);
});
test("+BET Under : ta ligne et en dessous", () => {
  const t = l => tags(sim([pari({ line: l })], { mesParis: [mien()] }).bets[0]).includes("+BET");
  assert.equal(t(19.5), true); assert.equal(t(18.5), true); assert.equal(t(20.5), false);
});
test("+BET Over : ta ligne et au-dessus", () => {
  const t = l => tags(sim([pari({ side: "over", line: l })], { mesParis: [mien({ overUnder: "Over", description: "Over 14.5 Kills" })] }).bets[0]).includes("+BET");
  assert.equal(t(14.5), true); assert.equal(t(15.5), true); assert.equal(t(13.5), false);
});
test("+BET : ni une autre map, ni un autre joueur", () => {
  assert.ok(!tags(sim([pari({ map: 1 })], { mesParis: [mien()] }).bets[0]).includes("+BET"));
  assert.ok(!tags(sim([pari()], { mesParis: [mien({ player: "NiKo" })] }).bets[0]).includes("+BET"));
});
test("OT : saisi dans Résultats ou sur le Board, seulement sur la bonne map", () => {
  const p = M.rsPair("Team Vitality", "G2 Esports");
  assert.ok(tags(sim([pari()], { ot: new Set([p + "|2026-12-05|2"]) }).bets[0]).includes("OT"));
  assert.ok(tags(sim([pari()], { ot: new Set(["K:" + p + "|2026-12-05|2"]) }).bets[0]).includes("OT"));
  assert.ok(!tags(sim([pari()], { ot: new Set([p + "|2026-12-05|1"]) }).bets[0]).includes("OT"));
});
test("argent : 1 % de 5000 = 50, gagné à 1,60 = +30, perdu = −50", () => {
  const g = sim([pari({ result: "won" })]).bets[0], q = sim([pari({ result: "lost" })]).bets[0];
  assert.equal(g.stake, 50); assert.ok(Math.abs(g.profit - 30) < 1e-9); assert.equal(q.profit, -50);
});
test("intérêt composé : la mise du lendemain suit la bankroll", () => {
  const L = [pari({ result: "won", stake_pct: 10, odds: 1.8 }), pari({ day: "2026-12-06", start: "2026-12-06T18:00:00-05:00", map: 1 })];
  assert.equal(sim(L, { S: { compound: true } }).bets.find(b => b.status === "pending").stake, 54);
  assert.equal(sim(L).bets.find(b => b.status === "pending").stake, 50);
});
test("un duel sans date valide ne casse pas la page (« NaN »)", () => {
  const b = sim([pari({ start: "pas une date" })]).bets[0];
  assert.match(b.datetime, /^2026-12-05/);
});
test("bilan : les paris en cours ne comptent ni en gain ni en perte", () => {
  const a = M.simAgg(sim([pari({ result: "won" }), pari({ map: 1, result: "lost" }), pari({ map: 3 })]).bets);
  assert.deepEqual([a.w, a.l, a.pend, a.wr], [1, 1, 1, 50]); assert.ok(Math.abs(a.roi + 20) < 1e-9);
});
test("ta table : écarts et cotes minimum", () => {
  const ok = p => M.simRuleOk({ game: "CS2", side: "under", pp_maps: "1+2", pp_line: 30, ...p });
  assert.equal(ok({ edge: 1.25, odds: 1.6 }), true); assert.equal(ok({ edge: 1.25, odds: 1.59 }), false);
  assert.equal(ok({ edge: 1.75, odds: 1.57 }), true); assert.equal(ok({ edge: 1.75, odds: 1.56 }), false);
  assert.equal(ok({ edge: 1, odds: 1.9 }), false); assert.equal(ok({ game: "LoL", edge: 0.75, odds: 1.57 }), true);
  assert.equal(ok({ side: "over", edge: 2, odds: 1.75 }), true); assert.equal(ok({ side: "over", edge: 1.75, odds: 2 }), false);
  assert.equal(ok({ kind: "duel", edge: 1.5, odds: 1.6 }), true); assert.equal(ok({ kind: "duel", edge: 1.25, odds: 2 }), false);
  assert.equal(ok({ kind: "duel", edge: 1.5, odds: 1.59 }), false); assert.equal(ok({ kind: "duel", game: "LoL", edge: 0.75, odds: 1.6 }), true); assert.equal(ok({ kind: "duel", game: "LoL", edge: 0.5, odds: 2 }), false);
  assert.equal(ok({ side: "over", edge: 2, odds: 1.74 }), false);
});
test("profit d'un pari", () => {
  assert.equal(M.calcProfit("won", 100, 1.75), 75); assert.equal(M.calcProfit("lost", 100, 1.75), -100);
  assert.equal(M.calcProfit("pending", 100, 1.75), 0); assert.equal(M.calcProfit("won", "50", "1,60"), 30.000000000000004);
});
test("très longue liste (100 000 paris) : pas de plantage", () => {
  const L = Array.from({ length: 200000 }, (_, i) => i - 5); assert.equal(M._minDe(L), -5); assert.equal(M._maxDe(L), 199994);
});
