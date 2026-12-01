/**
 * Identidade visual EstudIAr.
 * Símbolo: um "I" e um "A" desenhado como uma pequena rede; a barra do "A" é o traço de marca-texto.
 * Assinatura: "Estud" + "IA" grifado com marca-texto + "r".
 */

type Tone = 'light' | 'dark';

interface LogoMarkProps {
  size?: number;
  /** light = símbolo tinta para fundos claros; dark = símbolo para fundos escuros */
  tone?: Tone;
  className?: string;
}

export function LogoMark({ size = 32, tone = 'light', className }: LogoMarkProps) {
  const tile = tone === 'light' ? '#0B1F3A' : '#13294B';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect width="64" height="64" rx="15" fill={tile} />
      <rect x="13" y="17" width="6" height="30" rx="3" fill="#FFFFFF" />
      <line x1="39" y1="18" x2="28" y2="46" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" />
      <line x1="39" y1="18" x2="50" y2="46" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" />
      <line x1="30" y1="37" x2="48" y2="37" stroke="#C6F432" strokeWidth="7" strokeLinecap="round" />
      <circle cx="39" cy="17" r="5" fill="#C6F432" />
    </svg>
  );
}

interface WordmarkProps {
  tone?: Tone;
  className?: string;
}

export function Wordmark({ tone = 'light', className = '' }: WordmarkProps) {
  return (
    <span
      className={`font-display font-bold tracking-[-0.04em] leading-none ${
        tone === 'light' ? 'text-tinta' : 'text-white'
      } ${className}`}
    >
      Estud
      <span className="inline-block bg-marca-texto text-tinta px-[0.12em] mx-[0.03em] rounded-[0.12em_0.05em_0.15em_0.05em] -rotate-2">
        IA
      </span>
      r
    </span>
  );
}

interface LogoProps {
  tone?: Tone;
  markSize?: number;
  className?: string;
  wordmarkClassName?: string;
}

/** Assinatura horizontal: símbolo + nome. O texto acessível é "EstudIAr". */
export function Logo({ tone = 'light', markSize = 32, className = '', wordmarkClassName = 'text-xl' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="EstudIAr" role="img">
      <LogoMark size={markSize} tone={tone} />
      <Wordmark tone={tone} className={wordmarkClassName} />
    </span>
  );
}

export default Logo;
