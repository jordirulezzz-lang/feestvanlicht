/* ============================================================
   FEEST VAN LICHT — UI componenten
   ============================================================ */
const { useState, useMemo, useEffect, useRef } = React;

/* ---------- icons (inline, stroke = currentColor) ---------- */
function Icon({ name, size = 22 }) {
  const p = {
    width: size, height: size, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round",
  };
  const paths = {
    cal: <><rect x="3" y="4.5" width="18" height="17" rx="3" /><path d="M3 9h18M8 2.5v4M16 2.5v4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5V12l3 2" /></>,
    pin: <><path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z" /><circle cx="12" cy="10" r="2.6" /></>,
    spark: <><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /></>,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    back: <path d="M19 12H5M11 18l-6-6 6-6" />,
    check: <path d="M20 6 9 17l-5-5" />,
    mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
    ticket: <><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2 2 2 0 0 0 0 4 2 2 0 0 1-2 2H5a2 2 0 0 1-2-2 2 2 0 0 0 0-4Z" /><path d="M15 6v12" strokeDasharray="2 3" /></>,
    download: <><path d="M12 3v12M7 11l5 4 5-4" /><path d="M5 21h14" /></>,
    heart: <path d="M12 20s-7-4.6-7-9.5A3.8 3.8 0 0 1 12 7a3.8 3.8 0 0 1 7-1.5C19 11 12 20 12 20Z" />,
  };
  return <svg {...p}>{paths[name]}</svg>;
}

/* ---------- deterministic QR-style code ---------- */
function QRCode({ seed = "FVL", size = 25 }) {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; };
    const g = Array.from({ length: size }, () => Array(size).fill(0));
    const finder = (r, c) => {
      for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) {
        const rr = r + i, cc = c + j; if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const edge = i === 0 || i === 6 || j === 0 || j === 6;
        const core = i >= 2 && i <= 4 && j >= 2 && j <= 4;
        g[rr][cc] = (i >= 0 && i <= 6 && j >= 0 && j <= 6 && (edge || core)) ? 1 : 0;
        if (i < 0 || j < 0 || i > 6 || j > 6) g[rr][cc] = 0;
      }
    };
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const inFinder = (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      if (!inFinder) g[r][c] = rnd() > 0.52 ? 1 : 0;
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    return g;
  }, [seed, size]);
  const m = 100 / size;
  return (
    <svg viewBox="0 0 100 100" shapeRendering="crispEdges">
      <rect width="100" height="100" fill="#fff" />
      {cells.map((row, r) => row.map((v, c) => v ? (
        <rect key={r + "-" + c} x={c * m} y={r * m} width={m * 1.02} height={m * 1.02} fill="#0a0a0a" rx={m * 0.18} />
      ) : null))}
    </svg>
  );
}

/* ---------- validation ---------- */
const validators = {
  name: (v) => !v.trim() ? "Vul je naam in." : v.trim().length < 2 ? "Dat lijkt wat kort." : "",
  email: (v) => !v.trim() ? "Vul je e-mailadres in." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "Controleer je e-mailadres." : "",
  city: (v) => !v.trim() ? "Vul je woonplaats in." : v.trim().length < 2 ? "Dat lijkt wat kort." : "",
};

/* ---------- field ---------- */
function Field({ label, name, value, onChange, error, type = "text", placeholder, icon, autoFocus }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label} <span className="req">*</span></label>
      <input
        id={name} name={name} type={type} value={value} placeholder={placeholder}
        autoFocus={autoFocus} autoComplete={name === "email" ? "email" : name === "name" ? "name" : name === "city" ? "address-level2" : "off"}
        className={"input" + (error ? " err" : "")}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? <div className="err-msg"><Icon name="spark" size={14} />{error}</div> : null}
    </div>
  );
}

/* ---------- ticket stepper ---------- */
function Stepper({ value, onChange, min = 1, max = 12, unitOne = "kaart", unitMany = "kaarten" }) {
  return (
    <div className="stepper" role="group" aria-label="Aantal">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Minder">–</button>
      <div className="count">{value}<small>{value === 1 ? unitOne : unitMany}</small></div>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Meer">+</button>
    </div>
  );
}

Object.assign(window, { Icon, QRCode, Field, Stepper, validators });
