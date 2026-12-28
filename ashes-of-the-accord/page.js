// Movies: play while in view, stop when out of view, one button each.
// With reduced motion nothing starts on its own. Without this file the browser's own controls show.
(function () {
  "use strict";
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var seen = new Map();

  document.querySelectorAll(".film video").forEach(function (video) {
    var button = document.createElement("button"), label = video.getAttribute("aria-label");
    button.type = "button";
    video.controls = false;
    video.after(button);
    // null until the visitor chooses: then their choice wins.
    var state = { visible: false, wants: null };
    seen.set(video, state);

    function name() {
      button.textContent = video.paused ? "Play" : "Pause";
      button.setAttribute("aria-label", (video.paused ? "Play" : "Pause") + " the movie. " + label);
    }
    state.update = function () {
      var go = state.visible && !document.hidden && (state.wants === null ? !still.matches : state.wants);
      if (go && video.paused) { var p = video.play(); if (p) p.catch(name); }
      if (!go && !video.paused) video.pause();
    };
    button.addEventListener("click", function () { state.wants = video.paused; state.update(); });
    video.addEventListener("play", name);
    video.addEventListener("pause", name);
    name();
  });

  var watch = new IntersectionObserver(function (rows) {
    rows.forEach(function (row) { var s = seen.get(row.target); s.visible = row.isIntersecting; s.update(); });
  }, { threshold: 0.35 });
  seen.forEach(function (state, video) { watch.observe(video); });
  function all() { seen.forEach(function (state) { state.update(); }); }
  document.addEventListener("visibilitychange", all);
  still.addEventListener("change", all);
})();
