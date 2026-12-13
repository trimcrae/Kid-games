const assert=require('node:assert/strict');
const browserTest=require('./yahtzee-browser.cjs');

browserTest('Shared leaderboard, bonus totals and finished games',async ({page,visit,seed})=>{
  // The upper section earns 35 for each player. Sam's extra Yahtzee wins the game.
  const scores={u1:3,u2:6,u3:9,u4:12,u5:15,u6:18,three:21,four:23,house:25,small:30,large:40,yahtzee:50};
  const game={v:1,active:1,turns:25,rolls:1,dice:[1,3,5,5,6],held:Array(5).fill(false),handoff:false,
    players:[
      {name:'Morgan',scores:{...scores,chance:20},extras:0},
      {name:'Sam',scores:{...scores,u6:30,four:0,large:0},extras:100}
    ]};
  const board=page.locator('#leaderboard');
  const checkBoard=async button=>{
    await page.locator(button).click();
    await board.waitFor();
    const rows=await board.locator('#rankings li').allInnerTexts();
    assert.equal(rows.length,2);
    assert.match(rows[0],/Sam/);
    assert.match(rows[0],/\b356\b/);
    assert.match(rows[1],/Morgan/);
    assert.match(rows[1],/\b307\b/);
    await page.locator('#leaders-close').click();
    await board.waitFor({state:'hidden'});
  };

  await seed(game);
  await visit('all');
  await page.locator('#score-open').click();
  await page.getByRole('button',{name:'Chance, score 20',exact:true}).click();
  await checkBoard('#end-leaders');
  await page.reload();
  await checkBoard('#end-leaders');

  await visit('cory');
  await page.locator('.enter').waitFor();
  await checkBoard('#leaders');

  // One player has filled every slot, but the table still has a turn left.
  await seed({...game,players:game.players.map((p,i)=>({...p,name:['Jamie','Alex'][i]}))});
  await visit('all');
  await page.locator('#score-open').waitFor();
  assert.equal(await page.locator('#turn').textContent(),"Alex's turn");
  await visit('jeannie');
  await page.locator('.enter').waitFor();
  await checkBoard('#leaders');
});
