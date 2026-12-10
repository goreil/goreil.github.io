function drawHookPlan(p, desk) {
  const on = (parent) => (d, color = 'fg', width = 2.8) => p.stroke(d, color, width, parent);
  const wall = on(p.paper);
  // Whose work is whose is told by where it lies. The plan spreads out under the colleagues;
  // the patch of desk under the student stays clean until the last cue.
  const ink = on(p.group(p.paper, { transform: 'translate(290 0)' }));
  const tiny = on(p.group(p.paper, { transform: 'translate(-772 0)' }));
  const week = (n) => {
    for (let day = 0; day < 7; day++) {
      const x = 68 + 17 * day + n * 3;
      const y = 110 + 25 * n - day * 0.45 + (day % 2);
      wall(`M${x} ${y} q2 3 4 5 q4 -7 ${10 + day % 3} -13`, 'fg', 2.8);
    }
  };

  p.cue(3);
  // Not taken: the hand draws the scrap back to its own side of the desk.
  p.together(() => {
    p.turn(desk.offering, 7, 0, 738, 253, 260);
    p.move(p.scrap, p.rest.offered, p.rest.desk, 480);
  });

  // A little tent calendar: the back foot peeks out beyond the loose page.
  wall('M58 77 Q120 74 188 73 L197 153 Q142 157 65 161 Q62 123 58 77', 'muted');
  wall('M188 75 Q195 114 200 160 Q153 163 66 165 L65 161', 'muted', 2);
  wall('M75 82 C69 79 70 66 76 65 Q83 65 83 76');
  wall('M165 79 C160 76 162 66 168 65 Q174 65 174 74');
  wall('M61 96 Q119 93 190 93', 'muted', 1.8);

  // The main leaf lies slightly askew. Its turned-under corner leaves a
  // sliver of the next page showing; the right edge will become the hinge.
  ink('M96 365 Q313 360 647 348 Q650 448 659 602 Q415 613 124 620 L106 605 Q101 493 96 365', 'fg', 3.2);
  ink('M107 604 Q115 607 126 606 Q124 613 124 619', 'muted', 2);
  ink('M143 621 Q340 617 436 613', 'muted', 1.5);
  p.exit();
  // The colleague carries the scrap down onto it and keeps a hand there: this is their problem now.
  p.together(() => {
    p.turn(desk.offering, 0, -45, 738, 253, 560);
    p.move(p.scrap, p.rest.desk, p.rest.plan, 560);
  });
  week(0);

  // SSH in graphite, rather than typeset onto the page, and the padlock they mean to open.
  ink('M155 379 C140 370 129 382 139 388 C143 391 158 389 158 398 C158 405 146 409 134 403', 'fg', 3.7);
  ink('M182 376 C174 373 162 375 164 383 C165 390 184 387 184 396 C185 404 174 407 163 402', 'fg', 3.7);
  ink('M193 375 Q192 389 194 402', 'fg', 3.7);
  ink('M211 374 L212 400', 'fg', 3.7);
  ink('M192 388 Q202 386 212 386', 'fg', 3.3);
  ink('M132 412 Q172 409 221 408', 'muted', 1.8);
  ink('M238 387 Q236 372 244 372 Q252 372 251 386', 'muted', 2.6);
  ink('M233 388 Q244 386 256 387 L257 404 Q245 406 234 405 Z', 'fg', 2.6);
  ink('M245 393 l0 5', 'fg', 2.4);

  // Broken, indented listing marks, never executable text.
  ink('M136 430 q15 -2 28 -1 t26 -1', 'muted', 2.2);
  ink('M199 428 q22 0 41 -2', 'muted', 2.2);
  ink('M149 447 q15 -2 24 -1 t28 -1 t27 -1', 'muted', 2.2);
  ink('M236 443 l21 -1', 'muted', 2.2);
  ink('M162 466 q10 -3 19 -1 t21 -1', 'fg', 2.5);
  ink('M211 464 q8 -1 16 -1 t20 -1', 'fg', 2.5);
  ink('M161 484 q13 -2 20 -1 t18 -2', 'muted', 2.2);
  ink('M149 502 q17 -3 32 -2 t27 -1 t28 -2', 'muted', 2.2);
  ink('M136 521 q13 -1 18 -1 t19 -1', 'muted', 2.2);
  ink('M136 541 q14 -2 25 -1 t24 -1', 'muted', 2.2);
  ink('M147 559 q12 -2 21 -1 t21 -2 t22 -1', 'muted', 2.2);
  ink('M148 576 l25 -1', 'muted', 2.2);

  // First check: at which moment? Circle a particular line and lead it out to a clock beside a
  // timeline with one instant marked. The bubble's tail is a separate sweep, not a diagram port.
  ink('M246 452 C228 446 160 448 149 460 C133 478 200 482 241 472 C273 464 265 453 241 452', 'peach', 3);
  ink('M260 462 C301 463 316 435 348 430 Q358 428 372 429', 'peach', 2.3);
  ink('M363 424 l10 5 l-9 5', 'peach', 2.3);
  ink('M382 402 Q438 397 500 398 L503 455 Q445 455 384 460 Q381 434 382 402', 'muted', 2.5);
  ink('M411 413 C421 413 427 421 426 430 C425 439 418 445 410 444 C401 443 396 436 397 428 C398 420 403 414 412 413', 'fg', 2.4);
  ink('M411 429 L411 419', 'fg', 2.4);
  ink('M411 429 L418 433', 'fg', 2.4);
  ink('M436 432 q14 -1 27 -1 t27 -1', 'muted', 2);
  ink('M449 427 l0.5 8', 'muted', 2);
  ink('M477 426 l0.5 8', 'muted', 2);
  ink('M463 421 l0.5 17', 'peach', 2.6);
  week(1);

  // Second check: at which place? A block of memory cells, one of them hatched.
  ink('M337 433 Q350 436 357 460 Q365 489 396 491 L467 490', 'peach', 2.3);
  ink('M459 485 l10 5 l-9 5', 'peach', 2.3);
  ink('M478 469 Q547 467 617 464 Q617 501 620 534 Q547 535 481 539 Q478 508 478 469', 'muted', 2.5);
  ink('M496 483 L600 480 L602 518 L498 521 Z', 'fg', 2.1);
  ink('M497 502 L601 499', 'muted', 1.8);
  ink('M522 482 l2 38', 'muted', 1.8);
  ink('M548 481 l2 38', 'muted', 1.8);
  ink('M574 481 l2 38', 'muted', 1.8);
  ink('M554 516 l10 -12', 'peach', 2.2);
  ink('M562 517 l10 -12', 'peach', 2.2);

  // A third lead runs out of page. Let the audience see the tip stop
  // against the edge before constructing the extra leaf around it.
  ink('M621 496 Q638 495 651 492', 'peach', 2.3);
  p.pause(290);
  ink('M651 409 Q690 407 714 403 Q760 406 814 397 Q818 461 825 534 Q826 550 830 561 Q784 562 728 575 Q694 573 657 581', 'fg', 2.9);
  ink('M713 404 Q717 435 718 461', 'muted', 1.6);
  ink('M723 525 Q725 554 728 574', 'muted', 1.6);
  ink('M830 561 Q828 571 820 574 Q774 577 729 581 Q690 578 658 586', 'muted', 1.9);
  ink('M820 574 Q822 564 830 561', 'muted', 1.6);
  ink('M652 492 Q665 492 679 489 Q678 453 687 449 L731 446', 'peach', 2.3);
  ink('M680 487 Q683 530 695 530 L737 526', 'peach', 2.3);
  // Two little traces compare runs: a plausible pencil proposal, not two
  // more terminals. The lower trace leaves one conspicuously open end.
  ink('M734 433 Q766 431 796 427 L800 461 Q769 464 735 465 L734 433', 'muted', 2.1);
  ink('M741 455 l10 -1 l4 -11 l5 12 l6 -6 l4 4 l19 -2', 'fg', 2);
  ink('M741 512 Q771 509 804 506 L808 541 Q776 542 744 546 L741 512', 'muted', 2.1);
  ink('M749 536 l10 -1 l4 -12 l5 11 l6 -5 l4 3 l13 -1', 'fg', 2);

  p.cue(5);
  // As if to add one more box to the end of their branch. Then across to the clean side.
  p.travel(1081, 531, 470);
  p.pause(230);
  p.travel(1089, 530, 150);
  p.pause(250);
  p.travel(110, 429, 640);
  p.pause(120);
  p.move(p.scrap, p.rest.accepted, p.rest.patch, 560);

  // A four-stroke frame at the original scale, with a lightly ruled cap. Teal is the
  // student's colour; the scrap ends up stuck over its corner like a note.
  tiny('M882 429 Q986 427 1096 422', 'teal', 2.4);
  tiny('M1096 422 Q1097 491 1100 562', 'teal', 2.4);
  tiny('M1100 562 Q985 564 884 568', 'teal', 2.4);
  tiny('M884 568 Q884 501 882 429', 'teal', 2.4);
  tiny('M884 444 Q990 442 1095 437', 'muted', 1.5);

  // Seven lines. Only line four resolves into words; its letters are
  // written in order, including the pen lifts between distinct strokes.
  tiny('M900 455 q13 -2 18 -1 t24 -1', 'muted', 2);
  tiny('M907 469 q10 -1 17 -1 t17 -1 l21 -1', 'muted', 2);
  tiny('M915 482 q12 -1 17 0 t17 -1', 'muted', 2);
  // Hello
  tiny('M926 491 q0 8 -1 17', 'fg', 2.6);
  tiny('M937 490 l-1 17', 'fg', 2.6);
  tiny('M925 500 l12 -1', 'fg', 2.3);
  tiny('M941 502 q9 -1 8 -6 q-4 -4 -8 5 q-2 9 9 4', 'fg', 2.5);
  tiny('M953 504 q8 -13 5 -17 q-3 -4 -5 10 q-1 14 5 8', 'fg', 2.5);
  tiny('M962 503 q7 -12 5 -17 q-3 -3 -5 11 q-1 13 5 7', 'fg', 2.5);
  tiny('M976 495 q-6 -1 -7 6 q0 7 6 4 q5 -2 3 -9 q-1 -2 -5 -1', 'fg', 2.5);
  // World
  tiny('M989 487 q0 9 3 17 l6 -12 l3 11 q5 -10 7 -18', 'fg', 2.6);
  tiny('M1015 493 q-6 -1 -7 6 q0 7 6 4 q5 -2 3 -9 q-1 -2 -5 -1', 'fg', 2.5);
  tiny('M1022 494 l-1 9 q3 -12 10 -11', 'fg', 2.5);
  tiny('M1034 501 q8 -13 5 -17 q-3 -4 -5 10 q-1 14 5 8', 'fg', 2.5);
  tiny('M1051 494 q-5 -6 -9 2 q-3 9 4 6 q6 -3 8 -19 q-3 11 -3 20', 'fg', 2.5);
  tiny('M915 521 q10 -1 15 0 t21 -1', 'muted', 2);
  tiny('M907 536 q10 -2 17 -1 t19 -2', 'muted', 2);
  tiny('M900 551 q6 -1 12 -1 l8 -1', 'muted', 2);

  // (gdb), in a fresh patch underneath. Nothing follows the closing mark.
  tiny('M897 580 C885 587 884 596 891 603', 'fg', 2.7);
  tiny('M909 586 q-8 -3 -10 5 q-2 8 5 6 q4 -1 6 -11 l-2 13 q-2 8 -10 5', 'fg', 2.7);
  tiny('M926 587 q-6 -4 -10 5 q-2 7 5 5 q5 -3 8 -20 q-3 12 -3 20', 'fg', 2.7);
  tiny('M934 597 l3 -21 l-3 18 q3 -11 10 -9 q6 3 -1 10 q-5 4 -9 2', 'fg', 2.7);
  tiny('M953 577 C961 582 959 593 949 601', 'fg', 2.7);
  p.exit();
}
