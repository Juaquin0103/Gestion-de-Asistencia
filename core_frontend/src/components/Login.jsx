import { useState } from 'react';
import axios from 'axios';

const calendarioAcademico = [
  { fecha: '04-jul-26', dia: 'S', sem: '1', actividad: 'Fin Semestre I-2026 / Fin defensa de grado 1-2026' },
  { fecha: '08-jul-26', dia: 'V', sem: '1', actividad: 'Inicio del Curso de Invierno 4-2026' },
  { fecha: '13-jul-26', dia: 'M', sem: '1', actividad: 'Inscripciones Invierno 4-2026' },
  { fecha: '20-jul-26', dia: 'J', sem: '2', actividad: 'Inicio transcripción de notas 1er parcial Invierno 4-2026' },
  { fecha: '31-jul-26', dia: 'L', sem: '3', actividad: 'Fin Curso de Invierno 4-2026' },
  { fecha: '10-ago-26', dia: 'S', sem: '4', actividad: 'Inicio Semestre 2-2026' },
  { fecha: '15-ago-26', dia: 'J', sem: '4', actividad: 'Inicio Exámenes MESA de 2-2026' },
  { fecha: '25-ago-26', dia: 'D', sem: '5', actividad: 'Fin transcripción de notas Examen MESA 2-2026' },
];

const horariosDocentes = [
  { nro: 1, departamento: '409701 ALIMENTOS', archivo: '409701.pdf' },
  { nro: 2, departamento: '399501 BIOLOGIA', archivo: '399501.pdf' },
  { nro: 3, departamento: '165221 BIOTECNOLOGIA', archivo: '165221.pdf' },
  { nro: 4, departamento: '320902 CIVIL (NUEVO)', archivo: '320902.pdf' },
  { nro: 5, departamento: '299701 ELECTRICA', archivo: '299701.pdf' },
  { nro: 6, departamento: '650001 ELECTROMECANICA', archivo: '650001.pdf' },
];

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
      const API_HOST = window.location.hostname;
      const response = await axios.post(`http://${API_HOST}:8000/api/auth/login/`, {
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
    <div className="min-h-screen bg-[linear-gradient(135deg,#f8fbff_0%,#eef6ff_45%,#fdfefe_100%)] py-10 px-4">
      <div className="mx-auto grid w-full max-w-7xl gap-8 lg:grid-cols-[420px_1fr]">
        <div className="rounded-[32px] border border-sky-100 bg-white/90 p-8 shadow-[0_20px_70px_-25px_rgba(59,130,246,0.35)] backdrop-blur">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-6 h-16 w-16 rounded-3xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-lg shadow-sm">
              A
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900">Control de Asistencia</h2>
            <p className="mt-2 text-sm text-slate-500">Ingresa con tu Código SIS y CI para continuar.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Código SIS</label>
              <input
                type="text"
                value={codigoSis}
                onChange={(e) => setCodigoSis(e.target.value)}
                className="w-full rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-slate-900 outline-none transition hover:border-sky-300 hover:bg-sky-100/70 focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                placeholder="Ej. 202600111"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Contraseña (CI)</label>
              <input
                type="password"
                value={ci}
                onChange={(e) => setCi(e.target.value)}
                className="w-full rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-slate-900 outline-none transition hover:border-sky-300 hover:bg-sky-100/70 focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                placeholder="Introduce tu CI"
                disabled={loading}
              />
            </div>

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-sky-700 hover:shadow-xl hover:shadow-sky-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Verificando credenciales...' : 'Iniciar Sesión'}
            </button>
          </form>
        </div>

        <div className="space-y-8">
          <section className="rounded-[32px] border border-slate-300 bg-white p-8 shadow-xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Calendario Académico</p>
                <h3 className="mt-2 text-3xl font-semibold text-slate-900">Gestión II / 2026</h3>
                <p className="mt-1 text-sm text-slate-500">Cronograma oficial FCYT con fechas clave del semestre.</p>
              </div>
              <div className="flex items-center gap-3 rounded-3xl bg-sky-50 px-4 py-3 text-sm text-slate-600 shadow-sm">
                <div className="h-12 w-12 rounded-3xl bg-sky-600 text-white grid place-items-center font-bold">FCYT</div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Sistema</p>
                  <p className="text-xs text-slate-500">Control de asistencia</p>
                </div>
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-[24px] border border-slate-200 shadow-sm">
              <div className="grid grid-cols-[112px_56px_56px_1fr] gap-0 border-b border-slate-200 bg-slate-900 px-4 py-3 text-xs uppercase tracking-[0.25em] text-slate-100">
                <div>Fecha</div>
                <div>Dia</div>
                <div>Sem</div>
                <div>Actividad</div>
              </div>

              {calendarioAcademico.map((item, index) => (
                <div key={item.fecha} className={`${index % 2 === 0 ? 'bg-sky-50/70' : 'bg-white'} grid grid-cols-[112px_56px_56px_1fr] gap-0 px-4 py-4 text-sm text-slate-700 transition hover:bg-sky-100/70`}>
                  <div className="font-semibold text-slate-900">{item.fecha}</div>
                  <div className="text-slate-500">{item.dia}</div>
                  <div className="text-slate-500">{item.sem}</div>
                  <div>{item.actividad}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[32px] border border-slate-300 bg-white p-8 shadow-xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Horarios FCYT</p>
                <h3 className="mt-2 text-3xl font-semibold text-slate-900">Gestión II / 2026</h3>
                <p className="mt-1 text-sm text-slate-500">Enlace a los horarios oficiales por departamento.</p>
              </div>
              <a
                href="http://sagaa.fcyt.umss.edu.bo/horarios"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-sky-200 bg-sky-50 px-5 py-3 text-sm font-semibold text-sky-700 transition hover:bg-sky-100 hover:text-sky-900"
              >
                Ver horarios oficiales
              </a>
            </div>

            <div className="mt-8 overflow-hidden rounded-[24px] border border-slate-200 text-sm shadow-sm">
              <div className="grid grid-cols-[56px_1fr_160px] gap-0 border-b border-sky-100 bg-sky-600 px-4 py-3 text-xs uppercase tracking-[0.25em] text-white">
                <div>NRO</div>
                <div>DEPARTAMENTOS</div>
                <div>ARCHIVO</div>
              </div>
              {horariosDocentes.map((item, index) => (
                <div key={item.nro} className={`${index % 2 === 0 ? 'bg-sky-50/70' : 'bg-white'} grid grid-cols-[56px_1fr_160px] gap-0 px-4 py-4 text-slate-700 transition hover:bg-sky-100/70`}>
                  <div className="font-semibold text-slate-900">{item.nro}</div>
                  <div>{item.departamento}</div>
                  <div className="flex items-center justify-end">
                    <a
                      href={`https://sagaa.fcyt.umss.edu.bo/horarios/${item.archivo}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-sky-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-sky-700"
                    >
                      {item.archivo}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Login;