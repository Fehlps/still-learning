import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const V=(...xyz)=>new T.Vector3(...xyz), rad=Math.PI/180, root=new T.Group()
root.name='Mico'
const fur=0x743923, dark=0x52281e, skin=0xffbd80, cream=0xffd69e, graphite=0x293449, blue=0x77ceff, ocean=0x286298, ink=0x26151b, white=0xfff9ec
const materials=new Map(), sphere=new T.SphereGeometry(1,32,20), small=new T.SphereGeometry(1,16,12)
function group(p,name,x=0,y=0,z=0){
 const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g
}
function shape(p,geo,col,x=0,y=0,z=0){
 if(!materials.has(col))materials.set(col,new T.MeshStandardMaterial({color:col,roughness:col===ink?.26:.73,side:T.DoubleSide}))
 const mesh=new T.Mesh(geo,materials.get(col));mesh.position.set(x,y,z);p.add(mesh);return mesh
}
function ball(p,c,x,y,z,w,h=w,d=w,angle=0){
 const m=shape(p,Math.max(w,h,d)>.22?sphere:small,c,x,y,z);m.scale.set(w,h,d);m.rotation.z=angle;return m
}
function box(p,c,x,y,z,w,h,d,r){return shape(p,new RoundedBoxGeometry(w,h,d,3,r),c,x,y,z)}
function cord(p,c,r,...pts){
 const points=pts.map(a=>V(...a))
 shape(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),pts.length*5,r,12),c)
 for(const pt of [pts[0],pts.at(-1)])ball(p,c,...pt,r)
}
function tuft(p,c,r,...pts){
 const path=new T.CatmullRomCurve3(pts.map(a=>V(...a))),geo=new T.TubeGeometry(path,18,r,16),pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
 const t=Math.floor(i/17)/18, q=path.getPointAt(t),v=V().fromBufferAttribute(pos,i).lerp(q,Math.min(.997,t**1.65))
 pos.setXYZ(i,...v.toArray())
 }
 geo.computeVertexNormals();shape(p,geo,c)
}
const body=group(root,'Torso',0,.64,0),head=group(body,'Neck',0,1.21,.045),face=group(head,'Head',0,1.02,0)
ball(body,fur,0,.48,0,.81,.89,.64)
ball(body,cream,0,.39,.33,.59,.64,.37)
const pack=group(body,'Backpack',0,.55,-.63)
box(pack,graphite,0,0,0,1.69,1.39,.74,.26)
box(pack,ocean,0,.27,-.25,1.59,.8,.44,.2)
box(pack,blue,0,-.26,-.36,1.31,.54,.31,.14)
box(pack,graphite,0,-.06,-.525,.19,.28,.055,.027)
cord(pack,graphite,.07,[-.31,.6,0],[0,.84,0],[.31,.6,0])
for(const s of [-1,1]){
 box(pack,blue,s*.81,-.22,0,.27,.66,.56,.118)
 cord(body,graphite,.105,[s*.66,.32,.15],[s*.56,.7,.42],[s*.54,1.04,.27],[s*.63,1.14,-.4])
 cord(body,blue,.072,[s*.66,.32,.2],[s*.56,.7,.48],[s*.54,1.08,.31],[s*.63,1.19,-.4])
 box(body,graphite,s*.569,.65,.55,.185,.13,.066,.026)
}
ball(body,ocean,0,.98,.03,.83,.224,.665)
ball(body,blue,0,1.08,.05,.86,.21,.69)
tuft(body,blue,.216,[0,1.05,.565],[0,.913,.635],[0,.651,.728])
ball(body,blue,.65,1.01,.33,.189,.166,.156)
tuft(body,blue,.15,[.69,1,.22],[1,.91,.083],[1.29,.82,.04])
tuft(body,ocean,.123,[.69,.97,.22],[.86,.8,.13],[.99,.64,.06])
const tail=group(body,'Tail',0,-.17,-.46)
cord(tail,fur,.132,[0,0,0],[-.67,-.19,-.45],[-1.43,-.21,-.48],[-1.95,.09,-.43],[-2.04,.58,-.36],[-1.79,.859,-.31],[-1.49,.727,-.3],[-1.53,.457,-.24],[-1.672,.44,-.19])
ball(face,fur,0,0,0,1.345,1.273,1.074)
tuft(face,fur,.2,[-.02,1.1,.01],[-.22,1.384,.1],[-.56,1.5,.14])
tuft(face,fur,.22,[-.08,1.12,0],[.13,1.41,.09],[.48,1.566,.1])
const eyes=[], brows=[]
for(const s of [-1,1]){
 ball(face,fur,s*1.281,-.056,-.03,.49,.516,.251)
 ball(face,skin,s*1.331,-.053,.071,.327,.359,.218)
 ball(face,0xde7855,s*1.342,-.051,.127,.226,.252,.182)
 ball(face,skin,s*1.265,-.153,.208,.128,.126,.125)
 tuft(face,fur,.145,[s*1.161,-.245,.152],[s*1.307,-.335,.14],[s*1.51,-.363,.102])
 tuft(face,fur,.14,[s*1.133,-.374,.11],[s*1.266,-.461,.13],[s*1.41,-.55,.117])
 ball(face,skin,s*.463,-.088,.667,.622,.833,.481,-s*.19)
 const eye=group(face,'Eye'+(s===1?'L':'R'),s*.474,.016,1.078)
 eyes.push(eye)
 ball(eye,white,0,0,0,.307,.359,.139)
 ball(eye,0x793b22,-s*.016,.005,.051,.253,.311,.124)
 ball(eye,ink,-s*.022,.038,.087,.224,.27,.112)
 ball(eye,white,-.089,.163,.178,.073)
 ball(eye,white,.079,.058,.192,.032)
 const brow=group(face,'Brow'+(s===1?'L':'R'),s*.542,.457,.989)
 brows.push(brow)
 cord(brow,dark,.043,[-s*.145,.03,.025],[s*.015,.046,.012],[s*.163,-.033,-.05])
}
ball(face,skin,0,-.413,.619,1.118,.684,.505)
for(const s of [-1,1]){
 ball(face,0xf78d73,s*.763,-.366,1.002,.144,.069,.042,-s*.14).rotation.y=s*.47
}
ball(face,cream,0,-.534,.933,.681,.457,.329)
for(const s of [-1,1])ball(face,dark,s*.085,-.313,1.222,.053,.027,.022,-s*.38)
// Curved mouth surfaces follow the muzzle ellipsoid.
const mouth=group(face,'Smile',0,-.545,0)
function patch(c,w,top,bottom,offset){
 const coords=[],idx=[]
 for(let i=0;i<=32;i++)for(let j=0;j<=8;j++){
 const u=(i/16-1)*.99995,x=u*w,y=T.MathUtils.lerp(top(u),bottom(u),j/8)
 coords.push(x,y,.933+offset+.329*Math.sqrt(1-(x/.681)**2-((y-.011)/.457)**2))
 const k=i*9+j;if(i&&j)idx.push(k-10,k-9,k,k-10,k,k-1)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setIndex(idx);geo.computeVertexNormals();shape(mouth,geo,c)
}
patch(0x501c24,.398,t=>.009+.073*t*t,t=>.082-.337*Math.sqrt(1-t*t),.012)
patch(white,.331,t=>.007+.052*t*t,t=>.059-.133*Math.sqrt(1-t*t),.019)
patch(0xff787a,.205,t=>-.136-.064*t*t,t=>-.2-.05*Math.sqrt(1-t*t),.02)
const speech=group(face,'OpenMouth',0,-.607,1.25)
ball(speech,0x501c24,0,0,0,.147,.157,.042)
ball(speech,0xff787a,0,-.089,.031,.085,.045,.008)
const moving=[body,head,tail,...brows,...eyes,mouth,speech]
const arms=[]
for(const s of [-1,1]){
 const id=s===1?'L':'R'
 const shoulder=group(body,'Shoulder'+id,s*.671,.817,.055), elbow=group(shoulder,'Elbow'+id,0,-.607,0), hand=group(elbow,'Wrist'+id,0,-.613,0)
 const upper=ball(shoulder,fur,0,-.303,0,.208,.49,.201),lower=ball(elbow,fur,0,-.306,0,.181,.45,.175)
 ball(elbow,fur,0,0,0,.187)
 ball(hand,skin,0,.136,0,.233,.257,.135)
 ball(hand,skin,-s*.209,.152,.045,.088,.185,.084,s*.783)
 const fingers=[]
 for(let i=0;i<4;i++){
 const finger=group(hand,'Digit'+id+i,s*(i-1.5)*.115,.269,0)
 fingers.push(finger)
 ball(finger,skin,0,.08,0,.066,[.186,.21,.185,.144][i],.066)
 }
 const hip=group(root,'Hip'+id,s*.433,.66,0)
 ball(hip,fur,s*.092,-.238,0,.262,.4,.252,s*.35)
 const foot=group(hip,'Foot'+id,s*.205,-.446,.045)
 foot.rotation.y=s*.34
 ball(foot,dark,0,0,.076,.401,.212,.476)
 for(let i=-1;i<=1;i++)ball(foot,skin,i*.152,-.037,.451-.046*Math.abs(i),.102,.117,.119)
 moving.push(shoulder,elbow,hand,hip,foot,...fingers)
 arms.push((spec,step)=>{
 const [ex,ey,ez,wx,wy,wz,angle,gesture='open',pitch=0]=spec
 const E=V(s*ex,ey,ez), W=V(s*wx,wy,wz), D=V(0,-1,0)
 const A=E.clone().sub(shoulder.position),B=W.clone().sub(E)
 const qa=new T.Quaternion().setFromUnitVectors(D,A.clone().normalize()), qb=new T.Quaternion().setFromUnitVectors(D,B.clone().normalize())
 shoulder.quaternion.copy(qa);elbow.quaternion.copy(qa.clone().invert().multiply(qb))
 elbow.position.y=-A.length();hand.position.y=-B.length()
 upper.position.y=-A.length()/2;upper.scale.y=A.length()/2+.175
 lower.position.y=-B.length()/2;lower.scale.y=B.length()/2+.155
 hand.quaternion.copy(qb.invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch*rad,0,s*angle*rad,'ZXY'))))
 fingers.forEach((f,i)=>f.rotation.set(gesture==='fist'||(gesture==='point'&&i>0)?2.85:0,0,-s*(i-1.5)*.18))
 hip.rotation.x=step*rad;foot.rotation.x=-step*rad; hip.rotation.z=step*.013; hip.position.y=step?.520+(s===1?.12:0):.66
 })
 moving.push(upper,lower)
}
const low=[.958,.307,.044,.989,-.058,.352,-175,'fist'],hold=[1.005,.311,.244,.626,.177,.752,74,'fist'],up=[1.328,.859,.206,1.78,1.389,.44,-26]
const poses=[
 ['Repouso',low,low,[0,0,-2]],
 ['Aceno',hold,up,[1,-5,6]],
 ['Apontar',hold,[1.28,.744,.342,1.926,.815,.489,-105,'point'],[0,19,-4]],
 ['Pensar',hold,[.869,.431,.701,.33,1.012,1.26,-13,'point'],[-9,-13,-8]],
 ['Escutar',low,[1.282,.773,.512,1.605,1.576,.857,13,'open',-18],[4,-11,-12]],
 ['Falar',[1.037,.396,.253,1.28,.634,.841,52,'open',27],[1.11,.412,.292,1.472,.673,.8,-56,'open',24],[2,7,3]],
 ['Caminhar',[.984,.367,-.311,1.105,.111,-.721,-159,'fist'],[.999,.389,.37,.841,.244,.875,57,'fist'],[1,-9,2],27],
 ['Celebrar',up,up,[-8,0,1]]
]
const clips=[]
for(const [i,[name,a,b,angles,step=0]] of poses.entries()){
 arms[0](a,-step);arms[1](b,step)
 head.rotation.set(...angles.map(n=>n*rad))
 tail.rotation.z=[0,-.15,-.28,.021,-.2,-.1,-.31,-.38][i]
 body.rotation.y=i===6?.48:0
 mouth.scale.setScalar([3,5].includes(i)?.001:1);speech.scale.setScalar(i===5?1:i===3?.608:.001)
 brows.forEach((g,j)=>{g.position.y=i===3&&j===0?.551:i===4?.522:.457;g.rotation.z=i===3?.17:0})
 eyes.forEach(g=>g.scale.y=i===7?.822:1)
 const tracks=[]
 for(const [j,obj] of moving.entries()){
 obj.name||='Segment'+j
 for(const prop of ['position','quaternion','scale']){
 const value=obj[prop].toArray(),Track=prop==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
 tracks.push(new Track(obj.name+'.'+prop,[0,1],[...value,...value]))
 }
 }
 clips.push(new T.AnimationClip(name,1,tracks))
}
for(const t of clips[0].tracks){
 const [node,key]=t.name.split('.');root.getObjectByName(node)[key].fromArray(t.values)
}
const animations=clips.map(c=>new T.AnimationClip(c.name,1,c.tracks.filter((t,j)=>clips.some(k=>k.tracks[j].values.some((v,n)=>v!==t.values[n])))))
const out=await new GLTFExporter().parseAsync(root,{binary:true,animations})
writeFileSync(new URL('../public/mico.glb',import.meta.url),new Uint8Array(out))
console.log(out.byteLength,animations.map(c=>c.name))
