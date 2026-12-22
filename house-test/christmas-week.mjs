// One event, using the player's local date. Independent of the learning
// games' calendar, saved rewards and the walk's Rochester weather.
export function isChristmasWeek(date) {
  return date.getFullYear() === 2026 && date.getMonth() === 11 &&
    date.getDate() >= 22 && date.getDate() <= 28;
}

export let christmasWeek = isChristmasWeek(new Date());
const cleanup = new Set();
export function onChristmasEnd(fn) {
  if (christmasWeek) cleanup.add(fn);
}

// A tab can stay open for days or return from the back-forward cache.
// End the event in place without reloading or interrupting a game.
if (christmasWeek && typeof window !== 'undefined' && window.addEventListener) {
  let timer;
  function checkDate() {
    clearTimeout(timer);
    const now = new Date();
    if (isChristmasWeek(now)) {
      timer = setTimeout(checkDate, new Date(2026, 11, 29) - now);
      return;
    }
    christmasWeek = false;
    window.removeEventListener('pageshow', checkDate);
    window.removeEventListener('focus', checkDate);
    for (const fn of cleanup) fn();
    cleanup.clear();
  }
  checkDate();
  window.addEventListener('pageshow', checkDate);
  window.addEventListener('focus', checkDate);
}
