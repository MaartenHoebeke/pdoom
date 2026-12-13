/* p-doom.be, hoofdpagina.
   Varianten om te vergelijken, in te stellen via ?hero=..&motor=.. of via #cfg-<hero>-<motor>[-<sectie>]:
     hero:  klok | kans | seconden | volk
     motor: auto | scroll | lab
   Alle rekenwerk komt uit wesleyVaes/js, alle cijfers via kern.js. */
(function () {
  "use strict";

  var K = window.PdoomKern;
  var Cox = window.PdoomCox;
  var Pipeline = window.PdoomPipeline;
  var Seed = window.PdoomSeedData;
  var Schema = window.PdoomSchema;
  var Live = window.PdoomLiveFetcher;

  var VOTE_KEY = "pdoom-clean-vote-v1";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = K.esc, nl = K.nl, pct = K.pct, signed = K.signed;
  var SCENARIOS = K.SCENARIOS, DRIVERS = K.DRIVERS;

  // ---------- Configuratie ----------

  var HEROES = ["klok", "kans", "seconden", "volk"];
  var MOTORS = ["auto", "scroll", "lab"];
  var SECTIONS = ["klok", "stem", "scenarios", "motorkap", "nieuws"];

  function readConfig() {
    var cfg = { hero: "klok", motor: "auto", focus: "" };
    try {
      var q = new URLSearchParams(location.search);
      if (HEROES.indexOf(q.get("hero")) !== -1) cfg.hero = q.get("hero");
      if (MOTORS.indexOf(q.get("motor")) !== -1) cfg.motor = q.get("motor");
    } catch (_e) { /* oude browser */ }
    var m = /^#cfg-([a-z]+)-([a-z]+)(?:-([a-z]+))?$/.exec(location.hash || "");
    if (m) {
      if (HEROES.indexOf(m[1]) !== -1) cfg.hero = m[1];
      if (MOTORS.indexOf(m[2]) !== -1) cfg.motor = m[2];
      if (SECTIONS.indexOf(m[3]) !== -1) cfg.focus = m[3];
    }
    return cfg;
  }
  var CFG = readConfig();

  // ---------- Helpers ----------

  function $(id) { return document.getElementById(id); }

  function themeName(id) {
    var t = (Schema.THEMES || []).find(function (x) { return x.id === id; });
    return t ? t.name : id;
  }

  function toast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 3200);
  }

  function renderSplit(splitEl, legendEl, probs) {
    if (!splitEl.children.length) {
      splitEl.innerHTML = SCENARIOS.map(function (s) {
        return "<span data-k=\"" + s.key + "\" style=\"background:" + s.color + "; flex-grow:25\"></span>";
      }).join("");
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        SCENARIOS.forEach(function (s) {
          splitEl.querySelector("[data-k=\"" + s.key + "\"]").style.flexGrow = String(probs[s.key] * 1000);
        });
      });
    });
    if (legendEl) {
      legendEl.innerHTML = SCENARIOS.map(function (s) {
        return "<li><i style=\"background:" + s.color + "\"></i>" + esc(K.SHORT[s.key]) + " <b>" + pct(probs[s.key]) + "%</b></li>";
      }).join("");
    }
  }

  function rollNumber(el, from, to, ms, fmt) {
    if (!el) return;
    if (reduceMotion || ms <= 0) { el.textContent = fmt(to); return; }
    var start = null;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / ms);
      var e = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Geluid (enkel na een klik, standaard uit) ----------

  var Sound = {
    on: false, ctx: null,
    toggle: function () {
      Sound.on = !Sound.on;
      if (Sound.on && !Sound.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { try { Sound.ctx = new AC(); } catch (_e) { Sound.ctx = null; } }
      }
      if (Sound.ctx && Sound.ctx.state === "suspended") Sound.ctx.resume();
      var b = $("soundBtn");
      b.setAttribute("aria-pressed", String(Sound.on));
      b.textContent = Sound.on ? "Geluid aan" : "Geluid uit";
    },
    blip: function (freq, dur, vol) {
      if (!Sound.on || !Sound.ctx) return;
      var t = Sound.ctx.currentTime;
      var o = Sound.ctx.createOscillator();
      var g = Sound.ctx.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(Sound.ctx.destination);
      o.start(t); o.stop(t + dur);
    },
    tick: function () { Sound.blip(1500, 0.03, 0.05); },
    thud: function () { Sound.blip(70, 0.6, 0.35); Sound.blip(140, 0.4, 0.15); }
  };

  // ---------- 1. Hero: vier varianten ----------

  var dashboard = K.dash();

  var HERO_HTML = {
    klok:
      "<h1 class=\"hero-q\">Hoelang houdt de mens de regie over AI?</h1>" +
      "<p class=\"hero-number\"><span data-k=\"t50\"></span><span class=\"hero-unit\">jaar</span></p>" +
      "<p class=\"hero-tick\"><span class=\"mono\" data-k=\"tick\"></span>" +
      "<span class=\"hero-tick-label\">tot het mediane kantelpunt, <strong data-k=\"monthyear\"></strong></span></p>",
    kans:
      "<h1 class=\"hero-q\">Volgens het AI-nieuws van deze maand is de kans</h1>" +
      "<p class=\"hero-number hero-odds\"><span data-k=\"odds\"></span></p>" +
      "<p class=\"hero-claim\">dat AI tegen 2036 uitdraait op het einde van de mensheid.</p>" +
      "<p class=\"hero-source\">p(doom) = <b data-k=\"doompct\"></b>, berekend uit <span data-k=\"events\"></span> gebeurtenissen in het nieuws. <a href=\"#motorkap\">Zo komt dat getal tot stand.</a></p>",
    seconden:
      "<h1 class=\"hero-q\">Zoveel seconden houdt de mens nog de regie over AI.</h1>" +
      "<p class=\"hero-number hero-seconds\"><span data-k=\"seconds\"></span></p>" +
      "<p class=\"hero-source\">Mediaan van het p-doom-model: <b data-k=\"monthyear\"></b>. De klok telt af, elke nieuwe gebeurtenis kan hem verzetten.</p>",
    volk:
      "<h1 class=\"hero-q\">Het volk en het nieuws zijn het oneens.</h1>" +
      "<div class=\"versus\">" +
        "<div class=\"vs\"><span class=\"vs-num\" data-k=\"neepct\"></span><span class=\"vs-txt\">van de <span data-k=\"votes\"></span> stemmers zegt: AI wordt niet ons einde.</span></div>" +
        "<div class=\"vs vs-red\"><span class=\"vs-num\" data-k=\"doompct\"></span><span class=\"vs-txt\">kans op het einde voor 2036, volgens het nieuws. Dat is <span data-k=\"odds\"></span>.</span></div>" +
      "</div>"
  };

  function setK(key, val) {
    document.querySelectorAll("[data-k=\"" + key + "\"]").forEach(function (el) { el.textContent = val; });
  }

  function renderHero() {
    var cox = dashboard.cox;
    var hero = $("klok");
    hero.setAttribute("data-hero", CFG.hero);
    $("heroBody").innerHTML = HERO_HTML[CFG.hero];

    var st = K.STATUS[cox.govLevel.code] || K.STATUS.orange;
    $("statusLabel").textContent = st.text;
    $("statusPill").className = "status-pill " + st.cls;
    renderSplit($("heroSplit"), $("heroLegend"), cox.probs);

    var target = K.target(dashboard);
    var pp = K.people(dashboard);
    setK("t50", nl(cox.t50, 1));
    setK("monthyear", K.monthYear(target));
    setK("odds", K.odds(cox.probs.doom));
    setK("doompct", pct(cox.probs.doom) + "%");
    setK("neepct", pct(pp.nee) + "%");
    setK("votes", String(pp.total));
    setK("events", String(K.eventCount()));

    // Momentum: een mini-tijdlijn, zodat de pers ziet dat de klok beweegt.
    var mo = K.momentum();
    var max = Math.max.apply(null, mo.series.map(function (s) { return s.t50; }));
    $("momentum").innerHTML =
      "<div class=\"spark\" aria-hidden=\"true\">" + mo.series.map(function (s, i) {
        var last = i === mo.series.length - 1;
        return "<i style=\"height:" + Math.round(s.t50 / max * 100) + "%\"" + (last ? " class=\"is-last\"" : "") + "></i>";
      }).join("") + "</div>" +
      "<p>Sinds " + esc(mo.fromLabel) + " verloor de mens <b>" + esc(nl(mo.lost, 1)) + " jaar</b> regie: de klok zakte van " +
      esc(nl(mo.from, 1)) + " naar " + esc(nl(mo.to, 1)) + " jaar.</p>";

    function tick() {
      var c = K.countdown(target);
      setK("tick", K.countdownText(c));
      setK("seconds", c.total.toLocaleString("nl-BE"));
      Sound.tick();
    }
    tick();
    setInterval(tick, 1000);
  }

  // ---------- 2. Stem ----------

  function readVote() {
    try { return JSON.parse(localStorage.getItem(VOTE_KEY) || "null"); } catch (_e) { return null; }
  }

  function renderVoteCount() { $("voteCount").textContent = String(K.people().total); }

  function showVoteResult(choice, before, after) {
    var pp = K.people(after);
    var same = choice === "ja" ? pp.ja : pp.nee;
    $("voteButtons").hidden = true;
    $("voteResult").hidden = false;
    $("voteHeadline").textContent = "Jij zegt " + choice + ", net als " + pct(same) + "% van de " + pp.total + " stemmers.";
    $("voteJaPct").textContent = "Ja " + pct(pp.ja) + "%";
    $("voteNeePct").textContent = "Nee " + (100 - pct(pp.ja)) + "%";
    requestAnimationFrame(function () { $("voteBarJa").style.width = (pp.ja * 100).toFixed(1) + "%"; });

    var deltaHours = (after.bayes.t50 - before.bayes.t50) * 365.25 * 24;
    var abs = Math.abs(deltaHours);
    var amount = abs >= 48 ? nl(abs / 24, 1) + " dagen" : nl(abs, 0) + " uur";
    var dir = deltaHours < 0 ? "dichterbij" : "verder weg";
    $("voteImpact").innerHTML =
      "Met de stem van het volk erbij staat de klok op <strong>" + esc(nl(after.bayes.t50, 1)) + " jaar</strong>. " +
      "Jouw stem zette het kantelpunt " + esc(amount) + " " + esc(dir) + ".";
    renderVoteCount();
  }

  function castVote(choice) {
    var before = K.dash();
    var after = K.engine.postVote({ choice: choice });
    try { localStorage.setItem(VOTE_KEY, JSON.stringify({ choice: choice, at: Date.now() })); } catch (_e) { /* privé-modus */ }
    showVoteResult(choice, before, after);
  }

  function initVote() {
    renderVoteCount();
    document.querySelectorAll("[data-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () { castVote(btn.getAttribute("data-vote")); });
    });
    var stored = readVote();
    if (stored && (stored.choice === "ja" || stored.choice === "nee")) {
      var before = K.dash();
      showVoteResult(stored.choice, before, K.engine.postVote({ choice: stored.choice }));
    }
    $("revoteBtn").addEventListener("click", function () {
      try { localStorage.removeItem(VOTE_KEY); } catch (_e) { /* negeren */ }
      K.reset();
      $("voteResult").hidden = true;
      $("voteButtons").hidden = false;
      $("voteBarJa").style.width = "0";
      renderVoteCount();
    });
    $("shareBtn").addEventListener("click", function () {
      var url = location.href.split("#")[0];
      var text = "Ik stemde op p-doom.be. Volgens het model houdt de mens nog " + nl(dashboard.cox.t50, 1) +
        " jaar de regie over AI. Wat denk jij? #pdoom #SyntraPXL";
      var full = text + " " + url;
      if (navigator.share) {
        navigator.share({ title: "p-doom.be", text: text, url: url }).catch(function () {});
        return;
      }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(full).then(function () { toast("Gekopieerd, plak het waar je wil."); },
          function () { toast(full); });
      } else {
        toast(full);
      }
    });
  }

  // ---------- 3. Scenario's ----------

  function renderScenarios() {
    var probs = dashboard.cox.probs;
    $("scenarioGrid").innerHTML = SCENARIOS.map(function (s) {
      return (
        "<article class=\"scenario" + (s.key === "doom" ? " is-doom" : "") + "\" style=\"--c:" + s.color + "\">" +
          "<div class=\"scenario-pct\">" + pct(probs[s.key]) + "<small>%</small></div>" +
          "<h3 class=\"scenario-name\">" + esc(s.name) + "</h3>" +
          "<p class=\"scenario-desc\">" + esc(s.desc) + "</p>" +
        "</article>"
      );
    }).join("");
  }

  // ---------- 4. Onder de motorkap: data ----------

  var CATEGORY_LABEL = {
    official_policy: "overheid", quality_press: "krant", social_media: "sociaal",
    research: "onderzoek", lab_blog: "lab-blog", newsletter_blog: "blog"
  };

  function decorate(articles) {
    var seen = {};
    return articles.map(function (a, i) {
      var canon = Pipeline.canonicalizeUrl(a.url || ("#" + i));
      var out = Object.assign({}, a, { _key: "a" + i, _canon: canon, _dup: Boolean(seen[canon]) });
      seen[canon] = true;
      return out;
    });
  }

  function modelShift(events) {
    var base = Seed.BASELINE_DRIVERS;
    var refIso = new Date().toISOString();
    var fresh = events.map(function (e) { return Object.assign({}, e, { published_at: refIso, is_live: false }); });
    var after = Cox.computeCurrentDriversFromEvents(fresh, base, refIso, []);
    return {
      before: { drivers: base, cox: Cox.computeCox(base) },
      after: { drivers: after, cox: Cox.computeCox(after) }
    };
  }

  // Demo uit een echte pipelinerun (demobatch of live nieuws).
  function demoFromPipeline(rawArticles, label) {
    var articles = decorate(rawArticles);
    return Pipeline.runClassificationPipeline({ articles: rawArticles, existingEvents: [], mode: "simulator" })
      .then(function (res) {
        var clusters = res.clusters.map(function (cl, i) {
          var keys = cl.articles.map(function (ca) {
            var hit = articles.find(function (a) { return !a._dup && a._canon === ca.canonical_url; });
            return hit ? hit._key : null;
          }).filter(Boolean);
          return { theme: cl.theme, keys: keys, event: res.events[i], articles: cl.articles };
        }).filter(function (cl) { return cl.event && cl.keys.length; });
        clusters.sort(function (a, b) { return b.keys.length - a.keys.length; });
        var shift = modelShift(res.events);
        return {
          label: label,
          articles: articles,
          removed: res.duplicate_urls_removed,
          clusters: clusters,
          focus: clusters[0],
          before: shift.before,
          after: shift.after,
          shiftLabel: clusters.length === 1 ? "als deze gebeurtenis vandaag binnenkomt" : "als deze " + clusters.length + " gebeurtenissen vandaag binnenkomen"
        };
      });
  }

  // Demo voor een bestaande gebeurtenis: "waarom bewoog de klok?"
  function demoFromEvent(ev) {
    var articles = decorate(ev.articles || []);
    var cluster = { theme: ev.theme, keys: articles.map(function (a) { return a._key; }), event: ev, articles: ev.articles || [] };
    var shift = modelShift([ev]);
    return {
      label: "Waarom bewoog de klok? " + ev.title,
      articles: articles,
      removed: 0,
      clusters: [cluster],
      focus: cluster,
      before: shift.before,
      after: shift.after,
      shiftLabel: "effect van deze gebeurtenis, als ze vandaag binnenkomt"
    };
  }

  // ---------- 4. Onder de motorkap: weergave per stap ----------

  var STEPS = [
    { title: "Binnenhalen", sub: "Artikels uit overheid, kranten en sociale media.", ms: 4200 },
    { title: "Ontdubbelen", sub: "Hetzelfde artikel met een trackinglink telt maar een keer.", ms: 4400 },
    { title: "Clusteren", sub: "Artikels over hetzelfde onderwerp binnen 72 uur worden een gebeurtenis.", ms: 4800 },
    { title: "Drie keer beoordelen", sub: "Een taalmodel scoort de gebeurtenis drie keer, los van elkaar.", ms: 6200 },
    { title: "Mediaan nemen", sub: "Uitschieters vallen weg. Betrouwbare bronnen wegen zwaarder.", ms: 5600 },
    { title: "Nieuws veroudert", sub: "Na 30 dagen weegt een gebeurtenis nog half zo zwaar.", ms: 5200 },
    { title: "De klok verschuift", sub: "De scores duwen het risicomodel, en dus de aftelklok.", ms: 7600 }
  ];

  var demo = null;
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, reduceMotion ? 0 : ms)); }
  function clearLater() { timers.forEach(clearTimeout); timers = []; }

  function cardHtml(a, opts) {
    var o = opts || {};
    var cat = CATEGORY_LABEL[a.source_category] || a.source_category || "";
    var url = "";
    if (o.showUrl && a.url) {
      var qIdx = a.url.search(/[?#]/);
      url = qIdx === -1 ? esc(a.url) : esc(a.url.slice(0, qIdx)) + "<s>" + esc(a.url.slice(qIdx)) + "</s>";
      url = "<div class=\"card-url\">" + url + "</div>";
    }
    return (
      "<div class=\"card" + (o.cls ? " " + o.cls : "") + "\" data-key=\"" + a._key + "\">" +
        "<div class=\"card-pub\">" + esc(a.publisher || "Bron") + "</div>" +
        "<div class=\"card-title\">" + esc(a.title) + "</div>" +
        "<span class=\"card-tag\">" + esc(cat) + "</span>" + url +
      "</div>"
    );
  }

  function flipRender(stage, html) {
    var first = {};
    stage.querySelectorAll("[data-key]").forEach(function (el) {
      first[el.getAttribute("data-key")] = el.getBoundingClientRect();
    });
    stage.innerHTML = html;
    var idx = 0;
    stage.querySelectorAll("[data-key]").forEach(function (el) {
      var r0 = first[el.getAttribute("data-key")];
      if (r0 && !reduceMotion) {
        var r1 = el.getBoundingClientRect();
        var dx = r0.left - r1.left, dy = r0.top - r1.top;
        if (dx || dy) {
          el.style.transition = "none";
          el.style.transform = "translate(" + dx + "px," + dy + "px)";
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              el.style.transition = "transform .8s cubic-bezier(.2,.8,.2,1)";
              el.style.transform = "";
            });
          });
        }
      } else if (!r0) {
        el.classList.add("enter");
        el.style.animationDelay = (idx * 0.16) + "s";
        idx += 1;
      }
    });
  }

  function stageHead(title, sub, counterHtml) {
    return (
      (counterHtml ? "<div class=\"stage-counter\">" + counterHtml + "</div>" : "") +
      "<h3 class=\"stage-title\">" + esc(title) + "</h3>" +
      "<p class=\"stage-sub" + (counterHtml ? " has-counter" : "") + "\">" + esc(sub) + "</p>"
    );
  }

  function scoreCls(d, v) {
    if (!v) return "";
    return (v > 0) === d.goodWhenUp ? "is-neg" : "is-pos";
  }

  var MAX_CARDS = 6;

  var RENDER = [
    function (stage) {
      var list = demo.articles.slice(0, MAX_CARDS);
      flipRender(stage,
        stageHead("Het nieuws komt binnen", "Elke dag haalt de pipeline artikels op uit RSS-feeds, arXiv en nieuwssites.",
          "<b>" + demo.articles.length + "</b>artikels") +
        "<div class=\"cards\">" + list.map(function (a) { return cardHtml(a); }).join("") + "</div>" +
        (demo.articles.length > MAX_CARDS ? "<p class=\"cluster-note\">En nog " + (demo.articles.length - MAX_CARDS) + " meer.</p>" : ""));
    },
    function (stage) {
      var unique = demo.articles.length - demo.removed;
      var list = demo.articles.slice(0, MAX_CARDS);
      flipRender(stage,
        stageHead("Dubbels eruit", demo.removed
          ? "Trackingcodes zoals utm_source worden weggeknipt. Blijkt het dan dezelfde link, dan valt het artikel weg."
          : "Trackingcodes worden weggeknipt en links vergeleken. Hier vond de pipeline geen dubbels.",
          "<b id=\"dedupCount\">" + demo.articles.length + "</b>artikels") +
        "<div class=\"cards\">" + list.map(function (a) {
          return cardHtml(a, { showUrl: a._dup, cls: a._dup ? "is-dup" : "" });
        }).join("") + "</div>");
      if (demo.removed) {
        later(function () {
          var dup = stage.querySelector(".card.is-dup");
          if (dup) dup.classList.add("is-gone");
          rollNumber($("dedupCount"), demo.articles.length, unique, 600, function (v) { return String(Math.round(v)); });
        }, 1700);
      }
    },
    function (stage) {
      var byKey = {};
      demo.articles.forEach(function (a) { byKey[a._key] = a; });
      var shown = demo.clusters.slice(0, 2);
      var html = shown.map(function (cl, i) {
        var focus = i === 0;
        return (
          "<div class=\"cluster" + (focus ? " is-focus" : "") + "\">" +
            "<div class=\"cluster-head\">" + esc(themeName(cl.theme)) + "<span>" + cl.keys.length + (cl.keys.length === 1 ? " artikel" : " artikels") + "</span></div>" +
            "<div class=\"cards\">" + cl.keys.slice(0, 4).map(function (k) { return cardHtml(byKey[k]); }).join("") + "</div>" +
            "<p class=\"cluster-note\">" + (focus
              ? "Zelfde thema, gelijkende titels, binnen 72 uur: een gebeurtenis."
              : "Ander thema of te ver uit elkaar in de tijd: een aparte gebeurtenis.") + "</p>" +
          "</div>"
        );
      }).join("");
      var extra = demo.clusters.length - shown.length;
      flipRender(stage,
        stageHead("Samenvoegen tot gebeurtenissen",
          (demo.articles.length - demo.removed) + " artikels, " + demo.clusters.length + (demo.clusters.length === 1 ? " gebeurtenis." : " gebeurtenissen.") +
          (extra > 0 ? " Hier zie je de grootste twee." : ""),
          "<b>" + demo.clusters.length + "</b>" + (demo.clusters.length === 1 ? "gebeurtenis" : "gebeurtenissen")) +
        "<div class=\"clusters" + (shown.length === 1 ? " is-single" : "") + "\">" + html + "</div>");
    },
    function (stage) {
      var ev = demo.focus.event;
      var runs = ev.runs || [];
      var html = runs.map(function (r, i) {
        var rows = DRIVERS.map(function (d) {
          var v = r.scores[d.key] || 0;
          var outlier = v !== (ev.scores[d.key] || 0);
          return "<div class=\"score " + scoreCls(d, v) + (outlier ? " is-outlier" : "") + "\" data-outlier=\"" + outlier + "\">" +
            esc(d.label) + "<b>" + esc(signed(v)) + "</b></div>";
        }).join("");
        return "<div class=\"run\" data-run=\"" + i + "\"><div class=\"run-head\"><span>Run " + (i + 1) + "</span><span class=\"thinking\">leest...</span></div><div class=\"scores\">" + rows + "</div></div>";
      }).join("");
      var prompt = "";
      try { prompt = Pipeline.buildClusterPrompt({ theme: demo.focus.theme, articles: demo.focus.articles }); } catch (_e) { prompt = ""; }
      stage.innerHTML =
        stageHead("Drie onafhankelijke beoordelingen", "Het taalmodel krijgt de artikels en geeft per drijfveer een score van -2 tot +2, volgens een vast JSON-schema.") +
        "<div class=\"focus-chip\"><span>" + esc(ev.title) + "</span></div>" +
        "<div class=\"runs\">" + html + "</div>" +
        "<p class=\"callout\" id=\"outlierNote\" hidden></p>" +
        "<details class=\"raw\"><summary>Bekijk het prompt en de ruwe JSON</summary>" +
          "<p class=\"raw-label\">Prompt dat naar het taalmodel gaat</p><pre>" + esc(prompt) + "</pre>" +
          "<p class=\"raw-label\">Antwoorden van de drie runs</p><pre>" + esc(JSON.stringify(runs, null, 2)) + "</pre>" +
        "</details>";
      // Een open detailvak pauzeert het verhaal, anders verdwijnt het terwijl je leest.
      stage.querySelector(".raw").addEventListener("toggle", function (e) { if (e.target.open) Engine.pause(); });
      runs.forEach(function (_r, i) {
        later(function () {
          var el = stage.querySelector("[data-run=\"" + i + "\"]");
          if (!el) return;
          el.classList.add("show");
          Sound.blip(600 + i * 120, 0.08, 0.06);
          later(function () { el.querySelector(".thinking").textContent = "klaar"; }, 700);
        }, 400 + i * 1100);
      });
      later(function () {
        var note = $("outlierNote");
        if (note && stage.querySelector("[data-outlier=\"true\"]")) {
          note.hidden = false;
          note.textContent = "Let op de gele score: een run wijkt af. Daarom drie runs, en niet een.";
        }
      }, 400 + runs.length * 1100 + 600);
    },
    function (stage) {
      var ev = demo.focus.event;
      var conf = ev.confidence || { score: 1, agreement: "3/3" };
      var w = ev.source ? ev.source.weight : 1;
      var cells = DRIVERS.map(function (d) {
        var v = ev.scores[d.key] || 0;
        var list = (ev.runs || []).map(function (r) { return signed(r.scores[d.key] || 0); }).join(", ");
        return "<div class=\"median-cell " + scoreCls(d, v) + "\"><div class=\"lbl\">" + esc(d.label) + "</div>" +
          "<div class=\"val\">" + esc(signed(v)) + "</div><div class=\"from\">uit " + esc(list) + "</div></div>";
      }).join("");
      var main = DRIVERS.slice().sort(function (a, b) { return Math.abs(ev.scores[b.key] || 0) - Math.abs(ev.scores[a.key] || 0); })[0];
      var mv = ev.scores[main.key] || 0;
      var impact = mv * conf.score * w / 1.5;
      stage.innerHTML =
        stageHead("De mediaan beslist", "Per drijfveer telt de middelste van de drie scores. Daarna wegen eensgezindheid en bron mee.") +
        "<div class=\"median\">" + cells + "</div>" +
        "<div class=\"formula\">impact = score x eensgezindheid x brongewicht / 1,5<br>" +
          esc(main.label) + ": <b>" + esc(signed(mv)) + " x " + esc(nl(conf.score, 2)) + " x " + esc(nl(w, 2)) + " / 1,5 = " + esc(signed(nl(impact, 2))) + "</b></div>" +
        "<p class=\"callout\">Eensgezindheid " + esc(conf.agreement) + ". Bron: " + esc(ev.source ? ev.source.category_label : "") + " (gewicht " + esc(nl(w, 2)) + ").</p>";
      stage.querySelectorAll(".median-cell").forEach(function (el, i) {
        el.classList.add("enter");
        el.style.animationDelay = (i * 0.15) + "s";
      });
    },
    function (stage) {
      // Zelfde formule als cox.js: halfwaardetijd 30 dagen, na 90 dagen telt een gebeurtenis niet meer.
      var days = [0, 15, 30, 45, 60, 75, 90, 105];
      var bars = days.map(function (d) {
        var wgt = d > 90 ? 0 : Math.pow(0.5, d / 30);
        return "<div class=\"decay-col\"><div class=\"decay-bar\" data-h=\"" + Math.round(wgt * 100) + "\"" +
          (d === 30 ? " data-half=\"1\"" : "") + (d > 90 ? " data-gone=\"1\"" : "") + "><span>" + Math.round(wgt * 100) + "%</span></div>" +
          "<div class=\"decay-day\">dag " + d + "</div></div>";
      }).join("");
      stage.innerHTML =
        stageHead("Nieuws veroudert", "Een gebeurtenis weegt niet eeuwig. Na 30 dagen telt ze nog voor de helft, na 90 dagen niet meer. Daarom beweegt de klok ook als het een week stil is.") +
        "<div class=\"decay\">" + bars + "</div>" +
        "<p class=\"callout\">Gewicht = 0,5 tot de macht (leeftijd in dagen / 30), met een venster van 90 dagen.</p>";
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          stage.querySelectorAll(".decay-bar").forEach(function (b, i) {
            b.style.transitionDelay = (i * 0.12) + "s";
            b.style.height = Math.max(2, Number(b.getAttribute("data-h"))) + "%";
          });
        });
      });
    },
    function (stage) {
      var b = demo.before, a = demo.after;
      var rows = DRIVERS.map(function (d) {
        return "<div class=\"driver\" data-d=\"" + d.key + "\"><span>" + esc(d.label) + "</span>" +
          "<div class=\"driver-track\"><div class=\"driver-fill\" style=\"background:" + d.color + "\"></div></div>" +
          "<span class=\"driver-val\">" + esc(nl(b.drivers[d.key], 2)) + "</span></div>";
      }).join("");
      var dYears = a.cox.t50 - b.cox.t50;
      var deltaTxt = Math.abs(dYears) < 0.05
        ? "geen zichtbaar effect"
        : (dYears > 0 ? "+" : "-") + nl(Math.abs(dYears), 1) + " jaar regie";
      stage.innerHTML =
        stageHead("Het model en de klok", "De nieuwe scores tellen op bij de drijfveren. Het risicomodel herverdeelt de vier scenario's en berekent een nieuwe mediaan.") +
        "<div class=\"drivers\">" + rows + "</div>" +
        "<div class=\"model-out\"><div><div class=\"model-label\">Aftelklok, " + esc(demo.shiftLabel) + "</div>" +
          "<div class=\"model-t50\"><span id=\"modelT50\">" + esc(nl(b.cox.t50, 1)) + "</span> <small>jaar</small></div>" +
          "<span class=\"model-delta" + (dYears < 0 ? " is-worse" : "") + "\" id=\"modelDelta\">" + esc(deltaTxt) + "</span></div></div>" +
        "<div class=\"split\" id=\"modelSplit\"></div><ul class=\"split-legend\" id=\"modelLegend\"></ul>";

      function setDrivers(drv) {
        DRIVERS.forEach(function (d) {
          var row = stage.querySelector("[data-d=\"" + d.key + "\"]");
          var v = Math.max(-3.5, Math.min(3.5, drv[d.key]));
          var half = Math.abs(v) / 3.5 * 50;
          var fill = row.querySelector(".driver-fill");
          fill.style.left = (v >= 0 ? 50 : 50 - half) + "%";
          fill.style.width = half + "%";
          row.querySelector(".driver-val").textContent = nl(drv[d.key], 2);
        });
      }
      setDrivers(b.drivers);
      renderSplit($("modelSplit"), $("modelLegend"), b.cox.probs);
      later(function () {
        setDrivers(a.drivers);
        renderSplit($("modelSplit"), $("modelLegend"), a.cox.probs);
        rollNumber($("modelT50"), b.cox.t50, a.cox.t50, 1400, function (v) { return nl(v, 1); });
        $("modelDelta").classList.add("show");
        Sound.thud();
      }, 1200);
    }
  ];

  // ---------- 4. Motor: auto- en scrollmodus ----------

  var Engine = {
    state: { idx: 0, playing: !reduceMotion, elapsed: 0, last: null, inView: false, seen: false, ended: false },
    stage: null, steps: null,

    init: function () {
      var self = this;
      this.stage = $("engineStage");
      this.steps = $("engineSteps");
      var scroll = CFG.motor === "scroll";
      $("engine").classList.toggle("is-scroll", scroll);

      if (scroll) {
        this.state.playing = false;
        this.steps.innerHTML = STEPS.map(function (s, i) {
          return "<li class=\"scroll-step\" data-step=\"" + i + "\"><div class=\"scroll-card\">" +
            "<span class=\"scroll-num\">Stap " + (i + 1) + " van " + STEPS.length + "</span>" +
            "<h3>" + esc(s.title) + "</h3><p>" + esc(s.sub) + "</p></div></li>";
        }).join("");
        $("enginePlay").hidden = true;
        $("engineRestart").hidden = true;
        $("engineHint").textContent = "Scroll verder: elke stap verschijnt wanneer je eraan toe bent.";
        if ("IntersectionObserver" in window) {
          var obs = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              if (en.isIntersecting) self.go(Number(en.target.parentElement.getAttribute("data-step")));
            });
          }, { rootMargin: "-40% 0px -40% 0px" });
          // De kaart observeren, niet het hele vak: anders springt de stap al voor de tekst in beeld is.
          this.steps.querySelectorAll(".scroll-card").forEach(function (el) { obs.observe(el); });
        }
      } else {
        this.steps.innerHTML = STEPS.map(function (s, i) {
          return "<li><button type=\"button\" class=\"engine-step\" data-step=\"" + i + "\">" +
            "<span class=\"engine-step-title\">" + esc(s.title) + "</span>" +
            "<span class=\"engine-step-sub\">" + esc(s.sub) + "</span>" +
            "<span class=\"engine-progress\"></span></button></li>";
        }).join("");
        this.steps.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-step]");
          if (btn) self.go(Number(btn.getAttribute("data-step")));
        });
        $("enginePlay").addEventListener("click", function () {
          if (self.state.ended) { self.state.playing = true; self.go(0); return; }
          self.state.playing = !self.state.playing;
          self.syncBtn();
        });
        $("engineRestart").addEventListener("click", function () { self.state.playing = true; self.go(0); });
        if (reduceMotion) $("engineHint").textContent = "Animaties staan uit op dit toestel. Klik op een stap of op Speel af.";
        if ("IntersectionObserver" in window) {
          new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              self.state.inView = en.isIntersecting;
              if (en.isIntersecting && !self.state.seen) { self.state.seen = true; self.go(0); }
            });
          }, { threshold: 0.35 }).observe(this.stage);
        } else {
          this.state.inView = true;
        }
        requestAnimationFrame(function f(ts) { self.frame(ts); requestAnimationFrame(f); });
      }

      $("engineLive").addEventListener("click", function () { loadLive(); });
      this.go(0);
    },

    syncBtn: function () {
      var b = $("enginePlay");
      var playing = this.state.playing && !this.state.ended;
      b.textContent = playing ? "Pauze" : "Speel af";
      b.setAttribute("aria-label", playing ? "Pauzeren" : "Afspelen");
    },

    pause: function () { this.state.playing = false; this.syncBtn(); },

    go: function (i) {
      clearLater();
      var st = this.state;
      st.idx = i; st.elapsed = 0; st.ended = false;
      this.steps.querySelectorAll("[data-step]").forEach(function (el, j) {
        el.classList.toggle("is-active", j === i);
        el.classList.toggle("is-done", j < i);
        var p = el.querySelector(".engine-progress");
        if (p) p.style.width = "0";
      });
      if (CFG.motor !== "scroll") {
        var active = this.steps.querySelectorAll("[data-step]")[i];
        if (active && this.steps.scrollWidth > this.steps.clientWidth) {
          this.steps.scrollTo({ left: active.parentElement.offsetLeft - 8, behavior: reduceMotion ? "auto" : "smooth" });
        }
      }
      if (i === 0 || i > 2) this.stage.innerHTML = "";
      RENDER[i](this.stage);
      this.syncBtn();
    },

    frame: function (ts) {
      var st = this.state;
      if (st.last === null) st.last = ts;
      var dt = ts - st.last;
      st.last = ts;
      if (!st.playing || !st.inView || st.ended) return;
      st.elapsed += dt;
      var p = Math.min(1, st.elapsed / STEPS[st.idx].ms);
      var bar = this.steps.querySelectorAll(".engine-progress")[st.idx];
      if (bar) bar.style.width = (p * 100) + "%";
      if (p >= 1) {
        if (st.idx < STEPS.length - 1) this.go(st.idx + 1);
        else { st.ended = true; st.playing = false; this.syncBtn(); }
      }
    },

    load: function (d) {
      demo = d;
      $("demoLabel").textContent = d.label;
      this.state.playing = CFG.motor !== "scroll" && !reduceMotion;
      this.stage.innerHTML = "";
      if (CFG.motor === "scroll") {
        var first = this.steps.querySelector(".scroll-step");
        if (first) first.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      }
      this.go(0);
    }
  };

  function loadLive() {
    var btn = $("engineLive");
    if (!Live || !Live.fetchLiveNews) { toast("Live nieuws is niet beschikbaar op deze pagina."); return; }
    btn.disabled = true;
    btn.textContent = "Nieuws ophalen...";
    Live.fetchLiveNews({ browserOnly: true, limit: 8 })
      .then(function (res) {
        var arts = (res.articles || []).filter(function (a) { return a.title && a.url; }).slice(0, 8);
        if (!arts.length) throw new Error("geen artikels");
        return demoFromPipeline(arts, "Nieuws van vandaag via Hacker News. Scores gesimuleerd zonder API-key.");
      })
      .then(function (d) {
        if (!d.clusters.length) throw new Error("geen clusters");
        Engine.load(d);
        toast("Het nieuws van vandaag zit in de machine.");
      })
      .catch(function () {
        toast("Live nieuws laden lukt hier niet (geen netwerktoegang vanuit deze pagina). De demo blijft staan.");
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = "Nieuws van vandaag";
      });
  }

  // ---------- 4. Motor: labmodus (speel zelf redacteur) ----------

  var Lab = {
    ev: null, runs: null, category: null, events: [],

    init: function () {
      var self = this;
      $("engine").hidden = true;
      $("demoLabel").hidden = true;
      $("lab").hidden = false;
      $("engineTitle").textContent = "Speel zelf redacteur";
      $("engineLead").textContent = "Pas de scores van de drie runs aan, of kies een andere bron, en zie wat de klok doet. Probeer de mediaan te misleiden.";
      this.events = K.engine.getEvents({}).events;
      var cats = Object.keys(Schema.SOURCE_WEIGHTS);
      $("lab").innerHTML =
        "<div class=\"lab-left\">" +
          "<label class=\"lab-field\"><span>Gebeurtenis</span><select id=\"labEvent\">" +
            this.events.map(function (e, i) { return "<option value=\"" + i + "\">" + esc(e.title) + "</option>"; }).join("") +
          "</select></label>" +
          "<div class=\"lab-presets\">" +
            "<button type=\"button\" class=\"ctrl\" data-preset=\"echt\">Echte runs</button>" +
            "<button type=\"button\" class=\"ctrl\" data-preset=\"een\">Een run gemanipuleerd</button>" +
            "<button type=\"button\" class=\"ctrl\" data-preset=\"twee\">Twee runs gemanipuleerd</button>" +
            "<button type=\"button\" class=\"ctrl\" data-preset=\"nul\">Alles op nul</button>" +
          "</div>" +
          "<div class=\"lab-runs\" id=\"labRuns\"></div>" +
          "<label class=\"lab-field\"><span>Bron van het zwaarste artikel</span><select id=\"labSource\">" +
            cats.map(function (c) {
              return "<option value=\"" + esc(c) + "\">" + esc(Schema.SOURCE_LABELS[c] || c) + " (gewicht " + esc(nl(Schema.SOURCE_WEIGHTS[c], 2)) + ")</option>";
            }).join("") +
          "</select></label>" +
        "</div>" +
        "<div class=\"lab-right\" id=\"labOut\"></div>";

      $("labEvent").addEventListener("change", function () { self.pick(Number(this.value)); });
      $("labSource").addEventListener("change", function () { self.category = this.value; self.render(); });
      $("lab").querySelector(".lab-presets").addEventListener("click", function (e) {
        var b = e.target.closest("[data-preset]");
        if (b) self.preset(b.getAttribute("data-preset"));
      });
      $("labRuns").addEventListener("click", function (e) {
        var b = e.target.closest("[data-adj]");
        if (!b) return;
        var r = Number(b.getAttribute("data-run")), d = b.getAttribute("data-drv");
        var v = self.runs[r].scores[d] + Number(b.getAttribute("data-adj"));
        self.runs[r].scores[d] = Math.max(-2, Math.min(2, v));
        self.render();
      });
      var start = this.events.findIndex(function (e) { return e.theme === "policies"; });
      this.pick(start === -1 ? 0 : start);
    },

    pick: function (i) {
      this.ev = this.events[i];
      $("labEvent").value = String(i);
      this.preset("echt");
    },

    preset: function (name) {
      var ev = this.ev;
      this.runs = JSON.parse(JSON.stringify(ev.runs));
      this.category = ev.source ? ev.source.category : "quality_press";
      // Manipuleren = de crash-druk naar het andere uiterste duwen.
      var fake = (ev.scores.doom || 0) >= 1 ? -2 : 2;
      if (name === "een") this.runs[2].scores.doom = fake;
      if (name === "twee") { this.runs[1].scores.doom = fake; this.runs[2].scores.doom = fake; }
      if (name === "nul") this.runs.forEach(function (r) { DRIVERS.forEach(function (d) { r.scores[d.key] = 0; }); });
      this.preset_ = name;
      $("labSource").value = this.category;
      this.render();
    },

    render: function () {
      var self = this;
      var ev = this.ev;
      // Drijfveren als rijen, runs als kolommen: past ook in een smal paneel.
      $("labRuns").innerHTML =
        "<div class=\"lab-grid\"><span></span>" + this.runs.map(function (_r, ri) {
          return "<span class=\"lab-colhead\">Run " + (ri + 1) + "</span>";
        }).join("") +
        DRIVERS.map(function (d) {
          return "<span class=\"lab-label\">" + esc(d.label) + "</span>" + self.runs.map(function (r, ri) {
            var v = r.scores[d.key];
            return "<span class=\"lab-cell\">" +
              "<button type=\"button\" class=\"step-btn\" data-adj=\"-1\" data-run=\"" + ri + "\" data-drv=\"" + d.key + "\" aria-label=\"" + esc(d.label) + " run " + (ri + 1) + " lager\">-</button>" +
              "<b class=\"" + scoreCls(d, v) + "\">" + esc(signed(v)) + "</b>" +
              "<button type=\"button\" class=\"step-btn\" data-adj=\"1\" data-run=\"" + ri + "\" data-drv=\"" + d.key + "\" aria-label=\"" + esc(d.label) + " run " + (ri + 1) + " hoger\">+</button></span>";
          }).join("");
        }).join("") + "</div>";

      var arts = (ev.articles || []).map(function (a, i) {
        return Object.assign({}, a, { source_category: i === 0 ? self.category : "social_media" });
      });
      if (!arts.length) arts = [{ title: ev.title, source_category: self.category }];
      var agg = Pipeline.aggregateThreeRuns(this.runs, arts);
      var shiftReal = modelShift([ev]);
      var shiftLab = modelShift([Object.assign({}, ev, { scores: agg.scores, confidence: agg.confidence, source: agg.source })]);
      var d = shiftLab.after.cox.t50 - shiftReal.after.cox.t50;
      var dBase = shiftLab.after.cox.t50 - shiftLab.before.cox.t50;

      var medianChangedDoom = agg.scores.doom !== ev.scores.doom;
      var lesson = "";
      if (this.preset_ === "een") lesson = medianChangedDoom
        ? "Deze run duwt de mediaan toch: de andere twee waren al hoog."
        : "Een gemanipuleerde run haalt niets uit: de mediaan houdt hem tegen. Alleen de eensgezindheid zakt.";
      if (this.preset_ === "twee") lesson = "Twee van de drie runs gemanipuleerd: nu verschuift de klok wel. Daarom tellen brongewicht en eensgezindheid ook mee, en daarom is het prompt openbaar.";

      $("labOut").innerHTML =
        "<div class=\"median\">" + DRIVERS.map(function (dd) {
          var v = agg.scores[dd.key];
          return "<div class=\"median-cell " + scoreCls(dd, v) + "\"><div class=\"lbl\">" + esc(dd.label) + "</div><div class=\"val\">" + esc(signed(v)) + "</div><div class=\"from\">mediaan</div></div>";
        }).join("") + "</div>" +
        "<p class=\"callout\">Eensgezindheid " + esc(agg.confidence.agreement) + " (" + esc(nl(agg.confidence.score, 2)) + "), brongewicht " + esc(nl(agg.source.weight, 2)) + ".</p>" +
        "<div class=\"model-out\"><div><div class=\"model-label\">Aftelklok met jouw beoordeling</div>" +
          "<div class=\"model-t50\"><span>" + esc(nl(shiftLab.after.cox.t50, 1)) + "</span> <small>jaar</small></div>" +
          "<span class=\"model-delta show" + (dBase < 0 ? " is-worse" : "") + "\">" + esc((dBase >= 0 ? "+" : "-") + nl(Math.abs(dBase), 1)) + " jaar tegenover geen nieuws</span> " +
          (Math.abs(d) >= 0.05 ? "<span class=\"model-delta show" + (d < 0 ? " is-worse" : "") + "\">" + esc((d >= 0 ? "+" : "-") + nl(Math.abs(d), 1)) + " jaar tegenover de echte runs</span>" : "") +
        "</div></div>" +
        "<div class=\"split\" id=\"labSplit\"></div><ul class=\"split-legend\" id=\"labLegend\"></ul>" +
        (lesson ? "<p class=\"lesson\">" + esc(lesson) + "</p>" : "");
      renderSplit($("labSplit"), $("labLegend"), shiftLab.after.cox.probs);
    },

    show: function (ev) {
      var i = this.events.findIndex(function (e) { return e.id === ev.id; });
      if (i !== -1) this.pick(i);
    }
  };

  // ---------- 5. Nieuws ----------

  function effectChips(scores) {
    return DRIVERS.map(function (d) {
      var v = scores[d.key] || 0;
      if (!v) return "";
      var good = d.goodWhenUp ? v > 0 : v < 0;
      return "<span class=\"chip " + (good ? "chip-good" : "chip-bad") + "\">" + esc(d.label) + " " + esc(signed(v)) + "</span>";
    }).join("");
  }

  var newsEvents = [];

  function renderNews() {
    newsEvents = K.engine.getEvents({}).events.slice().sort(function (a, b) {
      return Date.parse(b.published_at) - Date.parse(a.published_at);
    }).slice(0, 4);
    $("newsList").innerHTML = newsEvents.map(function (ev, i) {
      return (
        "<li class=\"news-item\">" +
          "<div class=\"news-date\">" + esc(ev.date_label) + "</div>" +
          "<div><h3 class=\"news-title\">" + esc(ev.title) + "</h3>" +
          "<p class=\"news-why\">" + esc(ev.rationale) + "</p>" +
          "<button type=\"button\" class=\"why-btn\" data-why=\"" + i + "\">Waarom bewoog de klok?</button></div>" +
          "<div class=\"chips\">" + effectChips(ev.scores || {}) + "</div>" +
        "</li>"
      );
    }).join("");
    $("newsList").addEventListener("click", function (e) {
      var b = e.target.closest("[data-why]");
      if (!b) return;
      var ev = newsEvents[Number(b.getAttribute("data-why"))];
      $("motorkap").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      if (CFG.motor === "lab") Lab.show(ev);
      else Engine.load(demoFromEvent(ev));
    });
  }

  // ---------- Start ----------

  $("soundBtn").addEventListener("click", function () { Sound.toggle(); });
  renderHero();
  initVote();
  renderScenarios();
  renderNews();

  if (CFG.motor === "lab") {
    Lab.init();
  } else {
    demoFromPipeline(Seed.PRESET_ARTICLE_BATCHES[0].articles, "Demo: vijf artikels uit de testbatch, met een dubbel artikel.")
      .then(function (d) {
        demo = d;
        $("demoLabel").textContent = d.label;
        Engine.init();
      })
      .catch(function (err) {
        $("engineStage").textContent = "De demo kon niet starten: " + (err && err.message ? err.message : err);
      });
  }

  if (CFG.focus) {
    var target = $(CFG.focus);
    if (target) setTimeout(function () { target.scrollIntoView({ behavior: "auto" }); }, 60);
  }
})();
