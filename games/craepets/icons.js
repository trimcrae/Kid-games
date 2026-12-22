/* Small painted signs for the valley. Draw at 48 units, with one shared outline
   and flat, inset shadows so they stay readable even at phone sizes. */
window.CPIcon = (function () {
  "use strict";

  var ink = "#48314f", paper = "#fff6d9", gold = "#ffcf46", amber = "#f18b29";
  var berry = "#ff5966", red = "#cf3456", leaf = "#8ed94c", green = "#29a679";
  var sky = "#73deff", blue = "#398eda", lilac = "#b499ff", purple = "#8257d7";

  function path(d, fill, stroke, width) {
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + (stroke || "none") +
           '" stroke-width="' + (width || 3) + '"/>';
  }
  function paint(d, fill) { return path(d, fill, ink); }
  function line(d, color, width) { return path(d, "none", color || ink, width); }
  function shine(d) { return line(d, "#fffcef", 3); }
  function dot(x, y, r, fill, stroke) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill +
           '" stroke="' + (stroke || "none") + '" stroke-width="3"/>';
  }
  function group(transform, art) { return '<g transform="' + transform + '">' + art + '</g>'; }

  var egg = paint("M7 27C7 17 15 3 24 3S41 17 41 27C41 39 34 45 24 45S7 39 7 27Z", paper) +
    path("M9 30Q21 43 34 31Q40 25 34 12C44 27 39 43 24 43Q11 43 9 30", "#f4c684") +
    dot(24, 13, 4, berry) + dot(32, 26, 5, lilac) + dot(16, 28, 4, sky) +
    shine("M13 21Q14 17 17 14");

  var sword = paint("M17 30L29 10L44 4L39 19L19 32Z", "#ecfcff") +
    path("M18 30L41 7L38 18L20 31Z", "#81c8eb") +
    paint("M16 26L5 37Q1 40 5 44Q9 47 12 43L22 32Z", purple) +
    paint("M9 26Q7 22 12 21L28 37Q27 42 23 40Z", gold) + dot(8, 40, 2, gold);

  var speaker = paint("M4 19Q4 16 7 16H13L24 7Q28 4 28 10V38Q28 44 24 41L13 32H7Q4 32 4 29Z", sky) +
    path("M6 25Q20 25 26 17V40L14 30H7Z", blue) + line("M13 17V31", ink, 2.5) +
    shine("M18 17L23 13");

  var art = {
    map: paint("M4 11L17 5L30 11L44 6V37L30 43L17 37L4 43Z", paper) +
      path("M17 7L30 13V41L17 35Z", "#efc481") +
      path("M6 32Q10 23 16 25V35L6 40Z", leaf) +
      path("M19 27L29 32L42 27V36L30 41L19 36Z", sky) +
      line("M17 6V36M30 12V42", ink, 2) +
      line("M9 18L10 19M14 24L15 25M21 29L22 29", red, 3.5) +
      paint("M31 29Q20 20 20 13A11 11 0 0 1 42 13Q42 20 31 29Z", berry) +
      dot(31, 13, 4.6, paper, ink),

    nest: paint("M18 22Q6 22 4 9Q16 8 18 22Z", leaf) +
      paint("M10 26Q2 22 3 18Q14 16 17 26Z", green) +
      group("translate(10 2) scale(.74)", egg) +
      paint("M3 24Q22 32 45 24Q44 43 24 44Q5 43 3 24Z", "#c57640") +
      path("M5 26Q24 33 43 26L41 31Q16 33 9 36Z", gold) +
      line("M8 35Q32 34 44 29M15 41Q28 40 39 35", ink, 2.3) +
      shine("M10 29L15 30"),

    home: paint("M8 19V39Q8 43 12 43H36Q40 43 40 39V19L24 6Z", paper) +
      path("M10 29L24 17L38 29V23L24 11L10 23ZM10 39H38V41H10Z", "#f5b061") +
      paint("M17 43V32A7 7 0 0 1 31 32V43Z", "#ab623e") + dot(26, 35, 1.8, gold) +
      paint("M32 13V6H39V19Z", "#c6744a") +
      paint("M3 20L20 5Q24 1 28 5L45 20Q45 28 39 25L24 12L9 25Q3 28 3 20Z", berry) +
      path("M5 22L24 8L43 22Q43 26 38 22L24 10L10 22Q6 25 5 22", red) +
      shine("M14 14L22 7"),

    farm: paint("M6 24C5 10 24 8 34 13Q48 19 36 34Q23 50 16 42Q8 35 6 24Z", berry) +
      path("M9 29Q17 39 30 29Q38 22 35 15Q47 22 32 36Q17 51 9 29Z", red) +
      paint("M22 13Q20 5 29 3L31 11Q36 7 44 12L34 18Q35 23 30 25L24 18L16 20L18 14L11 8Q19 6 22 13Z", leaf) +
      line("M16 27L15 28M25 25L24 26M21 34L20 35M31 30L30 31", "#ffe58c", 3.5) +
      shine("M10 24Q10 20 13 18"),

    well: paint("M3 13Q12 9 24 17Q36 9 45 13V41Q35 38 24 44Q13 38 3 41Z", purple) +
      paint("M6 7Q15 4 24 11Q33 4 42 7V35Q33 33 24 39Q15 33 6 35Z", paper) +
      path("M25 12Q32 7 40 8L40 33Q33 31 25 37Z", "#ffe1a7") +
      line("M24 12V38", ink, 2.5) +
      line("M11 16L18 18M11 23L18 25M30 24L36 22M30 30L36 28", "#c28564", 2.5) +
      path("M29 8Q32 6 37 6V19L33 16L29 20Z", berry, ink, 2),

    pool: paint("M4 32V27A20 20 0 0 1 44 27V32H30V27A6 6 0 0 0 18 27V32Z", berry) +
      line("M10 30V27A14 14 0 0 1 38 27V30", gold, 4) +
      line("M14 30V27A10 10 0 0 1 34 27V30", "#42d3ce", 4) +
      shine("M11 17Q14 12 20 11") +
      paint("M8 40Q0 39 4 32Q4 27 11 26Q16 25 18 31Q25 37 18 40ZM40 40Q48 39 44 32Q44 27 37 26Q32 25 30 31Q23 37 30 40Z", "#f2fbff") +
      line("M7 36H16M32 36H41", "#a2deff"),

    games: paint("M5 19Q8 6 19 11Q24 13 29 11Q40 6 43 19L46 34Q45 46 35 39L29 32H19L13 39Q3 46 2 34Z", lilac) +
      path("M4 30Q7 40 17 28H31Q43 40 43 26Q47 47 35 37L30 31H18L11 39Q4 43 4 30Z", purple) +
      line("M10 22H20M15 17V27", ink, 4.5) + dot(31, 24, 4.2, ink) + dot(31, 24, 3, gold) +
      dot(37, 18, 4.2, ink) + dot(37, 18, 3, berry) + shine("M9 17L12 14M34 13L38 14"),

    market: paint("M8 15H40V43H8Z", "#ffcb81") +
      paint("M13 43V32Q13 28 17 28H22V43Z", "#bd7346") +
      path("M27 28H35V36H27Z", sky, ink, 2.5) +
      paint("M3 18L9 6H39L45 18Q45 26 35 22Q29 26 24 22Q19 26 13 22Q3 26 3 18Z", berry) +
      path("M13 20L16 8H21L20 21Q16 24 13 20ZM35 20L32 8H27L28 21Q32 24 35 20Z", paper) +
      line("M4 18H44", ink, 2) + shine("M11 10L9 14"),

    stall: paint("M12 29L21 17Q26 9 21 5L15 12Q13 4 5 4L7 13L2 15Z", leaf) +
      paint("M15 29Q5 14 17 14Q26 13 27 32Z", amber) +
      paint("M24 30C21 23 22 17 28 16C43 11 43 26 35 31Z", berry) +
      paint("M31 15Q30 5 42 6Q42 16 31 15Z", green) +
      paint("M6 26H42L39 39Q38 43 34 43H14Q10 43 9 39Z", "#d47d38") +
      line("M16 30L17 38M24 30V38M32 30L31 38", "#ffe297") +
      paint("M6 23H42Q48 26 42 30H6Q0 26 6 23Z", gold),

    arena: group("translate(48 0) scale(-1 1)", sword) + sword,

    bag: paint("M16 13V10Q16 3 24 3Q32 3 32 10V13Z", amber) +
      paint("M4 29Q4 25 9 25H39Q44 25 44 29V38Q44 41 39 41H9Q4 41 4 38Z", purple) +
      paint("M9 22Q9 9 23 9Q39 9 39 22V40Q39 44 35 44H13Q9 44 9 40Z", berry) +
      path("M11 32Q36 32 34 13Q38 16 37 25V40Q37 42 34 42H13Q11 42 11 40Z", red) +
      paint("M14 33Q14 29 18 29H30Q34 29 34 33V39H14Z", lilac) +
      line("M18 34H29", paper, 2.5) +
      paint("M19 17H29V20A5 5 0 0 1 19 20Z", gold) + shine("M13 21Q13 17 16 15"),

    quests: paint("M9 5H38Q45 5 44 16H12Z", "#f1aa56") +
      paint("M3 36Q11 36 9 20Q5 5 14 5H38Q32 5 34 21Q37 43 27 43H9Q3 43 3 36Z", paper) +
      path("M5 36H21Q21 41 26 42H10Q5 42 5 36Z", "#ffc46b", ink, 2.4) +
      line("M15 14H27M16 21H24M16 28H21", "#9b6655", 2.7) +
      paint("M28 27L27 44L34 40L41 44L39 27Z", berry) +
      dot(34, 28, 8, gold, ink) + dot(34, 28, 4, amber) + shine("M31 26L33 25"),

    diary: group("rotate(-12 24 24)",
      paint("M8 11Q8 6 13 6H39V43H13Q8 43 8 38Z", purple) +
      path("M38 35V40H13Q9 38 13 35Z", paper) +
      paint("M8 12Q8 5 13 5H38V33H13Q8 33 8 38Z", lilac) +
      path("M10 11Q10 6 15 7V31L10 33Z", purple) +
      line("M14 6V32", ink, 2) +
      path("M25 27Q12 17 21 13Q24 12 26 16Q30 10 34 15Q37 19 25 27Z", "#ff85a3", ink, 2.2) +
      line("M17 37H32", "#eca078", 2)),

    case: paint("M13 11H3Q2 26 17 27L31 27Q46 26 45 11H35L35 16H39Q39 21 32 21H16Q9 21 9 16H13Z", amber) +
      paint("M21 23L20 35L15 38H33L28 35L27 23Z", gold) +
      paint("M10 6H38L36 19Q35 28 24 31Q13 28 12 19Z", gold) +
      path("M13 16Q21 32 32 14L34 8H36L34 21Q32 27 24 29Q14 27 13 16Z", amber) +
      path("M24 9L27 14L33 15L28 19L29 25L24 22L19 25L20 19L15 15L21 14Z", "#fff8b0", "#a5542b", 1.5) +
      shine("M14 10H18") + paint("M13 38H35L37 44H11Z", "#ab5d42"),

    walk: paint("M9 8H29L27 21Q28 25 38 26Q44 27 44 37H6L9 24Z", "#c67746") +
      path("M11 15H17L14 26Q12 31 38 31L42 36H8Z", "#995341") +
      paint("M7 5H31V13H7Z", gold) +
      line("M21 18H26M20 23H25M24 29L27 27", paper) +
      paint("M6 35Q17 33 23 35Q33 37 44 34V41L30 44L17 41L15 43H5Z", purple) +
      shine("M10 9H18M35 30L39 31"),

    news: paint("M18 4Q21 19 34 22Q21 25 18 41Q14 25 2 22Q14 19 18 4Z", gold) +
      path("M18 22H29Q22 24 18 34ZM18 11V22H8Q15 19 18 11", amber) +
      paint("M36 3Q37 10 45 12Q37 13 36 20Q34 13 27 12Q34 10 36 3Z", "#ff8ca1") +
      paint("M34 28Q36 35 43 37Q36 38 34 45Q32 38 25 37Q32 35 34 28Z", sky),

    Food: paint("M7 30Q1 12 15 12Q19 12 24 15Q30 12 34 13Q45 16 41 30Q35 48 24 42Q13 48 7 30Z", berry) +
      path("M8 29Q15 39 27 34Q39 28 36 15Q46 22 36 37Q31 44 24 40Q16 45 8 29Z", red) +
      line("M24 17Q24 9 19 5", ink, 4) +
      paint("M24 12Q25 2 38 4Q36 14 24 12Z", leaf) +
      shine("M11 25Q11 19 16 18"),

    Happy: paint("M24 43C19 41 3 29 3 16C3 5 17 1 24 13C31 1 45 5 45 16C45 29 29 41 24 43Z", berry) +
      path("M9 28Q33 42 42 11Q49 23 24 41Q14 35 9 28Z", red) +
      dot(15, 20, 2.4, ink) + dot(33, 20, 2.4, ink) +
      line("M19 25Q24 31 29 25", ink) + shine("M8 16Q8 12 13 11"),

    Energy: paint("M17 4H38L28 19H41L16 45L20 28H7Z", gold) +
      path("M10 26L24 22L20 39L37 21H24L35 6H30Z", amber) +
      shine("M15 18L20 8H28"),

    Clean: dot(17, 29, 14, sky, ink) +
      path("M6 34Q23 42 28 23Q34 33 23 40Q10 45 6 34", blue) +
      shine("M9 28Q10 22 15 21") +
      dot(33, 15, 11, lilac, ink) + shine("M28 13L31 10") +
      dot(39, 37, 6, "#a0fae7", ink) +
      paint("M10 2Q10 7 16 8Q10 9 10 14Q9 9 4 8Q9 7 10 2Z", paper),

    coin: dot(24, 24, 21, amber, ink) +
      dot(24, 22, 18.7, gold) + dot(24, 22, 13, "#ffae2a", "#e6891c") +
      path("M24 10L28 18L37 20L30 26L31 35L24 30L17 35L18 26L11 20L20 18Z", "#fff49d", "#c57521", 1.8) +
      shine("M9 16Q11 11 16 9M35 35L38 31"),

    ball: dot(24, 24, 20, leaf, ink) +
      path("M6 30Q29 50 41 16Q47 35 29 42Q13 46 6 30", green) +
      line("M8 15Q34 12 33 40M6 27Q21 29 21 42", paper, 4) +
      shine("M17 10L20 9"),
    rest: paint("M32 5A20 20 0 1 0 43 31A17 17 0 0 1 32 5Z", gold) +
      path("M6 25Q16 42 39 33Q18 56 6 25", amber) +
      paint("M35 6L38 13L45 16L38 19L35 26L32 19L25 16L32 13Z", paper),
    hat: paint("M4 31C0 16 43 10 45 26S7 47 4 31Z", gold) +
      paint("M11 27Q7 8 22 7Q34 5 36 23Q27 31 11 27Z", gold) +
      paint("M10 21Q23 24 35 17L36 23Q28 30 11 27Z", purple) +
      dot(33,22,6,berry,ink) + dot(33,22,2,paper),
    egg: egg,
    voice: speaker + line("M34 17Q40 24 34 31M39 12Q51 24 39 36", ink, 3.5),
    mute: speaker + line("M34 19L44 29M44 19L34 29", red, 4.5),
    help: dot(24, 24, 21, purple, ink) + dot(23, 22, 18, lilac) +
      line("M16 17C16 7 33 7 32 17C32 23 24 22 24 28", ink, 7) + dot(24, 36, 3.5, ink)
  };

  return function (key) {
    if (!Object.prototype.hasOwnProperty.call(art, key)) return "";
    return '<svg class="cp-icon" width="1.3em" height="1.3em" viewBox="0 0 48 48" ' +
      'aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">' +
      art[key] + "</svg>";
  };
})();
