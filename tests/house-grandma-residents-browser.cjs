// Complete game-page integration in a disposable browser profile. No real saves or credentials.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=path.resolve(__dirname,'..'),ext={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
 if(rel.endsWith('/'))rel+='index.html';const f=path.resolve(root,'.'+rel);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':ext[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
 const mobile=process.argv.includes('--mobile'),base='http://127.0.0.1:'+server.address().port,ctx=await browser.newContext({serviceWorkers:'block',deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:992,height:700}});
 // Make this an entirely local regression run. Only public weather is outside the game bundle.
 await ctx.route('**/*',route=>{const h=new URL(route.request().url()).hostname;return h&&h!=='127.0.0.1'?route.abort():route.continue();});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
 await page.goto(base+'/games/craepets/');
 await page.locator('#pet-name').fill('First visitor');await page.locator('#do-adopt').click();
 const pet=await page.evaluate(()=>Craepets.state().pet.name),savedId=await page.evaluate(()=>Craepets.who());assert.equal(pet,'First visitor');
 await page.goto(base+'/house-test/?from=game&pr=.25&bake=0&aa=off&bootwatch=fast');
 await page.waitForFunction(()=>window.houseTest?.state.ready,null,{timeout:180000,polling:250});
 const names=['Grandma','GG','Grandpa Todd'];const snap=()=>page.evaluate(()=>{const s=houseTest.state;return {res:s.everyone.filter(x=>x.kind==='resident'),walk:s.roamers.filter(x=>x.id.startsWith('grandma-house:')),current:s.hereRoom,clock:s.lifeClock,active:s.active,map:s.map,player:s.pet};});let state=await snap();
 assert.equal(state.player,pet);assert.deepEqual(state.res.map(x=>x.name),names);
 const press=async loc=>mobile?loc.tap():loc.click();
 await press(page.locator('#start'));await press(page.locator('#rooms-button'));
 await press(page.getByRole('button',{name:"Jump to Grandma's Family Room",exact:true}));
 await page.waitForFunction(()=>houseTest.state.active&&houseTest.state.hereRoom==="Grandma's Family Room",null,{polling:300});
 const original=await snap();
 await page.waitForFunction(start=>houseTest.state.roamers.filter(x=>x.id.startsWith('grandma-house:')).some(x=>x.walking&&x.distance>start.find(s=>s.id===x.id).distance+.08),original.walk,{timeout:160000,polling:150});
 state=await snap();console.log('Residents in live game and on the move',state.walk.map(x=>[x.name,x.mode,x.distance,x.visible]));
 assert(state.walk.every(x=>x.visible||Number.isFinite(x.position.x)));assert(state.walk.some(x=>x.visible),'No visiting resident rendered');
 if(process.env.GRANDMA_NPC_CAPTURE)await page.screenshot({path:process.env.GRANDMA_NPC_CAPTURE});
 await press(page.locator('#map-button'));
 await page.waitForFunction(()=>houseTest.state.map?.open&&houseTest.state.map.shown?.some(p=>p.kind==='resident'));
 const map=(await snap()).map;assert.equal(map.floor,"Grandma's house");assert.deepEqual(map.shown.filter(p=>p.kind==='resident').map(p=>[p.name,p.floor]),names.map(n=>[n,"Grandma's house"]));await press(page.locator('#close-map'));
 assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes('grandma-house:'))),[]);
 assert.equal(await page.frame({url:/activity.html/}).evaluate(()=>Craepets.who()),savedId);
 assert.deepEqual(errors,[]);console.log('PASS '+(mobile?'mobile touch':'desktop')+' Rooms entry, named roaming local cast, map, preserved profile and zero uncaught page errors.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
