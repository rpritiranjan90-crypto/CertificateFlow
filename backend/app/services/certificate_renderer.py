"""High-Fidelity Certificate Rendering Engine via Pillow & ReportLab."""
import io
import os
import re
from typing import Dict, Any, Optional, Tuple
from datetime import datetime
from dateutil import parser as date_parser
from PIL import Image, ImageDraw, ImageColor
import qrcode
import qrcode.constants
from reportlab.pdfgen import canvas as pdf_canvas
from reportlab.lib.utils import ImageReader

from app.core.logging import logger
from app.services.font_manager import get_font


def format_certificate_date(raw_date_str: str) -> str:
    """Converts standard date representations into formal certificate format (e.g. '04 September 2026')."""
    if not raw_date_str or not str(raw_date_str).strip():
        return ""
    try:
        parsed = date_parser.parse(str(raw_date_str).strip())
        return parsed.strftime("%d %B %Y")
    except Exception:
        return str(raw_date_str).strip()


def parse_hex_color_to_rgba(color_str: str, default: Tuple[int, int, int, int] = (15, 23, 42, 255)) -> Tuple[int, int, int, int]:
    """Parses hex or rgba color string into Pillow-compatible RGBA tuple."""
    if not color_str:
        return default
    color_str = color_str.strip()
    try:
        # Check for rgba(r, g, b, a) format
        rgba_match = re.match(r"rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)", color_str, re.IGNORECASE)
        if rgba_match:
            r, g, b = int(rgba_match.group(1)), int(rgba_match.group(2)), int(rgba_match.group(3))
            a = int(float(rgba_match.group(4) or 1.0) * 255)
            return (r, g, b, a)
        rgb = ImageColor.getrgb(color_str)
        if len(rgb) == 3:
            return (rgb[0], rgb[1], rgb[2], 255)
        return (rgb[0], rgb[1], rgb[2], rgb[3])
    except Exception:
        return default


def resolve_field_text(
    field_key: str,
    default_text: Optional[str],
    column_mapping: Dict[str, str],
    row_data: Dict[str, Any],
) -> str:
    """Resolves dynamic text value for a template field based on dataset column mappings."""
    # Find which spreadsheet column mapped to this certificate field
    mapped_col = None
    for col_header, target_field in (column_mapping or {}).items():
        if target_field == field_key:
            mapped_col = col_header
            break

    val = ""
    if mapped_col and mapped_col in row_data:
        raw_val = row_data[mapped_col]
        val = str(raw_val).strip() if raw_val is not None else ""

    if not val:
        val = str(default_text or "").strip()

    # Apply special formatting if field is date
    if field_key == "date" and val:
        val = format_certificate_date(val)

    return val


def render_certificate(
    template: Any,
    row_data: Dict[str, Any],
    column_mapping: Dict[str, str],
    output_file_path: str,
    output_format: str = "pdf",
    verification_url: Optional[str] = None,
) -> Tuple[int, int]:
    """Renders a personalized certificate from template layout, dataset row data, and optional QR verification URL.
    
    Returns:
        Tuple[canvas_width, canvas_height]
    """
    # 1. Canvas Dimensions & Background
    bg_path = getattr(template, "background_image_path", None)
    canvas_w = getattr(template, "background_width", None) or 1920
    canvas_h = getattr(template, "background_height", None) or 1080

    if bg_path and os.path.exists(bg_path):
        try:
            base_image = Image.open(bg_path).convert("RGBA")
            canvas_w, canvas_h = base_image.size
        except Exception as exc:
            logger.warning(f"Failed to open template background image '{bg_path}': {str(exc)}")
            base_image = Image.new("RGBA", (canvas_w, canvas_h), (255, 255, 255, 255))
    else:
        base_image = Image.new("RGBA", (canvas_w, canvas_h), (255, 255, 255, 255))

    # Transparent drawing layer for text
    text_layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(text_layer)

    # 2. Sort Fields by z_index
    fields = sorted(getattr(template, "fields", []), key=lambda f: getattr(f, "z_index", 0))

    # 3. Render Each Field
    for field in fields:
        field_key = getattr(field, "field_key", "")
        field_type = getattr(field, "field_type", "text")
        field_x = float(getattr(field, "x", 0.0))
        field_y = float(getattr(field, "y", 0.0))
        field_w = float(getattr(field, "width", 0.0) or 150.0)
        field_h = float(getattr(field, "height", 0.0) or 150.0)

        # Special handling for QR code field
        if field_key in {"qr_code", "qr"} or field_type in {"qr_code", "qr"}:
            if verification_url:
                try:
                    qr = qrcode.QRCode(
                        version=None,
                        error_correction=qrcode.constants.ERROR_CORRECT_H,
                        box_size=10,
                        border=2,
                    )
                    qr.add_data(verification_url)
                    qr.make(fit=True)
                    qr_pil = qr.make_image(fill_color="black", back_color="white").convert("RGBA")
                    target_w = max(20, int(field_w))
                    target_h = max(20, int(field_h))
                    qr_pil = qr_pil.resize((target_w, target_h), Image.Resampling.LANCZOS)
                    base_image.paste(qr_pil, (int(field_x), int(field_y)), qr_pil)
                except Exception as qr_exc:
                    logger.warning(f"Failed to generate and composite QR code: {str(qr_exc)}")
            continue

        default_text = getattr(field, "default_text", "")
        text = resolve_field_text(field_key, default_text, column_mapping, row_data)

        if not text:
            # Check if required field is missing
            if field_key in {"recipient_name", "certificate_id"}:
                raise ValueError(f"Required certificate field '{field_key}' is missing or empty in row data.")
            continue

        # Typography configuration
        typo = getattr(field, "typography", {}) or {}
        font_family = typo.get("font_family", "Inter")
        initial_font_size = int(float(typo.get("font_size", 32)))
        font_weight = str(typo.get("font_weight", "normal")).lower()
        is_bold = font_weight in {"bold", "700", "800", "900", "600"}
        font_style = str(typo.get("font_style", "normal")).lower()
        is_italic = "italic" in font_style
        color_str = typo.get("color", "#0F172A")
        fill_color = parse_hex_color_to_rgba(color_str)
        alignment = str(typo.get("alignment", "center")).lower()

        field_x = float(getattr(field, "x", 0.0))
        field_y = float(getattr(field, "y", 0.0))
        field_w = float(getattr(field, "width", 0.0) or (canvas_w - field_x))
        field_h = float(getattr(field, "height", 0.0) or initial_font_size * 1.5)

        # 4. Font Fitting / Auto-reduction to prevent overflow
        current_font_size = initial_font_size
        min_font_size = 12
        font = get_font(font_family, current_font_size, bold=is_bold, italic=is_italic)

        while current_font_size > min_font_size:
            bbox = draw.textbbox((0, 0), text, font=font)
            text_w = bbox[2] - bbox[0]
            text_h = bbox[3] - bbox[1]

            if text_w <= field_w and text_h <= (field_h * 1.5):
                break

            current_font_size = max(min_font_size, current_font_size - max(1, int(current_font_size * 0.12)))
            font = get_font(font_family, current_font_size, bold=is_bold, italic=is_italic)

        bbox = draw.textbbox((0, 0), text, font=font)
        text_w = bbox[2] - bbox[0]
        text_h = bbox[3] - bbox[1]

        # 5. Position Calculation with Alignment
        if alignment == "left":
            draw_x = field_x - bbox[0]
        elif alignment == "right":
            draw_x = field_x + field_w - text_w - bbox[0]
        else:  # center
            draw_x = field_x + (field_w - text_w) / 2.0 - bbox[0]

        draw_y = field_y + max(0.0, (field_h - text_h) / 2.0) - bbox[1]

        # Draw text onto transparent layer
        draw.text((draw_x, draw_y), text, font=font, fill=fill_color)

    # 6. Composite Layers
    final_image = Image.alpha_composite(base_image, text_layer).convert("RGB")

    # 7. Output Format Export
    fmt = output_format.lower().lstrip(".")
    if fmt == "png":
        final_image.save(output_file_path, format="PNG", quality=95)
    elif fmt == "pdf":
        # Convert PIL Image to ReportLab PDF Canvas preserving exact pixel dimensions
        img_buffer = io.BytesIO()
        final_image.save(img_buffer, format="PNG")
        img_buffer.seek(0)
        img_reader = ImageReader(img_buffer)

        pdf = pdf_canvas.Canvas(output_file_path, pagesize=(canvas_w, canvas_h))
        pdf.drawImage(img_reader, 0, 0, width=canvas_w, height=canvas_h)
        pdf.showPage()
        pdf.save()
    else:
        raise ValueError(f"Unsupported output format '{output_format}'. Must be 'png' or 'pdf'.")

    return canvas_w, canvas_h
