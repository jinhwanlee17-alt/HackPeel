import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 p.on('pageerror',console.error)
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:5182/')
 for(let i=0;i<5;i++){
   const url=await p.evaluate(async i=>(await import('/tools/houses.js')).exterior(i),i)
   await writeFile('public/house-'+i+'.webp',Buffer.from(url.split(',')[1],'base64'))
 }
}finally{await browser.close()}
