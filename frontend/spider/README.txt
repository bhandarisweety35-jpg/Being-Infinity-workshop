SPIDER COMPANION

Folders
  index.html, index.js, index.css   your files (index.html has ONE new <script> line)
  spider/spider.js                  behaviour, lines, moods, animation
  spider/spider.css                 look and position
  spider/layers/                    body, 10 limbs, 2 pupils (transparent PNG)
  spider/original.webp, make_layers.py

Run
  Double-click index.html, or: python -m http.server  then open http://localhost:8000
  Keep john.png and jane.png next to index.html as before.
  Click the page or spider once first: browsers block sound until you do.

Change the artwork
  Edit a PNG in layers/ (keep 1086x700), or replace original.webp and adjust the
  shapes in make_layers.py, then run it. Eyes and mouth positions are in spider.js
  (eye('L', 618), eye('R', 925), X = 772).

Custom audio
  Put files in spider/audio/ and set in spider.js:
    sounds: { happy: 'audio/happy.mp3', crying: 'audio/cry.mp3' }
  Moods: happy surprised angry crying sad shy dizzy calm
