"""
Convert Figma node styles to CSS properties.
"""
from typing import Dict, Any, List, Optional, Tuple
import math


class StyleConverter:
    """Converts Figma style properties to CSS."""

    @staticmethod
    def _round_px(value: float) -> str:
        """Round a pixel value to avoid float precision issues."""
        return f"{round(value, 1)}px"

    @staticmethod
    def rgba_to_css(color: Dict[str, float]) -> str:
        """
        Convert Figma RGBA color to CSS rgba string.

        Args:
            color: Dict with 'r', 'g', 'b', 'a' keys (values 0-1)

        Returns:
            CSS rgba string
        """
        r = int(color.get("r", 0) * 255)
        g = int(color.get("g", 0) * 255)
        b = int(color.get("b", 0) * 255)
        a = color.get("a", 1)
        return f"rgba({r}, {g}, {b}, {a})"

    @staticmethod
    def get_background_styles(node: Dict[str, Any]) -> Dict[str, str]:
        """
        Extract background/fill styles from a Figma node.

        Args:
            node: Figma node data

        Returns:
            Dictionary of CSS properties
        """
        styles = {}
        fills = node.get("fills", [])

        if not fills or not isinstance(fills, list):
            return styles

        # Get the topmost visible fill
        visible_fills = [f for f in fills if f.get("visible", True)]
        if not visible_fills:
            return styles

        fill = visible_fills[0]
        fill_type = fill.get("type")

        if fill_type == "SOLID":
            color = fill.get("color", {})
            opacity = fill.get("opacity", 1)

            # Adjust alpha by opacity
            adjusted_color = color.copy()
            adjusted_color["a"] = color.get("a", 1) * opacity

            styles["background-color"] = StyleConverter.rgba_to_css(adjusted_color)

        elif fill_type == "GRADIENT_LINEAR":
            gradient = StyleConverter._convert_linear_gradient(fill)
            if gradient:
                styles["background"] = gradient

        elif fill_type == "GRADIENT_RADIAL":
            gradient = StyleConverter._convert_radial_gradient(fill)
            if gradient:
                styles["background"] = gradient

        elif fill_type == "GRADIENT_ANGULAR":
            gradient = StyleConverter._convert_angular_gradient(fill)
            if gradient:
                styles["background"] = gradient

        elif fill_type == "IMAGE":
            # Handle image fills - we'll need to export these
            image_ref = fill.get("imageRef")
            if image_ref:
                styles["background-image"] = f"url('images/{image_ref}.png')"
                scale_mode = fill.get("scaleMode", "FILL")
                if scale_mode == "FIT":
                    styles["background-size"] = "contain"
                elif scale_mode == "FILL":
                    styles["background-size"] = "cover"
                elif scale_mode == "TILE":
                    styles["background-repeat"] = "repeat"
                else:
                    styles["background-size"] = "100% 100%"

        return styles

    @staticmethod
    def _convert_linear_gradient(fill: Dict[str, Any]) -> Optional[str]:
        """Convert Figma linear gradient to CSS."""
        gradient_stops = fill.get("gradientStops", [])
        if not gradient_stops:
            return None

        # Get gradient transform handles
        gradient_handles = fill.get("gradientHandlePositions", [])
        if len(gradient_handles) < 2:
            return None

        # Calculate angle from gradient handles
        start = gradient_handles[0]
        end = gradient_handles[1]
        dx = end.get("x", 0) - start.get("x", 0)
        dy = end.get("y", 0) - start.get("y", 0)
        angle = math.degrees(math.atan2(dy, dx)) + 90

        # Build color stops
        stops = []
        for stop in gradient_stops:
            color = stop.get("color", {})
            position = stop.get("position", 0)
            stops.append(
                f"{StyleConverter.rgba_to_css(color)} {position * 100}%"
            )

        return f"linear-gradient({angle}deg, {', '.join(stops)})"

    @staticmethod
    def _convert_radial_gradient(fill: Dict[str, Any]) -> Optional[str]:
        """Convert Figma radial gradient to CSS."""
        gradient_stops = fill.get("gradientStops", [])
        if not gradient_stops:
            return None

        stops = []
        for stop in gradient_stops:
            color = stop.get("color", {})
            position = stop.get("position", 0)
            stops.append(
                f"{StyleConverter.rgba_to_css(color)} {position * 100}%"
            )

        return f"radial-gradient(circle, {', '.join(stops)})"

    @staticmethod
    def _convert_angular_gradient(fill: Dict[str, Any]) -> Optional[str]:
        """Convert Figma angular gradient to CSS (conic gradient)."""
        gradient_stops = fill.get("gradientStops", [])
        if not gradient_stops:
            return None

        stops = []
        for stop in gradient_stops:
            color = stop.get("color", {})
            position = stop.get("position", 0)
            stops.append(
                f"{StyleConverter.rgba_to_css(color)} {position * 360}deg"
            )

        return f"conic-gradient(from 0deg, {', '.join(stops)})"

    @staticmethod
    def get_border_styles(node: Dict[str, Any]) -> Dict[str, str]:
        """
        Extract border styles from a Figma node.

        Args:
            node: Figma node data

        Returns:
            Dictionary of CSS properties
        """
        styles = {}
        strokes = node.get("strokes", [])

        if not strokes or not isinstance(strokes, list):
            return styles

        # Get the first visible stroke
        visible_strokes = [s for s in strokes if s.get("visible", True)]
        if not visible_strokes:
            return styles

        stroke = visible_strokes[0]
        stroke_weight = node.get("strokeWeight", 0)
        stroke_align = node.get("strokeAlign", "INSIDE")

        if stroke_weight > 0:
            stroke_type = stroke.get("type")

            if stroke_type == "SOLID":
                color = stroke.get("color", {})
                opacity = stroke.get("opacity", 1)
                adjusted_color = color.copy()
                adjusted_color["a"] = color.get("a", 1) * opacity

                # Handle stroke alignment
                if stroke_align == "CENTER":
                    # For center strokes, we might need to adjust
                    styles["border"] = f"{stroke_weight}px solid {StyleConverter.rgba_to_css(adjusted_color)}"
                elif stroke_align == "OUTSIDE":
                    # Outside borders are tricky - use outline or box-shadow
                    styles["outline"] = f"{stroke_weight}px solid {StyleConverter.rgba_to_css(adjusted_color)}"
                    styles["outline-offset"] = "0"
                else:  # INSIDE
                    styles["border"] = f"{stroke_weight}px solid {StyleConverter.rgba_to_css(adjusted_color)}"

            elif stroke_type in ["GRADIENT_LINEAR", "GRADIENT_RADIAL", "GRADIENT_ANGULAR"]:
                # Gradient borders require border-image or workarounds
                if stroke_type == "GRADIENT_LINEAR":
                    gradient = StyleConverter._convert_linear_gradient(stroke)
                elif stroke_type == "GRADIENT_RADIAL":
                    gradient = StyleConverter._convert_radial_gradient(stroke)
                else:
                    gradient = StyleConverter._convert_angular_gradient(stroke)

                if gradient:
                    styles["border"] = f"{stroke_weight}px solid transparent"
                    styles["border-image"] = f"{gradient} 1"

        # Handle individual stroke weights
        stroke_top = node.get("strokeTopWeight")
        stroke_right = node.get("strokeRightWeight")
        stroke_bottom = node.get("strokeBottomWeight")
        stroke_left = node.get("strokeLeftWeight")

        if all(w is not None for w in [stroke_top, stroke_right, stroke_bottom, stroke_left]):
            if visible_strokes:
                stroke = visible_strokes[0]
                color = stroke.get("color", {})
                color_css = StyleConverter.rgba_to_css(color)

                styles["border-top"] = f"{stroke_top}px solid {color_css}"
                styles["border-right"] = f"{stroke_right}px solid {color_css}"
                styles["border-bottom"] = f"{stroke_bottom}px solid {color_css}"
                styles["border-left"] = f"{stroke_left}px solid {color_css}"

        return styles

    @staticmethod
    def get_corner_radius_styles(node: Dict[str, Any]) -> Dict[str, str]:
        """
        Extract corner radius styles from a Figma node.

        Args:
            node: Figma node data

        Returns:
            Dictionary of CSS properties
        """
        styles = {}

        # Check for uniform corner radius
        corner_radius = node.get("cornerRadius")
        if corner_radius is not None and corner_radius > 0:
            styles["border-radius"] = f"{corner_radius}px"

        # Check for individual corner radii
        rect_corner_radii = node.get("rectangleCornerRadii")
        if rect_corner_radii and len(rect_corner_radii) == 4:
            tl, tr, br, bl = rect_corner_radii
            if tl != tr or tr != br or br != bl:
                styles["border-radius"] = f"{tl}px {tr}px {br}px {bl}px"

        return styles

    @staticmethod
    def get_text_styles(node: Dict[str, Any]) -> Dict[str, str]:
        """
        Extract text/typography styles from a Figma node.

        Args:
            node: Figma node data

        Returns:
            Dictionary of CSS properties
        """
        styles = {}
        style_obj = node.get("style", {})

        # Font family
        font_family = style_obj.get("fontFamily")
        if font_family:
            # Don't use quotes in inline styles to avoid breaking HTML attribute parsing
            styles["font-family"] = f'{font_family}, sans-serif'

        # Font size
        font_size = style_obj.get("fontSize")
        if font_size:
            styles["font-size"] = StyleConverter._round_px(font_size)

        # Font weight
        font_weight = style_obj.get("fontWeight")
        if font_weight:
            styles["font-weight"] = str(font_weight)

        # Line height
        line_height = style_obj.get("lineHeightPx")
        if line_height:
            styles["line-height"] = StyleConverter._round_px(line_height)
        elif "lineHeightPercent" in style_obj:
            line_height_pct = style_obj["lineHeightPercent"]
            styles["line-height"] = f"{round(line_height_pct, 1)}%"

        # Letter spacing
        letter_spacing = style_obj.get("letterSpacing")
        if letter_spacing:
            styles["letter-spacing"] = StyleConverter._round_px(letter_spacing)

        # Text alignment
        text_align = style_obj.get("textAlignHorizontal", "").lower()
        if text_align in ["left", "center", "right", "justified"]:
            if text_align == "justified":
                styles["text-align"] = "justify"
            else:
                styles["text-align"] = text_align

        # Text decoration
        text_decoration = style_obj.get("textDecoration", "").upper()
        if text_decoration == "UNDERLINE":
            styles["text-decoration"] = "underline"
        elif text_decoration == "STRIKETHROUGH":
            styles["text-decoration"] = "line-through"

        # Text transform
        text_case = style_obj.get("textCase", "").upper()
        if text_case == "UPPER":
            styles["text-transform"] = "uppercase"
        elif text_case == "LOWER":
            styles["text-transform"] = "lowercase"
        elif text_case == "TITLE":
            styles["text-transform"] = "capitalize"

        return styles

    @staticmethod
    def get_layout_styles(node: Dict[str, Any]) -> Dict[str, str]:
        """
        Extract layout-related styles (position, size, etc.) from a Figma node.

        Args:
            node: Figma node data

        Returns:
            Dictionary of CSS properties
        """
        styles = {}

        # Absolute bounding box
        abs_bbox = node.get("absoluteBoundingBox", {})
        if abs_bbox:
            width = abs_bbox.get("width")
            height = abs_bbox.get("height")

            if width is not None:
                styles["width"] = StyleConverter._round_px(width)
            if height is not None:
                styles["height"] = StyleConverter._round_px(height)

        # Layout mode (Flexbox in Figma)
        layout_mode = node.get("layoutMode")
        if layout_mode and layout_mode != "NONE":
            styles["display"] = "flex"

            if layout_mode == "HORIZONTAL":
                styles["flex-direction"] = "row"
            elif layout_mode == "VERTICAL":
                styles["flex-direction"] = "column"

            # Primary axis alignment
            primary_align = node.get("primaryAxisAlignItems")
            if primary_align:
                align_map = {
                    "MIN": "flex-start",
                    "CENTER": "center",
                    "MAX": "flex-end",
                    "SPACE_BETWEEN": "space-between"
                }
                styles["justify-content"] = align_map.get(primary_align, "flex-start")

            # Counter axis alignment
            counter_align = node.get("counterAxisAlignItems")
            if counter_align:
                align_map = {
                    "MIN": "flex-start",
                    "CENTER": "center",
                    "MAX": "flex-end",
                    "BASELINE": "baseline"
                }
                styles["align-items"] = align_map.get(counter_align, "flex-start")

            # Gap
            item_spacing = node.get("itemSpacing")
            if item_spacing:
                styles["gap"] = f"{item_spacing}px"

            # Padding
            padding_left = node.get("paddingLeft", 0)
            padding_right = node.get("paddingRight", 0)
            padding_top = node.get("paddingTop", 0)
            padding_bottom = node.get("paddingBottom", 0)

            if padding_left == padding_right == padding_top == padding_bottom:
                if padding_left > 0:
                    styles["padding"] = f"{padding_left}px"
            else:
                styles["padding"] = f"{padding_top}px {padding_right}px {padding_bottom}px {padding_left}px"

        # Constraints and sizing
        layout_grow = node.get("layoutGrow")
        if layout_grow:
            styles["flex-grow"] = str(layout_grow)

        layout_align = node.get("layoutAlign")
        if layout_align == "STRETCH":
            styles["align-self"] = "stretch"

        return styles

    @staticmethod
    def _get_text_color(node: Dict[str, Any]) -> Optional[str]:
        """
        Extract text color from a TEXT node's fills.

        Args:
            node: Figma TEXT node data

        Returns:
            CSS color string or None
        """
        fills = node.get("fills", [])
        if not fills or not isinstance(fills, list):
            return None

        # Get the first visible fill
        visible_fills = [f for f in fills if f.get("visible", True)]
        if not visible_fills:
            return None

        fill = visible_fills[0]
        if fill.get("type") == "SOLID":
            color = fill.get("color", {})
            opacity = fill.get("opacity", 1)
            adjusted_color = color.copy()
            adjusted_color["a"] = color.get("a", 1) * opacity
            return StyleConverter.rgba_to_css(adjusted_color)

        return None

    @staticmethod
    def get_effects_styles(node: Dict[str, Any]) -> Dict[str, str]:
        """
        Extract effects (shadows, blurs) from a Figma node.

        Args:
            node: Figma node data

        Returns:
            Dictionary of CSS properties
        """
        styles = {}
        effects = node.get("effects", [])

        if not effects:
            return styles

        box_shadows = []
        drop_shadows = []

        for effect in effects:
            if not effect.get("visible", True):
                continue

            effect_type = effect.get("type")

            if effect_type in ["DROP_SHADOW", "INNER_SHADOW"]:
                color = effect.get("color", {})
                offset_x = effect.get("offset", {}).get("x", 0)
                offset_y = effect.get("offset", {}).get("y", 0)
                radius = effect.get("radius", 0)
                spread = effect.get("spread", 0)

                shadow = f"{offset_x}px {offset_y}px {radius}px {spread}px {StyleConverter.rgba_to_css(color)}"

                if effect_type == "INNER_SHADOW":
                    shadow = f"inset {shadow}"

                box_shadows.append(shadow)

            elif effect_type == "LAYER_BLUR":
                radius = effect.get("radius", 0)
                if radius > 0:
                    styles["filter"] = f"blur({radius}px)"

            elif effect_type == "BACKGROUND_BLUR":
                radius = effect.get("radius", 0)
                if radius > 0:
                    styles["backdrop-filter"] = f"blur({radius}px)"

        if box_shadows:
            styles["box-shadow"] = ", ".join(box_shadows)

        return styles

    @staticmethod
    def get_all_styles(node: Dict[str, Any]) -> Dict[str, str]:
        """
        Get all applicable CSS styles for a Figma node.

        Args:
            node: Figma node data

        Returns:
            Dictionary of CSS properties
        """
        styles = {}
        node_type = node.get("type")

        # Combine all style types
        styles.update(StyleConverter.get_layout_styles(node))

        # For text nodes, convert fills to color instead of background
        if node_type == "TEXT":
            text_color = StyleConverter._get_text_color(node)
            if text_color:
                styles["color"] = text_color
            styles.update(StyleConverter.get_text_styles(node))
        else:
            styles.update(StyleConverter.get_background_styles(node))

        styles.update(StyleConverter.get_border_styles(node))
        styles.update(StyleConverter.get_corner_radius_styles(node))
        styles.update(StyleConverter.get_effects_styles(node))

        # Opacity
        opacity = node.get("opacity")
        if opacity is not None and opacity < 1:
            styles["opacity"] = str(opacity)

        # Blend mode (limited support)
        blend_mode = node.get("blendMode")
        if blend_mode and blend_mode != "PASS_THROUGH":
            blend_map = {
                "NORMAL": "normal",
                "MULTIPLY": "multiply",
                "SCREEN": "screen",
                "OVERLAY": "overlay",
                "DARKEN": "darken",
                "LIGHTEN": "lighten",
                "COLOR_DODGE": "color-dodge",
                "COLOR_BURN": "color-burn",
                "HARD_LIGHT": "hard-light",
                "SOFT_LIGHT": "soft-light",
                "DIFFERENCE": "difference",
                "EXCLUSION": "exclusion",
                "HUE": "hue",
                "SATURATION": "saturation",
                "COLOR": "color",
                "LUMINOSITY": "luminosity"
            }
            if blend_mode in blend_map:
                styles["mix-blend-mode"] = blend_map[blend_mode]

        return styles
