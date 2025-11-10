# Figma to HTML/CSS Converter

A tool that converts Figma design files into pixel-perfect HTML/CSS representations. Available in both **Python** and **JavaScript/Node.js** implementations.

## Features

- **Complete Style Support**: Handles colors, gradients (linear, radial, angular), borders, shadows, blur effects, and opacity
- **Advanced Layout**: Converts Figma's Auto Layout to CSS Flexbox with proper spacing, padding, and alignment
- **Typography**: Preserves font families, sizes, weights, line heights, letter spacing, and text alignment
- **Effects**: Supports drop shadows, inner shadows, layer blur, and background blur
- **Border Styles**: Handles uniform and individual border widths, corner radii, and gradient borders
- **Image Export**: Automatically exports vector graphics and image fills
- **Generalizable**: Works with any Figma file, not just specific designs
- **Dual Implementation**: Choose between Python or Node.js based on your preference

## Project Structure

```
softlight/
├── python/          # Python implementation
│   ├── figma_client.py
│   ├── style_converter.py
│   ├── html_generator.py
│   ├── figma_to_html.py
│   ├── test_setup.py
│   ├── requirements.txt
│   └── QUICKSTART.md
│
├── js/              # JavaScript/Node.js implementation
│   ├── figmaClient.js
│   ├── styleConverter.js
│   ├── htmlGenerator.js
│   ├── figmaToHtml.js
│   ├── testSetup.js
│   ├── package.json
│   └── QUICKSTART.md
│
└── README.md        # This file
```

## Prerequisites

### For Python Version
- Python 3.7 or higher
- pip package manager

### For JavaScript Version
- Node.js 16.0 or higher
- npm package manager

### For Both
- Figma account with API access
- Personal Access Token from Figma

## Quick Start

### Python Version

```bash
cd python
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your credentials
python test_setup.py
python figma_to_html.py
```

See `python/QUICKSTART.md` for detailed instructions.

### JavaScript Version

```bash
cd js
npm install
cp .env.example .env
# Edit .env with your credentials
npm test
npm start
```

See `js/QUICKSTART.md` for detailed instructions.

## Getting Figma Credentials

### 1. Get Your Access Token
1. Log in to [Figma](https://www.figma.com)
2. Go to Settings > Account > Personal Access Tokens
3. Click "Generate new token"
4. Copy the token (you won't be able to see it again)

### 2. Get Your File Key
1. Open your Figma file in the browser
2. The URL looks like: `https://www.figma.com/design/{FILE_KEY}/...`
3. Copy the FILE_KEY part (between `/design/` and the next `/`)

### 3. Configure Environment Variables

Create a `.env` file in either `python/` or `js/` directory:

```bash
FIGMA_ACCESS_TOKEN=your_actual_token_here
FIGMA_FILE_KEY=your_file_key_here
```

## Usage

### Python

```bash
# Basic usage
python figma_to_html.py

# With parameters
python figma_to_html.py \
  --file-key YOUR_FILE_KEY \
  --access-token YOUR_TOKEN \
  --output-dir output

# Skip image export
python figma_to_html.py --no-images
```

### JavaScript

```bash
# Basic usage
node figmaToHtml.js

# With parameters
node figmaToHtml.js \
  --file-key YOUR_FILE_KEY \
  --access-token YOUR_TOKEN \
  --output-dir output

# Skip image export
node figmaToHtml.js --no-images

# Show help
node figmaToHtml.js --help
```

## Output

Both implementations generate the following files in the `output/` directory:

- `index.html` - The generated HTML/CSS file
- `figma_data.json` - Raw Figma API response (for debugging)
- `images/` - Directory containing exported images (if applicable)

Open `output/index.html` in your browser to view the result.

## Architecture

Both implementations follow the same architecture with equivalent components:

### 1. API Client (`figma_client.py` / `figmaClient.js`)
- Handles authentication with Figma API
- Fetches file data
- Exports and downloads images

### 2. Style Converter (`style_converter.py` / `styleConverter.js`)
- Converts Figma colors to CSS rgba()
- Handles gradients (linear, radial, conic)
- Converts borders, shadows, and effects
- Maps Figma typography to CSS
- Converts Auto Layout to Flexbox

### 3. HTML Generator (`html_generator.py` / `htmlGenerator.js`)
- Traverses Figma node tree recursively
- Generates semantic HTML structure
- Applies styles to elements
- Handles positioning and layout

### 4. Main CLI (`figma_to_html.py` / `figmaToHtml.js`)
- Orchestrates the conversion process
- Handles command-line arguments
- Manages file I/O and image exports

## How It Works

1. **Fetch**: Uses the Figma REST API to retrieve the complete file structure as JSON
2. **Parse**: Traverses the node tree to identify design elements
3. **Convert**: Maps Figma properties to CSS:
   - Colors (solid and gradients)
   - Typography (fonts, sizes, weights, spacing)
   - Layout (Auto Layout → Flexbox)
   - Effects (shadows, blurs, opacity)
   - Borders (solid, gradient, with corner radii)
4. **Generate**: Creates HTML structure with inline styles
5. **Export**: Downloads any required images (vectors, image fills)

## Supported Figma Features

### Fully Supported
- Solid fills and strokes
- Linear, radial, and angular gradients
- Typography (font family, size, weight, line height, letter spacing)
- Auto Layout (converted to Flexbox)
- Padding and spacing
- Corner radius (uniform and individual corners)
- Drop shadows and inner shadows
- Layer blur and background blur
- Opacity and blend modes
- Border alignment (inside, outside, center)
- Individual border weights

### Partially Supported
- Vector graphics (exported as PNG images)
- Image fills (exported and referenced)
- Complex blend modes (mapped to CSS mix-blend-mode where possible)

### Not Supported
- Constraints (Figma's responsive positioning system)
- Component instances and variants
- Interactive prototyping features
- Animations and transitions
- Plugins and extensions

## Known Limitations

1. **Positioning**: The converter uses a combination of Flexbox (for Auto Layout) and absolute positioning (for manual layouts). This works well for static designs but may not be fully responsive.

2. **Fonts**: Custom fonts need to be separately imported or hosted. The generated HTML uses web-safe fallbacks.

3. **Vector Graphics**: Complex vector shapes are exported as PNG images rather than SVG paths for simplicity.

4. **Text Overflow**: Text that doesn't fit its container in Figma might overflow in HTML. Consider adding `overflow: hidden` or `text-overflow: ellipsis` for production use.

5. **Browser Compatibility**: Uses modern CSS features (Flexbox, CSS gradients, backdrop-filter). May need polyfills for older browsers.

6. **Nested Auto Layouts**: Deeply nested Auto Layouts are converted but may require manual adjustment for perfect pixel matching.

## Troubleshooting

### "Error: Figma access token required"
Make sure you've set `FIGMA_ACCESS_TOKEN` in your `.env` file or pass it via `--access-token`.

### "Error: Could not find a suitable design node to convert"
The Figma file structure might be unexpected. Check `output/figma_data.json` to inspect the file structure.

### Images not loading
Ensure the `images/` directory exists in the output folder and check browser console for 404 errors.

### Styles don't match exactly
Some complex Figma features (like certain blend modes or effects) have limited CSS equivalents. Check the browser's developer tools to inspect the generated styles.

### Python: "Module not found" errors
Run: `pip install -r requirements.txt`

### JavaScript: "Cannot find module" errors
Run: `npm install`

### JavaScript: ES modules error
Make sure you're using Node.js 16.0 or higher. Check with: `node --version`

## Testing

### Python
```bash
cd python
python test_setup.py
```

### JavaScript
```bash
cd js
npm test
# or
node testSetup.js
```

## Development

### Adding New Features

To add support for additional Figma features:

1. Update the style converter with new CSS conversion methods
2. Modify the HTML generator to handle new node types
3. Test with various Figma files to ensure generalizability

### Implementation Differences

Both implementations are functionally equivalent but use different technologies:

| Feature | Python | JavaScript |
|---------|--------|------------|
| HTTP Client | `requests` | `axios` |
| Module System | Standard imports | ES6 modules |
| Async Operations | Synchronous | Async/await |
| Type System | Type hints (optional) | No types (vanilla JS) |
| CLI Parsing | `argparse` | Manual `process.argv` |

## License

This project is created as part of a technical assessment for Softlight.

## Contact

For questions or issues, contact the repository owner.
