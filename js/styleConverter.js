/**
 * Convert Figma node styles to CSS properties.
 */

class StyleConverter {
  /**
   * Round a pixel value to avoid float precision issues.
   * @param {number} value - The pixel value
   * @returns {string} - Rounded pixel value with 'px' suffix
   */
  static roundPx(value) {
    return `${Math.round(value * 10) / 10}px`;
  }

  /**
   * Convert Figma RGBA color to CSS rgba string.
   *
   * @param {Object} color - Object with 'r', 'g', 'b', 'a' keys (values 0-1)
   * @returns {string} - CSS rgba string
   */
  static rgbaToCss(color) {
    const r = Math.round((color.r || 0) * 255);
    const g = Math.round((color.g || 0) * 255);
    const b = Math.round((color.b || 0) * 255);
    const a = color.a !== undefined ? color.a : 1;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  /**
   * Extract background/fill styles from a Figma node.
   *
   * @param {Object} node - Figma node data
   * @returns {Object} - Dictionary of CSS properties
   */
  static getBackgroundStyles(node) {
    const styles = {};
    const fills = node.fills || [];

    if (!Array.isArray(fills) || fills.length === 0) {
      return styles;
    }

    // Get the topmost visible fill
    const visibleFills = fills.filter(f => f.visible !== false);
    if (visibleFills.length === 0) {
      return styles;
    }

    const fill = visibleFills[0];
    const fillType = fill.type;

    if (fillType === 'SOLID') {
      const color = fill.color || {};
      const opacity = fill.opacity !== undefined ? fill.opacity : 1;

      // Adjust alpha by opacity
      const adjustedColor = { ...color };
      adjustedColor.a = (color.a !== undefined ? color.a : 1) * opacity;

      styles['background-color'] = StyleConverter.rgbaToCss(adjustedColor);
    } else if (fillType === 'GRADIENT_LINEAR') {
      const gradient = StyleConverter.convertLinearGradient(fill);
      if (gradient) {
        styles['background'] = gradient;
      }
    } else if (fillType === 'GRADIENT_RADIAL') {
      const gradient = StyleConverter.convertRadialGradient(fill);
      if (gradient) {
        styles['background'] = gradient;
      }
    } else if (fillType === 'GRADIENT_ANGULAR') {
      const gradient = StyleConverter.convertAngularGradient(fill);
      if (gradient) {
        styles['background'] = gradient;
      }
    } else if (fillType === 'IMAGE') {
      const imageRef = fill.imageRef;
      if (imageRef) {
        styles['background-image'] = `url('images/${imageRef}.png')`;
        const scaleMode = fill.scaleMode || 'FILL';

        if (scaleMode === 'FIT') {
          styles['background-size'] = 'contain';
        } else if (scaleMode === 'FILL') {
          styles['background-size'] = 'cover';
        } else if (scaleMode === 'TILE') {
          styles['background-repeat'] = 'repeat';
        } else {
          styles['background-size'] = '100% 100%';
        }
      }
    }

    return styles;
  }

  /**
   * Convert Figma linear gradient to CSS.
   * @param {Object} fill - Figma gradient fill
   * @returns {string|null} - CSS gradient string
   */
  static convertLinearGradient(fill) {
    const gradientStops = fill.gradientStops || [];
    if (gradientStops.length === 0) {
      return null;
    }

    // Get gradient transform handles
    const gradientHandles = fill.gradientHandlePositions || [];
    if (gradientHandles.length < 2) {
      return null;
    }

    // Calculate angle from gradient handles
    const start = gradientHandles[0];
    const end = gradientHandles[1];
    const dx = (end.x || 0) - (start.x || 0);
    const dy = (end.y || 0) - (start.y || 0);
    const angle = (Math.atan2(dy, dx) * 180 / Math.PI) + 90;

    // Build color stops
    const stops = gradientStops.map(stop => {
      const color = stop.color || {};
      const position = stop.position || 0;
      return `${StyleConverter.rgbaToCss(color)} ${position * 100}%`;
    });

    return `linear-gradient(${angle}deg, ${stops.join(', ')})`;
  }

  /**
   * Convert Figma radial gradient to CSS.
   * @param {Object} fill - Figma gradient fill
   * @returns {string|null} - CSS gradient string
   */
  static convertRadialGradient(fill) {
    const gradientStops = fill.gradientStops || [];
    if (gradientStops.length === 0) {
      return null;
    }

    const stops = gradientStops.map(stop => {
      const color = stop.color || {};
      const position = stop.position || 0;
      return `${StyleConverter.rgbaToCss(color)} ${position * 100}%`;
    });

    return `radial-gradient(circle, ${stops.join(', ')})`;
  }

  /**
   * Convert Figma angular gradient to CSS (conic gradient).
   * @param {Object} fill - Figma gradient fill
   * @returns {string|null} - CSS gradient string
   */
  static convertAngularGradient(fill) {
    const gradientStops = fill.gradientStops || [];
    if (gradientStops.length === 0) {
      return null;
    }

    const stops = gradientStops.map(stop => {
      const color = stop.color || {};
      const position = stop.position || 0;
      return `${StyleConverter.rgbaToCss(color)} ${position * 360}deg`;
    });

    return `conic-gradient(from 0deg, ${stops.join(', ')})`;
  }

  /**
   * Extract border styles from a Figma node.
   *
   * @param {Object} node - Figma node data
   * @returns {Object} - Dictionary of CSS properties
   */
  static getBorderStyles(node) {
    const styles = {};
    const strokes = node.strokes || [];

    if (!Array.isArray(strokes) || strokes.length === 0) {
      return styles;
    }

    // Get the first visible stroke
    const visibleStrokes = strokes.filter(s => s.visible !== false);
    if (visibleStrokes.length === 0) {
      return styles;
    }

    const stroke = visibleStrokes[0];
    const strokeWeight = node.strokeWeight || 0;
    const strokeAlign = node.strokeAlign || 'INSIDE';

    if (strokeWeight > 0) {
      const strokeType = stroke.type;

      if (strokeType === 'SOLID') {
        const color = stroke.color || {};
        const opacity = stroke.opacity !== undefined ? stroke.opacity : 1;
        const adjustedColor = { ...color };
        adjustedColor.a = (color.a !== undefined ? color.a : 1) * opacity;

        const colorCss = StyleConverter.rgbaToCss(adjustedColor);

        // Handle stroke alignment
        if (strokeAlign === 'CENTER') {
          styles['border'] = `${strokeWeight}px solid ${colorCss}`;
        } else if (strokeAlign === 'OUTSIDE') {
          styles['outline'] = `${strokeWeight}px solid ${colorCss}`;
          styles['outline-offset'] = '0';
        } else {
          // INSIDE
          styles['border'] = `${strokeWeight}px solid ${colorCss}`;
        }
      } else if (['GRADIENT_LINEAR', 'GRADIENT_RADIAL', 'GRADIENT_ANGULAR'].includes(strokeType)) {
        let gradient;
        if (strokeType === 'GRADIENT_LINEAR') {
          gradient = StyleConverter.convertLinearGradient(stroke);
        } else if (strokeType === 'GRADIENT_RADIAL') {
          gradient = StyleConverter.convertRadialGradient(stroke);
        } else {
          gradient = StyleConverter.convertAngularGradient(stroke);
        }

        if (gradient) {
          styles['border'] = `${strokeWeight}px solid transparent`;
          styles['border-image'] = `${gradient} 1`;
        }
      }
    }

    // Handle individual stroke weights
    const strokeTop = node.strokeTopWeight;
    const strokeRight = node.strokeRightWeight;
    const strokeBottom = node.strokeBottomWeight;
    const strokeLeft = node.strokeLeftWeight;

    if (strokeTop !== undefined && strokeRight !== undefined &&
        strokeBottom !== undefined && strokeLeft !== undefined) {
      if (visibleStrokes.length > 0) {
        const stroke = visibleStrokes[0];
        const color = stroke.color || {};
        const colorCss = StyleConverter.rgbaToCss(color);

        styles['border-top'] = `${strokeTop}px solid ${colorCss}`;
        styles['border-right'] = `${strokeRight}px solid ${colorCss}`;
        styles['border-bottom'] = `${strokeBottom}px solid ${colorCss}`;
        styles['border-left'] = `${strokeLeft}px solid ${colorCss}`;
      }
    }

    return styles;
  }

  /**
   * Extract corner radius styles from a Figma node.
   *
   * @param {Object} node - Figma node data
   * @returns {Object} - Dictionary of CSS properties
   */
  static getCornerRadiusStyles(node) {
    const styles = {};

    // Check for uniform corner radius
    const cornerRadius = node.cornerRadius;
    if (cornerRadius !== undefined && cornerRadius > 0) {
      styles['border-radius'] = `${cornerRadius}px`;
    }

    // Check for individual corner radii
    const rectCornerRadii = node.rectangleCornerRadii;
    if (rectCornerRadii && rectCornerRadii.length === 4) {
      const [tl, tr, br, bl] = rectCornerRadii;
      if (tl !== tr || tr !== br || br !== bl) {
        styles['border-radius'] = `${tl}px ${tr}px ${br}px ${bl}px`;
      }
    }

    return styles;
  }

  /**
   * Extract text/typography styles from a Figma node.
   *
   * @param {Object} node - Figma node data
   * @returns {Object} - Dictionary of CSS properties
   */
  static getTextStyles(node) {
    const styles = {};
    const styleObj = node.style || {};

    // Font family
    const fontFamily = styleObj.fontFamily;
    if (fontFamily) {
      styles['font-family'] = `${fontFamily}, sans-serif`;
    }

    // Font size
    const fontSize = styleObj.fontSize;
    if (fontSize) {
      styles['font-size'] = StyleConverter.roundPx(fontSize);
    }

    // Font weight
    const fontWeight = styleObj.fontWeight;
    if (fontWeight) {
      styles['font-weight'] = String(fontWeight);
    }

    // Line height
    const lineHeightPx = styleObj.lineHeightPx;
    if (lineHeightPx) {
      styles['line-height'] = StyleConverter.roundPx(lineHeightPx);
    } else if (styleObj.lineHeightPercent !== undefined) {
      const lineHeightPct = styleObj.lineHeightPercent;
      styles['line-height'] = `${Math.round(lineHeightPct * 10) / 10}%`;
    }

    // Letter spacing
    const letterSpacing = styleObj.letterSpacing;
    if (letterSpacing) {
      styles['letter-spacing'] = StyleConverter.roundPx(letterSpacing);
    }

    // Text alignment
    const textAlign = (styleObj.textAlignHorizontal || '').toLowerCase();
    if (['left', 'center', 'right', 'justified'].includes(textAlign)) {
      if (textAlign === 'justified') {
        styles['text-align'] = 'justify';
      } else {
        styles['text-align'] = textAlign;
      }
    }

    // Text decoration
    const textDecoration = (styleObj.textDecoration || '').toUpperCase();
    if (textDecoration === 'UNDERLINE') {
      styles['text-decoration'] = 'underline';
    } else if (textDecoration === 'STRIKETHROUGH') {
      styles['text-decoration'] = 'line-through';
    }

    // Text transform
    const textCase = (styleObj.textCase || '').toUpperCase();
    if (textCase === 'UPPER') {
      styles['text-transform'] = 'uppercase';
    } else if (textCase === 'LOWER') {
      styles['text-transform'] = 'lowercase';
    } else if (textCase === 'TITLE') {
      styles['text-transform'] = 'capitalize';
    }

    return styles;
  }

  /**
   * Extract layout-related styles (position, size, etc.) from a Figma node.
   *
   * @param {Object} node - Figma node data
   * @returns {Object} - Dictionary of CSS properties
   */
  static getLayoutStyles(node) {
    const styles = {};

    // Absolute bounding box
    const absBbox = node.absoluteBoundingBox || {};
    const width = absBbox.width;
    const height = absBbox.height;

    if (width !== undefined) {
      styles['width'] = StyleConverter.roundPx(width);
    }
    if (height !== undefined) {
      styles['height'] = StyleConverter.roundPx(height);
    }

    // Layout mode (Flexbox in Figma)
    const layoutMode = node.layoutMode;
    if (layoutMode && layoutMode !== 'NONE') {
      styles['display'] = 'flex';

      if (layoutMode === 'HORIZONTAL') {
        styles['flex-direction'] = 'row';
      } else if (layoutMode === 'VERTICAL') {
        styles['flex-direction'] = 'column';
      }

      // Primary axis alignment
      const primaryAlign = node.primaryAxisAlignItems;
      if (primaryAlign) {
        const alignMap = {
          'MIN': 'flex-start',
          'CENTER': 'center',
          'MAX': 'flex-end',
          'SPACE_BETWEEN': 'space-between'
        };
        styles['justify-content'] = alignMap[primaryAlign] || 'flex-start';
      }

      // Counter axis alignment
      const counterAlign = node.counterAxisAlignItems;
      if (counterAlign) {
        const alignMap = {
          'MIN': 'flex-start',
          'CENTER': 'center',
          'MAX': 'flex-end',
          'BASELINE': 'baseline'
        };
        styles['align-items'] = alignMap[counterAlign] || 'flex-start';
      }

      // Gap
      const itemSpacing = node.itemSpacing;
      if (itemSpacing) {
        styles['gap'] = `${itemSpacing}px`;
      }

      // Padding
      const paddingLeft = node.paddingLeft || 0;
      const paddingRight = node.paddingRight || 0;
      const paddingTop = node.paddingTop || 0;
      const paddingBottom = node.paddingBottom || 0;

      if (paddingLeft === paddingRight && paddingRight === paddingTop && paddingTop === paddingBottom) {
        if (paddingLeft > 0) {
          styles['padding'] = `${paddingLeft}px`;
        }
      } else {
        styles['padding'] = `${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px`;
      }
    }

    // Constraints and sizing
    const layoutGrow = node.layoutGrow;
    if (layoutGrow) {
      styles['flex-grow'] = String(layoutGrow);
    }

    const layoutAlign = node.layoutAlign;
    if (layoutAlign === 'STRETCH') {
      styles['align-self'] = 'stretch';
    }

    return styles;
  }

  /**
   * Extract text color from a TEXT node's fills.
   *
   * @param {Object} node - Figma TEXT node data
   * @returns {string|null} - CSS color string or null
   */
  static getTextColor(node) {
    const fills = node.fills || [];
    if (!Array.isArray(fills) || fills.length === 0) {
      return null;
    }

    // Get the first visible fill
    const visibleFills = fills.filter(f => f.visible !== false);
    if (visibleFills.length === 0) {
      return null;
    }

    const fill = visibleFills[0];
    if (fill.type === 'SOLID') {
      const color = fill.color || {};
      const opacity = fill.opacity !== undefined ? fill.opacity : 1;
      const adjustedColor = { ...color };
      adjustedColor.a = (color.a !== undefined ? color.a : 1) * opacity;
      return StyleConverter.rgbaToCss(adjustedColor);
    }

    return null;
  }

  /**
   * Extract effects (shadows, blurs) from a Figma node.
   *
   * @param {Object} node - Figma node data
   * @returns {Object} - Dictionary of CSS properties
   */
  static getEffectsStyles(node) {
    const styles = {};
    const effects = node.effects || [];

    if (effects.length === 0) {
      return styles;
    }

    const boxShadows = [];

    for (const effect of effects) {
      if (effect.visible === false) {
        continue;
      }

      const effectType = effect.type;

      if (effectType === 'DROP_SHADOW' || effectType === 'INNER_SHADOW') {
        const color = effect.color || {};
        const offset = effect.offset || {};
        const offsetX = offset.x || 0;
        const offsetY = offset.y || 0;
        const radius = effect.radius || 0;
        const spread = effect.spread || 0;

        let shadow = `${offsetX}px ${offsetY}px ${radius}px ${spread}px ${StyleConverter.rgbaToCss(color)}`;

        if (effectType === 'INNER_SHADOW') {
          shadow = `inset ${shadow}`;
        }

        boxShadows.push(shadow);
      } else if (effectType === 'LAYER_BLUR') {
        const radius = effect.radius || 0;
        if (radius > 0) {
          styles['filter'] = `blur(${radius}px)`;
        }
      } else if (effectType === 'BACKGROUND_BLUR') {
        const radius = effect.radius || 0;
        if (radius > 0) {
          styles['backdrop-filter'] = `blur(${radius}px)`;
        }
      }
    }

    if (boxShadows.length > 0) {
      styles['box-shadow'] = boxShadows.join(', ');
    }

    return styles;
  }

  /**
   * Get all applicable CSS styles for a Figma node.
   *
   * @param {Object} node - Figma node data
   * @returns {Object} - Dictionary of CSS properties
   */
  static getAllStyles(node) {
    const styles = {};
    const nodeType = node.type;

    // Combine all style types
    Object.assign(styles, StyleConverter.getLayoutStyles(node));

    // For text nodes, convert fills to color instead of background
    if (nodeType === 'TEXT') {
      const textColor = StyleConverter.getTextColor(node);
      if (textColor) {
        styles['color'] = textColor;
      }
      Object.assign(styles, StyleConverter.getTextStyles(node));
    } else {
      Object.assign(styles, StyleConverter.getBackgroundStyles(node));
    }

    Object.assign(styles, StyleConverter.getBorderStyles(node));
    Object.assign(styles, StyleConverter.getCornerRadiusStyles(node));
    Object.assign(styles, StyleConverter.getEffectsStyles(node));

    // Opacity
    const opacity = node.opacity;
    if (opacity !== undefined && opacity < 1) {
      styles['opacity'] = String(opacity);
    }

    // Blend mode (limited support)
    const blendMode = node.blendMode;
    if (blendMode && blendMode !== 'PASS_THROUGH') {
      const blendMap = {
        'NORMAL': 'normal',
        'MULTIPLY': 'multiply',
        'SCREEN': 'screen',
        'OVERLAY': 'overlay',
        'DARKEN': 'darken',
        'LIGHTEN': 'lighten',
        'COLOR_DODGE': 'color-dodge',
        'COLOR_BURN': 'color-burn',
        'HARD_LIGHT': 'hard-light',
        'SOFT_LIGHT': 'soft-light',
        'DIFFERENCE': 'difference',
        'EXCLUSION': 'exclusion',
        'HUE': 'hue',
        'SATURATION': 'saturation',
        'COLOR': 'color',
        'LUMINOSITY': 'luminosity'
      };

      if (blendMode in blendMap) {
        styles['mix-blend-mode'] = blendMap[blendMode];
      }
    }

    return styles;
  }
}

export default StyleConverter;
