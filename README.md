# Draw at Noon

A 3D wild west duel you play with your body. Stand in front of a webcam with your hands down, wait for the church bell, then raise your hand like a revolver. The faster hand wins.

## What it measures
- **Reflex:** from the signal until your hand leaves your hip.
- **Draw:** from there until your hand is at chest height.
- **Together:** the number that wins the duel.

The moment is worked out between camera frames from the time each picture was taken, so a slow computer does not make you slower. 50 ms is taken off for the usual delay of a webcam. Moving before the bell, or faster than a human can react, is a foul.

## Ways to play
- **Wanted list:** ten gunslingers, best of three, from 1.35 s down to 0.545 s. Some try to trick you into drawing early.
- **Speed test:** five shots, only your times.
- **Last one standing:** a new and faster stranger every time, three lives.
- **Two players:** side by side at one camera, first to three.
- **Your records:** fastest reflex, draw and shot, and your last shots. Saved in this browser only, apart for camera and key.

Without a camera: Space or a tap (two players: A and L, or the two halves of the screen). Hold both hands above your head to go on without touching the computer.

## Set-up
Use Chrome or Edge from a web address (GitHub Pages) or `npm start`. Stand 2 to 3 metres back, visible from head to hips, in good light. Body tracking is Google MediaPipe, downloaded from jsDelivr and Google when you press play. It runs on your computer; the video never leaves it.

## Code
No build step. `js/hands.js` times the draw, `js/main.js` runs the duel, `js/world.js` builds the town, `js/people.js` the gunslingers, `js/foes.js` the wanted list. `npm test` runs the timing tests. three.js (MIT) is in `vendor/`.
