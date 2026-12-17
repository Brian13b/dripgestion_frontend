import { clsx } from 'clsx';
import { Camera } from 'lucide-react';

const TAMANOS = { sm: 'size-9 rounded-xl', md: 'size-12 rounded-2xl', lg: 'size-16 rounded-2xl' };

/**
 * Foto chica de un producto o envase; sin foto muestra el ícono. Con `onElegir` es un botón
 * para cambiar la foto (con una cámara en la esquina).
 */
export const Miniatura = ({ src, icon: Icon, size = 'md', tono = 'bg-primary/10 text-primary', onElegir, alt = '', className }) => {
  const caja = clsx('relative shrink-0 overflow-hidden flex items-center justify-center', TAMANOS[size], !src && tono, className);
  const contenido = src ? (
    <img src={src} alt={alt} loading="lazy" decoding="async" className="size-full object-cover" />
  ) : (
    <Icon size={size === 'sm' ? 18 : size === 'lg' ? 28 : 24} />
  );
  if (!onElegir) return <div className={caja}>{contenido}</div>;
  return (
    <button type="button" onClick={onElegir} aria-label="Cambiar foto" title="Cambiar foto" className={clsx(caja, 'cursor-pointer')}>
      {contenido}
      <span className="absolute bottom-0 right-0 grid size-5 place-items-center rounded-tl-lg bg-primary-dark/80 text-white"><Camera size={12} /></span>
    </button>
  );
};
