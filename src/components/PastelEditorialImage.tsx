import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface PastelEditorialImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function PastelEditorialImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: PastelEditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#FAF1EE] border border-[#EEDEE2] text-[#65525C] p-8 text-center ${className}`}
      >
        <ShieldCheck className="w-8 h-8 text-[#8D546B] mb-3" aria-hidden="true" />
        <p className="font-display text-sm font-medium text-[#2C1B26]">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
