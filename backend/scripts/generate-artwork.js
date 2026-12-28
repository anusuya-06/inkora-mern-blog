'use strict';

/**
 * Generates Inkora's original editorial cover artwork, default cover and
 * author avatars as small SVG files under backend/images.
 *
 * Every graphic is produced from the shapes and palettes below — no external
 * images, stock photos or third-party artwork are downloaded — so the whole
 * asset set is original work covered by the project's MIT licence.
 *
 * Usage: node scripts/generate-artwork.js
 */

const fs = require('fs');
const path = require('path');

const IMAGES_DIR = path.resolve(__dirname, '..', 'images');
const COVERS_DIR = path.join(IMAGES_DIR, 'covers');
const AVATARS_DIR = path.join(IMAGES_DIR, 'avatars');

const PALETTES = {
  forest: { bg: '#E7EFEA', ink: '#153C30', accent: '#176B52', soft: '#B9D3C6', paper: '#F7FAF8' },
  sand: { bg: '#F4EBDC', ink: '#3B2D1D', accent: '#B4692B', soft: '#E3CCAA', paper: '#FBF6EC' },
  slate: { bg: '#E6EDF2', ink: '#1C2C3B', accent: '#2E6083', soft: '#BCD1DF', paper: '#F6FAFC' },
  clay: { bg: '#F5E5DC', ink: '#47241A', accent: '#B24A2E', soft: '#EBC5B4', paper: '#FCF4EF' },
  olive: { bg: '#EEF0E0', ink: '#31381E', accent: '#5E6F2A', soft: '#D0D7B1', paper: '#F8F9F1' },
  rose: { bg: '#F5E6E2', ink: '#401F24', accent: '#A64854', soft: '#E7C7C2', paper: '#FCF5F3' },
  teal: { bg: '#E1EEEE', ink: '#123A3B', accent: '#1C7878', soft: '#B4D6D6', paper: '#F4FAFA' },
  cream: { bg: '#FAF2E1', ink: '#28271F', accent: '#176B52', soft: '#E6D9BB', paper: '#FFFDF8' },
  ink: { bg: '#1D2B27', ink: '#F2EFE6', accent: '#8FC2AB', soft: '#344842', paper: '#243530' },
  midnight: { bg: '#1B2433', ink: '#F0F2F6', accent: '#E0A45E', soft: '#2E3B52', paper: '#222E40' },
};

const FONT_SANS = "'Inter', 'Helvetica Neue', Arial, sans-serif";
const FONT_SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";

const COVERS = [
  { file: 'small-language-models', category: 'Artificial Intelligence', palette: 'forest', motif: 'nodes', issue: '01' },
  { file: 'field-biologist-data', category: 'Science', palette: 'olive', motif: 'fieldnotes', issue: '02' },
  { file: 'ai-knows-when-to-say-no', category: 'Artificial Intelligence', palette: 'cream', motif: 'gates', issue: '03' },
  { file: 'batteries-cleaner-grid', category: 'Science', palette: 'sand', motif: 'cells', issue: '04' },
  { file: 'web-boring-technology', category: 'Web Development', palette: 'slate', motif: 'circuit', issue: '05' },
  { file: 'passkeys-real-life', category: 'Cybersecurity', palette: 'midnight', motif: 'shield', issue: '06' },
  { file: 'debugging-production', category: 'Web Development', palette: 'clay', motif: 'trace', issue: '07' },
  { file: 'own-your-website', category: 'Web Development', palette: 'teal', motif: 'window', issue: '08' },
  { file: 'well-made-book', category: 'Design', palette: 'sand', motif: 'pages', issue: '09' },
  { file: 'slow-interfaces', category: 'Design', palette: 'forest', motif: 'steps', issue: '10' },
  { file: 'read-a-typeface', category: 'Design', palette: 'rose', motif: 'type', issue: '11' },
  { file: 'weekend-without-notifications', category: 'Lifestyle', palette: 'cream', motif: 'pebbles', issue: '12' },
  { file: 'sensors-water', category: 'IoT', palette: 'teal', motif: 'waves', issue: '13' },
  { file: 'smart-cities-dumb-pipes', category: 'IoT', palette: 'slate', motif: 'skyline', issue: '14' },
  { file: 'coffee-machine-botnet', category: 'Cybersecurity', palette: 'ink', motif: 'signal', issue: '15' },
  { file: 'physics-city-street', category: 'Science', palette: 'olive', motif: 'orbit', issue: '16' },
];

const MOTIFS = {
  nodes(c) {
    const nodes = [
      [660, 190, 16], [790, 140, 10], [905, 235, 20], [1040, 170, 12], [1085, 330, 18],
      [960, 360, 12], [840, 320, 26], [720, 330, 12], [640, 440, 18], [770, 470, 14],
      [900, 500, 22], [1040, 470, 10], [690, 570, 10], [980, 590, 12],
    ];
    const links = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [2, 6], [6, 7], [6, 8], [8, 9], [9, 10], [10, 11], [10, 12], [6, 10], [0, 6], [4, 5], [10, 13], [9, 6]];
    let svg = `<circle cx="870" cy="350" r="258" fill="none" stroke="${c.soft}" stroke-width="2"/>`;
    svg += `<circle cx="870" cy="350" r="196" fill="${c.paper}" opacity="0.55"/>`;
    for (const [a, b] of links) {
      svg += `<line x1="${nodes[a][0]}" y1="${nodes[a][1]}" x2="${nodes[b][0]}" y2="${nodes[b][1]}" stroke="${c.ink}" stroke-width="2.5" opacity="0.55"/>`;
    }
    nodes.forEach(([x, y, r], i) => {
      const fill = i % 4 === 0 ? c.accent : i % 3 === 0 ? c.bg : c.ink;
      svg += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c.bg}" stroke-width="4"/>`;
    });
    svg += `<circle cx="840" cy="320" r="44" fill="none" stroke="${c.accent}" stroke-width="3" stroke-dasharray="6 9"/>`;
    return svg;
  },

  fieldnotes(c) {
    let svg = `<rect x="600" y="140" width="470" height="470" rx="14" fill="${c.paper}" stroke="${c.ink}" stroke-width="2.5" transform="rotate(-3 835 375)"/>`;
    svg += `<rect x="640" y="108" width="470" height="470" rx="14" fill="${c.bg}" stroke="${c.ink}" stroke-width="2.5" transform="rotate(2 875 343)"/>`;
    for (let i = 0; i < 6; i += 1) {
      svg += `<line x1="690" y1="${190 + i * 46}" x2="${i % 2 === 0 ? 1010 : 950}" y2="${186 + i * 46}" stroke="${c.ink}" stroke-width="2.5" opacity="0.65" transform="rotate(2 875 343)"/>`;
    }
    svg += `<path d="M700 470 C760 390 830 510 900 420 C950 360 1010 400 1050 340" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round" transform="rotate(2 875 343)"/>`;
    [[760, 430], [858, 448], [990, 376]].forEach(([x, y]) => {
      svg += `<circle cx="${x}" cy="${y}" r="8" fill="${c.accent}" stroke="${c.bg}" stroke-width="3" transform="rotate(2 875 343)"/>`;
    });
    svg += `<circle cx="1042" cy="160" r="46" fill="${c.accent}" opacity="0.9"/>`;
    svg += `<path d="M1000 560 C1040 520 1110 520 1140 556" fill="none" stroke="${c.ink}" stroke-width="2.5"/>`;
    return svg;
  },

  gates(c) {
    let svg = `<circle cx="860" cy="350" r="250" fill="${c.soft}" opacity="0.65"/>`;
    for (let i = 0; i < 4; i += 1) {
      const width = 130 - i * 18;
      const x = 860 - width / 2;
      svg += `<rect x="${x}" y="${220 + i * 5}" width="${width}" height="${36}" rx="18" fill="${i === 3 ? c.accent : c.ink}" opacity="${1 - i * 0.12}" transform="rotate(${i * 14 - 21} 860 350)"/>`;
    }
    svg += `<circle cx="860" cy="430" r="86" fill="${c.paper}" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<line x1="796" y1="430" x2="924" y2="430" stroke="${c.accent}" stroke-width="6" stroke-linecap="round"/>`;
    svg += `<circle cx="672" cy="180" r="14" fill="${c.accent}"/><circle cx="1066" cy="530" r="20" fill="none" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<circle cx="1080" cy="168" r="7" fill="${c.ink}"/><circle cx="650" cy="520" r="9" fill="${c.ink}"/>`;
    return svg;
  },

  cells(c) {
    let svg = '';
    for (let i = 0; i < 4; i += 1) {
      const x = 610 + i * 128;
      const h = 360 - i * 26;
      const y = 560 - h;
      svg += `<rect x="${x}" y="${y}" width="92" height="${h}" rx="16" fill="${c.paper}" stroke="${c.ink}" stroke-width="3"/>`;
      svg += `<rect x="${x + 28}" y="${y - 18}" width="36" height="20" rx="6" fill="${c.ink}"/>`;
      const fillH = (h - 36) * (0.82 - i * 0.14);
      svg += `<rect x="${x + 12}" y="${560 - 12 - fillH}" width="68" height="${fillH}" rx="8" fill="${i === 3 ? c.soft : c.accent}"/>`;
    }
    svg += `<path d="M560 600 H1110" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/>`;
    svg += `<circle cx="1010" cy="190" r="58" fill="${c.accent}" opacity="0.22"/>`;
    svg += `<path d="M984 190 h52 M1010 164 v52" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>`;
    return svg;
  },

  circuit(c) {
    let svg = `<rect x="742" y="238" width="224" height="224" rx="26" fill="${c.ink}"/>`;
    svg += `<rect x="786" y="282" width="136" height="136" rx="14" fill="${c.bg}" stroke="${c.soft}" stroke-width="2"/>`;
    svg += `<text x="854" y="376" text-anchor="middle" font-family="${FONT_SERIF}" font-size="72" font-weight="700" fill="${c.ink}">M</text>`;
    const lines = [
      [742, 280, 650, 280], [742, 340, 620, 340], [742, 420, 660, 420],
      [966, 280, 1060, 280], [966, 360, 1090, 360], [966, 430, 1040, 430],
      [800, 238, 800, 160], [900, 238, 900, 150], [850, 462, 850, 560], [790, 462, 790, 530], [910, 462, 910, 580],
    ];
    lines.forEach(([x1, y1, x2, y2], i) => {
      svg += `<path d="M${x1} ${y1} L${(x1 + x2) / 2} ${y1} L${(x1 + x2) / 2} ${y2} L${x2} ${y2}" fill="none" stroke="${c.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>`;
      svg += `<circle cx="${x2}" cy="${y2}" r="${i % 3 === 0 ? 10 : 7}" fill="${i % 3 === 0 ? c.accent : c.ink}"/>`;
    });
    svg += `<circle cx="1080" cy="180" r="36" fill="none" stroke="${c.soft}" stroke-width="3" stroke-dasharray="4 8"/>`;
    return svg;
  },

  shield(c) {
    let svg = `<circle cx="860" cy="340" r="236" fill="${c.paper}" opacity="0.5"/>`;
    svg += `<path d="M860 140 L1046 206 V352 C1046 480 960 562 860 596 C760 562 674 480 674 352 V206 Z" fill="${c.accent}" opacity="0.92"/>`;
    svg += `<path d="M860 182 L1004 232 V350 C1004 452 936 518 860 548 C784 518 716 452 716 350 V232 Z" fill="none" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<circle cx="860" cy="338" r="46" fill="${c.bg}"/>`;
    svg += `<rect x="844" y="348" width="32" height="74" rx="12" fill="${c.bg}"/>`;
    svg += `<circle cx="860" cy="338" r="17" fill="${c.ink}"/>`;
    svg += `<circle cx="652" cy="160" r="10" fill="${c.soft}"/><circle cx="1092" cy="500" r="16" fill="none" stroke="${c.soft}" stroke-width="3"/>`;
    return svg;
  },

  trace(c) {
    let svg = `<rect x="600" y="150" width="500" height="420" rx="18" fill="${c.paper}" stroke="${c.ink}" stroke-width="2.5"/>`;
    svg += `<line x1="600" y1="204" x2="1100" y2="204" stroke="${c.ink}" stroke-width="2.5"/>`;
    [0, 1, 2].forEach((i) => { svg += `<circle cx="${632 + i * 26}" cy="177" r="7" fill="${i === 0 ? c.accent : c.soft}"/>`; });
    const rows = [264, 326, 388, 450, 512];
    rows.forEach((y, i) => {
      svg += `<circle cx="650" cy="${y}" r="7" fill="${i === 2 ? c.accent : c.ink}" opacity="${i === 2 ? 1 : 0.55}"/>`;
      svg += `<rect x="682" y="${y - 5}" width="${i === 2 ? 240 : 320 - i * 36}" height="10" rx="5" fill="${i === 2 ? c.accent : c.ink}" opacity="${i === 2 ? 0.9 : 0.22}"/>`;
    });
    svg += `<path d="M650 264 C740 264 760 326 900 326 C980 326 1010 388 1010 512" fill="none" stroke="${c.accent}" stroke-width="3.5" stroke-dasharray="3 10" stroke-linecap="round"/>`;
    svg += `<circle cx="1010" cy="512" r="11" fill="${c.accent}"/>`;
    return svg;
  },

  window(c) {
    let svg = `<rect x="608" y="140" width="474" height="340" rx="18" fill="${c.paper}" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<rect x="608" y="140" width="474" height="52" rx="18" fill="${c.ink}"/>`;
    svg += `<rect x="608" y="174" width="474" height="18" fill="${c.ink}"/>`;
    [0, 1, 2].forEach((i) => { svg += `<circle cx="${640 + i * 28}" cy="166" r="7" fill="${i === 1 ? c.accent : c.bg}"/>`; });
    svg += `<rect x="640" y="226" width="180" height="20" rx="10" fill="${c.ink}"/>`;
    svg += `<rect x="640" y="266" width="120" height="20" rx="10" fill="${c.accent}"/>`;
    svg += `<rect x="640" y="322" width="250" height="9" rx="4.5" fill="${c.ink}" opacity="0.3"/>`;
    svg += `<rect x="640" y="346" width="212" height="9" rx="4.5" fill="${c.ink}" opacity="0.3"/>`;
    svg += `<rect x="640" y="370" width="236" height="9" rx="4.5" fill="${c.ink}" opacity="0.3"/>`;
    svg += `<circle cx="980" cy="330" r="62" fill="${c.accent}" opacity="0.9"/>`;
    svg += `<path d="M950 330 l20 20 l40 -44" fill="none" stroke="${c.paper}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
    svg += `<rect x="760" y="512" width="310" height="52" rx="16" fill="${c.ink}"/>`;
    svg += `<rect x="800" y="532" width="160" height="12" rx="6" fill="${c.bg}" opacity="0.8"/>`;
    svg += `<circle cx="1030" cy="538" r="10" fill="${c.accent}"/>`;
    svg += `<path d="M610 540 H760" stroke="${c.ink}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>`;
    return svg;
  },

  pages(c) {
    let svg = `<rect x="600" y="150" width="480" height="420" rx="20" fill="${c.soft}" opacity="0.5"/>`;
    svg += `<path d="M640 480 L640 220 C700 190 780 190 850 226 L850 486 C780 450 700 450 640 480 Z" fill="${c.paper}" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<path d="M1060 480 L1060 220 C1000 190 920 190 850 226 L850 486 C920 450 1000 450 1060 480 Z" fill="${c.paper}" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<line x1="850" y1="226" x2="850" y2="486" stroke="${c.ink}" stroke-width="3"/>`;
    for (let i = 0; i < 5; i += 1) {
      const y = 250 + i * 36;
      svg += `<line x1="676" y1="${y + 8}" x2="814" y2="${y - 6}" stroke="${c.ink}" stroke-width="2.5" opacity="0.45"/>`;
      svg += `<line x1="886" y1="${y - 6}" x2="${1010 - (i === 4 ? 50 : 0)}" y2="${y + 8}" stroke="${c.ink}" stroke-width="2.5" opacity="0.45"/>`;
    }
    svg += `<path d="M960 540 l44 -96 l16 0 l-14 96 Z" fill="${c.accent}"/>`;
    svg += `<circle cx="640" cy="190" r="16" fill="${c.accent}"/>`;
    return svg;
  },

  steps(c) {
    let svg = `<circle cx="870" cy="350" r="250" fill="${c.paper}" opacity="0.55"/>`;
    const steps = [[660, 500, 120, 70], [760, 430, 120, 140], [860, 360, 120, 210], [960, 290, 120, 280]];
    steps.forEach(([x, y, w, h], i) => {
      svg += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${i === 3 ? c.accent : c.ink}" opacity="${i === 3 ? 1 : 0.9 - i * 0.08}"/>`;
    });
    svg += `<circle cx="1020" cy="196" r="34" fill="${c.accent}" opacity="0.35"/>`;
    svg += `<path d="M660 600 H1070" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/>`;
    svg += `<circle cx="700" cy="230" r="10" fill="${c.ink}"/><circle cx="1060" cy="440" r="8" fill="${c.ink}" opacity="0.5"/>`;
    return svg;
  },

  type(c) {
    let svg = `<rect x="600" y="140" width="500" height="420" rx="20" fill="${c.paper}" stroke="${c.ink}" stroke-width="2.5"/>`;
    for (let i = 0; i < 4; i += 1) {
      svg += `<line x1="640" y1="${250 + i * 80}" x2="1060" y2="${250 + i * 80}" stroke="${c.soft}" stroke-width="1.5"/>`;
      svg += `<line x1="640" y1="${225 + i * 80}" x2="1060" y2="${225 + i * 80}" stroke="${c.soft}" stroke-width="1.5" opacity="0.6"/>`;
    }
    svg += `<text x="646" y="480" font-family="${FONT_SERIF}" font-size="250" font-weight="700" fill="${c.ink}">A</text>`;
    svg += `<text x="838" y="480" font-family="${FONT_SERIF}" font-size="250" font-style="italic" font-weight="500" fill="${c.accent}">a</text>`;
    svg += `<line x1="626" y1="492" x2="1076" y2="492" stroke="${c.accent}" stroke-width="3"/>`;
    svg += `<circle cx="640" cy="180" r="8" fill="${c.ink}"/><rect x="660" y="171" width="120" height="18" rx="9" fill="${c.ink}" opacity="0.85"/>`;
    return svg;
  },

  pebbles(c) {
    let svg = `<circle cx="880" cy="330" r="214" fill="${c.soft}" opacity="0.55"/>`;
    const stones = [[760, 410, 120, 84, -16, c.ink], [916, 306, 104, 72, 14, c.accent], [846, 480, 150, 64, 4, c.paper], [1020, 432, 62, 48, -8, c.ink], [700, 290, 54, 40, 20, c.accent]];
    stones.forEach(([cx, cy, rx, ry, rot, fill], i) => {
      svg += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${i === 2 ? c.ink : 'none'}" stroke-width="3" transform="rotate(${rot} ${cx} ${cy})"/>`;
    });
    svg += `<circle cx="1052" cy="196" r="26" fill="none" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<circle cx="1052" cy="196" r="8" fill="${c.accent}"/>`;
    svg += `<path d="M650 570 C720 552 800 588 870 570 C940 552 1010 586 1100 560" fill="none" stroke="${c.ink}" stroke-width="2.5" opacity="0.55"/>`;
    return svg;
  },

  waves(c) {
    let svg = `<circle cx="980" cy="210" r="72" fill="${c.accent}"/>`;
    svg += `<circle cx="980" cy="210" r="104" fill="none" stroke="${c.accent}" stroke-width="2" stroke-dasharray="4 10"/>`;
    const paths = [
      ['M560 320 C650 260 720 380 810 320 C900 260 980 380 1070 320 C1110 294 1140 296 1170 306', c.ink, 4, 0.9],
      ['M560 400 C650 340 720 460 810 400 C900 340 980 460 1070 400 C1110 374 1140 376 1170 386', c.accent, 5, 1],
      ['M560 480 C650 420 720 540 810 480 C900 420 980 540 1070 480 C1110 454 1140 456 1170 466', c.ink, 3, 0.6],
      ['M560 560 C650 500 720 620 810 560 C900 500 980 620 1070 560 C1110 534 1140 536 1170 546', c.ink, 2.5, 0.35],
    ];
    paths.forEach(([d, stroke, width, opacity]) => { svg += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" stroke-linecap="round"/>`; });
    svg += `<rect x="850" y="170" width="34" height="80" rx="10" fill="${c.ink}"/><circle cx="867" cy="164" r="18" fill="${c.ink}"/>`;
    svg += `<path d="M867 164 C900 120 940 130 950 160" fill="none" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/>`;
    return svg;
  },

  skyline(c) {
    let svg = `<circle cx="880" cy="250" r="150" fill="${c.soft}" opacity="0.6"/>`;
    const buildings = [[610, 380, 74, 210], [696, 300, 88, 290], [796, 350, 66, 240], [874, 210, 96, 380], [982, 310, 72, 280], [1066, 390, 64, 200]];
    buildings.forEach(([x, y, w, h], i) => {
      svg += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${i === 3 ? c.accent : c.ink}" opacity="${i === 3 ? 1 : 0.88 - (i % 2) * 0.1}"/>`;
      if (i % 2 === 0) {
        for (let r = 0; r < 3; r += 1) {
          for (let col = 0; col < 2; col += 1) {
            svg += `<rect x="${x + 16 + col * 26}" y="${y + 24 + r * 34}" width="14" height="14" rx="3" fill="${c.bg}" opacity="0.75"/>`;
          }
        }
      }
    });
    svg += `<path d="M580 600 H1150" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/>`;
    const nodes = [[700, 300], [850, 260], [1000, 340], [1090, 410]];
    nodes.forEach(([x, y]) => { svg += `<circle cx="${x}" cy="${y}" r="7" fill="${c.accent}" stroke="${c.bg}" stroke-width="3"/>`; });
    svg += `<path d="M700 300 C760 230 800 250 850 260 C910 272 940 320 1000 340 C1040 354 1070 380 1090 410" fill="none" stroke="${c.accent}" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round"/>`;
    return svg;
  },

  signal(c) {
    let svg = `<circle cx="840" cy="500" r="20" fill="${c.accent}"/>`;
    for (let i = 1; i <= 4; i += 1) {
      const r = 70 + i * 62;
      svg += `<path d="M${840 - r * 0.72} ${500 - r * 0.56} A ${r} ${r} 0 0 1 ${840 + r * 0.72} ${500 - r * 0.56}" fill="none" stroke="${i === 2 ? c.accent : c.ink}" stroke-width="${i === 2 ? 6 : 3}" stroke-linecap="round" opacity="${1 - i * 0.12}"/>`;
    }
    svg += `<rect x="1010" y="386" width="112" height="170" rx="20" fill="${c.paper}" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<rect x="1034" y="430" width="64" height="44" rx="10" fill="${c.accent}"/>`;
    svg += `<circle cx="1066" cy="516" r="12" fill="${c.ink}"/>`;
    svg += `<path d="M1052 386 C1052 356 1080 356 1080 386" fill="none" stroke="${c.ink}" stroke-width="3"/>`;
    svg += `<circle cx="660" cy="196" r="12" fill="${c.ink}"/><circle cx="1100" cy="196" r="7" fill="${c.accent}"/>`;
    svg += `<rect x="600" y="560" width="60" height="12" rx="6" fill="${c.ink}" opacity="0.45"/>`;
    return svg;
  },

  orbit(c) {
    let svg = `<circle cx="860" cy="350" r="236" fill="${c.paper}" opacity="0.6"/>`;
    svg += `<circle cx="860" cy="350" r="52" fill="${c.accent}"/>`;
    const orbits = [[230, 96, -24], [196, 82, 34], [160, 150, 70]];
    orbits.forEach(([rx, ry, rot], i) => {
      svg += `<ellipse cx="860" cy="350" rx="${rx}" ry="${ry}" fill="none" stroke="${c.ink}" stroke-width="2.5" opacity="${0.75 - i * 0.12}" transform="rotate(${rot} 860 350)"/>`;
    });
    const planets = [[618, 268, 16, 0], [1062, 250, 12, 34], [1010, 470, 18, -24], [760, 206, 9, 34]];
    planets.forEach(([x, y, r, rot]) => {
      const rad = (rot * Math.PI) / 180;
      void rad;
      svg += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.ink}"/><circle cx="${x + 4}" cy="${y - 4}" r="${r * 0.36}" fill="${c.bg}"/>`;
    });
    svg += `<path d="M660 520 C720 560 800 570 860 572" fill="none" stroke="${c.accent}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>`;
    svg += `<circle cx="660" cy="180" r="5" fill="${c.ink}"/><circle cx="1090" cy="170" r="4" fill="${c.accent}"/><circle cx="1110" cy="540" r="6" fill="${c.ink}"/>`;
    return svg;
  },
};

function coverSvg({ category, palette, motif, issue }) {
  const c = PALETTES[palette];
  const labelColor = c.ink;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" role="img" aria-label="Editorial illustration for ${category}">
  <rect width="1200" height="675" fill="${c.bg}"/>
  <circle cx="80" cy="620" r="150" fill="${c.soft}" opacity="0.35"/>
  <rect x="36" y="36" width="1128" height="603" rx="6" fill="none" stroke="${c.ink}" stroke-width="1.5" opacity="0.28"/>
  ${MOTIFS[motif](c)}
  <g font-family="${FONT_SANS}" fill="${labelColor}">
    <rect x="72" y="76" width="16" height="16" fill="${c.accent}"/>
    <text x="102" y="90" font-size="19" font-weight="700" letter-spacing="5">INKORA</text>
    <text x="72" y="130" font-size="13" font-weight="600" letter-spacing="2.4" opacity="0.78">${category.toUpperCase()}</text>
    <text x="72" y="596" font-size="15" font-weight="600" letter-spacing="2" opacity="0.72">ESSAY No. ${issue}</text>
  </g>
  <line x1="72" y1="566" x2="176" y2="566" stroke="${c.accent}" stroke-width="3"/>
</svg>
`;
}

function defaultCoverSvg() {
  const c = PALETTES.forest;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" role="img" aria-label="Inkora default cover">
  <rect width="1200" height="675" fill="${c.bg}"/>
  <circle cx="860" cy="340" r="236" fill="${c.paper}" opacity="0.7"/>
  <circle cx="860" cy="340" r="236" fill="none" stroke="${c.soft}" stroke-width="2"/>
  <path d="M760 470 C760 360 820 280 930 240 C930 360 880 440 760 470 Z" fill="${c.accent}"/>
  <path d="M760 470 C820 420 870 360 930 240" fill="none" stroke="${c.paper}" stroke-width="4" stroke-linecap="round"/>
  <path d="M760 470 L700 540" stroke="${c.ink}" stroke-width="6" stroke-linecap="round"/>
  <g font-family="${FONT_SANS}" fill="${c.ink}">
    <rect x="72" y="76" width="16" height="16" fill="${c.accent}"/>
    <text x="102" y="90" font-size="19" font-weight="700" letter-spacing="5">INKORA</text>
    <text x="72" y="130" font-size="13" font-weight="600" letter-spacing="2.4" opacity="0.78">IDEAS WORTH SHARING</text>
  </g>
  <text x="72" y="560" font-family="${FONT_SERIF}" font-size="58" font-weight="700" fill="${c.ink}">A story is taking shape.</text>
  <line x1="72" y1="592" x2="176" y2="592" stroke="${c.accent}" stroke-width="3"/>
</svg>
`;
}

function avatarSvg(initials, palette, { isDefault = false } = {}) {
  const c = PALETTES[palette];
  if (isDefault) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="Default Inkora avatar">
  <rect width="200" height="200" rx="100" fill="${c.soft}"/>
  <circle cx="100" cy="80" r="34" fill="${c.ink}"/>
  <path d="M42 176 C46 128 74 112 100 112 C126 112 154 128 158 176 Z" fill="${c.ink}"/>
  <path d="M100 112 L112 138 L100 164 L88 138 Z" fill="${c.accent}"/>
</svg>
`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="Portrait placeholder for ${initials}">
  <rect width="200" height="200" rx="100" fill="${c.bg}"/>
  <circle cx="100" cy="100" r="88" fill="${c.soft}" opacity="0.55"/>
  <circle cx="152" cy="54" r="24" fill="${c.accent}" opacity="0.9"/>
  <text x="100" y="122" text-anchor="middle" font-family="${FONT_SERIF}" font-size="76" font-weight="700" fill="${c.ink}">${initials}</text>
  <path d="M44 160 C70 142 130 142 156 160" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>
</svg>
`;
}

function main() {
  fs.mkdirSync(COVERS_DIR, { recursive: true });
  fs.mkdirSync(AVATARS_DIR, { recursive: true });

  for (const cover of COVERS) {
    fs.writeFileSync(path.join(COVERS_DIR, `${cover.file}.svg`), coverSvg(cover), 'utf8');
  }
  fs.writeFileSync(path.join(IMAGES_DIR, 'default-cover.svg'), defaultCoverSvg(), 'utf8');

  const avatars = [
    ['maya-iyer.svg', 'MI', 'forest'],
    ['arjun-mehta.svg', 'AM', 'slate'],
    ['lena-fischer.svg', 'LF', 'clay'],
    ['kofi-mensah.svg', 'KM', 'olive'],
  ];
  for (const [file, initials, palette] of avatars) {
    fs.writeFileSync(path.join(AVATARS_DIR, file), avatarSvg(initials, palette), 'utf8');
  }
  fs.writeFileSync(path.join(AVATARS_DIR, 'default.svg'), avatarSvg('', 'forest', { isDefault: true }), 'utf8');

  console.log(`Generated ${COVERS.length} covers, default cover and ${avatars.length + 1} avatars.`);
}

main();
