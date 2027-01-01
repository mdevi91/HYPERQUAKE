// How long a picture takes, drawn by the graphics chip, and what is still missing in warm().
//   node tests/speed.mjs dm,zom        these maps, or dm alone
// Run it alone and compare it with the version before: whatever else runs on the computer is in the numbers.
import { open, serve } from './browser.mjs';

const maps = (process.argv[2] ?? 'dm').split(','), server = await serve(), page = await open(server.url + '#test', { width: 1920, height: 1080, gpu: true });
let bad = 0;
try {
  // pictures are made and time passes when this script says so
  await page.ev('(()=>{let t=1e4;globalThis.real=performance.now.bind(performance);performance.now=()=>t;globalThis.pass=ms=>{t+=ms};const next=requestAnimationFrame;globalThis.requestAnimationFrame=()=>0;return new Promise(r=>next(r))})()');
  for (const m of maps) {
    const r = JSON.parse(await page.hq(`(async()=>{
      muted=true;if(MODE!=='${m}')switchTo('${m}');fill=0;start(0);next(round+1);lead();$('menu').hidden=true;$('hud').hidden=false;locked=true;
      const real0={step,hostStep},g=R3.getContext(),px=new Uint8Array(4),rest=()=>new Promise(r=>setTimeout(r,0)),L=[];
      const picture=()=>{pass(1000/60);quality=1;slow=0;const t=real();frame();const c=real();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return[real()-t,c-t]}; // reading a pixel waits until the picture is ready
      step=()=>{};hostStep=()=>{};
      for(const s of SPAWNS.slice(0,6))for(const yaw of [0,1.57,3.14,4.71]){const x=s[0]+.5,z=s[1]+.5,y=s[2]??topAt(x,z);Object.assign(me,{x,y,z,eye:y+1.6,yaw,pitch:-.05,vx:0,vy:0,vz:0,al:1,hp:100,inv:0,cool:9,ground:true});
        const T=[];for(let i=0;i<9;i++)T.push(picture());const k=T.slice(3).sort((a,b)=>a[0]-b[0])[2];L.push([...k,R3.info.render.calls,R3.info.render.triangles]);await rest()}
      const by=(i,p)=>L.map(l=>l[i]).sort((a,b)=>a-b)[Math.floor((L.length-1)*p)];
      // every weapon and its second attack in a fight with bots: which materials get a program only now?
      step=real0.step;hostStep=real0.hostStep;fill=5;next(round+1);
      const had=new Set,late=[],P=[],draws=R3.render;let n=0;
      for(let w=0;w<GUNS.length;w++)for(let i=0;i<90;i++){
        if(!me.al)spawnMe();me.hp=100;me.own[w]=true;me.ammo[w]=99;if(!i){me.w=w;me.cool=0}trig=i<50;touchAlt=i>=60;
        const o=[...F.values()].filter(o=>o.al).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0];if(o){me.yaw=Math.atan2(me.x-o.x,me.z-o.z);me.pitch=0}
        if(i%3){R3.render=()=>{};pass(1000/60);frame();R3.render=draws}else P.push(picture()[0]);
        for(const p of R3.info.programs)if(!had.has(p.cacheKey)){had.add(p.cacheKey);if(n>3){let who=p.name;scene.traverse(o=>{for(const a of [].concat(o.material||[]))if(R3.properties.get(a)?.currentProgram===p)who=o.type+' with '+a.type+(a.map?', map':'')+(a.fog===false?', no fog':'')+(a.vertexColors?', vertex colours':'')+(a.alphaTest?', alphaTest':'')+', side '+a.side});late.push(GUNS[w].n+': '+who)}}
        if(++n%30===0)await rest()}
      trig=touchAlt=false;
      P.sort((a,b)=>a-b);
      return JSON.stringify({view:by(0,.5),worst:by(0,1),script:by(1,.5),calls:by(2,1),tri:by(3,1),fight:P[P.length>>1],p99:P[Math.floor(P.length*.99)],late})})()`));
    console.log(`${m.padEnd(6)} standing ${r.view.toFixed(1)} ms, worst view ${r.worst.toFixed(1)}, script ${r.script.toFixed(1)} | up to ${r.calls} things drawn one by one, ${Math.round(r.tri / 1000)}k triangles | fight ${r.fight.toFixed(1)}, slowest hundredth ${r.p99.toFixed(1)}`);
    if (r.late.length) { bad = 1; console.log('       missing in warm(): ' + r.late.join(' / ')); }
  }
} catch (e) { bad = 1; console.log('stopped:', e.message); } finally { await page.close(); await server.stop(); }
if (page.errors.length) { bad = 1; console.log('errors:', [...new Set(page.errors)].slice(0, 5)); }
process.exit(bad);
