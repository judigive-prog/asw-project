from django.contrib import admin
from .models import User, Tag, Issue, Activity, Priority, Type, Attachment

# Register your models here.
admin.site.register(User)
admin.site.register(Tag)
admin.site.register(Issue)
admin.site.register(Activity)
admin.site.register(Priority)
admin.site.register(Type)
admin.site.register(Attachment)
