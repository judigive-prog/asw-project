from rest_framework import serializers
from projecte.models import Issue, User, Tag, Priority, Type, Severity, Status, DueDate, Activity, Comment, Attachment

class UserSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'display_name', 'avatar', 'bio']

    def get_display_name(self, obj):
        return obj.display_name()

    def get_avatar(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get('request')
        url = obj.avatar.url
        if request:
            return request.build_absolute_uri(url)
        return url

class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name', 'color']

class TypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Type
        fields = ['id', 'name', 'color']

class StatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Status
        fields = ['id', 'name', 'color', 'is_closed']

class SeveritySerializer(serializers.ModelSerializer):
    class Meta:
        model = Severity
        fields = ['id', 'name', 'color']

class PrioritySerializer(serializers.ModelSerializer):
    class Meta:
        model = Priority
        fields = ['id', 'name', 'color']

class AttachmentSerializer(serializers.ModelSerializer):
    uploaded_by = UserSerializer(read_only=True)
    file = serializers.SerializerMethodField()

    class Meta:
        model = Attachment
        fields = ['id', 'file', 'uploaded_by', 'created_at']

    def get_file(self, obj):
        if not obj.file:
            return None
        request = self.context.get('request')
        url = obj.file.url
        if request:
            return request.build_absolute_uri(url)
        return url


def serialize_due_date_config(issue):
    config = issue.get_due_date_config()
    if config:
        return {
            'id': config.id,
            'name': config.name,
            'color': config.color,
            'days_to_due_date': config.days_to_due_date,
            'before_after': config.before_after,
        }
    return None


class IssueListSerializer(serializers.ModelSerializer):
    assigned_to = UserSerializer(read_only=True)
    created_by = UserSerializer(read_only=True)
    type = TypeSerializer(read_only=True)
    status = StatusSerializer(read_only=True)
    severity = SeveritySerializer(read_only=True)
    priority = PrioritySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    due_date_config = serializers.SerializerMethodField()

    class Meta:
        model = Issue
        fields = [
            'id', 'subject', 'description', 'assigned_to', 'created_by',
            'type', 'status', 'severity', 'priority', 'tags', 'created_at',
            'due_date', 'due_date_config', 'is_blocked', 'blocked_reason',
        ]

    def get_due_date_config(self, obj):
        return serialize_due_date_config(obj)

class IssueDetailSerializer(serializers.ModelSerializer):
    assigned_to = UserSerializer(read_only=True)
    created_by = UserSerializer(read_only=True)
    type = TypeSerializer(read_only=True)
    status = StatusSerializer(read_only=True)
    severity = SeveritySerializer(read_only=True)
    priority = PrioritySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    watchers = UserSerializer(many=True, read_only=True)
    attachments = AttachmentSerializer(many=True, read_only=True)
    due_date_config = serializers.SerializerMethodField()
    activities = serializers.SerializerMethodField()
    type_id = serializers.PrimaryKeyRelatedField(
        source='type',
        queryset=Type.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    status_id = serializers.PrimaryKeyRelatedField(
        source='status',
        queryset=Status.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    severity_id = serializers.PrimaryKeyRelatedField(
        source='severity',
        queryset=Severity.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    priority_id = serializers.PrimaryKeyRelatedField(
        source='priority',
        queryset=Priority.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    assigned_to_id = serializers.PrimaryKeyRelatedField(
        source='assigned_to',
        queryset=User.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    tag_ids = serializers.PrimaryKeyRelatedField(
        source='tags',
        queryset=Tag.objects.all(),
        many=True,
        required=False,
        write_only=True,
    )

    class Meta:
        model = Issue
        fields = [
            'id', 'subject', 'description', 'assigned_to', 'created_by', 
            'due_date', 'due_date_reason', 'is_blocked', 'blocked_reason', 
            'type', 'status', 'severity', 'priority', 'tags', 'watchers', 
            'created_at', 'attachments', 'due_date_config', 'activities',
            'type_id', 'status_id', 'severity_id', 'priority_id', 'assigned_to_id', 'tag_ids'
        ]

    def get_due_date_config(self, obj):
        return serialize_due_date_config(obj)

    def get_activities(self, obj):
        activities = obj.activities.order_by('-timestamp')
        return [{
            'id': activity.id,
            'user': UserSerializer(activity.user).data,
            'action': activity.action,
            'created_at': activity.timestamp
        } for activity in activities]


class BulkIssueCreateSerializer(serializers.Serializer):
    subject = serializers.CharField(max_length=100)

