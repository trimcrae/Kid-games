// Blender plan: name, X, plan Y (negative Three Z), floor height, camera yaw,
// and optionally where a jump arrives instead: [X, plan Y, yaw]. The first
// four numbers are also the room's activity station, so they stay put; the
// arrival spot (always within reach of the station) gives the follow camera
// a clear view into the room rather than a doorway or a jamb. Arrival spots
// were chosen with the real camera guard (clear boom, pet unobstructed, the
// view staying inside the room).
import {neighborhoodRooms} from './neighborhood-layout.mjs?v=20261129-grandma-detail';
import {kimRooms} from './master-kim-layout.mjs?v=20261103-studio-life';
import {grandmaRooms} from './grandma-layout.mjs?v=20261129-grandma-detail';
import {grandmaBasementRoom} from './grandma-basement.mjs?v=20261129-grandma-detail';
export const rooms=[
  ['Main floor','Front entry',5.65,.7,0,0,[6.2,1.4,.35]],
  ['Main floor','Living room',5.8,2.0,0,-1.25,[5.8,2.0,.95]],
  ['Main floor','Kitchen',2,6.8,0,1.4],
  ['Main floor','Dining room',5.6,7.5,0,Math.PI,[6.1,7.6,-1.047]],
  ['Main floor','Sunroom',5.0,8.6,-.10,0,[4.85,9.4,-.6]],
  ['Main floor','Garage',-.7,7.5,-.16,1.4,[-1.59,7.65,1.4]],
  ['Upstairs','Upstairs hall',11.5,4.01,1.26,-Math.PI/2],
  ['Upstairs',"Mom & Dad's bedroom",13.45,5.1,1.26,0,[13.4,4.7,-2.88]],
  ['Upstairs',"Mom & Dad's bathroom",11.4,7.85,1.26,Math.PI/2],
  ['Upstairs','Green bathroom',11.1,5.0,1.26,0,[10.75,5.2,2.618]],
  ['Upstairs',"Kieran's bedroom",12.5,3.0,1.26,Math.PI,[12.9,2.4,1.833]],
  ['Upstairs',"Cory's bedroom",15.8,4.1,1.26,-Math.PI/2,[16.8,4.3,-2.618]],
  ['Downstairs','Family room',10.3,2.7,-1.05,-Math.PI/2,[10.6,3.0,-1.3]],
  ['Downstairs','Shared bedroom entry',11.5,5.1,-1.05,0,[11.5,5.8,0]],
  ['Downstairs',"Ellie's bedroom",10.4,6.2,-1.05,Math.PI/2,[10,6.6,1.1]],
  ['Downstairs',"Jeannie's bedroom",12.6,5.75,-1.05,-Math.PI/2,[13.2,6.35,1.047]],
  ['Downstairs','Downstairs bathroom',11.5,7.0,-1.05,0],
  ['Basement','Basement playroom',4.8,3.55,-3.15,Math.PI,[4.8,3.95,2.356]],
  ['Basement',"Mom & Dad's office",4.7,6.0,-3.15,0],
  ['Basement','Laundry',6.3,6.6,-3.15,0,[6.5,6.9,0]],
  ['Outside','Front porch',4.2,-.9,-.06,Math.PI/2,[4.2,-1.1,1.833]],
  ['Outside','Front yard',6.5,-5.9,-.82,Math.PI],
  // Garden & maths stands on the last stepping stone, facing the raised veg bed.
  ['Outside','Back yard',6.15,14.75,-.73,0],
  ...neighborhoodRooms,
  ...kimRooms,
  ...grandmaRooms,
  grandmaBasementRoom,
];
export const familyRooms={cory:"Cory's bedroom",kieran:"Kieran's bedroom",ellie:"Ellie's bedroom",jeannie:"Jeannie's bedroom",shannon:"Mom & Dad's office",tristan:"Mom & Dad's office",guest:'Living room'};
