// The drawings behind the ASCII signs. Hue picks the colour (orange, mint or white) and brightness picks how heavy the character is.
const O = '#ff8000', M = '#00ff80', W = '#ffffff', g = (v) => `rgb(${v},${v},${v})`, o = (v) => `rgb(${v},${v >> 1},0)`, m = (v) => `rgb(0,${v},${v >> 1})`;
const wheel = (cx, cy, r, deg, spokes = 6) => {
  const k = r / 220;
  return `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="218" fill="${g(120)}"/><circle r="205" fill="${g(70)}"/><circle r="142" fill="#000"/>
<g transform="rotate(${deg})"><path d="M-172 -52A180 180 0 0 1 172 -52M172 52A180 180 0 0 1 -172 52" fill="none" stroke="${O}" stroke-width="24"/>
<circle r="136" fill="none" stroke="${M}" stroke-width="15"/>
${Array.from({ length: spokes }, (_, i) => `<path transform="rotate(${(i * 360) / spokes})" d="M-13 -30L-20 -132H20L13 -30Z" fill="${m(215)}"/>`).join('')}</g>
<circle r="44" fill="#000"/><circle r="34" fill="${O}"/></g>`;
};
module.exports = {
  helmet: { cols: 48, rows: 24, frames: 1, draw: () => `<defs><radialGradient id="s" cx=".36" cy=".16" r=".95"><stop offset="0" stop-color="#ff8000"/><stop offset=".4" stop-color="${o(200)}"/><stop offset="1" stop-color="${o(60)}"/></radialGradient>
<linearGradient id="v" x1="0" y1="0" x2="1" y2=".8"><stop offset="0" stop-color="${m(255)}"/><stop offset=".3" stop-color="${m(170)}"/><stop offset="1" stop-color="${m(60)}"/></linearGradient>
<clipPath id="c"><path d="M30 250C22 110 118 22 240 22C340 22 408 78 428 152L436 240L470 318C478 350 466 404 440 420C410 436 350 440 300 438C262 436 246 420 214 408L112 400C62 392 36 330 30 250Z"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="480" height="480" fill="url(#s)"/>
<path d="M20 250C80 140 190 92 300 84L420 90V40L300 36C180 44 70 90 14 190Z" fill="#000"/><path d="M20 228C84 130 190 82 300 74L420 80V54L300 48C180 56 72 104 16 200Z" fill="${W}"/>
<path d="M20 292L210 306C244 312 262 350 300 356L480 352V392L290 394C250 388 232 350 200 344L30 330Z" fill="#000"/><path d="M20 303L206 317C240 323 258 361 296 367L480 363V381L292 383C254 377 236 340 202 333L30 319Z" fill="${W}"/></g>
<path d="M196 130C270 108 390 108 460 126L462 288C400 306 330 304 280 296C220 286 186 220 196 130Z" fill="#000"/>
<path d="M220 148C290 130 380 130 434 144L446 266C396 280 330 280 288 272C240 262 214 214 220 148Z" fill="url(#v)"/><path d="M252 160C290 150 330 150 356 154L320 210L270 226C250 206 246 186 252 160Z" fill="#00ff80"/>
<circle cx="188" cy="212" r="34" fill="#000"/><circle cx="188" cy="212" r="20" fill="${W}"/>` },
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
