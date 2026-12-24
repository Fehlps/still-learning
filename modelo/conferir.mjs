import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',console.error);page.on('console',m=>console.log(m.text()))
await page.route('http://local.test/**',async route=>{
 const path=new URL(route.request().url()).pathname
 if(path==='/')return route.fulfill({contentType:'text/html',body:`<style>body{margin:0;background:#cad7e1;color:#242424;font:600 18px Arial}figure{margin:0;display:inline-grid;text-align:center;height:360px}canvas{width:320px;height:320px}</style>
 <script type=importmap>{"imports":{"three":"/build/three.module.js"}}</script>
 <script type=module>
 import * as T from 'three'
 import {GLTFLoader} from '/examples/jsm/loaders/GLTFLoader.js'
 const {scene:model,animations}=await new GLTFLoader().loadAsync('/mico.glb')
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2.56,2.56,2.56,-2.56,.01,100),renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 camera.position.set(0,2.22,10)
 renderer.setSize(640,640)
 const key=new T.DirectionalLight(0xfff5ea,2.15);key.position.set(-3,6,5)
 const rim=new T.DirectionalLight(0xc6eeff,2);rim.position.set(5,3,-4)
 scene.add(model,new T.HemisphereLight(0xfffaff,0xffe5dc,1.88),key,rim)
 const mixer=new T.AnimationMixer(model)
 for(const clip of animations){
 mixer.stopAllAction();mixer.clipAction(clip).play();mixer.update(.5)
 const box=new T.Box3().setFromObject(model,true)
 console.log(clip.name,box.min.toArray().join(),box.max.toArray().join())
 renderer.render(scene,camera)
 const fig=document.createElement('figure'),canvas=document.createElement('canvas');canvas.width=canvas.height=640
 canvas.getContext('2d').drawImage(renderer.domElement,0,0)
 fig.append(canvas,clip.name);document.body.append(fig)
 }
 </script>`})
 const glb=path==='/mico.glb'
 return route.fulfill({contentType:glb?'model/gltf-binary':'text/javascript',body:await readFile(new URL((glb?'../public':'node_modules/three')+path,import.meta.url))})
})
await page.goto('http://local.test/');await page.waitForSelector('figure:nth-of-type(8)',{timeout:12000})
await page.screenshot({path:'modelo/poses.png'})
}finally{await browser.close()}
