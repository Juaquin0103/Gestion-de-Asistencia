from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import Facultad, Carrera, Usuario, EstudiantePerfil, Materia, Grupo, Inscripcion, RegistroAsistencia

# Registramos los modelos base del perfil de usuario
admin.site.register(Facultad)
admin.site.register(Carrera)
admin.site.register(EstudiantePerfil)

# NUEVO: Registramos los modelos de la gestión de asistencia de la UMSS
admin.site.register(Materia)
admin.site.register(Grupo)
admin.site.register(Inscripcion)
admin.site.register(RegistroAsistencia)

# Mantenemos el usuario personalizado estructurado visualmente
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('Información de la UMSS', {'fields': ('ci', 'rol')}),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('Información de la UMSS', {'fields': ('ci', 'rol')}),
    )

admin.site.register(Usuario, CustomUserAdmin)