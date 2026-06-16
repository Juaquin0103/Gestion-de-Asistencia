from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from .models import Inscripcion
from datetime import date
from .models import Grupo, RegistroAsistencia
from datetime import date, datetime
from .models import RegistroAsistencia
from .models import Inscripcion, RegistroAsistencia

class LoginView(TokenObtainPairView):
    # Le ordenamos a esta vista que use nuestro inspector personalizado
    serializer_class = CustomTokenObtainPairSerializer

class MisMateriasView(APIView):
    # Forzamos a que solo usuarios con Token JWT válido puedan consultar este endpoint
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # El usuario se recupera automáticamente gracias al token JWT que viaja en la petición
        usuario = request.user
        
        # Filtramos todas las inscripciones del estudiante en la base de datos
        inscripciones = Inscripcion.objects.filter(estudiante=usuario)
        
        # Mapeamos los datos relacionales de las materias y los grupos correspondientes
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
        
        # Seguridad perimetral: Validamos que el rol sea estrictamente DOCENTE
        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "Acceso denegado. Este recurso es exclusivo para personal docente."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Filtramos los grupos que dicta el docente autenticado
        grupos = usuario.grupos_dictados.all()
        
        lista_clases = []
        for grupo in grupos:
            materia = grupo.materia
            # Contamos de manera eficiente cuántos alumnos tiene inscritos este grupo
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

        # 1. Seguridad perimetral: Validar rol docente
        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "Acceso denegado. Solo los docentes pueden iniciar una clase."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            # 2. Verificar que el grupo exista y pertenezca al docente autenticado
            grupo = Grupo.objects.get(id=grupo_id, docente=usuario)
        except Grupo.DoesNotExist:
            return Response(
                {"detail": "El grupo especificado no existe o no está asignado a su usuario."},
                status=status.HTTP_404_NOT_FOUND
            )

        fecha_hoy = date.today()

        # 3. Inicializar asistencia masiva para todos los estudiantes inscritos en este grupo
        estudiantes_inscritos = grupo.estudiantes_inscritos.all()
        registros_creados = 0

        for inscripcion in estudiantes_inscritos:
            # get_or_create evita duplicar el registro si el docente da clic al botón dos veces el mismo día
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

        # 1. Seguridad perimetral: Validar que el rol sea estrictamente ESTUDIANTE
        if usuario.rol != 'ESTUDIANTE':
            return Response(
                {"detail": "Acceso denegado. Este recurso es exclusivo para estudiantes."},
                status=status.HTTP_403_FORBIDDEN
            )

        fecha_hoy = date.today()

        try:
            # 2. Buscar el registro de asistencia que el docente inicializó hoy para este alumno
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

        # 3. Control de duplicados: Validar si el estudiante ya registró su entrada previamente
        if registro.estado == RegistroAsistencia.EstadosAsistencia.ASISTENCIA:
            return Response(
                {"detail": "Tu asistencia para esta clase ya fue registrada el día de hoy."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 4. Transacción: Actualizar el estado y estampar la hora exacta del servidor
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

        # Seguridad perimetral: Validar que el rol sea estrictamente ESTUDIANTE
        if usuario.rol != 'ESTUDIANTE':
            return Response(
                {"detail": "Acceso denegado. Este recurso es analítico para estudiantes."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Buscamos todas las inscripciones del alumno
        inscripciones = Inscripcion.objects.filter(estudiante=usuario)
        reporte_sat = []

        for inscripcion in inscripciones:
            grupo = inscripcion.grupo
            materia = group_materia = grupo.materia

            # Contamos los registros de asistencia que tiene el alumno en este grupo
            total_clases = RegistroAsistencia.objects.filter(estudiante=usuario, grupo=grupo).count()
            total_faltas = RegistroAsistencia.objects.filter(
                estudiante=usuario, 
                grupo=grupo, 
                estado=RegistroAsistencia.EstadosAsistencia.FALTA
            ).count()

            # Algoritmo matemático del SAT para calcular el porcentaje de ausentismo
            porcentaje_faltas = 0
            if total_clases > 0:
                porcentaje_faltas = (total_faltas / total_clases) * 100

            # Catalogación del nivel de riesgo según métricas académicas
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
class ReporteAsistenciaDiariaDocenteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        grupo_id = request.query_params.get("id_grupo")

        # 1. Seguridad perimetral: Validar que el rol sea estrictamente DOCENTE
        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "Acceso denegado. Este recurso es exclusivo para personal docente."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not grupo_id:
            return Response(
                {"detail": "El parámetro id_grupo es requerido."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # 2. Verificar pertenencia del grupo
            grupo = Grupo.objects.get(id=grupo_id, docente=usuario)
        except Grupo.DoesNotExist:
            return Response(
                {"detail": "El grupo especificado no existe o no está asignado a su usuario."},
                status=status.HTTP_404_NOT_FOUND
            )

        fecha_hoy = date.today()
        
        # 3. Obtener los registros de asistencia generados hoy para este grupo
        registros = RegistroAsistencia.objects.filter(grupo=grupo, fecha=fecha_hoy)
        
        lista_asistencia = []
        for r in registros:
            lista_asistencia.append({
                "estudiante_sis": r.estudiante.username,
                "estudiante_nombre": f"{r.estudiante.first_name} {r.estudiante.last_name}",
                "estado": r.estado,
                "hora_entrada": r.hora_entrada.strftime('%H:%M:%S') if r.hora_entrada else "N/A"
            })

        return Response({
            "materia": grupo.materia.nombre,
            "grupo": grupo.numero_grupo,
            "fecha": str(fecha_hoy),
            "alumnos": lista_asistencia
        }, status=status.HTTP_200_OK)