// Runs before the first paint (a plain script in the head, not a module). For ?lang=he it turns the page right to left and
// hides the English words of index.html until js/app.js puts the Hebrew ones in: no flash of English, and nothing moves.
// The space of the words is kept. If the words never come, the English ones show after 4 seconds.
(function () {
  if (new URLSearchParams(location.search).get("lang") !== "he") return;
  var root = document.documentElement;
  root.lang = "he";
  root.dir = "rtl";
  root.classList.add("wait-words");
  setTimeout(function () { root.classList.remove("wait-words"); }, 4000);
})();
