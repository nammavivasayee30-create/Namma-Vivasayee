import LIVESTOCK from "../../data/livestock.json";

// Works out each animal's next vaccination dates from the schedules in src/data/livestock.json.
export const GROUP_OF = { cow: "cattle", buffalo: "cattle", goat: "goat", sheep: "goat", poultry: "poultry", pig: "pig" };
export const speciesGroup = (species) => LIVESTOCK.species.find((g) => g.id === GROUP_OF[species]);

const DAY = 86400000;
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => new Date(startOfDay(d).getTime() + n * DAY);
export const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);

/**
 * For one animal → [{ vaccine, due: Date|null, state: "overdue"|"soon"|"later"|"done"|"advice"|"closed", given: [...] }]
 *   advice = no fixed age (follow the veterinarian); closed = the age window has passed with no record.
 */
export function dueList(animal, today = new Date()) {
  const group = speciesGroup(animal.species);
  if (!group) return [];
  const birth = animal.birth_date ? new Date(`${String(animal.birth_date).slice(0, 10)}T00:00:00`) : null;
  const age = birth ? daysBetween(birth, today) : null;
  const out = [];
  for (const v of group.vaccines) {
    const r = v.rule || {};
    if (r.sex && animal.sex !== r.sex) continue;
    const given = (animal.vaccinations || []).filter((x) => x.vaccine === v.id)
      .map((x) => ({ ...x, date: new Date(`${String(x.given_on).slice(0, 10)}T00:00:00`) }))
      .sort((a, b) => b.date - a.date);
    let due = null;
    let state;
    if (!given.length) {
      if (r.firstDays === undefined) state = "advice";
      else if (birth && r.lastDays !== undefined && age > r.lastDays) state = "closed";
      else due = birth ? addDays(birth, r.firstDays) : startOfDay(today);
    } else if (given.length === 1 && r.boosterDays) {
      due = addDays(given[0].date, r.boosterDays);
    } else if (r.repeatDays) {
      due = addDays(given[0].date, r.repeatDays);
    } else {
      state = "done";
    }
    if (due) {
      const left = daysBetween(today, due);
      state = left < 0 ? "overdue" : left <= 14 ? "soon" : "later";
    }
    out.push({ vaccine: v, due, state, given, daysLeft: due ? daysBetween(today, due) : null });
  }
  const rank = { overdue: 0, soon: 1, later: 2, advice: 3, done: 4, closed: 5 };
  return out.sort((a, b) => rank[a.state] - rank[b.state] || (a.due && b.due ? a.due - b.due : 0));
}

/** Vaccinations overdue or due within 14 days, across all animals (for the farm dashboard). */
export function upcoming(animals, today = new Date()) {
  const list = [];
  for (const a of animals || []) for (const d of dueList(a, today)) if (d.state === "overdue" || d.state === "soon") list.push({ animal: a, ...d });
  return list.sort((x, y) => x.due - y.due);
}
