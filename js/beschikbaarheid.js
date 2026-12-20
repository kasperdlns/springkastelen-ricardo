// =========================================
// Beschikbaarheid van de springkastelen
// =========================================
//
// Per springkasteel de dagen waarop het al verhuurd is.
// Schrijf datums als "JJJJ-MM-DD", bv. "2027-06-12".
//
// Later kan deze lijst automatisch uit Ricardo's Google Agenda komen.
// Tot dan staat alles op "vrij".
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
