from django.urls import path

from . import views

urlpatterns = [
    path("", views.index, name="home"),
    path("detectar/", views.detectar, name="detectar"),
    path("historial/", views.historial, name="historial"),
]
