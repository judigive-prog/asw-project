from functools import wraps
from pathlib import Path

from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from api.authentication import ApiKeyAuthentication
from api.serializers import IssueListSerializer
from projecte.models import User, Issue, Priority, Type, Severity, Tag, DueDate, Comment, Activity, Status
from projecte.serializers import (
    PrioritySerializer,
    TypeSerializer,
    SeveritySerializer,
    TagSerializer,
    DueDateSerializer,
    UserListSerializer,
    UserDetailSerializer,
    UserProfileUpdateSerializer,
    CommentSerializer,
    CommentWriteSerializer,
    StatusSerializer,
)


def _get_api_user(request):
    api_key = request.headers.get("X-Api-Key")
    if not api_key:
        return None
    return User.objects.filter(api_key=api_key).first()


def require_api_key(view_func):
    @wraps(view_func)
    def _wrapped(request, *args, **kwargs):
        api_user = _get_api_user(request)
        if not api_user:
            return JsonResponse({"detail": "Invalid or missing API key"}, status=401)
        request.api_user = api_user
        return view_func(request, *args, **kwargs)

    return _wrapped


@require_api_key
def api_health(request):
    return JsonResponse(
        {
            "ok": True,
            "service": "projecte-api",
            "user": request.api_user.username,
        }
    )


def openapi_yaml(request):
    yaml_path = Path(__file__).resolve().parent / "api.yml"
    if not yaml_path.exists():
        return JsonResponse({"detail": "OpenAPI file not found"}, status=404)
    return HttpResponse(yaml_path.read_text(encoding="utf-8"), content_type="application/yaml; charset=utf-8")


class CommentListCreateView(ListCreateAPIView):
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]

    def list(self, request, *args, **kwargs):
        get_object_or_404(Issue, pk=self.kwargs["issue_pk"])
        return super().list(request, *args, **kwargs)

    def get_queryset(self):
        return (
            Comment.objects.filter(issue_id=self.kwargs["issue_pk"])
            .select_related("user")
            .order_by("created_at")
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return CommentWriteSerializer
        return CommentSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        issue = get_object_or_404(Issue, pk=self.kwargs["issue_pk"])
        comment = serializer.save(issue=issue, user=request.user)
        Activity.objects.create(
            issue=issue,
            user=request.user,
            action=f"commented on issue #{issue.id}",
        )
        return Response(CommentSerializer(comment).data, status=201)


class CommentDetailView(RetrieveUpdateDestroyAPIView):
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Comment.objects.filter(issue_id=self.kwargs["issue_pk"]).select_related("user")

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return CommentWriteSerializer
        return CommentSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        instance.refresh_from_db()
        return Response(CommentSerializer(instance).data)

    def partial_update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        return self.update(request, *args, **kwargs)

    def perform_update(self, serializer):
        if serializer.instance.user_id != self.request.user.id:
            raise PermissionDenied("You can only edit your own comments.")
        comment = serializer.save()
        Activity.objects.create(
            issue=comment.issue,
            user=self.request.user,
            action=f"edited comment #{comment.id}",
        )

    def perform_destroy(self, instance):
        if instance.user_id != self.request.user.id:
            raise PermissionDenied("You can only delete your own comments.")
        issue = instance.issue
        instance.delete()
        Activity.objects.create(
            issue=issue,
            user=self.request.user,
            action=f"deleted a comment from issue #{issue.id}",
        )


class PriorityViewSet(viewsets.ModelViewSet):
    queryset = Priority.objects.all().order_by("name")
    serializer_class = PrioritySerializer
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]


class TypeViewSet(viewsets.ModelViewSet):
    queryset = Type.objects.all().order_by("name")
    serializer_class = TypeSerializer
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]


class SeverityViewSet(viewsets.ModelViewSet):
    queryset = Severity.objects.all().order_by("name")
    serializer_class = SeveritySerializer
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]


class TagViewSet(viewsets.ModelViewSet):
    queryset = Tag.objects.all().order_by("name")
    serializer_class = TagSerializer
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]


class DueDateViewSet(viewsets.ModelViewSet):
    queryset = DueDate.objects.all().order_by("name")
    serializer_class = DueDateSerializer
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]

class StatusViewSet(viewsets.ModelViewSet):
    queryset = Status.objects.all().order_by("name")
    serializer_class = StatusSerializer
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]

class UserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = User.objects.all().order_by("username")
    authentication_classes = [ApiKeyAuthentication]
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action in ("update", "partial_update"):
            return UserProfileUpdateSerializer
        if self.action == "retrieve":
            return UserDetailSerializer
        return UserListSerializer

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["request"] = self.request
        return ctx

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)
        if self.action in ("update", "partial_update") and obj.id != request.user.id:
            raise PermissionDenied("You can only edit your own profile.")

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        instance.refresh_from_db()
        return Response(UserDetailSerializer(instance, context={"request": request}).data)

    def partial_update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        return self.update(request, *args, **kwargs)

    @action(detail=True, methods=["get"], url_path="assigned-issues")
    def assigned_issues(self, request, pk=None):
        user = self.get_object()
        issues = (
            Issue.objects.filter(
                assigned_to=user,
                status__isnull=False,
                status__is_closed=False,
            )
            .select_related("type", "severity", "priority", "status", "assigned_to", "created_by")
            .prefetch_related("tags")
        )
        ordering = request.query_params.get("ordering", "-created_at")
        valid_ordering_fields = {
            "created_at": "created_at",
            "-created_at": "-created_at",
            "priority": "priority__name",
            "-priority": "-priority__name",
            "type": "type__name",
            "-type": "-type__name",
            "status": "status__name",
            "-status": "-status__name",
            "issue_id": "id",
            "-issue_id": "-id",
            "severity": "severity__name",
            "-severity": "-severity__name",
        }
        if ordering in valid_ordering_fields:
            issues = issues.order_by(valid_ordering_fields[ordering])
        else:
            issues = issues.order_by("-created_at")
        return Response(IssueListSerializer(issues, many=True, context={"request": request}).data)

    @action(detail=True, methods=["get"], url_path="watched-issues")
    def watched_issues(self, request, pk=None):
        user = self.get_object()
        if request.user.id != user.id:
            raise PermissionDenied("You can only view watched issues from your own profile.")
        issues = (
            user.watched_issues.select_related(
                "type", "severity", "priority", "status", "assigned_to", "created_by"
            )
            .prefetch_related("tags"))

        ordering = request.query_params.get("ordering", "-created_at")

        valid_ordering_fields = {
            "created_at": "created_at",
            "-created_at": "-created_at",
            "priority": "priority__name",
            "-priority": "-priority__name",
            "due_date": "due_date",
            "-due_date": "-due_date",
            "type": "type__name",
            "-type": "-type__name",
            "status": "status__name",
            "-status": "-status__name",
            "issue_id": "id",
            "-issue_id": "-id", 
            "severity": "severity__name",
            "-severity": "-severity__name",
            }
        if ordering in valid_ordering_fields:
            issues = issues.order_by(valid_ordering_fields[ordering])
        return Response(IssueListSerializer(issues, many=True, context={"request": request}).data)
