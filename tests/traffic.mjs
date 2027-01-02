// The traffic of a map over half an hour: no car may ever touch another one or anything that stands there, nobody may end up inside a car, and cars
// and traffic lights have to agree.
//   node tests/traffic.mjs            every map with traffic
//   node tests/traffic.mjs city       only this one
import { open, serve } from './browser.mjs';

const server = await serve(), page = await open(server.url + '#test', { width: 320, height: 200 });
await page.ev('(()=>{let t=1e4;performance.now=()=>t;globalThis.pass=ms=>{t+=ms};const next=requestAnimationFrame;globalThis.requestAnimationFrame=()=>0;return new Promise(r=>next(r))})()'); // after this the clock only moves when it is told to
let bad = 0;
try {
  const maps = process.argv[2]?.split(',') ?? JSON.parse(await page.hq('JSON.stringify(Object.keys(MAPS).filter((k,i,L)=>MAPS[k]().traffic&&L.findIndex(q=>MAPS[q]===MAPS[k])===i))'));
  for (const m of maps) {
    const r = JSON.parse(await page.hq(`(()=>{
      R3.render=()=>{};muted=true;if(MODE!=='${m}')switchTo('${m}');fill=0;
      const cars=MAP.traffic.cars,L=new Set,place=(c,p)=>{const a=c.q.back?p-c.l:c.dir>0?p-c.l:p;return c.q.x?[a,c.q.at-c.w/2,c.l,c.w]:[c.q.at-c.w/2,a,c.w,c.l]},hit=(a,b,g)=>a[0]<b[0]+b[2]+g&&b[0]<a[0]+a[2]+g&&a[1]<b[1]+b[3]+g&&b[1]<a[1]+a[3]+g;
      let most=0,fast=0,was=new Map;
      for(let t=5e6;t<5e6+1800;t+=.1){const on=[];for(const c of cars){const p=rideAt(c,t);if(p===undefined){was.delete(c);continue}const q=was.get(c);if(q!==undefined&&Math.abs(p-q)<3)fast=Math.max(fast,Math.abs(p-q)/.1);was.set(c,p);on.push([c,place(c,p)])}
        most=Math.max(most,on.filter(([,b])=>b[0]<SX&&b[0]+b[2]>-SX&&b[1]<SZ&&b[1]+b[3]>-SZ).length);
        on.forEach(([c,b],i)=>{for(const [d,e] of on.slice(i+1))if(c.box[1]===d.box[1]&&hit(b,e,.3))L.add('car of lane '+c.n+' touches one of lane '+d.n+' near '+b.slice(0,2).map(Math.round));
          for(const s of BOX)if(s[1]<c.box[4]&&s[4]>c.box[1]+.05&&hit(b,[s[0],s[2],s[3],s[5]],.1))L.add('car of lane '+c.n+' touches '+(s[6]||'a box')+' at '+s[0]+','+s[2])})}
      // the lights of a town: nobody passes one that is red, and nobody brakes in front of one that is green
      if(MAP.look.at==='streets')for(const c of cars){const line=c.q.stops.filter(v=>Math.abs(v)<SX-3),lamp=c.q.x?1:0;let a,v=0;for(let t=5e6;t<5e6+1800;t+=.05){const p=rideAt(c,t),w=p===undefined||a===undefined||Math.abs(p-a)>3?0:Math.abs(p-a)/.05;
        if(w&&Math.abs(p)<SX){const s=lampAt(lamp,t);if(!s&&line.some(l=>(p-l)*c.dir>.4&&(a-l)*c.dir<=.4))L.add('car of lane '+c.n+' drives through a red light');if(s===2&&w<v-.02)L.add('car of lane '+c.n+' brakes although the light is green')}a=p;v=w}}
      // people who stand in the road
      let stuck=0,worst=0;const real=wall(),o={m:1,c:0,hp:100,al:1,inv:0,yaw:0,pitch:0,own:[],ammo:[],vx:0,vy:0,vz:0};
      for(let k=0;k<60;k++){const c=cars[k*7%cars.length];let x,z;if(c.q.x){x=(k%9-4)/4*(SX-1);z=c.q.at+(k%3-1)*.8}else{z=(k%9-4)/4*(SZ-1);x=c.q.at+(k%3-1)*.8}if(overlap(x,0,z))continue;Object.assign(o,{x,y:0,z,vx:0,vy:0,vz:0,ground:true,abT:0,fly:false});
        for(let i=0;i<1800;i++){pass(1000/60);runTraffic(1/60);const a=o.x,b=o.z;move(o,1/60,0,0,false);worst=Math.max(worst,Math.hypot(o.x-a,o.z-b));if(overlap(o.x,o.y,o.z))stuck++}}
      return JSON.stringify({L:[...L],n:cars.length,most,fast,stuck,worst})})()`));
    if (r.stuck > 20) r.L.push('people are inside something for ' + r.stuck + ' frames');
    if (r.worst > 1.9) r.L.push('somebody is moved by ' + r.worst.toFixed(2) + ' m in one frame');
    console.log(m.padEnd(6) + (r.L.length ? r.L.length + ' faults\n   ' + r.L.join('\n   ') : 'ok') + `   (${r.most} cars at once, up to ${r.fast.toFixed(1)} m/s, inside something for ${r.stuck} frames, moved by ${r.worst.toFixed(2)} m at most)`);
    bad += r.L.length;
  }
  for (const e of page.errors) { bad++; console.log('ERROR ' + e.slice(0, 300)); }
} finally { await page.close(); await server.stop(); }
console.log(bad ? bad + ' PROBLEMS' : 'All good');
process.exit(bad ? 1 : 0);
