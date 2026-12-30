/* ===========================================================
   Crossword — kid-friendly themed mini crosswords.
   -----------------------------------------------------------
   Read a clue, then type the answer one letter per box. Tap a
   cell (or tap again to switch Across/Down), or tap a clue to
   jump to it. Full keyboard play too: letters type, arrows move
   (and turn the cursor), Tab hops clue to clue, Enter flips
   Across/Down, Backspace rubs out. Check shows which letters to
   fix (kindly, and the marks fade); Reveal needs two taps.

   Hints TEACH before they help: the first ask explains a spelling
   rule, a fact or what the word means; the second gives the length
   and first letter; only the third hands over a letter. Solving with
   no letter-hints and no Reveal earns a ⭐.

   Progress, per-puzzle best times and a day streak are saved in
   localStorage per puzzle INDEX, so puzzles are only ever appended.

   Teaches: spelling, vocabulary and clue-reading. Themes run from
   easy (colours, farm animals) through medium and tricky up to a
   real grown-up tier, and include safe pop culture (Minecraft,
   Bluey, Frozen, favourite books, taekwondo, animals).

   The grids are built offline by tools/gen-crossword.js, which
   auto-interlocks a theme word list — so adding a NEW theme is
   just adding a {answer, clue} list there and regenerating. The
   PUZZLES data below is that generator output.
   =========================================================== */

(function () {
  "use strict";

  const PUZZLES = [{"name":"Minecraft Mash","emoji":"🟩","blurb":"Blocks, mobs and tools!","level":"medium","rows":9,"cols":10,"cells":[[null,null,null,"S","W","O","R","D",null,null],[null,null,null,null,null,null,null,"I",null,null],[null,null,null,"P","I","C","K","A","X","E"],[null,"T",null,null,null,"R",null,"M",null,"N"],["Z","O","M","B","I","E",null,"O",null,"D"],[null,"R",null,null,null,"E",null,"N",null,"E"],[null,"C",null,null,null,"P",null,"D",null,"R"],[null,"H",null,null,null,"E",null,null,null,null],[null,null,null,null,null,"R",null,null,null,null]],"numbers":{"0,3":1,"0,7":2,"2,3":3,"2,5":4,"2,9":5,"3,1":6,"4,0":7},"entries":[{"num":1,"dir":"across","row":0,"col":3,"answer":"SWORD","clue":"You craft this to fight mobs.","teach":"Five letters, and the W is silent — you say it 'sord'."},{"num":2,"dir":"down","row":0,"col":7,"answer":"DIAMOND","clue":"The shiny blue gem you dig for deep down.","teach":"Real diamonds are the hardest natural thing on Earth — that's why the pickaxe is so good."},{"num":3,"dir":"across","row":2,"col":3,"answer":"PICKAXE","clue":"The tool you mine stone and ore with.","teach":"A compound word: PICK + AXE squashed together into one."},{"num":4,"dir":"down","row":2,"col":5,"answer":"CREEPER","clue":"Green mob that goes SSSS… then BOOM!","teach":"Creep + er. Lots of English words add '-er' to a verb to mean 'the one that does it': a creeper creeps."},{"num":5,"dir":"down","row":2,"col":9,"answer":"ENDER","clue":"An ___man teleports when you look at it.","teach":"'Teleport' means to vanish from one place and appear in another."},{"num":6,"dir":"down","row":3,"col":1,"answer":"TORCH","clue":"Place this to keep the dark (and mobs) away.","teach":"Ends with the CH sound, like 'lunch' and 'match'."},{"num":7,"dir":"across","row":4,"col":0,"answer":"ZOMBIE","clue":"Green undead mob that moans at night.","teach":"One of the few English words that starts with Z. It ends in -IE, like 'cookie'."}]},{"name":"Bluey Time","emoji":"🐶","blurb":"Play games with the Heeler family!","level":"easy","rows":11,"cols":7,"cells":[[null,"B",null,null,null,null,null],["D","A","N","C","E",null,null],[null,"N",null,"H",null,null,null],[null,"D",null,"I",null,null,null],[null,"I",null,"L",null,null,null],[null,"T",null,"L",null,null,null],[null,null,"B","I","N","G","O"],[null,null,"L",null,null,null,null],[null,"M","U","F","F","I","N"],[null,null,"E",null,null,null,null],[null,null,"Y",null,null,null,null]],"numbers":{"0,1":1,"1,0":2,"1,3":3,"6,2":4,"8,1":5},"entries":[{"num":1,"dir":"down","row":0,"col":1,"answer":"BANDIT","clue":"Bluey's dad who loves to play.","teach":"The Heelers are blue heeler dogs, a cattle dog from Australia."},{"num":2,"dir":"across","row":1,"col":0,"answer":"DANCE","clue":"Move to music — there's a Bluey ___ mode!","teach":"The C sounds like an S here, because a C before E, I or Y goes soft."},{"num":3,"dir":"down","row":1,"col":3,"answer":"CHILLI","clue":"Bluey's mum.","teach":"Spelled with double L and an I at the end — same as the spicy red pepper."},{"num":4,"dir":"across","row":6,"col":2,"answer":"BINGO","clue":"Bluey's little orange sister.","teach":"Five letters, two of them O and I — and it's also the name of a number game."},{"num":4,"dir":"down","row":6,"col":2,"answer":"BLUEY","clue":"The big blue puppy this show is named after.","teach":"Blue + Y. Adding Y to a colour makes a name, like 'Bluey' and 'Ginger'."},{"num":5,"dir":"across","row":8,"col":1,"answer":"MUFFIN","clue":"Bluey's silly little cousin.","teach":"Double F in the middle, like 'puffin' and 'toffee'."}]},{"name":"Animal Friends","emoji":"🦁","blurb":"Creatures big and small.","level":"easy","rows":10,"cols":7,"cells":[[null,"O","T","T","E","R",null],[null,null,"I",null,null,null,null],[null,null,"G",null,null,null,"Z"],[null,null,"E","A","G","L","E"],[null,null,"R",null,null,null,"B"],[null,null,null,null,"S",null,"R"],[null,null,"P","A","N","D","A"],[null,null,null,null,"A",null,null],[null,null,null,null,"K",null,null],["H","O","R","S","E",null,null]],"numbers":{"0,1":1,"0,2":2,"2,6":3,"3,2":4,"5,4":5,"6,2":6,"9,0":7},"entries":[{"num":1,"dir":"across","row":0,"col":1,"answer":"OTTER","clue":"A playful river animal that floats on its back.","teach":"Sea otters hold hands while they sleep so they don't drift apart."},{"num":2,"dir":"down","row":0,"col":2,"answer":"TIGER","clue":"A big orange cat with black stripes.","teach":"Every tiger's stripe pattern is different, like a fingerprint."},{"num":3,"dir":"down","row":2,"col":6,"answer":"ZEBRA","clue":"A horse-like animal in black and white.","teach":"Starts with Z — the very last letter of the alphabet."},{"num":4,"dir":"across","row":3,"col":2,"answer":"EAGLE","clue":"A huge bird with sharp eyes.","teach":"An eagle can spot a rabbit from over a mile away."},{"num":5,"dir":"down","row":5,"col":4,"answer":"SNAKE","clue":"A long animal with no legs.","teach":"The 'magic E' on the end makes the A say its own name: snayk."},{"num":6,"dir":"across","row":6,"col":2,"answer":"PANDA","clue":"A bear that munches bamboo.","teach":"A giant panda eats bamboo for about 12 hours a day."},{"num":7,"dir":"across","row":9,"col":0,"answer":"HORSE","clue":"An animal you can ride that says 'neigh'.","teach":"Horses can sleep standing up."}]},{"name":"Frozen Magic","emoji":"❄️","blurb":"Adventures in Arendelle.","level":"easy","rows":9,"cols":7,"cells":[[null,null,null,"S","N","O","W"],[null,null,null,"V",null,null,null],[null,"M",null,"E",null,null,null],[null,"A","N","N","A",null,null],[null,"G",null,null,null,null,null],["W","I","N","T","E","R",null],[null,"C",null,null,"L",null,null],[null,null,null,null,"S",null,null],[null,null,"O","L","A","F",null]],"numbers":{"0,3":1,"2,1":2,"3,1":3,"5,0":4,"5,4":5,"8,2":6},"entries":[{"num":1,"dir":"across","row":0,"col":3,"answer":"SNOW","clue":"White fluffy stuff Elsa can make.","teach":"Every snowflake has six sides."},{"num":1,"dir":"down","row":0,"col":3,"answer":"SVEN","clue":"Kristoff's reindeer buddy.","teach":"Reindeer are real, and they live in the freezing lands near the North Pole."},{"num":2,"dir":"down","row":2,"col":1,"answer":"MAGIC","clue":"Elsa's special icy power.","teach":"The G sounds like a J, because a G before E, I or Y usually goes soft."},{"num":3,"dir":"across","row":3,"col":1,"answer":"ANNA","clue":"Elsa's brave younger sister.","teach":"A palindrome — it reads the same forwards and backwards!"},{"num":4,"dir":"across","row":5,"col":0,"answer":"WINTER","clue":"The cold, snowy season.","teach":"The four seasons are spring, summer, autumn (fall) and winter."},{"num":5,"dir":"down","row":5,"col":4,"answer":"ELSA","clue":"The queen with icy magic powers.","teach":"Four letters. It's a short form of the name Elisabeth."},{"num":6,"dir":"across","row":8,"col":2,"answer":"OLAF","clue":"The happy snowman who loves warm hugs.","teach":"An old Norwegian name — Arendelle is based on Norway."}]},{"name":"Book Heroes","emoji":"📚","blurb":"Stars from favourite kids' books.","level":"tricky","rows":8,"cols":9,"cells":[[null,null,null,"C",null,null,null,null,null],[null,"H",null,"A",null,null,null,null,null],["R","O","W","L","E","Y",null,null,null],[null,"B",null,"V",null,null,null,null,null],[null,"B",null,"I",null,"G",null,null,null],[null,"E",null,"N","O","R","Y",null,null],[null,"S",null,null,null,"E",null,null,null],[null,null,null,"D","O","G","M","A","N"]],"numbers":{"0,3":1,"1,1":2,"2,0":3,"4,5":4,"5,3":5,"7,3":6},"entries":[{"num":1,"dir":"down","row":0,"col":3,"answer":"CALVIN","clue":"The boy with a stuffed tiger named Hobbes.","teach":"'Calvin and Hobbes' is a comic strip — a story told in little boxes called panels."},{"num":2,"dir":"down","row":1,"col":1,"answer":"HOBBES","clue":"Calvin's tiger, real to him!","teach":"Double B in the middle. Everyone else sees just a stuffed toy — that's the whole joke."},{"num":3,"dir":"across","row":2,"col":0,"answer":"ROWLEY","clue":"Greg's best friend in the Wimpy Kid books.","teach":"Six letters, ending in -EY, like 'monkey' and 'donkey'."},{"num":4,"dir":"down","row":4,"col":5,"answer":"GREG","clue":"The main kid in 'Diary of a Wimpy Kid'.","teach":"His full name is Greg Heffley, and he tells the story himself — that's a 'first-person' narrator."},{"num":5,"dir":"across","row":5,"col":3,"answer":"NORY","clue":"The wonky-magic hero of 'Upside Down Magic'.","teach":"Nory's magic goes 'wonky' — a word that means crooked or not quite right."},{"num":6,"dir":"across","row":7,"col":3,"answer":"DOGMAN","clue":"Part dog, part cop, all hero! (one word)","teach":"A compound word: DOG + MAN. The books are graphic novels — stories told in pictures."}]},{"name":"Taekwondo Class","emoji":"🥋","blurb":"Kicks, belts and respect!","level":"medium","rows":10,"cols":10,"cells":[["B","O","W",null,null,null,null,null,null,null],[null,null,"H",null,null,null,null,null,null,null],[null,"K","I","C","K",null,null,null,null,null],[null,null,"T",null,null,null,null,null,null,null],[null,"B","E","L","T",null,null,null,null,null],[null,"L",null,null,null,null,null,null,null,null],["F","O","R","M",null,"S",null,null,null,null],[null,"C",null,null,null,"P","U","N","C","H"],[null,"K","O","R","E","A",null,null,null,null],[null,null,null,null,null,"R",null,null,null,null]],"numbers":{"0,0":1,"0,2":2,"2,1":3,"4,1":4,"6,0":5,"6,5":6,"7,5":7,"8,1":8},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"BOW","clue":"You do this to show respect before you spar.","teach":"One word, two sounds: a BOW you make (rhymes with 'cow') and a BOW in your hair (rhymes with 'go')."},{"num":2,"dir":"down","row":0,"col":2,"answer":"WHITE","clue":"The belt colour you start with as a beginner.","teach":"White stands for a fresh start — you haven't learned anything yet, and that's fine."},{"num":3,"dir":"across","row":2,"col":1,"answer":"KICK","clue":"Striking with your foot — taekwondo's specialty!","teach":"'Tae' actually means foot, 'kwon' means fist and 'do' means way."},{"num":4,"dir":"across","row":4,"col":1,"answer":"BELT","clue":"The coloured band tied around your uniform.","teach":"The uniform itself is called a dobok."},{"num":4,"dir":"down","row":4,"col":1,"answer":"BLOCK","clue":"Move your arm to stop an attack.","teach":"BL is a blend — two letters you say quickly together, like in 'blue' and 'black'."},{"num":5,"dir":"across","row":6,"col":0,"answer":"FORM","clue":"A set pattern of moves you practice (a 'poomsae').","teach":"A form is like a dance of blocks and kicks that you memorise in order."},{"num":6,"dir":"down","row":6,"col":5,"answer":"SPAR","clue":"To practice-fight a partner.","teach":"Sparring is gentle and controlled — the point is to practise, not to hurt anyone."},{"num":7,"dir":"across","row":7,"col":5,"answer":"PUNCH","clue":"A straight strike with your fist.","teach":"Ends in -CH, and the N before it is why it sounds like 'punsh'."},{"num":8,"dir":"across","row":8,"col":1,"answer":"KOREA","clue":"The country where taekwondo began.","teach":"Korea is in East Asia. Taekwondo became an Olympic sport in the year 2000."}]},{"name":"Pokémon Party","emoji":"⚡","blurb":"Catch and battle your favourites!","level":"tricky","rows":11,"cols":10,"cells":[[null,"P","I","K","A","C","H","U",null,null],[null,null,null,null,null,"H",null,null,null,"T"],[null,"B","U","L","B","A","S","A","U","R"],[null,null,null,null,null,"R",null,null,null,"A"],[null,"S",null,null,null,"I",null,null,null,"I"],[null,"N",null,"E",null,"Z",null,null,null,"N"],["P","O","K","E","B","A","L","L",null,"E"],[null,"R",null,"V",null,"R",null,null,null,"R"],[null,"L",null,"E",null,"D",null,null,null,null],[null,"A",null,"E",null,null,null,null,null,null],[null,"X",null,null,null,null,null,null,null,null]],"numbers":{"0,1":1,"0,5":2,"1,9":3,"2,1":4,"4,1":5,"5,3":6,"6,0":7},"entries":[{"num":1,"dir":"across","row":0,"col":1,"answer":"PIKACHU","clue":"The yellow electric mouse Pokémon.","teach":"Seven letters. In Japanese, 'pika' is the sound of a sparkle and 'chu' is a mouse squeak."},{"num":2,"dir":"down","row":0,"col":5,"answer":"CHARIZARD","clue":"A big orange fire-and-flying dragon Pokémon.","teach":"A blend of 'char' (to burn) and 'lizard'."},{"num":3,"dir":"down","row":1,"col":9,"answer":"TRAINER","clue":"A person who catches and battles Pokémon.","teach":"Train + er. The '-er' ending means 'the person who does it', like teacher and painter."},{"num":4,"dir":"across","row":2,"col":1,"answer":"BULBASAUR","clue":"A grass Pokémon with a plant bulb on its back.","teach":"'Bulb' is the round root a plant grows from, and '-saur' means lizard."},{"num":5,"dir":"down","row":4,"col":1,"answer":"SNORLAX","clue":"A huge Pokémon that loves to sleep.","teach":"From 'snore' plus 'relax' — the name tells you exactly what it does."},{"num":6,"dir":"down","row":5,"col":3,"answer":"EEVEE","clue":"A fluffy Pokémon that can evolve many ways.","teach":"Two pairs of E's around a single V. To 'evolve' means to change into something new."},{"num":7,"dir":"across","row":6,"col":0,"answer":"POKEBALL","clue":"The red-and-white ball you catch Pokémon in.","teach":"A compound word: POKE + BALL."}]},{"name":"Gabby's Dollhouse","emoji":"🐱","blurb":"Welcome to the kitty house!","level":"easy","rows":7,"cols":8,"cells":[[null,null,"C","A","T","N","I","P"],[null,null,"A",null,null,null,null,"A"],["M","E","R","C","A","T",null,"N"],[null,null,"L",null,null,null,null,"D"],[null,"K","I","T","T","Y",null,"Y"],[null,null,"T",null,null,null,null,null],[null,"G","A","B","B","Y",null,null]],"numbers":{"0,2":1,"0,7":2,"2,0":3,"4,1":4,"6,1":5},"entries":[{"num":1,"dir":"across","row":0,"col":2,"answer":"CATNIP","clue":"DJ ___, the music-loving green cat.","teach":"Catnip is a real herb — its smell makes many cats go bouncy."},{"num":1,"dir":"down","row":0,"col":2,"answer":"CARLITA","clue":"Gabby's toy car that's also a cat!","teach":"CAR + lita. In Spanish, adding '-ita' to a word means 'little'."},{"num":2,"dir":"down","row":0,"col":7,"answer":"PANDY","clue":"___ Paws, the cuddly panda-cat.","teach":"Pandy is a panda AND a cat — a mash-up of two animals."},{"num":3,"dir":"across","row":2,"col":0,"answer":"MERCAT","clue":"The half-mermaid, half-cat of the bathroom.","teach":"MER + CAT. 'Mer' comes from an old word for the sea."},{"num":4,"dir":"across","row":4,"col":1,"answer":"KITTY","clue":"A baby cat.","teach":"Double T then Y. A baby cat is really called a kitten."},{"num":5,"dir":"across","row":6,"col":1,"answer":"GABBY","clue":"The girl who shrinks down to visit the dollhouse.","teach":"Double B, then Y on the end — the Y sounds like a long E."}]},{"name":"Outer Space","emoji":"🚀","blurb":"Blast off to the stars!","level":"medium","rows":11,"cols":10,"cells":[["S",null,null,null,null,null,null,null,null,null],["A",null,null,null,null,null,null,null,null,null],["T",null,null,"P","L","A","N","E","T",null],["U",null,null,null,null,"S",null,null,null,null],["R","O","C","K","E","T",null,null,null,null],["N",null,"O",null,null,"R",null,null,null,null],[null,null,"M",null,null,"O","R","B","I","T"],[null,null,"E",null,null,"N",null,null,null,null],[null,null,"T",null,"G","A","L","A","X","Y"],[null,null,null,null,null,"U",null,null,null,null],[null,null,null,null,null,"T",null,null,null,null]],"numbers":{"0,0":1,"2,3":2,"2,5":3,"4,0":4,"4,2":5,"6,5":6,"8,4":7},"entries":[{"num":1,"dir":"down","row":0,"col":0,"answer":"SATURN","clue":"The planet famous for its rings.","teach":"Saturn's rings are made of billions of chunks of ice and rock."},{"num":2,"dir":"across","row":2,"col":3,"answer":"PLANET","clue":"Earth, Mars and Jupiter are each one.","teach":"There are eight planets going around our Sun."},{"num":3,"dir":"down","row":2,"col":5,"answer":"ASTRONAUT","clue":"A person who travels into space.","teach":"Nine letters! It comes from Greek words meaning 'star sailor'."},{"num":4,"dir":"across","row":4,"col":0,"answer":"ROCKET","clue":"A ship that blasts off into space.","teach":"A rocket pushes flames down so it goes up — every push has an equal push back."},{"num":5,"dir":"down","row":4,"col":2,"answer":"COMET","clue":"An icy space ball with a glowing tail.","teach":"The tail always points away from the Sun, because sunlight blows it back."},{"num":6,"dir":"across","row":6,"col":5,"answer":"ORBIT","clue":"The path a planet or moon travels around.","teach":"Earth takes one year to make one orbit of the Sun."},{"num":7,"dir":"across","row":8,"col":4,"answer":"GALAXY","clue":"A huge swirl of millions of stars.","teach":"Ours is called the Milky Way. The X here sounds like 'ks'."}]},{"name":"Soccer Stars","emoji":"⚽","blurb":"Kick, pass and score!","level":"easy","rows":7,"cols":9,"cells":[[null,null,"P","A","S","S",null,"B",null],[null,null,null,null,null,"T","E","A","M"],["K","I","C","K",null,"R",null,"L",null],[null,null,"O",null,"F","I","E","L","D"],[null,null,"A",null,null,"K",null,null,null],[null,"S","C","O","R","E",null,null,null],[null,null,"H",null,null,"R",null,null,null]],"numbers":{"0,2":1,"0,5":2,"0,7":3,"1,5":4,"2,0":5,"2,2":6,"3,4":7,"5,1":8},"entries":[{"num":1,"dir":"across","row":0,"col":2,"answer":"PASS","clue":"To kick the ball to a teammate.","teach":"Double S at the end, like 'grass' and 'class'."},{"num":2,"dir":"down","row":0,"col":5,"answer":"STRIKER","clue":"The player whose job is to score goals.","teach":"Strike + er. When a word ends in silent E you drop the E before adding -ER."},{"num":3,"dir":"down","row":0,"col":7,"answer":"BALL","clue":"The round thing you kick around the field.","teach":"Double L at the end, like 'tall', 'wall' and 'small'."},{"num":4,"dir":"across","row":1,"col":5,"answer":"TEAM","clue":"The group of players you play with.","teach":"EA together says a long E, like in 'dream' and 'beach'. A soccer team has 11 players."},{"num":5,"dir":"across","row":2,"col":0,"answer":"KICK","clue":"How you move the ball with your foot.","teach":"The CK ending comes after a short vowel, like 'sock', 'duck' and 'back'."},{"num":6,"dir":"down","row":2,"col":2,"answer":"COACH","clue":"The grown-up who teaches the team.","teach":"OA says long O, and CH finishes it — like 'roach' and 'poach'."},{"num":7,"dir":"across","row":3,"col":4,"answer":"FIELD","clue":"The grassy place where you play.","teach":"I before E here — 'field', 'shield' and 'yield' all follow the same pattern."},{"num":8,"dir":"across","row":5,"col":1,"answer":"SCORE","clue":"The number of goals each team has.","teach":"The magic E makes the O say its name."}]},{"name":"Dinosaur Dig","emoji":"🦕","blurb":"Stomp back to the age of dinos!","level":"medium","rows":13,"cols":6,"cells":[["R","E","X",null,null,null],["O",null,null,null,null,null],["A",null,null,"S",null,null],["R","A","P","T","O","R"],[null,null,null,"E",null,null],[null,null,"E","G","G",null],[null,"B",null,"O",null,null],["F","O","S","S","I","L"],[null,"N",null,"A",null,null],[null,"E",null,"U",null,null],[null,"S",null,"R",null,null],[null,null,null,"U",null,null],[null,null,null,"S",null,null]],"numbers":{"0,0":1,"2,3":2,"3,0":3,"5,2":4,"6,1":5,"7,0":6},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"REX","clue":"Tyrannosaurus ___, the giant meat-eater.","teach":"'Rex' is Latin for 'king' — so Tyrannosaurus rex means 'tyrant lizard king'."},{"num":1,"dir":"down","row":0,"col":0,"answer":"ROAR","clue":"The big loud sound a dinosaur makes.","teach":"Nobody actually knows what dinosaurs sounded like — scientists are still guessing."},{"num":2,"dir":"down","row":2,"col":3,"answer":"STEGOSAURUS","clue":"A dino with plates on its back and a spiky tail.","teach":"Eleven letters! It means 'roofed lizard', because of the plates."},{"num":3,"dir":"across","row":3,"col":0,"answer":"RAPTOR","clue":"A fast, clever hunting dinosaur.","teach":"'Raptor' means 'one who seizes' — it's also used for birds of prey like hawks."},{"num":4,"dir":"across","row":5,"col":2,"answer":"EGG","clue":"A baby dinosaur hatches out of this.","teach":"Double G at the end. Real fossil dinosaur eggs have been found."},{"num":5,"dir":"down","row":6,"col":1,"answer":"BONES","clue":"What scientists dig up to learn about dinos.","teach":"A scientist who digs up fossils is called a palaeontologist."},{"num":6,"dir":"across","row":7,"col":0,"answer":"FOSSIL","clue":"Old bones that turned to stone.","teach":"Double S in the middle. Fossils take thousands of years to form."}]},{"name":"Yummy Food","emoji":"🍕","blurb":"Snacks and treats we love!","level":"easy","rows":11,"cols":7,"cells":[[null,"B","R","E","A","D",null],[null,null,null,null,"P",null,null],[null,null,null,null,"P",null,null],[null,null,null,null,"L",null,null],["J","U","I","C","E",null,null],[null,null,null,"O",null,null,"B"],["T","A","C","O",null,null,"A"],[null,null,null,"K",null,null,"N"],[null,null,"P","I","Z","Z","A"],[null,null,null,"E",null,null,"N"],[null,null,null,null,null,null,"A"]],"numbers":{"0,1":1,"0,4":2,"4,0":3,"4,3":4,"5,6":5,"6,0":6,"8,2":7},"entries":[{"num":1,"dir":"across","row":0,"col":1,"answer":"BREAD","clue":"You toast it or make a sandwich with it.","teach":"Here EA makes a short E sound — like 'head' and 'ready', not like 'bead'."},{"num":2,"dir":"down","row":0,"col":4,"answer":"APPLE","clue":"A crunchy red or green fruit.","teach":"Double P. Apples float, because about a quarter of an apple is air."},{"num":3,"dir":"across","row":4,"col":0,"answer":"JUICE","clue":"A sweet drink squeezed from fruit.","teach":"The tricky bit is UI in the middle, and the C sounds like an S."},{"num":4,"dir":"down","row":4,"col":3,"answer":"COOKIE","clue":"A sweet treat that's great with milk.","teach":"Double O then -IE, like 'rookie' and 'bookie'."},{"num":5,"dir":"down","row":5,"col":6,"answer":"BANANA","clue":"A long yellow fruit monkeys love.","teach":"Three A's! Bananas grow on giant plants, not trees."},{"num":6,"dir":"across","row":6,"col":0,"answer":"TACO","clue":"A folded shell stuffed with yummy fillings.","teach":"A Spanish word from Mexico. Four letters, no double anything."},{"num":7,"dir":"across","row":8,"col":2,"answer":"PIZZA","clue":"A round, cheesy slice with toppings.","teach":"Double Z in the middle — an Italian word, and Italy is where pizza comes from."}]},{"name":"Princess Party","emoji":"👑","blurb":"Crowns, castles and royal magic!","level":"easy","rows":9,"cols":11,"cells":[[null,null,null,"P",null,null,null,null,null,null,null],[null,null,"C","R","O","W","N",null,null,null,null],[null,null,null,"I",null,null,null,null,null,null,null],["W",null,null,"N",null,null,null,null,null,null,null],["A",null,null,"C","A","S","T","L","E",null,"B"],["N",null,null,"E",null,null,"I",null,null,null,"A"],["D","R","E","S","S",null,"A",null,null,null,"L"],[null,null,null,"S",null,null,"R","O","Y","A","L"],[null,null,null,null,null,null,"A",null,null,null,null]],"numbers":{"0,3":1,"1,2":2,"3,0":3,"4,3":4,"4,6":5,"4,10":6,"6,0":7,"7,6":8},"entries":[{"num":1,"dir":"down","row":0,"col":3,"answer":"PRINCESS","clue":"A royal daughter of a king and queen.","teach":"Double S at the end. The '-ESS' ending used to mean 'a lady who…', like in 'lioness'."},{"num":2,"dir":"across","row":1,"col":2,"answer":"CROWN","clue":"The sparkly gold circle a queen wears on her head.","teach":"OW says 'ow!' here, like in 'down' and 'town'."},{"num":3,"dir":"down","row":3,"col":0,"answer":"WAND","clue":"A fairy godmother waves this to make magic.","teach":"The A sounds like the O in 'want' — W often bends the A that follows it."},{"num":4,"dir":"across","row":4,"col":3,"answer":"CASTLE","clue":"The giant stone home where royals live.","teach":"The T is silent! Same in 'listen', 'whistle' and 'thistle'."},{"num":5,"dir":"down","row":4,"col":6,"answer":"TIARA","clue":"A small jewelled half-crown for fancy parties.","teach":"Say it 'tee-AR-uh'. English borrowed the word from Greek."},{"num":6,"dir":"down","row":4,"col":10,"answer":"BALL","clue":"A big fancy royal dance party.","teach":"Same spelling as a bouncy ball — one word, two very different meanings."},{"num":7,"dir":"across","row":6,"col":0,"answer":"DRESS","clue":"A twirly thing to wear to the ball.","teach":"Double S at the end, like 'press' and 'mess'."},{"num":8,"dir":"across","row":7,"col":6,"answer":"ROYAL","clue":"A word that means 'belonging to a king or queen'.","teach":"Roy-al. The '-AL' ending turns a thing into a describing word."}]},{"name":"Number Land","emoji":"🔢","blurb":"Spell the math words!","level":"medium","rows":12,"cols":10,"cells":[[null,null,null,null,"P",null,null,null,null,null],[null,null,"H",null,"L",null,null,null,null,null],[null,null,"U",null,"U",null,null,null,null,null],["M","I","N","U","S",null,null,null,null,null],[null,null,"D",null,null,null,null,null,null,null],[null,null,"R",null,null,"S",null,null,null,null],["T","W","E","L","V","E",null,"D",null,null],[null,null,"D",null,null,"V",null,"O",null,null],[null,null,null,null,null,"E","Q","U","A","L"],[null,null,null,null,null,"N",null,"B",null,null],[null,null,null,null,null,null,null,"L",null,null],[null,null,null,null,null,null,"Z","E","R","O"]],"numbers":{"0,4":1,"1,2":2,"3,0":3,"5,5":4,"6,0":5,"6,7":6,"8,5":7,"11,6":8},"entries":[{"num":1,"dir":"down","row":0,"col":4,"answer":"PLUS","clue":"The + sign means to add, or '___'.","teach":"3 plus 4 equals 7. Adding in any order gives the same answer: 4 plus 3 is 7 too."},{"num":2,"dir":"down","row":1,"col":2,"answer":"HUNDRED","clue":"Ten groups of ten make one ___.","teach":"100 has two zeros. Ten hundreds make a thousand."},{"num":3,"dir":"across","row":3,"col":0,"answer":"MINUS","clue":"The − sign means to take away, or '___'.","teach":"Unlike adding, order matters: 7 minus 3 is 4, but 3 minus 7 is below zero."},{"num":4,"dir":"down","row":5,"col":5,"answer":"SEVEN","clue":"How many days are in one week.","teach":"Seven is a prime number — only 1 and 7 divide into it evenly."},{"num":5,"dir":"across","row":6,"col":0,"answer":"TWELVE","clue":"The number after eleven — a dozen!","teach":"Twelve divides evenly by 1, 2, 3, 4, 6 and 12 — that's why eggs come in dozens."},{"num":6,"dir":"down","row":6,"col":7,"answer":"DOUBLE","clue":"To make twice as many — 4 becomes 8!","teach":"Doubling is the same as multiplying by 2."},{"num":7,"dir":"across","row":8,"col":5,"answer":"EQUAL","clue":"What the = sign means: the same amount.","teach":"QU always travel together in English — 'queen', 'quick', 'equal'."},{"num":8,"dir":"across","row":11,"col":6,"answer":"ZERO","clue":"The number that means 'nothing at all'.","teach":"Add zero to any number and it stays the same. Multiply by zero and it all disappears."}]},{"name":"Under the Sea","emoji":"🌊","blurb":"Dive down with the sea creatures!","level":"medium","rows":7,"cols":12,"cells":[["S","E","A","W","E","E","D",null,null,null,null,null],["H",null,null,null,null,null,"O",null,"W","A","V","E"],["A",null,"C","O","R","A","L",null,"H",null,null,null],["R",null,"R",null,null,null,"P",null,"A",null,null,null],["K",null,"A",null,null,"S","H","E","L","L",null,null],[null,null,"B",null,null,null,"I",null,"E",null,null,null],[null,null,null,null,null,null,"N",null,null,null,null,null]],"numbers":{"0,0":1,"0,6":2,"1,8":3,"2,2":4,"4,5":5},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"SEAWEED","clue":"The green, slippery plant that grows in the ocean.","teach":"A compound word: SEA + WEED. Both halves use EA and EE for long E sounds."},{"num":1,"dir":"down","row":0,"col":0,"answer":"SHARK","clue":"A big fish with lots and lots of teeth.","teach":"Sharks grow new teeth their whole lives — some lose 30,000 in a lifetime."},{"num":2,"dir":"down","row":0,"col":6,"answer":"DOLPHIN","clue":"A smart, friendly sea animal that leaps and clicks.","teach":"PH says F — like 'phone' and 'elephant'. Dolphins are mammals, not fish."},{"num":3,"dir":"across","row":1,"col":8,"answer":"WAVE","clue":"It rolls across the ocean and crashes on the sand.","teach":"Waves are mostly made by wind pushing on the water's surface."},{"num":3,"dir":"down","row":1,"col":8,"answer":"WHALE","clue":"The biggest animal in the whole ocean.","teach":"WH at the start, like 'when' and 'wheel'. A blue whale's heart is the size of a car."},{"num":4,"dir":"across","row":2,"col":2,"answer":"CORAL","clue":"A colourful underwater reef is made of this.","teach":"Coral is alive! It's made of thousands of tiny animals called polyps."},{"num":4,"dir":"down","row":2,"col":2,"answer":"CRAB","clue":"A sideways-walking animal with two pinchy claws.","teach":"CR is a blend, like 'crash' and 'crack'. Crabs wear their skeleton on the outside."},{"num":5,"dir":"across","row":4,"col":5,"answer":"SHELL","clue":"You find these on the beach — some hide hermit crabs.","teach":"Double L at the end, like 'bell' and 'smell'."}]},{"name":"Weather Watch","emoji":"🌦️","blurb":"Sun, storms and rainbows!","level":"medium","rows":8,"cols":11,"cells":[[null,null,null,"S","T","O","R","M",null,null,null],[null,null,null,null,"H",null,"A",null,null,null,null],[null,null,"F",null,"U",null,"I",null,null,null,null],[null,null,"R",null,"N",null,"N",null,"S",null,null],["C","L","O","U","D",null,"B",null,"U",null,null],[null,null,"S",null,"E",null,"O",null,"N",null,null],[null,null,"T",null,"R",null,"W","I","N","D","Y"],[null,null,null,null,null,null,null,null,"Y",null,null]],"numbers":{"0,3":1,"0,4":2,"0,6":3,"2,2":4,"3,8":5,"4,0":6,"6,6":7},"entries":[{"num":1,"dir":"across","row":0,"col":3,"answer":"STORM","clue":"Wild weather with wind, rain and thunder.","teach":"ST is a blend. Storms happen when warm wet air rushes upward fast."},{"num":2,"dir":"down","row":0,"col":4,"answer":"THUNDER","clue":"The big rumbling BOOM after lightning.","teach":"Light travels faster than sound — that's why you see the flash before you hear the boom."},{"num":3,"dir":"down","row":0,"col":6,"answer":"RAINBOW","clue":"The coloured arc in the sky after rain and sun.","teach":"RAIN + BOW. Raindrops split sunlight into seven colours."},{"num":4,"dir":"down","row":2,"col":2,"answer":"FROST","clue":"The sparkly ice that covers grass on cold mornings.","teach":"Frost forms when water vapour freezes straight onto a cold surface."},{"num":5,"dir":"down","row":3,"col":8,"answer":"SUNNY","clue":"A bright day with no clouds is this.","teach":"Sun + N + Y. Short words double the last letter before adding Y: sunny, funny, muddy."},{"num":6,"dir":"across","row":4,"col":0,"answer":"CLOUD","clue":"A white fluffy thing floating in the sky.","teach":"OU makes the 'ow' sound here, like 'loud' and 'proud'. Clouds are tiny water droplets."},{"num":7,"dir":"across","row":6,"col":6,"answer":"WINDY","clue":"The kind of day that's perfect for flying a kite.","teach":"Wind + Y. Wind is just air moving from a crowded place to an emptier one."}]},{"name":"Music Makers","emoji":"🎹","blurb":"Notes, beats and instruments!","level":"tricky","rows":6,"cols":13,"cells":[["S","O","N","G",null,null,null,null,null,null,null,null,"B"],["H",null,null,"U",null,null,"N",null,null,null,null,null,"E"],["A",null,"P","I","A","N","O",null,null,null,null,null,"A"],["R",null,null,"T",null,null,"T","R","U","M","P","E","T"],["P",null,null,"A",null,null,"E",null,null,null,null,null,null],[null,null,"D","R","U","M",null,null,null,null,null,null,null]],"numbers":{"0,0":1,"0,3":2,"0,12":3,"1,6":4,"2,2":5,"3,6":6,"5,2":7},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"SONG","clue":"Words and a tune you can sing.","teach":"The NG ending makes one sound, like 'ring' and 'long'."},{"num":1,"dir":"down","row":0,"col":0,"answer":"SHARP","clue":"The ♯ sign makes a note one step higher — a '___'.","teach":"Its opposite is a flat (♭), which lowers a note one step."},{"num":2,"dir":"down","row":0,"col":3,"answer":"GUITAR","clue":"You strum its six strings.","teach":"The U is silent — it's only there to keep the G hard instead of soft."},{"num":3,"dir":"down","row":0,"col":12,"answer":"BEAT","clue":"The steady pulse you clap along to.","teach":"EA says long E here. Most pop songs group beats in fours: 1-2-3-4."},{"num":4,"dir":"down","row":1,"col":6,"answer":"NOTE","clue":"One single sound in a song — A, B or C!","teach":"Music only uses seven letter names, A to G, then it starts over."},{"num":5,"dir":"across","row":2,"col":2,"answer":"PIANO","clue":"Black and white keys you press to make notes.","teach":"A piano has 88 keys. Its full name, 'pianoforte', means 'soft-loud' in Italian."},{"num":6,"dir":"across","row":3,"col":6,"answer":"TRUMPET","clue":"A shiny brass horn you blow.","teach":"You change the note with three valves and by buzzing your lips harder or softer."},{"num":7,"dir":"across","row":5,"col":2,"answer":"DRUM","clue":"You hit this one with sticks to keep the beat.","teach":"Drums are percussion instruments — you play them by hitting or shaking them."}]},{"name":"Around the World","emoji":"🌍","blurb":"Continents, oceans and maps!","level":"tricky","rows":7,"cols":11,"cells":[[null,null,null,null,"I",null,null,null,"M","A","P"],[null,null,"R",null,"S",null,"E",null,null,"S",null],[null,null,"I",null,"L",null,"U",null,null,"I",null],[null,null,"V",null,"A","F","R","I","C","A",null],["O","C","E","A","N",null,"O",null,null,null,null],[null,null,"R",null,"D",null,"P",null,null,null,null],[null,null,null,null,null,"D","E","S","E","R","T"]],"numbers":{"0,4":1,"0,8":2,"0,9":3,"1,2":4,"1,6":5,"3,4":6,"4,0":7,"6,5":8},"entries":[{"num":1,"dir":"down","row":0,"col":4,"answer":"ISLAND","clue":"Land with water all the way around it.","teach":"The S is silent — say it 'eye-land'."},{"num":2,"dir":"across","row":0,"col":8,"answer":"MAP","clue":"A picture of a place from above.","teach":"A map's key (or legend) explains what each symbol and colour means."},{"num":3,"dir":"down","row":0,"col":9,"answer":"ASIA","clue":"The biggest continent of them all.","teach":"More than half of all the people on Earth live in Asia."},{"num":4,"dir":"down","row":1,"col":2,"answer":"RIVER","clue":"Water that flows all the way to the sea.","teach":"The Nile and the Amazon are the two longest rivers on Earth."},{"num":5,"dir":"down","row":1,"col":6,"answer":"EUROPE","clue":"The continent with castles and the Alps.","teach":"Europe is the second-smallest continent but has around 44 countries."},{"num":6,"dir":"across","row":3,"col":4,"answer":"AFRICA","clue":"The continent with the Sahara Desert and lions.","teach":"Africa has 54 countries — more than any other continent."},{"num":7,"dir":"across","row":4,"col":0,"answer":"OCEAN","clue":"A huge body of salty water — there are five.","teach":"The CE sounds like 'sh'. The five are Pacific, Atlantic, Indian, Southern and Arctic."},{"num":8,"dir":"across","row":6,"col":5,"answer":"DESERT","clue":"A very dry place with hardly any rain.","teach":"One S = a dry place. Two S's (dessert) = pudding. Remember: dessert is so good you want two."}]},{"name":"Rock Hunter","emoji":"🪨","blurb":"Geology words for rock detectives!","level":"tricky","rows":11,"cols":11,"cells":[[null,null,null,null,null,"C",null,null,null,null,null],[null,null,null,null,null,"R",null,"M",null,null,null],[null,null,null,null,null,"Y",null,"I",null,null,null],[null,null,null,null,null,"S","A","N","D",null,null],[null,"G",null,null,null,"T",null,"E",null,null,null],[null,"E",null,null,null,"A",null,"R",null,null,"Q"],["F","O","S","S","I","L",null,"A",null,null,"U"],[null,"D",null,null,null,null,null,"L","A","V","A"],[null,"E",null,null,null,null,null,null,null,null,"R"],[null,null,null,null,null,null,null,null,null,null,"T"],[null,null,null,null,null,null,null,null,null,null,"Z"]],"numbers":{"0,5":1,"1,7":2,"3,5":3,"4,1":4,"5,10":5,"6,0":6,"7,7":7},"entries":[{"num":1,"dir":"down","row":0,"col":5,"answer":"CRYSTAL","clue":"A mineral that grew in a shape with flat, shiny sides.","teach":"The Y does the vowel's job here, like in 'gym' and 'myth'."},{"num":2,"dir":"down","row":1,"col":7,"answer":"MINERAL","clue":"The natural stuff rocks are made of.","teach":"A rock is a mixture; a mineral is one pure ingredient of it."},{"num":3,"dir":"across","row":3,"col":5,"answer":"SAND","clue":"Zillions of tiny bits of worn-down rock.","teach":"Wind and water grinding rock down for ages is called erosion."},{"num":4,"dir":"down","row":4,"col":1,"answer":"GEODE","clue":"A plain-looking rock that's full of crystals inside.","teach":"Say it 'JEE-ode'. It comes from a Greek word meaning 'earth-like'."},{"num":5,"dir":"down","row":5,"col":10,"answer":"QUARTZ","clue":"A very common mineral, often clear or milky white.","teach":"Q is always followed by U, and this one ends in TZ — a rare English ending."},{"num":6,"dir":"across","row":6,"col":0,"answer":"FOSSIL","clue":"The shape of an old plant or animal left in stone.","teach":"Fossils are usually found in sedimentary rock, which forms in layers."},{"num":7,"dir":"across","row":7,"col":7,"answer":"LAVA","clue":"Melted rock that pours out of a volcano.","teach":"Underground it's called magma; once it pours out it's called lava."}]},{"name":"My Amazing Body","emoji":"🫀","blurb":"The parts that keep you going!","level":"medium","rows":7,"cols":12,"cells":[[null,null,"L",null,"M",null,null,null,null,null,null,null],[null,null,"U",null,"U",null,null,null,null,null,null,null],["B","O","N","E","S",null,null,"T",null,null,null,null],["R",null,"G",null,"C",null,null,"E","L","B","O","W"],["A",null,"S",null,"L",null,null,"E",null,null,null,null],["I",null,null,"H","E","A","R","T",null,null,null,null],["N",null,null,null,null,null,null,"H",null,null,null,null]],"numbers":{"0,2":1,"0,4":2,"2,0":3,"2,7":4,"3,7":5,"5,3":6},"entries":[{"num":1,"dir":"down","row":0,"col":2,"answer":"LUNGS","clue":"The two air bags you breathe with.","teach":"They pull oxygen out of the air and push carbon dioxide back out."},{"num":2,"dir":"down","row":0,"col":4,"answer":"MUSCLE","clue":"You flex this to lift and move.","teach":"The C is silent — say it 'muss-ul'. You have over 600 muscles."},{"num":3,"dir":"across","row":2,"col":0,"answer":"BONES","clue":"The hard parts that hold you up — you have 206!","teach":"Babies are born with about 300 bones; some fuse together as you grow."},{"num":3,"dir":"down","row":2,"col":0,"answer":"BRAIN","clue":"The thinking part inside your head.","teach":"AI says long A, like 'rain' and 'train'. Your brain uses a fifth of all your energy."},{"num":4,"dir":"down","row":2,"col":7,"answer":"TEETH","clue":"You chew with these and brush them twice a day.","teach":"An odd plural: one tooth, two teeth — the vowel changes instead of adding S."},{"num":5,"dir":"across","row":3,"col":7,"answer":"ELBOW","clue":"The bendy joint in the middle of your arm.","teach":"A hinge joint — it bends one way only, like a door."},{"num":6,"dir":"across","row":5,"col":3,"answer":"HEART","clue":"The muscle that pumps your blood all day and night.","teach":"It beats about 100,000 times a day and never gets a day off."}]},{"name":"Bug Hunt","emoji":"🐛","blurb":"Creepy crawlies in the garden!","level":"easy","rows":11,"cols":6,"cells":[[null,null,null,null,null,"M"],[null,null,null,"L",null,"O"],[null,null,null,"A","N","T"],[null,null,null,"D",null,"H"],[null,null,null,"Y",null,null],[null,"S",null,"B",null,null],[null,"P",null,"U",null,null],["W","I","N","G","S",null],[null,"D",null,null,null,"W"],["B","E","E","T","L","E"],[null,"R",null,null,null,"B"]],"numbers":{"0,5":1,"1,3":2,"2,3":3,"5,1":4,"7,0":5,"8,5":6,"9,0":7},"entries":[{"num":1,"dir":"down","row":0,"col":5,"answer":"MOTH","clue":"A night-time flutterer drawn to a light.","teach":"TH at the end, like 'both' and 'cloth'. Moths fly at night; butterflies fly by day."},{"num":2,"dir":"down","row":1,"col":3,"answer":"LADYBUG","clue":"A little red beetle with black spots.","teach":"LADY + BUG. Gardeners love them because they eat the aphids that chew plants."},{"num":3,"dir":"across","row":2,"col":3,"answer":"ANT","clue":"A tiny bug that marches in a line to your picnic.","teach":"Ants follow a smell trail left by the ant in front."},{"num":4,"dir":"down","row":5,"col":1,"answer":"SPIDER","clue":"Eight legs and a sticky web.","teach":"Spiders aren't insects — insects have six legs, spiders have eight."},{"num":5,"dir":"across","row":7,"col":0,"answer":"WINGS","clue":"Bees and butterflies fly with these.","teach":"A bee's wings beat about 200 times every second."},{"num":6,"dir":"down","row":8,"col":5,"answer":"WEB","clue":"The sticky trap a spider spins.","teach":"Only some of the threads are sticky — the spider walks on the dry ones."},{"num":7,"dir":"across","row":9,"col":0,"answer":"BEETLE","clue":"A bug with a hard shiny shell on its back.","teach":"Double E then -TLE, like 'kettle' and 'little'. Beetles are the biggest animal group on Earth."}]},{"name":"Colour Crayons","emoji":"🎨","blurb":"Name every colour in the box!","level":"easy","rows":11,"cols":7,"cells":[[null,null,null,null,null,null,"P"],[null,null,null,"G",null,null,"I"],[null,null,"B","R","O","W","N"],[null,"P",null,"E",null,null,"K"],[null,"U",null,"E",null,null,null],["O","R","A","N","G","E",null],[null,"P",null,null,null,null,null],[null,"L",null,"B",null,null,null],["Y","E","L","L","O","W",null],[null,null,null,"U",null,null,null],[null,null,"R","E","D",null,null]],"numbers":{"0,6":1,"1,3":2,"2,2":3,"3,1":4,"5,0":5,"7,3":6,"8,0":7,"10,2":8},"entries":[{"num":1,"dir":"down","row":0,"col":6,"answer":"PINK","clue":"Red mixed with white makes this soft colour.","teach":"The NK ending, like 'think' and 'sink'."},{"num":2,"dir":"down","row":1,"col":3,"answer":"GREEN","clue":"The colour of grass and leaves.","teach":"Double E. Mix blue and yellow to make it."},{"num":3,"dir":"across","row":2,"col":2,"answer":"BROWN","clue":"The colour of mud, bears and chocolate.","teach":"OWN here says 'ow-n', like 'clown' and 'frown'."},{"num":4,"dir":"down","row":3,"col":1,"answer":"PURPLE","clue":"Mix red and blue and you get this royal colour.","teach":"Six letters, and the P shows up twice: P-U-R-P-L-E."},{"num":5,"dir":"across","row":5,"col":0,"answer":"ORANGE","clue":"A colour that is also a fruit.","teach":"Mix red and yellow to make it. Almost nothing rhymes with 'orange'!"},{"num":6,"dir":"down","row":7,"col":3,"answer":"BLUE","clue":"The colour of the sky on a sunny day.","teach":"BL is a blend, and the UE on the end says 'oo' — like 'glue' and 'true'."},{"num":7,"dir":"across","row":8,"col":0,"answer":"YELLOW","clue":"The colour of the sun and a banana.","teach":"Double L in the middle, like 'pillow' and 'fellow'."},{"num":8,"dir":"across","row":10,"col":2,"answer":"RED","clue":"The colour of a stop sign and a strawberry.","teach":"Red, yellow and blue are the primary colours — you can't mix any other colours to make them."}]},{"name":"Farm Friends","emoji":"🐄","blurb":"Who lives down on the farm?","level":"easy","rows":13,"cols":10,"cells":[[null,null,null,null,null,null,null,"T",null,null],[null,null,null,null,null,null,null,"R",null,null],[null,null,null,null,null,null,null,"A",null,null],[null,null,null,null,null,"H",null,"C","O","W"],[null,null,null,null,"G","O","A","T",null,null],[null,null,null,null,null,"R",null,"O",null,null],[null,null,null,"C",null,"S",null,"R",null,null],[null,null,"S","H","E","E","P",null,null,null],[null,null,null,"I",null,null,null,null,null,null],[null,"D","U","C","K",null,null,null,null,null],[null,null,null,"K",null,null,null,null,null,null],[null,null,null,"E",null,null,null,null,null,null],["B","A","R","N",null,null,null,null,null,null]],"numbers":{"0,7":1,"3,5":2,"3,7":3,"4,4":4,"6,3":5,"7,2":6,"9,1":7,"12,0":8},"entries":[{"num":1,"dir":"down","row":0,"col":7,"answer":"TRACTOR","clue":"The big machine that pulls the plough.","teach":"It comes from 'traction', which means gripping and pulling."},{"num":2,"dir":"down","row":3,"col":5,"answer":"HORSE","clue":"You can ride this one around the paddock.","teach":"A baby horse is a foal, and horses are measured in 'hands'."},{"num":3,"dir":"across","row":3,"col":7,"answer":"COW","clue":"It says 'moo' and gives us milk.","teach":"A cow has one stomach with four rooms so it can chew grass twice."},{"num":4,"dir":"across","row":4,"col":4,"answer":"GOAT","clue":"A bouncy animal with horns that eats almost anything.","teach":"OA says long O, like 'boat' and 'coat'."},{"num":5,"dir":"down","row":6,"col":3,"answer":"CHICKEN","clue":"The farm bird that lays your breakfast eggs.","teach":"CH at the start, CK in the middle. A girl chicken is a hen."},{"num":6,"dir":"across","row":7,"col":2,"answer":"SHEEP","clue":"Woolly animal that says 'baa'.","teach":"One sheep, two sheep — the plural doesn't change at all."},{"num":7,"dir":"across","row":9,"col":1,"answer":"DUCK","clue":"It waddles, swims and says 'quack'.","teach":"CK after a short vowel, like 'luck' and 'rock'. Duck feathers are waterproof."},{"num":8,"dir":"across","row":12,"col":0,"answer":"BARN","clue":"The big red building where hay and animals are kept.","teach":"The AR makes an 'ar' sound, like 'car' and 'star'."}]},{"name":"Sneaky Silent Letters","emoji":"🤫","blurb":"Letters you write but never say!","level":"tricky","rows":14,"cols":7,"cells":[[null,null,"C",null,null,null,null],[null,null,"A",null,null,null,null],["W",null,"S",null,null,null,null],["R",null,"T",null,"K",null,null],["I","S","L","A","N","D",null],["N",null,"E",null,"U",null,null],["K",null,null,null,"C",null,null],["L",null,"G",null,"K",null,null],["E",null,"N",null,"L",null,null],[null,"H","O","N","E","S","T"],[null,null,"M",null,null,null,"H"],[null,null,"E",null,null,null,"U"],[null,null,null,null,null,null,"M"],[null,null,null,null,null,null,"B"]],"numbers":{"0,2":1,"2,0":2,"3,4":3,"4,0":4,"7,2":5,"9,1":6,"9,6":7},"entries":[{"num":1,"dir":"down","row":0,"col":2,"answer":"CASTLE","clue":"A stone fortress — the T in the middle is silent.","teach":"STLE words drop the T: listen, whistle, thistle, rustle."},{"num":2,"dir":"down","row":2,"col":0,"answer":"WRINKLE","clue":"A crease in your shirt — the W at the front says nothing.","teach":"WR words hide the W: write, wrong, wrist, wrap, wreck."},{"num":3,"dir":"down","row":3,"col":4,"answer":"KNUCKLE","clue":"A bumpy joint in your finger — it starts with a silent K.","teach":"KN words all keep a silent K: knee, knight, knock, knife, know."},{"num":4,"dir":"across","row":4,"col":0,"answer":"ISLAND","clue":"Land with sea all around it — and a silent S.","teach":"Say it 'eye-land'. The S was added by mistake hundreds of years ago and just stuck."},{"num":5,"dir":"down","row":7,"col":2,"answer":"GNOME","clue":"A little garden statue with a pointy hat and a silent G.","teach":"GN words start with a silent G: gnaw, gnat, gnash."},{"num":6,"dir":"across","row":9,"col":1,"answer":"HONEST","clue":"Telling the truth — but the H stays quiet.","teach":"Say it 'ON-est'. Same silent H in 'hour' and 'honour'."},{"num":7,"dir":"down","row":9,"col":6,"answer":"THUMB","clue":"Your shortest, fattest finger — with a silent B on the end.","teach":"MB words end with a silent B: lamb, comb, climb, crumb, numb."}]},{"name":"Shape Squad","emoji":"🔺","blurb":"Sides, corners and solid shapes!","level":"medium","rows":10,"cols":9,"cells":[["S","P","H","E","R","E",null,null,null],[null,"R",null,null,null,null,null,null,null],[null,"I",null,"C",null,"T",null,null,null],[null,"S","Q","U","A","R","E",null,null],[null,"M",null,"B",null,"I",null,null,"A"],[null,null,"H","E","X","A","G","O","N"],[null,null,null,null,null,"N",null,null,"G"],[null,null,null,null,null,"G",null,null,"L"],[null,"C","I","R","C","L","E",null,"E"],[null,null,null,null,null,"E",null,null,null]],"numbers":{"0,0":1,"0,1":2,"2,3":3,"2,5":4,"3,1":5,"4,8":6,"5,2":7,"8,1":8},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"SPHERE","clue":"A ball shape — a solid, 3D circle.","teach":"Starts with SPH, and the PH says F. A globe is a sphere."},{"num":2,"dir":"down","row":0,"col":1,"answer":"PRISM","clue":"A solid with the same shape at both ends, joined by flat sides.","teach":"A glass prism splits white light into a rainbow."},{"num":3,"dir":"down","row":2,"col":3,"answer":"CUBE","clue":"A solid box with six square faces — like a dice.","teach":"6 faces, 12 edges and 8 corners. Cubing a number means times it by itself twice."},{"num":4,"dir":"down","row":2,"col":5,"answer":"TRIANGLE","clue":"A shape with three sides and three corners.","teach":"'Tri' means three — like tricycle and triplets."},{"num":5,"dir":"across","row":3,"col":1,"answer":"SQUARE","clue":"Four equal sides and four square corners.","teach":"Every square is a rectangle, but not every rectangle is a square."},{"num":6,"dir":"down","row":4,"col":8,"answer":"ANGLE","clue":"The corner where two lines meet.","teach":"A square corner is 90 degrees and is called a right angle."},{"num":7,"dir":"across","row":5,"col":2,"answer":"HEXAGON","clue":"A six-sided shape — bees build these in the hive.","teach":"'Hex' means six. A pentagon has five sides, an octagon has eight."},{"num":8,"dir":"across","row":8,"col":1,"answer":"CIRCLE","clue":"A perfectly round shape with no corners at all.","teach":"The line straight across the middle is the diameter; halfway is the radius."}]},{"name":"Coding Club","emoji":"💻","blurb":"How computers follow instructions.","level":"medium","rows":10,"cols":9,"cells":[[null,null,"P",null,null,null,null,null,null],[null,"B","I","N","A","R","Y",null,null],[null,null,"X",null,"L",null,null,null,null],[null,null,"E",null,"G",null,null,"D",null],[null,null,"L","O","O","P",null,"E",null],[null,null,null,null,"R",null,null,"B",null],[null,null,null,null,"I","N","P","U","T"],["R","O","B","O","T",null,null,"G",null],[null,null,null,null,"H",null,null,null,null],[null,null,null,null,"M",null,null,null,null]],"numbers":{"0,2":1,"1,1":2,"1,4":3,"3,7":4,"4,2":5,"6,4":6,"7,0":7},"entries":[{"num":1,"dir":"down","row":0,"col":2,"answer":"PIXEL","clue":"One tiny coloured dot in a picture on a screen.","teach":"Short for 'picture element'. Minecraft's blocky look is pixels made huge on purpose."},{"num":2,"dir":"across","row":1,"col":1,"answer":"BINARY","clue":"The number system computers use, with only 0 and 1.","teach":"'Bi' means two. In binary, 1-0-1 means five."},{"num":3,"dir":"down","row":1,"col":4,"answer":"ALGORITHM","clue":"A step-by-step recipe a computer follows.","teach":"Nine letters, and TH in the middle. A recipe for pancakes is an algorithm too."},{"num":4,"dir":"down","row":3,"col":7,"answer":"DEBUG","clue":"To hunt down and fix a mistake in your code.","teach":"The very first computer 'bug' was a real moth stuck inside a machine in 1947."},{"num":5,"dir":"across","row":4,"col":2,"answer":"LOOP","clue":"Code that repeats the same steps over and over.","teach":"Instead of writing 'jump' 100 times, you write a loop that says: repeat 100 times."},{"num":6,"dir":"across","row":6,"col":4,"answer":"INPUT","clue":"Anything you give a computer: a tap, a key, a click.","teach":"Input goes in, output comes out — like a screen or a speaker."},{"num":7,"dir":"across","row":7,"col":0,"answer":"ROBOT","clue":"A machine that follows a program to do a job.","teach":"The word comes from a Czech play in 1920 — it means 'forced work'."}]},{"name":"Grown-Up: Word Nerd","emoji":"🧠","blurb":"A real vocabulary puzzle for the grown-ups.","level":"grown-up","rows":13,"cols":8,"cells":[[null,null,"A","S","T","U","T","E"],[null,null,null,"E",null,null,null,null],[null,null,"T","R","I","V","I","A"],[null,null,null,"E",null,null,null,null],["M","E","A","N","D","E","R",null],[null,"L",null,"E",null,null,null,null],[null,"O",null,null,null,null,null,null],[null,"Q",null,null,null,null,"Q",null],["L","U","M","I","N","O","U","S"],[null,"E",null,null,"O",null,"I",null],[null,"N",null,null,"V",null,"R",null],[null,"T",null,null,"E",null,"K",null],[null,null,null,null,"L",null,null,null]],"numbers":{"0,2":1,"0,3":2,"2,2":3,"4,0":4,"4,1":5,"7,6":6,"8,0":7,"8,4":8},"entries":[{"num":1,"dir":"across","row":0,"col":2,"answer":"ASTUTE","clue":"Shrewd; quick to see what's really going on.","teach":"From Latin 'astus', craft or cunning. 'Astutely' is the adverb."},{"num":2,"dir":"down","row":0,"col":3,"answer":"SERENE","clue":"Calm, peaceful and completely untroubled.","teach":"The noun is 'serenity', and a clear evening sky is where the word started."},{"num":3,"dir":"across","row":2,"col":2,"answer":"TRIVIA","clue":"Small details of little importance — but great in a quiz.","teach":"Latin 'tri' + 'via' = three roads: gossip swapped where roads meet."},{"num":4,"dir":"across","row":4,"col":0,"answer":"MEANDER","clue":"To wander along without hurrying, or the way a lazy river bends.","teach":"From the Maeander, a famously winding river in ancient Turkey."},{"num":5,"dir":"down","row":4,"col":1,"answer":"ELOQUENT","clue":"Fluent and persuasive in speech or writing.","teach":"Shares a root with 'loquacious' — Latin 'loqui', to speak."},{"num":6,"dir":"down","row":7,"col":6,"answer":"QUIRK","clue":"A small, odd habit that makes someone themselves.","teach":"Five letters starting QU. 'Quirky' is the adjective."},{"num":7,"dir":"across","row":8,"col":0,"answer":"LUMINOUS","clue":"Giving off light; glowing.","teach":"From Latin 'lumen', light — the same root as illuminate and luminary."},{"num":8,"dir":"down","row":8,"col":4,"answer":"NOVEL","clue":"New and unusual — or a book-length story.","teach":"Both meanings come from Latin 'novus', new."}]},{"name":"Grown-Up: World Atlas","emoji":"🗺️","blurb":"Capitals, rivers and ranges.","level":"grown-up","rows":10,"cols":9,"cells":[[null,null,"L","I","S","B","O","N",null],[null,null,null,"C",null,null,null,null,null],["A","N","D","E","S",null,null,null,null],[null,null,null,"L",null,null,null,null,null],[null,null,"S","A","H","A","R","A",null],[null,null,null,"N",null,null,null,null,"P"],[null,null,null,"D","A","N","U","B","E"],[null,null,null,null,null,"I",null,null,"R"],[null,null,null,"O","S","L","O",null,"U"],[null,null,null,null,null,"E",null,null,null]],"numbers":{"0,2":1,"0,3":2,"2,0":3,"4,2":4,"5,8":5,"6,3":6,"6,5":7,"8,3":8},"entries":[{"num":1,"dir":"across","row":0,"col":2,"answer":"LISBON","clue":"The capital of Portugal, on the river Tagus.","teach":"In Portuguese it's Lisboa. It's the westernmost capital on mainland Europe."},{"num":2,"dir":"down","row":0,"col":3,"answer":"ICELAND","clue":"North Atlantic island nation of volcanoes and geysers.","teach":"Its capital, Reykjavik, is the world's northernmost capital of a sovereign state."},{"num":3,"dir":"across","row":2,"col":0,"answer":"ANDES","clue":"The mountain range running down the western edge of South America.","teach":"About 7,000 km long — the longest continental mountain range there is."},{"num":4,"dir":"across","row":4,"col":2,"answer":"SAHARA","clue":"The vast desert across northern Africa.","teach":"Roughly the size of the United States, and it's still growing."},{"num":5,"dir":"down","row":5,"col":8,"answer":"PERU","clue":"The South American country that is home to Machu Picchu.","teach":"Its capital is Lima, and it shares Lake Titicaca with Bolivia."},{"num":6,"dir":"across","row":6,"col":3,"answer":"DANUBE","clue":"Europe's second-longest river, flowing past Vienna and Budapest.","teach":"It passes through ten countries — more than any other river on Earth."},{"num":7,"dir":"down","row":6,"col":5,"answer":"NILE","clue":"The river that runs north through Egypt to the Mediterranean.","teach":"One of very few great rivers that flows northward."},{"num":8,"dir":"across","row":8,"col":3,"answer":"OSLO","clue":"The capital of Norway, at the head of a long fjord.","teach":"A fjord is a deep sea inlet carved out by an ancient glacier."}]},{"name":"Laundry Day","emoji":"🧦","blurb":"Help sort the clothes.","level":"easy","rows":8,"cols":5,"cells":[[null,null,null,null,"T"],[null,null,null,null,"O"],[null,"L","I","N","E"],[null,"O",null,null,null],["W","A","S","H",null],[null,"D",null,"E",null],[null,null,null,"E",null],[null,"F","O","L","D"]],"numbers":{"0,4":1,"2,1":2,"4,0":3,"4,3":4,"7,1":5},"entries":[{"num":1,"dir":"down","row":0,"col":4,"answer":"TOE","clue":"The front of a sock where your little piggies go.","teach":"It sounds just like tow, as in tow truck."},{"num":2,"dir":"across","row":2,"col":1,"answer":"LINE","clue":"Hang the laundry out to dry on this.","teach":"The silent E makes the I say its name."},{"num":2,"dir":"down","row":2,"col":1,"answer":"LOAD","clue":"The pile of clothes you wash all at once.","teach":"The two vowels sound like the ones in road."},{"num":3,"dir":"across","row":4,"col":0,"answer":"WASH","clue":"What you do to dirty clothes with soap and water.","teach":"The last two letters make the sound you use to hush someone."},{"num":4,"dir":"down","row":4,"col":3,"answer":"HEEL","clue":"A sock can have a hole here, at the back of your foot.","teach":"Double E makes the long sound in feet too."},{"num":5,"dir":"across","row":7,"col":1,"answer":"FOLD","clue":"Bend a shirt over itself to put it away neatly.","teach":"It rhymes with cold."}]},{"name":"Pond Pals","emoji":"🐸","blurb":"Hop from lily pad to lily pad.","level":"easy","rows":10,"cols":6,"cells":[["F","I","S","H",null,null],[null,null,"N",null,null,null],[null,"T","A","I","L",null],[null,null,"I",null,null,null],[null,null,"L","I","L","Y"],[null,null,null,null,"O",null],[null,"F","R","O","G",null],[null,null,"E",null,null,null],[null,null,"E",null,null,null],["M","U","D",null,null,null]],"numbers":{"0,0":1,"0,2":2,"2,1":3,"4,2":4,"4,4":5,"6,1":6,"6,2":7,"9,0":8},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"FISH","clue":"It swims with fins and breathes with gills.","teach":"The plural usually stays the same as the singular."},{"num":2,"dir":"down","row":0,"col":2,"answer":"SNAIL","clue":"A slow little animal with a spiral shell.","teach":"Its muscular foot helps it glide along."},{"num":3,"dir":"across","row":2,"col":1,"answer":"TAIL","clue":"A tadpole wiggles this to swim.","teach":"It sounds like a story you might tell."},{"num":4,"dir":"across","row":4,"col":2,"answer":"LILY","clue":"A water ___ has a flat pad for a frog.","teach":"The two Ls have an I between them."},{"num":5,"dir":"down","row":4,"col":4,"answer":"LOG","clue":"A fallen tree trunk where turtles sit in the sun.","teach":"This rhymes with dog."},{"num":6,"dir":"across","row":6,"col":1,"answer":"FROG","clue":"This jumper says ribbit!","teach":"A tadpole grows legs before it loses its tail."},{"num":7,"dir":"down","row":6,"col":2,"answer":"REED","clue":"A tall plant with a hollow stem at the edge of the pond.","teach":"It sounds just like what you do with a book."},{"num":8,"dir":"across","row":9,"col":0,"answer":"MUD","clue":"Dirt mixed with water.","teach":"Its middle sound is the same as in cup."}]},{"name":"Build a Fort","emoji":"⛺","blurb":"Turn the sofa into a hideout.","level":"easy","rows":7,"cols":7,"cells":[[null,null,null,"S",null,null,null],[null,null,"C","H","A","I","R"],[null,null,null,"E",null,null,"U"],[null,"P",null,"E",null,null,"G"],["F","O","R","T",null,null,null],[null,"L",null,null,null,null,null],["T","E","N","T",null,null,null]],"numbers":{"0,3":1,"1,2":2,"1,6":3,"3,1":4,"4,0":5,"6,0":6},"entries":[{"num":1,"dir":"down","row":0,"col":3,"answer":"SHEET","clue":"A thin bed cover you can use as a roof.","teach":"SH makes one sound and EE makes another."},{"num":2,"dir":"across","row":1,"col":2,"answer":"CHAIR","clue":"A seat with a back and often four legs.","teach":"Its last three letters spell what you breathe."},{"num":3,"dir":"down","row":1,"col":6,"answer":"RUG","clue":"A little carpet on the floor.","teach":"It rhymes with hug."},{"num":4,"dir":"down","row":3,"col":1,"answer":"POLE","clue":"A long stick that holds up the roof.","teach":"The silent E gives the O a long sound."},{"num":5,"dir":"across","row":4,"col":0,"answer":"FORT","clue":"A hideout made of chairs and blankets.","teach":"The OR sounds like the middle of short."},{"num":6,"dir":"across","row":6,"col":0,"answer":"TENT","clue":"A small cloth home for a camping trip.","teach":"The same letter starts and ends this word."}]},{"name":"Dress the Bear","emoji":"🧸","blurb":"Pick an outfit for Teddy.","level":"easy","rows":11,"cols":7,"cells":[[null,null,null,null,null,"C",null],[null,null,null,"B","O","O","T"],[null,null,null,null,null,"A",null],[null,null,"V","E","S","T",null],[null,null,null,null,"K",null,null],[null,null,null,null,"I",null,null],[null,"S","H","I","R","T",null],[null,"C",null,null,"T",null,null],["H","A","T",null,null,null,null],[null,"R",null,null,null,null,null],[null,"F",null,null,null,null,null]],"numbers":{"0,5":1,"1,3":2,"3,2":3,"3,4":4,"6,1":5,"8,0":6},"entries":[{"num":1,"dir":"down","row":0,"col":5,"answer":"COAT","clue":"A warm layer with sleeves that goes over your shirt.","teach":"OA sounds like the middle of boat."},{"num":2,"dir":"across","row":1,"col":3,"answer":"BOOT","clue":"A tall shoe for splashing in puddles.","teach":"The two vowels sound like the ones in moon."},{"num":3,"dir":"across","row":3,"col":2,"answer":"VEST","clue":"A jacket with no sleeves.","teach":"It rhymes with nest."},{"num":4,"dir":"down","row":3,"col":4,"answer":"SKIRT","clue":"This hangs from your waist and can twirl when you spin.","teach":"It rhymes with dirt."},{"num":5,"dir":"across","row":6,"col":1,"answer":"SHIRT","clue":"A top with sleeves and often a collar.","teach":"The IR sounds like the middle of bird."},{"num":5,"dir":"down","row":6,"col":1,"answer":"SCARF","clue":"Wrap this long strip of wool around your neck.","teach":"The AR sounds like the end of star."},{"num":6,"dir":"across","row":8,"col":0,"answer":"HAT","clue":"A cap or a bonnet is one kind of this.","teach":"Change the first sound in cat."}]},{"name":"Toy Box","emoji":"🪁","blurb":"Which toy makes that noise?","level":"easy","rows":5,"cols":9,"cells":[[null,null,null,null,null,null,"K",null,null],[null,"D",null,"T","R","A","I","N",null],["Y","O","Y","O",null,null,"T",null,null],[null,"L",null,"P",null,"B","E","A","R"],[null,"L",null,null,null,null,null,null,null]],"numbers":{"0,6":1,"1,1":2,"1,3":3,"2,0":4,"3,5":5},"entries":[{"num":1,"dir":"down","row":0,"col":6,"answer":"KITE","clue":"It flies on a string in the wind.","teach":"A tail can help it fly steadily."},{"num":2,"dir":"down","row":1,"col":1,"answer":"DOLL","clue":"A toy person you can dress up.","teach":"It ends with the same two letters as bell."},{"num":3,"dir":"across","row":1,"col":3,"answer":"TRAIN","clue":"Choo choo! It runs on tracks.","teach":"The AI sounds like the middle of rain."},{"num":3,"dir":"down","row":1,"col":3,"answer":"TOP","clue":"Give this little toy a spin on its point.","teach":"It is also the opposite of bottom."},{"num":4,"dir":"across","row":2,"col":0,"answer":"YOYO","clue":"A toy that goes down and up on a string. Skip the dash.","teach":"Say the same two letters twice."},{"num":5,"dir":"across","row":3,"col":5,"answer":"BEAR","clue":"A stuffed teddy is one of these.","teach":"This animal sounds like the word for having no shoes on your feet."}]},{"name":"A Day at the Park","emoji":"🛝","blurb":"Meet me at the playground!","level":"easy","rows":8,"cols":9,"cells":[[null,null,null,null,null,null,"B",null,null],[null,null,null,null,null,null,"E",null,null],["S","W","I","N","G",null,"N",null,null],[null,null,null,null,"R",null,"C",null,null],[null,null,null,"P","A","T","H",null,"T"],[null,null,null,null,"S",null,null,null,"R"],[null,null,null,null,"S","L","I","D","E"],[null,null,null,null,null,null,null,null,"E"]],"numbers":{"0,6":1,"2,0":2,"2,4":3,"4,3":4,"4,8":5,"6,4":6},"entries":[{"num":1,"dir":"down","row":0,"col":6,"answer":"BENCH","clue":"A long seat with room for friends.","teach":"The last two letters sound like the start of chair."},{"num":2,"dir":"across","row":2,"col":0,"answer":"SWING","clue":"A seat on chains that goes back and forth.","teach":"The last four letters spell one of the parts birds flap."},{"num":3,"dir":"down","row":2,"col":4,"answer":"GRASS","clue":"A lawn is covered in this green plant.","teach":"It ends with a double S."},{"num":4,"dir":"across","row":4,"col":3,"answer":"PATH","clue":"A little trail to walk on.","teach":"The last sound matches the start of thin."},{"num":5,"dir":"down","row":4,"col":8,"answer":"TREE","clue":"A big plant that gives you shade under its branches.","teach":"Two Es at the end make a long sound."},{"num":6,"dir":"across","row":6,"col":4,"answer":"SLIDE","clue":"Climb the steps and then go wheee all the way down.","teach":"The silent E makes it rhyme with ride."}]},{"name":"Party Time","emoji":"🎉","blurb":"Bring out the candles!","level":"easy","rows":6,"cols":10,"cells":[["G","I","F","T",null,null,null,null,null,null],[null,null,null,"R",null,"I","C","I","N","G"],[null,null,null,"E",null,null,"A",null,null,"U"],[null,null,null,"A",null,null,"K",null,null,"E"],[null,null,null,"T","A","P","E",null,null,"S"],[null,null,null,null,null,null,null,null,null,"T"]],"numbers":{"0,0":1,"0,3":2,"1,5":3,"1,6":4,"1,9":5,"4,3":6},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"GIFT","clue":"A present wrapped in paper.","teach":"The G sounds like the G in go."},{"num":2,"dir":"down","row":0,"col":3,"answer":"TREAT","clue":"A special snack, as in trick or ___.","teach":"The EA sounds like the middle of seat."},{"num":3,"dir":"across","row":1,"col":5,"answer":"ICING","clue":"Sweet frosting on top of a cupcake.","teach":"The C sounds like S before the I."},{"num":4,"dir":"down","row":1,"col":6,"answer":"CAKE","clue":"Birthday candles sit on top of this sweet treat.","teach":"It rhymes with bake."},{"num":5,"dir":"down","row":1,"col":9,"answer":"GUEST","clue":"Someone invited to a party.","teach":"The U after the G stays quiet."},{"num":6,"dir":"across","row":4,"col":3,"answer":"TAPE","clue":"Sticky strip that holds wrapping paper in place.","teach":"The last E makes the A say its name."}]},{"name":"Night Sounds","emoji":"🌙","blurb":"Listen to the house at bedtime.","level":"easy","rows":7,"cols":8,"cells":[[null,null,null,null,"C",null,"W",null],[null,"B",null,null,"R","A","I","N"],[null,"E",null,null,"E",null,"N",null],[null,"L",null,null,"A",null,"D",null],["C","L","O","C","K",null,null,null],[null,null,"W",null,null,null,null,null],[null,null,"L",null,null,null,null,null]],"numbers":{"0,4":1,"0,6":2,"1,1":3,"1,4":4,"4,0":5,"4,2":6},"entries":[{"num":1,"dir":"down","row":0,"col":4,"answer":"CREAK","clue":"A squeaky sound from an old floorboard.","teach":"It sounds like a little stream."},{"num":2,"dir":"down","row":0,"col":6,"answer":"WIND","clue":"Moving air that whistles through the trees.","teach":"Here the I is short, like the I in pin."},{"num":3,"dir":"down","row":1,"col":1,"answer":"BELL","clue":"Ding dong! This rings at the front door.","teach":"The last letter comes twice."},{"num":4,"dir":"across","row":1,"col":4,"answer":"RAIN","clue":"Drops from the sky tapping on your roof.","teach":"AI makes the long A sound in this word."},{"num":5,"dir":"across","row":4,"col":0,"answer":"CLOCK","clue":"Tick tock! It tells the time.","teach":"It has a C near each end."},{"num":6,"dir":"down","row":4,"col":2,"answer":"OWL","clue":"A bird that hoots at night.","teach":"The OW sounds like the start of out."}]},{"name":"Bakery Before Dawn","emoji":"🥖","blurb":"Get the first loaves ready.","level":"medium","rows":8,"cols":8,"cells":[["F","L","O","U","R",null,null,null],[null,null,"V",null,null,null,null,"Y"],[null,null,"E",null,null,null,null,"E"],[null,"K","N","E","A","D",null,"A"],[null,null,null,null,null,"O",null,"S"],[null,null,null,"C","R","U","S","T"],[null,null,null,null,null,"G",null,null],[null,null,null,null,null,"H",null,null]],"numbers":{"0,0":1,"0,2":2,"1,7":3,"3,1":4,"3,5":5,"5,3":6},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"FLOUR","clue":"The powder you get from grinding wheat.","teach":"Say the name of the part of a plant that bees visit."},{"num":2,"dir":"down","row":0,"col":2,"answer":"OVEN","clue":"The hot space where a loaf bakes.","teach":"Its first letter sounds like the start of up."},{"num":3,"dir":"down","row":1,"col":7,"answer":"YEAST","clue":"A tiny fungus that makes bread rise.","teach":"This living thing feeds on sugar and releases bubbles of gas."},{"num":4,"dir":"across","row":3,"col":1,"answer":"KNEAD","clue":"Press and fold a bread mixture with your hands.","teach":"The first letter stays quiet. It sounds just like need."},{"num":5,"dir":"down","row":3,"col":5,"answer":"DOUGH","clue":"A soft mix of flour and water before it becomes bread.","teach":"The last four letters sound like the end of though."},{"num":6,"dir":"across","row":5,"col":3,"answer":"CRUST","clue":"The browned outside of a loaf.","teach":"The outer layer of Earth has the same name."}]},{"name":"Detective School","emoji":"🔍","blurb":"Follow a trail of muddy footprints.","level":"medium","rows":10,"cols":8,"cells":[[null,null,null,"W",null,null,null,null],[null,null,null,"I",null,null,null,null],[null,null,null,"T","R","A","C","K"],[null,null,null,"N",null,null,null,null],["C","A","S","E",null,"C",null,"S"],[null,null,null,"S","O","L","V","E"],["L","E","N","S",null,"U",null,"C"],[null,null,null,null,null,"E",null,"R"],[null,null,null,null,null,null,null,"E"],[null,null,null,"P","R","I","N","T"]],"numbers":{"0,3":1,"2,3":2,"4,0":3,"4,5":4,"4,7":5,"5,3":6,"6,0":7,"9,3":8},"entries":[{"num":1,"dir":"down","row":0,"col":3,"answer":"WITNESS","clue":"Someone who saw what happened and can tell you about it.","teach":"It ends in double S, like princess."},{"num":2,"dir":"across","row":2,"col":3,"answer":"TRACK","clue":"A single footprint left in mud.","teach":"This is also where runners race."},{"num":3,"dir":"across","row":4,"col":0,"answer":"CASE","clue":"A detective might crack one of these without leaving a single dent.","teach":"This word can also mean a container for your glasses."},{"num":4,"dir":"down","row":4,"col":5,"answer":"CLUE","clue":"A little piece of information that helps crack a case.","teach":"UE makes the sound you hear at the end of true."},{"num":5,"dir":"down","row":4,"col":7,"answer":"SECRET","clue":"Something you whisper and ask a friend to keep.","teach":"The C has a hard sound before R."},{"num":6,"dir":"across","row":5,"col":3,"answer":"SOLVE","clue":"Figure out the answer to a mystery.","teach":"English words that end in a V sound often add a silent E."},{"num":7,"dir":"across","row":6,"col":0,"answer":"LENS","clue":"The curved glass in a magnifying glass.","teach":"A convex one bends light rays towards each other."},{"num":8,"dir":"across","row":9,"col":3,"answer":"PRINT","clue":"A finger can leave this pattern on a window.","teach":"The tiny ridges on your fingertips form loops, arches or whorls."}]},{"name":"Room to Grow","emoji":"🌱","blurb":"Help a seed become a plant.","level":"medium","rows":11,"cols":9,"cells":[[null,null,null,null,"R",null,null,null,null],[null,null,null,null,"O",null,null,null,null],[null,null,null,null,"O",null,null,null,null],[null,null,null,"S","T","E","M",null,null],[null,null,null,"O",null,null,null,null,null],[null,"S",null,"I",null,"P",null,null,null],[null,"P","O","L","L","E","N",null,null],[null,"R",null,null,null,"T",null,null,null],[null,"O",null,null,null,"A",null,null,null],["B","U","L","B",null,"L","E","A","F"],[null,"T",null,null,null,null,null,null,null]],"numbers":{"0,4":1,"3,3":2,"5,1":3,"5,5":4,"6,1":5,"9,0":6,"9,5":7},"entries":[{"num":1,"dir":"down","row":0,"col":4,"answer":"ROOT","clue":"The part that anchors a plant in the soil.","teach":"Tiny hairs on this part take in water."},{"num":2,"dir":"across","row":3,"col":3,"answer":"STEM","clue":"The stalk that holds up leaves and flowers.","teach":"Water travels up it through little tubes."},{"num":2,"dir":"down","row":3,"col":3,"answer":"SOIL","clue":"Earth that holds water and nutrients for plants.","teach":"The OI sounds like the middle of coin."},{"num":3,"dir":"down","row":5,"col":1,"answer":"SPROUT","clue":"Start growing out of a seed.","teach":"The OU sounds like the middle of shout."},{"num":4,"dir":"down","row":5,"col":5,"answer":"PETAL","clue":"One of the colourful parts around the centre of a flower.","teach":"It sounds almost like the part you push on a bike."},{"num":5,"dir":"across","row":6,"col":1,"answer":"POLLEN","clue":"The yellow dust a bee might carry between flowers.","teach":"Some bees pack it into little baskets on their legs."},{"num":6,"dir":"across","row":9,"col":0,"answer":"BULB","clue":"A tulip grows from this onion-like store of food.","teach":"The first and last letters are the same."},{"num":7,"dir":"across","row":9,"col":5,"answer":"LEAF","clue":"A flat green part that catches sunlight.","teach":"To name more than one, change the final F to VES."}]},{"name":"All Aboard","emoji":"🚂","blurb":"Find your seat before departure.","level":"medium","rows":12,"cols":9,"cells":[[null,null,null,null,null,null,"S",null,null],[null,"B","R","I","D","G","E",null,null],[null,null,null,null,null,null,"A",null,null],[null,null,"W","H","I","S","T","L","E"],[null,null,null,null,null,"T",null,null,"N"],[null,null,null,null,null,"A",null,null,"G"],["T","I","C","K","E","T",null,null,"I"],["R",null,null,null,null,"I",null,null,"N"],["A",null,null,null,null,"O",null,null,"E"],["C",null,"T","U","N","N","E","L",null],["K",null,null,null,null,null,null,null,null],["S",null,null,null,null,null,null,null,null]],"numbers":{"0,6":1,"1,1":2,"3,2":3,"3,5":4,"3,8":5,"6,0":6,"9,2":7},"entries":[{"num":1,"dir":"down","row":0,"col":6,"answer":"SEAT","clue":"Find yours and sit down for the ride.","teach":"The EA sounds like the vowels in team."},{"num":2,"dir":"across","row":1,"col":1,"answer":"BRIDGE","clue":"This carries a railway over a river.","teach":"The final three letters make the sound at the end of badge."},{"num":3,"dir":"across","row":3,"col":2,"answer":"WHISTLE","clue":"A train driver blows this to signal a warning.","teach":"The T in the middle stays quiet."},{"num":4,"dir":"down","row":3,"col":5,"answer":"STATION","clue":"Where trains stop to pick up people.","teach":"The final four letters make a sound like shun."},{"num":5,"dir":"down","row":3,"col":8,"answer":"ENGINE","clue":"The part that provides power to pull the carriages.","teach":"The G sounds like a J before the I."},{"num":6,"dir":"across","row":6,"col":0,"answer":"TICKET","clue":"Show this paper or phone pass to prove you paid for the ride.","teach":"The middle CK comes after a short vowel."},{"num":6,"dir":"down","row":6,"col":0,"answer":"TRACKS","clue":"A train runs on these pairs of steel rails.","teach":"The last three letters are the same as in socks."},{"num":7,"dir":"across","row":9,"col":2,"answer":"TUNNEL","clue":"A route dug through a mountain.","teach":"Double N sits in the middle."}]},{"name":"Picture This","emoji":"🎨","blurb":"Try a few tools in the art room.","level":"medium","rows":12,"cols":9,"cells":[[null,null,null,"E",null,null,null,null,null],[null,"S","H","A","D","E",null,null,null],[null,null,null,"S",null,null,null,null,null],[null,null,null,"E",null,null,null,null,null],[null,"P","A","L","E","T","T","E",null],[null,"O",null,null,null,null,null,null,null],["B","R","U","S","H",null,null,null,null],[null,"T",null,"K",null,null,null,null,null],[null,"R",null,"E","R","A","S","E","R"],[null,"A",null,"T",null,null,null,null,null],[null,"I",null,"C","A","N","V","A","S"],[null,"T",null,"H",null,null,null,null,null]],"numbers":{"0,3":1,"1,1":2,"4,1":3,"6,0":4,"6,3":5,"8,3":6,"10,3":7},"entries":[{"num":1,"dir":"down","row":0,"col":3,"answer":"EASEL","clue":"A stand that holds a painting upright.","teach":"The first two letters make one long E sound."},{"num":2,"dir":"across","row":1,"col":1,"answer":"SHADE","clue":"A darker version of a colour, made by adding black paint.","teach":"The same word names the cool spot under a tree."},{"num":3,"dir":"across","row":4,"col":1,"answer":"PALETTE","clue":"The board an artist uses to mix colours.","teach":"A painter may slip a thumb through a hole in it."},{"num":3,"dir":"down","row":4,"col":1,"answer":"PORTRAIT","clue":"A picture of a person, often showing just the head and shoulders.","teach":"A self-___ shows the artist who made it."},{"num":4,"dir":"across","row":6,"col":0,"answer":"BRUSH","clue":"A tool with bristles that spread paint.","teach":"The final letters make the sound you hear at the start of shoe."},{"num":5,"dir":"down","row":6,"col":3,"answer":"SKETCH","clue":"A quick, rough drawing before the final picture.","teach":"The last three letters make one sound, just like in catch."},{"num":6,"dir":"across","row":8,"col":3,"answer":"ERASER","clue":"Rub this on a pencil mark to make it disappear.","teach":"A final R turns the action erase into the tool that does it."},{"num":7,"dir":"across","row":10,"col":3,"answer":"CANVAS","clue":"A strong cloth stretched over a frame for painting.","teach":"Its two syllables each contain an A."}]},{"name":"What Time Is It?","emoji":"⏰","blurb":"Read a clock and a calendar.","level":"medium","rows":9,"cols":8,"cells":[[null,null,"A",null,null,null,"Q",null],[null,null,"L",null,null,null,"U",null],[null,null,"A",null,"L","E","A","P"],[null,null,"R",null,null,null,"R",null],[null,null,"M","I","N","U","T","E"],[null,"W",null,null,"O",null,"E",null],[null,"E",null,null,"O",null,"R",null],["S","E","C","O","N","D",null,null],[null,"K",null,null,null,null,null,null]],"numbers":{"0,2":1,"0,6":2,"2,4":3,"4,2":4,"4,4":5,"5,1":6,"7,0":7},"entries":[{"num":1,"dir":"down","row":0,"col":2,"answer":"ALARM","clue":"Set this to ring when you need to wake up.","teach":"The last three letters name the body part between a shoulder and a hand."},{"num":2,"dir":"down","row":0,"col":6,"answer":"QUARTER","clue":"Fifteen minutes is this fraction of an hour.","teach":"Split a whole into four equal pieces and take one."},{"num":3,"dir":"across","row":2,"col":4,"answer":"LEAP","clue":"February has 29 days in a ___ year.","teach":"This word also means to jump."},{"num":4,"dir":"across","row":4,"col":2,"answer":"MINUTE","clue":"There are sixty of these in an hour. Name just one.","teach":"The same spelling can mean tiny if you say it differently."},{"num":5,"dir":"down","row":4,"col":4,"answer":"NOON","clue":"Twelve o'clock in the middle of the day.","teach":"It reads the same backwards."},{"num":6,"dir":"down","row":5,"col":1,"answer":"WEEK","clue":"Seven days make one of these.","teach":"It sounds like the opposite of strong."},{"num":7,"dir":"across","row":7,"col":0,"answer":"SECOND","clue":"One tick of a clock, or the place just after first.","teach":"Count sixty of these to reach one minute."}]},{"name":"Treehouse Crew","emoji":"🛠️","blurb":"Measure twice and build together.","level":"medium","rows":8,"cols":7,"cells":[[null,"L",null,null,null,null,null],["H","A","M","M","E","R",null],[null,"D",null,null,null,null,null],[null,"D",null,null,"P",null,"S"],["L","E","V","E","L",null,"C"],[null,"R",null,null,"A",null,"R"],[null,null,"H","I","N","G","E"],[null,null,null,null,"K",null,"W"]],"numbers":{"0,1":1,"1,0":2,"3,4":3,"3,6":4,"4,0":5,"6,2":6},"entries":[{"num":1,"dir":"down","row":0,"col":1,"answer":"LADDER","clue":"Climb its rungs to reach the treehouse.","teach":"It has double D in the middle."},{"num":2,"dir":"across","row":1,"col":0,"answer":"HAMMER","clue":"The tool you swing to drive a nail.","teach":"A claw on the back can pull nails out."},{"num":3,"dir":"down","row":3,"col":4,"answer":"PLANK","clue":"One long, flat piece of wood in the floor.","teach":"The final sound matches the end of bank."},{"num":4,"dir":"down","row":3,"col":6,"answer":"SCREW","clue":"A metal fastener that turns as it goes into wood.","teach":"A spiral ridge called a thread helps it grip."},{"num":5,"dir":"across","row":4,"col":0,"answer":"LEVEL","clue":"A tool with a bubble that checks whether a shelf is flat.","teach":"This word reads the same both ways."},{"num":6,"dir":"across","row":6,"col":2,"answer":"HINGE","clue":"This joint lets a trapdoor swing open.","teach":"The G sounds like J before the final E."}]},{"name":"Snack Fractions","emoji":"🍉","blurb":"Divide a snack and share it fairly.","level":"medium","rows":10,"cols":7,"cells":[[null,null,"S","P","L","I","T"],[null,null,null,"A",null,null,null],["S","H","A","R","E",null,null],["I",null,null,"T",null,null,null],["X",null,"E",null,null,null,null],["T","H","I","R","D",null,null],["H",null,"G",null,null,null,null],[null,"W","H","O","L","E",null],[null,null,"T",null,null,null,null],[null,null,"H","A","L","F",null]],"numbers":{"0,2":1,"0,3":2,"2,0":3,"4,2":4,"5,0":5,"7,1":6,"9,2":7},"entries":[{"num":1,"dir":"across","row":0,"col":2,"answer":"SPLIT","clue":"Divide a snack into parts, or a dessert made with a banana.","teach":"It starts with the same three sounds as splash."},{"num":2,"dir":"down","row":0,"col":3,"answer":"PART","clue":"A piece of something bigger.","teach":"This word is hidden at the start of partner."},{"num":3,"dir":"across","row":2,"col":0,"answer":"SHARE","clue":"Give some of your snack to a friend.","teach":"The last three letters spell a word that goes with 'you'."},{"num":3,"dir":"down","row":2,"col":0,"answer":"SIXTH","clue":"One piece when six people share a melon equally.","teach":"Add TH to the number of pieces."},{"num":4,"dir":"down","row":4,"col":2,"answer":"EIGHTH","clue":"One piece of a pizza cut into eight equal slices.","teach":"Keep the T at the end of eight and add just one letter."},{"num":5,"dir":"across","row":5,"col":0,"answer":"THIRD","clue":"One out of three equal pieces.","teach":"Think of the place just after second."},{"num":6,"dir":"across","row":7,"col":1,"answer":"WHOLE","clue":"What you have if nobody takes a piece away.","teach":"It sounds like a gap in the ground."},{"num":7,"dir":"across","row":9,"col":2,"answer":"HALF","clue":"One piece when two friends split a sandwich equally.","teach":"The L is silent. For two pieces change the F to VES."}]},{"name":"At the Library","emoji":"📚","blurb":"Track down a favourite story.","level":"medium","rows":11,"cols":10,"cells":[[null,null,null,null,null,"R",null,null,null,null],[null,null,"C","O","V","E","R",null,null,"B"],[null,null,null,null,null,"T",null,"C",null,"O"],[null,null,null,null,"A","U","T","H","O","R"],[null,null,null,null,null,"R",null,"A",null,"R"],[null,null,null,null,null,"N",null,"P",null,"O"],[null,null,null,null,"T",null,null,"T",null,"W"],[null,null,null,null,"I","N","D","E","X",null],[null,null,null,null,"T",null,null,"R",null,null],[null,null,null,null,"L",null,null,null,null,null],["S","P","I","N","E",null,null,null,null,null]],"numbers":{"0,5":1,"1,2":2,"1,9":3,"2,7":4,"3,4":5,"6,4":6,"7,4":7,"10,0":8},"entries":[{"num":1,"dir":"down","row":0,"col":5,"answer":"RETURN","clue":"Bring a borrowed book back.","teach":"The prefix RE can mean back or again."},{"num":2,"dir":"across","row":1,"col":2,"answer":"COVER","clue":"The outside of a book that protects its pages.","teach":"A hard one and a soft one can hold the very same story."},{"num":3,"dir":"down","row":1,"col":9,"answer":"BORROW","clue":"Take a book home and promise to bring it back.","teach":"The library lends and the reader does this."},{"num":4,"dir":"down","row":2,"col":7,"answer":"CHAPTER","clue":"A numbered section of a longer story.","teach":"The first two letters make the sound at the start of chair."},{"num":5,"dir":"across","row":3,"col":4,"answer":"AUTHOR","clue":"The person who wrote a book.","teach":"The letters AU make the opening sound of autumn."},{"num":6,"dir":"down","row":6,"col":4,"answer":"TITLE","clue":"The name on the front of a book.","teach":"The first vowel is long, like the I in time."},{"num":7,"dir":"across","row":7,"col":4,"answer":"INDEX","clue":"An alphabetical list at the back that points to page numbers.","teach":"Its final letter stands for ten in Roman numerals."},{"num":8,"dir":"across","row":10,"col":0,"answer":"SPINE","clue":"The narrow edge you see when a book sits on a shelf.","teach":"A backbone has this name too."}]},{"name":"Down the River","emoji":"🛶","blurb":"Pack for a canoe trip.","level":"medium","rows":8,"cols":10,"cells":[[null,"C","A","N","O","E",null,null,null,null],[null,"U",null,null,null,null,null,null,null,null],[null,"R","A","P","I","D","S",null,null,null],[null,"R",null,"A",null,null,"T",null,null,null],["B","E","N","D",null,null,"R",null,null,"B"],[null,"N",null,"D",null,"D","E","L","T","A"],[null,"T",null,"L",null,null,"A",null,null,"N"],[null,null,null,"E",null,null,"M",null,null,"K"]],"numbers":{"0,1":1,"2,1":2,"2,3":3,"2,6":4,"4,0":5,"4,9":6,"5,5":7},"entries":[{"num":1,"dir":"across","row":0,"col":1,"answer":"CANOE","clue":"A narrow open boat you move with single-bladed paddles.","teach":"The final OE makes an oo sound here."},{"num":1,"dir":"down","row":0,"col":1,"answer":"CURRENT","clue":"The flow of water that carries a boat along.","teach":"This can also mean happening now."},{"num":2,"dir":"across","row":2,"col":1,"answer":"RAPIDS","clue":"A stretch of fast, rough water over rocks.","teach":"Take a word for speedy and add S."},{"num":3,"dir":"down","row":2,"col":3,"answer":"PADDLE","clue":"Dip its wide blade into the water to move a boat.","teach":"A double D sits in the middle."},{"num":4,"dir":"down","row":2,"col":6,"answer":"STREAM","clue":"A small ribbon of running water, often called a brook.","teach":"The first three letters are the same as in street."},{"num":5,"dir":"across","row":4,"col":0,"answer":"BEND","clue":"A turn in the river.","teach":"The same word tells what to do with your knees when you squat."},{"num":6,"dir":"down","row":4,"col":9,"answer":"BANK","clue":"The land right along the side of a river.","teach":"It is also a place to keep money."},{"num":7,"dir":"across","row":5,"col":5,"answer":"DELTA","clue":"A fan of land made from mud and sand where a river meets the sea.","teach":"The capital Greek letter with this name looks like a triangle."}]},{"name":"Sound Twins","emoji":"👂","blurb":"Each answer has a twin you can hear.","level":"tricky","rows":10,"cols":9,"cells":[[null,null,null,"F",null,null,null,null,null],[null,null,null,"L",null,"K",null,null,null],[null,"M",null,"O",null,"N",null,null,null],[null,"A",null,"W","E","I","G","H","T"],[null,"L",null,"E",null,"G",null,null,null],["P","E","A","R",null,"H",null,null,"B"],[null,null,null,null,"S","T","A","I","R"],[null,null,null,null,null,null,null,null,"E"],[null,null,null,null,null,null,null,null,"A"],[null,null,null,null,null,null,null,null,"K"]],"numbers":{"0,3":1,"1,5":2,"2,1":3,"3,3":4,"5,0":5,"5,8":6,"6,4":7},"entries":[{"num":1,"dir":"down","row":0,"col":3,"answer":"FLOWER","clue":"A bloom that sounds like something you bake with.","teach":"The verb means to blossom."},{"num":2,"dir":"down","row":1,"col":5,"answer":"KNIGHT","clue":"An armoured warrior who sounds like the time after sunset.","teach":"The K and the GH stay silent."},{"num":3,"dir":"down","row":2,"col":1,"answer":"MALE","clue":"A boy or man, sounding like a delivery of letters.","teach":"It rhymes with tale."},{"num":4,"dir":"across","row":3,"col":3,"answer":"WEIGHT","clue":"How heavy something is, sounding like a request to be patient.","teach":"The EIGH makes the long A sound you hear in eight."},{"num":5,"dir":"across","row":5,"col":0,"answer":"PEAR","clue":"A fruit that sounds like two matching things.","teach":"It ends with the same letters as bear."},{"num":6,"dir":"down","row":5,"col":8,"answer":"BREAK","clue":"To crack, sounding like the device that stops a bike.","teach":"The two vowels sound the same as in steak."},{"num":7,"dir":"across","row":6,"col":4,"answer":"STAIR","clue":"One step that sounds like a long look.","teach":"The AI spelling also appears in chair."}]},{"name":"Butterfly Life Cycle","emoji":"🦋","blurb":"Trace a remarkable change.","level":"tricky","rows":13,"cols":7,"cells":[[null,null,"H","A","T","C","H"],[null,null,null,"D",null,null,null],[null,null,null,"U",null,null,null],[null,null,null,"L",null,null,null],["N","E","C","T","A","R",null],[null,null,"H",null,null,null,null],["L","A","R","V","A",null,null],[null,null,"Y",null,"N",null,null],[null,null,"S",null,"T",null,null],["S","C","A","L","E","S",null],[null,null,"L",null,"N",null,null],[null,null,"I",null,"N",null,null],[null,null,"S",null,"A",null,null]],"numbers":{"0,2":1,"0,3":2,"4,0":3,"4,2":4,"6,0":5,"6,4":6,"9,0":7},"entries":[{"num":1,"dir":"across","row":0,"col":2,"answer":"HATCH","clue":"To emerge from an egg.","teach":"The last three letters make the same sound as in scratch."},{"num":2,"dir":"down","row":0,"col":3,"answer":"ADULT","clue":"The final stage of a butterfly's life cycle.","teach":"In this stage a butterfly can reproduce."},{"num":3,"dir":"across","row":4,"col":0,"answer":"NECTAR","clue":"A sweet liquid made by flowers to attract visitors.","teach":"It supplies energy to many adult butterflies."},{"num":4,"dir":"down","row":4,"col":2,"answer":"CHRYSALIS","clue":"A butterfly pupa with a tough outer covering.","teach":"Its name starts with the same Greek root for gold as chrysanthemum."},{"num":5,"dir":"across","row":6,"col":0,"answer":"LARVA","clue":"A caterpillar is a butterfly at this life stage.","teach":"The plural often adds E, just as antenna can become antennae."},{"num":6,"dir":"down","row":6,"col":4,"answer":"ANTENNA","clue":"One of two feelers on a butterfly's head.","teach":"Some insects use these to smell food from far away."},{"num":7,"dir":"across","row":9,"col":0,"answer":"SCALES","clue":"Tiny overlapping plates that give butterfly wings their colours.","teach":"Fish have outer plates with this name too."}]},{"name":"On the Chessboard","emoji":"♟️","blurb":"Think one move ahead.","level":"tricky","rows":12,"cols":7,"cells":[[null,"B","I","S","H","O","P"],[null,null,null,"T",null,null,null],[null,null,"P","A","W","N",null],[null,null,null,"L",null,null,null],[null,"C","H","E","C","K",null],[null,null,null,"M",null,null,null],[null,null,"R","A","N","K",null],[null,null,null,"T",null,null,null],["F","I","L","E",null,null,null],["O",null,null,null,null,null,null],["R","O","O","K",null,null,null],["K",null,null,null,null,null,null]],"numbers":{"0,1":1,"0,3":2,"2,2":3,"4,1":4,"6,2":5,"8,0":6,"10,0":7},"entries":[{"num":1,"dir":"across","row":0,"col":1,"answer":"BISHOP","clue":"This piece can cross the whole board but stays on one colour and moves diagonally.","teach":"The name is also a title in a church."},{"num":2,"dir":"down","row":0,"col":3,"answer":"STALEMATE","clue":"A draw when the player to move has no legal move and the king is safe.","teach":"The second half of this word can mean a friend."},{"num":3,"dir":"across","row":2,"col":2,"answer":"PAWN","clue":"The only piece that can turn into a queen when it reaches the far side.","teach":"Each player starts with eight of these."},{"num":4,"dir":"across","row":4,"col":1,"answer":"CHECK","clue":"An attack on the king that must be answered.","teach":"The king has to escape the threat, even if another piece has to help."},{"num":5,"dir":"across","row":6,"col":2,"answer":"RANK","clue":"One of the eight numbered rows of squares.","teach":"The word can also describe your place on a leaderboard."},{"num":6,"dir":"across","row":8,"col":0,"answer":"FILE","clue":"A vertical column of squares, labelled by a letter.","teach":"Its partner runs sideways and has a number."},{"num":6,"dir":"down","row":8,"col":0,"answer":"FORK","clue":"One piece attacks two targets in this tactic.","teach":"Look for a word that also belongs at the dinner table."},{"num":7,"dir":"across","row":10,"col":0,"answer":"ROOK","clue":"A corner piece that never moves diagonally.","teach":"This is also the name of a bird in the crow family."}]},{"name":"Deep in the Rainforest","emoji":"🌴","blurb":"Explore the layers of a tropical forest.","level":"tricky","rows":9,"cols":8,"cells":[[null,null,null,null,null,"S",null,"H"],[null,null,null,null,null,"L",null,"U"],[null,null,null,null,null,"O",null,"M"],[null,null,"T",null,null,"T",null,"I"],[null,null,"O","R","C","H","I","D"],[null,null,"U",null,null,null,null,null],[null,null,"C","A","N","O","P","Y"],[null,null,"A",null,null,null,null,null],["V","I","N","E",null,null,null,null]],"numbers":{"0,5":1,"0,7":2,"3,2":3,"4,2":4,"6,2":5,"8,0":6},"entries":[{"num":1,"dir":"down","row":0,"col":5,"answer":"SLOTH","clue":"A mammal that hangs upside down and moves very slowly.","teach":"Algae can grow in its fur and help it blend in."},{"num":2,"dir":"down","row":0,"col":7,"answer":"HUMID","clue":"Describes air with a lot of water vapour in it.","teach":"Think about how the air feels after a hot shower."},{"num":3,"dir":"down","row":3,"col":2,"answer":"TOUCAN","clue":"A tropical bird with an enormous, brightly coloured bill.","teach":"Its large bill helps it release heat."},{"num":4,"dir":"across","row":4,"col":2,"answer":"ORCHID","clue":"A flowering plant with many species that grow on tree branches.","teach":"The CH sounds like the one in school."},{"num":5,"dir":"across","row":6,"col":2,"answer":"CANOPY","clue":"The leafy roof formed by treetops.","teach":"A cloth covering over a bed has the same name."},{"num":6,"dir":"across","row":8,"col":0,"answer":"VINE","clue":"A climbing plant that winds up a trunk.","teach":"A woody tropical one is called a liana."}]},{"name":"Theatre Night","emoji":"🎭","blurb":"Go behind the curtain.","level":"tricky","rows":12,"cols":8,"cells":[[null,"C",null,null,null,null,null,null],[null,"O",null,"P",null,null,null,null],[null,"S","C","R","I","P","T",null],[null,"T",null,"O",null,null,null,null],[null,"U",null,"P",null,null,null,"S"],[null,"M",null,null,"B",null,null,"C"],["R","E","H","E","A","R","S","E"],[null,null,null,null,"L",null,null,"N"],[null,null,"E","N","C","O","R","E"],[null,null,null,null,"O",null,null,null],[null,null,null,null,"N",null,null,null],[null,null,null,null,"Y",null,null,null]],"numbers":{"0,1":1,"1,3":2,"2,1":3,"4,7":4,"5,4":5,"6,0":6,"8,2":7},"entries":[{"num":1,"dir":"down","row":0,"col":1,"answer":"COSTUME","clue":"Clothing that helps an actor become a character.","teach":"The U makes a long sound before the final silent E."},{"num":2,"dir":"down","row":1,"col":3,"answer":"PROP","clue":"An object an actor handles onstage, like a pretend phone.","teach":"The word is short for property."},{"num":3,"dir":"across","row":2,"col":1,"answer":"SCRIPT","clue":"The written words and directions for a play.","teach":"The Latin root for writing also appears in describe."},{"num":4,"dir":"down","row":4,"col":7,"answer":"SCENE","clue":"Part of a play usually set in one place and time.","teach":"It sounds like the last word in 'I have seen'."},{"num":5,"dir":"down","row":5,"col":4,"answer":"BALCONY","clue":"The raised area of seats above the main floor.","teach":"A platform outside an upstairs room can share the name."},{"num":6,"dir":"across","row":6,"col":0,"answer":"REHEARSE","clue":"Practise a play before opening night.","teach":"The word hear hides inside it."},{"num":7,"dir":"across","row":8,"col":2,"answer":"ENCORE","clue":"An extra performance after the audience calls for more.","teach":"The French word means again."}]},{"name":"The Poetry Workshop","emoji":"🪶","blurb":"Listen to how a poem works.","level":"tricky","rows":12,"cols":8,"cells":[[null,null,null,"V","E","R","S","E"],[null,null,null,null,null,"H",null,null],[null,null,null,null,null,"Y",null,null],[null,null,null,null,null,"M",null,null],["S","I","M","I","L","E",null,null],["T",null,"E",null,null,null,null,null],["A",null,"T",null,null,null,null,null],["N",null,"A",null,null,null,null,null],["Z",null,"P",null,null,null,null,null],["A",null,"H","A","I","K","U",null],[null,null,"O",null,null,null,null,null],[null,null,"R","H","Y","T","H","M"]],"numbers":{"0,3":1,"0,5":2,"4,0":3,"4,2":4,"9,2":5,"11,2":6},"entries":[{"num":1,"dir":"across","row":0,"col":3,"answer":"VERSE","clue":"One section of a song between choruses, or poetry in general.","teach":"The word came from a Latin word for a turn or line."},{"num":2,"dir":"down","row":0,"col":5,"answer":"RHYME","clue":"What cat and hat do at the ends of two lines.","teach":"A quiet H follows the R, and Y makes the vowel sound."},{"num":3,"dir":"across","row":4,"col":0,"answer":"SIMILE","clue":"A comparison using like or as, as in 'quick as a flash'.","teach":"Say three syllables and let the last letter sound like E."},{"num":3,"dir":"down","row":4,"col":0,"answer":"STANZA","clue":"A group of lines set apart like a paragraph in a poem.","teach":"It comes from the Italian word for a room."},{"num":4,"dir":"down","row":4,"col":2,"answer":"METAPHOR","clue":"Calling the moon a silver coin is this kind of comparison.","teach":"The PH together sound like F."},{"num":5,"dir":"across","row":9,"col":2,"answer":"HAIKU","clue":"A short Japanese poetry form often taught in English as five, seven, five.","teach":"The numbers in that classroom pattern count syllables."},{"num":6,"dir":"across","row":11,"col":2,"answer":"RHYTHM","clue":"The pattern of strong and weak beats when you read aloud.","teach":"This word uses Y instead of any of the five usual vowel letters."}]},{"name":"Beneath a Volcano","emoji":"🌋","blurb":"Travel from the mantle to the summit.","level":"tricky","rows":9,"cols":9,"cells":[["E",null,"M",null,null,null,null,null,null],["R",null,"A",null,null,null,null,"B",null],["U",null,"G",null,null,null,null,"A",null],["P","U","M","I","C","E",null,"S",null],["T",null,"A",null,"R",null,null,"A",null],[null,null,null,"M","A","N","T","L","E"],[null,null,null,null,"T",null,null,"T",null],[null,null,null,"V","E","N","T",null,null],[null,null,null,null,"R",null,null,null,null]],"numbers":{"0,0":1,"0,2":2,"1,7":3,"3,0":4,"3,4":5,"5,3":6,"7,3":7},"entries":[{"num":1,"dir":"down","row":0,"col":0,"answer":"ERUPT","clue":"Burst out, as ash and gas might do from a volcano.","teach":"Its root means to break, just like in interrupt."},{"num":2,"dir":"down","row":0,"col":2,"answer":"MAGMA","clue":"Melted rock while it is still underground.","teach":"Once it reaches the surface it has a new name, lava."},{"num":3,"dir":"down","row":1,"col":7,"answer":"BASALT","clue":"A dark volcanic rock that makes up much of the ocean floor.","teach":"When a thick flow cools it can crack into six-sided columns."},{"num":4,"dir":"across","row":3,"col":0,"answer":"PUMICE","clue":"A volcanic rock full of tiny holes that can float on water.","teach":"Trapped gas bubbles make it unusually light."},{"num":5,"dir":"down","row":3,"col":4,"answer":"CRATER","clue":"A bowl-shaped hollow around a volcanic opening.","teach":"An impact from space can leave one too."},{"num":6,"dir":"across","row":5,"col":3,"answer":"MANTLE","clue":"The thick layer of Earth just below its crust.","teach":"Most of this layer is solid rock that flows very slowly."},{"num":7,"dir":"across","row":7,"col":3,"answer":"VENT","clue":"An opening through which volcanic gas escapes.","teach":"In a house it lets air move between spaces."}]},{"name":"Play With Prefixes","emoji":"🧩","blurb":"Change the start to change the meaning.","level":"tricky","rows":13,"cols":8,"cells":[["U","N","L","O","C","K",null,null],[null,"O",null,null,null,null,null,null],[null,"N",null,null,null,null,null,null],[null,"S","U","B","W","A","Y",null],[null,"T",null,null,null,null,null,null],[null,"O",null,"R",null,"D",null,null],[null,"P","R","E","V","I","E","W"],[null,null,null,"W",null,"S",null,null],["M","I","S","R","E","A","D",null],[null,null,null,"I",null,"G",null,null],[null,null,null,"T",null,"R",null,null],[null,null,null,"E",null,"E",null,null],[null,null,null,null,null,"E",null,null]],"numbers":{"0,0":1,"0,1":2,"3,1":3,"5,3":4,"5,5":5,"6,1":6,"8,0":7},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"UNLOCK","clue":"Use a key to undo what keeps a door shut.","teach":"UN can reverse what a verb does."},{"num":2,"dir":"down","row":0,"col":1,"answer":"NONSTOP","clue":"Continuing without a single break. Use one word.","teach":"NON means without, as in nonfat."},{"num":3,"dir":"across","row":3,"col":1,"answer":"SUBWAY","clue":"An underground railway in New York City.","teach":"SUB means under, as in submarine."},{"num":4,"dir":"down","row":5,"col":3,"answer":"REWRITE","clue":"Put a story into words all over again.","teach":"RE means again. Keep the silent W."},{"num":5,"dir":"down","row":5,"col":5,"answer":"DISAGREE","clue":"Hold a different opinion from someone.","teach":"DIS can turn a verb into its opposite."},{"num":6,"dir":"across","row":6,"col":1,"answer":"PREVIEW","clue":"A sneak peek before the full show.","teach":"PRE means before, as in preheat."},{"num":7,"dir":"across","row":8,"col":0,"answer":"MISREAD","clue":"Get the wrong meaning from a written sentence.","teach":"MIS means wrongly. The past tense is spelled exactly the same."}]},{"name":"The Map Room","emoji":"🧭","blurb":"Read between the contour lines.","level":"grown-up","rows":12,"cols":8,"cells":[[null,null,"C",null,null,null,null,null],[null,null,"O",null,"L",null,null,null],[null,"I","N","S","E","T",null,null],["A",null,"T",null,"G",null,null,null],["Z",null,"O",null,"E",null,null,null],["I",null,"U",null,"N",null,null,null],["M","E","R","I","D","I","A","N"],["U",null,null,"S",null,null,null,null],["T",null,null,"O",null,null,null,null],["H",null,null,"B",null,null,null,null],[null,"S","C","A","L","E",null,null],[null,null,null,"R",null,null,null,null]],"numbers":{"0,2":1,"1,4":2,"2,1":3,"3,0":4,"6,0":5,"6,3":6,"10,1":7},"entries":[{"num":1,"dir":"down","row":0,"col":2,"answer":"CONTOUR","clue":"A line joining points of equal elevation on a map.","teach":"Where these lines crowd together the slope is steep."},{"num":2,"dir":"down","row":1,"col":4,"answer":"LEGEND","clue":"A map's guide to the meaning of symbols.","teach":"The word also names a story passed down for generations."},{"num":3,"dir":"across","row":2,"col":1,"answer":"INSET","clue":"A small map within a larger one, often showing extra detail.","teach":"A close view of a city centre might appear in a corner."},{"num":4,"dir":"down","row":3,"col":0,"answer":"AZIMUTH","clue":"A bearing expressed as an angle clockwise from north.","teach":"Due east gives a reading of 90 degrees."},{"num":5,"dir":"across","row":6,"col":0,"answer":"MERIDIAN","clue":"A line of longitude passing through both poles.","teach":"Greenwich lies on the famous prime one."},{"num":6,"dir":"down","row":6,"col":3,"answer":"ISOBAR","clue":"A weather map line connecting points of equal air pressure.","teach":"Its first three letters come from Greek for equal."},{"num":7,"dir":"across","row":10,"col":1,"answer":"SCALE","clue":"The ratio between a distance on paper and the distance on the ground.","teach":"At 1 to 50,000 a centimetre represents half a kilometre."}]},{"name":"The Orchestra Pit","emoji":"🎻","blurb":"Read a conductor's score.","level":"grown-up","rows":12,"cols":7,"cells":[[null,null,null,"T",null,null,null],[null,"U","N","I","S","O","N"],[null,null,null,"M",null,null,null],[null,null,"O","B","O","E",null],[null,null,null,"R",null,null,null],[null,"C","L","E","F",null,null],[null,"A",null,null,null,"C",null],["A","D","A","G","I","O",null],[null,"E",null,null,null,"D",null],[null,"N",null,null,null,"A",null],[null,"Z",null,null,null,null,null],[null,"A",null,null,null,null,null]],"numbers":{"0,3":1,"1,1":2,"3,2":3,"5,1":4,"6,5":5,"7,0":6},"entries":[{"num":1,"dir":"down","row":0,"col":3,"answer":"TIMBRE","clue":"The quality that distinguishes a flute from a violin on the same pitch.","teach":"It sounds roughly like TAM-ber, with a French spelling."},{"num":2,"dir":"across","row":1,"col":1,"answer":"UNISON","clue":"Several voices singing exactly the same pitch together.","teach":"The prefix means one, as it does in unicycle."},{"num":3,"dir":"across","row":3,"col":2,"answer":"OBOE","clue":"The double-reed woodwind that usually gives the orchestra its tuning A.","teach":"Three of the four letters are vowels."},{"num":4,"dir":"across","row":5,"col":1,"answer":"CLEF","clue":"A symbol fixing pitch names to the lines of a staff.","teach":"The treble one curls around the line for G."},{"num":4,"dir":"down","row":5,"col":1,"answer":"CADENZA","clue":"A soloist's chance to show off, often near the end of a concerto movement.","teach":"The orchestra often falls silent here."},{"num":5,"dir":"down","row":6,"col":5,"answer":"CODA","clue":"A closing section added to round off a musical movement.","teach":"Its Italian name means tail."},{"num":6,"dir":"across","row":7,"col":0,"answer":"ADAGIO","clue":"A tempo marking for slow, leisurely playing.","teach":"The Italian expression suggests being at ease."}]},{"name":"Kitchen Chemistry","emoji":"🧪","blurb":"Find the science in a mixing bowl.","level":"grown-up","rows":11,"cols":8,"cells":[[null,null,null,null,null,null,null,"P"],[null,null,null,"B","R","I","N","E"],[null,null,null,null,null,null,null,"C"],[null,"F","E","R","M","E","N","T"],[null,null,"M",null,null,null,null,"I"],["G","L","U","T","E","N",null,"N"],[null,null,"L",null,null,null,null,null],[null,null,"S","T","A","R","C","H"],[null,null,"I",null,"C",null,null,null],[null,null,"O",null,"I",null,null,null],[null,null,"N",null,"D",null,null,null]],"numbers":{"0,7":1,"1,3":2,"3,1":3,"3,2":4,"5,0":5,"7,2":6,"7,4":7},"entries":[{"num":1,"dir":"down","row":0,"col":7,"answer":"PECTIN","clue":"The fruit fibre that helps jam set.","teach":"Apple skins and citrus peels are especially rich in it."},{"num":2,"dir":"across","row":1,"col":3,"answer":"BRINE","clue":"A solution of salt in water used for pickling.","teach":"Its name can also refer to the salty sea."},{"num":3,"dir":"across","row":3,"col":1,"answer":"FERMENT","clue":"Transform sugars using microbes, as when milk becomes yoghurt.","teach":"Bacteria in yoghurt turn lactose into lactic acid."},{"num":4,"dir":"down","row":3,"col":2,"answer":"EMULSION","clue":"Droplets of one liquid dispersed in another, as in mayonnaise.","teach":"Oil and water can stay mixed with help from egg yolk."},{"num":5,"dir":"across","row":5,"col":0,"answer":"GLUTEN","clue":"The elastic protein network in kneaded wheat dough.","teach":"Trapped bubbles stretch it as the loaf rises."},{"num":6,"dir":"across","row":7,"col":2,"answer":"STARCH","clue":"A plant carbohydrate used to thicken sauces when heated in water.","teach":"Corn and potatoes are common sources."},{"num":7,"dir":"down","row":7,"col":4,"answer":"ACID","clue":"A substance below neutral on the pH scale in water.","teach":"Lemon juice contains a citric one."}]},{"name":"Letters Rearranged","emoji":"🔀","blurb":"Scramble the capital letters in each clue.","level":"grown-up","rows":12,"cols":8,"cells":[["S","I","L","E","N","T",null,null],["T",null,null,null,null,null,null,null],["R","E","S","C","U","E",null,null],["E",null,null,"I",null,null,null,null],["S",null,"I","N","L","E","T","S"],["S",null,null,"E",null,null,null,null],["E",null,null,"M",null,null,"R",null],["D",null,"D","A","N","G","E","R"],[null,null,null,null,null,null,"P",null],[null,null,null,null,null,null,"L",null],[null,null,null,null,null,null,"A",null],[null,null,null,null,null,null,"Y",null]],"numbers":{"0,0":1,"2,0":2,"2,3":3,"4,2":4,"6,6":5,"7,2":6},"entries":[{"num":1,"dir":"across","row":0,"col":0,"answer":"SILENT","clue":"LISTEN without making a sound.","teach":"Rearrange all six letters to describe a noiseless room."},{"num":1,"dir":"down","row":0,"col":0,"answer":"STRESSED","clue":"How you might feel if the DESSERTS ran out at a party.","teach":"Read the capital letters in reverse order."},{"num":2,"dir":"across","row":2,"col":0,"answer":"RESCUE","clue":"Save a climber who forgot to SECURE a rope.","teach":"Add R to the answer to name the person who saves the day."},{"num":3,"dir":"down","row":2,"col":3,"answer":"CINEMA","clue":"A place to watch a film about an ICEMAN.","teach":"The first two syllables sound like the start of cinnamon."},{"num":4,"dir":"across","row":4,"col":2,"answer":"INLETS","clue":"Narrow arms of the sea sparkling like TINSEL.","teach":"The singular ends with a word that means allow."},{"num":5,"dir":"down","row":6,"col":6,"answer":"REPLAY","clue":"Watch that PLAYER score again in slow motion.","teach":"The prefix RE means again."},{"num":6,"dir":"across","row":7,"col":2,"answer":"DANGER","clue":"What a thorny GARDEN might pose to bare feet.","teach":"The G has the sound of J before E."}]},{"name":"Books Before Screens","emoji":"📜","blurb":"Explore a rare book collection.","level":"grown-up","rows":13,"cols":7,"cells":[[null,"R",null,null,null,null,null],[null,"E","R","R","A","T","A"],[null,"C",null,null,null,null,null],[null,"T",null,null,null,null,null],["F","O","L","I","O",null,null],[null,null,null,"M",null,"G",null],[null,null,null,"P",null,"L",null],[null,"V","E","R","S","O",null],[null,"E",null,"I",null,"S",null],[null,"L",null,"N",null,"S",null],[null,"L",null,"T",null,null,null],[null,"U",null,null,null,null,null],[null,"M",null,null,null,null,null]],"numbers":{"0,1":1,"1,1":2,"4,0":3,"4,3":4,"5,5":5,"7,1":6},"entries":[{"num":1,"dir":"down","row":0,"col":1,"answer":"RECTO","clue":"The front of a leaf, usually a right-hand page in an English book.","teach":"Its name comes from a Latin word for right."},{"num":2,"dir":"across","row":1,"col":1,"answer":"ERRATA","clue":"A list of corrections to printing mistakes.","teach":"The singular Latin form ends in UM."},{"num":3,"dir":"across","row":4,"col":0,"answer":"FOLIO","clue":"A sheet folded once to make two leaves, or a book made this way.","teach":"Its Latin root means leaf."},{"num":4,"dir":"down","row":4,"col":3,"answer":"IMPRINT","clue":"The publisher's brand name under which a book appears.","teach":"A large publishing house can have many of these."},{"num":5,"dir":"down","row":5,"col":5,"answer":"GLOSS","clue":"A brief explanation of a difficult word in a margin.","teach":"A collection of these notes gives its name to a glossary."},{"num":6,"dir":"across","row":7,"col":1,"answer":"VERSO","clue":"The back of a leaf in a book, often bearing an even page number.","teach":"It shares a Latin root with reverse."},{"num":6,"dir":"down","row":7,"col":1,"answer":"VELLUM","clue":"A writing surface traditionally made from calfskin.","teach":"A fine variety of parchment, often used for manuscripts."}]},{"name":"Where the Water Goes","emoji":"💧","blurb":"Follow water through landscapes.","level":"grown-up","rows":9,"cols":10,"cells":[[null,null,null,null,"L","A","G","O","O","N"],[null,null,null,"I",null,"Q",null,null,null,null],[null,null,"E","S","T","U","A","R","Y",null],[null,null,null,"T",null,"I",null,null,null,null],[null,null,null,"H",null,"F","J","O","R","D"],[null,null,null,"M",null,"E",null,"X",null,null],[null,null,null,"U",null,"R",null,"B",null,null],["K","A","R","S","T",null,null,"O",null,null],[null,null,null,null,null,null,null,"W",null,null]],"numbers":{"0,4":1,"0,5":2,"1,3":3,"2,2":4,"4,5":5,"4,7":6,"7,0":7},"entries":[{"num":1,"dir":"across","row":0,"col":4,"answer":"LAGOON","clue":"A shallow body of water separated from the sea by a reef or sandbar.","teach":"Its double vowel comes just before the last letter."},{"num":2,"dir":"down","row":0,"col":5,"answer":"AQUIFER","clue":"A layer of permeable rock or sediment that stores and transmits groundwater.","teach":"A well can draw water from one of these."},{"num":3,"dir":"down","row":1,"col":3,"answer":"ISTHMUS","clue":"A narrow strip of land linking two larger land masses.","teach":"Panama is a famous example."},{"num":4,"dir":"across","row":2,"col":2,"answer":"ESTUARY","clue":"A tidal river mouth where fresh and salt water mix.","teach":"The mixed water is called brackish."},{"num":5,"dir":"across","row":4,"col":5,"answer":"FJORD","clue":"A deep sea inlet carved by a glacier.","teach":"Its first two letters come together in this Norwegian loanword."},{"num":6,"dir":"down","row":4,"col":7,"answer":"OXBOW","clue":"A crescent lake left when a river cuts across a looping bend.","teach":"The name recalls a curved wooden yoke used with cattle."},{"num":7,"dir":"across","row":7,"col":0,"answer":"KARST","clue":"A landscape of sinkholes and caves formed as water dissolves rock.","teach":"This often develops over limestone."}]}];

  /* ---------- saved progress ----------
     Schema is unchanged from v1 (saved["p<index>"] = {letters, solved});
     the extra keys below are all optional, so an old save still loads. */
  const SAVE_KEY = "crossword.v1";
  function load() {
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s === "object") return s; }
    catch (e) {}
    return {};
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) {} }
  const saved = load();
  function slot(i) {
    const k = "p" + i;
    if (!saved[k] || typeof saved[k] !== "object") saved[k] = { letters: null, solved: false };
    const s = saved[k];
    if (typeof s.secs !== "number") s.secs = 0;        // time spent on this puzzle
    if (typeof s.best !== "number") s.best = 0;        // best clean solve, seconds (0 = none)
    if (typeof s.letterHints !== "number") s.letterHints = 0;
    if (typeof s.revealed !== "boolean") s.revealed = false;
    return s;
  }
  function meta() {
    if (!saved.meta || typeof saved.meta !== "object") saved.meta = {};
    const m = saved.meta;
    if (typeof m.streak !== "number") m.streak = 0;
    if (typeof m.bestStreak !== "number") m.bestStreak = 0;
    if (typeof m.lastDay !== "string") m.lastDay = "";
    if (typeof m.timer !== "boolean") m.timer = false;
    if (typeof m.filter !== "string") m.filter = "all";
    return m;
  }
  /* a "days in a row" streak — the reason to come back tomorrow */
  function dayStamp(d) {
    const p = (n) => (n < 10 ? "0" : "") + n;
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function touchStreak() {
    const m = meta();
    const today = dayStamp(new Date());
    if (m.lastDay === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    m.streak = m.lastDay === dayStamp(y) ? m.streak + 1 : 1;
    m.lastDay = today;
    if (m.streak > m.bestStreak) m.bestStreak = m.streak;
    save();
  }

  /* ---------- refs ---------- */
  const $ = (id) => document.getElementById(id);
  const el = {
    puzzles: $("puzzles"), puzGrid: $("puz-grid"), play: $("play"),
    title: $("puz-title"), feedback: $("feedback"), grid: $("xgrid"),
    gridScroll: $("grid-scroll"),
    across: $("across-clues"), down: $("down-clues"),
    check: $("check-btn"), reveal: $("reveal-btn"), clear: $("clear-btn"), quit: $("quit-btn"),
    next: $("next-btn"), hint: $("hint-btn"), progress: $("puz-progress"),
    curClue: $("cur-clue"), curClueText: $("cur-clue-text"),
    cluePrev: $("clue-prev"), clueNext: $("clue-next"),
    levels: $("level-chips"), surprise: $("surprise-btn"),
    timer: $("timer"), timerBtn: $("timer-btn"), streak: $("streak-line"),
  };

  /* ---------- live state ---------- */
  let pi = 0;
  let puzzle = null;
  let user = [];            // user[r][c] letter or "" ; null for blocks
  let inputs = [];          // inputs[r][c] = <input> or null
  let cellEntries = {};     // "r,c" -> {across, down}
  let curDir = "across";
  let curCell = null;       // {r,c}
  let solvedNow = false;
  let doneKeys = {};        // "num-dir" -> true for entries already finished (for the little ding)
  let revealArmed = 0;      // timestamp while the Reveal button waits for a confirming 2nd tap
  let revealTimer = 0;
  let badTimer = 0;
  let hintStage = {};       // "num-dir" -> how many hints this clue has already given
  let secs = 0, tickId = 0; // play clock for the current puzzle

  const LEVELS = [
    { id: "all", label: "All" },
    { id: "easy", label: "🌱 Easy" },
    { id: "medium", label: "🙂 Medium" },
    { id: "tricky", label: "🔥 Tricky" },
    { id: "grown-up", label: "🧠 Grown-up" },
  ];
  const LEVEL_TAG = { easy: "🌱 Easy", medium: "🙂 Medium", tricky: "🔥 Tricky", "grown-up": "🧠 Grown-up" };

  function show(section) {
    el.puzzles.classList.toggle("hidden", section !== "puzzles");
    el.play.classList.toggle("hidden", section !== "play");
  }

  function fmtTime(s) {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }

  /* ---------- picker ---------- */
  // Keep original indexes for saves, even when showing just the new collection.
  const FIRST_NEW = 28;
  const newOnly = $("new-only");
  newOnly.checked = location.hash === "#new";
  newOnly.addEventListener("change", renderPuzzles);

  function matchesPicker(i, level = meta().filter) {
    return (!newOnly.checked || i >= FIRST_NEW) && (level === "all" || PUZZLES[i].level === level);
  }

  function renderLevelChips() {
    if (!el.levels) return;
    el.levels.innerHTML = "";
    LEVELS.forEach((lv) => {
      const n = PUZZLES.filter((p, i) => matchesPicker(i, lv.id)).length;
      if (!n) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lvl-chip" + (meta().filter === lv.id ? " on" : "");
      b.textContent = lv.label + " (" + n + ")";
      b.setAttribute("aria-pressed", meta().filter === lv.id ? "true" : "false");
      b.addEventListener("click", () => { meta().filter = lv.id; save(); renderPuzzles(); });
      el.levels.appendChild(b);
    });
  }

  function renderPuzzles() {
    el.puzGrid.innerHTML = "";
    let wins = 0, stars = 0;
    PUZZLES.forEach((p, i) => {
      const st = slot(i);
      if (st.solved) { wins++; if (!st.revealed && !st.letterHints) stars++; }
    });
    PUZZLES.forEach((p, i) => {
      if (!matchesPicker(i)) return;
      const st = slot(i);
      const done = st.solved;
      const clean = done && !st.revealed && !st.letterHints;
      const started = !done && Array.isArray(st.letters) &&
        st.letters.some((row) => row && row.some((x) => x));
      const card = document.createElement("button");
      card.type = "button";
      card.className = "puz-card" + (done ? " solved" : "") + (started ? " started" : "");
      const status = done
        ? (clean ? "⭐ Solved on your own!" : "✓ Solved")
        : started ? "▸ Keep going…" : p.blurb;
      const time = done && st.best ? '<span class="pz-time">🏅 ' + fmtTime(st.best) + "</span>" : "";
      card.innerHTML =
        '<span class="pz-emoji" aria-hidden="true">' + p.emoji + "</span>" +
        "<h3>" + p.name + "</h3>" +
        '<span class="pz-blurb">' + status + "</span>" +
        '<span class="pz-lvl">' + (LEVEL_TAG[p.level] || "") + "</span>" + time;
      card.setAttribute("aria-label",
        p.name + ", " + (LEVEL_TAG[p.level] || "").replace(/[^A-Za-z-]/g, "") + ". " +
        (done ? "Solved." : p.blurb));
      card.addEventListener("click", () => startPuzzle(i));
      el.puzGrid.appendChild(card);
    });
    if (el.progress) {
      el.progress.textContent = wins === 0
        ? "Pick a crossword:"
        : wins === PUZZLES.length
          ? "🏆 All " + PUZZLES.length + " crosswords solved — wow!"
          : "Solved " + wins + " of " + PUZZLES.length + " — pick a crossword:";
    }
    if (el.streak) {
      const m = meta();
      const bits = [];
      if (m.streak > 1) bits.push("🔥 " + m.streak + " days in a row");
      else if (m.streak === 1) bits.push("🔥 Day 1 of a new streak");
      if (stars) bits.push("⭐ " + stars + " solved with no help");
      if (m.bestStreak > m.streak) bits.push("Best streak: " + m.bestStreak + " days");
      el.streak.textContent = bits.join("  ·  ");
    }
    renderLevelChips();
  }

  /* ---------- start ---------- */
  function entryCells(e) {
    const out = [];
    for (let i = 0; i < e.answer.length; i++) {
      out.push(e.dir === "across" ? { r: e.row, c: e.col + i } : { r: e.row + i, c: e.col });
    }
    return out;
  }

  function startPuzzle(i) {
    // Save the clock against its old puzzle before changing the active slot.
    stopClock();
    clearTimeout(badTimer);
    pi = i;
    puzzle = PUZZLES[i];
    solvedNow = false;
    curDir = "across";
    curCell = null;
    doneKeys = {};
    hintStage = {};
    disarmReveal();
    el.feedback.textContent = "";
    el.next.classList.add("hidden");
    el.title.textContent = puzzle.emoji + " " + puzzle.name;
    if (el.title) el.title.setAttribute("aria-label", puzzle.name + " crossword");

    // map cells -> entries
    cellEntries = {};
    puzzle.entries.forEach((e) => {
      entryCells(e).forEach((cell) => {
        const k = cell.r + "," + cell.c;
        if (!cellEntries[k]) cellEntries[k] = {};
        cellEntries[k][e.dir] = e;
      });
    });

    // restore or init user letters
    const st = slot(i);
    user = puzzle.cells.map((row) => row.map((ch) => (ch === null ? null : "")));
    if (Array.isArray(st.letters)) {
      for (let r = 0; r < puzzle.rows; r++)
        for (let c = 0; c < puzzle.cols; c++)
          if (user[r] && user[r][c] === "" && st.letters[r] && typeof st.letters[r][c] === "string")
            user[r][c] = st.letters[r][c].toUpperCase().replace(/[^A-Z]/g, "").slice(0, 1);
    }

    // show the board FIRST — sizeGrid() measures the layout, and a hidden
    // section measures 0, which used to leave the cells the wrong size.
    show("play");
    buildGrid();
    buildClues();
    markDoneClues(true); // seed quietly so restored words don't re-ding
    sizeGrid();
    // focus the first entry that still has an empty square
    const first = nextIncompleteEntry(null) ||
      puzzle.entries.find((e) => e.dir === "across") || puzzle.entries[0];
    if (first) selectEntry(first, true);
    touchStreak();
    solvedNow = isComplete();
    st.solved = solvedNow;
    save();
    startClock(st.secs);
    updateTimerUI();
    if (solvedNow) showSolved(false);
  }

  /* the grid has to fit the phone, whatever the puzzle's width — so the
     cell size is measured, not guessed (a 14-column grid at a fixed
     8.5vw used to run straight off the side of a 390px screen). */
  function sizeGrid() {
    if (!puzzle || !el.grid) return;
    // measure the LAYOUT row, not the scroller: the scroller shrink-wraps the
    // grid, so asking it how wide it is would just echo the last answer back.
    const host = (el.gridScroll && el.gridScroll.parentElement) || el.play;
    const w = (host && host.clientWidth) || window.innerWidth;
    const sideBySide = w >= 640;              // where .cw-layout stops wrapping
    const avail = Math.max(180, (sideBySide ? w - 300 : w) - 12);
    const gap = puzzle.cols > 11 ? 1 : 2;
    let cell = Math.floor((avail - gap * (puzzle.cols - 1)) / puzzle.cols);
    // the very widest grids get a slightly smaller floor so they still fit a
    // phone; anything narrower keeps a comfortable 26px minimum tap target
    cell = Math.max(puzzle.cols >= 13 ? 24 : 26, Math.min(40, cell));
    el.grid.style.gap = gap + "px";
    el.grid.style.gridTemplateColumns = "repeat(" + puzzle.cols + ", " + cell + "px)";
    el.grid.style.gridAutoRows = cell + "px";
    el.grid.style.fontSize = Math.round(cell * 0.56) + "px";
    el.grid.style.setProperty("--num-size", Math.max(8, Math.round(cell * 0.3)) + "px");
  }

  function cellLabel(r, c) {
    const e = entriesAt(r, c);
    const bits = [];
    if (e.across) bits.push(e.across.num + " across, letter " + (c - e.across.col + 1) + " of " + e.across.answer.length);
    if (e.down) bits.push(e.down.num + " down, letter " + (r - e.down.row + 1) + " of " + e.down.answer.length);
    return bits.join(", ") || "row " + (r + 1) + " column " + (c + 1);
  }

  function buildGrid() {
    el.grid.innerHTML = "";
    el.grid.setAttribute("role", "group");
    el.grid.setAttribute("aria-label", puzzle.name + " crossword grid, " + puzzle.rows + " rows by " + puzzle.cols + " columns");
    inputs = [];
    for (let r = 0; r < puzzle.rows; r++) {
      inputs[r] = [];
      for (let c = 0; c < puzzle.cols; c++) {
        const sol = puzzle.cells[r][c];
        if (sol === null) {
          const block = document.createElement("div");
          block.className = "block";
          el.grid.appendChild(block);
          inputs[r][c] = null;
          continue;
        }
        const wrap = document.createElement("div");
        wrap.className = "xcell";
        wrap.dataset.r = r; wrap.dataset.c = c;
        const num = puzzle.numbers[r + "," + c];
        if (num) {
          const n = document.createElement("span");
          n.className = "cellnum"; n.textContent = num;
          wrap.appendChild(n);
        }
        const inp = document.createElement("input");
        inp.className = "xinput";
        inp.maxLength = 1;
        inp.value = user[r][c] || "";
        inp.dataset.r = r; inp.dataset.c = c; inp.dataset.sol = sol;
        inp.setAttribute("inputmode", "text");
        inp.setAttribute("autocomplete", "off");
        inp.setAttribute("autocorrect", "off");
        inp.setAttribute("spellcheck", "false");
        inp.setAttribute("autocapitalize", "characters");
        inp.setAttribute("aria-label", cellLabel(r, c));
        inp.addEventListener("focus", () => onFocus(r, c));
        // A touch also synthesizes a mouse event; one pointer event means
        // tapping a crossing changes direction exactly once on every device.
        inp.addEventListener("pointerdown", () => onClickCell(r, c));
        inp.addEventListener("input", () => onInput(r, c));
        inp.addEventListener("keydown", (e) => onKeyDown(e, r, c));
        wrap.appendChild(inp);
        el.grid.appendChild(wrap);
        inputs[r][c] = inp;
      }
    }
    sizeGrid();
  }

  function buildClues() {
    el.across.innerHTML = "";
    el.down.innerHTML = "";
    puzzle.entries.forEach((e) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "clue-li";
      b.dataset.num = e.num; b.dataset.dir = e.dir;
      b.innerHTML = '<span class="cnum">' + e.num + ".</span><span class=\"ctext\">" + e.clue + "</span>";
      b.setAttribute("aria-label", e.num + " " + e.dir + ": " + e.clue);
      b.addEventListener("click", () => selectEntry(e));
      li.appendChild(b);
      (e.dir === "across" ? el.across : el.down).appendChild(li);
    });
  }

  /* ---------- selection / navigation ---------- */
  function entriesAt(r, c) { return cellEntries[r + "," + c] || {}; }
  function curEntry() { return curCell ? entriesAt(curCell.r, curCell.c)[curDir] || null : null; }

  function selectCell(r, c, toggle) {
    const e = entriesAt(r, c);
    let dir = curDir;
    if (toggle && curCell && curCell.r === r && curCell.c === c && e.across && e.down) {
      dir = curDir === "across" ? "down" : "across";
    }
    if (!e[dir]) dir = e.across ? "across" : "down";
    curDir = dir;
    curCell = { r, c };
    highlight();
  }
  function selectEntry(e, quiet) {
    curDir = e.dir;
    // jump to the first empty cell of the entry, else its first cell
    const cells = entryCells(e);
    const target = cells.find((cell) => !user[cell.r][cell.c]) || cells[0];
    curCell = { r: target.r, c: target.c };
    const inp = inputs[target.r][target.c];
    if (inp && document.activeElement !== inp) { suppressFocusSelect = true; inp.focus({ preventScroll: !!quiet }); }
    highlight();
  }

  let suppressFocusSelect = false;
  function onClickCell(r, c) {
    // toggle direction if re-clicking the focused cell
    suppressFocusSelect = document.activeElement !== inputs[r][c];
    selectCell(r, c, true);
  }
  function onFocus(r, c) {
    if (suppressFocusSelect) { suppressFocusSelect = false; return; }
    selectCell(r, c, false);
  }

  function highlight() {
    el.grid.querySelectorAll(".xcell").forEach((w) => w.classList.remove("active", "cursor"));
    document.querySelectorAll(".clue-li").forEach((b) => { b.classList.remove("active"); b.removeAttribute("aria-current"); });
    if (!curCell || !inputs[curCell.r] || !inputs[curCell.r][curCell.c]) { updateClueBar(null); return; }
    // never leave the cursor pointing at a direction this cell has no word in
    if (!entriesAt(curCell.r, curCell.c)[curDir]) {
      curDir = entriesAt(curCell.r, curCell.c).across ? "across" : "down";
    }
    const e = curEntry();
    if (e) {
      entryCells(e).forEach((cell) => {
        const inp = inputs[cell.r] && inputs[cell.r][cell.c];
        if (inp && inp.parentElement) inp.parentElement.classList.add("active");
      });
      const list = e.dir === "across" ? el.across : el.down;
      list.querySelectorAll(".clue-li").forEach((b) => {
        if (+b.dataset.num === e.num && b.dataset.dir === e.dir) {
          b.classList.add("active");
          b.setAttribute("aria-current", "true");
        }
      });
    }
    updateClueBar(e || null);
    inputs[curCell.r][curCell.c].parentElement.classList.add("cursor");
  }

  /* the big always-visible clue above the grid (a lifesaver on phones,
     where the clue lists sit below the fold) */
  function updateClueBar(e) {
    if (!el.curClueText) return;
    if (!e) { el.curClueText.textContent = "Tap a square to start!"; return; }
    el.curClueText.innerHTML =
      "<b>" + e.num + " " + (e.dir === "across" ? "Across" : "Down") + ":</b> " + e.clue +
      ' <span class="len">(' + e.answer.length + " letters)</span>";
  }

  // step to the previous/next clue (wrapping), like the NYT arrows
  function stepEntry(delta) {
    if (!puzzle) return;
    const list = puzzle.entries;
    let idx = 0;
    const cur = curEntry();
    if (cur) idx = list.indexOf(cur);
    const nxt = list[(idx + delta + list.length) % list.length];
    if (nxt) selectEntry(nxt);
  }

  // the next clue (wrapping) that still has an empty square in it
  function nextIncompleteEntry(from) {
    const list = puzzle.entries;
    const start = from ? list.indexOf(from) : -1;
    for (let k = 1; k <= list.length; k++) {
      const e = list[(start + k + list.length) % list.length];
      if (entryCells(e).some((cell) => !user[cell.r][cell.c])) return e;
    }
    return null;
  }

  function nextCellInEntry(dir, forward) {
    if (!curCell) return null;
    const e = entriesAt(curCell.r, curCell.c)[dir];
    if (!e) return null;
    const cells = entryCells(e);
    const idx = cells.findIndex((cell) => cell.r === curCell.r && cell.c === curCell.c);
    return cells[idx + (forward ? 1 : -1)] || null;
  }

  // walk over black squares to the next real cell in a direction
  function stepOver(r, c, dr, dc) {
    let rr = r + dr, cc = c + dc;
    while (rr >= 0 && rr < puzzle.rows && cc >= 0 && cc < puzzle.cols) {
      if (puzzle.cells[rr][cc] !== null) return { r: rr, c: cc };
      rr += dr; cc += dc;
    }
    return null;
  }

  function moveTo(cell) {
    if (!cell) return;
    curCell = { r: cell.r, c: cell.c };
    const inp = inputs[cell.r][cell.c];
    if (inp && document.activeElement !== inp) { suppressFocusSelect = true; inp.focus({ preventScroll: true }); }
    highlight();
  }

  // after typing: next empty square in this word, else the next square,
  // else hop to the next clue that still needs letters
  function advance() {
    const e = curEntry();
    if (!e) return;
    const cells = entryCells(e);
    const idx = cells.findIndex((cell) => cell.r === curCell.r && cell.c === curCell.c);
    for (let k = idx + 1; k < cells.length; k++) {
      if (!user[cells[k].r][cells[k].c]) return moveTo(cells[k]);
    }
    if (idx + 1 < cells.length) return moveTo(cells[idx + 1]);
    const nx = nextIncompleteEntry(e);
    if (nx && nx !== e) selectEntry(nx);
  }

  function setLetter(r, c, v) {
    user[r][c] = v;
    inputs[r][c].value = v;
    const w = inputs[r][c].parentElement;
    w.classList.remove("good", "bad");
    persist();
  }

  function onInput(r, c) {
    const inp = inputs[r][c];
    const v = (inp.value || "").toUpperCase().replace(/[^A-Z]/g, "").slice(-1);
    setLetter(r, c, v);
    if (v) advance();
    checkSolved();
  }

  function onKeyDown(e, r, c) {
    const k = e.key;
    if (k.length === 1 && /[a-zA-Z]/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // handle letters ourselves so typing over a filled square always works
      e.preventDefault();
      setLetter(r, c, k.toUpperCase());
      advance();
      checkSolved();
      return;
    }
    if (k === "Backspace") {
      e.preventDefault();
      if (user[r][c]) setLetter(r, c, "");
      else {
        const prev = nextCellInEntry(curDir, false);
        if (prev) { setLetter(prev.r, prev.c, ""); moveTo(prev); }
      }
      markDoneClues(true);
      return;
    }
    if (k === "Delete") { e.preventDefault(); setLetter(r, c, ""); markDoneClues(true); return; }
    if (k === "ArrowRight" || k === "ArrowLeft" || k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      const axis = (k === "ArrowRight" || k === "ArrowLeft") ? "across" : "down";
      const dr = k === "ArrowDown" ? 1 : k === "ArrowUp" ? -1 : 0;
      const dc = k === "ArrowRight" ? 1 : k === "ArrowLeft" ? -1 : 0;
      // first press of a cross-axis arrow just turns the cursor, like a real crossword
      if (curDir !== axis && entriesAt(r, c)[axis]) { curDir = axis; highlight(); return; }
      const nxt = stepOver(r, c, dr, dc);
      if (nxt) {
        if (entriesAt(nxt.r, nxt.c)[axis]) curDir = axis;
        moveTo(nxt);
      }
      return;
    }
    if (k === "Tab") { e.preventDefault(); stepEntry(e.shiftKey ? -1 : 1); return; }
    if (k === "Enter" || k === " ") { e.preventDefault(); selectCell(r, c, true); return; }
    if (k === "Home" || k === "End") {
      e.preventDefault();
      const en = curEntry();
      if (en) { const cells = entryCells(en); moveTo(k === "Home" ? cells[0] : cells[cells.length - 1]); }
    }
  }

  /* ---------- check / reveal / clear ---------- */
  function persist() {
    const st = slot(pi);
    st.letters = user.map((row) => row.map((x) => (x === null ? null : x)));
    save();
  }

  function isComplete() {
    for (let r = 0; r < puzzle.rows; r++)
      for (let c = 0; c < puzzle.cols; c++)
        if (puzzle.cells[r][c] !== null && user[r][c] !== puzzle.cells[r][c]) return false;
    return true;
  }

  function markDoneClues(silent) {
    document.querySelectorAll(".clue-li").forEach((b) => {
      const e = puzzle.entries.find((x) => x.num === +b.dataset.num && x.dir === b.dataset.dir);
      const done = e && entryCells(e).every((cell) => user[cell.r][cell.c] === puzzle.cells[cell.r][cell.c]);
      b.classList.toggle("done", !!done);
      if (!e) return;
      const k = e.num + "-" + e.dir;
      if (done && !doneKeys[k]) {
        doneKeys[k] = true;
        if (!silent && !solvedNow) {
          // a little word-finished celebration: ding + pop the letters
          window.SFX && SFX.good();
          entryCells(e).forEach((cell) => {
            const w = inputs[cell.r][cell.c] && inputs[cell.r][cell.c].parentElement;
            if (w) { w.classList.remove("pop"); void w.offsetWidth; w.classList.add("pop"); }
          });
        }
      } else if (!done && doneKeys[k]) {
        delete doneKeys[k];
      }
    });
  }

  function checkSolved() {
    markDoneClues();
    if (isComplete() && !solvedNow) winGame();
  }

  function clearBadMarks() {
    el.grid.querySelectorAll(".xcell.bad").forEach((w) => w.classList.remove("bad"));
  }

  function doCheck() {
    let wrong = 0, filled = 0, blanks = 0;
    clearTimeout(badTimer);
    for (let r = 0; r < puzzle.rows; r++)
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.cells[r][c] === null) continue;
        const w = inputs[r][c].parentElement;
        w.classList.remove("good", "bad");
        if (!user[r][c]) { blanks++; continue; }
        filled++;
        if (user[r][c] === puzzle.cells[r][c]) w.classList.add("good");
        else { w.classList.add("bad"); wrong++; }
      }
    markDoneClues();
    if (isComplete()) { winGame(); return; }
    if (filled === 0) flash("Type some answers, then press Check! ✏️", "var(--purple)");
    else if (wrong === 0) {
      flash("Every letter so far is right — " + blanks + " square" + (blanks === 1 ? "" : "s") + " to go! 👍", "var(--green)");
      window.SFX && SFX.good();
    } else {
      flash(wrong === 1
        ? "So close! 1 letter to swap — it's in the pink box 🩷"
        : "Nearly! " + wrong + " letters to swap — they're in the pink boxes 🩷", "var(--pink)");
      window.SFX && SFX.nope();
    }
    // the pink marks fade on their own, so nothing feels like a permanent X
    badTimer = setTimeout(clearBadMarks, 6000);
  }

  /* Hints that TEACH: the first ask for a clue explains something about
     the word (a spelling rule, a fact, what it means). Only if the kid
     asks again for the same clue does a real letter appear. */
  function doHint() {
    if (!puzzle || solvedNow) return;
    const e = curEntry();
    if (!e) { flash("Tap a square or a clue first, then I'll help. 💡", "var(--purple)"); return; }
    const key = e.num + "-" + e.dir;
    const stage = hintStage[key] || 0;
    const cells = entryCells(e);
    const done = cells.every((x) => user[x.r][x.c] === puzzle.cells[x.r][x.c]);
    if (done) { flash("That word's already perfect — pick another clue! 💡", "var(--purple)"); return; }

    if (stage === 0 && e.teach) {
      hintStage[key] = 1;
      flash("💡 " + e.teach, "var(--blue)");
      window.SFX && SFX.good();
      return;
    }
    if (stage <= 1) {
      hintStage[key] = 2;
      flash("💡 " + e.answer.length + " letters, and it starts with " + e.answer[0] +
        ". Ask again for a free letter!", "var(--blue)");
      window.SFX && SFX.good();
      return;
    }
    // third ask (and after): fill one letter of this word
    let cell = cells.find((x) => user[x.r][x.c] !== puzzle.cells[x.r][x.c]);
    if (!cell) { flash("That word's already perfect — pick another clue! 💡", "var(--purple)"); return; }
    slot(pi).letterHints++;
    setLetter(cell.r, cell.c, puzzle.cells[cell.r][cell.c]);
    const w = inputs[cell.r][cell.c].parentElement;
    w.classList.remove("bad", "pop"); void w.offsetWidth; w.classList.add("pop");
    flash("💡 One magic letter for you!", "var(--blue)");
    moveTo(cell);
    advance();
    checkSolved();
  }

  /* Reveal needs a confirming second tap so one stray finger
     can't spoil the whole puzzle */
  function disarmReveal() {
    revealArmed = 0;
    clearTimeout(revealTimer);
    if (el.reveal) el.reveal.textContent = "👀 Reveal";
  }
  function doReveal() {
    if (!revealArmed || Date.now() - revealArmed > 5000) {
      revealArmed = Date.now();
      el.reveal.textContent = "Really? Tap again!";
      flash("This shows ALL the answers — tap Reveal again if you're sure.", "var(--purple)");
      clearTimeout(revealTimer);
      revealTimer = setTimeout(disarmReveal, 5000);
      return;
    }
    disarmReveal();
    slot(pi).revealed = true;
    for (let r = 0; r < puzzle.rows; r++)
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.cells[r][c] === null) continue;
        user[r][c] = puzzle.cells[r][c];
        inputs[r][c].value = puzzle.cells[r][c];
        inputs[r][c].parentElement.classList.remove("bad");
      }
    persist();
    winGame();
  }

  function doClear() {
    disarmReveal();
    clearTimeout(badTimer);
    el.grid.querySelectorAll(".xcell").forEach((w) => w.classList.remove("good", "bad"));
    for (let r = 0; r < puzzle.rows; r++)
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.cells[r][c] === null) continue;
        user[r][c] = ""; inputs[r][c].value = "";
      }
    solvedNow = false;
    doneKeys = {};
    hintStage = {};
    const st = slot(pi);
    st.solved = false; st.revealed = false; st.letterHints = 0; st.secs = 0;
    secs = 0; updateTimerUI();
    el.next.classList.add("hidden");
    startClock(0);
    persist();
    markDoneClues(true);
    el.feedback.textContent = "";
    const first = puzzle.entries[0];
    if (first) selectEntry(first);
  }

  function flash(msg, color) { el.feedback.style.color = color; el.feedback.textContent = msg; }

  /* ---------- the optional play clock ---------- */
  function startClock(from) {
    if (tickId) clearInterval(tickId);
    tickId = 0;
    secs = from || 0;
    if (solvedNow) return;
    tickId = setInterval(() => {
      if (solvedNow) return;
      secs++;
      slot(pi).secs = secs;
      if (secs % 10 === 0) save();
      updateTimerUI();
    }, 1000);
  }
  function stopClock() { if (tickId) { clearInterval(tickId); tickId = 0; } if (puzzle) { slot(pi).secs = secs; save(); } }
  function updateTimerUI() {
    if (!el.timer) return;
    const on = meta().timer;
    el.timer.textContent = "⏱ " + fmtTime(secs);
    el.timer.classList.toggle("hidden", !on);
    if (el.timerBtn) {
      el.timerBtn.setAttribute("aria-pressed", on ? "true" : "false");
      el.timerBtn.textContent = on ? "⏱ Hide timer" : "⏱ Show timer";
    }
  }

  function sparkleBurst() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const emojis = ["✨", "🎉", "🌟", "✏️"];
    const cx = window.innerWidth / 2, cy = window.innerHeight / 3;
    for (let i = 0; i < 12; i++) {
      const s = document.createElement("div");
      s.className = "sparkle"; s.textContent = emojis[i % emojis.length];
      s.style.left = (cx + (Math.random() - 0.5) * 260) + "px";
      s.style.top = (cy + (Math.random() - 0.5) * 120) + "px";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  }

  function winGame() {
    if (solvedNow) return;
    solvedNow = true;
    const st = slot(pi);
    const clean = !st.revealed && !st.letterHints;
    st.solved = true;
    st.secs = secs;
    if (clean && secs > 0 && (!st.best || secs < st.best)) st.best = secs;
    persist();
    stopClock();
    showSolved(true);
  }

  function showSolved(celebrate) {
    const st = slot(pi);
    const clean = !st.revealed && !st.letterHints;
    markDoneClues();
    clearTimeout(badTimer);
    el.grid.querySelectorAll(".xcell").forEach((w) => { w.classList.remove("bad"); w.classList.add("good"); });
    const timeBit = meta().timer && secs ? " (" + fmtTime(secs) + ")" : "";
    flash((clean ? "🏆 You solved the " + puzzle.name + " crossword all by yourself!"
                 : "🏆 You solved the " + puzzle.name + " crossword! Awesome!") + timeBit, "var(--green)");
    if (celebrate) {
      sparkleBurst();
      window.Confetti && Confetti.burst({ count: 100 });
      if (window.SFX) SFX.win();
    }
    const j = nextUnsolved();
    el.next.textContent = j === -1 ? "✏️ All puzzles" : "Next puzzle ▶";
    el.next.classList.remove("hidden");
    renderPuzzles();
  }

  // the next crossword the kid hasn't solved yet, searching forward from here
  function nextUnsolved() {
    for (let k = 1; k <= PUZZLES.length; k++) {
      const j = (pi + k) % PUZZLES.length;
      if (matchesPicker(j) && !slot(j).solved) return j;
    }
    return -1;
  }

  function leavePlay() {
    stopClock();
    disarmReveal();
    renderPuzzles();
    show("puzzles");
  }

  /* ---------- buttons ---------- */
  el.check.addEventListener("click", doCheck);
  el.reveal.addEventListener("click", doReveal);
  if (el.hint) el.hint.addEventListener("click", doHint);
  if (el.cluePrev) el.cluePrev.addEventListener("click", () => stepEntry(-1));
  if (el.clueNext) el.clueNext.addEventListener("click", () => stepEntry(1));
  el.clear.addEventListener("click", doClear);
  el.quit.addEventListener("click", leavePlay);
  el.next.addEventListener("click", () => {
    const j = nextUnsolved();
    if (j === -1) leavePlay();
    else startPuzzle(j);
  });
  if (el.timerBtn) el.timerBtn.addEventListener("click", () => {
    meta().timer = !meta().timer; save(); updateTimerUI();
  });
  if (el.surprise) el.surprise.addEventListener("click", () => {
    const visible = PUZZLES.map((p, i) => i).filter((i) => matchesPicker(i));
    const pool = visible.filter((i) => !slot(i).solved);
    const list = pool.length ? pool : visible;
    startPuzzle(list[Math.floor(Math.random() * list.length)]);
  });

  window.addEventListener("resize", sizeGrid);
  window.addEventListener("orientationchange", () => setTimeout(sizeGrid, 120));
  window.addEventListener("pagehide", stopClock);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopClock();
    else if (puzzle && !el.play.classList.contains("hidden") && !solvedNow) startClock(secs);
  });

  /* ---------- go ---------- */
  renderPuzzles();
  show("puzzles");
})();
