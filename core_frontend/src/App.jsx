import { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  // Estados para el Dashboard del Docente
  const [clases, setClases] = useState([]);
  const [loadingClases, setLoadingClases] = useState(false);
  const [claseIniciadaMsg, setClaseIniciadaMsg] = useState({}); 

  // Estados para el Login  
  const [codigoSis, setCodigoSis] = useState('');
  const [ci, setCi] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Estados para el Dashboard del Estudiante
  const [materias, setMaterias] = useState([]);
  const [loadingMaterias, setLoadingMaterias] = useState(false);
  const [asistenciaRegistrada, setAsistenciaRegistrada] = useState({}); // NUEVO: Controla qué materias ya marcó el alumno hoy

  const roleGuardado = localStorage.getItem('user_role');
  const sisGuardado = localStorage.getItem('user_sis');
  const tokenAccess = localStorage.getItem('token_access');

  // EFECTO: Si el usuario es Estudiante, jala sus materias automáticamente al cargar la página
  useEffect(() => {
    if (roleGuardado === 'ESTUDIANTE' && tokenAccess) {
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
  }, [roleGuardado, tokenAccess]);

  // EFECTO: Si el usuario es Docente, jala sus grupos asignados automáticamente
  useEffect(() => {
    if (roleGuardado === 'DOCENTE' && tokenAccess) {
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
  }, [roleGuardado, tokenAccess]);

  const handleLogout = () => {
    localStorage.clear();
    window.location.reload();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!codigoSis || !ci) {
      setError('Por favor, completa todos los campos.');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post('http://127.0.0.1:8000/api/auth/login/', {
        username: codigoSis,
        password: ci
      });
      
      localStorage.setItem('token_access', response.data.access);
      localStorage.setItem('token_refresh', response.data.refresh);
      localStorage.setItem('user_role', response.data.rol);
      localStorage.setItem('user_sis', response.data.username);

      window.location.reload(); 
    } catch (err) {
      console.error('Error en el Login:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        setError(err.response.data.detail);
      } else {
        setError('No se pudo conectar con el servidor. Revisa tu conexión.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleIniciarClase = async (idGrupo) => {
    setError('');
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

  // NUEVA FUNCIÓN: Envía el id_grupo a Django para registrar la asistencia del Alumno
  const handleMarcarAsistencia = async (idGrupo) => {
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/marcar-asistencia/', 
        { id_grupo: idGrupo },
        {
          headers: {
            Authorization: `Bearer ${tokenAccess}` // Token JWT del estudiante
          }
        }
      );

      // Guardamos la confirmación del marcado vinculada al id del grupo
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

  // ==========================================
  // VISTA 1: DASHBOARD DEL ESTUDIANTE (CON MATERIAS REALES)
  // ==========================================
  if (roleGuardado === 'ESTUDIANTE') {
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
                  
                  {/* Botón dinámico interactivo para el Marcado en tiempo real */}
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

  // ==========================================
  // VISTA 1.5: DASHBOARD DEL DOCENTE
  // ==========================================
  if (roleGuardado === 'DOCENTE') {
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

  // ==========================================
  // VISTA 2: FORMULARIO DE LOGIN (SI NO HAY SESIÓN)
  // ==========================================
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-gray-800 rounded-xl shadow-2xl p-8 border border-gray-700">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Control de Asistencia</h2>
          <p className="text-gray-400 mt-2 text-sm">Ingresa tus credenciales oficiales de la UMSS</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Código SIS</label>
            <input
              type="text"
              value={codigoSis}
              onChange={(e) => setCodigoSis(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              placeholder="Ej. 202600111"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Contraseña (CI)</label>
            <input
              type="password"
              value={ci}
              onChange={(e) => setCi(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              placeholder="Introduce tu CI"
              disabled={loading}
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg text-sm text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50"
          >
            {loading ? 'Verificando...' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;