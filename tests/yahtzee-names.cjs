const assert=require('node:assert/strict');
const browserTest=require('./yahtzee-browser.cjs');

browserTest('Profile names, New game confirmation, player edits, Bonus Yahtzee and fullscreen controls',async ({page,visit,seed,saved})=>{
  const names=page.locator('#names input');
  const save=()=>page.locator('#players button[type=submit]').click();
  const turn=async name=>{
    await page.locator('#game').waitFor();
    assert.equal(await page.locator('#turn').textContent(),name+"'s turn");
    assert.ok((await page.locator('#score-player').textContent()).startsWith(name+' · '));
  };

  // A game from before profiles has a banked score and one held die.
  const legacy={v:1,players:[{name:'Guest',scores:{chance:17},extras:0}],active:0,
    dice:[1,2,3,4,6],held:[false,false,false,false,true],rolls:1,turns:1,handoff:false};
  await seed(legacy);
  await visit('cory');
  await page.locator('#edit').waitFor();
  const newGame=page.getByRole('button',{name:'New game',exact:true});
  assert.equal(await newGame.isVisible(),false);
  assert.match(await page.locator('#edit').innerText(),/Cory/);
  await page.locator('#count input[value="2"]').check();
  await page.locator('#edit').click();
  assert.equal(await names.first().inputValue(),'Cory');
  await names.nth(1).fill('Sam');
  await save();
  await page.locator('.enter').click();
  await turn('Cory');
  await page.locator('#edit-turn').click();
  await names.first().fill('Alex');
  await save();
  await turn('Alex');

  await visit('jeannie');
  await page.locator('#edit').waitFor();
  assert.match(await page.locator('#edit').innerText(),/Jeannie/);
  await page.locator('.enter').click();
  await turn('Jeannie');
  await visit('cory');
  await turn('Alex');
  await page.locator('#edit-turn').click();
  assert.equal(await names.nth(1).inputValue(),'Sam');
  await names.first().fill('Discard me');
  await page.keyboard.press('Escape');
  await turn('Alex');

  await visit('all');
  await turn('Guest');
  await page.locator('#settings-open').click();
  await page.locator('#edit-settings').click();
  assert.equal(await names.first().inputValue(),'Guest');
  await names.first().fill('Morgan');
  await save();
  await turn('Morgan');
  await page.reload();
  await turn('Morgan');
  assert.equal(await page.locator('#live-total').textContent(),'17');
  assert.equal(await page.locator('#dice button').last().getAttribute('aria-pressed'),'true');

  // A second Yahtzee earns 100 now and still requires scoring the matching Sixes.
  await seed({...legacy,players:[{name:'Morgan',scores:{yahtzee:50},extras:0}],
    dice:[6,6,6,6,6],held:Array(5).fill(false)});
  await page.reload();
  await turn('Morgan');
  const bonus=page.locator('#bonus-score');
  await page.locator('#score-open').click();
  assert.equal(await bonus.locator('#bonus-value').textContent(),'+100');
  await bonus.click();
  assert.equal(await page.locator('#live-total').textContent(),'150');
  await page.reload();
  await turn('Morgan');
  assert.equal(await page.locator('#live-total').textContent(),'150');
  assert.ok(await page.locator('#roll').isDisabled());
  await page.locator('#score-open').click();
  assert.ok(await bonus.isDisabled());
  assert.equal(await page.locator('#bonus-value').textContent(),'100');
  const legal=page.locator('#score-dialog .slot:enabled');
  assert.equal(await legal.count(),1);
  assert.equal(await legal.getAttribute('aria-label'),'Sixes, score 30');
  await legal.click();
  assert.equal(await page.locator('#live-total').textContent(),'180');
  const completed=await saved();
  assert.deepEqual(completed.players[0],{name:'Morgan',scores:{yahtzee:50,u6:30},extras:100});

  // A tap from the phone header must not discard a game without confirmation.
  assert.ok(await newGame.isVisible());
  page.once('dialog',dialog=>dialog.dismiss());
  await newGame.click();
  assert.deepEqual(await saved(),completed);
  assert.equal(await page.locator('#live-total').textContent(),'180');

  await page.setViewportSize({width:1280,height:800});
  if(await page.evaluate(()=>document.fullscreenEnabled)){
    for(const active of [true,false]){
      await page.locator('.mast #fullscreen').click();
      await page.waitForFunction(on=>Boolean(document.fullscreenElement)===on,active);
      assert.deepEqual(await saved(),completed);
      assert.equal(await page.locator('#live-total').textContent(),'180');
    }
  }
  page.once('dialog',dialog=>dialog.accept());
  await newGame.click();
  await page.locator('#lobby').waitFor();
  assert.equal(await saved(),null);
  assert.equal(await newGame.isVisible(),false);
  await visit('cory');
  await turn('Alex');
});
