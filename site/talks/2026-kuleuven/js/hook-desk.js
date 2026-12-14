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

  // Youheng: turned-up hood, close crop and square frames. The raised mug clears the chin.
  student('M308 199 Q290 191 287 175 Q287 167 314 170 L318 164');
  student('M295 178 Q315 181 327 196 L345 210 L356 201', 'teal', 2.8);
  student('M317 169 L316 181 Q320 191 343 196 Q355 195 358 185', 'muted', 2.3);
  student('M368 198 Q381 204 386 231');
  student('M287 292 Q305 297 327 295 L344 291', 'fg', 2.7);
  student('M370 106 Q378 115 377 134 Q379 141 386 148 Q389 153 379 154 L377 160 Q380 164 375 168 Q378 182 366 185 Q353 188 337 175');
  student('M317 166 Q300 150 299 130 Q297 101 320 90 L319 87 L327 87 L328 84 L336 85 L339 82 Q367 83 373 108 Q355 99 338 109 Q329 114 328 137 L323 133');
  student('M306 126 Q308 113 316 105', 'muted', 2.4);
  student('M313 123 Q318 107 327 100', 'muted', 2.4);
  student('M322 118 Q328 104 339 96', 'muted', 2.4);
  student('M340 101 L349 94', 'muted', 2.4);
  student('M325 137 C314 124 307 140 317 151 Q322 157 327 151', 'fg', 2.5);
  student('M316 139 Q321 136 322 144', 'muted', 1.8);
  student('M352 121 Q361 116 370 120', 'fg', 3.2);
  student('M324 134 L351 129 Q364 126 380 127 L378 140 Q376 144 357 144 Q353 144 351 129', 'fg', 3);
  student('M358 136 Q364 131 371 135', 'fg', 2.4);
  student('M350 155 Q361 161 377 160 Q362 176 350 155', 'fg', 2.5);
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

  // The colleague offering the scrap: bare crown, round wire rims and a full beard.
  const friend = pen(p.paper);
  friend('M716 123 C713 98 723 77 746 76 C770 74 784 95 781 119 Q780 136 765 150');
  friend('M716 124 L706 140 Q705 144 713 144 L714 151 Q714 172 727 172 Q749 172 759 151 L757 137');
  friend('M757 137 C759 123 771 123 766 137 Q764 144 758 144', 'fg', 2.4);
  friend('M717 113 Q724 109 732 114', 'fg', 2.6);
  friend('M735 126 C735 141 713 141 713 125 C713 111 735 111 735 126 L758 129', 'fg', 2.1);
  friend('M720 125 Q724 122 729 126 L723 125 L723 128', 'fg', 2);
  friend('M714 148 Q721 144 732 149', 'fg', 3.2);
  friend('M715 152 Q724 154 732 151', 'fg', 2);
  friend('M716 157 Q741 164 756 134', 'fg', 2.6);
  friend('M720 159 L724 167', 'muted', 2.6);
  friend('M727 160 L731 168', 'muted', 2.6);
  friend('M734 159 L738 166', 'muted', 2.6);
  friend('M741 155 L745 162', 'muted', 2.6);
  friend('M747 150 L751 156', 'muted', 2.6);
  friend('M752 144 L756 149', 'muted', 2.6);
  friend('M736 171 L736 176 Q729 180 722 182 Q710 197 708 216');
  friend('M765 150 L765 162 Q793 166 810 180 Q821 191 831 231 L835 257 Q822 266 804 266');
  friend('M729 180 Q751 193 771 165', 'peach', 2.5);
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
  // Ruiyi: hair swept from a high side part, thin browline frames and a crew neck.
  lead('M929 130 L928 147 L917 164 Q915 168 925 168 L926 176 Q929 178 927 181 Q929 195 942 196 Q956 195 969 183');
  lead('M929 133 Q919 117 928 104 Q937 93 953 98 L948 90 L959 96 Q982 83 1000 104 Q1015 123 1004 155 L994 175 L984 171');
  lead('M929 133 Q944 127 955 110 Q963 126 974 130 L974 150 Q980 140 986 146 Q993 155 981 164 L976 163', 'fg', 2.8);
  lead('M928 119 Q932 106 947 103 Q935 111 931 120 Q947 104 955 104', 'muted', 2.3);
  lead('M964 104 Q984 108 993 131 Q977 114 965 112 Q983 127 985 138 L977 132', 'muted', 2.5);
  lead('M982 101 Q1001 113 999 142', 'muted', 2.1);
  lead('M932 135 Q940 132 947 138', 'fg', 2.8);
  lead('M924 143 Q938 140 951 147 L974 149', 'fg', 2.8);
  lead('M925 144 Q923 160 934 160 Q947 162 951 147', 'muted', 1.9);
  lead('M931 150 Q935 147 942 151 L935 150 L934 153', 'fg', 2.2);
  lead('M926 176 Q932 173 940 176', 'fg', 2.2);
  lead('M946 196 L947 202 L935 205');
  lead('M985 171 L991 188');
  lead('M935 205 Q961 220 994 190', 'muted', 2.6);
  lead('M991 188 Q1027 195 1041 217 Q1054 239 1062 283 L1068 309 Q1052 315 1027 311');
  lead('M935 205 Q909 199 897 219 L873 261 Q865 277 854 281');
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
