/**
 * Figma API client for fetching file data and images.
 */
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FigmaClient {
  /**
   * Client for interacting with the Figma REST API.
   */
  static BASE_URL = 'https://api.figma.com/v1';

  /**
   * Initialize the Figma client.
   *
   * @param {string|null} accessToken - Figma personal access token. If not provided,
   *                                     will attempt to load from FIGMA_ACCESS_TOKEN env var.
   */
  constructor(accessToken = null) {
    this.accessToken = accessToken || process.env.FIGMA_ACCESS_TOKEN;

    if (!this.accessToken) {
      throw new Error(
        'Figma access token required. Set FIGMA_ACCESS_TOKEN env var ' +
        'or pass accessToken parameter.'
      );
    }

    this.headers = {
      'X-Figma-Token': this.accessToken
    };
  }

  /**
   * Get the full Figma file data including all nodes and styles.
   *
   * @param {string} fileKey - The Figma file key (from the URL)
   * @returns {Promise<Object>} - Dictionary containing the file data
   */
  async getFile(fileKey) {
    const url = `${FigmaClient.BASE_URL}/files/${fileKey}`;
    const response = await axios.get(url, { headers: this.headers });
    return response.data;
  }

  /**
   * Get image URLs for specific nodes in a Figma file.
   *
   * @param {string} fileKey - The Figma file key
   * @param {Array<string>} nodeIds - List of node IDs to export as images
   * @param {string} format - Image format (png, jpg, svg, pdf)
   * @param {number} scale - Image scale factor (1-4)
   * @returns {Promise<Object>} - Dictionary mapping node IDs to image URLs
   */
  async getImageUrls(fileKey, nodeIds, format = 'png', scale = 2.0) {
    const url = `${FigmaClient.BASE_URL}/images/${fileKey}`;
    const params = {
      ids: nodeIds.join(','),
      format: format,
      scale: scale
    };

    const response = await axios.get(url, {
      headers: this.headers,
      params: params
    });

    return response.data.images || {};
  }

  /**
   * Download an image from a URL to a local file.
   *
   * @param {string} imageUrl - URL of the image to download
   * @param {string} outputPath - Local path to save the image
   */
  async downloadImage(imageUrl, outputPath) {
    const response = await axios.get(imageUrl, {
      responseType: 'arraybuffer'
    });

    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(outputPath, response.data);
  }
}

export default FigmaClient;
