import { useState, useEffect } from 'react';
import axios from 'axios';

function StudentDashboard({ handleLogout, sisGuardado, tokenAccess }) {
  const [materias, setMaterias] = useState([]);
  const [loadingMaterias, setLoadingMaterias] = useState(false);
  const [asistenciaRegistrada, setAsistenciaRegistrada] = useState({});
  const [error, setError] = useState('');

  // EFECTO: Consulta las materias del estudiante de forma automática al montar el dashboard
  useEffect(() => {
    if (tokenAccess) {
      const cargarMaterias = async () => {
        setLoadingMaterias(true);
        try {
          const response = await axios.get('http://127.0.0.1:8000/api/mis-materias/', {
            headers: {
              Authorization: `Bearer ${tokenAccess}`
            }
          });
          setMaterias(response.data);
        } catch (err) {
          console.error('Error al cargar materias:', err);
          setError('No se pudieron obtener tus materias del semestre.');
        } finally {
          setLoadingMaterias(false);
        }
      };
      cargarMaterias();
    }
  }, [tokenAccess]);

  // Transacción asíncrona de marcado
  const handleMarcarAsistencia = async (idGrupo) => {
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/marcar-asistencia/', 
        { id_grupo: idGrupo },
        {
          headers: {
            Authorization: `Bearer ${tokenAccess}`
          }
        }
      );

      setAsistenciaRegistrada(prev => ({
        ...prev,
        [idGrupo]: response.data.detail
      }));

      alert(response.data.detail);
    } catch (err) {
      console.error('Error al marcar asistencia:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        alert(`Error: ${err.response.data.detail}`);
      } else {
        alert('No se puede marcar. Asegúrese de que el docente inició la clase.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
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
          Mis Materias Inscritas - Semestre Actual
        </h2>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg text-sm text-center mb-6">
            {error}
          </div>
        )}

        {loadingMaterias ? (
          <p className="text-center text-gray-400 py-10">Cargando tus materias del WebSISS...</p>
        ) : materias.length === 0 ? (
          <p className="text-center text-gray-400 py-10">No tienes materias registradas.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {materias.map((item) => (
              <div key={item.id_grupo} className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-lg hover:border-blue-500 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <span className="bg-blue-500/10 text-blue-400 text-xs font-semibold px-2.5 py-1 rounded-md border border-blue-500/20">
                      Cod: {item.materia_codigo}
                    </span>
                    <span className="bg-emerald-500/10 text-emerald-400 text-xs font-semibold px-2.5 py-1 rounded-md border border-emerald-500/20">
                      Grupo {item.numero_grupo}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2 line-clamp-2">
                    {item.materia_nombre}
                  </h3>
                  <p className="text-gray-400 text-sm">
                    Docente: <span className="text-gray-300 font-medium">{item.docente_nombre}</span>
                  </p>
                </div>
                
                <div className="mt-6 pt-4 border-t border-gray-700/50 space-y-2">
                  {asistenciaRegistrada[item.id_grupo] ? (
                    <div className="w-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold py-2 px-4 rounded-lg text-sm text-center shadow-inner">
                      ✓ Presente Registrado
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleMarcarAsistencia(item.id_grupo)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg text-sm transition-all shadow-md active:scale-[0.98]"
                    >
                      Registrar mi Asistencia
                    </button>
                  )}
                  <button className="w-full bg-gray-700 hover:bg-gray-600 text-white font-medium py-1.5 px-4 rounded-lg text-xs transition-all">
                    Ver Historial
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentDashboard;