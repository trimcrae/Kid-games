/* ===========================================================
   Word Strands — a kid-friendly version of the NYT word game.
   -----------------------------------------------------------
   Every letter in the grid belongs to a hidden THEME word. Trace
   a word by dragging across touching letters (up, down, sideways
   or diagonal), tap them one by one, or drive the grid with the
   arrow keys + Enter. The GOLDEN "spangram" names the whole
   theme. Find every word to win!

   Teaches: spelling, vocabulary (every word shows what it MEANS
   when you find it), theme/category thinking and visual search.
   Hunts are tiered 1-3 so Ellie and Shannon both get a real game.

   tools/gen-strands.js generates these puzzles using a snake path
   with extra turns in harder hunts. To add puzzles, append word
   lists in that tool and run it again. It checks that every cell
   is used once and that each word has a valid path and definition.

   Matching is by LETTERS, not by coordinates: a grid usually has
   several valid ways to trace the same word (e.g. NEVADA in Fifty
   States has 15), and every one of them counts. The board then
   snaps to the canonical path so the remaining words stay solvable.
   =========================================================== */

(function () {
  "use strict";

  /* ---- puzzle data (generated; do not hand-edit paths) ---- */
  const PUZZLES = [{"name":"Minecraft World","emoji":"🟩","clue":"Blocky adventures, mobs & loot!","tier":2,"width":6,"height":7,"grid":["MINECR","ERCTFA","EPERDI","ZDNOMA","OMBIES","OTDROW","RCHTNT"],"words":[{"word":"MINECRAFT","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[1,4],[1,3]],"def":"A game where the whole world is made of blocks you can mine and build with."},{"word":"CREEPER","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0],[2,1],[2,2],[2,3]],"def":"A green mob that sneaks up quietly, then hisses and explodes."},{"word":"DIAMOND","spangram":false,"path":[[2,4],[2,5],[3,5],[3,4],[3,3],[3,2],[3,1]],"def":"A rare, super-hard gem — deep underground, and the best gear is made of it."},{"word":"ZOMBIE","spangram":false,"path":[[3,0],[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"An undead mob that shuffles about at night and burns in the sunlight."},{"word":"SWORD","spangram":false,"path":[[4,5],[5,5],[5,4],[5,3],[5,2]],"def":"A long sharp blade you swing — a weapon, not a tool."},{"word":"TORCH","spangram":false,"path":[[5,1],[5,0],[6,0],[6,1],[6,2]],"def":"A stick with fire on top that gives off light so mobs can't spawn."},{"word":"TNT","spangram":false,"path":[[6,3],[6,4],[6,5]],"def":"Short for 'trinitrotoluene' — an explosive. Light it and run!"}]},{"name":"Frozen Friends","emoji":"❄️","clue":"The snowy kingdom of Arendelle.","tier":1,"width":5,"height":6,"grid":["FROZE","SIRKN","TOFFE","NAASL","NAOLA","NEVSF"],"words":[{"word":"FROZEN","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"Turned to ice by the cold. Water freezes at 0 degrees Celsius."},{"word":"KRISTOFF","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0],[2,0],[2,1],[2,2],[2,3]],"def":"The ice harvester who sells ice — and talks for his reindeer."},{"word":"ELSA","spangram":false,"path":[[2,4],[3,4],[3,3],[3,2]],"def":"The older sister and queen, whose magic turns things to ice and snow."},{"word":"ANNA","spangram":false,"path":[[3,1],[3,0],[4,0],[4,1]],"def":"The brave younger sister who goes looking for Elsa."},{"word":"OLAF","spangram":false,"path":[[4,2],[4,3],[4,4],[5,4]],"def":"The snowman who dreams of summer. Snow is frozen water crystals."},{"word":"SVEN","spangram":false,"path":[[5,3],[5,2],[5,1],[5,0]],"def":"Kristoff's reindeer. Real reindeer live where it snows, up near the Arctic."}]},{"name":"Under the Sea","emoji":"🌊","clue":"Animals that swim in the ocean.","tier":1,"width":5,"height":7,"grid":["OCEAN","HPLOD","INOCT","WSUPO","HALES","TKRAH","URTLE"],"words":[{"word":"OCEAN","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"A huge body of salt water. Oceans cover about 7 out of every 10 parts of Earth."},{"word":"DOLPHIN","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1],[1,0],[2,0],[2,1]],"def":"A clever mammal that breathes air through a blowhole and clicks to 'see' sound."},{"word":"OCTOPUS","spangram":false,"path":[[2,2],[2,3],[2,4],[3,4],[3,3],[3,2],[3,1]],"def":"Eight arms, three hearts, blue blood — and it can change colour to hide."},{"word":"WHALE","spangram":false,"path":[[3,0],[4,0],[4,1],[4,2],[4,3]],"def":"The biggest animal on Earth. A blue whale is longer than three buses."},{"word":"SHARK","spangram":false,"path":[[4,4],[5,4],[5,3],[5,2],[5,1]],"def":"A fish with a skeleton made of bendy cartilage instead of bone."},{"word":"TURTLE","spangram":false,"path":[[5,0],[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"A reptile in a shell. Sea turtles come ashore only to lay their eggs."}]},{"name":"The Heeler Family","emoji":"🐶","clue":"Bluey's family and friends.","tier":1,"width":5,"height":7,"grid":["HEELE","NABSR","DITCH","MILLI","UFFIN","YEULB","BINGO"],"words":[{"word":"HEELERS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"The family's surname — and a real dog breed, the Australian cattle dog."},{"word":"BANDIT","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0],[2,1],[2,2]],"def":"Bluey's dad, an archaeologist — someone who digs up things from the past."},{"word":"CHILLI","spangram":false,"path":[[2,3],[2,4],[3,4],[3,3],[3,2],[3,1]],"def":"Bluey's mum, who works at airport security."},{"word":"MUFFIN","spangram":false,"path":[[3,0],[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"The loud little cousin. A muffin is also a small cake you bake in a tin."},{"word":"BLUEY","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"The six-year-old blue heeler who invents a new game every day."},{"word":"BINGO","spangram":false,"path":[[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"Bluey's little sister — and a game where you match numbers on a card."}]},{"name":"Gotta Catch 'Em","emoji":"⚡","clue":"Pokémon to catch and train.","tier":2,"width":5,"height":7,"grid":["POKEM","KIPNO","ACHUB","SABLU","AUREE","NSEEV","ORLAX"],"words":[{"word":"POKEMON","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"Short for 'pocket monsters' — creatures you catch, train and battle."},{"word":"PIKACHU","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0],[2,1],[2,2],[2,3]],"def":"The yellow electric mouse. Electricity is moving electric charge."},{"word":"BULBASAUR","spangram":false,"path":[[2,4],[3,4],[3,3],[3,2],[3,1],[3,0],[4,0],[4,1],[4,2]],"def":"Grass and poison type, with a plant bulb growing on its back."},{"word":"EEVEE","spangram":false,"path":[[4,3],[4,4],[5,4],[5,3],[5,2]],"def":"It can evolve into eight different Pokémon — more than any other."},{"word":"SNORLAX","spangram":false,"path":[[5,1],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"A giant that sleeps almost all day and blocks the road while it does."}]},{"name":"Gabby's Cats","emoji":"🐱","clue":"Kitties from Gabby's Dollhouse.","tier":1,"width":5,"height":6,"grid":["GABBY","YDNAP","CAKEY","YTTIK","PURRS","SWOEM"],"words":[{"word":"GABBY","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"The girl who shrinks down and visits the cats inside her dollhouse."},{"word":"PANDY","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1],[1,0]],"def":"Pandy Paws — half cat, half panda, and Gabby's best friend."},{"word":"CAKEY","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"The cat who is a cupcake and loves to bake."},{"word":"KITTY","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"A baby cat. Kittens are born with their eyes shut for about nine days."},{"word":"PURRS","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"The rumbling sound a happy cat makes in its throat."},{"word":"MEOWS","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"Cats mostly meow at people, hardly ever at other cats!"}]},{"name":"Sweet Treats","emoji":"🍩","clue":"Yummy desserts and snacks.","tier":1,"width":5,"height":6,"grid":["SWEET","UNODS","TCAND","LLEJY","YFUDG","EKACE"],"words":[{"word":"SWEETS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"Sugary treats. Sugar gives you fast energy — that's why it tastes so good."},{"word":"DONUT","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0],[2,0]],"def":"A ring of fried dough. The hole helps the middle cook through."},{"word":"CANDY","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4],[3,4]],"def":"Boiled sugar, cooled hard. In Australia it's called a lolly."},{"word":"JELLY","spangram":false,"path":[[3,3],[3,2],[3,1],[3,0],[4,0]],"def":"A wobbly dessert set with gelatine, which traps water in a mesh."},{"word":"FUDGE","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4],[5,4]],"def":"Sugar, butter and milk cooked and beaten until it turns soft and creamy."},{"word":"CAKE","spangram":false,"path":[[5,3],[5,2],[5,1],[5,0]],"def":"Batter puffed up by baking powder making tiny bubbles of gas."}]},{"name":"Blast Off!","emoji":"🚀","clue":"Things you'd find in outer space.","tier":2,"width":5,"height":6,"grid":["SPACE","ENALP","TROCK","MOCTE","ETMOO","RATSN"],"words":[{"word":"SPACE","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"The almost-empty vacuum beyond Earth's air. No air means no sound out there."},{"word":"PLANET","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1],[1,0],[2,0]],"def":"A big round world that orbits a star. Ours is the third one from the Sun."},{"word":"ROCKET","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4],[3,4],[3,3]],"def":"It flies by throwing gas out the back — push one way, go the other."},{"word":"COMET","spangram":false,"path":[[3,2],[3,1],[3,0],[4,0],[4,1]],"def":"A ball of ice and dust that grows a glowing tail near the Sun."},{"word":"MOON","spangram":false,"path":[[4,2],[4,3],[4,4],[5,4]],"def":"A world that orbits a planet. Ours controls the ocean tides."},{"word":"STAR","spangram":false,"path":[[5,3],[5,2],[5,1],[5,0]],"def":"A giant ball of burning gas. The Sun is our nearest star."}]},{"name":"Taekwondo!","emoji":"🥋","clue":"Kicks, belts and respect.","tier":2,"width":5,"height":6,"grid":["TAEKW","KODNO","ICKPU","EBHCN","LTBLO","WOBKC"],"words":[{"word":"TAEKWONDO","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3],[1,2],[1,1]],"def":"Korean for 'the way of the foot and fist' — a martial art of high kicks."},{"word":"KICK","spangram":false,"path":[[1,0],[2,0],[2,1],[2,2]],"def":"A strike with the foot. Taekwondo is famous for its jumping kicks."},{"word":"PUNCH","spangram":false,"path":[[2,3],[2,4],[3,4],[3,3],[3,2]],"def":"A straight strike with the front two knuckles of your fist."},{"word":"BELT","spangram":false,"path":[[3,1],[3,0],[4,0],[4,1]],"def":"Its colour shows your rank — white first, black after years of practice."},{"word":"BLOCK","spangram":false,"path":[[4,2],[4,3],[4,4],[5,4],[5,3]],"def":"Moving your arm to stop an attack before it lands."},{"word":"BOW","spangram":false,"path":[[5,2],[5,1],[5,0]],"def":"Bending forward to show respect, before and after every match."}]},{"name":"Princess Party","emoji":"👸","clue":"Everything a royal princess needs.","tier":1,"width":5,"height":7,"grid":["PRINC","RCSSE","OWNDR","ACSSE","STLET","PARAI","ALACE"],"words":[{"word":"PRINCESS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3],[1,2]],"def":"The daughter of a king or queen."},{"word":"CROWN","spangram":false,"path":[[1,1],[1,0],[2,0],[2,1],[2,2]],"def":"The heavy jewelled hat a ruler wears. 'To crown' means to make someone king."},{"word":"DRESS","spangram":false,"path":[[2,3],[2,4],[3,4],[3,3],[3,2]],"def":"A one-piece outfit. A ballgown is a dress with a huge sweeping skirt."},{"word":"CASTLE","spangram":false,"path":[[3,1],[3,0],[4,0],[4,1],[4,2],[4,3]],"def":"A stone fortress built to be defended, with thick walls and a moat."},{"word":"TIARA","spangram":false,"path":[[4,4],[5,4],[5,3],[5,2],[5,1]],"def":"A small half-crown worn in the hair. The word is Ancient Greek."},{"word":"PALACE","spangram":false,"path":[[5,0],[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"A grand house a royal family lives in — comfy, not built for battle."}]},{"name":"Dino Dig","emoji":"🦖","clue":"Prehistoric giants and their bones.","tier":2,"width":6,"height":6,"grid":["DINOSA","XERTRU","RAPTOR","LISSOF","BONESR","GGERAO"],"words":[{"word":"DINOSAUR","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[1,4]],"def":"Greek for 'terrible lizard'. They ruled Earth for over 150 million years."},{"word":"TREX","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0]],"def":"Tyrannosaurus rex — teeth as long as bananas and tiny two-fingered arms."},{"word":"RAPTOR","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4],[2,5]],"def":"A fast, feathered hunter with one huge sickle claw on each foot."},{"word":"FOSSIL","spangram":false,"path":[[3,5],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Bone slowly turned to stone in the ground — how we know dinosaurs existed."},{"word":"BONES","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"The hard frame inside you. Fossil bones are what palaeontologists dig up."},{"word":"ROAR","spangram":false,"path":[[4,5],[5,5],[5,4],[5,3]],"def":"A deep loud call. Nobody really knows what noise dinosaurs made!"},{"word":"EGG","spangram":false,"path":[[5,2],[5,1],[5,0]],"def":"Dinosaurs hatched from eggs, just like their living relatives — birds."}]},{"name":"On the Farm","emoji":"🚜","clue":"Animals in the barnyard.","tier":1,"width":5,"height":7,"grid":["BARNY","OHDRA","RSESH","OGPEE","ATDUC","CGIPK","OWHEN"],"words":[{"word":"BARNYARD","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3],[1,2]],"def":"The fenced yard around the barn where the farm animals wander."},{"word":"HORSE","spangram":false,"path":[[1,1],[1,0],[2,0],[2,1],[2,2]],"def":"It sleeps standing up and can gallop within hours of being born."},{"word":"SHEEP","spangram":false,"path":[[2,3],[2,4],[3,4],[3,3],[3,2]],"def":"Grown for wool. One sheep can grow a whole jumper's worth in a year."},{"word":"GOAT","spangram":false,"path":[[3,1],[3,0],[4,0],[4,1]],"def":"A nimble climber with rectangular pupils, so it can see nearly all around."},{"word":"DUCK","spangram":false,"path":[[4,2],[4,3],[4,4],[5,4]],"def":"A water bird with oily feathers, so the water rolls straight off."},{"word":"PIG","spangram":false,"path":[[5,3],[5,2],[5,1]],"def":"Very clever — cleverer than a dog — and it rolls in mud to keep cool."},{"word":"COW","spangram":false,"path":[[5,0],[6,0],[6,1]],"def":"It chews its food twice: swallows, brings it back up, and chews the cud."},{"word":"HEN","spangram":false,"path":[[6,2],[6,3],[6,4]],"def":"A female chicken. She lays about 300 eggs a year."}]},{"name":"Book Nook","emoji":"📚","clue":"Curl up with a good story.","tier":1,"width":5,"height":6,"grid":["READI","OTSGN","RYPAG","OOBSE","KSHER","TOLPO"],"words":[{"word":"READING","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"Turning marks on a page into words and pictures inside your head."},{"word":"STORY","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0],[2,1]],"def":"A telling of what happened — with a beginning, a middle and an end."},{"word":"PAGES","spangram":false,"path":[[2,2],[2,3],[2,4],[3,4],[3,3]],"def":"The leaves of a book. Each sheet of paper makes two pages."},{"word":"BOOKS","spangram":false,"path":[[3,2],[3,1],[3,0],[4,0],[4,1]],"def":"Pages bound together. The oldest ones were hand-copied by monks."},{"word":"HERO","spangram":false,"path":[[4,2],[4,3],[4,4],[5,4]],"def":"The main character, the one whose problem the story is about."},{"word":"PLOT","spangram":false,"path":[[5,3],[5,2],[5,1],[5,0]],"def":"The chain of events in a story — what happens, and why it happens."}]},{"name":"Math Magic","emoji":"➗","clue":"Things you do in math class.","tier":2,"width":5,"height":5,"grid":["NUMBE","ULPSR","SMINU","NUOCS","TMATH"],"words":[{"word":"NUMBERS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"Symbols for how many. Zero was invented last — it took thousands of years."},{"word":"PLUS","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0]],"def":"The + sign: add these together and say how many there are altogether."},{"word":"MINUS","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4],[3,4]],"def":"The - sign: take away, and say how many are left."},{"word":"COUNT","spangram":false,"path":[[3,3],[3,2],[3,1],[3,0],[4,0]],"def":"Saying the numbers in order, one for each thing, to find how many."},{"word":"MATH","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4]],"def":"The study of numbers, shapes and patterns — short for mathematics."}]},{"name":"Music Lab","emoji":"🎹","clue":"Instruments and the sounds they make.","tier":2,"width":5,"height":7,"grid":["MUSIC","ONAIP","DRUMS","SETON","FLUTE","SGNOS","BEATS"],"words":[{"word":"MUSIC","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"Sound arranged in patterns of pitch and rhythm on purpose."},{"word":"PIANO","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1],[1,0]],"def":"88 keys, each swinging a little hammer at a tight string."},{"word":"DRUMS","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"You hit a stretched skin and it vibrates — the oldest instrument there is."},{"word":"NOTES","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Single sounds of one pitch. Written down, they tell you what to play."},{"word":"FLUTE","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"You blow across a hole; the air inside the tube wobbles and sings."},{"word":"SONGS","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"Music with words to sing. A tune plus lyrics."},{"word":"BEATS","spangram":false,"path":[[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"The steady pulse you clap or tap your foot along to."}]},{"name":"Seven Continents","emoji":"🌍","clue":"The big pieces of land on Earth.","tier":2,"width":5,"height":6,"grid":["CONTI","ATNEN","FRICA","PORUE","EASIA","NAECO"],"words":[{"word":"CONTINENT","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3],[1,2],[1,1]],"def":"One of Earth's seven great landmasses. Australia is the smallest."},{"word":"AFRICA","spangram":false,"path":[[1,0],[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"The second-biggest continent, home to the Sahara and the Nile."},{"word":"EUROPE","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0],[4,0]],"def":"A small continent joined to Asia, packed with about 44 countries."},{"word":"ASIA","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4]],"def":"The biggest continent, with more people than all the others put together."},{"word":"OCEAN","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"Careful — not a continent! It's the salt water in between them."}]},{"name":"Fifty States","emoji":"🗺️","clue":"States of the USA.","tier":3,"width":5,"height":7,"grid":["STATE","SALAS","KAFLO","TADIR","EXASN","ADAVE","IDAHO"],"words":[{"word":"STATES","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"The USA is 50 states, each with its own laws, capital and flag."},{"word":"ALASKA","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0],[2,0],[2,1]],"def":"The biggest state, up in the far north-west — and the coldest."},{"word":"FLORIDA","spangram":false,"path":[[2,2],[2,3],[2,4],[3,4],[3,3],[3,2],[3,1]],"def":"The long peninsula in the south-east, poking into warm sea."},{"word":"TEXAS","spangram":false,"path":[[3,0],[4,0],[4,1],[4,2],[4,3]],"def":"The second-biggest state, on the southern border with Mexico."},{"word":"NEVADA","spangram":false,"path":[[4,4],[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"A desert state. Its name is Spanish for 'snow-capped'."},{"word":"IDAHO","spangram":false,"path":[[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"A mountain state famous for growing potatoes."}]},{"name":"My Body","emoji":"🫀","clue":"Parts of you, inside and out.","tier":2,"width":6,"height":6,"grid":["MYBODY","BTRAEH","RAINLU","NOBSGN","ESTEET","WOBLEH"],"words":[{"word":"MYBODY","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5]],"def":"Every part of you — about 37 trillion tiny cells working together."},{"word":"HEART","spangram":false,"path":[[1,5],[1,4],[1,3],[1,2],[1,1]],"def":"The muscle that pumps your blood. It beats around 100,000 times a day."},{"word":"BRAIN","spangram":false,"path":[[1,0],[2,0],[2,1],[2,2],[2,3]],"def":"Your control centre. It uses a fifth of all the energy you eat."},{"word":"LUNGS","spangram":false,"path":[[2,4],[2,5],[3,5],[3,4],[3,3]],"def":"Two spongy bags that swap the oxygen in for the carbon dioxide out."},{"word":"BONES","spangram":false,"path":[[3,2],[3,1],[3,0],[4,0],[4,1]],"def":"You were born with about 300; some fuse, so grown-ups have 206."},{"word":"TEETH","spangram":false,"path":[[4,2],[4,3],[4,4],[4,5],[5,5]],"def":"Enamel, the coating on teeth, is the hardest stuff in your whole body."},{"word":"ELBOW","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"The hinge joint in the middle of your arm — it bends only one way."}]},{"name":"Rhyme Time","emoji":"🐈","clue":"Every word ends in -AT. Say them out loud!","tier":1,"width":5,"height":4,"grid":["RHYME","AHTAC","TBATM","TARTA"],"words":[{"word":"RHYME","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"Words that end with the same sound. Swap the first letter and you get a new one!"},{"word":"CAT","spangram":false,"path":[[1,4],[1,3],[1,2]],"def":"C-A-T. A furry pet that purrs."},{"word":"HAT","spangram":false,"path":[[1,1],[1,0],[2,0]],"def":"H-A-T. You wear it on your head."},{"word":"BAT","spangram":false,"path":[[2,1],[2,2],[2,3]],"def":"B-A-T. A flying animal — or the stick you hit a ball with."},{"word":"MAT","spangram":false,"path":[[2,4],[3,4],[3,3]],"def":"M-A-T. A flat rug you wipe your feet on."},{"word":"RAT","spangram":false,"path":[[3,2],[3,1],[3,0]],"def":"R-A-T. A long-tailed animal, bigger than a mouse."}]},{"name":"Colours Everywhere","emoji":"🌈","clue":"Every colour of the rainbow and more.","tier":1,"width":7,"height":5,"grid":["COLOURS","ULBKNIP","EGREENP","ROELPRU","ANGERED"],"words":[{"word":"COLOURS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]],"def":"What your eyes see when different light bounces off a thing."},{"word":"PINK","spangram":false,"path":[[1,6],[1,5],[1,4],[1,3]],"def":"Red mixed with white. It is the only colour with no place in the rainbow."},{"word":"BLUE","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0]],"def":"The colour of the sky, because air scatters blue light the most."},{"word":"GREEN","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4],[2,5]],"def":"Blue and yellow mixed. Leaves are green because of chlorophyll."},{"word":"PURPLE","spangram":false,"path":[[2,6],[3,6],[3,5],[3,4],[3,3],[3,2]],"def":"Red and blue mixed. Long ago it was so costly only kings wore it."},{"word":"ORANGE","spangram":false,"path":[[3,1],[3,0],[4,0],[4,1],[4,2],[4,3]],"def":"Red and yellow mixed. The fruit got the name first, then the colour!"},{"word":"RED","spangram":false,"path":[[4,4],[4,5],[4,6]],"def":"The colour of blood and of the light that bends the least in a rainbow."}]},{"name":"Weather Watch","emoji":"⛈️","clue":"What the sky is doing today.","tier":2,"width":5,"height":7,"grid":["WEATH","UHTRE","NDERC","SDUOL","RAINB","OTSWO","RMFOG"],"words":[{"word":"WEATHER","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"What the air outside is doing right now — hot, wet, windy or still."},{"word":"THUNDER","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0],[2,1],[2,2],[2,3]],"def":"The bang of air blasted apart by lightning. Light is faster, so you see it first."},{"word":"CLOUDS","spangram":false,"path":[[2,4],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Millions of tiny water droplets floating together, high in the cold air."},{"word":"RAINBOW","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4],[5,4],[5,3]],"def":"Raindrops split sunlight into its colours. Stand with the Sun behind you."},{"word":"STORM","spangram":false,"path":[[5,2],[5,1],[5,0],[6,0],[6,1]],"def":"Wild weather all at once: heavy rain, strong wind, thunder and lightning."},{"word":"FOG","spangram":false,"path":[[6,2],[6,3],[6,4]],"def":"A cloud sitting on the ground, which is why you cannot see very far."}]},{"name":"Shapes & Solids","emoji":"🔷","clue":"Flat shapes and solid ones. How many sides?","tier":2,"width":5,"height":7,"grid":["SHAPE","AIRTS","NGLEC","ELCRI","SQUAR","SIRPE","MCUBE"],"words":[{"word":"SHAPES","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"Flat shapes are 2D — length and width. Solids are 3D and take up space."},{"word":"TRIANGLE","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0],[2,0],[2,1],[2,2],[2,3]],"def":"Three straight sides, three corners. The strongest shape for building."},{"word":"CIRCLE","spangram":false,"path":[[2,4],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Every point exactly the same distance from the middle. No corners at all."},{"word":"SQUARE","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4],[5,4]],"def":"Four equal sides and four right angles — corners of exactly 90 degrees."},{"word":"PRISM","spangram":false,"path":[[5,3],[5,2],[5,1],[5,0],[6,0]],"def":"A solid with the same shape at both ends. A glass one splits light."},{"word":"CUBE","spangram":false,"path":[[6,1],[6,2],[6,3],[6,4]],"def":"A solid with 6 square faces, 12 edges and 8 corners. A dice is a cube."}]},{"name":"Butterfly Life Cycle","emoji":"🦋","clue":"How a caterpillar turns into a butterfly.","tier":2,"width":5,"height":7,"grid":["BUTTE","EYLFR","GGLAR","RHCAV","YSALI","APUPS","WINGS"],"words":[{"word":"BUTTERFLY","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3],[1,2],[1,1]],"def":"Stage 4, the adult. It tastes with its feet and drinks through a straw."},{"word":"EGG","spangram":false,"path":[[1,0],[2,0],[2,1]],"def":"Stage 1. Mum lays it on the exact leaf her babies are able to eat."},{"word":"LARVA","spangram":false,"path":[[2,2],[2,3],[2,4],[3,4],[3,3]],"def":"Stage 2, the caterpillar. Its only job is eating and growing."},{"word":"CHRYSALIS","spangram":false,"path":[[3,2],[3,1],[3,0],[4,0],[4,1],[4,2],[4,3],[4,4],[5,4]],"def":"The hard case a butterfly pupa makes. Moths spin a silk cocoon instead."},{"word":"PUPA","spangram":false,"path":[[5,3],[5,2],[5,1],[5,0]],"def":"Stage 3. Inside, the caterpillar melts down and rebuilds into a butterfly."},{"word":"WINGS","spangram":false,"path":[[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"Covered in tiny overlapping scales — that is the dust on your fingers."}]},{"name":"Five Oceans","emoji":"🐋","clue":"Name all five oceans of the world.","tier":2,"width":5,"height":8,"grid":["OCEAN","FICAP","ICATL","CITNA","INDIA","TCRAN","ICSOU","NREHT"],"words":[{"word":"OCEAN","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"There are five, and really they are all one big connected body of salt water."},{"word":"PACIFIC","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1],[1,0],[2,0],[2,1]],"def":"The biggest and deepest. It is wider than all the land on Earth."},{"word":"ATLANTIC","spangram":false,"path":[[2,2],[2,3],[2,4],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"The second biggest, between the Americas and Europe and Africa."},{"word":"INDIAN","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4],[5,4]],"def":"The warmest ocean, south of Asia and west of Australia."},{"word":"ARCTIC","spangram":false,"path":[[5,3],[5,2],[5,1],[5,0],[6,0],[6,1]],"def":"The smallest and coldest, at the North Pole, capped with floating sea ice."},{"word":"SOUTHERN","spangram":false,"path":[[6,2],[6,3],[6,4],[7,4],[7,3],[7,2],[7,1],[7,0]],"def":"The newest name — the ring of stormy water all the way round Antarctica."}]},{"name":"Redstone Logic","emoji":"🔴","clue":"Minecraft circuits — power in, machine out.","tier":3,"width":5,"height":8,"grid":["REDST","IPENO","STONH","REPPO","LEVER","RESBO","VERDR","REPPO"],"words":[{"word":"REDSTONE","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3],[1,2]],"def":"Minecraft's electricity. Dust carries a signal 15 blocks, then it fades."},{"word":"PISTON","spangram":false,"path":[[1,1],[1,0],[2,0],[2,1],[2,2],[2,3]],"def":"Powered, it shoves a block forward. A sticky one pulls the block back too."},{"word":"HOPPER","spangram":false,"path":[[2,4],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Sucks items in from above and passes them along — a conveyor belt."},{"word":"LEVER","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"A switch that stays on until you flip it. A button turns itself off again."},{"word":"OBSERVER","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1],[5,0],[6,0],[6,1],[6,2]],"def":"Watches the block in front and sends a pulse the moment it changes."},{"word":"DROPPER","spangram":false,"path":[[6,3],[6,4],[7,4],[7,3],[7,2],[7,1],[7,0]],"def":"Fires one item out each time it is pulsed. A dispenser uses the item instead."}]},{"name":"Ancient Egypt","emoji":"🔺","clue":"Pharaohs, pyramids and the great river.","tier":3,"width":6,"height":7,"grid":["EGYPTP","DIMARY","PHARAO","YMMUMH","SPHINX","OTELIN","MBGOLD"],"words":[{"word":"EGYPT","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"A country in north-east Africa with a civilisation over 5,000 years old."},{"word":"PYRAMID","spangram":false,"path":[[0,5],[1,5],[1,4],[1,3],[1,2],[1,1],[1,0]],"def":"A giant stone tomb with a square base and four triangle sides meeting at a point."},{"word":"PHARAOH","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4],[2,5],[3,5]],"def":"The ruler of Egypt, believed to be a living god. Cleopatra was the last."},{"word":"MUMMY","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"A body dried with salt and wrapped in linen so it would last forever."},{"word":"SPHINX","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5]],"def":"A stone guardian with a lion's body and a human head."},{"word":"NILE","spangram":false,"path":[[5,5],[5,4],[5,3],[5,2]],"def":"The great river whose yearly flood left mud that made the desert farmable."},{"word":"TOMB","spangram":false,"path":[[5,1],[5,0],[6,0],[6,1]],"def":"A room built for the dead. Tutankhamun's was found almost untouched in 1922."},{"word":"GOLD","spangram":false,"path":[[6,2],[6,3],[6,4],[6,5]],"def":"A metal that never rusts or tarnishes — which is why it means 'forever'."}]},{"name":"Greek Myths","emoji":"⚡","clue":"Gods, monsters and heroes of Ancient Greece.","tier":3,"width":5,"height":7,"grid":["MYTHS","ASUEZ","THENA","SUDEM","APEGA","LOSUS","YMPUS"],"words":[{"word":"MYTHS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"Very old stories a people told to explain the world and its wonders."},{"word":"ZEUS","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1]],"def":"King of the gods, who ruled the sky and threw thunderbolts."},{"word":"ATHENA","spangram":false,"path":[[1,0],[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"Goddess of wisdom and battle strategy. Athens is named after her."},{"word":"MEDUSA","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0],[4,0]],"def":"A monster with snakes for hair; one look turned you to stone."},{"word":"PEGASUS","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4],[5,4],[5,3],[5,2]],"def":"The white winged horse. There is a constellation named after him."},{"word":"OLYMPUS","spangram":false,"path":[[5,1],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"Greece's highest mountain, where the twelve great gods were said to live."}]},{"name":"Out on the Sand","emoji":"🏖️","clue":"Waves tickle your toes here.","tier":1,"width":5,"height":5,"grid":["NUSLL","VESHE","AWDNA","CRABS","HCAEB"],"words":[{"word":"BEACH","spangram":true,"path":[[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"The strip of sand or stones where land meets water."},{"word":"CRAB","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3]],"def":"A sea animal with two claws that often walks sideways."},{"word":"SAND","spangram":false,"path":[[3,4],[2,4],[2,3],[2,2]],"def":"Tiny grains of rock or shell that slip between your toes."},{"word":"WAVE","spangram":false,"path":[[2,1],[2,0],[1,0],[1,1]],"def":"A moving ridge of water. The wind can make one."},{"word":"SHELL","spangram":false,"path":[[1,2],[1,3],[1,4],[0,4],[0,3]],"def":"A hard home that a snail grows as it gets bigger."},{"word":"SUN","spangram":false,"path":[[0,2],[0,1],[0,0]],"def":"Our nearest star. Its light warms the shore."}]},{"name":"Snuggle Up","emoji":"🛏️","clue":"Brush your teeth and tuck yourself in.","tier":1,"width":5,"height":5,"grid":["THGIN","BEDLA","OOMPM","NDREA","RAEBM"],"words":[{"word":"NIGHT","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"The dark part of the day when your side of Earth faces away from the Sun."},{"word":"BED","spangram":false,"path":[[1,0],[1,1],[1,2]],"def":"The place where you stretch out to sleep."},{"word":"LAMP","spangram":false,"path":[[1,3],[1,4],[2,4],[2,3]],"def":"A light you can switch on to read."},{"word":"MOON","spangram":false,"path":[[2,2],[2,1],[2,0],[3,0]],"def":"Earth’s rocky neighbor. It shines by reflecting sunlight."},{"word":"DREAM","spangram":false,"path":[[3,1],[3,2],[3,3],[3,4],[4,4]],"def":"A story your mind makes up while you sleep."},{"word":"BEAR","spangram":false,"path":[[4,3],[4,2],[4,1],[4,0]],"def":"A cuddly stuffed toy named after a big furry animal."}]},{"name":"Tiny Visitors","emoji":"🐸","clue":"Who lives by this little pool?","tier":1,"width":5,"height":5,"grid":["SDNOP","FROGF","ENHSI","WTREE","KCUDD"],"words":[{"word":"PONDS","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"Small bodies of still water, often home to frogs."},{"word":"FROG","spangram":false,"path":[[1,0],[1,1],[1,2],[1,3]],"def":"An animal that starts life as a tadpole."},{"word":"FISH","spangram":false,"path":[[1,4],[2,4],[2,3],[2,2]],"def":"It uses gills to take oxygen from water."},{"word":"NEWT","spangram":false,"path":[[2,1],[2,0],[3,0],[3,1]],"def":"A small salamander with a long tail."},{"word":"REED","spangram":false,"path":[[3,2],[3,3],[3,4],[4,4]],"def":"A tall plant with a narrow stem that grows in wet places."},{"word":"DUCK","spangram":false,"path":[[4,3],[4,2],[4,1],[4,0]],"def":"A bird with webbed feet that work like paddles."}]},{"name":"Juicy Bites","emoji":"🍎","clue":"A juicy snack with seeds inside.","tier":1,"width":5,"height":5,"grid":["TIURF","PEARP","PAMUL","PLELI","GIFEM"],"words":[{"word":"FRUIT","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"The part of a plant that grows from a flower and can hold seeds."},{"word":"PEAR","spangram":false,"path":[[1,0],[1,1],[1,2],[1,3]],"def":"A sweet green or yellow snack with a narrow top and round bottom."},{"word":"PLUM","spangram":false,"path":[[1,4],[2,4],[2,3],[2,2]],"def":"A soft round snack with one hard pit in the middle."},{"word":"APPLE","spangram":false,"path":[[2,1],[2,0],[3,0],[3,1],[3,2]],"def":"A crunchy snack with a core. Cut it across to see a star!"},{"word":"LIME","spangram":false,"path":[[3,3],[3,4],[4,4],[4,3]],"def":"A small green cousin of the lemon."},{"word":"FIG","spangram":false,"path":[[4,2],[4,1],[4,0]],"def":"A soft, sweet snack with lots of tiny crunchy seeds."}]},{"name":"Ready to Roll","emoji":"🚌","clue":"Look down the road. What rolls past?","tier":1,"width":6,"height":4,"grid":["NTRUCK","AVEKIB","BUSCAR","SLEEHW"],"words":[{"word":"WHEELS","spangram":true,"path":[[3,5],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Round parts that turn to help a vehicle move."},{"word":"BUS","spangram":false,"path":[[2,0],[2,1],[2,2]],"def":"A big vehicle with room for a whole class."},{"word":"CAR","spangram":false,"path":[[2,3],[2,4],[2,5]],"def":"A vehicle with four tires that can take the family on a trip."},{"word":"BIKE","spangram":false,"path":[[1,5],[1,4],[1,3],[1,2]],"def":"A ride with two tires and pedals you push with your feet."},{"word":"VAN","spangram":false,"path":[[1,1],[1,0],[0,0]],"def":"A roomy vehicle that can carry many people or boxes."},{"word":"TRUCK","spangram":false,"path":[[0,1],[0,2],[0,3],[0,4],[0,5]],"def":"A vehicle built to haul heavy loads."}]},{"name":"Lunch on the Lawn","emoji":"🧺","clue":"Spread a blanket and eat outside.","tier":1,"width":5,"height":5,"grid":["TUNKR","CUPFO","LLORE","CJUIC","INCIP"],"words":[{"word":"PICNIC","spangram":true,"path":[[4,4],[4,3],[4,2],[4,1],[4,0],[3,0]],"def":"A meal you pack up to enjoy outdoors."},{"word":"JUICE","spangram":false,"path":[[3,1],[3,2],[3,3],[3,4],[2,4]],"def":"A drink you can squeeze out of an orange."},{"word":"ROLL","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0]],"def":"A small round loaf of bread."},{"word":"CUP","spangram":false,"path":[[1,0],[1,1],[1,2]],"def":"A small open container to drink from."},{"word":"FORK","spangram":false,"path":[[1,3],[1,4],[0,4],[0,3]],"def":"A tool with little points called tines for picking up food."},{"word":"NUT","spangram":false,"path":[[0,2],[0,1],[0,0]],"def":"A snack with a hard shell, like a walnut."}]},{"name":"Get Dressed","emoji":"🧦","clue":"Pick an outfit from your closet.","tier":1,"width":5,"height":6,"grid":["HTOLC","ESHAT","SKCOS","HIRTB","HSTLE","OETIE"],"words":[{"word":"CLOTHES","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[1,1]],"def":"Things we wear to stay warm, cool or dry."},{"word":"HAT","spangram":false,"path":[[1,2],[1,3],[1,4]],"def":"Wear one on your head to shade your eyes."},{"word":"SOCK","spangram":false,"path":[[2,4],[2,3],[2,2],[2,1]],"def":"A soft cover for one foot that fits inside a shoe."},{"word":"SHIRT","spangram":false,"path":[[2,0],[3,0],[3,1],[3,2],[3,3]],"def":"A top with a hole for your head and one for each arm."},{"word":"BELT","spangram":false,"path":[[3,4],[4,4],[4,3],[4,2]],"def":"A band you buckle around your waist."},{"word":"SHOE","spangram":false,"path":[[4,1],[4,0],[5,0],[5,1]],"def":"It has a sole on the bottom and protects your foot."},{"word":"TIE","spangram":false,"path":[[5,2],[5,3],[5,4]],"def":"A strip of cloth that knots around your collar."}]},{"name":"After School","emoji":"🛝","clue":"Climb aboard at the playground.","tier":1,"width":5,"height":5,"grid":["SKRAP","SWING","EDILS","BENCH","SSARG"],"words":[{"word":"PARKS","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"Outdoor places where people can play or walk."},{"word":"SWING","spangram":false,"path":[[1,0],[1,1],[1,2],[1,3],[1,4]],"def":"A hanging seat that moves back and forth."},{"word":"SLIDE","spangram":false,"path":[[2,4],[2,3],[2,2],[2,1],[2,0]],"def":"A smooth slope you can ride down."},{"word":"BENCH","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3],[3,4]],"def":"A long seat with room for a friend."},{"word":"GRASS","spangram":false,"path":[[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"A green plant with thin leaves called blades."}]},{"name":"Splash Time","emoji":"🫧","clue":"Scrub away the mud and rinse off the bubbles.","tier":1,"width":5,"height":5,"grid":["LEWOT","MDUCK","AOFBU","SOAPT","SHTAB"],"words":[{"word":"BATHS","spangram":true,"path":[[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"Times when you get clean by sitting in water."},{"word":"SOAP","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3]],"def":"It helps water wash away oil and dirt."},{"word":"TUB","spangram":false,"path":[[3,4],[2,4],[2,3]],"def":"A big bowl you can sit in to wash."},{"word":"FOAM","spangram":false,"path":[[2,2],[2,1],[2,0],[1,0]],"def":"A crowd of tiny bubbles packed together."},{"word":"DUCK","spangram":false,"path":[[1,1],[1,2],[1,3],[1,4]],"def":"A yellow rubber bird that floats."},{"word":"TOWEL","spangram":false,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"A cloth that soaks up water to dry your skin."}]},{"name":"To the Rescue","emoji":"🚒","clue":"Hear the siren? Help is on the way!","tier":1,"width":5,"height":5,"grid":["ALARM","ERIFR","LADDE","ESOHE","RESCU"],"words":[{"word":"RESCUE","spangram":true,"path":[[4,0],[4,1],[4,2],[4,3],[4,4],[3,4]],"def":"To bring someone out of danger."},{"word":"HOSE","spangram":false,"path":[[3,3],[3,2],[3,1],[3,0]],"def":"A bendy tube that sprays water."},{"word":"LADDER","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4],[1,4]],"def":"Two long sides with steps called rungs between them."},{"word":"FIRE","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0]],"def":"Flames that give off heat and light."},{"word":"ALARM","spangram":false,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"A loud signal that warns you of danger."}]},{"name":"Feathered Friends","emoji":"🐦","clue":"Who lives up in the branches?","tier":1,"width":5,"height":5,"grid":["SGGEL","STTAI","ENKAE","WINGB","SDRIB"],"words":[{"word":"BIRDS","spangram":true,"path":[[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"Animals with feathers that hatch from eggs."},{"word":"WING","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3]],"def":"One of the parts a flying animal flaps to lift itself."},{"word":"BEAK","spangram":false,"path":[[3,4],[2,4],[2,3],[2,2]],"def":"The hard mouth a robin uses to grab a worm."},{"word":"NEST","spangram":false,"path":[[2,1],[2,0],[1,0],[1,1]],"def":"A safe spot built to hold eggs and chicks."},{"word":"TAIL","spangram":false,"path":[[1,2],[1,3],[1,4],[0,4]],"def":"The feathers at the back that help with steering."},{"word":"EGGS","spangram":false,"path":[[0,3],[0,2],[0,1],[0,0]],"def":"Oval cases in which baby chicks grow."}]},{"name":"Show a Feeling","emoji":"😊","clue":"What might a smile or a frown tell you?","tier":1,"width":4,"height":6,"grid":["MOOD","ALGS","DSAD","CDAM","ALMP","DUOR"],"words":[{"word":"MOODS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[1,3]],"def":"Ways you feel that can last for a while."},{"word":"GLAD","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0]],"def":"Happy that something good happened."},{"word":"SAD","spangram":false,"path":[[2,1],[2,2],[2,3]],"def":"Unhappy, like when you miss a friend."},{"word":"MAD","spangram":false,"path":[[3,3],[3,2],[3,1]],"def":"Angry, like when someone breaks your toy."},{"word":"CALM","spangram":false,"path":[[3,0],[4,0],[4,1],[4,2]],"def":"Quiet and peaceful inside."},{"word":"PROUD","spangram":false,"path":[[4,3],[5,3],[5,2],[5,1],[5,0]],"def":"Pleased about something you worked hard to do."}]},{"name":"Mix It Up","emoji":"🧁","clue":"Stir the batter and watch it rise.","tier":1,"width":5,"height":5,"grid":["BAKIN","UOLFG","RBOWL","VONAP","ENMIX"],"words":[{"word":"BAKING","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"Cooking food with dry heat in an oven."},{"word":"FLOUR","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0],[2,0]],"def":"A soft powder made by grinding grains such as wheat."},{"word":"BOWL","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4]],"def":"A deep round dish for mixing things."},{"word":"PAN","spangram":false,"path":[[3,4],[3,3],[3,2]],"def":"The dish that gives a cake its shape."},{"word":"OVEN","spangram":false,"path":[[3,1],[3,0],[4,0],[4,1]],"def":"The hot space where a cake cooks."},{"word":"MIX","spangram":false,"path":[[4,2],[4,3],[4,4]],"def":"To stir things together."}]},{"name":"Whiskers and Wags","emoji":"🐾","clue":"Animals that need our care at home.","tier":1,"width":4,"height":6,"grid":["BBIT","ARDR","SHBI","IFTA","DOGC","STEP"],"words":[{"word":"PETS","spangram":true,"path":[[5,3],[5,2],[5,1],[5,0]],"def":"Animals people keep as companions."},{"word":"DOG","spangram":false,"path":[[4,0],[4,1],[4,2]],"def":"A furry friend that barks."},{"word":"CAT","spangram":false,"path":[[4,3],[3,3],[3,2]],"def":"A furry friend with whiskers that can purr."},{"word":"FISH","spangram":false,"path":[[3,1],[3,0],[2,0],[2,1]],"def":"A pet that lives in a tank of water."},{"word":"BIRD","spangram":false,"path":[[2,2],[2,3],[1,3],[1,2]],"def":"A pet with a beak and feathers."},{"word":"RABBIT","spangram":false,"path":[[1,1],[1,0],[0,0],[0,1],[0,2],[0,3]],"def":"A hopping pet with long ears."}]},{"name":"Make a Picture","emoji":"🎨","clue":"Dip, dab and let the paper dry.","tier":1,"width":5,"height":5,"grid":["PAPER","DEREN","DOTLI","HSURB","PAINT"],"words":[{"word":"PAINT","spangram":true,"path":[[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"A colored liquid you can spread to make a picture."},{"word":"BRUSH","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"A handle with hairs at the end for making strokes."},{"word":"DOT","spangram":false,"path":[[2,0],[2,1],[2,2]],"def":"A little round mark."},{"word":"LINE","spangram":false,"path":[[2,3],[2,4],[1,4],[1,3]],"def":"A mark that travels from one point to another."},{"word":"RED","spangram":false,"path":[[1,2],[1,1],[1,0]],"def":"The color of a ripe strawberry."},{"word":"PAPER","spangram":false,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"A thin sheet made from pressed fibers."}]},{"name":"Step by Step","emoji":"🦘","clue":"How many ways can your feet move?","tier":1,"width":5,"height":5,"grid":["SEVOM","HOPRU","PIKSN","WALKB","ECNUO"],"words":[{"word":"MOVES","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"Different actions you can do with your body."},{"word":"HOP","spangram":false,"path":[[1,0],[1,1],[1,2]],"def":"Jump up and land on the same foot."},{"word":"RUN","spangram":false,"path":[[1,3],[1,4],[2,4]],"def":"Move so fast that both feet leave the ground between steps."},{"word":"SKIP","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0]],"def":"Take a step and a hop, then switch feet."},{"word":"WALK","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3]],"def":"Move one foot at a time, keeping at least one on the ground."},{"word":"BOUNCE","spangram":false,"path":[[3,4],[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"Spring up and down, as on a trampoline."}]},{"name":"Ready to Play","emoji":"🧸","clue":"Bits and pieces from the playroom.","tier":1,"width":4,"height":6,"grid":["KITE","KCOL","OLLB","DLLA","TOPB","SYOT"],"words":[{"word":"TOYS","spangram":true,"path":[[5,3],[5,2],[5,1],[5,0]],"def":"Things made for children to play with."},{"word":"TOP","spangram":false,"path":[[4,0],[4,1],[4,2]],"def":"Spin this on its point and see how long it stays up."},{"word":"BALL","spangram":false,"path":[[4,3],[3,3],[3,2],[3,1]],"def":"A round thing you can throw or catch."},{"word":"DOLL","spangram":false,"path":[[3,0],[2,0],[2,1],[2,2]],"def":"A toy made to look like a person."},{"word":"BLOCK","spangram":false,"path":[[2,3],[1,3],[1,2],[1,1],[1,0]],"def":"Stack one on another to build a tower."},{"word":"KITE","spangram":false,"path":[[0,0],[0,1],[0,2],[0,3]],"def":"A toy the wind lifts while you hold its string."}]},{"name":"Watch It Grow","emoji":"🌱","clue":"Dig a little hole for a plant.","tier":1,"width":5,"height":5,"grid":["DUBMR","EAFWO","LTRID","NSEED","EDRAG"],"words":[{"word":"GARDEN","spangram":true,"path":[[4,4],[4,3],[4,2],[4,1],[4,0],[3,0]],"def":"A patch of ground where you grow plants."},{"word":"SEED","spangram":false,"path":[[3,1],[3,2],[3,3],[3,4]],"def":"A tiny package with a baby plant inside."},{"word":"DIRT","spangram":false,"path":[[2,4],[2,3],[2,2],[2,1]],"def":"Loose earth you can dig with a shovel."},{"word":"LEAF","spangram":false,"path":[[2,0],[1,0],[1,1],[1,2]],"def":"A flat plant part that catches sunlight to make food."},{"word":"WORM","spangram":false,"path":[[1,3],[1,4],[0,4],[0,3]],"def":"A long animal with no legs that digs little tunnels."},{"word":"BUD","spangram":false,"path":[[0,2],[0,1],[0,0]],"def":"A baby leaf or flower that has not opened yet."}]},{"name":"Find My Face","emoji":"👃","clue":"Look in a mirror and point to these parts.","tier":1,"width":5,"height":5,"grid":["SECAF","EYESN","HCESO","INLIP","WORBS"],"words":[{"word":"FACES","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"The fronts of our heads, where our smiles show."},{"word":"EYES","spangram":false,"path":[[1,0],[1,1],[1,2],[1,3]],"def":"You blink these to keep them moist."},{"word":"NOSE","spangram":false,"path":[[1,4],[2,4],[2,3],[2,2]],"def":"Sniff with this to smell a flower."},{"word":"CHIN","spangram":false,"path":[[2,1],[2,0],[3,0],[3,1]],"def":"The bottom of your face, below your mouth."},{"word":"LIPS","spangram":false,"path":[[3,2],[3,3],[3,4],[4,4]],"def":"Press these together to say an M sound."},{"word":"BROW","spangram":false,"path":[[4,3],[4,2],[4,1],[4,0]],"def":"The ridge just above your eye."}]},{"name":"All Aboard","emoji":"🚂","clue":"Listen for the clack of wheels on rails.","tier":1,"width":5,"height":5,"grid":["DOORS","TAEST","TICKE","KCART","TRAIN"],"words":[{"word":"TRAIN","spangram":true,"path":[[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"A line of linked cars traveling on tracks."},{"word":"TRACK","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Two rails that guide the wheels."},{"word":"TICKET","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4],[1,4]],"def":"A pass that says you can ride."},{"word":"SEAT","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0]],"def":"The place you sit during the trip."},{"word":"DOORS","spangram":false,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"These open to let passengers on and off."}]},{"name":"Under the Stars","emoji":"⛺","clue":"Pack for a night in the woods.","tier":2,"width":5,"height":7,"grid":["OVEET","TSNRN","ASSLA","PMOCL","TTRAI","NETGN","CAMPI"],"words":[{"word":"CAMPING","spangram":true,"path":[[6,0],[6,1],[6,2],[6,3],[6,4],[5,4],[5,3]],"def":"Sleeping away from home in the outdoors."},{"word":"TENT","spangram":false,"path":[[5,2],[5,1],[5,0],[4,0]],"def":"A cloth shelter held up by poles."},{"word":"TRAIL","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4],[3,4]],"def":"A path marked out for walkers."},{"word":"COMPASS","spangram":false,"path":[[3,3],[3,2],[3,1],[3,0],[2,0],[2,1],[2,2]],"def":"A tool whose magnetic needle helps you find north."},{"word":"LANTERN","spangram":false,"path":[[2,3],[2,4],[1,4],[0,4],[0,3],[1,3],[1,2]],"def":"A light in a case you can carry or hang."},{"word":"STOVE","spangram":false,"path":[[1,1],[1,0],[0,0],[0,1],[0,2]],"def":"A portable cooker for warming up a meal."}]},{"name":"Count the Legs","emoji":"🐞","clue":"A spider has two legs too many for this club.","tier":2,"width":5,"height":6,"grid":["RICKE","CYLFT","HTOME","IEETL","NBTNA","SECTS"],"words":[{"word":"INSECTS","spangram":true,"path":[[3,0],[4,0],[5,0],[5,1],[5,2],[5,3],[5,4]],"def":"Animals with six legs and three main body parts as adults."},{"word":"ANT","spangram":false,"path":[[4,4],[4,3],[4,2]],"def":"A tiny worker that can leave a scent trail to food."},{"word":"BEETLE","spangram":false,"path":[[4,1],[3,1],[3,2],[3,3],[3,4],[2,4]],"def":"Its hard front wings protect the flying wings underneath."},{"word":"MOTH","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0]],"def":"A cousin of the butterfly that often flies at night."},{"word":"CRICKET","spangram":false,"path":[[1,0],[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"The male rubs his wings together to chirp."},{"word":"FLY","spangram":false,"path":[[1,3],[1,2],[1,1]],"def":"Unlike a bee, it has just one pair of wings for flying."}]},{"name":"At the Shore","emoji":"🐚","clue":"Look between the rocks when the sea pulls back.","tier":2,"width":6,"height":6,"grid":["OPEDIT","OLMUSS","HCRULE","INSHRL","LAPMII","GAESNA"],"words":[{"word":"TIDEPOOL","spangram":true,"path":[[0,5],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[1,1]],"def":"A pocket of sea water left among the rocks at low tide."},{"word":"MUSSEL","spangram":false,"path":[[1,2],[1,3],[1,4],[1,5],[2,5],[2,4]],"def":"A shellfish that anchors itself with strong threads."},{"word":"URCHIN","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0],[3,0],[3,1]],"def":"A spiny round animal with tiny tube feet."},{"word":"SHRIMP","spangram":false,"path":[[3,2],[3,3],[3,4],[4,4],[4,3],[4,2]],"def":"A small relative of the lobster that can dart backward."},{"word":"ALGAE","spangram":false,"path":[[4,1],[4,0],[5,0],[5,1],[5,2]],"def":"Sunlight users that range from tiny green specks to giant kelp."},{"word":"SNAIL","spangram":false,"path":[[5,3],[5,4],[5,5],[4,5],[3,5]],"def":"A slow traveler with one broad foot and a spiral shell."}]},{"name":"Center Stage","emoji":"🎭","clue":"The lights dim. Who remembers their lines?","tier":2,"width":6,"height":7,"grid":["ORPENE","PAINSC","STRUCE","COSTUM","TPIRCS","RACTOR","ETAEHT"],"words":[{"word":"THEATER","spangram":true,"path":[[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[5,0]],"def":"A building where people watch live plays."},{"word":"ACTOR","spangram":false,"path":[[5,1],[5,2],[5,3],[5,4],[5,5]],"def":"A person who plays a part in a show."},{"word":"SCRIPT","spangram":false,"path":[[4,5],[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"The written words and directions for a play."},{"word":"COSTUME","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3],[3,4],[3,5],[2,5]],"def":"Clothing that helps turn a performer into a character."},{"word":"CURTAIN","spangram":false,"path":[[2,4],[2,3],[2,2],[2,1],[1,1],[1,2],[1,3]],"def":"A hanging cloth that hides the stage until the show begins."},{"word":"SCENE","spangram":false,"path":[[1,4],[1,5],[0,5],[0,4],[0,3]],"def":"One part of a play, usually set in a single place."},{"word":"PROPS","spangram":false,"path":[[0,2],[0,1],[0,0],[1,0],[2,0]],"def":"Objects a performer uses, like a pretend phone."}]},{"name":"Goal Rush","emoji":"⚽","clue":"One ball, two nets and a field full of feet.","tier":2,"width":6,"height":6,"grid":["SOCCER","ELKCAT","DRIBBL","KLAOGE","EEPERR","EEREFE"],"words":[{"word":"SOCCER","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5]],"def":"A team sport played mostly with your feet."},{"word":"TACKLE","spangram":false,"path":[[1,5],[1,4],[1,3],[1,2],[1,1],[1,0]],"def":"Challenge another player to take the ball with your feet."},{"word":"DRIBBLE","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4],[2,5],[3,5]],"def":"Move with the ball by giving it little taps."},{"word":"GOAL","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1]],"def":"Score one when the whole ball crosses the line between the posts."},{"word":"KEEPER","spangram":false,"path":[[3,0],[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"The player who can use hands inside their own penalty area."},{"word":"REFEREE","spangram":false,"path":[[4,5],[5,5],[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"The person who blows a whistle to enforce the rules."}]},{"name":"Set Sail","emoji":"⛵","clue":"Catch a breeze and steer out of the harbor.","tier":2,"width":5,"height":7,"grid":["SAILI","SAMGN","THULL","EDDUR","RANCH","CEDRO","KKEEL"],"words":[{"word":"SAILING","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"Traveling by boat with the help of wind."},{"word":"MAST","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0]],"def":"A tall pole that holds up the sails."},{"word":"HULL","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4]],"def":"The main body of a boat, where it meets the water."},{"word":"RUDDER","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0],[4,0]],"def":"A flat blade in the water that turns a boat."},{"word":"ANCHOR","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4],[5,4],[5,3]],"def":"A heavy hook that grips the bottom to hold a boat in place."},{"word":"DECK","spangram":false,"path":[[5,2],[5,1],[5,0],[6,0]],"def":"The floor you walk on aboard a ship."},{"word":"KEEL","spangram":false,"path":[[6,1],[6,2],[6,3],[6,4]],"def":"A long fin below a sailboat that helps keep it from sliding sideways."}]},{"name":"Mission Control","emoji":"🤖","clue":"Build a helper that can sense, think and move.","tier":2,"width":6,"height":6,"grid":["ROBOTS","SROTOM","ENSORC","TABEDO","TMRASR","ERYGEA"],"words":[{"word":"ROBOTS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5]],"def":"Machines that follow instructions to carry out tasks."},{"word":"MOTOR","spangram":false,"path":[[1,5],[1,4],[1,3],[1,2],[1,1]],"def":"A part that turns energy into motion."},{"word":"SENSOR","spangram":false,"path":[[1,0],[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"A part that detects changes, like a light getting brighter."},{"word":"CODE","spangram":false,"path":[[2,5],[3,5],[3,4],[3,3]],"def":"Instructions written in a language a computer can follow."},{"word":"BATTERY","spangram":false,"path":[[3,2],[3,1],[3,0],[4,0],[5,0],[5,1],[5,2]],"def":"A device that stores chemical energy and supplies electricity."},{"word":"GEARS","spangram":false,"path":[[5,3],[5,4],[5,5],[4,5],[4,4]],"def":"Wheels whose teeth fit together to pass on motion."},{"word":"ARM","spangram":false,"path":[[4,3],[4,2],[4,1]],"def":"A jointed part that reaches out to pick things up."}]},{"name":"A Slice to Share","emoji":"🍕","clue":"Build a hot pie with a crispy edge.","tier":2,"width":5,"height":7,"grid":["PIZZA","HGUOD","SAUCE","EVILO","CRUST","PPERC","EPNRO"],"words":[{"word":"PIZZA","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"A flat bread baked with toppings and often cut into wedges."},{"word":"DOUGH","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1],[1,0]],"def":"A soft mixture of flour and water you can stretch."},{"word":"SAUCE","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"A thick liquid often made with tomatoes."},{"word":"OLIVE","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"A small fruit with a pit that can be pressed for oil."},{"word":"CRUST","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"The firm baked edge you can hold."},{"word":"CORN","spangram":false,"path":[[5,4],[6,4],[6,3],[6,2]],"def":"A topping of yellow kernels cut off a cob."},{"word":"PEPPER","spangram":false,"path":[[6,1],[6,0],[5,0],[5,1],[5,2],[5,3]],"def":"A vegetable topping that can be sweet or spicy."}]},{"name":"In the Workshop","emoji":"🛠️","clue":"Find the right tool for each job.","tier":2,"width":5,"height":7,"grid":["BLOOT","OXHAM","ASREM","WWREN","LRDHC","EILLN","VELTU"],"words":[{"word":"TOOLBOX","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[1,1]],"def":"A case for carrying things you use to make repairs."},{"word":"HAMMER","spangram":false,"path":[[1,2],[1,3],[1,4],[2,4],[2,3],[2,2]],"def":"Swing the flat end to drive a nail into wood."},{"word":"SAW","spangram":false,"path":[[2,1],[2,0],[3,0]],"def":"A row of sharp teeth cuts through wood as the blade moves."},{"word":"WRENCH","spangram":false,"path":[[3,1],[3,2],[3,3],[3,4],[4,4],[4,3]],"def":"Grip a nut with this and twist it tight."},{"word":"DRILL","spangram":false,"path":[[4,2],[4,1],[5,1],[5,2],[5,3]],"def":"A spinning tool for making holes."},{"word":"NUT","spangram":false,"path":[[5,4],[6,4],[6,3]],"def":"A ring with grooves inside that screws onto a bolt."},{"word":"LEVEL","spangram":false,"path":[[6,2],[6,1],[6,0],[5,0],[4,0]],"def":"A bubble between two lines tells you if a shelf is straight."}]},{"name":"Postmarked","emoji":"✉️","clue":"Send a message across the country on paper.","tier":2,"width":5,"height":8,"grid":["OPEEE","LEVNG","PACKA","RETTE","RESSL","DDAPM","OXSTA","BLIAM"],"words":[{"word":"MAILBOX","spangram":true,"path":[[7,4],[7,3],[7,2],[7,1],[7,0],[6,0],[6,1]],"def":"The place where your letters arrive."},{"word":"STAMP","spangram":false,"path":[[6,2],[6,3],[6,4],[5,4],[5,3]],"def":"A small label showing that delivery has been paid for."},{"word":"ADDRESS","spangram":false,"path":[[5,2],[5,1],[5,0],[4,0],[4,1],[4,2],[4,3]],"def":"The street, city and other details telling a carrier where to go."},{"word":"LETTER","spangram":false,"path":[[4,4],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"A written message to another person."},{"word":"PACKAGE","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4],[1,4],[0,4]],"def":"Something wrapped or boxed up to send."},{"word":"ENVELOPE","spangram":false,"path":[[0,3],[1,3],[1,2],[1,1],[1,0],[0,0],[0,1],[0,2]],"def":"A paper pocket you seal around a message."}]},{"name":"Cold Feet","emoji":"🧊","clue":"Animals of the far north, where sea ice forms.","tier":2,"width":5,"height":6,"grid":["HWRAN","AEFOX","LRAHL","USSEA","RLAWC","ARCTI"],"words":[{"word":"ARCTIC","spangram":true,"path":[[5,0],[5,1],[5,2],[5,3],[5,4],[4,4]],"def":"The cold region around the North Pole."},{"word":"WALRUS","spangram":false,"path":[[4,3],[4,2],[4,1],[4,0],[3,0],[3,1]],"def":"A whiskered swimmer with two long tusks."},{"word":"SEAL","spangram":false,"path":[[3,2],[3,3],[3,4],[2,4]],"def":"A flippered mammal with a warm layer of fat called blubber."},{"word":"HARE","spangram":false,"path":[[2,3],[2,2],[2,1],[1,1]],"def":"A fast runner with big back feet and long ears."},{"word":"FOX","spangram":false,"path":[[1,2],[1,3],[1,4]],"def":"A bushy-tailed hunter whose fur can turn white in winter."},{"word":"NARWHAL","spangram":false,"path":[[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[2,0]],"def":"A whale with a long spiral tusk that is really a tooth."}]},{"name":"A Dry Place","emoji":"🌵","clue":"Take plenty of water. Rain rarely falls here.","tier":2,"width":5,"height":7,"grid":["RESED","TCAME","ENUDL","OASIS","ACNUS","CDRAZ","TUSLI"],"words":[{"word":"DESERT","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0],[1,0]],"def":"A region with very little rain or snow."},{"word":"CAMEL","spangram":false,"path":[[1,1],[1,2],[1,3],[1,4],[2,4]],"def":"A traveler that stores fat in one or two humps."},{"word":"DUNE","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0]],"def":"A hill of sand piled up by the wind."},{"word":"OASIS","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3],[3,4]],"def":"A green spot where water reaches the surface."},{"word":"SUN","spangram":false,"path":[[4,4],[4,3],[4,2]],"def":"Its rays make the sand hot in the Sahara."},{"word":"CACTUS","spangram":false,"path":[[4,1],[4,0],[5,0],[6,0],[6,1],[6,2]],"def":"A plant that holds water in its thick stem."},{"word":"LIZARD","spangram":false,"path":[[6,3],[6,4],[5,4],[5,3],[5,2],[5,1]],"def":"A scaly reptile that may bask on a warm rock."}]},{"name":"Hide and Seek","emoji":"🦉","clue":"Meet the animals in the woods.","tier":2,"width":5,"height":7,"grid":["FORES","DLWOT","EERBA","SREGD","QUIRR","EELKE","SOOML"],"words":[{"word":"FOREST","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"A large area covered with trees."},{"word":"OWL","spangram":false,"path":[[1,3],[1,2],[1,1]],"def":"A bird with soft feathers that help it fly quietly."},{"word":"DEER","spangram":false,"path":[[1,0],[2,0],[2,1],[2,2]],"def":"A hoofed animal that can grow a new set of antlers every year."},{"word":"BADGER","spangram":false,"path":[[2,3],[2,4],[3,4],[3,3],[3,2],[3,1]],"def":"A short-legged burrower with powerful digging claws."},{"word":"SQUIRREL","spangram":false,"path":[[3,0],[4,0],[4,1],[4,2],[4,3],[4,4],[5,4],[6,4]],"def":"An animal that hides nuts and sometimes plants trees by mistake."},{"word":"MOOSE","spangram":false,"path":[[6,3],[6,2],[6,1],[6,0],[5,0]],"def":"The largest member of the deer family."},{"word":"ELK","spangram":false,"path":[[5,1],[5,2],[5,3]],"def":"A big deer whose call sounds like a bugle."}]},{"name":"What Time Is It?","emoji":"⏰","clue":"Follow the hands as they go around the dial.","tier":2,"width":5,"height":6,"grid":["ALANO","RNDNO","MOCES","INUTE","MRUOH","CLOCK"],"words":[{"word":"CLOCK","spangram":true,"path":[[5,0],[5,1],[5,2],[5,3],[5,4]],"def":"A device that tells the time."},{"word":"HOUR","spangram":false,"path":[[4,4],[4,3],[4,2],[4,1]],"def":"The time it takes the long minute hand to go all the way around."},{"word":"MINUTE","spangram":false,"path":[[4,0],[3,0],[3,1],[3,2],[3,3],[3,4]],"def":"Sixty of these fit in one hour."},{"word":"SECOND","spangram":false,"path":[[2,4],[2,3],[2,2],[2,1],[1,1],[1,2]],"def":"One tick of a typical wall clock."},{"word":"NOON","spangram":false,"path":[[1,3],[1,4],[0,4],[0,3]],"def":"Twelve o’clock in the middle of the day."},{"word":"ALARM","spangram":false,"path":[[0,2],[0,1],[0,0],[1,0],[2,0]],"def":"A sound set to go off at a chosen time."}]},{"name":"Hidden Treasure","emoji":"🏴‍☠️","clue":"An X on the map marks the spot.","tier":2,"width":6,"height":6,"grid":["AMSNIO","PRUBYC","SHOVEL","DNALSI","SCHEST","ETARIP"],"words":[{"word":"PIRATES","spangram":true,"path":[[5,5],[5,4],[5,3],[5,2],[5,1],[5,0],[4,0]],"def":"People who rob ships at sea."},{"word":"CHEST","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4],[4,5]],"def":"A large box with a lid to guard valuables."},{"word":"ISLAND","spangram":false,"path":[[3,5],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Land with water on all sides."},{"word":"SHOVEL","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4],[2,5]],"def":"A tool with a broad blade for digging in the sand."},{"word":"COINS","spangram":false,"path":[[1,5],[0,5],[0,4],[0,3],[0,2]],"def":"Flat pieces of metal used as money."},{"word":"MAP","spangram":false,"path":[[0,1],[0,0],[1,0]],"def":"A drawing from above that can show where to dig."},{"word":"RUBY","spangram":false,"path":[[1,1],[1,2],[1,3],[1,4]],"def":"A precious stone known for its deep red color."}]},{"name":"Checkmate","emoji":"♟️","clue":"Six kinds of pieces share a board of 64 squares.","tier":2,"width":5,"height":7,"grid":["SSEHC","PAWNS","KKOOR","NIGHT","OHSIB","PGNIK","QUEEN"],"words":[{"word":"CHESS","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"A game of strategy where each side starts with sixteen pieces."},{"word":"PAWNS","spangram":false,"path":[[1,0],[1,1],[1,2],[1,3],[1,4]],"def":"These pieces move forward but capture diagonally."},{"word":"ROOK","spangram":false,"path":[[2,4],[2,3],[2,2],[2,1]],"def":"It looks like a castle tower and moves in straight rows or columns."},{"word":"KNIGHT","spangram":false,"path":[[2,0],[3,0],[3,1],[3,2],[3,3],[3,4]],"def":"The horse-shaped piece jumps in an L shape."},{"word":"BISHOP","spangram":false,"path":[[4,4],[4,3],[4,2],[4,1],[4,0],[5,0]],"def":"It moves diagonally and always stays on the same color."},{"word":"QUEEN","spangram":false,"path":[[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"This piece combines the moves of a rook and a bishop."},{"word":"KING","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1]],"def":"Protect this piece from checkmate."}]},{"name":"Spring Blooms","emoji":"🌷","clue":"Pick a colorful bouquet.","tier":2,"width":5,"height":6,"grid":["FLOWE","SORSR","EDAIS","YLUTY","LIPPO","ILYPP"],"words":[{"word":"FLOWERS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"The parts of many plants where seeds form."},{"word":"ROSE","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0]],"def":"Its fragrant blooms often grow on stems with sharp prickles."},{"word":"DAISY","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4],[3,4]],"def":"Its yellow center is really a crowd of tiny flowers."},{"word":"TULIP","spangram":false,"path":[[3,3],[3,2],[3,1],[4,1],[4,2]],"def":"A cup-shaped spring bloom that grows from a bulb."},{"word":"POPPY","spangram":false,"path":[[4,3],[4,4],[5,4],[5,3],[5,2]],"def":"Its delicate petals look like crumpled tissue paper."},{"word":"LILY","spangram":false,"path":[[5,1],[5,0],[4,0],[3,0]],"def":"A bloom with six showy parts and long pollen-covered tips."}]},{"name":"Up and Away","emoji":"🛫","clue":"Buckle up before takeoff.","tier":2,"width":6,"height":6,"grid":["SSAPET","ENGERA","TOWERG","YAWNUR","TPILOT","ROPRIA"],"words":[{"word":"AIRPORT","spangram":true,"path":[[5,5],[5,4],[5,3],[5,2],[5,1],[5,0],[4,0]],"def":"A place where planes land and take off."},{"word":"PILOT","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4],[4,5]],"def":"A person trained to fly an aircraft."},{"word":"RUNWAY","spangram":false,"path":[[3,5],[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"A long strip where a plane speeds up to lift off."},{"word":"TOWER","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"The high room where controllers direct planes."},{"word":"GATE","spangram":false,"path":[[2,5],[1,5],[0,5],[0,4]],"def":"The numbered place where you wait to board."},{"word":"PASSENGER","spangram":false,"path":[[0,3],[0,2],[0,1],[0,0],[1,0],[1,1],[1,2],[1,3],[1,4]],"def":"A person traveling aboard the plane."}]},{"name":"In the Ring","emoji":"🎪","clue":"Look up to see a daring act under the big top.","tier":2,"width":6,"height":6,"grid":["TABORC","TLOWNA","ECEZEP","NERTRA","TLGGUJ","CIRCUS"],"words":[{"word":"CIRCUS","spangram":true,"path":[[5,0],[5,1],[5,2],[5,3],[5,4],[5,5]],"def":"A show with acrobats, clowns and other performers."},{"word":"JUGGLER","spangram":false,"path":[[4,5],[4,4],[4,3],[4,2],[4,1],[3,1],[3,2]],"def":"A performer who keeps tossing and catching several things at once."},{"word":"TRAPEZE","spangram":false,"path":[[3,3],[3,4],[3,5],[2,5],[2,4],[2,3],[2,2]],"def":"A short swinging bar hanging from two ropes."},{"word":"CLOWN","spangram":false,"path":[[2,1],[1,1],[1,2],[1,3],[1,4]],"def":"A comic performer who tries to make you laugh."},{"word":"ACROBAT","spangram":false,"path":[[1,5],[0,5],[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"A performer who does flips and balances."},{"word":"TENT","spangram":false,"path":[[1,0],[2,0],[3,0],[4,0]],"def":"The big cloth roof and walls that shelter the show."}]},{"name":"Tapping Out a Beat","emoji":"🪘","clue":"Count to four and clap along.","tier":2,"width":6,"height":5,"grid":["SHAKER","MURDPM","ESTSTO","ROPMET","RHYTHM"],"words":[{"word":"RHYTHM","spangram":true,"path":[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5]],"def":"The pattern of long and short sounds and pauses."},{"word":"TEMPO","spangram":false,"path":[[3,5],[3,4],[3,3],[3,2],[3,1]],"def":"How fast or slow the beat goes."},{"word":"REST","spangram":false,"path":[[3,0],[2,0],[2,1],[2,2]],"def":"A sign telling a musician how long to stay silent."},{"word":"STOMP","spangram":false,"path":[[2,3],[2,4],[2,5],[1,5],[1,4]],"def":"Bring your foot down hard to mark the beat."},{"word":"DRUM","spangram":false,"path":[[1,3],[1,2],[1,1],[1,0]],"def":"An instrument whose stretched surface shakes when struck."},{"word":"SHAKER","spangram":false,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5]],"def":"An instrument with little pieces inside that rattle."}]},{"name":"Ready to Erupt","emoji":"🌋","clue":"Rock melts below ground and pours out above.","tier":3,"width":6,"height":7,"grid":["AGANDI","SHSAIS","MICEOB","UPRETA","LAVACR","AMGAMO","VOLCAN"],"words":[{"word":"VOLCANO","spangram":true,"path":[[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[5,5]],"def":"An opening where melted rock, ash and gas can escape from Earth."},{"word":"MAGMA","spangram":false,"path":[[5,4],[5,3],[5,2],[5,1],[5,0]],"def":"Melted rock beneath Earth’s surface."},{"word":"LAVA","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3]],"def":"The new name for melted rock once it reaches the surface."},{"word":"CRATER","spangram":false,"path":[[4,4],[4,5],[3,5],[3,4],[3,3],[3,2]],"def":"A bowl-shaped hollow around a volcanic opening."},{"word":"PUMICE","spangram":false,"path":[[3,1],[3,0],[2,0],[2,1],[2,2],[2,3]],"def":"A volcanic rock so full of gas bubbles that it can float."},{"word":"OBSIDIAN","spangram":false,"path":[[2,4],[2,5],[1,5],[0,5],[0,4],[1,4],[1,3],[0,3]],"def":"Dark volcanic glass formed when lava cools very quickly."},{"word":"ASH","spangram":false,"path":[[0,2],[1,2],[1,1]],"def":"Tiny fragments of rock and glass blasted into the air."},{"word":"GAS","spangram":false,"path":[[0,1],[0,0],[1,0]],"def":"A substance that spreads out to fill space. Steam escaping a vent is one."}]},{"name":"Chart the Heavens","emoji":"🔭","clue":"Find patterns of stars in the night sky.","tier":3,"width":6,"height":7,"grid":["LLETSN","ATIONO","OIROSC","NCYGNU","YLOELS","RRASEI","ADCOAR"],"words":[{"word":"CONSTELLATIONS","spangram":true,"path":[[2,5],[1,5],[0,5],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[1,1],[1,2],[1,3],[1,4],[2,4]],"def":"Named regions of the sky, often linked to pictures made of stars."},{"word":"ORION","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0],[3,0]],"def":"The hunter with three bright stars in a row for a belt."},{"word":"CYGNUS","spangram":false,"path":[[3,1],[3,2],[3,3],[3,4],[3,5],[4,5]],"def":"The swan whose bright stars form the Northern Cross."},{"word":"LEO","spangram":false,"path":[[4,4],[4,3],[4,2]],"def":"The lion with a curve of stars like a backward question mark."},{"word":"LYRA","spangram":false,"path":[[4,1],[4,0],[5,0],[6,0]],"def":"The little harp that contains the bright star Vega."},{"word":"DRACO","spangram":false,"path":[[6,1],[5,1],[5,2],[6,2],[6,3]],"def":"The dragon winding between the Great and Little Bears."},{"word":"ARIES","spangram":false,"path":[[6,4],[6,5],[5,5],[5,4],[5,3]],"def":"The ram with the golden fleece in Greek myth."}]},{"name":"Pulling in Pairs","emoji":"🧲","clue":"Opposite poles stick together.","tier":3,"width":5,"height":7,"grid":["IDLFL","ROEIE","CNREP","OMTCA","SPTTR","SAAST","MAGNE"],"words":[{"word":"MAGNETS","spangram":true,"path":[[6,0],[6,1],[6,2],[6,3],[6,4],[5,4],[5,3]],"def":"Objects with a north pole and a south pole that can pull on iron."},{"word":"ATTRACT","spangram":false,"path":[[5,2],[4,2],[4,3],[4,4],[3,4],[3,3],[3,2]],"def":"Pull toward one another, as unlike poles do."},{"word":"REPEL","spangram":false,"path":[[2,2],[2,3],[2,4],[1,4],[0,4]],"def":"Push apart, as two north poles do."},{"word":"FIELD","spangram":false,"path":[[0,3],[1,3],[1,2],[0,2],[0,1]],"def":"The invisible region where a magnetic force can act."},{"word":"IRON","spangram":false,"path":[[0,0],[1,0],[1,1],[2,1]],"def":"A metal found in steel that sticks strongly to a magnet."},{"word":"COMPASS","spangram":false,"path":[[2,0],[3,0],[3,1],[4,1],[5,1],[5,0],[4,0]],"def":"A direction finder whose needle lines up with Earth’s magnetic field."}]},{"name":"Secret of the Leaf","emoji":"🌿","clue":"A green factory turns sunshine into food.","tier":3,"width":6,"height":7,"grid":["SOTOHP","YNTHES","GYXOSI","ENWATE","THGILR","SAROMA","UGSTAT"],"words":[{"word":"PHOTOSYNTHESIS","spangram":true,"path":[[0,5],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[1,1],[1,2],[1,3],[1,4],[1,5],[2,5],[2,4]],"def":"How a plant uses light energy to build sugars from water and carbon dioxide."},{"word":"OXYGEN","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0],[3,0],[3,1]],"def":"The gas leaves release that we need to breathe."},{"word":"WATER","spangram":false,"path":[[3,2],[3,3],[3,4],[3,5],[4,5]],"def":"A liquid carried up from the roots through tiny tubes."},{"word":"LIGHT","spangram":false,"path":[[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"Energy from the Sun that powers the process."},{"word":"SUGAR","spangram":false,"path":[[5,0],[6,0],[6,1],[5,1],[5,2]],"def":"Food the plant makes and uses to grow."},{"word":"STOMATA","spangram":false,"path":[[6,2],[6,3],[5,3],[5,4],[5,5],[6,5],[6,4]],"def":"Tiny pores that open and close to let gases in and out of a leaf."}]},{"name":"Chips Off the Block","emoji":"💎","clue":"Scratch, streak and shine help identify these natural solids.","tier":3,"width":6,"height":7,"grid":["ARENIM","LSQUAR","MAIDCT","OMUSLZ","NGYPAT","DETILA","TOPAZH"],"words":[{"word":"MINERALS","spangram":true,"path":[[0,5],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[1,1]],"def":"Natural solids with atoms arranged in repeating patterns."},{"word":"QUARTZ","spangram":false,"path":[[1,2],[1,3],[1,4],[1,5],[2,5],[3,5]],"def":"A common mineral found in sand and used to keep watches ticking."},{"word":"TALC","spangram":false,"path":[[4,5],[4,4],[3,4],[2,4]],"def":"The softest mineral on the Mohs scale. A fingernail scratches it easily."},{"word":"DIAMOND","spangram":false,"path":[[2,3],[2,2],[2,1],[2,0],[3,0],[4,0],[5,0]],"def":"A crystal of carbon that tops the Mohs hardness scale."},{"word":"TOPAZ","spangram":false,"path":[[6,0],[6,1],[6,2],[6,3],[6,4]],"def":"A hard gemstone that can be golden yellow or blue."},{"word":"HALITE","spangram":false,"path":[[6,5],[5,5],[5,4],[5,3],[5,2],[5,1]],"def":"The mineral name for ordinary table salt."},{"word":"GYPSUM","spangram":false,"path":[[4,1],[4,2],[4,3],[3,3],[3,2],[3,1]],"def":"A soft mineral used to make plaster and wallboard."}]},{"name":"Seats of Power","emoji":"🏛️","clue":"Where do these countries’ governments meet?","tier":3,"width":5,"height":8,"grid":["TIPAC","ALDRO","OSIEM","TTRDA","WAMAM","ATILI","KOAIB","YONRO"],"words":[{"word":"CAPITALS","spangram":true,"path":[[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[1,1],[2,1]],"def":"Cities that serve as centers of government."},{"word":"OTTAWA","spangram":false,"path":[[2,0],[3,0],[3,1],[4,1],[4,0],[5,0]],"def":"Canada’s capital stands across a river from the province of Quebec."},{"word":"TOKYO","spangram":false,"path":[[5,1],[6,1],[6,0],[7,0],[7,1]],"def":"Japan’s capital on the island of Honshu."},{"word":"NAIROBI","spangram":false,"path":[[7,2],[6,2],[6,3],[7,3],[7,4],[6,4],[5,4]],"def":"Kenya’s capital has a national park where wild lions roam."},{"word":"LIMA","spangram":false,"path":[[5,3],[5,2],[4,2],[4,3]],"def":"Peru’s capital sits beside the Pacific Ocean."},{"word":"MADRID","spangram":false,"path":[[4,4],[3,4],[3,3],[3,2],[2,2],[1,2]],"def":"Spain’s capital lies near the center of the country."},{"word":"ROME","spangram":false,"path":[[1,3],[1,4],[2,4],[2,3]],"def":"Italy’s capital was once the center of an ancient empire."}]},{"name":"Go with the Flow","emoji":"🏞️","clue":"Follow the current from the mountains to the sea.","tier":3,"width":5,"height":8,"grid":["ELTAE","DREDS","MEANT","YRATU","RIBUA","TECRR","SSOUY","REVIR"],"words":[{"word":"RIVERS","spangram":true,"path":[[7,4],[7,3],[7,2],[7,1],[7,0],[6,0]],"def":"Large natural streams of moving water."},{"word":"SOURCE","spangram":false,"path":[[6,1],[6,2],[6,3],[5,3],[5,2],[5,1]],"def":"The place where a stream begins."},{"word":"TRIBUTARY","spangram":false,"path":[[5,0],[4,0],[4,1],[4,2],[4,3],[3,3],[3,2],[3,1],[3,0]],"def":"A smaller stream that flows into a larger one."},{"word":"MEANDER","spangram":false,"path":[[2,0],[2,1],[2,2],[2,3],[1,3],[1,2],[1,1]],"def":"A sweeping bend in a winding channel."},{"word":"DELTA","spangram":false,"path":[[1,0],[0,0],[0,1],[0,2],[0,3]],"def":"Land built up as flowing water slows and drops sand and mud."},{"word":"ESTUARY","spangram":false,"path":[[0,4],[1,4],[2,4],[3,4],[4,4],[5,4],[6,4]],"def":"A coastal place where fresh water mixes with salty ocean water."}]},{"name":"Fair Shares","emoji":"🍰","clue":"Share one cake in equal pieces.","tier":3,"width":6,"height":8,"grid":["FRACTI","MUNSNO","ERATOR","IMONED","NATORH","HTHDNU","GFLRED","IEAHHT"],"words":[{"word":"FRACTIONS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[1,4],[1,3]],"def":"Numbers that can describe parts of a whole."},{"word":"NUMERATOR","spangram":false,"path":[[1,2],[1,1],[1,0],[2,0],[2,1],[2,2],[2,3],[2,4],[2,5]],"def":"The top number, showing how many parts we count."},{"word":"DENOMINATOR","spangram":false,"path":[[3,5],[3,4],[3,3],[3,2],[3,1],[3,0],[4,0],[4,1],[4,2],[4,3],[4,4]],"def":"The bottom number, showing how many equal parts make one whole."},{"word":"HUNDREDTH","spangram":false,"path":[[4,5],[5,5],[5,4],[5,3],[6,3],[6,4],[6,5],[7,5],[7,4]],"def":"One of a hundred equal shares."},{"word":"HALF","spangram":false,"path":[[7,3],[7,2],[6,2],[6,1]],"def":"One of two equal shares."},{"word":"EIGHTH","spangram":false,"path":[[7,1],[7,0],[6,0],[5,0],[5,1],[5,2]],"def":"One of eight equal shares."}]},{"name":"Lift That Load","emoji":"⚙️","clue":"Trade distance for force to make heavy work easier.","tier":3,"width":6,"height":7,"grid":["SENIHC","LLEWHA","EXLEEM","VAPMAR","ESCREW","REGDEW","PULLEY"],"words":[{"word":"MACHINES","spangram":true,"path":[[2,5],[1,5],[0,5],[0,4],[0,3],[0,2],[0,1],[0,0]],"def":"Devices that can change the size or direction of a force."},{"word":"LEVER","spangram":false,"path":[[1,0],[2,0],[3,0],[4,0],[5,0]],"def":"A stiff bar that turns around a support, like a seesaw."},{"word":"PULLEY","spangram":false,"path":[[6,0],[6,1],[6,2],[6,3],[6,4],[6,5]],"def":"A grooved wheel that guides a rope, like the one on a flagpole."},{"word":"WEDGE","spangram":false,"path":[[5,5],[5,4],[5,3],[5,2],[5,1]],"def":"A tool that tapers to an edge and pushes things apart."},{"word":"SCREW","spangram":false,"path":[[4,1],[4,2],[4,3],[4,4],[4,5]],"def":"A sloping path wrapped around a cylinder."},{"word":"RAMP","spangram":false,"path":[[3,5],[3,4],[3,3],[3,2]],"def":"A slope you can push a cart up instead of lifting it."},{"word":"AXLE","spangram":false,"path":[[3,1],[2,1],[1,1],[1,2]],"def":"A shaft through the center of a wheel."},{"word":"WHEEL","spangram":false,"path":[[1,3],[1,4],[2,4],[2,3],[2,2]],"def":"The round part that turns around an axle."}]},{"name":"No Backbone","emoji":"🪼","clue":"These animals manage without a spine.","tier":3,"width":6,"height":8,"grid":["TAETRE","ERBINV","SSPONG","LAROCE","JELLYF","BOLHSI","SRSPSA","TELUGW"],"words":[{"word":"INVERTEBRATES","spangram":true,"path":[[1,3],[1,4],[1,5],[0,5],[0,4],[0,3],[0,2],[1,2],[1,1],[0,1],[0,0],[1,0],[2,0]],"def":"Animals without a backbone, from worms to giant squid."},{"word":"SPONGE","spangram":false,"path":[[2,1],[2,2],[2,3],[2,4],[2,5],[3,5]],"def":"An animal that feeds by filtering water through its pores."},{"word":"CORAL","spangram":false,"path":[[3,4],[3,3],[3,2],[3,1],[3,0]],"def":"Tiny animals that can live together and build reefs."},{"word":"JELLYFISH","spangram":false,"path":[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5],[5,5],[5,4],[5,3]],"def":"A drifting animal with a soft bell and stinging tentacles."},{"word":"LOBSTER","spangram":false,"path":[[5,2],[5,1],[5,0],[6,0],[7,0],[7,1],[6,1]],"def":"A crustacean that sheds its hard outer shell to grow."},{"word":"SLUG","spangram":false,"path":[[6,2],[7,2],[7,3],[7,4]],"def":"A soft crawler related to snails, usually without a visible shell."},{"word":"WASP","spangram":false,"path":[[7,5],[6,5],[6,4],[6,3]],"def":"A six-legged insect that can build a paper nest."}]},{"name":"Journey of a Drop","emoji":"🌧️","clue":"A puddle vanishes, a cloud forms and rain falls.","tier":3,"width":6,"height":8,"grid":["AVEELC","PORATY","AVNOIC","PORCOR","SNEDNE","ATIONT","FONURA","FRAINW"],"words":[{"word":"WATERCYCLE","spangram":true,"path":[[7,5],[6,5],[5,5],[4,5],[3,5],[2,5],[1,5],[0,5],[0,4],[0,3]],"def":"The continuous journey of water between land, sea and air."},{"word":"EVAPORATION","spangram":false,"path":[[0,2],[0,1],[0,0],[1,0],[1,1],[1,2],[1,3],[1,4],[2,4],[2,3],[2,2]],"def":"Liquid water escapes from a surface as an invisible gas."},{"word":"VAPOR","spangram":false,"path":[[2,1],[2,0],[3,0],[3,1],[3,2]],"def":"The invisible gas form of water."},{"word":"CONDENSATION","spangram":false,"path":[[3,3],[3,4],[4,4],[4,3],[4,2],[4,1],[4,0],[5,0],[5,1],[5,2],[5,3],[5,4]],"def":"Water vapor cools into drops, like those on a cold glass."},{"word":"RUNOFF","spangram":false,"path":[[6,4],[6,3],[6,2],[6,1],[6,0],[7,0]],"def":"Water that flows across the ground after rain or melting snow."},{"word":"RAIN","spangram":false,"path":[[7,1],[7,2],[7,3],[7,4]],"def":"Drops of water falling from clouds."}]},{"name":"Frame of Bones","emoji":"🦴","clue":"From the crown of your head to your shins.","tier":3,"width":6,"height":7,"grid":["LLIVLE","EASLLP","TAPUKS","RADIUS","AIBITR","ONFEMU","TELEKS"],"words":[{"word":"SKELETON","spangram":true,"path":[[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[5,0],[5,1]],"def":"The framework of bones that supports your body."},{"word":"FEMUR","spangram":false,"path":[[5,2],[5,3],[5,4],[5,5],[4,5]],"def":"The bone in your thigh, the longest in your body."},{"word":"TIBIA","spangram":false,"path":[[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"The larger of the two bones in your lower leg."},{"word":"RADIUS","spangram":false,"path":[[3,0],[3,1],[3,2],[3,3],[3,4],[3,5]],"def":"The forearm bone on the thumb side."},{"word":"SKULL","spangram":false,"path":[[2,5],[2,4],[2,3],[1,3],[1,4]],"def":"The bony case that protects your brain."},{"word":"PELVIS","spangram":false,"path":[[1,5],[0,5],[0,4],[0,3],[0,2],[1,2]],"def":"The ring of bones that connects the spine to the legs."},{"word":"PATELLA","spangram":false,"path":[[2,2],[2,1],[2,0],[1,0],[0,0],[0,1],[1,1]],"def":"The small bone that protects the front of your knee."}]},{"name":"Pencil Patrol","emoji":"✍️","clue":"What job does each word do in a sentence?","tier":3,"width":5,"height":8,"grid":["RBNUO","EPRON","VDASE","ECTIV","JDASB","GSVER","RNUON","AMMAR"],"words":[{"word":"GRAMMAR","spangram":true,"path":[[5,0],[6,0],[7,0],[7,1],[7,2],[7,3],[7,4]],"def":"The rules for putting words together to make sentences."},{"word":"NOUNS","spangram":false,"path":[[6,4],[6,3],[6,2],[6,1],[5,1]],"def":"Words that name people, places, things or ideas."},{"word":"VERBS","spangram":false,"path":[[5,2],[5,3],[5,4],[4,4],[4,3]],"def":"Words for actions or states, like run or seem."},{"word":"ADJECTIVES","spangram":false,"path":[[4,2],[4,1],[4,0],[3,0],[3,1],[3,2],[3,3],[3,4],[2,4],[2,3]],"def":"Words that describe nouns, like tiny in tiny frogs."},{"word":"ADVERB","spangram":false,"path":[[2,2],[2,1],[2,0],[1,0],[0,0],[0,1]],"def":"A word like quietly that can tell how an action happens."},{"word":"PRONOUN","spangram":false,"path":[[1,1],[1,2],[1,3],[1,4],[0,4],[0,3],[0,2]],"def":"A word like they or she that can stand in for a name."}]},{"name":"Twin Sounds","emoji":"👂","clue":"Say each pair aloud. Same sound, different spelling!","tier":3,"width":6,"height":7,"grid":["ONELAR","LOCPEP","NELRIA","REKREW","HURFLO","OOLFSE","MOPHON"],"words":[{"word":"HOMOPHONES","spangram":true,"path":[[4,0],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[5,5],[5,4]],"def":"Words that sound alike even though they have different meanings."},{"word":"FLOUR","spangram":false,"path":[[5,3],[5,2],[5,1],[4,1],[4,2]],"def":"The fine white powder a baker uses to make bread."},{"word":"FLOWER","spangram":false,"path":[[4,3],[4,4],[4,5],[3,5],[3,4],[3,3]],"def":"A bloom visited by bees."},{"word":"KERNEL","spangram":false,"path":[[3,2],[3,1],[3,0],[2,0],[2,1],[2,2]],"def":"One grain of corn, like the kind you pop."},{"word":"COLONEL","spangram":false,"path":[[1,2],[1,1],[1,0],[0,0],[0,1],[0,2],[0,3]],"def":"An army officer who ranks just below a brigadier general."},{"word":"PEAR","spangram":false,"path":[[1,3],[1,4],[0,4],[0,5]],"def":"An orchard fruit with a rounded base."},{"word":"PAIR","spangram":false,"path":[[1,5],[2,5],[2,4],[2,3]],"def":"Two things that go together, like socks."}]},{"name":"Read Both Ways","emoji":"🪞","clue":"Flip each answer after the golden one. It reads the same!","tier":3,"width":6,"height":7,"grid":["NOONEY","KATORE","RYORCI","AAKCIV","DARLEP","MELEVA","ORDNIL"],"words":[{"word":"PALINDROME","spangram":true,"path":[[4,5],[5,5],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[5,0],[5,1]],"def":"A word or phrase that reads the same forward and backward."},{"word":"LEVEL","spangram":false,"path":[[5,2],[5,3],[5,4],[4,4],[4,3]],"def":"Perfectly flat, with neither side higher."},{"word":"RADAR","spangram":false,"path":[[4,2],[4,1],[4,0],[3,0],[2,0]],"def":"A system that bounces radio waves off objects to locate them."},{"word":"KAYAK","spangram":false,"path":[[1,0],[1,1],[2,1],[3,1],[3,2]],"def":"A narrow boat moved with a double-ended paddle."},{"word":"CIVIC","spangram":false,"path":[[3,3],[3,4],[3,5],[2,5],[2,4]],"def":"Having to do with a city or its citizens."},{"word":"ROTOR","spangram":false,"path":[[2,3],[2,2],[1,2],[1,3],[1,4]],"def":"A spinning part, like the one that lifts a helicopter."},{"word":"EYE","spangram":false,"path":[[1,5],[0,5],[0,4]],"def":"The organ that lets you see."},{"word":"NOON","spangram":false,"path":[[0,3],[0,2],[0,1],[0,0]],"def":"The middle of the day."}]},{"name":"Painting with Words","emoji":"🪶","clue":"Look for patterns of sound and surprising comparisons.","tier":3,"width":6,"height":6,"grid":["APHORS","TAZNAT","ERESRE","MHYMEV","ELIMIS","POETRY"],"words":[{"word":"POETRY","spangram":true,"path":[[5,0],[5,1],[5,2],[5,3],[5,4],[5,5]],"def":"Writing that uses sound, rhythm and images to express ideas."},{"word":"SIMILE","spangram":false,"path":[[4,5],[4,4],[4,3],[4,2],[4,1],[4,0]],"def":"A comparison using like or as, such as quick as lightning."},{"word":"METAPHOR","spangram":false,"path":[[3,0],[2,0],[1,0],[0,0],[0,1],[0,2],[0,3],[0,4]],"def":"A comparison that calls one thing another, like a sea of faces."},{"word":"STANZA","spangram":false,"path":[[0,5],[1,5],[1,4],[1,3],[1,2],[1,1]],"def":"A group of lines in a poem, separated from the next by space."},{"word":"RHYME","spangram":false,"path":[[2,1],[3,1],[3,2],[3,3],[3,4]],"def":"Matching end sounds, as in glow and snow."},{"word":"VERSE","spangram":false,"path":[[3,5],[2,5],[2,4],[2,3],[2,2]],"def":"Writing arranged in lines, often with a regular beat."}]},{"name":"Set Your Course","emoji":"🧭","clue":"Which way? How far? Where on Earth?","tier":3,"width":6,"height":8,"grid":["NAVIGA","ALNOIT","TITUDE","TIGNOL","UDEEQU","EEASTA","TRECST","UOLARO"],"words":[{"word":"NAVIGATION","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[1,4],[1,3],[1,2]],"def":"Finding your position and choosing a route to a destination."},{"word":"LATITUDE","spangram":false,"path":[[1,1],[1,0],[2,0],[2,1],[2,2],[2,3],[2,4],[2,5]],"def":"How far north or south of the equator you are, in degrees."},{"word":"LONGITUDE","spangram":false,"path":[[3,5],[3,4],[3,3],[3,2],[3,1],[3,0],[4,0],[4,1],[4,2]],"def":"How far east or west of the prime meridian you are, in degrees."},{"word":"EQUATOR","spangram":false,"path":[[4,3],[4,4],[4,5],[5,5],[6,5],[7,5],[7,4]],"def":"The imaginary line halfway between the poles."},{"word":"SCALE","spangram":false,"path":[[6,4],[6,3],[7,3],[7,2],[6,2]],"def":"A map key that shows how far an inch or a centimeter represents."},{"word":"ROUTE","spangram":false,"path":[[6,1],[7,1],[7,0],[6,0],[5,0]],"def":"A path from one place to another."},{"word":"EAST","spangram":false,"path":[[5,1],[5,2],[5,3],[5,4]],"def":"The compass direction where the Sun rises at the equinox."}]},{"name":"All Roads Lead Here","emoji":"🏺","clue":"A mighty empire grew on the banks of the Tiber.","tier":3,"width":5,"height":8,"grid":["ROMAN","NOQAS","TIUED","OGECU","GALTS","TINNE","AURAT","LMOFE"],"words":[{"word":"ROMANS","spangram":true,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4]],"def":"The people of an ancient city that grew into a vast empire."},{"word":"AQUEDUCT","spangram":false,"path":[[1,3],[1,2],[2,2],[2,3],[2,4],[3,4],[3,3],[4,3]],"def":"A channel that carried fresh water into a city, sometimes over arches."},{"word":"SENATE","spangram":false,"path":[[4,4],[5,4],[5,3],[6,3],[6,4],[7,4]],"def":"A council that advised leaders and debated public matters."},{"word":"FORUM","spangram":false,"path":[[7,3],[7,2],[6,2],[6,1],[7,1]],"def":"An open square where people met, traded and made speeches."},{"word":"LATIN","spangram":false,"path":[[7,0],[6,0],[5,0],[5,1],[5,2]],"def":"The language that gave rise to Spanish, French and Italian."},{"word":"LEGION","spangram":false,"path":[[4,2],[3,2],[3,1],[2,1],[1,1],[1,0]],"def":"A large division of the army with thousands of soldiers."},{"word":"TOGA","spangram":false,"path":[[2,0],[3,0],[4,0],[4,1]],"def":"A long cloth draped around the body by citizens."}]},{"name":"Around and Across","emoji":"📐","clue":"What can you measure in a circle or a triangle?","tier":3,"width":5,"height":8,"grid":["PEMET","RRIRE","ETEAR","IAMAE","DSUID","GLERA","EGNAY","OMETR"],"words":[{"word":"GEOMETRY","spangram":true,"path":[[5,0],[6,0],[7,0],[7,1],[7,2],[7,3],[7,4],[6,4]],"def":"The study of shapes, sizes and positions."},{"word":"ANGLE","spangram":false,"path":[[6,3],[6,2],[6,1],[5,1],[5,2]],"def":"The amount of turn between two rays with the same starting point."},{"word":"RADIUS","spangram":false,"path":[[5,3],[5,4],[4,4],[4,3],[4,2],[4,1]],"def":"A line segment from the center of a circle to its edge."},{"word":"DIAMETER","spangram":false,"path":[[4,0],[3,0],[3,1],[3,2],[2,2],[2,1],[2,0],[1,0]],"def":"A line segment across a circle through its center."},{"word":"PERIMETER","spangram":false,"path":[[0,0],[0,1],[1,1],[1,2],[0,2],[0,3],[0,4],[1,4],[1,3]],"def":"The total distance around a flat shape."},{"word":"AREA","spangram":false,"path":[[2,3],[2,4],[3,4],[3,3]],"def":"The amount of surface inside a shape, measured in square units."}]},{"name":"Seasonal Travelers","emoji":"🦋","clue":"Each traveler makes a seasonal journey by land, sea or air.","tier":3,"width":6,"height":7,"grid":["HUMPBA","ESOOGC","ALMONK","SRACHC","UIONAR","OBMNOI","MIGRAT"],"words":[{"word":"MIGRATION","spangram":true,"path":[[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[5,5],[5,4],[5,3]],"def":"A regular journey animals make to find food, warmer weather or a place to breed."},{"word":"MONARCH","spangram":false,"path":[[5,2],[4,2],[4,3],[4,4],[4,5],[3,5],[3,4]],"def":"An orange butterfly that can travel from Canada to Mexico."},{"word":"CARIBOU","spangram":false,"path":[[3,3],[3,2],[3,1],[4,1],[5,1],[5,0],[4,0]],"def":"A northern deer that travels in herds across the tundra."},{"word":"SALMON","spangram":false,"path":[[3,0],[2,0],[2,1],[2,2],[2,3],[2,4]],"def":"A fish that can return from the ocean to lay eggs in its home stream."},{"word":"GOOSE","spangram":false,"path":[[1,4],[1,3],[1,2],[1,1],[1,0]],"def":"A long-necked bird that often flies in a V with its flock."},{"word":"HUMPBACK","spangram":false,"path":[[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[2,5]],"def":"A whale that feeds in cool waters and has calves in warmer seas."}]}];

  /* Found-word colours: all >= 4.3:1 against the white letters on top.
     (The old bright set sat at 1.8-2.9:1 — the letters vanished.) */
  const PALETTE = ["#1c6fc4", "#197a45", "#c2185b", "#6b3fd6", "#0f7d68", "#9c1f7a", "#b2541b"];
  const SPAN_COLOR = "#8a6100";
  const TIER_NAME = { 1: "🙂 Easy", 2: "😃 Medium", 3: "🤓 Tricky" };

  /* ---- saved progress ------------------------------------------------
     v1 shape ({ p0: ["WORD", ...] }) is kept exactly as it was, so a kid
     who has played before keeps every word they had found. Newer keys
     (cleared / hinted / streak / totalFound) sit alongside it.          */
  const SAVE_KEY = "wordStrands.v1";
  function load() {
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s === "object") return s; }
    catch (e) {}
    return {};
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) {} }
  const saved = load();
  function foundSet(i) { if (!Array.isArray(saved["p" + i])) saved["p" + i] = []; return saved["p" + i]; }

  if (!saved.cleared || typeof saved.cleared !== "object") saved.cleared = {};
  if (!saved.hinted || typeof saved.hinted !== "object") saved.hinted = {};
  if (!saved.streak || typeof saved.streak !== "object") saved.streak = { n: 0, best: 0, last: "" };
  if (typeof saved.totalFound !== "number") {
    // migrate an older save: count what is already on the board
    let t = 0;
    PUZZLES.forEach((p, i) => { t += foundSet(i).length; if (foundSet(i).length >= p.words.length) saved.cleared[i] = 1; });
    saved.totalFound = t;
  }
  save();   // persist the defaults/migration so a v1 save is upgraded once

  function isDone(i) { return foundSet(i).length >= PUZZLES[i].words.length; }
  function everDone(i) { return !!saved.cleared[i] || isDone(i); }

  function today() {
    const d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function yesterday() {
    const d = new Date(Date.now() - 864e5);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function bumpStreak() {
    const s = saved.streak, t = today();
    if (s.last === t) return;
    s.n = s.last === yesterday() ? (s.n || 0) + 1 : 1;
    s.last = t;
    if (s.n > (s.best || 0)) s.best = s.n;
  }
  // a stable "hunt of the day" so there is a reason to come back tomorrow
  function dailyIndex() {
    const t = today();
    let h = 0;
    for (let k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) >>> 0;
    return h % PUZZLES.length;
  }

  /* ---- refs ---- */
  const $ = (id) => document.getElementById(id);
  const el = {
    puzzles: $("puzzles"), puzGrid: $("puz-grid"), play: $("play"),
    statsBar: $("stats-bar"), daily: $("daily-btn"), tierTabs: $("tier-tabs"),
    title: $("puz-title"), clue: $("puz-clue"), tierPill: $("puz-tier"),
    progress: $("progress"), feedback: $("feedback"),
    learn: $("learn"), learnWord: $("learn-word"), learnDef: $("learn-def"),
    boardWrap: $("board-wrap"), board: $("board"), lines: $("lines"),
    foundList: $("found-list"), clear: $("clear-btn"), hint: $("hint-btn"), quit: $("quit-btn"),
    next: $("next-btn"), again: $("again-btn"),
  };

  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---- live state ---- */
  let pi = 0;
  let puzzle = null;
  let cells = [];          // cells[r][c] = button
  let sel = [];            // [{r,c}]
  let found = {};          // word -> color
  let over = false;
  let dragging = false, moved = false;
  let hintWord = null, hintStage = 0;   // three-stage hint (see hint())
  let filterTier = 0;                   // 0 = all
  let focusRC = { r: 0, c: 0 };         // roving tabindex for keyboard play

  /* assign each word a colour for when it's found */
  function colorWords(p) {
    let ci = 0;
    p.words.forEach((w) => { w.color = w.spangram ? SPAN_COLOR : PALETTE[ci++ % PALETTE.length]; });
  }

  function show(section) {
    el.puzzles.classList.toggle("hidden", section !== "puzzles");
    el.play.classList.toggle("hidden", section !== "play");
  }

  /* ---- picker ---- */
  // Keep original indexes for saves, even when showing just the new collection.
  const FIRST_NEW = 27;
  const newOnly = $("new-only");
  newOnly.checked = location.hash === "#new";
  newOnly.addEventListener("change", renderPuzzles);

  function matchesPicker(i, level = filterTier) {
    return (!newOnly.checked || i >= FIRST_NEW) && (!level || PUZZLES[i].tier === level);
  }

  function renderStats() {
    const done = PUZZLES.filter((p, i) => everDone(i)).length;
    const s = saved.streak;
    el.statsBar.innerHTML =
      '<span class="stat">🏆 <b>' + done + "</b> / " + PUZZLES.length + " hunts done</span>" +
      '<span class="stat">🔤 <b>' + saved.totalFound + "</b> words found</span>" +
      '<span class="stat">🔥 <b>' + (s.n || 0) + "</b>-day streak" +
      (s.best > 1 ? " (best " + s.best + ")" : "") + "</span>";

    const d = dailyIndex();
    el.daily.innerHTML = "⭐ Today's hunt: " + PUZZLES[d].emoji + " " + PUZZLES[d].name +
      (everDone(d) ? " ✓" : "");
    el.daily.setAttribute("aria-label", "Play today's hunt, " + PUZZLES[d].name);
  }

  function renderTabs() {
    el.tierTabs.innerHTML = "";
    [[0, "All hunts"], [1, TIER_NAME[1]], [2, TIER_NAME[2]], [3, TIER_NAME[3]]].forEach(([t, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tier-tab";
      b.textContent = label;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(filterTier === t));
      b.addEventListener("click", () => { filterTier = t; renderTabs(); renderPuzzles(); });
      el.tierTabs.appendChild(b);
    });
  }

  function renderPuzzles() {
    el.puzGrid.innerHTML = "";
    const dayI = dailyIndex();
    PUZZLES.forEach((p, i) => {
      if (!matchesPicker(i)) return;
      const fnd = foundSet(i);
      const done = isDone(i);
      const perfect = everDone(i) && !saved.hinted[i];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "puz-card" + (done ? " done" : "");
      const pct = Math.round((fnd.length / p.words.length) * 100);
      card.innerHTML =
        (i === dayI ? '<span class="pz-today" aria-hidden="true">⭐</span>' : "") +
        (done ? '<span class="pz-badge" aria-hidden="true">' + (perfect ? "🌟" : "✓") + "</span>" : "") +
        '<span class="pz-emoji" aria-hidden="true">' + p.emoji + "</span>" +
        "<h3>" + p.name + "</h3>" +
        '<span class="pz-tier">' + TIER_NAME[p.tier] + "</span>" +
        '<span class="pz-bar" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
        '<span class="pz-progress">' + fnd.length + " / " + p.words.length + " words</span>";
      card.setAttribute("aria-label",
        p.name + ", " + TIER_NAME[p.tier].replace(/[^A-Za-z]/g, "") + ", " +
        fnd.length + " of " + p.words.length + " words found" +
        (done ? ", finished" : "") + (i === dayI ? ", today's hunt" : ""));
      card.addEventListener("click", () => startPuzzle(i));
      el.puzGrid.appendChild(card);
    });
    renderStats();
  }

  /* ---- start a puzzle ---- */
  function startPuzzle(i) {
    pi = i;
    puzzle = PUZZLES[i];
    colorWords(puzzle);
    sel = [];
    over = false;
    found = {};
    hintWord = null; hintStage = 0;
    focusRC = { r: 0, c: 0 };
    el.feedback.textContent = "";
    el.next.classList.add("hidden");
    el.again.classList.add("hidden");
    el.title.textContent = puzzle.emoji + " " + puzzle.name;
    el.clue.textContent = puzzle.clue;
    el.tierPill.textContent = TIER_NAME[puzzle.tier] + " · " + puzzle.words.length + " words to find";
    setLearn(null, null);
    buildBoard();
    el.board.dataset.solution = JSON.stringify(puzzle.words.map((w) => ({ word: w.word, path: w.path }))); // play-test hook
    // restore previously-found words
    foundSet(i).forEach((wstr) => {
      const w = puzzle.words.find((x) => x.word === wstr);
      if (w) markFoundCells(w);
    });
    updateProgress();
    renderFoundList();
    show("play");            // must be visible BEFORE measuring, or every
    sizeBoard();             // cell rect is 0x0 and no lines get drawn
    drawLines();
    if (isDone(i)) showFinished(false);
  }

  /* Fit the grid to the screen: wide enough to tap (>=40px cells) but
     short enough that a tall hunt like Five Oceans (5x8) still fits. */
  function sizeBoard() {
    if (!puzzle) return;
    const cols = puzzle.width, rows = puzzle.height;
    const maxW = Math.min(360, window.innerWidth - 26);
    const byHeight = window.innerHeight * 0.52 * cols / rows;
    let w = Math.min(maxW, byHeight);
    w = Math.max(w, Math.min(maxW, 40 * cols));
    el.boardWrap.style.width = Math.round(w) + "px";
  }

  function buildBoard() {
    el.board.style.gridTemplateColumns = "repeat(" + puzzle.width + ", 1fr)";
    el.board.innerHTML = "";
    cells = [];
    for (let r = 0; r < puzzle.height; r++) {
      cells[r] = [];
      for (let c = 0; c < puzzle.width; c++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "scell";
        b.textContent = puzzle.grid[r][c];
        b.dataset.r = r; b.dataset.c = c;
        b.tabIndex = (r === 0 && c === 0) ? 0 : -1;
        // note: no .focus() here — that would paint a focus ring on every tap
        // and can scroll the page mid-drag. Moving the roving tabindex is enough,
        // so a keyboard player who tabs in lands on the last letter touched.
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); setFocusRC(r, c); pointerDown(r, c); });
        b.addEventListener("pointerenter", () => pointerEnter(r, c));
        b.addEventListener("keydown", (e) => onCellKey(e, r, c));
        cells[r][c] = b;
        el.board.appendChild(b);
      }
    }
    labelCells();
  }

  function labelCells() {
    for (let r = 0; r < puzzle.height; r++) {
      for (let c = 0; c < puzzle.width; c++) {
        const b = cells[r][c];
        const w = wordAt(r, c);
        const state = (w && found[w.word]) ? ", part of " + w.word + ", already found"
          : inSel(r, c) ? ", picked" : "";
        b.setAttribute("aria-label", puzzle.grid[r][c] + ", row " + (r + 1) + " column " + (c + 1) + state);
        b.setAttribute("aria-pressed", String(inSel(r, c)));
      }
    }
  }

  function wordAt(r, c) {
    return puzzle.words.find((w) => w.path.some((p) => p[0] === r && p[1] === c));
  }
  function isFoundCell(r, c) {
    const w = wordAt(r, c);
    return !!(w && found[w.word]);
  }

  /* ---- selection helpers ---- */
  function inSel(r, c) { return sel.some((s) => s.r === r && s.c === c); }
  function adjacent(a, b) { return Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c)) === 1; }

  function pointerDown(r, c) {
    if (over || isFoundCell(r, c)) return;   // solved letters are locked
    dragging = true; moved = false;
    if (sel.length && inSel(r, c)) {
      const idx = sel.findIndex((s) => s.r === r && s.c === c);
      if (idx === sel.length - 1) { sel = []; }       // tap last letter = cancel
      else { sel = sel.slice(0, idx + 1); }            // tap earlier letter = trim back
      afterChange();
      return;
    }
    if (sel.length === 0) { sel = [{ r, c }]; }
    else if (adjacent(sel[sel.length - 1], { r, c })) { sel.push({ r, c }); }
    else { sel = [{ r, c }]; }                          // start a new trace elsewhere
    afterChange();
  }

  function pointerEnter(r, c) {
    if (!dragging || over || sel.length === 0 || isFoundCell(r, c)) return;
    if (inSel(r, c)) {
      if (sel.length >= 2) {
        const prev = sel[sel.length - 2];
        if (prev.r === r && prev.c === c) { sel.pop(); moved = true; afterChange(); } // backtrack
      }
      return;
    }
    if (adjacent(sel[sel.length - 1], { r, c })) { sel.push({ r, c }); moved = true; afterChange(); }
  }

  // dragging across the board: track the pointer even between cells
  el.boardWrap.addEventListener("pointermove", (e) => {
    if (!dragging || over) return;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (target && target.classList.contains("scell")) {
      pointerEnter(+target.dataset.r, +target.dataset.c);
    }
  });
  window.addEventListener("pointerup", () => release(false));
  // a cancelled pointer (a system gesture, a call coming in) is not a guess —
  // drop the trace quietly instead of telling the kid they got it wrong
  window.addEventListener("pointercancel", () => release(true));

  function release(cancelled) {
    if (!dragging) return;
    const wasDrag = moved;
    dragging = false; moved = false;
    if (over || !sel.length) return;
    if (cancelled) { sel = []; afterChange(); return; }
    commit(wasDrag);
  }

  /* A committed guess: the finger came up, or a letter was tapped/typed.
     Only a real DRAG that spells nothing gets cleared away — a kid tapping
     letter by letter keeps what they have picked so far. */
  function commit(wasDrag) {
    if (tryMatch(true)) return;
    if (wasDrag && sel.length >= 3) {
      const s = selWord();
      flash("Hmm — " + s + " isn't one of the hidden words. Try again!", "#a03a5e");
      if (window.SFX) SFX.nope();
      if (!reduceMotion) {
        el.board.classList.add("shake");
        setTimeout(() => el.board.classList.remove("shake"), 360);
      }
      sel = [];
      afterChange();
    }
  }

  function afterChange() {
    renderSel();
    labelCells();
    drawLines();
    tryMatch(false);
  }

  function samePath(a, b) {
    if (a.length !== b.length) return false;
    for (let k = 0; k < a.length; k++) if (a[k][0] !== b[k][0] || a[k][1] !== b[k][1]) return false;
    return true;
  }

  function selWord() { return sel.map((s) => puzzle.grid[s.r][s.c]).join(""); }

  // the canonical path, matched live while the finger is still down
  function exactMatch() {
    const coords = sel.map((s) => [s.r, s.c]);
    if (coords.length < 3) return null;
    for (const w of puzzle.words) {
      if (found[w.word]) continue;
      if (samePath(coords, w.path) || samePath(coords, w.path.slice().reverse())) return w;
    }
    return null;
  }

  /* Accept any traceable spelling, including alternate paths through
     repeated letters. NEVADA alone has 15 possible paths. */
  function letterMatch() {
    const s = selWord();
    if (s.length < 3) return null;
    const rev = s.split("").reverse().join("");
    // if these letters are only the START of a longer word still hidden,
    // wait for the rest instead of grabbing the short one
    for (const w of puzzle.words) {
      if (found[w.word] || w.word.length <= s.length) continue;
      if (w.word.indexOf(s) === 0 || w.word.indexOf(rev) === 0) return null;
    }
    for (const w of puzzle.words) {
      if (found[w.word]) continue;
      if (w.word === s || w.word === rev) return w;
    }
    return null;
  }

  function tryMatch(committed) {
    let w = exactMatch();
    let snapped = false;
    if (!w && committed) { w = letterMatch(); snapped = !!w; }
    if (!w) return false;
    registerFound(w, snapped);
    return true;
  }

  function registerFound(w, snapped) {
    found[w.word] = w.color;
    sel = [];
    const list = foundSet(pi);
    const isNew = list.indexOf(w.word) === -1;
    if (isNew) { list.push(w.word); saved.totalFound++; }
    save();
    markFoundCells(w, true);
    renderSel();
    labelCells();
    drawLines();
    updateProgress();
    renderFoundList();
    setLearn(w, snapped);
    if (hintWord === w) { hintWord = null; hintStage = 0; }   // hinted word solved
    if (w.spangram) {
      flash("🌟 SPANGRAM! " + w.word + " names the whole theme! 🌟", "#157a45");
      if (window.SFX) SFX.win();
      window.Confetti && Confetti.burst({ count: 70 });
    } else {
      flash("Nice! You found " + w.word + " 🎉", "#157a45");
      if (window.SFX) SFX.good();
    }
    if (isDone(pi)) finish();
  }

  function markFoundCells(w, animate) {
    found[w.word] = w.color;
    w.path.forEach(([r, c], k) => {
      const cell = cells[r] && cells[r][c];
      if (!cell) return;
      cell.classList.add("found");
      if (w.spangram) cell.classList.add("span");
      cell.style.background = w.color;
      if (animate && !reduceMotion) {
        setTimeout(() => {
          cell.classList.add("pop");
          setTimeout(() => cell.classList.remove("pop"), 440);
        }, k * 45);
      }
    });
  }

  function setLearn(w, snapped) {
    if (!w) {
      el.learn.classList.add("empty");
      el.learn.style.borderLeftColor = "";
      el.learnWord.textContent = "";
      el.learnDef.textContent = "Find a word to learn what it means.";
      return;
    }
    el.learn.classList.remove("empty");
    el.learn.style.borderLeftColor = w.color;
    el.learnWord.textContent = w.word + " — ";
    el.learnDef.textContent = (w.def || "") + (snapped ? "  (Found it — here's where it was hiding!)" : "");
  }

  function renderSel() {
    for (let r = 0; r < puzzle.height; r++)
      for (let c = 0; c < puzzle.width; c++)
        cells[r][c].classList.toggle("sel", inSel(r, c));
  }

  function updateProgress() {
    const n = foundSet(pi).length, t = puzzle.words.length;
    const left = puzzle.words.filter((w) => !found[w.word]);
    const span = left.some((w) => w.spangram);
    el.progress.textContent = "Found " + n + " / " + t + " words" +
      (n && left.length ? " — " + (span ? "the golden spangram is still hidden" : "spangram found!") : "");
  }

  function renderFoundList() {
    el.foundList.innerHTML = "";
    puzzle.words.forEach((w) => {
      if (!found[w.word]) return;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "found-chip";
      chip.textContent = (w.spangram ? "🌟 " : "") + w.word;
      chip.style.background = w.color;
      chip.style.color = "#fff";
      chip.setAttribute("aria-label", "What does " + w.word + " mean?");
      chip.addEventListener("click", () => { setLearn(w, false); flash("", "#157a45"); });
      el.foundList.appendChild(chip);
    });
  }

  function flash(msg, color) { el.feedback.style.color = color; el.feedback.textContent = msg; }

  function finish() {
    bumpStreak();
    saved.cleared[pi] = 1;
    save();
    showFinished(true);
  }

  function showFinished(celebrate) {
    over = true;
    sel = [];
    renderSel();
    drawLines();
    if (celebrate) {
      if (window.SFX) SFX.win();
      window.Confetti && Confetti.burst({ count: 100 });
      const perfect = !saved.hinted[pi];
      flash("🏆 Every word found!" + (perfect ? " No hints — a perfect hunt! 🌟" : "") +
        " 🔥 " + saved.streak.n + "-day streak.", "#157a45");
    } else {
      flash("🏆 You've already finished this hunt. Play it again, or pick a new one!", "#157a45");
    }
    const j = nextUnfinished();
    el.next.textContent = j === -1 ? "🧶 All hunts" : "Next hunt ▶";
    el.next.classList.remove("hidden");
    el.again.classList.remove("hidden");
    renderPuzzles();
  }

  function playAgain() {
    saved["p" + pi] = [];
    saved.hinted[pi] = 0;
    save();
    startPuzzle(pi);
  }

  // the next hunt that still has words to find, searching forward from here
  function nextUnfinished() {
    for (let k = 1; k <= PUZZLES.length; k++) {
      const j = (pi + k) % PUZZLES.length;
      if (matchesPicker(j) && !isDone(j)) return j;
    }
    return -1;
  }

  /* ---- draw the connecting lines (found words + current trace) ---- */
  function centerOf(r, c) {
    const wrap = el.boardWrap.getBoundingClientRect();
    const cr = cells[r][c].getBoundingClientRect();
    return { x: cr.left - wrap.left + cr.width / 2, y: cr.top - wrap.top + cr.height / 2 };
  }
  function drawLines() {
    if (!puzzle || el.play.classList.contains("hidden")) return;
    const wrap = el.boardWrap.getBoundingClientRect();
    if (!wrap.width) return;
    const lw = Math.max(6, wrap.width / puzzle.width * 0.22);
    let svg = "";
    // found words
    puzzle.words.forEach((w) => {
      if (!found[w.word]) return;
      const pts = w.path.map(([r, c]) => { const p = centerOf(r, c); return p.x + "," + p.y; }).join(" ");
      svg += '<polyline points="' + pts + '" fill="none" stroke="' + w.color +
        '" stroke-width="' + lw + '" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>';
    });
    // current selection
    if (sel.length >= 1) {
      const pts = sel.map((s) => { const p = centerOf(s.r, s.c); return p.x + "," + p.y; }).join(" ");
      if (sel.length >= 2)
        svg += '<polyline points="' + pts + '" fill="none" stroke="#6b3fd6" stroke-width="' + lw +
          '" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>';
      const first = centerOf(sel[0].r, sel[0].c);
      svg += '<circle cx="' + first.x + '" cy="' + first.y + '" r="' + (lw * 0.6) + '" fill="#6b3fd6"/>';
    }
    el.lines.setAttribute("width", wrap.width);
    el.lines.setAttribute("height", wrap.height);
    el.lines.innerHTML = svg;
  }
  function relayout() {
    if (!puzzle || el.play.classList.contains("hidden")) return;
    sizeBoard();
    drawLines();
  }
  window.addEventListener("resize", relayout);
  window.addEventListener("orientationchange", relayout);
  if (window.ResizeObserver) new ResizeObserver(() => drawLines()).observe(el.boardWrap);

  /* ---- keyboard play: arrows move, Enter picks, Backspace steps back ---- */
  function setFocusRC(r, c) {
    focusRC = { r, c };
    for (let rr = 0; rr < puzzle.height; rr++)
      for (let cc = 0; cc < puzzle.width; cc++)
        cells[rr][cc].tabIndex = (rr === r && cc === c) ? 0 : -1;
  }
  function moveFocus(dr, dc, r, c) {
    const nr = Math.min(puzzle.height - 1, Math.max(0, r + dr));
    const nc = Math.min(puzzle.width - 1, Math.max(0, c + dc));
    setFocusRC(nr, nc);
    cells[nr][nc].focus();
  }
  function onCellKey(e, r, c) {
    const k = e.key;
    if (k === "ArrowUp") { e.preventDefault(); moveFocus(-1, 0, r, c); }
    else if (k === "ArrowDown") { e.preventDefault(); moveFocus(1, 0, r, c); }
    else if (k === "ArrowLeft") { e.preventDefault(); moveFocus(0, -1, r, c); }
    else if (k === "ArrowRight") { e.preventDefault(); moveFocus(0, 1, r, c); }
    else if (k === "Enter" || k === " " || k === "Spacebar") {
      e.preventDefault();                 // also suppresses the synthetic click
      if (over || isFoundCell(r, c)) return;
      pointerDown(r, c);
      dragging = false; moved = false;
      if (sel.length) commit(false);
    }
    else if (k === "Backspace" || k === "Delete") {
      e.preventDefault();
      if (sel.length) { sel.pop(); afterChange(); }
    }
    else if (k === "Escape") { e.preventDefault(); sel = []; afterChange(); }
  }

  /* ---- three-stage hint, so it teaches instead of telling ----
     1st press: what the word MEANS (vocabulary, no location given).
     2nd press: its length, and a glow on just its FIRST letter.
     3rd press: glow the whole path.
     A new word is only picked once the hinted one is found. */
  function glowCells(coords, ms) {
    coords.forEach(([r, c]) => {
      const cell = cells[r][c];
      const old = cell.style.boxShadow;
      cell.style.boxShadow = "0 0 0 5px #f4b400";
      setTimeout(() => { cell.style.boxShadow = old; }, ms);
    });
  }
  function hint() {
    if (over) return;
    const unfound = puzzle.words.filter((w) => !found[w.word]);
    if (!unfound.length) return;
    saved.hinted[pi] = 1; save();
    if (!hintWord || found[hintWord.word]) {
      hintWord = unfound[Math.floor(Math.random() * unfound.length)];
      hintStage = 0;
    }
    const w = hintWord;
    if (hintStage === 0) {
      hintStage = 1;
      flash("💡 One of the hidden words means…", "#5a3fb8");
      el.learn.classList.remove("empty");
      el.learn.style.borderLeftColor = "#5a3fb8";
      el.learnWord.textContent = "Hint — ";
      el.learnDef.textContent = w.def || "";
    } else if (hintStage === 1) {
      hintStage = 2;
      flash("💡 It has " + w.word.length + " letters and starts at the glowing " + w.word[0] + " …", "#5a3fb8");
      glowCells([w.path[0]], 1800);
    } else {
      flash("💡 Here's " + w.word + " — trace it!", "#5a3fb8");
      glowCells(w.path, 1800);
    }
  }

  /* ---- buttons ---- */
  el.clear.addEventListener("click", () => { sel = []; afterChange(); });
  el.hint.addEventListener("click", hint);
  el.quit.addEventListener("click", () => { renderTabs(); renderPuzzles(); show("puzzles"); });
  el.again.addEventListener("click", playAgain);
  el.next.addEventListener("click", () => {
    const j = nextUnfinished();
    if (j === -1) { renderPuzzles(); show("puzzles"); }
    else startPuzzle(j);
  });
  el.daily.addEventListener("click", () => startPuzzle(dailyIndex()));

  /* ---- go ---- */
  renderTabs();
  renderPuzzles();
  show("puzzles");
})();
