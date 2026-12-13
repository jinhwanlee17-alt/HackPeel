// Capture the same WebGL title scene for the first paint and WebGL fallback.
// Run against the development server, like the house thumbnail renderer.
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5182/')
  await page.locator('.sea canvas').waitFor()
  await page.locator('[data-act=play]').click()
  for(const [name,width,height] of [['wide',1680,1008],['tall',810,1560]]){
    const url=await page.evaluate(async({width,height})=>{
      const {menuWater}=await import('/src/menu-water.js')
      const host=document.createElement('div')
      Object.assign(host.style,{position:'fixed',width:width+'px',height:height+'px'})
      document.body.appendChild(host)
      const scene=menuWater(host,{motion:false,graphics:'High'})
      const captured=host.querySelector('canvas').toDataURL('image/webp',.93)
      scene.dispose()
      host.remove()
      return captured
    },{width,height})
    if(!url.startsWith('data:image/webp')||url.length<12000)throw Error('Unable to capture menu')
    await writeFile('public/menu-'+name+'.webp',Buffer.from(url.split(',')[1],'base64'))
  }
}finally{
  await browser.close()
}
