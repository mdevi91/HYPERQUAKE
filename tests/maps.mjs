// Does everything stand where it belongs? Cars inside their bays, nothing inside something else, no trees on the road, no sign half in a wall, room around every generator,
// and ground wherever the picture shows some.
//   node tests/maps.mjs            every map
//   node tests/maps.mjs dm,alp     only these
import { open, serve } from './browser.mjs';

const server = await serve(), page = await open(server.url + '#test', { width: 320, height: 200 });
let bad = 0;
try {
  const maps = process.argv[2]?.split(',') ?? JSON.parse(await page.hq('JSON.stringify(Object.keys(MAPS).filter((k,i,L)=>L.findIndex(q=>MAPS[q]===MAPS[k])===i))'));
  for (const m of maps) {
    const found = JSON.parse(await page.hq(`(()=>{
      globalThis.RENDER??=R3.render.bind(R3);R3.render=()=>{};muted=true;if(MODE!=='${m}')switchTo('${m}');fill=0;
      const no=v=>+v.toFixed(2),name=b=>(b[6]||'box')+' at '+[b[0],b[2]].map(no),base=b=>b[7]??b[1],L=[];
      const both=(a,b,e=.02)=>Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])>e&&Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])>e,flat=b=>[b[0],b[2],b[3],b[5]];
      const gap=(b,x,z)=>Math.hypot(x-Math.max(b[0],Math.min(x,b[0]+b[3])),z-Math.max(b[2],Math.min(z,b[2]+b[5])));
      // vehicles and containers inside something
      const solid=['car','ecar','van','truck','cab','ev','cont'];
      BOX.forEach((a,i)=>BOX.slice(i+1).forEach(b=>{if((solid.includes(a[6])||solid.includes(b[6]))&&both(flat(a),flat(b))&&Math.min(a[4],b[4])-Math.max(base(a),base(b))>.02)L.push(name(a)+' is inside '+name(b))}));
      // bays: [x, z, width, depth], every single one, on both halves
      const turn=([x,z,w,d])=>[-x-w,-z-d,w,d],all=l=>MAP.solo&&!MAP.half?.length?l:[...l,...l.map(turn)];
      const rows=all((MAP.bays||[]).map(([x,z,n,,t])=>t?[x,z,6,n*3]:[x,z,n*3,6])),bays=all((MAP.bays||[]).flatMap(([x,z,n,,t])=>Array.from({length:n},(_,i)=>t?[x,z+i*3,6,3]:[x+i*3,z,3,6]))),loads=all(MAP.loads||[]);
      [...rows,...loads].forEach((a,i,l)=>{for(const b of l.slice(i+1))if(both(a,b,.1))L.push('bays at '+a.slice(0,2).map(no)+' overlap those at '+b.slice(0,2).map(no));
        for(const b of BOX)if(base(b)<.3&&!solid.includes(b[6])&&both(a,flat(b)))L.push(name(b)+' stands in the bays at '+a.slice(0,2).map(no))});
      if(rows.length>2)for(const b of BOX)if(['car','ecar','van'].includes(b[6])&&base(b)<.3){const f=flat(b),inside=q=>f[0]>=q[0]-.05&&f[1]>=q[1]-.05&&f[0]+f[2]<=q[0]+q[2]+.05&&f[1]+f[3]<=q[1]+q[3]+.05,middle=q=>Math.abs(q[2]<q[3]?f[0]+f[2]/2-q[0]-q[2]/2:f[1]+f[3]/2-q[1]-q[3]/2)<.3;
        if(![...bays,...loads].some(q=>inside(q)&&middle(q)))L.push(name(b)+' is not parked inside its lines')}
      // what lies on the ground: signs of weapons, packs, jump pads
      const round=[...ITEMS.map(i=>[i.k>=0?'the sign of '+KINDS[i.k]:'the pack '+i.t,i.x,i.y||0,i.z,i.k>=0?1.05:.35]),...PADS.map(p=>['the jump pad',p.x,p.y||0,p.z,1.1])];
      round.forEach((d,i)=>{const at=d[0]+' at '+[d[1],d[3]].map(no);for(const b of BOX)if(base(b)<d[2]+.6&&b[4]>d[2]+.06&&gap(b,d[1],d[3])<d[4]-.06)L.push(at+' is half inside '+name(b));
        if(!LAB)for(const e of round.slice(i+1))if(Math.abs(e[2]-d[2])<1&&Math.hypot(e[1]-d[1],e[3]-d[3])<(d[4]+e[4])*.95)L.push(at+' overlaps '+e[0]);
        if(d[2]>.1)for(let a=0;a<6.28;a+=.4)if(topUnder(d[1]+Math.cos(a)*(d[4]-.15),d[3]+Math.sin(a)*(d[4]-.15),d[2]+.3)<d[2]-.06){L.push(at+' hangs over the edge of what it stands on');break}
        if(MAP.land&&!MAP.floors&&d[4]!==1.1)for(let a=0;a<6.28;a+=.4)if(MAP.wet(d[1]+Math.cos(a)*(d[4]-.1),d[3]+Math.sin(a)*(d[4]-.1),0)){L.push(at+' hangs over the edge');break}});
      // the generators and the cars to charge: room to walk up to them
      for(const f of FLAGS)for(const b of BOX)if(base(b)<f.y+2&&b[4]>f.y+.06&&gap(b,f.x,f.z)<1.5)L.push('the generator at '+[f.x,f.z].map(no)+' is inside '+name(b));
      // ground to see but not to stand on: a picture straight down from ankle height, compared with MAP.wet
      if(MAP.land){const U=2,w=SX*2*U,h=SZ*2*U,c=new THREE.OrthographicCamera(-SX,SX,SZ,-SZ,0,20);c.position.set(0,.22,0);c.up.set(0,0,-1);c.lookAt(0,-1,0);c.updateMatrixWorld();scene.updateMatrixWorld(true);
        const show=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float y;void main(){vec4 p=modelMatrix*vec4(position,1.);y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y>-.5?1.:0.,0.,1.,1.);}'}),to=new THREE.WebGLRenderTarget(w,h),off=[],back=scene.background;
        scene.traverse(o=>{if(o.visible&&(o.isSprite||o.isPoints||o.isInstancedMesh||o.isLine||o.material?.transparent)){o.visible=false;off.push(o)}});scene.background=null;scene.overrideMaterial=show;
        R3.setRenderTarget(to);R3.setClearColor(0,0);R3.clear();RENDER(scene,c);const px=new Uint8Array(w*h*4);R3.readRenderTargetPixels(to,0,0,w,h,px);R3.setRenderTarget(null);scene.overrideMaterial=null;scene.background=back;off.forEach(o=>o.visible=true);to.dispose();
        let n=0,at;for(let z=0;z<h;z++)for(let x=0;x<w;x++){const X=(x+.5)/U-SX,Z=(z+.5)/U-SZ;if(px[((h-1-z)*w+x)*4]&&MAP.wet(X,Z)&&!boxesAt(X,Z).some(b=>X>b[0]&&X<b[0]+b[3]&&Z>b[2]&&Z<b[2]+b[5]&&b[4]>.3)){n++;at??=[X,Z]}}
        if(n>4)L.push('people fall through '+no(n/U/U)+' m2 of ground, the first at '+at.map(no))}
      // the town: nothing that grows or gives light on the carriageway
      if(MAP.town){const from=(x,z,[a,b],[c,d])=>{const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));return Math.hypot(x-a-u*t,z-b-v*t)};
        for(const b of BOX)if(b[6]==='tree'||b[6]==='lamp')for(const [p,w] of ROADS)for(let i=1;i<p.length;i++)if(from(b[0]+b[3]/2,b[2]+b[5]/2,p[i-1],p[i])<w/2+(b[6]==='tree'?1:0)){L.push(name(b)+' stands on the road');break}}
      return JSON.stringify([...new Set(L)])})()`));
    console.log(m.padEnd(6) + (found.length ? found.length + ' things out of place\n   ' + found.join('\n   ') : 'ok'));
    bad += found.length;
  }
  for (const e of page.errors) { bad++; console.log('ERROR ' + e.slice(0, 300)); }
} finally { await page.close(); await server.stop(); }
console.log(bad ? bad + ' PROBLEMS' : 'All good');
process.exit(bad ? 1 : 0);
