from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        # CORRECCIÓN: Usamos 'super()' para llamar a la librería original y evitar el bucle
        token = super().get_token(user)

        # Inyectamos los campos personalizados dentro del token
        token['username'] = user.username  # Código SIS
        token['rol'] = user.rol
        token['nombre_completo'] = f"{user.first_name} {user.last_name}"

        return token

    def validate(self, attrs):
        # Ejecuta la validación nativa de usuario y contraseña
        data = super().validate(attrs)

        # Devolvemos los datos complementarios para el Frontend
        data['rol'] = self.user.rol
        data['username'] = self.user.username
        
        return data