import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function BellCrestSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="54" stroke="#e87a35" strokeOpacity="0.28" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="46" stroke="#d49b4b" strokeOpacity="0.45" strokeWidth="0.9" strokeDasharray="3 4" />
      <path
        d="M60 14V24M44 26H76M60 24C44 24 35 37 33 56L28 84H92L87 56C85 37 76 24 60 24Z"
        stroke="#f4b36c"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 84H96M35 84C38 92 48 97 60 97C72 97 82 92 85 84"
        stroke="#e87a35"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M52 44L61 54L56 64L66 76"
        stroke="#56c2e8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="97" r="5" fill="#e87a35" />
      <circle cx="60" cy="97" r="10" stroke="#56c2e8" strokeOpacity="0.5" strokeWidth="1.2" />
    </svg>
  );
}

export function BellIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 3v2M6.5 17h11l-1.2-6.2A4.5 4.5 0 0 0 12 7a4.5 4.5 0 0 0-4.3 3.8L6.5 17Z" />
      <path d="M4.5 17h15M10 19.5a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function FlameIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2.5c2.2 3.1 6 5.8 6 10.3a6 6 0 1 1-12 0c0-2.5 1.3-4.9 3-6.7.2 1.8 1.2 2.7 2.2 2.9-.4-2.2-.1-4.3.8-6.5Z" />
      <path d="M12 18.5a2.5 2.5 0 0 0 2.5-2.5c0-1.5-1.2-2.6-2.5-3.8-1.3 1.2-2.5 2.3-2.5 3.8a2.5 2.5 0 0 0 2.5 2.5Z" />
    </svg>
  );
}

export function FrostIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
      <path d="m10 4 2 2 2-2M10 20l2-2 2 2M4 10l2 2-2 2M20 10l-2 2 2 2" />
    </svg>
  );
}

export function VoidIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 5V2.5M12 21.5V19" />
    </svg>
  );
}

export function EchoRingIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="8.5" strokeDasharray="3.2 2.4" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function BladeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M19.5 4.5 9 15l-4.5 4.5M14.5 4.5h5v5" />
      <path d="m7 13 4 4M5 17l2 2" />
    </svg>
  );
}

export function ShieldIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.5 7.5 9.8 4.4-1.3 7.5-5.2 7.5-9.8V6L12 3Z" />
      <path d="M12 7v10" strokeOpacity="0.6" />
    </svg>
  );
}

export function SkullIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5.5 11.5a6.5 6.5 0 1 1 13 0c0 2.5-1.3 4.5-2.5 5.4V19a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19v-2.1c-1.2-.9-2.5-2.9-2.5-5.4Z" />
      <circle cx="9.5" cy="11.5" r="1.2" fill="currentColor" />
      <circle cx="14.5" cy="11.5" r="1.2" fill="currentColor" />
      <path d="M10.5 17.5v3M13.5 17.5v3" />
    </svg>
  );
}

export function EmberCoinIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polygon points="12 2.5 20 8.5 17 20 7 20 4 8.5 12 2.5" />
      <polygon points="12 7 15.5 10.5 12 16 8.5 10.5 12 7" fill="currentColor" fillOpacity="0.25" />
    </svg>
  );
}

export function CampfireIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 4c1.8 2.4 4 4.4 4 7a4 4 0 0 1-8 0c0-1.9 1.1-3.6 2.3-4.8.2 1.2.9 1.8 1.5 2-.3-1.4 0-2.9.2-4.2Z" />
      <path d="M4.5 19.5 19.5 16M4.5 16l15 3.5" />
    </svg>
  );
}

export function LanternIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M9 4h6M12 2v2M7 8h10l1.5 9h-13L7 8Z" />
      <path d="M8.5 17v3h7v-3M12 11v3" />
    </svg>
  );
}

export function ScrollIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 4h11a2.5 2.5 0 0 1 0 5H7v11a2 2 0 0 1-4 0V7a3 3 0 0 1 3-3Z" />
      <path d="M7 9h10v10a2 2 0 0 1-2 2H5" />
      <path d="M10 13h4M10 16h3" />
    </svg>
  );
}

export function MapIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3.5 6.5 9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5V6.5Z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </svg>
  );
}

export function BookIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M9 7.5h6M9 11h5" />
    </svg>
  );
}

export function TalentTreeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="6" cy="13" r="2.2" />
      <circle cx="18" cy="13" r="2.2" />
      <circle cx="12" cy="19.5" r="2.2" />
      <path d="M10.7 6.8 7.3 11.2M13.3 6.8l3.4 4.4M7.4 14.8l3.2 3.2M16.6 14.8l-3.2 3.2" />
    </svg>
  );
}

export function GearIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7" />
    </svg>
  );
}

export function VolumeIcon({ size = 18, muted = false, ...props }: IconProps & { muted?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M11 5 6.5 9H3.5v6h3L11 19V5Z" />
      {muted ? (
        <path d="m16 9 5 6M21 9l-5 6" />
      ) : (
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
      )}
    </svg>
  );
}

export function PauseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...props}>
      <path d="M8 5v14M16 5v14" />
    </svg>
  );
}

export function PlayIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...props}>
      <polygon points="7 4.5 19.5 12 7 19.5 7 4.5" />
    </svg>
  );
}

export function DetonateIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 2.5 2 5 5.5-1.5-3 4.8L21 14l-5.5 1.2 1.2 5.3L12 17l-4.7 3.5 1.2-5.3L3 14l4.5-3.2-3-4.8L10 7.5l2-5Z" />
    </svg>
  );
}

export function EchoAwakenIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="8.5" strokeDasharray="4 3" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TrophyIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4.5M8.5 20.5h7" />
    </svg>
  );
}

export function CloseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...props}>
      <path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" />
    </svg>
  );
}

export function PortalIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 21V11a7 7 0 0 1 14 0v10" />
      <path d="M8.5 21v-9a3.5 3.5 0 0 1 7 0v9" />
      <path d="M3 21h18" />
    </svg>
  );
}

export function UserBadgeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19.5c1.4-3.4 4.1-5 7-5s5.6 1.6 7 5" />
    </svg>
  );
}

export function ElementGlyph({ element, size = 16, className = '' }: { element: 'ember' | 'frost' | 'void'; size?: number; className?: string }) {
  if (element === 'ember') return <FlameIcon size={size} className={className} />;
  if (element === 'frost') return <FrostIcon size={size} className={className} />;
  return <VoidIcon size={size} className={className} />;
}

export function TrainingIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  );
}
