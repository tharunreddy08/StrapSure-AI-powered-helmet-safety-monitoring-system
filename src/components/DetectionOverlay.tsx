import {
  BoundingBox,
  ComplianceDecision,
  EvaluatedPerson,
  HELMET_LABELS,
  STRAP_LABELS,
} from '../types/strapsure';

interface DetectionOverlayProps {
  motorcycleBbox: BoundingBox | null;
  persons: EvaluatedPerson[];
  visible: boolean;
  showChinHighlight?: boolean;
}

const DECISION_COLOR: Record<ComplianceDecision, string> = {
  CORRECT: '#10B981',
  NOT_CORRECT: '#EF4444',
  CANNOT_TELL: '#F59E0B',
};

const DECISION_SHORT: Record<ComplianceDecision, string> = {
  CORRECT: 'CORRECT',
  NOT_CORRECT: 'NOT CORRECT',
  CANNOT_TELL: 'CANNOT TELL',
};

function toRect(b: BoundingBox) {
  return {
    x: b.xmin,
    y: b.ymin,
    w: Math.max(12, b.xmax - b.xmin),
    h: Math.max(12, b.ymax - b.ymin),
  };
}

export function DetectionOverlay({
  motorcycleBbox,
  persons,
  visible,
  showChinHighlight = true,
}: DetectionOverlayProps) {
  if (!visible) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0 w-full h-full"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      role="img"
      aria-label="Helmet and chin strap detection bounding boxes"
    >
      {/* Subtle motorcycle detection frame */}
      {motorcycleBbox && (() => {
        const r = toRect(motorcycleBbox);
        return (
          <g>
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              fill="rgba(59, 130, 246, 0.05)"
              stroke="#60A5FA"
              strokeWidth="2.5"
              strokeDasharray="10 6"
              rx="4"
            />
            <rect
              x={r.x}
              y={Math.max(4, r.y - 26)}
              width={148}
              height={24}
              fill="rgba(15, 23, 42, 0.88)"
              stroke="#3B82F6"
              strokeWidth="1.5"
              rx="3"
            />
            <text
              x={r.x + 8}
              y={Math.max(20, r.y - 10)}
              fill="#DBEAFE"
              fontSize="14"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              MOTORCYCLE
            </text>
          </g>
        );
      })()}

      {/* Per-person head/helmet & chin strap regions */}
      {persons.map((person, index) => {
        const head = toRect(person.headBbox);
        const chin = toRect(person.chinBbox);
        const color = DECISION_COLOR[person.decision];
        const roleTitle = person.role === 'driver' ? 'DRIVER' : 'PILLION';
        const labelLine1 = `${roleTitle} · ${HELMET_LABELS[person.helmetType].toUpperCase()}`;
        const labelLine2 = `STRAP: ${STRAP_LABELS[person.strapStatus]} (${Math.round(
          person.strapConfidence * 100
        )}%) · ${DECISION_SHORT[person.decision]}`;

        // Position header box carefully so driver and pillion labels don't overlap edges
        const boxWidth = 285;
        const labelX =
          person.role === 'pillion'
            ? Math.min(1000 - boxWidth - 8, Math.max(8, head.x + head.w - boxWidth))
            : Math.max(8, Math.min(1000 - boxWidth - 8, head.x));
        const labelY = head.y > 68 ? head.y - 54 - index * 0 : Math.min(930, head.y + head.h + 10);

        return (
          <g key={person.id}>
            {/* Head / Helmet bounding box */}
            <rect
              x={head.x}
              y={head.y}
              width={head.w}
              height={head.h}
              fill={`${color}12`}
              stroke={color}
              strokeWidth="3.5"
              rx="4"
            />

            {/* Corner reticles on head box */}
            <path
              d={`M ${head.x} ${head.y + 18} L ${head.x} ${head.y} L ${head.x + 18} ${head.y}`}
              fill="none"
              stroke={color}
              strokeWidth="6"
            />
            <path
              d={`M ${head.x + head.w - 18} ${head.y} L ${head.x + head.w} ${head.y} L ${head.x + head.w} ${head.y + 18}`}
              fill="none"
              stroke={color}
              strokeWidth="6"
            />

            {/* Highlighted Chin Strap Inspection Region */}
            {showChinHighlight && (
              <g>
                <rect
                  x={chin.x}
                  y={chin.y}
                  width={chin.w}
                  height={chin.h}
                  fill={`${color}26`}
                  stroke="#F8FAFC"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  rx="3"
                />
                <rect
                  x={chin.x}
                  y={Math.min(972, chin.y + chin.h + 4)}
                  width={92}
                  height={20}
                  fill="rgba(11, 17, 32, 0.92)"
                  stroke={color}
                  strokeWidth="1.5"
                  rx="2"
                />
                <text
                  x={chin.x + 6}
                  y={Math.min(986, chin.y + chin.h + 18)}
                  fill="#F8FAFC"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  CHIN ROI
                </text>
              </g>
            )}

            {/* Classification Header Tag */}
            <rect
              x={labelX}
              y={labelY}
              width={boxWidth}
              height={46}
              fill="rgba(11, 17, 32, 0.94)"
              stroke={color}
              strokeWidth="2"
              rx="4"
            />
            <text
              x={labelX + 10}
              y={labelY + 18}
              fill="#FFFFFF"
              fontSize="13.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
            >
              {labelLine1}
            </text>
            <text
              x={labelX + 10}
              y={labelY + 37}
              fill={color}
              fontSize="12.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
            >
              {labelLine2}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
