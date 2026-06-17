import { useState, useEffect } from 'react';
import axios from 'axios';

function StudentDashboard({ handleLogout, sisGuardado, tokenAccess }) {
  const [materias, setMaterias] = useState([]);
  const [loadingMaterias, setLoadingMaterias] = useState(false);
  const [asistenciaRegistrada, setAsistenciaRegistrada] = useState({});
  const [error, setError] = useState('');

  // Estados del SAT
  const [datosSat, setDatosSat] = useState([]);
  const [loadingSat, setLoadingSat] = useState(false);

  // NUEVOS ESTADOS: Para el control de la ventana modal del Kardex Histórico
  const [historialSelected, setHistorialSelected] = useState([]);
  const [loadingHistorial, setLoadingHistorial] = useState(false);
  const [materiaActivaNombre, setMateriaActivaNombre] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (tokenAccess) {
      const cargarDatosPortal = async () => {
        setLoadingMaterias(true);
        setLoadingSat(true);
        try {
          // Peticiones paralelas en entorno local seguro
          const resMaterias = await axios.get('http://127.0.0.1:8000/api/mis-materias/', {
            headers: { Authorization: `Bearer ${tokenAccess}` }
          });
          setMaterias(resMaterias.data);

          const resSat = await axios.get('http://127.0.0.1:8000/api/sat/estado-riesgo/', {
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

  const handleMarcarAsistencia = async (idGrupo) => {
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/marcar-asistencia/', 
        { id_grupo: idGrupo },
        { headers: { Authorization: `Bearer ${tokenAccess}` } }
      );

      setAsistenciaRegistrada(prev => ({
        ...prev,
        [idGrupo]: response.data.detail
      }));

      alert(response.data.detail);
      window.location.reload(); 
    } catch (err) {
      console.error('Error al marcar asistencia:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        alert(`Error: ${err.response.data.detail}`);
      } else {
        alert('No se puede marcar. Asegúrese de que el docente inició la clase.');
      }
    }
  };

  // NUEVA FUNCIÓN: Consulta el Kardex histórico de una materia específica
  const handleVerHistorial = async (idGrupo, materiaNombre) => {
    setLoadingHistorial(true);
    setMateriaActivaNombre(materiaNombre);
    setIsModalOpen(true);
    try {
      const response = await axios.get(`http://127.0.0.1:8000/api/estudiante/historial/?id_grupo=${idGrupo}`, {
        headers: { Authorization: `Bearer ${tokenAccess}` }
      });
      setHistorialSelected(response.data);
    } catch (err) {
      console.error('Error al consultar historial:', err);
      alert('No se pudo recuperar el registro histórico de asistencias.');
    } finally {
      setLoadingHistorial(false);
    }
  };

  const obtenerAlertaMateria = (materiaNombre) => {
    return datosSat.find(sat => sat.materia_nombre === materiaNombre);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Cabecera del Portal */}
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-xl mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Portal del Estudiante UMSS</h1>
          <p className="text-gray-400 text-sm mt-1">Código SIS: <span className="font-mono text-blue-400">{sisGuardado}</span></p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-5 rounded-lg transition-all shadow-md"
        >
          Cerrar Sesión
        </button>
      </div>

      <div className="max-w-6xl mx-auto">
        <h2 className="text-xl font-semibold mb-6 text-gray-300 border-b border-gray-700 pb-2">
          Mis Materias Inscritas y Alertas de Riesgo Académico (SAT)
        </h2>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg text-sm text-center mb-6">
            {error}
          </div>
        )}

        {loadingMaterias || loadingSat ? (
          <p className="text-center text-gray-400 py-10">Procesando métricas analíticas en tiempo real...</p>
        ) : materias.length === 0 ? (
          <p className="text-center text-gray-400 py-10">No tienes materias registradas.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {materias.map((item) => {
              const satInfo = obtenerAlertaMateria(item.materia_nombre);
              
              return (
                <div key={item.id_grupo} className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-lg hover:border-blue-500 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-blue-500/10 text-blue-400 text-xs font-semibold px-2.5 py-1 rounded-md border border-blue-500/20">
                        Cod: {item.materia_codigo}
                      </span>
                      <span className="bg-purple-500/10 text-purple-400 text-xs font-semibold px-2.5 py-1 rounded-md border border-purple-500/20">
                        Grupo {item.numero_grupo}
                      </span>
                    </div>
                    
                    <h3 className="text-lg font-bold text-white mb-2 line-clamp-2">
                      {item.materia_nombre}
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                      Docente: <span className="text-gray-300 font-medium">{item.docente_nombre}</span>
                    </p>

                    {satInfo && (
                      <div className="mt-2 p-3 bg-gray-900/60 rounded-lg border border-gray-700/50 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-gray-400 uppercase tracking-wider">Riesgo SAT:</span>
                          <span className={`text-xs font-extrabold px-2 py-0.5 rounded border ${
                            satInfo.nivel_riesgo === 'ALTO' ? 'bg-red-500/10 text-red-400 border-red-500/30' :
                            satInfo.nivel_riesgo === 'MEDIO' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' :
                            'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}>
                            {satInfo.nivel_riesgo}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-400">
                          <span>Clases: <b>{satInfo.total_clases}</b></span>
                          <span>Faltas: <b className="text-red-400">{satInfo.total_faltas}</b></span>
                        </div>
                        <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden">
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
                  <div className="mt-4 pt-4 border-t border-gray-700/50 space-y-2">
                    {asistenciaRegistrada[item.id_grupo] ? (
                      <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold py-2 px-4 rounded-lg text-sm text-center shadow-inner">
                        ✓ Presente Registrado
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleMarcarAsistencia(item.id_grupo)}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg text-sm transition-all shadow-md"
                      >
                        Registrar mi Asistencia
                      </button>
                    )}

                    {/* BOTÓN NUEVO: Desplegar Kardex */}
                    <button
                      onClick={() => handleVerHistorial(item.id_grupo, item.materia_nombre)}
                      className="w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-medium py-1.5 px-4 rounded-lg text-xs transition-all border border-gray-600"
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
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 border border-gray-700 rounded-xl max-w-lg w-full max-h-[80vh] flex flex-col shadow-2xl">
            {/* Cabecera Modal */}
            <div className="p-4 border-b border-gray-700 flex justify-between items-center">
              <div>
                <h3 className="text-md font-bold text-white">Kardex de Asistencias</h3>
                <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[280px]">{materiaActivaNombre}</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-700 p-1.5 rounded-lg text-sm transition-all"
              >
                ✕
              </button>
            </div>

            {/* Cuerpo Modal (Tabla Scollable) */}
            <div className="p-4 overflow-y-auto flex-1">
              {loadingHistorial ? (
                <p className="text-center text-gray-400 py-6 text-sm">Consultando registros históricos en PostgreSQL...</p>
              ) : historialSelected.length === 0 ? (
                <p className="text-center text-gray-400 py-6 text-sm">No se encontraron sesiones registradas para esta materia.</p>
              ) : (
                <div className="overflow-hidden border border-gray-700 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gray-900/50 text-gray-400 font-semibold border-b border-gray-700">
                        <th className="p-2.5">Fecha de la Clase</th>
                        <th className="p-2.5">Hora Marcada</th>
                        <th className="p-2.5 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700/50">
                      {historialSelected.map((row, idx) => (
                        <tr key={idx} className="hover:bg-gray-700/30 transition-all">
                          <td className="p-2.5 font-medium text-gray-300">{row.fecha}</td>
                          <td className="p-2.5 font-mono text-gray-400">{row.hora_entrada}</td>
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
            <div className="p-3 bg-gray-900/30 border-t border-gray-700 flex justify-end">
              <button
                onClick={() => setIsModalOpen(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-1.5 px-4 rounded-lg transition-all"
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