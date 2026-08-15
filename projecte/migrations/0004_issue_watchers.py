from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('projecte', '0003_issue_due_date_reason'),
    ]

    operations = [
        migrations.AddField(
            model_name='issue',
            name='watchers',
            field=models.ManyToManyField(blank=True, related_name='watched_issues', to='projecte.user'),
        ),
    ]
