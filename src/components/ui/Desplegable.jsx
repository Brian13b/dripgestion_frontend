import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';

/**
 * Sección que se abre y se cierra. El encabezado es un botón (accesible con teclado y lector de pantalla)
 * y puede mostrar un resumen (`resumen`) para que, cerrada, siga contando algo útil.
 * El contenido se mantiene montado: lo cargado adentro no se pierde al cerrar.
 */
export const Desplegable = ({ titulo, icono: Icono, resumen, abiertoInicial = true, className, children }) => {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const id = useId();

  return (
    <section className={clsx('rounded-3xl shadow-sm', className)}>
      <h3>
        <button
          type="button"
          onClick={() => setAbierto((a) => !a)}
          aria-expanded={abierto}
          aria-controls={id}
          className="flex w-full cursor-pointer items-center gap-3 rounded-3xl p-5 text-left transition-colors duration-150 hover:bg-black/[0.02] focus-visible:outline-2 focus-visible:outline-primary md:px-6"
        >
          {Icono && <Icono size={22} className="shrink-0 text-primary" />}
          <span className="min-w-0 flex-1 text-lg font-bold leading-tight tracking-wide text-primary-dark md:text-xl">{titulo}</span>
          {resumen && <span className="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary-dark">{resumen}</span>}
          <ChevronDown size={22} className={clsx('shrink-0 text-secondary transition-transform duration-200 ease-out', abierto && 'rotate-180')} />
        </button>
      </h3>
      <div
        id={id}
        className={clsx('grid transition-[grid-template-rows] duration-200 ease-out', abierto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
      >
        <div className="min-h-0 overflow-hidden" inert={!abierto}>
          <div className="px-5 pb-5 md:px-6 md:pb-6">{children}</div>
        </div>
      </div>
    </section>
  );
};
