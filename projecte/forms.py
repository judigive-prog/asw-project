from django import forms
from .models import Issue, User, Priority, Type, Severity, Tag, DueDate, Status, Comment, Attachment

COLOR_CHOICES = [
    ("#ff5c5c", "Red"),
    ("#ffb020", "Orange"),
    ("#ffd43b", "Yellow"),
    ("#2f6fed", "Blue"),
    ("#20c997", "Green"),
    ("#845ef7", "Purple"),
]

class PriorityForm(forms.ModelForm):
    color = forms.ChoiceField(
        choices=COLOR_CHOICES,
        widget=forms.RadioSelect(attrs={'class': 'color-radio-input'})
    )

    class Meta:
        model = Priority
        fields = ["name", "color"]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'field-subject', 'placeholder': 'Priority Name'})
        }

class TypeForm(forms.ModelForm):
    color = forms.ChoiceField(
        choices=COLOR_CHOICES,
        widget=forms.RadioSelect(attrs={'class': 'color-radio-input'})
    )

    class Meta:
        model = Type
        fields = ["name", "color"]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'field-subject', 'placeholder': 'Type Name'})
        }

class SeverityForm(forms.ModelForm):
    color = forms.ChoiceField(
        choices=COLOR_CHOICES,
        widget=forms.RadioSelect(attrs={'class': 'color-radio-input'})
    )

    class Meta:
        model = Severity
        fields = ["name", "color"]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'field-subject', 'placeholder': 'Severity Name'})
        }

class TagForm(forms.ModelForm):
    color = forms.ChoiceField(
        choices=COLOR_CHOICES,
        widget=forms.RadioSelect(attrs={'class': 'color-radio-input'})
    )

    class Meta:
        model = Tag
        fields = ["name", "color"]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'field-subject', 'placeholder': 'Tag Name'})
        }

class DueDateForm(forms.ModelForm):
    color = forms.ChoiceField(
        choices=COLOR_CHOICES,
        widget=forms.RadioSelect(attrs={'class': 'color-radio-input'})
    )

    class Meta:
        model = DueDate
        fields = ["name", "color", "days_to_due_date", "before_after"]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'field-subject', 'placeholder': 'Config Name'}),
            'days_to_due_date': forms.NumberInput(attrs={'class': 'field-subject', 'step': '1'}),
            'before_after': forms.Select(attrs={'class': 'priority-select'})
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['days_to_due_date'].required = False
        self.fields['before_after'].required = False

class StatusForm(forms.ModelForm):
    color = forms.ChoiceField(
        choices=COLOR_CHOICES,
        widget=forms.RadioSelect(attrs={'class': 'color-radio-input'})
    )

    class Meta:
        model = Status
        fields = ["name", "color", "is_closed"]
        widgets = {
            'name': forms.TextInput(attrs={'class': 'field-subject', 'placeholder': 'Status Name'}),
            'is_closed': forms.CheckboxInput(attrs={'class': 'field-checkbox'})
        }

class IssueForm(forms.ModelForm):
    _default_create_status_cache = None

    @classmethod
    def _default_create_status(cls):
        if cls._default_create_status_cache is None:
            cls._default_create_status_cache = Status.objects.filter(slug='NEW').first() or Status.objects.filter(
                name__iexact='New'
            ).first()
        return cls._default_create_status_cache

    class Meta:
        model = Issue
        fields = ['subject', 'description', 'priority', 'type', 'severity', 'status', 'assigned_to', 'due_date', 'due_date_reason']

        widgets = {
            'subject': forms.TextInput(attrs={'class': 'field-subject', 'placeholder': 'Issue subject'}),
            'description': forms.Textarea(attrs={'class': 'field-description', 'placeholder': 'Please add descriptive text to help others better understand this issue', 'rows': 5}),
            'priority': forms.Select(attrs={'class': 'priority-select'}),
            'type': forms.Select(attrs={'class': 'type-select'}),
            'severity': forms.Select(attrs={'class': 'severity-select'}),
            'status': forms.Select(attrs={'class': 'status-select'}),
            'assigned_to': forms.Select(attrs={'class': 'taiga-assign-select'}),
            'due_date': forms.DateInput(attrs={'type': 'date', 'class': 'field-subject'}),
            'due_date_reason': forms.Textarea(attrs={'class': 'field-description', 'rows': 3}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['description'].required = False
        self.fields['priority'].required = False # puestas a false para que la app no pete si no se pone nada
        self.fields['type'].required = False
        self.fields['severity'].required = False
        self.fields['status'].required = False
        self.fields['assigned_to'].required = False
        self.fields['due_date'].required = False
        self.fields['due_date_reason'].required = False
        self.fields['assigned_to'].queryset = User.objects.all().order_by('username')
        self.fields['assigned_to'].empty_label = "Unassigned" # opcion por defecto
        self.fields['status'].queryset = Status.objects.all().order_by('name')
        # Crear issue: estado por defecto "New" (slug NEW) y sin fila "----"
        self.fields['status'].empty_label = None
        default_status = self._default_create_status()
        if default_status and not self.instance.pk and not self.data:
            self.initial.setdefault('status', default_status.pk)

    def clean_status(self):
        status = self.cleaned_data.get('status')
        if status is None and not self.instance.pk:
            return self._default_create_status()
        return status


class DeadlineForm(forms.Form):
    due_date = forms.DateField(
        widget=forms.DateInput(attrs={'type': 'date'}),
        required=True,
    )
    due_date_reason = forms.CharField(
        widget=forms.Textarea(attrs={'rows': 5, 'placeholder': 'Why does this issue need a due date?'}),
        required=False,
    )

class AssignIssueForm(forms.ModelForm):
    class Meta:
        model = Issue
        fields = ['assigned_to']
        widgets = {
            'assigned_to': forms.Select(attrs={
                'class': 'taiga-assign-select'
            })
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Generar dropdown con todos los usuarios disponibles para asignar
        self.fields['assigned_to'].queryset = User.objects.all().order_by('username')
        self.fields['assigned_to'].empty_label = "Unassigned" # opcion por defecto
        self.fields['assigned_to'].required = False


class UserProfileForm(forms.ModelForm):
    bio = forms.CharField(
        required=False,
        max_length=210,
        widget=forms.Textarea(
            attrs={
                'class': 'settings-bio-input',
                'rows': 7,
                'placeholder': 'Tell us something about you',
                'maxlength': '210',
            }
        ),
    )

    class Meta:
        model = User
        fields = ['bio', 'avatar']
        widgets = {
            'avatar': forms.FileInput(
                attrs={
                    'class': 'settings-avatar-file',
                    'accept': 'image/*',
                }
            ),
        }

class CommentForm(forms.ModelForm):
    class Meta:
        model = Comment
        fields = ['content']
        widgets = {
            'content': forms.Textarea(attrs={
                'class': 'taiga-comment-input',
                'placeholder': 'Type a new comment here',
                'rows': 3,
            })
        }

    def clean_content(self):
        value = self.cleaned_data['content'].strip()
        if not value:
            raise forms.ValidationError("Comment cannot be empty.")
        return value


class AttachmentForm(forms.ModelForm):
    class Meta:
        model = Attachment
        fields = ['file']
        widgets = {
            'file': forms.ClearableFileInput(attrs={
                'class': 'taiga-attachment-file-input',
                'onchange': 'this.form.submit()',
            }),
        }