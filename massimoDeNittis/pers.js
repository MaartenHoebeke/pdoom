/* Persmap: alles hieronder komt uit kern.js, zodat de pers dezelfde cijfers ziet als de site. */
(function () {
  "use strict";
  var K = window.PdoomKern;
  var esc = K.esc, nl = K.nl, pct = K.pct;
  function $(id) { return document.getElementById(id); }

  function toast(msg) {
    var el = $("toast");
    el.textContent = msg; el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function copy(text, okMsg) {
    if (!navigator.clipboard) { toast("Kopieren lukt hier niet. Selecteer de tekst met de hand."); return; }
    navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, function () { toast("Kopieren lukt hier niet. Selecteer de tekst met de hand."); });
  }

  var d = K.dash();
  var mo = K.momentum();
  var heads = K.headlines();
  var target = K.target(d);

  $("persDate").textContent = new Date().toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
  $("persTitle").textContent = heads[1].kop;
  $("pfOdds").textContent = K.odds(d.cox.probs.doom);
  $("pfT50").textContent = nl(d.cox.t50, 1) + " jaar";
  $("pfMonth").textContent = K.monthYear(target);
  $("pfLost").textContent = "-" + nl(mo.lost, 1) + " jaar";
  $("pfFrom").textContent = mo.fromLabel;

  $("heads").innerHTML = heads.map(function (h, i) {
    return "<li class=\"head\"><div><h3>" + esc(h.kop) + "</h3><p>" + esc(h.sub) + "</p></div>" +
      "<button type=\"button\" class=\"btn btn-dark btn-sm\" data-copy=\"" + i + "\">Kopieer</button></li>";
  }).join("");
  $("heads").addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (!b) return;
    var h = heads[Number(b.getAttribute("data-copy"))];
    copy(h.kop + "\n" + h.sub + "\nBron: p-doom.be", "Kop gekopieerd.");
  });

  var pp = K.people(d);
  var st = K.STATUS[d.cox.govLevel.code] || K.STATUS.orange;
  var figs = [
    { n: nl(d.cox.t50, 1) + " j", l: "Mediaan tijd tot het kantelpunt" },
    { n: K.monthYear(target), l: "Mediaan kantelpunt", small: true },
    { n: pct(d.cox.probs.doom) + "%", l: "p(doom): uitsterving voor 2036", red: true },
    { n: pct(d.cox.probs.zoo) + "%", l: "p(zoo): de gouden kooi" },
    { n: pct(d.cox.probs.regie) + "%", l: "Menselijke regie blijft" },
    { n: pct(d.cox.probs.mier) + "%", l: "De mierenhoop" },
    { n: String(pp.total), l: "Stemmen van het publiek, " + pct(pp.nee) + "% nee" },
    { n: String(K.eventCount()), l: "Gebeurtenissen in het model" },
    { n: st.text.replace("Status ", ""), l: "Governance-status", small: true }
  ];
  $("figs").innerHTML = figs.map(function (f) {
    return "<div class=\"fig" + (f.red ? " is-red" : "") + "\"><span class=\"fig-n" + (f.small ? " is-small" : "") + "\">" + esc(f.n) + "</span><span class=\"fig-l\">" + esc(f.l) + "</span></div>";
  }).join("");

  var CARDS = [
    { v: "klok", t: "De klok" },
    { v: "kans", t: "De kans" },
    { v: "volk", t: "Volk tegen nieuws" }
  ];
  $("cardsGrid").innerHTML = CARDS.map(function (c) {
    return "<figure class=\"share\"><img id=\"card-" + c.v + "\" alt=\"Deelkaart " + esc(c.t) + "\" width=\"1200\" height=\"630\" />" +
      "<figcaption><span>" + esc(c.t) + "</span><a class=\"btn btn-dark btn-sm\" id=\"dl-" + c.v + "\" download=\"pdoom-" + c.v + ".png\" href=\"#\">Download PNG</a></figcaption></figure>";
  }).join("");
  K.fontsReady().then(function () {
    CARDS.forEach(function (c) {
      var cv = document.createElement("canvas");
      K.drawCard(cv, c.v);
      var url = cv.toDataURL("image/png");
      $("card-" + c.v).src = url;
      $("dl-" + c.v).href = url;
    });
  });

  var embed = "<iframe src=\"https://p-doom.be/widget\" width=\"380\" height=\"250\" style=\"border:0;border-radius:20px\" title=\"AI-klok van p-doom.be\" loading=\"lazy\"></iframe>";
  $("embedCode").textContent = embed;
  $("copyEmbed").addEventListener("click", function () { copy(embed, "Code gekopieerd."); });
})();
