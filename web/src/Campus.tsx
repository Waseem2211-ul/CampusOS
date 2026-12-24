import { campusClock, useClock } from "./time";
// Layered vector landscape, drawn as scalable components for both layouts.
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
function Windows({
  x,
  y,
  n,
  step = 21,
}: {
  x: number;
  y: number;
  n: number;
  step?: number;
}) {
  return (
    <g>
      {range(n).map((i) => (
        <g key={i} transform={`translate(${x + i * step} ${y})`}>
          <path
            d="M0 18V5a5 5 0 0110 0v13"
            fill={(i + 3) % 4 === 0 ? "#604480" : "#ffbd83"}
          />
          <path d="M5 0v18m-5-12h10" stroke="#553979" strokeWidth="1.4" />
        </g>
      ))}
    </g>
  );
}
function Tree({ x, y, h, c }: { x: number; y: number; h: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${h / 100})`} fill={c}>
      <path d="M0 0C-20-2-9-60 0-100 10-65 22-3 0 0Z" />
      <path d="M0 -27v42" stroke={c} strokeWidth="3" />
    </g>
  );
}
function Wing({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path fill="#423078" d="M0 211h158v81H0z" />
      <path fill="#b55f94" d="M-5 210l24-22h120l22 22Z" />
      <path fill="#f5a582" d="M-5 210h166v5H-5z" />
      <Windows n={7} x={9} y={221} />
      <Windows n={7} x={9} y={252} />
      <path d="M0 245h158" stroke="#98609c" strokeWidth="3" />
    </g>
  );
}
export default function Campus() {
  const { phase, hour, minute } = campusClock(useClock());
  const night = phase === "night",
    day = phase === "morning" || phase === "afternoon";
  const palette = {
    morning: [
      "#5f5cc7",
      "#ec94a2",
      "#ffce97",
      "#ffdfae",
      "#ca8497",
      "#935e94",
      "#47398d",
    ],
    afternoon: [
      "#3b65c1",
      "#6cc8ed",
      "#c1edff",
      "#ffefd0",
      "#749ac9",
      "#5182ae",
      "#2349a4",
    ],
    evening: [
      "#4834b6",
      "#9664df",
      "#f59daf",
      "#ffcd85",
      "#a468b4",
      "#7651ad",
      "#39269d",
    ],
    night: [
      "#111237",
      "#222464",
      "#4d449f",
      "#856ccb",
      "#4c468f",
      "#393777",
      "#25206e",
    ],
  }[phase];
  const [sky, mid, haze, horizon, hills, near, base] = palette;
  const sunY = night ? 87 : phase === "afternoon" ? 79 : 145;

  return (
    <svg
      viewBox="0 0 720 320"
      className={"campus sky-" + phase}
      role="img"
      aria-label={"Campus clock tower · " + phase + " in India"}
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset=".39" stopColor={mid} />
          <stop offset=".68" stopColor={haze} />
          <stop offset=".86" stopColor={horizon} />
        </linearGradient>
        <linearGradient id="veil">
          <stop stopColor={base} />
          <stop offset=".44" stopColor={base} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor={night ? "#a3b6ff" : "#ffcc7b"} />
          <stop
            offset="1"
            stopColor={night ? "#7779ff" : "#ffb77b"}
            stopOpacity="0"
          />
        </radialGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H720V320H0z" />
      <circle cx="568" cy={sunY} r="154" fill="url(#halo)" />
      <circle
        cx="568"
        cy={sunY}
        r={night ? 39 : day ? 57 : 82}
        fill={night ? "#eff5ff" : day ? "#fff4c4" : "#ffdd9d"}
      />
      {night && (
        <g fill="#d2d8fa">
          <circle cx="554" cy="80" r="7" />
          <circle cx="576" cy="103" r="5" />
          <circle cx="568" cy="93" r="3" />
        </g>
      )}
      {!day &&
        range(night ? 62 : 27).map((i) => (
          <circle
            key={i}
            cx={(i * 97) % 714}
            cy={12 + ((i * i * 37) % 108)}
            r={i % 3 === 1 ? 1.45 : 0.85}
            fill="#fff1e9"
            className="star"
            style={{ animationDelay: -(i % 7) + "s" }}
          />
        ))}
      <g
        className="clouds"
        fill={day ? "#fffdf6" : "#ffddce"}
        opacity={night ? ".12" : ".52"}
      >
        <path d="M226 137q12-12 43-11 21-27 48-8 24-5 44 12l53 7Z" />
        <path d="M491 116q22-8 47-8 21-22 53-15 11-15 43 9l42 11Z" />
        <path d="M329 70l46-9 17 3 39 6Z" />
      </g>
      <g
        className="birds"
        opacity={night ? 0 : 1}
        fill="none"
        stroke="#38216e"
        strokeWidth="2.3"
        strokeLinecap="round"
      >
        {[
          [365, 121],
          [385, 100],
          [608, 147],
          [628, 136],
        ].map(([x, y]) => (
          <path key={x} d={`M${x} ${y}q6 0 10 4 2-6 10-8`} />
        ))}
      </g>
      <path
        fill={hills}
        d="M0 193Q122 129 263 204T500 195Q630 180 720 148V320H0Z"
      />
      <path
        fill={near}
        d="M0 191Q150 185 251 232T506 229Q621 169 720 198V320H0Z"
      />
      {range(30).map((i) => (
        <Tree key={i} x={i * 25} y={276} h={50 + ((i * 67) % 70)} c="#674199" />
      ))}
      <Wing x={276} />
      <Wing x={479} />
      <path d="M426 201V95h60v106" fill="#d67596" />
      <path d="M461 95h25v106h-25" fill="#593486" />
      <path fill="#392567" d="M419 103l37-51 37 51Z" />
      <path d="M419 103h74v5h-74z" fill="#ffc087" />
      <path d="M456 61V26" stroke="#302361" strokeWidth="2" />
      <path fill="#ff9b79" d="M457 26q11-4 24 3l-24 7Z" />
      <circle cx="455" cy="133" r="19" fill="#362669" />
      <circle cx="455" cy="133" r="15" fill="#ffcf8c" />
      <path
        d="M455 133v-11"
        transform={`rotate(${minute * 6} 455 133)`}
        fill="none"
        stroke="#352865"
        strokeWidth="2.5"
      />
      <path
        d="M455 133v-8"
        transform={`rotate(${(hour % 12) * 30 + minute * 0.5} 455 133)`}
        stroke="#372867"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M420 156h73v6h-73z" fill="#ffb488" />
      <Windows x={431} y={167} n={3} step={19} />
      <path d="M373 210l82-40 82 40v79H373z" fill="#b7628e" />
      <path d="M365 209l90-44 90 44z" fill="#f5a584" />
      <path d="M381 205l74-34 74 34z" fill="#673f87" />
      <circle cx="455" cy="191" r="7" fill="#ffc28c" />
      <path fill="#3c286b" d="M380 216h150v62H380z" />
      <path fill="#ef916e" d="M435 278v-31a20 20 0 0140 0v31z" />
      {range(6).map((i) => (
        <g
          key={i}
          transform={`translate(${381 + (i > 2 ? i * 23 + 23 : i * 23)} 214)`}
        >
          <path fill="#f4a58b" d="M0 0h11v65H0z" />
          <path fill="#ac628f" d="M7 0h6v65H7z" />
          <path fill="#ffd199" d="M-2 0h17v5H-2z" />
        </g>
      ))}
      <path
        stroke="#feba98"
        strokeWidth="5"
        d="M371 213h168m-166 65h164m-169 7h174"
      />
      <path fill="#312064" d="M0 275Q180 234 304 274T720 265V320H0z" />
      <path d="M397 291h117l53 29H335Z" fill="#664492" />
      <path d="M386 297h137m-158 11h180" stroke="#955885" strokeWidth="3" />
      {[177, 248, 286, 320, 352, 562, 601, 643, 674, 701].map((x, i) => (
        <Tree
          key={x}
          x={x}
          y={298}
          h={72 + ((i * 53) % 91)}
          c={i % 2 ? "#352065" : "#251954"}
        />
      ))}
      <path
        fill="#211749"
        d="M0 292q160-37 286 1l85 27H0Zm556 28q98-63 164-56v56Z"
      />
      <path fill="url(#veil)" d="M0 0h720v320H0Z" />
    </svg>
  );
}
