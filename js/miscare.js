// butonul "Pause motion": oprește videourile de fundal și animațiile
const butonMiscare = document.getElementById("buton-miscare");
const videouriFundal = document.querySelectorAll("video[autoplay]");
let miscareOprita = false;

function aplicaMiscarea() {
  // fără o alegere salvată, contează setarea din Windows
  const alegere = localStorage.getItem("miniieca-motion");
  const oprita = alegere
    ? alegere === "off"
    : matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (oprita === miscareOprita) return; // nimic de schimbat
  miscareOprita = oprita;

  document.body.classList.toggle("fara-miscare", miscareOprita);
  for (const video of videouriFundal) {
    if (miscareOprita) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }
}

butonMiscare.addEventListener("click", () => {
  localStorage.setItem("miniieca-motion", miscareOprita ? "on" : "off");
  aplicaMiscarea();
});

aplicaMiscarea();
window.addEventListener("pageshow", aplicaMiscarea); // și la butonul Back
