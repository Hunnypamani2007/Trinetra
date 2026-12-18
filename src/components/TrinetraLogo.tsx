import { Link } from 'react-router-dom';

interface TrinetraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  to?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TrinetraLogoProps['size']>, string> = {
  sm: 'h-9 px-3 rounded-xl text-[1.15rem]',
  md: 'h-11 px-3.5 rounded-xl text-[1.4rem]',
  lg: 'h-14 px-5 rounded-2xl text-[1.75rem]',
};

export function TrinetraLogo({ size = 'sm', to = '/', className = '' }: TrinetraLogoProps) {
  const content = (
    <span
      className={`inline-flex items-center justify-center bg-[#8D546B] border border-[#7A465B]/35 shadow-xs shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <span className="inline-flex items-baseline font-display font-bold tracking-[-0.03em] text-white leading-none">
        <span>Trinetr</span>
        <span className="sr-only">a</span>
        <svg
          viewBox="0 0 50 46"
          aria-hidden="true"
          className="h-[1.22em] w-auto -ml-[0.04em] translate-y-[0.16em] shrink-0 overflow-visible"
        >
          {/* Letter 'a' with integrated right-facing woman profile */}
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            d="M6.5 20.5 C8.2 16.2 13.5 14.5 20.5 15.2 C22.5 10.2 27.2 6.8 31.8 7.5 C35 8 37.8 11 38.4 14.8 L40.2 18.2 L45.2 23.2 C45.8 24 45.2 24.9 43.4 25.1 L40.8 25.4 C41.8 26.5 41.8 27.3 40.4 27.9 C41.5 28.7 41.3 29.8 39.8 30.5 C40.4 33 38.6 34.8 35.6 35.6 C38.2 38.6 42.8 39.8 46.2 36.6 C45 41.2 39.2 43.2 33.4 40.6 C30.2 39.2 28 36.8 26.6 34.5 C22.8 37 16.8 37.4 11.8 36.2 C6 34.8 3.5 31 4.4 26.6 C5.1 23.2 8.8 21.4 15.8 21.4 L23.2 21.4 C23.2 19.2 20.4 18.2 16 18.8 C13 19.2 11 20.2 9.8 21.3 Z M16.2 25.2 C11.4 25.2 9.4 26.8 9.6 29.2 C9.8 31.6 12.6 32.8 17 32.6 C20.8 32.4 23.2 30.4 23.2 27.6 L23.2 25.2 Z"
          />
          {/* Delicate hair & facial contour accents matching badge surface */}
          <path
            d="M25.2 11.8 C28.8 10.6 32.6 12.6 32.2 16.8"
            fill="none"
            stroke="#8D546B"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M29.4 22.4 C31.8 22.8 32.5 26.6 29.8 28.8"
            fill="none"
            stroke="#8D546B"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M35.6 18.8 C36.9 18.3 38.1 18.7 38.8 19.5"
            fill="none"
            stroke="#8D546B"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </span>
  );

  if (to) {
    return (
      <Link
        to={to}
        aria-label="TRINETRA Home"
        className="inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-[#8D546B] rounded-xl"
      >
        {content}
      </Link>
    );
  }

  return content;
}
