(function () {
  'use strict';
  var box = document.querySelector('[data-music-sample]');
  if (!box) return;
  var audio = box.querySelector('[data-sample-audio]');
  var title = box.querySelector('[data-sample-title]');
  var next = box.querySelector('[data-sample-next]');
  var error = box.querySelector('[data-sample-error]');
  var tracks = JSON.parse(box.querySelector('[data-sample-tracks]').textContent);
  var current = -1;

  // A random Moods track on each visit. Nothing downloads until the visitor presses play.
  function pick() {
    var index = Math.floor(Math.random() * (tracks.length - (current < 0 ? 0 : 1)));
    if (current >= 0 && index >= current) index += 1;
    current = index;
    error.hidden = true;
    title.textContent = tracks[index].title;
    audio.src = tracks[index].url;
  }
  next.addEventListener('click', function () {
    pick();
    var result = audio.play();
    if (result && result.catch) result.catch(function () {});
  });
  audio.addEventListener('error', function () { error.hidden = false; });
  next.hidden = false;
  pick();
}());
