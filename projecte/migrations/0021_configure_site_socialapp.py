import os

from django.db import migrations


def configure_site_socialapp(apps, schema_editor):
    Site = apps.get_model("sites", "Site")
    SocialApp = apps.get_model("socialaccount", "SocialApp")

    domain = os.environ.get("SITE_DOMAIN", "asw-projecte.onrender.com")
    client_id = os.environ.get("GOOGLE_CLIENT_ID")
    secret = os.environ.get("GOOGLE_CLIENT_SECRET")

    site, _ = Site.objects.update_or_create(
        id=1,
        defaults={"domain": domain, "name": domain},
    )

    # If OAuth credentials are missing, keep Site configured and exit.
    if not client_id or not secret:
        return

    socialapp_fields = {f.name for f in SocialApp._meta.fields}
    defaults = {
        "name": "Google",
        "client_id": client_id,
        "secret": secret,
    }
    if "key" in socialapp_fields:
        defaults["key"] = ""
    if "settings" in socialapp_fields:
        defaults["settings"] = {}

    app = SocialApp.objects.filter(provider="google").first()
    if app is None:
        app = SocialApp.objects.create(provider="google", **defaults)
    else:
        for field, value in defaults.items():
            setattr(app, field, value)
        app.save()

    app.sites.add(site)


class Migration(migrations.Migration):
    dependencies = [
        ("projecte", "0020_attachment"),
        ("sites", "0002_alter_domain_unique"),
        ("socialaccount", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(configure_site_socialapp, migrations.RunPython.noop),
    ]
