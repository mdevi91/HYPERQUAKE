// The bots of a game: who may choose them, and whether a better level plays better.
//   node tests/bots.mjs          about a minute
//   node tests/bots.mjs lock     only who may choose
//   node tests/bots.mjs level    only the levels: three bots of each of two levels against each other
import { open, serve } from './browser.mjs';

const srv = await serve(), want = k => process.argv.length < 3 || process.argv.includes(k); let bad = 0;
const check = (name, right, more = '') => { console.log(right ? 'ok  ' : 'BAD ', name, more); if (!right) bad++; };
const till = async (page, what, seconds = 20) => { for (let i = 0; i < seconds * 10; i++) { if (await page.hq(what)) return true; await page.sleep(100); } return false; };

async function lock() { // somebody starts without bots, two others with six good ones come in, and the first one leaves
  const P = await Promise.all([0, 1, 2].map(() => open(srv.url + '#botlock', { width: 480, height: 270 }))), [a, b, c] = P;
  try {
    for (const p of P) await p.hq('muted=true;R3.render=()=>{};0');
    await a.hq("chooseBots(1,0);if(MODE!=='dm')switchTo('dm');start(0);0"); await b.hq('chooseBots(6,3);0'); await c.hq('chooseBots(4,2);0');
    check('somebody starts without bots', await till(a, 'host') && await a.hq('fill===1&&skill===0'));
    check('the others see it in the menu and cannot change it', await till(b, "fill===1&&skill===0&&$('fill3').disabled&&$('skill3').disabled&&!$('botNote').hidden") && await b.hq('chooseBots(6,3);fill===1&&skill===0'));
    await b.hq('start(0);0'); await c.hq('start(0);0'); await till(b, 'F.size===2'); await b.sleep(1500);
    const bots = p => p.hq('[...F.values()].filter(o=>o.bot).length');
    check('no bots come with them', await bots(a) === 0 && await bots(b) === 0 && await bots(c) === 0, [await bots(a), await bots(b), await bots(c)].join(' '));
    await a.close(); P.shift();
    check('another page runs the game when the first has left', await till(b, 'host', 2) || await till(c, 'host', 25) || await b.hq('host')); await b.sleep(3000);
    check('and still no bots', await bots(b) === 0 && await bots(c) === 0 && await b.hq('fill===1&&skill===0') && await c.hq('fill===1&&skill===0'), [await bots(b), await bots(c)].join(' '));
    await b.hq('toMenu?.();0').catch(() => {}); await b.close(); await c.close(); P.length = 0;
    const d = await open(srv.url + '#botlock2', { width: 480, height: 270 }); P.push(d); await d.hq('chooseBots(4,2);start(0);0');
    check('whoever is alone gets what they chose', await till(d, "host&&[...F.values()].filter(o=>o.bot).length===3&&skill===2"));
    for (const p of [d]) check('no errors', !p.errors.length, p.errors.slice(0, 2).join(' ').slice(0, 300));
  } catch (e) { check('ran through', false, e.message.slice(0, 300)); } finally { for (const p of P) await p.close(); }
}

const MINUTES = 12;
async function duel(low, map, swap) { // three bots of one level and three of the next one, everybody against everybody. swap: the other three have the chargers
  const page = await open(srv.url + '#lv' + low + map, { width: 480, height: 270 });
  try {
    await page.ev('(()=>{let t=1e4;performance.now=()=>t;globalThis.pass=ms=>{t+=ms};const next=requestAnimationFrame;globalThis.requestAnimationFrame=()=>0;return new Promise(r=>next(r))})()');
    await page.hq(`muted=true;R3.render=()=>{};if(MODE!=='${map}')switchTo('${map}');me.al=0;on=false;host=true;round=Math.floor(Date.now()/3e5);globalThis.K=[0,0];0`);
    await page.hq(`for(let i=1;i<7;i++){const o={bot:true,name:'b'+i,c:i%6,m:i%MODELS.length,k:0,ds:0,rd:round,lv:${low}+(i+${swap})%2,w:0,by:''};F.set('bot'+i,o);place(o)}0`);
    for (let i = 0; i < MINUTES * 6; i++) await page.hq(`(()=>{for(let i=0;i<600;i++){pass(1000/60);const dt=1/60;for(const [id,o] of F)if(o.bot){if(o.al)botStep(o,id,dt);else if(now()-o.dieAt>2)place(o)}stepProjs(dt);if(typeof stepThings==='function')stepThings(dt)}})()`);
    const r = JSON.parse(await page.hq(`JSON.stringify([0,1].map(l=>[...F.values()].filter(o=>o.lv===${low}+l).reduce((a,o)=>[a[0]+o.k,a[1]+o.ds],[0,0])))`));
    if (page.errors.length) check('no errors', false, page.errors[0].slice(0, 300));
    return r;
  } finally { await page.close(); }
}
async function level() {
  const jobs = [0, 1, 2].flatMap(l => ['dm', 'sub'].map((m, i) => [l, m, i])), sum = {};
  await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) { const r = await duel(...j); (sum[j[0]] ??= []).push([j[1], r]); } }));
  for (const l of [0, 1, 2]) { const t = sum[l].reduce((a, [, r]) => [a[0] + r[0][0], a[1] + r[1][0]], [0, 0]); check(['normal against easy', 'hard against normal', 'expert against hard'][l], t[1] > t[0] * 1.15, 'frags ' + t[1] + ' : ' + t[0] + '   ' + sum[l].map(([m, r]) => m + ' ' + r[1][0] + ':' + r[0][0]).join(', ')); }
}
await Promise.all([want('lock') && lock(), want('level') && level()]);
await srv.stop();
console.log(bad ? bad + ' BAD' : 'All good.'); process.exit(bad ? 1 : 0);
