import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eventOf, passages, fahrplan } from "./live/fahrplan.js";
import { busStarts, prepareRail, railTrips, departures } from "./seite/fahrplan.js";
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
  const passage = { at: now+1000, through: true };
  assert.equal(waiting(passage,now),"in 0:01 Min.");
  assert.equal(waiting(passage,now+1000),"Jetzt");
  assert.equal(waiting(passage,now+7000),null);
});
test("Missing arrivals use the model's stopping time and are marked estimated", () => {
  const d = file("rails");
  const departure = { ...event("Oelde",3,2), line:"RB69", to:"Hamm", id:"2" };
  const { board } = railTrips(d,{events:[departure],passing:[]},now);
  assert.ok(board[0].estimated);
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
  await fahrplan.load(get,now,notes);
  await assert.rejects(fahrplan.load(fail,now+91000,notes), /nicht erreichbar/);
  const partial = await fahrplan.load(url => url.includes("14717") ? fail() : get(),now+95000,notes);
  assert.equal(partial.oldest,now);
  assert.deepEqual(partial.missing,["Oelde"]);
  const expired = await fahrplan.load(url => url.includes("14717") ? fail() : get(),now+160000,notes);
  assert.equal(expired.oldest,now+160000);
  assert.ok(!expired.events.some(e => e.station === "Oelde"));
});
test("VRR prioritizes Oelde and bounds all requests by a shared deadline", async () => {
  const requests = [];
  let elapsed = 0;
  const data = await fahrplan.load(async (url,{patience}) => {
    requests.push({url,patience});
    elapsed += 5000;
    return {stopEvents:[]};
  },now,{},()=>elapsed);
  assert.match(requests[0].url,/14717/);
  assert.deepEqual(requests.map(r=>r.patience),[6500,6500,2000]);
  assert.ok(data.missing.length);
});
