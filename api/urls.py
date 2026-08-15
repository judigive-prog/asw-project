from django.urls import path, include
from rest_framework.routers import DefaultRouter
from api.views import IssueViewSet, BulkIssueCreateView
from api.views_profile import (
    PriorityViewSet,
    TypeViewSet,
    SeverityViewSet,
    TagViewSet,
    DueDateViewSet,
    UserViewSet,
    CommentListCreateView,
    CommentDetailView,
    api_health,
    openapi_yaml,
    StatusViewSet,
)

router = DefaultRouter()
router.register(r'issues', IssueViewSet, basename='issue')
router.register(r'priorities', PriorityViewSet, basename='priority')
router.register(r'types', TypeViewSet, basename='type')
router.register(r'severities', SeverityViewSet, basename='severity')
router.register(r'tags', TagViewSet, basename='tag')
router.register(r'due-dates', DueDateViewSet, basename='due-date')
router.register(r'users', UserViewSet, basename='user')
router.register(r'statuses', StatusViewSet, basename='status')

urlpatterns = [
    path('health/', api_health, name='api_health'),
    path('openapi.yml', openapi_yaml, name='api_openapi_yaml'),
    path(
        'issues/<int:issue_pk>/comments/<int:pk>/',
        CommentDetailView.as_view(),
        name='api_issue_comment_detail',
    ),
    path(
        'issues/<int:issue_pk>/comments/',
        CommentListCreateView.as_view(),
        name='api_issue_comment_list',
    ),
    path('issues/bulk/', BulkIssueCreateView.as_view(), name='issue-bulk-create'),
    path('', include(router.urls)),
]
