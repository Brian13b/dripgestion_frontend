import { PageHeader, HeaderAction } from '../../components/primitives/PageHeader';
import { PageContent } from '../../components/primitives/PageContent';
import { LoadingState, EmptyState } from '../../components/primitives/StateBlock';
import { useConfirm } from '../../components/primitives/ConfirmContext';
import { Button } from '../../components/primitives/Button';
import React, { useState, useEffect, useContext } from 'react';
import { ArrowLeft, Plus, Shield, Truck, Pencil, UserX, UserCheck } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { userService } from '../../api/userService';
import { UsuarioModal } from './UsuarioModal';
import { notify } from '../../lib/notify';
import { stagger } from '../../lib/motion';

export const EquipoView = () => {
  const confirm = useConfirm();
  const { user } = useContext(AuthContext);
  const [equipo, setEquipo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [usuarioEditandoId, setUsuarioEditandoId] = useState(null);

  const fetchEquipo = async () => {
    try {
      const data = await userService.getEquipo();
      setEquipo(data);
    } catch (error) {
      notify.error(error, "Error al cargar equipo");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEquipo(); }, []);

  const handleEditar = (id) => {
    setUsuarioEditandoId(id);
    setIsModalOpen(true);
  };

  const handleNuevo = () => {
    setUsuarioEditandoId(null);
    setIsModalOpen(true);
  };

  const handleEliminar = async (id) => {
    if (!(await confirm({ title: 'Eliminar usuario', message: 'El usuario ya no va a poder ingresar al sistema.', confirmLabel: 'Eliminar' }))) return;
    try {
      await userService.eliminarUsuario(id);
      notify.success("Usuario eliminado");
      setIsModalOpen(false);
      fetchEquipo();
    } catch (error) {
      notify.error(error, "No se pudo eliminar el usuario");
      console.error(error);
    }
  };

  const handleCambiarEstado = async (miembro) => {
    const nombre = miembro.full_name || miembro.username;
    const activar = !miembro.is_active;
    const confirmado = await confirm(activar
      ? { title: 'Activar usuario', message: `${nombre} va a poder volver a ingresar al sistema.`, confirmLabel: 'Activar', tone: 'primary' }
      : { title: 'Desactivar usuario', message: `${nombre} no va a poder ingresar al sistema. Su historial se conserva y lo podés volver a activar.`, confirmLabel: 'Desactivar' });
    if (!confirmado) return;
    try {
      await userService.actualizarUsuario(miembro.id, { is_active: activar });
      notify.success(activar ? `${nombre} activado` : `${nombre} desactivado`);
      fetchEquipo();
    } catch (error) {
      notify.error(error, "No se pudo cambiar el estado del usuario");
      console.error(error);
    }
  };

  const handleLogoutRemoto = async (id, nombre) => {
    if (!(await confirm({ title: 'Cerrar sesiones', message: `Se van a cerrar todas las sesiones activas de ${nombre}.`, confirmLabel: 'Cerrar sesiones' }))) return;
    try {
      await userService.logoutAllDevices(id);
      notify.success(`Sesiones de ${nombre} cerradas correctamente`);
    } catch (error) {
      notify.error(error, "No se pudo cerrar la sesión");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24 font-sans">
      <PageHeader
        title="Mi Equipo"
        subtitle="Repartidores y accesos"
        actions={<HeaderAction icon={Plus} label="Nuevo Usuario" onClick={handleNuevo} />}
      />

      <PageContent className="grid grid-cols-1 xl:grid-cols-2 gap-4 content-start">
        {loading ? (
          <div className="col-span-full"><LoadingState label="Cargando equipo..." /></div>
        ) : equipo.map((miembro, i) => (
          <div key={miembro.id} style={stagger(i)} className="anim-rise bg-white p-5 rounded-3xl border border-primary-light/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className={`flex items-center gap-4 min-w-0 ${miembro.is_active ? '' : 'opacity-50'}`}>
              <div className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${miembro.role === 'admin' ? 'bg-aviso-100 text-aviso-600' : 'bg-primary-light/20 text-primary'}`}>
                {miembro.role === 'admin' ? <Shield size={24}/> : <Truck size={24}/>}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-primary-dark text-lg leading-tight">{miembro.full_name}</p>
                <p className="text-sm text-secondary font-medium">{miembro.username} • <span className="capitalize">{miembro.role}</span>{!miembro.is_active && <span className="font-bold text-danger"> • Desactivado</span>}</p>
              </div>
            </div>
            
            <div className="flex gap-2 shrink-0 self-end sm:self-auto">
              <Button
                onClick={() => handleEditar(miembro.id)}
                title="Editar usuario"
                aria-label="Editar usuario"
                variant="soft" size="sm" iconOnly
              >
                <Pencil size={20} />
              </Button>
              {miembro.id !== user?.id && (
                <Button
                  onClick={() => handleCambiarEstado(miembro)}
                  title={miembro.is_active ? 'Desactivar usuario' : 'Activar usuario'}
                  aria-label={miembro.is_active ? 'Desactivar usuario' : 'Activar usuario'}
                  variant={miembro.is_active ? 'dangerSoft' : 'successSoft'} size="sm" iconOnly
                >
                  {miembro.is_active ? <UserX size={20} /> : <UserCheck size={20} />}
                </Button>
              )}
            </div>
          </div>
        ))}
      </PageContent>

      <UsuarioModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        userId={usuarioEditandoId} 
        onSuccess={fetchEquipo} 
        esPropio={usuarioEditandoId === user?.id}
        onCerrarSesiones={handleLogoutRemoto}
        onEliminar={handleEliminar}
      />
    </div>
  );
};