"""
URL configuration for asw_projecte project.

The `urlpatterns` list routes URLs are defined here.
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include
from projecte import views  # Importamos las vistas

urlpatterns = [
    path('admin/', admin.site.urls),
    # ruta para la api de la segunda entrsga
    path('api/', include('api.urls')),
    path('', views.login_google_landing, name='home'),
    path('logout/', views.logout_to_home, name='logout'),
    # Creamos una ruta que al entrar en /add/ llame a tu función add_issue
    path('add/', views.add_issue, name='add_issue'),
    #ruta para auth con Google
    path('accounts/', include('allauth.urls')),
    # Creamos una ruta que al entrar en /issues/ llame a tu función issue_list
    path('issues/', views.issue_list, name='issue_list'),
    path('issues/bulk-insert/', views.bulk_insert_issues, name='bulk_insert_issues'),
    path('issues/<int:issue_id>/', views.issue_detail, name='issue_detail'),
    path('issues/<int:issue_id>/edit/', views.edit_issue, name='edit_issue'),
    path('issues/<int:issue_id>/assign/', views.assign_issue, name='assign_issue'),
    path('issues/<int:issue_id>/assign-me/', views.assign_issue_to_me, name='assign_issue_to_me'),
    path('issues/<int:issue_id>/deadline/create/', views.create_deadline, name='create_deadline'),
    path('issues/<int:issue_id>/deadline/delete/', views.delete_deadline, name='delete_deadline'),
    path('issues/<int:issue_id>/watchers/add/', views.add_watchers, name='add_watchers'),
    path('issues/<int:issue_id>/watch/', views.watch_issue, name='watch_issue'),
    path('issues/<int:issue_id>/unwatch/', views.unwatch_issue, name='unwatch_issue'),
    path('issues/<int:issue_id>/watchers/<int:watcher_id>/remove/', views.remove_watcher, name='remove_watcher'),
    path('issues/<int:issue_id>/tags/add/', views.add_tag_to_issue, name='add_tag_to_issue'),
    path('issues/<int:issue_id>/tags/<int:tag_id>/remove/', views.remove_tag_from_issue, name='remove_tag_from_issue'),
    path('issues/<int:issue_id>/attachments/add/', views.add_attachment, name='add_attachment'),
    path('issues/<int:issue_id>/attachments/<int:attachment_id>/delete/', views.delete_attachment, name='delete_attachment'),
    # Ruta para eliminar una issue_detail
    path('issue/<int:issue_id>/delete/', views.delete_issue, name='delete_issue'),
    path('users/<int:user_id>/', views.user_profile, name='user_profile'),
    path('profile/edit/', views.edit_own_profile, name='edit_profile'),
    path('issues/<int:issue_id>/activities/', views.list_issues_activities, name='issue_activities'),
    path('settings/', views.settings_view, name='settings'),
    path("settings/priorities/add/", views.priority_create, name="priority_create"),
    path("settings/priorities/<int:pk>/delete/", views.priority_delete, name="priority_delete"),
    path("settings/priorities/<int:pk>/edit/", views.priority_edit, name="priority_edit"),
    path("settings/types/add/", views.type_create, name="type_create"),
    path("settings/types/<int:pk>/delete/", views.type_delete, name="type_delete"),
    path("settings/types/<int:pk>/edit/", views.type_edit, name="type_edit"),
    path("settings/severities/add/", views.severity_create, name="severity_create"),
    path("settings/severities/<int:pk>/delete/", views.severity_delete, name="severity_delete"),
    path("settings/severities/<int:pk>/edit/", views.severity_edit, name="severity_edit"),
    path("settings/tags/add/", views.tag_create, name="tag_create"),
    path("settings/tags/<int:pk>/delete/", views.tag_delete, name="tag_delete"),
    path("settings/tags/<int:pk>/edit/", views.tag_edit, name="tag_edit"),
    path("settings/due_dates/add/", views.due_date_create, name="due_date_create"),
    path("settings/due_dates/<int:pk>/delete/", views.due_date_delete, name="due_date_delete"),
    path("settings/due_dates/<int:pk>/edit/", views.due_date_edit, name="due_date_edit"),
    path("settings/statuses/add/", views.status_create, name="status_create"),
    path("settings/statuses/<int:pk>/delete/", views.status_delete, name="status_delete"),
    path("settings/statuses/<int:pk>/edit/", views.status_edit, name="status_edit"),
    #pAths para comentarios 
    path('issues/<int:issue_id>/comments/add/', views.add_comment, name='add_comment'),
    path('issues/<int:issue_id>/comments/<int:comment_id>/edit/', views.edit_comment, name='edit_comment'),
    path('issues/<int:issue_id>/comments/<int:comment_id>/delete/', views.delete_comment, name='delete_comment'),
    path('issues/<int:issue_id>/change-status/', views.change_issue_status, name='change_issue_status'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
