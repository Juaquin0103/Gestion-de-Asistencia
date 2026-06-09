import React from 'react';

function App() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl border border-slate-100 text-center">
        {/* Ícono decorativo */}
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-8 w-8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 2 0 0 1-2-2V5a2 2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" />
          </svg>
        </div>
        
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
          Sistema de Control de Asistencia
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Infraestructura Frontend inicializada con React y Tailwind CSS de forma exitosa.
        </p>
        
        <div className="mt-6 rounded-lg bg-emerald-50 p-3 border border-emerald-100">
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider block">
            Estado del Entorno
          </span>
          <span className="text-sm font-medium text-emerald-800 mt-1 block">
            Listo para conectar con el Backend de Django
          </span>
        </div>
      </div>
    </div>
  );
}

export default App;