"""
Generate HTML structure from Figma node tree.
"""
from typing import Dict, Any, List, Optional, Set
from style_converter import StyleConverter


class HTMLGenerator:
    """Generates HTML from Figma node structure."""

    def __init__(self):
        self.style_converter = StyleConverter()
        self.image_nodes = []  # Track nodes that need image exports

    def generate_html(
        self,
        root_node: Dict[str, Any],
        title: str = "Figma Design"
    ) -> str:
        """
        Generate complete HTML document from a Figma node tree.

        Args:
            root_node: The root node from Figma file
            title: HTML document title

        Returns:
            Complete HTML string
        """
        # Generate body content
        body_content = self._generate_node_html(root_node)

        # Get root dimensions for centering
        root_bbox = root_node.get("absoluteBoundingBox", {})
        root_width = root_bbox.get("width", 393)

        # Build complete HTML document
        html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap" rel="stylesheet">
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}

        body {{
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            background: #f0f0f0;
            padding: 20px;
        }}

        .figma-root {{
            position: relative;
            margin: 0 auto;
            overflow: hidden;
        }}
    </style>
</head>
<body>
{body_content}
</body>
</html>"""
        return html

    def _generate_node_html(
        self,
        node: Dict[str, Any],
        parent_bbox: Optional[Dict[str, float]] = None,
        parent_layout_mode: str = "NONE",
        is_root: bool = True
    ) -> str:
        """
        Recursively generate HTML for a node and its children.

        Args:
            node: Figma node data
            parent_bbox: Parent's absolute bounding box for positioning
            parent_layout_mode: Parent's layout mode (for positioning decisions)
            is_root: Whether this is the root node

        Returns:
            HTML string for this node and its children
        """
        node_type = node.get("type")
        node_name = node.get("name", "")
        visible = node.get("visible", True)

        # Skip invisible nodes
        if not visible:
            return ""

        # Get node children
        children = node.get("children", [])

        # Determine if this node should be rendered
        if self._should_skip_node(node, node_type):
            # Skip this node but process children
            children_html = "".join(
                self._generate_node_html(child, parent_bbox, parent_layout_mode, False)
                for child in children
            )
            return children_html

        # Generate element
        html_parts = []

        # Determine element tag and attributes
        tag, attributes = self._get_element_tag_and_attrs(node, node_type, is_root)

        # Get styles
        styles = self._get_node_styles(node, parent_bbox, parent_layout_mode, is_root)

        # Build style attribute
        style_str = "; ".join(f"{k}: {v}" for k, v in styles.items())
        if style_str:
            attributes["style"] = style_str

        # Build attributes string
        attrs_str = " ".join(
            f'{k}="{v}"' for k, v in attributes.items()
        )

        # Generate opening tag
        html_parts.append(f"<{tag} {attrs_str}>")

        # Add text content if TEXT node
        if node_type == "TEXT":
            text_content = node.get("characters", "")
            # Escape HTML entities
            text_content = (
                text_content.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace('"', "&quot;")
            )
            html_parts.append(text_content)

        # Process children
        current_bbox = node.get("absoluteBoundingBox")
        current_layout_mode = node.get("layoutMode", "NONE")
        for child in children:
            child_html = self._generate_node_html(child, current_bbox, current_layout_mode, False)
            html_parts.append(child_html)

        # Generate closing tag
        html_parts.append(f"</{tag}>")

        return "\n".join(html_parts)

    def _should_skip_node(self, node: Dict[str, Any], node_type: str) -> bool:
        """
        Determine if a node should be skipped (but children processed).

        Args:
            node: Figma node data
            node_type: Type of the node

        Returns:
            True if node should be skipped
        """
        # Skip certain container types that are just for organization
        if node_type in ["DOCUMENT", "CANVAS"]:
            return True

        # Skip nodes with no visual properties and no children
        if node_type == "GROUP":
            # Groups might be purely organizational
            has_fills = node.get("fills") and len(node.get("fills", [])) > 0
            has_strokes = node.get("strokes") and len(node.get("strokes", [])) > 0
            has_effects = node.get("effects") and len(node.get("effects", [])) > 0

            if not (has_fills or has_strokes or has_effects):
                # If it's just a transparent grouping, we might skip it
                # But we'll render it anyway to preserve structure
                pass

        return False

    def _get_element_tag_and_attrs(
        self,
        node: Dict[str, Any],
        node_type: str,
        is_root: bool
    ) -> tuple:
        """
        Determine the HTML tag and base attributes for a node.

        Args:
            node: Figma node data
            node_type: Type of the node
            is_root: Whether this is the root node

        Returns:
            Tuple of (tag_name, attributes_dict)
        """
        attributes = {}
        node_name = node.get("name", "")

        # Add class based on node name (sanitized)
        class_name = self._sanitize_class_name(node_name)
        if class_name:
            attributes["class"] = class_name

        # Add root class if root
        if is_root:
            attributes["class"] = attributes.get("class", "") + " figma-root"
            attributes["class"] = attributes["class"].strip()

        # Determine tag
        if node_type == "TEXT":
            # Use appropriate text tag based on style
            style = node.get("style", {})
            font_size = style.get("fontSize", 16)

            if font_size >= 32:
                tag = "h1"
            elif font_size >= 24:
                tag = "h2"
            elif font_size >= 20:
                tag = "h3"
            else:
                tag = "p"
        else:
            tag = "div"

        return tag, attributes

    def _get_node_styles(
        self,
        node: Dict[str, Any],
        parent_bbox: Optional[Dict[str, float]],
        parent_layout_mode: str,
        is_root: bool
    ) -> Dict[str, str]:
        """
        Get all CSS styles for a node.

        Args:
            node: Figma node data
            parent_bbox: Parent's absolute bounding box
            parent_layout_mode: Parent's layout mode
            is_root: Whether this is the root node

        Returns:
            Dictionary of CSS styles
        """
        node_type = node.get("type")

        # Get base styles from style converter
        styles = self.style_converter.get_all_styles(node)

        # Handle positioning
        if not is_root and parent_bbox:
            abs_bbox = node.get("absoluteBoundingBox")
            if abs_bbox:
                # Calculate relative position
                x = abs_bbox.get("x", 0) - parent_bbox.get("x", 0)
                y = abs_bbox.get("y", 0) - parent_bbox.get("y", 0)

                # Only use absolute positioning if parent doesn't have auto layout
                if parent_layout_mode == "NONE":
                    # Use absolute positioning
                    styles["position"] = "absolute"
                    styles["left"] = f"{round(x, 1)}px"
                    styles["top"] = f"{round(y, 1)}px"
                else:
                    # Parent has flexbox - remove width/height for text to allow natural flow
                    if node_type == "TEXT":
                        styles.pop("width", None)
                        styles.pop("height", None)

        # Handle specific node types
        if node_type == "VECTOR" or node_type == "BOOLEAN_OPERATION":
            # Vectors might need to be exported as images
            self.image_nodes.append(node.get("id"))

        return styles

    def _sanitize_class_name(self, name: str) -> str:
        """
        Sanitize a node name to be a valid CSS class name.

        Args:
            name: Node name from Figma

        Returns:
            Sanitized class name
        """
        # Replace spaces and special chars with hyphens
        sanitized = name.lower()
        sanitized = "".join(
            c if c.isalnum() or c in "-_" else "-"
            for c in sanitized
        )
        # Remove consecutive hyphens
        while "--" in sanitized:
            sanitized = sanitized.replace("--", "-")
        # Remove leading/trailing hyphens
        sanitized = sanitized.strip("-")

        # Ensure it starts with a letter
        if sanitized and not sanitized[0].isalpha():
            sanitized = "el-" + sanitized

        return sanitized

    def get_image_nodes(self) -> List[str]:
        """
        Get list of node IDs that should be exported as images.

        Returns:
            List of node IDs
        """
        return self.image_nodes
