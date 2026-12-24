import { Link } from 'react-router-dom';
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="RanForma home">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <path fill="currentColor" d="M1 1h21c15 0 14 20 2 21l9 11H20L10 20v13H1z" />
        <path fill="var(--paper)" d="M10 10h12v4H10z" />
      </svg>
      RanForma
    </Link>
  );
}
export function Layers() {
  return (
    <svg
      viewBox="0 0 560 460"
      className="layers"
      role="img"
      aria-label="Exploded design system with color, type and grid layers"
    >
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".85" fill="#9a9488" />
        </pattern>
        <pattern id="grid" width="31" height="31" patternUnits="userSpaceOnUse">
          <path d="M31 0H0V31" fill="none" stroke="white" strokeWidth="1.6" />
        </pattern>
        <linearGradient id="red">
          <stop stopColor="#ff7742" />
          <stop offset="1" stopColor="#ff4723" />
        </linearGradient>
        <filter id="shade" x="-30%" y="-50%" width="160%" height="230%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
      </defs>
      <rect width="560" height="460" fill="url(#dots)" opacity=".45" />
      {[36, 524].map((x) =>
        [36, 424].map((y) => (
          <path key={x + y} d={`M${x - 6} ${y}h12m-6 -6v12`} stroke="currentColor" />
        )),
      )}
      <path
        d="M65 132v186M495 132v186M280 16v420"
        stroke="#252521"
        strokeDasharray="3 5"
        opacity=".7"
      />
      {['#344cd4', '#fffcf1', 'url(#red)'].map((fill, i) => (
        <g key={fill} transform={`translate(280 ${322 - i * 94})`}>
          <g transform="matrix(.86 .46 -.86 .46 0 20)">
            <rect
              x="-118"
              y="-118"
              width="246"
              height="246"
              rx="19"
              fill="#181521"
              opacity=".22"
              filter="url(#shade)"
            />
          </g>
          {[7, 0].map((d) => (
            <g key={d} transform={`matrix(.86 .46 -.86 .46 0 ${d})`}>
              <rect
                x="-124"
                y="-124"
                width="248"
                height="248"
                rx="18"
                fill={d ? ['#14216c', '#cbc6bb', '#c63816'][i] : fill}
                stroke="#1c1b19"
                strokeWidth="1.6"
              />
              {!d &&
                (i === 0 ? (
                  <rect x="-124" y="-124" width="248" height="248" rx="18" fill="url(#grid)" />
                ) : i === 1 ? (
                  <text
                    x="-107"
                    y="91"
                    fontFamily="Georgia,serif"
                    fontSize="123"
                    fontWeight="bold"
                    fill="#19191a"
                  >
                    Aa
                  </text>
                ) : (
                  Array.from({ length: 6 }, (_, j) => (
                    <rect
                      key={j}
                      x="-88"
                      y="-14"
                      width="176"
                      height="28"
                      transform={'rotate(' + j * 30 + ')'}
                      fill="#fff9e9"
                    />
                  ))
                ))}
            </g>
          ))}
        </g>
      ))}
      <g transform="translate(395 173) rotate(-13)">
        <path
          d="M0 0l9 54 12-16 15 24 11-7-15-24 20-3z"
          fill="#171715"
          stroke="white"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>
      <g transform="translate(430 226)">
        <rect width="98" height="31" rx="6" fill="#171715" />
        <circle cx="16" cy="15" r="6" fill="#ff5025" />
        <text x="29" y="20" fontSize="14" fill="white" fontFamily="monospace">
          #FF5025
        </text>
      </g>
    </svg>
  );
}
