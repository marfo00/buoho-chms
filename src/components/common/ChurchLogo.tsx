import React from 'react';

interface ChurchLogoProps {
  size?: number | string;
  className?: string;
  showText?: boolean;
}

export const ChurchLogo: React.FC<ChurchLogoProps> = ({
  size = 48,
  className = '',
  showText = false,
}) => {
  return (
    <div className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm select-none"
      >
        {/* Outer Yellow Gold Circle Background */}
        <circle cx="250" cy="250" r="242" fill="#F8C300" stroke="#0B1B4F" strokeWidth="8" />

        {/* Outer Text Path for THE CHURCH OF PENTECOST */}
        <defs>
          <path
            id="textArcTop"
            d="M 75,250 A 175,175 0 0,1 425,250"
            fill="none"
          />
          <path
            id="ribbonArcBottom"
            d="M 68,320 A 185,185 0 0,0 432,320 L 415,445 A 242,242 0 0,1 85,445 Z"
          />
        </defs>

        {/* Curved Text: THE CHURCH OF PENTECOST */}
        <text
          fill="#0B1B4F"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="41"
          fontWeight="900"
          letterSpacing="4"
        >
          <textPath href="#textArcTop" startOffset="50%" textAnchor="middle">
            THE CHURCH OF PENTECOST
          </textPath>
        </text>

        {/* Concentric Navy Blue and White Rings */}
        <circle cx="250" cy="250" r="172" fill="#FFFFFF" stroke="#0B1B4F" strokeWidth="8" />
        <circle cx="250" cy="250" r="160" fill="none" stroke="#0B1B4F" strokeWidth="4" />
        <circle cx="250" cy="250" r="148" fill="none" stroke="#0B1B4F" strokeWidth="6" />
        <circle cx="250" cy="250" r="134" fill="#FFFFFF" stroke="#0B1B4F" strokeWidth="4" />

        {/* Red Sunburst behind Dove */}
        <g transform="translate(250, 180)">
          {/* 24 Rays of Sunburst */}
          {Array.from({ length: 24 }).map((_, i) => (
            <line
              key={i}
              x1="0"
              y1="-28"
              x2="0"
              y2="-42"
              stroke="#D32F2F"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${i * 15})`}
            />
          ))}
          {/* Central sunburst inner circle */}
          <circle cx="0" cy="0" r="26" fill="#D32F2F" />

          {/* White Holy Spirit Dove */}
          <path
            d="M 0,-14 C -4,-14 -12,-8 -12,2 C -12,8 -6,14 -1,18 L 0,20 L 1,18 C 6,14 12,8 12,2 C 12,-8 4,-14 0,-14 Z"
            fill="#FFFFFF"
          />
          <path
            d="M -16,4 C -10,0 -4,0 0,-6 C 4,0 10,0 16,4 C 11,8 6,10 0,6 C -6,10 -11,8 -16,4 Z"
            fill="#FFFFFF"
          />
        </g>

        {/* Stylized World Map in Royal Navy */}
        <g fill="#0B1B4F">
          {/* Americas */}
          <path d="M 160,250 C 150,230 165,220 180,225 C 190,230 195,245 185,260 C 175,275 185,290 195,305 C 190,315 175,310 170,295 C 165,280 155,270 160,250 Z" />
          <path d="M 195,285 C 205,295 210,315 200,325 C 190,335 180,320 185,305 Z" />

          {/* Europe & Africa */}
          <path d="M 235,235 C 245,230 255,235 250,245 C 240,250 235,260 245,270 C 255,280 260,300 250,315 C 240,325 230,310 225,295 C 220,275 225,255 235,235 Z" />

          {/* Asia & Australia */}
          <path d="M 265,230 C 280,225 310,235 320,250 C 325,265 315,275 305,270 C 290,265 280,275 275,265 C 270,255 260,245 265,230 Z" />
          <path d="M 305,295 C 315,290 325,300 320,310 C 315,315 305,310 305,295 Z" />
        </g>

        {/* Bottom Banner Curved Ribbon: BUOHO CENTRAL */}
        <path
          d="M 58,328 C 85,415 160,478 250,478 C 340,478 415,415 442,328 C 390,365 325,388 250,388 C 175,388 110,365 58,328 Z"
          fill="#0B1B4F"
        />

        {/* Curved Text Path for BUOHO CENTRAL */}
        <defs>
          <path
            id="textArcBottom"
            d="M 90,360 A 210,210 0 0,0 410,360"
            fill="none"
          />
        </defs>

        <text
          fill="#FFFFFF"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="36"
          fontWeight="900"
          letterSpacing="4"
        >
          <textPath href="#textArcBottom" startOffset="50%" textAnchor="middle">
            • BUOHO CENTRAL •
          </textPath>
        </text>

        {/* Accent gold stars / dots */}
        <circle cx="100" cy="358" r="9" fill="#F8C300" />
        <circle cx="400" cy="358" r="9" fill="#F8C300" />
      </svg>

      {showText && (
        <div className="leading-tight">
          <div className="font-extrabold text-white text-sm tracking-tight flex items-center gap-1.5">
            BUOHO DISTRICT
          </div>
          <div className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
            The Church of Pentecost
          </div>
        </div>
      )}
    </div>
  );
};
