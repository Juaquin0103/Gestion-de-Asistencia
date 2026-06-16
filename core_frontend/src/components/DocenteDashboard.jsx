import { useState, useEffect } from 'react';
import axios from 'axios';

function DocenteDashboard({ handleLogout, sisGuardado, tokenAccess }) {
  const [clases, setClases] = useState([]);
  const [loadingClases, setLoadingClases] = useState(false);
  const [claseIniciadaMsg, setClaseIniciadaMsg] = useState({});
  const [error, setError] = useState('');

  // EFECTO: Carga los grupos asignados al docente automáticamente al montar el dashboard
  useEffect(() => {
    if (tokenAccess) {
      const cargarClases = async () => {
        setLoadingClases(true);
        try {
          const response = await axios.get('http://127.0.0.1:8000/api/mis-clases/', {
            headers: {
              Authorization: `Bearer ${tokenAccess}`
            }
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

  // Transacción asíncrona de apertura de clase
  const handleIniciarClase = async (idGrupo) => {
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/iniciar-clase/', 
        { id_grupo: idGrupo },
        {
          headers: {
            Authorization: `Bearer ${tokenAccess}`
          }
        }
      );
      
      setClaseIniciadaMsg(prev => ({
        ...prev,
        [idGrupo]: response.data.detail
      }));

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

      <div className="max-w-6xl mx-auto">
        <h2 className="text-xl font-semibold mb-6 text-gray-300 border-b border-gray-700 pb-2">
          Mis Grupos Asignados - Gestión Académica
        </h2>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg text-sm text-center mb-6">
            {error}
          </div>
        )}

        {loadingClases ? (
          <p className="text-center text-gray-400 py-10">Consultando registros docentes...</p>
        ) : clases.length === 0 ? (
          <p className="text-center text-gray-400 py-10">No tienes grupos asignados.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clases.map((item) => (
              <div key={item.id_grupo} className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-lg hover:border-indigo-500 transition-all flex flex-col justify-between">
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
                
                <div className="mt-6 pt-4 border-t border-gray-700/50">
                  {claseIniciadaMsg[item.id_grupo] ? (
                    <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-medium py-2.5 px-4 rounded-lg text-sm text-center shadow-inner">
                      ✓ Control Abierto Síncronamente
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleIniciarClase(item.id_grupo)}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-all shadow-md active:scale-[0.98]"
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
    </div>
  );
}

export default DocenteDashboard;