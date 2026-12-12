
const { chromium } = require('playwright-core');
const { createServer } = require('node:http');
const { createReadStream, statSync } = require('node:fs');
const { resolve, sep, extname } = require('node:path');
const assert = require('node:assert/strict');

const root=resolve(__dirname,'..');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    const f=resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
    if(!f.startsWith(root+sep)||!statSync(f).isFile())throw Error('not found');
    res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');
    createReadStream(f).pipe(res);
  } catch {res.statusCode=404;res.end();}
});
function isProblem(a){return a.status()>=400 && /\/games\/yahtzee\//.test(a.url());}

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/games/yahtzee/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for (const mode of ['desktop','phone','fallback']) {
      const mobile=mode!=='desktop';
      const page=await browser.newPage(mobile?{viewport:{width:390,height:706},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1366,height:900}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',res=>{if(isProblem(res))errors.push(res.status()+' '+res.url());});
      if(mode==='fallback')await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(key,...args){return /^webgl/.test(key)?null:get.call(this,key,...args);};
      });
      await page.goto(url);
      await page.locator('#count').selectOption('2');
      await page.getByRole('button',{name:/Enter the room/}).click();
      await page.locator('#stage').waitFor({state:'visible'});
      if(mode!=='fallback')await page.locator('#stage[data-webgl]').waitFor({state:'visible',timeout:15000});
      else assert.equal(await page.locator('#scene').isVisible(),false);
      const fit=await page.evaluate(()=>({w:innerWidth,contentW:document.documentElement.scrollWidth,bottom:document.querySelector('#score-open').getBoundingClientRect().bottom,h:innerHeight}));
      assert.ok(fit.contentW<=fit.w,mode+' horizontal overflow');
      assert.ok(fit.bottom<=fit.h,mode+' action dock not visible: '+JSON.stringify(fit));
      assert.equal(await page.locator('#lobby').isVisible(),false);
      const roll=page.locator('#roll');
      await roll.click();
      await page.locator('#stage[data-toss="full"]').waitFor({state:'visible',timeout:10000});
      assert.equal(await page.locator('#score-open').isDisabled(),true);
      assert.equal(await page.locator('#roll').innerText(),'Rolling…');
      if(mode==='fallback'){
        await page.waitForFunction(()=>document.querySelector('.cube').getAnimations().length>0);
      }else{
        await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.animationFrames)>=3);
      }
      if(mode==='phone')await page.screenshot({path:'/tmp/yahtzee-aurora-phone-roll.png'});
      await page.locator('#stage:not([data-toss])').waitFor({state:'visible',timeout:8000});
      const die=page.getByRole('button',{name:/^Die 1:/});
      const initial=await die.getAttribute('data-face');
      assert.match(initial,/^[1-6]$/);
      await die.click();
      await roll.click();
      await page.locator('#stage:not([data-toss])').waitFor({state:'visible',timeout:8000});
      assert.equal(await die.getAttribute('data-face'),initial,mode+' held die changed');
      await page.locator('#score-open').click();
      await page.getByRole('dialog',{name:'Scorecard'}).waitFor({state:'visible'});
      const chance=page.getByRole('button',{name:/^Chance, score/});
      assert.ok(Number((await chance.getAttribute('aria-label')).match(/\d+$/)[0])>=5);
      if(mode==='phone')await page.screenshot({path:'/tmp/yahtzee-aurora-phone-score.png'});
      await chance.click();
      await page.getByRole('button',{name:/Ready to roll/}).click();
      await page.reload();
      await page.getByRole('heading',{name:"Player 2's turn"}).waitFor({state:'visible'});
      assert.equal(await page.locator('#lobby').isVisible(),false);
      assert.deepEqual(errors,[]);
      console.log(mode+': visible dock, motion, held reroll, score sheet, handoff, restored save');
      await page.close();
    }
    const reduced=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:700},isMobile:true,hasTouch:true});
    await reduced.goto(url);
    await reduced.getByRole('button',{name:/Enter the room/}).click();
    await reduced.getByRole('button',{name:'Options',exact:true}).click();
    assert.equal(await reduced.locator('#motion').innerText(),'Animation: Reduced');
    await reduced.locator('#motion').click();
    assert.equal(await reduced.locator('#motion').innerText(),'Animation: Full');
    await reduced.getByRole('button',{name:'Close options'}).click();
    console.log('Reduced-motion setting honored; full motion opt-in verified.');
    await reduced.close();
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
