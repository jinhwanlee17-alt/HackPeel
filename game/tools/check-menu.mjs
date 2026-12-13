// Run with npm run menu:check after building, or supply GAME_URL for Vite.
// Set MENU_SHOTS=1 to also write viewport screenshots under checks/.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const url=process.env.GAME_URL||pathToFileURL(resolve('dist/Cozy Currents.html')).href
const key='cozy-currents.save.v1'
// A pre-redesign save with a non-default home and room. Keep this independent
// of the current game's serializer so incompatible changes are detectable.
const previous={
  settings:{safe:true,sound:false,graphics:'Eco',motion:false},last:3,
  homes:{0:{room:'foyer',tanks:{}},3:{room:'kitchen',tanks:{
    'kitchen/island':{
      name:'Fern cove',tank:'box-29',water:'fresh',temp:25,filter:'stream-30',
      substrate:'river-sand',light:'soft-daylight',fish:{'cherry-shrimp':5},
      health:{'cherry-shrimp':100},plants:[{id:'java-fern',x:.32,z:-.1}],decor:[],
      terrain:{preset:'river'}
    }
  }}},
  favorites:{'plants/java-fern':true},
  sets:[{name:'Fern',pieces:[{cat:'plants',id:'java-fern',x:.32,z:-.1}]}]
}

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const failures=[]
async function open(viewport,touch=false){
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch})
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>failures.push(e.message))
  page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,180))})
  page.on('requestfailed',r=>failures.push('Unable to load '+r.url().slice(0,120)))
  page.on('request',r=>{if(/\/reef\.jpg(?:[?#]|$)/i.test(r.url()))failures.push('Obsolete reef background requested')})
  await page.emulateMedia({reducedMotion:'no-preference'})
  if(/^https?:/.test(url))await page.routeWebSocket('**/*',()=>{})
  if(touch)await page.addInitScript(({key,previous})=>localStorage.setItem(key,JSON.stringify(previous)),{key,previous})
  await page.goto(url)
  const action=id=>page.locator('[data-act="'+id+'"]:visible').first()
  const press=id=>touch?action(id).tap():action(id).click()
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  const full=await page.evaluate(()=>document.fullscreenEnabled)

  async function title(label,resume=false,settings=resume?previous.settings:{motion:true,graphics:'Auto'}){
    const heading=page.locator('.title-screen h1')
    await heading.waitFor()
    assert.equal((await heading.textContent()).replace(/\s/g,''),'CozyCurrents')
    await heading.locator('svg.title-mark').waitFor()
    const sea=page.locator('.sea canvas')
    await sea.waitFor()
    await page.waitForFunction(({motion,graphics})=>{
      const c=document.querySelector('.sea canvas')
      return c?.width>0 && c.height>0 && c.dataset.motion===(motion?'on':'off') && c.dataset.quality===graphics
    },settings)
    await page.evaluate(async()=>{
      await document.fonts.ready
      const entering=document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getComputedTiming().endTime<2000)
      await Promise.allSettled(entering.map(a=>a.finished))
    })
    if(process.env.MENU_SHOTS==='1'){
      await mkdir('checks',{recursive:true})
      await page.screenshot({path:'checks/menu-'+label+'.jpg',quality:90})
    }
    // Check before clicking. A click alone may silently scroll a clipped
    // button into view, masking a layout regression on a short phone.
    const required=['play','help','sound','settings']
    if(resume)required.push('continue')
    if(full)required.push('full')
    const problems=await page.evaluate(required=>{
      const issues=[]
      function check(el,id,interactive){
        if(!el){issues.push(id+' missing');return}
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height||r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
          issues.push(id+' clipped '+JSON.stringify(r))
        if(interactive&&(el.disabled||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))))
          issues.push(id+' cannot be pressed')
      }
      check(document.querySelector('.title-screen h1'),'heading',false)
      for(const id of required)check(document.querySelector('[data-act="'+id+'"]'),id,true)
      // The game's room navigation stacks icons. Its lazy-loaded styles
      // must not turn the title's horizontal button contents into columns.
      for(const id of ['play','continue','help']){
        const button=document.querySelector('[data-act="'+id+'"]')
        const svg=button?.querySelector('svg')
        if(!svg)continue
        const b=button.getBoundingClientRect(), s=svg.getBoundingClientRect()
        if(Math.abs(b.y+b.height/2-s.y-s.height/2)>2)issues.push(id+' icon and text no longer share a row')
      }
      return issues
    },required)
    assert.deepEqual(problems,[],label)
    assert.equal(await action('continue').count(),Number(resume),label)
  }
  return {page,action,press,read,full,title}
}

try{
  const {page,action,press,read,full,title}=await open({width:1366,height:768})
  await title('fresh')
  assert.equal(await read(),null)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForSelector('.sea canvas[data-motion="off"]')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForSelector('.sea canvas[data-motion="on"]')
  await press('help')
  assert.match(await page.getByRole('dialog').innerText(),/How to play/i)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({state:'hidden'})
  if(full){
    await press('full')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await press('full')
    await page.waitForFunction(()=>!document.fullscreenElement)
  }
  await press('play')
  assert.equal(await page.locator('.chooser [data-act^="select:"]').count(),5)
  assert.equal(await page.locator('.sea canvas').count(),0,'Leaving the menu should release the scene')
  await press('select:1')
  await press('title')
  await title('back')
  assert.equal(await read(),null,'Browsing homes must not start a save')
  await press('sound')
  assert.equal((await read()).settings.sound,false)
  await press('sound')
  assert.equal((await read()).settings.sound,true)
  await press('settings')
  await press('toggle:motion')
  await page.selectOption('#quality','Eco')
  await press('close')
  await title('eco',false,previous.settings)
  assert.deepEqual((await read()).settings,{...previous.settings,sound:true})

  await page.evaluate(({key,previous})=>localStorage.setItem(key,JSON.stringify(previous)),{key,previous})
  await page.reload()
  await title('returning',true)
  await press('play')
  await press('select:0')
  await page.keyboard.press('Escape')
  await title('after-choice',true)
  assert.deepEqual(await read(),previous)
  await press('continue')
  const location=await action('choose').innerText()
  assert.equal(await page.locator('.sea canvas').count(),0)
  assert.match(location,/Pinecrest Cabin/i)
  assert.match(location,/Kitchen/i)
  await press('myTanks')
  assert.match(await page.locator('.tank-card').innerText(),/Fern cove/i)
  await press('close')
  await press('settings')
  await press('title')
  await title('after-resume',true)
  assert.deepEqual(await read(),previous,'Resuming and returning should preserve all saved homes')
  await page.close()

  const phone=await open({width:390,height:844},true)
  await phone.title('portrait',true)
  await phone.press('help')
  await phone.press('close')
  await phone.press('play')
  await phone.press('title')
  await phone.page.setViewportSize({width:320,height:568})
  await phone.title('small',true)
  await phone.page.setViewportSize({width:768,height:1024})
  await phone.title('tablet',true)
  await phone.page.setViewportSize({width:667,height:320})
  await phone.title('landscape',true)
  await phone.press('settings')
  assert.equal(await phone.action('toggle:motion').getAttribute('aria-checked'),'false')
  assert.equal(await phone.page.inputValue('#quality'),'Eco')
  await phone.press('close')
  assert.deepEqual(await phone.read(),previous)
  await phone.page.close()

  // Even if no WebGL context can be created, both layouts should load the
  // matching still and allow the player to open help and browse homes.
  const fallback=await browser.newPage()
  await fallback.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args)
    }
  })
  await fallback.goto(url)
  for(const [width,height] of [[1366,768],[390,844]]){
    await fallback.setViewportSize({width,height})
    await fallback.waitForSelector('.title-screen h1')
    const landscape=await fallback.evaluate(async()=>{
      const image=new Image()
      image.src=getComputedStyle(document.querySelector('.sea')).backgroundImage.split('"')[1]
      await image.decode()
      return image.naturalWidth>image.naturalHeight
    })
    assert.equal(landscape,width>height)
    assert.equal(await fallback.locator('.sea canvas').count(),0)
    for(const id of ['help','close','play','title'])await fallback.click('[data-act="'+id+'"]')
  }
  assert.equal(await fallback.evaluate(key=>localStorage.getItem(key),key),null)
  assert.deepEqual(failures,[])
  console.log('Title menu passed on desktop, portrait touch, short landscape and without WebGL. Fullscreen '+(full?'passed.':'unavailable.'))
}finally{
  if(failures.length)console.error(failures)
  await browser.close()
}
