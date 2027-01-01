import assert from 'node:assert/strict';
import {aggregate, parseLine, readState, starter} from '../games/vegan-meal-planner/planner.mjs';
import {NEW_RECIPES} from '../games/vegan-meal-planner/recipe-library.mjs';
const storage={getItem:()=>null};
const names = starter.map(x=>x.id);
assert.equal(starter.length,133);
assert.equal(NEW_RECIPES.length,100);
assert.deepEqual(starter.slice(33).map(r=>r.id),NEW_RECIPES.map(([id])=>id));
for(const field of ['title','kidTitle','directions']){
  assert.equal(new Set(starter.map(r=>r[field])).size,starter.length,field);
}
assert.equal(new Set(names).size,names.length);
assert.deepEqual(names.slice(0,4),['lemon-chickpea','bean-tacos','red-lentil','citrus-tofu']);
for(const [category,count] of Object.entries({Breakfast:25,Lunch:25,Dinner:30,'Sides & Snacks':20})){
  assert.equal(NEW_RECIPES.filter(row=>row[1]===category).length,count,category);
}
for(const r of starter){
  assert.match(r.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(Number.isInteger(r.serves)&&r.serves>=1&&r.serves<=60,r.id);
  assert.ok(r.directions.length>150,r.id);
  assert.ok(r.kidTitle?.trim() && r.kidTitle!==r.title,r.id);
  assert.ok(r.kidDirections?.length>100 && r.kidDirections!==r.directions,r.id);
  assert.ok(r.ingredients.length>=5,r.id);
  for(const i of r.ingredients)assert.ok(i.amount>0,r.id+': '+i.name);
}
assert.equal(new Set(starter.map(r=>r.kidDirections)).size,starter.length,'each kid version has its own instructions');
assert.deepEqual(readState(storage).custom,[]);
assert.deepEqual(Object.keys(readState(storage).picks),[],'library entries should not auto-select');
const oldCustom={id:'local-dal',title:'Family dal',serves:2,ingredients:[parseLine('1 cup dry red lentils')],source:'1 cup dry red lentils',directions:'Simmer.'};
const oldSelection={'red-lentil':4,'local-dal':4,'removed-recipe':2};
const legacyList = aggregate([...starter,oldCustom],oldSelection);
const lentil=legacyList.find(i=>i.label==='3 cups dry red lentils');
assert.ok(lentil);
const saved={custom:[oldCustom],picks:oldSelection,checked:{[lentil.id]:lentil.signature}};
const upgraded=readState({getItem:k=>{assert.equal(k,'mcrae-vegan-planner-v1');return JSON.stringify(saved);}});
assert.deepEqual(upgraded.custom,[oldCustom]);
assert.deepEqual({...upgraded.picks},{'red-lentil':4,'local-dal':4});
assert.equal(upgraded.checked[lentil.id],lentil.signature);
const active=aggregate(starter,{'lemon-chickpea':4,'chickpea-coconut-curry':8,'potato-chickpea-sheet-pan':2});
const chickpeas=active.find(x=>x.label==='7 cups cooked chickpeas');
assert.equal(chickpeas?.recipes.length,3);
const breakfasts=aggregate(starter,{'apple-pie-overnight-oats':8,'peanut-butter-breakfast':2});
assert.ok(breakfasts.some(x=>x.label==='5 1/2 cups unsweetened oat milk'));
const curry=aggregate(starter,{'chickpea-coconut-curry':4,'bean-spinach-skillet':4});
assert.ok(curry.some(x=>x.label==='2.16667 cups canned coconut milk'));
const mixed=aggregate(starter,{'citrus-tofu':4,'beet-orange-quinoa':4,'green-bean-crumbs':2,'green-curry-noodles':4});
assert.ok(mixed.some(x=>x.label==='3 oranges'&&x.section==='Produce'));
assert.ok(mixed.some(x=>x.label==='1/2 lb green beans'&&x.section==='Produce'));
assert.ok(mixed.some(x=>x.label==='2 cups green beans'&&x.section==='Produce'));
const everything=aggregate(starter,Object.fromEntries(starter.map(r=>[r.id,r.serves])));
assert.equal(new Set(everything.flatMap(item=>item.recipes)).size,starter.length);
console.log('Vegan library: 133 unique measured recipes, four categories, legacy saves and serving aggregation verified.');
