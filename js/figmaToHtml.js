#!/usr/bin/env node
/**
 * Figma to HTML/CSS Converter
 *
 * This script converts Figma designs to HTML/CSS files.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import FigmaClient from './figmaClient.js';
import HTMLGenerator from './htmlGenerator.js';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FigmaToHTMLConverter {
  /**
   * Main converter class that orchestrates the conversion process.
   */

  /**
   * Initialize the converter.
   *
   * @param {string} accessToken - Figma API access token
   */
  constructor(accessToken) {
    this.client = new FigmaClient(accessToken);
    this.htmlGenerator = new HTMLGenerator();
  }

  /**
   * Convert a Figma file to HTML/CSS.
   *
   * @param {string} fileKey - The Figma file key
   * @param {string} outputDir - Directory to save output files
   * @param {boolean} exportImages - Whether to export images
   * @returns {Promise<string>} - Path to the generated HTML file
   */
  async convert(fileKey, outputDir = 'output', exportImages = true) {
    console.log(`Fetching Figma file: ${fileKey}`);
    const fileData = await this.client.getFile(fileKey);

    // Save raw JSON for debugging
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const jsonPath = path.join(outputDir, 'figma_data.json');
    fs.writeFileSync(jsonPath, JSON.stringify(fileData, null, 2));
    console.log(`Saved raw Figma data to: ${jsonPath}`);

    // Get the document root
    const document = fileData.document || {};
    const fileName = fileData.name || 'Figma Design';

    console.log(`Generating HTML for: ${fileName}`);

    // Find the main frame/page to convert
    // Usually we want to convert the first canvas or frame
    const targetNode = this.findMainDesignNode(document);

    if (!targetNode) {
      console.error('Error: Could not find a suitable design node to convert');
      process.exit(1);
    }

    console.log(`Converting node: ${targetNode.name || 'Unnamed'}`);

    // Generate HTML
    const htmlContent = this.htmlGenerator.generateHtml(targetNode, fileName);

    // Save HTML file
    const htmlPath = path.join(outputDir, 'index.html');
    fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
    console.log(`Generated HTML: ${htmlPath}`);

    // Export images if needed
    if (exportImages) {
      const imageNodeIds = this.htmlGenerator.getImageNodes();
      if (imageNodeIds.length > 0) {
        console.log(`Exporting ${imageNodeIds.length} images...`);
        await this.exportImages(fileKey, imageNodeIds, outputDir);
      }
    }

    return htmlPath;
  }

  /**
   * Find the main design node to convert (usually the first frame or page).
   *
   * @param {Object} document - The document node from Figma
   * @returns {Object|null} - The main design node to convert
   */
  findMainDesignNode(document) {
    // Look for the first canvas
    const children = document.children || [];

    for (const child of children) {
      if (child.type === 'CANVAS') {
        // Get the first frame in this canvas
        const canvasChildren = child.children || [];
        if (canvasChildren.length > 0) {
          // Return the first significant frame
          for (const frame of canvasChildren) {
            if (['FRAME', 'GROUP', 'COMPONENT'].includes(frame.type)) {
              return frame;
            }
          }
          // If no frames, return the canvas itself
          return child;
        }
      }
    }

    // Fallback to document
    return document;
  }

  /**
   * Export nodes as images.
   *
   * @param {string} fileKey - The Figma file key
   * @param {Array<string>} nodeIds - List of node IDs to export
   * @param {string} outputDir - Directory to save images
   */
  async exportImages(fileKey, nodeIds, outputDir) {
    if (!nodeIds || nodeIds.length === 0) {
      return;
    }

    try {
      // Create images directory
      const imagesDir = path.join(outputDir, 'images');
      if (!fs.existsSync(imagesDir)) {
        fs.mkdirSync(imagesDir, { recursive: true });
      }

      // Get image URLs (process in batches to avoid API limits)
      const batchSize = 50;
      for (let i = 0; i < nodeIds.length; i += batchSize) {
        const batch = nodeIds.slice(i, i + batchSize);
        const imageUrls = await this.client.getImageUrls(fileKey, batch);

        // Download each image
        for (const [nodeId, url] of Object.entries(imageUrls)) {
          if (url) {
            const imagePath = path.join(imagesDir, `${nodeId}.png`);
            await this.client.downloadImage(url, imagePath);
            console.log(`Downloaded image: ${nodeId}.png`);
          }
        }
      }
    } catch (error) {
      console.warn(`Warning: Failed to export some images: ${error.message}`);
    }
  }
}

/**
 * Main entry point for the CLI.
 */
async function main() {
  // Parse command-line arguments
  const args = process.argv.slice(2);

  let fileKey = process.env.FIGMA_FILE_KEY;
  let accessToken = process.env.FIGMA_ACCESS_TOKEN;
  let outputDir = 'output';
  let exportImages = true;

  // Simple argument parsing
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--file-key' && i + 1 < args.length) {
      fileKey = args[++i];
    } else if (args[i] === '--access-token' && i + 1 < args.length) {
      accessToken = args[++i];
    } else if (args[i] === '--output-dir' && i + 1 < args.length) {
      outputDir = args[++i];
    } else if (args[i] === '--no-images') {
      exportImages = false;
    } else if (args[i] === '--help') {
      console.log(`
Figma to HTML/CSS Converter

Usage:
  node figmaToHtml.js [options]

Options:
  --file-key <key>        Figma file key (or set FIGMA_FILE_KEY env var)
  --access-token <token>  Figma API access token (or set FIGMA_ACCESS_TOKEN env var)
  --output-dir <dir>      Output directory (default: output)
  --no-images             Skip image export
  --help                  Show this help message
      `);
      process.exit(0);
    }
  }

  // Validate required arguments
  if (!fileKey) {
    console.error('Error: --file-key is required (or set FIGMA_FILE_KEY env var)');
    process.exit(1);
  }

  if (!accessToken) {
    console.error('Error: --access-token is required (or set FIGMA_ACCESS_TOKEN env var)');
    process.exit(1);
  }

  // Run conversion
  const converter = new FigmaToHTMLConverter(accessToken);

  try {
    const htmlPath = await converter.convert(fileKey, outputDir, exportImages);
    console.log(`\nConversion complete! Open ${htmlPath} in your browser.`);
  } catch (error) {
    console.error(`Error during conversion: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run main function if this is the entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default FigmaToHTMLConverter;
