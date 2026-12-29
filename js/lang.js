// limba aleasă, păstrată între pagini
const limba = localStorage.getItem("miniieca-lang") || "en";
const butonLimba = document.getElementById("buton-limba");
let dictionar = {};

// traducerea unui text; dacă lipsește, rămâne în engleză
// {cuvintele} dintre acolade sunt înlocuite cu valorile primite
function t(text, valori = {}) {
  let rezultat = dictionar[text] || text;
  for (const cheie in valori) {
    rezultat = rezultat.replace(`{${cheie}}`, valori[cheie]);
  }
  return rezultat;
}

// traduce textele dintr-un element și din tot ce e în el
function traduce(element) {
  for (const nod of element.childNodes) {
    if (nod.nodeType === Node.TEXT_NODE) {
      const text = nod.textContent.trim();
      nod.textContent = nod.textContent.replace(text, t(text));
    } else {
      traduce(nod);
    }
  }
}

// traduce atributele citite de vizitator
function traduceAtribute() {
  for (const atribut of ["title", "alt", "aria-label", "placeholder", "label"]) {
    for (const element of document.querySelectorAll(`[${atribut}]`)) {
      element.setAttribute(atribut, t(element.getAttribute(atribut)));
    }
  }
}

butonLimba.addEventListener("click", () => {
  localStorage.setItem("miniieca-lang", limba === "en" ? "ro" : "en");
  location.reload();
});

if (limba === "ro") {
  fetch("data/lang.json")
    .then((raspuns) => raspuns.json())
    .then((json) => {
      dictionar = json;
      document.documentElement.lang = "ro";
      traduce(document.documentElement);
      traduceAtribute();
      window.dispatchEvent(new Event("tradus")); // anunță celelalte scripturi
    });
}
