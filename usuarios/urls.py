from django.urls import path
from .views import (
    LoginView, 
    MisMateriasView, 
    MisClasesDocenteView, 
    IniciarClaseView,
    DetenerClaseView,
    MarcarAsistenciaEstudianteView, 
    MarcarSalidaEstudianteView,
    EstadoRiesgoSATView, 
    HistorialAsistenciaEstudianteView,
    ReporteAsistenciaDiariaDocenteView,
    ExportarAsistenciaExcelView  
)

urlpatterns = [
    path('auth/login/', LoginView.as_view(), name='token_obtain_pair'),
    path('mis-materias/', MisMateriasView.as_view(), name='mis_materias'),
    path('docente/mis-clases/', MisClasesDocenteView.as_view(), name='docente_clases'),
    path('iniciar-clase/', IniciarClaseView.as_view(), name='iniciar_clase'),
    path('detener-clase/', DetenerClaseView.as_view(), name='detener_clase'),
    path('marcar-asistencia/', MarcarAsistenciaEstudianteView.as_view(), name='marcar_asistencia'),
    path('marcar-salida/', MarcarSalidaEstudianteView.as_view(), name='marcar_salida'),
    path('sat/estado-riesgo/', EstadoRiesgoSATView.as_view(), name='estado_riesgo_sat'),
    path('estudiante/historial/', HistorialAsistenciaEstudianteView.as_view(), name='historial_estudiante'),
    path('docente/reporte-diario/', ReporteAsistenciaDiariaDocenteView.as_view(), name='reporte_diario_docente'),
    path('docente/exportar-excel/', ExportarAsistenciaExcelView.as_view(), name='exportar_excel_docente'),
]