// Pagina cosului: produsele alese, contul de proba si comanda (demo: nu se vinde nimic)

let cos = [];

const lista = document.querySelector("#cos-lista");
const total = document.querySelector("#cos-total");
const textTransport = document.querySelector("#cos-transport");
const totalJos = document.querySelector("#total-jos");
const taraTransport = document.querySelector("#tara-transport");
const salut = document.querySelector("#salut");
const mesaj = document.querySelector("#mesaj");
const formLogin = document.querySelector("#form-login");
const formComanda = document.querySelector("#form-comanda");
const logout = document.querySelector("#logout");

// cosul: un card pentru fiecare produs, ca pe pagina Merch

function faCard(produs) {
  const card = document.createElement("article");
  card.className = "produs";

  const rama = document.createElement("div");
  rama.className = "poza-produs doua-poze cadru-transparent";

  if (produs.desen) {
    rama.innerHTML = produs.desen; // bento facut in joc
  } else {
    const poza = document.createElement("img");
    poza.src = produs.poza;
    poza.alt = "";
    poza.className = produs.fundal;
    poza.style.setProperty("--culoare", produs.culoare);
    rama.append(poza);
  }

  const titlu = document.createElement("h3");
  titlu.textContent = produs.nume;

  const pret = document.createElement("p");
  pret.className = "pret";
  pret.textContent = `€${produs.pret}`;

  const scoate = document.createElement("button");
  scoate.type = "button";
  scoate.textContent = t("Remove");

  if (produs.bucati > 1) {
    pret.textContent += ` × ${produs.bucati}`;
    scoate.textContent = t("Remove one");
  }

  scoate.addEventListener("click", () => {
    produs.bucati--;
    cos = cos.filter((p) => p.bucati > 0);
    arataCos();
  });

  card.append(rama, titlu, pret, scoate);
  return card;
}

function arataCos() {
  localStorage.setItem("miniieca-basket", JSON.stringify(cos));
  lista.innerHTML = "";
  cos.forEach((produs) => lista.append(faCard(produs)));

  arataTotalul();
}

// transportul: gratis in Romania, apoi 1 euro la fiecare 400 km de la Bucuresti
const tara = formComanda.elements.tara;

function pretTransport() {
  const km = Number(tara.selectedOptions[0].dataset.km || 0);
  return cos.length ? Math.ceil(km / 400) : 0;
}

function pretProduse() {
  return cos.reduce((suma, produs) => suma + produs.pret * produs.bucati, 0);
}

// codul de reducere: jumatate din pretul produselor, fara transport
const cod = formComanda.elements.cod;
const textReducere = document.querySelector("#text-reducere");

function pretReducere() {
  // validity.valid = codul respecta pattern-ul din HTML
  return cod.value !== "" && cod.validity.valid ? pretProduse() / 2 : 0;
}

function pretTotal() {
  return pretProduse() - pretReducere() + pretTransport();
}

// 12 ramane 12, iar 12.5 devine 12.50
function scriePret(suma) {
  return Number.isInteger(suma) ? suma : suma.toFixed(2);
}

function arataTotalul() {
  const transport = pretTransport();

  if (tara.value === "") {
    textTransport.textContent = t("Shipping: free in Romania, by distance everywhere else");
    taraTransport.textContent = "";
  } else {
    textTransport.textContent = t("Shipping ({tara}): {pret}", { tara: tara.value, pret: transport ? `€${transport}` : t("free") });
    taraTransport.textContent = transport ? t("+ €{pret} for shipping", { pret: transport }) : t("Free shipping");
  }
  const reducere = pretReducere();
  textReducere.textContent = reducere ? t("50% off! You save €{suma}.", { suma: scriePret(reducere) }) : "";

  total.textContent = `Total: €${scriePret(pretTotal())}`;
  totalJos.textContent = total.textContent;
}

tara.addEventListener("change", arataTotalul);
cod.addEventListener("input", arataTotalul);

// login / logout

function arataCont() {
  const user = localStorage.getItem("miniieca-user");
  formLogin.hidden = user !== null;
  formComanda.hidden = user === null;
  logout.hidden = user === null;
  salut.textContent = user ? t("Hi, {user}!", { user: user }) : t("Log in to order. Demo account: demo / minii123");
}

formLogin.addEventListener("submit", (e) => {
  e.preventDefault();
  const campuri = formLogin.elements;

  if (campuri.user.value === "demo" && campuri.parola.value === "minii123") {
    localStorage.setItem("miniieca-user", campuri.user.value);
    mesaj.textContent = "";
    formLogin.reset();
    arataCont();
  } else {
    mesaj.textContent = t("Wrong username or password.");
  }
});

logout.addEventListener("click", () => {
  localStorage.removeItem("miniieca-user");
  mesaj.textContent = "";
  arataCont();
});

// comanda

const regexNume = /^\p{L}[\p{L} '-]{2,}$/u; // litere, spatii, apostrof, cratima
const regexAdresa = /\d/; // cel putin o cifra

const magazin = document.querySelector("#magazin");
const buget = document.querySelector("#buget");
const bugetValoare = document.querySelector("#buget-val");
const culoare = document.querySelector("#culoare");

function arataBuget() {
  bugetValoare.textContent = `€${buget.value}`;
}

function puneCuloarea() {
  const salvata = localStorage.getItem("miniieca-color") || "#0d0062";
  culoare.value = salvata;
  magazin.style.backgroundColor = salvata + "66"; // 66 = transparenta
}

buget.addEventListener("input", arataBuget);

culoare.addEventListener("input", () => {
  localStorage.setItem("miniieca-color", culoare.value);
  puneCuloarea();
});

// campurile pentru un mini personalizat apar doar la "Yes"
const campuriCustom = document.querySelector("#campuri-custom");

function arataCustom() {
  const vrea = formComanda.elements.custom.value === "yes";
  campuriCustom.hidden = !vrea;
  campuriCustom.disabled = !vrea; // cele ascunse nu mai sunt verificate
}

formComanda.elements.custom.forEach((radio) => radio.addEventListener("change", arataCustom));

// cel mult 20 de poze; altfel browserul opreste trimiterea si arata mesajul
const poze = formComanda.elements.poze;

poze.addEventListener("change", () => {
  poze.setCustomValidity(poze.files.length > 20 ? t("Please choose up to 20 photos.") : "");
  poze.reportValidity();
});

// cardul demo: un numar de test, nu se poate scrie unul real
document.querySelector("#card-demo").addEventListener("click", () => {
  const campuri = formComanda.elements;
  campuri.card.value = "4242 4242 4242 4242";
  campuri.cardnume.value = campuri.nume.value.trim() || "Minii Client";
  campuri.cardexpira.value = "12/30";
  campuri.cardcvc.value = "123";
});

// dupa reset, refacem ce tine de JS
formComanda.addEventListener("reset", () => {
  setTimeout(() => {
    arataBuget();
    puneCuloarea();
    poze.setCustomValidity("");
    arataCustom();
    arataTotalul();
  }, 0);
});

// ajunge aici doar daca au trecut verificarile din HTML
formComanda.addEventListener("submit", (e) => {
  e.preventDefault();
  const campuri = formComanda.elements;
  const nume = campuri.nume.value.trim();
  const bucati = cos.reduce((suma, produs) => suma + produs.bucati, 0);
  const surse = formComanda.querySelectorAll('[name="sursa"]:checked');
  mesaj.className = "";

  if (cos.length === 0) {
    mesaj.textContent = t("Your cart is empty.");
  } else if (!regexNume.test(nume)) {
    mesaj.textContent = t("Name: only letters, spaces, ' or -.");
  } else if (!regexAdresa.test(campuri.adresa.value)) {
    mesaj.textContent = t("Address needs a street number.");
  } else if (surse.length === 0) {
    mesaj.textContent = t("Tell us how you found us (pick at least one).");
  } else if (campuri.card.value === "") {
    mesaj.textContent = t("Press “Use the demo card” first.");
  } else {
    mesaj.textContent = t("Thanks, {nume}! Demo order placed: {bucati} item(s), €{total} in total, {livrare} delivery to {loc} in {oras}, {tara}.", {
      nume: nume,
      bucati: bucati,
      total: scriePret(pretTotal()),
      livrare: t(campuri.livrare.value),
      loc: t(campuri.loc.value),
      oras: campuri.oras.value,
      tara: campuri.tara.value,
    });
    mesaj.className = "succes";
    cos = [];
    arataCos();
    formComanda.reset();
    formComanda.hidden = true;
  }
});

arataBuget();
puneCuloarea();
arataCont();

// dupa ce au venit traducerile, rescrie textele compuse
window.addEventListener("tradus", () => {
  arataTotalul();
  arataCont();
});

// la incarcare si cand revii cu Back
window.addEventListener("pageshow", () => {
  cos = JSON.parse(localStorage.getItem("miniieca-basket")) || [];
  arataCos();
});
