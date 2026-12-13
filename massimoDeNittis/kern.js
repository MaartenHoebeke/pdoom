/* Gedeelde kern voor alle p-doom.be pagina's in deze map:
   cijfers, formattering, koppen voor de pers en de 1200x630 deelkaarten.
   Rekent niets zelf uit: alles komt uit de engine van wesleyVaes/js. */
(function (root) {
  "use strict";

  var Cox = root.PdoomCox;
  var YEAR_MS = 365.25 * 24 * 3600 * 1000;
  var MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

  var K = {
    engine: root.PdoomApiEngine.createApiEngine(),
    YEAR_MS: YEAR_MS,

    SCENARIOS: [
      { key: "regie", name: "Menselijke regie", desc: "Geen superintelligentie binnen tien jaar, of een gecontroleerde vertraging onder menselijk toezicht.", color: "#009b48" },
      { key: "zoo", name: "p(zoo), de gouden kooi", desc: "Goed verzorgd, maar zonder zeggenschap.", color: "#fbba00" },
      { key: "mier", name: "De mierenhoop", desc: "AI is onverschillig. De mens leeft in de marge.", color: "#7d8594" },
      { key: "doom", name: "p(doom), uitsterving", desc: "Een onomkeerbare crash.", color: "#ff3521" }
    ],
    SHORT: { regie: "Regie", zoo: "p(zoo)", mier: "Mierenhoop", doom: "p(doom)" },
    DRIVERS: [
      { key: "gov", label: "Governance-rem", color: "#009b48", goodWhenUp: true },
      { key: "zoo", label: "Kooi-druk", color: "#fbba00", goodWhenUp: false },
      { key: "mier", label: "Mierenhoop-druk", color: "#7d8594", goodWhenUp: false },
      { key: "doom", label: "Crash-druk", color: "#ff3521", goodWhenUp: false }
    ],
    STATUS: {
      green: { text: "Status groen: waakzaam", cls: "is-green" },
      orange: { text: "Status oranje: audit-plicht", cls: "" },
      red: { text: "Status rood: noodrem", cls: "is-red" }
    },

    reset: function () { K.engine = root.PdoomApiEngine.createApiEngine(); },
    dash: function () { return K.engine.getDashboard(); },

    esc: function (v) {
      return String(v == null ? "" : v)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },
    nl: function (n, digits) {
      return Number(n).toLocaleString("nl-BE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    },
    pct: function (p) { return Math.round(p * 100); },
    signed: function (n) { return (n > 0 ? "+" : "") + n; },

    // "1 op 4" voor 0,26: zo zeggen mensen het aan de koffietafel.
    odds: function (p) { return "1 op " + Math.max(1, Math.round(1 / p)); },

    // Mediaan kantelpunt als echte datum, gemeten vanaf de laatste update van het model.
    target: function (d) {
      var dash = d || K.dash();
      var ref = Date.parse(dash.last_updated) || Date.now();
      return ref + dash.cox.t50 * YEAR_MS;
    },
    monthYear: function (ms) {
      var dt = new Date(ms);
      return MONTHS[dt.getMonth()] + " " + dt.getFullYear();
    },
    countdown: function (targetMs) {
      var ms = Math.max(0, targetMs - Date.now());
      var total = Math.floor(ms / 1000);
      var years = Math.floor(ms / YEAR_MS);
      ms -= years * YEAR_MS;
      var days = Math.floor(ms / 86400000);
      ms -= days * 86400000;
      return {
        total: total, years: years, days: days,
        h: Math.floor(ms / 3600000), m: Math.floor((ms % 3600000) / 60000), s: Math.floor((ms % 60000) / 1000)
      };
    },
    two: function (x) { return x < 10 ? "0" + x : String(x); },
    countdownText: function (c) {
      return "nog " + c.years + " jaar " + c.days + " dagen " + K.two(c.h) + ":" + K.two(c.m) + ":" + K.two(c.s);
    },

    // Momentum: hoeveel jaar regie de mens verloor sinds het begin van de tijdlijn (maart 2023).
    momentum: function () {
      var s = K.engine.getTimeline().series;
      var first = s[0], last = s[s.length - 1];
      var parts = first.date.split("-");
      return {
        series: s,
        fromLabel: MONTHS[Number(parts[1]) - 1] + " " + parts[0],
        from: first.t50, to: last.t50,
        lost: first.t50 - last.t50
      };
    },

    people: function (dash) {
      var v = (dash || K.dash()).public_votes;
      var total = v.ja + v.nee;
      return { total: total, ja: total ? v.ja / total : 0, nee: total ? v.nee / total : 0 };
    },

    eventCount: function () { return K.engine.getEvents({}).events.length; },

    // Kant-en-klare koppen voor journalisten. Elke kop noemt de bron: schok zonder bron wordt bangmakerij.
    headlines: function () {
      var d = K.dash();
      var m = K.momentum();
      var pp = K.people(d);
      return [
        {
          kop: "AI-klok: de mens houdt nog " + K.nl(d.cox.t50, 1) + " jaar de regie",
          sub: "Een open nieuwsmodel van Vlaamse AI-cursisten plaatst het kantelpunt in " + K.monthYear(K.target(d)) + "."
        },
        {
          kop: K.odds(d.cox.probs.doom) + " kans dat AI tegen 2036 uitdraait op het einde van de mensheid",
          sub: "Dat leidt het p-doom-model af uit " + K.eventCount() + " AI-gebeurtenissen in het nieuws. Formules en bronnen zijn openbaar."
        },
        {
          kop: "Sinds " + m.fromLabel + " verloor de mens " + K.nl(m.lost, 1) + " jaar regie over AI",
          sub: "De AI-klok zakte van " + K.nl(m.from, 1) + " naar " + K.nl(m.to, 1) + " jaar, gedreven door het nieuws over AI-labs, agents en toezicht."
        },
        {
          kop: K.pct(pp.nee) + "% van de stemmers gelooft niet in een AI-einde. Het nieuws zegt iets anders",
          sub: "Het publiek stemt nee, maar het nieuwsmodel ziet " + K.pct(d.cox.probs.doom) + "% kans op een onomkeerbare crash."
        }
      ];
    },

    // ---------- Deelkaarten 1200 x 630 ----------

    fontsReady: function () {
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      return Promise.all([
        document.fonts.load('800 120px "Barlow Condensed"'),
        document.fonts.load('700 40px "Barlow Condensed"'),
        document.fonts.load('400 24px "Lato"'),
        document.fonts.load('900 24px "Lato"')
      ]).catch(function () {});
    },

    drawCard: function (canvas, variant) {
      var W = 1200, H = 630;
      canvas.width = W; canvas.height = H;
      var c = canvas.getContext("2d");
      var d = K.dash();
      var cox = d.cox;
      var DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif';
      var BODY = '"Lato", Arial, sans-serif';

      function text(str, x, y, font, color, align) {
        c.font = font; c.fillStyle = color; c.textAlign = align || "left"; c.fillText(str, x, y);
      }
      function wrap(str, x, y, maxW, lineH, font, color) {
        c.font = font; c.fillStyle = color; c.textAlign = "left";
        var words = str.split(" "), line = "";
        for (var i = 0; i < words.length; i++) {
          var test = line ? line + " " + words[i] : words[i];
          if (c.measureText(test).width > maxW && line) { c.fillText(line, x, y); line = words[i]; y += lineH; }
          else line = test;
        }
        c.fillText(line, x, y);
        return y;
      }
      function split(x, y, w, h) {
        var gx = x;
        K.SCENARIOS.forEach(function (s, i) {
          var sw = w * cox.probs[s.key];
          c.fillStyle = s.color;
          c.fillRect(gx, y, Math.max(0, sw - (i < 3 ? 4 : 0)), h);
          gx += sw;
        });
      }
      function footer(color, sub) {
        text("p-doom.be", 64, H - 48, "800 34px " + DISPLAY, color);
        text(sub, W - 64, H - 50, "400 20px " + BODY, color, "right");
      }

      if (variant === "kans") {
        c.fillStyle = "#ff3521"; c.fillRect(0, 0, W, H);
        text("Volgens het AI-nieuws van deze maand", 64, 96, "900 28px " + BODY, "#ffffff");
        text(K.odds(cox.probs.doom), 56, 330, "800 250px " + DISPLAY, "#ffffff");
        wrap("kans dat AI tegen 2036 uitdraait op het einde van de mensheid.", 64, 412, 900, 52, "700 46px " + DISPLAY, "#ffffff");
        footer("#ffffff", "Bron: p-doom-model, " + K.eventCount() + " gebeurtenissen, formules openbaar");
      } else if (variant === "volk") {
        var pp = K.people(d);
        c.fillStyle = "#121418"; c.fillRect(0, 0, W / 2, H);
        c.fillStyle = "#ff3521"; c.fillRect(W / 2, 0, W / 2, H);
        text("Het volk", 64, 96, "900 28px " + BODY, "#a3a9b4");
        text(K.pct(pp.nee) + "%", 56, 330, "800 210px " + DISPLAY, "#ffffff");
        wrap("zegt: AI wordt niet ons einde.", 64, 410, 460, 50, "700 44px " + DISPLAY, "#ffffff");
        text("Het nieuws", W / 2 + 64, 96, "900 28px " + BODY, "#ffffff");
        text(K.pct(cox.probs.doom) + "%", W / 2 + 56, 330, "800 210px " + DISPLAY, "#ffffff");
        wrap("kans op een onomkeerbare crash voor 2036.", W / 2 + 64, 410, 460, 50, "700 44px " + DISPLAY, "#ffffff");
        text("p-doom.be", 64, H - 48, "800 34px " + DISPLAY, "#ffffff");
        text(pp.total + " stemmen, nieuwsmodel met open formules", W - 64, H - 50, "400 20px " + BODY, "#ffffff", "right");
      } else {
        var g = c.createRadialGradient(W * 0.9, -60, 40, W * 0.9, -60, 760);
        g.addColorStop(0, "rgba(255,53,33,0.35)"); g.addColorStop(1, "rgba(18,20,24,0)");
        c.fillStyle = "#121418"; c.fillRect(0, 0, W, H);
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        text("Hoelang houdt de mens de regie over AI?", 64, 100, "700 46px " + DISPLAY, "#ffffff");
        var num = K.nl(cox.t50, 1);
        c.font = "800 260px " + DISPLAY;
        var nw = c.measureText(num).width;
        text(num, 56, 350, "800 260px " + DISPLAY, "#ffffff");
        text("jaar", 56 + nw + 18, 350, "800 96px " + DISPLAY, "#ff3521");
        text("Mediaan kantelpunt: " + K.monthYear(K.target(d)), 64, 420, "400 30px " + BODY, "#a3a9b4");
        split(64, 462, W - 128, 18);
        footer("#ffffff", "Nieuwsmodel met open formules, " + K.eventCount() + " gebeurtenissen");
      }
    }
  };

  root.PdoomKern = K;
})(typeof window !== "undefined" ? window : this);
