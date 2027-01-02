// Does everything stand where it belongs? Cars inside their bays, nothing inside something else, no trees on the road, no sign half in a wall, nothing solid that cannot be seen, room around every generator, jump pads that reach their target,
// and ground wherever the picture shows some.
//   node tests/maps.mjs            every map
//   node tests/maps.mjs dm,alp     only these
import { open, serve } from './browser.mjs';

const server = await serve(), pages = await Promise.all([0, 1, 2].map(i => open(server.url + '#test' + i, { width: 320, height: 200 }))); // three at once
let bad = 0;
try {
  const maps = process.argv[2]?.split(',') ?? JSON.parse(await pages[0].hq('JSON.stringify(Object.keys(MAPS).filter((k,i,L)=>L.findIndex(q=>MAPS[q]===MAPS[k])===i&&MODES[k].as!=="night"))'));
  await Promise.all(pages.map(async page => { for (let m; (m = maps.shift());) {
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
      // everything solid can be seen: looked at from half a metre away, from all four sides, at 49 points each, so that the bars of a mast are hit too. If every look goes through, nobody can see it. What is lower than a metre is left out: a girder is mostly air
      const V=new THREE.Vector3,at=new Map;scene.updateMatrixWorld(true);scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.visible||o.material.colorWrite===false)return;const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count;
        for(let i=0;i+2<n;i+=3){const t=[];for(let j=0;j<3;j++){V.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);t.push(V.x,V.y,V.z)}const a=Math.min(t[0],t[3],t[6]),b=Math.max(t[0],t[3],t[6]),c=Math.min(t[2],t[5],t[8]),d=Math.max(t[2],t[5],t[8]);if(b-a>SX*2||d-c>SZ*2)continue;
          for(let i=Math.floor(a/2);i<=Math.floor(b/2);i++)for(let j=Math.floor(c/2);j<=Math.floor(d/2);j++){const k=i+' '+j;at.has(k)?at.get(k).push(t):at.set(k,[t])}}});
      const look=(x,y,z,dx,dz,far)=>{for(let s=0;s<=far+1;s+=1)for(const t of at.get(Math.floor((x+dx*Math.min(s,far))/2)+' '+Math.floor((z+dz*Math.min(s,far))/2))||[]){const e=[t[3]-t[0],t[4]-t[1],t[5]-t[2]],f=[t[6]-t[0],t[7]-t[1],t[8]-t[2]],P=[-dz*f[1],dz*f[0]-dx*f[2],dx*f[1]],D=e[0]*P[0]+e[1]*P[1]+e[2]*P[2];if(Math.abs(D)<1e-9)continue;
        const q=[x-t[0],y-t[1],z-t[2]],u=(q[0]*P[0]+q[1]*P[1]+q[2]*P[2])/D;if(u<0||u>1)continue;const Q=[q[1]*e[2]-q[2]*e[1],q[2]*e[0]-q[0]*e[2],q[0]*e[1]-q[1]*e[0]],v=(dx*Q[0]+dz*Q[2])/D;if(v<0||u+v>1)continue;const d=(f[0]*Q[0]+f[1]*Q[1]+f[2]*Q[2])/D;if(d>0&&d<=far)return true}return false};
      for(const b of BOX){if(b[6]==='ride'||b[6]==='unseen')continue;let n=0,seen=0;const lo=base(b),h=b[4]-lo;if(h<1)continue;
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const q of [.23,.31,.42,.5,.57,.66,.74])for(const e of [.06,.2,.35,.5,.65,.8,.94]){const x=dx?dx>0?b[0]-.5:b[0]+b[3]+.5:b[0]+b[3]*e,z=dz?dz>0?b[2]-.5:b[2]+b[5]+.5:b[2]+b[5]*e,y=lo+h*q;
          if(Math.abs(x)>SX||Math.abs(z)>SZ||BOX.some(c=>c!==b&&x>c[0]-.5*Math.abs(dx)&&x<c[0]+c[3]+.5*Math.abs(dx)&&z>c[2]-.5*Math.abs(dz)&&z<c[2]+c[5]+.5*Math.abs(dz)&&y>base(c)&&y<c[4]))continue;n++;if(look(x,y,z,dx,dz,.5+Math.min((dx?b[3]:b[5])/2+.05,1.5)))seen++}
        if(n>2&&!seen)L.push(name(b)+', '+no(lo)+' m up, is solid but cannot be seen')}
      // the picture in the menu: its camera stays below a roof, and out of everything solid
      {const c=new THREE.PerspectiveCamera,was=camera;camera=c;let bad=0,high=0;for(let i=0;i<200;i++){fly(i*1.1);const {x,y,z}=c.position;if(y>ROOF)high++;else if(BOX.some(b=>b[6]!=='unseen'&&x>b[0]-.1&&x<b[0]+b[3]+.1&&z>b[2]-.1&&z<b[2]+b[5]+.1&&y>b[1]-.1&&y<b[4]+.1))bad++}camera=was;
        if(high)L.push('the menu shows the roof from above, '+Math.round(high/2)+' % of the time');if(bad>10)L.push('the camera of the menu is inside something, '+Math.round(bad/2)+' % of the time')}
      // the generators and the cars to charge: room to walk up to them
      for(const f of FLAGS)for(const b of BOX)if(base(b)<f.y+2&&b[4]>f.y+.06&&gap(b,f.x,f.z)<1.5)L.push('the generator at '+[f.x,f.z].map(no)+' is inside '+name(b));
      // whoever starts stands on something and in nothing, and from there every weapon and pack can be walked to, which is what the bots do
      const stand=s=>MAP.floors?topUnder(s[0]+.5,s[1]+.5,s[2],R):topAt(s[0]+.5,s[1]+.5); // as place() does it
      for(const s of SPAWNS){const x=s[0]+.5,z=s[1]+.5,b=overlap(x,stand(s)+.02,z);if(b)L.push('the start at '+[x,z].map(no)+' is inside '+name(b))}
      for(const i of ITEMS){if(i.air)continue;const d=route(i.x,i.z,HT,i.y||0),s=SPAWNS.filter(s=>d[spot(s[0]+.5,s[1]+.5,stand(s))]>=9999);if(s.length)L.push('no way for bots from '+s.length+' of '+SPAWNS.length+' starts to '+(i.k>=0?'the sign of '+KINDS[i.k]:'the pack '+i.t)+' at '+[i.x,i.y||0,i.z].map(no))}
      // no tree grows through a rock, a roof or a wall. wide: how far its crown reaches at this height above its foot, as firArt() draws it
      const wide=(h,larch)=>{let r=h<4?.3:0;for(let i=0;i<4;i++){const up=h-2.8-i*1.4;if(up>=0&&up<2.3)r=Math.max(r,(1.75-i*.36)*(larch?.9:1)*(1-up/2.3))}return r};
      for(const b of BOX)if(b[6]==='fir'||b[6]==='larch'){const x=b[0]+b[3]/2,z=b[2]+b[5]/2,y=base(b);
        for(const c of BOX){if(c===b||c[4]<y+.3||gap(c,x,z)>1.75)continue;let r=0;for(let h=Math.max(.1,base(c)-y);h<Math.min(8,c[4]-y);h+=.1)r=Math.max(r,wide(h,b[6]==='larch'));if(gap(c,x,z)<r-.12)L.push(name(b)+' grows through '+name(c))}}
      // ground to see but not to stand on: a picture straight down from ankle height, compared with MAP.wet
      if(MAP.land){const U=2,w=SX*2*U,h=SZ*2*U,c=new THREE.OrthographicCamera(-SX,SX,SZ,-SZ,0,20);c.position.set(0,.22,0);c.up.set(0,0,-1);c.lookAt(0,-1,0);c.updateMatrixWorld();scene.updateMatrixWorld(true);
        const show=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float y;void main(){vec4 p=modelMatrix*vec4(position,1.);y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y>-.5?1.:0.,0.,1.,1.);}'}),to=new THREE.WebGLRenderTarget(w,h),off=[],back=scene.background;
        scene.traverse(o=>{if(o.visible&&(o.isSprite||o.isPoints||o.isInstancedMesh||o.isLine||o.material?.transparent)){o.visible=false;off.push(o)}});scene.background=null;scene.overrideMaterial=show;
        R3.setRenderTarget(to);R3.setClearColor(0,0);R3.clear();RENDER(scene,c);const px=new Uint8Array(w*h*4);R3.readRenderTargetPixels(to,0,0,w,h,px);R3.setRenderTarget(null);scene.overrideMaterial=null;scene.background=back;off.forEach(o=>o.visible=true);to.dispose();
        let n=0,at;for(let z=0;z<h;z++)for(let x=0;x<w;x++){const X=(x+.5)/U-SX,Z=(z+.5)/U-SZ;if(px[((h-1-z)*w+x)*4]&&MAP.wet(X,Z)&&!boxesAt(X,Z).some(b=>X>b[0]&&X<b[0]+b[3]&&Z>b[2]&&Z<b[2]+b[5]&&b[4]>.3)){n++;at??=[X,Z]}}
        if(n>4)L.push('people fall through '+no(n/U/U)+' m2 of ground, the first at '+at.map(no))}
      // a hanging bridge needs free ground to step on at both ends, or it leads to a wall
      {const H=BOX.filter(b=>b[6]==='hbr'),left=new Set(H),near=(a,b)=>a[0]<b[0]+b[3]+.1&&b[0]<a[0]+a[3]+.1&&a[2]<b[2]+b[5]+.1&&b[2]<a[2]+a[5]+.1;
        const free=(x,z,y)=>{const on=boxesAt(x,z),t=Math.max(0,...on.filter(b=>x>b[0]&&x<b[0]+b[3]&&z>b[2]&&z<b[2]+b[5]&&b[4]<=y+.56).map(b=>b[4]));return t>y-1.2&&!on.some(b=>x+R>b[0]+.01&&x-R<b[0]+b[3]-.01&&z+R>b[2]+.01&&z-R<b[2]+b[5]-.01&&b[1]<y+1.7&&b[4]>y+.56)};
        for(const b of H){if(!left.delete(b))continue;const G=[b];for(const a of G)for(const c of left)if(near(a,c)){left.delete(c);G.push(c)}let ends=0;
          for(const [x,,z,w,y,d] of G)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const P=[-1,0,1].map(i=>[x+w/2+(dx?dx*(w/2+.5):i*(w/2-.5)),z+d/2+(dz?dz*(d/2+.5):i*(d/2-.5))]);if(P.every(([u,v])=>free(u,v,y)&&!G.some(c=>u>c[0]&&u<c[0]+c[3]&&v>c[2]&&v<c[2]+c[5])))ends++}
          if(ends<2)L.push('a bridge at '+no(b[0]+b[3]/2)+','+no(b[2]+b[5]/2)+' has only '+ends+' open end'+(ends===1?'':'s'))}}
      // a ceiling, a lamp or a beam that a head gets into: what is drawn above every place to stand, against how high somebody gets there. Crowns of trees do not count, and neither does what moves, such as the arms of the robots
      {const U=4,w=SX*2*U,h=SZ*2*U,UP=6,mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{h:{value:0},m:{value:new THREE.Vector2(SX,SZ)}},vertexShader:'uniform float h;uniform vec2 m;varying float y;void main(){vec4 p=modelMatrix*vec4(position,1.);y=p.y;gl_Position=vec4(p.x/m.x,-p.z/m.y,(p.y-h)/3.-1.,1.);}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}'});
        const to=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType}),off=[],px=new Float32Array(w*h*4),area={},bad={},back=scene.background,wood=BOX.filter(b=>/fir|larch|tree|leaf/.test(b[6])),eye=1.75;
        if(vm?.visible){vm.visible=false;off.push(vm)}for(const o of traffic)if(o.visible){o.visible=false;off.push(o)}{const at=o=>o.visible+','+o.position.toArray()+','+o.quaternion.toArray()+','+o.scale.toArray(),go=t=>{for(const f of movers)f(t)},M=[];go(now());scene.traverse(o=>M.push([o,at(o)]));for(let d=.7;d<14;d+=.7){go(now()+d);for(const q of M)q[2]||=at(q[0])!==q[1]}go(now());for(const [o,,moves] of M)if((moves||o.userData.k!==undefined)&&o.visible){o.visible=false;off.push(o)}}scene.traverse(o=>{o.was=o.frustumCulled;o.frustumCulled=false;if(o.visible&&(o.isSprite||o.isPoints||o.isInstancedMesh||o.isLine||o.material?.transparent)){o.visible=false;off.push(o)}});scene.background=null;scene.overrideMaterial=mat;
        for(const b of BOX)area[b[4].toFixed(2)]=(area[b[4].toFixed(2)]||0)+b[3]*b[5];
        for(const f of [0,...Object.entries(area).filter(([y,a])=>+y>.3&&+y<14&&a>=1.4).map(([y])=>+y)]){mat.uniforms.h.value=f+1.2;R3.setRenderTarget(to);R3.setClearColor(0,0);R3.clear();RENDER(scene,new THREE.Camera);R3.readRenderTargetPixels(to,0,0,w,h,px);
          for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=((h-1-j)*w+i)*4;if(!px[k+3])continue;const y=px[k],X=(i+.5)/U-SX,Z=(j+.5)/U-SZ;if(Math.abs(X)>SX-1.4||Math.abs(Z)>SZ-1.4||!f&&MAP.wet?.(X,Z))continue;
            const on=boxesAt(X,Z).filter(b=>X+R>b[0]&&X-R<b[0]+b[3]&&Z+R>b[2]&&Z-R<b[2]+b[5]);if(on.some(b=>b[1]<f+1.8&&b[4]>f+.05||b[6]==='ride'||b[6]==='belt')||f&&!on.some(b=>Math.abs(b[4]-f)<.01))continue;
            const up=Math.min(CEIL+eye,ROOF-.5,(MAP.low?.(X,Z)??99)-.5,...on.filter(b=>b[1]>f+1.7).map(b=>b[1]-.5),...LIDS.filter(([a,c,l,d])=>X+.15>a&&X-.15<a+l&&Z+.15>c&&Z-.15<c+d).map(q=>q[4]-.5));
            if(y>up+.1||wood.some(b=>Math.hypot(b[0]+b[3]/2-X,b[2]+b[5]/2-Z)<4.6))continue;const q=bad[Math.floor(X/4)+','+f+','+Math.floor(Z/4)]??=[0,X,f,Z,y];q[0]++}}
        R3.setRenderTarget(null);scene.overrideMaterial=null;scene.background=back;scene.traverse(o=>{o.frustumCulled=o.was});off.forEach(o=>o.visible=true);to.dispose();
        for(const [n,X,f,Z,y] of Object.values(bad))if(n>=14)L.push('a head gets into something '+no(y)+' m up at '+no(X)+','+no(Z)+', seen from '+no(f)+' m')}
      // whoever steps on a jump pad and does not steer lands where it aims, or a step beside that
      for(const p of PADS){const o={bot:true,name:'b',c:1,m:1,al:1,inv:9,hp:100,x:p.x,y:p.y,z:p.z,vx:0,vy:0,vz:0,ground:true,yaw:0,pitch:0};move(o,1/60,0,0,false);for(let t=0;t<6&&!(t>.3&&o.ground);t+=1/60)move(o,1/60,0,0,false);
        if(o.y<p.h-1.2||Math.hypot(o.x-p.tx,o.z-p.tz)>2.6)L.push('the jump pad at '+no(p.x)+','+no(p.z)+' does not reach '+no(p.tx)+','+no(p.tz)+' but lands at '+no(o.x)+','+no(o.y)+','+no(o.z))}
      // the town: nothing that grows or gives light on the carriageway
      if(MAP.town){const from=(x,z,[a,b],[c,d])=>{const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));return Math.hypot(x-a-u*t,z-b-v*t)};
        for(const b of BOX)if(b[6]==='tree'||b[6]==='lamp')for(const [p,w] of ROADS)for(let i=1;i<p.length;i++)if(from(b[0]+b[3]/2,b[2]+b[5]/2,p[i-1],p[i])<w/2+(b[6]==='tree'?1:0)){L.push(name(b)+' stands on the road');break}}
      return JSON.stringify([...new Set(L)])})()`));
    console.log(m.padEnd(7) + (found.length ? found.length + ' things out of place\n   ' + found.join('\n   ') : 'ok'));
    bad += found.length;
  } }));
  for (const e of pages.flatMap(p => p.errors)) { bad++; console.log('ERROR ' + e.slice(0, 300)); }
} finally { for (const p of pages) await p.close(); await server.stop(); }
console.log(bad ? bad + ' PROBLEMS' : 'All good');
process.exit(bad ? 1 : 0);
