import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { asksFrom, eventOf, passages, vrr } from "./live/vrr.js";
import { busStarts, prepareRail, railTrips, departures, beside, lateBy } from "./seite/fahrplan.js";
const file = name => JSON.parse(readFileSync(new URL("../places/de/oelde/" + name + ".json", import.meta.url)));
const now = Date.parse("2026-12-31T15:00:00Z");
const event = (station, minutes, delay, arrival = false) => ({ station, line: "ICE 546", arrival, plan: now + minutes * 60000, at: now + (minutes + (delay ?? 0)) * 60000, predicted: delay != null });
test("Through services need both ends and use one or both forecasts", () => {
  const a = event("Hamm", -15, 5), b = event("Bielefeld", 15, 9, true);
  assert.deepEqual(passages([a]), []);
  assert.deepEqual(passages([a, { ...b, line: "ICE 7" }]), []);
  assert.deepEqual(passages([a,b,event("Oelde",0,3)]), []);
  const [trip] = passages([a,b]);
  assert.ok(trip.east && trip.at - trip.plan > 300000 && trip.at - trip.plan < 540000);
  const [west] = passages([event("Bielefeld",-15,4),event("Hamm",15,null,true)]);
  assert.equal(west.east,false);
  assert.equal(west.at - west.plan,240000);
});
test("A cancellation is never drawn", () => {
  assert.equal(eventOf({ transportation: {disassembledName: "RE6"}, realtimeStatus: ["CANCELLED"], departureTimePlanned: new Date(now).toISOString() }, "Oelde", false), null);
});
test("A bus runs only on a matched journey, delayed by the forecast", () => {
  const data = file("buses"), e = { ...event("Oelde",1,7), id:"bus", line:"B13", to:"Beelen, Osthoff" };
  const { starts } = busStarts(data,[e,{ ...e, plan: e.plan + 900000, at: e.at + 900000 }],now);
  const i = starts.findIndex(a => a.length);
  assert.equal(starts.flat().length,1);
  assert.equal(starts[i][0]+data.routes[i].calls[0][3],e.at/1000);
  assert.deepEqual(starts,busStarts(data,[e,{ ...e, plan: e.plan + 900000, at: e.at + 900000 }],now+91743).starts);
  assert.equal(busStarts(data,[],now).starts.flat().length,0);
});
test("Freight requires forecast headroom, never a passenger stop", () => {
  const data = file("rails");
  prepareRail(data);
  const passing = [-12,12].map(m => ({...event("Hamm",m,0),east:true}));
  const run = () => railTrips(data,{events:[],passing},now).trips;
  assert.equal(run()[0].model,"freight");
  assert.equal(run()[0].stop,undefined);
  passing[0].predicted = false;
  assert.equal(run().length,0);
});

import { waiting } from "./seite/zugtafel.js";
test("Count down to arrival, keep a standing train until departure and clear a passage", () => {
  const d = file("rails");
  const departure = { ...event("Oelde", 3, 2), line: "RE6", to: "Minden (Westf)", id: "1" };
  const arrival = { ...departure, arrival: true, plan: departure.plan - 60000, at: departure.at - 30000 };
  const { trips, board } = railTrips(d, { events: [departure, arrival], passing: [] }, now);
  assert.equal(trips[0].dwell,30);
  assert.equal(board[0].at,arrival.at);
  assert.equal(waiting(board[0],now),"in 4:30 Min.");
  assert.equal(waiting(board[0],arrival.at),"Am Gleis");
  assert.equal(waiting(board[0],departure.at),null);
  assert.equal(waiting({ at: now + 90 * 60000 }, now), "in 90 Min.");
  assert.equal(waiting({ at: now + 250 * 60000 }, now), "in 4 Std.");
  const passage = { at: now+1000, through: true };
  assert.equal(waiting(passage,now),"in 0:01 Min.");
  assert.equal(waiting(passage,now+1000),"Jetzt");
  assert.equal(waiting(passage,now+7000),null);
});
test("Missing arrivals use the model's stopping time and are marked estimated", () => {
  const d = file("rails");
  const departure = { ...event("Oelde",3,2), line:"RB69", to:"Hamm", id:"2" };
  const { board } = railTrips(d,{events:[departure],passing:[]},now);
  assert.ok(board[0].calls[0].about && board[0].calls[0].planAbout);
  assert.equal(board[0].at,departure.at-45000);
});

import { stationRows } from "./seite/bahnhof.js";
test("Station card separates buses and through trains and keeps standing trains until departure", () => {
  const standing = { at: now - 10000, leaves: now + 15000 };
  const passed = { at: now - 8000, through: true };
  const ice = { at: now + 45000, through: true };
  const freight = { at: now + 60000, simulated: true };
  const buses = [{ at: now + 20000 }];
  const trains = [freight, passed, ice, standing];
  assert.deepEqual(stationRows(trains,buses,0,now),[standing,ice,freight]);
  assert.deepEqual(stationRows(trains,buses,1,now),[ice,freight]);
  assert.deepEqual(stationRows(trains,buses,2,now),buses);
  assert.deepEqual(stationRows(trains,buses,0,now+15000),[ice,freight]);
  assert.deepEqual(stationRows([],[],1,now),[]);
});

test("Every stop has its planned and its expected time, without the seconds that the map adds", () => {
  const d = file("rails"), train = { line: "RB69", to: "Bielefeld Hbf", id: "late" }, minute = 60000;
  const boardOf = (...events) => railTrips(d, { events: events.map((e) => ({ ...e, ...train })), passing: [] }, now).board[0];
  const late = boardOf(event("Oelde",5,3,true), event("Oelde",7,1)).calls;
  assert.deepEqual(late.map((c) => [c.what, c.plan - now, c.at - now, c.about]), [["Ankunft", 5*minute, 8*minute, false], ["Abfahrt", 7*minute, 8*minute, false]]);
  assert.deepEqual(late.map((c) => lateBy(c.at, c.plan)), [3, 1]);
  // Without a forecast nobody knows whether it is late. With one for the arrival only, the departure is an estimate.
  assert.deepEqual(boardOf(event("Oelde",5,null,true), event("Oelde",6,null)).calls.map((c) => c.at), [undefined, undefined]);
  assert.deepEqual(boardOf(event("Oelde",5,1,true), event("Oelde",7,null)).calls.map((c) => c.about), [false, true]);
  // Both 50 seconds late in the same minute: neither time moves into another minute, and the train still stands for a moment.
  const short = boardOf(event("Oelde",5,5/6,true), event("Oelde",5,5/6));
  assert.deepEqual(short.calls.map((c) => lateBy(c.at, c.plan)), [0, 0]);
  const planned = boardOf(event("Oelde",5,null,true), event("Oelde",5,null));
  assert.equal(waiting(planned, planned.at), "Am Gleis");
});
test("A delay is the difference of the two times that people read", () => {
  // 16:01:00 and 16:02:40 show as 16:01 and 16:02.
  assert.equal(beside({ at: now + 160000, plan: now + 60000 }), "+1 Min. · Plan 16:01");
  assert.equal(beside({ at: now, plan: now + 60000 }), "1 Min. früher · Plan 16:01");
  assert.equal(beside({ at: now + 20000, plan: now }), "pünktlich");
  assert.equal(beside({ plan: now }), "Fahrplan");
});

import { atStation, followRide } from "./seite/bahnhof.js";
test("Oelde platform ends and tracks open the board, nearby streets do not", () => {
  for (const point of [[-222.5,-366.4],[-11.7,-429.6],[-110,-395],[-3,-410]]) assert.ok(atStation(...point));
  for (const point of [[-110,-340],[-110,-450],[80,-444],[-270,-350]]) assert.ok(!atStation(...point));
});
test("Board targets the exact bus departure and a later passage outside the rendering window", () => {
  const b = file("buses"), d = file("rails");
  const e = { ...event("Oelde",1,7), id:"bus", line:"B13", to:"Beelen, Osthoff" };
  const { mapped, starts } = busStarts(b,[e],now);
  const i = starts.findIndex(a => a.length);
  assert.deepEqual(followRide(mapped[0]).what, { bus: i + ":" + starts[i][0], departure: e.at/1000-starts[i][0], track:true });
  prepareRail(d);
  const { trips, board } = railTrips(d,{events:[],passing:[{...event("Hamm",45,2),east:true}]},now);
  assert.equal(trips.length,0);
  assert.equal(followRide(board[0]).what.train.model,"ICE");
  assert.equal(followRide(board[0]).what.train.at,16*3600+47*60);
});

import { departuresAt, secondsIn, tripsAt } from "../packages/opencities/src/engine/bus-times.ts";
test("A forecast arrival survives an older departure plan", () => {
  const d = file("rails");
  const train = { line: "RE6", to: "Minden", id: "delayed" };
  const events = [{ ...event("Oelde",0,10,true), ...train }, { ...event("Oelde",1,null), ...train }];
  const { board, trips } = railTrips(d,{ events, passing: [] },now);
  assert.equal(board[0].at,events[0].at);
  assert.equal(board[0].leaves,events[0].at + 15000);
  assert.equal(trips[0].at - trips[0].dwell,16*3600+600);
});
test("The second B13 visit agrees across the bus, station board and stop card", () => {
  const b = file("buses"), e = { ...event("Oelde",1,7), id:"bus", line:"B13", to:"Beelen, Osthoff" };
  const { starts, mapped } = busStarts(b,[e]);
  b.rolling = true;
  b.routes.forEach((r,i) => { r.starts = starts[i]; });
  const [stop] = departuresAt(b,257,now/1000,1);
  assert.equal(stop.at * 1000, mapped[0].at);
  assert.equal(stop.trip,mapped[0].vehicle.bus);
  assert.equal(secondsIn("Europe/Berlin",new Date(stop.at*1000)),16*3600+480);
  assert.equal(departures(e.at-1,mapped).length,2);
  assert.deepEqual(departures(e.at,mapped),[]);
});
test("A bus keeps its trip key over midnight", () => {
  const b = file("buses"), midnight = Date.parse("2027-01-01T00:00:00+01:00");
  const e = { station:"Oelde", at:midnight+60000, plan:midnight+60000, id:"bus", line:"B13", to:"Beelen, Osthoff" };
  const { starts } = busStarts(b,[e]);
  b.routes.forEach((r,i) => { r.starts = starts[i]; });
  const before = tripsAt(b,midnight/1000-1);
  assert.equal(before.length,1);
  assert.deepEqual(tripsAt(b,midnight/1000+1),before);
});
test("VRR outages retain the original age, including cached partial results", async () => {
  const notes = {}, fail = async () => { throw Error("offline"); };
  const get = async () => ({ stopEvents: [{ transportation:{disassembledName:"RE6"}, departureTimePlanned:new Date(now).toISOString() }] });
  await vrr.load(get,now,notes);
  await assert.rejects(vrr.load(fail,now+91000,notes), /nicht erreichbar/);
  const partial = await vrr.load(url => url.includes("14717") ? fail() : get(),now+95000,notes);
  assert.equal(partial.oldest,now);
  assert.deepEqual(partial.missing,["Oelde"]);
  const expired = await vrr.load(url => url.includes("14717") ? fail() : get(),now+160000,notes);
  assert.equal(expired.oldest,now+160000);
  assert.ok(!expired.events.some(e => e.station === "Oelde"));
});
test("VRR prioritizes Oelde and bounds all requests by a shared deadline", async () => {
  const requests = [];
  let elapsed = 0;
  const data = await vrr.load(async (url,{patience}) => {
    requests.push({url,patience});
    elapsed += 5000;
    return {stopEvents:[]};
  },now,{},()=>elapsed);
  assert.match(requests[0].url,/14717/);
  assert.deepEqual(requests.map(r=>r.patience),[6500,6500,2000]);
  assert.ok(data.missing.length);
});
test("In the first hour of a day, the boards of both days are asked for, and no train comes twice", async () => {
  const at = time => Date.parse(`2027-01-01T${time}:00+01:00`);
  assert.deepEqual(asksFrom(at("00:30")), [["20270101", "0000"], ["20261231", "2325"]]);
  assert.deepEqual(asksFrom(at("01:04")), [["20270101", "0000"], ["20261231", "2359"]]);
  assert.deepEqual(asksFrom(at("01:05")), [["20270101", "0000"]]);
  assert.deepEqual(asksFrom(at("12:00")), [["20270101", "1055"]]);
  const notes = { boards: { OeldeDep20261230: { at: 0, fresh: [] } } };
  // Each board ends with its day, except for one late train that both of them name.
  const board = { 20261231: ["2026-12-31T22:36:00Z", "2026-12-31T23:05:00Z"], 20270101: ["2026-12-31T23:05:00Z", "2026-12-31T23:26:00Z"] };
  const get = async url => { const q = new URL(url).searchParams; return { stopEvents: /14717/.test(q.get("name_dm")) && q.get("itdDateTimeDepArr") === "dep" ? board[q.get("itdDate")].map(departureTimePlanned => ({ transportation: { disassembledName: "RB69" }, departureTimePlanned })) : [] }; };
  const { events } = await vrr.load(get, at("00:10"), notes);
  assert.deepEqual(events.map(e => new Date(e.plan).toISOString().slice(11, 16)).sort(), ["22:36", "23:05", "23:26"]);
  assert.ok(!("OeldeDep20261230" in notes.boards));
});
test("A station without any departure is not a failure", async () => {
  const { missing, events } = await vrr.load(async () => ({ systemMessages: [{ code: -4030 }] }), now, {});
  assert.deepEqual([missing, events], [[], []]);
});
test("The front of a train names where it goes", () => {
  const d = file("rails");
  prepareRail(d);
  const modelTo = (line, to) => railTrips(d, { events: [{ ...event("Oelde", 3, 2), line, to, id: to }], passing: [] }, now).trips[0]?.model;
  assert.equal(modelTo("RE6", "Düsseldorf Hbf"), "RE 6 Düsseldorf Hbf");
  assert.equal(modelTo("RE6", "Flughafen Köln/Bonn Bf"), "RE 6 Köln/Bonn Flughafen");
  assert.equal(modelTo("RE6", "Bielefeld Hbf"), "RE 6 Bielefeld Hbf");
  assert.equal(modelTo("RE6", "Minden (Westf)"), "RE 6 Minden(Westf)");
  assert.equal(modelTo("RB69", "Hamm (Westf.) Hbf"), "RB 69 Hamm(Westf)Hbf");
  assert.ok(modelTo("RE6", "Köln Hbf"), "a train without a model of its own is still drawn");
});

test("the map has a train for every one of a rare destination", () => {
  const d = file("rails");
  prepareRail(d);
  for (const [line, to] of [["RE6", "Bielefeld Hbf"], ["RE6", "Düsseldorf Hbf"], ["RB69", "Herford"]]) {
    const events = [-50, 10, 70].map(minutes => ({ ...event("Oelde", minutes, 2), line, to, id: String(minutes) }));
    const { trips } = railTrips(d, { events, passing: [] }, now), model = trips[0].model;
    assert.ok(model.endsWith(to), model);
    assert.equal(trips.length, 3);
    assert.ok(d.trips.filter(t => t[1] === model).length >= 3, model);
  }
});
