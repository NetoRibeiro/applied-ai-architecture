import type { AnchorHTMLAttributes, MouseEvent } from 'react';

interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'onClick'> {
  href: string;
  /** Navegação dentro do app; roda no clique simples. */
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Link para uma página do site. É um <a href> de verdade (o Google segue, e
 * Ctrl+clique abre em outra aba), mas o clique simples navega sem recarregar.
 */
export default function AppLink({ href, onClick, disabled, ...props }: AppLinkProps) {
  if (disabled) return <a role="link" aria-disabled="true" {...props} />;
  return (
    <a
      {...props}
      href={href}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onClick();
      }}
    />
  );
}
