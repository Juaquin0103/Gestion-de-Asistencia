import { useState, useEffect } from 'react';
import axios from 'axios';

function DocenteDashboard({ handleLogout, sisGuardado, tokenAccess }) {
  const [clases, setClases] = useState([]);
  const [loadingClases, setLoadingClases] = useState(false);
  const [claseIniciadaMsg, setClaseIniciadaMsg] = useState({});
  const [error, setError] = useState(''); 

  // Estados de control para la lista de alumnos en tiempo real
  const [asistenciaAlumnos, setAsistenciaAlumnos] = useState([]);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState(null);
  const [loadingReporte, setLoadingReporte] = useState(false);

  // EFECTO 1: Carga los grupos asignados al docente automáticamente al entrar
  useEffect(() => {
    if (tokenAccess) {
      const cargarClases = async () => {
        setLoadingClases(true);
        try {
          // Cambiado al endpoint unificado oficial del backend
          const response = await axios.get('http://127.0.0.1:8000/api/docente/mis-clases/', {
            headers: { Authorization: `Bearer ${tokenAccess}` }
          });
          setClases(response.data);
        } catch (err) {
          console.error('Error al cargar clases del docente:', err);
          setError('No se pudieron obtener tus materias asignadas.');
        } finally { 
          setLoadingClases(false);
        }
      };
      cargarClases();
    }
  }, [tokenAccess]);

  // EFECTO 2: Monitorea la asistencia en tiempo real mediante tu sistema de polling cada 5 segundos
  useEffect(() => {
    if (tokenAccess && grupoSeleccionado) {
      const obtenerListaDiaria = async () => {
        setLoadingReporte(true);
        try {
          const response = await axios.get(`http://127.0.0.1:8000/api/docente/reporte-diario/?id_grupo=${grupoSeleccionado}`, {
            headers: { Authorization: `Bearer ${tokenAccess}` }
          });
          setAsistenciaAlumnos(response.data.alumnos);
        } catch (err) {
          console.error('Error al obtener reporte diario:', err);
          setError('Error al sincronizar la lista de asistencia.');
        } finally {
          setLoadingReporte(false);
        }
      };

      obtenerListaDiaria();
      const intervalo = setInterval(obtenerListaDiaria, 5000);
      return () => clearInterval(intervalo);
    }
  }, [tokenAccess, grupoSeleccionado]);

  const handleIniciarClase = async (idGrupo) => {
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/iniciar-clase/', 
        { id_grupo: idGrupo },
        { headers: { Authorization: `Bearer ${tokenAccess}` } }
      );
      
      setClaseIniciadaMsg(prev => ({
        ...prev,
        [idGrupo]: response.data.detail
      }));

      setGrupoSeleccionado(idGrupo);
      alert(response.data.detail);
    } catch (err) {
      console.error('Error al iniciar la clase:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        alert(`Error: ${err.response.data.detail}`);
      } else {
        alert('No se pudo conectar con el servidor para iniciar la clase.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Navbar Docente */}
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-xl mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-400">Portal del Docente UMSS</h1>
          <p className="text-gray-400 text-sm mt-1">Identificador: <span className="font-mono text-gray-300">{sisGuardado}</span></p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-5 rounded-lg transition-all shadow-md"
        >
          Cerrar Sesión
        </button>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* COLUMNA 1 y 2: Listado de Grupos */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-semibold text-gray-300 border-b border-gray-700 pb-2">
            Mis Grupos Asignados - Gestión Académica
          </h2>

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg text-sm text-center mb-4">
              {error}
            </div>
          )}

          {loadingClases ? (
            <p className="text-center text-gray-400 py-10">Consultando registros docentes...</p>
          ) : clases.length === 0 ? (
            <p className="text-center text-gray-400 py-10">No tienes grupos asignados.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {clases.map((item) => (
                <div key={item.id_grupo} className={`bg-gray-800 border rounded-xl p-6 shadow-lg transition-all flex flex-col justify-between ${grupoSeleccionado === item.id_grupo ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-gray-700 hover:border-indigo-500'}`}>
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-indigo-500/10 text-indigo-400 text-xs font-semibold px-2.5 py-1 rounded-md border border-indigo-500/20">
                        Cod: {item.materia_codigo}
                      </span>
                      <span className="bg-purple-500/10 text-purple-400 text-xs font-semibold px-2.5 py-1 rounded-md border border-purple-500/20">
                        Grupo {item.numero_grupo}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-4 line-clamp-2">
                      {item.materia_nombre}
                    </h3>
                    <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/30">
                      <p className="text-gray-400 text-xs uppercase tracking-wider">Estudiantes Inscritos</p>
                      <p className="text-2xl font-extrabold text-white mt-1">{item.total_estudiantes}</p>
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-gray-700/50 space-y-2">
                    {claseIniciadaMsg[item.id_grupo] || grupoSeleccionado === item.id_grupo ? (
                      <div className="space-y-2">
                        <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-medium py-2 px-4 rounded-lg text-sm text-center shadow-inner">
                          ✓ Control Abierto Síncronamente
                        </div>
                        <button
                          onClick={() => setGrupoSeleccionado(item.id_grupo)}
                          className="w-full bg-gray-700 hover:bg-gray-600 text-white font-medium py-1.5 px-4 rounded-lg text-xs transition-all"
                        >
                          Ver Panel de Monitoreo
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleIniciarClase(item.id_grupo)}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-all shadow-md"
                      >
                        Iniciar Registro de Asistencia
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* COLUMNA 3: MONITOR DE LISTA EN TIEMPO REAL */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-xl h-fit">
          <h2 className="text-lg font-bold text-indigo-400 border-b border-gray-700 pb-2 mb-4 tracking-tight">
            🔴 Monitor de Lista en Vivo
          </h2>

          {!grupoSeleccionado ? (
            <p className="text-sm text-gray-400 text-center py-8 italic">
              Seleccione o inicie una clase para ver a los estudiantes conectados.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs text-gray-400 bg-gray-900/40 p-2 rounded border border-gray-700/30">
                <span>Estado: <b className="text-emerald-400 animate-pulse">Transmitiendo</b></span>
                {loadingReporte && <span className="text-[10px] text-gray-500">Sincronizando...</span>}
              </div>

              {asistenciaAlumnos.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">Iniciando los registros de control diario...</p>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {asistenciaAlumnos.map((alumno, index) => (
                    <div key={index} className="bg-gray-900/60 border border-gray-700/50 p-3 rounded-lg flex justify-between items-center transition-all hover:bg-gray-900">
                      <div>
                        <p className="text-sm font-bold text-white line-clamp-1">{alumno.estudiante_nombre}</p>
                        <p className="text-[11px] font-mono text-gray-400 mt-0.5">SIS: {alumno.estudiante_sis}</p>
                      </div>
                      <div className="text-right">
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border block w-fit ml-auto ${
                          alumno.estado === 'ASISTENCIA' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'
                        }`}>
                          {alumno.estado}
                        </span>
                        {/* Corregida la interpolación de texto para que pinte la hora correctamente */}
                        <p className="text-[10px] text-gray-500 mt-1">
                          {alumno.hora_entrada !== "N/A" ? `⏱ ${alumno.hora_entrada}` : '━:━:━'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DocenteDashboard;