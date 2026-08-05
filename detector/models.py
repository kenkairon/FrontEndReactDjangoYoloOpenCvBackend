from django.db import models


class Deteccion(models.Model):
    """Un informe de detección: qué objetos vio el modelo y cuándo."""

    fecha = models.DateTimeField(auto_now_add=True)
    objetos = models.JSONField(default=list)
    total_objetos = models.PositiveIntegerField(default=0)
    imagen = models.ImageField(upload_to="detecciones/%Y/%m/%d/", blank=True, null=True)

    class Meta:
        ordering = ["-fecha"]

    def __str__(self):
        return f"Detección #{self.id} ({self.total_objetos} objetos) - {self.fecha:%Y-%m-%d %H:%M:%S}"
