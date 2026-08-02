import type { SceneId } from "@/lib/types";

/**
 * Venue imagery, drawn rather than photographed.
 *
 * Real photography would mean either licensed stock or hotlinking a third-party
 * image host — both are liabilities for a product that lists other people's
 * businesses. These are illustrations of each space type, seeded by the venue's
 * accent colours so no two venues look identical. When venues start supplying
 * their own photos, this component becomes the fallback for the ones that
 * haven't yet.
 */
export function VenueScene({
  scene,
  hue,
  uid,
  className = "",
  alt,
}: {
  scene: SceneId;
  hue: [string, string];
  /** Unique per instance — SVG gradient ids are global */
  uid: string;
  className?: string;
  alt?: string;
}) {
  const [a, b] = hue;
  const id = (n: string) => `${uid}-${n}`;

  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role={alt ? "img" : "presentation"}
      aria-hidden={alt ? undefined : true}
    >
      {alt ? <title>{alt}</title> : null}
      <defs>
        <linearGradient id={id("accent")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={a} />
          <stop offset="100%" stopColor={b} />
        </linearGradient>
        <linearGradient id={id("nightSky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#060d18" />
          <stop offset="60%" stopColor="#0d1c2e" />
          <stop offset="100%" stopColor="#16324a" />
        </linearGradient>
        <linearGradient id={id("duskSky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b2a52" />
          <stop offset="45%" stopColor="#7c4a6a" />
          <stop offset="80%" stopColor="#e0834f" />
          <stop offset="100%" stopColor="#f6b56b" />
        </linearGradient>
        <linearGradient id={id("daySky")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4fa3e3" />
          <stop offset="70%" stopColor="#a9d8f3" />
          <stop offset="100%" stopColor="#e6f2f7" />
        </linearGradient>
        <linearGradient id={id("turf")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c6b3f" />
          <stop offset="100%" stopColor="#0d3d24" />
        </linearGradient>
        <linearGradient id={id("turfDay")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3f9e5c" />
          <stop offset="100%" stopColor="#1f6b3c" />
        </linearGradient>
        <linearGradient id={id("timber")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c98b4b" />
          <stop offset="100%" stopColor="#8a5525" />
        </linearGradient>
        <linearGradient id={id("acrylic")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2b6ea8" />
          <stop offset="100%" stopColor="#14405f" />
        </linearGradient>
        <linearGradient id={id("sand")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8c89a" />
          <stop offset="100%" stopColor="#c69a63" />
        </linearGradient>
        <radialGradient id={id("flood")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8e1" stopOpacity="0.85" />
          <stop offset="55%" stopColor={a} stopOpacity="0.18" />
          <stop offset="100%" stopColor={a} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("glass")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      {SCENES[scene]({ id, a, b })}

      {/* Unifying grade so every scene sits in the same visual family */}
      <rect width="800" height="450" fill={`url(#${id("accent")})`} opacity="0.1" />
      <rect width="800" height="450" fill="url(#__none)" opacity="0" />
    </svg>
  );
}

type Ctx = { id: (n: string) => string; a: string; b: string };

/** Converging touchline markers give every ground-level scene its depth. */
function PerspectiveLines({ id, opacity = 0.16 }: { id: (n: string) => string; opacity?: number }) {
  return (
    <g stroke="#ffffff" strokeOpacity={opacity} strokeWidth="1.5" fill="none">
      {[-320, -180, -70, 70, 180, 320].map((dx) => (
        <line key={dx} x1={400 + dx * 2.2} y1="450" x2={400 + dx * 0.28} y2="212" />
      ))}
    </g>
  );
}

function Floodlights({ id, y = 150 }: { id: (n: string) => string; y?: number }) {
  return (
    <g>
      {[120, 330, 470, 680].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx="130" ry="95" fill={`url(#${id("flood")})`} />
          <rect x={x - 3} y={y} width="6" height="70" fill="#0a0f14" opacity="0.75" />
          <rect x={x - 22} y={y - 12} width="44" height="12" rx="3" fill="#0a0f14" opacity="0.85" />
          <circle cx={x} cy={y - 6} r="5" fill="#fff6d8" />
        </g>
      ))}
    </g>
  );
}

function CityLine({ color = "#0a121c", y = 212 }: { color?: string; y?: number }) {
  const towers = [
    [30, 70], [70, 110], [118, 55], [156, 140], [206, 90], [250, 165],
    [300, 60], [520, 120], [566, 75], [606, 150], [660, 95], [706, 130], [756, 65],
  ];
  return (
    <g fill={color} opacity="0.9">
      {towers.map(([x, h], i) => (
        <rect key={i} x={x} y={y - h} width={i % 3 === 0 ? 34 : 26} height={h} rx="2" />
      ))}
    </g>
  );
}

function Goal({ x = 400, y = 232, w = 150, h = 52 }: { x?: number; y?: number; w?: number; h?: number }) {
  return (
    <g stroke="#f2f6f4" strokeWidth="3" fill="none" strokeOpacity="0.92">
      <path d={`M${x - w / 2} ${y + h} L${x - w / 2} ${y} L${x + w / 2} ${y} L${x + w / 2} ${y + h}`} />
      <g strokeWidth="0.8" strokeOpacity="0.4">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={x - w / 2 + (i * w) / 8} y1={y} x2={x - w / 2 + (i * w) / 8} y2={y + h} />
        ))}
        {Array.from({ length: 4 }, (_, i) => (
          <line key={i} x1={x - w / 2} y1={y + (i * h) / 3} x2={x + w / 2} y2={y + (i * h) / 3} />
        ))}
      </g>
    </g>
  );
}

function Hoop({ x = 400, y = 150 }: { x?: number; y?: number }) {
  return (
    <g>
      <rect x={x - 62} y={y} width="124" height="80" rx="4" fill="#ffffff" fillOpacity="0.9" stroke="#0d1b12" strokeWidth="3" />
      <rect x={x - 24} y={y + 26} width="48" height="38" fill="none" stroke="#c8412c" strokeWidth="3.5" />
      <ellipse cx={x} cy={y + 84} rx="24" ry="6" fill="none" stroke="#e2622f" strokeWidth="5" />
      <path
        d={`M${x - 22} ${y + 86} L${x - 14} ${y + 116} L${x + 14} ${y + 116} L${x + 22} ${y + 86}`}
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.75"
        strokeWidth="1.4"
      />
      <rect x={x - 5} y={y - 60} width="10" height="62" fill="#16232b" />
    </g>
  );
}

function Net({ y = 250, height = 70, span = 640 }: { y?: number; height?: number; span?: number }) {
  const x = 400 - span / 2;
  return (
    <g>
      <rect x={x} y={y} width={span} height={height} fill="#ffffff" fillOpacity="0.08" />
      <g stroke="#ffffff" strokeOpacity="0.42" strokeWidth="1">
        {Array.from({ length: 25 }, (_, i) => (
          <line key={i} x1={x + (i * span) / 24} y1={y} x2={x + (i * span) / 24} y2={y + height} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={x} y1={y + (i * height) / 5} x2={x + span} y2={y + (i * height) / 5} />
        ))}
      </g>
      <rect x={x} y={y - 8} width={span} height="9" fill="#f2f6f4" fillOpacity="0.92" />
      <rect x={x - 8} y={y - 10} width="10" height={height + 14} fill="#20303a" />
      <rect x={x + span - 2} y={y - 10} width="10" height={height + 14} fill="#20303a" />
    </g>
  );
}

const SCENES: Record<SceneId, (ctx: Ctx) => React.ReactNode> = {
  "turf-night": ({ id }) => (
    <>
      <rect width="800" height="230" fill={`url(#${id("nightSky")})`} />
      <CityLine y={230} />
      <Floodlights id={id} y={128} />
      <path d="M0 450 L800 450 L800 212 L0 212 Z" fill={`url(#${id("turf")})`} />
      <PerspectiveLines id={id} />
      <ellipse cx="400" cy="352" rx="118" ry="42" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2.5" />
      <line x1="0" y1="352" x2="800" y2="352" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="2.5" />
      <Goal />
      <rect y="212" width="800" height="46" fill="#000" opacity="0.22" />
    </>
  ),

  "turf-day": ({ id }) => (
    <>
      <rect width="800" height="230" fill={`url(#${id("daySky")})`} />
      <circle cx="640" cy="78" r="46" fill="#fff6d8" opacity="0.9" />
      {/* Palms along the far touchline */}
      <g fill="#14361f" opacity="0.85">
        {[70, 150, 690, 760].map((x) => (
          <g key={x}>
            <rect x={x - 3} y="150" width="6" height="70" />
            <path d={`M${x} 152 q-34 -18 -46 4 q26 -10 46 6 Z`} />
            <path d={`M${x} 152 q34 -18 46 4 q-26 -10 -46 6 Z`} />
            <path d={`M${x} 148 q-10 -30 12 -38 q-6 24 -12 40 Z`} />
          </g>
        ))}
      </g>
      <CityLine color="#7d9bb0" y={222} />
      <path d="M0 450 L800 450 L800 212 L0 212 Z" fill={`url(#${id("turfDay")})`} />
      <PerspectiveLines id={id} opacity={0.22} />
      <ellipse cx="400" cy="352" rx="118" ry="42" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2.5" />
      <line x1="0" y1="352" x2="800" y2="352" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="2.5" />
      <Goal />
    </>
  ),

  "indoor-pitch": ({ id, a }) => (
    <>
      <rect width="800" height="450" fill="#101a20" />
      {/* Roof structure */}
      <rect width="800" height="150" fill="#16232b" />
      <g stroke="#243642" strokeWidth="5" fill="none">
        {[30, 74, 118].map((y) => (
          <line key={y} x1="0" y1={y} x2="800" y2={y} />
        ))}
      </g>
      <g>
        {[110, 270, 430, 590, 730].map((x) => (
          <g key={x}>
            <rect x={x - 26} y="44" width="52" height="12" rx="3" fill="#f5f7d8" opacity="0.95" />
            <ellipse cx={x} cy="120" rx="86" ry="72" fill={`url(#${id("flood")})`} />
          </g>
        ))}
      </g>
      {/* Perimeter glass */}
      <rect x="0" y="150" width="800" height="70" fill={`url(#${id("glass")})`} />
      <g stroke="#3d5361" strokeWidth="3">
        {[0, 160, 320, 480, 640, 800].map((x) => (
          <line key={x} x1={x} y1="150" x2={x} y2="220" />
        ))}
        <line x1="0" y1="220" x2="800" y2="220" strokeWidth="5" />
      </g>
      <path d="M0 450 L800 450 L800 220 L0 220 Z" fill={`url(#${id("turf")})`} />
      <PerspectiveLines id={id} opacity={0.2} />
      <ellipse cx="400" cy="356" rx="104" ry="38" fill="none" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="2.5" />
      <Goal y={240} h={46} w={132} />
      <rect y="220" width="800" height="34" fill={a} opacity="0.08" />
    </>
  ),

  "court-indoor": ({ id }) => (
    <>
      <rect width="800" height="450" fill="#0e1519" />
      <rect width="800" height="120" fill="#131f26" />
      <g>
        {[130, 300, 500, 670].map((x) => (
          <g key={x}>
            <rect x={x - 30} y="34" width="60" height="10" rx="3" fill="#fdfbe6" opacity="0.9" />
            <ellipse cx={x} cy="110" rx="92" ry="66" fill={`url(#${id("flood")})`} />
          </g>
        ))}
      </g>
      {/* Seating tiers behind the baseline */}
      <g>
        <rect y="120" width="800" height="86" fill="#1a2830" />
        {[132, 156, 180].map((y, r) => (
          <g key={y}>
            {Array.from({ length: 26 }, (_, i) => (
              <rect
                key={i}
                x={8 + i * 31}
                y={y}
                width="22"
                height="16"
                rx="3"
                fill={r % 2 ? "#28414f" : "#31505f"}
              />
            ))}
          </g>
        ))}
      </g>
      <Hoop x={400} y={116} />
      <path d="M0 450 L800 450 L800 206 L0 206 Z" fill={`url(#${id("timber")})`} />
      {/* Court markings in perspective */}
      <g stroke="#f3f6f2" strokeOpacity="0.75" strokeWidth="3" fill="none">
        <path d="M118 450 L318 214 L482 214 L682 450" />
        <path d="M250 450 L352 214 L448 214 L550 450" />
        <path d="M400 214 m-58 62 a58 30 0 0 0 116 0" />
        <line x1="0" y1="330" x2="800" y2="330" strokeOpacity="0.35" />
      </g>
      <rect y="206" width="800" height="30" fill="#000" opacity="0.2" />
    </>
  ),

  "court-rooftop": ({ id }) => (
    <>
      <rect width="800" height="240" fill={`url(#${id("duskSky")})`} />
      <circle cx="150" cy="182" r="34" fill="#ffe3a8" opacity="0.9" />
      <CityLine color="#2a2340" y={240} />
      {/* Perimeter fencing */}
      <g stroke="#2c3b45" strokeOpacity="0.6" strokeWidth="1.2">
        {Array.from({ length: 40 }, (_, i) => (
          <line key={i} x1={i * 21} y1="150" x2={i * 21} y2="248" />
        ))}
        {[160, 190, 220].map((y) => (
          <line key={y} x1="0" y1={y} x2="800" y2={y} />
        ))}
      </g>
      <Hoop x={400} y={122} />
      <path d="M0 450 L800 450 L800 248 L0 248 Z" fill={`url(#${id("acrylic")})`} />
      <g stroke="#f3f6f2" strokeOpacity="0.7" strokeWidth="3" fill="none">
        <path d="M110 450 L320 252 L480 252 L690 450" />
        <path d="M256 450 L354 252 L446 252 L544 450" />
        <line x1="0" y1="356" x2="800" y2="356" strokeOpacity="0.4" />
      </g>
    </>
  ),

  "padel-glass": ({ id, a }) => (
    <>
      <rect width="800" height="250" fill={`url(#${id("duskSky")})`} />
      <CityLine color="#241f38" y={250} />
      <path d="M0 450 L800 450 L800 236 L0 236 Z" fill={`url(#${id("acrylic")})`} />
      {/* Glass box */}
      <rect x="52" y="96" width="696" height="200" fill={`url(#${id("glass")})`} />
      <g stroke="#93a7b3" strokeWidth="4" fill="none" strokeOpacity="0.85">
        <rect x="52" y="96" width="696" height="200" />
        <line x1="284" y1="96" x2="284" y2="296" />
        <line x1="516" y1="96" x2="516" y2="296" />
        <line x1="52" y1="196" x2="748" y2="196" strokeWidth="2.5" strokeOpacity="0.5" />
      </g>
      {/* Mesh sides */}
      <g stroke="#7f939f" strokeOpacity="0.45" strokeWidth="1">
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={52 + i * 20} y1="96" x2={52 + i * 20} y2="296" />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={520 + i * 20} y1="96" x2={520 + i * 20} y2="296" />
        ))}
      </g>
      <Net y={252} height={62} span={520} />
      <g stroke="#f3f6f2" strokeOpacity="0.72" strokeWidth="3" fill="none">
        <path d="M96 450 L286 300 L514 300 L704 450" />
        <line x1="0" y1="384" x2="800" y2="384" strokeOpacity="0.4" />
      </g>
      <rect y="236" width="800" height="24" fill={a} opacity="0.1" />
    </>
  ),

  "cricket-net": ({ id }) => (
    <>
      <rect width="800" height="220" fill={`url(#${id("nightSky")})`} />
      <Floodlights id={id} y={112} />
      <path d="M0 450 L800 450 L800 206 L0 206 Z" fill={`url(#${id("turf")})`} />
      {/* Three receding practice lanes */}
      {[
        { x: 130, w: 190, y: 214, h: 210 },
        { x: 330, w: 190, y: 214, h: 210 },
        { x: 530, w: 190, y: 214, h: 210 },
      ].map((lane, i) => (
        <g key={i}>
          <path
            d={`M${lane.x} 450 L${lane.x + 46} ${lane.y} L${lane.x + lane.w - 46} ${lane.y} L${lane.x + lane.w} 450 Z`}
            fill="#c8b48a"
            opacity="0.28"
          />
          <g stroke="#dfe8e3" strokeOpacity="0.4" strokeWidth="1.1" fill="none">
            <path d={`M${lane.x} 450 L${lane.x + 46} ${lane.y}`} strokeWidth="3" strokeOpacity="0.65" />
            <path d={`M${lane.x + lane.w} 450 L${lane.x + lane.w - 46} ${lane.y}`} strokeWidth="3" strokeOpacity="0.65" />
            {Array.from({ length: 7 }, (_, k) => {
              const t = (k + 1) / 8;
              const y = 450 - t * (450 - lane.y);
              const l = lane.x + t * 46;
              const r = lane.x + lane.w - t * 46;
              return <line key={k} x1={l} y1={y} x2={r} y2={y} />;
            })}
          </g>
          {/* Stumps at the far end */}
          <g stroke="#f3efe2" strokeWidth="2.6" strokeOpacity="0.95">
            <line x1={lane.x + 88} y1={lane.y + 4} x2={lane.x + 88} y2={lane.y + 34} />
            <line x1={lane.x + 95} y1={lane.y + 4} x2={lane.x + 95} y2={lane.y + 34} />
            <line x1={lane.x + 102} y1={lane.y + 4} x2={lane.x + 102} y2={lane.y + 34} />
            <line x1={lane.x + 85} y1={lane.y + 4} x2={lane.x + 105} y2={lane.y + 4} strokeWidth="2" />
          </g>
        </g>
      ))}
      <rect y="206" width="800" height="30" fill="#000" opacity="0.25" />
    </>
  ),

  beach: ({ id }) => (
    <>
      <rect width="800" height="212" fill={`url(#${id("duskSky")})`} />
      <circle cx="608" cy="168" r="40" fill="#fff0c4" opacity="0.95" />
      {/* Sea */}
      <rect y="196" width="800" height="58" fill="#1d6f86" />
      <g stroke="#bfe6ef" strokeOpacity="0.5" strokeWidth="2">
        {[210, 224, 238].map((y) => (
          <line key={y} x1="0" y1={y} x2="800" y2={y} strokeDasharray="26 20" />
        ))}
      </g>
      <path d="M0 450 L800 450 L800 250 L0 250 Z" fill={`url(#${id("sand")})`} />
      {/* Court outline pegged into the sand */}
      <g stroke="#e8563f" strokeOpacity="0.8" strokeWidth="3" fill="none">
        <path d="M104 450 L296 268 L504 268 L696 450 Z" />
      </g>
      <Net y={214} height={56} span={430} />
      <g fill="#b8894f" opacity="0.45">
        <ellipse cx="120" cy="410" rx="46" ry="10" />
        <ellipse cx="690" cy="386" rx="38" ry="8" />
      </g>
    </>
  ),

  aerial: ({ id, a, b }) => (
    <>
      <rect width="800" height="450" fill="#0f2018" />
      <rect width="800" height="450" fill={`url(#${id("turf")})`} opacity="0.55" />
      {/* Four courts laid out from above */}
      {[
        { x: 60, y: 54 },
        { x: 430, y: 54 },
        { x: 60, y: 244 },
        { x: 430, y: 244 },
      ].map((c, i) => (
        <g key={i}>
          <rect
            x={c.x}
            y={c.y}
            width="310"
            height="152"
            rx="6"
            fill={i % 2 ? "#1d5f8a" : "#1c6b3f"}
            stroke="#ffffff"
            strokeOpacity="0.5"
            strokeWidth="3"
          />
          <line
            x1={c.x + 155}
            y1={c.y}
            x2={c.x + 155}
            y2={c.y + 152}
            stroke="#ffffff"
            strokeOpacity="0.5"
            strokeWidth="2.5"
          />
          <circle cx={c.x + 155} cy={c.y + 76} r="30" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2.5" />
        </g>
      ))}
      {/* Paths and planting between them */}
      <g fill="#d8cfae" opacity="0.5">
        <rect x="0" y="212" width="800" height="20" />
        <rect x="386" y="0" width="20" height="450" />
      </g>
      <g fill="#1f7a44" opacity="0.75">
        {[[24, 24], [770, 40], [30, 420], [764, 410], [396, 226]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="18" />
        ))}
      </g>
      <rect width="800" height="450" fill={b} opacity="0.06" />
      <rect width="800" height="450" fill={a} opacity="0.05" />
    </>
  ),
};
