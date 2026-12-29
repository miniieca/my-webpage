// Jocul "Customize your bento!"

const el = (id) => document.getElementById(id);

const joc = el("joc");
const cutie = el("cutie");
const scoate = el("scoate");
const form = el("form-final");

const regexNume = /^[\p{L}\d][\p{L}\d '!-]{1,19}$/u;   // 2-20 caractere: litere (si ă, ș, ñ), cifre, spatii, ' ! -
const preturi = { pin: 36, magnet: 35, keychain: 38 };

// pasii jocului: ce grup de mancare alegi, in ce cadru si cate bucati
// cat incape in cutie: suma ariilor (latime x inaltime, in procente), fara topping-uri
const incape = 8000;

const pasFinal = { grup: "final", cadru: "bar", max: 4, aleator: 1, text: "Any finishing touches?" };
const pasComanda = { grup: "order", cadru: "bar", max: 0 };

const pasi = {
  rice: [
    { grup: "base", cadru: "fridge", max: 2, text: "Rice bed or 2 onigiri?" },
    { grup: "item", cadru: "fridge", max: 5, text: "Pick any 5 things!", indemn: 3, textIndemn: "Some veggies now, or more fillings?" },
    pasFinal,
    pasComanda
  ],
  sushi: [
    { grup: "sushi", cadru: "bar", max: 9, aleator: 7, text: "Tap the sushi you want!", indemn: 7, textIndemn: "More sushi, or press Next for something on the side?" },
    // optional: garnituri din frigider, numarate impreuna cu sushi
    { grup: "sushi", garnituri: true, cadru: "fridge", max: 9, aleator: 2, text: "Something on the side?" },
    pasFinal,
    pasComanda
  ]
};

let date;            // continutul din bento.json
let tip = "rice";    // rice sau sushi
let nrPas = -1;      // -1 = alegerea cutiei
let piese = [];      // ce e in cutie: { id, grup, loc, x, y, rot, extra }, x si y in procente
let aleasa = null;   // piesa selectata
let cuSunet = true;
let audio;
let cronometru;      // pentru mesajele care dispar singure

const pas = () => pasi[tip][nrPas];   // undefined la alegerea cutiei
const mancare = (id) => date.foods.find((f) => f.id === id);

// ce poti alege la un pas; prima frunza de salata e gratis si merge si la rice, si la sushi
function sePotriveste(f, p) {
  if (f.group === "leaf") return p.cadru === "fridge" && p.grup !== "base";
  return p.garnituri ? f.side === true : f.group === p.grup;
}

const dinGrup = (grup) => piese.filter((p) => p.grup === grup);
const laIntamplare = (lista) => lista[Math.floor(Math.random() * lista.length)];

// sunete: "pop" e un fisier, casa de marcat e facuta din cod

const sunetPop = new Audio("media/pop.mp3");
sunetPop.volume = 0.6;

function pop() {
  if (!cuSunet) return;
  sunetPop.currentTime = 0;   // de la inceput, si la click-uri rapide
  sunetPop.play();
}

function sunet(frecventa, intarziere = 0) {
  if (!cuSunet) return;
  audio = audio || new AudioContext();
  const start = audio.currentTime + intarziere;
  const nota = audio.createOscillator();
  const volum = audio.createGain();
  nota.frequency.setValueAtTime(frecventa, start);
  nota.frequency.exponentialRampToValueAtTime(frecventa * 1.5, start + 0.1);
  volum.gain.setValueAtTime(0.2, start);
  volum.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
  nota.connect(volum).connect(audio.destination);
  nota.start(start);
  nota.stop(start + 0.2);
}

function kaChing() {
  sunet(900);
  sunet(1300, 0.12);
  sunet(1700, 0.24);
}

// desenul unui fel de mancare

function desen(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<use href="img/bento/bento-kit.svg#${id}"/>`;
  return svg;
}

// cutia

function asaza(element, piesa) {
  const f = mancare(piesa.id);
  element.style.width = f.w + "%";
  element.style.height = f.h + "%";
  element.style.left = piesa.x - f.w / 2 + "%";
  element.style.top = piesa.y - f.h + "%";
  element.style.rotate = (piesa.rot || 0) + "deg";
}

function arataCutia() {
  el("piese").innerHTML = "";

  piese.forEach((piesa) => {
    const buton = document.createElement("button");
    buton.type = "button";
    buton.className = "piesa";
    buton.classList.toggle("aleasa", piesa === aleasa);
    buton.classList.toggle("noua", piesa.noua === true);
    buton.disabled = piesa.id === "rice-bed";
    buton.ariaLabel = mancare(piesa.id).name;
    buton.append(desen(piesa.id));
    asaza(buton, piesa);
    buton.addEventListener("pointerdown", (e) => trage(e, piesa));
    buton.addEventListener("click", (e) => e.stopPropagation());   // altfel click-ul pe #joc o deselecteaza
    buton.addEventListener("keydown", (e) => mutaCuTaste(e, piesa));
    el("piese").append(buton);
    piesa.noua = false;
  });

  scoate.hidden = aleasa === null;
  if (aleasa) {
    scoate.style.left = aleasa.x + mancare(aleasa.id).w / 2 + "%";
    scoate.style.top = aleasa.y - mancare(aleasa.id).h + "%";
  }
}

// tine piesa in interiorul cutiei
function muta(piesa, x, y) {
  const f = mancare(piesa.id);
  const jumatate = f.w / 2;
  piesa.x = Math.min(Math.max(x, 7 + jumatate), 88 - jumatate);
  piesa.y = Math.min(Math.max(y, 30, f.h), 79);
}

function trage(e, piesa) {
  const buton = e.currentTarget;
  const rama = cutie.getBoundingClientRect();
  const inceput = { x: e.clientX, y: e.clientY, px: piesa.x, py: piesa.y };

  buton.setPointerCapture(e.pointerId);
  buton.style.zIndex = 1;
  scoate.hidden = true;

  buton.onpointermove = (ev) => {
    const dx = (ev.clientX - inceput.x) / rama.width * 100;
    const dy = (ev.clientY - inceput.y) / rama.height * 100;
    muta(piesa, inceput.px + dx, inceput.py + dy);
    asaza(buton, piesa);
  };

  buton.onpointerup = () => {
    // ultima mutata sta deasupra
    // (salata ramane mereu dedesubt)
    if (piesa.grup !== "leaf") {
      piese = piese.filter((p) => p !== piesa);
      piese.push(piesa);
    }
    aleasa = piesa;
    arataCutia();
  };
}

function mutaCuTaste(e, piesa) {
  const directii = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };

  if (directii[e.key]) {
    e.preventDefault();
    muta(piesa, piesa.x + directii[e.key][0], piesa.y + directii[e.key][1]);
    asaza(e.currentTarget, piesa);
  } else if (e.key === "Delete" || e.key === "Backspace") {
    scoatePiesa(piesa);
  }
}

function scoatePiesa(piesa) {
  el("piese").children[piese.indexOf(piesa)].remove();
  piese = piese.filter((p) => p !== piesa);
  aleasa = null;
  scoate.hidden = true;

  // s-a eliberat un loc inclus: primul extra din grup devine gratis
  const urmatoarea = dinGrup(piesa.grup).find((p) => p.extra);
  if (!piesa.extra && urmatoarea) urmatoarea.extra = false;

  pop();
  arataText();
}

function maiIncape(id) {
  const arie = (f) => (f.group === "leaf" ? 500 : f.w * f.h);   // salata sta sub celelalte, ocupa putin
  const ocupat = piese
    .filter((p) => p.grup !== "final")
    .reduce((suma, p) => suma + arie(mancare(p.id)), 0);
  return ocupat + arie(mancare(id)) <= incape;
}

// pune un fel in cutie; peste max costa in plus. Intoarce false daca nu se poate
function adauga(id, max) {
  const f = mancare(id);
  const grup = tip === "sushi" && f.group === "item" ? "sushi" : f.group;
  if (grup === "base") piese = piese.filter((p) => p.id !== "rice-bed");

  const extra = dinGrup(grup).length >= (grup === "leaf" ? 1 : max);
  if (extra && !f.extra) return false;
  if ((extra || grup === "sushi") && !maiIncape(id)) return false;   // ce e inclus la rice are mereu loc

  // primul loc liber; daca nu mai e niciunul, undeva in dreapta
  const locuri = date.slots[grup];
  const loc = locuri.findIndex((l, i) => !dinGrup(grup).some((p) => p.loc === i));
  const [x, y] = locuri[loc] || [55 + Math.random() * 25, 40 + Math.random() * 35];

  const rot = Math.round(Math.random() * 12 - 6);   // putin stramb, ca pus cu mana
  const piesa = { id: id, grup: grup, loc: loc, rot: rot, extra: extra, noua: true };
  muta(piesa, x, y);
  if (grup === "leaf") piese.unshift(piesa);
  else piese.push(piesa);
  return true;
}

const pretExtra = () => piese.filter((p) => p.extra).reduce((suma, p) => suma + mancare(p.id).extra, 0);

function punePat() {
  const [x, y] = date.slots.rice[0];
  piese = piese.filter((p) => p.grup !== "base");
  piese.unshift({ id: "rice-bed", grup: "base", loc: 0, x: x, y: y, noua: true });
}

// felurile care au vasul lor (chirashi) nu intra in cutie: se cumpara separat
function oferaSeparat(f) {
  clearTimeout(cronometru);
  pop();
  el("text").textContent = `The ${f.name} doesn't fit in a bento, it has its own bowl! Buy it separately?`;
  el("separat").textContent = `Add the bowl - €${f.separate}`;
  el("separat").onclick = () => {
    puneInCos(`Mini ${f.name}`, f.separate);
    kaChing();
    el("separat").hidden = true;
    el("text").textContent = `The ${f.name} is in your cart! Now, back to your bento...`;
    cronometru = setTimeout(arataText, 2500);
  };
  el("separat").hidden = false;
}

function alege(id) {
  aleasa = null;
  if (mancare(id).separate) {
    oferaSeparat(mancare(id));
    return;
  }
  if (adauga(id, pas().max)) {
    pop();
    arataCutia();
    arataText();
  } else {
    el("text").textContent = "No more room for that! Tap something in the box to take it out.";
    clearTimeout(cronometru);
    cronometru = setTimeout(arataText, 2500);
  }
}

// ce spune pisica

function reactie() {
  const feluri = new Set(piese.map((p) => p.id));
  if (piese.length > 3 && feluri.size === 1) return "Wow, you really love that one!";
  if (feluri.has("wasabi") && feluri.has("ginger")) return "Spicy! Very brave.";
  if (feluri.size > 8) return "So many flavours!";
  return "It looks delicious!";
}

function pretMeniu() {
  if (tip === "rice") return 15;
  return piese.reduce((suma, p) => suma + (mancare(p.id).price || 0), 0);
}

function gataPasul() {
  const p = pas();
  if (p.grup === "base") return dinGrup("base").length === p.max || piese.some((x) => x.id === "rice-bed");
  if (p.grup === "final" || p.garnituri) return true;
  return dinGrup(p.grup).length > 0;
}

function arataText() {
  const p = pas();
  el("separat").hidden = true;
  if (p.grup === "order") {
    const extra = pretExtra() ? ` (with €${pretExtra()} of extras)` : "";
    el("text").textContent = `${reactie()} That's $${pretMeniu().toFixed(2)}... in tiny money! Real prices are here${extra}:`;
    arataPretul();
  } else {
    const cate = dinGrup(p.grup).length;
    const plin = cate >= p.max && ["item", "sushi"].includes(p.grup);
    joc.classList.toggle("cu-extra", plin);

    const salata = document.querySelector('.zona[data-id="lettuce"]');
    const gratis = dinGrup("leaf").length === 0;
    salata.dataset.extra = gratis ? "free" : `+€${mancare("lettuce").extra}`;

    if (plin) {
      el("text").textContent = pretExtra() ? `Extras so far: €${pretExtra()}. More?` : `${p.max}/${p.max}! Still hungry? You can pay for extras.`;
    } else if (p.indemn && cate >= p.indemn) {
      el("text").textContent = `${cate}/${p.max}! ${p.textIndemn}`;
    } else {
      el("text").textContent = p.grup === "final" ? p.text : `${p.text} ${cate}/${p.max}`;
    }
  }
  el("inainte").disabled = p.grup !== "order" && !gataPasul();
}

// pretul real: obiectul ales + extra
const pretReal = () => preturi[form.elements.obiect.value] + pretExtra();

function arataPretul() {
  el("comanda").textContent = `Add to cart - €${pretReal()}`;
}

// trecerea de la un pas la altul

function arataPasul() {
  const inceput = nrPas === -1;
  const grup = inceput ? "" : pas().grup;

  clearTimeout(cronometru);
  aleasa = null;
  joc.dataset.cadru = inceput ? "choose" : pas().cadru;
  joc.classList.remove("platit", "cu-extra");
  form.hidden = grup !== "order";
  el("surpriza").hidden = !inceput;
  el("separat").hidden = true;
  el("orez").hidden = grup !== "base";
  el("inapoi").hidden = inceput;
  el("inapoi").textContent = grup === "order" ? "Change something" : "Back";
  el("inainte").hidden = inceput || grup === "order";
  el("spre-cos").hidden = true;
  el("altul").hidden = true;

  document.querySelectorAll(".zona").forEach((zona) => {
    zona.disabled = inceput || !sePotriveste(mancare(zona.dataset.id), pas());
  });
  el("condimente").hidden = el("condimente").querySelector(":enabled") === null;

  if (inceput) {
    piese = [];
    const user = localStorage.getItem("miniieca-user");   // cine e logat in magazin
    el("text").textContent = `Hi${user ? ", " + user : ""}! What are we making? Rice bento or sushi bento?`;
  } else {
    arataText();
  }
  arataCutia();

  // pe telefon scena se deruleaza: pornim cu vitrina la mijloc
  const scena = el("scena");
  if (getComputedStyle(scena).overflowX === "auto") {
    scena.scrollLeft = pas() && pas().cadru === "bar" ? scena.clientWidth * 0.4 : 0;
  }
}

function schimbaPasul(cat) {
  nrPas += cat;
  pop();
  arataPasul();
  el("scena").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function surpriza() {
  tip = laIntamplare(["rice", "sushi"]);
  pasi[tip].forEach((p) => {
    const feluri = date.foods.filter((f) => sePotriveste(f, p) && f.id !== "rice-bed" && f.group !== "leaf" && !f.separate);
    const cate = p.aleator || p.max;
    if (p.grup === "base" && Math.random() < 0.5) {
      punePat();
    } else {
      for (let i = 0; i < cate; i++) adauga(laIntamplare(feluri).id, p.max);
    }
  });
  if (Math.random() < 0.5) adauga("lettuce", 1);
  nrPas = pasi[tip].length - 1;
  kaChing();
  arataPasul();
}

// comanda: cosul magazinului si bento-urile salvate stau in localStorage

const citeste = (cheie) => JSON.parse(localStorage.getItem(cheie)) || [];
const scrie = (cheie, lista) => localStorage.setItem(cheie, JSON.stringify(lista));

// acelasi bento a doua oara = inca o bucata
function puneInCos(nume, pret, mini) {
  const cos = citeste("miniieca-basket");
  const gasit = cos.find((p) => p.nume === nume && p.desen === mini);

  if (gasit) {
    gasit.bucati++;
  } else {
    cos.push({ nume: nume, pret: pret, desen: mini, bucati: 1 });
  }
  scrie("miniieca-basket", cos);
}

// bento-ul in mic: cutia si piesele ei
function deseneazaMini(piese) {
  const mini = document.createElement("div");
  mini.className = "mini";
  mini.append(desen("my-bento"));
  piese.forEach((piesa) => {
    const d = desen(piesa.id);
    d.classList.add("piesa");
    asaza(d, piesa);
    mini.append(d);
  });
  return mini;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const nume = form.elements.nume.value.trim();
  const obiect = form.elements.obiect.value;
  const pret = pretReal();

  if (!regexNume.test(nume)) {
    el("text").textContent = "Hmm, that name won't fit on the label: 2 to 20 letters, numbers or spaces.";
    form.elements.nume.focus();
    return;
  }

  puneInCos(`Bento "${nume}" (${obiect})`, pret, deseneazaMini(piese).outerHTML);

  const salvate = citeste("miniieca-saved-bentos");
  salvate.unshift({ nume: nume, tip: tip, piese: piese, data: new Date().toLocaleDateString("en-GB") });
  scrie("miniieca-saved-bentos", salvate.slice(0, 6));

  // iepurele incaseaza
  joc.classList.add("platit");
  kaChing();
  form.hidden = true;
  form.reset();
  el("inapoi").hidden = true;
  el("spre-cos").hidden = false;
  el("altul").hidden = false;
  el("text").textContent = `Ka-ching! €${pret}, thank you! "${nume}" is in your cart.`;
  arataSalvate();
});

function arataSalvate() {
  const salvate = citeste("miniieca-saved-bentos");
  el("salvate").hidden = salvate.length === 0;
  el("lista-salvate").innerHTML = "";

  salvate.forEach((bento) => {
    const li = document.createElement("li");
    const text = document.createElement("p");
    text.textContent = `${bento.nume}, ${bento.data}`;

    const buton = document.createElement("button");
    buton.type = "button";
    buton.textContent = "Order again";
    buton.addEventListener("click", () => {
      tip = bento.tip;
      piese = bento.piese.map((p) => ({ ...p }));
      nrPas = pasi[tip].length - 1;
      arataPasul();
      form.elements.nume.value = bento.nume;
      joc.scrollIntoView({ behavior: "smooth" });
    });

    li.append(deseneazaMini(bento.piese), text, buton);
    el("lista-salvate").append(li);
  });
}

// butoanele

document.querySelectorAll(".alegere").forEach((buton) => {
  buton.addEventListener("click", () => {
    tip = buton.dataset.tip;
    schimbaPasul(1);
  });
});

el("inainte").addEventListener("click", () => schimbaPasul(1));
el("inapoi").addEventListener("click", () => schimbaPasul(-1));
el("surpriza").addEventListener("click", surpriza);

form.addEventListener("change", arataPretul);

scoate.addEventListener("click", (e) => {
  e.stopPropagation();
  scoatePiesa(aleasa);
});

// click oriunde altundeva in joc: piesa nu mai e selectata
joc.addEventListener("click", (e) => {
  if (aleasa && !e.target.closest("#cutie")) {
    aleasa = null;
    arataCutia();
  }
});

el("orez").addEventListener("click", () => {
  punePat();
  pop();
  arataCutia();
  arataText();
});

el("altul").addEventListener("click", () => {
  nrPas = -1;
  arataPasul();
});

el("sunet").addEventListener("click", (e) => {
  cuSunet = !cuSunet;
  e.currentTarget.textContent = cuSunet ? "Sound: on" : "Sound: off";
  e.currentTarget.ariaPressed = cuSunet;
});

// zonele pe care dai click in imagini

function faZona(f) {
  const zona = document.createElement("button");
  zona.type = "button";
  zona.className = "zona";
  zona.dataset.id = f.id;
  zona.dataset.extra = f.separate ? `€${f.separate}` : `+€${f.extra}`;   // apare cand ai luat tot ce e inclus
  zona.title = f.name;
  zona.ariaLabel = f.name;
  zona.addEventListener("click", () => alege(f.id));
  return zona;
}

function faZone() {
  date.foods.forEach((f) => {
    // topping-urile si tempura nu sunt in imagini: stau pe tavita de pe tejghea
    if (f.zones.length === 0 && f.id !== "rice-bed") {
      const zona = faZona(f);
      zona.append(desen(f.id === "sesame" ? "sesame-jar" : f.id));
      el("condimente").append(zona);
    }

    f.zones.forEach(([x, y, w, h], i) => {
      const zona = faZona(f);
      zona.tabIndex = i === 0 ? 0 : -1;
      zona.style.cssText = `left: ${x}%; top: ${y}%; width: ${w}%; height: ${h}%`;
      document.querySelector(f.group === "sushi" ? "#bar .zone" : "#fridge .zone").append(zona);
    });
  });
}

fetch("data/bento.json")
  .then((raspuns) => raspuns.json())
  .then((json) => {
    date = json;
    faZone();
    arataPasul();
    arataSalvate();
  })
  .catch(() => {
    el("text").textContent = "The kitchen is closed: open the site with Live Server.";
  });
