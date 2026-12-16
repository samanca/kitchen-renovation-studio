// Three.js r180, bundled under web/vendor. CAD coordinates stay Z-up and in mm.
import * as THREE from './vendor/three.module.min.js';

const v3 = xyz => new THREE.Vector3(...xyz);
const finishes = {
    light_oak: 0xc4a17b, oak: 0xc4a17b, plywood: 0xdec8a7, stone: 0xe1d8c7,
    brass: 0xb69157, brushed_brass: 0xb69157, fireclay: 0xf0ece3, glass: 0xa3c3be,
    satin_pull:0xcfd1d3, smoked_glass: 0x11151a, bronze: 0x65452b, bond: 0xaaa090, graphite_polymer: 0x4f5457, sage_polymer: 0x75997d, stainless: 0xb6b9b6, hardware: 0x7c7d78, walnut: 0x85624d,
};
const VIEWS = {nellie:[3.04,.07],garage:[3.03,.09],pockets:[2.99,.17],uppers:[2.58,.30],returnwall:[Math.PI/2,0],spicebook:[2.44,.13],oils:[-2.44,.14],hoodopen:[Math.PI,-.065],hoodclosed:[2.96,-.065],boards:[-1.89,.43],bakeware:[3.04,.09],sponge:[.09,1.18],sinktip:[.31,.69],fruit:[3.11,1.24],drygoods:[3.11,1.24],grains:[3.11,1.24],islandplan:[0,Math.PI/2-.001],waste:[.69,.46],service:[.04,.04],carriage:[2.59,.54],flatware:[3.11,1.22],tools:[3.11,1.22],wraps:[3.11,1.22],baking:[3.11,1.22],coffee:[3.09,.045],extended:[2.68,.33],cookware:[2.9,.31],oven:[2.94,.15],fridge:[1.85,.14],folded:[2.82,.14],cooking:[Math.PI,0],cookopen:[2.66,.21],spices:[2.05,.31],produce:[2.74,.43],hero:[.48,.39],wrap:[Math.PI+.516,.41],storage:[.32,.65],front:[0,0],rear:[Math.PI,0],side:[Math.PI/2,0],top:[0,Math.PI/2-.001]};

function textures() {
    const cache = new Map();
    return {
        get(kind) {
            if (!['wood','stone'].includes(kind)) return null;
            if (cache.has(kind)) return cache.get(kind);
            const c = document.createElement('canvas');
            c.width = 384; c.height = 384;
            const ctx = c.getContext('2d');
            const pic = ctx.createImageData(c.width,c.height);
            for (let j=0; j<c.height; j++) for (let i=0;i<c.width;i++) {
                const u=i/c.width, v=j/c.height;
                const wave = Math.sin(u*2*Math.PI*6 + 1.2*Math.sin(v*2*Math.PI)+.7*Math.sin(u*2*Math.PI*19+.3*Math.sin(v*4*Math.PI)));
                const grain = Math.sin(u*2*Math.PI*110+.9*wave+.34*Math.sin(v*2*Math.PI));
                const ridge = Math.abs(Math.sin(2*Math.PI*(u+2*v+.25*Math.sin(4*Math.PI*v)+.105*Math.sin(6*Math.PI*u))+.1*Math.sin(18*Math.PI*u)));
                const value = kind==='wood' ? 238+8*wave+6*grain : 251-20*Math.exp(-13*ridge)-5*Math.exp(-3*ridge);
                const k=(j*c.width+i)*4;
                pic.data[k]=value; pic.data[k+1]=value; pic.data[k+2]=value; pic.data[k+3]=255;
            }
            ctx.putImageData(pic,0,0);
            const tex = new THREE.CanvasTexture(c);
            tex.colorSpace=THREE.SRGBColorSpace;
            tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            cache.set(kind,tex);
            return tex;
        },
        dispose() {for (const item of cache.values()) item.dispose();}
    };
}

function surface(part, tex) {
    const key=part.material.toLowerCase();
    const metallic=/brass|bronze|steel|stainless|satin_pull|hardware/.test(key);
    const kind=/oak|plywood|walnut/.test(key)?'wood':/stone|quartz|xtone/.test(key)?'stone':null;
    const color = part.appliance&&key==='hardware'?0x27272a:finishes[key] ?? (metallic ? 0xb69157 : 0xbebcb2);
    return new THREE.MeshStandardMaterial({
        color, roughness:metallic?.34:.59, metalness:metallic?.55:0,
        side:THREE.DoubleSide, map:tex.get(kind), transparent:key==='glass',opacity:key==='glass'?.55:1,
    });
}

function cadGeometry(part) {
    const pos=[],uv=[];
    const axis=[0,1,2].sort((a,b)=>(part.bounds[1][b]-part.bounds[0][b])-(part.bounds[1][a]-part.bounds[0][a]))[0];
    for (const ids of part.faces) {
        const [a,b,c] = ids.map(i=>v3(part.vertices[i]));
        const n=b.clone().sub(a).cross(c.clone().sub(a));
        const normal=[0,1,2].sort((i,j)=>Math.abs(n.getComponent(j))-Math.abs(n.getComponent(i)))[0];
        const plane=[0,1,2].filter(i=>i!==normal);
        const along=plane.includes(axis)?axis:plane[0], across=plane.find(i=>i!==along);
        for (const v of [a,b,c]) {
            pos.push(v.x,v.y,v.z);
            if (part.material==='stone') uv.push((v.x+.33*v.y)/2100,(v.y+.79*v.z+.13*v.x)/1600);
            else uv.push(v.getComponent(across)/380,v.getComponent(along)/880);
        }
    }
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
    return mesh;
}

function posedMatrix(part, mode, center) {
    const m=new THREE.Matrix4();
    const motion=part.motion;
    if (mode==='open' && motion?.kind==='tilt') {
        const [x,y,z]=motion.pivot;
        return m.makeTranslation(x,y,z).multiply(new THREE.Matrix4().makeRotationX(THREE.MathUtils.degToRad(motion.angle_deg)))
            .multiply(new THREE.Matrix4().makeTranslation(-x,-y,-z));
    }
    if (mode==='open' && motion?.kind==='slide') return m.makeTranslation(...motion.travel);
    if ((mode==='open'||(mode==='folded'&&motion?.fold)) && motion?.kind==='hinge') {
        const [x,y,z]=motion.pivot;
        // The free half rotates around a joint carried by the fixed half.
        const [length,offset,travel]=motion.fold||[0,0,0];
        const dx=(motion.mirror?-1:1)*(offset-length),dy=length+offset-(mode==='open'?travel:0);
        return m.makeTranslation(x+dx,y+dy,z).multiply(new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(motion.angle_deg)))
            .multiply(new THREE.Matrix4().makeTranslation(-x,-y,-z));
    }
    if (mode==='exploded') {
        const mid=v3(part.bounds[0]).lerp(v3(part.bounds[1]),.5).sub(center);
        return m.makeTranslation(mid.x*.46,mid.y*.8,mid.z*.58+center.z*.58);
    }
    return m;
}

function clipped(vertices, x) {
    if(x===null)return vertices;
    const poly=[];
    for(let i=0;i<vertices.length;i++){
        const a=vertices[i],b=vertices[(i+1)%vertices.length];
        if(a.x<=x)poly.push(a);
        if((a.x<x)!==(b.x<x)) poly.push(a.clone().lerp(b,(x-a.x)/(b.x-a.x)));
    }
    return poly;
}

/** onSelect receives the selected part record. Passing null clears the selection. */
export function createViewport(canvas, model, {onSelect=()=>{}}={}) {
    let renderer=null,ctx=null,resizeFrame=null;
    try {
        const gl=canvas.getContext('webgl2',{antialias:true, alpha:false});
        if(gl)renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true});
    } catch (_) { /* The same mesh has a Canvas2D presentation on GPU-free systems. */ }
    if (!renderer) ctx=canvas.getContext('2d');
    if(!renderer&&!ctx) throw Error('Canvas rendering is unavailable in this browser.');
    canvas.style.touchAction='none';
    canvas.style.cursor='grab';
    if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;
    const scene=new THREE.Scene(), group=new THREE.Group(), tex=textures();
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,1,50000);
    camera.up.set(0,0,1);
    scene.background=new THREE.Color(0xeae7e0);
    scene.add(group);
    const hemi=new THREE.HemisphereLight(0xfff8eb,0x917e63,1.6);
    const key=new THREE.DirectionalLight(0xfff1dc,2.4);
    const fill=new THREE.DirectionalLight(0xe1edff,1);
    scene.add(hemi,key,fill,key.target,fill.target);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(1,1), new THREE.MeshStandardMaterial({color:0xebe8e1,roughness:1}));
    floor.receiveShadow=true;
    scene.add(floor);
    const section=new THREE.Plane(new THREE.Vector3(-1,0,0),0);
    const bounds=new THREE.Box3(), center=new THREE.Vector3(), target=new THREE.Vector3();
    const raycaster=new THREE.Raycaster();
    let w=1,h=1,span=1000,half=800,yaw=0,pitch=0,zoom=1,mode='closed',selected=null;
    let activePointer=null,pointerDown=null,moved=false,panMode=false,mid=null;
    let pixelsW=1,pixelsH=1;
    if(renderer){
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
        renderer.shadowMap.enabled=true;
        renderer.shadowMap.type=THREE.PCFSoftShadowMap;
        renderer.localClippingEnabled=true;
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        key.castShadow=true;
        key.shadow.mapSize.set(2048,2048);
        key.shadow.normalBias=1.0;
        key.shadow.bias=-.0001;
    }
    function redraw(){if(resizeFrame===null)resizeFrame=requestAnimationFrame(draw);}
    function rebuild() {
        for(const mesh of group.children.slice()){
            group.remove(mesh);
            mesh.geometry.dispose();mesh.material.dispose();
        }
        bounds.makeEmpty();
        for(const p of model.parts){
            const mesh=new THREE.Mesh(cadGeometry(p),surface(p,tex));
            mesh.userData.part=p;mesh.name=p.id;mesh.matrixAutoUpdate=false;
            mesh.castShadow=true;mesh.receiveShadow=true;
            group.add(mesh);
            bounds.expandByPoint(v3(p.bounds[0]));bounds.expandByPoint(v3(p.bounds[1]));
        }
        if(bounds.isEmpty())bounds.set(v3([-500,-500,0]),v3([500,500,1000]));
        bounds.getCenter(center);
        const dims=bounds.getSize(new THREE.Vector3());
        span=Math.max(dims.x,dims.y,dims.z,1);
        floor.scale.setScalar(span*80);
        floor.position.set(center.x,center.y,bounds.min.z-1.5);
        key.position.copy(center).add(v3([-1.22,-1.7,2.15]).multiplyScalar(span));
        fill.position.copy(center).add(v3([1.4,.3,1.16]).multiplyScalar(span));
        key.target.position.copy(center);fill.target.position.copy(center);
        Object.assign(key.shadow.camera,{left:-span*1.65,right:span*1.65,top:span*1.65,bottom:-span*1.65,near:span*.1,far:span*7});
        key.shadow.camera.updateProjectionMatrix();
        section.constant=center.x;
        setMode(mode);
        setView('hero');
    }
    const wingAngles=new Map();
    function setRelease(id,phase){
        const action=model.door_actions.push[id];
        const angle=phase==='closed'?0:action[phase+'_deg'];
        wingAngles.set(id,angle*Math.sign(action.open_deg));
        overrides.set(id,angle!==0);
        updatePose();
    }
    function setWing(id,degrees){
        wingAngles.set(id,degrees);
        overrides.set(id,degrees>0);
        updatePose();
    }
    const overrides=new Map();
    let activeTray=0,activeBank=0;
    function showBank(index){
        activeBank=index;
        overrides.set('PEN-PRODUCE-DOOR',true);
        updatePose();
    }
    function showTray(index){
        if(!model.cookware || !Number.isInteger(index) || index<0 || index>4)return;
        activeTray=index;
        overrides.set('PEN-COOKWARE',true);
        updatePose();
    }
    function setMode(value){
        if(!['waste','folded','closed','open','storage','exploded','section'].includes(value))throw Error('Unknown model pose.');
        activeTray=0;activeBank=0;
        mode=value;
        wingAngles.clear();overrides.clear();
        updatePose();
    }
    function groupIsOpen(id){
        if (overrides.has(id)) return overrides.get(id);
        if (stationView==='pockets' && mode==='open') return ['PEN-RIGHT-FOLD','PEN-LEFT-FOLD','PEN-PLATES-LOWER','PEN-PLATES-UPPER'].includes(id);
        if (stationView==='sinktip' && mode==='open') return id==='ISL-SINK-TILT';
        if (mode==='waste') return id===model.appliance_layout.sink_storage.motion_group;
        if (mode === 'storage') {
            const plan = model.appliance_layout;
            return id === plan.microwave_storage.motion_group || id === plan.sink_storage.motion_group;
        }
        return mode === 'open';
    }
    function toggleGroup(id){
        if(!id || !group.children.some(m=>m.userData.part.motion_group===id))return;
        wingAngles.delete(id);overrides.set(id,!groupIsOpen(id));
        updatePose();
    }
    let stationView='';
    function updatePose(){
        for(const mesh of group.children){
            const p=mesh.userData.part;
            const pose=(['waste','open','closed','storage'].includes(mode)) && p.motion_group ? (groupIsOpen(p.motion_group)?'open':'closed') : mode;
            const angle=wingAngles.get(p.motion_group);
            const part=angle===undefined?p:{...p,motion:{...p.motion,angle_deg:Math.sign(p.motion.angle_deg)*angle}};
            mesh.matrix.copy(posedMatrix(part,pose,center));
            if(['pockets','coffee','cookopen'].includes(stationView)&&['PEN-RIGHT-FOLD','PEN-BAR-SWING'].includes(p.motion_group)&&p.motion?.stage==='extend')mesh.matrix.identity();
            if(stationView==='bakeware' && p.motion?.stage==='extend')mesh.matrix.identity();
            if(['produce','cookopen'].includes(stationView) && p.motion_group==='PEN-PRODUCE-DOOR' && p.motion?.stage==='extend'){
                const row=model.pantry.rows.findIndex(r=>p.id.startsWith(r.group+'-'))+1;
                mesh.matrix.elements[13]*=activeBank?Number(activeBank===row):row/3;
            }
            if(p.level && pose==='open' && p.motion?.stage==='extend'){
                const fraction=activeTray ? Number(activeTray===p.level) : (5-p.level)/4;
                mesh.matrix.elements[13]*=fraction;
            }
            mesh.matrixWorldNeedsUpdate=true;
            mesh.material.clippingPlanes=mode==='section'?[section]:[];
            mesh.material.clipShadows=true;
        }
        if(mode==='section'){ yaw=.8; pitch=.34; }
        group.updateMatrixWorld(true);
        fit();
        redraw();
    }
    function fit(){
        const boundsPose=new THREE.Box3();
        for(const m of group.children) if(m.visible)boundsPose.expandByObject(m);
        boundsPose.getCenter(target);
        if(boundsPose.isEmpty())target.copy(center);
        // Project all posed bounds to fit the assembly in the actual viewport.
        const dir=direction(), right=new THREE.Vector3().crossVectors(camera.up,dir).normalize(), up=dir.clone().cross(right);
        let extent=stationView.startsWith('product-')?1:span*.085;
        for(const m of group.children){
            if(!m.visible)continue;
            const [lo,hi]=m.userData.part.bounds;
            for(let i=0;i<8;i++){
                const v=v3([i&1?hi[0]:lo[0],i&2?hi[1]:lo[1],i&4?hi[2]:lo[2]]).applyMatrix4(m.matrix).sub(target);
                extent=Math.max(extent,Math.abs(v.dot(right))*h/w,Math.abs(v.dot(up)));
            }
        }
        half=extent*1.17;
        zoom=1;
    }
    function direction(){return v3([Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)]);}
    function setView(view){
        stationView=view;
        const drawer=model.pantry?.rows[["fruit","drygoods","grains"].indexOf(view)]||model.drawers?.levels.find(row=>row.view===view);
        const product=model.garage?.flatMap(row=>row.items).find(i=>i.view===view);
        if(product){
            for(const m of group.children)m.visible=m.userData.part.appliance===product.model;
            yaw=product.sideways?4.18:['BTA730XL','BCI600XL'].includes(product.model)?4.08:3.57;
            pitch=product.sideways||['BTA730XL','BCI600XL'].includes(product.model)?.52:.30;
            updatePose();return;
        }
        if(!(view in VIEWS))throw Error('Unknown camera view.');
        for(const m of group.children){
            const id=m.userData.part.id;
            m.visible=model.garage&&view==='front'?id.startsWith('ISL-'):
                view==='nellie'?id.startsWith('PEN-UPPER-LEFT-')&&!id.includes('-FACE-'):
                view==='garage'?/^PEN-(RIGHT-(?!LOW)|UPPER-COFFEE-)/.test(id)&&!id.includes('-FACE-'):
                model.garage&&['coffee','extended'].includes(view)?/^PEN-(BAR-|COFFEE-|FOLD-(?!LOW|VOLUME|BASE)|UPRETURN-PANTRY-)/.test(id)&&!id.includes('-FACE-'):
                model.garage&&/^PEN-(BAR-|COFFEE-)/.test(id)&&['cooking','cookopen','pockets','folded','returnwall'].includes(view)?view==='returnwall':
                view==='pockets'?/^PEN-(LEFT-|RIGHT-|BAR-|COFFEE-|UPPER-|HOOD-|COOK-|GAS-)/.test(id)&&!/^PEN-(COOK-TOE|RIGHT-LOW)/.test(id):
                view==='returnwall'?/^PEN-(UPRETURN-|SLIDE-|FOLD-|COLD-|CORNER-SCRIBE)/.test(id):
                view==='uppers'?/^PEN-(UPPER-|UPRETURN-|CORNER-)/.test(id)&&!id.includes('-FACE-')&&m.userData.part.bounds[0][2]>=model.room.tier_joint:
                view==='spicebook'?id.startsWith('PEN-HOOD-R-'):
                view==='oils'?id.startsWith('PEN-HOOD-L-'):
                ['hoodopen','hoodclosed'].includes(view)?/^PEN-(HOOD-|GAS-|COOK-(?!TOE))/.test(id):
                view==='sponge'?m.userData.part.motion_group==='ISL-SINK-TILT'||id==='ISL-SINK-PUSH':
                view==='service'&&m.userData.part.motion_group==='ISL-SINK-TILT'?false:
                ['sinktip','islandplan'].includes(view)?id.startsWith('ISL-'):
                ['waste','service','carriage'].includes(view)?id.startsWith('ISL-')&&
                (view==='waste'||(m.userData.part.motion_group===model.appliance_layout.sink_storage.motion_group)===(view==='carriage')):
                drawer?(m.userData.part.motion_group===drawer.group||
                    (m.userData.part.motion_group==='PEN-PRODUCE-DOOR'&&id.startsWith(drawer.group+'-'))):
                ['coffee','extended'].includes(view)?(/^PEN-(RIGHT-(?!LOW)|COFFEE-|BAR-)/.test(id)||(model.room.fridge_sections===1&&/^PEN-UPPER-COFFEE-(?!FACE-)/.test(id))):
                ['cookware','bakeware'].includes(view)?id.startsWith('PEN-DR-'):
                view==='oven'?id.startsWith('PEN-OVEN-')&&!/-(BASE|REVEAL)$/.test(id):
                view==='fridge'?/^PEN-COLD-(?!CROWN|UPPER)/.test(id):
                ['boards','spices'].includes(view)?id.startsWith('PEN-SPICE-'):
                view==='produce'?/^PEN-(PRODUCE-|RIGHT-LOW)/.test(id):
                ['folded','cooking','cookopen'].includes(view)?/^PEN-(?!CORNER-|UPRETURN-|SLIDE-|FOLD-|COLD-)/.test(id):true;
        }
        [yaw,pitch]=model.room&&view==='hero'?[2.57,.50]:model.garage&&view==='coffee'?[1.65,.09]:model.garage&&view==='extended'?[1.97,.35]:VIEWS[view];updatePose();
    }
    function updateCamera(){
        const scale=half/zoom;
        Object.assign(camera,{left:-scale*w/h,right:scale*w/h,top:scale,bottom:-scale,near:span*.001,far:span*110});
        camera.position.copy(target).addScaledVector(direction(),span*6);
        camera.lookAt(target);
        camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    }
    function painter(){
        ctx.setTransform(pixelsW/w,0,0,pixelsH/h,0,0);
        const bg=ctx.createLinearGradient(0,0,0,h);
        bg.addColorStop(0,'#e6e3dc');bg.addColorStop(1,'#f2efe9');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
        const shadow=center.clone();shadow.z=bounds.min.z-1;
        shadow.project(camera);
        ctx.save();ctx.translate((shadow.x+1)*w/2,(1-shadow.y)*h/2);
        ctx.scale(Math.max(w*.3,1),Math.max(h*.064,1));
        const wash=ctx.createRadialGradient(0,0,.08,0,0,1);
        wash.addColorStop(0,'rgba(72,60,44,.20)');wash.addColorStop(1,'rgba(72,60,44,0)');
        ctx.fillStyle=wash;ctx.fillRect(-1,-1,2,2);ctx.restore();
        const faces=[];
        for(const mesh of group.children){
            const p=mesh.userData.part;
            const points=p.vertices.map(v=>v3(v).applyMatrix4(mesh.matrix));
            const color=new THREE.Color(mesh.material.color);
            for(const indices of p.faces){
                const poly=clipped(indices.map(i=>points[i]),mode==='section'?section.constant:null);
                if(poly.length<3)continue;
                const n=poly[1].clone().sub(poly[0]).cross(poly[2].clone().sub(poly[0])).normalize();
                if(n.dot(direction())<=0)continue;
                const pts=poly.map(v=>v.clone().project(camera));
                const lum=.74+.23*Math.max(0,n.z)+.11*Math.max(0,-n.y)-.12*Math.max(0,n.x);
                const c=(p.id===selected?new THREE.Color(0x96aa78):color.clone()).multiplyScalar(lum);
                faces.push({z:pts.reduce((a,v)=>a+v.z,0)/pts.length,pts,c:'#'+c.getHexString()});
            }
        }
        faces.sort((a,b)=>b.z-a.z);
        for(const f of faces){
            ctx.beginPath();
            f.pts.forEach((v,i)=>ctx[i?'lineTo':'moveTo']((v.x+1)*w/2,(1-v.y)*h/2));
            ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.lineWidth=.45;ctx.strokeStyle=f.c;ctx.stroke();
        }
    }
    function draw(){
        resizeFrame=null;
        const rect=canvas.getBoundingClientRect();
        const nw=Math.max(1,rect.width),nh=Math.max(1,rect.height);
        if(nw!==w||nh!==h){
            w=nw;h=nh;
            if(renderer)renderer.setSize(w,h,false);
            else{
                const ratio=Math.min(window.devicePixelRatio||1,2);
                pixelsW=canvas.width=Math.round(w*ratio);pixelsH=canvas.height=Math.round(h*ratio);
            }
            fit();
        }
        updateCamera();
        if(renderer)renderer.render(scene,camera);else painter();
    }
    function select(id){
        selected=id;
        for(const m of group.children){
            m.material.emissive.setHex(m.userData.part.id===id?0x49642a:0);
            m.material.emissiveIntensity=.65;
        }
        redraw();
    }
    function pick(e){
        const r=canvas.getBoundingClientRect();
        raycaster.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
        const hit=raycaster.intersectObjects(group.children.filter(m=>m.visible),false).find(h=>mode!=='section'||h.point.x<=section.constant+.02);
        const part=hit?.object.userData.part||null;
        select(part?.id||null);onSelect(part);
    }
    function scale(factor){zoom=THREE.MathUtils.clamp(zoom*factor,.18,14);redraw();}
    function down(e){
        if(activePointer!==null)return;
        activePointer=e.pointerId;pointerDown=[e.clientX,e.clientY];mid=pointerDown;
        moved=false;panMode=e.shiftKey||e.button===1||e.button===2;
        canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
    }
    function move(e){
        if(e.pointerId!==activePointer)return;
        const dx=e.clientX-mid[0],dy=e.clientY-mid[1];mid=[e.clientX,e.clientY];
        moved ||= Math.hypot(e.clientX-pointerDown[0],e.clientY-pointerDown[1])>3;
        if(!moved)return;
        if(panMode){
            const k=2*half/(zoom*h);
            target.addScaledVector(v3([1,0,0]).applyQuaternion(camera.quaternion),-dx*k);
            target.addScaledVector(v3([0,1,0]).applyQuaternion(camera.quaternion),dy*k);
        } else{
            yaw-=dx*.007;pitch=THREE.MathUtils.clamp(pitch+dy*.007,-.20,Math.PI/2-.002);
        }
        redraw();
    }
    function up(e){
        if(e.pointerId!==activePointer)return;
        activePointer=null;canvas.style.cursor='grab';
        if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
        if(!moved&&e.type==='pointerup'&&e.button===0)pick(e);
    }
    function wheel(e){e.preventDefault();scale(Math.exp(-Math.sign(e.deltaY)*.12));}
    function keydown(e){
        if(e.key==='+'||e.key==='=')scale(1.2);
        else if(e.key==='-')scale(1/1.2);
        else if(e.key==='Home')setView('hero');
        else if(e.key==='ArrowLeft')yaw-=.12;
        else if(e.key==='ArrowRight')yaw+=.12;
        else if(e.key==='ArrowUp')pitch=Math.min(pitch+.10,Math.PI/2-.002);
        else if(e.key==='ArrowDown')pitch=Math.max(pitch-.10,-.20);
        else return;
        e.preventDefault();redraw();
    }
    const noMenu=e=>e.preventDefault();
    const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,wheel,keydown,contextmenu:noMenu};
    for(const [name,listener] of Object.entries(events))canvas.addEventListener(name,listener,{passive:false});
    const observer=new ResizeObserver(redraw);observer.observe(canvas);
    rebuild();redraw();
    function highlightShelf(row){
        for(const m of group.children){
            const id=m.userData.part.id;
            if(m.userData.part.appliance||/^PEN-RIGHT-.*-(BASE|BODY|LID)$/.test(id))m.visible=!row||row.items.some(item=>id.startsWith('PEN-RIGHT-'+item.model+'-'));
        }
        updatePose();
    }
    function showRear(rear){
        for(const m of group.children)if(m.userData.part.nest?.endsWith('-1'))m.visible=!rear;
        updatePose();
    }
    return { showRear,setMode,setView,highlightShelf,setWing,setRelease,showTray,showBank,select,toggleGroup,groupIsOpen,zoom:scale,reset:()=>setView('hero'),
        setModel(value){model=value;selected=null;rebuild();},
        renderer: renderer?'WebGL2':'Canvas2D',
        destroy(){observer.disconnect();if(resizeFrame!==null)cancelAnimationFrame(resizeFrame);
            for(const [name,listener] of Object.entries(events))canvas.removeEventListener(name,listener);
            for(const m of group.children){m.geometry.dispose();m.material.dispose();}
            floor.geometry.dispose();floor.material.dispose();key.shadow.dispose();tex.dispose();renderer?.dispose();}
    };
}
