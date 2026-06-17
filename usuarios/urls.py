from django.urls import path
from .views import LoginView, MisMateriasView, MisClasesDocenteView, IniciarClaseView, MarcarAsistenciaEstudianteView, EstadoRiesgoSATView, ReporteAsistenciaDiariaDocenteView, HistorialAsistenciaEstudianteView
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    # Ruta para iniciar sesión (recibe Código SIS y CI)
    path('auth/login/', LoginView.as_view(), name='token_obtain_pair'),
    
    # Ruta auxiliar para refrescar el token cuando expire (buena práctica de seguridad)
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    #Endpoint para jalar la carga académica del usuario autenticado
    path('mis-materias/', MisMateriasView.as_view(), name='mis_materias'),
    path('mis-clases/', MisClasesDocenteView.as_view(), name='mis_clases_docente'),
    path('iniciar-clase/', IniciarClaseView.as_view(), name='iniciar_clase'),
    path('marcar-asistencia/', MarcarAsistenciaEstudianteView.as_view(), name='marcar_asistencia'),
    path('sat/estado-riesgo/', EstadoRiesgoSATView.as_view(), name='sat_estado_riesgo'),
    path('docente/reporte-diario/', ReporteAsistenciaDiariaDocenteView.as_view(), name='reporte_diario_docente'),
    path('estudiante/historial/', HistorialAsistenciaEstudianteView.as_view(), name='historial_estudiante'),
]