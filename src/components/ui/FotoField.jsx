import { useEffect, useMemo, useRef } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Button } from '../primitives/Button';
import { Miniatura } from './Miniatura';

/**
 * Campo de foto para formularios. No sube nada: avisa con onChange({ archivo, quitar }) y quien
 * guarda el formulario decide cuándo subirla.
 *  - url: foto actual (si ya tiene)
 *  - valor: { archivo: File | null, quitar: boolean }
 */
export const FotoField = ({ url, icon, valor, onChange, tono }) => {
  const input = useRef(null);
  const vista = useMemo(() => (valor.archivo ? URL.createObjectURL(valor.archivo) : null), [valor.archivo]);
  const anterior = useRef(null);
  // Libera la vista previa de la foto que se reemplazó.
  useEffect(() => {
    if (anterior.current && anterior.current !== vista) URL.revokeObjectURL(anterior.current);
    anterior.current = vista;
  }, [vista]);

  const actual = vista || (valor.quitar ? null : url);

  return (
    <div className="flex items-center gap-4">
      <Miniatura src={actual} icon={icon} size="lg" tono={tono} />
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange({ archivo: f, quitar: false }); e.target.value = ''; }} />
        <Button type="button" variant="secondary" size="sm" onClick={() => input.current?.click()}>
          <Camera size={16} /> {actual ? 'Cambiar foto' : 'Agregar foto'}
        </Button>
        {actual && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ archivo: null, quitar: Boolean(url) })}>
            <Trash2 size={16} /> Quitar
          </Button>
        )}
      </div>
    </div>
  );
};
