from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Deteccion",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("fecha", models.DateTimeField(auto_now_add=True)),
                ("objetos", models.JSONField(default=list)),
                ("total_objetos", models.PositiveIntegerField(default=0)),
                ("imagen", models.ImageField(blank=True, null=True, upload_to="detecciones/%Y/%m/%d/")),
            ],
            options={
                "ordering": ["-fecha"],
            },
        ),
    ]
