/* Offline crossword compiler. Feed each theme a list of {answer, clue};
   greedily place words so they interlock (crossings only, no illegal
   adjacency). Output a normalized grid + numbered across/down entries.
   Deterministic (no randomness) so output is stable. */

/* place a given ordered list of words; multi-pass so words that can't
   cross anything yet get retried after more words land. Returns
   {grid, placed, unplaced}. */
function layout(orderedWords) {
  const grid = new Map();          // "r,c" -> letter
  const placed = [];               // {answer, clue, cells:[{r,c}], dir}
  const key = (r, c) => r + "," + c;
  const get = (r, c) => grid.get(key(r, c));

  function cellsFor(word, r0, c0, dir) {
    const cells = [];
    for (let i = 0; i < word.length; i++) {
      cells.push(dir === "across" ? { r: r0, c: c0 + i } : { r: r0 + i, c: c0 });
    }
    return cells;
  }

  function valid(word, r0, c0, dir) {
    const cells = cellsFor(word, r0, c0, dir);
    let crossings = 0;
    // cell just before start and just after end must be empty
    const before = dir === "across" ? { r: r0, c: c0 - 1 } : { r: r0 - 1, c: c0 };
    const afterCell = cells[cells.length - 1];
    const after = dir === "across" ? { r: afterCell.r, c: afterCell.c + 1 } : { r: afterCell.r + 1, c: afterCell.c };
    if (get(before.r, before.c)) return null;
    if (get(after.r, after.c)) return null;

    for (let i = 0; i < cells.length; i++) {
      const { r, c } = cells[i];
      const existing = get(r, c);
      if (existing) {
        if (existing !== word[i]) return null;     // conflict
        crossings++;
      } else {
        // perpendicular neighbours of a NON-crossing cell must be empty
        const n1 = dir === "across" ? get(r - 1, c) : get(r, c - 1);
        const n2 = dir === "across" ? get(r + 1, c) : get(r, c + 1);
        if (n1 || n2) return null;
      }
    }
    return { cells, crossings };
  }

  function apply(word, clue, r0, c0, dir, cells) {
    cells.forEach((cell, i) => grid.set(key(cell.r, cell.c), word[i]));
    placed.push({ answer: word, clue, cells, dir });
  }

  function tryPlace(item) {
    const word = item.answer;
    let best = null;
    for (const [k, L] of grid) {
      const [r, c] = k.split(",").map(Number);
      for (let i = 0; i < word.length; i++) {
        if (word[i] !== L) continue;
        for (const dir of ["down", "across"]) {
          const r0 = dir === "down" ? r - i : r;
          const c0 = dir === "across" ? c - i : c;
          const v = valid(word, r0, c0, dir);
          if (!v || v.crossings < 1) continue;
          const score = v.crossings * 100 - (Math.abs(r0) + Math.abs(c0));
          if (!best || score > best.score) best = { r0, c0, dir, cells: v.cells, score };
        }
      }
    }
    if (best) { apply(word, item.clue, best.r0, best.c0, best.dir, best.cells); return true; }
    return false;
  }

  // seed with the first word, then multi-pass over the rest until no progress
  apply(orderedWords[0].answer, orderedWords[0].clue, 0, 0, "across",
        cellsFor(orderedWords[0].answer, 0, 0, "across"));
  let remaining = orderedWords.slice(1);
  let progress = true;
  while (progress && remaining.length) {
    progress = false;
    const still = [];
    for (const item of remaining) {
      if (tryPlace(item)) progress = true; else still.push(item);
    }
    remaining = still;
  }
  return { grid, placed, unplaced: remaining.map(w => w.answer) };
}

function normalize(theme, placed, grid) {
  const key = (r, c) => r + "," + c;
  // normalize coordinates to start at 0,0
  let minR = Infinity, minC = Infinity, maxR = -Infinity, maxC = -Infinity;
  for (const k of grid.keys()) {
    const [r, c] = k.split(",").map(Number);
    minR = Math.min(minR, r); minC = Math.min(minC, c);
    maxR = Math.max(maxR, r); maxC = Math.max(maxC, c);
  }
  const rows = maxR - minR + 1, cols = maxC - minC + 1;
  const cells = Array.from({ length: rows }, () => new Array(cols).fill(null));
  for (const [k, L] of grid) {
    const [r, c] = k.split(",").map(Number);
    cells[r - minR][c - minC] = L;
  }

  // numbering
  const numAt = {};
  let num = 0;
  const startsAcross = (r, c) => cells[r][c] && (c === 0 || !cells[r][c - 1]) && (c + 1 < cols && cells[r][c + 1]);
  const startsDown = (r, c) => cells[r][c] && (r === 0 || !cells[r - 1][c]) && (r + 1 < rows && cells[r + 1][c]);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (startsAcross(r, c) || startsDown(r, c)) { num++; numAt[r + "," + c] = num; }
  }

  // the optional "teach" tip travels with the answer word
  const teachOf = {};
  (theme.words || []).forEach(w => {
    teachOf[w.answer.toUpperCase().replace(/[^A-Z]/g, "")] = w.teach || "";
  });

  // entries with their numbers (match placed words by normalized start + dir)
  const entries = placed.map(p => {
    const first = p.cells[0];
    const r = first.r - minR, c = first.c - minC;
    return {
      num: numAt[r + "," + c], dir: p.dir, row: r, col: c,
      answer: p.answer, clue: p.clue, teach: teachOf[p.answer] || "",
    };
  }).sort((a, b) => a.num - b.num || (a.dir === "across" ? -1 : 1));

  return {
    name: theme.name, emoji: theme.emoji, blurb: theme.blurb,
    level: theme.level || "medium",
    rows, cols,
    cells,                       // letters or null
    numbers: numAt,              // "r,c" -> number
    entries,
  };
}

/* try every word as the seed; keep the layout that places the most
   words (tie-break: smallest grid area). */
function compile(theme) {
  const base = theme.words.map(w => ({
    answer: w.answer.toUpperCase().replace(/[^A-Z]/g, ""), clue: w.clue,
  }));
  let bestRun = null;
  for (let s = 0; s < base.length; s++) {
    const ordered = [base[s], ...base.filter((_, i) => i !== s).sort((a, b) => b.answer.length - a.answer.length)];
    const run = layout(ordered);
    const area = (() => {
      let minR = Infinity, minC = Infinity, maxR = -Infinity, maxC = -Infinity;
      for (const k of run.grid.keys()) { const [r, c] = k.split(",").map(Number); minR = Math.min(minR, r); minC = Math.min(minC, c); maxR = Math.max(maxR, r); maxC = Math.max(maxC, c); }
      return (maxR - minR + 1) * (maxC - minC + 1);
    })();
    const placedCount = run.placed.length;
    if (!bestRun || placedCount > bestRun.placedCount || (placedCount === bestRun.placedCount && area < bestRun.area)) {
      bestRun = { run, area, placedCount };
    }
  }
  const norm = normalize(theme, bestRun.run.placed, bestRun.run.grid);
  norm.unplaced = bestRun.run.unplaced;
  return norm;
}

/* ---------------------------------------------------------------
   Keep this list in sync with the game's data, and ALWAYS ADD NEW
   THEMES AT THE END: each game saves a kid's progress by puzzle
   INDEX, so re-ordering (or re-generating an existing puzzle into
   a different grid) would attach their progress to the wrong
   puzzle. Appending is always safe. Word order within a theme
   breaks layout ties, so preserve it for published grids too.

   Each word can carry an optional `teach:` line. That's the FIRST
   hint the game gives — a nudge that teaches (a spelling rule, a
   fact, what the word means) instead of just handing over a
   letter. Only if the kid asks again does a letter appear.

   `level:` sorts the picker into tiers:
     easy      — 3-to-5-letter words, plain clues (Ellie & Cory)
     medium    — everyday words, a fact in the clue
     tricky    — longer words + trickier clues (Jeannie)
     grown-up  — a real adult puzzle (Shannon)
   --------------------------------------------------------------- */
const THEMES = [
  {
    name: "Minecraft Mash", emoji: "🟩", blurb: "Blocks, mobs and tools!", level: "medium",
    words: [
      { answer: "CREEPER", clue: "Green mob that goes SSSS… then BOOM!", teach: "Creep + er. Lots of English words add '-er' to a verb to mean 'the one that does it': a creeper creeps." },
      { answer: "DIAMOND", clue: "The shiny blue gem you dig for deep down.", teach: "Real diamonds are the hardest natural thing on Earth — that's why the pickaxe is so good." },
      { answer: "SWORD", clue: "You craft this to fight mobs.", teach: "Five letters, and the W is silent — you say it 'sord'." },
      { answer: "TORCH", clue: "Place this to keep the dark (and mobs) away.", teach: "Ends with the CH sound, like 'lunch' and 'match'." },
      { answer: "ZOMBIE", clue: "Green undead mob that moans at night.", teach: "One of the few English words that starts with Z. It ends in -IE, like 'cookie'." },
      { answer: "PICKAXE", clue: "The tool you mine stone and ore with.", teach: "A compound word: PICK + AXE squashed together into one." },
      { answer: "ENDER", clue: "An ___man teleports when you look at it.", teach: "'Teleport' means to vanish from one place and appear in another." },
    ],
  },
  {
    name: "Bluey Time", emoji: "🐶", blurb: "Play games with the Heeler family!", level: "easy",
    words: [
      { answer: "BLUEY", clue: "The big blue puppy this show is named after.", teach: "Blue + Y. Adding Y to a colour makes a name, like 'Bluey' and 'Ginger'." },
      { answer: "BINGO", clue: "Bluey's little orange sister.", teach: "Five letters, two of them O and I — and it's also the name of a number game." },
      { answer: "BANDIT", clue: "Bluey's dad who loves to play.", teach: "The Heelers are blue heeler dogs, a cattle dog from Australia." },
      { answer: "CHILLI", clue: "Bluey's mum.", teach: "Spelled with double L and an I at the end — same as the spicy red pepper." },
      { answer: "MUFFIN", clue: "Bluey's silly little cousin.", teach: "Double F in the middle, like 'puffin' and 'toffee'." },
      { answer: "DANCE", clue: "Move to music — there's a Bluey ___ mode!", teach: "The C sounds like an S here, because a C before E, I or Y goes soft." },
    ],
  },
  {
    name: "Animal Friends", emoji: "🦁", blurb: "Creatures big and small.", level: "easy",
    words: [
      { answer: "TIGER", clue: "A big orange cat with black stripes.", teach: "Every tiger's stripe pattern is different, like a fingerprint." },
      { answer: "ZEBRA", clue: "A horse-like animal in black and white.", teach: "Starts with Z — the very last letter of the alphabet." },
      { answer: "PANDA", clue: "A bear that munches bamboo.", teach: "A giant panda eats bamboo for about 12 hours a day." },
      { answer: "SNAKE", clue: "A long animal with no legs.", teach: "The 'magic E' on the end makes the A say its own name: snayk." },
      { answer: "EAGLE", clue: "A huge bird with sharp eyes.", teach: "An eagle can spot a rabbit from over a mile away." },
      { answer: "HORSE", clue: "An animal you can ride that says 'neigh'.", teach: "Horses can sleep standing up." },
      { answer: "OTTER", clue: "A playful river animal that floats on its back.", teach: "Sea otters hold hands while they sleep so they don't drift apart." },
    ],
  },
  {
    name: "Frozen Magic", emoji: "❄️", blurb: "Adventures in Arendelle.", level: "easy",
    words: [
      { answer: "ELSA", clue: "The queen with icy magic powers.", teach: "Four letters. It's a short form of the name Elisabeth." },
      { answer: "ANNA", clue: "Elsa's brave younger sister.", teach: "A palindrome — it reads the same forwards and backwards!" },
      { answer: "OLAF", clue: "The happy snowman who loves warm hugs.", teach: "An old Norwegian name — Arendelle is based on Norway." },
      { answer: "SVEN", clue: "Kristoff's reindeer buddy.", teach: "Reindeer are real, and they live in the freezing lands near the North Pole." },
      { answer: "SNOW", clue: "White fluffy stuff Elsa can make.", teach: "Every snowflake has six sides." },
      { answer: "MAGIC", clue: "Elsa's special icy power.", teach: "The G sounds like a J, because a G before E, I or Y usually goes soft." },
      { answer: "WINTER", clue: "The cold, snowy season.", teach: "The four seasons are spring, summer, autumn (fall) and winter." },
    ],
  },
  {
    name: "Book Heroes", emoji: "📚", blurb: "Stars from favourite kids' books.", level: "tricky",
    words: [
      { answer: "GREG", clue: "The main kid in 'Diary of a Wimpy Kid'.", teach: "His full name is Greg Heffley, and he tells the story himself — that's a 'first-person' narrator." },
      { answer: "ROWLEY", clue: "Greg's best friend in the Wimpy Kid books.", teach: "Six letters, ending in -EY, like 'monkey' and 'donkey'." },
      { answer: "CALVIN", clue: "The boy with a stuffed tiger named Hobbes.", teach: "'Calvin and Hobbes' is a comic strip — a story told in little boxes called panels." },
      { answer: "HOBBES", clue: "Calvin's tiger, real to him!", teach: "Double B in the middle. Everyone else sees just a stuffed toy — that's the whole joke." },
      { answer: "NORY", clue: "The wonky-magic hero of 'Upside Down Magic'.", teach: "Nory's magic goes 'wonky' — a word that means crooked or not quite right." },
      { answer: "DOGMAN", clue: "Part dog, part cop, all hero! (one word)", teach: "A compound word: DOG + MAN. The books are graphic novels — stories told in pictures." },
    ],
  },
  {
    name: "Taekwondo Class", emoji: "🥋", blurb: "Kicks, belts and respect!", level: "medium",
    words: [
      { answer: "WHITE", clue: "The belt colour you start with as a beginner.", teach: "White stands for a fresh start — you haven't learned anything yet, and that's fine." },
      { answer: "BELT", clue: "The coloured band tied around your uniform.", teach: "The uniform itself is called a dobok." },
      { answer: "KICK", clue: "Striking with your foot — taekwondo's specialty!", teach: "'Tae' actually means foot, 'kwon' means fist and 'do' means way." },
      { answer: "PUNCH", clue: "A straight strike with your fist.", teach: "Ends in -CH, and the N before it is why it sounds like 'punsh'." },
      { answer: "BOW", clue: "You do this to show respect before you spar.", teach: "One word, two sounds: a BOW you make (rhymes with 'cow') and a BOW in your hair (rhymes with 'go')." },
      { answer: "BLOCK", clue: "Move your arm to stop an attack.", teach: "BL is a blend — two letters you say quickly together, like in 'blue' and 'black'." },
      { answer: "KOREA", clue: "The country where taekwondo began.", teach: "Korea is in East Asia. Taekwondo became an Olympic sport in the year 2000." },
      { answer: "SPAR", clue: "To practice-fight a partner.", teach: "Sparring is gentle and controlled — the point is to practise, not to hurt anyone." },
      { answer: "FORM", clue: "A set pattern of moves you practice (a 'poomsae').", teach: "A form is like a dance of blocks and kicks that you memorise in order." },
    ],
  },
  {
    name: "Pokémon Party", emoji: "⚡", blurb: "Catch and battle your favourites!", level: "tricky",
    words: [
      { answer: "PIKACHU", clue: "The yellow electric mouse Pokémon.", teach: "Seven letters. In Japanese, 'pika' is the sound of a sparkle and 'chu' is a mouse squeak." },
      { answer: "EEVEE", clue: "A fluffy Pokémon that can evolve many ways.", teach: "Two pairs of E's around a single V. To 'evolve' means to change into something new." },
      { answer: "CHARIZARD", clue: "A big orange fire-and-flying dragon Pokémon.", teach: "A blend of 'char' (to burn) and 'lizard'." },
      { answer: "SNORLAX", clue: "A huge Pokémon that loves to sleep.", teach: "From 'snore' plus 'relax' — the name tells you exactly what it does." },
      { answer: "POKEBALL", clue: "The red-and-white ball you catch Pokémon in.", teach: "A compound word: POKE + BALL." },
      { answer: "TRAINER", clue: "A person who catches and battles Pokémon.", teach: "Train + er. The '-er' ending means 'the person who does it', like teacher and painter." },
      { answer: "BULBASAUR", clue: "A grass Pokémon with a plant bulb on its back.", teach: "'Bulb' is the round root a plant grows from, and '-saur' means lizard." },
    ],
  },
  {
    name: "Gabby's Dollhouse", emoji: "🐱", blurb: "Welcome to the kitty house!", level: "easy",
    words: [
      { answer: "GABBY", clue: "The girl who shrinks down to visit the dollhouse.", teach: "Double B, then Y on the end — the Y sounds like a long E." },
      { answer: "PANDY", clue: "___ Paws, the cuddly panda-cat.", teach: "Pandy is a panda AND a cat — a mash-up of two animals." },
      { answer: "MERCAT", clue: "The half-mermaid, half-cat of the bathroom.", teach: "MER + CAT. 'Mer' comes from an old word for the sea." },
      { answer: "CATNIP", clue: "DJ ___, the music-loving green cat.", teach: "Catnip is a real herb — its smell makes many cats go bouncy." },
      { answer: "KITTY", clue: "A baby cat.", teach: "Double T then Y. A baby cat is really called a kitten." },
      { answer: "CARLITA", clue: "Gabby's toy car that's also a cat!", teach: "CAR + lita. In Spanish, adding '-ita' to a word means 'little'." },
    ],
  },
  {
    name: "Outer Space", emoji: "🚀", blurb: "Blast off to the stars!", level: "medium",
    words: [
      { answer: "PLANET", clue: "Earth, Mars and Jupiter are each one.", teach: "There are eight planets going around our Sun." },
      { answer: "ROCKET", clue: "A ship that blasts off into space.", teach: "A rocket pushes flames down so it goes up — every push has an equal push back." },
      { answer: "COMET", clue: "An icy space ball with a glowing tail.", teach: "The tail always points away from the Sun, because sunlight blows it back." },
      { answer: "SATURN", clue: "The planet famous for its rings.", teach: "Saturn's rings are made of billions of chunks of ice and rock." },
      { answer: "GALAXY", clue: "A huge swirl of millions of stars.", teach: "Ours is called the Milky Way. The X here sounds like 'ks'." },
      { answer: "ORBIT", clue: "The path a planet or moon travels around.", teach: "Earth takes one year to make one orbit of the Sun." },
      { answer: "ASTRONAUT", clue: "A person who travels into space.", teach: "Nine letters! It comes from Greek words meaning 'star sailor'." },
    ],
  },
  {
    name: "Soccer Stars", emoji: "⚽", blurb: "Kick, pass and score!", level: "easy",
    words: [
      { answer: "GOAL", clue: "What you score when the ball goes in the net.", teach: "OA together makes one long O sound, like in 'boat' and 'coat'." },
      { answer: "KICK", clue: "How you move the ball with your foot.", teach: "The CK ending comes after a short vowel, like 'sock', 'duck' and 'back'." },
      { answer: "TEAM", clue: "The group of players you play with.", teach: "EA together says a long E, like in 'dream' and 'beach'. A soccer team has 11 players." },
      { answer: "FIELD", clue: "The grassy place where you play.", teach: "I before E here — 'field', 'shield' and 'yield' all follow the same pattern." },
      { answer: "SCORE", clue: "The number of goals each team has.", teach: "The magic E makes the O say its name." },
      { answer: "COACH", clue: "The grown-up who teaches the team.", teach: "OA says long O, and CH finishes it — like 'roach' and 'poach'." },
      { answer: "STRIKER", clue: "The player whose job is to score goals.", teach: "Strike + er. When a word ends in silent E you drop the E before adding -ER." },
      { answer: "BALL", clue: "The round thing you kick around the field.", teach: "Double L at the end, like 'tall', 'wall' and 'small'." },
      { answer: "PASS", clue: "To kick the ball to a teammate.", teach: "Double S at the end, like 'grass' and 'class'." },
    ],
  },
  {
    name: "Dinosaur Dig", emoji: "🦕", blurb: "Stomp back to the age of dinos!", level: "medium",
    words: [
      { answer: "RAPTOR", clue: "A fast, clever hunting dinosaur.", teach: "'Raptor' means 'one who seizes' — it's also used for birds of prey like hawks." },
      { answer: "FOSSIL", clue: "Old bones that turned to stone.", teach: "Double S in the middle. Fossils take thousands of years to form." },
      { answer: "STEGOSAURUS", clue: "A dino with plates on its back and a spiky tail.", teach: "Eleven letters! It means 'roofed lizard', because of the plates." },
      { answer: "ROAR", clue: "The big loud sound a dinosaur makes.", teach: "Nobody actually knows what dinosaurs sounded like — scientists are still guessing." },
      { answer: "BONES", clue: "What scientists dig up to learn about dinos.", teach: "A scientist who digs up fossils is called a palaeontologist." },
      { answer: "EGG", clue: "A baby dinosaur hatches out of this.", teach: "Double G at the end. Real fossil dinosaur eggs have been found." },
      { answer: "REX", clue: "Tyrannosaurus ___, the giant meat-eater.", teach: "'Rex' is Latin for 'king' — so Tyrannosaurus rex means 'tyrant lizard king'." },
    ],
  },
  {
    name: "Yummy Food", emoji: "🍕", blurb: "Snacks and treats we love!", level: "easy",
    words: [
      { answer: "PIZZA", clue: "A round, cheesy slice with toppings.", teach: "Double Z in the middle — an Italian word, and Italy is where pizza comes from." },
      { answer: "APPLE", clue: "A crunchy red or green fruit.", teach: "Double P. Apples float, because about a quarter of an apple is air." },
      { answer: "COOKIE", clue: "A sweet treat that's great with milk.", teach: "Double O then -IE, like 'rookie' and 'bookie'." },
      { answer: "TACO", clue: "A folded shell stuffed with yummy fillings.", teach: "A Spanish word from Mexico. Four letters, no double anything." },
      { answer: "BANANA", clue: "A long yellow fruit monkeys love.", teach: "Three A's! Bananas grow on giant plants, not trees." },
      { answer: "JUICE", clue: "A sweet drink squeezed from fruit.", teach: "The tricky bit is UI in the middle, and the C sounds like an S." },
      { answer: "BREAD", clue: "You toast it or make a sandwich with it.", teach: "Here EA makes a short E sound — like 'head' and 'ready', not like 'bead'." },
    ],
  },
  {
    name: "Princess Party", emoji: "👑", blurb: "Crowns, castles and royal magic!", level: "easy",
    words: [
      { answer: "PRINCESS", clue: "A royal daughter of a king and queen.", teach: "Double S at the end. The '-ESS' ending used to mean 'a lady who…', like in 'lioness'." },
      { answer: "CROWN", clue: "The sparkly gold circle a queen wears on her head.", teach: "OW says 'ow!' here, like in 'down' and 'town'." },
      { answer: "WAND", clue: "A fairy godmother waves this to make magic.", teach: "The A sounds like the O in 'want' — W often bends the A that follows it." },
      { answer: "CASTLE", clue: "The giant stone home where royals live.", teach: "The T is silent! Same in 'listen', 'whistle' and 'thistle'." },
      { answer: "TIARA", clue: "A small jewelled half-crown for fancy parties.", teach: "Say it 'tee-AR-uh'. English borrowed the word from Greek." },
      { answer: "BALL", clue: "A big fancy royal dance party.", teach: "Same spelling as a bouncy ball — one word, two very different meanings." },
      { answer: "ROYAL", clue: "A word that means 'belonging to a king or queen'.", teach: "Roy-al. The '-AL' ending turns a thing into a describing word." },
      { answer: "DRESS", clue: "A twirly thing to wear to the ball.", teach: "Double S at the end, like 'press' and 'mess'." },
    ],
  },
  {
    name: "Number Land", emoji: "🔢", blurb: "Spell the math words!", level: "medium",
    words: [
      { answer: "PLUS", clue: "The + sign means to add, or '___'.", teach: "3 plus 4 equals 7. Adding in any order gives the same answer: 4 plus 3 is 7 too." },
      { answer: "HUNDRED", clue: "Ten groups of ten make one ___.", teach: "100 has two zeros. Ten hundreds make a thousand." },
      { answer: "SEVEN", clue: "How many days are in one week.", teach: "Seven is a prime number — only 1 and 7 divide into it evenly." },
      { answer: "TWELVE", clue: "The number after eleven — a dozen!", teach: "Twelve divides evenly by 1, 2, 3, 4, 6 and 12 — that's why eggs come in dozens." },
      { answer: "DOUBLE", clue: "To make twice as many — 4 becomes 8!", teach: "Doubling is the same as multiplying by 2." },
      { answer: "EQUAL", clue: "What the = sign means: the same amount.", teach: "QU always travel together in English — 'queen', 'quick', 'equal'." },
      { answer: "MINUS", clue: "The − sign means to take away, or '___'.", teach: "Unlike adding, order matters: 7 minus 3 is 4, but 3 minus 7 is below zero." },
      { answer: "ZERO", clue: "The number that means 'nothing at all'.", teach: "Add zero to any number and it stays the same. Multiply by zero and it all disappears." },
    ],
  },
  {
    name: "Under the Sea", emoji: "🌊", blurb: "Dive down with the sea creatures!", level: "medium",
    words: [
      { answer: "SHARK", clue: "A big fish with lots and lots of teeth.", teach: "Sharks grow new teeth their whole lives — some lose 30,000 in a lifetime." },
      { answer: "DOLPHIN", clue: "A smart, friendly sea animal that leaps and clicks.", teach: "PH says F — like 'phone' and 'elephant'. Dolphins are mammals, not fish." },
      { answer: "SEAWEED", clue: "The green, slippery plant that grows in the ocean.", teach: "A compound word: SEA + WEED. Both halves use EA and EE for long E sounds." },
      { answer: "WAVE", clue: "It rolls across the ocean and crashes on the sand.", teach: "Waves are mostly made by wind pushing on the water's surface." },
      { answer: "CORAL", clue: "A colourful underwater reef is made of this.", teach: "Coral is alive! It's made of thousands of tiny animals called polyps." },
      { answer: "WHALE", clue: "The biggest animal in the whole ocean.", teach: "WH at the start, like 'when' and 'wheel'. A blue whale's heart is the size of a car." },
      { answer: "CRAB", clue: "A sideways-walking animal with two pinchy claws.", teach: "CR is a blend, like 'crash' and 'crack'. Crabs wear their skeleton on the outside." },
      { answer: "SHELL", clue: "You find these on the beach — some hide hermit crabs.", teach: "Double L at the end, like 'bell' and 'smell'." },
    ],
  },
  {
    name: "Weather Watch", emoji: "🌦️", blurb: "Sun, storms and rainbows!", level: "medium",
    words: [
      { answer: "STORM", clue: "Wild weather with wind, rain and thunder.", teach: "ST is a blend. Storms happen when warm wet air rushes upward fast." },
      { answer: "THUNDER", clue: "The big rumbling BOOM after lightning.", teach: "Light travels faster than sound — that's why you see the flash before you hear the boom." },
      { answer: "RAINBOW", clue: "The coloured arc in the sky after rain and sun.", teach: "RAIN + BOW. Raindrops split sunlight into seven colours." },
      { answer: "FROST", clue: "The sparkly ice that covers grass on cold mornings.", teach: "Frost forms when water vapour freezes straight onto a cold surface." },
      { answer: "SUNNY", clue: "A bright day with no clouds is this.", teach: "Sun + N + Y. Short words double the last letter before adding Y: sunny, funny, muddy." },
      { answer: "CLOUD", clue: "A white fluffy thing floating in the sky.", teach: "OU makes the 'ow' sound here, like 'loud' and 'proud'. Clouds are tiny water droplets." },
      { answer: "WINDY", clue: "The kind of day that's perfect for flying a kite.", teach: "Wind + Y. Wind is just air moving from a crowded place to an emptier one." },
    ],
  },
  {
    name: "Music Makers", emoji: "🎹", blurb: "Notes, beats and instruments!", level: "tricky",
    words: [
      { answer: "PIANO", clue: "Black and white keys you press to make notes.", teach: "A piano has 88 keys. Its full name, 'pianoforte', means 'soft-loud' in Italian." },
      { answer: "DRUM", clue: "You hit this one with sticks to keep the beat.", teach: "Drums are percussion instruments — you play them by hitting or shaking them." },
      { answer: "NOTE", clue: "One single sound in a song — A, B or C!", teach: "Music only uses seven letter names, A to G, then it starts over." },
      { answer: "SONG", clue: "Words and a tune you can sing.", teach: "The NG ending makes one sound, like 'ring' and 'long'." },
      { answer: "GUITAR", clue: "You strum its six strings.", teach: "The U is silent — it's only there to keep the G hard instead of soft." },
      { answer: "SHARP", clue: "The ♯ sign makes a note one step higher — a '___'.", teach: "Its opposite is a flat (♭), which lowers a note one step." },
      { answer: "TRUMPET", clue: "A shiny brass horn you blow.", teach: "You change the note with three valves and by buzzing your lips harder or softer." },
      { answer: "BEAT", clue: "The steady pulse you clap along to.", teach: "EA says long E here. Most pop songs group beats in fours: 1-2-3-4." },
    ],
  },
  {
    name: "Around the World", emoji: "🌍", blurb: "Continents, oceans and maps!", level: "tricky",
    words: [
      { answer: "AFRICA", clue: "The continent with the Sahara Desert and lions.", teach: "Africa has 54 countries — more than any other continent." },
      { answer: "OCEAN", clue: "A huge body of salty water — there are five.", teach: "The CE sounds like 'sh'. The five are Pacific, Atlantic, Indian, Southern and Arctic." },
      { answer: "ISLAND", clue: "Land with water all the way around it.", teach: "The S is silent — say it 'eye-land'." },
      { answer: "EUROPE", clue: "The continent with castles and the Alps.", teach: "Europe is the second-smallest continent but has around 44 countries." },
      { answer: "DESERT", clue: "A very dry place with hardly any rain.", teach: "One S = a dry place. Two S's (dessert) = pudding. Remember: dessert is so good you want two." },
      { answer: "RIVER", clue: "Water that flows all the way to the sea.", teach: "The Nile and the Amazon are the two longest rivers on Earth." },
      { answer: "MAP", clue: "A picture of a place from above.", teach: "A map's key (or legend) explains what each symbol and colour means." },
      { answer: "ASIA", clue: "The biggest continent of them all.", teach: "More than half of all the people on Earth live in Asia." },
    ],
  },
  {
    name: "Rock Hunter", emoji: "🪨", blurb: "Geology words for rock detectives!", level: "tricky",
    words: [
      { answer: "CRYSTAL", clue: "A mineral that grew in a shape with flat, shiny sides.", teach: "The Y does the vowel's job here, like in 'gym' and 'myth'." },
      { answer: "GEODE", clue: "A plain-looking rock that's full of crystals inside.", teach: "Say it 'JEE-ode'. It comes from a Greek word meaning 'earth-like'." },
      { answer: "LAVA", clue: "Melted rock that pours out of a volcano.", teach: "Underground it's called magma; once it pours out it's called lava." },
      { answer: "QUARTZ", clue: "A very common mineral, often clear or milky white.", teach: "Q is always followed by U, and this one ends in TZ — a rare English ending." },
      { answer: "FOSSIL", clue: "The shape of an old plant or animal left in stone.", teach: "Fossils are usually found in sedimentary rock, which forms in layers." },
      { answer: "MINERAL", clue: "The natural stuff rocks are made of.", teach: "A rock is a mixture; a mineral is one pure ingredient of it." },
      { answer: "SAND", clue: "Zillions of tiny bits of worn-down rock.", teach: "Wind and water grinding rock down for ages is called erosion." },
    ],
  },
  {
    name: "My Amazing Body", emoji: "🫀", blurb: "The parts that keep you going!", level: "medium",
    words: [
      { answer: "HEART", clue: "The muscle that pumps your blood all day and night.", teach: "It beats about 100,000 times a day and never gets a day off." },
      { answer: "BRAIN", clue: "The thinking part inside your head.", teach: "AI says long A, like 'rain' and 'train'. Your brain uses a fifth of all your energy." },
      { answer: "LUNGS", clue: "The two air bags you breathe with.", teach: "They pull oxygen out of the air and push carbon dioxide back out." },
      { answer: "BONES", clue: "The hard parts that hold you up — you have 206!", teach: "Babies are born with about 300 bones; some fuse together as you grow." },
      { answer: "MUSCLE", clue: "You flex this to lift and move.", teach: "The C is silent — say it 'muss-ul'. You have over 600 muscles." },
      { answer: "TEETH", clue: "You chew with these and brush them twice a day.", teach: "An odd plural: one tooth, two teeth — the vowel changes instead of adding S." },
      { answer: "ELBOW", clue: "The bendy joint in the middle of your arm.", teach: "A hinge joint — it bends one way only, like a door." },
    ],
  },
  {
    name: "Bug Hunt", emoji: "🐛", blurb: "Creepy crawlies in the garden!", level: "easy",
    words: [
      { answer: "SPIDER", clue: "Eight legs and a sticky web.", teach: "Spiders aren't insects — insects have six legs, spiders have eight." },
      { answer: "BEETLE", clue: "A bug with a hard shiny shell on its back.", teach: "Double E then -TLE, like 'kettle' and 'little'. Beetles are the biggest animal group on Earth." },
      { answer: "ANT", clue: "A tiny bug that marches in a line to your picnic.", teach: "Ants follow a smell trail left by the ant in front." },
      { answer: "LADYBUG", clue: "A little red beetle with black spots.", teach: "LADY + BUG. Gardeners love them because they eat the aphids that chew plants." },
      { answer: "WINGS", clue: "Bees and butterflies fly with these.", teach: "A bee's wings beat about 200 times every second." },
      { answer: "MOTH", clue: "A night-time flutterer drawn to a light.", teach: "TH at the end, like 'both' and 'cloth'. Moths fly at night; butterflies fly by day." },
      { answer: "WEB", clue: "The sticky trap a spider spins.", teach: "Only some of the threads are sticky — the spider walks on the dry ones." },
    ],
  },

  /* ----- added later: more tiers, from Ellie-sized to Shannon-sized ----- */
  {
    name: "Colour Crayons", emoji: "🎨", blurb: "Name every colour in the box!", level: "easy",
    words: [
      { answer: "PURPLE", clue: "Mix red and blue and you get this royal colour.", teach: "Six letters, and the P shows up twice: P-U-R-P-L-E." },
      { answer: "ORANGE", clue: "A colour that is also a fruit.", teach: "Mix red and yellow to make it. Almost nothing rhymes with 'orange'!" },
      { answer: "YELLOW", clue: "The colour of the sun and a banana.", teach: "Double L in the middle, like 'pillow' and 'fellow'." },
      { answer: "GREEN", clue: "The colour of grass and leaves.", teach: "Double E. Mix blue and yellow to make it." },
      { answer: "BROWN", clue: "The colour of mud, bears and chocolate.", teach: "OWN here says 'ow-n', like 'clown' and 'frown'." },
      { answer: "PINK", clue: "Red mixed with white makes this soft colour.", teach: "The NK ending, like 'think' and 'sink'." },
      { answer: "BLUE", clue: "The colour of the sky on a sunny day.", teach: "BL is a blend, and the UE on the end says 'oo' — like 'glue' and 'true'." },
      { answer: "RED", clue: "The colour of a stop sign and a strawberry.", teach: "Red, yellow and blue are the primary colours — you can't mix any other colours to make them." },
    ],
  },
  {
    name: "Farm Friends", emoji: "🐄", blurb: "Who lives down on the farm?", level: "easy",
    words: [
      { answer: "TRACTOR", clue: "The big machine that pulls the plough.", teach: "It comes from 'traction', which means gripping and pulling." },
      { answer: "CHICKEN", clue: "The farm bird that lays your breakfast eggs.", teach: "CH at the start, CK in the middle. A girl chicken is a hen." },
      { answer: "SHEEP", clue: "Woolly animal that says 'baa'.", teach: "One sheep, two sheep — the plural doesn't change at all." },
      { answer: "HORSE", clue: "You can ride this one around the paddock.", teach: "A baby horse is a foal, and horses are measured in 'hands'." },
      { answer: "GOAT", clue: "A bouncy animal with horns that eats almost anything.", teach: "OA says long O, like 'boat' and 'coat'." },
      { answer: "BARN", clue: "The big red building where hay and animals are kept.", teach: "The AR makes an 'ar' sound, like 'car' and 'star'." },
      { answer: "DUCK", clue: "It waddles, swims and says 'quack'.", teach: "CK after a short vowel, like 'luck' and 'rock'. Duck feathers are waterproof." },
      { answer: "COW", clue: "It says 'moo' and gives us milk.", teach: "A cow has one stomach with four rooms so it can chew grass twice." },
    ],
  },
  {
    name: "Sneaky Silent Letters", emoji: "🤫", blurb: "Letters you write but never say!", level: "tricky",
    words: [
      { answer: "KNUCKLE", clue: "A bumpy joint in your finger — it starts with a silent K.", teach: "KN words all keep a silent K: knee, knight, knock, knife, know." },
      { answer: "WRINKLE", clue: "A crease in your shirt — the W at the front says nothing.", teach: "WR words hide the W: write, wrong, wrist, wrap, wreck." },
      { answer: "THUMB", clue: "Your shortest, fattest finger — with a silent B on the end.", teach: "MB words end with a silent B: lamb, comb, climb, crumb, numb." },
      { answer: "ISLAND", clue: "Land with sea all around it — and a silent S.", teach: "Say it 'eye-land'. The S was added by mistake hundreds of years ago and just stuck." },
      { answer: "GNOME", clue: "A little garden statue with a pointy hat and a silent G.", teach: "GN words start with a silent G: gnaw, gnat, gnash." },
      { answer: "HONEST", clue: "Telling the truth — but the H stays quiet.", teach: "Say it 'ON-est'. Same silent H in 'hour' and 'honour'." },
      { answer: "CASTLE", clue: "A stone fortress — the T in the middle is silent.", teach: "STLE words drop the T: listen, whistle, thistle, rustle." },
    ],
  },
  {
    name: "Shape Squad", emoji: "🔺", blurb: "Sides, corners and solid shapes!", level: "medium",
    words: [
      { answer: "TRIANGLE", clue: "A shape with three sides and three corners.", teach: "'Tri' means three — like tricycle and triplets." },
      { answer: "HEXAGON", clue: "A six-sided shape — bees build these in the hive.", teach: "'Hex' means six. A pentagon has five sides, an octagon has eight." },
      { answer: "SQUARE", clue: "Four equal sides and four square corners.", teach: "Every square is a rectangle, but not every rectangle is a square." },
      { answer: "CIRCLE", clue: "A perfectly round shape with no corners at all.", teach: "The line straight across the middle is the diameter; halfway is the radius." },
      { answer: "SPHERE", clue: "A ball shape — a solid, 3D circle.", teach: "Starts with SPH, and the PH says F. A globe is a sphere." },
      { answer: "PRISM", clue: "A solid with the same shape at both ends, joined by flat sides.", teach: "A glass prism splits white light into a rainbow." },
      { answer: "ANGLE", clue: "The corner where two lines meet.", teach: "A square corner is 90 degrees and is called a right angle." },
      { answer: "CUBE", clue: "A solid box with six square faces — like a dice.", teach: "6 faces, 12 edges and 8 corners. Cubing a number means times it by itself twice." },
    ],
  },
  {
    name: "Coding Club", emoji: "💻", blurb: "How computers follow instructions.", level: "medium",
    words: [
      { answer: "ALGORITHM", clue: "A step-by-step recipe a computer follows.", teach: "Nine letters, and TH in the middle. A recipe for pancakes is an algorithm too." },
      { answer: "LOOP", clue: "Code that repeats the same steps over and over.", teach: "Instead of writing 'jump' 100 times, you write a loop that says: repeat 100 times." },
      { answer: "DEBUG", clue: "To hunt down and fix a mistake in your code.", teach: "The very first computer 'bug' was a real moth stuck inside a machine in 1947." },
      { answer: "PIXEL", clue: "One tiny coloured dot in a picture on a screen.", teach: "Short for 'picture element'. Minecraft's blocky look is pixels made huge on purpose." },
      { answer: "ROBOT", clue: "A machine that follows a program to do a job.", teach: "The word comes from a Czech play in 1920 — it means 'forced work'." },
      { answer: "INPUT", clue: "Anything you give a computer: a tap, a key, a click.", teach: "Input goes in, output comes out — like a screen or a speaker." },
      { answer: "BINARY", clue: "The number system computers use, with only 0 and 1.", teach: "'Bi' means two. In binary, 1-0-1 means five." },
    ],
  },
  {
    name: "Grown-Up: Word Nerd", emoji: "🧠", blurb: "A real vocabulary puzzle for the grown-ups.", level: "grown-up",
    words: [
      { answer: "MEANDER", clue: "To wander along without hurrying, or the way a lazy river bends.", teach: "From the Maeander, a famously winding river in ancient Turkey." },
      { answer: "ELOQUENT", clue: "Fluent and persuasive in speech or writing.", teach: "Shares a root with 'loquacious' — Latin 'loqui', to speak." },
      { answer: "LUMINOUS", clue: "Giving off light; glowing.", teach: "From Latin 'lumen', light — the same root as illuminate and luminary." },
      { answer: "SERENE", clue: "Calm, peaceful and completely untroubled.", teach: "The noun is 'serenity', and a clear evening sky is where the word started." },
      { answer: "QUIRK", clue: "A small, odd habit that makes someone themselves.", teach: "Five letters starting QU. 'Quirky' is the adjective." },
      { answer: "TRIVIA", clue: "Small details of little importance — but great in a quiz.", teach: "Latin 'tri' + 'via' = three roads: gossip swapped where roads meet." },
      { answer: "ASTUTE", clue: "Shrewd; quick to see what's really going on.", teach: "From Latin 'astus', craft or cunning. 'Astutely' is the adverb." },
      { answer: "NOVEL", clue: "New and unusual — or a book-length story.", teach: "Both meanings come from Latin 'novus', new." },
    ],
  },
  {
    name: "Grown-Up: World Atlas", emoji: "🗺️", blurb: "Capitals, rivers and ranges.", level: "grown-up",
    words: [
      { answer: "ICELAND", clue: "North Atlantic island nation of volcanoes and geysers.", teach: "Its capital, Reykjavik, is the world's northernmost capital of a sovereign state." },
      { answer: "DANUBE", clue: "Europe's second-longest river, flowing past Vienna and Budapest.", teach: "It passes through ten countries — more than any other river on Earth." },
      { answer: "ANDES", clue: "The mountain range running down the western edge of South America.", teach: "About 7,000 km long — the longest continental mountain range there is." },
      { answer: "LISBON", clue: "The capital of Portugal, on the river Tagus.", teach: "In Portuguese it's Lisboa. It's the westernmost capital on mainland Europe." },
      { answer: "SAHARA", clue: "The vast desert across northern Africa.", teach: "Roughly the size of the United States, and it's still growing." },
      { answer: "NILE", clue: "The river that runs north through Egypt to the Mediterranean.", teach: "One of very few great rivers that flows northward." },
      { answer: "OSLO", clue: "The capital of Norway, at the head of a long fjord.", teach: "A fjord is a deep sea inlet carved out by an ancient glacier." },
      { answer: "PERU", clue: "The South American country that is home to Machu Picchu.", teach: "Its capital is Lima, and it shares Lake Titicaca with Bolivia." },
    ],
  },
  {
    name: "Laundry Day", emoji: "🧦", blurb: "Help sort the clothes.", level: "easy",
    words: [
      { answer: "TOE", clue: "The front of a sock where your little piggies go.", teach: "It sounds just like tow, as in tow truck." },
      { answer: "HEEL", clue: "A sock can have a hole here, at the back of your foot.", teach: "Double E makes the long sound in feet too." },
      { answer: "WASH", clue: "What you do to dirty clothes with soap and water.", teach: "The last two letters make the sound you use to hush someone." },
      { answer: "LINE", clue: "Hang the laundry out to dry on this.", teach: "The silent E makes the I say its name." },
      { answer: "FOLD", clue: "Bend a shirt over itself to put it away neatly.", teach: "It rhymes with cold." },
      { answer: "LOAD", clue: "The pile of clothes you wash all at once.", teach: "The two vowels sound like the ones in road." },
    ],
  },
  {
    name: "Pond Pals", emoji: "🐸", blurb: "Hop from lily pad to lily pad.", level: "easy",
    words: [
      { answer: "FROG", clue: "This jumper says ribbit!", teach: "A tadpole grows legs before it loses its tail." },
      { answer: "LILY", clue: "A water ___ has a flat pad for a frog.", teach: "The two Ls have an I between them." },
      { answer: "FISH", clue: "It swims with fins and breathes with gills.", teach: "The plural usually stays the same as the singular." },
      { answer: "REED", clue: "A tall plant with a hollow stem at the edge of the pond.", teach: "It sounds just like what you do with a book." },
      { answer: "MUD", clue: "Dirt mixed with water.", teach: "Its middle sound is the same as in cup." },
      { answer: "LOG", clue: "A fallen tree trunk where turtles sit in the sun.", teach: "This rhymes with dog." },
      { answer: "SNAIL", clue: "A slow little animal with a spiral shell.", teach: "Its muscular foot helps it glide along." },
      { answer: "TAIL", clue: "A tadpole wiggles this to swim.", teach: "It sounds like a story you might tell." },
    ],
  },
  {
    name: "Build a Fort", emoji: "⛺", blurb: "Turn the sofa into a hideout.", level: "easy",
    words: [
      { answer: "FORT", clue: "A hideout made of chairs and blankets.", teach: "The OR sounds like the middle of short." },
      { answer: "SHEET", clue: "A thin bed cover you can use as a roof.", teach: "SH makes one sound and EE makes another." },
      { answer: "RUG", clue: "A little carpet on the floor.", teach: "It rhymes with hug." },
      { answer: "TENT", clue: "A small cloth home for a camping trip.", teach: "The same letter starts and ends this word." },
      { answer: "POLE", clue: "A long stick that holds up the roof.", teach: "The silent E gives the O a long sound." },
      { answer: "CHAIR", clue: "A seat with a back and often four legs.", teach: "Its last three letters spell what you breathe." },
    ],
  },
  {
    name: "Dress the Bear", emoji: "🧸", blurb: "Pick an outfit for Teddy.", level: "easy",
    words: [
      { answer: "COAT", clue: "A warm layer with sleeves that goes over your shirt.", teach: "OA sounds like the middle of boat." },
      { answer: "HAT", clue: "A cap or a bonnet is one kind of this.", teach: "Change the first sound in cat." },
      { answer: "BOOT", clue: "A tall shoe for splashing in puddles.", teach: "The two vowels sound like the ones in moon." },
      { answer: "VEST", clue: "A jacket with no sleeves.", teach: "It rhymes with nest." },
      { answer: "SCARF", clue: "Wrap this long strip of wool around your neck.", teach: "The AR sounds like the end of star." },
      { answer: "SHIRT", clue: "A top with sleeves and often a collar.", teach: "The IR sounds like the middle of bird." },
      { answer: "SKIRT", clue: "This hangs from your waist and can twirl when you spin.", teach: "It rhymes with dirt." },
    ],
  },
  {
    name: "Toy Box", emoji: "🪁", blurb: "Which toy makes that noise?", level: "easy",
    words: [
      { answer: "KITE", clue: "It flies on a string in the wind.", teach: "A tail can help it fly steadily." },
      { answer: "DOLL", clue: "A toy person you can dress up.", teach: "It ends with the same two letters as bell." },
      { answer: "TRAIN", clue: "Choo choo! It runs on tracks.", teach: "The AI sounds like the middle of rain." },
      { answer: "TOP", clue: "Give this little toy a spin on its point.", teach: "It is also the opposite of bottom." },
      { answer: "YOYO", clue: "A toy that goes down and up on a string. Skip the dash.", teach: "Say the same two letters twice." },
      { answer: "BEAR", clue: "A stuffed teddy is one of these.", teach: "This animal sounds like the word for having no shoes on your feet." },
    ],
  },
  {
    name: "A Day at the Park", emoji: "🛝", blurb: "Meet me at the playground!", level: "easy",
    words: [
      { answer: "SLIDE", clue: "Climb the steps and then go wheee all the way down.", teach: "The silent E makes it rhyme with ride." },
      { answer: "SWING", clue: "A seat on chains that goes back and forth.", teach: "The last four letters spell one of the parts birds flap." },
      { answer: "TREE", clue: "A big plant that gives you shade under its branches.", teach: "Two Es at the end make a long sound." },
      { answer: "BENCH", clue: "A long seat with room for friends.", teach: "The last two letters sound like the start of chair." },
      { answer: "GRASS", clue: "A lawn is covered in this green plant.", teach: "It ends with a double S." },
      { answer: "PATH", clue: "A little trail to walk on.", teach: "The last sound matches the start of thin." },
    ],
  },
  {
    name: "Party Time", emoji: "🎉", blurb: "Bring out the candles!", level: "easy",
    words: [
      { answer: "CAKE", clue: "Birthday candles sit on top of this sweet treat.", teach: "It rhymes with bake." },
      { answer: "GIFT", clue: "A present wrapped in paper.", teach: "The G sounds like the G in go." },
      { answer: "TAPE", clue: "Sticky strip that holds wrapping paper in place.", teach: "The last E makes the A say its name." },
      { answer: "ICING", clue: "Sweet frosting on top of a cupcake.", teach: "The C sounds like S before the I." },
      { answer: "TREAT", clue: "A special snack, as in trick or ___.", teach: "The EA sounds like the middle of seat." },
      { answer: "GUEST", clue: "Someone invited to a party.", teach: "The U after the G stays quiet." },
    ],
  },
  {
    name: "Night Sounds", emoji: "🌙", blurb: "Listen to the house at bedtime.", level: "easy",
    words: [
      { answer: "CLOCK", clue: "Tick tock! It tells the time.", teach: "It has a C near each end." },
      { answer: "BELL", clue: "Ding dong! This rings at the front door.", teach: "The last letter comes twice." },
      { answer: "RAIN", clue: "Drops from the sky tapping on your roof.", teach: "AI makes the long A sound in this word." },
      { answer: "CREAK", clue: "A squeaky sound from an old floorboard.", teach: "It sounds like a little stream." },
      { answer: "WIND", clue: "Moving air that whistles through the trees.", teach: "Here the I is short, like the I in pin." },
      { answer: "OWL", clue: "A bird that hoots at night.", teach: "The OW sounds like the start of out." },
    ],
  },
  {
    name: "Bakery Before Dawn", emoji: "🥖", blurb: "Get the first loaves ready.", level: "medium",
    words: [
      { answer: "DOUGH", clue: "A soft mix of flour and water before it becomes bread.", teach: "The last four letters sound like the end of though." },
      { answer: "YEAST", clue: "A tiny fungus that makes bread rise.", teach: "This living thing feeds on sugar and releases bubbles of gas." },
      { answer: "KNEAD", clue: "Press and fold a bread mixture with your hands.", teach: "The first letter stays quiet. It sounds just like need." },
      { answer: "OVEN", clue: "The hot space where a loaf bakes.", teach: "Its first letter sounds like the start of up." },
      { answer: "FLOUR", clue: "The powder you get from grinding wheat.", teach: "Say the name of the part of a plant that bees visit." },
      { answer: "CRUST", clue: "The browned outside of a loaf.", teach: "The outer layer of Earth has the same name." },
    ],
  },
  {
    name: "Detective School", emoji: "🔍", blurb: "Follow a trail of muddy footprints.", level: "medium",
    words: [
      { answer: "CLUE", clue: "A little piece of information that helps crack a case.", teach: "UE makes the sound you hear at the end of true." },
      { answer: "WITNESS", clue: "Someone who saw what happened and can tell you about it.", teach: "It ends in double S, like princess." },
      { answer: "TRACK", clue: "A single footprint left in mud.", teach: "This is also where runners race." },
      { answer: "SOLVE", clue: "Figure out the answer to a mystery.", teach: "English words that end in a V sound often add a silent E." },
      { answer: "LENS", clue: "The curved glass in a magnifying glass.", teach: "A convex one bends light rays towards each other." },
      { answer: "PRINT", clue: "A finger can leave this pattern on a window.", teach: "The tiny ridges on your fingertips form loops, arches or whorls." },
      { answer: "CASE", clue: "A detective might crack one of these without leaving a single dent.", teach: "This word can also mean a container for your glasses." },
      { answer: "SECRET", clue: "Something you whisper and ask a friend to keep.", teach: "The C has a hard sound before R." },
    ],
  },
  {
    name: "Room to Grow", emoji: "🌱", blurb: "Help a seed become a plant.", level: "medium",
    words: [
      { answer: "SPROUT", clue: "Start growing out of a seed.", teach: "The OU sounds like the middle of shout." },
      { answer: "ROOT", clue: "The part that anchors a plant in the soil.", teach: "Tiny hairs on this part take in water." },
      { answer: "STEM", clue: "The stalk that holds up leaves and flowers.", teach: "Water travels up it through little tubes." },
      { answer: "LEAF", clue: "A flat green part that catches sunlight.", teach: "To name more than one, change the final F to VES." },
      { answer: "POLLEN", clue: "The yellow dust a bee might carry between flowers.", teach: "Some bees pack it into little baskets on their legs." },
      { answer: "BULB", clue: "A tulip grows from this onion-like store of food.", teach: "The first and last letters are the same." },
      { answer: "SOIL", clue: "Earth that holds water and nutrients for plants.", teach: "The OI sounds like the middle of coin." },
      { answer: "PETAL", clue: "One of the colourful parts around the centre of a flower.", teach: "It sounds almost like the part you push on a bike." },
    ],
  },
  {
    name: "All Aboard", emoji: "🚂", blurb: "Find your seat before departure.", level: "medium",
    words: [
      { answer: "TICKET", clue: "Show this paper or phone pass to prove you paid for the ride.", teach: "The middle CK comes after a short vowel." },
      { answer: "TRACKS", clue: "A train runs on these pairs of steel rails.", teach: "The last three letters are the same as in socks." },
      { answer: "TUNNEL", clue: "A route dug through a mountain.", teach: "Double N sits in the middle." },
      { answer: "STATION", clue: "Where trains stop to pick up people.", teach: "The final four letters make a sound like shun." },
      { answer: "ENGINE", clue: "The part that provides power to pull the carriages.", teach: "The G sounds like a J before the I." },
      { answer: "WHISTLE", clue: "A train driver blows this to signal a warning.", teach: "The T in the middle stays quiet." },
      { answer: "BRIDGE", clue: "This carries a railway over a river.", teach: "The final three letters make the sound at the end of badge." },
      { answer: "SEAT", clue: "Find yours and sit down for the ride.", teach: "The EA sounds like the vowels in team." },
    ],
  },
  {
    name: "Picture This", emoji: "🎨", blurb: "Try a few tools in the art room.", level: "medium",
    words: [
      { answer: "SKETCH", clue: "A quick, rough drawing before the final picture.", teach: "The last three letters make one sound, just like in catch." },
      { answer: "PALETTE", clue: "The board an artist uses to mix colours.", teach: "A painter may slip a thumb through a hole in it." },
      { answer: "CANVAS", clue: "A strong cloth stretched over a frame for painting.", teach: "Its two syllables each contain an A." },
      { answer: "BRUSH", clue: "A tool with bristles that spread paint.", teach: "The final letters make the sound you hear at the start of shoe." },
      { answer: "EASEL", clue: "A stand that holds a painting upright.", teach: "The first two letters make one long E sound." },
      { answer: "SHADE", clue: "A darker version of a colour, made by adding black paint.", teach: "The same word names the cool spot under a tree." },
      { answer: "ERASER", clue: "Rub this on a pencil mark to make it disappear.", teach: "A final R turns the action erase into the tool that does it." },
      { answer: "PORTRAIT", clue: "A picture of a person, often showing just the head and shoulders.", teach: "A self-___ shows the artist who made it." },
    ],
  },
  {
    name: "What Time Is It?", emoji: "⏰", blurb: "Read a clock and a calendar.", level: "medium",
    words: [
      { answer: "MINUTE", clue: "There are sixty of these in an hour. Name just one.", teach: "The same spelling can mean tiny if you say it differently." },
      { answer: "SECOND", clue: "One tick of a clock, or the place just after first.", teach: "Count sixty of these to reach one minute." },
      { answer: "NOON", clue: "Twelve o'clock in the middle of the day.", teach: "It reads the same backwards." },
      { answer: "QUARTER", clue: "Fifteen minutes is this fraction of an hour.", teach: "Split a whole into four equal pieces and take one." },
      { answer: "ALARM", clue: "Set this to ring when you need to wake up.", teach: "The last three letters name the body part between a shoulder and a hand." },
      { answer: "LEAP", clue: "February has 29 days in a ___ year.", teach: "This word also means to jump." },
      { answer: "WEEK", clue: "Seven days make one of these.", teach: "It sounds like the opposite of strong." },
    ],
  },
  {
    name: "Treehouse Crew", emoji: "🛠️", blurb: "Measure twice and build together.", level: "medium",
    words: [
      { answer: "HAMMER", clue: "The tool you swing to drive a nail.", teach: "A claw on the back can pull nails out." },
      { answer: "LADDER", clue: "Climb its rungs to reach the treehouse.", teach: "It has double D in the middle." },
      { answer: "LEVEL", clue: "A tool with a bubble that checks whether a shelf is flat.", teach: "This word reads the same both ways." },
      { answer: "PLANK", clue: "One long, flat piece of wood in the floor.", teach: "The final sound matches the end of bank." },
      { answer: "SCREW", clue: "A metal fastener that turns as it goes into wood.", teach: "A spiral ridge called a thread helps it grip." },
      { answer: "HINGE", clue: "This joint lets a trapdoor swing open.", teach: "The G sounds like J before the final E." },
    ],
  },
  {
    name: "Snack Fractions", emoji: "🍉", blurb: "Divide a snack and share it fairly.", level: "medium",
    words: [
      { answer: "HALF", clue: "One piece when two friends split a sandwich equally.", teach: "The L is silent. For two pieces change the F to VES." },
      { answer: "THIRD", clue: "One out of three equal pieces.", teach: "Think of the place just after second." },
      { answer: "WHOLE", clue: "What you have if nobody takes a piece away.", teach: "It sounds like a gap in the ground." },
      { answer: "SIXTH", clue: "One piece when six people share a melon equally.", teach: "Add TH to the number of pieces." },
      { answer: "EIGHTH", clue: "One piece of a pizza cut into eight equal slices.", teach: "Keep the T at the end of eight and add just one letter." },
      { answer: "SHARE", clue: "Give some of your snack to a friend.", teach: "The last three letters spell a word that goes with 'you'." },
      { answer: "SPLIT", clue: "Divide a snack into parts, or a dessert made with a banana.", teach: "It starts with the same three sounds as splash." },
      { answer: "PART", clue: "A piece of something bigger.", teach: "This word is hidden at the start of partner." },
    ],
  },
  {
    name: "At the Library", emoji: "📚", blurb: "Track down a favourite story.", level: "medium",
    words: [
      { answer: "AUTHOR", clue: "The person who wrote a book.", teach: "The letters AU make the opening sound of autumn." },
      { answer: "TITLE", clue: "The name on the front of a book.", teach: "The first vowel is long, like the I in time." },
      { answer: "SPINE", clue: "The narrow edge you see when a book sits on a shelf.", teach: "A backbone has this name too." },
      { answer: "BORROW", clue: "Take a book home and promise to bring it back.", teach: "The library lends and the reader does this." },
      { answer: "INDEX", clue: "An alphabetical list at the back that points to page numbers.", teach: "Its final letter stands for ten in Roman numerals." },
      { answer: "CHAPTER", clue: "A numbered section of a longer story.", teach: "The first two letters make the sound at the start of chair." },
      { answer: "RETURN", clue: "Bring a borrowed book back.", teach: "The prefix RE can mean back or again." },
      { answer: "COVER", clue: "The outside of a book that protects its pages.", teach: "A hard one and a soft one can hold the very same story." },
    ],
  },
  {
    name: "Down the River", emoji: "🛶", blurb: "Pack for a canoe trip.", level: "medium",
    words: [
      { answer: "PADDLE", clue: "Dip its wide blade into the water to move a boat.", teach: "A double D sits in the middle." },
      { answer: "BANK", clue: "The land right along the side of a river.", teach: "It is also a place to keep money." },
      { answer: "CURRENT", clue: "The flow of water that carries a boat along.", teach: "This can also mean happening now." },
      { answer: "CANOE", clue: "A narrow open boat you move with single-bladed paddles.", teach: "The final OE makes an oo sound here." },
      { answer: "RAPIDS", clue: "A stretch of fast, rough water over rocks.", teach: "Take a word for speedy and add S." },
      { answer: "BEND", clue: "A turn in the river.", teach: "The same word tells what to do with your knees when you squat." },
      { answer: "STREAM", clue: "A small ribbon of running water, often called a brook.", teach: "The first three letters are the same as in street." },
      { answer: "DELTA", clue: "A fan of land made from mud and sand where a river meets the sea.", teach: "The capital Greek letter with this name looks like a triangle." },
    ],
  },
  {
    name: "Sound Twins", emoji: "👂", blurb: "Each answer has a twin you can hear.", level: "tricky",
    words: [
      { answer: "KNIGHT", clue: "An armoured warrior who sounds like the time after sunset.", teach: "The K and the GH stay silent." },
      { answer: "PEAR", clue: "A fruit that sounds like two matching things.", teach: "It ends with the same letters as bear." },
      { answer: "STAIR", clue: "One step that sounds like a long look.", teach: "The AI spelling also appears in chair." },
      { answer: "FLOWER", clue: "A bloom that sounds like something you bake with.", teach: "The verb means to blossom." },
      { answer: "WEIGHT", clue: "How heavy something is, sounding like a request to be patient.", teach: "The EIGH makes the long A sound you hear in eight." },
      { answer: "BREAK", clue: "To crack, sounding like the device that stops a bike.", teach: "The two vowels sound the same as in steak." },
      { answer: "MALE", clue: "A boy or man, sounding like a delivery of letters.", teach: "It rhymes with tale." },
    ],
  },
  {
    name: "Butterfly Life Cycle", emoji: "🦋", blurb: "Trace a remarkable change.", level: "tricky",
    words: [
      { answer: "LARVA", clue: "A caterpillar is a butterfly at this life stage.", teach: "The plural often adds E, just as antenna can become antennae." },
      { answer: "CHRYSALIS", clue: "A butterfly pupa with a tough outer covering.", teach: "Its name starts with the same Greek root for gold as chrysanthemum." },
      { answer: "NECTAR", clue: "A sweet liquid made by flowers to attract visitors.", teach: "It supplies energy to many adult butterflies." },
      { answer: "ANTENNA", clue: "One of two feelers on a butterfly's head.", teach: "Some insects use these to smell food from far away." },
      { answer: "SCALES", clue: "Tiny overlapping plates that give butterfly wings their colours.", teach: "Fish have outer plates with this name too." },
      { answer: "HATCH", clue: "To emerge from an egg.", teach: "The last three letters make the same sound as in scratch." },
      { answer: "ADULT", clue: "The final stage of a butterfly's life cycle.", teach: "In this stage a butterfly can reproduce." },
    ],
  },
  {
    name: "On the Chessboard", emoji: "♟️", blurb: "Think one move ahead.", level: "tricky",
    words: [
      { answer: "BISHOP", clue: "This piece can cross the whole board but stays on one colour and moves diagonally.", teach: "The name is also a title in a church." },
      { answer: "PAWN", clue: "The only piece that can turn into a queen when it reaches the far side.", teach: "Each player starts with eight of these." },
      { answer: "ROOK", clue: "A corner piece that never moves diagonally.", teach: "This is also the name of a bird in the crow family." },
      { answer: "CHECK", clue: "An attack on the king that must be answered.", teach: "The king has to escape the threat, even if another piece has to help." },
      { answer: "FORK", clue: "One piece attacks two targets in this tactic.", teach: "Look for a word that also belongs at the dinner table." },
      { answer: "FILE", clue: "A vertical column of squares, labelled by a letter.", teach: "Its partner runs sideways and has a number." },
      { answer: "RANK", clue: "One of the eight numbered rows of squares.", teach: "The word can also describe your place on a leaderboard." },
      { answer: "STALEMATE", clue: "A draw when the player to move has no legal move and the king is safe.", teach: "The second half of this word can mean a friend." },
    ],
  },
  {
    name: "Deep in the Rainforest", emoji: "🌴", blurb: "Explore the layers of a tropical forest.", level: "tricky",
    words: [
      { answer: "CANOPY", clue: "The leafy roof formed by treetops.", teach: "A cloth covering over a bed has the same name." },
      { answer: "TOUCAN", clue: "A tropical bird with an enormous, brightly coloured bill.", teach: "Its large bill helps it release heat." },
      { answer: "SLOTH", clue: "A mammal that hangs upside down and moves very slowly.", teach: "Algae can grow in its fur and help it blend in." },
      { answer: "ORCHID", clue: "A flowering plant with many species that grow on tree branches.", teach: "The CH sounds like the one in school." },
      { answer: "HUMID", clue: "Describes air with a lot of water vapour in it.", teach: "Think about how the air feels after a hot shower." },
      { answer: "VINE", clue: "A climbing plant that winds up a trunk.", teach: "A woody tropical one is called a liana." },
    ],
  },
  {
    name: "Theatre Night", emoji: "🎭", blurb: "Go behind the curtain.", level: "tricky",
    words: [
      { answer: "REHEARSE", clue: "Practise a play before opening night.", teach: "The word hear hides inside it." },
      { answer: "SCRIPT", clue: "The written words and directions for a play.", teach: "The Latin root for writing also appears in describe." },
      { answer: "PROP", clue: "An object an actor handles onstage, like a pretend phone.", teach: "The word is short for property." },
      { answer: "COSTUME", clue: "Clothing that helps an actor become a character.", teach: "The U makes a long sound before the final silent E." },
      { answer: "BALCONY", clue: "The raised area of seats above the main floor.", teach: "A platform outside an upstairs room can share the name." },
      { answer: "SCENE", clue: "Part of a play usually set in one place and time.", teach: "It sounds like the last word in 'I have seen'." },
      { answer: "ENCORE", clue: "An extra performance after the audience calls for more.", teach: "The French word means again." },
    ],
  },
  {
    name: "The Poetry Workshop", emoji: "🪶", blurb: "Listen to how a poem works.", level: "tricky",
    words: [
      { answer: "RHYME", clue: "What cat and hat do at the ends of two lines.", teach: "A quiet H follows the R, and Y makes the vowel sound." },
      { answer: "STANZA", clue: "A group of lines set apart like a paragraph in a poem.", teach: "It comes from the Italian word for a room." },
      { answer: "SIMILE", clue: "A comparison using like or as, as in 'quick as a flash'.", teach: "Say three syllables and let the last letter sound like E." },
      { answer: "METAPHOR", clue: "Calling the moon a silver coin is this kind of comparison.", teach: "The PH together sound like F." },
      { answer: "HAIKU", clue: "A short Japanese poetry form often taught in English as five, seven, five.", teach: "The numbers in that classroom pattern count syllables." },
      { answer: "VERSE", clue: "One section of a song between choruses, or poetry in general.", teach: "The word came from a Latin word for a turn or line." },
      { answer: "RHYTHM", clue: "The pattern of strong and weak beats when you read aloud.", teach: "This word uses Y instead of any of the five usual vowel letters." },
    ],
  },
  {
    name: "Beneath a Volcano", emoji: "🌋", blurb: "Travel from the mantle to the summit.", level: "tricky",
    words: [
      { answer: "MAGMA", clue: "Melted rock while it is still underground.", teach: "Once it reaches the surface it has a new name, lava." },
      { answer: "CRATER", clue: "A bowl-shaped hollow around a volcanic opening.", teach: "An impact from space can leave one too." },
      { answer: "MANTLE", clue: "The thick layer of Earth just below its crust.", teach: "Most of this layer is solid rock that flows very slowly." },
      { answer: "ERUPT", clue: "Burst out, as ash and gas might do from a volcano.", teach: "Its root means to break, just like in interrupt." },
      { answer: "PUMICE", clue: "A volcanic rock full of tiny holes that can float on water.", teach: "Trapped gas bubbles make it unusually light." },
      { answer: "BASALT", clue: "A dark volcanic rock that makes up much of the ocean floor.", teach: "When a thick flow cools it can crack into six-sided columns." },
      { answer: "VENT", clue: "An opening through which volcanic gas escapes.", teach: "In a house it lets air move between spaces." },
    ],
  },
  {
    name: "Play With Prefixes", emoji: "🧩", blurb: "Change the start to change the meaning.", level: "tricky",
    words: [
      { answer: "MISREAD", clue: "Get the wrong meaning from a written sentence.", teach: "MIS means wrongly. The past tense is spelled exactly the same." },
      { answer: "REWRITE", clue: "Put a story into words all over again.", teach: "RE means again. Keep the silent W." },
      { answer: "UNLOCK", clue: "Use a key to undo what keeps a door shut.", teach: "UN can reverse what a verb does." },
      { answer: "PREVIEW", clue: "A sneak peek before the full show.", teach: "PRE means before, as in preheat." },
      { answer: "DISAGREE", clue: "Hold a different opinion from someone.", teach: "DIS can turn a verb into its opposite." },
      { answer: "NONSTOP", clue: "Continuing without a single break. Use one word.", teach: "NON means without, as in nonfat." },
      { answer: "SUBWAY", clue: "An underground railway in New York City.", teach: "SUB means under, as in submarine." },
    ],
  },
  {
    name: "The Map Room", emoji: "🧭", blurb: "Read between the contour lines.", level: "grown-up",
    words: [
      { answer: "MERIDIAN", clue: "A line of longitude passing through both poles.", teach: "Greenwich lies on the famous prime one." },
      { answer: "CONTOUR", clue: "A line joining points of equal elevation on a map.", teach: "Where these lines crowd together the slope is steep." },
      { answer: "AZIMUTH", clue: "A bearing expressed as an angle clockwise from north.", teach: "Due east gives a reading of 90 degrees." },
      { answer: "ISOBAR", clue: "A weather map line connecting points of equal air pressure.", teach: "Its first three letters come from Greek for equal." },
      { answer: "LEGEND", clue: "A map's guide to the meaning of symbols.", teach: "The word also names a story passed down for generations." },
      { answer: "SCALE", clue: "The ratio between a distance on paper and the distance on the ground.", teach: "At 1 to 50,000 a centimetre represents half a kilometre." },
      { answer: "INSET", clue: "A small map within a larger one, often showing extra detail.", teach: "A close view of a city centre might appear in a corner." },
    ],
  },
  {
    name: "The Orchestra Pit", emoji: "🎻", blurb: "Read a conductor's score.", level: "grown-up",
    words: [
      { answer: "ADAGIO", clue: "A tempo marking for slow, leisurely playing.", teach: "The Italian expression suggests being at ease." },
      { answer: "OBOE", clue: "The double-reed woodwind that usually gives the orchestra its tuning A.", teach: "Three of the four letters are vowels." },
      { answer: "CADENZA", clue: "A soloist's chance to show off, often near the end of a concerto movement.", teach: "The orchestra often falls silent here." },
      { answer: "TIMBRE", clue: "The quality that distinguishes a flute from a violin on the same pitch.", teach: "It sounds roughly like TAM-ber, with a French spelling." },
      { answer: "CODA", clue: "A closing section added to round off a musical movement.", teach: "Its Italian name means tail." },
      { answer: "UNISON", clue: "Several voices singing exactly the same pitch together.", teach: "The prefix means one, as it does in unicycle." },
      { answer: "CLEF", clue: "A symbol fixing pitch names to the lines of a staff.", teach: "The treble one curls around the line for G." },
    ],
  },
  {
    name: "Kitchen Chemistry", emoji: "🧪", blurb: "Find the science in a mixing bowl.", level: "grown-up",
    words: [
      { answer: "FERMENT", clue: "Transform sugars using microbes, as when milk becomes yoghurt.", teach: "Bacteria in yoghurt turn lactose into lactic acid." },
      { answer: "EMULSION", clue: "Droplets of one liquid dispersed in another, as in mayonnaise.", teach: "Oil and water can stay mixed with help from egg yolk." },
      { answer: "GLUTEN", clue: "The elastic protein network in kneaded wheat dough.", teach: "Trapped bubbles stretch it as the loaf rises." },
      { answer: "STARCH", clue: "A plant carbohydrate used to thicken sauces when heated in water.", teach: "Corn and potatoes are common sources." },
      { answer: "BRINE", clue: "A solution of salt in water used for pickling.", teach: "Its name can also refer to the salty sea." },
      { answer: "ACID", clue: "A substance below neutral on the pH scale in water.", teach: "Lemon juice contains a citric one." },
      { answer: "PECTIN", clue: "The fruit fibre that helps jam set.", teach: "Apple skins and citrus peels are especially rich in it." },
    ],
  },
  {
    name: "Letters Rearranged", emoji: "🔀", blurb: "Scramble the capital letters in each clue.", level: "grown-up",
    words: [
      { answer: "SILENT", clue: "LISTEN without making a sound.", teach: "Rearrange all six letters to describe a noiseless room." },
      { answer: "RESCUE", clue: "Save a climber who forgot to SECURE a rope.", teach: "Add R to the answer to name the person who saves the day." },
      { answer: "CINEMA", clue: "A place to watch a film about an ICEMAN.", teach: "The first two syllables sound like the start of cinnamon." },
      { answer: "INLETS", clue: "Narrow arms of the sea sparkling like TINSEL.", teach: "The singular ends with a word that means allow." },
      { answer: "STRESSED", clue: "How you might feel if the DESSERTS ran out at a party.", teach: "Read the capital letters in reverse order." },
      { answer: "REPLAY", clue: "Watch that PLAYER score again in slow motion.", teach: "The prefix RE means again." },
      { answer: "DANGER", clue: "What a thorny GARDEN might pose to bare feet.", teach: "The G has the sound of J before E." },
    ],
  },
  {
    name: "Books Before Screens", emoji: "📜", blurb: "Explore a rare book collection.", level: "grown-up",
    words: [
      { answer: "FOLIO", clue: "A sheet folded once to make two leaves, or a book made this way.", teach: "Its Latin root means leaf." },
      { answer: "VELLUM", clue: "A writing surface traditionally made from calfskin.", teach: "A fine variety of parchment, often used for manuscripts." },
      { answer: "ERRATA", clue: "A list of corrections to printing mistakes.", teach: "The singular Latin form ends in UM." },
      { answer: "GLOSS", clue: "A brief explanation of a difficult word in a margin.", teach: "A collection of these notes gives its name to a glossary." },
      { answer: "VERSO", clue: "The back of a leaf in a book, often bearing an even page number.", teach: "It shares a Latin root with reverse." },
      { answer: "RECTO", clue: "The front of a leaf, usually a right-hand page in an English book.", teach: "Its name comes from a Latin word for right." },
      { answer: "IMPRINT", clue: "The publisher's brand name under which a book appears.", teach: "A large publishing house can have many of these." },
    ],
  },
  {
    name: "Where the Water Goes", emoji: "💧", blurb: "Follow water through landscapes.", level: "grown-up",
    words: [
      { answer: "AQUIFER", clue: "A layer of permeable rock or sediment that stores and transmits groundwater.", teach: "A well can draw water from one of these." },
      { answer: "ESTUARY", clue: "A tidal river mouth where fresh and salt water mix.", teach: "The mixed water is called brackish." },
      { answer: "OXBOW", clue: "A crescent lake left when a river cuts across a looping bend.", teach: "The name recalls a curved wooden yoke used with cattle." },
      { answer: "ISTHMUS", clue: "A narrow strip of land linking two larger land masses.", teach: "Panama is a famous example." },
      { answer: "FJORD", clue: "A deep sea inlet carved by a glacier.", teach: "Its first two letters come together in this Norwegian loanword." },
      { answer: "LAGOON", clue: "A shallow body of water separated from the sea by a reef or sandbar.", teach: "Its double vowel comes just before the last letter." },
      { answer: "KARST", clue: "A landscape of sinkholes and caves formed as water dissolves rock.", teach: "This often develops over limestone." },
    ],
  },
];

const out = THEMES.map(compile);
console.log(JSON.stringify(out.map(o => ({
  name: o.name, emoji: o.emoji, blurb: o.blurb, level: o.level,
  rows: o.rows, cols: o.cols, cells: o.cells, numbers: o.numbers, entries: o.entries,
}))));
console.error("Generated crosswords:");
out.forEach(o => {
  console.error(`\n${o.name}: ${o.cols}x${o.rows}, ${o.entries.length} entries, unplaced: [${o.unplaced.join(", ")}]`);
  console.error(o.cells.map(row => row.map(x => x || ".").join(" ")).join("\n"));
});
