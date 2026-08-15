from rest_framework import serializers

from .forms import COLOR_CHOICES
from .models import User, Priority, Type, Severity, Tag, DueDate, Comment, Status, Attachment


COLOR_NAME_TO_HEX = {label.lower(): value for value, label in COLOR_CHOICES}
ALLOWED_COLOR_HEX = {value for value, _label in COLOR_CHOICES}
DEFAULT_PRIORITY_COLOR = "#ff5c5c"


class PrioritySerializer(serializers.ModelSerializer):
    # Si no mandan color al crear, usamos uno por defecto.
    color = serializers.CharField(required=False, allow_blank=False)

    class Meta:
        model = Priority
        fields = ("id", "name", "color")

    def validate_name(self, value):
        if not isinstance(value, str) or not value.strip():
            raise serializers.ValidationError("Field 'name' must be a non-empty string")
        return value.strip()

    def validate_color(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError("Field 'color' must be a string")

        cleaned = value.strip().lower()
        if cleaned in COLOR_NAME_TO_HEX:
            return COLOR_NAME_TO_HEX[cleaned]
        if cleaned in ALLOWED_COLOR_HEX:
            return cleaned
        raise serializers.ValidationError("Field 'color' is not allowed")

    def validate(self, attrs):
        # On create, default color when omitted.
        if self.instance is None and "color" not in attrs:
            attrs["color"] = DEFAULT_PRIORITY_COLOR
        return attrs


class TypeSerializer(serializers.ModelSerializer):
    # Mismas reglas que Priority.
    color = serializers.CharField(required=False, allow_blank=False)

    class Meta:
        model = Type
        fields = ("id", "name", "color")

    def validate_name(self, value):
        if not isinstance(value, str) or not value.strip():
            raise serializers.ValidationError("Field 'name' must be a non-empty string")
        return value.strip()

    def validate_color(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError("Field 'color' must be a string")

        cleaned = value.strip().lower()
        if cleaned in COLOR_NAME_TO_HEX:
            return COLOR_NAME_TO_HEX[cleaned]
        if cleaned in ALLOWED_COLOR_HEX:
            return cleaned
        raise serializers.ValidationError("Field 'color' is not allowed")

    def validate(self, attrs):
        if self.instance is None and "color" not in attrs:
            attrs["color"] = DEFAULT_PRIORITY_COLOR
        return attrs


class SeveritySerializer(serializers.ModelSerializer):
    # Mismas reglas que Priority.
    color = serializers.CharField(required=False, allow_blank=False)

    class Meta:
        model = Severity
        fields = ("id", "name", "color")

    def validate_name(self, value):
        if not isinstance(value, str) or not value.strip():
            raise serializers.ValidationError("Field 'name' must be a non-empty string")
        return value.strip()

    def validate_color(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError("Field 'color' must be a string")

        cleaned = value.strip().lower()
        if cleaned in COLOR_NAME_TO_HEX:
            return COLOR_NAME_TO_HEX[cleaned]
        if cleaned in ALLOWED_COLOR_HEX:
            return cleaned
        raise serializers.ValidationError("Field 'color' is not allowed")

    def validate(self, attrs):
        if self.instance is None and "color" not in attrs:
            attrs["color"] = DEFAULT_PRIORITY_COLOR
        return attrs


class TagSerializer(serializers.ModelSerializer):
    # Mismas reglas que Priority, con nombre unico.
    color = serializers.CharField(required=False, allow_blank=False)

    class Meta:
        model = Tag
        fields = ("id", "name", "color")

    def validate_name(self, value):
        if not isinstance(value, str) or not value.strip():
            raise serializers.ValidationError("Field 'name' must be a non-empty string")

        cleaned_name = value.strip()
        duplicate_query = Tag.objects.filter(name__iexact=cleaned_name)
        if self.instance:
            duplicate_query = duplicate_query.exclude(pk=self.instance.pk)
        if duplicate_query.exists():
            raise serializers.ValidationError("Field 'name' already exists")
        return cleaned_name

    def validate_color(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError("Field 'color' must be a string")

        cleaned = value.strip().lower()
        if cleaned in COLOR_NAME_TO_HEX:
            return COLOR_NAME_TO_HEX[cleaned]
        if cleaned in ALLOWED_COLOR_HEX:
            return cleaned
        raise serializers.ValidationError("Field 'color' is not allowed")

    def validate(self, attrs):
        if self.instance is None and "color" not in attrs:
            attrs["color"] = DEFAULT_PRIORITY_COLOR
        return attrs


class DueDateSerializer(serializers.ModelSerializer):
    # DueDate tiene reglas extra entre days_to_due_date y before_after.
    color = serializers.CharField(required=False, allow_blank=False)

    class Meta:
        model = DueDate
        fields = ("id", "name", "color", "days_to_due_date", "before_after")

    def validate_name(self, value):
        if not isinstance(value, str) or not value.strip():
            raise serializers.ValidationError("Field 'name' must be a non-empty string")
        return value.strip()

    def validate_color(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError("Field 'color' must be a string")

        cleaned = value.strip().lower()
        if cleaned in COLOR_NAME_TO_HEX:
            return COLOR_NAME_TO_HEX[cleaned]
        if cleaned in ALLOWED_COLOR_HEX:
            return cleaned
        raise serializers.ValidationError("Field 'color' is not allowed")

    def validate_days_to_due_date(self, value):
        if value is None:
            return value
        if not isinstance(value, int) or value < 0:
            raise serializers.ValidationError("Field 'days_to_due_date' must be an integer >= 0 or null")
        return value

    def validate_before_after(self, value):
        if value in (None, "before", "after"):
            return value
        raise serializers.ValidationError("Field 'before_after' must be 'before', 'after' or null")

    def validate(self, attrs):
        if self.instance is None and "color" not in attrs:
            attrs["color"] = DEFAULT_PRIORITY_COLOR

        current_days = self.instance.days_to_due_date if self.instance else None
        current_before_after = self.instance.before_after if self.instance else None

        days_value = attrs.get("days_to_due_date", current_days)
        before_after_value = attrs.get("before_after", current_before_after)

        if before_after_value is not None and days_value is None:
            raise serializers.ValidationError(
                {"days_to_due_date": "Field 'days_to_due_date' is required when 'before_after' is set"}
            )

        return attrs


class UserListSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "username", "display_name", "avatar")

    def get_display_name(self, obj):
        return obj.display_name()

    def get_avatar(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get("request")
        url = obj.avatar.url
        if request:
            return request.build_absolute_uri(url)
        return url


class UserDetailSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "display_name",
            "bio",
            "avatar",
        )

    def get_display_name(self, obj):
        return obj.display_name()

    def get_avatar(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get("request")
        url = obj.avatar.url
        if request:
            return request.build_absolute_uri(url)
        return url


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    bio = serializers.CharField(max_length=210, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ("bio", "avatar")


class ProfileCommentSerializer(serializers.ModelSerializer):
    issue_id = serializers.IntegerField(source="issue.id", read_only=True)
    issue_subject = serializers.CharField(source="issue.subject", read_only=True)

    class Meta:
        model = Comment
        fields = ("id", "content", "created_at", "updated_at", "issue_id", "issue_subject")


class CommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Comment
        fields = (
            "id",
            "issue",
            "username",
            "content",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("issue", "username", "created_at", "updated_at")


class CommentWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Comment
        fields = ("content",)

    def validate_content(self, value):
        if not isinstance(value, str) or not value.strip():
            raise serializers.ValidationError("Comment cannot be empty.")
        return value.strip()

class StatusSerializer(serializers.ModelSerializer):
    color = serializers.CharField(required=False, allow_blank=False)

    class Meta:
        model = Status
        fields = ['id', 'name', 'color', 'is_closed']

    def validate_name(self, value):
        if not isinstance(value, str) or not value.strip():
            raise serializers.ValidationError("Field 'name' must be a non-empty string")
        return value.strip()

    def validate_color(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError("Field 'color' must be a string")

        cleaned = value.strip().lower()
        if cleaned in COLOR_NAME_TO_HEX:
            return COLOR_NAME_TO_HEX[cleaned]
        if cleaned in ALLOWED_COLOR_HEX:
            return cleaned
        raise serializers.ValidationError("Field 'color' is not allowed")
