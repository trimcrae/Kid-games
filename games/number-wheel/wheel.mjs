const STORAGE_KEY = "arcade.number-wheel.max";
const UINT32_RANGE = 2 ** 32;
const SVG_NS = "http://www.w3.org/2000/svg";
const colors = ["#ffce64", "#9adfff", "#ffafd0", "#a6eec3", "#cfb5ff", "#ffba9a"];
const mod = (n, base) => ((n % base) + base) % base;

export function validCount(n) { return Number.isInteger(n) && n >= 2 && n <= 12; }

// Reject the incomplete tail so each wedge has exactly the same number of tickets.
export function pickIndex(count, sample) {
  if (!validCount(count)) throw new RangeError("Expected 2 to 12 numbers");
  const limit = UINT32_RANGE - UINT32_RANGE % count;
  let value;
  do { value = sample(); } while (value >= limit);
  return value % count;
}

export function spinTarget(current, index, count) {
  const landing = mod(-index * 360 / count, 360);
  return current + 5 * 360 + mod(landing - current, 360);
}

function point(radius, degrees) {
  const t = degrees * Math.PI / 180;
  return [160 + radius * Math.sin(t), 160 - radius * Math.cos(t)];
}

function svgNode(name, attrs) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function setup() {
  const rotor = document.querySelector(".wheel-rotor");
  const sectors = document.querySelector("#sectors");
  const range = document.querySelector("#wheel-max");
  const button = document.querySelector("#spin");
  const result = document.querySelector("#wheel-result");
  const odds = document.querySelector("#wheel-odds");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let count = 4;
  let angle = 0;
  let spinning = false;
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    if (validCount(saved)) count = saved;
  } catch { /* Play without storage. */ }

  function draw() {
    const width = 360 / count;
    const nodes = [];
    for (let i = 0; i < count; i++) {
      const center = i * width;
      const a = point(148, center - width / 2).join(" ");
      const b = point(148, center + width / 2).join(" ");
      const [x, y] = point(104, center);
      const colorIndex = i === count - 1 && i % colors.length === 0 ? 2 : i % colors.length;
      const path = svgNode("path", { d: `M160 160 L${a} A148 148 0 0 1 ${b} Z`, fill: colors[colorIndex], stroke: "#241a47", "stroke-width": 2, "data-number": i + 1 });
      const text = svgNode("text", { x, y, "font-size": count > 8 ? 27 : 37 });
      text.textContent = i + 1;
      nodes.push(path, text);
    }
    sectors.replaceChildren(...nodes);
    odds.textContent = `Every number has a 1 in ${count} chance on each spin.`;
    angle = 0;
    rotor.style.transform = "rotate(0deg)";
    delete result.dataset.win;
    result.textContent = "Ready to spin";
  }

  range.value = count;
  draw();
  range.addEventListener("change", () => {
    const next = Number(range.value);
    if (spinning || !validCount(next)) { range.value = count; return; }
    count = next;
    try { localStorage.setItem(STORAGE_KEY, String(count)); } catch { /* Optional. */ }
    draw();
  });

  button.addEventListener("click", async () => {
    if (spinning) return;
    spinning = true;
    button.setAttribute("aria-disabled", "true");
    range.disabled = true;
    delete result.dataset.win;
    result.textContent = "Spinning…";
    const random = new Uint32Array(1);
    const index = pickIndex(count, () => globalThis.crypto.getRandomValues(random)[0]);
    const final = spinTarget(angle, index, count);
    if (!motion.matches && rotor.animate) {
      try {
        const animation = rotor.animate(
          [{ transform: `rotate(${angle}deg)` }, { transform: `rotate(${final}deg)` }],
          { duration: 2300, easing: "cubic-bezier(.16,.6,.18,1)", fill: "forwards" }
        );
        try { await animation.finished; } catch { /* A cancelled animation still has a fair result. */ }
        animation.cancel();
      } catch { /* Animation is optional. */ }
    } else {
      // Separate status updates even on reduced-motion devices.
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    angle = mod(final, 360);
    rotor.style.transform = `rotate(${angle}deg)`;
    result.dataset.win = "";
    result.textContent = `You spun ${index + 1}!`;
    button.removeAttribute("aria-disabled");
    range.disabled = false;
    spinning = false;
  });
}

if (typeof document !== "undefined") setup();
