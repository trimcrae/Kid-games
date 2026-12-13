import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ROOM_OPTIONS,skinForRoom} from '../games/yahtzee/themes.mjs';

const pairs={walnut:'amber',pokemon:'pikachu',minecraft:'diamond',cyberpunk:'plum',
  tron:'obsidian',christmas:'holly',hogwarts:'spellbound'};
assert.deepEqual(ROOM_OPTIONS.map(({id})=>id).sort(),Object.keys(pairs).sort());
assert.equal(skinForRoom('unknown').id,'amber');
for(const [room,skin] of Object.entries(pairs)){
  assert.equal(skinForRoom(room).id,skin);
  const scene=await readFile(new URL('../games/yahtzee/art/scenes/'+room+'.webp',import.meta.url));
  assert.equal(scene.subarray(0,4).toString(),'RIFF');
  assert.equal(scene.subarray(8,12).toString(),'WEBP');
}
console.log('Seven automatic room/dice pairs have seven valid room scenes.');
