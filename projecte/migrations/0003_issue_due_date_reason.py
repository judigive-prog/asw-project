from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('projecte', '0002_alter_user_options_alter_user_managers_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='issue',
            name='due_date_reason',
            field=models.TextField(blank=True, null=True),
        ),
    ]
