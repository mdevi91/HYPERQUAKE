// Plays every mode by itself, faster than real time, and looks for what must never happen: errors, broken positions, health or damage that does not add up.
//   node tests/play.mjs            about a minute, three browsers at once
//   node tests/play.mjs zom dm     only these. "hidden" is no mode: there the page that runs the bots stands still for a while, as a hidden tab does
import { open, serve } from './browser.mjs';

const ALL = ['dm', 'tdm', 'dom', 'rush', 'race', 'ctf', 'alp', 'zom', 'rack', 'sub', 'high', 'hydro', 'rail', 'port', 'span', 'fab', 'park', 'pit', 'tube', 'cspan', 'shop', 'kino', 'old', 'city', 'toll', 'mebo', 'drive', 'junk', 'garden', 'gard', 'stel', 'sattel', 'resch', 'sella', 'mendel', 'fort', 'pyr', 'prags', 'sece', 'laas', 'night', 'nold', 'ncity', 'ntoll', 'nmebo', 'ngard', 'hidden'], MINUTES = 3, AT_ONCE = 3;
const modes = process.argv.slice(2).filter(m => ALL.includes(m));
const todo = modes.length ? modes : ALL;

/** Runs inside the game: takes over the clock, lets a bot play for the player, and keeps books of its own about who lost how much health. */
const prepare = mode => `(()=>{
  muted=true;chooseBots(4,1);R3.render=()=>{};snd=()=>{};sample=()=>true;
  if(!room)room={peers:()=>[],presence(){}};
  globalThis.T={log:[],lost:0,kills:0,broken:[]};room.log=e=>T.log.push(JSON.parse(JSON.stringify(e)));
  let open=0;const book=(o,id,by,f)=>{const h=o.hp,a=o.al;open++;const r=f(),d=h-o.hp;if(!--open&&d>0&&(by||!isZ(id))){T.lost+=d;if(a&&!o.al)T.kills++}return r}; // the live floor hurts from inside drown(): that counts once
  const b=hurtBot,m=hurtMe,w=drown;
  hurtBot=(o,id,d,by)=>book(o,id,by,()=>b(o,id,d,by));hurtMe=(d,by)=>book(me,myId,by,()=>m(d,by));drown=(o,id)=>book(o,id,1,()=>w(o,id));
  if(MODE!=='${mode}')switchTo('${mode}');start(0);next(round+1);lead();
  T.step=()=>{const dt=1/60;T.pass(dt*1000);readPeers();if(!COOP||NIGHT)rules();
    if(me.al)botStep(me,myId,dt);else{me.inv=0;if(!COOP&&now()-me.dieAt>2)spawnMe()}
    hostStep(dt);if(TEAM||COOP){matchStep(dt);matchNews()}statStep(dt);stepProjs(dt);
    for(const [id,o] of [[myId,me],...F])for(const k of ['x','y','z','hp','vx','vy','vz'])if(o[k]!==undefined&&!Number.isFinite(o[k])&&T.broken.length<5)T.broken.push(id+' '+k)};
  T.pass=globalThis.pass})()`;

async function play(url, mode) {
  const page = await open(url + '#' + mode), bad = [];
  let line;
  try {
    await page.ev('(()=>{let t=1e4;performance.now=()=>t;globalThis.pass=ms=>{t+=ms};const next=requestAnimationFrame;globalThis.requestAnimationFrame=()=>0;return new Promise(r=>next(r))})()'); // after this the game's own loop has stopped
    await page.hq(prepare(mode));
    let winner = '';
    for (let i = 0; i < MINUTES * 60 && !winner; i++) winner = await page.hq('(()=>{for(let i=0;i<60&&!winner;i++)T.step();return winner})()');
    await page.hq('statStep(1/60);sendStats();0');
    const r = JSON.parse(await page.hq('JSON.stringify({mode:MODE,lost:T.lost,kills:T.kills,broken:T.broken,wave:COOP?G.v.n:0,log:T.log})'));
    let lost = 0, kills = 0;
    for (const e of r.log) for (const [k, v] of Object.entries(e.dmg ?? {})) { lost += v[0]; kills += v[2]; if (k.includes('?')) bad.push('damage without a cause: ' + k); }
    for (const e of r.log) if (e.k === 'broken' || e.k === 'error') bad.push(JSON.stringify(e));
    if (r.broken.length) bad.push('broken numbers: ' + r.broken.join(', '));
    if (r.mode !== (mode === 'hidden' ? r.mode : mode)) bad.push('the map changed to ' + r.mode + ' in the middle of a game');
    if (Math.abs(lost - r.lost) > 5 || kills !== r.kills) bad.push(`the statistics say ${lost.toFixed(1)} damage and ${kills} kills, it was ${r.lost.toFixed(1)} and ${r.kills}`);
    if (r.lost < 50) bad.push('hardly anybody was hurt, the bots do not fight');
    bad.push(...new Set(page.errors));
    line = (`${bad.length ? 'BAD' : 'ok '} ${mode}: ${r.lost.toFixed(0)} damage, ${r.kills} kills${r.wave ? ', wave ' + r.wave : ''}${winner ? ', ' + winner : ''}`);
  } catch (e) { bad.push(e.message); line = 'BAD ' + mode; }
  finally { await page.close(); }
  console.log([line, ...bad.slice(0, 8).map(b => '      ' + b.slice(0, 400))].join('\n'));
  return bad.length;
}

async function hidden(url) {
  const page = await open(url + '#hidden'), bad = [];
  try {
    await page.hq("muted=true;chooseBots(4,1);if(MODE!=='dm')switchTo('dm');start(0);me.inv=1e9;0");
    await page.sleep(2500);
    const where = async () => JSON.parse(await page.hq('JSON.stringify({host,bots:[...F.values()].filter(o=>o.bot).map(o=>[o.x,o.z])})'));
    for (let i = 0; i < 50 && !(await where()).host; i++) await page.sleep(100); // a busy computer needs longer
    if (!(await where()).host) bad.push('this page does not run the bots');
    await page.ev('(()=>{const t=Date.now();while(Date.now()-t<2000);})()');
    for (let i = 0; i < 10; i++) { const { bots } = await where(); if (!bots.length || bots.flat().some(v => v === null)) { bad.push('the bots are nowhere'); break; } await page.sleep(150); }
    for (let i = 0; i < 50 && !(await where()).host; i++) await page.sleep(100);
    if (!(await where()).host) bad.push('nobody runs the bots afterwards');
    bad.push(...new Set(page.errors));
  } catch (e) { bad.push(e.message); }
  finally { await page.close(); }
  console.log([`${bad.length ? 'BAD' : 'ok '} hidden`, ...bad.map(b => '      ' + b.slice(0, 400))].join('\n'));
  return bad.length;
}

const server = await serve(), queue = [...todo];
let bad = 0;
try { await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let m; (m = queue.shift());) { const n = await (m === 'hidden' ? hidden(server.url) : play(server.url, m)); bad += n; } })); }
finally { await server.stop(); }
console.log(bad ? `${bad} problems` : 'All good.');
process.exit(bad ? 1 : 0);
