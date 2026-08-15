from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from projecte.models import User

class ApiKeyAuthentication(BaseAuthentication):
    def authenticate(self, request):
        api_key = request.headers.get('X-Api-Key')
        if not api_key:
            return None
        
        try:
            user = User.objects.get(api_key=api_key)
        except User.DoesNotExist:
            raise AuthenticationFailed('Invalid API Key')

        return (user, None)
