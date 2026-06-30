from datetime import date, datetime, timedelta
from django.http import HttpResponse # Importante para enviar archivos binarios
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView

# Importamos openpyxl para construir el reporte administrativo
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

# Importaciones de tu modelo unificadas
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
                "total_estudiantes": total_estudiantes,
                "clase_abierta": grupo.clase_abierta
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

        grupo.clase_abierta = True
        grupo.save(update_fields=['clase_abierta'])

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

class DetenerClaseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        usuario = request.user
        grupo_id = request.data.get("id_grupo")

        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "Acceso denegado. Solo los docentes pueden detener una clase."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            grupo = Grupo.objects.get(id=grupo_id, docente=usuario)
        except Grupo.DoesNotExist:
            return Response(
                {"detail": "El grupo especificado no existe o no está asignado a su usuario."},
                status=status.HTTP_404_NOT_FOUND
            )

        grupo.clase_abierta = False
        grupo.save(update_fields=['clase_abierta'])

        return Response(
            {"detail": "La clase ha sido cerrada correctamente."},
            status=status.HTTP_200_OK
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


class MarcarSalidaEstudianteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        usuario = request.user
        grupo_id = request.data.get("id_grupo")
        tipo = request.data.get("tipo", "definitiva")  # 'temporal' o 'definitiva'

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
                {"detail": "No se puede registrar la salida. La clase aún no ha sido iniciada por el docente hoy o no estás inscrito."},
                status=status.HTTP_400_BAD_REQUEST
            )

        registro.hora_salida = datetime.now().time()
        if tipo == 'temporal':
            registro.estado = RegistroAsistencia.EstadosAsistencia.SALIDA_TEMPORAL
        else:
            registro.estado = RegistroAsistencia.EstadosAsistencia.SALIDA

        registro.save()

        return Response(
            {
                "detail": f"Salida registrada ({'temporal' if tipo=='temporal' else 'definitiva'}) a las {registro.hora_salida.strftime('%H:%M:%S')}.",
                "estado": registro.estado,
                "hora_salida": registro.hora_salida.strftime('%H:%M:%S')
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
                "hora_entrada": r.hora_entrada.strftime('%H:%M:%S') if r.hora_entrada else "━━:━━:━━",
                "hora_salida": r.hora_salida.strftime('%H:%M:%S') if r.hora_salida else "━━:━━:━━"
            })
        return Response(historial, status=status.HTTP_200_OK)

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
                "hora_entrada": r.hora_entrada.strftime('%H:%M:%S') if r.hora_entrada else "N/A",
                "hora_salida": r.hora_salida.strftime('%H:%M:%S') if r.hora_salida else "N/A"
            })

        return Response({
            "fecha": str(fecha_hoy),
            "alumnos": alumnos_lista
        }, status=status.HTTP_200_OK)

# 📊 NUEVA VISTA COMPLETA: Generador de Reporte Mensual en formato Excel Nativo
class ExportarAsistenciaExcelView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        if usuario.rol != 'DOCENTE':
            return Response(
                {"detail": "No autorizado. Solo los docentes pueden exportar reportes."},
                status=status.HTTP_403_FORBIDDEN
            )

        grupo_id = request.query_params.get("id_grupo")
        if not grupo_id:
            return Response(
                {"detail": "El parámetro id_grupo es mandatorio."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            grupo = Grupo.objects.get(id=grupo_id, docente=usuario)
        except Grupo.DoesNotExist:
            return Response(
                {"detail": "Grupo no encontrado o no asignado a su carga horaria."},
                status=status.HTTP_404_NOT_FOUND
            )

        materia = grupo.materia

        fecha_inicio_raw = request.query_params.get('fecha_inicio')
        fecha_fin_raw = request.query_params.get('fecha_fin')

        try:
            fecha_inicio = datetime.strptime(fecha_inicio_raw, '%Y-%m-%d').date() if fecha_inicio_raw else None
            fecha_fin = datetime.strptime(fecha_fin_raw, '%Y-%m-%d').date() if fecha_fin_raw else None
        except ValueError:
            return Response(
                {"detail": "Las fechas deben enviarse en formato YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if fecha_inicio and fecha_fin and fecha_inicio > fecha_fin:
            return Response(
                {"detail": "La fecha de inicio no puede ser mayor que la fecha final."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 1. Crear el libro de trabajo Excel en memoria
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Kardex de Asistencia"
        ws.views.sheetView[0].showGridLines = True

        # Styles (Estética para tu defensa de grado)
        font_titulo = Font(name="Calibri", size=16, bold=True, color="FFFFFF")
        font_sub = Font(name="Calibri", size=11, italic=True, color="E0E0E0")
        font_header = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        font_datos = Font(name="Calibri", size=11)
        
        fill_azul_marino = PatternFill(start_color="1B365D", end_color="1B365D", fill_type="solid")
        fill_gris_oscuro = PatternFill(start_color="334155", end_color="334155", fill_type="solid")
        fill_asistencia = PatternFill(start_color="D1FAE5", end_color="D1FAE5", fill_type="solid") # Verde claro
        fill_falta = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")      # Rojo claro

        align_center = Alignment(horizontal="center", vertical="center")
        border_fino = Border(
            left=Side(style='thin', color='CBD5E1'),
            right=Side(style='thin', color='CBD5E1'),
            top=Side(style='thin', color='CBD5E1'),
            bottom=Side(style='thin', color='CBD5E1')
        )

        # 2. Encabezado del reporte
        ws.merge_cells('A1:F1')
        ws['A1'] = "Registro de Asistencia"
        ws['A1'].font = font_titulo
        ws['A1'].fill = fill_azul_marino
        ws['A1'].alignment = align_center

        ws.merge_cells('A2:F2')
        ws['A2'] = f"{materia.nombre} - Grupo {grupo.numero_grupo}"
        ws['A2'].font = font_sub
        ws['A2'].fill = fill_gris_oscuro
        ws['A2'].alignment = align_center
        
        ws.append([]) # Fila vacía de separación

        # 3. Cabecera de la tabla de datos
        headers = ["Código SIS", "Apellidos y Nombres", "Fecha de Clase", "Hora de Entrada", "Hora de Salida", "Estado de Asistencia"]
        ws.append(headers)
        for col_num, header in enumerate(headers, 1):
            cell = ws.cell(row=4, column=col_num)
            cell.font = font_header
            cell.fill = fill_azul_marino
            cell.alignment = align_center
            cell.border = border_fino

        # 4. Extraer los datos relacionales ordenados desde Postgres
        registros_qs = RegistroAsistencia.objects.filter(grupo=grupo)
        if fecha_inicio:
            registros_qs = registros_qs.filter(fecha__gte=fecha_inicio)
        if fecha_fin:
            registros_qs = registros_qs.filter(fecha__lte=fecha_fin)
        registros = registros_qs.order_by('fecha', 'estudiante__last_name')

        for r in registros:
            row_data = [
                r.estudiante.username,
                f"{r.estudiante.last_name} {r.estudiante.first_name}",
                str(r.fecha),
                r.hora_entrada.strftime('%H:%M:%S') if r.hora_entrada else 'N/A',
                r.hora_salida.strftime('%H:%M:%S') if r.hora_salida else 'N/A',
                r.estado
            ]
            ws.append(row_data)
            
            # Aplicar estilos y colores condicionales según el estado de asistencia
            current_row = ws.max_row
            for col_num in range(1, 7):
                cell = ws.cell(row=current_row, column=col_num)
                cell.font = font_datos
                cell.border = border_fino
                if col_num in (3, 4, 5):
                    cell.alignment = align_center
                if col_num == 6:
                    cell.alignment = align_center
                    if r.estado == 'ASISTENCIA':
                        cell.fill = fill_asistencia
                    else:
                        cell.fill = fill_falta

        # Autoajustar el ancho de las columnas de forma automatizada
        for col in ws.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = openpyxl.utils.get_column_letter(col[0].column)
            ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

        # 5. Configurar los metadatos de la respuesta binaria de descarga
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        filename = f"Asistencia_Grupo_{grupo.numero_grupo}_{date.today()}.xlsx"
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        
        wb.save(response)
        return response