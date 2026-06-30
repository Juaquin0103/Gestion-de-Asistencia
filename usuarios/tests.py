from datetime import date, timedelta
from io import BytesIO
from django.test import TestCase
from django.urls import reverse
from openpyxl import load_workbook
from rest_framework import status
from rest_framework.test import APIClient

from .models import Grupo, Materia, RegistroAsistencia, Usuario


class DetenerClaseViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.docente = Usuario.objects.create_user(
            username='doc1',
            password='123456',
            ci='111',
            rol=Usuario.Roles.DOCENTE,
            first_name='Ana',
            last_name='Gomez'
        )
        self.materia = Materia.objects.create(codigo='MAT101', nombre='Matemáticas')
        self.grupo = Grupo.objects.create(
            materia=self.materia,
            docente=self.docente,
            numero_grupo='A'
        )
        self.grupo.clase_abierta = True
        self.grupo.save()

    def test_detener_clase_cierra_el_grupo(self):
        self.client.force_authenticate(user=self.docente)

        response = self.client.post(reverse('detener_clase'), {'id_grupo': self.grupo.id})

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.grupo.refresh_from_db()
        self.assertFalse(self.grupo.clase_abierta)


class ExportarAsistenciaExcelViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.docente = Usuario.objects.create_user(
            username='doc1',
            password='123456',
            ci='222',
            rol=Usuario.Roles.DOCENTE,
            first_name='Luis',
            last_name='Perez'
        )
        self.estudiante = Usuario.objects.create_user(
            username='est1',
            password='123456',
            ci='333',
            rol=Usuario.Roles.ESTUDIANTE,
            first_name='Marta',
            last_name='Lopez'
        )
        self.materia = Materia.objects.create(codigo='MAT202', nombre='Física')
        self.grupo = Grupo.objects.create(
            materia=self.materia,
            docente=self.docente,
            numero_grupo='B'
        )
        self.today = date.today()
        self.older = self.today - timedelta(days=3)
        RegistroAsistencia.objects.create(
            estudiante=self.estudiante,
            grupo=self.grupo,
            fecha=self.older,
            estado=RegistroAsistencia.EstadosAsistencia.FALTA
        )
        RegistroAsistencia.objects.create(
            estudiante=self.estudiante,
            grupo=self.grupo,
            fecha=self.today,
            estado=RegistroAsistencia.EstadosAsistencia.ASISTENCIA
        )

    def test_exporta_solo_registros_dentro_del_rango_de_fechas(self):
        self.client.force_authenticate(user=self.docente)

        response = self.client.get(
            reverse('exportar_excel_docente'),
            {
                'id_grupo': self.grupo.id,
                'fecha_inicio': (self.today - timedelta(days=1)).strftime('%Y-%m-%d'),
                'fecha_fin': self.today.strftime('%Y-%m-%d')
            }
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('Asistencia_Grupo_B', response['Content-Disposition'])

        workbook = load_workbook(BytesIO(response.content))
        sheet = workbook.active
        rows = list(sheet.iter_rows(values_only=True))
        self.assertGreaterEqual(len(rows), 2)
        self.assertIn('Marta Lopez', [row[1] for row in rows if row and len(row) > 1])
        self.assertEqual(sum(1 for row in rows if row and len(row) > 1 and row[1] == 'Marta Lopez'), 1)
