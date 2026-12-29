// al doilea click închide fereastra
document.querySelectorAll(".buton-diorama").forEach(function (buton) {
  buton.addEventListener("click", function (eveniment) {
    const radio = document.getElementById(buton.htmlFor);

    if (radio.checked) {
      eveniment.preventDefault();
      document.getElementById(radio.name + "-inchis").checked = true;
    }
  });
});
