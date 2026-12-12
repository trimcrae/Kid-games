
const { chromium, webkit } = require('playwright-core');
const webKit=process.env.YAHTZEE_WEBKIT==='1';
const live=process.env.YAHTZEE_LIVE_URL;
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
  const url=live||('http://127.0.0.1:'+server.address().port+'/games/yahtzee/');
  const browser=webKit?await webkit.launch({headless:true}):await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for (const mode of live?['phone','warm']:webKit?['phone','fallback']:['desktop','phone','fallback']) {
      const mobile=mode!=='desktop';
      const page=await browser.newPage(mobile?{viewport:{width:390,height:706},isMobile:true,hasTouch:true,deviceScaleFactor:3,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Mobile/15E148 Safari/604.1'}:{viewport:{width:1366,height:900}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',res=>{if(isProblem(res))errors.push(res.status()+' '+res.url());});
      if(mode==='fallback')await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(key,...args){return /^webgl/.test(key)?null:get.call(this,key,...args);};
      });
      if(mode==='warm'){
        await page.goto(new URL('../../',url).href);
        const tile=page.locator('a[href*="games/yahtzee/"]').first();
        await tile.click({timeout:15000});
      }else await page.goto(url);
      if(live){
        for(let attempt=0;attempt<7;attempt++){
          if(await page.locator('script[src*="hidpi2"]').count())break;
          if(attempt===6)throw Error('Expected live build is not visible.');
          await new Promise(r=>setTimeout(r,5500));await page.reload();
        }
      }
      await page.locator('#count').selectOption('2');
      await page.getByRole('button',{name:/Enter the room/}).click();
      await page.locator('#stage').waitFor({state:'visible'});
      if(mode==='desktop')await page.locator('#stage[data-webgl]').waitFor({state:'visible',timeout:15000});
      if(mode==='fallback')assert.equal(await page.locator('#scene').isVisible(),false);
      const fit=await page.evaluate(()=>({w:innerWidth,contentW:document.documentElement.scrollWidth,bottom:document.querySelector('#score-open').getBoundingClientRect().bottom,h:innerHeight}));
      assert.ok(fit.contentW<=fit.w,mode+' horizontal overflow');
      assert.ok(fit.bottom<=fit.h,mode+' action dock not visible: '+JSON.stringify(fit));
      assert.equal(await page.locator('#lobby').isVisible(),false);
      const roll=page.locator('#roll');
      let movingNode=null,landingFrame=null;
      if(mobile){await page.locator('#flight-layer [data-seat="0"] .solid').waitFor({state:'visible'});assert.equal(await page.locator('#stage').getAttribute('data-phone-dice'),'true');}
      const clickedAt=Date.now();
      await roll.click();
      await page.locator('#stage[data-toss="full"]').waitFor({state:'visible',timeout:10000});
      assert.equal(await page.locator('#score-open').isDisabled(),true);
      assert.equal(await page.locator('#roll').innerText(),'Rolling…');
      if(mobile){
        await page.locator('#flight-layer .flying-cube.solid').first().waitFor({state:'visible',timeout:5000});
        console.log(mode+' tap to first painted transform (test runner): '+(Date.now()-clickedAt)+' ms');
        const stamp=await page.evaluate(()=>performance.now());
        const transform=await page.locator('#flight-layer .flying-cube').first().evaluate(x=>getComputedStyle(x).transform);
        assert.notEqual(transform,'none');
        await page.waitForFunction(({stamp,transform})=>{
          const x=document.querySelector('#flight-layer .flying-cube');
          return x&&performance.now()-stamp>145&&getComputedStyle(x).transform!==transform;
        },{stamp,transform},{timeout:5000});
        assert.equal(await page.locator('#stage').getAttribute('data-presentation'),'compositor');
        movingNode=await page.locator('#flight-layer [data-seat="0"] .solid').elementHandle();
        landingFrame=await movingNode.evaluate(el=>{
          if(el.firstElementChild.dataset.density!=="2")return null;
          const last=el.getAnimations().flatMap(a=>a.effect.getKeyframes()).at(-1);
          if(!last?.transform)return null;
          const pose=new DOMMatrix(last.transform);
          return [pose.m41,pose.m42,pose.m11*el.offsetWidth];
        });
        assert.ok(landingFrame,mode+' missing high-density motion sheet or final frame');
      }else{
        await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.animationFrames)>=3);
      }
      if(mobile&&mode!=='fallback'){await page.screenshot({path:'/tmp/yahtzee-aurora-phone-'+mode+'-roll.png'});await page.waitForTimeout(210);if(await page.locator('#stage[data-toss]').count())await page.screenshot({path:'/tmp/yahtzee-aurora-phone-'+mode+'-later.png'});}
      await page.locator('#stage:not([data-toss])').waitFor({state:'visible',timeout:8000});
      if(mobile){
        assert.equal(await page.locator('#flight-layer .flying-cube.solid').count(),5);
        assert.equal(await movingNode.evaluate(el=>el.isConnected&&document.querySelector('#flight-layer [data-seat="0"] .solid')===el),true,mode+' swapped the die at landing');
        const restingFrame=await movingNode.evaluate(el=>{
          if(!el.querySelector('svg.cube-vector path'))return null;
          const {left,top,width,height}=el.style;
          return [parseFloat(left)+parseFloat(width)/2,parseFloat(top)+parseFloat(height)/2,parseFloat(width)];
        });
        assert.ok(restingFrame,mode+' landed dice must be vectors');
        assert.ok(restingFrame.every((v,i)=>Math.abs(v-landingFrame[i])<.06),mode+' changed die center or size on settling');
        if(mode!=='fallback'){
          await page.screenshot({path:'/tmp/yahtzee-aurora-phone-'+mode+'-landed.png'});
          if(mode==='phone'){
            const stage=page.locator('#stage');
            const backing=await stage.evaluate(s=>{const c=s.querySelector('canvas');return {pixels:c.width,css:c.clientWidth,gl:s.hasAttribute('data-webgl')};});
            assert.equal(backing.gl,true,'normal phone entry must render the actual WebGL tray');
            assert.ok(backing.pixels/backing.css>=2.95,'tray is not rendered at phone pixel density');
            console.log('WebKit/phone tray backing width: '+backing.pixels+' for '+backing.css+' CSS pixels');
            await stage.screenshot({path:'/tmp/yahtzee-aurora-phone-tray-full.png'});
            const cube=page.locator('#flight-layer [data-seat="2"] svg.cube-vector');
            // Magnify the actual vector at 3x, not a screenshot bitmap.
            const detailStyle=await page.addStyleTag({content:'#flight-layer [data-seat="2"] svg{transform:scale(3)}'});
            await cube.screenshot({path:'/tmp/yahtzee-aurora-phone-'+mode+'-detail.png',timeout:5000});
            await detailStyle.evaluate(el=>el.remove());
          }
        }
      }
      const die=page.getByRole('button',{name:/^Die 1:/});
      const initial=await die.getAttribute('data-face');
      assert.match(initial,/^[1-6]$/);
      if(mobile){
        const point=await page.locator('#flight-layer [data-seat="0"] .solid').evaluate(el=>{
          const r=el.getBoundingClientRect();
          for(const x of [.5,.43,.57,.36,.64])for(const y of [.5,.43,.57,.36,.64]){
            const point={x:r.x+r.width*x,y:r.y+r.height*y};
            if(el.contains(document.elementFromPoint(point.x,point.y)))return point;
          }
          return null;
        });
        assert.ok(point,mode+' no exposed tap target on the rendered die');
        await page.touchscreen.tap(point.x,point.y);
      }else{
        await page.screenshot({path:'/tmp/yahtzee-aurora-phone-desktop-landed.png'});
        await die.click();
      }
      assert.equal(await die.getAttribute('aria-pressed'),'true',mode+' did not hold the tapped die');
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
      console.log((webKit?'WebKit ':'Chromium ')+mode+': visible dock, changing rendered dice transforms, held reroll, scoring, handoff and restored save');
      await page.close();
    }
    const reduced=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:700},isMobile:true,hasTouch:true});
    await reduced.goto(url);
    await reduced.getByRole('button',{name:/Enter the room/}).click();
    await reduced.getByRole('button',{name:'Options',exact:true}).click();
    assert.equal(await reduced.locator('#motion').innerText(),'Animation: Full');
    await reduced.locator('#motion').click();
    assert.equal(await reduced.locator('#motion').innerText(),'Animation: Reduced');
    await reduced.getByRole('button',{name:'Close options'}).click();
    console.log('Full roll is the default; explicit in-game reduced motion verified.');
    await reduced.close();
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
