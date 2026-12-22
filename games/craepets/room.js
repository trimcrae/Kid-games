/* Painted details for the home scene. The existing wall, floor, window,
   weather and placed items still come from the save. Each drawing has its
   own viewBox so only the floor, light and rug stretch with the room. */
window.CPRoom = (function () {
  "use strict";

  function painting(cls, size, art, stretch) {
    return '<svg aria-hidden="true" class="nest-' + cls + '" viewBox="0 0 ' + size + '"' +
      (stretch ? ' preserveAspectRatio="none"' : '') + '>' + art + '</svg>';
  }
  function gradient(name, stops, axis) {
    var tag = axis === "spot" ? "radialGradient" : "linearGradient";
    var dir = axis === "y" ? ' x2="0" y2="1"' : axis === "spot" ? "" : ' x2="1" y2=".15"';
    return '<' + tag + ' id="nr-' + name + '"' + dir + '>' +
      stops.split(" ").map(function (stop, i, list) {
        var pair = stop.split("/");
        return '<stop offset="' + i / (list.length - 1) + '" stop-color="#' + pair[0] +
          '" stop-opacity="' + (pair[1] || "1") + '"/>';
      }).join("") + '</' + tag + '>';
  }
  // One set of swatches shared across the room.
  var paint = painting("paint", "1 1", '<defs>' +
    gradient("pine", "ffdc90 e89655 b96139 8d4832", "y") +
    gradient("glow", "fffca6 ffa829/.44 ff8924/0", "spot") +
    gradient("shade", "3e1322/.72 401523/.45 4b182c/0", "spot") +
    gradient("petal", "fffde5 ffd8a6", "y") +
    gradient("jade", "21676a 59c6a0 48b693 228084 114657") +
    gradient("cloth", "166677 2eafa3 9ff3c3 32988b 1b6973 51c4ab bdedb6") +
    gradient("hat", "ffca63 ff7351 d44139 a22f36", "y") +
    gradient("mat", "ffdb96 d98051 b54c42", "y") +
    '<g id="nr-leaf"><path d="M0 0Q-19-14-4-27Q1-31 3-38Q22-14 0 0Z" fill="url(#nr-leaf-green)"/>' +
    '<path d="M0 0Q-19-14-4-27Q1-31 3-38Q-2-21 0 0" fill="#fff580" opacity=".37"/>' +
    '<path d="M0 0Q-2-19 2-30" stroke="#254e40" stroke-width="1.2" fill="none" opacity=".5"/></g>' +
    gradient("leaf-green", "a5cb45 63aa47 23795e", "y") +
    '<g id="nr-pot"><path d="M-24-34L-19-7Q-18 1 0 1Q18 1 19-7L24-34Z" fill="url(#nr-pot-fill)"/>' +
    '<path d="M-23-28Q0-22 23-28L24-35H-24Z" fill="#4b1734" opacity=".3"/>' +
    '<rect x="-27" y="-41" width="54" height="11" rx="4" fill="url(#nr-pot-fill)"/>' +
    '<ellipse cy="-40" rx="25" ry="4" fill="#692b2a" stroke="#ffbe74" stroke-width="2"/>' +
    '<path d="M-20-19L-14-13L-8-17L0-10L8-17L14-13L20-19" fill="none" stroke="#ffe797" stroke-width="3"/></g>' +
    gradient("pot-fill", "bd5134 ff8e51 ffb756 f28649 b7463a 823335") +
    '<g id="nr-flower">' + [0,60,120,180,240,300].map(function (angle) {
      return '<ellipse cy="-6" rx="4" ry="6" transform="rotate(' + angle + ')" fill="url(#nr-petal)"/>';
    }).join("") + '<circle r="5" fill="#e58932"/><circle cy="-1" r="4" fill="#ffd543"/></g>' +
    '</defs>');

  function foliage(x, y, size) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + size + ')"><use href="#nr-pot"/>' +
      [[-46, 1.7], [26, 1.9], [-8, 2.1], [61, 1.5], [-68, 1.4], [37, 1.3], [-26, 1.5], [93, 1], [-90, 0.85]].map(function (p) {
        return '<use href="#nr-leaf" transform="translate(0 -40) rotate(' + p[0] + ') scale(' + p[1] + ')"/>';
      }).join("") + '</g>';
  }

  // The lamp and little row of story books are built into the ledge.
  function books() {
    return ["2d787b", "58c5a6", "e98b3e", "d9554a", "435784", "6aa9ac", "e5604e"].map(function (color, i) {
      var h = [51, 45, 57, 50, 39, 49, 47][i];
      return '<g transform="translate(' + (38 + i * 15) + ' 179) rotate(' + (i > 4 ? 14 : 0) + ')">' +
        '<rect y="-' + h + '" width="15" height="' + h + '" rx="3" fill="#' + color + '"/>' +
        '<path d="M2 -5H13M2 -9H13M2 -' + (h - 6) + 'H13" stroke="#ffdb80" stroke-width="2"/>' +
        '<rect x="2" y="-' + h + '" width="3" height="' + h + '" rx="1" fill="white" opacity=".27"/>' +
        '<path d="M14 0V-' + (h - 2) + '" stroke="#4d2427" stroke-width="2" opacity=".4"/></g>';
    }).join("");
  }
  var shelf = painting("shelf", "250 225",
    '<ellipse cx="125" cy="208" rx="125" ry="17" fill="url(#nr-shade)"/>' +
    '<path d="M27 112H220V203H27Z" fill="#6c3529" stroke="#924b2e" stroke-width="6"/>' +
    '<rect x="27" y="112" width="193" height="76" fill="url(#nr-shade)"/>' +
    '<path d="M17 210V111H37V210ZM207 210V111H227V210Z" fill="url(#nr-pine)"/>' +
    '<rect x="16" y="178" width="213" height="17" rx="4" fill="url(#nr-pine)"/>' +
    '<rect x="9" y="100" width="227" height="18" rx="5" fill="url(#nr-pine)" stroke="#9e512e" stroke-width="2"/>' +
    '<path d="M14 101H231L218 95H29Z" fill="#ffca76"/>' +
    '<path d="M18 105H227M20 181H225" stroke="#ffe0a2" stroke-width="3"/>' +
    '<path d="M26 111Q115 107 201 112M35 189Q76 186 118 188" fill="none" stroke="#87422b" opacity=".45" stroke-width="2"/>' +
    books() +
    '<path d="M153 175Q148 159 152 150Q175 141 200 150Q204 161 199 175Q177 181 153 175Z" fill="url(#nr-jade)"/>' +
    '<path d="M151 155Q175 150 201 155" fill="none" stroke="#f8e19c" stroke-width="3"/>' +
    foliage(53, 99, 0.76) +
    '<g transform="translate(172 100)"><ellipse rx="43" ry="5" fill="url(#nr-shade)"/>' +
    '<circle r="99" cy="-32" fill="url(#nr-glow)"/>' +
    '<path d="M-27-6Q-15-16-16-47H17Q13-18 27-6Q29 1 0 1Q-29 1-27-6Z" fill="url(#nr-petal)"/>' +
    '<ellipse cy="-37" rx="42" ry="8" fill="#ffffba"/>' +
    '<path d="M-44-39C-38-92 30-100 44-39Q45-33 35-35Q2-43-35-35Q-45-33-44-39Z" fill="url(#nr-hat)"/>' +
    '<g fill="#fffed2"><ellipse cx="-18" cy="-63" rx="10" ry="7" transform="rotate(-34 -18 -63)"/>' +
    '<circle cx="12" cy="-55" r="7"/><circle cx="-30" cy="-46" r="5"/><circle cx="31" cy="-47" r="4"/></g></g>');

  var drape = '<g id="nr-drape"><path d="M0 6L82-7Q75 63 15 123Q28 158 31 211Q17 209 5 219Q-10 208-24 213Q-20 154 0 123Q-11 60 0 6Z" fill="url(#nr-cloth)"/>' +
    '<path d="M60 5Q51 73 8 122Q17 171 15 212M31 3Q22 87 5 123Q-5 170-9 211" fill="none" stroke="#0d5467" stroke-width="5" opacity=".25"/>' +
    '<path d="M80 4Q72 66 15 123Q26 164 29 207Q17 202 5 212Q-9 203-22 207" stroke="#fbe6a1" stroke-width="5" fill="none"/>' +
    '<rect x="-6" y="119" width="25" height="12" rx="4" fill="url(#nr-pine)"/>' +
    '<path d="M14 125L25 145" stroke="#ffb442" stroke-width="4"/><circle cx="25" cy="145" r="6" fill="#ffe390"/></g>';
  var curtains = painting("curtains", "300 230",
    '<rect x="6" y="1" width="288" height="9" rx="4" fill="url(#nr-pine)"/>' +
    '<rect x="25" y="204" width="250" height="14" rx="4" fill="url(#nr-pine)"/>' +
    '<g transform="translate(34)">' + drape + '</g><use href="#nr-drape" transform="translate(266) scale(-1 1)"/>');

  var rug = painting("rug", "600 150",
    '<ellipse cx="300" cy="86" rx="300" ry="66" fill="url(#nr-shade)"/>' +
    '<ellipse cx="300" cy="76" rx="266" ry="63" fill="#a54235" stroke="#fbd287" stroke-width="16" stroke-dasharray="2 3"/>' +
    '<ellipse cx="300" cy="69" rx="267" ry="62" fill="url(#nr-mat)" stroke="#aa4937" stroke-width="3"/>' +
    '<g transform="translate(300 69) scale(1 .23)" fill="none">' +
    '<circle r="254" stroke="#ffebac" stroke-width="8"/>' +
    '<circle r="230" stroke="#ffe7a1" stroke-width="21" stroke-dasharray="5 10"/>' +
    '<circle r="210" fill="#ffe2a1" stroke="#a34838" stroke-width="5"/>' +
    '<circle r="193" fill="#5ba990" stroke="#fff5c8" stroke-width="7"/>' +
    '<circle r="175" stroke="#1e7877" stroke-width="4"/>' +
    '<circle r="158" stroke="#e7eeae" stroke-width="12" stroke-dasharray="16 9"/>' +
    '<circle r="126" stroke="#449887" stroke-width="28" fill="#67b5a1"/></g>', true);

  var lights = painting("lights", "500 80",
    '<path d="M-15 1Q250 86 515 1" stroke="#713e30" fill="none" stroke-width="3"/>' +
    [0,1,2,3,4,5,6,7,8].map(function (i) {
      var x = 26 + i * 56;
      var y = 44 - 0.00061 * Math.pow(x - 250, 2);
      return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-3" y="-1" width="6" height="10" rx="2" fill="#965435"/>' +
        '<circle cy="12" r="26" fill="url(#nr-glow)"/><ellipse cy="12" rx="5" ry="7" fill="#ffffbf"/></g>';
    }).join(""));

  var plant = painting("plant", "140 130", '<ellipse cx="70" cy="122" rx="67" ry="8" fill="url(#nr-shade)"/>' +
    foliage(70, 120, 1.04) +
    '<use href="#nr-flower" transform="translate(45 58) scale(.86)"/>' +
    '<use href="#nr-flower" transform="translate(75 34) scale(1.15)"/>' +
    '<use href="#nr-flower" transform="translate(93 69) scale(.75)"/>');
  var rays = painting("rays", "500 300",
    '<path d="M399 21L64 300H172L412 63ZM417 68L207 300H230L428 69ZM437 74L253 300H329L457 73Z" fill="#fffac4"/>' +
    '<ellipse cx="415" cy="62" rx="165" ry="160" fill="url(#nr-glow)"/>', true);

  // Small valley landscape hung between the lamp and the pet.
  var picture = painting("picture", "128 104",
    '<path d="M31 29L64 4L97 29" stroke="#9a4c29" fill="none" stroke-width="3"/>' +
    '<circle cx="64" cy="5" r="4" fill="#bc773e"/>' +
    '<rect x="3" y="19" width="122" height="82" rx="6" fill="url(#nr-pine)" stroke="#7c4328" stroke-width="3"/>' +
    '<rect x="12" y="27" width="104" height="65" rx="2" fill="#fff7d4"/>' +
    '<rect x="19" y="34" width="90" height="51" fill="#8fd7ef"/>' +
    '<circle cx="84" cy="51" r="11" fill="#ffe794"/>' +
    '<path d="M19 70L48 40L78 69L90 62L109 71V85H19Z" fill="#519b9d"/>' +
    '<path d="M34 54L48 40L62 54L51 52L47 55L42 51Z" fill="#fffbda"/>' +
    '<path d="M19 73Q41 60 66 72Q83 61 109 71V85H19Z" fill="#9bcc62"/>' +
    '<path d="M19 76Q36 70 57 77Q86 82 109 73V85H19Z" fill="#4f935a"/>');

  function vine(length, side) {
    var leaves = "";
    for (var i = 0; i < length; i++) {
      var angle = i % 2 ? -137 : 139;
      leaves += '<use href="#nr-leaf" transform="translate(' + (52 + Math.sin(i) * 6) + ' ' +
        (i * 13 - 6) + ') rotate(' + angle + ') scale(' + (1.1 - i * 0.035) + ')"/>';
    }
    return painting("vine " + side, "100 180",
      '<path d="M52 0Q67 30 52 60T52 ' + length * 13 + '" stroke="#496835" stroke-width="4" fill="none"/>' + leaves);
  }
  var greenery = vine(6, "left") + vine(11, "right");

  var platform = painting("rug", "600 150",
    '<ellipse cx="300" cy="86" rx="300" ry="66" fill="url(#nr-shade)"/>' +
    '<ellipse cx="300" cy="79" rx="252" ry="57" fill="#273254" stroke="#375584" stroke-width="8"/>' +
    '<ellipse cx="300" cy="70" rx="256" ry="60" fill="#284269" stroke="#8b9fd4" stroke-width="6"/>' +
    '<ellipse cx="300" cy="69" rx="232" ry="52" fill="none" stroke="#73fbff" stroke-width="7" stroke-dasharray="42 7"/>' +
    '<ellipse cx="300" cy="70" rx="207" ry="43" fill="#72bfda" stroke="#5686be" stroke-width="7"/>', true);

  // The walls and floors use the player's colours. The woodwork and
  // curtains draw their accents from the house itself.
  var accents = {
    "Space": "metal", "The Frozen North": "frost", "The Sky": "frost",
    "The Shore": "sea", "Under the Sea": "sea", "The Pond": "sea",
    "The Kingdom": "rose", "Sugar Hill": "rose", "Deep Down": "rose",
    "The Firelands": "ember"
  };

  function interior(house, wall, floor, view) {
    var accent = accents[house.world] || "";
    var space = accent === "metal";
    var windowOpen = view.id !== "none";
    return '<span aria-hidden="true" class="nest-joinery ' + accent +
      (wall.id === 'straw' ? ' straw' : '') + (floor.id === 'earth' ? ' earth' : '') + '">' +
      paint + '<span class="nest-panels"></span><span class="nest-posts"></span>' +
      (space ? platform : rug + shelf + picture + plant + greenery) + lights +
      (windowOpen ? (space ? '' : curtains) + rays + '<span class="nest-dust"></span>' : '') + '</span>';
  }
  return { interior: interior };
}());
