"""Valida a silhueta e compara as cores dos recortes do Firefox ao PNG original."""

from hashlib import sha256
from pathlib import Path
from sys import argv

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SHEET = Image.open(ROOT / "public/art/v2/nimbo/idle-blink.png").convert("RGBA")
BACKGROUND = (32, 32, 48, 255)
PATTERN = argv[1] if len(argv) > 1 else ".captures/awlq-b3-nimbo-frame-{frame}.png"


def mask(image):
    canvas = Image.new("RGB", image.size, BACKGROUND[:3])
    difference = ImageChops.difference(image, canvas)
    r, g, b = difference.split()
    return ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda value: 255 if value > 20 else 0)


def check(frame):
    file = Path(PATTERN.format(frame=frame))
    actual = Image.open(file).convert("RGB")
    assert actual.size in ((128, 128), (256, 256)), (file, actual.size)
    rgba = SHEET.crop((frame * 128, 0, (frame + 1) * 128, 128)).resize(actual.size, Image.Resampling.NEAREST)
    expected = Image.alpha_composite(Image.new("RGBA", actual.size, BACKGROUND), rgba).convert("RGB")
    # O navegador pode arredondar a composição de alfa de forma diferente do Pillow.
    expected_mask, actual_mask = mask(expected), mask(actual)
    mismatch = ImageChops.difference(expected_mask, actual_mask)
    # Uma variação de antialias no limite não permite pixels exteriores ao contorno do quadro.
    exterior = ImageChops.subtract(actual_mask, expected_mask.filter(ImageFilter.MaxFilter(3)))
    assert exterior.getbbox() is None, f"{file}: pixels fora do quadro esperado"
    assert sum(mismatch.histogram()[1:]) <= 60, f"{file}: silhueta divergente"
    colors = ImageChops.difference(actual, expected)
    for channel in colors.split():
        assert sum(channel.histogram()[6:]) < 160, f"{file}: cor divergente"
    actual_hash = sha256(actual_mask.tobytes()).hexdigest()
    expected_hash = sha256(expected_mask.tobytes()).hexdigest()
    print(f"{file}: observado {actual_hash}, esperado {expected_hash}")


for index in range(3):
    check(index)
