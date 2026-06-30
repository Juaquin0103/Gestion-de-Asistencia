import { useState, useEffect } from 'react';
import axios from 'axios';

function DocenteDashboard({ handleLogout, sisGuardado, tokenAccess }) {
  const [clases, setClases] = useState([]);
  const [loadingClases, setLoadingClases] = useState(false);
  const [claseIniciadaMsg, setClaseIniciadaMsg] = useState({});
  const [error, setError] = useState(''); 
  const [feedback, setFeedback] = useState(null);

  // Estados de control para la lista de alumnos en tiempo real
  const [asistenciaAlumnos, setAsistenciaAlumnos] = useState([]);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState(null);
  const [loadingReporte, setLoadingReporte] = useState(false);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const API_HOST = window.location.hostname;

  // EFECTO 1: Carga los grupos asignados al docente automáticamente al entrar
  useEffect(() => {
    if (tokenAccess) {
      const cargarClases = async () => {
        setLoadingClases(true);
        try {
          // Cambiado al endpoint unificado oficial del backend
          const response = await axios.get(`http://${API_HOST}:8000/api/docente/mis-clases/`, {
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
          const response = await axios.get(`http://${API_HOST}:8000/api/docente/reporte-diario/?id_grupo=${grupoSeleccionado}`, {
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

  useEffect(() => {
    if (!feedback?.message) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleIniciarClase = async (idGrupo) => {
    try {
      const response = await axios.post(`http://${API_HOST}:8000/api/iniciar-clase/`, 
        { id_grupo: idGrupo },
        { headers: { Authorization: `Bearer ${tokenAccess}` } }
      );
      
      setClases(prev => prev.map(item => item.id_grupo === idGrupo ? { ...item, clase_abierta: true } : item));
      setClaseIniciadaMsg(prev => ({
        ...prev,
        [idGrupo]: response.data.detail
      }));

      setGrupoSeleccionado(idGrupo);
      setFeedback({ type: 'success', message: response.data.detail });
    } catch (err) {
      console.error('Error al iniciar la clase:', err);
      if (err.response?.data?.detail) {
        setFeedback({ type: 'error', message: `Error: ${err.response.data.detail}` });
      } else {
        setFeedback({ type: 'error', message: 'No se pudo conectar con el servidor para iniciar la clase.' });
      }
    }
  };

  const handleDetenerClase = async (idGrupo) => {
    try {
      const response = await axios.post(`http://${API_HOST}:8000/api/detener-clase/`,
        { id_grupo: idGrupo },
        { headers: { Authorization: `Bearer ${tokenAccess}` } }
      );

      setClases(prev => prev.map(item => item.id_grupo === idGrupo ? { ...item, clase_abierta: false } : item));
      setClaseIniciadaMsg(prev => ({
        ...prev,
        [idGrupo]: ''
      }));
      setGrupoSeleccionado(prev => prev === idGrupo ? null : prev);
      setFeedback({ type: 'success', message: response.data.detail });
    } catch (err) {
      console.error('Error al detener la clase:', err);
      if (err.response?.data?.detail) {
        setFeedback({ type: 'error', message: `Error: ${err.response.data.detail}` });
      } else {
        setFeedback({ type: 'error', message: 'No se pudo conectar con el servidor para detener la clase.' });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(135deg,#f8fbff_0%,#eef6ff_45%,#fdfefe_100%)] text-slate-800 p-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center bg-white/90 p-6 rounded-[28px] border border-sky-100 shadow-[0_20px_70px_-25px_rgba(59,130,246,0.35)] mb-8 gap-4 backdrop-blur">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Portal del Docente</h1>
          <p className="text-slate-500 text-sm mt-1">Identificador: <span className="font-mono text-sky-700">{sisGuardado}</span></p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-rose-500 hover:bg-rose-600 text-white font-medium py-2 px-5 rounded-2xl transition-all shadow-lg shadow-rose-100"
        >
          Cerrar Sesión
        </button>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* COLUMNA 1 y 2: Listado de Grupos */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-semibold text-slate-700 border-b border-sky-100 pb-2">
            Mis Grupos Asignados - Gestión Académica
          </h2>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-2xl text-sm text-center mb-4">
              {error}
            </div>
          )}

          {feedback?.message && (
            <div className={`mb-4 rounded-2xl border px-4 py-3 text-sm shadow-lg ${feedback.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
              {feedback.message}
            </div>
          )}

          {loadingClases ? (
            <p className="text-center text-slate-500 py-10">Consultando registros docentes...</p>
          ) : clases.length === 0 ? (
            <p className="text-center text-slate-500 py-10">No tienes grupos asignados.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {clases.map((item) => (
                <div key={item.id_grupo} className={`bg-white/90 border rounded-[24px] p-6 shadow-[0_15px_50px_-28px_rgba(14,116,144,0.35)] transition-all flex flex-col justify-between ${grupoSeleccionado === item.id_grupo ? 'border-sky-300 ring-2 ring-sky-100' : 'border-sky-100 hover:border-sky-300'}`}>
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-sky-100 text-sky-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-sky-200">
                        Cod: {item.materia_codigo}
                      </span>
                      <span className="bg-violet-50 text-violet-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-violet-100">
                        Grupo {item.numero_grupo}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-4 line-clamp-2">
                      {item.materia_nombre}
                    </h3>
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
                      <p className="text-slate-500 text-xs uppercase tracking-wider">Estudiantes Inscritos</p>
                      <p className="text-2xl font-extrabold text-slate-900 mt-1">{item.total_estudiantes}</p>
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-slate-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      <label className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                        Desde
                        <input
                          type="date"
                          value={fechaInicio}
                          onChange={(e) => setFechaInicio(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-400"
                        />
                      </label>
                      <label className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                        Hasta
                        <input
                          type="date"
                          value={fechaFin}
                          onChange={(e) => setFechaFin(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-400"
                        />
                      </label>
                    </div>
                    {item.clase_abierta || claseIniciadaMsg[item.id_grupo] ? (
                      <div className="space-y-2">
                        <div className="w-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-medium py-2 px-4 rounded-2xl text-sm text-center shadow-sm">
                          ✓ Clase abierta para tomar asistencia
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setGrupoSeleccionado(item.id_grupo)}
                            className="col-span-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-1.5 px-4 rounded-2xl text-xs transition-all"
                          >
                            Ver Panel de Monitoreo
                          </button>
                          <button
                            onClick={async () => {
                              if (!fechaInicio || !fechaFin) {
                                setFeedback({ type: 'error', message: 'Seleccione una fecha de inicio y una de fin para exportar.' });
                                return;
                              }

                              try {
                                const response = await axios.get(`http://${API_HOST}:8000/api/docente/exportar-excel/?id_grupo=${item.id_grupo}&fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`, {
                                  headers: { Authorization: `Bearer ${tokenAccess}` },
                                  responseType: 'blob'
                                });

                                const contentType = response.headers['content-type'] || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                                const blob = new Blob([response.data], { type: contentType });
                                const url = window.URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = `reporte_asistencia_grupo_${item.id_grupo}.xlsx`;
                                document.body.appendChild(link);
                                link.click();
                                link.remove();
                                window.URL.revokeObjectURL(url);
                                setFeedback({ type: 'success', message: 'Reporte descargado para el rango seleccionado.' });
                              } catch (err) {
                                console.error('Error al descargar el reporte Excel:', err);
                                setFeedback({ type: 'error', message: err.response?.data?.detail || 'No se pudo generar el reporte Excel.' });
                              }
                            }}
                            className="col-span-1 bg-sky-600 hover:bg-sky-700 text-white font-medium py-1.5 px-4 rounded-2xl text-xs transition-all shadow-md shadow-sky-100"
                          >
                            Descargar Excel
                          </button>
                        </div>
                        <button
                          onClick={() => handleDetenerClase(item.id_grupo)}
                          className="w-full bg-rose-500 hover:bg-rose-600 text-white font-medium py-2 px-4 rounded-2xl text-sm transition-all shadow-md shadow-rose-100"
                        >
                          Detener Clase
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleIniciarClase(item.id_grupo)}
                        className="w-full bg-sky-600 hover:bg-sky-700 text-white font-medium py-2.5 px-4 rounded-2xl text-sm transition-all shadow-lg shadow-sky-200"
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
        <div className="bg-white/90 border border-sky-100 rounded-[24px] p-6 shadow-[0_15px_50px_-28px_rgba(14,116,144,0.35)] h-fit">
          <h2 className="text-lg font-bold text-slate-800 border-b border-sky-100 pb-2 mb-4 tracking-tight">
            🔴 Monitor de Lista en Vivo
          </h2>

          {!grupoSeleccionado ? (
            <p className="text-sm text-slate-500 text-center py-8 italic">
              Seleccione o inicie una clase para ver a los estudiantes conectados.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs text-slate-500 bg-slate-50 p-2 rounded-2xl border border-slate-200">
                <span>Estado: <b className="text-emerald-600 animate-pulse">Transmitiendo</b></span>
                {loadingReporte && <span className="text-[10px] text-slate-400">Sincronizando...</span>}
              </div>

              {asistenciaAlumnos.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">Iniciando los registros de control diario...</p>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {asistenciaAlumnos.map((alumno, index) => (
                    <div key={index} className="bg-slate-50 border border-slate-200 p-3 rounded-2xl flex justify-between items-center transition-all hover:bg-sky-50/70">
                      <div>
                        <p className="text-sm font-bold text-slate-900 line-clamp-1">{alumno.estudiante_nombre}</p>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">SIS: {alumno.estudiante_sis}</p>
                      </div>
                      <div className="text-right">
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border block w-fit ml-auto ${
                          alumno.estado === 'ASISTENCIA' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {alumno.estado}
                        </span>
                        {/* Corregida la interpolación de texto para que pinte la hora correctamente */}
                        <p className="text-[10px] text-slate-500 mt-1">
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