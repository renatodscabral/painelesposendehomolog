# Gera os dois PDFs FICTÍCIOS usados em tests/e2e-ia-contratos-155.cjs (pip install reportlab pillow):
#   contrato-exemplo.pdf        — PDF com texto (o PDF.js extrai o texto no navegador)
#   contrato-digitalizado.pdf   — PDF só com imagem (sem texto): o painel manda as páginas como imagem JPEG
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from PIL import Image, ImageDraw
LINHAS = [
 "CONTRATO DE LOCACAO COMERCIAL - DADOS FICTICIOS PARA TESTE",
 "LOCADOR: EMPREENDIMENTOS EXEMPLO LTDA, CNPJ 11.444.777/0001-61.",
 "LOCATARIA: LOJAS MODELO DE CALCADOS LTDA. Imovel: Loja 101, Shopping Exemplo, Recife/PE.",
 "Clausula 2a - Prazo: 60 (sessenta) meses, de 01/03/2026 a 28/02/2031.",
 "Clausula 3a - Aluguel minimo mensal de R$ 12.500,00, reajustado anualmente em marco pelo IGP-M/FGV.",
 "Clausula 4a - Aluguel percentual de 6% do faturamento bruto; paga-se o maior valor entre o minimo e o percentual.",
 "Clausula 5a - Condominio de R$ 1.800,00 por mes. Fundo de Promocao de R$ 950,00 por mes.",
 "Clausula 6a - Garantia: seguro-fianca locaticia.",
]
c = canvas.Canvas("contrato-exemplo.pdf", pagesize=A4); y = 800
for l in LINHAS: c.setFont("Helvetica", 10.5); c.drawString(50, y, l); y -= 22
c.save()
im = Image.new("RGB", (1240, 1754), "white"); d = ImageDraw.Draw(im); y = 120
for l in LINHAS: d.text((90, y), l, fill=(20, 20, 20)); y -= -48
im.save("pagina.jpg", quality=80)
c = canvas.Canvas("contrato-digitalizado.pdf", pagesize=A4); c.drawImage(ImageReader("pagina.jpg"), 0, 0, width=A4[0], height=A4[1]); c.save()
import os; os.remove("pagina.jpg")
