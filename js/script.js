// =========================================
// Springkastelen Ricardo
// =========================================

// Safari (Mac, iPhone, iPad) herkennen: daar toont het datumveld geen eigen kalendericoon
if (/AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent)) {
  document.documentElement.classList.add("is-webkit");
}

// ---------- Hamburgermenu (gsm/tablet) ----------
const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#nav");

toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", open);
  toggle.setAttribute("aria-label", open ? "Menu sluiten" : "Menu openen");
});

// Menu sluiten na klik op een link
nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", false);
    toggle.setAttribute("aria-label", "Menu openen");
  });
});

// ---------- Kaartknop vult het juiste kasteel in ----------
const kastelenVakjes = document.querySelectorAll(".kies input");
const kastelenWaarde = document.querySelector("#kastelen-waarde");

// Gekozen kastelen samen in één veld, zo staan ze netjes in de mail
function updateKastelen() {
  kastelenWaarde.value = [...kastelenVakjes].filter((v) => v.checked).map((v) => v.value).join(", ");
}
kastelenVakjes.forEach((v) => v.addEventListener("change", updateKastelen));

function kiesKasteel(naam) {
  kastelenVakjes.forEach((v) => {
    if (v.value === naam) v.checked = true;
  });
  updateKastelen();
}
const formDatum = document.querySelector("#datum");

document.querySelectorAll(".card [data-kasteel]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    if (btn.getAttribute("aria-disabled") === "true") {
      e.preventDefault();
      return;
    }
    kiesKasteel(btn.dataset.kasteel);
    if (gekozenDatum) formDatum.value = gekozenDatum;
  });
});

// =========================================
// Beschikbaarheid
// =========================================
const BEZET = window.BEZET || {};
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const DAGEN_KORT = ["zo", "ma", "di", "wo", "do", "vr", "za"];

// Datum <-> "JJJJ-MM-DD" (lokale tijd, geen tijdzone-gedoe)
const naarIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const vanIso = (s) => {
  const [j, m, d] = s.split("-").map(Number);
  return new Date(j, m - 1, d);
};
const isBezet = (id, iso) => (BEZET[id] || []).includes(iso);

// Weekend rond een datum: zaterdag + zondag
function weekendVan(iso) {
  const d = vanIso(iso);
  const dag = d.getDay(); // 0 = zo, 6 = za
  const za = new Date(d);
  za.setDate(d.getDate() + (dag === 0 ? -1 : 6 - dag));
  const zo = new Date(za);
  zo.setDate(za.getDate() + 1);
  return [naarIso(za), naarIso(zo)];
}

// ---------- Filter: datum + dag/weekend ----------
const filterDatum = document.querySelector("#filter-datum");
const filterWis = document.querySelector("#filter-wis");
const filterInfo = document.querySelector("#filter-info");
const filterLijst = document.querySelector("#filter-lijst");
const toggleBtns = document.querySelectorAll(".toggle__btn");
const kaarten = document.querySelectorAll(".card[data-id]");

let modus = "dag";
let gekozenDatum = "";

// Geen datums in het verleden
filterDatum.min = naarIso(new Date());

function periode() {
  if (!gekozenDatum) return [];
  return modus === "weekend" ? weekendVan(gekozenDatum) : [gekozenDatum];
}

function kort(iso) {
  const d = vanIso(iso);
  return `${DAGEN_KORT[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}

function updateKaarten() {
  const dagen = periode();
  let vrij = 0;

  kaarten.forEach((kaart) => {
    const id = kaart.dataset.id;
    const knop = kaart.querySelector("[data-kasteel]");
    const prijzen = kaart.querySelectorAll(".price");
    let badge = kaart.querySelector(".card__badge");

    kaart.classList.remove("is-vrij", "is-bezet");
    prijzen.forEach((p) => p.classList.remove("is-actief"));
    if (knop) {
      if (!knop.dataset.tekst) knop.dataset.tekst = knop.textContent;
      knop.textContent = knop.dataset.tekst;
      knop.removeAttribute("aria-disabled");
      knop.removeAttribute("tabindex");
    }

    if (!dagen.length) {
      if (badge) badge.remove();
      return;
    }

    const bezet = dagen.some((iso) => isBezet(id, iso));
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "card__badge";
      badge.setAttribute("role", "img");
      kaart.append(badge);
    }
    badge.setAttribute("aria-label", bezet ? "Bezet" : "Vrij");
    kaart.classList.add(bezet ? "is-bezet" : "is-vrij");

    if (bezet) {
      if (knop) {
        knop.textContent = "Niet vrij op deze datum";
        knop.setAttribute("aria-disabled", "true");
        knop.setAttribute("tabindex", "-1");
      }
    } else {
      vrij++;
      // Dagprijs of weekendprijs laten oplichten
      const index = modus === "weekend" ? 1 : 0;
      if (prijzen[index]) prijzen[index].classList.add("is-actief");
    }
  });

  // Vrije kastelen eerst, bezette achteraan (zonder datum: originele volgorde)
  const lijst = kaarten[0].parentElement;
  const gesorteerd = [...kaarten].sort(
    (a, b) => a.classList.contains("is-bezet") - b.classList.contains("is-bezet")
  );
  gesorteerd.forEach((kaart) => lijst.append(kaart));

  // Samenvatting in het zoekblok: per kasteel vrij of bezet
  filterLijst.replaceChildren();
  if (dagen.length) {
    gesorteerd.forEach((kaart) => {
      const bezet = kaart.classList.contains("is-bezet");
      const li = document.createElement("li");
      li.className = bezet ? "is-bezet" : "is-vrij";
      li.textContent = kaart.querySelector(".card__title").textContent;
      const status = document.createElement("span");
      status.className = "sr-only";
      status.textContent = bezet ? ", bezet" : ", vrij";
      li.append(status);
      filterLijst.append(li);
    });
  }

  filterWis.hidden = !gekozenDatum;
  if (!dagen.length) {
    filterInfo.textContent = "";
  } else {
    const wanneer = modus === "weekend" ? `het weekend van ${kort(dagen[0])} en ${kort(dagen[1])}` : kort(dagen[0]);
    filterInfo.textContent = `${vrij} van de ${kaarten.length} springkastelen zijn vrij op ${wanneer}.`;
  }
}

// Zoeken: pas bij klik op de knop (of Enter in het datumveld) de kaarten bijwerken
const filterZoek = document.querySelector("#filter-zoek");

function zoek() {
  if (!filterDatum.value) {
    filterInfo.textContent = "Kies eerst een datum.";
    filterDatum.focus();
    return;
  }
  gekozenDatum = filterDatum.value;
  updateKaarten();
}

filterZoek.addEventListener("click", zoek);

// Lege datum herkennen (voor de placeholder op iPhone)
const datumLabel = filterDatum.closest(".filter__datum");
function checkLeeg() {
  datumLabel.classList.toggle("is-leeg", !filterDatum.value);
}
checkLeeg();
filterDatum.addEventListener("input", checkLeeg);
filterDatum.addEventListener("change", checkLeeg);
filterDatum.addEventListener("keydown", (e) => {
  if (e.key === "Enter") zoek();
});

toggleBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    modus = btn.dataset.modus;
    toggleBtns.forEach((b) => {
      const actief = b === btn;
      b.classList.toggle("is-actief", actief);
      b.setAttribute("aria-pressed", actief);
    });
    updateKaarten();
  });
});

filterWis.addEventListener("click", () => {
  gekozenDatum = "";
  filterDatum.value = "";
  checkLeeg();
  updateKaarten();
  filterDatum.focus();
});

// ---------- Pop-up kalender ----------
const dialoog = document.querySelector("#kalender");
const kalTitel = document.querySelector("#kalender-titel");
const kalMaand = document.querySelector("#kalender-maand");
const kalRaster = document.querySelector("#kalender-raster");
const kalCta = document.querySelector("#kalender-cta");

let kalId = "";
let kalNaam = "";
let kalJaar = 0;
let kalMaandNr = 0;
let kalGekozen = "";

function tekenKalender() {
  kalMaand.textContent = `${MAANDEN[kalMaandNr]} ${kalJaar}`;
  kalRaster.innerHTML = "";

  ["ma", "di", "wo", "do", "vr", "za", "zo"].forEach((d) => {
    const kop = document.createElement("span");
    kop.className = "kalender__dagnaam";
    kop.textContent = d;
    kalRaster.append(kop);
  });

  const eerste = new Date(kalJaar, kalMaandNr, 1);
  const leeg = (eerste.getDay() + 6) % 7; // maandag = 0
  for (let i = 0; i < leeg; i++) kalRaster.append(document.createElement("span"));

  const aantal = new Date(kalJaar, kalMaandNr + 1, 0).getDate();
  const vandaag = naarIso(new Date());

  for (let dag = 1; dag <= aantal; dag++) {
    const iso = naarIso(new Date(kalJaar, kalMaandNr, dag));
    const knop = document.createElement("button");
    knop.type = "button";
    knop.className = "kalender__dag";
    knop.textContent = dag;
    knop.dataset.datum = iso;

    const verleden = iso < vandaag;
    const bezet = isBezet(kalId, iso);

    if (bezet) {
      knop.classList.add("is-bezet");
      knop.setAttribute("aria-label", `${dag} ${MAANDEN[kalMaandNr]}, bezet`);
    } else {
      knop.setAttribute("aria-label", `${dag} ${MAANDEN[kalMaandNr]}, vrij`);
    }
    if (verleden) knop.classList.add("is-verleden");
    if (bezet || verleden) knop.disabled = true;
    if (iso === kalGekozen) {
      knop.classList.add("is-gekozen");
      knop.setAttribute("aria-pressed", "true");
    }

    knop.addEventListener("click", () => {
      kalGekozen = iso;
      tekenKalender();
    });
    kalRaster.append(knop);
  }
}

document.querySelectorAll("[data-kalender]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const kaart = btn.closest(".card");
    kalId = kaart.dataset.id;
    kalNaam = kaart.querySelector(".card__title").textContent;
    kalGekozen = gekozenDatum && !isBezet(kalId, gekozenDatum) ? gekozenDatum : "";

    const start = gekozenDatum ? vanIso(gekozenDatum) : new Date();
    kalJaar = start.getFullYear();
    kalMaandNr = start.getMonth();

    kalTitel.textContent = kalNaam;
    tekenKalender();
    dialoog.showModal();
  });
});

dialoog.querySelectorAll("[data-maand]").forEach((btn) => {
  btn.addEventListener("click", () => {
    kalMaandNr += Number(btn.dataset.maand);
    if (kalMaandNr < 0) { kalMaandNr = 11; kalJaar--; }
    if (kalMaandNr > 11) { kalMaandNr = 0; kalJaar++; }
    tekenKalender();
  });
});

dialoog.querySelector("[data-sluit]").addEventListener("click", () => dialoog.close());

// Sluiten door naast de pop-up te klikken
dialoog.addEventListener("click", (e) => {
  if (e.target === dialoog) dialoog.close();
});

// Knop in de pop-up: kasteel + datum invullen in het formulier
kalCta.addEventListener("click", () => {
  kiesKasteel(kalNaam);
  if (kalGekozen) formDatum.value = kalGekozen;
  dialoog.close();
});

// ---------- Agenda-data binnen: kaarten en kalender bijwerken ----------
document.addEventListener("bezet-geladen", () => {
  if (gekozenDatum) updateKaarten();
  if (document.querySelector("#kalender").open) tekenKalender();
});

// ---------- Veelgestelde vragen: één tegelijk open, met animatie ----------
const faqItems = document.querySelectorAll(".faq__item");
const rustig = window.matchMedia("(prefers-reduced-motion: reduce)");

function faqAnimeer(item, open) {
  const summary = item.querySelector("summary");
  item.classList.toggle("is-open", open);
  if (item.animatie) item.animatie.cancel();
  const dicht = `${summary.offsetHeight + 2 * item.clientTop}px`; // hoogte met rand
  if (open) item.open = true;
  const volledig = `${item.offsetHeight}px`;
  if (rustig.matches) {
    item.open = open;
    return;
  }
  item.animatie = item.animate(
    { height: open ? [dicht, volledig] : [volledig, dicht] },
    { duration: 250, easing: "ease-out" }
  );
  item.animatie.onfinish = () => {
    item.animatie = null;
    if (!open) item.open = false;
  };
}

faqItems.forEach((item) => {
  item.querySelector("summary").addEventListener("click", (e) => {
    e.preventDefault();
    if (item.classList.contains("is-open")) {
      faqAnimeer(item, false);
      return;
    }
    faqItems.forEach((ander) => {
      if (ander !== item && ander.classList.contains("is-open")) faqAnimeer(ander, false);
    });
    faqAnimeer(item, true);
  });
});

// ---------- Foto groot bekijken ----------
const lightbox = document.querySelector("#lightbox");
const lightboxImg = lightbox.querySelector(".lightbox__img");

document.querySelectorAll("img.card__img").forEach((img) => {
  img.tabIndex = 0;
  img.setAttribute("role", "button");
  img.setAttribute("aria-label", `${img.alt}, groot bekijken`);
  const open = () => {
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.showModal();
  };
  img.addEventListener("click", open);
  img.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  });
});

lightbox.querySelector("[data-sluit]").addEventListener("click", () => lightbox.close());
// Klik naast de foto sluit de pop-up
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) lightbox.close();
});

// ---------- Formulier versturen via Formspree ----------
const form = document.querySelector("#contact-form");
const status = document.querySelector("#form-status");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.className = "form__status";
  status.textContent = "Bezig met versturen...";

  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });

    if (response.ok) {
      form.reset();
      status.classList.add("is-ok");
      status.textContent = "Bedankt! We hebben je aanvraag goed ontvangen en nemen snel contact op.";
    } else {
      throw new Error("Verzenden mislukt");
    }
  } catch (err) {
    status.classList.add("is-error");
    status.textContent = "Er ging iets mis. Probeer opnieuw of mail ons rechtstreeks.";
  }
});
