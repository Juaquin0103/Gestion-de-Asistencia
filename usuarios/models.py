from django.db import models
from django.contrib.auth.models import AbstractUser

# 1. TABLA: FACULTADES
class Facultad(models.Model):
    nombre = models.CharField(max_length=150, unique=True)

    class Meta:
        db_table = 'facultades'
        verbose_name_plural = "Facultades"

    def __str__(self):
        return self.nombre


# 2. TABLA: CARRERAS
class Carrera(models.Model):
    nombre = models.CharField(max_length=150)
    facultad = models.ForeignKey(Facultad, on_delete=models.CASCADE, related_name='carreras')

    class Meta:
        db_table = 'carreras'
        unique_together = ('nombre', 'facultad')

    def __str__(self):
        return f"{self.nombre} - {self.facultad.nombre}"


# 3. TABLA: USUARIOS (Personalizado para la UMSS)
class Usuario(AbstractUser):
    # Definimos los roles disponibles en el sistema de asistencia
    class Roles(models.TextChoices):
        ESTUDIANTE = 'ESTUDIANTE', 'Estudiante'
        DOCENTE = 'DOCENTE', 'Docente'
        ADMINISTRADOR = 'ADMINISTRADOR', 'Administrador'

    # Campos adicionales específicos:
    # Recuerda: 'username' heredado alojará el Código SIS y 'password' el CI
    ci = models.CharField(max_length=20, unique=True, verbose_name="Cédula de Identidad")
    rol = models.CharField(
        max_length=20, 
        choices=Roles.choices, 
        default=Roles.ESTUDIANTE
    )

    class Meta:
        db_table = 'usuarios'

    def __str__(self):
        return f"{self.username} - {self.first_name} {self.last_name}"


# 4. TABLA: PERFIL DE ESTUDIANTES (Relación 1:1 con Usuario)
class EstudiantePerfil(models.Model):
    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE, related_name='perfil_estudiante')
    carrera = models.ForeignKey(Carrera, on_delete=models.PROTECT, related_name='estudiantes')

    class Meta:
        db_table = 'estudiantes_perfil'
        verbose_name = "Perfil de Estudiante"

    def __str__(self):
        return f"Perfil SIS: {self.usuario.username}"
    
# 5. TABLA: MATERIAS
class Materia(models.Model):
    codigo = models.CharField(max_length=20, unique=True, verbose_name="Código de Materia")
    nombre = models.CharField(max_length=100)

    class Meta:
        db_table = 'materias'
        verbose_name_plural = "Materias"

    def __str__(self):
        return f"{self.codigo} - {self.nombre}"


# 6. TABLA: GRUPOS (Une Materia, Docente y Horario)
class Grupo(models.Model):
    materia = models.ForeignKey(Materia, on_delete=models.CASCADE, related_name='grupos')
    docente = models.ForeignKey(Usuario, on_delete=models.PROTECT, limit_choices_to={'rol': 'DOCENTE'}, related_name='grupos_dictados')
    numero_grupo = models.CharField(max_length=10, verbose_name="Número de Grupo")
    clase_abierta = models.BooleanField(default=False, verbose_name="Clase abierta")
    
    class Meta:
        db_table = 'grupos'
        unique_together = ('materia', 'numero_grupo')

    def __str__(self):
        return f"{self.materia.nombre} - Grupo {self.numero_grupo} ({self.docente.first_name})"


# 7. TABLA DE INSCRIPCIÓN (Relación Muchos a Muchos entre Estudiante y Grupo)
class Inscripcion(models.Model):
    estudiante = models.ForeignKey(Usuario, on_delete=models.CASCADE, limit_choices_to={'rol': 'ESTUDIANTE'}, related_name='inscripciones')
    grupo = models.ForeignKey(Grupo, on_delete=models.CASCADE, related_name='estudiantes_inscritos')
    fecha_inscripcion = models.DateField(auto_now_add=True)

    class Meta:
        db_table = 'inscripciones'
        unique_together = ('estudiante', 'grupo')

    def __str__(self):
        return f"{self.estudiante.username} inscrito en {self.grupo}"


# 8. TABLA: REGISTRO DE ASISTENCIA (La tabla pivote del sistema)
class RegistroAsistencia(models.Model):
    class EstadosAsistencia(models.TextChoices):
        ASISTENCIA = 'ASISTENCIA', 'Asistencia'
        ATRASO = 'ATRASO', 'Atraso'
        FALTA = 'FALTA', 'Falta'
        SALIDA = 'SALIDA', 'Salida'
        SALIDA_TEMPORAL = 'SAL_TEMP', 'Salida Temporal'

    estudiante = models.ForeignKey(Usuario, on_delete=models.CASCADE, limit_choices_to={'rol': 'ESTUDIANTE'}, related_name='asistencias')
    grupo = models.ForeignKey(Grupo, on_delete=models.CASCADE, related_name='registros_asistencia')
    fecha = models.DateField()
    hora_entrada = models.TimeField(null=True, blank=True)
    hora_salida = models.TimeField(null=True, blank=True)
    estado = models.CharField(
        max_length=20, 
        choices=EstadosAsistencia.choices, 
        default=EstadosAsistencia.FALTA
    )

    class Meta:
        db_table = 'registros_asistencia'
        # Un estudiante solo puede tener un registro de asistencia por día en un mismo grupo
        unique_together = ('estudiante', 'grupo', 'fecha')

    def __str__(self):
        return f"{self.fecha} - {self.estudiante.username}: {self.estado}"