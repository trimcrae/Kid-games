import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseLine,aggregate} from '../games/vegan-meal-planner/planner.mjs';

const recipe=(id,serves,...lines)=>({id,title:id,serves,ingredients:lines.map(parseLine)});
const a=(...lines)=>aggregate([recipe('a',4,...lines)],{a:4}).map(x=>x.label);
test('merges quantities by compatible unit, fractional amount and ingredient name',()=>{
  assert.deepEqual(a('1 cup rice','16 tbsp rice'),['2 cups rice']);
  assert.deepEqual(a('1 tbsp olive oil','1½ tsp olive oil'),['1 1/2 tbsp olive oil']);
  assert.deepEqual(a('1 lemon','2 lemons'),['3 lemons']);
  assert.deepEqual(a('2 cups chickpeas','1 cup garbanzo beans'),['3 cups chickpeas']);
});
test('keeps incompatible units, package sizes, and unmeasured or ambiguous entries',()=>{
  assert.equal(a('2 cups flour','100 g flour').length,2);
  assert.equal(a('1 can tomatoes (14 oz)','1 can tomatoes (28 oz)').length,2);
  assert.deepEqual(a('1–2 cloves garlic'),['1–2 cloves garlic']);
  assert.equal(a('1 tsp salt','salt').length,2);
});
test('scales selected recipes and validates the structured import format',()=>{
  const r=[recipe('a',4,'2 | tbsp | olive oil'),recipe('b',2,'1 | tbsp | olive oil'),recipe('c',4,'1 lemon')];
  assert.deepEqual(aggregate(r,{a:8,b:2}).map(x=>x.label),['5 tbsp olive oil']);
  assert.throws(()=>parseLine('1/0 | cups | water'));
  assert.throws(()=>parseLine('1 | cups'));
});
