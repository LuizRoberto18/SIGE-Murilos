"""Dados de apresentação usados pelo layout base (menu lateral)."""

from django.db.models import F
from django.utils.functional import SimpleLazyObject

from apps.ingredientes.models import Ingrediente


def _contar_criticos():
    # Mesma regra do painel e das sugestões de compra: ativo e no mínimo ou abaixo dele.
    return Ingrediente.objects.filter(
        ativo=True, quantidade_estoque__lte=F("estoque_minimo")
    ).count()


def menu(request):
    """Expõe ``criticos_total`` para o contador de "O que comprar" no menu.

    A consulta só roda se o template usar a variável (páginas sem menu não pagam por ela).
    """
    if not request.user.is_authenticated:
        return {}
    return {"criticos_total": SimpleLazyObject(_contar_criticos)}
