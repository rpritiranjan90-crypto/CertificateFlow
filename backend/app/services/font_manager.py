"""Secure Font Management & TrueType Resolver Service."""
import os
import platform
from typing import Dict, List, Optional
from PIL import ImageFont

from app.core.logging import logger

# Whitelist of allowed font families
SUPPORTED_FONTS = {
    "Inter",
    "Roboto",
    "Playfair Display",
    "Cinzel",
    "Montserrat",
    "Merriweather",
    "Great Vibes",
    "Oswald",
    "DejaVuSans",
}

# System candidate font mappings (Windows / Linux / macOS fallbacks)
SYSTEM_FONT_CANDIDATES: Dict[str, Dict[str, List[str]]] = {
    "Inter": {
        "regular": ["Inter-Regular.ttf", "Inter.ttf", "segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"],
        "bold": ["Inter-Bold.ttf", "segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"],
        "italic": ["Inter-Italic.ttf", "segoeuii.ttf", "ariali.ttf", "DejaVuSans-Oblique.ttf"],
        "bold_italic": ["Inter-BoldItalic.ttf", "segoeuiz.ttf", "arialbi.ttf", "DejaVuSans-BoldOblique.ttf"],
    },
    "Roboto": {
        "regular": ["Roboto-Regular.ttf", "Roboto.ttf", "arial.ttf", "calibri.ttf", "DejaVuSans.ttf"],
        "bold": ["Roboto-Bold.ttf", "arialbd.ttf", "calibrib.ttf", "DejaVuSans-Bold.ttf"],
        "italic": ["Roboto-Italic.ttf", "ariali.ttf", "calibrii.ttf", "DejaVuSans-Oblique.ttf"],
        "bold_italic": ["Roboto-BoldItalic.ttf", "arialbi.ttf", "calibriz.ttf", "DejaVuSans-BoldOblique.ttf"],
    },
    "Playfair Display": {
        "regular": ["PlayfairDisplay-Regular.ttf", "times.ttf", "georgia.ttf", "DejaVuSerif.ttf"],
        "bold": ["PlayfairDisplay-Bold.ttf", "timesbd.ttf", "georgiab.ttf", "DejaVuSerif-Bold.ttf"],
        "italic": ["PlayfairDisplay-Italic.ttf", "timesi.ttf", "georgiai.ttf", "DejaVuSerif-Italic.ttf"],
        "bold_italic": ["PlayfairDisplay-BoldItalic.ttf", "timesbi.ttf", "georgiaz.ttf", "DejaVuSerif-BoldItalic.ttf"],
    },
    "Cinzel": {
        "regular": ["Cinzel-Regular.ttf", "trajan.ttf", "georgia.ttf", "times.ttf", "DejaVuSerif.ttf"],
        "bold": ["Cinzel-Bold.ttf", "georgiab.ttf", "timesbd.ttf", "DejaVuSerif-Bold.ttf"],
        "italic": ["Cinzel-Italic.ttf", "georgiai.ttf", "timesi.ttf", "DejaVuSerif-Italic.ttf"],
        "bold_italic": ["Cinzel-BoldItalic.ttf", "georgiaz.ttf", "timesbi.ttf", "DejaVuSerif-BoldItalic.ttf"],
    },
    "Montserrat": {
        "regular": ["Montserrat-Regular.ttf", "Montserrat.ttf", "centurygothic.ttf", "arial.ttf", "DejaVuSans.ttf"],
        "bold": ["Montserrat-Bold.ttf", "gothicb.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"],
        "italic": ["Montserrat-Italic.ttf", "gothici.ttf", "ariali.ttf", "DejaVuSans-Oblique.ttf"],
        "bold_italic": ["Montserrat-BoldItalic.ttf", "gothicbi.ttf", "arialbi.ttf", "DejaVuSans-BoldOblique.ttf"],
    },
    "Merriweather": {
        "regular": ["Merriweather-Regular.ttf", "georgia.ttf", "times.ttf", "DejaVuSerif.ttf"],
        "bold": ["Merriweather-Bold.ttf", "georgiab.ttf", "timesbd.ttf", "DejaVuSerif-Bold.ttf"],
        "italic": ["Merriweather-Italic.ttf", "georgiai.ttf", "timesi.ttf", "DejaVuSerif-Italic.ttf"],
        "bold_italic": ["Merriweather-BoldItalic.ttf", "georgiaz.ttf", "timesbi.ttf", "DejaVuSerif-BoldItalic.ttf"],
    },
    "Great Vibes": {
        "regular": ["GreatVibes-Regular.ttf", "comic.ttf", "moncors.ttf", "timesi.ttf", "georgiai.ttf"],
        "bold": ["GreatVibes-Bold.ttf", "comicbd.ttf", "timesbi.ttf", "georgiaz.ttf"],
        "italic": ["GreatVibes-Italic.ttf", "comici.ttf", "timesi.ttf", "georgiai.ttf"],
        "bold_italic": ["GreatVibes-BoldItalic.ttf", "comicz.ttf", "timesbi.ttf", "georgiaz.ttf"],
    },
    "Oswald": {
        "regular": ["Oswald-Regular.ttf", "ARIALN.TTF", "impact.ttf", "arial.ttf", "DejaVuSans.ttf"],
        "bold": ["Oswald-Bold.ttf", "ARIALNB.TTF", "impact.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"],
        "italic": ["Oswald-Italic.ttf", "ARIALNI.TTF", "ariali.ttf", "DejaVuSans-Oblique.ttf"],
        "bold_italic": ["Oswald-BoldItalic.ttf", "ARIALNBI.TTF", "arialbi.ttf", "DejaVuSans-BoldOblique.ttf"],
    },
}


def _get_system_font_dirs() -> List[str]:
    """Returns standard OS font directories based on host platform."""
    dirs = []
    if platform.system() == "Windows":
        windir = os.environ.get("WINDIR", "C:\\Windows")
        dirs.append(os.path.join(windir, "Fonts"))
        local_app_data = os.environ.get("LOCALAPPDATA", "")
        if local_app_data:
            dirs.append(os.path.join(local_app_data, "Microsoft", "Windows", "Fonts"))
    else:
        dirs.extend([
            "/usr/share/fonts",
            "/usr/share/fonts/truetype",
            "/usr/share/fonts/truetype/dejavu",
            "/usr/local/share/fonts",
            "~/.fonts",
        ])
    return [d for d in dirs if os.path.isdir(d)]


def get_font(
    font_family: str = "Inter",
    font_size: int = 24,
    bold: bool = False,
    italic: bool = False,
) -> ImageFont.ImageFont:
    """Safely retrieves a TrueType font for Pillow rendering.
    
    Guarantees:
    - Never uses raw or untrusted file paths.
    - Always falls back gracefully to standard system fonts or Pillow default.
    """
    safe_family = font_family if font_family in SUPPORTED_FONTS else "Inter"
    style_key = "regular"
    if bold and italic:
        style_key = "bold_italic"
    elif bold:
        style_key = "bold"
    elif italic:
        style_key = "italic"

    font_dirs = _get_system_font_dirs()
    candidates = SYSTEM_FONT_CANDIDATES.get(safe_family, {}).get(style_key, [])
    # Also append regular candidates as fallback
    if style_key != "regular":
        candidates += SYSTEM_FONT_CANDIDATES.get(safe_family, {}).get("regular", [])

    # Try candidate names across system font dirs
    for filename in candidates:
        for font_dir in font_dirs:
            full_path = os.path.join(font_dir, filename)
            if os.path.exists(full_path):
                try:
                    return ImageFont.truetype(full_path, size=int(font_size))
                except Exception:
                    continue

    # Try generic Pillow TrueType by name
    for fallback_name in ["arial.ttf", "Arial.ttf", "DejaVuSans.ttf", "times.ttf"]:
        try:
            return ImageFont.truetype(fallback_name, size=int(font_size))
        except Exception:
            pass

    # Ultimate fallback to Pillow built-in default font
    logger.debug(f"Using default Pillow font for family='{font_family}'")
    return ImageFont.load_default()
