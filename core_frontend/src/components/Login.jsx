import { useState } from 'react';
import axios from 'axios';

function Login() {
  const [codigoSis, setCodigoSis] = useState('');
  const [ci, setCi] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      // Petición unificada a la IP inalámbrica institucional de tu Wi-Fi
      const response = await axios.post('http://127.0.0.1:8000/api/auth/login/', {
      username: codigoSis, // <-- Ya corregido con la 'S' mayúscula
      password: ci
});
      
      
      localStorage.setItem('token_access', response.data.access);
      localStorage.setItem('token_refresh', response.data.refresh);
      localStorage.setItem('user_role', response.data.rol);
      localStorage.setItem('user_sis', response.data.username);

      // Redirección forzada limpia para navegadores locales y móviles
      window.location.href = '/estudiante/dashboard';
    } catch (err) {
      console.error('Error en el proceso de autenticación:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        setError(err.response.data.detail);
      } else {
        setError('No se pudo autenticar. Verifique sus datos o su señal.');
      }
    } finally {
      setLoading(false);
    }
  };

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
            {loading ? 'Verificando credenciales...' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;