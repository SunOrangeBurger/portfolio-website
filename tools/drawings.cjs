// The drawings behind the ASCII signs. Hue picks the colour (HUES in ascii.py) and brightness picks how heavy the character is.
// `text` puts words straight on top: [column, row, words, colour].
const O = '#ff8000', M = '#00ff80', W = '#ffffff', g = (v) => `rgb(${v},${v},${v})`, o = (v) => `rgb(${v},${v >> 1},0)`, m = (v) => `rgb(0,${v},${v >> 1})`;
const wheel = (cx, cy, r, deg, spokes = 6) => {
  const k = r / 220;
  return `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="218" fill="${g(120)}"/><circle r="205" fill="${g(70)}"/><circle r="142" fill="#000"/>
<g transform="rotate(${deg})"><path d="M-172 -52A180 180 0 0 1 172 -52M172 52A180 180 0 0 1 -172 52" fill="none" stroke="${O}" stroke-width="24"/>
<circle r="136" fill="none" stroke="${M}" stroke-width="15"/>
${Array.from({ length: spokes }, (_, i) => `<path transform="rotate(${(i * 360) / spokes})" d="M-13 -30L-20 -132H20L13 -30Z" fill="${m(215)}"/>`).join('')}</g>
<circle r="44" fill="#000"/><circle r="34" fill="${O}"/></g>`;
};
// Traced from photos of Arun's own helmet, in the photo's own coordinates (22.5 by 45 to a character). The visor turns about its pivot.
const helmet = (down) => ({ cols: 66, rows: 26, frames: 1,
    text: [[20, 17, ' R I C C O ', 'c'], ...[...(down ? [[500, 690], [640, 760]] : [[455, 665], [608, 745]]), [965, 1300], [1072, 1300], [1170, 1300]].map(([x, y]) => [Math.floor((x + 85) / 22.5), Math.floor((y - 425) / 45), 'x', 'c'])],
    draw: () => {
      const K = '#000078', S = '#00d8d8', C = '#ffff00', R = '#ff0000', H = '#ff00ff';
      const visor = 'M75 530C200 470 420 440 580 455C640 560 660 640 680 720C760 780 840 860 835 950C825 1010 780 1030 740 1030L640 1010L480 950L240 690Z';
      return `<g transform="scale(.44444) translate(85 -425)">${down ? "" : `<path d="${visor}" fill="#004c4c"/>`}
<path d="M240 735C290 620 430 480 720 470C980 470 1160 640 1250 800L1340 960C1390 1040 1400 1130 1360 1200L1250 1290L1150 1370L1090 1500L1000 1565L700 1560L300 1530L40 1490C-30 1400 -30 1250 10 1160L100 1040L190 1020L480 990L480 960L340 840Z" fill="${K}" stroke="#0000ff" stroke-width="16"/>
${down ? "" : `<path d="M70 1125L190 1050L480 1000L510 1120L130 1150Z" fill="#000022"/>`}
<path d="M620 512L760 500C900 512 1020 565 1090 640L900 625L790 560L650 570Z" fill="${S}"/><path d="M700 685L880 645L1030 655C1150 720 1230 830 1275 930L1230 905L980 885L830 770Z" fill="${S}"/>
<path d="M985 535C1090 610 1160 690 1225 790" fill="none" stroke="${C}" stroke-width="20"/>
<path d="M410 590L590 700L880 645L800 575L735 580L640 595L540 625Z" fill="${R}"/><path d="M560 628L650 612L740 600L775 620L605 650Z" fill="#700000"/>
${down ? "" : `<path d="M415 810L605 850V945L490 885Z" fill="${R}"/>`}
<path d="M835 910L985 1000L835 970Z" fill="${H}"/>
<path d="M835 975L990 1005L1235 930L1205 1005L960 1065L715 1108L790 1040Z" fill="${R}"/><path d="M1240 945L1315 895L1295 960L1212 1005Z" fill="${C}"/>
<path d="M1060 1145L1270 1080V1130L1200 1265L930 1270L1000 1180Z" fill="${S}"/>
<path d="M285 1180L440 1195L470 1170L590 1185L440 1225L265 1245Z" fill="${C}" transform="translate(0 -42)"/><path d="M820 1187L930 1150" stroke="${C}" stroke-width="12"/>
<path d="M370 1405L820 1262L790 1330L690 1440L670 1505L340 1495Z" fill="${H}"/><path d="M880 1318L1130 1335L1060 1400L930 1455L750 1450Z" fill="${H}"/><path d="M-10 1330L265 1325L245 1380L60 1430L0 1440Z" fill="${H}"/>
<path d="M270 1325L480 1305L745 1240L560 1328L315 1395L298 1488L38 1488L70 1430L250 1385Z" fill="${R}"/>
<path d="M850 1455L980 1445L1080 1405L1150 1365L1100 1440L1000 1485Z" fill="${R}"/>
${down ? `<g transform="rotate(-43 735 945)"><path d="${visor}" fill="#004848" stroke="#000" stroke-width="60" paint-order="stroke"/>
<path d="M190 520L290 495L470 920L390 830Z" fill="#00d0d0"/><path d="M345 482L385 474L540 960L505 945Z" fill="#00d0d0"/></g>` : ''}
<circle cx="735" cy="945" r="78" fill="#000060"/><circle cx="735" cy="945" r="46" fill="none" stroke="${S}" stroke-width="20"/>
<path d="${visor}" fill="none" stroke="${C}" stroke-width="${down ? 24 : 15}" ${down ? 'transform="rotate(-43 735 945)"' : ''}/></g>`;
    } });
module.exports = {
  helmet: helmet(false),
  'visor-down': helmet(true),
  wheel: { cols: 48, rows: 24, frames: 30, draw: (t) => wheel(240, 240, 232, t * 180) },
  engine: { cols: 48, rows: 24, frames: 24, draw: (t) => {
    const cx = 240, cy = 372, r = 50, L = 150, a = t * 2 * Math.PI, s = r * Math.sin(a), h = r * Math.cos(a), top = cy - h - Math.sqrt(L * L - s * s) - 34;
    // The charge burns brightest just after the piston passes the top.
    const hot = Math.round(255 * Math.max(0, 1 - t * 2.4)), gas = Math.max(0, top - 74);
    return `<path d="M128 262V52H352V262" fill="none" stroke="${g(170)}" stroke-width="20"/><path d="M128 262L98 330M352 262L382 330" stroke="${g(120)}" stroke-width="16"/>
${[80, 115, 150, 185, 220].map((y) => `<path d="M58 ${y}H112M368 ${y}H422" stroke="${g(130)}" stroke-width="13"/>`).join('')}
<path d="M240 4V50" stroke="${W}" stroke-width="26"/><path d="M240 50V76" stroke="${O}" stroke-width="12"/>
<rect x="146" y="70" width="188" height="${gas}" fill="${hot > 40 ? o(hot) : o(45)}"/><path d="M240 50V80" stroke="${O}" stroke-width="16"/>
<circle cx="${cx}" cy="${cy}" r="98" fill="none" stroke="${g(120)}" stroke-width="13"/>
<g transform="rotate(${t * 360} ${cx} ${cy})"><path d="M206 372L222 308H258L274 372L300 398A66 66 0 0 1 180 398Z" fill="${o(175)}"/></g>
<path d="M${cx + s} ${cy - h}L240 ${top + 34}" stroke="#000" stroke-width="52"/><path d="M${cx + s} ${cy - h}L240 ${top + 34}" stroke="${W}" stroke-width="28"/>
<rect x="146" y="${top}" width="188" height="70" fill="${M}"/><path d="M146 ${top + 21}H334" stroke="#000" stroke-width="9"/><circle cx="240" cy="${top + 44}" r="13" fill="#000"/>
<circle cx="${cx + s}" cy="${cy - h}" r="24" fill="#000"/><circle cx="${cx + s}" cy="${cy - h}" r="14" fill="${W}"/>`;
  } },
  car: { cols: 80, rows: 18, frames: 15, draw: (t) => `
<path d="M24 92H150V116H24Z" fill="${O}"/><path d="M24 80H42V206H24Z" fill="${M}"/><path d="M100 116L126 210H146L118 116Z" fill="${g(150)}"/>
<path d="M90 222L190 176L300 118L352 84L388 88L402 140L440 168L560 186L700 236L776 262V282H90Z" fill="${o(225)}"/>
<path d="M352 84L388 88L394 116H336Z" fill="#000"/><path d="M190 190L330 128V142L200 206Z" fill="${W}"/>
<path d="M284 218C330 188 420 190 500 236L520 282H284Z" fill="#000"/><path d="M300 226C340 202 416 204 484 240L498 270H300Z" fill="${M}"/>
<path d="M420 164C420 116 460 118 470 138L476 172Z" fill="${W}"/><path d="M398 112C440 92 494 100 530 184" fill="none" stroke="#000" stroke-width="26"/><path d="M400 112C440 94 490 104 522 182" fill="none" stroke="${M}" stroke-width="12"/>
<path d="M236 294H560" stroke="${g(170)}" stroke-width="13"/>
<path d="M690 290H790V306H690Z" fill="${M}"/><path d="M774 252H792V306H774Z" fill="${M}"/>
<circle cx="180" cy="240" r="80" fill="#000"/><circle cx="626" cy="240" r="80" fill="#000"/>
${wheel(180, 240, 70, t * 180, 4)}${wheel(626, 240, 70, t * 180, 4)}
${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${810 - ((i + t) * 160)} 340h70" stroke="${g(110)}" stroke-width="8"/>`).join('')}` },
};
