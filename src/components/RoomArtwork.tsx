import type { LayerId } from '../game/types';

// === 1. HUD Crests & Corner Ornaments (Strictly Custom Inline SVG, Zero Emoji) ===

export function EliteBountyCrest({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M18 3L22.5 11.5L32 9L27.5 18L33 25L23.5 24.5L18 33L12.5 24.5L3 25L8.5 18L4 9L13.5 11.5L18 3Z"
        fill="rgba(232,59,72,0.18)"
        stroke="#f5c04e"
        strokeWidth="1.4"
      />
      <path d="M11 25L25 11M25 25L11 11" stroke="#ff6b76" strokeWidth="2" strokeLinecap="round" />
      <circle cx="18" cy="18" r="3.5" fill="#f5c04e" />
    </svg>
  );
}

export function BossCathedralCrest({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <path
        d="M22 4C15 10 12 18 12 27H32C32 18 29 10 22 4Z"
        fill="rgba(226,178,84,0.16)"
        stroke="#e2b254"
        strokeWidth="1.6"
      />
      <path d="M8 29H36M14 33H30" stroke="#e2b254" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="22" cy="36" r="2.8" fill="#e84855" stroke="#f5d48a" strokeWidth="1.2" />
      <path d="M22 10V22M17 16H27" stroke="#f5d48a" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M5 17L10 21L5 25M39 17L34 21L39 25" stroke="#e2b254" strokeOpacity="0.7" strokeWidth="1.2" />
    </svg>
  );
}

export function ShopLanternCrest({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className="animate-lantern-sway" aria-hidden="true">
      <path d="M18 2V7" stroke="#e5b454" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 7H24L22 10H14L12 7Z" fill="#e5b454" />
      <path
        d="M13 10H23L25 22L21 28H15L11 22L13 10Z"
        fill="rgba(245,184,65,0.28)"
        stroke="#f5c663"
        strokeWidth="1.6"
      />
      <path d="M18 13C19.8 15.8 20.5 18 19.5 21C18.8 22.8 17.2 22.8 16.5 21C15.5 18 16.2 15.8 18 13Z" fill="#ffdf8e" />
      <path d="M14 28H22L20 31H16L14 28Z" fill="#c99034" />
      <path d="M18 31V34" stroke="#e5b454" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function RestHearthCrest({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M6 30C6 16 11 7 18 7C25 7 30 16 30 30"
        stroke="#9ec4d6"
        strokeOpacity="0.65"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <g className="animate-campfire">
        <path
          d="M18 11C21.5 15.5 24 19 23.2 23.2C22.4 26.8 19.8 28.5 18 28.5C16.2 28.5 13.6 26.8 12.8 23.2C12 19 14.5 15.5 18 11Z"
          fill="#f08b49"
        />
        <path
          d="M18 17C19.8 19.4 20.7 21.5 20.1 24C19.6 26 18.7 27 18 27C17.3 27 16.4 26 15.9 24C15.3 21.5 16.2 19.4 18 17Z"
          fill="#ffe49e"
        />
      </g>
      <path d="M10 30L26 27M10 27L26 30" stroke="#a67c52" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function EventAstrolabeCrest({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <g className="animate-eclipse-slow">
        <circle cx="20" cy="20" r="16" stroke="#d8b36a" strokeWidth="1.2" strokeDasharray="3 3" />
        <path d="M20 2L22 7H18L20 2ZM20 38L22 33H18L20 38ZM2 20L7 18V22L2 20ZM38 20L33 18V22L38 20Z" fill="#d8b36a" />
      </g>
      <circle cx="20" cy="20" r="10.5" fill="rgba(185,117,255,0.16)" stroke="#c68cff" strokeWidth="1.4" />
      <path
        d="M22.5 13.5C19 14.2 16.5 17 16.5 20.5C16.5 24 19 26.8 22.5 27.5C17.8 27.9 13.5 24.5 13.5 20C13.5 15.5 17.8 12.1 22.5 13.5Z"
        fill="#f0d89a"
      />
      <circle cx="23.5" cy="20" r="2.2" fill="#c68cff" />
    </svg>
  );
}

export function BrassCornerFiligree({ className = '' }: { className?: string }) {
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" fill="none" className={className} aria-hidden="true">
      <path d="M2 40V10C2 5.5 5.5 2 10 2H40" stroke="#e5b454" strokeWidth="1.5" strokeOpacity="0.7" />
      <path d="M7 35V12C7 9.2 9.2 7 12 7H35" stroke="#e5b454" strokeWidth="1" strokeOpacity="0.4" />
      <circle cx="10" cy="10" r="2.5" fill="#f5c663" fillOpacity="0.75" />
    </svg>
  );
}

export function OccultCornerSigil({ className = '' }: { className?: string }) {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path d="M2 42V2H42" stroke="#d8b36a" strokeWidth="1.3" strokeOpacity="0.65" />
      <path d="M7 37V7H37" stroke="#c07cff" strokeWidth="1" strokeOpacity="0.5" />
      <path d="M7 7L17 17" stroke="#d8b36a" strokeWidth="1" strokeOpacity="0.6" />
      <circle cx="17" cy="17" r="3" stroke="#c07cff" strokeWidth="1.2" fill="rgba(192,124,255,0.22)" />
    </svg>
  );
}

export function FrostCornerCrystal({ className = '' }: { className?: string }) {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" fill="none" className={className} aria-hidden="true">
      <path d="M2 50L10 10L50 2L22 22L2 50Z" fill="rgba(110,231,255,0.12)" stroke="#7ce2ff" strokeWidth="1.4" strokeOpacity="0.78" />
      <path d="M10 10L26 26M14 28L6 32M28 14L32 6" stroke="#c2f2ff" strokeWidth="1.1" strokeOpacity="0.7" />
      <polygon points="15,15 21,17 17,21" fill="#d9f8ff" fillOpacity="0.85" />
    </svg>
  );
}

export function VoidCornerRift({ className = '' }: { className?: string }) {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <path d="M2 46L8 24L22 18L26 6L48 2" stroke="#c27dff" strokeWidth="1.6" strokeOpacity="0.8" />
      <path d="M6 52L14 30L30 24L36 10L54 6" stroke="#e0bd72" strokeWidth="1" strokeOpacity="0.55" strokeDasharray="4 3" />
      <polygon points="18,18 24,14 22,22 14,24" fill="#c27dff" fillOpacity="0.35" stroke="#ebd08a" strokeWidth="0.9" />
    </svg>
  );
}

export function FrostBellCrest({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <path
        d="M22 4L32 16L30 28H14L12 16L22 4Z"
        fill="rgba(110,231,255,0.18)"
        stroke="#8ee8ff"
        strokeWidth="1.6"
      />
      <path d="M22 9V25M16 17H28M18 13L26 21M26 13L18 21" stroke="#dff9ff" strokeWidth="1.2" />
      <path d="M10 29H34L22 40L10 29Z" fill="rgba(124,226,255,0.22)" stroke="#c2f2ff" strokeWidth="1.2" />
    </svg>
  );
}

export function VoidEclipseBossCrest({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <g className="animate-eclipse-slow">
        <circle cx="22" cy="22" r="18" stroke="#e0bd72" strokeWidth="1.2" strokeDasharray="3 4" />
        <path d="M22 2L24 8H20L22 2ZM22 42L24 36H20L22 42ZM2 22L8 20V24L2 22ZM42 22L36 20V24L42 22Z" fill="#e0bd72" />
      </g>
      <circle cx="22" cy="22" r="11" fill="#0d0716" stroke="#c68cff" strokeWidth="1.6" />
      <circle cx="22" cy="22" r="6" fill="rgba(198,140,255,0.3)" stroke="#f0d592" strokeWidth="1.3" />
    </svg>
  );
}

export function HazardCrestIcon({ size = 16, color = '#ff8a3d' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3L22 20H2L12 3Z" fill={`${color}26`} stroke={color} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M12 9V14" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="17.2" r="1.2" fill={color} />
    </svg>
  );
}

// === 2. Bespoke Modal Hero Illustrations ===

export function OldAshStallIllustration() {
  return (
    <svg viewBox="0 0 280 185" className="h-auto w-full" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="ashLanternGlow" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stopColor="#f5be52" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#c46b24" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1b140e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="185" fill="#18110c" />
      <rect width="280" height="185" fill="url(#ashLanternGlow)" />

      {/* Wooden Market Awning */}
      <path d="M12 24H268L254 52H26L12 24Z" fill="#2c1d13" stroke="#d9a143" strokeWidth="1.4" />
      <path d="M48 24L54 52M92 24L95 52M140 24V52M188 24L185 52M232 24L226 52" stroke="#5c3b22" strokeWidth="1.2" />

      {/* Hanging Lanterns */}
      <g className="animate-lantern-sway" style={{ transformOrigin: '66px 52px' }}>
        <line x1="66" y1="52" x2="66" y2="66" stroke="#e5b454" strokeWidth="1.4" />
        <path d="M59 66H73L75 82L70 89H62L57 82L59 66Z" fill="#f5b841" fillOpacity="0.35" stroke="#f5c96b" strokeWidth="1.3" />
        <circle cx="66" cy="77" r="4" fill="#ffe6a1" />
      </g>
      <g className="animate-lantern-sway" style={{ transformOrigin: '214px 52px' }}>
        <line x1="214" y1="52" x2="214" y2="66" stroke="#e5b454" strokeWidth="1.4" />
        <path d="M207 66H221L223 82L218 89H210L205 82L207 66Z" fill="#f5b841" fillOpacity="0.35" stroke="#f5c96b" strokeWidth="1.3" />
        <circle cx="214" cy="77" r="4" fill="#ffe6a1" />
      </g>

      {/* Old Ash Cloaked Merchant Silhouette */}
      <path
        d="M140 72C127 72 119 82 116 96L104 134H176L164 96C161 82 153 72 140 72Z"
        fill="#241913"
        stroke="#d9a143"
        strokeWidth="1.3"
      />
      <path d="M126 88C130 82 150 82 154 88L149 102H131L126 88Z" fill="#120c09" />
      <circle cx="135" cy="93" r="1.8" fill="#ffd97d" />
      <circle cx="145" cy="93" r="1.8" fill="#ffd97d" />

      {/* Wooden Counter & Wares */}
      <rect x="20" y="132" width="240" height="40" fill="#2a1c12" stroke="#d9a143" strokeWidth="1.5" />
      <line x1="20" y1="142" x2="260" y2="142" stroke="#8a5e2d" strokeWidth="1.2" />

      {/* Potion Flask */}
      <path d="M52 116H60V122L66 130H46L52 122V116Z" fill="#d94e34" fillOpacity="0.8" stroke="#f7c873" strokeWidth="1.2" />
      {/* Relic Box */}
      <rect x="82" y="118" width="22" height="14" fill="#3a271a" stroke="#e5b454" strokeWidth="1.2" />
      <circle cx="93" cy="125" r="2.2" fill="#f5c663" />
      {/* Ember Coin Stack */}
      <ellipse cx="192" cy="129" rx="10" ry="3.5" fill="#f5b841" />
      <ellipse cx="192" cy="125" rx="10" ry="3.5" fill="#ffd97d" stroke="#a66c1b" strokeWidth="0.9" />
      <ellipse cx="212" cy="129" rx="8" ry="3" fill="#e5a130" />
      {/* Brass Scales */}
      <path d="M234 106V132M222 112H246" stroke="#e5b454" strokeWidth="1.3" />
      <path d="M222 112L218 121H226L222 112ZM246 112L242 121H250L246 112Z" stroke="#f5c663" strokeWidth="1" fill="rgba(245,184,65,0.2)" />
    </svg>
  );
}

export function CampfireShrineIllustration() {
  return (
    <svg viewBox="0 0 640 148" className="h-auto w-full" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="hearthGlowWide" cx="50%" cy="75%" r="52%">
          <stop offset="0%" stopColor="#f08b49" stopOpacity="0.46" />
          <stop offset="50%" stopColor="#c95b24" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#13161d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nightSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#161d29" />
          <stop offset="100%" stopColor="#13161d" />
        </linearGradient>
      </defs>

      <rect width="640" height="148" fill="url(#nightSkyGrad)" />
      <rect width="640" height="148" fill="url(#hearthGlowWide)" />

      {/* Sanctuary Stone Archway */}
      <path d="M180 148V74C180 28 242 12 320 12C398 12 460 28 460 74V148" stroke="#6f879c" strokeOpacity="0.35" strokeWidth="2.4" />
      <path d="M204 148V78C204 42 254 28 320 28C386 28 436 42 436 78V148" stroke="#9ec4d6" strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="5 5" />

      {/* Left Anvil Silhouette */}
      <path d="M98 118H154L146 128H106L98 118Z" fill="#2b3342" stroke="#859bb0" strokeWidth="1.2" />
      <rect x="114" y="128" width="24" height="14" fill="#232936" stroke="#677c91" strokeWidth="1" />
      <path d="M110 105L142 117" stroke="#f09a54" strokeWidth="2" strokeLinecap="round" />

      {/* Right Sanctuary Bell Pillar */}
      <path d="M498 142V76H542V142" stroke="#6d8296" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M520 84C513 90 510 98 510 108H530C530 98 527 90 520 84Z" fill="#2c3545" stroke="#9ec4d6" strokeWidth="1.3" />
      <circle cx="520" cy="112" r="2.5" fill="#9ec4d6" />

      {/* Stone Hearth Ring & Logs */}
      <ellipse cx="320" cy="128" rx="74" ry="13" fill="#1d222b" stroke="#697a8c" strokeWidth="1.3" />
      <path d="M282 128L358 118M282 118L358 128" stroke="#825636" strokeWidth="5.5" strokeLinecap="round" />

      {/* Animated Campfire Flame */}
      <g className="animate-campfire">
        <path
          d="M320 44C338 66 350 84 345 106C341 120 331 126 320 126C309 126 299 120 295 106C290 84 302 66 320 44Z"
          fill="#e86d2c"
        />
        <path
          d="M320 66C332 82 338 96 334 111C331 120 325 124 320 124C315 124 309 120 306 111C302 96 308 82 320 66Z"
          fill="#f7b254"
        />
        <path
          d="M320 88C326 98 329 107 326 116C324 121 322 123 320 123C318 123 316 121 314 116C311 107 314 98 320 88Z"
          fill="#fff1bf"
        />
      </g>

      {/* Floating Ember Sparks */}
      <circle cx="294" cy="64" r="2" fill="#ffcf7d" />
      <circle cx="348" cy="54" r="1.8" fill="#f08b49" />
      <circle cx="312" cy="36" r="1.5" fill="#ffe7a8" />
      <circle cx="336" cy="40" r="2.1" fill="#f7a859" />
      <circle cx="278" cy="84" r="1.4" fill="#ffcf7d" />
      <circle cx="364" cy="80" r="1.6" fill="#ffcf7d" />
    </svg>
  );
}

export function EventTarotIllustration({ eventId, layer }: { eventId: string; layer: LayerId }) {
  const numeral = layer === 1 ? 'I' : layer === 2 ? 'II' : 'III';
  const motif = (() => {
    if (eventId === 'ev_auction') {
      // Echo Auction: Celestial Scales
      return (
        <g>
          <path d="M110 72V188M70 100H150" stroke="#e0bd72" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M70 100L54 138H86L70 100ZM150 100L134 138H166L150 100Z" stroke="#c68cff" strokeWidth="1.6" fill="rgba(198,140,255,0.16)" />
          <circle cx="110" cy="70" r="9" fill="#191029" stroke="#e0bd72" strokeWidth="1.8" />
          <path d="M84 188H136" stroke="#e0bd72" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    }
    if (eventId === 'ev_smith') {
      // Abandoned Smithy: Mystic Anvil & Star
      return (
        <g>
          <path d="M62 146H158L142 168H78L62 146Z" fill="rgba(198,140,255,0.2)" stroke="#e0bd72" strokeWidth="1.8" />
          <path d="M86 168H134L142 192H78L86 168Z" fill="#201433" stroke="#c68cff" strokeWidth="1.5" />
          <path d="M110 66L122 104L154 114L122 124L110 144L98 124L66 114L98 104L110 66Z" fill="rgba(224,189,114,0.22)" stroke="#f0d592" strokeWidth="1.6" />
        </g>
      );
    }
    if (eventId === 'ev_ash_altar' || eventId === 'ev_ice_altar' || eventId === 'ev_void_altar') {
      // Blood / Ice / Void Altar Chalice
      return (
        <g>
          <path d="M72 96H148C146 130 132 146 110 148C88 146 74 130 72 96Z" fill="rgba(217,58,86,0.24)" stroke="#e0bd72" strokeWidth="1.8" />
          <path d="M110 148V186M84 186H136" stroke="#e0bd72" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M110 64C116 74 120 82 110 92C100 82 104 74 110 64Z" fill="#ff667c" />
        </g>
      );
    }
    if (eventId === 'ev_frozen_lib' || eventId === 'ev_echo_lib') {
      // Echo / Frozen Library Mirror
      return (
        <g>
          <ellipse cx="110" cy="130" rx="44" ry="62" fill="rgba(86,194,232,0.12)" stroke="#e0bd72" strokeWidth="2" />
          <ellipse cx="110" cy="130" rx="35" ry="52" stroke="#c68cff" strokeWidth="1.2" strokeDasharray="4 3" />
          <path d="M90 88L128 134L96 168" stroke="#9be6ff" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="110" cy="126" r="12" stroke="#e0bd72" strokeWidth="1.4" />
        </g>
      );
    }
    // Default / Void Bell / Abyssal Rift
    return (
      <g>
        <path d="M110 68C86 88 78 118 78 152H142C142 118 134 88 110 68Z" fill="rgba(198,140,255,0.2)" stroke="#e0bd72" strokeWidth="1.8" />
        <path d="M68 158H152" stroke="#e0bd72" strokeWidth="2" strokeLinecap="round" />
        <circle cx="110" cy="176" r="10" fill="#c68cff" fillOpacity="0.35" stroke="#f0d592" strokeWidth="1.6" />
        <circle cx="110" cy="118" r="14" stroke="#c68cff" strokeWidth="1.2" strokeDasharray="3 3" />
      </g>
    );
  })();

  return (
    <svg viewBox="0 0 220 264" className="h-auto w-full max-w-[230px]" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="tarotAura" cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.34" />
          <stop offset="65%" stopColor="#3b1c63" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#120c1f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="216" height="260" fill="#120c1f" stroke="#d8b36a" strokeWidth="1.5" />
      <rect x="9" y="9" width="202" height="246" fill="url(#tarotAura)" stroke="#b975ff" strokeOpacity="0.55" strokeWidth="1" />

      {/* Rotating Celestial Astrolabe Background */}
      <g className="animate-eclipse-slow" style={{ transformOrigin: '110px 130px' }}>
        <circle cx="110" cy="130" r="76" stroke="#d8b36a" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="4 5" />
        <circle cx="110" cy="130" r="62" stroke="#c68cff" strokeOpacity="0.3" strokeWidth="1" />
      </g>

      {/* Top Arcana Numeral */}
      <text
        x="110"
        y="34"
        textAnchor="middle"
        fill="#e0bd72"
        fontSize="12"
        letterSpacing="4"
        fontFamily="Georgia, serif"
      >
        ARCANA {numeral}
      </text>
      <line x1="64" y1="42" x2="156" y2="42" stroke="#d8b36a" strokeOpacity="0.45" strokeWidth="1" />

      {motif}

      {/* Bottom Moon Phases */}
      <line x1="50" y1="224" x2="170" y2="224" stroke="#d8b36a" strokeOpacity="0.4" strokeWidth="1" />
      <circle cx="80" cy="238" r="4" stroke="#d8b36a" strokeWidth="1.1" />
      <circle cx="110" cy="238" r="5" fill="#e0bd72" />
      <circle cx="140" cy="238" r="4" stroke="#d8b36a" strokeWidth="1.1" />
    </svg>
  );
}
