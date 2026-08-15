#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input

# Ensure legacy Render databases have the expected email column in custom user table.
python manage.py shell <<'PY'
from django.db import connection

table_name = "projecte_user"
column_name = "email"

table_names = connection.introspection.table_names()
if table_name in table_names:
    with connection.cursor() as cursor:
        columns = {
            col.name for col in connection.introspection.get_table_description(cursor, table_name)
        }
        if column_name not in columns:
            cursor.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} varchar(254)")
PY

python manage.py migrate