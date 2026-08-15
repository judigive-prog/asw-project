import os

from django.db import migrations


def refresh_google_socialapp(apps, schema_editor):
    Site = apps.get_model("sites", "Site")
    SocialApp = apps.get_model("socialaccount", "SocialApp")

    domain = os.environ.get("SITE_DOMAIN", "asw-projecte.onrender.com")
    client_id = os.environ.get("GOOGLE_CLIENT_ID")
    secret = os.environ.get("GOOGLE_CLIENT_SECRET")

    site, _ = Site.objects.update_or_create(
        id=1,
        defaults={"domain": domain, "name": domain},
    )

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

    google_apps = list(SocialApp.objects.filter(provider="google").order_by("id"))
    if google_apps:
        app = google_apps[0]
        for field, value in defaults.items():
            setattr(app, field, value)
        app.save()
    else:
        app = SocialApp.objects.create(provider="google", **defaults)

    app.sites.add(site)

    # Hide any extra Google apps to avoid allauth MultipleObjectsReturned.
    if "settings" in socialapp_fields:
        for duplicate in google_apps[1:]:
            duplicate.settings = {**(duplicate.settings or {}), "hidden": True}
            duplicate.save(update_fields=["settings"])


class Migration(migrations.Migration):
    dependencies = [
        ("projecte", "0021_configure_site_socialapp"),
        ("sites", "0002_alter_domain_unique"),
        ("socialaccount", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(refresh_google_socialapp, migrations.RunPython.noop),
    ]
