const videoclipuri = document.querySelectorAll("video.video-hover");

function porneste(video) {
  video.currentTime = 0;
  video.play().catch(function () {});
}

// prima apariție pe ecran
const observator = new IntersectionObserver(function (intrari) {
  intrari.forEach(function (intrare) {
    if (intrare.isIntersecting && !miscareOprita) {
      porneste(intrare.target);
      observator.unobserve(intrare.target);
    }
  });
}, { threshold: 0.5 });

videoclipuri.forEach(function (video) {
  if (!video.closest("#about")) {
    observator.observe(video);
  }

  video.addEventListener("mouseenter", function () {
    porneste(video);
  });
  video.addEventListener("click", function () {
    porneste(video);
  });
});

// about
const videoAbout = document.querySelector("#about video.video-hover");
let aboutVazut = false;

function verificaAbout() {
  if (videoAbout && location.hash === "#about" && !aboutVazut && !miscareOprita) {
    aboutVazut = true;
    porneste(videoAbout);
  }
}

window.addEventListener("hashchange", verificaAbout);
verificaAbout();
