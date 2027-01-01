const {chromium}=require('playwright-core');
const {createServer}=require('node:http');
const {createReadStream,statSync}=require('node:fs');
const {resolve,extname,sep}=require('node:path');
const assert=require('node:assert/strict');
const root=resolve(__dirname,'..');
const mime={'.mjs':'text/javascript','.html':'text/html','.css':'text/css'};
const server=createServer((req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    const file=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)||!statSync(file).isFile())throw Error();
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    createReadStream(file).pipe(res);
  }catch{res.statusCode=404;res.end();}
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url=process.env.VEGAN_LIVE_URL||'http://127.0.0.1:'+server.address().port+'/games/vegan-meal-planner/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true});
  try{
    for(const width of [1440,390]){
      const page=await browser.newPage({viewport:{width,height:width===1440?1000:844},hasTouch:width<600,isMobile:width<600,deviceScaleFactor:1});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&/\/(?:vegan-meal-planner|assets\/css)\//.test(r.url()))errors.push(r.status()+' '+r.url());});
      await page.goto(url);
      await page.locator('.recipe').first().waitFor();
      assert.equal(await page.locator('.recipe').count(),12);
      assert.match(await page.locator('#results-count').innerText(),/12 of 133/);
      await page.locator('#more-recipes').click();
      assert.equal(await page.locator('.recipe').count(),24);
      await page.locator('.recipe summary').first().click();
      await page.evaluate(()=>{
        const more=document.querySelector('#more-recipes');
        for(let i=0;i<10&&!more.hidden;i++)more.click();
      });
      assert.equal(await page.locator('#more-recipes').isHidden(),true);
      assert.equal(await page.locator('.recipe .kid-title').count(),133);
      assert.equal(await page.locator('.recipe .kid-directions').count(),133);
      assert.equal(await page.locator('.recipe details').first().evaluate(d=>d.open),true);
      const filter=page.locator('#recipe-filter'), search=page.locator('#recipe-search');
      await filter.selectOption('New recipes');
      assert.match(await page.locator('#results-count').innerText(),/12 of 100/);
      await search.fill('mini bean sliders');
      assert.equal(await page.locator('.recipe').count(),1);
      await page.locator('.recipe summary').click();
      assert.match(await page.locator('.kid-directions:visible').innerText(),/paprika/);
      const burger=page.getByRole('checkbox',{name:'Black bean & oat burgers'});
      await burger.check();
      assert.equal(await page.getByRole('checkbox',{name:'2 cups cooked black beans'}).isVisible(),true);
      await burger.uncheck();
      await filter.selectOption('All recipes');
      await search.fill('crispy tofu dippers');
      assert.equal(await page.locator('.recipe').count(),1);
      await page.getByText('For kids · Crispy tofu dippers').click();
      assert.match(await page.locator('.kid-directions:visible').innerText(),/Before tossing the tofu/);
      assert.equal(await page.locator('.ingredients:visible').count(),1);
      assert.equal(await page.locator('.recipe .directions:not(.kid-directions):visible').count(),1);
      assert.equal(await page.locator('#planned').innerText(),'0');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await search.fill('');
      await filter.selectOption('Breakfast');
      assert.match(await page.locator('#results-count').innerText(),/12 of 31/);
      await search.fill('blueberry');
      assert.equal(await page.locator('.recipe').count(),1);
      await page.getByText('Ingredients & directions · serves 6').click();
      assert.equal(await page.getByText('2 cups rolled oats',{exact:true}).isVisible(),true);
      await page.getByRole('checkbox',{name:'Blueberry baked oatmeal'}).check();
      await filter.selectOption('All recipes');await search.fill('apple cinnamon');
      await page.getByRole('checkbox',{name:'Apple cinnamon overnight oats'}).check();
      assert.equal(await page.getByText('4 cups rolled oats',{exact:true}).isVisible(),true);
      await page.getByRole('checkbox',{name:'4 cups rolled oats'}).check();
      await page.reload();
      await filter.selectOption('Selected');
      assert.equal(await page.locator('.recipe').count(),2);
      assert.equal(await page.getByRole('checkbox',{name:'4 cups rolled oats'}).isChecked(),true);
      await page.getByLabel('Servings for Blueberry baked oatmeal').fill('12');
      await page.getByLabel('Servings for Blueberry baked oatmeal').press('Tab');
      assert.equal(await page.getByRole('checkbox',{name:'6 cups rolled oats'}).isChecked(),false,'changed amount should clear a stale checkmark');
      const fit=await page.evaluate(()=>({
        w:innerWidth,scroll:document.documentElement.scrollWidth,
        recipes:document.querySelector('#recipes').getBoundingClientRect().top,
        groceries:document.querySelector('#groceries').getBoundingClientRect().top
      }));
      assert.ok(fit.scroll<=fit.w+1,'horizontal overflow');
      if(width===1440)assert.ok(Math.abs(fit.recipes-fit.groceries)<1,'desktop should show both panels side by side');
      await page.evaluate(()=>{document.activeElement?.blur();scrollTo({top:0,behavior:'instant'});});await page.screenshot({path:'/tmp/vegan-library-'+width+'.png'});
      await page.locator('#add-shortcut').click();
      await page.getByLabel('Recipe name').fill('Browser test soup');
      await page.getByLabel('Ingredients, one per line').fill('1 cup rolled oats');
      const kidNote='Serve a small scoop of oats in a cup.';
      await page.getByLabel('Kid version (optional)').fill(kidNote);
      await page.getByRole('button',{name:'Save and select recipe'}).click();
      assert.equal(await filter.inputValue(),'My recipes');
      assert.equal(await page.getByRole('checkbox',{name:'Browser test soup'}).isChecked(),true);
      await page.reload();await filter.selectOption('My recipes');
      assert.equal(await page.getByRole('checkbox',{name:'Browser test soup'}).isChecked(),true);
      await page.locator('.recipe summary').click();
      assert.equal(await page.locator('.kid-directions:visible').innerText(),kidNote);
      await page.getByRole('button',{name:'Edit recipe'}).click();
      assert.equal(await page.getByLabel('Kid version (optional)').inputValue(),kidNote);
      await page.getByRole('button',{name:'Cancel edit'}).click();
      page.once('dialog',d=>d.accept());
      await page.getByRole('button',{name:'Delete recipe'}).click();
      assert.equal(await page.getByRole('checkbox',{name:'Browser test soup'}).count(),0);
      await page.locator('#ai-shortcut').click();
      const imported={title:'Family oats',servings:4,ingredients:['1 cup rolled oats'],directions:'Cook oats.',kidDirections:kidNote};
      await page.locator('#ai-recipe').fill(JSON.stringify(imported));
      await page.locator('#import-recipe').click();
      assert.equal(await page.getByLabel('Kid version (optional)').inputValue(),kidNote);
      await page.goto(new URL('?show=new#recipes',url).href);
      assert.equal(await filter.inputValue(),'New recipes');
      assert.match(await page.locator('#results-count').innerText(),/12 of 100/);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
  console.log('Meal Planner: desktop and phone library browsing, serving totals, checkmarks, and custom recipe saves/deletion verified.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
