// node eigene-seite/vergleich.mjs   Makes a private page with two versions of the map to switch between, and a button that
// measures how fast the visitor's own device draws both. It is for deciding, never for the public site.
// First build the old version with bauen.mjs and copy .cache/eigene-seite/oelde to .cache/eigene-seite/vorher, then build the
// new one. The sharp ground comes along where it was packed into fewer files, in .cache/eigene-seite/boden-gross, because a
// private page on claude.ai holds at most 512 files. The result lies in .cache/eigene-seite/vergleich.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SHARP_TILE } from "../packages/opencities/src/engine/sharp-format.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), ".."), made = join(repo, ".cache/eigene-seite"), out = join(made, "vergleich"), place = join(out, "places/de/oelde");
rmSync(out, { recursive: true, force: true });
cpSync(join(made, "oelde"), out, { recursive: true, filter: (f) => !/\/(_headers|robots\.txt|404\.html|teilen\.jpg|symbol\.png|ground)$/.test(f) });
// Every program file carries its own code in its name, so both versions fit into one folder and share the map.
cpSync(join(made, "vorher/app"), join(out, "app"), { recursive: true });
const own = JSON.parse(readFileSync(join(place, "place.json"), "utf8")), packed = join(made, "boden-gross/index.json");
delete own.ground;
if (existsSync(packed)) {
  const ground = JSON.parse(readFileSync(packed, "utf8"));
  // The town and the four views that are measured. The coarsest photos cover everything.
  const center = [51.8256, 8.1443], spots = [[51.8256, 8.1443, 500, 1800], [51.8188, 8.1424, 200, 500], [51.8225, 8.1535, 100, 300], [51.7985, 8.209, 100, 300]].map(([lat, lon, ...reach]) => [(lon - center[1]) * 111320 * Math.cos((center[0] * Math.PI) / 180), (center[0] - lat) * 111320, reach]);
  ground.files = ground.files.filter((n) => {
    const [k, X, Z] = n.split("_").map(Number), wide = ground.levels[k].size * SHARP_TILE * ground.levels[k].across, off = (v, a) => Math.max(a * wide - v, v - (a + 1) * wide, 0);
    return k === 2 || spots.some(([x, z, reach]) => Math.hypot(off(x, X), off(z, Z)) < reach[k]);
  });
  mkdirSync(join(place, "ground/g"), { recursive: true });
  for (const n of ground.files) cpSync(join(made, "boden-gross", `${n}.bin`), join(place, "ground/g", `${n}.bin`));
  writeFileSync(join(place, "ground/g/index.json"), JSON.stringify(ground));
  own.ground = { made: "g", levels: ground.levels };
}
renameSync(join(place, "squares", own.squares.made), join(place, "squares/q"));
own.squares.made = "q";
writeFileSync(join(place, "place.json"), JSON.stringify(own));

const search = `<meta name="claude:search" content="Private Testseite: die 3D-Karte von Oelde mit den alten und den neuen Bäumen zum Umschalten, und ein Knopf, der misst, wie schnell das eigene Gerät beide zeichnet.">`;
const style = `<style>
#wahl{display:flex;gap:6px;align-items:center;padding:6px 10px;background:var(--page);z-index:5}
#wahl a,#wahl button{display:grid;place-items:center;min-height:44px;padding:0 14px;border-radius:10px;background:var(--fill);color:var(--ink);font-weight:600;font-size:15px;text-decoration:none;white-space:nowrap}
#wahl a[aria-current]{background:var(--accent);color:var(--on-accent)}
#wahl button{margin-inline-start:auto}
#tempo{position:absolute;inset:62px 10px auto;max-width:560px;margin:auto;z-index:9;background:var(--page);color:var(--ink);border-radius:14px;padding:14px 16px;box-shadow:0 10px 40px #0008}
#tempo table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:15px}
#tempo td,#tempo th{text-align:right;padding:5px 4px;border-top:1px solid var(--line)}
#tempo td:first-child,#tempo th:first-child{text-align:left}
#tempo p{margin:0 0 8px}#tempo small{display:block;margin-top:8px}
</style>`;
const early = (kind) => `<script>{
const VERSION="${kind}";
let blick;try{blick=sessionStorage.blick;delete sessionStorage.blick}catch{}
if(blick)history.replaceState(null,"","#blick="+blick);
const m=window.gezeichnet={triangles:0,calls:0,gl:null},GL=WebGL2RenderingContext.prototype;
for(const [call,at,many] of [["drawElements",1],["drawArrays",2],["drawElementsInstanced",1,4],["drawArraysInstanced",2,3]]){const old=GL[call];GL[call]=function(...a){m.calls++;m.triangles+=a[at]*(many?a[many]:1)/3;m.gl=this;return old.apply(this,a)}}
window.VERSION=VERSION;}</script>`;
const late = `<script>{
const el=(id)=>document.getElementById(id),wait=(ms)=>new Promise(r=>setTimeout(r,ms));
const VIEWS={"Park, nah":[51.8188,8.1424,125,60,.25,8],"Siedlung":[51.8225,8.1535,40,160,.45,6],"Innenstadt":[51.8255,8.1435,62,270,.2,40],"Wald":[51.7985,8.209,200,420,.5,20]};
const pose=()=>{const {goal,lift}=window.oelde.gaze();return [goal.at[0].toFixed(5),goal.at[1].toFixed(5),Math.round(((-goal.angle*180/Math.PI)%360+360)%360),Math.round(goal.distance),goal.rise.toFixed(2),Math.round(lift)].join()};
for(const a of document.querySelectorAll("#wahl a"))a.onclick=()=>{try{sessionStorage.blick=pose()}catch{}};
const read=()=>{try{return JSON.parse(localStorage.tempo||"{}")}catch{return {}}};
const box=(html)=>{let b=el("tempo");if(!b){b=document.createElement("section");b.id="tempo";b.setAttribute("aria-live","polite");const main=document.querySelector("main");main.style.position="relative";main.append(b)}b.innerHTML=html;return b};
const zahl=(v,n=1)=>v.toLocaleString("de",{minimumFractionDigits:n,maximumFractionDigits:n});
const show=()=>{const t=read(),row=(n)=>{const a=t.vorher?.[n],b=t.nachher?.[n];return "<tr><td>"+n+"</td><td>"+(a?zahl(a.ms)+" ms":"")+"</td><td>"+(b?zahl(b.ms)+" ms":"")+"</td><td>"+(a?zahl(a.dreiecke/1e6)+" Mio.":"")+"</td><td>"+(b?zahl(b.dreiecke/1e6)+" Mio.":"")+"</td></tr>"};
const b=box("<p><b>Zeit für ein Bild auf diesem Gerät</b></p><table><tr><th></th><th>vorher</th><th>nachher</th><th>Dreiecke vorher</th><th>nachher</th></tr>"+Object.keys(VIEWS).map(row).join("")+"</table><small>Weniger ist besser. Unter 16,7 ms läuft die Karte mit 60 Bildern pro Sekunde. "+innerWidth+" × "+innerHeight+", Schärfe "+devicePixelRatio+"</small>");
const x=document.createElement("button");x.textContent="Schließen";x.style.marginTop="10px";x.onclick=()=>b.remove();b.append(x)};
const measure=async()=>{
  let n=60;try{n=Number(sessionStorage.bilder)||60}catch{}
  const warm=Math.min(10,n),m=window.gezeichnet,done={},real=window.requestAnimationFrame,px=new Uint8Array(4);
  for(const [name,[lat,lon,facing,distance,rise,lift]] of Object.entries(VIEWS)){
    box("<p><b>Messe "+VERSION+": "+name+"</b></p><p>Bitte so lange nichts antippen, dauert für beide zusammen etwa eine Minute.</p>");
    const turn=(i)=>window.oelde.setCamera({at:[lat,lon],facing:facing+i*.5,distance,rise,lift});
    turn(0);await wait(5000);
    // The map's own frames run one after another without waiting for the screen, and each one ends when the graphics chip has finished it.
    let queue=[];window.requestAnimationFrame=(f)=>queue.push(f);
    const line=new MessageChannel(),next=()=>new Promise(r=>{line.port1.onmessage=r;line.port2.postMessage(0)}),times=[];
    turn(0);for(let i=0;!queue.length&&i<50;i++)await wait(20);
    m.triangles=m.calls=0;
    for(let i=0;i<warm+n;i++){turn(i);const now=queue;queue=[];const t=performance.now();for(const f of now)f(t);m.gl.bindFramebuffer(m.gl.READ_FRAMEBUFFER,null);m.gl.readPixels(0,0,1,1,m.gl.RGBA,m.gl.UNSIGNED_BYTE,px);if(i===warm-1)m.triangles=m.calls=0;if(i>=warm)times.push(performance.now()-t);await next()}
    window.requestAnimationFrame=real;for(const f of queue)real(f);
    done[name]={ms:times.reduce((a,b)=>a+b)/times.length,mitte:[...times].sort((a,b)=>a-b)[n>>1],dreiecke:m.triangles/n,aufrufe:m.calls/n,nah:window.oelde.treeStatus?.().close};
  }
  const t=read();t[VERSION]=done;t.wann=Date.now();try{localStorage.tempo=JSON.stringify(t)}catch{}
  console.log("TEMPO "+VERSION+" "+JSON.stringify(done));
};
const ready=async()=>{while(!window.oelde)await wait(200)};
el("messen").onclick=async()=>{await ready();try{localStorage.removeItem("tempo");sessionStorage.weiter=1}catch{}await measure();location.href=VERSION==="vorher"?"./index.html":"./vorher.html"};
let go;try{go=sessionStorage.weiter;delete sessionStorage.weiter}catch{}
if(go)ready().then(()=>wait(6000)).then(measure).then(show);
}</script>`;
const bar = (kind) => `<div id="wahl"><a href="./vorher.html"${kind === "vorher" ? ` aria-current="page"` : ""}>Vorher</a><a href="./index.html"${kind === "nachher" ? ` aria-current="page"` : ""}>Nachher</a><button id="messen">Tempo messen</button></div>`;
for (const [from, name, kind] of [["oelde", "index", "nachher"], ["vorher", "vorher", "vorher"]]) {
  const text = readFileSync(join(made, from, "index.html"), "utf8").replace(/<title>[^<]*<\/title>/, `<title>Oelde: Bäume vorher und nachher</title>\n${search}`)
    .replace(/href="\.?\/(quellen|impressum|datenschutz)"/g, 'href="./$1.html"').replace(/(href|src)="\/(?=\w)/g, '$1="./').replace(/<link rel="apple-touch-icon"[^>]*>\n/, "")
    .replace("</head>", `${style}\n${early(kind)}\n</head>`).replace(/<main id="\w+">/, (main) => `${main}\n${bar(kind)}`).replace("</body>", `${late}\n</body>`);
  writeFileSync(join(out, `${name}.html`), text);
}
for (const name of ["impressum", "datenschutz", "quellen"]) {
  const file = join(out, `${name}.html`), text = readFileSync(file, "utf8").replace(/href="\.?\/(quellen|impressum|datenschutz)"/g, 'href="./$1.html"').replace(/href="\/"/g, 'href="./index.html"').replace(/(href|src)="\/(?=\w)/g, '$1="./').replace(/<link rel="apple-touch-icon"[^>]*>\n/, "").replace("</title>", `</title>\n${search}`);
  writeFileSync(file, text);
}
// A private page on claude.ai answers 415 for files whose kind it doesn't know, such as .bin. It serves text, so these files go
// there as base64 text, and a small script turns them back when the map asks for them.
for (const e of readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !/\.(bin|glb)$/.test(e.name)) continue;
  const file = join(e.parentPath, e.name);
  writeFileSync(`${file}.txt`, readFileSync(file).toString("base64"));
  rmSync(file);
}
writeFileSync(join(out, "daten.js"), `// Nur auf dieser Testseite: Die Binärdateien liegen hier als Text (base64), weil der Speicherort keine anderen kennt.
const holen = window.fetch.bind(window);
window.fetch = async (what, how) => {
  const url = typeof what === "string" ? what : what.url ?? String(what);
  if (!/\\.(bin|glb)$/.test(url)) return holen(what, how);
  const answer = await holen(url + ".txt", { signal: how?.signal ?? what.signal });
  if (!answer.ok) return answer;
  const text = await answer.text(), bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(text) : Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Response(bytes, { headers: { "Content-Type": "application/octet-stream" } });
};
`);
for (const name of ["index", "vorher"]) {
  const file = join(out, `${name}.html`), text = readFileSync(file, "utf8"), ready = text.replace('<script type="module"', '<script src="./daten.js"></script>\n<script type="module"');
  if (ready === text) throw new Error(`${name}.html has no place for daten.js`);
  writeFileSync(file, ready);
}
const all = readdirSync(out, { recursive: true, withFileTypes: true }).filter((e) => e.isFile());
console.log(all.length, "files", (all.reduce((sum, e) => sum + statSync(join(e.parentPath, e.name)).size, 0) / 1e6).toFixed(0), "MB");
