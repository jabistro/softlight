/**
 * Generate HTML structure from Figma node tree.
 */
import StyleConverter from './styleConverter.js';

class HTMLGenerator {
  /**
   * Generates HTML from Figma node structure.
   */
  constructor() {
    this.styleConverter = StyleConverter;
    this.imageNodes = [];  // Track nodes that need image exports
  }

  /**
   * Generate complete HTML document from a Figma node tree.
   *
   * @param {Object} rootNode - The root node from Figma file
   * @param {string} title - HTML document title
   * @returns {string} - Complete HTML string
   */
  generateHtml(rootNode, title = 'Figma Design') {
    // Generate body content
    const bodyContent = this.generateNodeHtml(rootNode, null, 'NONE', true);

    // Get root dimensions for centering
    const rootBbox = rootNode.absoluteBoundingBox || {};
    const rootWidth = rootBbox.width || 393;

    // Build complete HTML document
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap" rel="stylesheet">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            background: #f0f0f0;
            padding: 20px;
        }

        .figma-root {
            position: relative;
            margin: 0 auto;
            overflow: hidden;
        }
    </style>
</head>
<body>
${bodyContent}
</body>
</html>`;
    return html;
  }

  /**
   * Recursively generate HTML for a node and its children.
   *
   * @param {Object} node - Figma node data
   * @param {Object|null} parentBbox - Parent's absolute bounding box for positioning
   * @param {string} parentLayoutMode - Parent's layout mode (for positioning decisions)
   * @param {boolean} isRoot - Whether this is the root node
   * @returns {string} - HTML string for this node and its children
   */
  generateNodeHtml(node, parentBbox = null, parentLayoutMode = 'NONE', isRoot = false) {
    const nodeType = node.type;
    const nodeName = node.name || '';
    const visible = node.visible !== false;

    // Skip invisible nodes
    if (!visible) {
      return '';
    }

    // Get node children
    const children = node.children || [];

    // Determine if this node should be skipped
    if (this.shouldSkipNode(node, nodeType)) {
      // Skip this node but process children
      const childrenHtml = children
        .map(child => this.generateNodeHtml(child, parentBbox, parentLayoutMode, false))
        .join('\n');
      return childrenHtml;
    }

    // Generate element
    const htmlParts = [];

    // Determine element tag and attributes
    const [tag, attributes] = this.getElementTagAndAttrs(node, nodeType, isRoot);

    // Get styles
    const styles = this.getNodeStyles(node, parentBbox, parentLayoutMode, isRoot);

    // Build style attribute
    const styleStr = Object.entries(styles)
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');
    if (styleStr) {
      attributes.style = styleStr;
    }

    // Build attributes string
    const attrsStr = Object.entries(attributes)
      .map(([k, v]) => `${k}="${v}"`)
      .join(' ');

    // Generate opening tag
    htmlParts.push(`<${tag} ${attrsStr}>`);

    // Add text content if TEXT node
    if (nodeType === 'TEXT') {
      let textContent = node.characters || '';
      // Escape HTML entities
      textContent = textContent
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      htmlParts.push(textContent);
    }

    // Process children
    const currentBbox = node.absoluteBoundingBox;
    const currentLayoutMode = node.layoutMode || 'NONE';
    for (const child of children) {
      const childHtml = this.generateNodeHtml(child, currentBbox, currentLayoutMode, false);
      htmlParts.push(childHtml);
    }

    // Generate closing tag
    htmlParts.push(`</${tag}>`);

    return htmlParts.join('\n');
  }

  /**
   * Determine if a node should be skipped (but children processed).
   *
   * @param {Object} node - Figma node data
   * @param {string} nodeType - Type of the node
   * @returns {boolean} - True if node should be skipped
   */
  shouldSkipNode(node, nodeType) {
    // Skip certain container types that are just for organization
    if (['DOCUMENT', 'CANVAS'].includes(nodeType)) {
      return true;
    }

    // Skip nodes with no visual properties and no children
    if (nodeType === 'GROUP') {
      // Groups might be purely organizational
      const hasFills = node.fills && node.fills.length > 0;
      const hasStrokes = node.strokes && node.strokes.length > 0;
      const hasEffects = node.effects && node.effects.length > 0;

      if (!(hasFills || hasStrokes || hasEffects)) {
        // If it's just a transparent grouping, we might skip it
        // But we'll render it anyway to preserve structure
      }
    }

    return false;
  }

  /**
   * Determine the HTML tag and base attributes for a node.
   *
   * @param {Object} node - Figma node data
   * @param {string} nodeType - Type of the node
   * @param {boolean} isRoot - Whether this is the root node
   * @returns {Array} - Tuple of [tagName, attributesObject]
   */
  getElementTagAndAttrs(node, nodeType, isRoot) {
    const attributes = {};
    const nodeName = node.name || '';

    // Add class based on node name (sanitized)
    const className = this.sanitizeClassName(nodeName);
    if (className) {
      attributes.class = className;
    }

    // Add root class if root
    if (isRoot) {
      attributes.class = (attributes.class || '') + ' figma-root';
      attributes.class = attributes.class.trim();
    }

    // Determine tag
    let tag;
    if (nodeType === 'TEXT') {
      // Use appropriate text tag based on style
      const style = node.style || {};
      const fontSize = style.fontSize || 16;

      if (fontSize >= 32) {
        tag = 'h1';
      } else if (fontSize >= 24) {
        tag = 'h2';
      } else if (fontSize >= 20) {
        tag = 'h3';
      } else {
        tag = 'p';
      }
    } else {
      tag = 'div';
    }

    return [tag, attributes];
  }

  /**
   * Get all CSS styles for a node.
   *
   * @param {Object} node - Figma node data
   * @param {Object|null} parentBbox - Parent's absolute bounding box
   * @param {string} parentLayoutMode - Parent's layout mode
   * @param {boolean} isRoot - Whether this is the root node
   * @returns {Object} - Dictionary of CSS styles
   */
  getNodeStyles(node, parentBbox, parentLayoutMode, isRoot) {
    const nodeType = node.type;

    // Get base styles from style converter
    const styles = this.styleConverter.getAllStyles(node);

    // Handle positioning
    if (!isRoot && parentBbox) {
      const absBbox = node.absoluteBoundingBox;
      if (absBbox) {
        // Calculate relative position
        const x = (absBbox.x || 0) - (parentBbox.x || 0);
        const y = (absBbox.y || 0) - (parentBbox.y || 0);

        // Only use absolute positioning if parent doesn't have auto layout
        if (parentLayoutMode === 'NONE') {
          // Use absolute positioning
          styles['position'] = 'absolute';
          styles['left'] = `${Math.round(x * 10) / 10}px`;
          styles['top'] = `${Math.round(y * 10) / 10}px`;
        } else {
          // Parent has flexbox - remove width/height for text to allow natural flow
          if (nodeType === 'TEXT') {
            delete styles['width'];
            delete styles['height'];
          }
        }
      }
    }

    // Handle specific node types
    if (nodeType === 'VECTOR' || nodeType === 'BOOLEAN_OPERATION') {
      // Vectors might need to be exported as images
      this.imageNodes.push(node.id);
    }

    return styles;
  }

  /**
   * Sanitize a node name to be a valid CSS class name.
   *
   * @param {string} name - Node name from Figma
   * @returns {string} - Sanitized class name
   */
  sanitizeClassName(name) {
    // Replace spaces and special chars with hyphens
    let sanitized = name.toLowerCase();
    sanitized = sanitized
      .split('')
      .map(c => /[a-z0-9\-_]/.test(c) ? c : '-')
      .join('');

    // Remove consecutive hyphens
    while (sanitized.includes('--')) {
      sanitized = sanitized.replace('--', '-');
    }

    // Remove leading/trailing hyphens
    sanitized = sanitized.replace(/^-+|-+$/g, '');

    // Ensure it starts with a letter
    if (sanitized && !/^[a-z]/.test(sanitized)) {
      sanitized = 'el-' + sanitized;
    }

    return sanitized;
  }

  /**
   * Get list of node IDs that should be exported as images.
   *
   * @returns {Array<string>} - List of node IDs
   */
  getImageNodes() {
    return this.imageNodes;
  }
}

export default HTMLGenerator;
