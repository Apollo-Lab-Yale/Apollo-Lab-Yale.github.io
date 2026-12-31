// A single renderer for the whole collection. Only fetch geometry on selection.
const figure = document.querySelector('.showroom');
const stage = figure.querySelector('.stage');
const canvas = stage.querySelector('canvas');
const still = stage.querySelector('img');
const controls = figure.querySelector('.turn-controls');
const play = controls.querySelector('.turn-play');
const title = figure.querySelector('h2');
const measure = controls.querySelector('.dimensions');
const guide = figure.querySelector('.size-guide');
const readout = figure.querySelector('#measurements');
const entries = Array.from(document.querySelectorAll('.inventory [data-model]'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const speed = tau / 32;
let turntable, current, selected, playing = !reduced.matches, visible = true;
let angle = 0, active = null, velocity = 0, release = 0, previous = 0, frame = 0;

let measuring = false, fading = false;
guide.addEventListener('transitionstart', () => { fading = true; });
guide.addEventListener('transitioncancel', () => { fading = false; });
guide.addEventListener('transitionend', () => { fading = false; });
measure.addEventListener('click', () => {
  measuring = !measuring;
  figure.classList.toggle('measuring',measuring);
  measure.setAttribute('aria-pressed',measuring);
  measure.textContent = measuring ? 'Hide dimensions' : 'Show dimensions';
  readout.hidden = !measuring;
  canvas.setAttribute('aria-describedby',measuring ? 'turn-help measurements' : 'turn-help');
  requestDraw();
});

function setPlaying(on) {
  playing = on;
  play.textContent = on ? 'Pause motion' : 'Play motion';
  if (!on) velocity = 0;
  requestDraw();
}

function requestDraw() {
  if (!frame && visible && !document.hidden && current) frame = requestAnimationFrame(draw);
}

function draw(now) {
  frame = 0;
  if (!current || !visible || document.hidden) return;
  const dt = Math.min(.05, (now - previous) / 1000);
  previous = now;
  if (!active && playing) {
    const idle = Math.min(1, Math.max(0, (now - release - 550) / 850));
    velocity += (speed * idle - velocity) * (1 - Math.exp(-6 * dt));
    angle += velocity * dt;
    requestDraw();
  }
  const degrees = Math.round((angle / tau * 360 % 360 + 360) % 360);
  if (Number(canvas.getAttribute('aria-valuenow')) !== degrees) {
    canvas.setAttribute('aria-valuenow', degrees);
  }
  turntable.draw(angle,playing && !active ? dt : 0);
}

canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || !current) return;
  canvas.setPointerCapture(e.pointerId);
  active = { id: e.pointerId, x: e.clientX, time: e.timeStamp };
  velocity = 0;
});
canvas.addEventListener('pointermove', e => {
  if (active?.id !== e.pointerId) return;
  const delta = (e.clientX - active.x) * tau / canvas.clientWidth;
  angle += delta;
  const rate = delta * 1000 / Math.max(8, e.timeStamp - active.time);
  velocity = .45 * velocity + .55 * Math.max(-3, Math.min(3, rate));
  active.x = e.clientX;
  active.time = e.timeStamp;
  requestDraw();
});
canvas.addEventListener('lostpointercapture', e => {
  if (active?.id !== e.pointerId) return;
  if (e.timeStamp - active.time > 80 || !playing || reduced.matches) velocity = 0;
  active = null;
  release = performance.now();
  requestDraw();
});
canvas.addEventListener('keydown', e => {
  const step = { ArrowLeft:-1, ArrowRight:1, ArrowDown:-1, ArrowUp:1 }[e.key];
  if (!step && !['Home','End'].includes(e.key)) return;
  e.preventDefault();
  angle = step ? angle + step * tau / 24 : e.key === 'Home' ? 0 : tau - .001;
  velocity = 0;
  release = performance.now();
  requestDraw();
});
play.addEventListener('click', () => setPlaying(!playing));
reduced.addEventListener('change', () => setPlaying(!reduced.matches));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  requestDraw();
}).observe(stage);
document.addEventListener('visibilitychange', requestDraw);

function fallback() {
  current = null;
  fading = false;
  figure.classList.remove('measuring');
  readout.hidden = true;
  still.hidden = false;
  canvas.hidden = controls.hidden = true;
}

async function select(entry) {
  if (entry === selected) return;
  selected = entry;
  for (const button of entries) button.setAttribute('aria-pressed', button === entry);
  const { model, title: label } = entry.dataset;
  title.textContent = label;
  still.src = figure.dataset.path + model + '.webp?v=rig2';
  still.alt = label;
  fallback();
  if (!turntable) return;
  const asset = await turntable.load(model);
  if (!asset || entry !== selected || !turntable) return;
  current = asset;
  active = null;
  velocity = playing ? speed : 0;
  angle = (model === 'r1-a7-d' ? -119 : -29) * tau / 360;
  still.hidden = true;
  canvas.hidden = controls.hidden = false;
  turntable.mount(asset);
  figure.classList.toggle('measuring',measuring);
  readout.hidden = !measuring;
  if (!reduced.matches) {
    stage.animate([{opacity:.48,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
      {duration:360,easing:'cubic-bezier(.22,.78,.24,1)'});
  }
  requestDraw();
}

entries.forEach(entry => entry.addEventListener('click', () => {
  select(entry);
  // On phones the inventory sits below the viewer. Side-by-side lists stay put.
  if (matchMedia('(max-width: 780px)').matches) figure.scrollIntoView({ block:'nearest' });
}));
figure.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
  const index = entries.indexOf(selected) + Number(button.dataset.step);
  select(entries[(index + entries.length) % entries.length]);
}));

// The index and Blender portraits also work on devices without WebGL.
setPlaying(playing);
select(entries[0]);
async function start() {
  const context = canvas.getContext('webgl2', { antialias:true, alpha:true });
  if (!context) return;
  const T = await import('./three.module.js?v=rig2');
  turntable = createStudio(T, context);
  const entry = selected;
  selected = null;
  select(entry);
}
start().catch(fallback);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
canvas.addEventListener('webglcontextrestored', () => {
  const entry = selected;
  selected = null;
  select(entry);
});

// Engrave radial divisions in the platter. The long index is aligned with +X.
function dial(T) {
  const face = document.createElement('canvas');
  face.width = face.height = 1536;
  const pen = face.getContext('2d');
  pen.translate(768,768);
  const finish = pen.createRadialGradient(0,0,0,0,0,768);
  finish.addColorStop(0,'#283f59');
  finish.addColorStop(.96,'#142b48');
  finish.addColorStop(1,'#405b7a');
  pen.fillStyle = finish;
  pen.fillRect(-768,-768,1536,1536);
  for (const radius of [260,495,699,751]) {
    pen.strokeStyle = radius < 600 ? '#627996' : '#97afc9';
    pen.lineWidth = radius < 600 ? 1.7 : 2.8;
    pen.beginPath();
    pen.arc(0,0,radius,0,tau);
    pen.stroke();
  }
  for (let i=0; i<120; i++) {
    pen.fillStyle = i===0 ? '#ffbd71' : i%10 ? '#a3b8cc' : '#edfaff';
    const length = i===0 ? 66 : i%10===0 ? 38 : i%5===0 ? 25 : 11;
    pen.fillRect(747-length,-1.75,length,i===0 ? 11 : 3.5);
    pen.rotate(tau/120);
  }
  const map = new T.CanvasTexture(face);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// Make a contact shadow from the actual footprint, including separate feet and wheels.
// It rides on the platter while the directional shadow tracks the fixed studio light.
function footprint(T, model) {
  const mask = document.createElement('canvas');
  mask.width = mask.height = 512;
  const ink = mask.getContext('2d');
  model.updateMatrixWorld(true);
  model.traverse(part => {
    if (!part.isMesh) return;
    const v = part.geometry.getAttribute('position');
    const m = part.matrixWorld.elements;
    for (let i=0; i<v.count; i++) {
      const x=v.getX(i), y=v.getY(i), z=v.getZ(i);
      const height=m[1]*x + m[5]*y + m[9]*z + m[13];
      if (height > .085) continue;
      const u=m[0]*x + m[4]*y + m[8]*z + m[12];
      const w=m[2]*x + m[6]*y + m[10]*z + m[14];
      ink.fillRect(253+256*u,253+256*w,6,6);
    }
  });
  const texture = document.createElement('canvas');
  texture.width = texture.height = 512;
  const pen = texture.getContext('2d');
  for (const radius of [6,18]) {
    pen.filter = 'blur(' + radius + 'px)';
    pen.drawImage(mask,0,0);
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(texture),transparent:true,opacity:.76,depthWrite:false
  }));
  mesh.rotation.x = -Math.PI/2;
  mesh.position.y = .001;
  model.add(mesh);
}

// Measurements live in the robot's own axes. Only their projection depends on
// the turntable angle, so dragging a paused model cannot change a measurement.
function createRulers(T, rotor, camera) {
  guide.replaceChildren();
  const point = new T.Vector3();
  const bounds = new T.Box3();
  let lastPose, lastModel;
  function sample({model,action}) {
    if (lastModel === model && lastPose === action.time) return;
    lastModel = model;
    lastPose = action.time;
    // Exclude the contact shadow and the platter. Restore yaw before rendering.
    rotor.rotation.y = 0;
    rotor.updateMatrixWorld(true);
    bounds.setFromObject(model,true);
  }
  function project(x,y,z) {
    point.set(x,y,z).applyMatrix4(rotor.matrixWorld).project(camera);
    return { x:260*(1+point.x), y:260*(1-point.y) };
  }
  function mark(tag, style) {
    const el = document.createElementNS(guide.namespaceURI,tag);
    el.setAttribute('class',style);
    guide.append(el);
    return el;
  }
  const leaders = mark('path','extensions');
  function ruler(axis) {
    const rule = mark('path',axis);
    const label = mark('text',axis);
    return (a,b,cm,x,y,opacity=1) => {
      label.setAttribute('opacity',opacity);
      rule.setAttribute('opacity',opacity);
      if (!opacity) return;
      const dx = b.x-a.x, dy = b.y-a.y;
      const length = Math.hypot(dx,dy);
      const angle = Math.atan2(dy,dx)*180/Math.PI;
      let path = 'M0 -6V6 M0 0H'+length+' m0 -6v12';
      // Thin out graduations when looking almost straight along a ruler.
      const spacing = length/cm;
      const step = spacing >= 1.3 ? 5 : spacing >= .65 ? 10 : 20;
      for (let n=step; n*spacing < length-4; n+=step) {
        path += ' M'+(n*spacing)+' 0v'+(n%(step*2) ? 3 : 6);
      }
      rule.setAttribute('d',path);
      rule.setAttribute('transform','translate('+a.x+' '+a.y+') rotate('+angle+')');
      const text = '≈ '+Math.round(cm)+' cm';
      if (text !== label.textContent) label.textContent = text;
      label.setAttribute('x',x);
      label.setAttribute('y',y);
    };
  }
  const edges = ['width','length','width','length'].map(ruler);
  const heightRule = ruler('height');
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  function draw(scale,yaw) {
    const {min,max} = bounds;
    const l = (max.x-min.x)*100/scale, w = (max.z-min.z)*100/scale, h = (max.y-min.y)*100/scale;
    const summary = 'Approximate size in this pose, '+Math.round(l)+' cm long, '+Math.round(w)+' cm wide, '+Math.round(h)+' cm tall.';
    if (readout.textContent !== summary) readout.textContent = summary;

    // Project the four corners in winding order. As an edge turns end-on,
    // hand its scale to the opposite edge without covering the robot.
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const corners = [
      project(min.x,min.y,min.z), project(min.x,min.y,max.z),
      project(max.x,min.y,max.z), project(max.x,min.y,min.z)
    ];
    const drop = 25;
    const base = p => ({x:p.x,y:p.y+drop});
    const blend = v => clamp(v*12,0,1);
    const opacity = [1-blend(-s),blend(c),blend(-s),1-blend(c)];
    const extensions = [];
    corners.forEach((a,i) => {
      const b = corners[(i+1)%4];
      const dx = b.x-a.x, dy = b.y-a.y;
      const offset = -43*dy/Math.hypot(dx,dy);
      const tx = clamp((a.x+b.x)/2+offset,45,475);
      const ty = Math.min(499,(a.y+b.y)/2+drop+26);
      edges[i](base(a),base(b),i%2 ? l : w,tx,ty,opacity[i]);
      if (opacity[i] || opacity[(i+3)%4]) extensions.push('M'+a.x+' '+a.y+'v'+drop);
    });

    // Use the right-hand silhouette for height. Ease the depth across corner
    // changes so the end caps do not jump as the model passes a side view.
    const side = (a,b,d) => (a+b+(b-a)*clamp(d*6,-1,1))/2;
    const rx = side(min.x,max.x,c), rz = side(min.z,max.z,s);
    const foot = project(rx,min.y,rz), top = project(rx,max.y,rz);
    const right = Math.min(501,foot.x+21);
    // Move both ends equally to keep the label inside the stage at full reach.
    const room = Math.max(0,33-top.y);
    top.y += room;
    foot.y += room;
    heightRule({x:right,y:foot.y},{x:right,y:top.y},h,Math.min(476,right),top.y-17);
    leaders.setAttribute('d',extensions.join(' ')+
      ' M'+(right-51)+' '+top.y+'H'+right+' M'+foot.x+' '+foot.y+'H'+right);
  }
  return {sample,draw};
}

function createStudio(T, context) {
  const renderer = new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.01;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const rotor = new T.Group();
  const camera = new T.OrthographicCamera(-1.195,1.195,1.195,-1.195,.1,12);
  const env = new T.PMREMGenerator(renderer);
  const room = new T.RoomEnvironment();
  scene.environment = env.fromScene(room,.035).texture;
  scene.environmentIntensity = .72;
  room.dispose();
  env.dispose();
  scene.add(rotor,new T.HemisphereLight(0xeaf4ff,0x465979,.54));
  const key = new T.DirectionalLight(0xfff3e5,2.24);
  key.position.set(2.8,5,2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-1.6,right:1.6,top:1.95,bottom:-1.25,near:.5,far:10});
  key.shadow.normalBias = .005;
  key.shadow.bias = -.00016;
  key.shadow.radius = 3;
  const edge = new T.DirectionalLight(0xaddbff,3.25);
  edge.position.set(-2,2,-2.5);
  scene.add(key,edge);
  function disc(radius,y,h,material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius,radius,h,192),material);
    mesh.position.y = y;
    rotor.add(mesh);
    return mesh;
  }
  const metal = new T.MeshStandardMaterial({color:0x455a78,metalness:.83,roughness:.31});
  const base = new T.MeshStandardMaterial({color:0x112441,metalness:.68,roughness:.4});
  const face = new T.MeshStandardMaterial({map:dial(T),metalness:.49,roughness:.49});
  disc(.969,-.074,.042,base);
  disc(.998,-.052,.008,new T.MeshBasicMaterial({color:0x8ecaff,toneMapped:false}));
  disc(1,-.024,.048,[metal,face,base]).receiveShadow = true;
  // Diffuse contact shadow under the table, transparent at the edge.
  const shade = document.createElement('canvas');
  shade.width = shade.height = 256;
  const pen = shade.getContext('2d');
  const grad = pen.createRadialGradient(128,128,0,128,128,128);
  grad.addColorStop(0,'#020915ee');
  grad.addColorStop(.7,'#020915ad');
  grad.addColorStop(1,'#02091500');
  pen.fillStyle = grad;
  pen.fillRect(0,0,256,256);
  const shadow = new T.Mesh(new T.PlaneGeometry(2.39,2.39),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = -.10;
  scene.add(shadow);

  const cache = new Map();
  const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  // Changing the canvas size clears WebGL. Resize and repaint in the same frame.
  let resize = true;
  new ResizeObserver(() => {
    resize = true;
    requestDraw();
  }).observe(stage);
  const rulers = createRulers(T,rotor,camera);
  let product;
  return {
    load(model) {
      if (!cache.has(model)) {
        const file = figure.dataset.path + model + '.glb?v=rig2';
        cache.set(model,loader.loadAsync(file).then(({scene,animations}) => {
          scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
          const mixer = new T.AnimationMixer(scene);
          const clip = new T.AnimationClip('Cycle',-1,animations.flatMap(a => a.tracks));
          const action = mixer.clipAction(clip).play();
          const size = new T.Box3().setFromObject(scene,true).getSize(new T.Vector3());
          // Keep headroom for the R1 wave and the As2's stepping sequence.
          const scale = Math.min((model === 'r1-a7-d' ? 1.54 : 1.69) / size.y,
                                 (model === 'as2' ? 1.61 : 1.81) / size.x);
          scene.scale.setScalar(scale);
          const holder = new T.Group();
          holder.add(scene);
          footprint(T,holder);
          const viewCentre = (size.y*scale-.29)/2 + (model === 'r1-a7-d' ? .065 : 0);
          return { holder,model:scene,mixer,action,scale,viewCentre };
        }).catch(error => {
          console.warn('Unable to display the 3D model',error);
          cache.delete(model);
          return null;
        }));
      }
      return cache.get(model);
    },
    mount(asset) {
      if (product) rotor.remove(product.holder);
      product = asset;
      product.action.reset().play();
      rotor.add(asset.holder);
    },
    draw(yaw,dt) {
      const {mixer,scale,viewCentre} = product;
      if (resize) {
        renderer.setSize(stage.clientWidth,stage.clientHeight,false);
        resize = false;
      }
      mixer.update(dt);
      if (measuring || fading) rulers.sample(product);
      camera.position.set(0,viewCentre+1.45,5.82);
      camera.lookAt(0,viewCentre,0);
      rotor.rotation.y = yaw;
      renderer.render(scene,camera);
      if (measuring || fading) rulers.draw(scale,yaw);
    }
  };
}
