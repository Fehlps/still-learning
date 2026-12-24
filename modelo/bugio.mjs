import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFileSync} from 'node:fs'
import {readFile as read} from 'node:fs/promises'
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const root=new T.Group();root.name='Alouatta_caraya'
const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c), TAU=Math.PI*2
let seed=47
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const coat=0x29272a, mane=0x201e20, mantle=0x353132, skin=0x514748, lip=0x423636, shadow=0x181314
const hair=[],hn=[],hc=[],hi=[]
const mats=new Map()
function mesh(name,geo,c,roughness=.82){
 const key=c+':'+roughness
 if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color:c,roughness}))
 const m=new T.Mesh(geo,mats.get(key));m.name=name;root.add(m);return m
}
const orb=new T.SphereGeometry(1,28,18)
function oval(name,c,x,y,z,a,b,d,rz=0,ry=0,rx=0,rough=.82){
 const m=mesh(name,orb,c,rough);m.position.set(x,y,z);m.scale.set(a,b,d);m.rotation.set(rx,ry,rz);return m
}
function line(name,c,r,pts){
 const path=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
 return mesh(name,new T.TubeGeometry(path,pts.length*4,r,8),c)
}
function sample(rows,t){
 const f=t*(rows.length-1),i=Math.floor(f),u=f-i,p=k=>rows[T.MathUtils.clamp(i+k,0,rows.length-1)]
 return p(0).map((v,j)=>{const a=p(-1)[j],b=p(1)[j],d=p(2)[j];return v+.5*u*((b-a)+u*((2*a-5*v+4*b-d)+u*(3*(v-b)+d-a)))})
}
// Tapered sections along a limb or along the spine. Local radius varies independently on each axis.
function loft(name,c,rows,flow=null,len=.1,ratio=1,axis='y',sides=24){
 const vs=[],ix=[],N=rows.length*4
 const curve=new T.CatmullRomCurve3(rows.map(a=>V(...a.slice(0,3))),false,'catmullrom')
 const frames=axis==='free'?curve.computeFrenetFrames(N,false):null
 for(let k=0;k<=N;k++){
 const t=k/N,[x,y,z,a,b]=sample(rows,axis==="free"?curve.getUtoTmapping(t):t)
 for(let j=0;j<sides;j++){
 const u=j*TAU/sides,w=Math.max(.0003,a)*Math.cos(u),h=Math.max(.0003,b)*Math.sin(u)
 const p=axis==='free'?curve.getPointAt(t).addScaledVector(frames.normals[k],w).addScaledVector(frames.binormals[k],h):axis==='y'?V(x+w,y,z+h):V(x+w,y+h,z)
 vs.push(...p.toArray())
 const i=k*sides+j,l=k*sides+(j+1)%sides
 if(k){if(axis!=='z')ix.push(i-sides,l-sides,i,i,l-sides,l);else ix.push(i-sides,i,l-sides,i,l,l-sides)}
 }
 }
 const geo=new T.BufferGeometry();geo.setIndex(ix);geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.computeVertexNormals()
 const m=mesh(name,geo,c)
 if(flow)groom(geo,flow,len,c,ratio)
 return m
}
// Each strand follows a projected flow field. Short undercoat and longer guard hairs share surface normals.
function groom(geo,flow,len,c,ratio){
 const {position:P,normal:N}=geo.attributes,base=C(c)
 for(let i=0;i<geo.index.count;i+=3){
 const ids=[0,1,2].map(k=>geo.index.getX(i+k)),[a,b,d]=ids.map(j=>V().fromBufferAttribute(P,j))
 const area=b.clone().sub(a).cross(d.clone().sub(a)).length()*.5
 const count=Math.floor(area*ratio*735+rnd())
 for(let j=0;j<count;j++){
 let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}
 const p=a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(d,v)
 const n=V();ids.forEach((id,k)=>n.addScaledVector(V().fromBufferAttribute(N,id),[1-u-v,u,v][k]));n.normalize()
 const f=flow(p,n);if(!f)continue
 const wave=Math.sin(27*p.x+8*p.z)*Math.sin(14*p.y-4*p.z)
 const dir=f.addScaledVector(n,-f.dot(n)).normalize().add(V(.16*wave+.19*(rnd()-.5),.15*(rnd()-.5),.18*(rnd()-.5))).normalize()
 const cross=dir.clone().cross(n).normalize(),L=len*(.59+rnd()*.81),w=(.002+rnd()*.008)*Math.min(1,len*10)
 const pigment=base.clone().multiplyScalar(.52+rnd()**2*1.9+.22*wave)
 const k=hair.length/3
 for(const t of [0,.48,1]){
 const q=p.clone().addScaledVector(n,L*(-.043+.325*t+.079*Math.sin(t*Math.PI))).addScaledVector(dir,L*t).addScaledVector(cross,t*t*L*.097*wave)
 const col=pigment.clone().multiplyScalar(.68+t*.7)
 for(const s of t===1?[0]:[-1,1]){
 hair.push(...q.clone().addScaledVector(cross,w*s*(1-t*.57)).toArray())
 hn.push(...n.clone().addScaledVector(cross,s*.18).normalize().toArray())
 hc.push(...col.toArray().map(v=>Math.min(255,Math.round(v*255))))
 }
 }
 hi.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4)
 }
 }
}
const fall=()=>V(0,-1,-.23),back=(p,n)=>V(0,-.63,-1),down=(p,n)=>V(p.x*.32,-1,.12)
// The thorax is deep at the shoulder and narrows behind the rib cage.
loft('Tronco',coat,[[0,1.92,1.41,.01,.01],[0,1.86,1.2,.46,.527],[0,1.84,.85,.556,.755],[0,1.809,.4,.57,.789],[0,1.755,-.15,.595,.755],[0,1.79,-.62,.523,.644],[0,1.871,-1.13,.529,.615],[0,1.913,-1.52,.455,.489],[0,1.93,-1.78,.01,.01]],back,.193,1,'z',40)
loft('Cernelha',mantle,[[0,2.34,1.77,.01,.01],[0,2.29,1.45,.523,.44],[0,2.22,1.01,.625,.552],[0,2.174,.657,.578,.56],[0,2.16,.12,.447,.423],[0,2.11,-.73,.01,.01]],back,.215,1.06,'z')
for(const s of [-1,1]){
 const k=s===1?'E':'D',f=s*.259,h=-s*.163
 loft('Braco_'+k,coat,[[s*.432,2.536,.836,.008,.008],[s*.51,2.337,.834,.256,.319],[s*.513,2.067,.828,.301,.395],[s*.545,1.765,.73+f*.29,.237,.304],[s*.586,1.337,.581+f*.61,.18,.228],[s*.587,1.189,.625+f*.69,.187,.228],[s*.56,.999,.76+f*.81,.182,.203],[s*.503,.578,1.023+f,.138,.153],[s*.467,.298,1.151+f,.108,.12],[s*.466,.18,1.185+f,.073,.082]],fall,.125)
 loft('Coxa_'+k,coat,[[s*.302,2.387,-1.31,.01,.01],[s*.39,2.19,-1.316,.284,.36],[s*.404,1.917,-1.311,.363,.488],[s*.435,1.645,-1.16,.35,.458],[s*.493,1.334,-.969+h,.273,.336],[s*.507,1.075,-.824+h,.215,.228],[s*.509,.909,-.83+h,.023,.048]],fall,.145)
 loft('Perna_'+k,mane,[[s*.515,1.292,-.891+h,.014,.04],[s*.513,1.09,-.948+h,.206,.241],[s*.509,.947,-1.107+h,.193,.265],[s*.475,.703,-1.313+h,.174,.204],[s*.45,.399,-1.506+h,.123,.159],[s*.448,.201,-1.572+h,.102,.121],[s*.448,.11,-1.582+h,.051,.073]],fall,.092)
 for(const fore of [true,false]){
 const x=fore?s*.464:s*.448,z=fore?1.143+f:-1.621+h,L=fore?.276:.448
 loft('Palma_'+k,0x403b3a,[[x,.078,z+L+.045,.01,.014],[x,.089,z+L,.154,.074],[x,.117,z+L*.61,.145,.114],[x,.155,z+L*.17,.111,.15],[x,.121,z-.048,.097,.116],[x,.114,z-.107,.017,.018]],null,.08,1,'z',16)
 for(let i=0;i<4;i++){
 const e=(i-1.5)*s*.071,b=z+L-.019,l=[.23,.271,.251,.188][i]*(fore?1:.83)
 loft('Dedo_'+k+i,skin,[[x+e*1.27,.028,b+l+.022,.004,.002],[x+e*1.26,.035,b+l,.031,.03],[x+e*1.23,.051,b+l*.756,.036,.041],[x+e*1.16,.092,b+l*.506,.033,.037],[x+e*1.1,.1,b+l*.33,.036,.043],[x+e,.092,b,.042,.05],[x+e,.09,b-.071,.013,.025]],null,.1,1,'z',10)
 oval('Unha',0x2e2928,x+e*1.26,.058,b+l,.022,.009,.033,0,0,.42)
 }
 line('Polegar_'+k,skin,.041,[[x-s*.079,.11,z+L*.39],[x-s*.164,.072,z+L*.51],[x-s*.203,.047,z+L*.7],[x-s*.207,.042,z+L*.79]])
 oval('Ponta',skin,x-s*.207,.042,z+L*.79,.041,.041,.043)
 }
}
const cauda=[[0,2,-1.49,.163],[.13,2.21,-1.908,.143],[.385,2.482,-2.393,.12],[.733,2.568,-2.91,.112],[1.02,2.343,-3.32,.095],[1.158,1.836,-3.48,.09],[1.18,1.25,-3.396,.085],[1.053,.888,-3.051,.078],[.863,.883,-2.733,.069],[.697,1.123,-2.68,.062],[.69,1.268,-2.826,.057],[.749,1.204,-2.941,.05],[.777,1.177,-2.954,.046]]
oval('Ponta_caudal',coat,.777,1.177,-2.954,.046,.046,.046)
const path=new T.CatmullRomCurve3(cauda.map(a=>V(...a.slice(0,3))),false,'catmullrom')
loft('Cauda',coat,cauda.map(a=>[...a,a[3]]),p=>{if(p.distanceToSquared(V(.777,1.177,-2.954))<.014)return null;let t=0,min=Infinity;for(let j=0;j<=50;j++){const d=p.distanceToSquared(path.getPointAt(j/50));if(d<min){min=d;t=j/50}}return path.getTangentAt(t)},.054,.9,'free',20)

// Broad hyoid region and long beard. Keep the facial plane clear of flowing hair.
loft('Garganta',mane,[[0,2.659,1.48,.16,.19],[0,2.337,1.526,.497,.554],[0,2.026,1.598,.513,.545],[0,1.75,1.582,.453,.442],[0,1.514,1.55,.271,.269],[0,1.405,1.487,.024,.026]],down,.237,1.67,'y',36)
loft('Cranio',mantle,[[0,3.051,1.557,.01,.012],[0,3.008,1.581,.254,.297],[0,2.897,1.62,.412,.458],[0,2.69,1.651,.518,.557],[0,2.435,1.645,.547,.559],[0,2.218,1.672,.516,.552],[0,1.994,1.696,.398,.404],[0,1.875,1.692,.021,.012]],(p,n)=>p.z>1.947&&Math.abs(p.x)<.403&&p.y<2.855?null:p.y>2.746?V(.21*p.x,.54,-.96):V(p.x*.41,-1,-.407),.132,1.76,'y',48)
loft('Face',skin,[[0,2.865,2.005,.002,.001],[0,2.813,2.017,.269,.137],[0,2.696,2.025,.39,.192],[0,2.554,2.019,.41,.187],[0,2.41,2.056,.389,.197],[0,2.22,2.093,.346,.213],[0,2.024,2.092,.307,.197],[0,1.926,2.078,.18,.1],[0,1.91,2.099,.032,.02]],null,.1,1,'y',40)
for(const s of [-1,1]){
 loft('Suica',coat,[[s*.335,2.842,1.892,.007,.02],[s*.404,2.621,1.92,.126,.175],[s*.418,2.418,1.966,.168,.207],[s*.397,2.218,1.999,.178,.207],[s*.334,1.963,1.942,.159,.196],[s*.242,1.676,1.844,.069,.094],[s*.207,1.608,1.801,.008,.008]],(p,n)=>V(-s*.18,-1,-.38),.174,1.63)
 oval('Orelha',0x483735,s*.535,2.511,1.689,.109,.181,.113,0,s*.73)
 oval('Concha',0x251f20,s*.593,2.504,1.735,.066,.117,.057,0,s*.73)
 line('Helice',skin,.023,[[s*.611,2.439,1.769],[s*.635,2.535,1.748],[s*.614,2.618,1.726],[s*.586,2.644,1.752],[s*.563,2.61,1.801]])
 oval('Orbita',shadow,s*.172,2.567,2.187,.157,.109,.041,s*.075,s*.242)
 oval('Olho',0x271912,s*.165,2.558,2.205,.093,.068,.057,0,s*.154,0,.28)
 oval('Iris',0x804a21,s*.159,2.557,2.239,.048,.047,.028,0,s*.185,0,.27)
 oval('Pupila',0x110c0c,s*.157,2.559,2.253,.027,.03,.017,0,s*.186,0,.21)
 oval('Reflexo',0xe0d9c9,s*.157-.01,2.574,2.268,.007,.007,.005)
 const mirror=rows=>rows.map(([x,y,z])=>[s*x,y,z])
 line('Palpebra',0x352b2b,.018,mirror([[.071,2.551,2.241],[.133,2.602,2.248],[.196,2.608,2.24],[.264,2.576,2.195]]))
 line('Palpebra',0x453936,.014,mirror([[.072,2.548,2.236],[.147,2.513,2.241],[.207,2.515,2.225],[.267,2.569,2.197]]))
 line('Sulco',0x322928,.008,mirror([[.088,2.514,2.224],[.146,2.481,2.219],[.234,2.483,2.197],[.298,2.54,2.161]]))
 loft('Testa',0x393133,[[s*.115,2.82,2.06,.012,.01],[s*.168,2.76,2.093,.163,.113],[s*.17,2.687,2.141,.19,.136],[s*.147,2.633,2.177,.133,.092],[s*.105,2.614,2.162,.073,.066]],(p,n)=>V(s,.34,-.18),.042,1.41)
 line('Arco',0x403639,.038,mirror([[.021,2.63,2.25],[.127,2.667,2.269],[.211,2.683,2.251],[.296,2.672,2.207],[.341,2.625,2.166]]))
}
loft('Mandibula',0x473c3b,[[0,2.483,2.239,.061,.051],[0,2.339,2.229,.219,.185],[0,2.196,2.247,.291,.253],[0,2.066,2.241,.301,.261],[0,1.971,2.228,.302,.237],[0,1.877,2.181,.226,.18],[0,1.829,2.106,.041,.03]],null,.1,1,'y',40)
loft('Queixo',mane,[[0,1.998,2.114,.151,.118],[0,1.91,2.091,.31,.253],[0,1.768,2.024,.315,.245],[0,1.551,1.903,.226,.176],[0,1.426,1.816,.131,.126],[0,1.349,1.751,.02,.029]],fall,.161,2.42)
loft('Nariz',0x514444,[[0,2.698,2.179,.02,.05],[0,2.546,2.21,.077,.088],[0,2.432,2.272,.101,.12],[0,2.353,2.34,.139,.147],[0,2.291,2.374,.161,.131],[0,2.252,2.369,.115,.084],[0,2.239,2.369,.044,.068]],null,.1,1,'y',32)
for(const s of [-1,1]){
 oval('Asa',0x554644,s*.117,2.321,2.399,.098,.079,.099,0,s*.54)
 oval('Narina',0x181215,s*.143,2.302,2.473,.056,.031,.027,s*.49,s*.466)
 line('Sulco_nasal',0x352b2c,.008,[[s*.185,2.332,2.382],[s*.211,2.265,2.381],[s*.248,2.197,2.37],[s*.271,2.102,2.351]])
 line('Filtro',0x544646,.008,[[s*.029,2.253,2.483],[s*.025,2.173,2.5],[s*.027,2.105,2.503]])
 for(let j=0;j<50;j++){
 const x=.033+rnd()*.193,y=2.1+rnd()*.143,z=2.244+.256*Math.sqrt(1-(x/.288)**2)-.08*Math.max(0,y-2.2)
 oval('Folículo',0x312827,s*x,y,z,.005,.004,.006)
 }
}
const l=[[-.295,2.037,2.29],[-.266,2.066,2.387],[-.162,2.068,2.472],[0,2.062,2.513],[.162,2.068,2.472],[.266,2.066,2.387],[.31,2.055,2.29]]
line('Labio_superior',lip,.028,l.map(([x,y,z])=>[x,y+.021,z-.012]))
line('Labio_inferior',0x584745,.031,l.map(([x,y,z])=>[x,y-.026,z-.019]))
line('Boca',shadow,.012,l)
const geo=new T.BufferGeometry()
geo.setAttribute('position',new T.Float32BufferAttribute(hair,3));geo.setAttribute('normal',new T.Float32BufferAttribute(hn,3));geo.setAttribute('color',new T.Uint8BufferAttribute(hc,3,true));geo.setIndex(hi)
const strands=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91}))
strands.name='Pelagem';root.add(strands)
const bin=await new GLTFExporter().parseAsync(root,{binary:true})
writeFileSync(new URL('bugio.glb',import.meta.url),new Uint8Array(bin))
console.log(hair.length/15,'fios',bin.byteLength,'bytes')
if(process.argv.includes('--render')){
const {chromium}=await import('playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1600,height:720},deviceScaleFactor:1.25})
page.on('pageerror',console.error);page.on('console',m=>console.log(m.text()))
await page.route('http://local.test/**',async route=>{
 const path=new URL(route.request().url()).pathname
 if(path==='/')return route.fulfill({contentType:'text/html',body:`<meta charset=utf-8><style>body{margin:0;background:#e3e1dc;color:#242424;font:500 15px Consolas}figure{margin:0;display:inline-grid;text-align:center;height:360px}canvas{width:400px;height:312px}</style>
 <script type=importmap>{"imports":{"three":"/build/three.module.js"}}</script>
 <script type=module>
 import * as T from 'three'
 import {GLTFLoader} from '/examples/jsm/loaders/GLTFLoader.js'
 const {scene:model}=await new GLTFLoader().loadAsync('/bugio.glb')
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.51,3.51,2.737,-2.737,.01,100),renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 camera.position.set(0,2.69,10);camera.lookAt(0,1.55,0)
 renderer.setSize(800,624)
 const key=new T.DirectionalLight(0xffedda,3.75);key.position.set(-4,5,4)
 const rim=new T.DirectionalLight(0xc6e4ff,5);rim.position.set(3,3,-4)
 scene.add(model,new T.HemisphereLight(0xfffaff,0xffefec,1.68),key,rim)
 model.position.z=.4
 const canvasTex=document.createElement('canvas');canvasTex.width=canvasTex.height=256
 const ctx=canvasTex.getContext('2d'),grad=ctx.createRadialGradient(128,128,1,128,128,128)
 grad.addColorStop(0,'#281f19');grad.addColorStop(1,'#281f1900');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
 const map=new T.CanvasTexture(canvasTex)
 for(const [x,z,w,d,o] of [[0,0,2.55,5.8,.21],[-.46,1.21,.72,1.22,.38],[.46,1.74,.72,1.22,.38],[.45,-1.45,.72,1.37,.38],[-.45,-1.12,.72,1.37,.38]]){
 const shade=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:true,opacity:o,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;shade.position.set(x,-.008,z);model.add(shade)
 }
 const turn=new T.Group();turn.add(model);scene.add(turn)
 const box=new T.Box3().setFromObject(model,true)
 console.log(box.min.toArray().join(),box.max.toArray().join())
 for(let i=0;i<8;i++){
 turn.rotation.y=i*Math.PI/4
 renderer.render(scene,camera)
 const fig=document.createElement('figure'),canvas=document.createElement('canvas');canvas.width=800;canvas.height=624
 canvas.getContext('2d').drawImage(renderer.domElement,0,0)
 fig.append(canvas,i*45+'°');document.body.append(fig)
 }
 </script>`})
 const glb=path==='/bugio.glb'
 return route.fulfill({contentType:glb?'model/gltf-binary':'text/javascript',body:glb?Buffer.from(bin):await read(new URL('node_modules/three'+path,import.meta.url))})
})
await page.goto('http://local.test/');await page.waitForSelector('figure:nth-of-type(8)',{timeout:22000})
await page.screenshot({path:fileURLToPath(new URL('bugio.png',import.meta.url))})
}finally{await browser.close()}
}

