// =========================================
// Beschikbaarheid van de springkastelen
// =========================================
//
// Per springkasteel de dagen waarop het al verhuurd is.
// Schrijf datums als "JJJJ-MM-DD", bv. "2027-06-12".
//
// De lijst wordt automatisch aangevuld uit Google Agenda:
// elk springkasteel heeft een eigen (openbare) agenda.
// Elke afspraak in die agenda = die dag(en) bezet.
//
// Testen zonder echte data: zet ?demo=1 achter de url,
// dan worden een paar willekeurige dagen als bezet getoond.

window.BEZET = {
  "kasteel-1": [],
  "kasteel-2": [],
  "kasteel-3": [],
  "kasteel-4": [],
  "kasteel-5": [],
  "kasteel-6": [],
};

// ---------- Google Agenda ----------
// API-sleutel (beperkt tot deze website en de Google Calendar API)
const AGENDA_SLEUTEL = "AIzaSyBDoaGFA7KPPwfjqq9NslwN9imW2aPNdsw";

// Agenda-ID per springkasteel. Leeg = nog geen agenda gekoppeld.
const AGENDAS = {
  "kasteel-1": "e6f4abe217be188a521d5286376f2b91d39cb3228e78f9ef863ba1096e7e40c1@group.calendar.google.com", // Jungle
  "kasteel-2": "", // Hawaii
  "kasteel-3": "", // Eenhoorn mini
  "kasteel-4": "", // Dino
  "kasteel-5": "", // Eenhoorn maxi
  "kasteel-6": "", // Flamingo
};

// Alle dagen (JJJJ-MM-DD, lokale tijd) die een afspraak raakt
function dagenVanAfspraak(afspraak) {
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dagen = [];
  let begin;
  let einde;
  if (afspraak.start.date) {
    // Hele dag: einddatum telt niet mee
    const [j1, m1, d1] = afspraak.start.date.split("-").map(Number);
    const [j2, m2, d2] = afspraak.end.date.split("-").map(Number);
    begin = new Date(j1, m1 - 1, d1);
    einde = new Date(j2, m2 - 1, d2);
  } else {
    begin = new Date(afspraak.start.dateTime);
    einde = new Date(afspraak.end.dateTime);
    begin = new Date(begin.getFullYear(), begin.getMonth(), begin.getDate());
  }
  for (let d = new Date(begin); d < einde; d.setDate(d.getDate() + 1)) dagen.push(iso(d));
  return dagen;
}

async function laadAgenda(id, agendaId) {
  const nu = new Date();
  const tot = new Date(nu.getFullYear() + 1, nu.getMonth(), nu.getDate());
  const url =
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(agendaId)}/events` +
    `?key=${AGENDA_SLEUTEL}&singleEvents=true&maxResults=2500` +
    `&timeMin=${new Date(nu.getFullYear(), nu.getMonth(), nu.getDate()).toISOString()}&timeMax=${tot.toISOString()}`;
  const antwoord = await fetch(url);
  if (!antwoord.ok) throw new Error(`Agenda ${id}: ${antwoord.status}`);
  const data = await antwoord.json();
  const dagen = new Set(window.BEZET[id] || []);
  (data.items || [])
    .filter((a) => a.status !== "cancelled" && a.start)
    .forEach((a) => dagenVanAfspraak(a).forEach((d) => dagen.add(d)));
  window.BEZET[id] = [...dagen];
}

window.agendasGeladen = Promise.allSettled(
  Object.entries(AGENDAS)
    .filter(([, agendaId]) => agendaId)
    .map(([id, agendaId]) => laadAgenda(id, agendaId))
).then((resultaten) => {
  resultaten
    .filter((r) => r.status === "rejected")
    .forEach((r) => console.warn("Beschikbaarheid niet geladen:", r.reason));
  document.dispatchEvent(new Event("bezet-geladen"));
});

// ---------- Demo-data (alleen met ?demo=1) ----------
if (new URLSearchParams(location.search).has("demo")) {
  const vandaag = new Date();
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  Object.keys(window.BEZET).forEach((id, i) => {
    const dagen = [];
    for (let n = 0; n < 60; n++) {
      const d = new Date(vandaag.getFullYear(), vandaag.getMonth(), vandaag.getDate() + n);
      const weekend = d.getDay() === 0 || d.getDay() === 6;
      if (weekend && (n + i) % 3 === 0) dagen.push(iso(d));
    }
    window.BEZET[id] = dagen;
  });
}
