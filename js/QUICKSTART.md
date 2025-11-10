# Quick Start Guide

This guide will help you get the Figma to HTML converter running in under 5 minutes.

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Get Your Figma Credentials

### Get Access Token
1. Go to https://www.figma.com/settings
2. Scroll to "Personal access tokens"
3. Click "Generate new token"
4. Give it a name (e.g., "HTML Converter")
5. Copy the token immediately (you won't see it again!)

### Get File Key
1. Open your Figma file in the browser
2. The URL looks like: `https://www.figma.com/design/FILE_KEY_HERE/...`
3. Copy the FILE_KEY part (between `/design/` and the next `/`)
4. For the provided file, it's: `MxMXpjiLPbdHlratvH0Wdy`

## Step 3: Configure Environment

Create a `.env` file in this directory:

```bash
cp .env.example .env
```

Edit `.env` and add your credentials:

```
FIGMA_ACCESS_TOKEN=figd_YOUR_ACTUAL_TOKEN_HERE
FIGMA_FILE_KEY=MxMXpjiLPbdHlratvH0Wdy
```

## Step 4: Test Your Setup

```bash
npm test
```

Or:

```bash
node testSetup.js
```

If you see "All tests passed!", you're ready to go!

## Step 5: Run the Converter

```bash
npm start
```

Or:

```bash
node figmaToHtml.js
```

The generated files will be in the `output/` directory.

## Step 6: View the Result

Open `output/index.html` in your web browser to see the converted design.

## Troubleshooting

### "Cannot find module" errors
Run: `npm install`

### "Figma access token required"
Make sure your `.env` file exists and has the correct token

### "403 Forbidden" or API errors
- Check that your access token is valid
- Make sure you've duplicated the Figma file to your own workspace
- Verify the file key is correct

### The output doesn't look right
- Check `output/figma_data.json` to see the raw Figma data
- Some complex features may need manual adjustment
- See the "Known Limitations" section in README.md

### ES modules error
Make sure you're using Node.js 16.0 or higher. Check with:
```bash
node --version
```

## Next Steps

- Compare the output with the original Figma design
- Make adjustments to the code if needed
- Test with other Figma files to ensure it generalizes well
- Read the full README.md for detailed documentation
