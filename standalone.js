import {readFileSync as read,writeFileSync} from 'node:fs'
const data=(f,type)=>'data:'+type+';base64,'+read('dist/'+f).toString('base64')
const src=f=>read('dist/'+f,'utf8')
let html=src('index.html')
.replace(/<script[^>]+src="\/([^"]+)"[^>]*><\/script>/g,(_,f)=>'<script type="module">'+src(f).replaceAll('</script','<\\/script')+'</script>')
.replace(/<link rel="stylesheet"[^>]+href="\/([^"]+)"[^>]*>/g,(_,f)=>'<style>'+src(f).replace(/\/assets\/[\w.-]+\.woff2/g,s=>data(s.slice(1),'font/woff2'))+'</style>')
for(const f of ['still-mark.svg']) html=html.replaceAll('/'+f,()=>data(f,'image/svg+xml'))
for(const f of ['cards.png','crux.png']) html=html.replaceAll('/'+f,()=>data(f,'image/png'))
writeFileSync('Still Learning.html',html)

