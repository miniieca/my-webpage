// Magazinul de pe pagina Merch (demo: nu se vinde nimic)
// cosul sta in localStorage si e aratat de cos.js

const numar = document.querySelector("#cos-numar");
const citesteCos = () => JSON.parse(localStorage.getItem("miniieca-basket")) || [];

function arataNumarul() {
  numar.textContent = citesteCos().reduce((suma, produs) => suma + produs.bucati, 0);
}

// acelasi produs a doua oara = inca o bucata
function puneInCos(produs) {
  const cos = citesteCos();
  const gasit = cos.find((p) => p.nume === produs.nume);

  if (gasit) {
    gasit.bucati++;
  } else {
    cos.push({ ...produs, bucati: 1 });
  }
  localStorage.setItem("miniieca-basket", JSON.stringify(cos));
  arataNumarul();
}

window.addEventListener("pageshow", arataNumarul); // si cand revii cu Back

// pret si buton pe fiecare produs care are data-pret

document.querySelectorAll(".produs[data-pret]").forEach((card) => {
  const nume = card.dataset.nume || card.querySelector("h3, h4").textContent;
  let pret = Number(card.dataset.pret);

  const eticheta = document.createElement("p");
  eticheta.className = "pret";
  eticheta.textContent = `€${pret}`;

  const buton = document.createElement("button");
  buton.type = "button";
  buton.textContent = t("Add to cart");
  const anunta = (text) => {
    buton.textContent = t(text);
    setTimeout(() => (buton.textContent = t("Add to cart")), 1500);
  };

  buton.addEventListener("click", () => {
    // variantele alese (culoare, numar de bucati)
    const alese = [...card.querySelectorAll(".alegere input:checked")].map((radio) => radio.value);

    if (alese.length < card.querySelectorAll(".alegere").length) {
      anunta("Pick an option first");
      return;
    }

    // poza variantei alese sau prima poza, cu fundalul ei
    const poza = card.querySelector(".variante .activa") || card.querySelector("img");
    puneInCos({
      nume: alese.length ? `${nume} (${alese.join(", ")})` : nume,
      pret: pret,
      poza: poza.getAttribute("src"),
      fundal: poza.className,
      culoare: getComputedStyle(poza).getPropertyValue("--culoare"),
    });
    anunta("Added!");
  });

  (card.querySelector(".produs-mare-text") || card).append(eticheta, buton);

  // poza si pretul variantei alese; fara nimic ales, cele de la inceput
  const variante = card.querySelectorAll(".alegere input[data-poza]");
  let aleasa = null;

  function arataVarianta() {
    const cuPoza = card.querySelector(".alegere input[data-poza]:checked");
    const cuPret = card.querySelector(".alegere input[data-pret]:checked");

    card.querySelectorAll(".variante img").forEach((poza, i) => {
      poza.classList.toggle("activa", i === (cuPoza ? Number(cuPoza.dataset.poza) : 0));
    });
    pret = Number((cuPret || card).dataset.pret);
    eticheta.textContent = `€${pret}`;
  }

  function revino() {
    variante.forEach((radio) => (radio.checked = radio.defaultChecked));
    aleasa = null;
    arataVarianta();
  }

  card.querySelectorAll(".alegere input").forEach((radio) => radio.addEventListener("change", arataVarianta));

  // inca un click pe varianta aleasa sau un click pe poza = inapoi la poza de la inceput
  variante.forEach((radio) => {
    radio.addEventListener("click", () => {
      if (radio === aleasa) {
        revino();
      } else {
        aleasa = radio;
      }
    });
  });

  if (variante.length) {
    card.querySelector(".variante").addEventListener("click", revino);
  }
});

// galerie: sagetile schimba poza

document.querySelectorAll(".galerie").forEach((galerie) => {
  const poze = galerie.querySelectorAll("img");
  let i = 0;

  function arata(pas) {
    poze[i].classList.remove("activa");
    i = (i + pas + poze.length) % poze.length; // dupa ultima vine prima
    poze[i].classList.add("activa");
  }

  function puneSageata(semn, clasa, text, pas) {
    const sageata = document.createElement("button");
    sageata.type = "button";
    sageata.className = `sageata ${clasa}`;
    sageata.textContent = semn;
    sageata.setAttribute("aria-label", t(text));
    sageata.addEventListener("click", () => arata(pas));
    galerie.append(sageata);
  }

  puneSageata("<", "stanga", "Previous photo", -1);
  puneSageata(">", "dreapta", "Next photo", 1);
});
