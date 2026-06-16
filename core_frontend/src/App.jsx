import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import StudentDashboard from './components/StudentDashboard';
import DocenteDashboard from './components/DocenteDashboard';

function App() {
  // Recuperamos los datos de sesión almacenados de manera local en el navegador
  const roleGuardado = localStorage.getItem('user_role');
  const sisGuardado = localStorage.getItem('user_sis');
  const tokenAccess = localStorage.getItem('token_access');

  // Función global para limpiar la sesión y forzar el reinicio del árbol de rutas
  const handleLogout = () => {
    localStorage.clear();
    window.location.origin; // Retorna a la raíz limpia
    window.location.reload();
  };

  return (
    <Router>
      <Routes>
        {/* ==========================================
            RUTA 1: LOGIN (ACCESO PÚBLICO / CONDICIONAL)
           ========================================== */}
        <Route 
          path="/login" 
          element={
            !roleGuardado ? (
              <Login />
            ) : roleGuardado === 'ESTUDIANTE' ? (
              <Navigate to="/estudiante/dashboard" replace />
            ) : (
              <Navigate to="/docente/dashboard" replace />
            )
          } 
        />

        {/* ==========================================
            RUTA 2: DASHBOARD ESTUDIANTE (RUTA PROTEGIDA)
           ========================================== */}
        <Route 
          path="/estudiante/dashboard" 
          element={
            roleGuardado === 'ESTUDIANTE' ? (
              <StudentDashboard 
                handleLogout={handleLogout} 
                sisGuardado={sisGuardado} 
                tokenAccess={tokenAccess} 
              />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* ==========================================
            RUTA 3: DASHBOARD DOCENTE (RUTA PROTEGIDA)
           ========================================== */}
        <Route 
          path="/docente/dashboard" 
          element={
            roleGuardado === 'DOCENTE' ? (
              <DocenteDashboard 
                handleLogout={handleLogout} 
                sisGuardado={sisGuardado} 
                tokenAccess={tokenAccess} 
              />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* ==========================================
            RUTA POR DEFECTO: ENRUTAMIENTO INTELIGENTE
           ========================================== */}
        <Route 
          path="*" 
          element={
            !roleGuardado ? (
              <Navigate to="/login" replace />
            ) : roleGuardado === 'ESTUDIANTE' ? (
              <Navigate to="/estudiante/dashboard" replace />
            ) : (
              <Navigate to="/docente/dashboard" replace />
            )
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;