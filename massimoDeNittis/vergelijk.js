/* Beslispagina: varianten naast elkaar, punten geven, conclusie berekenen. */
(function () {
  "use strict";

  var BASE = document.documentElement.getAttribute("data-base") || "./";
  var STORE_KEY = "pdoom-vergelijk-v1";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }
  function nl(n) { return (Math.round(n * 10) / 10).toFixed(1).replace(".", ","); }

  function toast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2800);
  }

  // ---------- Inhoud ----------

  var GROUPS = {
    hero: {
      label: "Opening",
      criteria: [["schok", "Schok"], ["geloof", "Geloofwaardig"], ["deel", "Deelbaar"]],
      items: [
        {
          id: "klok", name: "De klok", url: "index.html#cfg-klok-auto", size: [1440, 900],
          what: "Een groot getal: zoveel jaar tot de mens de regie over AI kwijt is. Eronder tikt een teller af tot die maand.",
          pro: "Een beeld dat iedereen in een seconde snapt. Past in een tv-band en op een voorpagina.",
          con: "Jaren blijven abstract. 6,3 jaar klinkt voor sommigen nog ver weg.",
          mine: { schok: 4, geloof: 5, deel: 4 }
        },
        {
          id: "kans", name: "1 op 4", url: "index.html#cfg-kans-auto", size: [1440, 900],
          what: "De kans op een AI-einde, zo groot als het scherm. De bron staat in dezelfde zin: zo leest het nieuws het.",
          pro: "Een kop van drie woorden. Een redactie neemt die letterlijk over.",
          con: "Zonder de bron erbij klinkt het als paniek. Wie de zin inkort, verliest de nuance.",
          mine: { schok: 5, geloof: 3, deel: 5 }
        },
        {
          id: "seconden", name: "Seconden", url: "index.html#cfg-seconden-auto", size: [1440, 900],
          what: "Het kantelpunt als een teller in seconden die zichtbaar wegloopt.",
          pro: "Voelt urgent en blijft bewegen. Sterk op een scherm in een studio.",
          con: "Schijnprecisie: niemand kent de seconde. Critici halen dat er meteen uit.",
          mine: { schok: 4, geloof: 2, deel: 3 }
        },
        {
          id: "volk", name: "Volk tegen nieuws", url: "index.html#cfg-volk-auto", size: [1440, 900],
          what: "Wat de bezoekers denken naast wat het nieuws zegt. Het verschil is het verhaal.",
          pro: "Een menselijk conflict, met een vraag aan de lezer erbij.",
          con: "Werkt pas met genoeg stemmen. Met een handvol stemmen is het zwak.",
          mine: { schok: 3, geloof: 4, deel: 4 }
        }
      ]
    },
    motor: {
      label: "Motorkap",
      criteria: [["begrijp", "Begrijpelijk"], ["indruk", "Indruk"], ["klas", "Klas"]],
      items: [
        {
          id: "auto", name: "Film", url: "index.html#cfg-klok-auto-motorkap", size: [1440, 900],
          what: "De zeven stappen spelen vanzelf af zodra je erbij komt. Pauzeren en terugspoelen kan.",
          pro: "Werkt zonder iets te doen. Goed voor een scherm op een beurs.",
          con: "Wie scrolt, mist de helft. Het tempo ligt vast.",
          mine: { begrijp: 4, indruk: 4, klas: 3 }
        },
        {
          id: "scroll", name: "Scrollverhaal", url: "index.html#cfg-klok-scroll-motorkap", size: [1440, 900],
          what: "Elke stap is een kaart. Je scrolt, het model rekent mee.",
          pro: "De lezer bepaalt het tempo. Zo vertellen grote nieuwssites hun data-verhalen.",
          con: "Meer werk om te onderhouden. Op een klein scherm wordt het een lange rol.",
          mine: { begrijp: 5, indruk: 4, klas: 3 }
        },
        {
          id: "lab", name: "Speel zelf redacteur", url: "index.html#cfg-klok-lab-motorkap", size: [1440, 900],
          what: "Je geeft zelf de punten aan een nieuwsfeit en ziet hoe de klok verschuift. Ook manipuleren mag.",
          pro: "Je voelt waarom drie beoordelingen en een mediaan nodig zijn. Ideaal in de klas.",
          con: "Vraagt tijd en aandacht. Een journalist met twee minuten slaat het over.",
          mine: { begrijp: 3, indruk: 3, klas: 5 }
        }
      ]
    },
    press: {
      label: "Voor de pers",
      criteria: [["schok", "Schok"], ["bruik", "Bruikbaar"], ["moment", "Momentum"]],
      items: [
        {
          id: "persmap", name: "Persmap", url: "pers.html", size: [1440, 900],
          what: "Een pagina met kant-en-klare koppen, kerncijfers met bron, uitleg en contact.",
          pro: "Een journalist heeft in vijf minuten alles voor een stuk.",
          con: "Contactgegevens en citaten moeten nog ingevuld worden.",
          mine: { schok: 4, bruik: 5, moment: 5 }
        },
        {
          id: "kaarten", name: "Deelkaarten", url: "pers.html#kaarten", size: [1440, 900],
          what: "Drie beelden van 1200 bij 630, getekend met de cijfers van vandaag.",
          pro: "Klaar voor sociale media en voor een artikel. Elke dag een nieuw beeld.",
          con: "Een beeld zonder link naar de uitleg kan los gaan zweven.",
          mine: { schok: 5, bruik: 5, moment: 4 }
        },
        {
          id: "widget", name: "Widget", url: "widget.html", size: [400, 264],
          what: "Een kleine live klok die een nieuwssite in een artikel kan zetten.",
          pro: "Elke site die hem plaatst, toont elke dag de nieuwe stand. Dat bouwt momentum.",
          con: "Werkt pas als de site live staat. Een redactie moet de code willen plaatsen.",
          mine: { schok: 3, bruik: 4, moment: 5 }
        },
        {
          id: "klasbord", name: "Klasbord", url: "klasbord.html", size: [1440, 900],
          what: "Een diavoorstelling voor een groot scherm, met een QR-code om meteen te stemmen.",
          pro: "Scholen en lezingen. Een zaal stemt live mee.",
          con: "Voor de pers minder direct. Eerder iets voor later.",
          mine: { schok: 3, bruik: 3, moment: 3 }
        }
      ]
    }
  };

  var FEATURES = [
    { id: "waarom", name: "Waarom bewoog de klok", url: "index.html#cfg-klok-auto-nieuws",
      what: "Klik op een gebeurtenis in het nieuws en de motorkap speelt precies die af.",
      mine: "houden", why: "Dit is het antwoord op de eerste vraag van elke journalist." },
    { id: "verval", name: "Nieuws veroudert", url: "index.html#cfg-klok-auto-motorkap",
      what: "Stap 6 toont hoe een bericht na dertig dagen nog maar half meetelt.",
      mine: "houden", why: "Legt uit waarom de klok ook zonder nieuws beweegt." },
    { id: "prompt", name: "Prompt en ruwe JSON", url: "index.html#cfg-klok-auto-motorkap",
      what: "In stap 4 klap je de echte vraag aan het taalmodel en het antwoord open.",
      mine: "houden", why: "Openheid maakt het cijfer geloofwaardig voor kritische lezers." },
    { id: "live", name: "Nieuws van vandaag", url: "index.html#cfg-klok-auto-motorkap",
      what: "Haalt live koppen op en stuurt ze door hetzelfde model.",
      mine: "twijfel", why: "Indrukwekkend als het werkt, maar het hangt af van een externe bron." },
    { id: "geluid", name: "Geluid", url: "index.html#cfg-seconden-auto",
      what: "Een tik per seconde en een doffe slag bij een verschuiving. Staat standaard uit.",
      mine: "schrappen", why: "Leidt af en een redactie zit met het geluid uit." },
    { id: "momentum", name: "Momentumlijn", url: "index.html#cfg-klok-auto",
      what: "Een lijntje onder de klok: zoveel jaar regie verloren sinds maart 2023.",
      mine: "houden", why: "Geeft een verhaal over tijd. Dat is de kop van morgen." }
  ];

  var CHOICES = [["houden", "Houden"], ["twijfel", "Twijfel"], ["schrappen", "Schrappen"]];

  // ---------- Opslag ----------

  var state = { scores: {}, feats: {} };
  var storeOk = true;
  try {
    var raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state.scores = parsed.scores || {};
        state.feats = parsed.feats || {};
      }
    }
  } catch (_e) { storeOk = false; }

  function save() {
    if (!storeOk) return;
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_e) { storeOk = false; }
  }

  function key(group, id, crit) { return group + "." + id + "." + crit; }

  function avg(obj, crits) {
    var sum = 0, n = 0;
    crits.forEach(function (c) { if (obj[c[0]]) { sum += obj[c[0]]; n++; } });
    return n ? sum / n : null;
  }

  function userScores(group, item) {
    var out = {};
    GROUPS[group].criteria.forEach(function (c) {
      var v = state.scores[key(group, item.id, c[0])];
      if (v) out[c[0]] = v;
    });
    return out;
  }

  function myBest(group) {
    var g = GROUPS[group], best = null, bestV = -1;
    g.items.forEach(function (it) {
      var v = avg(it.mine, g.criteria);
      if (v > bestV) { bestV = v; best = it; }
    });
    return best;
  }

  function userBest(group) {
    var g = GROUPS[group], best = null, bestV = -1, rated = 0;
    g.items.forEach(function (it) {
      var v = avg(userScores(group, it), g.criteria);
      if (v === null) return;
      rated++;
      if (v > bestV) { bestV = v; best = it; }
    });
    return best ? { item: best, score: bestV, rated: rated } : null;
  }

  // ---------- Opbouw ----------

  function previewHtml(item) {
    return "<div class=\"preview\" data-w=\"" + item.size[0] + "\" data-h=\"" + item.size[1] + "\">" +
      "<iframe src=\"" + esc(BASE + item.url) + "\" loading=\"lazy\" tabindex=\"-1\" aria-hidden=\"true\" title=\"\"></iframe>" +
      "<a class=\"preview-open\" href=\"" + esc(BASE + item.url) + "\" aria-label=\"Open " + esc(item.name) + " op volle grootte\"></a></div>";
  }

  function rateHtml(group, item) {
    return "<div class=\"rate\">" + GROUPS[group].criteria.map(function (c) {
      var cur = state.scores[key(group, item.id, c[0])] || 0;
      var btns = [1, 2, 3, 4, 5].map(function (n) {
        return "<button type=\"button\" data-g=\"" + group + "\" data-i=\"" + item.id + "\" data-c=\"" + c[0] + "\" data-n=\"" + n + "\"" +
          (cur === n ? " class=\"is-on\" aria-pressed=\"true\"" : " aria-pressed=\"false\"") +
          " aria-label=\"" + esc(c[1]) + " " + n + " op 5\">" + n + "</button>";
      }).join("");
      return "<div class=\"rate-row\"><span>" + esc(c[1]) + "</span><div class=\"rate-btns\">" + btns + "</div>" +
        "<span class=\"mine\">ik: " + item.mine[c[0]] + "</span></div>";
    }).join("") + "</div>";
  }

  function renderGroup(group, gridId) {
    var g = GROUPS[group];
    var best = myBest(group);
    $(gridId).innerHTML = g.items.map(function (it) {
      return "<article class=\"opt\" data-opt=\"" + group + "." + it.id + "\">" + previewHtml(it) +
        "<div class=\"opt-body\">" +
        "<div class=\"opt-title\"><h3>" + esc(it.name) + (it === best ? " <span class=\"opt-badge\">Mijn advies</span>" : "") + "</h3>" +
        "<span class=\"opt-total\" data-total=\"" + group + "." + it.id + "\"></span></div>" +
        "<p class=\"opt-what\">" + esc(it.what) + "</p>" +
        "<p class=\"opt-pro\"><b>Sterk:</b> " + esc(it.pro) + "</p>" +
        "<p class=\"opt-con\"><b>Risico:</b> " + esc(it.con) + "</p>" +
        rateHtml(group, it) +
        "<div class=\"opt-links\"><a class=\"btn btn-dark btn-sm\" href=\"" + esc(BASE + it.url) + "\">Open op volle grootte</a></div>" +
        "</div></article>";
    }).join("");
  }

  function renderFeatures() {
    $("featList").innerHTML = FEATURES.map(function (f) {
      var cur = state.feats[f.id] || "";
      var mineLabel = CHOICES.filter(function (c) { return c[0] === f.mine; })[0][1];
      return "<li class=\"feat\"><div><h3>" + esc(f.name) + "</h3><p>" + esc(f.what) +
        " <a href=\"" + esc(BASE + f.url) + "\">Probeer het</a></p></div>" +
        "<div class=\"feat-side\"><div class=\"seg\" role=\"group\" aria-label=\"" + esc(f.name) + "\">" +
        CHOICES.map(function (c) {
          return "<button type=\"button\" data-f=\"" + f.id + "\" data-v=\"" + c[0] + "\"" +
            (cur === c[0] ? " class=\"is-on\" aria-pressed=\"true\"" : " aria-pressed=\"false\"") + ">" + c[1] + "</button>";
        }).join("") +
        "</div><span class=\"mine\">ik: " + esc(mineLabel.toLowerCase()) + ". " + esc(f.why) + "</span></div></li>";
    }).join("");
  }

  // ---------- Schalen van de voorbeelden ----------

  function fit(prev) {
    var frame = prev.querySelector("iframe");
    var bw = +prev.getAttribute("data-w"), bh = +prev.getAttribute("data-h");
    var cw = prev.clientWidth, ch = prev.clientHeight;
    if (!cw || !ch) return;
    var s = Math.min(cw / bw, ch / bh);
    frame.style.width = bw + "px";
    frame.style.height = bh + "px";
    frame.style.transform = "scale(" + s + ")";
    frame.style.left = Math.max(0, (cw - bw * s) / 2) + "px";
    frame.style.top = Math.max(0, (ch - bh * s) / 2) + "px";
  }

  function setupPreviews() {
    var list = Array.prototype.slice.call(document.querySelectorAll(".preview"));
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function (entries) { entries.forEach(function (e) { fit(e.target); }); });
      list.forEach(function (p) { ro.observe(p); });
    } else {
      list.forEach(fit);
      window.addEventListener("resize", function () { list.forEach(fit); });
    }
  }

  // ---------- Totalen en conclusie ----------

  function updateTotals() {
    Object.keys(GROUPS).forEach(function (group) {
      var g = GROUPS[group];
      var ub = userBest(group);
      g.items.forEach(function (it) {
        var u = avg(userScores(group, it), g.criteria);
        var m = avg(it.mine, g.criteria);
        var el = document.querySelector("[data-total=\"" + group + "." + it.id + "\"]");
        if (el) el.textContent = (u === null ? "jij -" : "jij " + nl(u)) + "  ik " + nl(m);
        var card = document.querySelector("[data-opt=\"" + group + "." + it.id + "\"]");
        if (card) card.classList.toggle("is-best", !!(ub && ub.item === it));
      });
    });
  }

  function featList(which, source) {
    return FEATURES.filter(function (f) { return source(f) === which; }).map(function (f) { return f.name; });
  }

  function joinNames(arr) {
    if (!arr.length) return "";
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(", ") + " en " + arr[arr.length - 1];
  }

  function conclusion() {
    var you = [], me = [], text = [];
    var anyRated = false, same = 0, compared = 0;

    Object.keys(GROUPS).forEach(function (group) {
      var g = GROUPS[group];
      var ub = userBest(group);
      var mb = myBest(group);
      me.push([g.label, mb.name + " (" + nl(avg(mb.mine, g.criteria)) + ")"]);
      if (ub) {
        anyRated = true;
        compared++;
        if (ub.item === mb) same++;
        var note = ub.rated < g.items.length ? ", " + ub.rated + " van " + g.items.length + " beoordeeld" : "";
        you.push([g.label, ub.item.name + " (" + nl(ub.score) + note + ")"]);
      } else {
        you.push([g.label, "nog geen punten"]);
      }
    });

    var keepYou = featList("houden", function (f) { return state.feats[f.id]; });
    var dropYou = featList("schrappen", function (f) { return state.feats[f.id]; });
    var doubtYou = featList("twijfel", function (f) { return state.feats[f.id]; });
    if (keepYou.length || dropYou.length || doubtYou.length) anyRated = true;
    you.push(["Houden", keepYou.length ? joinNames(keepYou) : "nog niets gekozen"]);
    you.push(["Schrappen", dropYou.length ? joinNames(dropYou) : "niets"]);
    if (doubtYou.length) you.push(["Twijfel", joinNames(doubtYou)]);

    me.push(["Houden", joinNames(featList("houden", function (f) { return f.mine; }))]);
    me.push(["Schrappen", joinNames(featList("schrappen", function (f) { return f.mine; }))]);
    me.push(["Twijfel", joinNames(featList("twijfel", function (f) { return f.mine; }))]);

    var lead;
    if (!anyRated) lead = "Geef eerst een paar punten. De conclusie vult zich vanzelf.";
    else if (compared && same === compared) lead = "Je komt bij elke groep op dezelfde keuze uit als ik. Dan ligt de richting vast.";
    else if (compared) lead = "Bij " + same + " van de " + compared + " groepen kies je hetzelfde als ik. Waar we verschillen, staat hieronder.";
    else lead = "Je hebt al functies gekozen. Geef ook punten aan de varianten.";

    text.push("p-doom.be, conclusie ronde 2");
    text.push("");
    text.push("Jouw keuze:");
    you.forEach(function (r) { text.push("- " + r[0] + ": " + r[1]); });
    text.push("");
    text.push("Advies:");
    me.forEach(function (r) { text.push("- " + r[0] + ": " + r[1]); });
    text.push("");
    text.push(lead);

    return { you: you, me: me, lead: lead, text: text.join("\n") };
  }

  function renderConclusion() {
    var c = conclusion();
    function li(rows) {
      return rows.map(function (r) { return "<li><b>" + esc(r[0]) + "</b><span>" + esc(r[1]) + "</span></li>"; }).join("");
    }
    $("conclYou").innerHTML = li(c.you);
    $("conclMe").innerHTML = li(c.me);
    $("conclLead").textContent = c.lead;
    return c;
  }

  function refresh() {
    updateTotals();
    renderConclusion();
  }

  // ---------- Events ----------

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

    var rb = t.closest(".rate-btns button");
    if (rb) {
      var k = key(rb.getAttribute("data-g"), rb.getAttribute("data-i"), rb.getAttribute("data-c"));
      var n = +rb.getAttribute("data-n");
      if (state.scores[k] === n) delete state.scores[k]; else state.scores[k] = n;
      Array.prototype.forEach.call(rb.parentNode.children, function (b) {
        var on = state.scores[k] === +b.getAttribute("data-n");
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      save();
      refresh();
      return;
    }

    var fb = t.closest(".seg button");
    if (fb) {
      var id = fb.getAttribute("data-f"), v = fb.getAttribute("data-v");
      if (state.feats[id] === v) delete state.feats[id]; else state.feats[id] = v;
      Array.prototype.forEach.call(fb.parentNode.children, function (b) {
        var on = state.feats[id] === b.getAttribute("data-v");
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      save();
      refresh();
      return;
    }

    // Ankers binnen de pagina zelf scrollen, ook als de pagina een andere basis heeft.
    var a = t.closest("a[href^=\"#\"]");
    if (a) {
      var target = document.getElementById(a.getAttribute("href").slice(1));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  });

  $("copyConcl").addEventListener("click", function () {
    var c = renderConclusion();
    var pre = $("conclText");
    pre.textContent = c.text;
    pre.hidden = false;
    function manual() {
      var r = document.createRange();
      r.selectNodeContents(pre);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      toast("Kopieren lukt hier niet automatisch. De tekst staat geselecteerd.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(c.text).then(function () { toast("Conclusie gekopieerd."); }, manual);
    } else {
      manual();
    }
  });

  var resetArmed = false;
  $("resetScores").addEventListener("click", function () {
    var btn = $("resetScores");
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = "Zeker? Klik nog eens";
      setTimeout(function () { resetArmed = false; btn.textContent = "Alle punten wissen"; }, 4000);
      return;
    }
    resetArmed = false;
    btn.textContent = "Alle punten wissen";
    state = { scores: {}, feats: {} };
    save();
    init();
    $("conclText").hidden = true;
    toast("Alle punten gewist.");
  });

  function init() {
    renderGroup("hero", "heroGrid");
    renderGroup("motor", "motorGrid");
    renderGroup("press", "pressGrid");
    renderFeatures();
    setupPreviews();
    refresh();
  }

  init();
})();
