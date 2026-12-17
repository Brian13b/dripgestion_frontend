import React, { useEffect, useRef, useState, useContext } from 'react';
import { Button } from '../../components/primitives/Button';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { Droplet, Eye, EyeOff, Lock, MessageCircle, ShieldCheck, User } from 'lucide-react';
import { BotonInstalar } from '../../components/ui/BotonInstalar';
import { notify } from '../../lib/notify';
import { urlWhatsapp } from '../../lib/whatsapp';

// Blanco u oscuro según la luminancia del fondo (fórmula WCAG).
const textoSobre = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#FFFFFF';
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#1C1917' : '#FFFFFF';
};

export const Login = () => {
  const { login, user } = useContext(AuthContext);
  const { tenant } = useTenant();

  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  
  const [isTransitioning, setIsTransitioning] = useState(false);
  // true mientras este componente hace el login: evita que el efecto de abajo
  // navegue antes de que termine la animación de entrada.
  const loginInFlight = useRef(false);
  const redirectTimer = useRef(null);

  const isRootDomain = !tenant || !tenant.id;

  const homeByRole = (role) => {
    const r = role?.toLowerCase();
    if (r === 'superadmin') return '/superadmin';
    if (r === 'cliente') return '/mi-portal';
    return '/dashboard';
  };

  // Sesión ya iniciada (ej. volver a /login): redirigir sin animación.
  useEffect(() => {
    if (user && !loginInFlight.current) navigate(homeByRole(user.role), { replace: true });
  }, [user, navigate]);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    loginInFlight.current = true;

    try {
      const userData = await login(username, password, tenant?.id);

      if (!userData) {
        loginInFlight.current = false;
        notify.error('Credenciales incorrectas');
        setIsLoading(false);
        return;
      }

      // 1) la capa se expande (600ms)  2) el contenido aparece  3) navegamos
      setIsTransitioning(true);
      redirectTimer.current = setTimeout(() => {
        navigate(homeByRole(userData.role), { replace: true });
      }, 1100);
    } catch (error) {
      console.error('Error en login:', error);
      loginInFlight.current = false;
      notify.error(error, 'Credenciales incorrectas o problemas de conexión');
      setIsLoading(false);
    }
  };

  // Sin WhatsApp cargado por la empresa no hay a quien escribir: no se muestra el boton.
  const whatsappPin = urlWhatsapp(tenant?.whatsapp, 'Hola! Necesito ayuda para ingresar al sistema.');
  const whatsappPinOlvido = urlWhatsapp(
    tenant?.whatsapp,
    `Hola! Olvidé mi contraseña/PIN${username ? `. Mi usuario es ${username}` : ''}.`
  );
  const handlePedirPorWhatsApp = () => {
    const url = showRecovery ? whatsappPinOlvido : whatsappPin;
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  // El dueño elige el color oscuro: el texto sobre el panel se adapta para que siempre se lea.
  const onDark = textoSobre(tenant?.color_primario_dark || '#1C1917');

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row relative overflow-hidden">
      
      {/* CAPA DE TRANSICIÓN: círculo que se expande desde el botón de ingreso */}
      <div
        aria-hidden={!isTransitioning}
        className="absolute inset-0 bg-primary-dark z-50 flex flex-col items-center justify-center text-white pointer-events-none"
        style={{
          clipPath: isTransitioning ? 'circle(150% at 50% 75%)' : 'circle(0% at 50% 75%)',
          transition: 'clip-path 600ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        <div
          className="flex flex-col items-center"
          style={{
            opacity: isTransitioning ? 1 : 0,
            transform: isTransitioning ? 'none' : 'translateY(8px)',
            transition: 'opacity 300ms ease-out 250ms, transform 300ms cubic-bezier(0.23, 1, 0.32, 1) 250ms',
          }}
        >
          <div className="w-24 h-24 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center mb-5 anim-pulse-soft">
            <Droplet size={52} className="text-white fill-white/20" />
          </div>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight">Cargando tu espacio...</h2>
        </div>
      </div>

      {/* Lado Izquierdo: marca */}
      <div className="relative overflow-hidden bg-primary-dark lg:w-[46%] lg:min-h-screen flex flex-col justify-between px-8 md:px-14 pt-10 pb-24 lg:py-14 z-10 rounded-b-[2rem] lg:rounded-none"
        style={{ color: onDark }}>
        {/* Anillos concéntricos: el único recurso decorativo */}
        <svg aria-hidden="true" className="absolute -left-40 -bottom-40 w-[34rem] h-[34rem] text-primary opacity-[0.14] pointer-events-none" viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="200" cy="200" r="60" />
          <circle cx="200" cy="200" r="110" />
          <circle cx="200" cy="200" r="160" />
          <circle cx="200" cy="200" r="210" />
        </svg>
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(60% 50% at 0% 100%, rgb(232 106 31 / 0.18), transparent 70%)' }} />

        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 lg:w-20 lg:h-20 bg-white rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-lg shadow-black/30">
            {tenant?.logo_url ? (
              <img
                src={tenant.logo_url}
                alt={`Logo de ${tenant.nombre}`}
                className="w-full h-full object-contain p-2"
              />
            ) : isRootDomain ? (
              <ShieldCheck size={36} className="text-primary" strokeWidth={1.75} />
            ) : (
              <Droplet size={36} className="text-primary" strokeWidth={1.75} />
            )}
          </div>
          <h1 className="lg:hidden text-2xl font-bold tracking-tight leading-tight">
            {tenant?.nombre || 'Drip Gestión'}
          </h1>
        </div>

        <div className="relative hidden lg:block max-w-md">
          <h1 className="text-5xl font-bold tracking-tight leading-[1.05]">
            {tenant?.nombre || 'Drip Gestión'}
          </h1>
          <p className="mt-4 text-lg leading-relaxed opacity-70">
            {isRootDomain
              ? 'Administración central de la plataforma.'
              : 'Pedidos, stock y reparto de tu distribuidora en un solo lugar.'}
          </p>
        </div>

        <p className="relative hidden lg:block text-sm opacity-45">
          {isRootDomain ? 'Panel de administración' : 'Gestión y distribución'}
        </p>
      </div>

      {/* Lado Derecho: formulario */}
      <div className="flex-1 px-5 -mt-16 lg:mt-0 mb-8 lg:mb-0 z-20 flex items-center justify-center">
        <div className="bg-white lg:bg-transparent rounded-3xl lg:rounded-none shadow-xl shadow-black/5 lg:shadow-none p-7 md:p-10 lg:p-0 w-full max-w-sm md:max-w-md lg:max-w-sm">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-primary-dark tracking-tight">
              Iniciá sesión
            </h2>
            <p className="text-secondary mt-2">
              {isRootDomain ? 'Ingresá con tu usuario administrador.' : 'Para administradores, empleados y clientes.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-user" className="block text-sm font-semibold text-primary-dark mb-2">
                {isRootDomain ? 'Usuario' : 'Usuario o teléfono'}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User size={19} className="text-secondary" />
                </div>
                <input
                  id="login-user"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="field field-lg pl-12 pr-4"
                  placeholder={isRootDomain ? 'Ej: brian_admin' : 'Ej: 261-1234567'}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-sm font-semibold text-primary-dark mb-2">
                Contraseña o PIN
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock size={19} className="text-secondary" />
                </div>
                <input
                  id="login-pass"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field field-lg pl-12 pr-12"
                  placeholder="••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-secondary hover:text-primary-dark transition-colors focus-visible:outline-none focus-visible:text-primary"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              variant="dark" size="lg" fullWidth
            >
              {isLoading ? 'Verificando...' : 'Ingresar'}
            </Button>
          </form>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowRecovery((v) => !v)}
              aria-expanded={showRecovery}
              aria-controls="login-recovery"
              className="text-sm font-semibold text-primary hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary rounded"
            >
              ¿Olvidaste tu contraseña o PIN?
            </button>

            {showRecovery && (
              <div id="login-recovery" className="mt-3 rounded-2xl bg-sand-50 border border-sand-100 p-4 text-sm text-secondary leading-relaxed">
                {isRootDomain ? (
                  <p>Pedile a otro administrador de la plataforma que restablezca tu acceso.</p>
                ) : (
                  <>
                    <p>
                      Tu contraseña o PIN se restablece desde la empresa: un administrador te asigna uno nuevo y podés cambiarlo después desde tu perfil.
                    </p>
                    {whatsappPinOlvido && (
                      <p className="mt-2 font-medium text-primary-dark">
                        Escribinos por WhatsApp y te lo restablecemos.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {!isRootDomain && whatsappPin && (
            <div className="mt-6">
              <Button
                onClick={handlePedirPorWhatsApp}
                variant="whatsapp" size="lg" fullWidth
              >
                <MessageCircle size={20} />
                Hablar con la empresa por WhatsApp
              </Button>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-sand-100 flex flex-col items-center gap-3">
            <p className="text-sm text-secondary">Instalá la app en tu celular</p>
            <BotonInstalar />
          </div>
        </div>
      </div>
    </div>
  );
};
