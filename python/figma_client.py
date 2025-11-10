"""
Figma API client for fetching file data and images.
"""
import os
import requests
from typing import Dict, Any, Optional, List
from dotenv import load_dotenv

load_dotenv()


class FigmaClient:
    """Client for interacting with the Figma REST API."""

    BASE_URL = "https://api.figma.com/v1"

    def __init__(self, access_token: Optional[str] = None):
        """
        Initialize the Figma client.

        Args:
            access_token: Figma personal access token. If not provided,
                         will attempt to load from FIGMA_ACCESS_TOKEN env var.
        """
        self.access_token = access_token or os.getenv("FIGMA_ACCESS_TOKEN")
        if not self.access_token:
            raise ValueError(
                "Figma access token required. Set FIGMA_ACCESS_TOKEN env var "
                "or pass access_token parameter."
            )

        self.headers = {
            "X-Figma-Token": self.access_token
        }

    def get_file(self, file_key: str) -> Dict[str, Any]:
        """
        Get the full Figma file data including all nodes and styles.

        Args:
            file_key: The Figma file key (from the URL)

        Returns:
            Dictionary containing the file data
        """
        url = f"{self.BASE_URL}/files/{file_key}"
        response = requests.get(url, headers=self.headers)
        response.raise_for_status()
        return response.json()

    def get_image_urls(
        self,
        file_key: str,
        node_ids: List[str],
        format: str = "png",
        scale: float = 2.0
    ) -> Dict[str, str]:
        """
        Get image URLs for specific nodes in a Figma file.

        Args:
            file_key: The Figma file key
            node_ids: List of node IDs to export as images
            format: Image format (png, jpg, svg, pdf)
            scale: Image scale factor (1-4)

        Returns:
            Dictionary mapping node IDs to image URLs
        """
        url = f"{self.BASE_URL}/images/{file_key}"
        params = {
            "ids": ",".join(node_ids),
            "format": format,
            "scale": scale
        }
        response = requests.get(url, headers=self.headers, params=params)
        response.raise_for_status()
        data = response.json()
        return data.get("images", {})

    def download_image(self, image_url: str, output_path: str) -> None:
        """
        Download an image from a URL to a local file.

        Args:
            image_url: URL of the image to download
            output_path: Local path to save the image
        """
        response = requests.get(image_url)
        response.raise_for_status()

        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "wb") as f:
            f.write(response.content)
