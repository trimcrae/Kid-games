const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const repo=path.resolve(__dirname,'..');
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  let rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(rel.endsWith('/'))rel+='index.html';
  const f=path.resolve(repo,'.'+rel);
  if(!f.startsWith(repo+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);
});
async function scenario(browser,base,mobile){
  const context=await browser.newContext({viewport:mobile?{width:390,height:784}:{width:1100,height:760},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  const press=async loc=>mobile?loc.tap():loc.click();
  const err=[];
  try{
    await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    const seed=await context.newPage();await seed.goto(base+'/house-test/activity.html');await seed.waitForFunction(()=>window.HouseActivity?.ready());
    await seed.evaluate(()=>{HouseActivity.select('cory');HouseActivity.enter({id:'adopt',view:'nest'});Craepets._events(false);});
    await seed.locator('#pet-name').fill('QA Explorer');await seed.locator('#do-adopt').click();await seed.locator('[data-tapegg]').click({clickCount:8,delay:115});await seed.close();
    const page=await context.newPage();page.setDefaultTimeout(120000);
    page.on('pageerror',e=>err.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&/grandma|walkthrough/.test(r.url()))err.push(r.status()+' '+r.url());});
    console.log('Opening game',mobile?'mobile':'desktop');
    await page.goto(base+'/house-test/?pr=.33&weather=sunny&phase=day&bake=0&aa=off&bootwatch=fast',{waitUntil:'commit'});
    await page.waitForFunction(()=>window.houseTest?.state.ready||window.houseBoot?.state==='failed',null,{timeout:210000}).catch(async e=>{try{console.error('Boot state',await page.locator('#loading').textContent({timeout:3000}),err);}catch{}throw e;});
    assert(await page.evaluate(()=>window.houseTest?.state.ready),await page.locator('#loading').textContent());
    console.log('Game ready');await press(page.locator('#start'));
    await page.evaluate(()=>{for(const id of ['play','activity','rooms','map']){const el=document.getElementById('close-'+id);if(el?.offsetWidth)el.click();}});
    await page.evaluate(()=>houseTest.go({x:-27.77,y:-.82,z:28.09},-Math.PI/2,0));
    await page.waitForFunction(()=>houseTest.state.interactions.near==='grandma-basement-gate');
    const pill=page.locator('#interact');await page.getByText('Open the basement gate',{exact:false}).first().waitFor({state:'visible'});
    if(mobile)await press(pill);else await page.keyboard.press('e');
    await page.waitForFunction(()=>houseTest.state.interactions.basementGate.fraction===1);console.log('Opened basement gate');
    const input=async (fwd,condition)=>{
      if(mobile){
        const joy=await page.locator('#joystick').boundingBox(),cdp=await context.newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:joy.x+joy.width/2,y:joy.y+joy.height/2+(fwd?-1:1)*(joy.height/2-8),id:1}]});
        try{await page.waitForFunction(condition);}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
      }else{
        const key=fwd?'ArrowUp':'ArrowDown';await page.keyboard.down(key);
        try{await page.waitForFunction(condition);}finally{await page.keyboard.up(key);}
      }
    };
    await input(true,()=>houseTest.state.position.x>-22.65&&houseTest.state.position.y<-2.65);
    assert(await page.evaluate(()=>Math.abs(houseTest.state.position.z-28.09)<.2));
    const label=mobile?'mobile':'desktop';
    await press(page.locator('#map-button'));assert.equal(await page.evaluate(()=>houseTest.state.map.floor),"Grandma's basement");
    await press(page.locator('#close-map'));
    const out=process.env.GRANDMA_CAPTURES;
    if(out){
      fs.mkdirSync(out,{recursive:true});
      await page.evaluate(()=>houseTest.go("Grandma's basement",-Math.PI/2,.15));
      await page.locator('canvas').first().screenshot({path:path.join(out,label+'-basement.png')});
      await page.evaluate(()=>houseTest.go({x:-22.62,y:-2.68,z:28.09},-Math.PI/2,0));
    }
    await input(false,()=>houseTest.state.position.x<-27.53&&houseTest.state.position.y>-.85);
    await press(page.locator('#rooms-button'));
    await press(page.getByRole('button',{name:"Jump to Grandma's garage",exact:true}));
    assert(await page.evaluate(()=>Math.abs(houseTest.state.position.x+30.72)<.45));
    if(out&&!mobile){
      for(const [label,room,yaw] of [
        ['kitchen',"Grandma's kitchen",1.04],['sitting',"Grandma's sitting room",2.84],
        ['family',"Grandma's Family Room",2.98],['gg',"GG's bedroom",-1.38],
        ['garage',"Grandma's garage",.1],['bedroom',"Grandma and Grandpa Todd's bedroom",-1.38]
      ]){
        assert(await page.evaluate(([r,y])=>houseTest.go(r,y,.09),[room,yaw]),room);
        await page.locator('canvas').first().screenshot({path:path.join(out,'desktop-'+label+'.png')});
      }
    }
    assert.deepEqual(await page.evaluate(()=>houseTest.state.everyone.filter(p=>p.kind==='resident').map(p=>p.name)),['Grandma','GG','Grandpa Todd']);
    assert.deepEqual(err,[]);
    console.log('Verified',label,'basement gate, full input-driven stairs both directions, map and garage Rooms shortcut.');
  }finally{await context.close();}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 let b;
 try{
  b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
  for(const mobile of (process.argv.includes('--desktop')?[false]:process.argv.includes('--mobile')?[true]:[false,true]))await scenario(b,base,mobile);
 }finally{await b?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
