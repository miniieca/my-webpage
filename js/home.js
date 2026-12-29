const bifa = document.getElementById("miniverse-toggle");
const logo = document.querySelector(".logo");

// derulează până la logo
bifa.addEventListener("change", function () {
  if (bifa.checked) {
    logo.scrollIntoView({ behavior: "smooth", block: "center" });
  }
});
