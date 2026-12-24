from decimal import Decimal
from types import SimpleNamespace

from django.template import Context, Template
from django.test import SimpleTestCase

from apps.core.templatetags.sige_ui import com_saldo_negativo, preco_unidade, reais


class FiltrosSigeUiTests(SimpleTestCase):
    def test_reais_formata_com_separadores_brasileiros(self):
        self.assertEqual(reais(Decimal("1234.5")), "R$ 1.234,50")
        self.assertEqual(reais(0), "R$ 0,00")
        self.assertEqual(reais(None), "")

    def test_preco_unidade_converte_unidade_base(self):
        self.assertEqual(preco_unidade(Decimal("0.045"), "G"), "R$ 45,00/kg")
        self.assertEqual(preco_unidade(Decimal("0.012"), "ML"), "R$ 12,00/L")
        self.assertEqual(preco_unidade(Decimal("1.5"), "UN"), "R$ 1,50/un")

    def test_com_saldo_negativo_filtra_a_lista(self):
        itens = [
            SimpleNamespace(nome="Azeitona", estoque_negativo=True),
            SimpleNamespace(nome="Queijo", estoque_negativo=False),
        ]
        self.assertEqual([item.nome for item in com_saldo_negativo(itens)], ["Azeitona"])

    def test_partials_de_ui_renderizam(self):
        html = Template(
            '{% include "includes/ui.html#selo_margem" with margem=62 %}'
            '{% include "includes/ui.html#kpi" with rotulo="Pedidos" valor="12" %}'
        ).render(Context())
        self.assertIn("selo--ok", html)
        self.assertIn("62% de margem", html)
        self.assertIn("kpi__valor", html)
