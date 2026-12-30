/* Generate Strands puzzles via a boustrophedon (snake) tiling.
   Letters of the words are laid in serpentine order across a W-wide
   grid: row0 L->R, row1 R->L, row2 L->R ... Every contiguous segment
   of that path is a valid 8-adjacent, non-repeating word path, and
   the words partition all cells. So the tiling is always valid. */

// Keep each answer beside its hint. The first entry names the theme.
function hunt(name, emoji, tier, width, clue, defs) {
  const words = Object.keys(defs).map((word, i) => ({ word, spangram: i === 0 }));
  return { name, emoji, tier, width, clue, words, defs, vary: true };
}

// A "backbite" joins one end of the snake to a neighboring cell along
// its body, reversing the intervening section. Every cell stays in play.
// Use a repeatable sequence so regeneration never moves a saved answer.
function varyPath(order, width, height, theme, tier) {
  let seed = 1;
  for (const ch of theme) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  function pick(n) {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  }
  if (pick(2)) order.reverse();
  if (pick(2)) for (const cell of order) cell[1] = width - 1 - cell[1];

  // Keep easy hunts in clear rows. Add bends for medium and tricky hunts.
  const turns = [0, 0, 6, 32][tier];
  for (let i = 0; i < turns; i++) {
    const [r, c] = order[order.length - 1];
    const neighbors = [];
    for (let j = 0; j < order.length - 2; j++) {
      const [y, x] = order[j];
      if (Math.abs(r - y) + Math.abs(c - x) === 1) neighbors.push(j);
    }
    if (!neighbors.length) break;
    const start = neighbors[pick(neighbors.length)] + 1;
    const next = order.slice(0, start).concat(order.slice(start).reverse());
    if (pick(2)) next.reverse();

    // The golden word must still reach two opposite edges.
    const span = next.slice(0, theme.length);
    const across = span.some(p => p[1] === 0) && span.some(p => p[1] === width - 1);
    const down = span.some(p => p[0] === 0) && span.some(p => p[0] === height - 1);
    if (across || down) order.splice(0, order.length, ...next);
  }
}

function build(width, words, variation) {
  const letters = words.map(w => w.word.toUpperCase()).join("");
  const total = letters.length;
  if (!width) {
    // auto-pick a width that divides the total, preferring 5, then 6, 7, 4
    for (const w of [5, 6, 7, 4]) { if (total % w === 0) { width = w; break; } }
    if (!width) throw new Error(`no good width for total ${total}: ${words.map(w => w.word)}`);
  }
  if (total % width !== 0) throw new Error(`total ${total} not divisible by width ${width} for ${words.map(w=>w.word)}`);
  const height = total / width;

  // serpentine cell order
  const order = [];
  for (let r = 0; r < height; r++) {
    if (r % 2 === 0) for (let c = 0; c < width; c++) order.push([r, c]);
    else for (let c = width - 1; c >= 0; c--) order.push([r, c]);
  }

  if (variation) varyPath(order, width, height, words[0].word, variation);

  // grid
  const grid = Array.from({ length: height }, () => new Array(width).fill(""));
  for (let i = 0; i < total; i++) {
    const [r, c] = order[i];
    grid[r][c] = letters[i];
  }

  // each word's path
  const out = [];
  let idx = 0;
  for (const w of words) {
    const path = [];
    for (let k = 0; k < w.word.length; k++) path.push(order[idx + k]);
    out.push({ word: w.word.toUpperCase(), spangram: !!w.spangram, path });
    idx += w.word.length;
  }

  // sanity: 8-adjacency + full cover + letters match
  const seen = new Set();
  for (const wd of out) {
    for (let k = 0; k < wd.path.length; k++) {
      const [r, c] = wd.path[k];
      const key = r + "," + c;
      if (seen.has(key)) throw new Error("cell reused " + key);
      seen.add(key);
      if (grid[r][c] !== wd.word[k]) throw new Error("letter mismatch " + wd.word);
      if (k > 0) {
        const [pr, pc] = wd.path[k - 1];
        if (Math.max(Math.abs(pr - r), Math.abs(pc - c)) !== 1) throw new Error("not adjacent in " + wd.word);
      }
    }
  }
  if (seen.size !== total) throw new Error("not all cells covered");

  return { width, height, grid: grid.map(row => row.join("")), words: out };
}

/* ---------------------------------------------------------------
   Keep this list in sync with the game's data, and ALWAYS ADD NEW
   THEMES AT THE END: each game saves a kid's progress by puzzle
   INDEX, so re-ordering (or re-generating an existing puzzle into
   a different grid) would attach their progress to the wrong
   puzzle. Appending is always safe.

   Each puzzle carries:
     tier  1 = Easy, 2 = Medium, 3 = Tricky (drives the picker filter)
     defs  WORD -> one-line kid definition, shown when the word is
           found and used as the first (vocabulary) hint.  EVERY word
           needs one; the checks below fail the build otherwise.
   --------------------------------------------------------------- */
const PUZZLES = [
  {
    name: "Minecraft World", emoji: "🟩", width: 6, tier: 2,
    clue: "Blocky adventures, mobs & loot!",
    words: [
      { word: "MINECRAFT", spangram: true },
      { word: "CREEPER" }, { word: "DIAMOND" }, { word: "ZOMBIE" },
      { word: "SWORD" }, { word: "TORCH" }, { word: "TNT" },
    ],
    defs: {
      MINECRAFT: "A game where the whole world is made of blocks you can mine and build with.",
      CREEPER: "A green mob that sneaks up quietly, then hisses and explodes.",
      DIAMOND: "A rare, super-hard gem — deep underground, and the best gear is made of it.",
      ZOMBIE: "An undead mob that shuffles about at night and burns in the sunlight.",
      SWORD: "A long sharp blade you swing — a weapon, not a tool.",
      TORCH: "A stick with fire on top that gives off light so mobs can't spawn.",
      TNT: "Short for 'trinitrotoluene' — an explosive. Light it and run!",
    },
  },
  {
    name: "Frozen Friends", emoji: "❄️", width: 5, tier: 1,
    clue: "The snowy kingdom of Arendelle.",
    words: [
      { word: "FROZEN", spangram: true },
      { word: "KRISTOFF" }, { word: "ELSA" }, { word: "ANNA" },
      { word: "OLAF" }, { word: "SVEN" },
    ],
    defs: {
      FROZEN: "Turned to ice by the cold. Water freezes at 0 degrees Celsius.",
      KRISTOFF: "The ice harvester who sells ice — and talks for his reindeer.",
      ELSA: "The older sister and queen, whose magic turns things to ice and snow.",
      ANNA: "The brave younger sister who goes looking for Elsa.",
      OLAF: "The snowman who dreams of summer. Snow is frozen water crystals.",
      SVEN: "Kristoff's reindeer. Real reindeer live where it snows, up near the Arctic.",
    },
  },
  {
    name: "Under the Sea", emoji: "🌊", width: 5, tier: 1,
    clue: "Animals that swim in the ocean.",
    words: [
      { word: "OCEAN", spangram: true },
      { word: "DOLPHIN" }, { word: "OCTOPUS" }, { word: "WHALE" },
      { word: "SHARK" }, { word: "TURTLE" },
    ],
    defs: {
      OCEAN: "A huge body of salt water. Oceans cover about 7 out of every 10 parts of Earth.",
      DOLPHIN: "A clever mammal that breathes air through a blowhole and clicks to 'see' sound.",
      OCTOPUS: "Eight arms, three hearts, blue blood — and it can change colour to hide.",
      WHALE: "The biggest animal on Earth. A blue whale is longer than three buses.",
      SHARK: "A fish with a skeleton made of bendy cartilage instead of bone.",
      TURTLE: "A reptile in a shell. Sea turtles come ashore only to lay their eggs.",
    },
  },
  {
    name: "The Heeler Family", emoji: "🐶", width: 5, tier: 1,
    clue: "Bluey's family and friends.",
    words: [
      { word: "HEELERS", spangram: true },
      { word: "BANDIT" }, { word: "CHILLI" }, { word: "MUFFIN" },
      { word: "BLUEY" }, { word: "BINGO" },
    ],
    defs: {
      HEELERS: "The family's surname — and a real dog breed, the Australian cattle dog.",
      BANDIT: "Bluey's dad, an archaeologist — someone who digs up things from the past.",
      CHILLI: "Bluey's mum, who works at airport security.",
      MUFFIN: "The loud little cousin. A muffin is also a small cake you bake in a tin.",
      BLUEY: "The six-year-old blue heeler who invents a new game every day.",
      BINGO: "Bluey's little sister — and a game where you match numbers on a card.",
    },
  },
  {
    name: "Gotta Catch 'Em", emoji: "⚡", tier: 2, clue: "Pokémon to catch and train.",
    words: [
      { word: "POKEMON", spangram: true },
      { word: "PIKACHU" }, { word: "BULBASAUR" }, { word: "EEVEE" },
      { word: "SNORLAX" },
    ],
    defs: {
      POKEMON: "Short for 'pocket monsters' — creatures you catch, train and battle.",
      PIKACHU: "The yellow electric mouse. Electricity is moving electric charge.",
      BULBASAUR: "Grass and poison type, with a plant bulb growing on its back.",
      EEVEE: "It can evolve into eight different Pokémon — more than any other.",
      SNORLAX: "A giant that sleeps almost all day and blocks the road while it does.",
    },
  },
  {
    name: "Gabby's Cats", emoji: "🐱", tier: 1, clue: "Kitties from Gabby's Dollhouse.",
    words: [
      { word: "GABBY", spangram: true },
      { word: "PANDY" }, { word: "CAKEY" }, { word: "KITTY" },
      { word: "PURRS" }, { word: "MEOWS" },
    ],
    defs: {
      GABBY: "The girl who shrinks down and visits the cats inside her dollhouse.",
      PANDY: "Pandy Paws — half cat, half panda, and Gabby's best friend.",
      CAKEY: "The cat who is a cupcake and loves to bake.",
      KITTY: "A baby cat. Kittens are born with their eyes shut for about nine days.",
      PURRS: "The rumbling sound a happy cat makes in its throat.",
      MEOWS: "Cats mostly meow at people, hardly ever at other cats!",
    },
  },
  {
    name: "Sweet Treats", emoji: "🍩", tier: 1, clue: "Yummy desserts and snacks.",
    words: [
      { word: "SWEETS", spangram: true },
      { word: "DONUT" }, { word: "CANDY" }, { word: "JELLY" },
      { word: "FUDGE" }, { word: "CAKE" },
    ],
    defs: {
      SWEETS: "Sugary treats. Sugar gives you fast energy — that's why it tastes so good.",
      DONUT: "A ring of fried dough. The hole helps the middle cook through.",
      CANDY: "Boiled sugar, cooled hard. In Australia it's called a lolly.",
      JELLY: "A wobbly dessert set with gelatine, which traps water in a mesh.",
      FUDGE: "Sugar, butter and milk cooked and beaten until it turns soft and creamy.",
      CAKE: "Batter puffed up by baking powder making tiny bubbles of gas.",
    },
  },
  {
    name: "Blast Off!", emoji: "🚀", tier: 2, clue: "Things you'd find in outer space.",
    words: [
      { word: "SPACE", spangram: true },
      { word: "PLANET" }, { word: "ROCKET" }, { word: "COMET" },
      { word: "MOON" }, { word: "STAR" },
    ],
    defs: {
      SPACE: "The almost-empty vacuum beyond Earth's air. No air means no sound out there.",
      PLANET: "A big round world that orbits a star. Ours is the third one from the Sun.",
      ROCKET: "It flies by throwing gas out the back — push one way, go the other.",
      COMET: "A ball of ice and dust that grows a glowing tail near the Sun.",
      MOON: "A world that orbits a planet. Ours controls the ocean tides.",
      STAR: "A giant ball of burning gas. The Sun is our nearest star.",
    },
  },
  {
    name: "Taekwondo!", emoji: "🥋", tier: 2, clue: "Kicks, belts and respect.",
    words: [
      { word: "TAEKWONDO", spangram: true },
      { word: "KICK" }, { word: "PUNCH" }, { word: "BELT" },
      { word: "BLOCK" }, { word: "BOW" },
    ],
    defs: {
      TAEKWONDO: "Korean for 'the way of the foot and fist' — a martial art of high kicks.",
      KICK: "A strike with the foot. Taekwondo is famous for its jumping kicks.",
      PUNCH: "A straight strike with the front two knuckles of your fist.",
      BELT: "Its colour shows your rank — white first, black after years of practice.",
      BLOCK: "Moving your arm to stop an attack before it lands.",
      BOW: "Bending forward to show respect, before and after every match.",
    },
  },
  {
    name: "Princess Party", emoji: "👸", width: 5, tier: 1, clue: "Everything a royal princess needs.",
    words: [
      { word: "PRINCESS", spangram: true },
      { word: "CROWN" }, { word: "DRESS" }, { word: "CASTLE" },
      { word: "TIARA" }, { word: "PALACE" },
    ],
    defs: {
      PRINCESS: "The daughter of a king or queen.",
      CROWN: "The heavy jewelled hat a ruler wears. 'To crown' means to make someone king.",
      DRESS: "A one-piece outfit. A ballgown is a dress with a huge sweeping skirt.",
      CASTLE: "A stone fortress built to be defended, with thick walls and a moat.",
      TIARA: "A small half-crown worn in the hair. The word is Ancient Greek.",
      PALACE: "A grand house a royal family lives in — comfy, not built for battle.",
    },
  },
  {
    name: "Dino Dig", emoji: "🦖", width: 6, tier: 2, clue: "Prehistoric giants and their bones.",
    words: [
      { word: "DINOSAUR", spangram: true },
      { word: "TREX" }, { word: "RAPTOR" }, { word: "FOSSIL" },
      { word: "BONES" }, { word: "ROAR" }, { word: "EGG" },
    ],
    defs: {
      DINOSAUR: "Greek for 'terrible lizard'. They ruled Earth for over 150 million years.",
      TREX: "Tyrannosaurus rex — teeth as long as bananas and tiny two-fingered arms.",
      RAPTOR: "A fast, feathered hunter with one huge sickle claw on each foot.",
      FOSSIL: "Bone slowly turned to stone in the ground — how we know dinosaurs existed.",
      BONES: "The hard frame inside you. Fossil bones are what palaeontologists dig up.",
      ROAR: "A deep loud call. Nobody really knows what noise dinosaurs made!",
      EGG: "Dinosaurs hatched from eggs, just like their living relatives — birds.",
    },
  },
  {
    name: "On the Farm", emoji: "🚜", width: 5, tier: 1, clue: "Animals in the barnyard.",
    words: [
      { word: "BARNYARD", spangram: true },
      { word: "HORSE" }, { word: "SHEEP" }, { word: "GOAT" },
      { word: "DUCK" }, { word: "PIG" }, { word: "COW" }, { word: "HEN" },
    ],
    defs: {
      BARNYARD: "The fenced yard around the barn where the farm animals wander.",
      HORSE: "It sleeps standing up and can gallop within hours of being born.",
      SHEEP: "Grown for wool. One sheep can grow a whole jumper's worth in a year.",
      GOAT: "A nimble climber with rectangular pupils, so it can see nearly all around.",
      DUCK: "A water bird with oily feathers, so the water rolls straight off.",
      PIG: "Very clever — cleverer than a dog — and it rolls in mud to keep cool.",
      COW: "It chews its food twice: swallows, brings it back up, and chews the cud.",
      HEN: "A female chicken. She lays about 300 eggs a year.",
    },
  },
  {
    name: "Book Nook", emoji: "📚", width: 5, tier: 1, clue: "Curl up with a good story.",
    words: [
      { word: "READING", spangram: true },
      { word: "STORY" }, { word: "PAGES" }, { word: "BOOKS" },
      { word: "HERO" }, { word: "PLOT" },
    ],
    defs: {
      READING: "Turning marks on a page into words and pictures inside your head.",
      STORY: "A telling of what happened — with a beginning, a middle and an end.",
      PAGES: "The leaves of a book. Each sheet of paper makes two pages.",
      BOOKS: "Pages bound together. The oldest ones were hand-copied by monks.",
      HERO: "The main character, the one whose problem the story is about.",
      PLOT: "The chain of events in a story — what happens, and why it happens.",
    },
  },
  {
    name: "Math Magic", emoji: "➗", width: 5, tier: 2, clue: "Things you do in math class.",
    words: [
      { word: "NUMBERS", spangram: true },
      { word: "PLUS" }, { word: "MINUS" }, { word: "COUNT" }, { word: "MATH" },
    ],
    defs: {
      NUMBERS: "Symbols for how many. Zero was invented last — it took thousands of years.",
      PLUS: "The + sign: add these together and say how many there are altogether.",
      MINUS: "The - sign: take away, and say how many are left.",
      COUNT: "Saying the numbers in order, one for each thing, to find how many.",
      MATH: "The study of numbers, shapes and patterns — short for mathematics.",
    },
  },
  {
    name: "Music Lab", emoji: "🎹", width: 5, tier: 2, clue: "Instruments and the sounds they make.",
    words: [
      { word: "MUSIC", spangram: true },
      { word: "PIANO" }, { word: "DRUMS" }, { word: "NOTES" },
      { word: "FLUTE" }, { word: "SONGS" }, { word: "BEATS" },
    ],
    defs: {
      MUSIC: "Sound arranged in patterns of pitch and rhythm on purpose.",
      PIANO: "88 keys, each swinging a little hammer at a tight string.",
      DRUMS: "You hit a stretched skin and it vibrates — the oldest instrument there is.",
      NOTES: "Single sounds of one pitch. Written down, they tell you what to play.",
      FLUTE: "You blow across a hole; the air inside the tube wobbles and sings.",
      SONGS: "Music with words to sing. A tune plus lyrics.",
      BEATS: "The steady pulse you clap or tap your foot along to.",
    },
  },
  {
    name: "Seven Continents", emoji: "🌍", width: 5, tier: 2, clue: "The big pieces of land on Earth.",
    words: [
      { word: "CONTINENT", spangram: true },
      { word: "AFRICA" }, { word: "EUROPE" }, { word: "ASIA" }, { word: "OCEAN" },
    ],
    defs: {
      CONTINENT: "One of Earth's seven great landmasses. Australia is the smallest.",
      AFRICA: "The second-biggest continent, home to the Sahara and the Nile.",
      EUROPE: "A small continent joined to Asia, packed with about 44 countries.",
      ASIA: "The biggest continent, with more people than all the others put together.",
      OCEAN: "Careful — not a continent! It's the salt water in between them.",
    },
  },
  {
    name: "Fifty States", emoji: "🗺️", width: 5, tier: 3, clue: "States of the USA.",
    words: [
      { word: "STATES", spangram: true },
      { word: "ALASKA" }, { word: "FLORIDA" }, { word: "TEXAS" },
      { word: "NEVADA" }, { word: "IDAHO" },
    ],
    defs: {
      STATES: "The USA is 50 states, each with its own laws, capital and flag.",
      ALASKA: "The biggest state, up in the far north-west — and the coldest.",
      FLORIDA: "The long peninsula in the south-east, poking into warm sea.",
      TEXAS: "The second-biggest state, on the southern border with Mexico.",
      NEVADA: "A desert state. Its name is Spanish for 'snow-capped'.",
      IDAHO: "A mountain state famous for growing potatoes.",
    },
  },
  {
    name: "My Body", emoji: "🫀", width: 6, tier: 2, clue: "Parts of you, inside and out.",
    words: [
      { word: "MYBODY", spangram: true },
      { word: "HEART" }, { word: "BRAIN" }, { word: "LUNGS" },
      { word: "BONES" }, { word: "TEETH" }, { word: "ELBOW" },
    ],
    defs: {
      MYBODY: "Every part of you — about 37 trillion tiny cells working together.",
      HEART: "The muscle that pumps your blood. It beats around 100,000 times a day.",
      BRAIN: "Your control centre. It uses a fifth of all the energy you eat.",
      LUNGS: "Two spongy bags that swap the oxygen in for the carbon dioxide out.",
      BONES: "You were born with about 300; some fuse, so grown-ups have 206.",
      TEETH: "Enamel, the coating on teeth, is the hardest stuff in your whole body.",
      ELBOW: "The hinge joint in the middle of your arm — it bends only one way.",
    },
  },

  /* ---- appended 2026: teaching hunts, easy -> tricky ---- */

  {
    name: "Rhyme Time", emoji: "🐈", width: 5, tier: 1,
    clue: "Every word ends in -AT. Say them out loud!",
    words: [
      { word: "RHYME", spangram: true },
      { word: "CAT" }, { word: "HAT" }, { word: "BAT" }, { word: "MAT" }, { word: "RAT" },
    ],
    defs: {
      RHYME: "Words that end with the same sound. Swap the first letter and you get a new one!",
      CAT: "C-A-T. A furry pet that purrs.",
      HAT: "H-A-T. You wear it on your head.",
      BAT: "B-A-T. A flying animal — or the stick you hit a ball with.",
      MAT: "M-A-T. A flat rug you wipe your feet on.",
      RAT: "R-A-T. A long-tailed animal, bigger than a mouse.",
    },
  },
  {
    name: "Colours Everywhere", emoji: "🌈", width: 7, tier: 1,
    clue: "Every colour of the rainbow and more.",
    words: [
      { word: "COLOURS", spangram: true },
      { word: "PINK" }, { word: "BLUE" }, { word: "GREEN" },
      { word: "PURPLE" }, { word: "ORANGE" }, { word: "RED" },
    ],
    defs: {
      COLOURS: "What your eyes see when different light bounces off a thing.",
      PINK: "Red mixed with white. It is the only colour with no place in the rainbow.",
      BLUE: "The colour of the sky, because air scatters blue light the most.",
      GREEN: "Blue and yellow mixed. Leaves are green because of chlorophyll.",
      PURPLE: "Red and blue mixed. Long ago it was so costly only kings wore it.",
      ORANGE: "Red and yellow mixed. The fruit got the name first, then the colour!",
      RED: "The colour of blood and of the light that bends the least in a rainbow.",
    },
  },
  {
    name: "Weather Watch", emoji: "⛈️", width: 5, tier: 2,
    clue: "What the sky is doing today.",
    words: [
      { word: "WEATHER", spangram: true },
      { word: "THUNDER" }, { word: "CLOUDS" }, { word: "RAINBOW" },
      { word: "STORM" }, { word: "FOG" },
    ],
    defs: {
      WEATHER: "What the air outside is doing right now — hot, wet, windy or still.",
      THUNDER: "The bang of air blasted apart by lightning. Light is faster, so you see it first.",
      CLOUDS: "Millions of tiny water droplets floating together, high in the cold air.",
      RAINBOW: "Raindrops split sunlight into its colours. Stand with the Sun behind you.",
      STORM: "Wild weather all at once: heavy rain, strong wind, thunder and lightning.",
      FOG: "A cloud sitting on the ground, which is why you cannot see very far.",
    },
  },
  {
    name: "Shapes & Solids", emoji: "🔷", width: 5, tier: 2,
    clue: "Flat shapes and solid ones. How many sides?",
    words: [
      { word: "SHAPES", spangram: true },
      { word: "TRIANGLE" }, { word: "CIRCLE" }, { word: "SQUARE" },
      { word: "PRISM" }, { word: "CUBE" },
    ],
    defs: {
      SHAPES: "Flat shapes are 2D — length and width. Solids are 3D and take up space.",
      TRIANGLE: "Three straight sides, three corners. The strongest shape for building.",
      CIRCLE: "Every point exactly the same distance from the middle. No corners at all.",
      SQUARE: "Four equal sides and four right angles — corners of exactly 90 degrees.",
      PRISM: "A solid with the same shape at both ends. A glass one splits light.",
      CUBE: "A solid with 6 square faces, 12 edges and 8 corners. A dice is a cube.",
    },
  },
  {
    name: "Butterfly Life Cycle", emoji: "🦋", width: 5, tier: 2,
    clue: "How a caterpillar turns into a butterfly.",
    words: [
      { word: "BUTTERFLY", spangram: true },
      { word: "EGG" }, { word: "LARVA" }, { word: "CHRYSALIS" },
      { word: "PUPA" }, { word: "WINGS" },
    ],
    defs: {
      BUTTERFLY: "Stage 4, the adult. It tastes with its feet and drinks through a straw.",
      EGG: "Stage 1. Mum lays it on the exact leaf her babies are able to eat.",
      LARVA: "Stage 2, the caterpillar. Its only job is eating and growing.",
      CHRYSALIS: "The hard case a butterfly pupa makes. Moths spin a silk cocoon instead.",
      PUPA: "Stage 3. Inside, the caterpillar melts down and rebuilds into a butterfly.",
      WINGS: "Covered in tiny overlapping scales — that is the dust on your fingers.",
    },
  },
  {
    name: "Five Oceans", emoji: "🐋", width: 5, tier: 2,
    clue: "Name all five oceans of the world.",
    words: [
      { word: "OCEAN", spangram: true },
      { word: "PACIFIC" }, { word: "ATLANTIC" }, { word: "INDIAN" },
      { word: "ARCTIC" }, { word: "SOUTHERN" },
    ],
    defs: {
      OCEAN: "There are five, and really they are all one big connected body of salt water.",
      PACIFIC: "The biggest and deepest. It is wider than all the land on Earth.",
      ATLANTIC: "The second biggest, between the Americas and Europe and Africa.",
      INDIAN: "The warmest ocean, south of Asia and west of Australia.",
      ARCTIC: "The smallest and coldest, at the North Pole, capped with floating sea ice.",
      SOUTHERN: "The newest name — the ring of stormy water all the way round Antarctica.",
    },
  },
  {
    name: "Redstone Logic", emoji: "🔴", width: 5, tier: 3,
    clue: "Minecraft circuits — power in, machine out.",
    words: [
      { word: "REDSTONE", spangram: true },
      { word: "PISTON" }, { word: "HOPPER" }, { word: "LEVER" },
      { word: "OBSERVER" }, { word: "DROPPER" },
    ],
    defs: {
      REDSTONE: "Minecraft's electricity. Dust carries a signal 15 blocks, then it fades.",
      PISTON: "Powered, it shoves a block forward. A sticky one pulls the block back too.",
      HOPPER: "Sucks items in from above and passes them along — a conveyor belt.",
      LEVER: "A switch that stays on until you flip it. A button turns itself off again.",
      OBSERVER: "Watches the block in front and sends a pulse the moment it changes.",
      DROPPER: "Fires one item out each time it is pulsed. A dispenser uses the item instead.",
    },
  },
  {
    name: "Ancient Egypt", emoji: "🔺", width: 6, tier: 3,
    clue: "Pharaohs, pyramids and the great river.",
    words: [
      { word: "EGYPT", spangram: true },
      { word: "PYRAMID" }, { word: "PHARAOH" }, { word: "MUMMY" },
      { word: "SPHINX" }, { word: "NILE" }, { word: "TOMB" }, { word: "GOLD" },
    ],
    defs: {
      EGYPT: "A country in north-east Africa with a civilisation over 5,000 years old.",
      PYRAMID: "A giant stone tomb with a square base and four triangle sides meeting at a point.",
      PHARAOH: "The ruler of Egypt, believed to be a living god. Cleopatra was the last.",
      MUMMY: "A body dried with salt and wrapped in linen so it would last forever.",
      SPHINX: "A stone guardian with a lion's body and a human head.",
      NILE: "The great river whose yearly flood left mud that made the desert farmable.",
      TOMB: "A room built for the dead. Tutankhamun's was found almost untouched in 1922.",
      GOLD: "A metal that never rusts or tarnishes — which is why it means 'forever'.",
    },
  },
  {
    name: "Greek Myths", emoji: "⚡", width: 5, tier: 3,
    clue: "Gods, monsters and heroes of Ancient Greece.",
    words: [
      { word: "MYTHS", spangram: true },
      { word: "ZEUS" }, { word: "ATHENA" }, { word: "MEDUSA" },
      { word: "PEGASUS" }, { word: "OLYMPUS" },
    ],
    defs: {
      MYTHS: "Very old stories a people told to explain the world and its wonders.",
      ZEUS: "King of the gods, who ruled the sky and threw thunderbolts.",
      ATHENA: "Goddess of wisdom and battle strategy. Athens is named after her.",
      MEDUSA: "A monster with snakes for hair; one look turned you to stone.",
      PEGASUS: "The white winged horse. There is a constellation named after him.",
      OLYMPUS: "Greece's highest mountain, where the twelve great gods were said to live.",
    },
  },

  // Easy — familiar places, short words and everyday actions.
  hunt("Out on the Sand", "🏖️", 1, 5, "Waves tickle your toes here.", {
    BEACH: "The strip of sand or stones where land meets water.",
    CRAB: "A sea animal with two claws that often walks sideways.",
    SAND: "Tiny grains of rock or shell that slip between your toes.",
    WAVE: "A moving ridge of water. The wind can make one.",
    SHELL: "A hard home that a snail grows as it gets bigger.",
    SUN: "Our nearest star. Its light warms the shore.",
  }),
  hunt("Snuggle Up", "🛏️", 1, 5, "Brush your teeth and tuck yourself in.", {
    NIGHT: "The dark part of the day when your side of Earth faces away from the Sun.",
    BED: "The place where you stretch out to sleep.",
    LAMP: "A light you can switch on to read.",
    MOON: "Earth’s rocky neighbor. It shines by reflecting sunlight.",
    DREAM: "A story your mind makes up while you sleep.",
    BEAR: "A cuddly stuffed toy named after a big furry animal.",
  }),
  hunt("Tiny Visitors", "🐸", 1, 5, "Who lives by this little pool?", {
    PONDS: "Small bodies of still water, often home to frogs.",
    FROG: "An animal that starts life as a tadpole.",
    FISH: "It uses gills to take oxygen from water.",
    NEWT: "A small salamander with a long tail.",
    REED: "A tall plant with a narrow stem that grows in wet places.",
    DUCK: "A bird with webbed feet that work like paddles.",
  }),
  hunt("Juicy Bites", "🍎", 1, 5, "A juicy snack with seeds inside.", {
    FRUIT: "The part of a plant that grows from a flower and can hold seeds.",
    PEAR: "A sweet green or yellow snack with a narrow top and round bottom.",
    PLUM: "A soft round snack with one hard pit in the middle.",
    APPLE: "A crunchy snack with a core. Cut it across to see a star!",
    LIME: "A small green cousin of the lemon.",
    FIG: "A soft, sweet snack with lots of tiny crunchy seeds.",
  }),
  hunt("Ready to Roll", "🚌", 1, 6, "Look down the road. What rolls past?", {
    WHEELS: "Round parts that turn to help a vehicle move.",
    BUS: "A big vehicle with room for a whole class.",
    CAR: "A vehicle with four tires that can take the family on a trip.",
    BIKE: "A ride with two tires and pedals you push with your feet.",
    VAN: "A roomy vehicle that can carry many people or boxes.",
    TRUCK: "A vehicle built to haul heavy loads.",
  }),
  hunt("Lunch on the Lawn", "🧺", 1, 5, "Spread a blanket and eat outside.", {
    PICNIC: "A meal you pack up to enjoy outdoors.",
    JUICE: "A drink you can squeeze out of an orange.",
    ROLL: "A small round loaf of bread.",
    CUP: "A small open container to drink from.",
    FORK: "A tool with little points called tines for picking up food.",
    NUT: "A snack with a hard shell, like a walnut.",
  }),
  hunt("Get Dressed", "🧦", 1, 5, "Pick an outfit from your closet.", {
    CLOTHES: "Things we wear to stay warm, cool or dry.",
    HAT: "Wear one on your head to shade your eyes.",
    SOCK: "A soft cover for one foot that fits inside a shoe.",
    SHIRT: "A top with a hole for your head and one for each arm.",
    BELT: "A band you buckle around your waist.",
    SHOE: "It has a sole on the bottom and protects your foot.",
    TIE: "A strip of cloth that knots around your collar.",
  }),
  hunt("After School", "🛝", 1, 5, "Climb aboard at the playground.", {
    PARKS: "Outdoor places where people can play or walk.",
    SWING: "A hanging seat that moves back and forth.",
    SLIDE: "A smooth slope you can ride down.",
    BENCH: "A long seat with room for a friend.",
    GRASS: "A green plant with thin leaves called blades.",
  }),
  hunt("Splash Time", "🫧", 1, 5, "Scrub away the mud and rinse off the bubbles.", {
    BATHS: "Times when you get clean by sitting in water.",
    SOAP: "It helps water wash away oil and dirt.",
    TUB: "A big bowl you can sit in to wash.",
    FOAM: "A crowd of tiny bubbles packed together.",
    DUCK: "A yellow rubber bird that floats.",
    TOWEL: "A cloth that soaks up water to dry your skin.",
  }),
  hunt("To the Rescue", "🚒", 1, 5, "Hear the siren? Help is on the way!", {
    RESCUE: "To bring someone out of danger.",
    HOSE: "A bendy tube that sprays water.",
    LADDER: "Two long sides with steps called rungs between them.",
    FIRE: "Flames that give off heat and light.",
    ALARM: "A loud signal that warns you of danger.",
  }),
  hunt("Feathered Friends", "🐦", 1, 5, "Who lives up in the branches?", {
    BIRDS: "Animals with feathers that hatch from eggs.",
    WING: "One of the parts a flying animal flaps to lift itself.",
    BEAK: "The hard mouth a robin uses to grab a worm.",
    NEST: "A safe spot built to hold eggs and chicks.",
    TAIL: "The feathers at the back that help with steering.",
    EGGS: "Oval cases in which baby chicks grow.",
  }),
  hunt("Show a Feeling", "😊", 1, 4, "What might a smile or a frown tell you?", {
    MOODS: "Ways you feel that can last for a while.",
    GLAD: "Happy that something good happened.",
    SAD: "Unhappy, like when you miss a friend.",
    MAD: "Angry, like when someone breaks your toy.",
    CALM: "Quiet and peaceful inside.",
    PROUD: "Pleased about something you worked hard to do.",
  }),
  hunt("Mix It Up", "🧁", 1, 5, "Stir the batter and watch it rise.", {
    BAKING: "Cooking food with dry heat in an oven.",
    FLOUR: "A soft powder made by grinding grains such as wheat.",
    BOWL: "A deep round dish for mixing things.",
    PAN: "The dish that gives a cake its shape.",
    OVEN: "The hot space where a cake cooks.",
    MIX: "To stir things together.",
  }),
  hunt("Whiskers and Wags", "🐾", 1, 4, "Animals that need our care at home.", {
    PETS: "Animals people keep as companions.",
    DOG: "A furry friend that barks.",
    CAT: "A furry friend with whiskers that can purr.",
    FISH: "A pet that lives in a tank of water.",
    BIRD: "A pet with a beak and feathers.",
    RABBIT: "A hopping pet with long ears.",
  }),
  hunt("Make a Picture", "🎨", 1, 5, "Dip, dab and let the paper dry.", {
    PAINT: "A colored liquid you can spread to make a picture.",
    BRUSH: "A handle with hairs at the end for making strokes.",
    DOT: "A little round mark.",
    LINE: "A mark that travels from one point to another.",
    RED: "The color of a ripe strawberry.",
    PAPER: "A thin sheet made from pressed fibers.",
  }),
  hunt("Step by Step", "🦘", 1, 5, "How many ways can your feet move?", {
    MOVES: "Different actions you can do with your body.",
    HOP: "Jump up and land on the same foot.",
    RUN: "Move so fast that both feet leave the ground between steps.",
    SKIP: "Take a step and a hop, then switch feet.",
    WALK: "Move one foot at a time, keeping at least one on the ground.",
    BOUNCE: "Spring up and down, as on a trampoline.",
  }),
  hunt("Ready to Play", "🧸", 1, 4, "Bits and pieces from the playroom.", {
    TOYS: "Things made for children to play with.",
    TOP: "Spin this on its point and see how long it stays up.",
    BALL: "A round thing you can throw or catch.",
    DOLL: "A toy made to look like a person.",
    BLOCK: "Stack one on another to build a tower.",
    KITE: "A toy the wind lifts while you hold its string.",
  }),
  hunt("Watch It Grow", "🌱", 1, 5, "Dig a little hole for a plant.", {
    GARDEN: "A patch of ground where you grow plants.",
    SEED: "A tiny package with a baby plant inside.",
    DIRT: "Loose earth you can dig with a shovel.",
    LEAF: "A flat plant part that catches sunlight to make food.",
    WORM: "A long animal with no legs that digs little tunnels.",
    BUD: "A baby leaf or flower that has not opened yet.",
  }),
  hunt("Find My Face", "👃", 1, 5, "Look in a mirror and point to these parts.", {
    FACES: "The fronts of our heads, where our smiles show.",
    EYES: "You blink these to keep them moist.",
    NOSE: "Sniff with this to smell a flower.",
    CHIN: "The bottom of your face, below your mouth.",
    LIPS: "Press these together to say an M sound.",
    BROW: "The ridge just above your eye.",
  }),
  hunt("All Aboard", "🚂", 1, 5, "Listen for the clack of wheels on rails.", {
    TRAIN: "A line of linked cars traveling on tracks.",
    TRACK: "Two rails that guide the wheels.",
    TICKET: "A pass that says you can ride.",
    SEAT: "The place you sit during the trip.",
    DOORS: "These open to let passengers on and off.",
  }),

  // Medium — make things, play sports and explore the world.
  hunt("Under the Stars", "⛺", 2, 5, "Pack for a night in the woods.", {
    CAMPING: "Sleeping away from home in the outdoors.",
    TENT: "A cloth shelter held up by poles.",
    TRAIL: "A path marked out for walkers.",
    COMPASS: "A tool whose magnetic needle helps you find north.",
    LANTERN: "A light in a case you can carry or hang.",
    STOVE: "A portable cooker for warming up a meal.",
  }),
  hunt("Count the Legs", "🐞", 2, 5, "A spider has two legs too many for this club.", {
    INSECTS: "Animals with six legs and three main body parts as adults.",
    ANT: "A tiny worker that can leave a scent trail to food.",
    BEETLE: "Its hard front wings protect the flying wings underneath.",
    MOTH: "A cousin of the butterfly that often flies at night.",
    CRICKET: "The male rubs his wings together to chirp.",
    FLY: "Unlike a bee, it has just one pair of wings for flying.",
  }),
  hunt("At the Shore", "🐚", 2, 6, "Look between the rocks when the sea pulls back.", {
    TIDEPOOL: "A pocket of sea water left among the rocks at low tide.",
    MUSSEL: "A shellfish that anchors itself with strong threads.",
    URCHIN: "A spiny round animal with tiny tube feet.",
    SHRIMP: "A small relative of the lobster that can dart backward.",
    ALGAE: "Sunlight users that range from tiny green specks to giant kelp.",
    SNAIL: "A slow traveler with one broad foot and a spiral shell.",
  }),
  hunt("Center Stage", "🎭", 2, 6, "The lights dim. Who remembers their lines?", {
    THEATER: "A building where people watch live plays.",
    ACTOR: "A person who plays a part in a show.",
    SCRIPT: "The written words and directions for a play.",
    COSTUME: "Clothing that helps turn a performer into a character.",
    CURTAIN: "A hanging cloth that hides the stage until the show begins.",
    SCENE: "One part of a play, usually set in a single place.",
    PROPS: "Objects a performer uses, like a pretend phone.",
  }),
  hunt("Goal Rush", "⚽", 2, 6, "One ball, two nets and a field full of feet.", {
    SOCCER: "A team sport played mostly with your feet.",
    TACKLE: "Challenge another player to take the ball with your feet.",
    DRIBBLE: "Move with the ball by giving it little taps.",
    GOAL: "Score one when the whole ball crosses the line between the posts.",
    KEEPER: "The player who can use hands inside their own penalty area.",
    REFEREE: "The person who blows a whistle to enforce the rules.",
  }),
  hunt("Set Sail", "⛵", 2, 5, "Catch a breeze and steer out of the harbor.", {
    SAILING: "Traveling by boat with the help of wind.",
    MAST: "A tall pole that holds up the sails.",
    HULL: "The main body of a boat, where it meets the water.",
    RUDDER: "A flat blade in the water that turns a boat.",
    ANCHOR: "A heavy hook that grips the bottom to hold a boat in place.",
    DECK: "The floor you walk on aboard a ship.",
    KEEL: "A long fin below a sailboat that helps keep it from sliding sideways.",
  }),
  hunt("Mission Control", "🤖", 2, 6, "Build a helper that can sense, think and move.", {
    ROBOTS: "Machines that follow instructions to carry out tasks.",
    MOTOR: "A part that turns energy into motion.",
    SENSOR: "A part that detects changes, like a light getting brighter.",
    CODE: "Instructions written in a language a computer can follow.",
    BATTERY: "A device that stores chemical energy and supplies electricity.",
    GEARS: "Wheels whose teeth fit together to pass on motion.",
    ARM: "A jointed part that reaches out to pick things up.",
  }),
  hunt("A Slice to Share", "🍕", 2, 5, "Build a hot pie with a crispy edge.", {
    PIZZA: "A flat bread baked with toppings and often cut into wedges.",
    DOUGH: "A soft mixture of flour and water you can stretch.",
    SAUCE: "A thick liquid often made with tomatoes.",
    OLIVE: "A small fruit with a pit that can be pressed for oil.",
    CRUST: "The firm baked edge you can hold.",
    CORN: "A topping of yellow kernels cut off a cob.",
    PEPPER: "A vegetable topping that can be sweet or spicy.",
  }),
  hunt("In the Workshop", "🛠️", 2, 5, "Find the right tool for each job.", {
    TOOLBOX: "A case for carrying things you use to make repairs.",
    HAMMER: "Swing the flat end to drive a nail into wood.",
    SAW: "A row of sharp teeth cuts through wood as the blade moves.",
    WRENCH: "Grip a nut with this and twist it tight.",
    DRILL: "A spinning tool for making holes.",
    NUT: "A ring with grooves inside that screws onto a bolt.",
    LEVEL: "A bubble between two lines tells you if a shelf is straight.",
  }),
  hunt("Postmarked", "✉️", 2, 5, "Send a message across the country on paper.", {
    MAILBOX: "The place where your letters arrive.",
    STAMP: "A small label showing that delivery has been paid for.",
    ADDRESS: "The street, city and other details telling a carrier where to go.",
    LETTER: "A written message to another person.",
    PACKAGE: "Something wrapped or boxed up to send.",
    ENVELOPE: "A paper pocket you seal around a message.",
  }),
  hunt("Cold Feet", "🧊", 2, 5, "Animals of the far north, where sea ice forms.", {
    ARCTIC: "The cold region around the North Pole.",
    WALRUS: "A whiskered swimmer with two long tusks.",
    SEAL: "A flippered mammal with a warm layer of fat called blubber.",
    HARE: "A fast runner with big back feet and long ears.",
    FOX: "A bushy-tailed hunter whose fur can turn white in winter.",
    NARWHAL: "A whale with a long spiral tusk that is really a tooth.",
  }),
  hunt("A Dry Place", "🌵", 2, 5, "Take plenty of water. Rain rarely falls here.", {
    DESERT: "A region with very little rain or snow.",
    CAMEL: "A traveler that stores fat in one or two humps.",
    DUNE: "A hill of sand piled up by the wind.",
    OASIS: "A green spot where water reaches the surface.",
    SUN: "Its rays make the sand hot in the Sahara.",
    CACTUS: "A plant that holds water in its thick stem.",
    LIZARD: "A scaly reptile that may bask on a warm rock.",
  }),
  hunt("Hide and Seek", "🦉", 2, 5, "Meet the animals in the woods.", {
    FOREST: "A large area covered with trees.",
    OWL: "A bird with soft feathers that help it fly quietly.",
    DEER: "A hoofed animal that can grow a new set of antlers every year.",
    BADGER: "A short-legged burrower with powerful digging claws.",
    SQUIRREL: "An animal that hides nuts and sometimes plants trees by mistake.",
    MOOSE: "The largest member of the deer family.",
    ELK: "A big deer whose call sounds like a bugle.",
  }),
  hunt("What Time Is It?", "⏰", 2, 5, "Follow the hands as they go around the dial.", {
    CLOCK: "A device that tells the time.",
    HOUR: "The time it takes the long minute hand to go all the way around.",
    MINUTE: "Sixty of these fit in one hour.",
    SECOND: "One tick of a typical wall clock.",
    NOON: "Twelve o’clock in the middle of the day.",
    ALARM: "A sound set to go off at a chosen time.",
  }),
  hunt("Hidden Treasure", "🏴‍☠️", 2, 6, "An X on the map marks the spot.", {
    PIRATES: "People who rob ships at sea.",
    CHEST: "A large box with a lid to guard valuables.",
    ISLAND: "Land with water on all sides.",
    SHOVEL: "A tool with a broad blade for digging in the sand.",
    COINS: "Flat pieces of metal used as money.",
    MAP: "A drawing from above that can show where to dig.",
    RUBY: "A precious stone known for its deep red color.",
  }),
  hunt("Checkmate", "♟️", 2, 5, "Six kinds of pieces share a board of 64 squares.", {
    CHESS: "A game of strategy where each side starts with sixteen pieces.",
    PAWNS: "These pieces move forward but capture diagonally.",
    ROOK: "It looks like a castle tower and moves in straight rows or columns.",
    KNIGHT: "The horse-shaped piece jumps in an L shape.",
    BISHOP: "It moves diagonally and always stays on the same color.",
    QUEEN: "This piece combines the moves of a rook and a bishop.",
    KING: "Protect this piece from checkmate.",
  }),
  hunt("Spring Blooms", "🌷", 2, 5, "Pick a colorful bouquet.", {
    FLOWERS: "The parts of many plants where seeds form.",
    ROSE: "Its fragrant blooms often grow on stems with sharp prickles.",
    DAISY: "Its yellow center is really a crowd of tiny flowers.",
    TULIP: "A cup-shaped spring bloom that grows from a bulb.",
    POPPY: "Its delicate petals look like crumpled tissue paper.",
    LILY: "A bloom with six showy parts and long pollen-covered tips.",
  }),
  hunt("Up and Away", "🛫", 2, 6, "Buckle up before takeoff.", {
    AIRPORT: "A place where planes land and take off.",
    PILOT: "A person trained to fly an aircraft.",
    RUNWAY: "A long strip where a plane speeds up to lift off.",
    TOWER: "The high room where controllers direct planes.",
    GATE: "The numbered place where you wait to board.",
    PASSENGER: "A person traveling aboard the plane.",
  }),
  hunt("In the Ring", "🎪", 2, 6, "Look up to see a daring act under the big top.", {
    CIRCUS: "A show with acrobats, clowns and other performers.",
    JUGGLER: "A performer who keeps tossing and catching several things at once.",
    TRAPEZE: "A short swinging bar hanging from two ropes.",
    CLOWN: "A comic performer who tries to make you laugh.",
    ACROBAT: "A performer who does flips and balances.",
    TENT: "The big cloth roof and walls that shelter the show.",
  }),
  hunt("Tapping Out a Beat", "🪘", 2, 6, "Count to four and clap along.", {
    RHYTHM: "The pattern of long and short sounds and pauses.",
    TEMPO: "How fast or slow the beat goes.",
    REST: "A sign telling a musician how long to stay silent.",
    STOMP: "Bring your foot down hard to mark the beat.",
    DRUM: "An instrument whose stretched surface shakes when struck.",
    SHAKER: "An instrument with little pieces inside that rattle.",
  }),

  // Tricky — technical vocabulary, global geography and wordplay.
  hunt("Ready to Erupt", "🌋", 3, 6, "Rock melts below ground and pours out above.", {
    VOLCANO: "An opening where melted rock, ash and gas can escape from Earth.",
    MAGMA: "Melted rock beneath Earth’s surface.",
    LAVA: "The new name for melted rock once it reaches the surface.",
    CRATER: "A bowl-shaped hollow around a volcanic opening.",
    PUMICE: "A volcanic rock so full of gas bubbles that it can float.",
    OBSIDIAN: "Dark volcanic glass formed when lava cools very quickly.",
    ASH: "Tiny fragments of rock and glass blasted into the air.",
    GAS: "A substance that spreads out to fill space. Steam escaping a vent is one.",
  }),
  hunt("Chart the Heavens", "🔭", 3, 6, "Find patterns of stars in the night sky.", {
    CONSTELLATIONS: "Named regions of the sky, often linked to pictures made of stars.",
    ORION: "The hunter with three bright stars in a row for a belt.",
    CYGNUS: "The swan whose bright stars form the Northern Cross.",
    LEO: "The lion with a curve of stars like a backward question mark.",
    LYRA: "The little harp that contains the bright star Vega.",
    DRACO: "The dragon winding between the Great and Little Bears.",
    ARIES: "The ram with the golden fleece in Greek myth.",
  }),
  hunt("Pulling in Pairs", "🧲", 3, 5, "Opposite poles stick together.", {
    MAGNETS: "Objects with a north pole and a south pole that can pull on iron.",
    ATTRACT: "Pull toward one another, as unlike poles do.",
    REPEL: "Push apart, as two north poles do.",
    FIELD: "The invisible region where a magnetic force can act.",
    IRON: "A metal found in steel that sticks strongly to a magnet.",
    COMPASS: "A direction finder whose needle lines up with Earth’s magnetic field.",
  }),
  hunt("Secret of the Leaf", "🌿", 3, 6, "A green factory turns sunshine into food.", {
    PHOTOSYNTHESIS: "How a plant uses light energy to build sugars from water and carbon dioxide.",
    OXYGEN: "The gas leaves release that we need to breathe.",
    WATER: "A liquid carried up from the roots through tiny tubes.",
    LIGHT: "Energy from the Sun that powers the process.",
    SUGAR: "Food the plant makes and uses to grow.",
    STOMATA: "Tiny pores that open and close to let gases in and out of a leaf.",
  }),
  hunt("Chips Off the Block", "💎", 3, 6, "Scratch, streak and shine help identify these natural solids.", {
    MINERALS: "Natural solids with atoms arranged in repeating patterns.",
    QUARTZ: "A common mineral found in sand and used to keep watches ticking.",
    TALC: "The softest mineral on the Mohs scale. A fingernail scratches it easily.",
    DIAMOND: "A crystal of carbon that tops the Mohs hardness scale.",
    TOPAZ: "A hard gemstone that can be golden yellow or blue.",
    HALITE: "The mineral name for ordinary table salt.",
    GYPSUM: "A soft mineral used to make plaster and wallboard.",
  }),
  hunt("Seats of Power", "🏛️", 3, 5, "Where do these countries’ governments meet?", {
    CAPITALS: "Cities that serve as centers of government.",
    OTTAWA: "Canada’s capital stands across a river from the province of Quebec.",
    TOKYO: "Japan’s capital on the island of Honshu.",
    NAIROBI: "Kenya’s capital has a national park where wild lions roam.",
    LIMA: "Peru’s capital sits beside the Pacific Ocean.",
    MADRID: "Spain’s capital lies near the center of the country.",
    ROME: "Italy’s capital was once the center of an ancient empire.",
  }),
  hunt("Go with the Flow", "🏞️", 3, 5, "Follow the current from the mountains to the sea.", {
    RIVERS: "Large natural streams of moving water.",
    SOURCE: "The place where a stream begins.",
    TRIBUTARY: "A smaller stream that flows into a larger one.",
    MEANDER: "A sweeping bend in a winding channel.",
    DELTA: "Land built up as flowing water slows and drops sand and mud.",
    ESTUARY: "A coastal place where fresh water mixes with salty ocean water.",
  }),
  hunt("Fair Shares", "🍰", 3, 6, "Share one cake in equal pieces.", {
    FRACTIONS: "Numbers that can describe parts of a whole.",
    NUMERATOR: "The top number, showing how many parts we count.",
    DENOMINATOR: "The bottom number, showing how many equal parts make one whole.",
    HUNDREDTH: "One of a hundred equal shares.",
    HALF: "One of two equal shares.",
    EIGHTH: "One of eight equal shares.",
  }),
  hunt("Lift That Load", "⚙️", 3, 6, "Trade distance for force to make heavy work easier.", {
    MACHINES: "Devices that can change the size or direction of a force.",
    LEVER: "A stiff bar that turns around a support, like a seesaw.",
    PULLEY: "A grooved wheel that guides a rope, like the one on a flagpole.",
    WEDGE: "A tool that tapers to an edge and pushes things apart.",
    SCREW: "A sloping path wrapped around a cylinder.",
    RAMP: "A slope you can push a cart up instead of lifting it.",
    AXLE: "A shaft through the center of a wheel.",
    WHEEL: "The round part that turns around an axle.",
  }),
  hunt("No Backbone", "🪼", 3, 6, "These animals manage without a spine.", {
    INVERTEBRATES: "Animals without a backbone, from worms to giant squid.",
    SPONGE: "An animal that feeds by filtering water through its pores.",
    CORAL: "Tiny animals that can live together and build reefs.",
    JELLYFISH: "A drifting animal with a soft bell and stinging tentacles.",
    LOBSTER: "A crustacean that sheds its hard outer shell to grow.",
    SLUG: "A soft crawler related to snails, usually without a visible shell.",
    WASP: "A six-legged insect that can build a paper nest.",
  }),
  hunt("Journey of a Drop", "🌧️", 3, 6, "A puddle vanishes, a cloud forms and rain falls.", {
    WATERCYCLE: "The continuous journey of water between land, sea and air.",
    EVAPORATION: "Liquid water escapes from a surface as an invisible gas.",
    VAPOR: "The invisible gas form of water.",
    CONDENSATION: "Water vapor cools into drops, like those on a cold glass.",
    RUNOFF: "Water that flows across the ground after rain or melting snow.",
    RAIN: "Drops of water falling from clouds.",
  }),
  hunt("Frame of Bones", "🦴", 3, 6, "From the crown of your head to your shins.", {
    SKELETON: "The framework of bones that supports your body.",
    FEMUR: "The bone in your thigh, the longest in your body.",
    TIBIA: "The larger of the two bones in your lower leg.",
    RADIUS: "The forearm bone on the thumb side.",
    SKULL: "The bony case that protects your brain.",
    PELVIS: "The ring of bones that connects the spine to the legs.",
    PATELLA: "The small bone that protects the front of your knee.",
  }),
  hunt("Pencil Patrol", "✍️", 3, 5, "What job does each word do in a sentence?", {
    GRAMMAR: "The rules for putting words together to make sentences.",
    NOUNS: "Words that name people, places, things or ideas.",
    VERBS: "Words for actions or states, like run or seem.",
    ADJECTIVES: "Words that describe nouns, like tiny in tiny frogs.",
    ADVERB: "A word like quietly that can tell how an action happens.",
    PRONOUN: "A word like they or she that can stand in for a name.",
  }),
  hunt("Twin Sounds", "👂", 3, 6, "Say each pair aloud. Same sound, different spelling!", {
    HOMOPHONES: "Words that sound alike even though they have different meanings.",
    FLOUR: "The fine white powder a baker uses to make bread.",
    FLOWER: "A bloom visited by bees.",
    KERNEL: "One grain of corn, like the kind you pop.",
    COLONEL: "An army officer who ranks just below a brigadier general.",
    PEAR: "An orchard fruit with a rounded base.",
    PAIR: "Two things that go together, like socks.",
  }),
  hunt("Read Both Ways", "🪞", 3, 6, "Flip each answer after the golden one. It reads the same!", {
    PALINDROME: "A word or phrase that reads the same forward and backward.",
    LEVEL: "Perfectly flat, with neither side higher.",
    RADAR: "A system that bounces radio waves off objects to locate them.",
    KAYAK: "A narrow boat moved with a double-ended paddle.",
    CIVIC: "Having to do with a city or its citizens.",
    ROTOR: "A spinning part, like the one that lifts a helicopter.",
    EYE: "The organ that lets you see.",
    NOON: "The middle of the day.",
  }),
  hunt("Painting with Words", "🪶", 3, 6, "Look for patterns of sound and surprising comparisons.", {
    POETRY: "Writing that uses sound, rhythm and images to express ideas.",
    SIMILE: "A comparison using like or as, such as quick as lightning.",
    METAPHOR: "A comparison that calls one thing another, like a sea of faces.",
    STANZA: "A group of lines in a poem, separated from the next by space.",
    RHYME: "Matching end sounds, as in glow and snow.",
    VERSE: "Writing arranged in lines, often with a regular beat.",
  }),
  hunt("Set Your Course", "🧭", 3, 6, "Which way? How far? Where on Earth?", {
    NAVIGATION: "Finding your position and choosing a route to a destination.",
    LATITUDE: "How far north or south of the equator you are, in degrees.",
    LONGITUDE: "How far east or west of the prime meridian you are, in degrees.",
    EQUATOR: "The imaginary line halfway between the poles.",
    SCALE: "A map key that shows how far an inch or a centimeter represents.",
    ROUTE: "A path from one place to another.",
    EAST: "The compass direction where the Sun rises at the equinox.",
  }),
  hunt("All Roads Lead Here", "🏺", 3, 5, "A mighty empire grew on the banks of the Tiber.", {
    ROMANS: "The people of an ancient city that grew into a vast empire.",
    AQUEDUCT: "A channel that carried fresh water into a city, sometimes over arches.",
    SENATE: "A council that advised leaders and debated public matters.",
    FORUM: "An open square where people met, traded and made speeches.",
    LATIN: "The language that gave rise to Spanish, French and Italian.",
    LEGION: "A large division of the army with thousands of soldiers.",
    TOGA: "A long cloth draped around the body by citizens.",
  }),
  hunt("Around and Across", "📐", 3, 5, "What can you measure in a circle or a triangle?", {
    GEOMETRY: "The study of shapes, sizes and positions.",
    ANGLE: "The amount of turn between two rays with the same starting point.",
    RADIUS: "A line segment from the center of a circle to its edge.",
    DIAMETER: "A line segment across a circle through its center.",
    PERIMETER: "The total distance around a flat shape.",
    AREA: "The amount of surface inside a shape, measured in square units.",
  }),
  hunt("Seasonal Travelers", "🦋", 3, 6, "Each traveler makes a seasonal journey by land, sea or air.", {
    MIGRATION: "A regular journey animals make to find food, warmer weather or a place to breed.",
    MONARCH: "An orange butterfly that can travel from Canada to Mexico.",
    CARIBOU: "A northern deer that travels in herds across the tundra.",
    SALMON: "A fish that can return from the ocean to lay eggs in its home stream.",
    GOOSE: "A long-necked bird that often flies in a V with its flock.",
    HUMPBACK: "A whale that feeds in cool waters and has calves in warmer seas.",
  }),
];

/* ---------- build + verify ---------- */

// Count every 8-adjacent simple path in the grid that spells `word`.
// The runtime accepts any of them (it matches on LETTERS, then snaps to the
// canonical path), so extras are fine — but a word that cannot be traced at
// all, or a word that is a prefix of another word in the same hunt, is a bug.
function tracePathCount(grid, W, H, word) {
  let n = 0;
  const used = new Set();
  function walk(r, c, k) {
    if (n > 50) return;
    if (k === word.length) { n++; return; }
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= H || nc < 0 || nc >= W) continue;
      const key = nr + "," + nc;
      if (used.has(key) || grid[nr][nc] !== word[k]) continue;
      used.add(key); walk(nr, nc, k + 1); used.delete(key);
    }
  }
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (grid[r][c] !== word[0]) continue;
    used.clear(); used.add(r + "," + c); walk(r, c, 1);
  }
  used.clear();
  return n;
}

const problems = [];
const result = PUZZLES.map((p, pi) => {
  const b = build(p.width, p.words, p.vary && p.tier);
  const label = `#${pi} ${p.name}`;
  if (PUZZLES.findIndex(h => h.name === p.name) !== pi) problems.push(`${label}: duplicate hunt name`);
  if (![1, 2, 3].includes(p.tier)) problems.push(`${label}: invalid tier`);
  if (p.words.filter(w => w.spangram).length !== 1) problems.push(`${label}: needs exactly one spangram`);

  const names = b.words.map(w => w.word);
  if (new Set(names).size !== names.length) problems.push(`${label}: duplicate word`);
  names.forEach(w => {
    // the runtime needs >= 3 letters before it will test a selection
    if (!/^[A-Z]+$/.test(w)) problems.push(`${label}: ${w} must use letters only`);
    if (w.length < 3) problems.push(`${label}: ${w} is shorter than 3 letters`);
    if (!p.defs || !p.defs[w]) problems.push(`${label}: ${w} has no definition`);
    if (tracePathCount(b.grid, b.width, b.height, w) < 1) problems.push(`${label}: ${w} is not traceable!`);
    // Taps are accepted in either direction. A short word at either end
    // could be accepted before the player finishes spelling a longer one.
    names.forEach(o => {
      if (o === w) return;
      const reversed = w.split("").reverse().join("");
      if (o.startsWith(w) || o.endsWith(w) || o.startsWith(reversed) || o.endsWith(reversed))
        problems.push(`${label}: ${w} can match an end of ${o}`);
    });
  });
  Object.keys(p.defs || {}).forEach(k => {
    if (names.indexOf(k) === -1) problems.push(`${label}: stray definition for ${k}`);
  });

  return {
    name: p.name, emoji: p.emoji, clue: p.clue, tier: p.tier,
    width: b.width, height: b.height,
    grid: b.grid,
    words: b.words.map(w => ({ word: w.word, spangram: w.spangram, path: w.path, def: p.defs[w.word] })),
  };
});

if (problems.length) {
  problems.forEach(m => console.error("PROBLEM  " + m));
  console.error(`\n${problems.length} problem(s) — not printing puzzle data.`);
  process.exit(1);
}

console.log(JSON.stringify(result, null, 0));
console.error("OK — generated " + result.length + " puzzles, all grids full & every word traceable");
result.forEach((r, i) => console.error(
  `  #${i} ${r.name}: ${r.width}x${r.height} = ${r.width * r.height} cells, ${r.words.length} words, tier ${r.tier}`));
