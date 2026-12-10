function drawHookDesk(p) {
  const pen = (parent) => (d, color = 'fg', width = 3) => p.stroke(d, color, width, parent);
  const room = pen(p.paper);

  p.cue(2);
  // One unbroken desk edge. The scrap lies on top of it, so it can be slid away later.
  room('M589 330 Q299 332 68 329 Q91 307 113 292 L220 291', 'muted', 2.7);
  room('M589 330 Q874 326 1148 331 L1101 293 L1076 293', 'muted', 2.7);
  room('M69 331 L70 338 Q212 341 323 338', 'border', 1.8);
  room('M1078 338 L1148 337 L1148 332', 'border', 1.8);

  // Chair, rider and drinking arm have three different pivots.
  const seated = p.group();
  const rocker = p.group(seated);
  const student = pen(rocker);
  student('M256 268 Q244 248 232 194 Q229 182 236 179 Q247 174 254 183 Q262 192 267 219 L274 244', 'muted', 3.2);
  student('M239 193 Q244 221 253 242', 'border', 2);
  student('M253 259 Q258 278 268 295 Q272 302 287 302 Q321 306 352 302 Q363 300 364 294', 'muted', 3);
  student('M278 304 L267 327', 'muted', 2.7);
  student('M346 304 L353 327', 'muted', 2.7);

  // An elbow on the desk, a soft rolled cuff, then the thumb hooked around the ear of the cup.
  student('M276 288 Q267 283 267 270 Q269 243 279 217 Q289 203 308 199');
  student('M291 229 Q281 251 280 266', 'muted', 2.1);
  const drinkingArm = p.group(rocker);
  const arm = pen(drinkingArm);
  arm('M274 271 Q284 273 294 269 L325 257 Q333 260 334 271 L333 277 Q309 286 288 291 Q280 292 275 287');
  arm('M320 258 Q326 264 328 275', 'teal', 2.5);
  arm('M333 261 Q359 256 384 249 L396 240 Q400 237 405 239 L412 242');
  arm('M334 275 Q359 270 390 264 Q397 263 405 257 L411 252');
  arm('M398 248 Q401 244 407 244 L414 246 Q416 249 412 251 L405 253', 'fg', 2.4);
  arm('M413 242 Q405 234 399 238', 'muted', 2);
  const mug = p.group(drinkingArm);
  const cup = pen(mug);
  cup('M416 235 C419 230 449 229 455 235 C456 240 423 242 416 235 Z', 'teal', 3);
  cup('M416 236 L417 258 Q417 266 425 267 Q439 270 451 264 Q454 261 455 236', 'teal', 3.2);
  cup('M416 242 Q407 236 404 242', 'teal', 2.6);
  cup('M404 255 Q410 262 417 254', 'teal', 2.6);
  cup('M424 246 L425 256', 'border', 1.8);

  // Draw only the visible shoulder contour; leave daylight between chin and mug.
  student('M308 199 Q319 193 320 182 L320 174');
  student('M319 193 Q325 206 343 210 Q352 209 358 201', 'teal', 2.8);
  student('M368 185 Q364 192 367 198 Q378 203 382 215 L386 231');
  student('M287 292 Q305 297 327 295 L344 291', 'fg', 2.7);
  student('M377 118 Q383 128 382 139 L391 152 Q393 155 387 157 L383 158 Q388 163 385 166 L391 168 Q390 172 383 173 Q384 183 378 186 Q364 193 348 184');
  student('M320 178 Q307 173 304 162 L299 165 L300 154 Q291 147 293 136 L287 136 Q282 124 290 113 Q281 103 296 95 Q294 83 309 84 Q315 71 327 78 Q340 66 350 77 Q366 71 370 81 Q386 80 385 91 Q396 99 387 108 Q391 117 380 123 Q370 126 365 123 Q359 132 349 130 L339 146 L334 145');
  student('M335 146 Q330 134 323 139 Q315 145 322 155 Q327 162 334 157', 'fg', 2.5);
  student('M324 146 Q329 142 331 150', 'muted', 1.8);
  student('M363 137 Q369 133 377 136', 'fg', 2.5);
  student('M369 142 Q373 145 377 141', 'fg', 2.3);
  student('M303 109 Q308 99 316 101 Q322 89 331 93', 'muted', 2);
  student('M346 177 Q352 182 358 182', 'muted', 1.8);
  // "me", in the student's colour, with a short arrow that stops clear of the hair even when
  // the chair tips back.
  room('M222 34 q1 9 0 18 q3 -15 9 -15 q5 0 4 15 q3 -15 9 -15 q6 0 5 16', 'teal', 2.8);
  room('M255 46 q15 -2 14 -10 q-7 -7 -14 9 q-3 15 15 7', 'teal', 2.8);
  room('M277 47 Q289 50 293 70', 'teal', 2.3);
  room('M286 63 L293 71 L297 61', 'teal', 2.3);

  // A low, slightly skewed monitor: the left bezel switch remains within the student's reach.
  room('M481 111 Q481 107 488 107 L626 110 Q633 110 633 117 L630 215 Q630 221 623 221 L484 218 Q478 218 478 212 Z', 'fg', 3);
  room('M489 117 L623 120 L621 205 L487 203 Z', 'muted', 1.9);
  const lamp = room('M490 211 q2 -3 5 -1 q2 3 -1 4 q-4 1 -4 -3 Z', 'teal', 2.3);
  room('M545 221 L543 240 Q533 244 521 244 L520 248 Q547 251 581 248 L580 245 Q562 243 559 240 L561 222', 'muted', 2.5);
  room('M584 249 Q604 254 621 245 T654 241', 'border', 1.8);
  // A machine which is up and running: handwriting on the screen, to be lost later.
  const running = p.group();
  const typed = pen(running);
  typed('M498 134 l9 0 2 -2 4 2 11 0 3 1 11 -1 2 -2 5 2 18 0 3 1 23 -1', 'muted', 2.2);
  typed('M498 145 l7 1 7 -1 5 0 3 -2 4 2 13 0 5 1 15 -1 4 -1 8 1 13 0', 'muted', 2.2);
  typed('M499 157 l12 0 3 -1 6 1 6 0 2 -2 3 2 15 0', 'muted', 2.2);

  // A colleague at the back of the desk. A palm-up invitation, not a commanding finger.
  const friend = pen(p.paper);
  friend('M737 172 Q727 169 722 159 Q713 158 715 152 L717 147 L708 144 Q705 142 709 137 L716 124 Q714 116 719 109');
  friend('M717 116 Q710 110 713 98 Q715 82 731 79 Q750 69 767 83 Q778 87 780 105 L778 130 Q774 145 765 152 L762 144 Q769 132 763 126 Q757 122 753 132 L749 128 L748 110 Q738 118 720 115');
  friend('M717 129 Q721 131 725 128', 'fg', 2.1);
  friend('M716 152 Q720 154 724 152', 'muted', 1.8);
  friend('M736 168 L736 176 Q729 180 722 182 Q710 197 708 216');
  friend('M763 150 L765 162 Q793 166 810 180 Q821 191 831 231 L835 257 Q822 266 804 266');
  friend('M736 177 Q750 182 765 163', 'peach', 2.5);
  friend('M770 184 Q748 202 740 222 L728 248 Q735 255 747 254 L772 225');
  friend('M728 243 Q737 251 750 248', 'peach', 2.1);
  friend('M804 267 Q785 270 761 268', 'muted', 1.9);
  const offering = p.group();
  const offer = pen(offering);
  offer('M730 248 Q699 256 662 271 Q652 273 642 270 L629 266 Q625 267 629 272 L637 278 Q623 281 611 286 L595 292 Q592 296 597 297 Q611 294 622 292');
  offer('M600 297 Q606 302 614 300 L635 295 Q619 302 616 302 Q617 307 630 304 L648 299 Q659 296 668 286 Q706 277 736 264 Q743 261 746 254');
  offer('M643 283 Q650 281 654 284', 'muted', 1.9);

  // A couple of receding architectural lines establish a room without framing the calendar or people.
  room('M850 67 L1048 66 L1118 39', 'border', 1.7);
  room('M1048 67 L1047 157', 'border', 1.7);
  room('M80 239 L196 239', 'border', 1.6);
  p.exit();
  // The question is the scrap itself, slid across the desk. The answer is a tipped chair and a sip.
  p.together(() => {
    p.turn(offering, 0, 7, 738, 253, 300);
    p.move(p.scrap, p.rest.desk, p.rest.offered, 520);
  });
  p.pause(450);
  p.turn(rocker, 0, -3, 269, 327, 280);
  p.turn(drinkingArm, 0, -27, 278, 282, 470);

  p.cue(4);
  // Everything on the plan leads to one place: a machine which has stopped.
  room('M604 362 Q622 300 609 233', 'peach', 2.3);
  room('M602 243 l7 -11 l8 10', 'peach', 2.3);
  p.together(() => {
    p.fade(running, 1, 0, 260);
    p.fade(lamp, 1, .3, 260);
  });
  const stopped = p.group();
  const face = pen(stopped);
  face('M524 143 l13 14', 'peach', 3);
  face('M537 143 l-13 14', 'peach', 3);
  face('M575 145 l13 14', 'peach', 3);
  face('M588 145 l-13 14', 'peach', 3);
  face('M531 184 q8 -7 16 -1 t16 0 t15 -1', 'peach', 3);
  p.pause(500);
  // The far arm of the student: leave a sliver of paper between fingertip and switch.
  const poke = p.group(seated);
  const reach = pen(poke);
  reach('M375 226 Q382 236 391 246 Q405 248 424 239 L434 233 Q436 230 433 225 L431 222 Q409 229 397 230 L384 213');
  reach('M427 225 Q430 229 430 235', 'teal', 2.2);
  reach('M434 227 Q446 223 457 216 Q461 212 469 212 L480 210 Q484 210 484 213 L469 219 Q478 217 478 220 Q477 223 470 225 Q471 228 464 230 Q459 234 450 233 L435 235', 'fg', 2.4);
  p.exit();
  p.pause(250);
  // One press and the machine is back; a second press and it is just as stopped as before.
  // Two weeks of plan and one finger arrive at the same screen.
  for (const off of [0, 1]) {
    p.move(poke, [0, 0], [6, -1], 120);
    p.together(() => {
      p.fade(stopped, 1 - off, off, 180);
      p.fade(running, off, 1 - off, 180);
      p.fade(lamp, off ? 1 : .3, off ? .3 : 1, 180);
    });
    p.move(poke, [6, -1], [0, 0], 200);
    p.pause(off ? 500 : 650);
  }

  // The project lead, drawn seated a little way out. He scoots in until the bent elbow rests
  // on their plan, and the scrap comes back across the desk with him.
  const visitor = p.group();
  const lead = pen(visitor);
  lead('M1052 313 Q1069 309 1073 291 L1087 215 Q1089 204 1097 205 Q1106 206 1104 219 L1090 298 Q1084 319 1064 322 L997 322', 'muted', 3.2);
  lead('M1084 299 L1093 337', 'muted', 2.8);
  lead('M1034 324 L1029 339', 'muted', 2.6);
  // Profile looking down and left: high temple, prominent glasses, short beard and an open collar.
  lead('M932 133 Q927 140 927 150 L916 164 Q913 168 919 169 L926 169 Q924 176 928 181 Q931 193 942 196 Q954 196 967 185');
  lead('M931 141 Q922 135 927 119 Q930 101 950 96 Q968 87 986 99 Q1001 102 1007 121 Q1010 143 1000 163 L991 178 L982 176 L986 155 Q988 146 981 145 Q975 145 970 154 L965 153 L966 136 Q956 138 952 130 Q946 137 931 135');
  lead('M923 146 L939 148 L936 157 Q929 161 923 155 Z', 'fg', 2.3);
  lead('M938 149 L968 148', 'muted', 2.2);
  lead('M928 177 Q933 180 937 177 L942 184 Q949 186 955 183', 'muted', 2.2);
  lead('M973 106 Q986 106 991 117', 'muted', 2);
  lead('M946 196 L947 202 L933 210 L920 202');
  lead('M988 177 L991 188 L972 208 L963 199 L949 216 L944 207', 'fg', 2.6);
  lead('M991 188 Q1027 195 1041 217 Q1054 239 1062 283 L1068 309 Q1052 315 1027 311');
  lead('M923 202 Q907 201 897 219 L873 261 Q865 277 854 281');
  // His sleeve doubles back on itself at the elbow resting on the page.
  lead('M875 252 Q858 267 855 290 L851 332 Q849 349 858 351 Q867 352 875 338 Q894 312 913 296 L929 273');
  lead('M856 342 Q864 339 868 330', 'muted', 2.3);
  lead('M860 322 Q861 305 869 293', 'muted', 2.3);
  lead('M911 293 Q905 285 897 281 L900 271 Q910 273 918 280 Z', 'peach', 2.6);
  lead('M901 270 Q904 253 915 238 L922 225 L920 215 Q919 210 923 210 L930 219 L939 210 Q944 208 945 211 L940 223 L943 222 Q948 222 947 226 Q944 231 940 235 Q939 243 933 247 L917 280', 'fg', 2.6);
  lead('M924 236 Q926 230 931 227', 'muted', 1.8);
  p.exit();
  p.together(() => {
    p.move(visitor, [0, 0], [-22, 9], 550);
    p.move(p.scrap, p.rest.plan, p.rest.accepted, 760);
  });
  p.pause(320);
  // This offer is met by leaning *towards* the paper instead of away from it.
  p.turn(drinkingArm, -27, 21, 278, 282, 470);
  p.turn(mug, 0, -21, 411, 249, 160);
  p.turn(rocker, -3, 0, 269, 327, 230);
  p.move(seated, [0, 0], [8, 8], 300);

  return { offering };
}
