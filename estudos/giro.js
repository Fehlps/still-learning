import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const $=s=>document.querySelector(s)
const canvas=$('canvas'), renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const scene=new T.Scene(), camera=new T.OrthographicCamera(-4,4,3,-3,.01,50)
const {scene:model}=await new GLTFLoader().parseAsync(await (await fetch($('#data').textContent.trim())).arrayBuffer(),'')
model.position.set(0,-1.55,.4)
const pivot=new T.Group()
pivot.add(model)
scene.add(pivot,new T.HemisphereLight(0xeaf5ff,0xfce9d4,1.68))
for(const [x,y,z,p,c] of [[-4,5,4,3.75,0xfff1e3],[3,3,-4,5,0xb2d9ff]]){
 const light=new T.DirectionalLight(c,p)
 light.position.set(x,y,z);scene.add(light)
}
camera.position.set(0,.8,10);camera.lookAt(0,0,0)
let angle=45,tilt=0,start
function render(){
 angle=(angle%360+360)%360
 pivot.rotation.set(tilt,angle*Math.PI/180,0,'XYZ')
 camera.zoom=+$('#zoom').value;camera.updateProjectionMatrix()
 renderer.render(scene,camera)
 $('output').textContent=Math.round(angle)%360+'°'
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(+b.value===Math.round(angle)%360))
}
for(let i=0;i<360;i+=45){
 const b=document.createElement('button')
 b.textContent=i+'°';b.value=i;b.onclick=()=>{angle=i;tilt=0;render()};$('nav').append(b)
}
new ResizeObserver(()=>{
 const w=canvas.clientWidth,h=canvas.clientHeight,r=w/h,v=Math.max(4.2,7.12/r)/2
 renderer.setSize(w,h,false)
 Object.assign(camera,{left:-v*r,right:v*r,top:v,bottom:-v});render()
}).observe(canvas)
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,angle,tilt]}
canvas.onlostpointercapture=()=>start=null
canvas.onpointermove=e=>{
 if(!start)return
 angle=start[2]+(e.clientX-start[0])*360/canvas.clientWidth
 tilt=T.MathUtils.clamp(start[3]+(e.clientY-start[1])*.006,-1.4,1.4);render()
}
canvas.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();angle+=e.key==='ArrowRight'?5:-5;render()}}
$('#zoom').oninput=render
$('#reset').onclick=()=>{angle=45;tilt=0;$('#zoom').value=1;render()}
$('#status').textContent='Arraste para girar ou escolha um ângulo.'
render()