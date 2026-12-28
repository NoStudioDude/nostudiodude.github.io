// Search, menu, spoilers and map layers. The pages also work without this file.
(function () {
  "use strict";
  var root = document.body.dataset.root, doc = document, html = doc.documentElement;
  html.classList.add("js");

  function plain(text) {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").toLowerCase();
  }
  var index = (window.WIKI || []).map(function (row) {
    return { title: row[0], kind: row[1], url: row[2], summary: row[3], text: row[4], spoiler: row[5], hidden: row[6], a: plain(row[0]), b: plain(row[3]), c: plain(row[4]) };
  });

  function search(query) {
    var words = plain(query).split(/\s+/).filter(Boolean), whole = words.join(" ");
    if (!whole) return [];
    return index.map(function (row) {
      var score = row.a === whole ? 200 : row.a.indexOf(whole) === 0 ? 90 : 0;
      for (var i = 0; i < words.length; i++) {
        if ((" " + row.a).indexOf(" " + words[i]) >= 0) score += 40;
        else if (row.a.indexOf(words[i]) >= 0) score += 20;
        else if (row.b.indexOf(words[i]) >= 0) score += 8;
        else if (row.c.indexOf(words[i]) >= 0) score += 3;
        else return null;
      }
      return { row: row, score: score, word: words[0] };
    }).filter(Boolean).sort(function (x, y) { return y.score - x.score || x.row.title.length - y.row.title.length; });
  }

  function line(hit) {
    var row = hit.row, link = doc.createElement("a"), name = doc.createElement("strong"), more = doc.createElement("span");
    link.href = root + row.url;
    name.textContent = row.hidden && !saved() ? row.hidden : row.title;
    var text = row.summary, at = row.c.indexOf(hit.word);
    if (row.spoiler) text = "Spoiler. The page stays covered until you open it.";
    else if (row.a.indexOf(hit.word) < 0 && row.b.indexOf(hit.word) < 0 && at >= 0) text = "… " + row.text.slice(Math.max(0, at - 40), at + 80) + " …";
    more.textContent = row.kind + (text ? ": " + text : "");
    link.append(name, more);
    return link;
  }

  // Header search, with arrow keys.
  var box = doc.getElementById("q"), list = doc.getElementById("results"), chosen = -1;
  function close() { list.hidden = true; chosen = -1; box.setAttribute("aria-expanded", "false"); box.removeAttribute("aria-activedescendant"); }
  function show() {
    var hits = search(box.value).slice(0, 12);
    list.textContent = ""; chosen = -1;
    if (!box.value.trim()) return close();
    hits.forEach(function (hit, i) {
      var item = doc.createElement("li"), link = line(hit);
      item.id = "result-" + i; item.setAttribute("role", "option"); item.setAttribute("aria-selected", "false");
      link.tabIndex = -1; item.append(link); list.append(item);
    });
    if (!hits.length) { var none = doc.createElement("li"); none.textContent = "Nothing found for “" + box.value.trim() + "”."; none.style.padding = ".5rem"; list.append(none); }
    list.hidden = false; box.setAttribute("aria-expanded", "true");
  }
  function choose(step) {
    var items = list.querySelectorAll("[role=option]");
    if (!items.length) return;
    if (chosen >= 0) items[chosen].setAttribute("aria-selected", "false");
    chosen = (chosen + step + items.length) % items.length;
    items[chosen].setAttribute("aria-selected", "true");
    items[chosen].scrollIntoView({ block: "nearest" });
    box.setAttribute("aria-activedescendant", items[chosen].id);
  }
  box.addEventListener("input", show);
  box.addEventListener("focus", function () { if (box.value) show(); });
  box.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { if (list.hidden) show(); choose(1); e.preventDefault(); }
    else if (e.key === "ArrowUp") { choose(chosen < 0 ? 0 : -1); e.preventDefault(); }
    else if (e.key === "Escape") close();
  });
  box.form.addEventListener("submit", function (e) {
    e.preventDefault();
    var links = list.querySelectorAll("a");
    if (links.length) links[Math.max(0, chosen)].click();
  });
  doc.addEventListener("click", function (e) { if (!e.target.closest(".search")) close(); });
  box.form.addEventListener("focusout", function (e) { if (e.relatedTarget && !box.form.contains(e.relatedTarget)) close(); });

  // Search on the home page.
  var find = doc.getElementById("find"), found = doc.getElementById("found");
  if (find) {
    var update = function () {
      var all = search(find.value), hits = all.slice(0, 20);
      found.textContent = "";
      if (!find.value.trim()) return;
      var head = doc.createElement("p"), ul = doc.createElement("ul");
      head.textContent = !all.length ? "Nothing found. Try one word, such as a name or a place." : all.length > 20 ? "The best 20 of " + all.length + " results" : all.length + (all.length === 1 ? " result" : " results");
      hits.forEach(function (hit) { var li = doc.createElement("li"); li.append(line(hit)); ul.append(li); });
      found.append(head);
      if (hits.length) found.append(ul);
    };
    find.addEventListener("input", update);
    find.form.addEventListener("submit", function (e) { e.preventDefault(); var first = found.querySelector("a"); if (first) first.click(); });
    if (find.value) update();
  }
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(doc.activeElement.tagName)) return;
    e.preventDefault(); (find || box).focus();
  });

  // Menu on small screens.
  var menu = doc.getElementById("menu"), nav = doc.getElementById("nav");
  menu.addEventListener("click", function () { menu.setAttribute("aria-expanded", String(nav.classList.toggle("open"))); });
  var here = nav.querySelector("[aria-current]");
  if (here && getComputedStyle(nav).position === "sticky") nav.scrollTop = Math.max(0, here.offsetTop - nav.offsetTop - 160);

  // Spoilers.
  var button = doc.getElementById("spoilers");
  function saved() { try { return localStorage.getItem("spoilers") === "show"; } catch (e) { return false; } }
  function open(all) {
    button.setAttribute("aria-pressed", String(all));
    button.textContent = all ? "Hide spoilers" : "Show spoilers";
    doc.querySelectorAll("details.spoiler").forEach(function (d) { d.open = all; });
  }
  open(saved());
  button.addEventListener("click", function () {
    var all = button.getAttribute("aria-pressed") !== "true";
    try { localStorage.setItem("spoilers", all ? "show" : "hide"); } catch (e) { /* Private windows cannot save it. */ }
    open(all);
  });

  // A link to something inside a covered part shows the cover, not an empty jump.
  function reveal() {
    var target = location.hash && doc.getElementById(decodeURIComponent(location.hash.slice(1)));
    var cover = target && target.closest("details.spoiler:not([open])");
    if (cover) { cover.querySelector("summary").focus({ preventScroll: true }); cover.scrollIntoView(); }
  }
  addEventListener("hashchange", reveal); reveal();

  // Map layers.
  var boxes = doc.querySelectorAll(".layers input");
  function layers() {
    boxes.forEach(function (input) {
      doc.querySelectorAll(".mark[data-layer=" + input.dataset.layer + "]").forEach(function (mark) { mark.hidden = !input.checked; });
    });
  }
  boxes.forEach(function (input) { input.addEventListener("change", layers); });
  if (boxes.length) layers();
})();

// Added for the website by import_wiki.py: names stay hidden with the story.
(function () {
  "use strict";
  var html = document.documentElement, button = document.getElementById("spoilers");
  var plain = document.title, full = document.body.dataset.title;
  function check() {
    var all = button.getAttribute("aria-pressed") === "true";
    var page = document.querySelector("details.page-cover");
    html.classList.toggle("spoilers", all);
    html.classList.toggle("opened", !!page && page.open);
    if (full) document.title = all || (page && page.open) ? full : plain;
  }
  new MutationObserver(check).observe(button, { attributes: true, attributeFilter: ["aria-pressed"] });
  document.querySelectorAll("details.page-cover").forEach(function (d) { d.addEventListener("toggle", check); });
  check();

  // The search box on the game page sends its words here.
  var find = document.getElementById("find"), asked = new URLSearchParams(location.search).get("q");
  if (find && asked) { find.value = asked; find.dispatchEvent(new Event("input")); find.focus(); }
})();
