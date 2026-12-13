import {build} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
const licenses=await Promise.all(['three','lucide','@fontsource/fraunces','@fontsource-variable/nunito'].map(async name=>name+'\n'+await readFile('node_modules/'+name+'/LICENSE','utf8')))
const credits=licenses.join('\n\n')
await build()
await writeFile('dist/credits.txt',credits)

// Bundle the same game as a self-contained, double-clickable offline file.
const bundle=await build({
  configFile:false,base:'./',logLevel:'error',
  build:{write:false,assetsInlineLimit:Infinity,cssCodeSplit:false,modulePreload:false,
    rollupOptions:{output:{inlineDynamicImports:true}}}
})
const getFile=ext=>bundle.output.find(file=>file.fileName.endsWith(ext))
const uri=async(path,type)=>'data:image/'+type+';base64,'+(await readFile('public/'+path)).toString('base64')
let html=getFile('.html').source,script=getFile('.js').code,css=getFile('.css').source
for(let i=0;i<5;i++){
  const name='house-'+i+'.webp'
  if(!script.includes('./'+name))throw Error('Missing exterior '+i)
  script=script.replaceAll('./'+name,await uri(name,'webp'))
}
for(const name of ['menu-wide.webp','menu-tall.webp']){
  if(!css.includes('../'+name))throw Error('Missing menu still '+name)
  css=css.replaceAll('../'+name,await uri(name,'webp'))
}
html=html.replace('./fish.svg',await uri('fish.svg','svg+xml'))
  .replace(/<link rel="preload"[^>]*>/,'')
  .replace(/<script type="module"[^>]*><\/script>/,'')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>')
  .replace('</body>',()=>'<script type="module">'+script.replaceAll('</script','<\\/script')+'</script>\n</body>')
html+='\n<!--\n'+credits.replaceAll('--','—')+'\n-->'
await writeFile('dist/Cozy Currents.html',html)
await writeFile(new URL('../../index.html',import.meta.url),html)
console.log('Updated the standalone index.html and dist/Cozy Currents.html')
