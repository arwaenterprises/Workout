/* Simple line icons (inline SVG, drawn in the current text colour). Works on any TV browser. */
(function (root) {
  'use strict';

  var P = {
    dumbbell: '<path d="M13 24h22M9 19v10M13 15v18M35 15v18M39 19v10"/>',
    fullbody: '<circle cx="24" cy="15" r="3.4"/><path d="M24 19v15M24 34l-6 10M24 34l6 10M24 22L16 10M24 22l8-12M5 10h38M5 6v8M43 6v8M9 7v6M39 7v6"/>',
    back: '<circle cx="24" cy="9" r="3.4"/><path d="M12 17c4-2 8-3 12-3s8 1 12 3l-5 8-3 11h-8l-3-11zM24 14v22M8 22v6M4 20v10M40 22v6M44 20v10"/>',
    squat: '<circle cx="24" cy="8.5" r="3.6"/><path d="M23 14l-4 12 12 3-3 12h6M23 17l9 4"/><circle cx="34" cy="21.5" r="2.4"/>',
    hinge: '<circle cx="35.5" cy="14" r="3.4"/><path d="M31 17L17 23l3 10-1 10h6M31 18v14M26 34h9M26 31v6M35 31v6"/>',
    row: '<circle cx="35.5" cy="14" r="3.4"/><path d="M31 17L17 23l3 10-1 10h6M31 18l-5 7 4 4M26 31h9M26 28v6M35 28v6"/>',
    press: '<circle cx="24" cy="14" r="3.4"/><path d="M24 19v14M24 33l-6 11M24 33l6 11M24 22l-9-3V10M24 22l9-3V10M10.5 9.5h9M28.5 9.5h9M10.5 7v5M19.5 7v5M28.5 7v5M37.5 7v5"/>',
    plank: '<circle cx="8" cy="24" r="3.3"/><path d="M13 27l25 6M17 28v12M38 33l3 7M4 41h40"/>',
    lunge: '<circle cx="24" cy="8" r="3.4"/><path d="M24 13v10M24 23l10 5v13h5M24 23L13 31l-3 9M24 15l-5 7M24 15l5 7"/>',
    jack: '<circle cx="24" cy="8" r="3.4"/><path d="M24 13v16M24 17L11 9M24 17l13-8M24 29L14 43M24 29l10 14"/>',
    knee: '<circle cx="24" cy="8" r="3.4"/><path d="M24 13v15M24 17l-7 6M24 17l7 6M24 28v15M24 28l11 2v11"/>',
    stretch: '<circle cx="23" cy="10" r="3.4"/><path d="M23 15C20 22 20 29 24 34M22.5 17L31 5M22.5 17L37 10M24 34l-6 10M24 34l7 10"/>',
    fold: '<circle cx="12" cy="33" r="3.3"/><path d="M32 17v27M32 17L17 28l2 14M19 42l1.5 2M6 44h36"/>',
    hang: '<path d="M8 6h32M17 6l6 14M31 6l-6 14M24 28v10M24 38l-4 8M24 38l4 8"/><circle cx="24" cy="24" r="3.4"/>',
    kneel: '<circle cx="21" cy="9" r="3.4"/><path d="M21 14v15l13 7-12 4M21 18l8 6M8 43h34"/>',
    balance: '<circle cx="24" cy="8" r="3.4"/><path d="M24 13v16M24 18l-12 4M24 18l12 4M24 29v14M24 29l9 5-2 8"/>',
    getup: '<circle cx="16" cy="12" r="3.4"/><path d="M16 17v16M16 33l-5 10M16 33l5 10M16 22l-6 6M16 22l6 6M36 40V10M30 16l6-6 6 6"/>',
    mobility: '<circle cx="24" cy="24" r="4"/><path d="M10 24a14 14 0 0 1 24-10M38 24a14 14 0 0 1-24 10M27 13l7 1-1-7M21 35l-7-1 1 7"/>',
    heart: '<path d="M24 40C8 28 6 16 14 11c5-3 9 0 10 3 1-3 5-6 10-3 8 5 6 17-10 29z"/><path d="M12 24h7l3-6 4 10 3-4h7"/>',
    timer: '<circle cx="24" cy="28" r="14"/><path d="M24 28v-8M24 28l6 3M19 8h10M24 8v6M37 14l3-3"/>',
    rest: '<circle cx="24" cy="24" r="17"/><path d="M19 17v14M29 17v14"/>'
  };

  root.icon = function (name) {
    return '<svg class="ico" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.dumbbell) + '</svg>';
  };
  root.iconNames = P;
})(window);
