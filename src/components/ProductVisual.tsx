import { useState } from 'react';
import { IllustrationType } from '@/src/types/marketplace';

interface ProductVisualProps {
  image?: string;
  illustrationType: IllustrationType;
  alt: string;
  className?: string;
  accentColor?: string;
  priority?: boolean;
}

function StudioIllustration({ type }: { type: IllustrationType }) {
  switch (type) {
    case 'jollof-bowl':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <circle cx="120" cy="96" r="56" fill="#E6DFD1" />
          <ellipse cx="120" cy="94" rx="46" ry="38" fill="#1C1917" />
          <ellipse cx="120" cy="90" rx="40" ry="32" fill="#C2410C" />
          <circle cx="108" cy="84" r="10" fill="#7C2D12" />
          <circle cx="132" cy="88" r="11" fill="#9A3412" />
          <ellipse cx="118" cy="98" rx="9" ry="5" fill="#F59E0B" />
          <path d="M112 72c4-5 10-5 14 0" stroke="#15803D" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M126 76c3-3 7-2 9 2" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'grilled-skewers':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="95" rx="64" ry="44" fill="#E5DEC9" />
          <line x1="66" y1="118" x2="174" y2="62" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <line x1="76" y1="130" x2="184" y2="74" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <rect x="86" y="92" width="18" height="14" rx="5" transform="rotate(-27 86 92)" fill="#9A3412" />
          <rect x="110" y="80" width="18" height="14" rx="5" transform="rotate(-27 110 80)" fill="#7C2D12" />
          <rect x="134" y="68" width="18" height="14" rx="5" transform="rotate(-27 134 68)" fill="#9A3412" />
          <rect x="96" y="106" width="18" height="14" rx="5" transform="rotate(-27 96 106)" fill="#B45309" />
          <rect x="122" y="93" width="18" height="14" rx="5" transform="rotate(-27 122 93)" fill="#7C2D12" />
          <circle cx="156" cy="112" r="10" fill="#DC2626" opacity="0.85" />
          <circle cx="144" cy="118" r="6" fill="#15803D" opacity="0.85" />
        </svg>
      );
    case 'soup-swallow':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <circle cx="96" cy="94" r="46" fill="#292524" />
          <circle cx="96" cy="94" r="38" fill="#B45309" />
          <circle cx="88" cy="88" r="8" fill="#15803D" />
          <circle cx="106" cy="98" r="7" fill="#166534" />
          <circle cx="96" cy="105" r="6" fill="#7C2D12" />
          <ellipse cx="164" cy="102" rx="28" ry="22" fill="#E7E0D3" />
          <ellipse cx="164" cy="96" rx="24" ry="18" fill="#FBF9F4" stroke="#D6CFC2" strokeWidth="1.5" />
        </svg>
      );
    case 'grilled-fish':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="94" rx="74" ry="42" fill="#E6DFD1" />
          <path d="M62 94c24-28 78-28 106 0-28 28-82 28-106 0z" fill="#92400E" />
          <path d="M168 94l18-16v32z" fill="#78350F" />
          <line x1="92" y1="80" x2="100" y2="106" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="112" y1="77" x2="120" y2="109" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="132" y1="80" x2="140" y2="106" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="76" cy="92" r="2.5" fill="#FEF3C7" />
          <circle cx="104" cy="122" r="8" fill="#84CC16" />
        </svg>
      );
    case 'burger':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="134" rx="56" ry="10" fill="#E2DBD0" />
          <path d="M74 88c0-26 92-26 92 0H74z" fill="#D97706" />
          <rect x="70" y="90" width="100" height="8" rx="4" fill="#15803D" />
          <rect x="72" y="98" width="96" height="12" rx="5" fill="#451A03" />
          <path d="M76 98l14 10 16-10 14 10 16-10 16 10 12-10" fill="#F59E0B" />
          <rect x="74" y="112" width="92" height="15" rx="6" fill="#B45309" />
          <circle cx="102" cy="74" r="2" fill="#FEF3C7" />
          <circle cx="120" cy="70" r="2" fill="#FEF3C7" />
          <circle cx="138" cy="75" r="2" fill="#FEF3C7" />
        </svg>
      );
    case 'crispy-chicken':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="100" rx="60" ry="40" fill="#E5DEC9" />
          <ellipse cx="104" cy="96" rx="22" ry="16" transform="rotate(-18 104 96)" fill="#B45309" />
          <ellipse cx="134" cy="102" rx="22" ry="16" transform="rotate(14 134 102)" fill="#D97706" />
          <ellipse cx="118" cy="84" rx="20" ry="14" fill="#92400E" />
          <circle cx="152" cy="78" r="11" fill="#FBF9F4" stroke="#D6CFC2" strokeWidth="1.5" />
          <circle cx="152" cy="78" r="7" fill="#DC2626" />
        </svg>
      );
    case 'wrap-shawarma':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="128" rx="66" ry="12" fill="#E2DBD0" />
          <rect x="64" y="84" width="112" height="34" rx="16" transform="rotate(-12 120 101)" fill="#E7D3B0" stroke="#C29B61" strokeWidth="1.5" />
          <circle cx="72" cy="110" r="14" fill="#15803D" />
          <circle cx="76" cy="107" r="9" fill="#9A3412" />
          <line x1="94" y1="88" x2="112" y2="116" stroke="#A16207" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
          <line x1="120" y1="82" x2="138" y2="110" stroke="#A16207" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        </svg>
      );
    case 'fries':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <rect x="90" y="54" width="10" height="58" rx="3" fill="#F59E0B" />
          <rect x="104" y="46" width="10" height="66" rx="3" fill="#D97706" />
          <rect x="118" y="50" width="10" height="62" rx="3" fill="#FBBF24" />
          <rect x="132" y="48" width="10" height="64" rx="3" fill="#D97706" />
          <rect x="145" y="58" width="9" height="54" rx="3" fill="#F59E0B" />
          <path d="M82 94h76l-10 46H92z" fill="#1C1917" />
        </svg>
      );
    case 'sourdough':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="126" rx="68" ry="12" fill="#E2DBD0" />
          <path d="M64 116c0-40 112-40 112 0z" fill="#92400E" />
          <path d="M88 94c14-8 34-8 48 0" stroke="#FEF3C7" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M98 104c10-5 24-5 34 0" stroke="#D97706" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'croissant':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="126" rx="64" ry="12" fill="#E2DBD0" />
          <path d="M68 112c12-34 92-34 104 0-16 8-30 2-52 2s-36 6-52-2z" fill="#D97706" />
          <ellipse cx="120" cy="96" rx="22" ry="16" fill="#B45309" />
          <path d="M102 88c6 8 6 18 0 24M138 88c-6 8-6 18 0 24" stroke="#78350F" strokeWidth="2.5" fill="none" />
        </svg>
      );
    case 'pastry-box':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <rect x="68" y="64" width="104" height="68" rx="8" fill="#E7E0D3" stroke="#C7BEB0" strokeWidth="1.5" />
          <circle cx="98" cy="98" r="18" fill="#B45309" />
          <circle cx="142" cy="98" r="18" fill="#92400E" />
          <circle cx="98" cy="98" r="8" fill="#D97706" />
          <circle cx="142" cy="98" r="8" fill="#D97706" />
        </svg>
      );
    case 'cake-slice':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="128" rx="58" ry="10" fill="#E2DBD0" />
          <path d="M76 118h88V76L76 96z" fill="#451A03" />
          <path d="M76 96l88-20v12l-88 20z" fill="#78350F" />
          <path d="M76 108h88v10H76z" fill="#78350F" />
        </svg>
      );
    case 'produce-crate':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <circle cx="96" cy="78" r="20" fill="#15803D" />
          <circle cx="126" cy="74" r="22" fill="#166534" />
          <circle cx="150" cy="84" r="16" fill="#DC2626" />
          <circle cx="88" cy="90" r="14" fill="#F59E0B" />
          <rect x="66" y="88" width="108" height="48" rx="4" fill="#92400E" />
          <line x1="66" y1="104" x2="174" y2="104" stroke="#78350F" strokeWidth="2.5" />
          <line x1="66" y1="120" x2="174" y2="120" stroke="#78350F" strokeWidth="2.5" />
        </svg>
      );
    case 'pantry-bottle':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="142" rx="34" ry="8" fill="#E2DBD0" />
          <rect x="112" y="38" width="16" height="22" rx="2" fill="#78350F" />
          <path d="M100 68c0-6 10-10 12-12h16c2 2 12 6 12 12v68c0 4-3 6-6 6h-28c-3 0-6-2-6-6V68z" fill="#65A30D" />
          <rect x="104" y="86" width="32" height="34" rx="2" fill="#FAF8F5" />
        </svg>
      );
    case 'grains-bag':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <path d="M84 56h72l10 78c1 5-3 9-8 9H82c-5 0-9-4-8-9l10-78z" fill="#D6C7AE" />
          <path d="M92 44h56l-8 14h-40z" fill="#B8A689" />
          <rect x="96" y="82" width="48" height="30" rx="3" fill="#FAF8F5" />
          <line x1="106" y1="94" x2="134" y2="94" stroke="#57534E" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="112" y1="102" x2="128" y2="102" stroke="#A8A29E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dairy-eggs':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <rect x="66" y="96" width="108" height="34" rx="6" fill="#D6CFC2" />
          <ellipse cx="90" cy="86" rx="14" ry="19" fill="#C28E5C" />
          <ellipse cx="120" cy="86" rx="14" ry="19" fill="#B37D4C" />
          <ellipse cx="150" cy="86" rx="14" ry="19" fill="#C28E5C" />
        </svg>
      );
    case 'hibiscus-bottle':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="144" rx="32" ry="7" fill="#E2DBD0" />
          <rect x="110" y="34" width="20" height="10" rx="2" fill="#18181B" />
          <path d="M98 66c0-8 10-16 12-22h20c2 6 12 14 12 22v68c0 5-4 8-8 8h-28c-4 0-8-3-8-8V66z" fill="#881337" />
          <rect x="103" y="84" width="34" height="34" rx="2" fill="#F5F0E6" />
        </svg>
      );
    case 'citrus-juice':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="144" rx="32" ry="7" fill="#E2DBD0" />
          <rect x="110" y="34" width="20" height="10" rx="2" fill="#18181B" />
          <path d="M98 66c0-8 10-16 12-22h20c2 6 12 14 12 22v68c0 5-4 8-8 8h-28c-4 0-8-3-8-8V66z" fill="#EAB308" />
          <rect x="103" y="84" width="34" height="34" rx="2" fill="#F5F0E6" />
        </svg>
      );
    case 'iced-latte':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="144" rx="32" ry="7" fill="#E2DBD0" />
          <rect x="110" y="34" width="20" height="10" rx="2" fill="#18181B" />
          <path d="M98 66c0-8 10-16 12-22h20c2 6 12 14 12 22v68c0 5-4 8-8 8h-28c-4 0-8-3-8-8V66z" fill="#92400E" />
          <path d="M98 104h44v30c0 5-4 8-8 8h-28c-4 0-8-3-8-8v-30z" fill="#E7D8C3" />
          <rect x="103" y="84" width="34" height="34" rx="2" fill="#F5F0E6" />
        </svg>
      );
    case 'spice-jar':
    default:
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
          <rect width="240" height="180" fill="#F2EFE8" />
          <ellipse cx="120" cy="138" rx="34" ry="7" fill="#E2DBD0" />
          <rect x="96" y="46" width="48" height="12" rx="3" fill="#44403C" />
          <rect x="90" y="58" width="60" height="74" rx="8" fill="#B45309" />
          <rect x="96" y="76" width="48" height="32" rx="2" fill="#FAF8F5" />
        </svg>
      );
  }
}

export function ProductVisual({
  image,
  illustrationType,
  alt,
  className = '',
  priority = false,
}: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full overflow-hidden ${className}`}>
      <StudioIllustration type={illustrationType} />
    </div>
  );
}
