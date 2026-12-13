/* Centre lines follow the arrows in Colorie, écris et apprends, sheets 29–56.
   One stroke per pen-down movement. The turn of a loop is part of that movement. */
(function (root, build) {
  const models = build();
  if (typeof module === 'object' && module.exports) module.exports = models;
  else root.KMArabicStrokes = models;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';

  // Work in the same 768 × 768 coordinates as the drawing canvas. Each segment
  // is either an endpoint or two Bézier control points followed by the endpoint.
  function gesture(cue, start, ...segments) {
    const points = [start];
    for (const segment of segments) {
      const [x0, y0] = points.at(-1);
      const [x3, y3] = segment.slice(-2);
      const curve = segment.length === 6;
      const [x1, y1, x2, y2] = segment;
      const samples = [];
      let previous = start;
      let length = 0;
      for (let i = 0; i <= 80; i++) {
        const t = i / 80, u = 1 - t;
        const x = curve ? u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3 : u * x0 + t * x3;
        const y = curve ? u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3 : u * y0 + t * y3;
        if (i) length += Math.hypot(x - previous[0], y - previous[1]);
        samples.push([x, y, length]);
        previous = [x, y];
      }
      // Uniform spacing keeps the pen moving at a steady speed through bends.
      const steps = Math.max(1, Math.round(length / 14));
      let index = 1;
      for (let i = 1; i < steps; i++) {
        const distance = length * i / steps;
        while (samples[index][2] < distance) index++;
        const [ax, ay, from] = samples[index - 1];
        const [bx, by, to] = samples[index];
        const fraction = (distance - from) / (to - from);
        points.push([Math.round(ax + fraction * (bx - ax)), Math.round(ay + fraction * (by - ay))]);
      }
      points.push([x3, y3]);
    }
    return {points, cue};
  }

  function letter(strokes, dots = [], dotCue = '') {
    return {strokes, dots, dotCue};
  }

  const alif = [
    gesture('Pars du haut et descends tout droit.', [370, 116], [398, 652])
  ];
  const bowl = [
    gesture('Descends à droite, glisse vers la gauche et remonte.', [659, 278],
      [859, 614, -91, 614, 109, 278])
  ];
  const openBelly = [
    gesture('Pars de la gauche et va vers la droite en creusant un peu.', [221, 202],
      [330, 230, 438, 230, 547, 202]),
    gesture('Repars à droite. Descends vers la gauche et arrondis le bas.', [547, 202],
      [375, 287, 207, 393, 207, 515], [207, 731, 555, 731, 555, 515])
  ];
  const elbow = [
    gesture('Descends en biais vers la droite, puis tourne vers la gauche.', [311, 221],
      [438, 326, 530, 416, 530, 502], [530, 598, 371, 599, 212, 578])
  ];
  const tail = [
    gesture('Descends en arrondi et prolonge la courbe vers la gauche.', [529, 222],
      [652, 459, 526, 668, 189, 581])
  ];
  const teeth = [
    gesture('À droite, descends et remonte en faisant un petit creux.', [676, 304],
      [707, 446, 544, 463, 533, 322]),
    gesture('Fais un autre petit creux vers la gauche.', [533, 322],
      [549, 462, 399, 486, 387, 344]),
    gesture('Descends plus bas et remonte à gauche en grande courbe.', [387, 344],
      [417, 760, -72, 612, 145, 333])
  ];
  const longLoop = [
    gesture('Monte vers la droite, fais la boucle et reviens à gauche.', [419, 391],
      [587, 196, 761, 289, 659, 365], [608, 413, 461, 401, 374, 361]),
    gesture('Descends, arrondis le bas et remonte à gauche.', [374, 361],
      [404, 738, -58, 580, 151, 298])
  ];
  const tallLoop = [
    gesture('Depuis le haut, trace le grand trait qui descend.', [177, 115],
      [216, 251, 231, 426, 230, 574]),
    gesture('Remonte à droite en boucle, puis reviens tout à gauche.', [230, 575],
      [446, 291, 731, 414, 614, 540], [528, 631, 329, 612, 153, 551])
  ];
  const upperCurve = [
    gesture('Commence en haut et ouvre une petite courbe vers la droite.', [393, 208],
      [185, 222, 243, 430, 444, 323]),
    gesture('Repars de la pointe et dessine la grande courbe du bas.', [444, 323],
      [324, 421, 229, 524, 295, 607], [363, 698, 565, 645, 568, 513])
  ];
  const fa = [
    gesture('Fais la boucle à droite et prolonge-la par un grand creux à gauche.', [683, 401],
      [493, 461, 449, 363, 492, 287], [526, 230, 662, 247, 641, 370],
      [625, 556, 69, 563, 89, 408])
  ];
  const qaf = [
    gesture('Fais la petite boucle, puis descends bien bas avant de remonter à gauche.', [681, 368],
      [448, 445, 433, 234, 551, 231], [615, 229, 656, 267, 651, 369],
      [650, 699, 64, 744, 107, 351])
  ];
  const kaf = [
    gesture('Descends à droite, tourne à gauche et relève un peu le bout.', [538, 205],
      [584, 352, 580, 499, 558, 557], [526, 630, 195, 658, 187, 540]),
    gesture('Trace le petit trait en biais au-dessus, de droite à gauche.', [413, 90], [183, 197]),
    gesture('À l’intérieur, tourne à gauche, reviens à droite et finis à gauche.', [400, 280],
      [326, 312, 278, 412, 430, 357], [471, 435, 313, 472, 281, 430])
  ];
  const lam = [
    gesture('Descends tout droit, puis fais une grande courbe vers la gauche.', [530, 110],
      [536, 247, 545, 385, 550, 476], [556, 642, 241, 758, 188, 478])
  ];
  const mim = [
    gesture('Arrondis le haut à droite, reviens à gauche et descends.', [311, 186],
      [411, 52, 598, 241, 435, 267], [355, 270, 307, 316, 298, 383],
      [287, 472, 288, 565, 312, 646])
  ];
  const nun = [
    gesture('Descends à droite, forme un grand creux et remonte à gauche.', [596, 204],
      [774, 699, 123, 771, 174, 346])
  ];
  const ha = [
    gesture('Pars du haut, tourne à gauche et referme la boucle en haut.', [384, 166],
      [138, 166, 42, 618, 384, 618], [726, 618, 630, 166, 384, 166])
  ];
  const waw = [
    gesture('Fais une boucle, puis laisse la queue glisser vers la gauche.', [585, 298],
      [384, 368, 345, 297, 379, 195], [406, 111, 540, 121, 561, 254],
      [618, 522, 404, 680, 191, 613])
  ];
  const ya = [
    gesture('Ouvre la courbe du haut, puis fais un grand creux vers la gauche.', [553, 118],
      [362, 96, 293, 358, 552, 291], [693, 529, 112, 627, 198, 359],
      [203, 343, 219, 312, 233, 293])
  ];

  // Alphabet order matches KMArabicJourney.LETTERS. Shared silhouettes differ
  // only by their marks, so the learner can compare them without a shift in size.
  return [
    letter(alif),                                                              // ا
    letter(bowl, [[384, 651]], 'Ajoute un point en dessous.'),                 // ب
    letter(bowl, [[448, 277], [320, 277]], 'Ajoute deux points au-dessus.'), // ت
    letter(bowl, [[448, 277], [320, 277], [384, 163]], 'Place deux points côte à côte et un troisième au-dessus.'), // ث
    letter(openBelly, [[415, 467]], 'Ajoute un point dans le creux.'),        // ج
    letter(openBelly),                                                         // ح
    letter(openBelly, [[386, 91]], 'Ajoute un point au-dessus du trait.'),     // خ
    letter(elbow),                                                             // د
    letter(elbow, [[292, 92]], 'Ajoute un point au-dessus du coude.'),         // ذ
    letter(tail),                                                              // ر
    letter(tail, [[492, 92]], 'Ajoute un point au-dessus du départ.'),        // ز
    letter(teeth),                                                             // س
    letter(teeth, [[600, 195], [472, 195], [536, 85]], 'Au-dessus des dents, place deux points puis un troisième plus haut.'), // ش
    letter(longLoop),                                                          // ص
    letter(longLoop, [[561, 147]], 'Ajoute un point au-dessus de la boucle.'), // ض
    letter(tallLoop),                                                          // ط
    letter(tallLoop, [[468, 226]], 'Ajoute un point au-dessus de la boucle.'), // ظ
    letter(upperCurve),                                                        // ع
    letter(upperCurve, [[302, 93]], 'Ajoute un point au-dessus de la petite courbe.'), // غ
    letter(fa, [[550, 128]], 'Ajoute un point au-dessus de la boucle.'),       // ف
    letter(qaf, [[617, 100], [493, 100]], 'Ajoute deux points au-dessus de la boucle.'), // ق
    letter(kaf),                                                               // ك
    letter(lam),                                                               // ل
    letter(mim),                                                               // م
    letter(nun, [[372, 206]], 'Ajoute un point au-dessus du creux.'),         // ن
    letter(ha),                                                                // ه
    letter(waw),                                                               // و
    letter(ya, [[430, 633], [302, 633]], 'Ajoute deux points en dessous.')   // ي
  ];
});
