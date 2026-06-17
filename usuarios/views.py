from datetime import date, datetime
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView

# Importaciones de tu modelo unificadas en una sola línea limpia
from .models import Grupo, RegistroAsistencia, Inscripcion
from .serializers import CustomTokenObtainPairSerializer

class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class MisMateriasView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        inscripciones = Inscripcion.objects.filter(estudiante=usuario)
        lista_materias = []
        for inscripcion in inscripciones:
            grupo = inscripcion.grupo
            materia = grupo.materia
            lista_materias.append({
                "id_grupo": grupo.id,
                "materia_codigo": materia.codigo,
                "materia_nombre": materia.nombre,
                "numero_grupo": grupo.numero_grupo,
                "docente_nombre": f"{grupo.docente.first_name} {grupo.docente.last_name}"
            })
        return Response(lista_materias, status=status.HTTP_200_OK)
    
class MisClasesDocenteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "Acceso denegado. Este recurso es exclusivo para personal docente."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        grupos = usuario.grupos_dictados.all()
        lista_clases = []
        for grupo in grupos:
            materia = grupo.materia
            total_estudiantes = grupo.estudiantes_inscritos.count()
            lista_clases.append({
                "id_grupo": grupo.id,
                "materia_codigo": materia.codigo,
                "materia_nombre": materia.nombre,
                "numero_grupo": grupo.numero_grupo,
                "total_estudiantes": total_estudiantes
            })
        return Response(lista_clases, status=status.HTTP_200_OK)
    
class IniciarClaseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        usuario = request.user
        grupo_id = request.data.get("id_grupo")

        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "Acceso denegado. Solo los docentes pueden iniciar una clase."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            grupo = Grupo.objects.get(id=grupo_id, docente=usuario)
        except Grupo.DoesNotExist:
            return Response(
                {"detail": "El grupo especificado no existe o no está asignado a su usuario."},
                status=status.HTTP_404_NOT_FOUND
            )

        fecha_hoy = date.today()
        estudiantes_inscritos = grupo.estudiantes_inscritos.all()
        registros_creados = 0

        for inscripcion in estudiantes_inscritos:
            _, created = RegistroAsistencia.objects.get_or_create(
                estudiante=inscripcion.estudiante,
                grupo=grupo,
                fecha=fecha_hoy,
                defaults={'estado': RegistroAsistencia.EstadosAsistencia.FALTA}
            )
            if created:
                registros_creados += 1

        return Response(
            {
                "detail": f"Clase iniciada con éxito para el {fecha_hoy}.",
                "fecha": str(fecha_hoy),
                "nuevos_registros": registros_creados
            }, 
            status=status.HTTP_201_CREATED
        )

class MarcarAsistenciaEstudianteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        usuario = request.user
        grupo_id = request.data.get("id_grupo")

        if usuario.rol != 'ESTUDIANTE':
            return Response(
                {"detail": "Acceso denegado. Este recurso es exclusivo para estudiantes."},
                status=status.HTTP_403_FORBIDDEN
            )

        fecha_hoy = date.today()

        try:
            registro = RegistroAsistencia.objects.get(
                estudiante=usuario,
                grupo_id=grupo_id,
                fecha=fecha_hoy
            )
        except RegistroAsistencia.DoesNotExist:
            return Response(
                {"detail": "No se puede marcar asistencia. La clase aún no ha sido iniciada por el docente hoy o no estás inscrito."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if registro.estado == RegistroAsistencia.EstadosAsistencia.ASISTENCIA:
            return Response(
                {"detail": "Tu asistencia para esta clase ya fue registrada el día de hoy."},
                status=status.HTTP_400_BAD_REQUEST
            )

        registro.estado = RegistroAsistencia.EstadosAsistencia.ASISTENCIA
        registro.hora_entrada = datetime.now().time()
        registro.save()

        return Response(
            {
                "detail": f"Asistencia registrada con éxito a las {registro.hora_entrada.strftime('%H:%M:%S')}.",
                "estado": registro.estado,
                "hora": registro.hora_entrada.strftime('%H:%M:%S')
            },
            status=status.HTTP_200_OK
        )

class EstadoRiesgoSATView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        if usuario.rol != 'ESTUDIANTE':
            return Response(
                {"detail": "Acceso denegado. Este recurso es analítico para estudiantes."},
                status=status.HTTP_403_FORBIDDEN
            )

        inscripciones = Inscripcion.objects.filter(estudiante=usuario)
        reporte_sat = []

        for inscripcion in inscripciones:
            grupo = inscripcion.grupo
            materia = grupo.materia

            total_clases = RegistroAsistencia.objects.filter(estudiante=usuario, grupo=grupo).count()
            total_faltas = RegistroAsistencia.objects.filter(
                estudiante=usuario, 
                grupo=grupo, 
                estado=RegistroAsistencia.EstadosAsistencia.FALTA
            ).count()

            porcentaje_faltas = 0
            if total_clases > 0:
                porcentaje_faltas = (total_faltas / total_clases) * 100

            if porcentaje_faltas >= 20:
                nivel_riesgo = "ALTO"
                color_alerta = "red"
                recomendacion = "Riesgo inminente de reprobación por abandono. Se sugiere tutoría institucional de urgencia."
            elif porcentaje_faltas >= 10:
                nivel_riesgo = "MEDIO"
                color_alerta = "yellow"
                recomendacion = "Patrón de inasistencia detectado. Alerta preventiva emitida para seguimiento académico."
            else:
                nivel_riesgo = "BAJO"
                color_alerta = "green"
                recomendacion = "Permanencia regular. El estudiante cumple con los parámetros estándar de asistencia."

            reporte_sat.append({
                "materia_id": materia.id,
                "materia_nombre": materia.nombre,
                "codigo_grupo": grupo.numero_grupo,
                "total_clases": total_clases,
                "total_faltas": total_faltas,
                "porcentaje_faltas": round(porcentaje_faltas, 2),
                "nivel_riesgo": nivel_riesgo,
                "color_alerta": color_alerta,
                "recomendacion": recomendacion
            })

        return Response(reporte_sat, status=status.HTTP_200_OK)

class HistorialAsistenciaEstudianteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        grupo_id = request.query_params.get("id_grupo")

        if usuario.rol != 'ESTUDIANTE':
            return Response(
                {"detail": "Acceso denegado. Recurso exclusivo para estudiantes."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not grupo_id:
            return Response(
                {"detail": "El parámetro id_grupo es requerido."},
                status=status.HTTP_400_BAD_REQUEST
            )

        registros = RegistroAsistencia.objects.filter(
            estudiante=usuario, 
            grupo_id=grupo_id
        ).order_by('-fecha')

        historial = []
        for r in registros:
            historial.append({
                "fecha": str(r.fecha),
                "estado": r.estado,
                "hora_entrada": r.hora_entrada.strftime('%H:%M:%S') if r.hora_entrada else "━━:━━:━━"
            })
        return Response(historial, status=status.HTTP_200_OK)

# 🚀 NUEVA VISTA COMPLETA: Reporte diario en tiempo real para el docente
class ReporteAsistenciaDiariaDocenteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "Acceso denegado. Exclusivo para docentes."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        grupo_id = request.query_params.get("id_grupo")
        if not grupo_id:
            return Response(
                {"detail": "El parámetro id_grupo es requerido."},
                status=status.HTTP_400_BAD_REQUEST
            )

        fecha_hoy = date.today()

        # Extraemos la asistencia de hoy mapeando los registros vinculados al grupo
        registros_hoy = RegistroAsistencia.objects.filter(
            grupo_id=grupo_id,
            fecha=fecha_hoy
        ).order_by('estudiante__last_name')

        alumnos_lista = []
        for r in registros_hoy:
            alumnos_lista.append({
                "estudiante_nombre": f"{r.estudiante.first_name} {r.estudiante.last_name}",
                "estudiante_sis": r.estudiante.username,
                "estado": r.estado,
                "hora_entrada": r.hora_entrada.strftime('%H:%M:%S') if r.hora_entrada else "N/A"
            })

        return Response({
            "fecha": str(fecha_hoy),
            "alumnos": alumnos_lista
        }, status=status.HTTP_200_OK)