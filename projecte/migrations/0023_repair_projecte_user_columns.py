from django.db import migrations


def repair_projecte_user_columns(apps, schema_editor):
    connection = schema_editor.connection
    table_name = "projecte_user"

    existing_tables = set(connection.introspection.table_names())
    if table_name not in existing_tables:
        return

    with connection.cursor() as cursor:
        description = connection.introspection.get_table_description(cursor, table_name)
    existing_columns = {col.name for col in description}

    # Expected columns for custom user model based on AbstractUser + local fields.
    expected_columns = {
        "password": "varchar(128) NOT NULL DEFAULT ''",
        "last_login": "timestamp with time zone NULL",
        "is_superuser": "boolean NOT NULL DEFAULT FALSE",
        "username": "varchar(150) NOT NULL DEFAULT ''",
        "first_name": "varchar(150) NOT NULL DEFAULT ''",
        "last_name": "varchar(150) NOT NULL DEFAULT ''",
        "email": "varchar(254) NOT NULL DEFAULT ''",
        "is_staff": "boolean NOT NULL DEFAULT FALSE",
        "is_active": "boolean NOT NULL DEFAULT TRUE",
        "date_joined": "timestamp with time zone NOT NULL DEFAULT NOW()",
        "bio": "text NOT NULL DEFAULT ''",
        "avatar": "varchar(100) NULL",
    }

    quote = connection.ops.quote_name
    table_sql = quote(table_name)

    with connection.cursor() as cursor:
        for col_name, col_type in expected_columns.items():
            if col_name in existing_columns:
                continue
            cursor.execute(
                f"ALTER TABLE {table_sql} ADD COLUMN {quote(col_name)} {col_type};"
            )


class Migration(migrations.Migration):
    dependencies = [
        ("projecte", "0022_refresh_google_socialapp_credentials"),
    ]

    operations = [
        migrations.RunPython(repair_projecte_user_columns, migrations.RunPython.noop),
    ]
