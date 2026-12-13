/* Klasbord: schermvullende dia's die vanzelf wisselen. Pijltjestoetsen en spatiebalk werken ook. */
(function () {
  "use strict";
  var K = window.PdoomKern;
  var esc = K.esc, nl = K.nl, pct = K.pct;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var d = K.dash();
  var target = K.target(d);
  var mo = K.momentum();
  var pp = K.people(d);
  var voteUrl = new URL("./index.html#stem", location.href).href;
  var DUR = 11000;

  var max = Math.max.apply(null, mo.series.map(function (s) { return s.t50; }));
  var SLIDES = [
    "<p class=\"b-q\">Hoelang houdt de mens de regie over AI?</p>" +
      "<p class=\"b-big\">" + esc(nl(d.cox.t50, 1)) + "<small>jaar</small></p>" +
      "<p class=\"b-sub mono\" data-tick></p>",
    "<p class=\"b-q\">Volgens het AI-nieuws is de kans</p>" +
      "<p class=\"b-big b-red\">" + esc(K.odds(d.cox.probs.doom)) + "</p>" +
      "<p class=\"b-sub\">dat AI tegen 2036 uitdraait op het einde van de mensheid.</p>",
    "<p class=\"b-q\">Het volk en het nieuws zijn het oneens</p>" +
      "<div class=\"b-vs\"><div><span class=\"b-mid\">" + pct(pp.nee) + "%</span><span>van de stemmers zegt nee</span></div>" +
      "<div class=\"b-vs-red\"><span class=\"b-mid\">" + pct(d.cox.probs.doom) + "%</span><span>kans op het einde, volgens het nieuws</span></div></div>",
    "<p class=\"b-q\">Sinds " + esc(mo.fromLabel) + " verloor de mens</p>" +
      "<p class=\"b-big\">" + esc(nl(mo.lost, 1)) + "<small>jaar regie</small></p>" +
      "<div class=\"b-spark\">" + mo.series.map(function (s, i) {
        return "<div><i style=\"height:" + Math.round(s.t50 / max * 100) + "%\"" + (i === mo.series.length - 1 ? " class=\"is-last\"" : "") + "></i><span>" + esc(s.date.slice(0, 4)) + "</span></div>";
      }).join("") + "</div>",
    "<div class=\"b-qr-wrap\"><div class=\"b-qr\" id=\"bQr\"></div><div><p class=\"b-q\">Wordt AI het einde van de mensheid?</p>" +
      "<p class=\"b-big b-small-big\">Scan en stem mee</p><p class=\"b-sub\">" + esc(pp.total) + " mensen stemden al.</p></div></div>"
  ];

  var idx = 0, playing = true, timer = null;
  var board = document.getElementById("board");
  var dots = document.getElementById("boardDots");
  dots.innerHTML = SLIDES.map(function (_s, i) { return "<button type=\"button\" aria-label=\"Dia " + (i + 1) + "\" data-i=\"" + i + "\"></button>"; }).join("");

  function show(i) {
    idx = (i + SLIDES.length) % SLIDES.length;
    board.innerHTML = "<section class=\"slide" + (reduceMotion ? "" : " enter") + "\">" + SLIDES[idx] + "</section>";
    dots.querySelectorAll("button").forEach(function (b, j) { b.classList.toggle("is-on", j === idx); });
    var qr = document.getElementById("bQr");
    if (qr && window.PdoomQR) qr.innerHTML = window.PdoomQR.toSvg(voteUrl, { margin: 2, fg: "#121418", bg: "#ffffff" });
    tick();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (playing) timer = setTimeout(function () { show(idx + 1); }, DUR);
  }
  function tick() {
    var el = board.querySelector("[data-tick]");
    if (el) el.textContent = K.countdownText(K.countdown(target));
  }
  setInterval(tick, 1000);

  document.getElementById("bPrev").addEventListener("click", function () { show(idx - 1); });
  document.getElementById("bNext").addEventListener("click", function () { show(idx + 1); });
  document.getElementById("bPlay").addEventListener("click", function () {
    playing = !playing;
    this.textContent = playing ? "Pauze" : "Speel af";
    schedule();
  });
  document.getElementById("bFull").addEventListener("click", function () {
    var el = document.documentElement;
    if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
    if (el.requestFullscreen) el.requestFullscreen().catch(function () {});
  });
  dots.addEventListener("click", function (e) {
    var b = e.target.closest("[data-i]");
    if (b) show(Number(b.getAttribute("data-i")));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); show(idx + 1); }
    if (e.key === "ArrowLeft") show(idx - 1);
  });
  show(0);
})();
