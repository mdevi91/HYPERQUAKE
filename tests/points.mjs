// Two people on two pages: whoever does something for the goal gets the points for it, and both pages show the same.
//   node tests/points.mjs          about a minute, three modes at once
//   node tests/points.mjs rush     only these
import { open, serve } from './browser.mjs';

const srv = await serve(); let bad = 0;
const check = (mode, name, right, more = '') => { console.log(right ? 'ok  ' : 'BAD ', mode + ': ' + name, more); if (!right) bad++; };
const till = async (page, what, seconds = 20) => { for (let i = 0; i < seconds * 10; i++) { if (await page.hq(what)) return true; await page.sleep(100); } return false; };

const TESTS = {
  async dom({ A, B, b, put, points, same }) {
    const x = +await b.hq('ZONES[0].x'), y = +await b.hq('ZONES[0].y'), z = +await b.hq('ZONES[0].z');
    await put(b, x + 2, y, z); await till(b, 'Math.abs(G.z[0].p)>=1', 12);
    check('dom', 'charging an empty car', await till(b, 'pointsOf(myId,me)===10'), await points(b, B));
    await same();
    await b.hq('me.hp=1;hurtMe(5,"' + A + '");0'); await till(b, `pointsOf("${A}",F.get("${A}"))>0`);
    check('dom', 'a frag at a car', await points(b, A) === 15, await points(b, A));
  },
  async rush({ A, B, a, b, put, points, same }) { // b charges a car, a is in the way
    const mine = `G.c.find(e=>e.who==='${B}')`, car = async () => { await till(a, 'G.c.length>0'); return JSON.parse(await a.hq('JSON.stringify({i:G.c[0].i,...STALLS[G.c[0].i]})')); }, z = await car();
    await till(b, `G.c.some(e=>e.i===${z.i})`); await put(b, z.x + z.w + .5, z.y, z.z); await b.hq('press(bind.use);0');
    check('rush', 'the key plugs you in', await till(b, `me.plug&&!!${mine}`)); check('rush', 'the power rises', await till(b, `${mine}?.v>.8`)); check('rush', 'and is what the weaker of the two can do', await b.hq(`flow(me,${mine})<=Math.min(mod(me).kw,curve(STALLS[${z.i}].car,${mine}.q))+1e-6&&flow({m:3},${mine})===curve(STALLS[${z.i}].car,${mine}.q)`));
    await put(a, z.x - z.w - .5, z.y, z.z); await a.hq('press(bind.use);0');
    check('rush', 'a car takes one plug only', !await a.hq('!!me.plug') && await a.hq(`G.c.find(e=>e.i===${z.i}).who==='${B}'`));
    await b.hq('hurtMe(5,"' + A + '");0'); check('rush', 'a hit takes the power away', await till(b, `${mine}?.v<.1`), 'power ' + await b.hq(`${mine}?.v`));
    check('rush', 'and it comes back', await till(b, `${mine}?.v>.5`));
    await b.hq('touchFire=true;0'); check('rush', 'who shoots is no longer plugged in', await till(b, '!me.plug')); await b.hq('touchFire=false;0');
    check('rush', 'and the car is free again', await till(a, `G.c.every(e=>!e.who)`));
    await b.hq('press(bind.use);0'); await till(a, `${mine}?.v>.2`); await a.hq(`{const e=${mine};e.q=Math.max(e.q,.74)}0`);
    check('rush', 'a full car is done', await till(b, `!G.c.some(e=>e.i===${z.i})&&!me.plug`)); await a.sleep(300);
    const p = await points(b, B), kwh = +await a.hq('G.s[team(who("' + B + '"))]'); check('rush', 'points for the power and for the full car', Math.abs(p - kwh / 4 - 10) < 2, p + ' points, ' + Math.round(kwh) + ' kWh');
    await same();
    const y = await car(); await till(b, `G.c.some(e=>e.i===${y.i})`); await put(b, y.x + y.w + .5, y.y, y.z); await b.hq('press(bind.use);0'); await till(a, `!!${mine}`);
    const was = await points(a, A); await b.hq('me.hp=1;hurtMe(5,"' + A + '");0'); check('rush', 'a frag at a car', await till(a, `pointsOf("${A}",me)===${was + 15}`), was + ' -> ' + await points(a, A));
    await put(b, y.x + y.w + .5, y.y, y.z); await b.hq('me.hp=100;press(bind.use);0'); await till(a, `!!${mine}`); await put(b, y.x + y.w + 6, y.y, y.z);
    check('rush', 'the cable is only so long', await till(b, '!me.plug') && await till(a, `!${mine}`));
  },
  async race({ A, B, a, b, put, same }) { // every frag is the next weapon, on both pages
    const L = JSON.parse(await a.hq('JSON.stringify(versions())')), n = L.length; check('race', 'both pages have the same versions', L.join() === (JSON.parse(await b.hq('JSON.stringify(versions())'))).join(), n + ' versions');
    const has = (p, v) => p.hq(`me.w===${L[v]}&&me.own.every((o,w)=>o===(w===${L[v]}))`), frag = async with_ => { await put(b, 3, 0, 20); await b.hq(`me.hp=1;why=${with_};hurtMe(50,"${A}");0`); };
    check('race', 'never two of one type behind each other', await a.hq('versions().every((w,i,L)=>!i||typeOf(w)!==typeOf(L[i-1]))'));
    check('race', 'it begins with the first, and with nothing else', await has(a, 0) && await has(b, 0));
    await frag(L[0]); check('race', 'a frag brings the next weapon', await till(a, 'me.k===1') && await till(a, `me.w===${L[1]}`) && await has(a, 1)); check('race', 'and the other page sees it', await till(b, `F.get('${A}').w===${L[1]}`));
    await b.hq('me.k=3;0'); await till(b, `me.w===${L[3]}`); await frag('WHIP'); check('race', 'a melee weapon sets back by one', await b.hq('me.k') === 2 && await till(a, 'me.k===2') && await till(a, `F.get('${B}').k===2`));
    await same(); await a.hq(`me.k=${n - 1};0`); await till(a, `me.w===${L[n - 1]}`); await frag(L[n - 1]); check('race', 'the last one wins', await till(a, "winner==='You win'") && await till(b, "/ wins$/.test(winner)"), await b.hq('winner'));
  },
  async ctf({ B, b, put, points, same }) {
    const t = +await b.hq('team(me)'), at = async i => JSON.parse(await b.hq(`JSON.stringify([FLAGS[${i}].x,FLAGS[${i}].y,FLAGS[${i}].z])`)), there = await at(1 - t), home = await at(t);
    await put(b, ...there); check('ctf', 'takes the generator', await till(b, `G.f[${1 - t}].who===myId`)); check('ctf', 'points for that', await till(b, `pointsOf(myId,me)===10`), await points(b, B));
    await put(b, ...home); check('ctf', 'brings it home', await till(b, `G.s[${t}]===1`)); check('ctf', 'points for that', await till(b, `pointsOf(myId,me)===60`), await points(b, B));
    await same();
  },
  async night({ A, B, a, b, put, points, same }) { // b charges, a falls and comes back, both are plugged into the last car
    await a.hq('spawnZombie=()=>{};0'); const car = async i => { await till(a, 'G.c.length>0'); return JSON.parse(await a.hq(`{const e=G.c[${i}],z=STALLS[e.i],p=bySide(z);JSON.stringify({i:e.i,x:p.x,y:p.y,z:p.z})}`)); };
    check('night', 'both see the same night', await till(b, 'G.v.n===1&&G.v.left>3') && await a.hq('G.v.left') === await b.hq('G.v.left'), 'cars ' + await a.hq('G.v.left'));
    const z = await car(0); await till(b, `G.c.some(e=>e.i===${z.i})`); await put(b, z.x, z.y, z.z); await b.hq('press(bind.use);0');
    check('night', 'the key plugs you in', await till(b, `me.plug&&G.c.some(e=>e.who==='${B}'&&e.v>.3)`));
    await a.hq('me.inv=0;hurtMe(1e4,"bot10");0'); await b.sleep(2600); check('night', 'who falls stays down', !await a.hq('me.al') && await b.hq(`!F.get('${A}').al`)); check('night', 'and the night goes on', await a.hq('!winner'));
    await a.hq(`{const e=G.c.find(e=>e.i===${z.i});e.q=.77}0`); check('night', 'a full car counts, on both pages', await till(b, 'G.s[0]===1') && await a.hq('G.s[0]===1')); check('night', 'and brings the fallen back', await till(a, '!!me.al', 5) && await till(b, `!!F.get('${A}').al`, 5));
    check('night', 'points for the power and for the full car', await points(b, B) > 10, await points(b, B)); await same();
    await till(a, 'G.c.length>0'); const y = await car(0); // a thief at the next car
    await a.hq(`{const e=G.c.find(e=>e.i===${y.i});e.q=.5;F.set('bot10',{bot:true,name:'',c:4,m:4,x:${y.x},y:${y.y},z:${y.z},vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:60,hp0:60,al:1,w:0,k:0,ds:0,by:'',inv:0,cool:99,ground:true,rd:round,mal:0,malT:0,pace:.8,thief:true})}0`);
    check('night', 'a thief takes power out of a car', await till(a, `G.c.find(e=>e.i===${y.i})?.q<.47`)); check('night', 'and the other page sees it at work', await till(b, `suckedBy(G.c.find(e=>e.i===${y.i})).length===1`));
    await a.hq(`G.c.find(e=>e.i===${y.i}).q=.004;0`); check('night', 'an empty car is lost, and the thief has grown', await till(b, `F.get('bot10')?.m===5&&!G.c.some(e=>e.i===${y.i})`)); await a.hq("drop('bot10');0");
    await a.hq('G.s[0]=G.v.left-1;G.c=[];G.next=0;0'); await till(b, 'lastCar()&&G.c.length===1'); const l = await car(0), w = JSON.parse(await a.hq(`JSON.stringify(STALLS[${l.i}])`));
    await put(b, l.x, l.y, l.z); await b.hq('press(bind.use);0'); await till(a, `G.c[0]?.who==='${B}'&&G.c[0].v>.9`); const alone = await a.hq('G.c[0].q'); await a.sleep(1000); const one = await a.hq('G.c[0].q') - alone;
    await put(a, l.x, l.y, l.z); await a.hq('press(bind.use);0'); check('night', 'the last car takes a second plug', await till(a, '!!me.plug&&helps(myId,G.c[0])') && await till(b, `helps('${A}',G.c[0])`)); const two0 = await a.hq('G.c[0].q'); await a.sleep(1000); const two = await a.hq('G.c[0].q') - two0;
    check('night', 'and fills faster', two > one * 1.4, one.toFixed(4) + ' -> ' + two.toFixed(4) + ' a second'); await a.hq('G.c[0].q=.795;0');
    check('night', 'then the night is won, on both pages', await till(a, "/^All /.test(winner)") && await till(b, "/^All /.test(winner)"), await b.hq('winner'));
  },
  async zom({ A, B, a, b, points, same }) { // a small and a big Tesla, each hurt by both
    await a.hq('G.v.n=6;G.v.t=0;G.v.left=0;G.v.in=99;for(const i of [10,11]){F.set("bot"+i,{bot:true,name:"",c:4,m:i===10?4:5,x:9,y:0,z:-26,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:i===10?100:500,hp0:100,al:1,w:0,k:0,ds:0,by:"",inv:0,cool:99,ground:true,rd:round,mal:1,malT:99,pace:0})}0');
    const unit = +await a.hq('(42+level(6)*11)/10');
    const share = JSON.parse(await a.hq(`hurtBot(F.get("bot10"),"bot10",60,"${A}");hurtBot(F.get("bot10"),"bot10",400,"${B}");hurtBot(F.get("bot11"),"bot11",400,"${A}");hurtBot(F.get("bot11"),"bot11",400,"${B}");JSON.stringify([pointsOf("${A}",me),pointsOf("${B}",{})])`));
    const wantA = Math.floor((60 + 400 * 1.2) / unit + 1e-6), wantB = Math.floor((40 + 100 * 1.2) / unit + 1e-6);
    check('zom', 'everybody gets their share, not only the last shot', share[0] === wantA && share[1] === wantB, [share[0], wantA, share[1], wantB].join(' '));
    check('zom', 'points for living through a wave', await till(b, `pointsOf("${B}",me)===${wantB + 20}`), wantB + ' -> ' + await points(b, B)); await same();
  },
};

const todo = Object.keys(TESTS).filter(m => process.argv.length < 3 || process.argv.includes(m)), run = async mode => {
  let [a, b] = await Promise.all([0, 1].map(() => open(srv.url + '#pts' + mode, { width: 480, height: 270 })));
  try {
    for (const p of [a, b]) await p.hq('muted=true;chooseBots(1,1);R3.render=()=>{};0');
    await a.hq(`switchTo('${mode}');start(-1);0`); check(mode, 'the menu of the other one shows this game', await till(b, `MODE==='${mode}'&&ahead!==null`)); await b.hq('start(-1);0'); // two who start at the same moment agree on one of their two maps
    // a is the page that runs the match, and that can be either: one that stalls while it loads hands the match over. So wait until one of them has run it for a second
    let settled = 0;
    for (let i = 0; i < 200 && settled < 10; i++) { const [x, y] = [await a.hq('host'), await b.hq('host')]; if (y && !x) [a, b] = [b, a]; settled = x && !y ? settled + 1 : 0; await a.sleep(100); }
    const A = await a.hq('myId'), B = await b.hq('myId');
    check(mode, 'one of them runs the match', settled === 10); check(mode, 'they see each other', await till(a, `F.has('${B}')`) && await till(b, `F.has('${A}')`));
    const points = async (p, id) => +await p.hq(`pointsOf('${id}',who('${id}'))`);
    const put = (p, x, y, z) => p.hq(`if(!me.al)spawnMe();Object.assign(me,{x:${x},y:${y},z:${z},vx:0,vy:0,vz:0,al:1,inv:0,ground:true});0`);
    const same = async () => { let x = ''; for (let i = 0; i < 40; i++) { x = [await points(a, A), await points(b, A), await points(a, B), await points(b, B)].join(' '); const v = x.split(' '); if (v[0] === v[1] && v[2] === v[3]) return check(mode, 'both pages show the same', true, x); await a.sleep(100); } check(mode, 'both pages show the same', false, x); };
    await TESTS[mode]({ A, B, a, b, put, points, same });
    check(mode, 'the table has them', (mode === 'race' ? /Version/ : mode === 'night' ? /Night shift/ : /Points/).test(await b.hq('scoresOn=true;hud(0);$("score").textContent')));
    for (const p of [a, b]) check(mode, 'no errors', !p.errors.length, p.errors.slice(0, 2).join(' ').slice(0, 300));
  } catch (e) { check(mode, 'ran through', false, e.stack.slice(0, 300)); } finally { await a.close(); await b.close(); }
};
await Promise.all([0, 1, 2].map(async () => { for (let m; (m = todo.shift());) await run(m); }));
await srv.stop();
console.log(bad ? bad + ' BAD' : 'All good.'); process.exit(bad ? 1 : 0);
