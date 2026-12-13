(function () {
  "use strict";
  var K = window.PdoomKern;
  var d = K.dash();
  var target = K.target(d);
  document.getElementById("wT50").textContent = K.nl(d.cox.t50, 1);
  var st = K.STATUS[d.cox.govLevel.code] || K.STATUS.orange;
  var s = document.getElementById("wStatus");
  s.textContent = st.text.replace("Status ", "");
  s.className = "w-status " + st.cls;
  document.getElementById("wSplit").innerHTML = K.SCENARIOS.map(function (sc) {
    return "<span style=\"background:" + sc.color + "; flex-grow:" + (d.cox.probs[sc.key] * 1000) + "\"></span>";
  }).join("");
  function tick() { document.getElementById("wTick").textContent = K.countdownText(K.countdown(target)); }
  tick();
  setInterval(tick, 1000);
})();
