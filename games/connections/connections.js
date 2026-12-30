/* ===========================================================
   Connections — a kid-friendly version of the NYT grouping game.
   -----------------------------------------------------------
   Sixteen cards hide FOUR secret groups of four. Tap four cards
   you think belong together, then press Check. Find all four
   groups before you run out of guesses!

   Teaches: sorting, categories, vocabulary, science, geography
   and maths — every solved group explains WHY those four belong
   together, which is the real teaching moment.

   Five difficulty tiers so everybody gets a fair puzzle:
     🧸 Tiny (3+, pictures on the cards)  → Ellie
     🌱 Easy (5+)                          → Cory
     ⭐ Medium (6+)                        → Cory & Jeannie
     🔥 Tricky (7+)                        → Jeannie
     🎓 Grown-up                           → Mum

   To ADD A PUZZLE: copy a block in PUZZLES. Give it a NEW, never
   reused `id` (saves are keyed on it), a `tier`, and four groups.
   Each group needs a name, a colour, a one-line `why` (the bit
   that teaches) and exactly four items. Optional `icons` puts a
   picture on each card — do that for `tier: "tot"` so a
   pre-reader can play too.

   RULES for a sound puzzle (checked by tools/validate below):
     • exactly 4 groups × 4 items, all 16 words different
     • no word that could honestly belong to two of the groups
     • every group solvable by the kid the tier is aimed at
   =========================================================== */

(function () {
  "use strict";

  /* Colour-blind-safe palette (Okabe–Ito). Colour is NEVER the only
     signal: every group also carries a shape glyph and its name. */
  const COLORS = {
    yellow: { bg: "#e69f00", ink: "#2b2440", shape: "●", label: "orange circle" },
    green:  { bg: "#00785e", ink: "#ffffff", shape: "▲", label: "green triangle" },
    blue:   { bg: "#0072b2", ink: "#ffffff", shape: "■", label: "blue square" },
    purple: { bg: "#cc79a7", ink: "#2b2440", shape: "★", label: "pink star" },
  };

  const TIERS = {
    tot:    { label: "Tiny",     emoji: "🧸", who: "Ellie",           lives: 6, order: 0 },
    easy:   { label: "Easy",     emoji: "🌱", who: "Cory",            lives: 5, order: 1 },
    medium: { label: "Medium",   emoji: "⭐", who: "Cory & Jeannie",  lives: 4, order: 2 },
    tricky: { label: "Tricky",   emoji: "🔥", who: "Jeannie",         lives: 4, order: 3 },
    expert: { label: "Grown-up", emoji: "🎓", who: "Mum",             lives: 4, order: 4 },
  };
  const TIER_ORDER = ["tot", "easy", "medium", "tricky", "expert"];

  const PUZZLES = [
    /* ---------------- 🧸 TINY (3+) — pictures on every card ---------------- */
    {
      id: "1", name: "Everyday Groups", emoji: "🍎", tier: "tot",
      groups: [
        { name: "Colours", color: "yellow", why: "Colours are what we SEE — they are not things you can hold.",
          items: ["Red", "Blue", "Green", "Pink"], icons: ["🟥", "🟦", "🟩", "🌸"] },
        { name: "Fruit", color: "green", why: "Fruit grows on plants and has seeds inside.",
          items: ["Apple", "Banana", "Grape", "Cherry"], icons: ["🍎", "🍌", "🍇", "🍒"] },
        { name: "Counting numbers", color: "blue", why: "1, 2, 3, 4 — the numbers we count with.",
          items: ["One", "Two", "Three", "Four"], icons: ["1️⃣", "2️⃣", "3️⃣", "4️⃣"] },
        { name: "Farm animals", color: "purple", why: "Farm animals live with farmers and give us milk, wool and eggs.",
          items: ["Cow", "Pig", "Sheep", "Goat"], icons: ["🐄", "🐖", "🐑", "🐐"] },
      ],
    },
    {
      id: "n1", name: "Shapes & Colours", emoji: "🎨", tier: "tot",
      groups: [
        { name: "Shapes", color: "yellow", why: "A shape is the OUTLINE of a thing — round, pointy or straight.",
          items: ["Circle", "Square", "Star", "Heart"], icons: ["⭕", "🟪", "⭐", "💜"] },
        { name: "Colours", color: "green", why: "Colours are what we see. Everything has one!",
          items: ["Red", "Blue", "Yellow", "Purple"], icons: ["🟥", "🟦", "🟨", "🟪"] },
        { name: "Pets", color: "blue", why: "Pets are animals that live in our houses with us.",
          items: ["Dog", "Cat", "Bunny", "Fish"], icons: ["🐶", "🐱", "🐰", "🐠"] },
        { name: "Yummy food", color: "purple", why: "These are all things we EAT.",
          items: ["Cake", "Pizza", "Bread", "Egg"], icons: ["🍰", "🍕", "🍞", "🥚"] },
      ],
    },
    {
      id: "n2", name: "Farm & Zoo", emoji: "🐮", tier: "tot",
      groups: [
        { name: "Farm animals", color: "yellow", why: "Farm animals live on a farm and help us get food.",
          items: ["Cow", "Pig", "Sheep", "Hen"], icons: ["🐄", "🐖", "🐑", "🐔"] },
        { name: "Zoo animals", color: "green", why: "These wild animals come from faraway places, so we see them at the zoo.",
          items: ["Lion", "Zebra", "Giraffe", "Hippo"], icons: ["🦁", "🦓", "🦒", "🦛"] },
        { name: "Sea animals", color: "blue", why: "They all live in the salty sea.",
          items: ["Whale", "Crab", "Seal", "Shark"], icons: ["🐋", "🦀", "🦭", "🦈"] },
        { name: "Tiny crawlers", color: "purple", why: "Little creepy-crawlies. (Only the ant and the bee are really insects!)",
          items: ["Ant", "Bee", "Snail", "Worm"], icons: ["🐜", "🐝", "🐌", "🪱"] },
      ],
    },
    {
      id: "n3", name: "Count With Me", emoji: "🔢", tier: "tot",
      groups: [
        { name: "Numbers", color: "yellow", why: "One, two, three, four — count them on your fingers!",
          items: ["One", "Two", "Three", "Four"], icons: ["1️⃣", "2️⃣", "3️⃣", "4️⃣"] },
        { name: "Size words", color: "green", why: "Size words tell us how BIG or how little something is.",
          items: ["Big", "Small", "Tall", "Tiny"], icons: ["🐘", "🐜", "🦒", "🐁"] },
        { name: "Body parts", color: "blue", why: "Every one of these is a part of YOU.",
          items: ["Nose", "Eye", "Hand", "Foot"], icons: ["👃", "👁️", "✋", "🦶"] },
        { name: "Things you wear", color: "purple", why: "Clothes go ON your body to keep you warm and comfy.",
          items: ["Hat", "Shoes", "Socks", "Coat"], icons: ["🎩", "👟", "🧦", "🧥"] },
      ],
    },
    {
      id: "n4", name: "Princess Party", emoji: "👑", tier: "tot",
      groups: [
        { name: "Royal things", color: "yellow", why: "Kings and queens live in castles and wear crowns.",
          items: ["Crown", "Wand", "Castle", "Throne"], icons: ["👑", "🪄", "🏰", "🪑"] },
        { name: "Dresses can be…", color: "green", why: "These are describing words — they tell you what a dress is LIKE.",
          items: ["Pink", "Sparkly", "Twirly", "Frilly"], icons: ["🌸", "✨", "💃", "🎀"] },
        { name: "Party treats", color: "blue", why: "Sweet things we eat at a party.",
          items: ["Cake", "Juice", "Cookie", "Candy"], icons: ["🎂", "🧃", "🍪", "🍬"] },
        { name: "Fluffy babies", color: "purple", why: "Baby animals with soft, fluffy fur.",
          items: ["Puppy", "Kitten", "Bunny", "Pony"], icons: ["🐶", "🐱", "🐰", "🐴"] },
      ],
    },
    {
      id: "n5", name: "Bath & Bed", emoji: "🛁", tier: "tot",
      groups: [
        { name: "Bath time", color: "yellow", why: "Things that help you get squeaky clean.",
          items: ["Soap", "Bubbles", "Towel", "Sponge"], icons: ["🧼", "🫧", "🧻", "🧽"] },
        { name: "Bed time", color: "green", why: "Cosy things for going to sleep.",
          items: ["Pillow", "Blanket", "Teddy", "Story"], icons: ["🛏️", "🧣", "🧸", "📖"] },
        { name: "Get dressed", color: "blue", why: "Clothes you put on in the morning.",
          items: ["Shirt", "Pants", "Shoes", "Hat"], icons: ["👕", "👖", "👟", "🎩"] },
        { name: "Breakfast", color: "purple", why: "Breakfast is the FIRST meal of the day.",
          items: ["Toast", "Eggs", "Milk", "Cereal"], icons: ["🍞", "🥚", "🥛", "🥣"] },
      ],
    },

    /* ---------------- 🌱 EASY (5+) ---------------- */
    {
      id: "3", name: "Mix It Up", emoji: "🧩", tier: "easy",
      groups: [
        { name: "Minecraft blocks", color: "yellow", why: "The blocks you dig up and build with in Minecraft.",
          items: ["Dirt", "Stone", "Sand", "Wood"] },
        { name: "Up in the sky", color: "green", why: "Look UP and you might see all four of these.",
          items: ["Sun", "Moon", "Star", "Cloud"] },
        { name: "Shapes", color: "blue", why: "Shapes describe an outline — no colour, no size, just the form.",
          items: ["Circle", "Square", "Heart", "Oval"] },
        { name: "Ocean animals", color: "purple", why: "All four live in the salty ocean.",
          items: ["Shark", "Whale", "Crab", "Octopus"] },
      ],
    },
    {
      id: "4", name: "Princess Power", emoji: "👑", tier: "easy",
      groups: [
        { name: "Frozen characters", color: "yellow", why: "People from the film Frozen, set in Arendelle.",
          items: ["Elsa", "Anna", "Kristoff", "Hans"] },
        { name: "Gabby's Dollhouse", color: "green", why: "Gabby's cat friends from her dollhouse.",
          items: ["Gabby", "Pandy Paws", "MerCat", "DJ Catnip"] },
        { name: "Dresses can be…", color: "blue", why: "Adjectives — describing words that tell you what a dress is like.",
          items: ["Sparkly", "Twirly", "Frilly", "Silky"] },
        { name: "Royal things", color: "purple", why: "Objects and places that belong to kings and queens.",
          items: ["Crown", "Castle", "Throne", "Wand"] },
      ],
    },
    {
      id: "5", name: "Game On", emoji: "⚽", tier: "easy",
      groups: [
        { name: "Soccer words", color: "yellow", why: "Words you hear on a soccer pitch.",
          items: ["Goal", "Pass", "Net", "Corner"] },
        { name: "Swimming words", color: "green", why: "Words you hear at the swimming pool.",
          items: ["Stroke", "Lap", "Dive", "Goggles"] },
        { name: "Outer space", color: "blue", why: "Space words — everything out beyond the sky.",
          items: ["Planet", "Rocket", "Comet", "Orbit"] },
        { name: "Body parts", color: "purple", why: "Parts of your body that help you play.",
          items: ["Arm", "Leg", "Hand", "Foot"] },
      ],
    },
    {
      id: "6", name: "Snack Attack", emoji: "🍦", tier: "easy",
      groups: [
        { name: "Ice cream flavours", color: "yellow", why: "Scoop-shop flavours — the taste, not the food itself.",
          items: ["Vanilla", "Chocolate", "Strawberry", "Mint"] },
        { name: "Breakfast foods", color: "green", why: "Breakfast is the first meal of the day.",
          items: ["Pancake", "Waffle", "Cereal", "Toast"] },
        { name: "Pizza toppings", color: "blue", why: "Things you sprinkle on top of a pizza before it bakes.",
          items: ["Pepperoni", "Mushroom", "Olive", "Ham"] },
        { name: "Cold drinks", color: "purple", why: "Drinks are liquids — you pour them, you don't chew them.",
          items: ["Juice", "Milk", "Water", "Soda"] },
      ],
    },
    {
      id: "8", name: "Wild Things", emoji: "🦁", tier: "easy",
      groups: [
        { name: "Big cats", color: "yellow", why: "Wild cats — big, fast hunters with claws and whiskers.",
          items: ["Lion", "Tiger", "Leopard", "Cheetah"] },
        { name: "Pets", color: "green", why: "Small animals people keep at home.",
          items: ["Dog", "Hamster", "Goldfish", "Rabbit"] },
        { name: "Birds", color: "blue", why: "Birds have feathers, beaks and lay eggs.",
          items: ["Robin", "Eagle", "Owl", "Penguin"] },
        { name: "Insects", color: "purple", why: "Insects have SIX legs and three body parts. (Spiders have eight — not insects!)",
          items: ["Ant", "Bee", "Beetle", "Butterfly"] },
      ],
    },
    {
      id: "10", name: "Weather Wonders", emoji: "🌦️", tier: "easy",
      groups: [
        { name: "Seasons", color: "yellow", why: "The four seasons repeat every single year.",
          items: ["Spring", "Summer", "Fall", "Winter"] },
        { name: "Wild weather", color: "green", why: "Weather is what the sky is doing right now.",
          items: ["Rain", "Hail", "Fog", "Thunder"] },
        { name: "Winter fun", color: "blue", why: "Things you only do when it's freezing outside.",
          items: ["Sled", "Snowman", "Skating", "Mittens"] },
        { name: "Beach day", color: "purple", why: "Things you find at a hot, sunny beach.",
          items: ["Sunscreen", "Wave", "Shell", "Towel"] },
      ],
    },
    {
      id: "11", name: "Things That Go", emoji: "🚗", tier: "easy",
      groups: [
        { name: "On the road", color: "yellow", why: "They roll on rubber tyres along a road.",
          items: ["Car", "Truck", "Bus", "Van"] },
        { name: "In the air", color: "green", why: "They fly — no wheels needed once they're up.",
          items: ["Plane", "Jet", "Rocket", "Helicopter"] },
        { name: "On the water", color: "blue", why: "They float. Water holds them up!",
          items: ["Boat", "Ship", "Canoe", "Kayak"] },
        { name: "On rails", color: "purple", why: "They can only go where the metal rails take them.",
          items: ["Train", "Tram", "Subway", "Monorail"] },
      ],
    },
    {
      id: "13", name: "Rhyme Time", emoji: "🎵", tier: "easy",
      groups: [
        { name: "Rhymes with CAT", color: "yellow", why: "Words rhyme when they END with the same sound: -at.",
          items: ["Hat", "Bat", "Mat", "Rat"] },
        { name: "Rhymes with DOG", color: "green", why: "These all end in the -og sound.",
          items: ["Log", "Frog", "Hog", "Fog"] },
        { name: "Rhymes with BEE", color: "blue", why: "Same ending SOUND (-ee) even though the spellings differ!",
          items: ["Tree", "Key", "Sea", "Knee"] },
        { name: "Rhymes with CAKE", color: "purple", why: "The -ake sound at the end makes them rhyme.",
          items: ["Lake", "Snake", "Rake", "Bake"] },
      ],
    },
    {
      id: "14", name: "Body & Face", emoji: "🙂", tier: "easy",
      groups: [
        { name: "On your face", color: "yellow", why: "Look in a mirror — these are all on the front of your head.",
          items: ["Nose", "Eye", "Ear", "Chin"] },
        { name: "Parts of a hand", color: "green", why: "Everything here is part of your hand.",
          items: ["Thumb", "Palm", "Finger", "Nail"] },
        { name: "Bendy joints", color: "blue", why: "A joint is where two bones meet — that's why it bends!",
          items: ["Elbow", "Knee", "Wrist", "Ankle"] },
        { name: "Inside your body", color: "purple", why: "Organs and bones you can't see from outside.",
          items: ["Heart", "Brain", "Lungs", "Ribs"] },
      ],
    },
    {
      id: "15", name: "Around the House", emoji: "🏠", tier: "easy",
      groups: [
        { name: "In the kitchen", color: "yellow", why: "Things you eat with, kept in the kitchen.",
          items: ["Fork", "Spoon", "Plate", "Cup"] },
        { name: "In the bedroom", color: "green", why: "Cosy sleeping things.",
          items: ["Bed", "Pillow", "Lamp", "Blanket"] },
        { name: "In the bathroom", color: "blue", why: "Things for washing.",
          items: ["Soap", "Towel", "Toothbrush", "Sink"] },
        { name: "Rooms & spaces", color: "purple", why: "These aren't objects at all — they are PLACES in a house.",
          items: ["Garage", "Attic", "Hallway", "Basement"] },
      ],
    },
    {
      id: "16", name: "Sweet Treats", emoji: "🍭", tier: "easy",
      groups: [
        { name: "Candy", color: "yellow", why: "Sugary sweets — no oven needed.",
          items: ["Lollipop", "Gummy", "Toffee", "Taffy"] },
        { name: "Baked goodies", color: "green", why: "These are all baked in an oven.",
          items: ["Cookie", "Cupcake", "Brownie", "Muffin"] },
        { name: "Frozen desserts", color: "blue", why: "Kept in a freezer — they melt if you're slow!",
          items: ["Popsicle", "Sundae", "Sorbet", "Gelato"] },
        { name: "Tastes", color: "purple", why: "Your tongue can taste sweet, sour, salty and bitter.",
          items: ["Sweet", "Sour", "Salty", "Bitter"] },
      ],
    },
    {
      id: "n6", name: "School Stuff", emoji: "✏️", tier: "easy",
      groups: [
        { name: "In your pencil case", color: "yellow", why: "Small tools for writing and drawing.",
          items: ["Pencil", "Eraser", "Ruler", "Crayon"] },
        { name: "School subjects", color: "green", why: "The different things you LEARN about at school.",
          items: ["Maths", "Reading", "Science", "Art"] },
        { name: "Places at school", color: "blue", why: "Rooms and spaces you walk to during the day.",
          items: ["Library", "Playground", "Gym", "Cafeteria"] },
        { name: "Playtime games", color: "purple", why: "Games kids play in the schoolyard.",
          items: ["Tag", "Hopscotch", "Marbles", "Skipping"] },
      ],
    },
    {
      id: "n7", name: "Sports Day", emoji: "🏅", tier: "easy",
      groups: [
        { name: "Ball sports", color: "yellow", why: "Every one of these is played with a ball.",
          items: ["Soccer", "Tennis", "Cricket", "Netball"] },
        { name: "Water sports", color: "green", why: "You need water to play these.",
          items: ["Swimming", "Surfing", "Rowing", "Diving"] },
        { name: "Track events", color: "blue", why: "Running races measured on an athletics track.",
          items: ["Sprint", "Relay", "Hurdles", "Marathon"] },
        { name: "Prizes", color: "purple", why: "What you take home when you do well.",
          items: ["Medal", "Trophy", "Ribbon", "Certificate"] },
      ],
    },

    /* ---------------- ⭐ MEDIUM (6+) ---------------- */
    {
      id: "0", name: "Pop-Culture Pals", emoji: "🌟", tier: "medium",
      groups: [
        { name: "Bluey's family", color: "yellow", why: "The Heeler family — two blue heeler parents and two pups.",
          items: ["Bluey", "Bingo", "Bandit", "Chilli"] },
        { name: "Minecraft mobs", color: "green", why: "Hostile mobs that spawn in the dark and chase you.",
          items: ["Creeper", "Zombie", "Skeleton", "Enderman"] },
        { name: "Pokémon", color: "blue", why: "Pocket monsters you catch in a Poké Ball.",
          items: ["Pikachu", "Charizard", "Eevee", "Snorlax"] },
        { name: "Frozen friends", color: "purple", why: "Elsa's world: a queen, a princess, a snowman and a reindeer.",
          items: ["Elsa", "Anna", "Olaf", "Sven"] },
      ],
    },
    {
      id: "2", name: "Book Characters", emoji: "📖", tier: "medium",
      groups: [
        { name: "Diary of a Wimpy Kid", color: "yellow", why: "Greg Heffley's family and his best friend Rowley.",
          items: ["Greg", "Rodrick", "Manny", "Rowley"] },
        { name: "Calvin and Hobbes", color: "green", why: "A comic strip about a boy and his (maybe real) tiger.",
          items: ["Calvin", "Hobbes", "Susie", "Moe"] },
        { name: "Upside Down Magic", color: "blue", why: "Kids whose magic comes out wonky — so they train together.",
          items: ["Nory", "Elliott", "Andres", "Bax"] },
        { name: "Dog Man", color: "purple", why: "Dav Pilkey's comic about a police dog-headed hero.",
          items: ["Dog Man", "Petey", "Chief", "Flippy"] },
      ],
    },
    {
      id: "9", name: "Minecraft Master", emoji: "⛏️", tier: "medium",
      groups: [
        { name: "Tools", color: "yellow", why: "Craft them at a table to mine, chop and dig faster.",
          items: ["Pickaxe", "Axe", "Shovel", "Hoe"] },
        { name: "Ores", color: "green", why: "Ores are hidden in stone — you must mine them out.",
          items: ["Diamond", "Gold", "Iron", "Coal"] },
        { name: "Biomes", color: "blue", why: "A biome is a whole region with its own weather, plants and mobs.",
          items: ["Desert", "Jungle", "Taiga", "Swamp"] },
        { name: "Scary mobs", color: "purple", why: "Hostile mobs that attack from a distance.",
          items: ["Witch", "Ghast", "Blaze", "Phantom"] },
      ],
    },
    {
      id: "12", name: "Dino Days", emoji: "🦕", tier: "medium",
      groups: [
        { name: "Dinosaurs", color: "yellow", why: "Real dinosaur names — they lived over 65 million years ago.",
          items: ["T-Rex", "Stegosaurus", "Triceratops", "Raptor"] },
        { name: "Fossil hunting", color: "green", why: "How we KNOW about dinosaurs: we dig up what they left behind.",
          items: ["Fossil", "Amber", "Dig", "Museum"] },
        { name: "Dino body parts", color: "blue", why: "Parts of a dinosaur's body.",
          items: ["Horns", "Claws", "Teeth", "Tail"] },
        { name: "Plant-eaters ate…", color: "purple", why: "Herbivores ate only plants — no meat at all.",
          items: ["Leaves", "Ferns", "Bark", "Seeds"] },
      ],
    },
    {
      id: "17", name: "Super Heroes", emoji: "🦸", tier: "medium",
      groups: [
        { name: "Superpowers", color: "yellow", why: "Amazing abilities an ordinary person doesn't have.",
          items: ["Flying", "Strength", "Speed", "Invisibility"] },
        { name: "Hero gear", color: "green", why: "Things a hero WEARS or carries.",
          items: ["Cape", "Mask", "Shield", "Boots"] },
        { name: "Secret hideouts", color: "blue", why: "Places a hero hides their secret base.",
          items: ["Cave", "Lair", "Tower", "Bunker"] },
        { name: "Save the day", color: "purple", why: "Verbs — action words for what a hero DOES.",
          items: ["Rescue", "Protect", "Defend", "Save"] },
      ],
    },
    {
      id: "18", name: "Garden Grow", emoji: "🌻", tier: "medium",
      groups: [
        { name: "Flowers", color: "yellow", why: "Flowers make seeds so new plants can grow.",
          items: ["Rose", "Tulip", "Daisy", "Lily"] },
        { name: "Vegetables", color: "green", why: "Vegetables are the parts of plants we eat that aren't fruit.",
          items: ["Carrot", "Pea", "Corn", "Bean"] },
        { name: "Under the soil", color: "blue", why: "Hidden underground, doing the work you can't see.",
          items: ["Root", "Seed", "Worm", "Bulb"] },
        { name: "Garden tools", color: "purple", why: "Tools a gardener holds in their hands.",
          items: ["Rake", "Hose", "Trowel", "Gloves"] },
      ],
    },
    {
      id: "19", name: "Music Makers", emoji: "🎸", tier: "medium",
      groups: [
        { name: "String instruments", color: "yellow", why: "Their sound comes from vibrating STRINGS.",
          items: ["Guitar", "Violin", "Harp", "Cello"] },
        { name: "You blow them", color: "green", why: "Wind instruments — your breath makes the air inside wobble.",
          items: ["Flute", "Trumpet", "Tuba", "Whistle"] },
        { name: "You hit them", color: "blue", why: "Percussion — you strike them to make a sound.",
          items: ["Drum", "Cymbal", "Bell", "Xylophone"] },
        { name: "Music words", color: "purple", why: "Not instruments at all — these are words ABOUT music.",
          items: ["Note", "Beat", "Song", "Tune"] },
      ],
    },
    {
      id: "20", name: "Word Twins", emoji: "🪞", tier: "medium",
      groups: [
        { name: "Means BIG", color: "yellow", why: "Synonyms — different words with almost the same meaning.",
          items: ["Enormous", "Huge", "Giant", "Massive"] },
        { name: "Means SMALL", color: "green", why: "All four are synonyms for little.",
          items: ["Tiny", "Little", "Mini", "Petite"] },
        { name: "Means HAPPY", color: "blue", why: "Different flavours of the same feeling: happy.",
          items: ["Glad", "Joyful", "Cheerful", "Merry"] },
        { name: "Means SCARED", color: "purple", why: "Synonyms for frightened — some stronger than others.",
          items: ["Afraid", "Nervous", "Terrified", "Spooked"] },
      ],
    },
    {
      id: "21", name: "Job Squad", emoji: "👩‍🚒", tier: "medium",
      groups: [
        { name: "Health helpers", color: "yellow", why: "They look after bodies — yours or your pet's.",
          items: ["Doctor", "Nurse", "Dentist", "Vet"] },
        { name: "Keep us safe", color: "green", why: "Emergency workers who come when something goes wrong.",
          items: ["Police", "Firefighter", "Lifeguard", "Paramedic"] },
        { name: "At school", color: "blue", why: "Grown-ups who work in a school.",
          items: ["Teacher", "Principal", "Coach", "Librarian"] },
        { name: "They make things", color: "purple", why: "They MAKE something with their hands every day.",
          items: ["Baker", "Builder", "Painter", "Potter"] },
      ],
    },
    {
      id: "22", name: "Camping Trip", emoji: "🏕️", tier: "medium",
      groups: [
        { name: "Pack your bag", color: "yellow", why: "Gear you bring FROM home.",
          items: ["Tent", "Lantern", "Compass", "Backpack"] },
        { name: "Around the campfire", color: "green", why: "What you see and smell at the fire.",
          items: ["Marshmallow", "Logs", "Sparks", "Smoke"] },
        { name: "Night creatures", color: "blue", why: "Nocturnal animals — they sleep by day and hunt at night.",
          items: ["Owl", "Bat", "Moth", "Firefly"] },
        { name: "In the night sky", color: "purple", why: "Things far, far above you in space.",
          items: ["Stars", "Moon", "Planets", "Comet"] },
      ],
    },
    {
      id: "23", name: "Colour Class", emoji: "🎨", tier: "medium",
      groups: [
        { name: "Warm colours", color: "yellow", why: "Warm colours remind us of fire and sunshine.",
          items: ["Red", "Orange", "Yellow", "Pink"] },
        { name: "Cool colours", color: "green", why: "Cool colours remind us of water, ice and leaves.",
          items: ["Blue", "Green", "Purple", "Teal"] },
        { name: "No-colour colours", color: "blue", why: "Black, white and grey are 'neutrals' — they have no hue at all.",
          items: ["Black", "White", "Grey", "Silver"] },
        { name: "Always green things", color: "purple", why: "These are THINGS, not colour words — and they're all green.",
          items: ["Grass", "Frog", "Pickle", "Leaf"] },
      ],
    },
    {
      id: "24", name: "Pokémon Types", emoji: "⚡", tier: "medium",
      groups: [
        { name: "Fire types", color: "yellow", why: "Fire types are strong against Grass — and weak to Water.",
          items: ["Charmander", "Vulpix", "Ponyta", "Flareon"] },
        { name: "Water types", color: "green", why: "Water beats Fire but loses to Electric and Grass.",
          items: ["Squirtle", "Psyduck", "Lapras", "Magikarp"] },
        { name: "Electric types", color: "blue", why: "Electric shocks Water types — but can't hurt Ground types at all.",
          items: ["Pikachu", "Raichu", "Jolteon", "Zapdos"] },
        { name: "Grass types", color: "purple", why: "Grass soaks up Water attacks but burns against Fire.",
          items: ["Bulbasaur", "Oddish", "Leafeon", "Tangela"] },
      ],
    },
    {
      id: "25", name: "Bluey & Friends", emoji: "🐾", tier: "medium",
      groups: [
        { name: "Heeler family", color: "yellow", why: "Mum, Dad and the two pups who live in the Brisbane house.",
          items: ["Bluey", "Bingo", "Bandit", "Chilli"] },
        { name: "Cousins & uncles", color: "green", why: "Bandit's brother Stripe, his wife Trixie, and their girls.",
          items: ["Muffin", "Socks", "Stripe", "Trixie"] },
        { name: "Bluey's school friends", color: "blue", why: "The pups from Bluey's class.",
          items: ["Honey", "Mackenzie", "Rusty", "Indy"] },
        { name: "Games they play", color: "purple", why: "Made-up games from famous Bluey episodes.",
          items: ["Keepy Uppy", "Grannies", "Shadowlands", "Sleepytime"] },
      ],
    },

    /* ---------------- 🔥 TRICKY (7+) ---------------- */
    {
      id: "7", name: "Story Stars", emoji: "📚", tier: "tricky",
      groups: [
        { name: "Fairy tales", color: "yellow", why: "Very old stories passed down for hundreds of years.",
          items: ["Cinderella", "Rapunzel", "Goldilocks", "Pinocchio"] },
        { name: "Roald Dahl books", color: "green", why: "Books by Roald Dahl, famous for nasty grown-ups and brave children.",
          items: ["Matilda", "The BFG", "The Twits", "The Witches"] },
        { name: "Dr. Seuss characters", color: "blue", why: "Dr. Seuss invented rhyming nonsense words and wild creatures.",
          items: ["Lorax", "Grinch", "Horton", "Sneetch"] },
        { name: "Harry Potter", color: "purple", why: "Students and staff at Hogwarts School.",
          items: ["Harry", "Hermione", "Ron", "Hagrid"] },
      ],
    },
    {
      id: "n8", name: "Around the World", emoji: "🌍", tier: "tricky",
      groups: [
        { name: "Countries", color: "yellow", why: "A country is a land with its own government and flag.",
          items: ["France", "Japan", "Brazil", "Kenya"] },
        { name: "Capital cities", color: "green", why: "A capital is the ONE city where a country's leaders work.",
          items: ["Paris", "Tokyo", "Cairo", "Ottawa"] },
        { name: "Oceans", color: "blue", why: "Earth's five great oceans — this is four of them.",
          items: ["Pacific", "Atlantic", "Indian", "Arctic"] },
        { name: "Continents", color: "purple", why: "A continent is a huge landmass holding many countries.",
          items: ["Africa", "Europe", "Asia", "Australia"] },
      ],
    },
    {
      id: "n9", name: "Space Cadet", emoji: "🚀", tier: "tricky",
      groups: [
        { name: "Rocky planets", color: "yellow", why: "The four inner planets have solid ground you could stand on.",
          items: ["Mercury", "Venus", "Earth", "Mars"] },
        { name: "Gas giants", color: "green", why: "Huge outer planets made of gas — no surface to land on.",
          items: ["Jupiter", "Saturn", "Uranus", "Neptune"] },
        { name: "Space travel", color: "blue", why: "What it takes to actually GET to space.",
          items: ["Rocket", "Astronaut", "Spacesuit", "Launch"] },
        { name: "Star words", color: "purple", why: "Words about stars: they group into galaxies, are born in nebulas and die in supernovas.",
          items: ["Galaxy", "Nebula", "Constellation", "Supernova"] },
      ],
    },
    {
      id: "n10", name: "Animal Classes", emoji: "🐸", tier: "tricky",
      groups: [
        { name: "Mammals", color: "yellow", why: "Mammals feed their babies milk — even whales and bats!",
          items: ["Whale", "Bat", "Dolphin", "Kangaroo"] },
        { name: "Reptiles", color: "green", why: "Reptiles have dry scales and are cold-blooded.",
          items: ["Snake", "Turtle", "Crocodile", "Lizard"] },
        { name: "Amphibians", color: "blue", why: "Amphibians start life in water with gills, then grow lungs.",
          items: ["Frog", "Toad", "Newt", "Salamander"] },
        { name: "Flightless birds", color: "purple", why: "They have feathers and lay eggs — but their wings can't lift them.",
          items: ["Penguin", "Ostrich", "Emu", "Kiwi"] },
      ],
    },
    {
      id: "n11", name: "Maths Class", emoji: "➗", tier: "tricky",
      groups: [
        { name: "Straight-sided shapes", color: "yellow", why: "Polygons: 3, 4, 5 and 6 straight sides.",
          items: ["Triangle", "Square", "Pentagon", "Hexagon"] },
        { name: "Operations", color: "green", why: "The four things you DO to numbers.",
          items: ["Add", "Subtract", "Multiply", "Divide"] },
        { name: "Multiples of five", color: "blue", why: "Count by fives: 5, 10, 15, 20 — they all end in 5 or 0.",
          items: ["Five", "Ten", "Fifteen", "Twenty"] },
        { name: "Units of measure", color: "purple", why: "Units tell you HOW MUCH: length, liquid, mass and time.",
          items: ["Metre", "Litre", "Gram", "Second"] },
      ],
    },
    {
      id: "n12", name: "Word Wizard", emoji: "🪄", tier: "tricky",
      groups: [
        { name: "Nouns", color: "yellow", why: "A noun is a person, place or thing.",
          items: ["Castle", "River", "Teacher", "Sandwich"] },
        { name: "Verbs", color: "green", why: "A verb is an action — something you DO.",
          items: ["Sprint", "Whisper", "Juggle", "Bake"] },
        { name: "Adjectives", color: "blue", why: "An adjective describes a noun.",
          items: ["Fluffy", "Ancient", "Slippery", "Brave"] },
        { name: "Adverbs", color: "purple", why: "Adverbs tell you HOW — most of them end in -ly.",
          items: ["Quickly", "Softly", "Rarely", "Boldly"] },
      ],
    },
    {
      id: "n13", name: "Body Systems", emoji: "🫀", tier: "tricky",
      groups: [
        { name: "Skeleton", color: "yellow", why: "Bones! An adult has 206 of them.",
          items: ["Skull", "Ribs", "Spine", "Femur"] },
        { name: "Blood & heart", color: "green", why: "The circulatory system pumps blood everywhere in about a minute.",
          items: ["Heart", "Artery", "Vein", "Pulse"] },
        { name: "Breathing", color: "blue", why: "The respiratory system swaps oxygen in for carbon dioxide out.",
          items: ["Lungs", "Windpipe", "Diaphragm", "Oxygen"] },
        { name: "The five senses", color: "purple", why: "Your senses send messages to your brain.",
          items: ["Sight", "Hearing", "Smell", "Taste"] },
      ],
    },
    {
      id: "n14", name: "Weather Science", emoji: "⛈️", tier: "tricky",
      groups: [
        { name: "Cloud types", color: "yellow", why: "Scientists name clouds by shape and height: puffy, wispy, flat or rainy.",
          items: ["Cumulus", "Cirrus", "Stratus", "Nimbus"] },
        { name: "Storm words", color: "green", why: "What a big storm throws at you.",
          items: ["Lightning", "Thunder", "Hail", "Gale"] },
        { name: "The water cycle", color: "blue", why: "Water goes up, cools, falls and gathers — over and over, forever.",
          items: ["Evaporation", "Condensation", "Precipitation", "Collection"] },
        { name: "Weather instruments", color: "purple", why: "Tools that MEASURE weather: heat, air pressure, rain and wind.",
          items: ["Thermometer", "Barometer", "Rain gauge", "Anemometer"] },
      ],
    },
    {
      id: "n15", name: "States of Matter", emoji: "🧊", tier: "tricky",
      groups: [
        { name: "Solids", color: "yellow", why: "A solid keeps its own shape — its particles are locked together.",
          items: ["Ice", "Rock", "Wood", "Metal"] },
        { name: "Liquids", color: "green", why: "A liquid takes the shape of its container and can be poured.",
          items: ["Water", "Milk", "Oil", "Juice"] },
        { name: "Gases", color: "blue", why: "A gas spreads out to fill any space it's in. Steam is water as a gas!",
          items: ["Oxygen", "Steam", "Helium", "Smoke"] },
        { name: "Changes of state", color: "purple", why: "Heat or cool something and it switches state — no new stuff is made.",
          items: ["Melting", "Freezing", "Boiling", "Condensing"] },
      ],
    },
    {
      id: "n16", name: "Ancient Egypt", emoji: "🔺", tier: "tricky",
      groups: [
        { name: "Egyptian wonders", color: "yellow", why: "Things the Egyptians built or made, still standing 4,000 years on.",
          items: ["Pyramid", "Sphinx", "Mummy", "Obelisk"] },
        { name: "Egyptian gods", color: "green", why: "Egyptians worshipped many gods, often with animal heads.",
          items: ["Ra", "Anubis", "Osiris", "Isis"] },
        { name: "The River Nile", color: "blue", why: "The Nile's yearly flood made the desert soil rich enough to farm.",
          items: ["Delta", "Flood", "Reeds", "Crocodile"] },
        { name: "Egyptian writing", color: "purple", why: "Hieroglyphs are picture-writing, copied out by trained scribes.",
          items: ["Hieroglyphs", "Scribe", "Scroll", "Ink"] },
      ],
    },

    /* ---------------- 🎓 GROWN-UP (Mum) ---------------- */
    {
      id: "n17", name: "Compound Chaos", emoji: "🧩", tier: "expert",
      groups: [
        { name: "___ BOARD", color: "yellow", why: "Keyboard, skateboard, surfboard, chessboard.",
          items: ["Key", "Skate", "Surf", "Chess"] },
        { name: "___ BERRY", color: "green", why: "Strawberry, raspberry, cranberry, blueberry.",
          items: ["Straw", "Rasp", "Cran", "Blue"] },
        { name: "___ FLY", color: "blue", why: "Dragonfly, horsefly, housefly, mayfly — and not one of them is a true fly's cousin.",
          items: ["Dragon", "Horse", "House", "May"] },
        { name: "___ BALL", color: "purple", why: "Cannonball, meatball, eyeball, oddball.",
          items: ["Cannon", "Meat", "Eye", "Odd"] },
      ],
    },
    {
      id: "n18", name: "Grown-Up Trivia", emoji: "🎓", tier: "expert",
      groups: [
        { name: "Shakespeare plays", color: "yellow", why: "Four of Shakespeare's tragedies and romances.",
          items: ["Hamlet", "Macbeth", "Othello", "Tempest"] },
        { name: "Greek gods", color: "green", why: "Olympians — the GREEK names, not their Roman copies.",
          items: ["Zeus", "Hera", "Apollo", "Athena"] },
        { name: "Roman gods", color: "blue", why: "The Roman gods the planets were named after.",
          items: ["Mars", "Venus", "Mercury", "Neptune"] },
        { name: "Famous rivers", color: "purple", why: "Four of the world's best-known rivers.",
          items: ["Nile", "Amazon", "Danube", "Thames"] },
      ],
    },
    {
      id: "n19", name: "Nature's Fine Print", emoji: "🍃", tier: "expert",
      groups: [
        { name: "Collective nouns", color: "yellow", why: "A pride of lions, a murder of crows, a gaggle of geese, a pod of whales.",
          items: ["Pride", "Murder", "Gaggle", "Pod"] },
        { name: "Baby animals", color: "green", why: "A joey (kangaroo), cygnet (swan), kit (fox) and fawn (deer).",
          items: ["Joey", "Cygnet", "Kit", "Fawn"] },
        { name: "Animal homes", color: "blue", why: "A warren (rabbits), sett (badgers), lodge (beavers), hive (bees).",
          items: ["Warren", "Sett", "Lodge", "Hive"] },
        { name: "Male animals", color: "purple", why: "A buck (rabbit), drake (duck), ram (sheep), stag (deer).",
          items: ["Buck", "Drake", "Ram", "Stag"] },
      ],
    },
    {
      id: "n20", name: "Tricky Trivia", emoji: "🧠", tier: "expert",
      groups: [
        { name: "Chemical elements", color: "yellow", why: "All four are noble-ish elements on the periodic table.",
          items: ["Argon", "Cobalt", "Krypton", "Radon"] },
        { name: "Currencies", color: "green", why: "Money used in Japan, India, Mexico and Sweden.",
          items: ["Yen", "Rupee", "Peso", "Krona"] },
        { name: "Musical terms", color: "blue", why: "Italian words written on sheet music to tell you how to play.",
          items: ["Allegro", "Forte", "Tempo", "Staccato"] },
        { name: "Fabrics", color: "purple", why: "Cloths woven from cotton, silk, flax and more.",
          items: ["Denim", "Velvet", "Linen", "Satin"] },
      ],
    },
    {
      id: "n21", name: "Two Meanings", emoji: "↔️", tier: "expert",
      groups: [
        { name: "Means TO LEAVE", color: "yellow", why: "Synonyms for departing.",
          items: ["Depart", "Exit", "Vacate", "Withdraw"] },
        { name: "Means TO HURRY", color: "green", why: "Synonyms for moving fast.",
          items: ["Dash", "Bolt", "Sprint", "Scurry"] },
        { name: "Fasteners", color: "blue", why: "Little bits of metal that hold things together.",
          items: ["Clip", "Screw", "Rivet", "Staple"] },
        { name: "Card games", color: "purple", why: "Four games played with a deck of cards.",
          items: ["Bridge", "Rummy", "Whist", "Canasta"] },
      ],
    },
    /* ===== New collection (append only to keep picker order stable) ===== */
    {
      id: "tot01", name: "The Royal Parade", emoji: "👑", tier: "tot",
      groups: [
        { name: "On your head", color: "yellow", why: "Can you balance a crown on your head like a queen?",
          items: ["Crown", "Cap", "Sun hat", "Top hat"], icons: ["👑", "🧢", "👒", "🎩"] },
        { name: "On your feet", color: "green", why: "Trainers often have laces. Sandals can have straps.",
          items: ["Boot", "Trainer", "Sandal", "High heel"], icons: ["👢", "👟", "👡", "👠"] },
        { name: "Flowers", color: "blue", why: "Look for petals around the middle of each flower.",
          items: ["Rose", "Tulip", "Hibiscus", "Sunflower"], icons: ["🌹", "🌷", "🌺", "🌻"] },
        { name: "Birds", color: "purple", why: "Look closely. Each bird has a beak and feathers.",
          items: ["Parrot", "Duck", "Owl", "Penguin"], icons: ["🦜", "🦆", "🦉", "🐧"] },
      ],
    },
    {
      id: "tot02", name: "Birthday Band", emoji: "🥁", tier: "tot",
      groups: [
        { name: "Make music", color: "yellow", why: "Tap the drum or blow into the trumpet to start the band.",
          items: ["Drum", "Guitar", "Violin", "Trumpet"], icons: ["🥁", "🎸", "🎻", "🎺"] },
        { name: "Sweet treats", color: "green", why: "Can you spot the treat with a hole in the middle?",
          items: ["Cupcake", "Doughnut", "Cookie", "Cake"], icons: ["🧁", "🍩", "🍪", "🎂"] },
        { name: "Toys", color: "blue", why: "A yo-yo rolls back up its string. A kite flies at the end of one!",
          items: ["Teddy", "Yo-yo", "Puzzle", "Kite"], icons: ["🧸", "🪀", "🧩", "🪁"] },
        { name: "Hand signs", color: "purple", why: "Your hands can talk! Wave hello or give a thumbs up.",
          items: ["Wave", "Thumb up", "Point", "Peace"], icons: ["👋", "👍", "👆", "✌️"] },
      ],
    },
    {
      id: "tot03", name: "Out at Sea", emoji: "⛵", tier: "tot",
      groups: [
        { name: "Boats and ships", color: "yellow", why: "These take us across the water. A canoe needs a paddle.",
          items: ["Canoe", "Sailboat", "Ship", "Speedboat"], icons: ["🛶", "⛵", "🚢", "🚤"] },
        { name: "With fins", color: "green", why: "They use fins to steer as they swim.",
          items: ["Shark", "Fish", "Dolphin", "Puffer"], icons: ["🦈", "🐟", "🐬", "🐡"] },
        { name: "Juicy fruit", color: "blue", why: "Slice one open and give it a squeeze. Watch out for squirts!",
          items: ["Lemon", "Orange", "Peach", "Melon"], icons: ["🍋", "🍊", "🍑", "🍉"] },
        { name: "Weather", color: "purple", why: "Look up to see if you need your umbrella today.",
          items: ["Rain", "Sun", "Cloud", "Twister"], icons: ["🌧️", "☀️", "☁️", "🌪️"] },
      ],
    },
    {
      id: "tot04", name: "Spot the Shape", emoji: "🟣", tier: "tot",
      groups: [
        { name: "Circles", color: "yellow", why: "Trace a circle with your finger. No corners!",
          items: ["Red dot", "Blue dot", "Purple dot", "Gold dot"], icons: ["🔴", "🔵", "🟣", "🟡"] },
        { name: "Squares", color: "green", why: "A square has four straight sides all the same length.",
          items: ["Brown box", "White box", "Green box", "Black box"], icons: ["🟫", "⬜", "🟩", "⬛"] },
        { name: "Hearts", color: "blue", why: "Find the two bumps at the top and the point at the bottom.",
          items: ["Red heart", "Blue heart", "Pink heart", "Gold heart"], icons: ["❤️", "💙", "💖", "💛"] },
        { name: "Numbers", color: "purple", why: "Count past four with me. Five, six, seven, eight!",
          items: ["Five", "Six", "Seven", "Eight"], icons: ["5️⃣", "6️⃣", "7️⃣", "8️⃣"] },
      ],
    },
    {
      id: "tot05", name: "Little Gardeners", emoji: "🌱", tier: "tot",
      groups: [
        { name: "Leaves", color: "yellow", why: "Leaves can change colour before they fall from a tree.",
          items: ["Clover", "Sprig", "Maple", "Leaf"], icons: ["🍀", "🌿", "🍁", "🍃"] },
        { name: "Insects", color: "green", why: "Count the legs on a little ant. It has six!",
          items: ["Bee", "Ant", "Ladybug", "Cricket"], icons: ["🐝", "🐜", "🐞", "🦗"] },
        { name: "Veggies", color: "blue", why: "Carrots grow down in the soil. Corn grows up on a tall stalk.",
          items: ["Carrot", "Broccoli", "Corn", "Onion"], icons: ["🥕", "🥦", "🌽", "🧅"] },
        { name: "Tools", color: "purple", why: "A hammer taps nails in. A wrench turns nuts and bolts.",
          items: ["Hammer", "Saw", "Wrench", "Axe"], icons: ["🔨", "🪚", "🔧", "🪓"] },
      ],
    },
    {
      id: "tot06", name: "Park Playdate", emoji: "⚽", tier: "tot",
      groups: [
        { name: "Faces", color: "yellow", why: "Show me how your face looks when you feel sleepy.",
          items: ["Happy", "Sad", "Angry", "Sleepy"], icons: ["😀", "😢", "😠", "😴"] },
        { name: "Wheels on the road", color: "green", why: "Look for the wheels that turn to take you places.",
          items: ["Taxi", "Bus", "Car", "Truck"], icons: ["🚕", "🚌", "🚗", "🚚"] },
        { name: "Sports balls", color: "blue", why: "Roll a ball along the ground. Its curved sides help it roll.",
          items: ["Soccer", "Tennis", "Baseball", "Basketball"], icons: ["⚽", "🎾", "⚾", "🏀"] },
        { name: "Drinks", color: "purple", why: "After a run in the park, take a sip from your cup.",
          items: ["Milk", "Juice", "Tea", "Soda"], icons: ["🥛", "🧃", "🍵", "🥤"] },
      ],
    },
    {
      id: "tot07", name: "A Walk in the Woods", emoji: "🐻", tier: "tot",
      groups: [
        { name: "Furry faces", color: "yellow", why: "Look at the ears. A rabbit has long ones and a bear has little round ones.",
          items: ["Bear", "Fox", "Rabbit", "Wolf"], icons: ["🐻", "🦊", "🐰", "🐺"] },
        { name: "Trees", color: "green", why: "A trunk holds up each tree. Look at all those different tops!",
          items: ["Pine", "Palm", "Leafy", "Festive"], icons: ["🌲", "🌴", "🌳", "🎄"] },
        { name: "Places to stay", color: "blue", why: "Each one has a roof over your head while you sleep.",
          items: ["Tent", "House", "Hut", "Hotel"], icons: ["⛺", "🏠", "🛖", "🏨"] },
        { name: "Fruit basket", color: "purple", why: "Each of these fruits grows on a tree.",
          items: ["Pear", "Apple", "Cherries", "Mango"], icons: ["🍐", "🍎", "🍒", "🥭"] },
      ],
    },
    {
      id: "tot08", name: "Snow Day", emoji: "☃️", tier: "tot",
      groups: [
        { name: "Snow and ice", color: "yellow", why: "A snowflake is made of tiny bits of ice. They melt into water.",
          items: ["Ice", "Snowman", "Snow", "Flake"], icons: ["🧊", "⛄", "🌨️", "❄️"] },
        { name: "Wrap up warm", color: "green", why: "Cover your neck with a scarf and your hands with gloves.",
          items: ["Scarf", "Gloves", "Coat", "Socks"], icons: ["🧣", "🧤", "🧥", "🧦"] },
        { name: "Hot food", color: "blue", why: "Let these cool down before you take a bite!",
          items: ["Soup", "Stew", "Pizza", "Noodles"], icons: ["🥣", "🍲", "🍕", "🍜"] },
        { name: "Furniture", color: "purple", why: "Find a comfy place to sit or lie down indoors.",
          items: ["Bed", "Sofa", "Chair", "Seat"], icons: ["🛏️", "🛋️", "🪑", "💺"] },
      ],
    },
    {
      id: "tot09", name: "Once Upon a Time", emoji: "🦄", tier: "tot",
      groups: [
        { name: "Magic friends", color: "yellow", why: "These creatures live in make-believe stories.",
          items: ["Unicorn", "Dragon", "Fairy", "Mermaid"], icons: ["🦄", "🐉", "🧚", "🧜‍♀️"] },
        { name: "Books", color: "green", why: "Open a cover to find the pages of a story.",
          items: ["Red book", "Blue book", "Green book", "Notebook"], icons: ["📕", "📘", "📗", "📓"] },
        { name: "Writing tools", color: "blue", why: "Make marks on paper to tell your own story.",
          items: ["Pencil", "Crayon", "Pen", "Brush"], icons: ["✏️", "🖍️", "🖊️", "🖌️"] },
        { name: "Lights", color: "purple", why: "These light up a dark room so you can read.",
          items: ["Candle", "Bulb", "Torch", "Lantern"], icons: ["🕯️", "💡", "🔦", "🏮"] },
      ],
    },
    {
      id: "tot10", name: "Off to Work", emoji: "👩‍🍳", tier: "tot",
      groups: [
        { name: "People at work", color: "yellow", why: "Can you find the cook in a tall white hat?",
          items: ["Cook", "Farmer", "Medic", "Artist"], icons: ["👩‍🍳", "👨‍🌾", "👩‍⚕️", "👨‍🎨"] },
        { name: "Things to ride", color: "green", why: "You can push these along with your own feet.",
          items: ["Bike", "Scooter", "Skates", "Board"], icons: ["🚲", "🛴", "🛼", "🛹"] },
        { name: "Fruit stall", color: "blue", why: "Peel a banana to find the soft fruit inside.",
          items: ["Banana", "Kiwi", "Grapes", "Berry"], icons: ["🍌", "🥝", "🍇", "🍓"] },
        { name: "Keep in touch", color: "purple", why: "We send each other words by phone or by post.",
          items: ["Phone", "Letter", "Mailbox", "Mobile"], icons: ["☎️", "✉️", "📬", "📱"] },
      ],
    },
    {
      id: "tot11", name: "Splish Splash", emoji: "🛁", tier: "tot",
      groups: [
        { name: "In the sea", color: "yellow", why: "These sea creatures all have lots of legs or arms.",
          items: ["Crab", "Lobster", "Squid", "Octopus"], icons: ["🦀", "🦞", "🦑", "🐙"] },
        { name: "Bath time", color: "green", why: "Wash with soap, then rinse the bubbles away.",
          items: ["Bath", "Shower", "Soap", "Sponge"], icons: ["🛁", "🚿", "🧼", "🧽"] },
        { name: "Clothes", color: "blue", why: "Pull on clean clothes after a bath.",
          items: ["Dress", "Shirt", "Jeans", "Shorts"], icons: ["👗", "👕", "👖", "🩳"] },
        { name: "Furry friends", color: "purple", why: "Find the whiskers on a cat. Can you wiggle your nose like a mouse?",
          items: ["Cat", "Dog", "Mouse", "Hamster"], icons: ["🐱", "🐶", "🐭", "🐹"] },
      ],
    },
    {
      id: "tot12", name: "A Trip to Saturn", emoji: "🪐", tier: "tot",
      groups: [
        { name: "Up in space", color: "yellow", why: "The Moon goes around Earth. Saturn has rings of rock and ice.",
          items: ["Moon", "Earth", "Star", "Saturn"], icons: ["🌙", "🌎", "⭐", "🪐"] },
        { name: "Make music", color: "green", why: "Press a piano key or pluck a banjo string to make a note.",
          items: ["Piano", "Sax", "Drum", "Banjo"], icons: ["🎹", "🎷", "🥁", "🪕"] },
        { name: "Clocks", color: "blue", why: "The long hand points up. The short hand tells us the hour.",
          items: ["One", "Two", "Three", "Six"], icons: ["🕐", "🕑", "🕒", "🕕"] },
        { name: "Things we ride", color: "purple", why: "A tractor can pull a heavy load. A train pulls a line of carriages.",
          items: ["Train", "Tractor", "Van", "Taxi"], icons: ["🚂", "🚜", "🚐", "🚕"] },
      ],
    },
    {
      id: "easy01", name: "Secret Sums", emoji: "➕", tier: "easy",
      groups: [
        { name: "Makes 2", color: "yellow", why: "Start at the first number. Hop forward for plus and back for minus.",
          items: ["1 + 1", "2 + 0", "4 − 2", "3 − 1"] },
        { name: "Makes 5", color: "green", why: "Hold up one hand. Each of these answers matches your five fingers.",
          items: ["2 + 3", "4 + 1", "7 − 2", "6 − 1"] },
        { name: "Makes 8", color: "blue", why: "Double four is eight. Five and three more gets you there too!",
          items: ["4 + 4", "5 + 3", "9 − 1", "10 − 2"] },
        { name: "Makes 10", color: "purple", why: "Pairs like six and four that add up to ten are called friends of ten.",
          items: ["6 + 4", "5 + 5", "8 + 2", "7 + 3"] },
      ],
    },
    {
      id: "easy02", name: "Rhyme & Shine", emoji: "🎤", tier: "easy",
      groups: [
        { name: "Rhymes with HEN", color: "yellow", why: "Change the first sound in HEN to a P. Now you have PEN!",
          items: ["Den", "Men", "Pen", "Ten"] },
        { name: "Rhymes with BUG", color: "green", why: "Say the words slowly. Can you hear the same UG sound at the end?",
          items: ["Hug", "Jug", "Mug", "Rug"] },
        { name: "Rhymes with TOP", color: "blue", why: "Try saying all four to the beat of a drum. They all end in OP.",
          items: ["Hop", "Mop", "Pop", "Stop"] },
        { name: "Rhymes with FIN", color: "purple", why: "Keep the IN sound and swap the first sound to make a new word.",
          items: ["Pin", "Tin", "Win", "Chin"] },
      ],
    },
    {
      id: "easy03", name: "Animal Chatter", emoji: "🐣", tier: "easy",
      groups: [
        { name: "Animal sounds", color: "yellow", why: "A duck quacks, a pig oinks, a cow moos and a cat meows.",
          items: ["Quack", "Oink", "Moo", "Meow"] },
        { name: "Animal homes", color: "green", why: "A bird builds a nest. A rabbit digs a hole called a burrow.",
          items: ["Nest", "Hive", "Burrow", "Den"] },
        { name: "Baby animals", color: "blue", why: "A calf grows into a cow or a bull. A foal grows into a horse.",
          items: ["Puppy", "Calf", "Foal", "Lamb"] },
        { name: "Body parts", color: "purple", why: "A bird uses a beak to peck. A fish uses fins to steer.",
          items: ["Paw", "Beak", "Fin", "Wing"] },
      ],
    },
    {
      id: "easy04", name: "Sense Detectives", emoji: "🔎", tier: "easy",
      groups: [
        { name: "Sounds", color: "yellow", why: "Say these aloud. Each word sounds like the noise it names!",
          items: ["Buzz", "Hiss", "Clang", "Ding"] },
        { name: "Feels to the touch", color: "green", why: "Try sliding a finger over a bumpy rock and a smooth one.",
          items: ["Bumpy", "Smooth", "Sticky", "Fluffy"] },
        { name: "Colours", color: "blue", why: "Look for these colours in a rainbow. Which one is on the outside?",
          items: ["Red", "Blue", "Yellow", "Violet"] },
        { name: "Shapes", color: "purple", why: "Look around the room. Can you find a shape with four equal sides?",
          items: ["Square", "Circle", "Triangle", "Oval"] },
      ],
    },
    {
      id: "easy05", name: "Picnic Basket", emoji: "🧺", tier: "easy",
      groups: [
        { name: "Breads", color: "yellow", why: "Bakers shape dough into rings, rolls and even little pockets called pitas.",
          items: ["Bagel", "Loaf", "Bun", "Pita"] },
        { name: "Crunchy veggies", color: "green", why: "Try these raw and listen to the crunch when you bite down.",
          items: ["Carrot", "Celery", "Radish", "Snap pea"] },
        { name: "Set the table", color: "blue", why: "Put a napkin beside a plate. Where do the fork and spoon go?",
          items: ["Fork", "Spoon", "Plate", "Napkin"] },
        { name: "In the sky", color: "purple", why: "Look up from your picnic. A breeze can lift a kite and carry a cloud.",
          items: ["Kite", "Plane", "Cloud", "Sun"] },
      ],
    },
    {
      id: "easy06", name: "A Seed's Journey", emoji: "🌱", tier: "easy",
      groups: [
        { name: "Parts of a plant", color: "yellow", why: "Roots drink up water and the stem carries it to the leaves.",
          items: ["Root", "Stem", "Leaf", "Flower"] },
        { name: "Garden tools", color: "green", why: "A spade digs a hole. A rake smooths the soil around it.",
          items: ["Spade", "Rake", "Hose", "Trowel"] },
        { name: "Tree names", color: "blue", why: "An acorn is the seed of an oak. Can you spot one on the ground?",
          items: ["Oak", "Pine", "Maple", "Birch"] },
        { name: "Garden visitors", color: "purple", why: "These little animals can hide under a leaf or along a garden path.",
          items: ["Snail", "Ant", "Worm", "Slug"] },
      ],
    },
    {
      id: "easy07", name: "Wheel Workshop", emoji: "🚲", tier: "easy",
      groups: [
        { name: "On a bike", color: "yellow", why: "The pedals turn the chain, which turns the back wheel.",
          items: ["Pedal", "Chain", "Saddle", "Spoke"] },
        { name: "Where to ride", color: "green", why: "Trains follow a track and planes take off from a runway.",
          items: ["Road", "Track", "Runway", "River"] },
        { name: "Who steers?", color: "blue", why: "Each of these people steers something that moves.",
          items: ["Pilot", "Captain", "Driver", "Rider"] },
        { name: "How fast?", color: "purple", why: "You can go fast on a bike. Can you go as slow as a snail?",
          items: ["Fast", "Slow", "Quick", "Speedy"] },
      ],
    },
    {
      id: "easy08", name: "Where Is It?", emoji: "🗺️", tier: "easy",
      groups: [
        { name: "Position words", color: "yellow", why: "Hide a toy under a cup. Then put it behind the cup!",
          items: ["Under", "Behind", "Inside", "Above"] },
        { name: "Counting words", color: "green", why: "Count in order and touch one thing for each number word you say.",
          items: ["One", "Three", "Five", "Seven"] },
        { name: "Question words", color: "blue", why: "Who asks about a person. Where asks about a place.",
          items: ["Who", "Where", "Why", "What"] },
        { name: "People in a family", color: "purple", why: "A parent's sister is an aunt and a parent's brother is an uncle.",
          items: ["Mum", "Dad", "Aunt", "Uncle"] },
      ],
    },
    {
      id: "easy09", name: "Barnyard Buddies", emoji: "🐴", tier: "easy",
      groups: [
        { name: "At the stable", color: "yellow", why: "A horse wears a saddle on its back and a bridle on its head.",
          items: ["Horse", "Pony", "Saddle", "Bridle"] },
        { name: "At the henhouse", color: "green", why: "A hen may lay an egg. A chick can peck its way out of the shell.",
          items: ["Hen", "Rooster", "Chick", "Egg"] },
        { name: "From milk", color: "blue", why: "We can churn cream to make butter and turn milk into cheese.",
          items: ["Butter", "Cream", "Cheese", "Yogurt"] },
        { name: "From the orchard", color: "purple", why: "An orchard is a place where people grow fruit trees.",
          items: ["Peach", "Apple", "Plum", "Pear"] },
      ],
    },
    {
      id: "easy10", name: "Calendar Club", emoji: "📅", tier: "easy",
      groups: [
        { name: "Days of the week", color: "yellow", why: "A week has seven days. Can you name the three missing ones?",
          items: ["Monday", "Tuesday", "Friday", "Sunday"] },
        { name: "Months", color: "green", why: "A year has twelve months. Which one has your birthday?",
          items: ["March", "May", "June", "July"] },
        { name: "Times of day", color: "blue", why: "The Sun comes up at dawn. At noon the clock reads twelve.",
          items: ["Dawn", "Noon", "Dusk", "Midnight"] },
        { name: "Lengths of time", color: "purple", why: "Sixty seconds make a minute. Sixty minutes make an hour.",
          items: ["Second", "Minute", "Hour", "Year"] },
      ],
    },
    {
      id: "easy11", name: "Spot the Tens", emoji: "🔢", tier: "easy",
      groups: [
        { name: "Teen numbers", color: "yellow", why: "These have one group of ten. The last digit tells you how many ones are left.",
          items: ["12", "14", "17", "19"] },
        { name: "In the twenties", color: "green", why: "Two groups of ten make twenty. Add three ones and you get 23.",
          items: ["21", "23", "26", "28"] },
        { name: "In the thirties", color: "blue", why: "Look for a 3 in the tens place. It stands for three groups of ten.",
          items: ["30", "32", "35", "38"] },
        { name: "In the forties", color: "purple", why: "The 4 on the left means forty. A 4 on the right means four more.",
          items: ["41", "44", "46", "49"] },
      ],
    },
    {
      id: "easy12", name: "Treasure Island", emoji: "🏝️", tier: "easy",
      groups: [
        { name: "Parts of a ship", color: "yellow", why: "A mast holds up the sail. An anchor helps the ship stay put.",
          items: ["Mast", "Sail", "Deck", "Anchor"] },
        { name: "Inside a treasure chest", color: "green", why: "Gold coins and jewels sparkle when light hits them.",
          items: ["Coin", "Ruby", "Gold", "Emerald"] },
        { name: "On the beach", color: "blue", why: "Waves leave lines of shells and smooth pebbles on the sand.",
          items: ["Sand", "Pebble", "Shell", "Dune"] },
        { name: "Ocean swimmers", color: "purple", why: "A whale and a dolphin come up for air. A shark breathes through gills.",
          items: ["Whale", "Shark", "Dolphin", "Tuna"] },
      ],
    },
    {
      id: "easy13", name: "Build a Town", emoji: "🏗️", tier: "easy",
      groups: [
        { name: "Building materials", color: "yellow", why: "Builders can stack bricks to make walls and use glass for windows.",
          items: ["Brick", "Wood", "Stone", "Glass"] },
        { name: "Machines on a building site", color: "green", why: "A digger scoops up soil. A crane lifts heavy loads high in the air.",
          items: ["Crane", "Digger", "Mixer", "Dozer"] },
        { name: "Parts of a house", color: "blue", why: "A roof keeps out the rain and a window lets in light.",
          items: ["Roof", "Floor", "Door", "Window"] },
        { name: "People at work", color: "purple", why: "A plumber fits pipes and a painter adds colour to the walls.",
          items: ["Builder", "Plumber", "Painter", "Roofer"] },
      ],
    },
    {
      id: "easy14", name: "Storybook Lane", emoji: "📚", tier: "easy",
      groups: [
        { name: "Three little pigs", color: "yellow", why: "Each pig builds a house. Which one can stand up to the wolf?",
          items: ["Straw", "Sticks", "Bricks", "Wolf"] },
        { name: "Three bears", color: "green", why: "Someone tastes the porridge, sits on a chair and lies on a bed!",
          items: ["Bears", "Porridge", "Chair", "Bed"] },
        { name: "Cinderella", color: "blue", why: "A pumpkin turns into a coach and a glass slipper gets left behind.",
          items: ["Pumpkin", "Coach", "Slipper", "Ball"] },
        { name: "Jack's adventure", color: "purple", why: "Jack trades a cow for beans. A giant lives up above the clouds.",
          items: ["Cow", "Beans", "Giant", "Harp"] },
      ],
    },
    {
      id: "easy15", name: "Two Letters, One Sound", emoji: "🔠", tier: "easy",
      groups: [
        { name: "Starts with SH", color: "yellow", why: "Put S and H together to make the quiet sound in SHH.",
          items: ["Ship", "Shop", "Shut", "Shell"] },
        { name: "Starts with CH", color: "green", why: "Hear the first sound of CHOO CHOO? These words start with it too.",
          items: ["Chip", "Chat", "Chop", "Cheek"] },
        { name: "Starts with TH", color: "blue", why: "Let the tip of your tongue peek out between your teeth for TH.",
          items: ["Thin", "Thick", "Thorn", "Thumb"] },
        { name: "Starts with WH", color: "purple", why: "WH at the start of these words can sound just like W.",
          items: ["Wheel", "Whale", "Whip", "Whisk"] },
      ],
    },
    {
      id: "easy16", name: "Move to the Beat", emoji: "💃", tier: "easy",
      groups: [
        { name: "Ways to move your feet", color: "yellow", why: "A hop starts and ends on one foot. Can you try it on your other foot?",
          items: ["Hop", "Step", "Skip", "Stomp"] },
        { name: "Things you wear on your feet", color: "green", why: "Dancers wear special shoes for ballet. What do you wear for a walk?",
          items: ["Socks", "Boots", "Shoes", "Sandals"] },
        { name: "Musical instruments", color: "blue", why: "Bang the drum to give the dancers a beat to follow.",
          items: ["Drum", "Flute", "Piano", "Harp"] },
        { name: "Words for directions", color: "purple", why: "Face the front. Take a step to the left, then a step to the right.",
          items: ["Left", "Right", "Back", "Front"] },
      ],
    },
    {
      id: "easy17", name: "Craft Corner", emoji: "✂️", tier: "easy",
      groups: [
        { name: "Make a mark", color: "yellow", why: "Dip a brush in paint or draw a line with a crayon.",
          items: ["Marker", "Pencil", "Brush", "Crayon"] },
        { name: "Hold things together", color: "green", why: "Glue and tape stick pieces together. A clip can pinch them together.",
          items: ["Tape", "Glue", "Clip", "Staple"] },
        { name: "Art actions", color: "blue", why: "Try a paper fan. Fold the paper one way, then fold it back the other way.",
          items: ["Cut", "Fold", "Tear", "Roll"] },
        { name: "Patterns", color: "purple", why: "A pattern repeats. Try drawing a row of zigzags or little dots.",
          items: ["Stripes", "Dots", "Checks", "Zigzags"] },
      ],
    },
    {
      id: "easy18", name: "Word Train", emoji: "🚂", tier: "easy",
      groups: [
        { name: "Ends in BALL", color: "yellow", why: "A snowball is a ball made of snow. What is a meatball made of?",
          items: ["Snowball", "Meatball", "Football", "Baseball"] },
        { name: "Ends in DAY", color: "green", why: "Find DAY at the end of a special day and three days of the week.",
          items: ["Birthday", "Friday", "Monday", "Saturday"] },
        { name: "Ends in FISH", color: "blue", why: "Look for FISH at the end. A starfish is really a sea star!",
          items: ["Goldfish", "Starfish", "Catfish", "Sunfish"] },
        { name: "Ends in ROOM", color: "purple", why: "The word BED tells us what we might find in a bedroom.",
          items: ["Bedroom", "Bathroom", "Playroom", "Mudroom"] },
      ],
    },

    /* ---------- MEDIUM ---------- */
    {
      id: "medium01", name: "Special Delivery", emoji: "📫", tier: "medium",
      groups: [
        { name: "In the post", color: "yellow", why: "A stamp pays for a letter to travel to the address on the envelope.",
          items: ["Stamp", "Envelope", "Address", "Postcard"] },
        { name: "At the bakery", color: "green", why: "These start as dough. A baker twists a pretzel before baking it.",
          items: ["Loaf", "Bagel", "Baguette", "Pretzel"] },
        { name: "Pool gear", color: "blue", why: "Hold a kickboard out in front to practise just the leg part of swimming.",
          items: ["Goggles", "Flippers", "Swimsuit", "Kickboard"] },
        { name: "At the dentist", color: "purple", why: "Floss cleans the gaps between teeth. A molar is a big chewing tooth at the back.",
          items: ["Floss", "Toothpaste", "Molar", "Cavity"] },
      ],
    },
    {
      id: "medium02", name: "Growing Up", emoji: "🐣", tier: "medium",
      groups: [
        { name: "Baby animals", color: "yellow", why: "A foal grows into a horse and a calf can grow into a cow. A bear starts life as a cub.",
          items: ["Foal", "Calf", "Cub", "Piglet"] },
        { name: "Young plants", color: "green", why: "A sapling is a young tree. A shoot is new growth reaching up towards the light.",
          items: ["Sprout", "Seedling", "Sapling", "Shoot"] },
        { name: "Ways to measure length", color: "blue", why: "Try measuring your height in inches. There are twelve inches in a foot.",
          items: ["Inch", "Foot", "Metre", "Mile"] },
        { name: "Words for getting bigger", color: "purple", why: "A balloon expands as you blow into it. Its rubber skin has to stretch.",
          items: ["Grow", "Expand", "Swell", "Stretch"] },
      ],
    },
    {
      id: "medium03", name: "Pirate Compass", emoji: "🏴‍☠️", tier: "medium",
      groups: [
        { name: "On a sailing ship", color: "yellow", why: "The mast holds up the sail, and the rudder steers the ship.",
          items: ["Mast", "Sail", "Rudder", "Deck"] },
        { name: "Compass points", color: "green", why: "Face north and turn right. Now you face east!",
          items: ["North", "East", "South", "West"] },
        { name: "Shiny gems", color: "blue", why: "A gem cutter makes flat faces on stones so they sparkle in the light.",
          items: ["Ruby", "Emerald", "Diamond", "Sapphire"] },
        { name: "Land rising up", color: "purple", why: "Wind can build a dune by piling up grains of sand.",
          items: ["Hill", "Mountain", "Cliff", "Dune"] },
      ],
    },
    {
      id: "medium04", name: "Sound Detectives", emoji: "🕵️", tier: "medium",
      groups: [
        { name: "Words for a loud noise", color: "yellow", why: "Say them out loud. The sounds of the words help you imagine the noises.",
          items: ["Bang", "Crash", "Boom", "Roar"] },
        { name: "Ways to speak quietly", color: "green", why: "A whisper uses air without making your vocal cords buzz.",
          items: ["Whisper", "Murmur", "Mumble", "Mutter"] },
        { name: "Silent first letter", color: "blue", why: "Listen to the start. The K, W or G is written down but stays quiet.",
          items: ["Knot", "Knee", "Wrist", "Gnome"] },
        { name: "Rhymes with ear", color: "purple", why: "Different spellings can make the same sound at the end of a word.",
          items: ["Cheer", "Near", "Here", "Deer"] },
      ],
    },
    {
      id: "medium05", name: "Ticket to Ride", emoji: "🛤️", tier: "medium",
      groups: [
        { name: "Rail travel", color: "yellow", why: "A locomotive pulls the train along the track. A boxcar carries goods inside.",
          items: ["Platform", "Track", "Boxcar", "Locomotive"] },
        { name: "Parts of a bike", color: "green", why: "Pedals pull the chain around. Spokes join the middle of the wheel to its rim.",
          items: ["Pedal", "Handlebar", "Chain", "Spoke"] },
        { name: "Air travel", color: "blue", why: "The pilot controls the jet from the cockpit. The runway gives the jet room to reach takeoff speed.",
          items: ["Runway", "Pilot", "Jet", "Cockpit"] },
        { name: "Traffic signs", color: "purple", why: "Yield means let other traffic go first. A detour sends you a different way.",
          items: ["Stop", "Yield", "Detour", "One-way"] },
      ],
    },
    {
      id: "medium06", name: "Bake It Happen", emoji: "🧁", tier: "medium",
      groups: [
        { name: "Baking ingredients", color: "yellow", why: "Yeast makes bubbles of gas that puff up bread dough.",
          items: ["Flour", "Yeast", "Butter", "Sugar"] },
        { name: "Kitchen actions", color: "green", why: "Kneading means pushing and folding dough to make it stretchy.",
          items: ["Stir", "Knead", "Pour", "Whisk"] },
        { name: "Fractions", color: "blue", why: "Cut a pie into eight equal slices. Each is an eighth, and two make a quarter.",
          items: ["Half", "Third", "Quarter", "Eighth"] },
        { name: "Baking gear", color: "purple", why: "A tin holds the batter in shape. Lift a cake onto a wire rack so air can cool it from below.",
          items: ["Tin", "Oven", "Tray", "Rack"] },
      ],
    },
    {
      id: "medium07", name: "Night Shift", emoji: "🪐", tier: "medium",
      groups: [
        { name: "Things that give off light", color: "yellow", why: "Each makes light. The Moon looks bright because it bounces sunlight back at us.",
          items: ["Sun", "Candle", "Torch", "Lamp"] },
        { name: "Animals active at night", color: "green", why: "Many of these animals sleep by day and hunt or search for food at night.",
          items: ["Badger", "Bat", "Raccoon", "Owl"] },
        { name: "Sleepy words", color: "blue", why: "A nap is a short sleep. Slumber can mean a long, deep sleep.",
          items: ["Doze", "Snooze", "Slumber", "Nap"] },
        { name: "Clock face numbers", color: "purple", why: "On a clock with Roman numerals these mark twelve, three, six and nine.",
          items: ["XII", "III", "VI", "IX"] },
      ],
    },
    {
      id: "medium08", name: "Small Wonders", emoji: "🐝", tier: "medium",
      groups: [
        { name: "Insect body parts", color: "yellow", why: "An insect has three main body sections. Its feelers, called antennae, sit on its head.",
          items: ["Head", "Thorax", "Abdomen", "Antenna"] },
        { name: "Spiders and their kin", color: "green", why: "These are arachnids. Most adult arachnids have eight legs.",
          items: ["Spider", "Tick", "Scorpion", "Mite"] },
        { name: "Made by bees", color: "blue", why: "Workers build a comb of wax cells to hold honey and growing bees.",
          items: ["Wax", "Honey", "Honeycomb", "Royal jelly"] },
        { name: "Six of a kind", color: "purple", why: "Count the faces, usual strings, sides and tips on a classic snowflake. Six each!",
          items: ["Cube", "Guitar", "Hexagon", "Snowflake"] },
      ],
    },
    {
      id: "medium09", name: "Keep Score", emoji: "🥇", tier: "medium",
      groups: [
        { name: "Scores in tennis", color: "yellow", why: "Love means zero. Win the first point and your score jumps to fifteen.",
          items: ["Love", "Fifteen", "Thirty", "Forty"] },
        { name: "Baseball hits", color: "green", why: "A double gets the batter to second base and a triple to third.",
          items: ["Single", "Double", "Triple", "Home run"] },
        { name: "Chess pieces", color: "blue", why: "A rook slides in straight lines. A knight jumps in an L shape.",
          items: ["Knight", "Bishop", "Pawn", "Rook"] },
        { name: "Swimming strokes", color: "purple", why: "Each stroke uses a different pattern of arm and leg movements.",
          items: ["Crawl", "Butterfly", "Backstroke", "Breaststroke"] },
      ],
    },
    {
      id: "medium10", name: "Take a Bow", emoji: "🎭", tier: "medium",
      groups: [
        { name: "On stage", color: "yellow", why: "Props are objects actors use. Scenery shows where the story takes place.",
          items: ["Curtain", "Spotlight", "Scenery", "Props"] },
        { name: "People making a play", color: "green", why: "A writer creates the script. A director helps the actors bring it to life.",
          items: ["Actor", "Director", "Writer", "Designer"] },
        { name: "Parts of a story", color: "blue", why: "The setting tells us where and when. The plot is what happens.",
          items: ["Setting", "Plot", "Problem", "Ending"] },
        { name: "Audience sounds", color: "purple", why: "Listen to an audience and you can often tell if the scene is funny or surprising.",
          items: ["Clap", "Laugh", "Gasp", "Cheer"] },
      ],
    },
    {
      id: "medium11", name: "Cube Country", emoji: "🧊", tier: "medium",
      groups: [
        { name: "Solid shapes", color: "yellow", why: "Solids have three dimensions. A cylinder has two flat circular ends.",
          items: ["Cone", "Sphere", "Cylinder", "Cube"] },
        { name: "Flat shapes", color: "green", why: "These shapes fit on a flat page. Count corners to tell a triangle from a pentagon.",
          items: ["Oval", "Circle", "Triangle", "Pentagon"] },
        { name: "Ways to change a shape on paper", color: "blue", why: "A flip makes a mirror image. A stretch changes how wide or tall the shape is.",
          items: ["Flip", "Slide", "Turn", "Stretch"] },
        { name: "Numbers with a pair of equal digits", color: "purple", why: "The left digit counts tens and the right one counts ones. Each number is a multiple of eleven.",
          items: ["11", "33", "55", "77"] },
      ],
    },
    {
      id: "medium12", name: "Follow the Tracks", emoji: "🐾", tier: "medium",
      groups: [
        { name: "Animals with hooves", color: "yellow", why: "A hoof is a tough covering on the end of a toe. A zebra walks on one toe per foot.",
          items: ["Moose", "Donkey", "Zebra", "Deer"] },
        { name: "Animals with paws", color: "green", why: "Paws have soft pads. An otter even has webs between its toes.",
          items: ["Fox", "Lynx", "Otter", "Bear"] },
        { name: "Water birds", color: "blue", why: "These birds have webbed feet that work like paddles.",
          items: ["Duck", "Swan", "Goose", "Gull"] },
        { name: "Move without legs", color: "purple", why: "A snake uses muscles and scales to move. A snail glides on a single muscular foot.",
          items: ["Slug", "Worm", "Snake", "Snail"] },
      ],
    },
    {
      id: "medium13", name: "A Stitch in Time", emoji: "🪡", tier: "medium",
      groups: [
        { name: "Sewing kit", color: "yellow", why: "A bobbin holds thread. A thimble shields your fingertip as you push a needle through cloth.",
          items: ["Needle", "Thread", "Bobbin", "Thimble"] },
        { name: "Ways to fasten clothes", color: "green", why: "A zip joins two rows of tiny teeth. A snap clicks two halves together.",
          items: ["Zip", "Button", "Snap", "Buckle"] },
        { name: "Fabric patterns", color: "blue", why: "Checks are squares. Plaid is made of stripes crossing in two directions.",
          items: ["Stripes", "Checks", "Dots", "Plaid"] },
        { name: "Parts of a shirt", color: "purple", why: "A cuff finishes a sleeve. A hem is a folded and sewn edge.",
          items: ["Cuff", "Collar", "Sleeve", "Hem"] },
      ],
    },
    {
      id: "medium14", name: "Down the River", emoji: "💧", tier: "medium",
      groups: [
        { name: "Flowing water", color: "yellow", why: "Gravity pulls all of them downhill. A brook is a small stream.",
          items: ["Brook", "Creek", "River", "Stream"] },
        { name: "Still water", color: "green", why: "Water collects in dips in the ground, from tiny puddles to huge lakes.",
          items: ["Pond", "Lake", "Puddle", "Pool"] },
        { name: "Freshwater fish", color: "blue", why: "Look for these fish in lakes and rivers. They use gills to get oxygen.",
          items: ["Trout", "Carp", "Bass", "Perch"] },
        { name: "Things a beaver builds with", color: "purple", why: "Beavers pile up sticks and logs, then plug gaps in a dam with mud and stones.",
          items: ["Stick", "Mud", "Log", "Stone"] },
      ],
    },
    {
      id: "medium15", name: "Class Trip", emoji: "🚌", tier: "medium",
      groups: [
        { name: "At a planetarium", color: "yellow", why: "A planetarium can project the night sky onto a giant dome.",
          items: ["Orbit", "Star", "Galaxy", "Planet"] },
        { name: "At an aquarium", color: "green", why: "An eel is a fish. A coral colony is made of many tiny animals.",
          items: ["Coral", "Ray", "Eel", "Shark"] },
        { name: "At an art gallery", color: "blue", why: "A portrait shows a person. A sketch can be a quick plan for a painting.",
          items: ["Portrait", "Statue", "Painting", "Sketch"] },
        { name: "At a dinosaur dig", color: "purple", why: "A tooth is part of an animal. A fossil footprint is a clue to how it moved.",
          items: ["Fossil", "Bone", "Tooth", "Footprint"] },
      ],
    },
    {
      id: "medium16", name: "Pick a Page", emoji: "📘", tier: "medium",
      groups: [
        { name: "Parts of a book", color: "yellow", why: "The spine joins the covers. Chapters break a long story into smaller parts.",
          items: ["Spine", "Cover", "Page", "Chapter"] },
        { name: "Kinds of books", color: "green", why: "An atlas collects maps. A dictionary collects words and explains them.",
          items: ["Atlas", "Dictionary", "Cookbook", "Comic"] },
        { name: "Punctuation marks", color: "blue", why: "A comma marks a short pause. A hyphen can link two words.",
          items: ["Comma", "Period", "Hyphen", "Colon"] },
        { name: "Words for very smart", color: "purple", why: "Bright and brilliant can describe minds as well as lights.",
          items: ["Bright", "Clever", "Wise", "Brilliant"] },
      ],
    },
    {
      id: "medium17", name: "Animal Journeys", emoji: "🧭", tier: "medium",
      groups: [
        { name: "Move through air", color: "yellow", why: "Hovering means staying in one place in the air, as a hummingbird can do.",
          items: ["Swoop", "Soar", "Flap", "Hover"] },
        { name: "Move on wheels", color: "green", why: "On skates or a scooter, you can push against the ground to start your wheels rolling.",
          items: ["Cycle", "Skate", "Roll", "Scoot"] },
        { name: "Horse gaits", color: "blue", why: "A gait is a pattern of steps. A trot has two beats and a canter has three.",
          items: ["Walk", "Trot", "Canter", "Gallop"] },
        { name: "Move on water", color: "purple", why: "A rower uses oars. A surfer can ride the energy of a wave.",
          items: ["Sail", "Paddle", "Row", "Surf"] },
      ],
    },
    {
      id: "medium18", name: "Look Closer", emoji: "🌻", tier: "medium",
      groups: [
        { name: "Parts of a flower", color: "yellow", why: "A stamen makes pollen. Sepals protect the flower before it opens.",
          items: ["Petal", "Pollen", "Stamen", "Sepal"] },
        { name: "Parts of an eye", color: "green", why: "The pupil is the hole that lets light in. The lens focuses it on the retina.",
          items: ["Iris", "Pupil", "Lens", "Retina"] },
        { name: "Parts of a tree trunk", color: "blue", why: "Many trees add a ring of wood each year. Heartwood is the older wood in the middle.",
          items: ["Bark", "Rings", "Sapwood", "Heartwood"] },
        { name: "Ways to look", color: "purple", why: "A glance is quick, while a gaze lasts much longer.",
          items: ["Peek", "Stare", "Glance", "Gaze"] },
      ],
    },
    {
      id: "medium19", name: "Under Construction", emoji: "🧱", tier: "medium",
      groups: [
        { name: "Things to build a wall with", color: "yellow", why: "Bricks can be stacked in rows. Wet concrete hardens into a solid shape.",
          items: ["Brick", "Stone", "Wood", "Concrete"] },
        { name: "Tools for turning", color: "green", why: "These use a twist. A ratchet lets you turn a nut without lifting the tool off it.",
          items: ["Wrench", "Ratchet", "Screwdriver", "Drill"] },
        { name: "Big building machines", color: "blue", why: "A crane lifts a load up high. A bulldozer pushes one along the ground.",
          items: ["Crane", "Digger", "Bulldozer", "Loader"] },
        { name: "On a roof", color: "purple", why: "Overlapping tiles or shingles shed rain into a gutter at the edge.",
          items: ["Shingle", "Gutter", "Chimney", "Tile"] },
      ],
    },
    {
      id: "medium20", name: "Market Day", emoji: "💰", tier: "medium",
      groups: [
        { name: "US coins", color: "yellow", why: "Their values are one, five, ten and twenty-five cents.",
          items: ["Penny", "Nickel", "Dime", "Quarter"] },
        { name: "At the till", color: "green", why: "A scanner reads the barcode. The receipt shows what you paid.",
          items: ["Cashier", "Receipt", "Change", "Barcode"] },
        { name: "Sold by weight", color: "blue", why: "A scale tells the shopkeeper how much food is in the bag.",
          items: ["Apples", "Rice", "Potatoes", "Grapes"] },
        { name: "Ways to pay", color: "purple", why: "A voucher is worth a set amount at a shop. A cheque tells a bank to pay.",
          items: ["Cash", "Card", "Cheque", "Gift voucher"] },
      ],
    },
    {
      id: "medium21", name: "Beat the Clock", emoji: "🥁", tier: "medium",
      groups: [
        { name: "One syllable", color: "yellow", why: "Each word takes just one beat to say. Try clapping it!",
          items: ["Drum", "Clap", "Beat", "Song"] },
        { name: "Two syllables", color: "green", why: "Tap twice as you say each word, like MU-sic.",
          items: ["Music", "Singer", "Rhythm", "Concert"] },
        { name: "Three syllables", color: "blue", why: "Try MEL-o-dy and HAR-mo-ny. Each has three spoken beats.",
          items: ["Piano", "Melody", "Harmony", "Orchestra"] },
        { name: "Four syllables", color: "purple", why: "Count the beats in bal-le-ri-na as you say it slowly.",
          items: ["Ukulele", "Harmonica", "Accordion", "Ballerina"] },
      ],
    },
    {
      id: "medium22", name: "Where We Live", emoji: "🌍", tier: "medium",
      groups: [
        { name: "Animal homes", color: "yellow", why: "A burrow goes underground. A rabbit warren is a network of linked burrows.",
          items: ["Nest", "Den", "Burrow", "Warren"] },
        { name: "Homes people build", color: "green", why: "A houseboat floats. A flat is a home inside a larger building.",
          items: ["Cottage", "Flat", "Cabin", "Houseboat"] },
        { name: "Places on a map", color: "blue", why: "Towns, villages and cities are places where people settle within a country.",
          items: ["Town", "Village", "City", "Country"] },
        { name: "Features of the land", color: "purple", why: "A plain is wide and flat. A plateau is flat too, but stands higher than the land around it.",
          items: ["Valley", "Canyon", "Plain", "Plateau"] },
      ],
    },
    {
      id: "medium23", name: "Snow Day Science", emoji: "🏔️", tier: "medium",
      groups: [
        { name: "Frozen water", color: "yellow", why: "Water can freeze into balls of hail or grow into delicate frost crystals.",
          items: ["Icicle", "Hail", "Frost", "Snow"] },
        { name: "Cold words", color: "green", why: "Frigid means very cold. Freezing can also mean turning into ice.",
          items: ["Chilly", "Icy", "Frigid", "Freezing"] },
        { name: "Warm clothing", color: "blue", why: "These trap a layer of air next to you, slowing the loss of body heat.",
          items: ["Parka", "Scarf", "Mittens", "Beanie"] },
        { name: "Winter sports", color: "purple", why: "In curling, players slide a heavy stone towards a target on the ice.",
          items: ["Skiing", "Hockey", "Curling", "Bobsled"] },
      ],
    },
    {
      id: "medium24", name: "Switch the Sound", emoji: "🧩", tier: "medium",
      groups: [
        { name: "CH as in chair", color: "yellow", why: "The C and H team up to make one sound, even at the end of lunch.",
          items: ["Chip", "Lunch", "Cheese", "Beach"] },
        { name: "SH as in shoe", color: "green", why: "Try saying these quietly. Each one has the same shushing sound.",
          items: ["Shell", "Brush", "Fish", "Shop"] },
        { name: "TH as in thumb", color: "blue", why: "Put your tongue just between your teeth and blow to make this TH sound.",
          items: ["Thorn", "Bath", "Moth", "Teeth"] },
        { name: "PH as in photo", color: "purple", why: "The two letters PH work together to make an F sound.",
          items: ["Phone", "Graph", "Dolphin", "Elephant"] },
      ],
    },

    /* ---------- TRICKY ---------- */
    {
      id: "tricky01", name: "Hidden Zoo", emoji: "🔍", tier: "tricky",
      groups: [
        { name: "A pet hiding inside", color: "yellow", why: "Look for CAT in sCATter, CATcher, eduCATe and bobCAT.",
          items: ["Scatter", "Catcher", "Educate", "Bobcat"] },
        { name: "A tiny insect hiding inside", color: "green", why: "An ANT crawls through plANT, giANT, pANTs and elephANT.",
          items: ["Plant", "Giant", "Pants", "Elephant"] },
        { name: "A farm animal hiding inside", color: "blue", why: "Find the COW in COWbell, COWboy, MosCOW and COWard.",
          items: ["Cowbell", "Cowboy", "Moscow", "Coward"] },
        { name: "A bird hiding inside", color: "purple", why: "Each word ends in OWL, even though bowl sounds different.",
          items: ["Bowl", "Growl", "Howl", "Prowl"] },
      ],
    },
    {
      id: "tricky02", name: "Sea of Words", emoji: "🌊", tier: "tricky",
      groups: [
        { name: "Before WATER", color: "yellow", why: "Freshwater and deepwater describe habitats. Rainwater can soak into the soil and become groundwater.",
          items: ["Fresh", "Deep", "Rain", "Ground"] },
        { name: "After SEA", color: "green", why: "A seahorse is a fish. Seaweed grows in the water, and a seashell might wash up on the seashore.",
          items: ["Horse", "Shell", "Weed", "Shore"] },
        { name: "Before BOAT", color: "blue", why: "A tugboat pulls or pushes bigger ships. A rowboat moves with oars.",
          items: ["Row", "Sail", "Tug", "Speed"] },
        { name: "After SUN", color: "purple", why: "Join SUN to each word. A sunflower head can look like a little sun with yellow rays.",
          items: ["Beam", "Rise", "Flower", "Shine"] },
      ],
    },
    {
      id: "tricky03", name: "Number Secrets", emoji: "➗", tier: "tricky",
      groups: [
        { name: "Odd perfect squares", color: "yellow", why: "Multiply 3, 5, 7 and 9 by themselves to get these odd squares.",
          items: ["9", "25", "49", "81"] },
        { name: "Two-digit primes", color: "green", why: "Each number has exactly two positive factors, one and itself.",
          items: ["11", "17", "23", "31"] },
        { name: "Powers of two", color: "blue", why: "Start at one and keep doubling. These are the third through sixth powers of two.",
          items: ["8", "16", "32", "64"] },
        { name: "End in zero", color: "purple", why: "Each is a multiple of ten. Its ones digit is zero.",
          items: ["30", "50", "70", "90"] },
      ],
    },
    {
      id: "tricky04", name: "Map Reader", emoji: "🗺️", tier: "tricky",
      groups: [
        { name: "Countries on the equator", color: "yellow", why: "The imaginary line halfway between the poles passes through each country.",
          items: ["Kenya", "Brazil", "Ecuador", "Indonesia"] },
        { name: "Island nations of Europe", color: "green", why: "These four countries have their capitals on islands off the European mainland.",
          items: ["Iceland", "Malta", "Ireland", "UK"] },
        { name: "Countries shaped by the Himalayas", color: "blue", why: "The Himalayas stretch across parts of all four. Everest sits on the border of Nepal and China.",
          items: ["Nepal", "Bhutan", "India", "China"] },
        { name: "Countries in Central America", color: "purple", why: "Find this narrow strip of land between Mexico and South America.",
          items: ["Belize", "Panama", "Honduras", "Guatemala"] },
      ],
    },
    {
      id: "tricky05", name: "Art Detective", emoji: "🎨", tier: "tricky",
      groups: [
        { name: "Drawing tools", color: "yellow", why: "These leave tiny particles behind as you drag them across paper.",
          items: ["Charcoal", "Pencil", "Pastel", "Chalk"] },
        { name: "Shades of red", color: "green", why: "Scarlet leans towards orange, while crimson leans towards purple.",
          items: ["Crimson", "Scarlet", "Ruby", "Cherry"] },
        { name: "Art made of pieces", color: "blue", why: "A mosaic uses little tiles. A collage might use torn paper or bits of photographs.",
          items: ["Mosaic", "Collage", "Quilt", "Patchwork"] },
        { name: "Ways to shape clay", color: "purple", why: "Try rolling clay into a long rope and coiling it around to build a pot.",
          items: ["Pinch", "Roll", "Coil", "Press"] },
      ],
    },
    {
      id: "tricky06", name: "Odd One In", emoji: "👣", tier: "tricky",
      groups: [
        { name: "Plural by changing a vowel", color: "yellow", why: "One mouse becomes many mice. Listen for the vowel change in foot, goose and tooth too.",
          items: ["Mice", "Feet", "Geese", "Teeth"] },
        { name: "Plural ending in VES", color: "green", why: "Wolf, loaf, knife and shelf lose an F or FE when they gain VES.",
          items: ["Wolves", "Loaves", "Knives", "Shelves"] },
        { name: "Same for one or many", color: "blue", why: "Say one sheep, then ten sheep. The word stays the same.",
          items: ["Sheep", "Deer", "Moose", "Bison"] },
        { name: "Plural ending in IES", color: "purple", why: "When a consonant comes before the Y, change that Y to I and add ES.",
          items: ["Cities", "Babies", "Parties", "Puppies"] },
      ],
    },
    {
      id: "tricky07", name: "Rock Lab", emoji: "🪨", tier: "tricky",
      groups: [
        { name: "Igneous rocks", color: "yellow", why: "Melted rock cools into these. Bubbles in pumice can make it light enough to float.",
          items: ["Granite", "Basalt", "Pumice", "Obsidian"] },
        { name: "Metals", color: "green", why: "These elements conduct electricity. Mix copper and zinc to make brass.",
          items: ["Copper", "Tin", "Silver", "Zinc"] },
        { name: "Things fossils can preserve", color: "blue", why: "A print can survive long after the animal that left it has gone.",
          items: ["Shell", "Leaf", "Tooth", "Footprint"] },
        { name: "Ways rock gets broken down", color: "purple", why: "Freezing water and growing roots push cracks wider. Waves and wind fling grit against rock.",
          items: ["Ice", "Roots", "Waves", "Wind"] },
      ],
    },
    {
      id: "tricky08", name: "Backwards Day", emoji: "🙃", tier: "tricky",
      groups: [
        { name: "Read the same both ways", color: "yellow", why: "A word that stays the same backwards is called a palindrome.",
          items: ["Level", "Radar", "Civic", "Kayak"] },
        { name: "Reverse to get animals", color: "green", why: "Read backwards to find DOG, BAT, WOLF and RATS.",
          items: ["God", "Tab", "Flow", "Star"] },
        { name: "Two identical halves", color: "blue", why: "Split each word in the middle and the second half is a copy of the first.",
          items: ["Couscous", "Bonbon", "Tutu", "Pompom"] },
        { name: "Two pairs of double letters", color: "purple", why: "Find two different pairs of matching letters side by side. Success has CC and SS.",
          items: ["Coffee", "Balloon", "Success", "Raccoon"] },
      ],
    },
    {
      id: "tricky09", name: "Talking Tech", emoji: "🌐", tier: "tricky",
      groups: [
        { name: "Computer keys", color: "yellow", why: "Shift changes a letter to a capital. Escape often cancels what you are doing.",
          items: ["Shift", "Escape", "Enter", "Space"] },
        { name: "Coding instructions", color: "green", why: "A repeat block runs the instructions inside it more than once.",
          items: ["Repeat", "Wait", "Move", "Turn"] },
        { name: "Web browser tools", color: "blue", why: "A bookmark saves a page address. History helps you find pages you visited before.",
          items: ["Bookmark", "Zoom", "Refresh", "History"] },
        { name: "Parts inside a computer", color: "purple", why: "A fan carries heat away, and memory holds information while a program runs.",
          items: ["Chip", "Fan", "Memory", "Battery"] },
      ],
    },
    {
      id: "tricky10", name: "Birdwatcher", emoji: "🪶", tier: "tricky",
      groups: [
        { name: "Birds of prey", color: "yellow", why: "Strong claws called talons help these hunters grab prey.",
          items: ["Kestrel", "Osprey", "Hawk", "Eagle"] },
        { name: "Long-legged waders", color: "green", why: "Long legs let them search for food in water while keeping their bodies high.",
          items: ["Heron", "Stork", "Egret", "Flamingo"] },
        { name: "Parrot family", color: "blue", why: "Look for a curved beak and feet with two toes pointing forwards and two back.",
          items: ["Macaw", "Budgie", "Cockatoo", "Lorikeet"] },
        { name: "Birds named for a colour", color: "purple", why: "A redstart flashes a reddish tail. The old word start meant tail.",
          items: ["Bluebird", "Redstart", "Goldfinch", "Blackbird"] },
      ],
    },
    {
      id: "tricky11", name: "What’s the Point?", emoji: "🎯", tier: "tricky",
      groups: [
        { name: "Punctuation marks", color: "yellow", why: "A hyphen can join two words, while a dash can mark a break in a sentence.",
          items: ["Dash", "Colon", "Comma", "Hyphen"] },
        { name: "Parts of a circle", color: "green", why: "A diameter crosses the centre and is twice as long as a radius. An arc follows the edge.",
          items: ["Radius", "Diameter", "Centre", "Arc"] },
        { name: "Archery words", color: "blue", why: "An archer pulls the string of a bow. A quiver carries spare arrows.",
          items: ["Bow", "Arrow", "Quiver", "Target"] },
        { name: "Positions in a race", color: "purple", why: "Ordinal numbers tell you where someone finished, instead of how many racers there were.",
          items: ["First", "Second", "Third", "Fourth"] },
      ],
    },
    {
      id: "tricky12", name: "Time Travellers", emoji: "🕰️", tier: "tricky",
      groups: [
        { name: "Months with 30 days", color: "yellow", why: "These are the only months with exactly thirty days.",
          items: ["April", "June", "September", "November"] },
        { name: "Exactly ten years apart", color: "green", why: "A jump of ten years is called a decade. These dates are a decade apart in order.",
          items: ["1984", "1994", "2004", "2014"] },
        { name: "Timekeepers", color: "blue", why: "A sundial follows a shadow. An hourglass uses falling sand to measure time.",
          items: ["Watch", "Stopwatch", "Sundial", "Hourglass"] },
        { name: "Words meaning fast", color: "purple", why: "A brisk walk is a quick one. A swift river has a strong, fast current.",
          items: ["Brisk", "Swift", "Quick", "Rapid"] },
      ],
    },
    {
      id: "tricky13", name: "Plant on Your Plate", emoji: "🌱", tier: "tricky",
      groups: [
        { name: "We eat the root", color: "yellow", why: "Plants store food in these thick roots, which usually grow underground.",
          items: ["Carrot", "Radish", "Turnip", "Parsnip"] },
        { name: "We eat the leaves", color: "green", why: "A cabbage head is made of tightly packed leaves.",
          items: ["Lettuce", "Spinach", "Kale", "Cabbage"] },
        { name: "We eat the flower buds", color: "blue", why: "Look closely at a broccoli head and you can see lots of tiny unopened flowers.",
          items: ["Broccoli", "Artichoke", "Capers", "Cauliflower"] },
        { name: "We eat the fruit", color: "purple", why: "A botanist calls these fruits because they grow from flowers and hold seeds.",
          items: ["Pumpkin", "Cucumber", "Tomato", "Pepper"] },
      ],
    },
    {
      id: "tricky14", name: "Prefix Packs", emoji: "🎒", tier: "tricky",
      groups: [
        { name: "RE means again", color: "yellow", why: "A prefix goes at the start of a word. To retell a tale is to tell it again.",
          items: ["Rebuild", "Replay", "Retell", "Refill"] },
        { name: "UN means undo", color: "green", why: "Adding UN reverses the action. To untie a knot you undo it.",
          items: ["Untie", "Unlock", "Unzip", "Unpack"] },
        { name: "MIS means wrongly", color: "blue", why: "Miscount and your total comes out wrong. Misspell has two S letters where the parts meet.",
          items: ["Misread", "Misspell", "Miscount", "Misplace"] },
        { name: "PRE means before", color: "purple", why: "To preheat an oven is to heat it before you put the food inside.",
          items: ["Preview", "Preheat", "Prepay", "Preschool"] },
      ],
    },
    {
      id: "tricky15", name: "Finish the Job", emoji: "🏁", tier: "tricky",
      groups: [
        { name: "Ends in a colour", color: "yellow", why: "Find RED at the end of each word, even when you cannot hear it.",
          items: ["Tired", "Hundred", "Sacred", "Bored"] },
        { name: "Ends in a number", color: "green", why: "Look past the sound and read the last three letters. They spell ONE.",
          items: ["Stone", "Alone", "Phone", "Cone"] },
        { name: "Ends in a flying mammal", color: "blue", why: "Read the last three letters of each word. There is a BAT hanging on!",
          items: ["Combat", "Acrobat", "Wombat", "Dingbat"] },
        { name: "Ends in a body part", color: "purple", why: "Even when they sound different, the last three letters spell EAR.",
          items: ["Pear", "Spear", "Gear", "Year"] },
      ],
    },
    {
      id: "tricky16", name: "Inside Out", emoji: "🦴", tier: "tricky",
      groups: [
        { name: "Bones in the limbs", color: "yellow", why: "The radius and ulna run from elbow to wrist. The humerus is in the upper arm and the femur in the thigh.",
          items: ["Radius", "Ulna", "Humerus", "Femur"] },
        { name: "Parts of the ear", color: "green", why: "The anvil and stirrup are tiny bones. They pass vibrations towards the curled cochlea.",
          items: ["Eardrum", "Cochlea", "Anvil", "Stirrup"] },
        { name: "Organs that help digest food", color: "blue", why: "The liver makes bile to help digest fats. The small intestine absorbs nutrients.",
          items: ["Stomach", "Liver", "Pancreas", "Intestine"] },
        { name: "Parts of the brain", color: "purple", why: "Your cerebellum helps you balance. The brainstem helps control breathing.",
          items: ["Cerebrum", "Cerebellum", "Brainstem", "Thalamus"] },
      ],
    },
    {
      id: "tricky17", name: "Up in the Air", emoji: "🌙", tier: "tricky",
      groups: [
        { name: "Moons of Jupiter", color: "yellow", why: "These four large moons are called Galilean moons. You can see them with a small telescope.",
          items: ["Io", "Europa", "Callisto", "Ganymede"] },
        { name: "Planets", color: "green", why: "These planets follow paths called orbits. The closer a planet is to the Sun, the shorter its year.",
          items: ["Earth", "Mars", "Venus", "Saturn"] },
        { name: "Phases of the Moon", color: "blue", why: "A crescent is a sliver. Gibbous means more than half the visible face looks lit, but less than all of it.",
          items: ["New", "Full", "Crescent", "Gibbous"] },
        { name: "Constellations", color: "purple", why: "These groups of stars picture a hunter, a lion, a dragon and a swan.",
          items: ["Orion", "Leo", "Draco", "Cygnus"] },
      ],
    },
    {
      id: "tricky18", name: "Think Ahead", emoji: "♟️", tier: "tricky",
      groups: [
        { name: "Chess moves", color: "yellow", why: "A pawn can promote when it reaches the far side. Castling moves both king and rook.",
          items: ["Castle", "Capture", "Promote", "Check"] },
        { name: "Card suits", color: "green", why: "Each suit has thirteen cards in a standard deck of fifty-two.",
          items: ["Spades", "Hearts", "Clubs", "Diamonds"] },
        { name: "Parts of a die", color: "blue", why: "A pip is a dot. The opposite faces of a standard die add up to seven pips.",
          items: ["Edge", "Face", "Corner", "Pip"] },
        { name: "Ways a contest can end", color: "purple", why: "A draw or tie can mean both sides finish with the same score.",
          items: ["Win", "Loss", "Draw", "Tie"] },
      ],
    },
    {
      id: "tricky19", name: "Word Orchestra", emoji: "🎵", tier: "tricky",
      groups: [
        { name: "Woodwind instruments", color: "yellow", why: "An oboe uses a double reed while a flute uses a stream of air across an edge.",
          items: ["Oboe", "Clarinet", "Flute", "Bassoon"] },
        { name: "Brass instruments", color: "green", why: "Players buzz their lips against a mouthpiece. A trombone has a long slide.",
          items: ["Trombone", "Tuba", "Cornet", "Bugle"] },
        { name: "Strings you can bow", color: "blue", why: "A bow rubs against a string and makes it vibrate.",
          items: ["Viola", "Cello", "Violin", "Bass"] },
        { name: "Ways to describe sound", color: "purple", why: "Pitch tells how high a sound is. Volume tells how loud and duration tells how long.",
          items: ["Pitch", "Volume", "Tone", "Duration"] },
      ],
    },
    {
      id: "tricky20", name: "All at Sea", emoji: "🌎", tier: "tricky",
      groups: [
        { name: "Land touching water", color: "yellow", why: "Water surrounds an island. A peninsula stays joined to larger land on one side.",
          items: ["Peninsula", "Island", "Coast", "Cape"] },
        { name: "Water reaching into land", color: "green", why: "A fjord is a long, narrow inlet carved by ice.",
          items: ["Bay", "Gulf", "Inlet", "Fjord"] },
        { name: "Ways across water", color: "blue", why: "A bridge goes over the water. A tunnel can take a train underneath it.",
          items: ["Bridge", "Ferry", "Raft", "Tunnel"] },
        { name: "Tools for finding your way", color: "purple", why: "Sailors use a sextant to measure the angle of the Sun or a star above the horizon.",
          items: ["Compass", "Chart", "Sextant", "GPS"] },
      ],
    },
    {
      id: "tricky21", name: "Animal Roll Call", emoji: "🐾", tier: "tricky",
      groups: [
        { name: "A group called a herd", color: "yellow", why: "Plant eaters often move in herds. More eyes can spot danger sooner.",
          items: ["Cattle", "Elephants", "Deer", "Buffalo"] },
        { name: "A group called a school", color: "green", why: "A school of fish swims together in the same direction.",
          items: ["Tuna", "Sardines", "Herring", "Anchovies"] },
        { name: "A group called a pack", color: "blue", why: "A pack can work together to catch food or guard its territory.",
          items: ["Wolves", "Hounds", "Coyotes", "Dingoes"] },
        { name: "A flock of birds", color: "purple", why: "A flock of starlings can swirl through the sky as one. That moving cloud is called a murmuration.",
          items: ["Sparrows", "Pigeons", "Starlings", "Geese"] },
      ],
    },
    {
      id: "tricky22", name: "Letter Shuffle", emoji: "🕵️", tier: "tricky",
      groups: [
        { name: "Anagrams of EAST", color: "yellow", why: "Rearrange E, A, S and T. To sate your hunger is to eat enough.",
          items: ["Seat", "Eats", "Teas", "Sate"] },
        { name: "Anagrams of STOP", color: "green", why: "Each word uses the same four letters once each. The order changes the meaning.",
          items: ["Pots", "Tops", "Post", "Spot"] },
        { name: "Anagrams with A, E, L, P", color: "blue", why: "A plea is an urgent request. A peal is a loud ringing sound.",
          items: ["Leap", "Plea", "Pale", "Peal"] },
        { name: "Same letters A, E, M and N", color: "purple", why: "An anagram uses all the letters of another word. These all use A, E, M and N.",
          items: ["Name", "Mane", "Amen", "Mean"] },
      ],
    },
    {
      id: "tricky23", name: "Big or Small?", emoji: "📏", tier: "tricky",
      groups: [
        { name: "Measuring mass", color: "yellow", why: "A kilogram is a thousand grams. A gram is a thousand milligrams.",
          items: ["Gram", "Milligram", "Kilogram", "Pound"] },
        { name: "Measuring time", color: "green", why: "Sixty seconds make a minute and sixty minutes make an hour.",
          items: ["Second", "Hour", "Minute", "Week"] },
        { name: "Measuring length", color: "blue", why: "One yard is three feet, which is thirty-six inches.",
          items: ["Yard", "Inch", "Metre", "Mile"] },
        { name: "Measuring capacity", color: "purple", why: "These tell how much a container holds. Four US cups fill two US pints.",
          items: ["Cup", "Pint", "Litre", "Gallon"] },
      ],
    },
    {
      id: "tricky24", name: "Forces at Work", emoji: "🌋", tier: "tricky",
      groups: [
        { name: "Parts of a volcano", color: "yellow", why: "Magma is melted rock below ground. When it pours out of a vent we call it lava.",
          items: ["Vent", "Crater", "Magma", "Lava"] },
        { name: "Simple machines", color: "green", why: "A wedge is a moving ramp. A screw is like a ramp wrapped around a cylinder.",
          items: ["Lever", "Pulley", "Wedge", "Screw"] },
        { name: "Words for forces", color: "blue", why: "Gravity pulls objects together. Drag slows objects moving through air or water.",
          items: ["Gravity", "Friction", "Drag", "Thrust"] },
        { name: "What heat does", color: "purple", why: "Adding heat can turn ice into water and then water into a gas.",
          items: ["Melts", "Warms", "Thaws", "Boils"] },
      ],
    },

    /* ---------- EXPERT ---------- */
    {
      id: "expert01", name: "The Locksmith", emoji: "🗝️", tier: "expert",
      groups: [
        { name: "Things with keys", color: "yellow", why: "Keys play notes, explain symbols, type letters or open a lock.",
          items: ["Piano", "Map", "Keyboard", "Lock"] },
        { name: "Things with teeth", color: "green", why: "A gear tooth fits into a gap on another gear. Zipper teeth mesh in much the same way.",
          items: ["Comb", "Zipper", "Saw", "Gear"] },
        { name: "Things with eyes", color: "blue", why: "Thread goes through one, shoots grow from another, and a storm and a tail can both have eyes.",
          items: ["Needle", "Potato", "Storm", "Peacock"] },
        { name: "Things with tongues", color: "purple", why: "A shoe has one under its laces and a bell has a clapper. A tongue can also mean a language.",
          items: ["Shoe", "Bell", "Flame", "Language"] },
      ],
    },
    {
      id: "expert02", name: "Extra! Extra!", emoji: "🗞️", tier: "expert",
      groups: [
        { name: "Newspaper features", color: "yellow", why: "A byline credits the writer. An editorial expresses a view, often that of the paper itself.",
          items: ["Byline", "Masthead", "Column", "Editorial"] },
        { name: "Digging and scooping tools", color: "green", why: "Each tool has a hollow or curved surface for lifting something loose or liquid.",
          items: ["Ladle", "Dipper", "Shovel", "Spade"] },
        { name: "Before PRINT", color: "blue", why: "A blueprint is a plan. The other three prints are marks you can leave behind.",
          items: ["Blue", "Finger", "Thumb", "Foot"] },
        { name: "After HOT", color: "purple", why: "A hot potato is a subject nobody wants to handle. A hot seat is a spot under pressure.",
          items: ["Dog", "Potato", "Air", "Seat"] },
      ],
    },
    {
      id: "expert03", name: "Family Trees", emoji: "🌳", tier: "expert",
      groups: [
        { name: "Trees that give their names to colours", color: "yellow", why: "The fruit of an olive tree and the wood of an ebony tree give us very different colour names.",
          items: ["Olive", "Chestnut", "Ebony", "Mahogany"] },
        { name: "Words that follow FAMILY", color: "green", why: "An heirloom is an object passed down through generations of a family.",
          items: ["Reunion", "Recipe", "Portrait", "Heirloom"] },
        { name: "Types of diagram", color: "blue", why: "Think Venn diagram, flow chart, pie chart and bar chart.",
          items: ["Venn", "Flow", "Pie", "Bar"] },
        { name: "Parts of a word", color: "purple", why: "A prefix goes before a base and a suffix goes after. A stem can already contain several parts.",
          items: ["Root", "Prefix", "Suffix", "Stem"] },
      ],
    },
    {
      id: "expert04", name: "Loose Ends", emoji: "🧵", tier: "expert",
      groups: [
        { name: "Before LIGHT", color: "yellow", why: "A spotlight picks out a performer on stage. Moonlight is daylight reflected by the Moon.",
          items: ["Moon", "Spot", "Flash", "Day"] },
        { name: "Before STRING", color: "green", why: "A drawstring pulls a bag shut. A hamstring helps bend your knee. A shoestring can mean a tiny budget.",
          items: ["Draw", "Ham", "Shoe", "Bow"] },
        { name: "Sewing verbs", color: "blue", why: "Basting uses long, loose stitches to hold fabric temporarily. A hem finishes the edge.",
          items: ["Baste", "Tack", "Stitch", "Hem"] },
        { name: "Words meaning finish", color: "purple", why: "All four verbs can bring a story or a meeting to a finish.",
          items: ["Conclude", "Complete", "End", "Close"] },
      ],
    },
    {
      id: "expert05", name: "Port of Call", emoji: "🚢", tier: "expert",
      groups: [
        { name: "Cities on the Mediterranean", color: "yellow", why: "Find them on the coasts of France, Italy, Egypt and Spain.",
          items: ["Marseille", "Naples", "Alexandria", "Barcelona"] },
        { name: "West African countries", color: "green", why: "All four have Atlantic coastlines in West Africa. Liberia was named for liberty.",
          items: ["Ghana", "Senegal", "Liberia", "Benin"] },
        { name: "Major ports on the Pacific", color: "blue", why: "These are gateways to Pacific trade in Japan, Australia, the United States and Chile.",
          items: ["Yokohama", "Sydney", "Seattle", "Valparaiso"] },
        { name: "Island groups", color: "purple", why: "An archipelago is a cluster of islands. Look in the Atlantic for the Azores and in the Indian Ocean for the Seychelles.",
          items: ["Azores", "Maldives", "Bahamas", "Seychelles"] },
      ],
    },
    {
      id: "expert06", name: "Ink and Echoes", emoji: "🖋️", tier: "expert",
      groups: [
        { name: "Silent B", color: "yellow", why: "You can see a B in all four words, but you cannot hear it.",
          items: ["Debt", "Doubt", "Subtle", "Plumber"] },
        { name: "Silent L", color: "green", why: "Listen to salmon and would. That written L disappears in many accents.",
          items: ["Salmon", "Calf", "Would", "Half"] },
        { name: "Silent T", color: "blue", why: "The T sits quietly between other letters as you say the word.",
          items: ["Castle", "Whistle", "Listen", "Fasten"] },
        { name: "Silent W", color: "purple", why: "English spelling can keep letters that people stopped pronouncing centuries ago.",
          items: ["Answer", "Sword", "Wreck", "Two"] },
      ],
    },
    {
      id: "expert07", name: "Take a Chance", emoji: "🎲", tier: "expert",
      groups: [
        { name: "Surnames of famous statisticians", color: "yellow", why: "Bayes studied how evidence changes our estimates of chance. Gauss gave his name to a bell-shaped curve.",
          items: ["Fisher", "Bayes", "Gauss", "Pearson"] },
        { name: "Possible sums on two dice", color: "green", why: "There are four ways to roll nine but only one to roll twelve on two ordinary dice.",
          items: ["Nine", "Eleven", "Twelve", "Three"] },
        { name: "Terms in probability", color: "blue", why: "An event is a set of possible outcomes. Odds compare chances for and against it.",
          items: ["Event", "Sample", "Outcome", "Odds"] },
        { name: "After LUCKY", color: "purple", why: "A lucky break is an unexpected piece of good fortune.",
          items: ["Break", "Charm", "Penny", "Guess"] },
      ],
    },
    {
      id: "expert08", name: "Museum Night", emoji: "🏛️", tier: "expert",
      groups: [
        { name: "Ancient writing systems", color: "yellow", why: "Linear B was used for an early form of Greek. Cuneiform signs were pressed into clay.",
          items: ["Cuneiform", "Runes", "Hieroglyphs", "Linear B"] },
        { name: "Ancient building features", color: "green", why: "Look above the columns of a Greek temple. A frieze forms a band and a pediment forms a triangle.",
          items: ["Arch", "Frieze", "Column", "Pediment"] },
        { name: "Pottery techniques", color: "blue", why: "Throwing shapes clay on a turning wheel. Firing hardens a pot in a kiln.",
          items: ["Glazing", "Firing", "Throwing", "Coiling"] },
        { name: "Parts of a painting display", color: "purple", why: "Canvas supports the paint and an easel supports the work. A label can give the artist and date.",
          items: ["Canvas", "Frame", "Easel", "Label"] },
      ],
    },
    {
      id: "expert09", name: "Alphabet Soup", emoji: "🔡", tier: "expert",
      groups: [
        { name: "Spoken like a letter", color: "yellow", why: "Say them aloud and you get Q, C, Y and B.",
          items: ["Queue", "Sea", "Why", "Bee"] },
        { name: "Begin with a Roman numeral worth 50", color: "green", why: "The first letter is L. In Roman numerals L stands for fifty.",
          items: ["Lemon", "Ledger", "Linen", "Lyric"] },
        { name: "Contain the letters PI", color: "blue", why: "Look for the Greek letter name in sPIne, PIlot, emPIre and raPId.",
          items: ["Spine", "Pilot", "Empire", "Rapid"] },
        { name: "First four radio code words", color: "purple", why: "These stand for A through D in the international radio alphabet. Alfa is deliberately spelled with an F.",
          items: ["Alfa", "Bravo", "Charlie", "Delta"] },
      ],
    },
    {
      id: "expert10", name: "In Motion", emoji: "🛞", tier: "expert",
      groups: [
        { name: "Types of energy", color: "yellow", why: "Motion gives an object kinetic energy. Chemical energy can be stored in a battery.",
          items: ["Kinetic", "Thermal", "Chemical", "Nuclear"] },
        { name: "Units named after people", color: "green", why: "Power, force, energy and pressure are measured in these units, each named for a scientist.",
          items: ["Watt", "Newton", "Joule", "Pascal"] },
        { name: "Parts of a car engine", color: "blue", why: "A camshaft sets the timing of valves that open and close as a piston moves.",
          items: ["Piston", "Valve", "Camshaft", "Cylinder"] },
        { name: "After GEAR", color: "purple", why: "A gear ratio compares the numbers of teeth on two gears. A stick can select a gear.",
          items: ["Shift", "Box", "Stick", "Ratio"] },
      ],
    },
    {
      id: "expert11", name: "Double Take", emoji: "🪞", tier: "expert",
      groups: [
        { name: "Spelled alike, two pronunciations", color: "yellow", why: "Row a boat, then have a row that rhymes with cow. The spelling stays put as the sound changes.",
          items: ["Row", "Lead", "Wind", "Tear"] },
        { name: "Can mean their own opposite", color: "green", why: "Dust a shelf or dust a cake with sugar. You can remove seeds or plant them, clip off or clip on, approve or penalise.",
          items: ["Dust", "Seed", "Clip", "Sanction"] },
        { name: "Same word twice in a familiar phrase", color: "blue", why: "Say each twice to hear knock-knock, hush-hush, win-win and fifty-fifty.",
          items: ["Knock", "Hush", "Win", "Fifty"] },
        { name: "Letters already in alphabetical order", color: "purple", why: "Read from left to right. Each letter appears later in the alphabet than the one before.",
          items: ["Almost", "Chimp", "Ghost", "Biopsy"] },
      ],
    },
    {
      id: "expert12", name: "Natural Collections", emoji: "🐚", tier: "expert",
      groups: [
        { name: "Poetic names for groups of birds", color: "yellow", why: "A parliament of owls, a charm of finches, an unkindness of ravens and an exaltation of larks.",
          items: ["Parliament", "Charm", "Unkindness", "Exaltation"] },
        { name: "Shellfish with two shells", color: "green", why: "Bivalves have two shell halves linked by a hinge. Some scallops swim by clapping them.",
          items: ["Oyster", "Scallop", "Clam", "Mussel"] },
        { name: "Mammals native to Australia", color: "blue", why: "These are marsupials. Their young finish much of their development after birth.",
          items: ["Quoll", "Numbat", "Bilby", "Wombat"] },
        { name: "Before FISH", color: "purple", why: "Jellyfish and starfish live in water but are not fish. A silverfish is a tiny insect.",
          items: ["Sword", "Jelly", "Silver", "Star"] },
      ],
    },
    {
      id: "expert13", name: "Kitchen Chemistry", emoji: "🍋", tier: "expert",
      groups: [
        { name: "Sources of kitchen acids", color: "yellow", why: "Acetic acid gives vinegar its tang. Lactic acid makes yoghurt taste tart.",
          items: ["Vinegar", "Lemon", "Yoghurt", "Tamarind"] },
        { name: "Sugar stages", color: "green", why: "As boiling syrup loses water its temperature rises. A drop tested in cold water changes texture at each stage.",
          items: ["Thread", "Soft ball", "Hard crack", "Caramel"] },
        { name: "Spices made from seeds", color: "blue", why: "Nutmeg comes from inside a fruit. Its lacy outer covering gives us a different spice, mace.",
          items: ["Cumin", "Mustard", "Cardamom", "Nutmeg"] },
        { name: "Words before CAKE", color: "purple", why: "Pancakes cook in a pan, sponge cake catches air in its batter and cupcakes bake in little cups.",
          items: ["Pan", "Carrot", "Sponge", "Cup"] },
      ],
    },
    {
      id: "expert14", name: "Vanishing Act", emoji: "🪄", tier: "expert",
      groups: [
        { name: "Lose one letter for a tree", color: "yellow", why: "Drop the first letter to reveal ASH, PINE, OAK and ELM.",
          items: ["Rash", "Spine", "Soak", "Helm"] },
        { name: "Lose one letter for an animal", color: "green", why: "Drop the first letter and out come a CAT, HARE, OX and OWL.",
          items: ["Scat", "Share", "Box", "Bowl"] },
        { name: "Lose one letter for a body part", color: "blue", why: "Chop off the first letter to uncover ARM, EAR, HAIR and LIP.",
          items: ["Farm", "Near", "Chair", "Flip"] },
        { name: "Lose one letter for a food", color: "purple", why: "Take off the first letter to find RICE, HAM, PEAR and CORN.",
          items: ["Price", "Sham", "Spear", "Scorn"] },
      ],
    },
    {
      id: "expert15", name: "On the Air", emoji: "📡", tier: "expert",
      groups: [
        { name: "Radio alphabet words", color: "yellow", why: "These spell E, H, L and T over a noisy radio link.",
          items: ["Echo", "Hotel", "Lima", "Tango"] },
        { name: "Words for broadcasting", color: "green", why: "A station can relay a signal by receiving it and sending it onward.",
          items: ["Transmit", "Air", "Relay", "Stream"] },
        { name: "Long-distance signals before radio", color: "blue", why: "Semaphore uses the angles of two flags to send letters over a distance.",
          items: ["Beacon", "Semaphore", "Drums", "Flags"] },
        { name: "After SOUND", color: "purple", why: "A sound bite is a short recorded quote. A sound check tests the equipment before a show.",
          items: ["Barrier", "Track", "Check", "Bite"] },
      ],
    },
    {
      id: "expert16", name: "Hard Angles", emoji: "📐", tier: "expert",
      groups: [
        { name: "Kinds of angle", color: "yellow", why: "A right angle is 90 degrees. An obtuse one is between 90 and 180, and a reflex one is over 180 but under 360.",
          items: ["Acute", "Obtuse", "Reflex", "Right"] },
        { name: "Four-sided figures", color: "green", why: "All are quadrilaterals. Their four inside angles add up to 360 degrees.",
          items: ["Kite", "Rhombus", "Rectangle", "Trapezoid"] },
        { name: "Before POINT", color: "blue", why: "A viewpoint can be a place to look from. A flash point is the temperature at which vapour can catch fire.",
          items: ["Boiling", "Melting", "View", "Flash"] },
        { name: "Graphs of curves", color: "purple", why: "Slice a cone at different angles to get these curves, called conic sections.",
          items: ["Ellipse", "Parabola", "Hyperbola", "Circle"] },
      ],
    },
    {
      id: "expert17", name: "Well Read", emoji: "👓", tier: "expert",
      groups: [
        { name: "Surnames of novelists", color: "yellow", why: "Jane Austen, Charles Dickens, Mary Shelley and the Brontë sisters all published novels in the 1800s.",
          items: ["Austen", "Dickens", "Shelley", "Brontë"] },
        { name: "Verse forms", color: "green", why: "A sonnet has fourteen lines. A villanelle has nineteen and two lines keep returning.",
          items: ["Sonnet", "Haiku", "Limerick", "Villanelle"] },
        { name: "Parts of a physical book", color: "blue", why: "Endpapers can help join a hard cover to the pages. A blurb gives a taste of the story.",
          items: ["Blurb", "Spine", "Endpaper", "Binding"] },
        { name: "After BOOK", color: "purple", why: "A bookworm loves reading and a bookmark holds the place for next time.",
          items: ["Worm", "Case", "Mark", "Club"] },
      ],
    },
    {
      id: "expert18", name: "A Change in the Weather", emoji: "🌧️", tier: "expert",
      groups: [
        { name: "Wind names", color: "yellow", why: "A mistral blows through southern France. A harmattan carries dust from the Sahara across West Africa.",
          items: ["Mistral", "Sirocco", "Chinook", "Harmattan"] },
        { name: "Weather maps", color: "green", why: "Isobars join places with the same air pressure. A trough is a long area of relatively low pressure.",
          items: ["Isobar", "Front", "Trough", "Ridge"] },
        { name: "Before STORM", color: "blue", why: "A brainstorm brings a rush of ideas. A sandstorm brings a rush of tiny grains.",
          items: ["Brain", "Sand", "Snow", "Thunder"] },
        { name: "After CLOUD", color: "purple", why: "On cloud nine means very happy. A cloudburst is a sudden heavy fall of rain.",
          items: ["Burst", "Cover", "Nine", "Computing"] },
      ],
    },
    {
      id: "expert19", name: "Order in Court", emoji: "⚖️", tier: "expert",
      groups: [
        { name: "People in a trial", color: "yellow", why: "A witness gives evidence. A bailiff can help keep the courtroom in order.",
          items: ["Juror", "Witness", "Judge", "Bailiff"] },
        { name: "Tennis shots", color: "green", why: "A lob goes high over an opponent. A volley is hit before the ball bounces.",
          items: ["Lob", "Volley", "Slice", "Smash"] },
        { name: "Words after ROYAL", color: "blue", why: "Royal jelly feeds young queen bees. A royal flush is a high hand in poker.",
          items: ["Flush", "Icing", "Jelly", "Blue"] },
        { name: "Words meaning fair", color: "purple", why: "An impartial judge listens to both sides without favouring either.",
          items: ["Just", "Impartial", "Equitable", "Unbiased"] },
      ],
    },
    {
      id: "expert20", name: "Scene Stealers", emoji: "🎬", tier: "expert",
      groups: [
        { name: "Film crew roles", color: "yellow", why: "A gaffer heads the lighting team. A Foley artist recreates everyday sounds to match the action.",
          items: ["Gaffer", "Grip", "Editor", "Foley artist"] },
        { name: "Camera movements", color: "green", why: "A pan turns the camera sideways, a tilt points it up or down, a dolly moves it and a roll tips the horizon.",
          items: ["Pan", "Tilt", "Dolly", "Roll"] },
        { name: "Words after MOVIE", color: "blue", why: "A trailer previews a film. A movie marathon means watching several in a row.",
          items: ["Star", "Theatre", "Trailer", "Marathon"] },
        { name: "Before CUT", color: "purple", why: "A shortcut saves time. An uppercut is a punch that travels upwards.",
          items: ["Short", "Paper", "Hair", "Upper"] },
      ],
    },
    {
      id: "expert21", name: "Far and Wide", emoji: "🧭", tier: "expert",
      groups: [
        { name: "Places in both Britain and the US", color: "yellow", why: "Look for a Cambridge in England and one in Massachusetts. Each of the other three names also crosses the Atlantic.",
          items: ["Newport", "Plymouth", "Cambridge", "York"] },
        { name: "World capitals on the Danube", color: "green", why: "Follow the Danube downstream through the capitals of Austria, Slovakia, Hungary and Serbia.",
          items: ["Vienna", "Bratislava", "Budapest", "Belgrade"] },
        { name: "African lakes", color: "blue", why: "These East African lakes include Tanganyika, one of the deepest lakes in the world.",
          items: ["Victoria", "Tanganyika", "Malawi", "Turkana"] },
        { name: "Names of imaginary map lines", color: "purple", why: "Meridians run between the poles. Parallels circle the globe at a constant latitude.",
          items: ["Equator", "Tropic", "Meridian", "Parallel"] },
      ],
    },
    {
      id: "expert22", name: "Grand Finale", emoji: "🎹", tier: "expert",
      groups: [
        { name: "Keyboard instruments", color: "yellow", why: "A clavichord strikes strings, a harpsichord plucks them and a celesta strikes metal bars.",
          items: ["Organ", "Celesta", "Clavichord", "Harpsichord"] },
        { name: "Instructions to change the sound", color: "green", why: "Get louder, get softer, speed up, slow down. Italian words often give musicians directions.",
          items: ["Crescendo", "Diminuendo", "Accelerando", "Ritardando"] },
        { name: "After GRAND", color: "blue", why: "A grand slam can mean winning every major event. A grand total adds up all the subtotals.",
          items: ["Canyon", "Slam", "Total", "Prize"] },
        { name: "Musical intervals", color: "purple", why: "Count letter names including both ends. From C to G is a fifth.",
          items: ["Third", "Fifth", "Octave", "Seventh"] },
      ],
    },
  ];

  /* Expose for the validator / play-tests. */
  window.CONNECTIONS_PUZZLES = PUZZLES;

  /* ---------- saved progress ----------
     saved["p"+id] : "won" | "lost"    (v1 saves used the numeric index,
     saved["m"+id] : fewest mistakes    which is why the first 26 puzzles
                     on a win (0 = ⭐)  keep their ORIGINAL index as `id`)
     saved.streak / saved.best / saved.lastDay / saved.total : day streak
     saved.tier    : last tier filter chosen
     saved.cur     : the half-finished puzzle, so a reload doesn't lose it */
  const SAVE_KEY = "connections.v1";
  function load() {
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s === "object" && !Array.isArray(s)) return s; }
    catch (e) {}
    return {};
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) {} }
  const saved = load();

  /* ---------- refs ---------- */
  const $ = (id) => document.getElementById(id);
  const el = {
    puzzles: $("puzzles"), puzGrid: $("puz-grid"), play: $("play"),
    solved: $("solved"), board: $("board"), lives: $("lives"), feedback: $("feedback"),
    shuffle: $("shuffle-btn"), deselect: $("deselect-btn"), submit: $("submit-btn"), quit: $("quit-btn"),
    hint: $("hint-btn"), progress: $("puz-progress"), stats: $("stats-line"),
    tierChips: $("tier-chips"), daily: $("daily-btn"), dailyBar: $("daily-bar"),
    resumeBar: $("resume-bar"), resume: $("resume-btn"), resumeDrop: $("resume-drop"),
    puzTitle: $("puz-title"),
    playControls: $("play-controls"), nextControls: $("next-controls"),
    next: $("next-btn"), retry: $("retry-btn"),
  };

  /* ---------- live state ---------- */
  let pi = 0;            // index into PUZZLES
  let tiles = [];        // items still on the board, in display order
  let selected = [];     // items currently selected
  let solvedIdx = [];    // indexes (into puzzle.groups) already found
  let mistakes = 0;
  let over = false;
  let resolving = false;
  let solveTimer = 0;
  let hintTimer = 0;
  let tried = [];        // wrong combos already guessed (repeats are free)
  let hinted = [];       // group indexes whose NAME has been revealed
  let revealed = null;   // one card given away as a last-resort hint
  let filter = TIER_ORDER.indexOf(saved.tier) !== -1 ? saved.tier : "all";

  const puz = () => PUZZLES[pi];
  const livesFor = (p) => (TIERS[p.tier] || TIERS.medium).lives;

  function shuffle(arr) {
    const a = arr.slice();
    for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
    return a;
  }
  function show(section) {
    el.puzzles.classList.toggle("hidden", section !== "puzzles");
    el.play.classList.toggle("hidden", section !== "play");
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }
  function iconFor(item) {
    const p = puz();
    for (const g of p.groups) {
      const k = g.items.indexOf(item);
      if (k !== -1) return (g.icons && g.icons[k]) || "";
    }
    return "";
  }
  function groupIndexOf(item) {
    return puz().groups.findIndex((g) => g.items.indexOf(item) !== -1);
  }

  /* ---------- day streak ---------- */
  function dayKey(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function bumpStreak() {
    const today = dayKey(new Date());
    if (saved.lastDay === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    saved.streak = saved.lastDay === dayKey(y) ? (saved.streak || 0) + 1 : 1;
    saved.lastDay = today;
    if (!saved.best || saved.streak > saved.best) saved.best = saved.streak;
  }
  /* A different puzzle every day, the same one for everyone in the house. */
  function dailyIndex() {
    const s = dayKey(new Date());
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % PUZZLES.length;
  }

  /* ---------- picker ---------- */
  // Keep original indexes for saves, even when showing just the new collection.
  const FIRST_NEW = 47;
  const newOnly = $("new-only");
  newOnly.checked = location.hash === "#new";
  newOnly.addEventListener("change", renderPuzzles);

  function matchesPicker(i, level = filter) {
    return (!newOnly.checked || i >= FIRST_NEW) && (level === "all" || PUZZLES[i].tier === level);
  }

  function renderTierChips() {
    if (!el.tierChips) return;
    el.tierChips.innerHTML = "";
    const opts = [{ id: "all", label: "Everything", emoji: "🔗", who: "" }].concat(
      TIER_ORDER.map((t) => ({ id: t, label: TIERS[t].label, emoji: TIERS[t].emoji, who: TIERS[t].who }))
    );
    opts.forEach((o) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tier-chip" + (filter === o.id ? " on" : "");
      b.dataset.tier = o.id;
      b.setAttribute("aria-pressed", filter === o.id ? "true" : "false");
      b.innerHTML = '<span aria-hidden="true">' + o.emoji + "</span> " + esc(o.label) +
        (o.who ? ' <small>' + esc(o.who) + "</small>" : "");
      b.addEventListener("click", () => {
        filter = o.id; saved.tier = o.id; save(); renderPuzzles();
      });
      el.tierChips.appendChild(b);
    });
  }

  function renderPuzzles() {
    renderTierChips();
    el.puzGrid.innerHTML = "";
    let wins = 0, stars = 0, shown = 0;
    const daily = dailyIndex();

    PUZZLES.forEach((p, i) => {
      const status = saved["p" + p.id];
      if (status === "won") wins++;
      const perfect = status === "won" && saved["m" + p.id] === 0;
      if (perfect) stars++;
      if (!matchesPicker(i)) return;
      shown++;
      const t = TIERS[p.tier] || TIERS.medium;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "puz-card" + (status === "won" ? " solved" : "") + (perfect ? " perfect" : "") +
        (i === daily ? " today" : "");
      const state = perfect ? "⭐ Perfect!" : status === "won" ? "Solved ✓" : status === "lost" ? "Try again!" : "16 cards";
      card.setAttribute("aria-label",
        p.name + ", " + t.label + " level for " + t.who + ". " + state.replace(/[⭐✓]/g, "").trim());
      card.innerHTML =
        '<span class="pz-emoji" aria-hidden="true">' + p.emoji + "</span>" +
        "<h3>" + esc(p.name) + "</h3>" +
        '<span class="pz-tier tier-' + p.tier + '"><span aria-hidden="true">' + t.emoji + "</span> " + t.label + "</span>" +
        '<span class="pz-progress">' + state + "</span>" +
        (i === daily ? '<span class="pz-today">Today’s puzzle</span>' : "");
      card.addEventListener("click", () => startPuzzle(i));
      el.puzGrid.appendChild(card);
    });

    if (shown === 0) {
      const p = document.createElement("p");
      p.textContent = "No puzzles in that level yet.";
      el.puzGrid.appendChild(p);
    }

    if (el.progress) {
      el.progress.textContent = wins === 0
        ? "Pick a puzzle:"
        : wins === PUZZLES.length
          ? "🏆 All " + PUZZLES.length + " puzzles solved — wow!"
          : "Solved " + wins + " of " + PUZZLES.length + " — pick a puzzle:";
    }
    if (el.stats) {
      const bits = [];
      if (saved.streak) bits.push("🔥 " + saved.streak + "-day streak" + (saved.best > saved.streak ? " (best " + saved.best + ")" : ""));
      if (stars) bits.push("⭐ " + stars + " perfect");
      if (saved.total) bits.push("✅ " + saved.total + " puzzles finished");
      el.stats.textContent = bits.join("  ·  ");
    }
    if (el.daily) {
      const dp = PUZZLES[daily];
      const done = saved["p" + dp.id] === "won";
      el.daily.innerHTML = '<span aria-hidden="true">📅</span> Today’s puzzle: ' + esc(dp.name) +
        (done ? " ✓" : "");
      el.daily.onclick = () => startPuzzle(daily);
    }
    renderResumeBar();
  }

  function renderResumeBar() {
    if (!el.resumeBar) return;
    const c = saved.cur;
    const i = c ? PUZZLES.findIndex((p) => p.id === c.id) : -1;
    const restore = i !== -1 ? resumeState(i) : null;
    const usable = !!restore;
    el.resumeBar.classList.toggle("hidden", !usable);
    if (usable) {
      el.resume.innerHTML = '<span aria-hidden="true">↩️</span> Carry on with ' + esc(PUZZLES[i].name) +
        " (" + restore.solved.length + "/4 found)";
      el.resume.onclick = () => resumePuzzle(i);
    }
  }

  /* ---------- play ---------- */
  function startPuzzle(i, restore) {
    settlePending();
    pi = i;
    selected = [];
    revealed = null;
    if (restore) {
      solvedIdx = restore.solved.slice();
      mistakes = restore.mistakes || 0;
      tried = (restore.tried || []).slice();
      hinted = (restore.hinted || []).slice();
      tiles = restore.tiles.slice();
    } else {
      solvedIdx = [];
      mistakes = 0;
      tried = [];
      hinted = [];
      const items = [];
      puz().groups.forEach((g) => g.items.forEach((it) => items.push(it)));
      tiles = shuffle(items);
    }
    over = false;
    el.feedback.textContent = "";
    el.playControls.classList.remove("hidden");
    el.nextControls.classList.add("hidden");
    updateHintBtn();
    renderTitle();
    renderSolved();
    renderBoard();
    renderLives();
    show("play");
    persist();
    if (!restore) window.scrollTo({ top: 0, behavior: "auto" });
  }

  function resumePuzzle(i) {
    const restore = resumeState(i);
    if (!restore) { startPuzzle(i); return; }
    startPuzzle(i, restore);
    flash("Welcome back — carry on! 👋", "var(--purple)");
  }

  function resumeState(i) {
    const c = saved.cur;
    const p = PUZZLES[i];
    if (!c || !p || p.id !== c.id || !Array.isArray(c.tiles)) return null;
    const solved = c.solved === undefined ? [] : c.solved;
    if (!Array.isArray(solved) || solved.length >= p.groups.length ||
        new Set(solved).size !== solved.length ||
        solved.some((k) => !Number.isInteger(k) || k < 0 || k >= p.groups.length)) return null;
    // The remaining board must contain every unsolved card exactly once.
    const remaining = p.groups.filter((g, k) => solved.indexOf(k) === -1).flatMap((g) => g.items);
    if (c.tiles.length !== remaining.length || new Set(c.tiles).size !== c.tiles.length ||
        c.tiles.some((t) => remaining.indexOf(t) === -1)) return null;
    const mistakes = c.mistakes === undefined ? 0 : c.mistakes;
    if (!Number.isInteger(mistakes) || mistakes < 0 || mistakes >= livesFor(p)) return null;
    return {
      solved: solved.slice(), tiles: c.tiles.slice(), mistakes: mistakes,
      tried: Array.isArray(c.tried) ? c.tried.filter((t) => typeof t === "string") : [],
      hinted: Array.isArray(c.hinted) ? [...new Set(c.hinted.filter((k) => Number.isInteger(k) && k >= 0 && k < p.groups.length))] : [],
    };
  }

  function persist() {
    if (over || solvedIdx.length === 4) { delete saved.cur; }
    else saved.cur = { id: puz().id, tiles: tiles, solved: solvedIdx, mistakes: mistakes, tried: tried, hinted: hinted };
    save();
  }

  function renderTitle() {
    if (!el.puzTitle) return;
    const t = TIERS[puz().tier] || TIERS.medium;
    el.puzTitle.innerHTML = '<span aria-hidden="true">' + puz().emoji + "</span> " + esc(puz().name) +
      ' <span class="pz-tier tier-' + puz().tier + '"><span aria-hidden="true">' + t.emoji + "</span> " + t.label + "</span>";
  }

  function renderSolved() {
    el.solved.innerHTML = "";
    solvedIdx.forEach((k) => {
      const g = puz().groups[k];
      const c = COLORS[g.color] || COLORS.purple;
      const row = document.createElement("div");
      row.className = "solved-row";
      row.style.background = c.bg;
      row.style.color = c.ink;
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", g.name + " — " + g.items.join(", ") + ". " + g.why);
      row.innerHTML =
        '<div class="grp-name"><span class="grp-shape" aria-hidden="true">' + c.shape + "</span>" + esc(g.name) + "</div>" +
        '<div class="grp-items">' + esc(g.items.join(" · ")) + "</div>" +
        '<div class="grp-why">' + esc(g.why) + "</div>";
      el.solved.appendChild(row);
    });
  }

  function renderBoard() {
    el.board.dataset.solution = JSON.stringify(puz().groups.map((g) => g.items)); // play-test hook
    el.board.innerHTML = "";
    tiles.forEach((item, n) => {
      const b = document.createElement("button");
      b.type = "button";
      const on = selected.indexOf(item) !== -1;
      const ic = iconFor(item);
      b.className = "tile" + (on ? " selected" : "") + (item.length > 9 ? " long" : "") +
        (ic ? " has-ic" : "") + (revealed === item ? " revealed" : "");
      b.innerHTML = (ic ? '<span class="ic" aria-hidden="true">' + ic + "</span>" : "") +
        '<span class="wd">' + esc(item) + "</span>";
      b.dataset.item = item;
      b.tabIndex = n === 0 ? 0 : -1;
      b.disabled = over || resolving;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", item + (revealed === item ? " (hint card)" : ""));
      b.addEventListener("click", () => toggle(item, b));
      el.board.appendChild(b);
    });
    el.submit.disabled = over || resolving || selected.length !== 4;
  }

  function renderLives() {
    if (over) return;
    const max = livesFor(puz());
    const left = Math.max(0, max - mistakes);
    el.lives.innerHTML = "Guesses left: " +
      '<span class="dot" aria-hidden="true">' + "💜".repeat(left) + "🖤".repeat(mistakes) + "</span>" +
      '<span class="sr-only">' + left + " of " + max + "</span>";
  }

  function toggle(item, btn) {
    if (over || resolving || tiles.indexOf(item) === -1) return;
    const idx = selected.indexOf(item);
    if (idx !== -1) { selected.splice(idx, 1); btn.classList.remove("selected"); btn.setAttribute("aria-pressed", "false"); }
    else {
      if (selected.length >= 4) { flash("Four is the most you can pick — tap one to swap it out.", "var(--purple)"); return; }
      selected.push(item); btn.classList.add("selected"); btn.setAttribute("aria-pressed", "true");
      if (window.SFX) SFX.pop();
    }
    el.submit.disabled = selected.length !== 4;
  }

  function flash(msg, color) { el.feedback.style.color = color; el.feedback.textContent = msg; }

  /* ---------- hints ----------
     Step 1..n: reveal the NAME of a still-hidden group (the kid still
     does the sorting). Last resort: light up ONE card from a hidden
     group so nobody can get properly stuck. Hints never cost a guess. */
  function hiddenGroups() {
    return puz().groups.map((g, k) => k).filter((k) => solvedIdx.indexOf(k) === -1);
  }
  function updateHintBtn() {
    if (!el.hint) return;
    const hidden = hiddenGroups();
    const namesLeft = hidden.some((k) => hinted.indexOf(k) === -1);
    const canReveal = !revealed && hidden.length > 0;
    el.hint.disabled = over || resolving || (!namesLeft && !canReveal);
    el.hint.textContent = el.hint.disabled ? "💡 No more hints" : namesLeft ? "💡 Hint" : "💡 Show me a card";
  }
  function giveHint() {
    if (over || resolving) return;
    const hidden = hiddenGroups();
    const next = hidden.find((k) => hinted.indexOf(k) === -1);
    if (next !== undefined) {
      hinted.push(next);
      const names = hidden.filter((k) => hinted.indexOf(k) !== -1)
        .map((k) => "“" + puz().groups[k].name + "”");
      flash("🕵️ Look for: " + names.join(" and ") + " — which four cards fit?", "var(--blue)");
    } else if (!revealed && hidden.length) {
      const g = puz().groups[hidden[0]];
      revealed = g.items.find((it) => tiles.indexOf(it) !== -1) || null;
      renderBoard();
      flash("🔦 This glowing card belongs to “" + g.name + "” — find its three friends!", "var(--blue)");
    }
    updateHintBtn();
    persist();
  }

  function submit() {
    if (over || resolving || selected.length !== 4) return;
    const k = puz().groups.findIndex((grp) => selected.every((it) => grp.items.indexOf(it) !== -1));
    if (k !== -1) { solveGroup(k); return; }

    // already-guessed combos are free — no guess lost, just a reminder
    const combo = selected.slice().sort().join("|");
    if (tried.indexOf(combo) !== -1) {
      flash("You already tried those four — no guess used! 🔁", "var(--purple)");
      return;
    }
    tried.push(combo);

    // how close were they? (3 of 4 from one group = "one away")
    let best = 0;
    puz().groups.forEach((grp) => {
      const n = selected.filter((it) => grp.items.indexOf(it) !== -1).length;
      if (n > best) best = n;
    });
    mistakes += 1;
    if (window.SFX) SFX.nope();
    [...el.board.children].forEach((b) => {
      if (selected.indexOf(b.dataset.item) !== -1) {
        b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
      }
    });

    if (mistakes >= livesFor(puz())) {
      flash("Out of guesses — here are the answers 💛", "var(--pink)");
      endGame(false);
      return;
    }
    if (best === 3) flash("So close — just one card off! 🤏", "var(--pink)");
    else if (best === 2) flash("Two of those four go together — keep hunting! 💪", "var(--pink)");
    else flash("Not a group — try again! 💪", "var(--pink)");
    renderLives();

    // a kind nudge for the littlest players
    const tier = puz().tier;
    if ((tier === "tot" || tier === "easy") && mistakes === 2 && hinted.length === 0) {
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { hintTimer = 0; giveHint(); }, 1200);
    }
    persist();
  }

  function solveGroup(k) {
    if (resolving || solvedIdx.indexOf(k) !== -1) return;
    resolving = true;
    el.submit.disabled = true;
    el.shuffle.disabled = true;
    el.deselect.disabled = true;
    solvedIdx.push(k);
    const g = puz().groups[k];
    [...el.board.children].forEach((b) => {
      b.disabled = true;
      if (g.items.indexOf(b.dataset.item) !== -1) b.classList.add("pop");
    });
    tiles = tiles.filter((it) => g.items.indexOf(it) === -1);
    selected = [];
    if (revealed && g.items.indexOf(revealed) !== -1) revealed = null;
    flash("Yes! " + g.name + " 🎉", "var(--green)");
    if (window.SFX) SFX.good();
    updateHintBtn();
    persist();
    solveTimer = setTimeout(finishSolve, 350);
  }

  function finishSolve() {
    if (!resolving) return;
    clearTimeout(solveTimer);
    solveTimer = 0;
    resolving = false;
    el.shuffle.disabled = false;
    el.deselect.disabled = false;
    renderSolved();
    renderBoard();
    updateHintBtn();
    if (solvedIdx.length === puz().groups.length) endGame(true);
    else if (tiles.length === 4) {
      flash("Only one group left — you've got this! 🎯", "var(--green)");
    }
  }

  // Finish an earned group before leaving, and keep its delayed work in this round.
  function settlePending() {
    clearTimeout(hintTimer);
    hintTimer = 0;
    finishSolve();
  }

  function endGame(won) {
    if (over) return;
    clearTimeout(hintTimer);
    hintTimer = 0;
    over = true;
    el.submit.disabled = true;
    if (el.hint) el.hint.disabled = true;
    const id = puz().id;
    saved["p" + id] = won ? "won" : "lost";
    if (won && (typeof saved["m" + id] !== "number" || mistakes < saved["m" + id])) saved["m" + id] = mistakes;
    if (won) { saved.total = (saved.total || 0) + 1; bumpStreak(); }
    delete saved.cur;
    save();

    el.playControls.classList.add("hidden");
    el.nextControls.classList.remove("hidden");
    el.retry.classList.toggle("hidden", won);
    const more = nextUnsolved() !== -1;
    el.next.textContent = more ? "Next puzzle ▶" : "🔗 All puzzles";

    if (won) {
      if (window.SFX) SFX.win();
      const perfect = mistakes === 0;
      window.Confetti && Confetti.burst({ count: perfect ? 180 : 100 });
      flash(perfect ? "⭐ PERFECT — no wrong guesses at all! ⭐" : "🏆 You found all four groups! Amazing!", "var(--green)");
      const spare = livesFor(puz()) - mistakes;
      el.lives.textContent = perfect
        ? "A perfect star for this puzzle! ⭐" + (saved.streak > 1 ? "  🔥 " + saved.streak + "-day streak!" : "")
        : "Solved with " + spare + (spare === 1 ? " guess" : " guesses") + " to spare!" +
          (saved.streak > 1 ? "  🔥 " + saved.streak + "-day streak!" : "");
    } else {
      puz().groups.forEach((g, k) => { if (solvedIdx.indexOf(k) === -1) solvedIdx.push(k); });
      tiles = [];
      renderSolved();
      renderBoard();
      el.lives.textContent = "Read the groups above, then tap ↻ to try again — you'll get it! 💪";
    }
    renderPuzzles();
  }

  /* Next puzzle the kid hasn't beaten yet — same tier first, so a
     3-year-old never lands on the grown-up set. */
  function nextUnsolved() {
    const tier = puz().tier;
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 1; k <= PUZZLES.length; k++) {
        const j = (pi + k) % PUZZLES.length;
        if (!matchesPicker(j) || (pass === 0 && PUZZLES[j].tier !== tier)) continue;
        if (saved["p" + PUZZLES[j].id] !== "won") return j;
      }
    }
    return -1;
  }

  /* ---------- keyboard play ----------
     Arrow keys walk the 4×4 grid, Space/Enter picks a card,
     Enter checks when four are chosen. */
  el.board.addEventListener("keydown", (e) => {
    const btns = [...el.board.children];
    const i = btns.indexOf(document.activeElement);
    if (i === -1) return;
    const cols = 4;
    let j = -1;
    if (e.key === "ArrowRight") j = i + 1;
    else if (e.key === "ArrowLeft") j = i - 1;
    else if (e.key === "ArrowDown") j = i + cols;
    else if (e.key === "ArrowUp") j = i - cols;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = btns.length - 1;
    else return;
    e.preventDefault();
    if (j < 0 || j >= btns.length) return;
    btns.forEach((b) => (b.tabIndex = -1));
    btns[j].tabIndex = 0;
    btns[j].focus();
  });
  document.addEventListener("keydown", (e) => {
    if (el.play.classList.contains("hidden")) return;
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    // a focused button handles its own Enter — don't fire twice
    if (k === "enter" && e.target && e.target.tagName === "BUTTON" && e.target.classList.contains("btn")) return;
    if (k === "enter" && selected.length === 4 && !over) { e.preventDefault(); submit(); }
    else if (k === "s" && !over) { e.preventDefault(); doShuffle(); }
    else if (k === "c" && !over) { e.preventDefault(); clearPick(); }
    else if (k === "h" && !over) { e.preventDefault(); giveHint(); }
    else if (k === "escape") { e.preventDefault(); goPicker(); }
  });

  /* ---------- buttons ---------- */
  function doShuffle() {
    if (over || resolving) return;
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.item : null;
    tiles = shuffle(tiles);
    renderBoard();
    persist();
    const safe = window.CSS && CSS.escape ? CSS.escape(focused || "") : String(focused || "").replace(/"/g, '\\"');
    const again = focused && el.board.querySelector('[data-item="' + safe + '"]');
    if (again) { [...el.board.children].forEach((b) => (b.tabIndex = -1)); again.tabIndex = 0; again.focus(); }
    flash("Shuffled! Same cards, new places. 🔀", "var(--purple)");
  }
  function clearPick() { if (!over && !resolving) { selected = []; renderBoard(); flash("", "var(--purple)"); } }
  function goPicker() { settlePending(); renderPuzzles(); show("puzzles"); window.scrollTo({ top: 0, behavior: "auto" }); }

  el.next.addEventListener("click", () => {
    const j = nextUnsolved();
    if (j === -1) goPicker();
    else startPuzzle(j);
  });
  el.retry.addEventListener("click", () => startPuzzle(pi));
  el.submit.addEventListener("click", submit);
  el.deselect.addEventListener("click", clearPick);
  el.shuffle.addEventListener("click", doShuffle);
  if (el.hint) el.hint.addEventListener("click", giveHint);
  el.quit.addEventListener("click", goPicker);
  if (el.resumeDrop) el.resumeDrop.addEventListener("click", () => { delete saved.cur; save(); renderPuzzles(); });

  /* ---------- go ---------- */
  renderPuzzles();
  show("puzzles");
})();
