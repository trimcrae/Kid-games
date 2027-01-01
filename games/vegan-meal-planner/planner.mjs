import {CATEGORIES, LIBRARY, NEW_RECIPES} from './recipe-library.mjs?v=family100';

const UNITS = [
  ['cup', 'volume', 48, 'cups', 'c', 'cup', 'cups'], ['tbsp', 'volume', 3, 'tbsp', 'tbsp', 'tbs', 'tablespoon','tablespoons'],
  ['tsp','volume',1,'tsp','tsp','teaspoon','teaspoons'], ['fl oz','volume',6,'fl oz','fl oz','fluid ounce','fluid ounces'],
  ['l','metric volume',1000,'L','l','liter','liters','litre','litres'], ['ml','metric volume',1,'mL','ml','milliliter','milliliters'],
  ['kg','metric weight',1000,'kg','kg','kilogram','kilograms'], ['g','metric weight',1,'g','g','gram','grams'],
  ['lb','us weight',16,'lb','lb','lbs','pound','pounds'], ['oz','us weight',1,'oz','oz','ounce','ounces'],
  ['can','can',1,'cans','can','cans'], ['clove','clove',1,'cloves','clove','cloves'], ['bunch','bunch',1,'bunches','bunch','bunches'],
  ['pinch','pinch',1,'pinches','pinch','pinches'], ['package','package',1,'packages','package','packages','pkg'],
  ['block','block',1,'blocks','block','blocks'], ['slice','slice',1,'slices','slice','slices'], ['','count',1,'']
];
const units = new Map(), families = new Map();
for (const [label,family,factor,plural,...aliases] of UNITS) {
  const u = {label,family,factor,plural}; units.set(label,u);
  for (const alias of aliases) units.set(alias,u);
  if (!families.has(family)) families.set(family,[]);
  families.get(family).push(u);
}
const glyphs = {'½':'1/2','⅓':'1/3','⅔':'2/3','¼':'1/4','¾':'3/4','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8','⅕':'1/5','⅖':'2/5','⅗':'3/5','⅘':'4/5','⅙':'1/6','⅚':'5/6'};
const quantityPattern = /^(?:(?:\d+\s+)?\d+\/\d+|\d+(?:\.\d+)?|\.\d+)(?=\s|$)/;
function clean(s) { return s.trim().replace(/\s+/g,' '); }
function simplify(s) { return clean(s).toLowerCase().normalize('NFKC').replace(/\.$/,''); }
function qty(s) {
  if (!quantityPattern.test(s) || s.match(quantityPattern)[0] !== s) return null;
  let n = s.split(/\s+/).reduce((v,t)=>{ const [a,b]=t.split('/').map(Number); return v+(b===undefined?a:a/b); },0);
  return Number.isFinite(n) && n>0 && n<=10000000 ? n : null;
}
function fractionText(s){return s.replace(/[½⅓⅔¼¾⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]/g,(x,i)=> (i && /\d/.test(s[i-1])?' ':'')+glyphs[x]);}
function unitFor(s) {
  const key = simplify(s === '-' ? '' : s);
  return units.get(key) ?? {label:key,family:'extra:'+key,factor:1,plural:key};
}
const plurals = new Map(Object.entries({'chickpea':'chickpeas','lemon':'lemons','lime':'limes','carrot':'carrots','onion':'onions','red onion':'red onions','yellow onion':'yellow onions','cucumber':'cucumbers','bell pepper':'bell peppers','tomato':'tomatoes','potato':'potatoes','sweet potato':'sweet potatoes','avocado':'avocados','tortilla':'tortillas','scallion':'scallions','zucchini':'zucchini','apple':'apples','banana':'bananas',
  'eggplant':'eggplants','orange':'oranges','pear':'pears','mango':'mangoes','peach':'peaches','plum':'plums','radish':'radishes',
  'corn tortilla':'corn tortillas','vegan english muffin':'vegan English muffins',
  'vegan baguette roll':'vegan baguette rolls','vegan dumpling wrapper':'vegan dumpling wrappers',
  'sheet nori':'sheets nori','romaine leaf':'romaine leaves','rice paper wrapper':'rice paper wrappers',
  'fully cooked vegan sausage':'fully cooked vegan sausages','vegan puff pastry sheet':'vegan puff pastry sheets'}));
const singulars = new Map([...plurals].map(([one,many])=>[simplify(many),one]));
function canonical(name) {
  const s = simplify(name);
  // Unambiguous aliases only. Fresh/dried, different varieties and package sizes stay distinct.
  return singulars.get(s) ?? ({'garbanzo beans':'chickpea','garbanzo bean':'chickpea'}[s] ?? s);
}
function ingredient(name, amount=null, unit='', original='') {
  const trimmed = clean(name);
  if (!trimmed) throw new Error('An ingredient name is missing.');
  return {name:trimmed, amount, unit, original};
}
export function parseLine(value) {
  const raw=clean(value.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''));
  let s=fractionText(raw);
  if (!s.includes('|')) {
    // Insert one separator for compact, unambiguous kitchen units only.
    s=s.replace(/^((?:\d+\s+)?\d+\/\d+|\d+(?:\.\d+)?|\.\d+)(?=(?:kg|g|ml|l|oz|lb|tsp|tbsp)\.?\s)/i,'$1 ');
    // Preserve package size in the shopping name, while scaling the can count.
    const pack=s.match(/^(\d+)\s*\((\d+(?:\.\d+)?)[ -]*((?:fl\s+)?oz|g|ml)\)\s*cans?\s+(.+)$/i);
    if (pack) {
      const count=qty(pack[1]);
      if (count!==null) return ingredient(pack[4]+' ('+pack[2]+' '+simplify(pack[3])+')',count,'can');
    }
  }
  if (s.includes('|')) {
    const fields=s.split('|').map(clean);
    if (fields.length !== 3 || !fields[2]) throw new Error('Use amount | unit | ingredient on each line with a “|”.');
    const [a,u,name]=fields;
    if (!a || a==='-' || /^(to taste|as needed)$/i.test(a)) return ingredient(name,null,'',a && a!=='-'?name+' ('+a+')':'');
    const n=qty(a);
    if (n===null) throw new Error('Use a number or fraction for “'+raw+'”.');
    return ingredient(name,n,u==='-'?'':u);
  }
  const match=s.match(quantityPattern);
  if (!match) return ingredient(raw);
  const rest=s.slice(match[0].length).trim();
  const n=qty(match[0]);
  if (!rest || n===null || /^(?:to |or |–|—|-|x\s|\(|\d)/i.test(rest)) return ingredient(raw);
  // Match longest known unit. Keep sizes and preparations in the name if ambiguous.
  let tag='';
  for (const key of units.keys()) {
    if (key && key.length>tag.length && (rest.toLowerCase().startsWith(key+' ') || rest.toLowerCase().startsWith(key+'. '))) tag=key;
  }
  let name=tag ? rest.slice(tag.length).replace(/^\.\s*|^\s+/, '').replace(/^of\s+/i,'') : rest;
  if (/^[-(]/.test(name) && tag) return ingredient(raw);
  return ingredient(name,n,tag);
}
function amountText(n){
  let w=Math.floor(n+1e-9), frac=n-w;
  if (Math.abs(frac)<1e-8) return String(w);
  for(const d of [2,3,4,8,16]) {const a=Math.round(frac*d); if(a>0 && a<d && Math.abs(a/d-frac)<1e-8) return (w?w+' ':'')+a+'/'+d;}
  return Number(n.toPrecision(6)).toString();
}
function amountLabel(a,u,name,key) {
  if (a===null) return name;
  const countName=u.family==='count'&&plurals.has(key)?(Math.abs(a-1)<1e-8?key:plurals.get(key)):name;
  const label = Math.abs(a-1)<1e-8 ? u.label : u.plural;
  return [amountText(a),label,countName].filter(Boolean).join(' ');
}
function aisle(name) {
  if (/^frozen\b/i.test(name)) return 'Fridge & freezer';
  if (/^(?:vegan (?:butter|puff pastry sheets?|pizza dough|dumpling wrappers?)|shredded vegan mozzarella|fully cooked vegan sausages?|cooked seitan|white miso|orange juice)$/i.test(name)) return 'Fridge & freezer';
  if (/^(?:fresh (?:mint|dill|chives)|green beans|snow peas|(?:red|green) cabbage|baby bok choy|kale|romaine (?:leaf|leaves)|arugula|Brussels sprouts|cooked beets|eggplants?|parsnips?|radish(?:es)?|strawberries|raspberries|pears?|peach(?:es)?|mango(?:es)?|plums?)$/i.test(name)) return 'Produce';
  if (/vinegar|applesauce|pineapple chunks in juice|chickpea|lentil|beans?|(?:dry |brown |white )?rice|quinoa|pasta|oats|couscous|bread|tortilla|crushed tomato|diced tomatoes \(|tomato paste|tomato sauce|coconut milk|orzo|spaghetti|pitas|burger buns/i.test(name)) return 'Pantry';
  if (/onion|celery|mushroom|cauliflower|squash|scallion|fresh basil|lemon|lime|carrot|pepper(?! flakes)|cucumber|apple|banana|cilantro|parsley|avocado|broccoli|zucchini|spinach|tomat|potato|orange|ginger|garlic/i.test(name) && !/powder|ground|canned|jar|dried|oil|flake|black pepper|frozen/i.test(name)) return 'Produce';
  if (/tofu|tempeh|milk|yogurt|frozen|hummus/i.test(name)) return 'Fridge & freezer';
  return 'Pantry';
}
export function aggregate(recipes, selected) {
  const map=new Map();
  for(const r of recipes){
    const n=selected[r.id]; if(!n)continue;
    for(const i of r.ingredients) {
      const key=canonical(i.name), u=unitFor(i.unit), measured=i.amount!==null;
      const id=JSON.stringify([key,measured?u.family:'unmeasured',i.original||'']);
      if(!map.has(id))map.set(id,{id,key,name:i.name,u,a:measured?0:null,original:i.original||'',seen:new Set(),largest:0,review:false});
      const g=map.get(id);g.seen.add(r.title);
      if(!measured && n!==r.serves && /^[\d.½⅓⅔¼¾⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]/.test(i.original||i.name))g.review=true;
      if(measured){g.a+=i.amount*u.factor*n/r.serves; if(u.factor>=g.largest){g.u=u;g.largest=u.factor;}}
    }
  }
  return [...map.values()].map(g=>{
    const a=g.a===null?null:g.a/g.u.factor;
    const label=(g.original || amountLabel(a,g.u,g.name,g.key))+(g.review?' (check quantity: not scaled)':'');
    return {id:g.id,label,signature:label,section:aisle(g.name),recipes:[...g.seen]};
  }).sort((a,b)=>a.section.localeCompare(b.section)||a.label.replace(/^[0-9. /]+\s+/,'').localeCompare(b.label.replace(/^[0-9. /]+\s+/,'')));
}
export const starter = LIBRARY.map(([id,category,title,serves,lines,directions,kidTitle,kidDirections])=>({
  id,category,title,serves,ingredients:lines.split(';').map(parseLine),directions,kidTitle,kidDirections
}));
const KEY='mcrae-vegan-planner-v1';
const $=id=>document.getElementById(id);
const has=(o,k)=>Object.hasOwn(o,k);
export function readState(storage){
  try{
    const s=JSON.parse((storage??globalThis.localStorage)?.getItem(KEY));
    if(!s || !Array.isArray(s.custom))throw Error();
    const custom=s.custom.filter(r=>r && /^local-/.test(r.id) && typeof r.title==='string' && Number.isInteger(r.serves) && r.serves>0 && r.serves<=60 && Array.isArray(r.ingredients) && r.ingredients.every(i=>i&&typeof i.name==='string' && typeof i.unit==='string' && (i.amount===null || Number.isFinite(i.amount))));
    // Read legacy recipe text with the current parser without deleting or replacing user input.
    for(const r of custom) if(typeof r.source==='string') {
      try {const lines=r.source.split('\n').map(s=>s.trim()).filter(Boolean);if(lines.length)r.ingredients=lines.map(parseLine);}catch{/* keep the saved ingredients */}
    }
    const picks=Object.create(null), checked=Object.create(null);
    for (const r of [...starter,...custom]) {const n=s.picks?.[r.id]; if(Number.isInteger(n)&&n>=1&&n<=60)picks[r.id]=n;}
    if (s.checked && typeof s.checked==='object') for (const k of Object.keys(s.checked)) if(typeof s.checked[k]==='string')checked[k]=s.checked[k];
    return {custom,picks,checked};
  }catch{return {custom:[],picks:Object.create(null),checked:Object.create(null)};}
}
function element(tag,text,cls) {
  const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;
}
if (typeof document!=='undefined') {
const state=readState(); let editing=null, timer;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{say('Browser storage is unavailable. Changes won’t survive a reload.');}}
function say(message){$('toast').textContent=message; clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',5200);}
const all=()=>[...starter,...state.custom];
const filter=$('recipe-filter'), search=$('recipe-search');
const newRecipeIds=new Set(NEW_RECIPES.map(([id])=>id));
const displayCategories=['All recipes','New recipes',...CATEGORIES,'My recipes','Selected'];
for(const c of displayCategories)filter.append(element('option',c));
if(new URLSearchParams(location.search).get('show')==='new')filter.value='New recipes';
let limit=12;
function resetBrowse(){limit=12;renderCards();}
filter.addEventListener('change',resetBrowse);
search.addEventListener('input',resetBrowse);
$('more-recipes').addEventListener('click',()=>{
  const firstNew=limit;limit+=12;renderCards(firstNew);
  $('cards').children[firstNew]?.querySelector('input')?.focus({preventScroll:true});
});
function visibleRecipes(){
  const active=filter.value;
  const terms=simplify(search.value).split(/\s+/).filter(Boolean);
  return all().filter(r=>{
    if(active==='New recipes'&&!newRecipeIds.has(r.id))return false;
    if(active==='Selected'&&!has(state.picks,r.id))return false;
    if(active==='My recipes'&&!r.id.startsWith('local-'))return false;
    if(CATEGORIES.includes(active)&&r.category!==active)return false;
    const hay=simplify([r.title,r.kidTitle||'',r.category||'my recipes',...r.ingredients.map(i=>i.name)].join(' '));
    return terms.every(t=>hay.includes(t));
  });
}
function resetForm(){editing=null;$('recipe-form').reset();$('cancel-edit').hidden=true;}
function renderCards(startAt=0){
  const out=$('cards');if(!startAt)out.replaceChildren();
  const shown=visibleRecipes();
  $('results-count').textContent=shown.length ? 'Showing '+Math.min(shown.length,limit)+' of '+shown.length+' recipes' : 'No recipes match this view';
  $('more-recipes').hidden=shown.length<=limit;
  for(const r of shown.slice(startAt,limit)){
    const active=has(state.picks,r.id);
    const card=element('article',undefined,'recipe'+(active?' selected':''));
    const head=element('div',undefined,'recipe-head'), label=element('label',undefined,'recipe-choice');
    const selected=element('input'); selected.type='checkbox';selected.checked=active;
    const labelText=element('span',undefined,'recipe-title');
    labelText.append(element('small',r.category||'My recipe'),element('strong',r.title));
    label.append(selected,labelText);
    const servings=element('label','Servings: ','serving'), size=element('input');
    size.type='number';size.min=1;size.max=60;size.step=1;size.value=active?state.picks[r.id]:r.serves;
    size.setAttribute('aria-label','Servings for '+r.title);selected.setAttribute('aria-label',r.title);
    servings.append(size);head.append(label,servings);card.append(head);
    function change(){const n=Number(size.value); if(!Number.isInteger(n)||n<1||n>60){size.value=state.picks[r.id]??r.serves;say('Choose between 1 and 60 servings.');}if(selected.checked)state.picks[r.id]=Number(size.value);else delete state.picks[r.id];card.classList.toggle('selected',selected.checked);save();renderList();}
    selected.addEventListener('change',()=>{change();if(filter.value==='Selected'&&!selected.checked){renderCards();filter.focus();}});
    size.addEventListener('change',()=>{if(size.validity.valid && size.value)selected.checked=true;change();});
    const info=element('details'), summary=element('summary','Ingredients & directions · serves '+r.serves);
    info.append(summary);
    if(r.kidDirections){
      summary.append(element('span',r.kidTitle?'For kids · '+r.kidTitle:'Kid version','kid-title'));
      info.append(element('p',r.kidDirections,'directions kid-directions'));
    }
    const items=element('ul',undefined,'ingredients');
    for(const i of r.ingredients)items.append(element('li',i.original||amountLabel(i.amount,unitFor(i.unit),i.name,canonical(i.name))));
    info.append(items);if(r.directions)info.append(element('p',r.directions,'directions'));card.append(info);
    if(r.id.startsWith('local-')){
      const actions=element('div',undefined,'actions'), edit=element('button','Edit recipe'), del=element('button','Delete recipe');
      edit.type=del.type='button';
      edit.addEventListener('click',()=>{editing=r.id;const f=$('recipe-form').elements;f.title.value=r.title;f.serves.value=r.serves;f.ingredients.value=r.source;f.directions.value=r.directions||'';f.kidDirections.value=r.kidDirections||'';$('cancel-edit').hidden=false;$('add').open=true;f.title.focus();});
      del.addEventListener('click',()=>{if(!confirm('Delete “'+r.title+'” from this browser?'))return;state.custom=state.custom.filter(x=>x.id!==r.id);delete state.picks[r.id];if(editing===r.id)resetForm();save();renderCards();renderList();say('Recipe deleted.');});
      actions.append(edit,del);card.append(actions);
    }
    out.append(card);
  }
}
function renderList(){
  const items=aggregate(all(),state.picks);const out=$('grocery-items');out.replaceChildren();
  const n=Object.keys(state.picks).length;
  $('badge').textContent=items.length;$('planned').textContent=n;
  $('list-info').textContent=n? n+' recipe'+(n===1?'':'s')+' selected · '+items.length+' grocery item'+(items.length===1?'':'s'):'Pick a recipe to start your shopping list.';
  const active=Object.create(null); let section='';
  for(const g of items){
    if(g.section!==section){section=g.section;const heading=element('li');heading.append(element('h3',section));out.append(heading);}
    const item=element('li'), label=element('label',undefined,'grocery-choice'), input=element('input');
    input.type='checkbox';input.checked=state.checked[g.id]===g.signature;
    if(input.checked)active[g.id]=g.signature;
    input.addEventListener('change',()=>{if(input.checked)state.checked[g.id]=g.signature;else delete state.checked[g.id];save();});
    label.append(input,element('span',g.label));item.append(label);out.append(item);
  }
  if(Object.keys(state.checked).length!==Object.keys(active).length){state.checked=active;save();}
  $('copy-list').disabled=!items.length;$('clear-checks').disabled=!items.length;
  if(!$('list-label').hidden)$('list-text').value=formatList(items);
}
function formatList(items){let current='';return items.map(x=>{let line=current===x.section?'':(current?'\n':'')+(current=x.section)+'\n';return line+(state.checked[x.id]===x.signature?'✓ ':'• ')+x.label;}).join('\n');}
async function copy(value,area,box,success){
  try{await navigator.clipboard.writeText(value);say(success);}
  catch{box.hidden=false;area.value=value;area.focus();area.select();say('Text selected. Use Copy on your device.');}
}
$('recipe-form').addEventListener('submit',e=>{
  e.preventDefault();const f=e.currentTarget.elements;const title=clean(f.title.value);if(!title){say('Enter a recipe name.');return;}
  const serves=Number(f.serves.value), source=f.ingredients.value.trim();
  let ingredients;
  try{ingredients=source.split('\n').map(s=>s.trim()).filter(Boolean).map(parseLine);}catch(e){say(e.message);return;}
  if(!ingredients.length || !Number.isInteger(serves)||serves<1||serves>60){say('Enter at least one ingredient and 1–60 servings.');return;}
  const id=editing||'local-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  const r={id,title,serves,ingredients,source,directions:f.directions.value.trim(),kidDirections:f.kidDirections.value.trim()};
  if(editing)state.custom=state.custom.map(x=>x.id===id?r:x);else state.custom.push(r);
  state.picks[id]=state.picks[id]||serves;save();resetForm();$('add').open=false;filter.value='My recipes';search.value='';resetBrowse();renderList();say('Recipe saved and added to the grocery list.');
});
$('add-shortcut').addEventListener('click',()=>{$('add').open=true;});
$('ai-shortcut').addEventListener('click',()=>{$('add-ai').open=true;});
$('cancel-edit').addEventListener('click',resetForm);
$('copy-list').addEventListener('click',()=>copy(formatList(aggregate(all(),state.picks)),$('list-text'),$('list-label'),'Grocery list copied.'));
$('clear-checks').addEventListener('click',()=>{state.checked=Object.create(null);save();renderList();say('All grocery items unchecked.');});
$('copy-prompt').addEventListener('click',()=>{
  const request=$('ai-request').value.trim();
  const prompt='Write one practical vegan recipe for 4 servings'+(request?' that fits this request: '+request:'. Prefer a quick family dinner')+'. No animal ingredients, including honey, dairy, eggs, or fish sauce. Return only a JSON object with title (string, max 100 characters), servings (integer), ingredients (array of strings formatted amount | unit | grocery ingredient), directions (one string with short cooking steps), and kidDirections (one string up to 1000 characters). Choose a recipe that also works for picky kids. In kidDirections, say when to set aside their share and how to serve it with the same ingredients and no separate cooking batch. Use decimals or simple fractions; use - when there is no unit or measured amount. Use shopping names and US kitchen units; put preparation notes in the directions. Do not claim the recipe was tested.';
  copy(prompt,$('ai-prompt'),$('ai-label'),'Prompt copied. Paste it into ChatGPT.');
});
$('import-recipe').addEventListener('click',()=>{
  try{
    const raw=$('ai-recipe').value.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i,'$1');
    const r=JSON.parse(raw), ing=r?.ingredients;
    if(typeof r?.title!=='string'||!clean(r.title)||r.title.length>100||!Number.isInteger(r.servings)||r.servings<1||r.servings>60||!Array.isArray(ing)||!ing.length||ing.some(i=>typeof i!=='string'||!i.trim()||/[\r\n]/.test(i))||ing.join('\n').length>7000||typeof r.directions!=='string'||r.directions.length>8000) throw Error();
    if(r.kidDirections!==undefined && (typeof r.kidDirections!=='string'||r.kidDirections.length>1000))throw Error();
    ing.forEach(parseLine);
    const f=$('recipe-form').elements;
    if ((editing || f.title.value.trim() || f.ingredients.value.trim() || f.directions.value.trim() || f.kidDirections.value.trim()) && !confirm('Replace the unsaved recipe in the form?')) return;
    resetForm();f.title.value=r.title;f.serves.value=r.servings;f.ingredients.value=ing.join('\n');f.directions.value=r.directions;f.kidDirections.value=r.kidDirections||'';$('add').open=true;f.title.focus();say('Review the ingredients, then save the recipe.');
  }catch{say('Paste the full JSON recipe from ChatGPT, or add the ingredients manually.');}
});
renderCards();renderList();
}
