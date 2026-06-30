import { useState, useEffect } from 'react';
import axios from 'axios';

function StudentDashboard({ handleLogout, sisGuardado, tokenAccess }) {
  const [materias, setMaterias] = useState([]);
  const [loadingMaterias, setLoadingMaterias] = useState(false);
  const [asistenciaRegistrada, setAsistenciaRegistrada] = useState({});
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Estados del SAT
  const [datosSat, setDatosSat] = useState([]);
  const [loadingSat, setLoadingSat] = useState(false);

  // NUEVOS ESTADOS: Para el control de la ventana modal del Kardex Histórico
  const [historialSelected, setHistorialSelected] = useState([]);
  const [loadingHistorial, setLoadingHistorial] = useState(false);
  const [materiaActivaNombre, setMateriaActivaNombre] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const API_HOST = window.location.hostname;

  useEffect(() => {
    if (tokenAccess) {
      const cargarDatosPortal = async () => {
        setLoadingMaterias(true);
        setLoadingSat(true);
        try {
          // Peticiones paralelas en entorno local seguro
          const resMaterias = await axios.get(`http://${API_HOST}:8000/api/mis-materias/`, {
            headers: { Authorization: `Bearer ${tokenAccess}` }
          });
          setMaterias(resMaterias.data);

          const resSat = await axios.get(`http://${API_HOST}:8000/api/sat/estado-riesgo/`, {
            headers: { Authorization: `Bearer ${tokenAccess}` }
          });
          setDatosSat(resSat.data);

        } catch (err) {
          console.error('Error al cargar datos del estudiante:', err);
          setError('No se pudieron obtener los datos académicos actualizados.');
        } finally {
          setLoadingMaterias(false);
          setLoadingSat(false);
        }
      };
      cargarDatosPortal();
    }
  }, [tokenAccess]);

  useEffect(() => {
    if (!feedback?.message) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleMarcarAsistencia = async (idGrupo) => {
    try {
      const response = await axios.post(`http://${API_HOST}:8000/api/marcar-asistencia/`, 
        { id_grupo: idGrupo },
        { headers: { Authorization: `Bearer ${tokenAccess}` } }
      );

      setAsistenciaRegistrada(prev => ({
        ...prev,
        [idGrupo]: response.data.detail
      }));

      setFeedback({ type: 'success', message: response.data.detail });
    } catch (err) {
      console.error('Error al marcar asistencia:', err);
      if (err.response?.data?.detail) {
        setFeedback({ type: 'error', message: `Error: ${err.response.data.detail}` });
      } else {
        setFeedback({ type: 'error', message: 'No se puede marcar. Asegúrese de que el docente inició la clase.' });
      }
    }
  };

  const handleMarcarSalida = async (idGrupo, tipo = 'definitiva') => {
    try {
      const response = await axios.post(`http://${API_HOST}:8000/api/marcar-salida/`,
        { id_grupo: idGrupo, tipo },
        { headers: { Authorization: `Bearer ${tokenAccess}` } }
      );

      setFeedback({ type: 'success', message: response.data.detail });
      // refresh minimal: update historial and SAT
      const resSat = await axios.get(`http://${API_HOST}:8000/api/sat/estado-riesgo/`, {
        headers: { Authorization: `Bearer ${tokenAccess}` }
      });
      setDatosSat(resSat.data);

    } catch (err) {
      console.error('Error al marcar salida:', err);
      setFeedback({ type: 'error', message: 'No se pudo registrar la salida. Intenta nuevamente.' });
    }
  };

  // NUEVA FUNCIÓN: Consulta el Kardex histórico de una materia específica
  const handleVerHistorial = async (idGrupo, materiaNombre) => {
    setLoadingHistorial(true);
    setMateriaActivaNombre(materiaNombre);
    setIsModalOpen(true);
    try {
      const response = await axios.get(`http://${API_HOST}:8000/api/estudiante/historial/?id_grupo=${idGrupo}`, {
        headers: { Authorization: `Bearer ${tokenAccess}` }
      });
      setHistorialSelected(response.data);
    } catch (err) {
      console.error('Error al consultar historial:', err);
      setFeedback({ type: 'error', message: 'No se pudo recuperar el registro histórico de asistencias.' });
    } finally {
      setLoadingHistorial(false);
    }
  };

  const obtenerAlertaMateria = (materiaNombre) => {
    return datosSat.find(sat => sat.materia_nombre === materiaNombre);
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(135deg,#f8fbff_0%,#eef6ff_45%,#fdfefe_100%)] text-slate-800 p-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center bg-white/90 p-6 rounded-[28px] border border-sky-100 shadow-[0_20px_70px_-25px_rgba(59,130,246,0.35)] mb-8 gap-4 backdrop-blur">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Portal del Estudiante</h1>
          <p className="text-slate-500 text-sm mt-1">Código SIS: <span className="font-mono text-sky-700">{sisGuardado}</span></p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-rose-500 hover:bg-rose-600 text-white font-medium py-2 px-5 rounded-2xl transition-all shadow-lg shadow-rose-100"
        >
          Cerrar Sesión
        </button>
      </div>

      <div className="max-w-6xl mx-auto">
        <h2 className="text-xl font-semibold mb-6 text-slate-700 border-b border-sky-100 pb-2">
          Mis Materias Inscritas y Alertas de Riesgo Académico (SAT)
        </h2>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-2xl text-sm text-center mb-6">
            {error}
          </div>
        )}

        {feedback?.message && (
          <div className={`mb-6 rounded-2xl border px-4 py-3 text-sm shadow-lg ${feedback.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
            {feedback.message}
          </div>
        )}

        {loadingMaterias || loadingSat ? (
          <p className="text-center text-slate-500 py-10">Procesando métricas analíticas en tiempo real...</p>
        ) : materias.length === 0 ? (
          <p className="text-center text-slate-500 py-10">No tienes materias registradas.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {materias.map((item) => {
              const satInfo = obtenerAlertaMateria(item.materia_nombre);
              
              return (
                <div key={item.id_grupo} className="bg-white/90 border border-sky-100 rounded-[24px] p-6 shadow-[0_15px_50px_-28px_rgba(14,116,144,0.35)] hover:-translate-y-1 hover:shadow-[0_20px_60px_-24px_rgba(14,116,144,0.4)] transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-sky-100 text-sky-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-sky-200">
                        Cod: {item.materia_codigo}
                      </span>
                      <span className="bg-violet-50 text-violet-700 text-xs font-semibold px-2.5 py-1 rounded-full border border-violet-100">
                        Grupo {item.numero_grupo}
                      </span>
                    </div>
                    
                    <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2">
                      {item.materia_nombre}
                    </h3>
                    <p className="text-slate-500 text-sm mb-4">
                      Docente: <span className="text-slate-700 font-medium">{item.docente_nombre}</span>
                    </p>

                    {satInfo && (
                      <div className="mt-2 p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-500 uppercase tracking-wider">Riesgo SAT:</span>
                          <span className={`text-xs font-extrabold px-2 py-0.5 rounded border ${
                            satInfo.nivel_riesgo === 'ALTO' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
                            satInfo.nivel_riesgo === 'MEDIO' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' :
                            'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}>
                            {satInfo.nivel_riesgo}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>Clases: <b>{satInfo.total_clases}</b></span>
                          <span>Faltas: <b className="text-red-400">{satInfo.total_faltas}</b></span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-500 ${
                              satInfo.nivel_riesgo === 'ALTO' ? 'bg-red-500' :
                              satInfo.nivel_riesgo === 'MEDIO' ? 'bg-yellow-500' :
                              'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.max(satInfo.porcentaje_faltas, 5)}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Botonera de acciones duplicada */}
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                    {asistenciaRegistrada[item.id_grupo] ? (
                      <div className="w-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold py-2 px-4 rounded-2xl text-sm text-center shadow-sm">
                        ✓ Presente Registrado
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleMarcarAsistencia(item.id_grupo)}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-2xl text-sm transition-all shadow-lg shadow-emerald-100"
                      >
                        Registrar mi Asistencia
                      </button>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleMarcarSalida(item.id_grupo, 'temporal')}
                        className="w-1/2 mt-2 bg-amber-500 hover:bg-amber-600 text-white font-medium py-2 px-2 rounded-2xl text-xs transition-all shadow-md shadow-amber-100"
                      >
                        Salida Temporal
                      </button>
                      <button
                        onClick={() => handleMarcarSalida(item.id_grupo, 'definitiva')}
                        className="w-1/2 mt-2 bg-rose-500 hover:bg-rose-600 text-white font-medium py-2 px-2 rounded-2xl text-xs transition-all shadow-md shadow-rose-100"
                      >
                        Salida Definitiva
                      </button>
                    </div>

                    {/* BOTÓN NUEVO: Desplegar Kardex */}
                    <button
                      onClick={() => handleVerHistorial(item.id_grupo, item.materia_nombre)}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-1.5 px-4 rounded-2xl text-xs transition-all border border-slate-200"
                    >
                      📊 Ver Kardex Histórico
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* COMPONENTE MODAL INTERACTIVO: Tabla del Kardex de Asistencias */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-sky-100 rounded-[24px] max-w-lg w-full max-h-[80vh] flex flex-col shadow-2xl">
            {/* Cabecera Modal */}
            <div className="p-4 border-b border-slate-200 flex justify-between items-center">
              <div>
                <h3 className="text-md font-bold text-slate-900">Kardex de Asistencias</h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[280px]">{materiaActivaNombre}</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 p-1.5 rounded-lg text-sm transition-all"
              >
                ✕
              </button>
            </div>

            {/* Cuerpo Modal (Tabla Scollable) */}
            <div className="p-4 overflow-y-auto flex-1">
              {loadingHistorial ? (
                <p className="text-center text-slate-500 py-6 text-sm">Consultando registros históricos en PostgreSQL...</p>
              ) : historialSelected.length === 0 ? (
                <p className="text-center text-slate-500 py-6 text-sm">No se encontraron sesiones registradas para esta materia.</p>
              ) : (
                <div className="overflow-hidden border border-slate-200 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-sky-50 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="p-2.5">Fecha de la Clase</th>
                        <th className="p-2.5">Hora Marcada</th>
                        <th className="p-2.5 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700/50">
                      {historialSelected.map((row, idx) => (
                        <tr key={idx} className="hover:bg-sky-50/70 transition-all">
                          <td className="p-2.5 font-medium text-slate-700">{row.fecha}</td>
                          <td className="p-2.5 font-mono text-slate-500">{row.hora_entrada}</td>
                          <td className="p-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              row.estado === 'ASISTENCIA' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}>
                              {row.estado}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Pie de Modal */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsModalOpen(false)}
                className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold py-1.5 px-4 rounded-2xl transition-all"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDashboard;