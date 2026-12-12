/**
 * Binary Matrix Code Background (Zero-DOM GPU-Cached SVG Tile)
 * Renders the crisp monospace binary matrix pattern (0s and 1s) using
 * pre-encoded SVG background tiles + pure CSS radial gradients (0 blur filters,
 * 0 text DOM nodes) for locked 60-120fps theme transitions on phones, iPads & desktop.
 */
const MATRIX_ROWS = [
  "0 1 0 0 1 1 1 0 1 1 0 1 1 1 0 0 0 1 1 0 1 1 1 1",
  "1 0 0 0 0 0 1 0 0 1 0 0 1 0 1 1 1 0 0 0 1 1 1 0",
  "0 0 0 0 1 0 1 0 0 0 0 1 1 1 1 0 1 1 1 1 1 0 0 0",
  "1 1 1 1 0 0 1 0 0 1 0 0 1 0 0 1 0 0 1 0 0 1 0 0",
  "0 1 0 0 0 1 1 0 0 1 0 1 0 1 1 0 1 0 1 1 1 0 0 0",
  "0 0 0 1 1 1 1 1 0 1 0 1 0 0 0 0 1 0 1 0 1 0 0 1",
  "0 0 1 1 1 1 1 0 0 0 0 1 0 0 1 0 0 1 0 0 1 1 0 1",
  "1 1 1 1 0 1 1 0 0 1 1 1 1 1 0 1 1 0 1 0 1 1 1 1",
  "1 0 0 1 1 0 1 0 1 0 0 0 0 1 0 0 1 0 0 1 1 0 0 0",
  "0 1 0 0 1 0 0 0 1 1 1 1 0 1 0 1 1 0 1 1 0 1 0 0",
  "0 1 1 1 0 1 1 0 0 1 1 1 0 0 1 1 1 0 0 0 1 0 0 0",
  "1 0 1 0 0 0 0 0 0 1 1 0 1 0 0 1 1 0 1 1 1 1 0 1",
];

function buildMatrixTileUri(fillHex, opacities) {
  const rowHeight = 27;
  const tileW = 620;
  const tileH = MATRIX_ROWS.length * rowHeight;

  const lines = MATRIX_ROWS.map((row, idx) => {
    const op = opacities[idx % 3];
    const y = idx * rowHeight + 19;
    return `<text x="10" y="${y}" fill="${fillHex}" fill-opacity="${op}" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="14" font-weight="500" letter-spacing="5.5">${row}</text>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="${tileH}" viewBox="0 0 ${tileW} ${tileH}">${lines}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const LIGHT_TILE_BG = buildMatrixTileUri("#1e293b", ["0.20", "0.14", "0.10"]);
const DARK_TILE_BG = buildMatrixTileUri("#cbd5e1", ["0.34", "0.24", "0.17"]);

export default function MotionBackground() {
  return (
    <div
      className="portfolio-motion-bg fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* 1. Pre-cached Binary Matrix SVG Tiles (Light & Dark) — kept mounted via opacity
             so iOS Safari never evicts or re-decodes the SVG tile on theme switch */}
      <div
        className="absolute inset-0 opacity-90 dark:opacity-0"
        style={{
          backgroundImage: LIGHT_TILE_BG,
          backgroundRepeat: "repeat",
          backgroundPosition: "top center",
        }}
      />
      <div
        className="absolute inset-0 opacity-0 dark:opacity-90"
        style={{
          backgroundImage: DARK_TILE_BG,
          backgroundRepeat: "repeat",
          backgroundPosition: "top center",
        }}
      />

      {/* 2. Pure CSS Radial-Gradient Ambient Glows (0 Gaussian blur passes) */}
      <div
        className="absolute inset-0 opacity-100 dark:opacity-0"
        style={{
          background:
            "radial-gradient(620px circle at 8% 6%, rgba(125,211,252,0.22), transparent 62%), radial-gradient(520px circle at 92% 38%, rgba(252,211,77,0.16), transparent 62%), radial-gradient(640px circle at 32% 96%, rgba(165,180,252,0.18), transparent 64%), linear-gradient(180deg, transparent 0%, transparent 65%, rgba(248,250,252,0.62) 100%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100"
        style={{
          background:
            "radial-gradient(620px circle at 8% 6%, rgba(37,99,235,0.18), transparent 62%), radial-gradient(520px circle at 92% 38%, rgba(245,158,11,0.10), transparent 62%), radial-gradient(640px circle at 32% 96%, rgba(79,70,229,0.16), transparent 64%), linear-gradient(180deg, transparent 0%, transparent 62%, rgba(7,11,20,0.78) 100%)",
        }}
      />
    </div>
  );
}
