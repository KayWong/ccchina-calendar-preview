/* CCChina — a small real-time still life.
   Dimensions are centimetres in the scene. Timing is supplied by the calendar;
   this is an art-directed smouldering / ash model, not a combustion solver. */
(() => {
  'use strict';
  const sceneBase = new URL('.', document.currentScript?.src || document.baseURI);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const fract = n => n - Math.floor(n);
  const hash = (x, y = 0) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
  const smooth = n => n * n * (3 - 2 * n);
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(fract(x)), fy = smooth(fract(y));
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  function fbm(x, y) {
    return noise(x, y) * .55 + noise(x * 2.03 + 3, y * 2.03 + 7) * .27 + noise(x * 4.07, y * 4.07) * .13 + noise(x * 8.1, y * 8.1) * .05;
  }
  async function create(host, getState) {
    const THREE = await import('./vendor/three/three.module.min.js');
    if (!host?.isConnected) throw new Error('The incense scene is no longer mounted.');
    let disposed = false, raf = 0, previousTime = 0, motionTime = 0;
    const textures = new Set(), geometries = new Set(), materials = new Set();
    const geo = value => (geometries.add(value), value);
    const mat = value => (materials.add(value), value);
    const texture = value => (textures.add(value), value);
    const canvas = document.createElement('canvas');
    canvas.className = 'incense-webgl-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'display:block;width:100%;height:100%;position:absolute;inset:0;';
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance', premultipliedAlpha:true});
    } catch (error) { canvas.remove(); throw error; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xf8f6ef, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(31, 1, .015, 80);
    const target = new THREE.Vector3(), desiredEye = new THREE.Vector3(), desiredTarget = new THREE.Vector3();
    let cameraInitialized = false;
    scene.add(new THREE.HemisphereLight(0xf7f1e6, 0xb5a794, 1.25));
    const key = new THREE.DirectionalLight(0xffefd8, 2.7);
    key.position.set(-6, 13, 8); key.target.position.set(0, 5, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -5; key.shadow.camera.right = 5;
    key.shadow.camera.top = 11; key.shadow.camera.bottom = -11;
    key.shadow.camera.near = .5; key.shadow.camera.far = 40;
    key.shadow.bias = -.00006; key.shadow.normalBias = .008;
    key.shadow.radius = 3;
    scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xd6e4ed, .65);
    fill.position.set(5, 7, -3); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, .8);
    rim.position.set(-2, 12, -8); scene.add(rim);

    // A transparent shadow catcher keeps the artwork on the same paper as the UI.
    const floor = new THREE.Mesh(geo(new THREE.PlaneGeometry(60, 60)), mat(new THREE.ShadowMaterial({color:0x625647, opacity:.14})));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.y = .005; scene.add(floor);

    function canvasTexture(width, height, painter, srgb = false) {
      const c = document.createElement('canvas'); c.width = width; c.height = height;
      const ctx = c.getContext('2d', {willReadFrequently:false});
      painter(ctx, width, height);
      const t = texture(new THREE.CanvasTexture(c));
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    }
    function powderMap(kind, bump = false) {
      return canvasTexture(256, 512, (ctx, w, h) => {
        const img = ctx.createImageData(w, h), d = img.data;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const fine = hash(x + 17, y + 31), mid = noise(x * .105, y * .17), broad = fbm(x * .023, y * .043);
          const grain = .47 * fine + .32 * mid + .21 * broad;
          let r, g, b;
          if (kind === 'wood') {
            const pit = fine < .055 ? -.23 : 0;
            const tone = .71 + .30 * grain + pit * .52;
            r = 153 * tone; g = 105 * tone; b = 60 * tone;
            // Pressed incense is powder, without a timber-like directional grain.
            if (bump) r = g = b = 76 + fine * 92 + mid * 35 + pit * 75;
          } else if (kind === 'ash') {
            const layer = y / 103 + 0.1 * Math.sin(x * .034) + .042 * Math.sin(x * .12 + y * .008);
            const crack = Math.abs(fract(layer) - .5) < .012 + noise(x * .045, y * .07) * .026;
            const pore = fine < .06 && mid < .53;
            const tone = .62 + grain * .41 + broad * .11 - (crack ? .34 : 0) - (pore ? .22 : 0);
            r = 207 * tone; g = 198 * tone; b = 182 * tone;
            if (bump) r = g = b = crack ? 22 : pore ? 33 : 95 + grain * 125;
          } else {
            const tone = .30 + .58 * grain;
            r = 65 * tone; g = 54 * tone; b = 44 * tone;
            if (bump) r = g = b = 45 + grain * 160;
          }
          const i = (y * w + x) * 4;
          d[i] = clamp(r, 0, 255); d[i+1] = clamp(g, 0, 255); d[i+2] = clamp(b, 0, 255); d[i+3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      }, !bump);
    }
    const woodMap = powderMap('wood'), woodBump = powderMap('wood', true);
    woodMap.repeat.set(2, 16); woodBump.repeat.copy(woodMap.repeat);
    let ashMap = powderMap('ash'), ashBump = powderMap('ash', true);
    // The supplied macro photograph provides actual flaky ash structure; procedural
    // geometry supplies its silhouette, curvature and fracture instead of a flat cutout.
    try {
      const photographicAsh = texture(await new THREE.TextureLoader().loadAsync(new URL('assets/incense/ash-surface-v1.png', sceneBase).href));
      photographicAsh.colorSpace = THREE.SRGBColorSpace;
      photographicAsh.wrapS = photographicAsh.wrapT = THREE.RepeatWrapping;
      photographicAsh.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const photographicHeight = texture(photographicAsh.clone());
      photographicHeight.colorSpace = THREE.NoColorSpace;
      photographicHeight.needsUpdate = true;
      textures.delete(ashMap); ashMap.dispose(); textures.delete(ashBump); ashBump.dispose();
      ashMap = photographicAsh; ashBump = photographicHeight;
    } catch (_) { /* A missing optional texture retains the procedural material. */ }
    if (!host.isConnected) {
      for (const g of geometries) g.dispose(); for (const m of materials) m.dispose();
      for (const t of textures) t.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
      throw new Error('The incense scene was unmounted while its materials loaded.');
    }
    const coalMap = powderMap('coal'), coalBump = powderMap('coal', true);
    const porcelainMap = canvasTexture(256, 256, (ctx,w,h) => {
      const img = ctx.createImageData(w,h);
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const i=(y*w+x)*4, n=hash(x,y), v=181+n*40;
        img.data[i]=img.data[i+1]=img.data[i+2]=v; img.data[i+3]=255;
      }
      ctx.putImageData(img,0,0);
    });
    porcelainMap.repeat.set(5,5);
    const porcelainMaterial = mat(new THREE.MeshPhysicalMaterial({color:0xdedbc6, roughness:.35, metalness:0, clearcoat:.24, clearcoatRoughness:.48, bumpMap:porcelainMap, bumpScale:.003}));
    const profile = [[0,.11],[.17,.11],[.85,.12],[1.18,.16],[1.47,.26],[1.56,.30],[1.59,.29],[1.58,.24],[1.45,.15],[1.18,.085],[.78,.047],[.33,.035],[.20,.032],[.18,.06],[0,.06]].map(p=>new THREE.Vector2(...p));
    const dish = new THREE.Mesh(geo(new THREE.LatheGeometry(profile,128)), porcelainMaterial);
    dish.castShadow=true; dish.receiveShadow=true; scene.add(dish);
    const holder = new THREE.Mesh(geo(new THREE.SphereGeometry(.165,40,24)), porcelainMaterial);
    holder.scale.set(1,.52,1); holder.position.y=.16; holder.castShadow=true; holder.receiveShadow=true; scene.add(holder);

    const cutPlane = new THREE.Plane(new THREE.Vector3(0,-1,0),100);
    const woodMaterial = mat(new THREE.MeshStandardMaterial({map:woodMap,bumpMap:woodBump,bumpScale:.0045,roughness:1,metalness:0,clippingPlanes:[cutPlane],clipShadows:true}));
    const woodBurnUniforms = {uBurnLocalY:{value:100},uBurnActive:{value:0}};
    woodMaterial.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, woodBurnUniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vIncenseLocalPosition;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIncenseLocalPosition = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vIncenseLocalPosition;\nuniform float uBurnLocalY;\nuniform float uBurnActive;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float theta = atan(vIncenseLocalPosition.z, vIncenseLocalPosition.x);
          float irregularFront = 0.006 * sin(theta * 5.0 + 0.7) + 0.003 * sin(theta * 11.0 - 1.2);
          float burnDistance = uBurnLocalY - vIncenseLocalPosition.y + irregularFront;
          float carbon = (1.0 - smoothstep(0.003, 0.041, burnDistance)) * uBurnActive;
          float powderSpeckle = fract(sin(dot(vIncenseLocalPosition.xy * 3700.0, vec2(12.9898,78.233))) * 43758.5453);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.026,0.019,0.014), carbon * (0.80 + 0.16 * powderSpeckle));
        `);
    };
    woodMaterial.customProgramCacheKey = () => 'incense-powder-char-v2';
    const ashMaterial = mat(new THREE.MeshStandardMaterial({map:ashMap,bumpMap:ashBump,bumpScale:.0042,roughness:1,metalness:0,vertexColors:true}));
    const coalMaterial = mat(new THREE.MeshStandardMaterial({map:coalMap,bumpMap:coalBump,bumpScale:.003,roughness:1,metalness:0}));
    const glowingMaterial = mat(new THREE.MeshStandardMaterial({color:0x5e2110,emissive:0xd7470e,emissiveIntensity:1.2,roughness:1}));
    const dullEmberMaterial = mat(new THREE.MeshStandardMaterial({color:0x38251b,emissive:0xa52a08,emissiveIntensity:.6,roughness:1}));
    const emberLight = new THREE.PointLight(0xe95e1c,.025,.4,2); scene.add(emberLight);
    const mainGroup = new THREE.Group(); scene.add(mainGroup);
    const wood = new THREE.Mesh(undefined,woodMaterial); wood.castShadow=true; wood.receiveShadow=true; mainGroup.add(wood);
    const coalGeometry = geo(new THREE.CylinderGeometry(1,1,1,96,6));
    const coalPositions = coalGeometry.attributes.position;
    for(let i=0;i<coalPositions.count;i++) {
      const x=coalPositions.getX(i), y=coalPositions.getY(i), z=coalPositions.getZ(i), a=Math.atan2(z,x);
      const edge=.23*Math.sin(a*5+.7)+.14*Math.sin(a*11-1.2)+.07*Math.sin(a*19);
      const k=1+.015*Math.sin(a*17)+.012*Math.cos(a*29);
      coalPositions.setXYZ(i,x*k,y+edge,z*k);
    }
    coalGeometry.computeVertexNormals();
    const coal = new THREE.Mesh(coalGeometry,coalMaterial); coal.castShadow=true; mainGroup.add(coal);
    const cap = new THREE.Mesh(geo(new THREE.CircleGeometry(1,64)),coalMaterial); cap.rotation.x=-Math.PI/2; mainGroup.add(cap);
    const emberGroup = new THREE.Group(); mainGroup.add(emberGroup);
    const emberGeometry = geo(new THREE.IcosahedronGeometry(1,1));
    const embers=[];
    for(let i=0;i<29;i++) {
      const e=new THREE.Mesh(emberGeometry,i%4===0?glowingMaterial:dullEmberMaterial);
      emberGroup.add(e); embers.push(e);
    }

    // An irregular, layered cylinder; fine bump and real silhouette both matter in macro.
    const RADIAL=72, VERTICAL=64;
    function ashGeometry(length,radius,seed,bend,worldY=0) {
      const positions=[], uvs=[], colors=[], indices=[];
      const bendAngle=hash(seed,4)*Math.PI*2;
      for(let j=0;j<=VERTICAL;j++) {
        const t=j/VERTICAL, absoluteY=worldY+t*length;
        const shift=Math.pow(t,2.5)*bend;
        for(let i=0;i<=RADIAL;i++) {
          const a=i/RADIAL*Math.PI*2;
          // Never combine angle and height in a sine: that makes a screw thread.
          // Each fragile stratum is mostly horizontal, with gently broken edges.
          const circleX=Math.cos(a),circleZ=Math.sin(a);
          const surface=noise(circleX*3.7+absoluteY*13+seed,circleZ*3.7+seed*.13);
          const band=noise(absoluteY*33,seed*.37);
          const layerPhase=absoluteY*19 + .07*noise(circleX*2+seed,circleZ*2);
          const layerId=Math.floor(layerPhase);
          const fractureHeight=.24+.5*hash(layerId,seed);
          const distanceToFracture=Math.abs(fract(layerPhase)-fractureHeight);
          const fracture=Math.exp(-distanceToFracture*distanceToFracture/.0012);
          const grit=(hash(i%RADIAL+seed*4,j+seed)-.5)*.016;
          const r=radius*(1+.038*(surface-.5)+.038*(band-.5)-.033*fracture+grit);
          const topRag=j===VERTICAL?(hash(i%RADIAL,seed)-.5)*radius*.20:0;
          const basalRag=(1-t)*(1-t)*radius*(.025*Math.sin(a*5+.7)+.015*Math.sin(a*11-1.2));
          positions.push(circleX*r+Math.cos(bendAngle)*shift,t*length+topRag+basalRag,circleZ*r+Math.sin(bendAngle)*shift);
          uvs.push(i/RADIAL,absoluteY*1.65+seed*.073);
          const v=.92+surface*.07-fracture*.045;
          const basal=1-(1-smooth(clamp(t/.075,0,1)))*(.21+.09*noise(circleX*3+seed,circleZ*3));
          colors.push(v*basal,v*basal,v*basal);
        }
      }
      for(let j=0;j<VERTICAL;j++) for(let i=0;i<RADIAL;i++) {
        const a=j*(RADIAL+1)+i,b=a+RADIAL+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
      // Irregular cap has a dark centre and a pale fractured rim.
      const ci=positions.length/3;
      positions.push(Math.cos(bendAngle)*bend,length-radius*.10,Math.sin(bendAngle)*bend);
      uvs.push(.5,(worldY+length)*1.65+seed*.073); colors.push(.59,.57,.53);
      for(let i=0;i<RADIAL;i++) indices.push(ci,VERTICAL*(RADIAL+1)+i+1,VERTICAL*(RADIAL+1)+i);
      const g=geo(new THREE.BufferGeometry());
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      g.setIndex(indices); g.computeVertexNormals(); return g;
    }
    const attached = new THREE.Mesh(undefined,ashMaterial); attached.castShadow=true; attached.receiveShadow=true; mainGroup.add(attached);
    const fallen=[]; let boundaries=[], currentSegment=0, completionFragmentMade=false;
    let stickLength=10, radius=.08, topY=10.24, baseY=.24, lastProgress=-1, lastDiameter=0, lastLength=0, lastAttachKey='';
    let previousStatus='idle';

    // A noise-shaped smoke puff, used sparingly; no geometric smoke squiggles.
    const smokeMap=canvasTexture(128,128,(ctx,w,h)=>{
      const img=ctx.createImageData(w,h);
      for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
        const nx=(x-w/2)/(w/2),ny=(y-h/2)/(h/2),rr=Math.sqrt(nx*nx+ny*ny);
        const veil=Math.pow(Math.max(0,1-rr),1.6),n=fbm(x*.066,y*.066);
        const a=clamp(veil*(.35+n*.65)*255,0,255),i=(y*w+x)*4;
        img.data[i]=img.data[i+1]=img.data[i+2]=255;img.data[i+3]=a;
      }
      ctx.putImageData(img,0,0);
    });
    smokeMap.wrapS=smokeMap.wrapT=THREE.ClampToEdgeWrapping;
    const smoke=[];
    for(let i=0;i<66;i++) {
      const m=mat(new THREE.SpriteMaterial({map:smokeMap,color:0x65665e,transparent:true,opacity:0,depthWrite:false,depthTest:true,rotation:hash(i,4)*Math.PI}));
      const sprite=new THREE.Sprite(m);sprite.visible=false;scene.add(sprite);
      smoke.push({sprite,age:99,life:4.2+hash(i,8)*2,seed:i,birth:new THREE.Vector3()});
    }
    let smokeCursor=0,smokeAccum=0;
    const dustGeometry=geo(new THREE.IcosahedronGeometry(1,0));
    const dustMaterial=mat(new THREE.MeshStandardMaterial({color:0x9e998b,roughness:1}));
    const dustMesh=new THREE.InstancedMesh(dustGeometry,dustMaterial,180);dustMesh.castShadow=true;dustMesh.receiveShadow=true;scene.add(dustMesh);
    const dust=[],dummy=new THREE.Object3D();
    dummy.scale.setScalar(0);dummy.updateMatrix();for(let i=0;i<180;i++)dustMesh.setMatrixAt(i,dummy.matrix);
    let dustCursor=0;
    const restQuaternion=new THREE.Quaternion(),axis=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
    function addDust(pos,seed,settled=false) {
      for(let j=0;j<5;j++) {
        const id=dustCursor++%180,a=hash(seed+j,3)*Math.PI*2,s=.004+hash(seed,j)*.008;
        dust[id]={pos:pos.clone(),vel:new THREE.Vector3(Math.cos(a)*(.22+hash(j,seed)*.35),.12+hash(j+2,seed)*.35,Math.sin(a)*.3),size:s,age:0,rest:settled};
        if(settled){dust[id].pos.set(Math.cos(a)*hash(seed,j)*1.1,.13+s,Math.sin(a)*hash(seed+2,j)*1.1);}
      }
    }
    function makeFall(index,segmentLength,tipY,settled=false) {
      const seed=index*13+31;
      const bend=radius*(1.1+hash(index,7)*.8);
      const g=ashGeometry(segmentLength,radius*.99,seed,bend,tipY);
      g.translate(0,-segmentLength/2,0);
      const mesh=new THREE.Mesh(g,ashMaterial);mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.position.set(0,tipY+segmentLength/2,0);
      const angle=hash(index,23)*Math.PI*2;
      const spin=new THREE.Vector3(.8+hash(index,4)*2.8,hash(index,6)*1.4,.7+hash(index,8)*2.4);
      const item={mesh,length:segmentLength,velocity:new THREE.Vector3(Math.cos(angle)*(.5+hash(index,6)*.45),-.05,Math.sin(angle)*(.4+hash(index,8)*.5)),spin,rest:!!settled,landed:false,restYaw:angle,bounces:0};
      if(settled){mesh.position.set(Math.cos(angle)*(.25+hash(index,11)*.8),.16+radius,Math.sin(angle)*(.25+hash(index,13)*.8));mesh.rotation.set(Math.PI/2,0,angle);item.landed=true;}
      scene.add(mesh);fallen.push(item);addDust(mesh.position,seed,settled);
    }
    function resetGeometry(s) {
      for(const f of fallen){scene.remove(f.mesh);f.mesh.geometry.dispose();geometries.delete(f.mesh.geometry);}fallen.length=0;
      for(const p of smoke){p.age=99;p.sprite.visible=false;}
      dust.length=0;dummy.scale.setScalar(0);dummy.updateMatrix();for(let i=0;i<180;i++)dustMesh.setMatrixAt(i,dummy.matrix);dustMesh.instanceMatrix.needsUpdate=true;
      stickLength=clamp(Number(s.lengthMm)||100,50,180)/10;
      radius=clamp(Number(s.diameterMm)||1.6,.8,4)/20;
      topY=baseY+stickLength;
      if(wood.geometry){wood.geometry.dispose();geometries.delete(wood.geometry);}
      const wg=geo(new THREE.CylinderGeometry(radius*.985,radius,stickLength,96,180,false));
      const ps=wg.attributes.position;
      for(let i=0;i<ps.count;i++) {
        const x=ps.getX(i),y=ps.getY(i),z=ps.getZ(i),a=Math.atan2(z,x),r=Math.hypot(x,z);
        if(r>radius*.5){
          const n=noise(Math.cos(a)*6+y*27,Math.sin(a)*6+19);
          const grain=(hash(Math.round(a*70),Math.round(y*130))-.5)*.009;
          const k=1+.025*(n-.5)+grain;
          ps.setXYZ(i,x*k+.0018*Math.sin(y*1.7),y,z*k);
        }
      }
      wg.computeVertexNormals();wood.geometry=wg;wood.position.y=baseY+stickLength/2;
      boundaries=[];let total=0,index=0;
      while(total<stickLength-.08){const len=(.53+hash(index,19)*.24)*Math.pow(radius/.08,.62);total+=Math.min(len,stickLength-.025-total);boundaries.push(total);index++;if(index>40||total>=stickLength-.025)break;}
      currentSegment=0;completionFragmentMade=false;smokeAccum=0;lastProgress=-1;lastAttachKey='';lastDiameter=s.diameterMm;lastLength=s.lengthMm;
    }
    function setBurn(s) {
      const p=clamp(Number(s.progress)||0,0,1);
      if(s.diameterMm!==lastDiameter||s.lengthMm!==lastLength||p<lastProgress-.005||(s.status==='idle'&&previousStatus!=='idle'))resetGeometry(s);
      const idle=s.status==='idle',burned=idle?0:p*stickLength;
      const tipY=topY-burned;
      cutPlane.constant=idle?topY+.01:Math.max(baseY,tipY-.004);
      woodBurnUniforms.uBurnLocalY.value=tipY-wood.position.y;
      woodBurnUniforms.uBurnActive.value=idle?0:1;
      const active=!idle&&p<.9999;
      coal.visible=cap.visible=emberGroup.visible=active;
      coal.scale.set(radius*.996,.020,radius*.996);coal.position.y=tipY+.001;
      cap.scale.setScalar(radius*.97);cap.position.y=tipY+.010;
      emberGroup.position.y=tipY+.009;
      const pulse=s.status==='running'?(Math.sin(motionTime*1.4)*.055+.97):.34;
      glowingMaterial.emissiveIntensity=2.3*pulse;dullEmberMaterial.emissiveIntensity=.88*pulse;
      embers.forEach((e,i)=>{
        const a=i/embers.length*Math.PI*2,rr=radius*(.985+hash(i,14)*.04),sz=radius*(.035+hash(i,3)*.105);
        e.position.set(Math.cos(a)*rr,(hash(i,4)-.5)*.016,Math.sin(a)*rr);e.scale.set(sz,sz*(.5+hash(i,17)*.7),sz*.55);
      });
      emberLight.position.set(-radius*.6,tipY+.03,radius*.9);emberLight.intensity=active?.019*pulse:0;
      const jumped=lastProgress>=0&&p-lastProgress>.06;
      let due=0;while(due<boundaries.length&&burned>=boundaries[due])due++;
      for(let i=currentSegment;i<due;i++) {
        const prev=i?boundaries[i-1]:0,len=boundaries[i]-prev;
        makeFall(i,len,topY-boundaries[i],jumped||lastProgress<0);
      }
      currentSegment=due;
      const segmentStart=due?boundaries[due-1]:0;
      let ashLength=Math.max(0,burned-segmentStart);
      if(s.status==='complete'){
        if(!completionFragmentMade&&ashLength>.018)makeFall(due,ashLength,tipY,jumped||lastProgress<0);
        completionFragmentMade=true;ashLength=0;
      }
      attached.visible=ashLength>.002&&active;
      if(attached.visible){
        const limit=(boundaries[due]||stickLength)-segmentStart;
        const ratio=clamp(ashLength/Math.max(.01,limit),0,1);
        const bend=Math.pow(ratio,4)*radius*(1.4+hash(due,7)*.7);
        const keyString=[due,ashLength.toFixed(3),bend.toFixed(3)].join(':');
        if(lastAttachKey!==keyString){
          const g=ashGeometry(ashLength,radius*.995,due*13+31,bend,tipY);
          if(attached.geometry){attached.geometry.dispose();geometries.delete(attached.geometry);}attached.geometry=g;lastAttachKey=keyString;
        }
        attached.position.y=tipY+.011;
      }
      host.dataset.ashFalls=String(fallen.length);host.dataset.ashLength=ashLength.toFixed(3);host.dataset.burnProgress=p.toFixed(5);
      lastProgress=p;previousStatus=s.status;
      return {tipY,active,p,idle,ashLength};
    }
    function moveAsh(dt) {
      for(const f of fallen){
        if(f.rest)continue;
        f.velocity.y=Math.max(-11,f.velocity.y-80*dt);
        f.mesh.position.addScaledVector(f.velocity,dt);
        f.mesh.rotation.x+=f.spin.x*dt;f.mesh.rotation.y+=f.spin.y*dt;f.mesh.rotation.z+=f.spin.z*dt;
        const vertical=new THREE.Vector3(0,1,0).applyQuaternion(f.mesh.quaternion);
        const minY=.135+radius+Math.abs(vertical.y)*f.length*.5;
        if(f.mesh.position.y<minY){
          f.mesh.position.y=minY;
          if(!f.landed){f.landed=true;addDust(f.mesh.position,fallen.indexOf(f)+123);}
          f.velocity.y=Math.abs(f.velocity.y)*.10;f.velocity.x*=.55;f.velocity.z*=.55;f.spin.multiplyScalar(.55);f.bounces++;
          if(f.bounces>2||f.velocity.y<.2){
            f.rest=true;
            // Preserve the curled fragment as it comes to rest on its side.
            f.mesh.rotation.set(Math.PI/2,0,f.restYaw);f.mesh.position.y=.145+radius;
            const r=Math.hypot(f.mesh.position.x,f.mesh.position.z);
            if(r>1.1){f.mesh.position.x*=1.1/r;f.mesh.position.z*=1.1/r;}
          }
        }
      }
      for(let i=0;i<dust.length;i++) {
        const d=dust[i];if(!d)continue;
        if(!d.rest){d.age+=dt;d.vel.y-=25*dt;d.pos.addScaledVector(d.vel,dt);if(d.pos.y<.14+d.size){d.pos.y=.14+d.size;d.rest=true;const r=Math.hypot(d.pos.x,d.pos.z);if(r>1.3){d.pos.x*=1.3/r;d.pos.z*=1.3/r;}}}
        dummy.position.copy(d.pos);dummy.rotation.set(i*.6,i*.2,i);dummy.scale.set(d.size,d.size*.7,d.size*1.2);dummy.updateMatrix();dustMesh.setMatrixAt(i,dummy.matrix);
      }
      if(dust.length)dustMesh.instanceMatrix.needsUpdate=true;
    }
    function moveSmoke(dt,burn,s) {
      if(s.reducedMotion){for(const p of smoke)p.sprite.visible=false;return;}
      if(burn.active&&s.status==='running'){
        smokeAccum+=dt;
        while(smokeAccum>.085){smokeAccum-=.085;const p=smoke[smokeCursor++%smoke.length];p.age=0;p.birth.set(-radius*.15,burn.tipY+.055,radius*.2);p.sprite.visible=true;}
      }
      for(const p of smoke){
        if(p.age>p.life){p.sprite.visible=false;continue;}
        p.age+=dt;const t=p.age/p.life;
        const drift=.045*Math.sin(p.age*2.1+p.seed*.13)+.095*Math.sin(p.age*.9+motionTime*.33);
        p.sprite.position.set(p.birth.x+drift*(.35+p.age),p.birth.y+p.age*.29,p.birth.z+.06*Math.sin(p.age*1.9+p.seed*.2));
        const scale=.035+p.age*.11;
        p.sprite.scale.set(scale*.72,scale*1.85,1);
        p.sprite.material.rotation=.12*Math.sin(p.age*.7+p.seed)+p.age*.08;
        p.sprite.material.opacity=.092*Math.pow(Math.sin(Math.PI*clamp(t,0,1)),.75)*(1-t*.35);
      }
    }
    let lastSizeW=0,lastSizeH=0;
    function resize(){
      if(disposed)return;const rect=host.getBoundingClientRect();const w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
      if(w===lastSizeW&&h===lastSizeH)return;lastSizeW=w;lastSizeH=h;
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    }
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    function cameraFrame(s,burn,dt,initial=false){
      const close=s.closeup!==false;
      if(close){
        const eyeHeight=burn.idle?topY-.10:burn.tipY+Math.min(.25,burn.ashLength*.35);
        desiredTarget.set(0,Math.max(.4,eyeHeight),0);
        // A long focal-length impression, with enough room for the accumulating ash.
        const distance=2.36*Math.max(1, .9/camera.aspect);
        desiredEye.set(distance*.30,desiredTarget.y+.16,distance*.954);
      } else {
        const centre=baseY+stickLength*.45;
        const distance=(stickLength+2.4)/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))*Math.max(1,.8/camera.aspect);
        desiredTarget.set(0,centre,0);
        desiredEye.set(distance*.31,centre+distance*.105,distance*.945);
      }
      const k=initial||!cameraInitialized?1:1-Math.exp(-dt*5.2);
      camera.position.lerp(desiredEye,k);target.lerp(desiredTarget,k);camera.lookAt(target);cameraInitialized=true;
    }
    let lastRender=0;
    function frame(now){
      if(disposed)return;raf=requestAnimationFrame(frame);
      if(document.hidden){previousTime=now;return;}
      // Cap at 45 fps: smoke still feels continuous and idle tabs stay inexpensive.
      if(now-lastRender<22)return;lastRender=now;
      const dt=Math.min(.06,previousTime?(now-previousTime)/1000:.022);previousTime=now;
      const s=getState();
      const moving=s.status==='running';
      if(moving&&!s.reducedMotion)motionTime+=dt;
      const burn=setBurn(s);
      if(moving){moveAsh(s.reducedMotion?0:dt);moveSmoke(dt,burn,s);}
      else if(s.status==='complete'&&!s.reducedMotion){moveAsh(dt);moveSmoke(dt,burn,s);}
      if(s.reducedMotion){
        for(const f of fallen)if(!f.rest){
          f.rest=true;f.mesh.position.y=.145+radius;f.mesh.rotation.set(Math.PI/2,0,f.restYaw);
          f.mesh.position.x=Math.cos(f.restYaw)*.55;f.mesh.position.z=Math.sin(f.restYaw)*.55;
        }
        for(const d of dust)if(d&&!d.rest){d.rest=true;d.pos.y=.14+d.size;}
        moveAsh(0);
      }
      cameraFrame(s,burn,dt);
      renderer.render(scene,camera);
    }
    const contextLost=event=>{event.preventDefault();host.dataset.renderer='lost';};
    canvas.addEventListener('webglcontextlost',contextLost);
    try {
      const first=getState();resetGeometry(first);const b=setBurn(first);cameraFrame(first,b,0,true);renderer.render(scene,camera);
      host.dataset.renderer='webgl';raf=requestAnimationFrame(frame);
    } catch(error) {
      observer.disconnect();
      for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
      renderer.dispose();canvas.remove();throw error;
    }
    return {dispose(){
      if(disposed)return;disposed=true;cancelAnimationFrame(raf);observer.disconnect();canvas.removeEventListener('webglcontextlost',contextLost);
      for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
      renderer.dispose();renderer.forceContextLoss();canvas.remove();delete host.dataset.renderer;
    }};
  }
  window.CCIncenseScene=Object.freeze({create});
})();
