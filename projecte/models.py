from django.db import models
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from datetime import date
from django.utils.text import slugify
import secrets

# Create your models here.
class User(AbstractUser):
    bio = models.TextField(blank=True, default='')
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    api_key = models.CharField(max_length=64, unique=True,blank=True,editable=False)

    def __str__(self):
        return self.username

    def display_name(self) -> str:
        full = self.get_full_name().strip()
        return full if full else self.username
    
    @staticmethod
    def generate_api_key() -> str:
        # 64 chats del tipus HEX
        return secrets.token_hex(32)

    def save(self, *args, **kwargs):
        if not self.api_key:
            self.api_key = self.generate_api_key()
        super().save(*args, **kwargs)

class Tag(models.Model):
    name = models.CharField(max_length=50, unique=True)
    color = models.CharField(max_length=7, default='#888888') # Color en HExadecimal tal como esta en el Tiga

    def __str__(self):
        return self.name

class Priority(models.Model):
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=20)

    def __str__(self):
        return self.name

class Type(models.Model):
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=20)

    def __str__(self):
        return self.name

class Severity(models.Model):
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=20)

    def __str__(self):
        return self.name

class Status(models.Model):
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=20)
    slug = models.SlugField(max_length=50, unique=True, editable=False, default='')
    is_closed = models.BooleanField(default=False)

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

class DueDate(models.Model):
    BEFORE_AFTER_CHOICES = [('before', 'Before'), ('after', 'After')]
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=7, default='#888888')
    days_to_due_date = models.IntegerField(null=True, blank=True)
    before_after = models.CharField(max_length=10, choices=BEFORE_AFTER_CHOICES, null=True, blank=True)

    def __str__(self):
        return f"{self.name} ({self.days_to_due_date} days {self.before_after})"

class Issue(models.Model):
    #Variables del Issue como mas principales
    subject = models.CharField(max_length=100)
    description = models.TextField()
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_issues',
        null=True,
        blank=True,
    )

    due_date = models.DateField(null=True, blank=True)
    due_date_reason = models.TextField(null=True, blank=True)
    is_blocked = models.BooleanField(default=False)
    blocked_reason = models.CharField(max_length=255, null=True, blank=True)

    # on_delete = models.SET_NULL permite que si se borra de settings, la app no pete
    type = models.ForeignKey(Type, on_delete=models.SET_NULL, null=True, blank=True)
    status = models.ForeignKey(Status, on_delete=models.SET_NULL, null=True, blank=True)
    severity = models.ForeignKey(Severity, on_delete=models.SET_NULL, null=True, blank=True)
    priority = models.ForeignKey(Priority, on_delete=models.SET_NULL, null=True, blank=True)


    #Relacion con Tag (*-*) como en DBD
    tags = models.ManyToManyField(Tag, blank=True)
    watchers = models.ManyToManyField(User, blank=True, related_name='watched_issues')

    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.subject

    def get_due_date_config(self):
        if not self.due_date:
            return None

        today_val = date.today()

        diff = (self.due_date - today_val).days
        abs_diff = abs(diff)

        config = None
        if diff > 0:
            # la due date es posterior a la fecha actual
            config = DueDate.objects.filter(
                before_after='before',
                days_to_due_date__gte=diff
            ).order_by('days_to_due_date').first() # cojo el due date mas cercano a la fecha actual
        else:
            # la due date es igual o anterior a la fecha actual
            config = DueDate.objects.filter(
                before_after='after',
                days_to_due_date__lte=abs_diff
            ).order_by('-days_to_due_date').first() # cojo el due date mas lejano a la fecha actual

        if not config: # si ningun before/after cumple las restricciones anteriores
            if diff <= 0: # si la fecha seleccionada es anterior o igual a la actual y hay un due date 0
                config = DueDate.objects.filter(
                    days_to_due_date=0,
                    before_after__isnull=True
                ).first()

        if not config: # si nunguno de los otros casos se cumple, pasamos al default (que hay en Taiga)
            config = DueDate.objects.filter(
                days_to_due_date__isnull=True,
                before_after__isnull=True
            ).first()

        return config

class Activity(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name='activities')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    action = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.display_name()} {self.action} on {self.issue.subject} at {self.timestamp}"

class Comment(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    content = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ['created_at']
    def __str__(self):
        return f"{self.user.username} on #{self.issue.id}"


class Attachment(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name='attachments')
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='attachments/')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.file.name} on #{self.issue.id}"