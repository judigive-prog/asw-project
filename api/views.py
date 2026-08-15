from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
import django_filters
from django.db import transaction
from django.shortcuts import get_object_or_404
from projecte.models import Issue, User, Attachment, Type, Status, Severity, Priority, Activity, Tag
from api.serializers import (
    IssueListSerializer, IssueDetailSerializer, AttachmentSerializer,
    BulkIssueCreateSerializer
)


class NumberInFilter(django_filters.BaseInFilter, django_filters.NumberFilter):
    pass


class CharInFilter(django_filters.BaseInFilter, django_filters.CharFilter):
    pass


class IssueFilterSet(django_filters.FilterSet):
    # exact filters
    assigned_to = django_filters.NumberFilter(field_name='assigned_to')
    created_by = django_filters.NumberFilter(field_name='created_by')
    tags = django_filters.NumberFilter(field_name='tags')
    type__name = django_filters.CharFilter(field_name='type__name')
    status__name = django_filters.CharFilter(field_name='status__name')
    severity__name = django_filters.CharFilter(field_name='severity__name')
    priority__name = django_filters.CharFilter(field_name='priority__name')

    # multi-value filters (comma-separated), e.g. assigned_to_in=1,2
    assigned_to_in = NumberInFilter(field_name='assigned_to', lookup_expr='in')
    created_by_in = NumberInFilter(field_name='created_by', lookup_expr='in')
    tags_in = NumberInFilter(field_name='tags', lookup_expr='in')
    watchers_in = NumberInFilter(field_name='watchers', lookup_expr='in')
    type_name_in = CharInFilter(field_name='type__name', lookup_expr='in')
    status_name_in = CharInFilter(field_name='status__name', lookup_expr='in')
    severity_name_in = CharInFilter(field_name='severity__name', lookup_expr='in')
    priority_name_in = CharInFilter(field_name='priority__name', lookup_expr='in')

    class Meta:
        model = Issue
        fields = []


class IssueOrderingFilter(filters.OrderingFilter):
    alias_map = {
        'modified': 'created_at',
        '-modified': '-created_at',
        'type': 'type__name',
        '-type': '-type__name',
        'status': 'status__name',
        '-status': '-status__name',
        'severity': 'severity__name',
        '-severity': '-severity__name',
        'priority': 'priority__name',
        '-priority': '-priority__name',
        'assigned_to': 'assigned_to__username',
        '-assigned_to': '-assigned_to__username',
    }

    def get_ordering(self, request, queryset, view):
        params = request.query_params.get(self.ordering_param)
        if not params:
            return self.get_default_ordering(view)

        fields = []
        for raw in params.split(','):
            key = raw.strip()
            if not key:
                continue
            fields.append(self.alias_map.get(key, key))

        return self.remove_invalid_fields(queryset, fields, view, request)


class IssueSearchFilter(filters.SearchFilter):
    search_param = 'q'


class IssueViewSet(viewsets.ModelViewSet):
    queryset = (
        Issue.objects.select_related(
            'assigned_to', 'created_by', 'type', 'status', 'severity', 'priority'
        )
        .prefetch_related(
            'tags',
            'watchers',
            'attachments__uploaded_by',
            'activities__user',
        )
        .order_by('-created_at')
    )
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, IssueSearchFilter, IssueOrderingFilter]
    filterset_class = IssueFilterSet
    search_fields = ['subject', 'description']
    ordering_fields = ['created_at', 'subject', 'type__name', 'status__name', 'severity__name', 'priority__name', 'assigned_to__username']

    def get_serializer_class(self):
        if self.action == 'list':
            return IssueListSerializer
        return IssueDetailSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def _normalize_issue_payload(self, payload):
        if not isinstance(payload, dict):
            return payload

        data = payload.copy()
        def _as_int_or_none(value):
            if value is None:
                return None
            if isinstance(value, int):
                return value
            if isinstance(value, str):
                stripped = value.strip()
                if stripped == '':
                    return None
                if stripped.isdigit():
                    return int(stripped)
            return value

        scalar_aliases = (
            ('type', 'type_id'),
            ('status', 'status_id'),
            ('severity', 'severity_id'),
            ('priority', 'priority_id'),
            ('assigned_to', 'assigned_to_id'),
        )
        for source_key, target_key in scalar_aliases:
            if target_key not in data and source_key in data:
                data[target_key] = _as_int_or_none(data[source_key])
            elif target_key in data:
                data[target_key] = _as_int_or_none(data[target_key])

        if 'tag_ids' not in data and 'tags' in data and isinstance(data['tags'], list):
            converted = [_as_int_or_none(tag) for tag in data['tags']]
            if all((tag is None or isinstance(tag, int)) for tag in converted):
                data['tag_ids'] = converted
        elif 'tag_ids' in data and isinstance(data['tag_ids'], list):
            converted = [_as_int_or_none(tag) for tag in data['tag_ids']]
            if all((tag is None or isinstance(tag, int)) for tag in converted):
                data['tag_ids'] = converted

        return data

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=self._normalize_issue_payload(request.data))
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(
            IssueDetailSerializer(serializer.instance, context=self.get_serializer_context()).data,
            status=status.HTTP_201_CREATED,
            headers=headers,
        )

    def _ensure_issue_creator(self, issue, user):
        if issue.created_by_id != user.id:
            return Response({'detail': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        return None

    def update(self, request, *args, **kwargs):
        issue = self.get_object()
        denied = self._ensure_issue_creator(issue, request.user)
        if denied:
            return denied
        partial = kwargs.pop('partial', False)
        serializer = self.get_serializer(
            issue,
            data=self._normalize_issue_payload(request.data),
            partial=partial,
        )
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(IssueDetailSerializer(issue, context=self.get_serializer_context()).data)

    def partial_update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return self.update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        issue = self.get_object()
        denied = self._ensure_issue_creator(issue, request.user)
        if denied:
            return denied
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=['put'], url_path='assign')
    def assign(self, request, pk=None):
        issue = self.get_object()

        if 'assigned_to_id' not in request.data:
            return Response({'detail': "Field 'assigned_to_id' is required"}, status=status.HTTP_400_BAD_REQUEST)

        assigned_to_id = request.data.get('assigned_to_id')
        if assigned_to_id is None:
            assigned_user = None
        else:
            try:
                assigned_to_id = int(assigned_to_id)
            except (TypeError, ValueError):
                return Response(
                    {'detail': "Field 'assigned_to_id' must be an integer or null"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            assigned_user = User.objects.filter(id=assigned_to_id).first()
            if not assigned_user:
                return Response({'detail': 'Assigned user not found'}, status=status.HTTP_404_NOT_FOUND)

        issue.assigned_to = assigned_user
        issue.save(update_fields=['assigned_to'])
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"issue assigned to {issue.assigned_to.display_name() if issue.assigned_to else 'Unassigned'}",
        )

        return Response(
            {
                'id': issue.id,
                'subject': issue.subject,
                'assigned_to': issue.assigned_to.username if issue.assigned_to else None,
                'assigned_to_id': issue.assigned_to.id if issue.assigned_to else None,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['put'], url_path='assign-to-me')
    def assign_to_me(self, request, pk=None):
        issue = self.get_object()
        issue.assigned_to = request.user
        issue.save(update_fields=['assigned_to'])
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"issue assigned to {issue.assigned_to.display_name() if issue.assigned_to else 'Unassigned'}",
        )

        return Response(
            {
                'id': issue.id,
                'subject': issue.subject,
                'assigned_to': issue.assigned_to.username if issue.assigned_to else None,
                'assigned_to_id': issue.assigned_to.id if issue.assigned_to else None,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['put'], url_path='change-status')
    def change_status(self, request, pk=None):
        issue = self.get_object()
        old_status_name = issue.status.name if issue.status else 'No Status'
        new_status_id = request.data.get('status_id')

        if new_status_id is None:
            new_status = None
            new_status_name = 'No Status'
        else:
            try:
                new_status_id = int(new_status_id)
            except (TypeError, ValueError):
                return Response(
                    {'detail': "Field 'status_id' must be an integer or null"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            new_status = Status.objects.filter(pk=new_status_id).first()
            if not new_status:
                return Response({'detail': 'Status not found'}, status=status.HTTP_404_NOT_FOUND)
            new_status_name = new_status.name

        issue.status = new_status
        issue.save(update_fields=['status'])
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"changed status from '{old_status_name}' to '{new_status_name}'",
        )

        return Response(
            {
                'id': issue.id,
                'subject': issue.subject,
                'status': issue.status.name if issue.status else None,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['post'], url_path='tags')
    def add_tag(self, request, pk=None):
        issue = self.get_object()
        tag_id = request.data.get('tag_id')

        if tag_id is not None:
            try:
                tag_id = int(tag_id)
            except (TypeError, ValueError):
                return Response(
                    {'detail': "Field 'tag_id' must be an integer"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            tag = Tag.objects.filter(pk=tag_id).first()
            if not tag:
                return Response({'detail': 'Tag not found'}, status=status.HTTP_404_NOT_FOUND)
        else:
            name = (request.data.get('name') or '').strip()
            if not name:
                return Response(
                    {'detail': "Provide 'tag_id' or non-empty 'name'"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            color = request.data.get('color') or '#888888'
            tag, _ = Tag.objects.get_or_create(name=name, defaults={'color': color})

        if not issue.tags.filter(pk=tag.pk).exists():
            issue.tags.add(tag)
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"added tag '{tag.name}'",
            )

        return Response(
            IssueDetailSerializer(issue, context=self.get_serializer_context()).data,
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['delete'], url_path='tags/(?P<tag_id>[^/.]+)')
    def remove_tag(self, request, pk=None, tag_id=None):
        issue = self.get_object()
        try:
            tag_id = int(tag_id)
        except (TypeError, ValueError):
            return Response(
                {'detail': 'Invalid tag id'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        tag = Tag.objects.filter(pk=tag_id).first()
        if not tag:
            return Response({'detail': 'Tag not found'}, status=status.HTTP_404_NOT_FOUND)

        if issue.tags.filter(pk=tag.pk).exists():
            issue.tags.remove(tag)
            Activity.objects.create(
                issue=issue,
                user=request.user,
                action=f"removed tag '{tag.name}'",
            )

        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get', 'post', 'delete'])
    def deadlines(self, request, pk=None):
        issue = self.get_object()
        
        if request.method == 'GET':
            if issue.due_date:
                return Response([{
                    'id': issue.id,
                    'due_date': issue.due_date,
                    'due_date_reason': issue.due_date_reason
                }])
            return Response([])
            
        elif request.method == 'POST':
            due_date = request.data.get('due_date')
            due_date_reason = request.data.get('due_date_reason')
            
            if not due_date:
                return Response({'detail': 'due_date is required'}, status=status.HTTP_400_BAD_REQUEST)
                
            issue.due_date = due_date
            issue.due_date_reason = due_date_reason
            issue.save()
            return Response({
                'id': issue.id,
                'due_date': issue.due_date,
                'due_date_reason': issue.due_date_reason
            }, status=status.HTTP_201_CREATED)
            
        elif request.method == 'DELETE':
            issue.due_date = None
            issue.due_date_reason = None
            issue.save()
            return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get'])
    def activities(self, request, pk=None):
        issue = self.get_object()
        activities = issue.activities.select_related('user').order_by('-timestamp')
        return Response(
            [
                {
                    'id': activity.id,
                    'user': {
                        'id': activity.user.id,
                        'username': activity.user.username,
                        'display_name': activity.user.display_name(),
                    } if activity.user else None,
                    'action': activity.action,
                    'created_at': activity.timestamp,
                }
                for activity in activities
            ],
            status=status.HTTP_200_OK,
        )

    # Hauria d'estar posat deadline_id per bones pràctiques REST
    # @action(detail=True, methods=['delete'], url_path='deadlines/(?P<deadline_id>[^/.]+)')
    # def remove_deadline(self, request, pk=None, deadline_id=None):
    #     issue = self.get_object()
    #     if request.user != issue.created_by:
    #         return Response({'detail': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
    #         
    #     issue.due_date = None
    #     issue.due_date_reason = None
    #     issue.save()
    #     return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'])
    def watchers(self, request, pk=None):
        issue = self.get_object()
        issue.watchers.add(request.user)
        return Response({'detail': 'Watcher added'}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='watchers/multiple')
    def add_multiple_watchers(self, request, pk=None):
        issue = self.get_object()
        user_ids = request.data.get('user_ids', [])
        
        if not isinstance(user_ids, list):
            return Response({'detail': 'user_ids must be a list'}, status=status.HTTP_400_BAD_REQUEST)
            
        users_to_add = User.objects.filter(id__in=user_ids)
        if len(users_to_add) != len(user_ids) and len(user_ids) > 0:
            return Response({'detail': 'One or more users not found'}, status=status.HTTP_404_NOT_FOUND)
            
        if users_to_add:
            issue.watchers.add(*users_to_add)
            
        return Response({'detail': 'Watchers added'}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], url_path='watchers/(?P<user_id>[^/.]+)')
    def remove_watcher(self, request, pk=None, user_id=None):
        issue = self.get_object()
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({'detail': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        issue.watchers.remove(target_user)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get', 'post'])
    def attachments(self, request, pk=None):
        issue = self.get_object()
        
        if request.method == 'GET':
            attachments = issue.attachments.all()
            serializer = AttachmentSerializer(attachments, many=True, context={'request': request})
            return Response(serializer.data)
            
        elif request.method == 'POST':
            if request.user != issue.created_by:
                return Response({'detail': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
            file = request.FILES.get('file')
            if not file:
                return Response({'detail': 'File is required'}, status=status.HTTP_400_BAD_REQUEST)
                
            attachment = Attachment.objects.create(
                issue=issue,
                uploaded_by=request.user,
                file=file
            )
            serializer = AttachmentSerializer(attachment, context={'request': request})
            return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], url_path='attachments/(?P<attachment_id>[^/.]+)')
    def remove_attachment(self, request, pk=None, attachment_id=None):
        issue = self.get_object()
        try:
            attachment = issue.attachments.get(id=attachment_id)
        except Attachment.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

        if request.user != issue.created_by:
            return Response({'detail': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
            
        attachment.file.delete(save=False)
        attachment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class BulkIssueCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = BulkIssueCreateSerializer(data=request.data, many=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        created_issues = []
        errors = {}

        try:
            with transaction.atomic():
                default_type = Type.objects.first()
                default_status = Status.objects.filter(name='New').first() or Status.objects.first()
                default_severity = Severity.objects.first()
                default_priority = Priority.objects.first()

                for idx, item in enumerate(serializer.validated_data):
                    try:
                        issue = Issue.objects.create(
                            subject=item['subject'],
                            description=item.get('description') or item['subject'],
                            type_id=item.get('type_id') or getattr(default_type, 'id', None),
                            status_id=item.get('status_id') or getattr(default_status, 'id', None),
                            severity_id=item.get('severity_id') or getattr(default_severity, 'id', None),
                            priority_id=item.get('priority_id') or getattr(default_priority, 'id', None),
                            created_by=request.user
                        )
                        created_issues.append(issue)
                    except Exception as e:
                        errors[idx] = str(e)
                        raise ValueError("Rollback")
        except ValueError:
            return Response({"detail": "Bulk insert failed", "errors": errors}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            IssueListSerializer(created_issues, many=True).data,
            status=status.HTTP_201_CREATED
        )