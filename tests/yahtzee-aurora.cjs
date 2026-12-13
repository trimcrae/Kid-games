
const { chromium, webkit } = require('playwright-core');
const webKit=process.env.YAHTZEE_WEBKIT==='1';
const live=process.env.YAHTZEE_LIVE_URL;
const only=process.env.YAHTZEE_TEST_MODE;
const { createServer } = require('node:http');
const { createReadStream, statSync } = require('node:fs');
const { resolve, sep, extname } = require('node:path');
const assert = require('node:assert/strict');

const root=resolve(__dirname,'..');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4'};
const server=createServer((req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    const f=resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
    if(!f.startsWith(root+sep)||!statSync(f).isFile())throw Error('not found');
    res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');
    if(extname(f)==='.mp4'){
      // WebKit probes the first two bytes before requesting the movie.
      const {size}=statSync(f);
      res.setHeader('Accept-Ranges','bytes');
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      if(range){
        const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),size-1):size-1;
        if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
        res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
        return createReadStream(f,{start,end}).pipe(res);
      }
      res.setHeader('Content-Length',size);
    }
    createReadStream(f).pipe(res);
  } catch {res.statusCode=404;res.end();}
});
function isProblem(a){return a.status()>=400 && /\/games\/yahtzee\//.test(a.url());}
async function checkParlorMotion(page,mode){
  const changed=await page.evaluate(async()=>{
    // Both sources cover (230,80)–(970,440) in the original artwork.
    const sample=document.createElement('canvas');
    sample.width=740;sample.height=360;
    const ctx=sample.getContext('2d',{willReadFrequently:true});
    const areas={snow:[790,210,86,108],fire:[552,364,96,54]};
    const visible=el=>el?.clientWidth&&el.clientHeight&&getComputedStyle(el).visibility==='visible'&&getComputedStyle(el).opacity==='1';
    let source,first={},moved={},lastTime;
    const start=performance.now();
    while(performance.now()-start<12000){
      await new Promise(resolve=>setTimeout(resolve,125));
      const canvas=document.querySelector('#stage canvas.room-motion[data-room="christmas"]');
      const film=document.querySelector('#stage video.room-film[data-room="christmas"]');
      const playing=film&&!film.paused&&!film.ended&&!film.error&&film.readyState>=film.HAVE_FUTURE_DATA;
      const layer=playing?film:canvas;
      if(!visible(layer))continue;
      if(playing){
        if(!film.videoWidth||!film.videoHeight||getComputedStyle(canvas).opacity!=='0')continue;
        if(film.playbackRate!==1||film.controls||!film.playsInline||!film.muted||!film.loop)
          throw Error('Expected a silent, looping, inline Christmas film at normal speed without controls');
      }else{
        // Give an in-flight autoplay request time to replace the live canvas.
        if(visible(film)||(film&&!film.error&&performance.now()-start<2000))continue;
      }
      // A handoff from the transparent animation to the opaque film is
      // not motion. Both comparisons must use the same visible source.
      if(layer!==source){
        source=layer;first={};moved={};lastTime=undefined;
      }
      if(playing&&film.currentTime===lastTime)continue;
      if(playing)lastTime=film.currentTime;
      ctx.clearRect(0,0,740,360);
      ctx.drawImage(layer,0,0,740,360);
      for(const [name,[x,y,w,h]] of Object.entries(areas)){
        const pixels=ctx.getImageData(x-230,y-80,w,h).data;
        const prev=first[name];
        // Some decoders return opaque black before the first actual frame.
        if(!pixels.some((v,i)=>i%4===1&&v>65&&pixels[i+2]>120))continue;
        if(!prev){first[name]=pixels;continue;}
        // Flames change color even where the sprite stays opaque. Compare
        // visible green intensity, which is bright in both flames and snow.
        let changes=0;
        for(let i=0;i<pixels.length;i+=4){
          const delta=pixels[i+1]*pixels[i+3]-prev[i+1]*prev[i+3];
          if(Math.abs(delta)>20*255)changes++;
        }
        if(changes>10)moved[name]=true;
      }
      if(moved.snow&&moved.fire)break;
    }
    return {...moved,source:source?.tagName};
  });
  assert.ok(changed.snow,mode+' Christmas window snow stayed blank or frozen');
  assert.ok(changed.fire,mode+' Christmas fireplace stayed blank or frozen');
  console.log(mode+' Christmas fire and snow moved on '+changed.source);
}
async function proof(page,path){
  // An artifact is useful for visual review, but a screenshot waiting for a
  // canvas resize or viewport scroll must not interrupt the behavioral check.
  try{await page.screenshot({path,timeout:5500});}
  catch(err){console.warn('Visual artifact unavailable:',path,err.message.split('\n')[0]);}
}

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url=live||('http://127.0.0.1:'+server.address().port+'/games/yahtzee/');
  const browser=webKit?await webkit.launch({headless:true}):await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for (const mode of only?[only]:live?['phone','warm']:webKit?['phone','fallback']:['desktop','phone','fallback']) {
      const mobile=mode!=='desktop',overlay=mode==='fallback';
      const page=await browser.newPage(mobile?{viewport:{width:390,height:706},isMobile:true,hasTouch:true,deviceScaleFactor:3,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Mobile/15E148 Safari/604.1'}:{viewport:{width:1366,height:900}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{
        const message=m.text();
        const expectedFallback=overlay&&message==='THREE.WebGLRenderer: Error creating WebGL context.';
        if(m.type()==='error'&&!expectedFallback&&/THREE|shader/i.test(message))errors.push(message);
      });
      page.on('response',res=>{if(isProblem(res))errors.push(res.status()+' '+res.url());});
      if(!overlay)await page.addInitScript(()=>{
        // This scene has one offscreen pass during normal rendering: the
        // key-light shadow target. The old fixed-rail shadow passed once at
        // launch, then didn't update on any subsequent animation frame.
        window.__rollingShadowFrames=new Set();
        const proto=window.WebGL2RenderingContext?.prototype;
        if(!proto)return;
        const bind=proto.bindFramebuffer;
        proto.bindFramebuffer=function(target,framebuffer){
          if(framebuffer&&this.canvas.id==="scene"){
            const stage=this.canvas.parentElement;
            const frame=Number(stage?.dataset.animationFrames);
            if(stage?.dataset.toss==="full"&&frame>0)window.__rollingShadowFrames.add(frame);
          }
          return bind.call(this,target,framebuffer);
        };
      });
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
          if(await page.locator('script[src$="aurora.mjs?v=20261213-audio3"]').count())break;
          if(attempt===6)throw Error('Expected live build is not visible.');
          await new Promise(r=>setTimeout(r,5500));await page.reload();
        }
      }
      // The saved-game gate intentionally paints a neutral first frame.
      // The lobby loads the room art for intermission and fallback play.
      await page.locator('#lobby:not([hidden])').waitFor({state:'visible',timeout:15000});
      const backdrop=await page.locator('.table-backdrop').evaluate(el=>getComputedStyle(el).backgroundImage);
      assert.match(backdrop,/christmas\.webp/,mode+' expected the Christmas Parlor scene');
      assert.match(await page.title(),/Christmas Parlor/);
      await page.locator('#count input[value="2"]').check();
      await page.locator('#edit').click();
      assert.equal(await page.locator('#names input').count(),2);
      await page.locator('#names input').first().fill('Alex');
      await page.locator('#players button[type=submit]').click();
      await page.getByRole('button',{name:/Enter the room/}).click();
      await page.locator('#stage').waitFor({state:'visible'});
      if(!overlay)await page.locator('#stage[data-webgl][data-look=christmas]').waitFor({state:'visible',timeout:15000});
      await page.locator('#stage canvas.room-motion[data-room="christmas"]').waitFor({state:'visible',timeout:15000});
      if(mobile)await checkParlorMotion(page,mode);
      else assert.equal(await page.locator('#stage video.room-film').count(),0,'Desktop should not load the phone recording');
      if(mode==='fallback')assert.equal(await page.locator('#scene').isVisible(),false);
      await page.locator('#settings-open').click();
      const roomPicker=page.locator('#room-choice'),skinLabel=page.locator('#skin-current');
      const trayStyle=page.locator('#stage');
      assert.equal(await roomPicker.inputValue(),'christmas');
      await page.locator('#previous-room').click();
      assert.equal(await roomPicker.inputValue(),'tron');
      await page.locator('#next-room').click();
      assert.equal(await roomPicker.inputValue(),'christmas');
      assert.equal(await skinLabel.textContent(),'Holly Resin');
      assert.equal(await roomPicker.locator('option').count(),7);
      assert.equal(await page.locator('#skin-choice').count(),0);
      // A room always supplies its matching set, even on reloaded games.
      await roomPicker.selectOption('minecraft',{timeout:15000});
      const modeled=!overlay&&await page.evaluate(()=>typeof DecompressionStream==='function');
      assert.equal(await skinLabel.textContent(),'Diamond Ore');
      await page.locator('#settings-close').click();
      if(modeled){
        await page.locator('#stage[data-blender-room="minecraft"]').waitFor({timeout:60000});
        assert.equal(await page.locator('.table-backdrop').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
      }
      await page.locator('#stage[data-skin="diamond"]').waitFor({timeout:60000});
      await page.locator('#stage canvas.room-motion[data-room="minecraft"]').waitFor({state:'visible',timeout:15000});
      if(!modeled){
        const roomBackdrop=await page.locator('.table-backdrop').evaluate(el=>getComputedStyle(el).backgroundImage);
        assert.notEqual(roomBackdrop,backdrop);
        assert.match(roomBackdrop,/minecraft\.webp/);
      }
      const fit=await page.evaluate(()=>({w:innerWidth,contentW:document.documentElement.scrollWidth,bottom:document.querySelector('#score-open').getBoundingClientRect().bottom,h:innerHeight}));
      assert.ok(fit.contentW<=fit.w,mode+' horizontal overflow');
      assert.ok(fit.bottom<=fit.h,mode+' action dock not visible: '+JSON.stringify(fit));
      assert.equal(await page.locator('#lobby').isVisible(),false);
      const roll=page.locator('#roll');
      let movingNode=null,landingFrame=null;
      if(overlay){await page.locator('#flight-layer [data-seat="0"] .solid').waitFor({state:'visible'});assert.equal(await page.locator('#stage').getAttribute('data-phone-dice'),'true');}
      if(!overlay)await page.locator('#stage').evaluate(stage=>{
        const canvas=stage.querySelector('#scene');
        delete window.__flightCanvasBox;
        const rest=canvas.getBoundingClientRect();
        window.__restCanvasBox={top:rest.top,bottom:rest.bottom,height:rest.height};
        const observer=new MutationObserver(()=>{
          if(!Number(stage.dataset.animationFrames)||stage.dataset.toss!=='full')return;
          const box=canvas.getBoundingClientRect(),anchor=stage.getBoundingClientRect();
          window.__flightCanvasBox={headroom:anchor.top-box.top,bottomError:Math.abs(box.bottom-(stage.dataset.blenderRoom?rest.bottom:anchor.bottom))};
          observer.disconnect();
        });
        observer.observe(stage,{attributes:true,attributeFilter:['data-animation-frames']});
      });
      const clickedAt=Date.now();
      await roll.click();
      await page.locator('#stage[data-toss="full"]').waitFor({state:'visible',timeout:overlay?17000:10000}).catch(async err=>{
        console.error('Failed to enter motion', mode, await page.locator('#tip').textContent(), await roll.textContent(), errors);
        throw err;
      });
      assert.equal(await page.locator('#score-open').isDisabled(),true);
      assert.equal(await page.locator('#roll').innerText(),'Rolling…');
      if(overlay){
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
        await page.waitForFunction(()=>Number(document.querySelector('#stage').dataset.animationFrames)>=3,null,{timeout:15000});
      }
      if(!overlay){
        const flightBox=await page.evaluate(()=>window.__flightCanvasBox);
        assert.ok(flightBox?.headroom>25,mode+' needs extra canvas above the tray during flight: '+JSON.stringify(flightBox));
        assert.ok(flightBox.bottomError<1,mode+' changed tray baseline');
        await proof(page,'/tmp/yahtzee-aurora-phone-'+mode+'-rolling-tray.png');
      }
      await page.locator('#stage:not([data-toss])').waitFor({state:'visible',timeout:11000});
      if(overlay){
        assert.equal(await page.locator('#flight-layer .flying-cube.solid').count(),5);
        assert.equal(await movingNode.evaluate(el=>el.isConnected&&document.querySelector('#flight-layer [data-seat="0"] .solid')===el),true,'fallback swapped die at landing');
        const restingFrame=await movingNode.evaluate(el=>{
          if(!el.querySelector('svg.cube-vector path'))return null;
          const {left,top,width,height}=el.style;
          return [parseFloat(left)+parseFloat(width)/2,parseFloat(top)+parseFloat(height)/2,parseFloat(width)];
        });
        assert.ok(restingFrame,'fallback landed dice must be vectors');
        assert.ok(restingFrame.every((v,i)=>Math.abs(v-landingFrame[i])<.06),'fallback changed die center or size on settling');
      }else{
        await page.waitForFunction(()=>{
          const canvas=document.querySelector('#scene');
          const settled=canvas.getBoundingClientRect(),anchor=canvas.parentElement.getBoundingClientRect();
          const expected=canvas.parentElement.dataset.blenderRoom?window.__restCanvasBox:anchor;
          return Math.abs(settled.top-expected.top)<1&&Math.abs(settled.height-expected.height)<1;
        },null,{timeout:5000});
        assert.equal(await page.locator('#stage').getAttribute('data-presentation'),'webgl');
        const shadowFrames=await page.evaluate(()=>[...window.__rollingShadowFrames]);
        assert.ok(shadowFrames.length>=3,mode+' shadow pass did not follow moving dice: '+shadowFrames);
        console.log(mode+' updated moving shadows on '+shadowFrames.length+' frames.');
        assert.equal(await page.locator('#flight-layer .flying-cube').count(),0,'fallback should not replace WebGL dice');
        const backing=await page.locator('#scene').evaluate(c=>({physical:c.width,css:c.clientWidth}));
        if(mobile)assert.ok(backing.physical/backing.css>=2.95,'phone tray resolution too low at rest');
        console.log(mode+' completed '+await page.locator('#stage').getAttribute('data-animation-frames')+' WebGL frames; resulting buffer '+backing.physical+'/'+backing.css);
        await proof(page,'/tmp/yahtzee-aurora-phone-'+mode+'-landed.png');
      }
      const openingFaces=await page.locator('#dice button').evaluateAll(dice=>dice.map(d=>Number(d.dataset.face)));
      assert.deepEqual(openingFaces,[...openingFaces].sort((a,b)=>a-b),'First throw sorted lowest to highest');
      const die=page.getByRole('button',{name:/^Die 1:/});
      const initial=await die.getAttribute('data-face');
      const dockBoxes=()=>page.locator('#roll,#score-open').evaluateAll(es=>es.map(e=>{
        const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
      }));
      const beforeHold=await dockBoxes();
      assert.match(initial,/^[1-6]$/);
      if(overlay){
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
      }else await die.click();
      assert.equal(await die.getAttribute('aria-pressed'),'true',mode+' did not hold the tapped die');
      assert.deepEqual(await dockBoxes(),beforeHold,mode+' buttons shifted when holding');
      assert.equal(await die.evaluate(el=>!el.closest('#stage')),true,mode+' held die stayed on the roll surface');
      if(overlay)assert.equal(await page.locator('#flight-layer [data-seat="0"]').count(),0);
      assert.deepEqual([await trayStyle.getAttribute('data-room'),await trayStyle.getAttribute('data-skin')],['minecraft','diamond']);
      await roll.click();
      await page.locator('#stage[data-toss="full"]').waitFor({state:'visible',timeout:13500});
      await page.locator('#stage:not([data-toss])').waitFor({state:'visible',timeout:13500});
      await page.waitForFunction(()=>!document.querySelector('#score-open').disabled,null,{timeout:8000});
      assert.equal(await die.getAttribute('data-face'),initial,mode+' held die changed');
      assert.equal(await die.evaluate(el=>!el.closest('#stage')),true,mode+' held die returned to the tray after reroll');
      await page.reload();
      await die.waitFor({state:'visible'});
      assert.equal(await die.getAttribute('data-face'),initial);
      assert.equal(await die.getAttribute('aria-pressed'),'true');
      assert.deepEqual([await trayStyle.getAttribute('data-room'),await trayStyle.getAttribute('data-skin')],['minecraft','diamond']);
      const beforeAll=await dockBoxes();
      for(let i=2;i<=5;i++)await page.getByRole('button',{name:new RegExp('^Die '+i+':')}).click();
      assert.equal(await roll.isDisabled(),true);
      assert.deepEqual(await dockBoxes(),beforeAll,mode+' score label shifted the dock');
      const rackBoxes=await page.locator('.die[aria-pressed="true"]').evaluateAll(es=>es.map(e=>{
        const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};
      }));
      assert.equal(rackBoxes.length,5);
      assert.ok(rackBoxes.every((a,i)=>rackBoxes.slice(i+1).every(b=>a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y)),mode+' held dice overlap');
      await die.click();
      assert.equal(await die.getAttribute('aria-pressed'),'false');
      await page.locator('#score-open').click();
      await page.getByRole('dialog',{name:'Scorecard'}).waitFor({state:'visible'});
      assert.match(await page.locator('#score-player').textContent(),/^Alex/);
      const cardFaces=await page.locator('#score-dice .tile').evaluateAll(tiles=>
        tiles.map(t=>t.querySelectorAll('.on').length));
      assert.deepEqual(cardFaces,await page.locator('#dice button').evaluateAll(dice=>
        dice.map(d=>Number(d.dataset.face))));
      const chance=page.getByRole('button',{name:/^Chance, score/});
      assert.ok(Number((await chance.getAttribute('aria-label')).match(/\d+$/)[0])>=5);
      if(mode==='phone')await proof(page,'/tmp/yahtzee-aurora-phone-score.png');
      await chance.click();
      await page.getByRole('button',{name:/Ready to roll/}).click();
      await page.reload();
      await page.getByRole('heading',{name:"Player 2's turn"}).waitFor({state:'visible'});
      assert.equal(await page.locator('#lobby').isVisible(),false);
      assert.deepEqual(errors,[]);
      console.log((webKit?'WebKit ':'Chromium ')+mode+': visible dock, changing rendered dice transforms, held reroll, scoring, handoff and restored save');
      await page.close();
    }
    const legacy=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:700},isMobile:true,hasTouch:true});
    await legacy.addInitScript(()=>localStorage.setItem('mcrae-yahtzee-motion','reduced'));
    await legacy.goto(url);
    await legacy.getByRole('button',{name:/Enter the room/}).click();
    await legacy.getByRole('button',{name:'Options',exact:true}).click();
    assert.equal(await legacy.locator('#motion').count(),0);
    assert.equal(await legacy.getByRole('button',{name:/animation/i}).count(),0);
    await legacy.getByRole('button',{name:'Close options'}).click();
    await legacy.locator('#roll').click();
    await legacy.locator('#stage[data-toss="full"]').waitFor({timeout:17000});
    await legacy.locator('#stage:not([data-toss])').waitFor({timeout:13500});
    await checkParlorMotion(legacy,'reduced motion after rolling');
    console.log('The retired animation setting is absent and its saved value no longer shortens rolls.');
    await legacy.close();
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
