const DESENE = "img/quiz/desene.svg#";
const SCENE_INTUNECATE = [3, 12];
const CHEIE_PASAPORT = "miniieca-passport";

const sectiuni = document.querySelectorAll("main > section");
const lampa = document.getElementById("lampa");
const mesaj = document.getElementById("mesaj");
const butonStart = document.getElementById("buton-start");

const rigla = document.getElementById("rigla");
const papusa = document.getElementById("papusa");
const decor = document.getElementById("decor");
const usi = document.getElementById("usi");
const intrebare = document.getElementById("intrebare");
const raspunsuri = document.getElementById("raspunsuri");
const inapoi = document.getElementById("inapoi");

const sectiuneLume = document.getElementById("lume");
const nume = document.getElementById("nume");
const vitrina = document.getElementById("vitrina");
const rama = document.getElementById("rama");
const afara = document.getElementById("afara");
const inauntru = document.getElementById("inauntru");
const indiciu = document.getElementById("indiciu");
const butonIntra = document.getElementById("buton-intra");
const butonGalerie = document.getElementById("buton-galerie");
const rezultat = document.getElementById("rezultat");
const carduri = document.getElementById("carduri");

let date = null;
let pachet = [];
let alese = [];
let lumeaMea = "";
let lumeaDeschisa = "";
let asteapta = false;


// încărcarea datelor
fetch(limba === "ro" ? "data/quiz-ro.json" : "data/quiz.json")
  .then(function (raspuns) {
    return raspuns.json();
  })
  .then(function (continut) {
    date = continut;
    deseneazaRaftul();
    deseneazaPasaportul();
    butonStart.disabled = false;

    // legătura secretă din pagina cu diorame
    if (location.hash === "#secret") {
      arataGaleria();
    }
  })
  .catch(function () {
    mesaj.textContent = t("The quiz couldn't be loaded. If you opened the page straight from a folder, start it with Live Server.");
  });


// ajutoare
function creeaza(eticheta, clasa, text) {
  const element = document.createElement(eticheta);
  element.className = clasa;
  element.textContent = text;
  return element;
}

function creeazaDesen(id, marime) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  svg.setAttribute("viewBox", "0 0 " + marime + " " + marime);
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", DESENE + id);
  svg.append(use);
  return svg;
}

function amesteca(lista) {
  const copie = lista.slice();
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const schimb = copie[i];
    copie[i] = copie[j];
    copie[j] = schimb;
  }
  return copie;
}

function arataSectiunea(id) {
  sectiuni.forEach(function (sectiune) {
    sectiune.hidden = sectiune.id !== id;
  });
  // limba reîncarcă pagina, deci nu se schimbă în timpul jocului
  butonLimba.hidden = alese.length > 0;
}

function deseneazaRaftul() {
  const raft = document.getElementById("raft");
  date.order.forEach(function (lume) {
    raft.append(creeazaDesen("w-" + lume, 64));
  });
}


// obiectul ales
function obiectul() {
  return alese.length > 1 ? alese[1].thing : "key";
}

function numeDesen(obiect) {
  return "o-" + obiect.replace(" ", "-");
}

// locurile din text, de exemplu {friend}
function completeaza(text) {
  alese.slice().reverse().forEach(function (raspuns) {
    for (const loc in raspuns.fill) {
      text = text.replaceAll("{" + loc + "}", raspuns.fill[loc]);
    }
  });
  return text;
}


// răspunsurile amestecate
function faPachetul() {
  return date.scenes.map(function (scena) {
    return amesteca(scena.answers);
  });
}

// punctele
function calculeazaPuncte() {
  const puncte = {};
  date.order.forEach(function (lume) {
    puncte[lume] = 0;
  });
  alese.forEach(function (raspuns) {
    raspuns.worlds.forEach(function (lume) {
      puncte[lume] += 2;
    });
    if (raspuns.near) {
      puncte[raspuns.near] += 1;
    }
  });
  // ușa aleasă
  if (lumeaMea) {
    puncte[lumeaMea] += 3;
  }
  return puncte;
}

// ultima scenă în care a fost aleasă o lume
function ultimaAlegere(lume) {
  return alese.map(function (raspuns) {
    return raspuns.worlds.includes(lume);
  }).lastIndexOf(true);
}

// clasamentul lumilor
function faClasamentul() {
  const puncte = calculeazaPuncte();
  return date.order.slice().sort(function (a, b) {
    return puncte[b] - puncte[a] || ultimaAlegere(b) - ultimaAlegere(a);
  });
}

// ușile luminate
function usiLuminate() {
  const puncte = calculeazaPuncte();
  const clasament = faClasamentul();
  const maxim = puncte[clasament[0]];
  return clasament.filter(function (lume) {
    return puncte[lume] >= maxim - 2;
  }).slice(0, 3);
}


// începutul jocului
function incepe() {
  pachet = faPachetul();
  alese = [];
  lumeaMea = "";
  arataPasul();
}

butonStart.addEventListener("click", incepe);
document.getElementById("din-nou").addEventListener("click", incepe);

function adaugaRaspuns(text, valoare, obiect) {
  const buton = creeaza("button", "raspuns", "");
  buton.dataset.valoare = valoare;
  if (obiect) {
    buton.append(creeazaDesen(numeDesen(obiect), 28));
  }
  buton.append(creeaza("span", "", text));
  raspunsuri.append(buton);
}

// scena sau ușile
function arataPasul() {
  const pas = alese.length;
  const laUsi = pas === date.scenes.length;
  const loc = laUsi ? date.lights : date.scenes[pas];

  document.getElementById("ora").textContent = loc.time;
  document.getElementById("loc").textContent = loc.place;
  lampa.classList.toggle("stinsa", SCENE_INTUNECATE.includes(pas));
  inapoi.hidden = pas === 0;
  raspunsuri.className = "";
  raspunsuri.replaceChildren();
  usi.replaceChildren();
  rigla.toggleAttribute("hidden", laUsi);

  if (laUsi) {
    arataUsile();
  } else {
    arataScena(loc, pas);
  }

  arataSectiunea("scena");
  window.scrollTo(0, 0);
  intrebare.focus({ preventScroll: true });
}

function arataScena(scena, pas) {
  intrebare.textContent = completeaza(scena.text);
  pachet[pas].forEach(function (raspuns, i) {
    adaugaRaspuns(completeaza(raspuns.text), i, raspuns.thing);
  });

  // păpușa merge 1 cm
  const x = 20 + pas * 40;
  papusa.style.transform = "translate(" + x + "px, 122px)";
  decor.setAttribute("href", DESENE + "p" + pas);
  decor.setAttribute("transform", "translate(" + (x + 70) + " 122)");
  document.getElementById("obiect-in-mana").setAttribute("href", pas > 1 ? DESENE + numeDesen(obiectul()) : "");

  // prietenul apare de la cină
  document.getElementById("prieten").setAttribute("href", pas > 8 ? DESENE + completeaza("f-{drawing}") : "");
}

function arataUsile() {
  const luminate = usiLuminate();
  const numere = ["", "one", t("two"), t("three")];
  const text = luminate.length === 1 ? date.lights.one : date.lights.more;
  intrebare.textContent = completeaza(text).replace("{n}", numere[luminate.length]);

  date.order.forEach(function (lume) {
    const usa = creeaza("div", "usa", "");
    usi.append(usa);
    if (luminate.includes(lume)) {
      usa.classList.add("luminata");
      adaugaRaspuns(date.worlds[lume].door, lume);
    }
  });
}

// alegerea unui răspuns
raspunsuri.addEventListener("click", function (eveniment) {
  const buton = eveniment.target.closest("button");
  if (!buton || asteapta) {
    return;
  }

  asteapta = true;
  buton.classList.add("ales");
  raspunsuri.classList.add("gata");

  setTimeout(function () {
    asteapta = false;
    alege(buton.dataset.valoare);
  }, 450);
});

// numărul răspunsului sau, la uși, lumea
function alege(valoare) {
  const pas = alese.length;
  if (pas < date.scenes.length) {
    alese.push(pachet[pas][valoare]);
    arataPasul();
  } else {
    lumeaMea = valoare;
    arataTrecerea();
  }
}

// ecranul dintre ușă și rezultat
function arataTrecerea() {
  const secretul = document.getElementById("secretul");
  secretul.textContent = date.lights.secret;
  arataSectiunea("trecere");
  window.scrollTo(0, 0);
  secretul.focus({ preventScroll: true });
}

document.getElementById("buton-treci").addEventListener("click", function () {
  lampa.classList.remove("stinsa");
  stampileaza(lumeaMea);
  arataRezultatul();
  deschideLumea(lumeaMea);
});

inapoi.addEventListener("click", function () {
  // un răspuns tocmai ales e încă în așteptare
  if (asteapta) {
    return;
  }
  alese.pop();
  arataPasul();
});


// pașaportul
function citestePasaportul() {
  const salvat = localStorage.getItem(CHEIE_PASAPORT);
  return salvat ? JSON.parse(salvat) : [];
}

// o lume are o singură ștampilă, cu ultimul rezultat
function stampileaza(lume) {
  const azi = new Date().toLocaleDateString(limba === "ro" ? "ro-RO" : "en-GB", { day: "numeric", month: "short" });
  const pasaport = citestePasaportul().filter(function (stampila) {
    return stampila.world !== lume;
  });
  // numărul fiecărui răspuns ales; din ele se reface rezultatul
  const numere = alese.map(function (raspuns, i) {
    return date.scenes[i].answers.indexOf(raspuns);
  });
  pasaport.push({ world: lume, date: azi, answers: numere });
  localStorage.setItem(CHEIE_PASAPORT, JSON.stringify(pasaport));
}

// pașaportul e și la început, și la rezultat
function deseneazaPasaportul() {
  const pasaport = citestePasaportul();
  document.getElementById("pasaport-start").hidden = pasaport.length === 0;

  document.querySelectorAll(".pasaport").forEach(function (locuri) {
    locuri.replaceChildren();
    date.order.forEach(function (lume) {
      const stampila = pasaport.find(function (intrare) {
        return intrare.world === lume;
      });
      const loc = creeaza(stampila ? "button" : "div", "stampila", "");
      if (stampila) {
        loc.classList.add("obtinuta");
        loc.title = date.worlds[lume].name;
        loc.append(creeazaDesen("w-" + lume, 64), creeaza("small", "", stampila.date));
        loc.addEventListener("click", function () {
          refaRezultatul(stampila);
        });
      }
      locuri.append(loc);
    });
  });
}

// ștampilele vechi nu au răspunsuri: se deschide doar lumea
function refaRezultatul(stampila) {
  if (stampila.answers) {
    lumeaMea = stampila.world;
    alese = stampila.answers.map(function (numar, i) {
      return date.scenes[i].answers[numar];
    });
    arataRezultatul();
  }
  sectiuneLume.hidden = true; // ca pagina să se deschidă de sus
  deschideLumea(stampila.world);
}


// vecina cu cele mai multe puncte
function gasesteVecina(clasament) {
  const perechi = date.neighbours.filter(function (pereche) {
    return pereche.worlds.includes(lumeaMea);
  });
  const vecina = clasament.find(function (lume) {
    return perechi.some(function (pereche) {
      return pereche.worlds.includes(lume);
    });
  });
  const legatura = perechi.find(function (pereche) {
    return pereche.worlds.includes(vecina);
  });
  return { nume: date.worlds[vecina].name, text: legatura.text };
}

// harta: 6 colțuri, câte unul pentru fiecare lume
function punctPeHarta(colt, raza) {
  const unghi = (colt * 60 - 90) * Math.PI / 180;
  return { x: Math.cos(unghi) * raza, y: Math.sin(unghi) * raza };
}

function deseneazaHarta() {
  const puncte = calculeazaPuncte();
  const maxim = Math.max(...Object.values(puncte));
  const iconite = document.getElementById("harta-lumi");
  const lumi = date.neighbours.map(function (pereche) {
    return pereche.worlds[0];
  });

  const varfuri = lumi.map(function (lume, i) {
    const punct = punctPeHarta(i, 12 + puncte[lume] / maxim * 88);
    return punct.x.toFixed(1) + "," + punct.y.toFixed(1);
  });
  document.getElementById("harta-forma").setAttribute("points", varfuri.join(" "));

  iconite.replaceChildren();
  lumi.forEach(function (lume, i) {
    const loc = punctPeHarta(i, 132);
    const marime = lume === lumeaMea ? 44 : 34;
    const iconita = creeazaDesen("w-" + lume, 64);
    iconita.setAttribute("x", loc.x - marime / 2);
    iconita.setAttribute("y", loc.y - marime / 2);
    iconita.setAttribute("width", marime);
    iconita.setAttribute("height", marime);
    iconite.append(iconita);
  });
}

// textele rezultatului
function arataRezultatul() {
  const lume = date.worlds[lumeaMea];
  const clasament = faClasamentul().filter(function (alta) {
    return alta !== lumeaMea;
  });
  const vecina = gasesteVecina(clasament);
  const motive = document.getElementById("motive");

  document.getElementById("prieten-desen").setAttribute("href", DESENE + completeaza("f-{drawing}"));
  document.getElementById("prieten-text").textContent = completeaza(t("Your friend in this world will always be {friend}."));
  document.getElementById("putere-dorita").textContent = lume.wish;
  document.getElementById("putere-reala").textContent = lume.gift;
  document.getElementById("obiect-desen").setAttribute("href", DESENE + numeDesen(obiectul()));
  document.getElementById("obiect-text").textContent = t("Your " + obiectul()) + " " + lume.things[obiectul()];
  document.getElementById("vecina-nume").textContent = t("Next door: {nume}", { nume: vecina.nume });
  document.getElementById("vecina-text").textContent = vecina.text;

  motive.replaceChildren();
  alese.forEach(function (raspuns, i) {
    if (raspuns.worlds.includes(lumeaMea)) {
      motive.append(creeaza("li", "", date.scenes[i].place + ": " + completeaza(raspuns.text)));
    }
  });
  motive.parentElement.hidden = motive.children.length === 0;

  deseneazaHarta();
  deseneazaPasaportul();
}


// o lume, mare
function deschideLumea(id) {
  const lume = date.worlds[id];
  const eAMea = id === lumeaMea;

  lumeaDeschisa = id;
  sectiuneLume.style.setProperty("--culoare", lume.color);
  document.getElementById("eticheta").textContent = eAMea ? t("You belong to") : t("Now visiting");
  nume.textContent = lume.name;
  document.getElementById("despre").textContent = eAMea ? lume.you : "";
  document.getElementById("de-ce").hidden = !eAMea;
  document.getElementById("poveste").textContent = lume.story;
  document.getElementById("asteapta").textContent = eAMea ? completeaza(lume.waiting) : "";
  butonGalerie.hidden = eAMea;
  rezultat.hidden = !eAMea;
  vitrina.classList.toggle("cu-sageti", !eAMea);

  rama.classList.remove("in-lume");
  inchideLupa();
  vitrina.classList.add("se-schimba");
  afara.src = "img/worlds/" + id + "-out.svg";
  afara.alt = t("{nume}, from the outside", { nume: lume.name });
  inauntru.src = "img/worlds/" + id + "-in.svg";
  inauntru.alt = t("{nume}, from the inside", { nume: lume.name });

  if (sectiuneLume.hidden) {
    arataSectiunea("lume");
    window.scrollTo(0, 0);
    nume.focus({ preventScroll: true });
  }
}

function scrieIndiciul() {
  const inLume = rama.classList.contains("in-lume");
  const aproape = rama.classList.contains("aproape");
  butonIntra.textContent = inLume ? t("Step outside") : t("Step inside");
  if (!inLume) {
    indiciu.textContent = t("Click the picture to step inside.");
  } else if (!aproape) {
    indiciu.textContent = t("Click anywhere to look closer.");
  } else {
    indiciu.textContent = t("Move around. Click again to step back.");
  }
}

// intrarea și ieșirea
function intraSauIesi() {
  rama.classList.toggle("in-lume");
  inchideLupa();
  vitrina.scrollIntoView({ behavior: "smooth", block: "center" });
}

butonIntra.addEventListener("click", intraSauIesi);

vitrina.addEventListener("click", function (eveniment) {
  if (!rama.classList.contains("in-lume")) {
    intraSauIesi();
  } else if (rama.classList.contains("aproape")) {
    inchideLupa();
  } else {
    deschideLupa(eveniment);
  }
});

// lupa
function deschideLupa(eveniment) {
  rama.style.width = rama.offsetWidth + "px";
  rama.style.height = rama.offsetHeight + "px";
  rama.classList.add("aproape");
  mutaLupa(eveniment);
  scrieIndiciul();
}

function inchideLupa() {
  rama.style.width = "";
  rama.style.height = "";
  rama.classList.remove("aproape");
  scrieIndiciul();
}

function mutaLupa(eveniment) {
  const zona = rama.getBoundingClientRect();
  const x = (eveniment.clientX - zona.left) / zona.width;
  const y = (eveniment.clientY - zona.top) / zona.height;
  rama.scrollLeft = x * (rama.scrollWidth - rama.clientWidth);
  rama.scrollTop = y * (rama.scrollHeight - rama.clientHeight);
}

rama.addEventListener("mousemove", function (eveniment) {
  if (rama.classList.contains("aproape")) {
    mutaLupa(eveniment);
  }
});

window.addEventListener("resize", inchideLupa);

// poza a sosit
afara.addEventListener("load", function () {
  vitrina.classList.remove("se-schimba");
});

// poza de rezervă
function punePozaDeRezerva(imagine, lume) {
  const rezerva = "img/" + lume + "/principala.jpg";
  if (!imagine.src.endsWith(rezerva)) {
    imagine.src = rezerva;
  }
}

afara.addEventListener("error", function () {
  punePozaDeRezerva(afara, lumeaDeschisa);
});
inauntru.addEventListener("error", function () {
  punePozaDeRezerva(inauntru, lumeaDeschisa);
});


// lumea vecină
function mergiLa(directie) {
  const pozitie = date.order.indexOf(lumeaDeschisa);
  const urmatoarea = (pozitie + directie + date.order.length) % date.order.length;
  const durata = parseFloat(getComputedStyle(vitrina).transitionDuration) * 1000;

  vitrina.classList.add("se-schimba");
  setTimeout(function () {
    // galeria a fost deschisă între timp
    if (sectiuneLume.hidden) {
      return;
    }
    deschideLumea(date.order[urmatoarea]);
    vitrina.classList.add("cu-sageti");
  }, durata);
}

document.getElementById("anterioara").addEventListener("click", function (eveniment) {
  eveniment.stopPropagation();
  mergiLa(-1);
});
document.getElementById("urmatoarea").addEventListener("click", function (eveniment) {
  eveniment.stopPropagation();
  mergiLa(1);
});


// galeria
function arataGaleria() {
  carduri.replaceChildren();

  date.order.forEach(function (id) {
    const card = creeaza("button", "card", "");
    const imagine = document.createElement("img");

    imagine.alt = "";
    imagine.addEventListener("error", function () {
      punePozaDeRezerva(imagine, id);
    });
    imagine.src = "img/worlds/" + id + "-out.svg";

    card.style.setProperty("--culoare", date.worlds[id].color);
    card.style.setProperty("--inclinare", (Math.random() * 4 - 2).toFixed(1) + "deg");
    card.append(imagine, creeaza("span", "", date.worlds[id].name));
    if (id === lumeaMea) {
      card.append(creeaza("small", "", t("your world")));
    }
    card.addEventListener("click", function () {
      deschideLumea(id);
    });
    carduri.append(card);
  });

  arataSectiunea("galerie");
  window.scrollTo(0, 0);
  document.getElementById("titlu-galerie").focus({ preventScroll: true });
}

butonGalerie.addEventListener("click", arataGaleria);
document.getElementById("buton-exploreaza").addEventListener("click", arataGaleria);


// tastatura
document.addEventListener("keydown", function (eveniment) {
  const inJoc = !document.getElementById("scena").hidden;
  const inLume = !sectiuneLume.hidden;
  const numar = Number(eveniment.key);

  if (inJoc && numar >= 1 && numar <= raspunsuri.children.length) {
    raspunsuri.children[numar - 1].click();
  } else if (inLume && eveniment.key === "Escape") {
    if (rama.classList.contains("aproape")) {
      inchideLupa();
    } else {
      arataGaleria();
    }
  } else if (inLume && vitrina.classList.contains("cu-sageti")) {
    if (eveniment.key === "ArrowLeft") {
      mergiLa(-1);
    } else if (eveniment.key === "ArrowRight") {
      mergiLa(1);
    }
  }
});
