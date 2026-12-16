"""Gera variantes WebP menores das artes oficiais (sem recorte) e sincroniza o manifesto.

Uso (raiz do projeto): python scripts/preparar-imagens.py
Requer Pillow (scripts/requirements-images.txt). As imagens originais não são alteradas;
cada variante mantém a proporção original (2:3) e só é recriada se estiver desatualizada.
"""
from pathlib import Path
import subprocess

from PIL import Image

LARGURAS = (320,)  # 640 px foi medido: ~170 kB vs ~300 kB do JPG, ganho pequeno demais


def gerar(origem: Path):
    with Image.open(origem) as imagem:
        imagem = imagem.convert('RGB')
        for largura in LARGURAS:
            if largura >= imagem.width:
                continue
            destino = origem.with_name(f'{origem.stem}-{largura}.webp')
            if destino.exists() and destino.stat().st_mtime >= origem.stat().st_mtime:
                continue
            altura = round(imagem.height * largura / imagem.width)
            imagem.resize((largura, altura), Image.Resampling.LANCZOS).save(destino, 'WEBP', quality=80, method=6)
            print(f'{destino.relative_to(Path.cwd())}: {destino.stat().st_size // 1024} kB')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    for arquivo in sorted((root / 'public/casa/img/cartas').glob('*.jpg')):
        gerar(arquivo)
    subprocess.run(['node', 'scripts/sincronizar-imagens.mjs'], cwd=root, check=True)
