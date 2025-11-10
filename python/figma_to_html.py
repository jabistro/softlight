#!/usr/bin/env python3
"""
Figma to HTML/CSS Converter

This script converts Figma designs to HTML/CSS files.
"""
import os
import sys
import json
import argparse
from typing import Dict, Any
from figma_client import FigmaClient
from html_generator import HTMLGenerator


class FigmaToHTMLConverter:
    """Main converter class that orchestrates the conversion process."""

    def __init__(self, access_token: str):
        """
        Initialize the converter.

        Args:
            access_token: Figma API access token
        """
        self.client = FigmaClient(access_token)
        self.html_generator = HTMLGenerator()

    def convert(
        self,
        file_key: str,
        output_dir: str = "output",
        export_images: bool = True
    ) -> str:
        """
        Convert a Figma file to HTML/CSS.

        Args:
            file_key: The Figma file key
            output_dir: Directory to save output files
            export_images: Whether to export images

        Returns:
            Path to the generated HTML file
        """
        print(f"Fetching Figma file: {file_key}")
        file_data = self.client.get_file(file_key)

        # Save raw JSON for debugging
        os.makedirs(output_dir, exist_ok=True)
        json_path = os.path.join(output_dir, "figma_data.json")
        with open(json_path, "w") as f:
            json.dump(file_data, f, indent=2)
        print(f"Saved raw Figma data to: {json_path}")

        # Get the document root
        document = file_data.get("document", {})
        file_name = file_data.get("name", "Figma Design")

        print(f"Generating HTML for: {file_name}")

        # Find the main frame/page to convert
        # Usually we want to convert the first canvas or frame
        target_node = self._find_main_design_node(document)

        if not target_node:
            print("Error: Could not find a suitable design node to convert")
            sys.exit(1)

        print(f"Converting node: {target_node.get('name', 'Unnamed')}")

        # Generate HTML
        html_content = self.html_generator.generate_html(
            target_node,
            title=file_name
        )

        # Save HTML file
        html_path = os.path.join(output_dir, "index.html")
        with open(html_path, "w", encoding="utf-8") as f:
            f.write(html_content)
        print(f"Generated HTML: {html_path}")

        # Export images if needed
        if export_images:
            image_node_ids = self.html_generator.get_image_nodes()
            if image_node_ids:
                print(f"Exporting {len(image_node_ids)} images...")
                self._export_images(file_key, image_node_ids, output_dir)

        return html_path

    def _find_main_design_node(self, document: Dict[str, Any]) -> Dict[str, Any]:
        """
        Find the main design node to convert (usually the first frame or page).

        Args:
            document: The document node from Figma

        Returns:
            The main design node to convert
        """
        # Look for the first canvas
        children = document.get("children", [])

        for child in children:
            if child.get("type") == "CANVAS":
                # Get the first frame in this canvas
                canvas_children = child.get("children", [])
                if canvas_children:
                    # Return the first significant frame
                    for frame in canvas_children:
                        if frame.get("type") in ["FRAME", "GROUP", "COMPONENT"]:
                            return frame
                    # If no frames, return the canvas itself
                    return child

        # Fallback to document
        return document

    def _export_images(
        self,
        file_key: str,
        node_ids: list,
        output_dir: str
    ) -> None:
        """
        Export nodes as images.

        Args:
            file_key: The Figma file key
            node_ids: List of node IDs to export
            output_dir: Directory to save images
        """
        if not node_ids:
            return

        try:
            # Create images directory
            images_dir = os.path.join(output_dir, "images")
            os.makedirs(images_dir, exist_ok=True)

            # Get image URLs (process in batches to avoid API limits)
            batch_size = 50
            for i in range(0, len(node_ids), batch_size):
                batch = node_ids[i:i + batch_size]
                image_urls = self.client.get_image_urls(file_key, batch)

                # Download each image
                for node_id, url in image_urls.items():
                    if url:
                        image_path = os.path.join(images_dir, f"{node_id}.png")
                        self.client.download_image(url, image_path)
                        print(f"Downloaded image: {node_id}.png")

        except Exception as e:
            print(f"Warning: Failed to export some images: {e}")


def main():
    """Main entry point for the CLI."""
    parser = argparse.ArgumentParser(
        description="Convert Figma designs to HTML/CSS"
    )
    parser.add_argument(
        "--file-key",
        help="Figma file key (from URL)",
        default=os.getenv("FIGMA_FILE_KEY")
    )
    parser.add_argument(
        "--access-token",
        help="Figma API access token",
        default=os.getenv("FIGMA_ACCESS_TOKEN")
    )
    parser.add_argument(
        "--output-dir",
        help="Output directory for generated files",
        default="output"
    )
    parser.add_argument(
        "--no-images",
        help="Skip image export",
        action="store_true"
    )

    args = parser.parse_args()

    # Validate required arguments
    if not args.file_key:
        print("Error: --file-key is required (or set FIGMA_FILE_KEY env var)")
        sys.exit(1)

    if not args.access_token:
        print("Error: --access-token is required (or set FIGMA_ACCESS_TOKEN env var)")
        sys.exit(1)

    # Run conversion
    converter = FigmaToHTMLConverter(args.access_token)

    try:
        html_path = converter.convert(
            file_key=args.file_key,
            output_dir=args.output_dir,
            export_images=not args.no_images
        )
        print(f"\nConversion complete! Open {html_path} in your browser.")

    except Exception as e:
        print(f"Error during conversion: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
