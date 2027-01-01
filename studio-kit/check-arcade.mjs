/**
 * Pocket Arcade | local regression probe for 551a122 and compatible builds
 * Usage: node check-arcade.mjs <path to checkout> [--try-fixes]
 * Requires Node 20+ and Playwright Chromium. Optional CHROME_PATH override.
 * No files are written. Browser requests are fulfilled from this checkout.
 * Test coordinates and hooks refer to the baseline. Adapt these for a new UI.
 * Simulated input and audio events only. Visual quality needs a separate review.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const args = process.argv.slice(2)
const suggest = args.includes('--try-fixes')
const root = fs.realpathSync(path.resolve(args.find(a => !a.startsWith('--')) || '.'))
const read = file => fs.readFileSync(path.join(root,file),'utf8')
const require = createRequire(import.meta.url)
let chromium
try { ({chromium} = require('playwright')) }
catch {
  try { ({chromium} = createRequire(path.join(root,'package.json'))('playwright')) }
  catch { throw Error('Install playwright next to the script, then run npx playwright install chromium') }
}
if (!fs.existsSync(path.join(root,'hub/games.json'))) throw Error('Pass the repository root containing hub/games.json and arcade/.')
const games = JSON.parse(read('hub/games.json')).games
const host = 'http://127.0.0.1:41931'
const tall = {width:390,height:844}, wide = {width:844,height:390}
const mime = {'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.xml':'application/xml','.html':'text/html','.webp':'image/webp','.avif':'image/avif','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.ogg':'audio/ogg','.wav':'audio/wav','.mp3':'audio/mpeg'}
let fail = 0, total = 0
function test(label,ok,info='') {
  total++
  if (!ok) fail++
  console.log(ok ? 'PASS ' : 'FAIL ',label,info)
}
function localFile(url) {
  const u = new URL(url)
  if (u.origin !== host) return
  let file = path.resolve(root,'.'+decodeURIComponent(u.pathname))
  if (file.endsWith(path.sep)) file = path.join(file,'index.html')
  if (!fs.existsSync(file)) return
  if (fs.statSync(file).isDirectory()) file = path.join(file,'index.html')
  if (!fs.existsSync(file)) return
  const real = fs.realpathSync(file)
  if (!real.startsWith(root+path.sep) || !fs.statSync(real).isFile()) return
  return real
}
const missing = games.filter(g=>!localFile(new URL(g.path,host+'/hub/'))).map(g=>g.slug)
test('Static paths in hub/games.json resolve from hub/',games.length>0 && missing.length===0, missing.length+' missing of '+games.length)
if (suggest) console.log('Previewing touch, audio, replay and color fixes in memory. Other failures are expected.')
const browser = await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || undefined,args:['--enable-unsafe-swiftshader']})
async function scenario(label,slug,connected,run) {
  const p = await browser.newPage({viewport:connected?wide:tall,deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors = new Set()
  p.on('pageerror',e=>errors.add(String(e.stack||e).split('\n').slice(0,2).join(' ')))
  p.setDefaultTimeout(9000)
  await p.route('**/*',async route=>{
    const url = route.request().url()
    if (new URL(url).origin!==host) return route.abort()
    const file = localFile(url)
    if (!file) return route.fulfill({status:404,body:'Missing local file'})
    let body = fs.readFileSync(file)
    if (suggest && /\/arcade\/(storm-chaser|tamagotchi)\/index\.html$/.test(new URL(url).pathname)) {
      body = body.toString('utf8')
        .replace("if (sc.sound.get('s-'+key))","if (sc.cache.audio.exists('s-'+key))")
        .replace('type: Phaser.AUTO, parent:', 'type: Phaser.AUTO, input:{activePointers:3}, parent:')
      if (url.includes('/tamagotchi/')) body=body.replace("if (c){ g.fillStyle(c);", "if (c != null){ g.fillStyle(typeof c === 'string' ? parseInt(c.slice(1),16) : c);")
      if (url.includes('/storm-chaser/')) body=body.replace("this.overShown = false;", "this.overShown = false; this.restarting = false;")
    }
    return route.fulfill({status:200,contentType:mime[path.extname(file)] || 'application/octet-stream',body})
  })
  await p.addInitScript(({connected})=>{
    // Exercise the fallback. Do not let desktop fullscreen rotate the viewport for us.
    Object.defineProperty(document,'fullscreenEnabled',{get:()=>false})
    window.qaPads=[]
    window.qaConnect=(on)=>{window.qaPads=on?[{id:'Simulated Standard Pad',connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}]:[]}
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.qaPads})
    window.qaConnect(connected)
  },{connected})
  try {
    await p.goto(host+'/arcade/'+slug+'/index.html')
    await p.waitForFunction(()=>window.game?.scene?.isActive('Title'))
    await p.evaluate(()=>{
      window.qaAudio=[]
      const mgr=window.game.sound, play=mgr.play
      mgr.play=function(key,...args) {
        const ok=play.call(this,key,...args)
        window.qaAudio.push({key,ok})
        return ok
      }
    })
    await run(p)
  } catch (e) { test(label+' test steps completed',false,String(e).slice(0,300)) }
  finally { test(label+' no JS exceptions',!errors.size,[...errors].join(' ')); await p.close() }
}
const waitPlay = p=>p.waitForFunction(()=>window.game?.scene?.isActive('Play'))
const startStorm = async p=>{
  await p.touchscreen.tap(195,450)
  await waitPlay(p)
  await p.waitForFunction(()=>GAME.snap().elapsed>0.35)
}
const sound = async (p,label,key)=>{
  const s=await p.evaluate(k=>({loaded:game.cache.audio.exists(k),unlocked:!game.sound.locked,started:qaAudio.some(x=>x.key===k && x.ok)}),key)
  test(label,s.started,JSON.stringify(s))
}
try {
  await scenario('Storm touch','storm-chaser',false,async p=>{
    await startStorm(p)
    const cdp=await p.context().newCDPSession(p)
    const fingers=points=>cdp.send('Input.dispatchTouchEvent',{type:points.length?'touchStart':'touchEnd',touchPoints:points.map(([x,y],id)=>({x,y,id}))})
    await fingers([[124,708]])
    await p.waitForFunction(()=>GAME.snap().vanX>195)
    await fingers([[124,708],[318,710]])
    await p.waitForTimeout(150)
    const two=await p.evaluate(()=>({right:!!game.scene.getScene('Play').held.right,probes:GAME.snap().probes}))
    await fingers([])
    test('Steering and DROP with separate fingers',two.right && two.probes===1,JSON.stringify(two))
    await p.touchscreen.tap(232,742)
    await p.waitForTimeout(140)
    await sound(p,'Storm BOOST sound starts','s-boost')
    // Preserve a non-default state. The stock GAME hook stages a hit.
    await p.evaluate(()=>{ const g=game.scene.getScene('Play'); g.score=375; GAME._hurt(); g.setHalted(true) })
    const before=await p.evaluate(()=>GAME.snap())
    await p.evaluate(()=>qaConnect(true))
    await p.waitForFunction(()=>window.PAD?.mode==='pad')
    await p.setViewportSize(wide)
    await p.waitForTimeout(550)
    const after=await p.evaluate(()=>({...GAME.snap(),paused:game.scene.getScene('Play').halted}))
    test('Pad attach preserves score, lives, elapsed time and pause',after.paused && after.score===before.score && after.lives===before.lives && Math.abs(after.elapsed-before.elapsed)<0.15,JSON.stringify({score:after.score,lives:after.lives,elapsed:after.elapsed,paused:after.paused}))
    await p.evaluate(()=>qaConnect(false))
    await p.waitForTimeout(450)
    const undo=await p.evaluate(()=>({...GAME.snap(),paused:game.scene.getScene('Play').halted}))
    test('Pad detach keeps the same paused run',undo.mode==='touch' && undo.score===before.score && undo.lives===before.lives && undo.paused && Math.abs(undo.elapsed-before.elapsed)<0.15)
  })
  await scenario('Storm with pad at boot','storm-chaser',true,async p=>{
    await p.evaluate(()=>{qaPads[0].buttons[0].pressed=true})
    await waitPlay(p)
    await p.evaluate(()=>{qaPads[0].buttons[0].pressed=false})
    await p.waitForTimeout(500)
    const size=await p.evaluate(()=>{const r=game.canvas.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),mode:PAD.mode,vanX:GAME.snap().vanX,worldWidth:GAME.snap().W}})
    test('Pad present at boot gives a wide visible playfield',size.mode==='pad' && size.w>750 && size.h>=350 && size.vanX<size.worldWidth,JSON.stringify(size))
  })
  await scenario('Storm replay','storm-chaser',false,async p=>{
    await startStorm(p)
    for (let i=1; i<=2; i++) {
      await p.evaluate(()=>{GAME._hurt();GAME._hurt();GAME._hurt()})
      await p.waitForFunction(()=>game.scene.getScene('Play').overShown)
      await p.waitForTimeout(400)
      await p.keyboard.press('z')
      const replay=await p.waitForFunction(()=>GAME.snap().state==='PLAY' && GAME.snap().lives===3,null,{timeout:2800}).then(()=>true,()=>false)
      test('Replay after loss '+i,replay)
      if (!replay) break
    }
  })
  await scenario('Pocket Pals','tamagotchi',false,async p=>{
    const palette=await p.evaluate(()=>{
      const readColor=(key,x,y)=>{
        const c=game.textures.getPixel(x,y,key)
        return c ? [c.red,c.green,c.blue,c.alpha] : null
      }
      return {heart:readColor('heart',3,2),coin:readColor('coin',6,6)}
    })
    test('Pet heart and coin have their specified colors',JSON.stringify(palette.heart)==='[255,95,162,255]' && JSON.stringify(palette.coin)==='[255,210,63,255]',JSON.stringify(palette))
    await p.touchscreen.tap(152,482)
    await p.waitForFunction(()=>game.scene.getScene('Title').petImg && game.scene.getScene('Title').time.now-game.scene.getScene('Title').pickedAt>550)
    await p.touchscreen.tap(152,482)
    await waitPlay(p)
    await p.waitForTimeout(450)
    await p.touchscreen.tap(40,718)
    await p.waitForFunction(()=>game.scene.getScene('Play').busy || window.qaAudio.some(x=>x.key==='s-wood'))
    await p.waitForFunction(()=>!game.scene.getScene('Play').busy)
    await sound(p,'Pocket Pals feeding sound starts','s-wood')
    await p.touchscreen.tap(350,718)
    await p.waitForFunction(()=>game.scene.getScene('Play').sheetOpen)
    await p.evaluate(()=>qaConnect(true))
    await p.waitForFunction(()=>window.PAD?.mode==='pad')
    await p.setViewportSize(wide)
    await p.waitForTimeout(500)
    test('Open closet survives controller change',await p.evaluate(()=>!!game.scene.getScene('Play').sheetOpen))
  })
} finally { await browser.close() }
console.log(total-fail+' passed, '+fail+' failed. Simulated Chromium input only. Review real gameplay on a phone separately.')
process.exitCode=fail?1:0
