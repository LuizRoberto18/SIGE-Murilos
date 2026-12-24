"""Filtros de apresentação das telas (formatação apenas, sem regra de negócio)."""

from decimal import Decimal, InvalidOperation

from django import template
from django.template.defaultfilters import floatformat

register = template.Library()

# O custo é guardado por unidade base (g, ml ou un); na tela ele aparece por kg, L ou un.
_UNIDADES_EXIBICAO = {
    "G": (Decimal("1000"), "kg"),
    "ML": (Decimal("1000"), "L"),
    "UN": (Decimal("1"), "un"),
}


def _decimal(valor):
    try:
        return Decimal(str(valor))
    except InvalidOperation, TypeError, ValueError:
        return None


@register.filter
def reais(valor):
    """1234.5 → "R$ 1.234,50"."""
    numero = _decimal(valor)
    if numero is None:
        return ""
    return f"R$ {floatformat(numero, '2g')}"


@register.filter
def preco_unidade(custo, unidade):
    """Custo por unidade base → preço por kg, L ou un. Ex.: 0.045 e "G" → "R$ 45,00/kg"."""
    numero = _decimal(custo)
    if numero is None:
        return ""
    fator, rotulo = _UNIDADES_EXIBICAO.get(
        str(unidade).upper(), (Decimal("1"), str(unidade).lower())
    )
    return f"{reais(numero * fator)}/{rotulo}"


@register.filter
def com_saldo_negativo(ingredientes):
    """Só os ingredientes da lista com saldo abaixo de zero (para a faixa de alerta)."""
    return [item for item in ingredientes if item.estoque_negativo]
