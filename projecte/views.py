from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import logout
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .forms import (
    IssueForm, DeadlineForm, AssignIssueForm, UserProfileForm,
    PriorityForm, TypeForm, SeverityForm, TagForm, DueDateForm, StatusForm, COLOR_CHOICES,
    CommentForm, AttachmentForm
)
from .models import User, Issue, Activity, Tag, Priority, Type, Severity, DueDate, Status, Comment, Attachment
from django.db.models import Q
from django.core.exceptions import ValidationError
from django.db import transaction
import json

# Create your views here.

@login_required
def settings_view(request):
    active_tab = request.GET.get('tab', 'statuses')
    priorities = Priority.objects.all()
    types = Type.objects.all()
    severities = Severity.objects.all()
    tags = Tag.objects.all()
    due_dates = DueDate.objects.all()
    statuses = Status.objects.all()

    priority_form = PriorityForm()
    type_form = TypeForm()
    severity_form = SeverityForm()
    tag_form = TagForm()
    due_date_form = DueDateForm()
    status_form = StatusForm()

    return render(request, "settings.html", {
        "priorities": priorities,
        "types": types,
        "severities": severities,
        "tags": tags,
        "due_dates": due_dates,
        "statuses": statuses,
        "priority_form": priority_form,
        "type_form": type_form,
        "severity_form": severity_form,
        "tag_form": tag_form,
        "due_date_form": due_date_form,
        "status_form": status_form,
        "COLOR_CHOICES": COLOR_CHOICES,
        "active_tab": active_tab
    })


def _render_delete_confirmation(request, title, item_name, cancel_url, confirm_label="Delete"):
    return render(request, 'confirm_delete.html', {
        'title': title,
        'item_name': item_name,
        'cancel_url': cancel_url,
        'confirm_label': confirm_label,
        'action_url': request.path,
    })

# crear, eliminar y editar priorities
@login_required
def priority_create(request):
    if request.method == "POST":
        form = PriorityForm(request.POST)
        if form.is_valid():
            form.save()
    return redirect("settings")

@login_required
def priority_delete(request, pk):
    priority = get_object_or_404(Priority, pk=pk)
    if request.method == "POST":
        priority.delete()
        return redirect("settings")
    return _render_delete_confirmation(
        request,
        title='Delete priority',
        item_name=priority.name,
        cancel_url='/settings/?tab=priorities',
    )

@login_required
def priority_edit(request, pk):
    priority = get_object_or_404(Priority, pk=pk)
    if request.method == "POST":
        form = PriorityForm(request.POST, instance=priority)
        if form.is_valid():
            form.save()
    return redirect("settings")

# crear, eliminar y editar types
@login_required
def type_create(request):
    if request.method == "POST":
        form = TypeForm(request.POST)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=types")

@login_required
def type_delete(request, pk):
    type_obj = get_object_or_404(Type, pk=pk)
    if request.method == "POST":
        type_obj.delete()
        return redirect("/settings/?tab=types")
    return _render_delete_confirmation(
        request,
        title='Delete type',
        item_name=type_obj.name,
        cancel_url='/settings/?tab=types',
    )

@login_required
def type_edit(request, pk):
    type_obj = get_object_or_404(Type, pk=pk)
    if request.method == "POST":
        form = TypeForm(request.POST, instance=type_obj)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=types")

# crear, eliminar y editar severities
@login_required
def severity_create(request):
    if request.method == "POST":
        form = SeverityForm(request.POST)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=severities")

@login_required
def severity_delete(request, pk):
    severity_obj = get_object_or_404(Severity, pk=pk)
    if request.method == "POST":
        severity_obj.delete()
        return redirect("/settings/?tab=severities")
    return _render_delete_confirmation(
        request,
        title='Delete severity',
        item_name=severity_obj.name,
        cancel_url='/settings/?tab=severities',
    )

@login_required
def severity_edit(request, pk):
    severity_obj = get_object_or_404(Severity, pk=pk)
    if request.method == "POST":
        form = SeverityForm(request.POST, instance=severity_obj)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=severities")

# crear, eliminar y editar tags
@login_required
def tag_create(request):
    if request.method == "POST":
        form = TagForm(request.POST)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=tags")

@login_required
def tag_delete(request, pk):
    tag = get_object_or_404(Tag, pk=pk)
    if request.method == "POST":
        tag.delete()
        return redirect("/settings/?tab=tags")
    return _render_delete_confirmation(
        request,
        title='Delete tag',
        item_name=tag.name,
        cancel_url='/settings/?tab=tags',
    )

@login_required
def tag_edit(request, pk):
    tag = get_object_or_404(Tag, pk=pk)
    if request.method == "POST":
        form = TagForm(request.POST, instance=tag)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=tags")

# crear, eliminar y editar due dates
@login_required
def due_date_create(request):
    if request.method == "POST":
        form = DueDateForm(request.POST)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=due_dates")

@login_required
def due_date_delete(request, pk):
    obj = get_object_or_404(DueDate, pk=pk)
    if request.method == "POST":
        obj.delete()
        return redirect("/settings/?tab=due_dates")
    return _render_delete_confirmation(
        request,
        title='Delete due date configuration',
        item_name=obj.name,
        cancel_url='/settings/?tab=due_dates',
    )

@login_required
def due_date_edit(request, pk):
    obj = get_object_or_404(DueDate, pk=pk)
    if request.method == "POST":
        form = DueDateForm(request.POST, instance=obj)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=due_dates")

# crear, eliminar y editar statuses
@login_required
def status_create(request):
    if request.method == "POST":
        form = StatusForm(request.POST)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=statuses")

@login_required
def status_delete(request, pk):
    status = get_object_or_404(Status, pk=pk)
    if request.method == "POST":
        status.delete()
        return redirect("/settings/?tab=statuses")
    return _render_delete_confirmation(
        request,
        title='Delete status',
        item_name=status.name,
        cancel_url='/settings/?tab=statuses',
    )

@login_required
def status_edit(request, pk):
    status = get_object_or_404(Status, pk=pk)
    if request.method == "POST":
        form = StatusForm(request.POST, instance=status)
        if form.is_valid():
            form.save()
    return redirect("/settings/?tab=statuses")

def login_google_landing(request):
    if request.user.is_authenticated:
        return redirect('issue_list')
    return render(request, 'login_google.html')


def logout_to_home(request):
    logout(request)
    return redirect('home')


@login_required
def assign_issue(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)

    if request.method == "POST":
        form = AssignIssueForm(request.POST, instance=issue)
        if form.is_valid():
            form.save()
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"issue assigned to {issue.assigned_to.display_name() if issue.assigned_to else 'Unassigned'}",
            )
            referer = request.META.get('HTTP_REFERER')
            if referer and 'add_assigned=1' in referer:
                return redirect('issue_detail', issue_id=issue.id)
            return redirect(referer if referer else redirect('issue_detail', issue_id=issue.id).url)

    return redirect('issue_detail', issue_id=issue.id)

@login_required
def assign_issue_to_me(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)

    if request.method == "POST":
        issue.assigned_to = request.user
        issue.save()
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"issue assigned to {issue.assigned_to.display_name() if issue.assigned_to else 'Unassigned'}",
        )
        return redirect(f"{redirect('issue_detail', issue_id=issue.id).url}?saved=1")

    return redirect('issue_detail', issue_id=issue.id)


@login_required
def delete_issue(request, issue_id) :
    issue = get_object_or_404(Issue, pk=issue_id)
    if issue.created_by != request.user:
        return redirect('issue_detail', issue_id=issue.id)
    if request.method == 'POST':
        issue.delete()
        return redirect('issue_list')
    return _render_delete_confirmation(
        request,
        title='Delete issue',
        item_name=issue.subject,
        cancel_url=redirect('issue_detail', issue_id=issue.id).url,
    )

def _get_current_user_for_watchers(request):
    return request.user

@login_required
def issue_list(request):
    return _render_issues_page(request, Issue.objects.all(), 'Issues')


@login_required
def bulk_insert_issues(request):
    if request.method != 'POST':
        return redirect('issue_list')

    raw_text = request.POST.get('bulk_issues_text', '')
    raw_lines = raw_text.splitlines()
    subjects = [line.strip() for line in raw_lines if line.strip()]

    if not subjects:
        messages.error(request, 'No s\'ha detectat cap issue valida. Introdueix una issue per linia.')
        return redirect('issue_list')

    issues_to_create = []
    validation_errors = []

    default_type = Type.objects.first()
    default_status = Status.objects.filter(name='New').first() or Status.objects.first()
    default_severity = Severity.objects.first()
    default_priority = Priority.objects.first()

    # Validate all issues first; create none if any line is invalid.
    for index, subject in enumerate(subjects, start=1):
        issue = Issue(
            subject=subject,
            description=subject,
            created_by=request.user,
            type=default_type,
            status=default_status,
            severity=default_severity,
            priority=default_priority
        )
        try:
            issue.full_clean()
        except ValidationError as exc:
            error_text = '; '.join(exc.messages)
            validation_errors.append(f'Linia {index}: {error_text}')
        else:
            issues_to_create.append(issue)


    if validation_errors:
        messages.error(
            request,
            'No s\'han creat issues. Revisa els errors: ' + ' | '.join(validation_errors[:5]),
        )
        return redirect('issue_list')

    try:
        with transaction.atomic():
            created_issues = []
            for issue in issues_to_create:
                issue.save()
                created_issues.append(issue)

            Activity.objects.bulk_create([
                Activity(
                    issue=issue,
                    user=request.user,
                    action=f"issue created by {request.user.display_name()} (bulk insert)",
                )
                for issue in created_issues
            ])
    except Exception:
        messages.error(request, 'S\'ha produit un error durant la creacio de les issues.')
        return redirect('issue_list')

    messages.success(request, f'S\'han creat {len(issues_to_create)} issues correctament.')
    return redirect('issue_list')


def _render_issues_page(request, base_queryset, page_title='Issues'):
    query = request.GET.get('q')
    order_by = request.GET.get('order_by', '-created_at')

    filter_type = request.GET.getlist('filter_type')
    filter_severity = request.GET.getlist('filter_severity')
    filter_priority = request.GET.getlist('filter_priority')
    filter_status = request.GET.getlist('filter_status')
    filter_assigned_to = request.GET.getlist('filter_assigned_to')
    filter_tags = request.GET.getlist('filter_tags')
    filter_created_by = request.GET.getlist('filter_created_by')

    issues = base_queryset

    if query:
        issues = issues.filter(
            Q(subject__icontains=query) | Q(description__icontains=query)
        )

    if filter_type:
        issues = issues.filter(type__name__in=filter_type)
    if filter_severity:
        issues = issues.filter(severity__name__in=filter_severity)
    if filter_priority:
        issues = issues.filter(priority__name__in=filter_priority)
    if filter_status:
        issues = issues.filter(status__name__in=filter_status)
    if filter_assigned_to:
        q_assigned = Q()
        if "Unassigned" in filter_assigned_to:
            q_assigned |= Q(assigned_to__isnull=True)
            others = [a for a in filter_assigned_to if a != "Unassigned"]
            if others:
                q_assigned |= Q(assigned_to__username__in=others)
        else:
            q_assigned = Q(assigned_to__username__in=filter_assigned_to)
        issues = issues.filter(q_assigned)
    if filter_tags:
        issues = issues.filter(tags__name__in=filter_tags)
    if filter_created_by:
        issues = issues.filter(created_by__username__in=filter_created_by)

    if order_by in ['priority', '-priority']:
        order_field = 'priority__name' if order_by == 'priority' else '-priority__name'
    elif order_by in ['type', '-type']:
        order_field = 'type__name' if order_by == 'type' else '-type__name'
    elif order_by in ['severity', '-severity']:
        order_field = 'severity__name' if order_by == 'severity' else '-severity__name'
    else:
        order_field = order_by

    issues = issues.order_by(order_field).distinct()

    all_issues = Issue.objects.all()
    types = sorted(Type.objects.values_list('name', flat=True).distinct())
    severities = sorted(Severity.objects.values_list('name', flat=True).distinct())
    priorities = sorted(Priority.objects.values_list('name', flat=True).distinct())
    statuses = Status.objects.all().order_by('name')

    assigned_tos_raw = all_issues.values_list('assigned_to__username', flat=True).distinct()
    assigned_tos = sorted([a for a in assigned_tos_raw if a is not None])
    if None in assigned_tos_raw:
        assigned_tos.insert(0, "Unassigned")

    created_bys = sorted(all_issues.filter(created_by__isnull=False).values_list('created_by__username', flat=True).distinct())
    tags = sorted(Tag.objects.values_list('name', flat=True).distinct())

    return render(request, 'issues.html', {
        'issues': issues,
        'search_query': query,
        'order_by': order_by,
        'types': types,
        'severities': severities,
        'priorities': priorities,
        'statuses': statuses,
        'assigned_tos': assigned_tos,
        'created_bys': created_bys,
        'tags': tags,
        'selected_types': filter_type,
        'selected_severities': filter_severity,
        'selected_priorities': filter_priority,
        'selected_statuses': filter_status,
        'selected_assigned_tos': filter_assigned_to,
        'selected_tags': filter_tags,
        'selected_created_bys': filter_created_by,
        'page_title': page_title,
        'assignable_users': User.objects.all().order_by('username'),
    })


@login_required
def issue_detail(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    show_deadline_modal = request.GET.get('set_deadline') == '1'
    show_watchers_modal = request.GET.get('add_watchers') == '1'
    show_assigned_modal = request.GET.get('add_assigned') == '1'
    active_tab = request.GET.get('tab', 'comments')

    edit_subject = request.GET.get('edit_subject') == '1'
    edit_description = request.GET.get('edit_description') == '1'

    saved_success = request.GET.get('saved') == '1'
    current_user = request.user

    deadline_form = DeadlineForm(initial={
        'due_date': issue.due_date,
        'due_date_reason': issue.due_date_reason,
    })

    assign_form = AssignIssueForm(instance=issue)

    project_users = User.objects.all().order_by('username')
    watcher_ids = set(issue.watchers.values_list('id', flat=True))
    activities = issue.activities.order_by('-timestamp')

    all_tags = Tag.objects.all().order_by('name')

    # Pre-fetch choices for inline metadata editing
    all_priorities = Priority.objects.all().order_by('name')
    all_types = Type.objects.all().order_by('name')
    all_severities = Severity.objects.all().order_by('name')
    all_statuses = Status.objects.all().order_by('name')

    # Pre-fetch due dates for JS logic
    all_due_dates = DueDate.objects.all()

    #Comentarios
    comments = issue.comments.select_related('user').order_by('created_at')  # o all() si dejas Meta
    comment_form = CommentForm()
    attachments = []
    for attachment in issue.attachments.select_related('uploaded_by'):
        file_name = attachment.file.name or ''
        file_exists = False
        file_size = None
        file_url = None

        if file_name:
            try:
                file_exists = attachment.file.storage.exists(file_name)
                if file_exists:
                    file_size = attachment.file.size
                    file_url = attachment.file.url
            except (FileNotFoundError, OSError, ValueError):
                file_exists = False

        attachment.file_exists = file_exists
        attachment.file_size = file_size
        attachment.file_url = file_url
        attachment.display_name = file_name.split('/')[-1] if file_name else 'Missing file'
        attachments.append(attachment)
    attachment_form = AttachmentForm()

    return render(
        request,
        'issue_detail.html',
        {
            'issue': issue,
            'show_deadline_modal': show_deadline_modal,
            'show_watchers_modal': show_watchers_modal,
            'show_assigned_modal': show_assigned_modal,
            'active_tab': active_tab,
            'edit_subject': edit_subject,
            'edit_description': edit_description,
            'saved_success': saved_success,
            'deadline_form': deadline_form,
            'assign_form': assign_form,
            'project_users': project_users,
            'watcher_ids': watcher_ids,
            'is_current_user_watching': issue.watchers.filter(pk=current_user.pk).exists(),
            'activities': activities,
            'all_tags': all_tags,
            'all_priorities': all_priorities,
            'all_types': all_types,
            'all_severities': all_severities,
            'all_statuses': all_statuses,
            'all_due_dates': all_due_dates,
            'COLOR_CHOICES': COLOR_CHOICES,
            'comments': comments,
            'comment_form': comment_form,
            'attachments': attachments,
            'attachment_form': attachment_form,
        },
    )


@login_required
def add_attachment(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if issue.created_by != request.user:
        messages.error(request, 'Només el creador de l\'issue pot afegir attachments.')
        return redirect('issue_detail', issue_id=issue.id)
    if request.method == 'POST':
        form = AttachmentForm(request.POST, request.FILES)
        if form.is_valid():
            attachment = form.save(commit=False)
            attachment.issue = issue
            attachment.uploaded_by = request.user
            attachment.save()
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"added attachment '{attachment.file.name.split('/')[-1]}'",
            )
        else:
            messages.error(request, 'No s\'ha pogut afegir l\'attachment. Revisa el fitxer seleccionat.')
    return redirect('issue_detail', issue_id=issue.id)


@login_required
def delete_attachment(request, issue_id, attachment_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    attachment = get_object_or_404(Attachment, pk=attachment_id, issue=issue)

    # Solo el creador del issue puede eliminar attachments
    if issue.created_by != request.user:
        messages.error(request, 'Només el creador de l\'issue pot eliminar attachments.')
        return redirect('issue_detail', issue_id=issue.id)

    if request.method == 'POST':
        file_name = attachment.file.name.split('/')[-1]
        attachment.file.delete(save=False)
        attachment.delete()
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"deleted attachment '{file_name}'",
        )
        return redirect('issue_detail', issue_id=issue.id)

    return _render_delete_confirmation(
        request,
        title='Delete attachment',
        item_name=attachment.file.name.split('/')[-1],
        cancel_url=f"{redirect('issue_detail', issue_id=issue.id).url}#attachments-section",
    )

@login_required
def add_tag_to_issue(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        tag_name = request.POST.get('tag_name', '').strip()
        tag_color = request.POST.get('tag_color', '#888888')
        if tag_name:
            tag, created = Tag.objects.get_or_create(name=tag_name, defaults={'color': tag_color})
            issue.tags.add(tag)
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"added tag '{tag.name}'",
            )
    return redirect('issue_detail', issue_id=issue.id)

@login_required
def remove_tag_from_issue(request, issue_id, tag_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    tag = get_object_or_404(Tag, pk=tag_id)
    if request.method == 'POST':
        issue.tags.remove(tag)
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"removed tag '{tag.name}'",
        )
        return redirect('issue_detail', issue_id=issue.id)
    return _render_delete_confirmation(
        request,
        title='Remove tag from issue',
        item_name=tag.name,
        cancel_url=redirect('issue_detail', issue_id=issue.id).url,
        confirm_label='Remove',
    )

@login_required
def edit_issue(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if issue.created_by != request.user:
        return redirect('issue_detail', issue_id=issue.id)
    if request.method == 'POST':
        # Create a mutable copy of the POST data
        data = request.POST.copy()

        # Fill in missing fields with current instance values to support partial updates
        # This prevents 'None' overwrites or validation errors for required fields
        temp_form = IssueForm()
        for field in temp_form.fields:
            if field not in data:
                val = getattr(issue, field)
                if val is not None:
                    # If it's a FK relation, use the primary key
                    data[field] = val.pk if hasattr(val, 'pk') else val

        form = IssueForm(data, instance=issue)
        if form.is_valid():
            form.save()
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"issue edited by {request.user.display_name()}",
            )
            return redirect('issue_detail', issue_id=issue.id)
    return redirect('issue_detail', issue_id=issue.id)


@login_required
def create_deadline(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        deadline_form = DeadlineForm(request.POST)
        if deadline_form.is_valid():
            issue.due_date = deadline_form.cleaned_data['due_date']
            issue.due_date_reason = deadline_form.cleaned_data['due_date_reason']
            issue.save(update_fields=['due_date', 'due_date_reason'])
    return redirect('issue_detail', issue_id=issue.id)


@login_required
def delete_deadline(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        issue.due_date = None
        issue.due_date_reason = None
        issue.save(update_fields=['due_date', 'due_date_reason'])
        return redirect('issue_detail', issue_id=issue.id)
    return _render_delete_confirmation(
        request,
        title='Delete due date',
        item_name=issue.subject,
        cancel_url=f"{redirect('issue_detail', issue_id=issue.id).url}?set_deadline=1",
    )


@login_required
def add_watchers(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        selected_ids = request.POST.getlist('watcher_ids')
        if selected_ids:
            users_to_add = User.objects.filter(id__in=selected_ids)
            issue.watchers.add(*users_to_add)
    return redirect('issue_detail', issue_id=issue.id)


@login_required
def watch_issue(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        issue.watchers.add(request.user)
    return redirect('issue_detail', issue_id=issue.id)


@login_required
def unwatch_issue(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        issue.watchers.remove(request.user)
    return redirect('issue_detail', issue_id=issue.id)


@login_required
def remove_watcher(request, issue_id, watcher_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        watcher = get_object_or_404(User, pk=watcher_id)
        issue.watchers.remove(watcher)
        return redirect('issue_detail', issue_id=issue.id)
    watcher = get_object_or_404(User, pk=watcher_id)
    return _render_delete_confirmation(
        request,
        title='Remove watcher',
        item_name=watcher.display_name(),
        cancel_url=redirect('issue_detail', issue_id=issue.id).url,
        confirm_label='Remove',
    )

@login_required
def add_issue(request):
    if request.method == 'POST':
        form = IssueForm(request.POST)
        if form.is_valid():
            issue = form.save(commit=False)
            issue.created_by = request.user
            # Set default status to "New" if not provided
            if not issue.status:
                new_status = Status.objects.filter(name='New').first()
                if new_status:
                    issue.status = new_status
            # Removed auto-assignment logic
            issue.save()

            selected_tag_ids = request.POST.getlist('tag_ids')
            if selected_tag_ids:
                issue.tags.add(*Tag.objects.filter(id__in=selected_tag_ids))

            new_tags_raw = request.POST.get('new_tags', '')
            new_tag_color = request.POST.get('new_tag_color', '#888888')
            if new_tags_raw:
                for raw_name in new_tags_raw.split(','):
                    name = raw_name.strip()
                    if not name:
                        continue
                    tag, _ = Tag.objects.get_or_create(name=name, defaults={'color': new_tag_color})
                    issue.tags.add(tag)

            tags_json = request.POST.get('tags_data')
            if tags_json:
                try:
                    tags_list = json.loads(tags_json)
                    for t_data in tags_list:
                        name = t_data.get('name', '').strip()
                        color = t_data.get('color', '#888888')
                        if name:
                            tag, _ = Tag.objects.get_or_create(name=name, defaults={'color': color})
                            issue.tags.add(tag)
                except json.JSONDecodeError:
                    pass

            form.save_m2m()
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"issue created by {request.user.display_name()}",
            )
            return redirect('issue_list')
    else:
        form = IssueForm()

    all_tags = Tag.objects.all().order_by('name')
    all_due_dates = DueDate.objects.all()
    return render(request, 'add_issue.html', {
        'form': form,
        'all_tags': all_tags,
        'all_due_dates': all_due_dates,
        'COLOR_CHOICES': COLOR_CHOICES
    })


@login_required
def user_profile(request, user_id):
    user = get_object_or_404(User, pk=user_id)
    active_profile_tab = request.GET.get('tab', 'assigned')
    if active_profile_tab == 'watched' and request.user.id != user.id:
        active_profile_tab = 'assigned'
    order_by_assigned = request.GET.get('order_by_assigned', '-created_at')
    order_by_watched = request.GET.get('order_by_watched', '-created_at')

    def get_order_field(order_by):
        if order_by in ['priority', '-priority']:
            return 'priority__name' if order_by == 'priority' else '-priority__name'
        elif order_by in ['type', '-type']:
            return 'type__name' if order_by == 'type' else '-type__name'
        elif order_by in ['severity', '-severity']:
            return 'severity__name' if order_by == 'severity' else '-severity__name'
        elif order_by in ['status', '-status']:
            return 'status__name' if order_by == 'status' else '-status__name'
        elif order_by in ['id', '-id']:
            return 'id' if order_by == 'id' else '-id'
        else:
            return order_by

    open_assigned_issues = Issue.objects.filter(
        assigned_to=user,
        status__isnull=False,
        status__is_closed=False
    ).select_related('type', 'severity', 'priority', 'status', 'assigned_to', 'created_by').order_by(get_order_field(order_by_assigned))
    open_assigned_count = open_assigned_issues.count()
    watched_issues = user.watched_issues.select_related('type', 'severity', 'priority', 'status', 'assigned_to', 'created_by').order_by(get_order_field(order_by_watched))
    watched_count = watched_issues.count()
    profile_comments = user.comments.select_related('issue').order_by('-created_at')
    comments_count = profile_comments.count()

    return render(request, 'user_profile.html', {
        'profile_user': user,
        'open_assigned_issues': open_assigned_issues,
        'open_assigned_count': open_assigned_count,
        'watched_issues': watched_issues,
        'watched_count': watched_count,
        'comments_count': comments_count,
        'is_own_profile': request.user.id == user.id,
        'profile_comments': profile_comments,
        'active_profile_tab': active_profile_tab,
        'order_by_assigned': order_by_assigned,
        'order_by_watched': order_by_watched,
    })

@login_required
def edit_own_profile(request):
    if request.method == 'POST':
        form = UserProfileForm(request.POST, request.FILES, instance=request.user)
        if form.is_valid():
            form.save()
            return redirect('user_profile', user_id=request.user.id)
    else:
        form = UserProfileForm(instance=request.user)
    return render(request, 'user_profile_edit.html', {'form': form})

@login_required
def list_issues_activities(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    activities = issue.activities.all().order_by('-timestamp')
    return render(request, 'issue_activities.html', {'issue': issue, 'activities': activities})

@login_required
def list_statuses(request, user_id):
    statuses = Status.objects.all().order_by('name')
    return render(request, 'list_statuses.html', {'statuses': statuses})

@login_required
def add_status(request):
    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        color = request.POST.get('color', '#888888')
        is_closed = request.POST.get('is_closed') == 'on'
        if name:
            Status.objects.create(name=name, color=color, is_closed=is_closed)
    return redirect('list_statuses', user_id=request.user.id)

@login_required
def delete_status(request, status_id):
    status = get_object_or_404(Status, pk=status_id)
    if request.method == 'POST':
        status.delete()
        return redirect('list_statuses', user_id=request.user.id)
    return _render_delete_confirmation(
        request,
        title='Delete status',
        item_name=status.name,
        cancel_url=redirect('list_statuses', user_id=request.user.id).url,
    )

@login_required
def edit_status(request, status_id):
    status = get_object_or_404(Status, pk=status_id)
    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        color = request.POST.get('color', '#888888')
        is_closed = request.POST.get('is_closed') == 'on'
        if name:
            status.name = name
            status.color = color
            status.is_closed = is_closed
            status.save()
    return redirect('list_statuses', user_id=request.user.id)


@login_required
def add_comment(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    if request.method == 'POST':
        form = CommentForm(request.POST)
        if form.is_valid():
            comment = form.save(commit=False)
            comment.issue = issue
            comment.user = request.user
            comment.save()
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"commented on issue #{issue.id}",
            )
            return redirect(f"{redirect('issue_detail', issue_id=issue.id).url}#comment-{comment.id}")
    return redirect('issue_detail', issue_id=issue.id)


@login_required
def edit_comment(request, issue_id, comment_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    comment = get_object_or_404(Comment, pk=comment_id, issue=issue)

    if comment.user != request.user:
        return redirect('issue_detail', issue_id=issue.id)

    if request.method == 'POST':
        form = CommentForm(request.POST, instance=comment)
        if form.is_valid():
            form.save()
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"edited comment #{comment.id}",
            )
    return redirect(f"{redirect('issue_detail', issue_id=issue.id).url}#comment-{comment.id}")


@login_required
def delete_comment(request, issue_id, comment_id):
    issue = get_object_or_404(Issue, pk=issue_id)
    comment = get_object_or_404(Comment, pk=comment_id, issue=issue)

    if comment.user != request.user:
        return redirect('issue_detail', issue_id=issue.id)

    if request.method == 'POST':
        comment.delete()
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"deleted a comment from issue #{issue.id}",
        )
        return redirect('issue_detail', issue_id=issue.id)
    return _render_delete_confirmation(
        request,
        title='Delete comment',
        item_name=f'Comment on issue #{issue.id}',
        cancel_url=f"{redirect('issue_detail', issue_id=issue.id).url}#comment-{comment.id}",
    )


@login_required
def change_issue_status(request, issue_id):
    issue = get_object_or_404(Issue, pk=issue_id)

    if request.method == 'POST':
        new_status_id = request.POST.get('status_id')
        old_status_name = issue.status.name if issue.status else 'No Status'

        if new_status_id:
            new_status = get_object_or_404(Status, pk=new_status_id)
            issue.status = new_status
            new_status_name = new_status.name
        else:
            issue.status = None
            new_status_name = 'No Status'

        issue.save()

        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"changed status from '{old_status_name}' to '{new_status_name}'",
        )

    return redirect(request.META.get('HTTP_REFERER', 'issue_list'))