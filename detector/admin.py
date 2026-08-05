from django.contrib import admin

from .models import Deteccion


@admin.register(Deteccion)
class DeteccionAdmin(admin.ModelAdmin):
    list_display = ("id", "fecha", "total_objetos")
    readonly_fields = ("fecha", "objetos", "total_objetos", "imagen")
    ordering = ("-fecha",)
