#!/usr/bin/env node
/**
 * Test script to verify the Figma API setup.
 */
import dotenv from 'dotenv';
import FigmaClient from './figmaClient.js';

dotenv.config();

/**
 * Check if environment variables are set.
 * @returns {boolean} - True if all required env vars are set
 */
function testEnvVars() {
  console.log('Checking environment variables...');

  const token = process.env.FIGMA_ACCESS_TOKEN;
  const fileKey = process.env.FIGMA_FILE_KEY;

  if (!token) {
    console.log('❌ FIGMA_ACCESS_TOKEN not set');
    console.log('   Please add it to your .env file');
    return false;
  } else {
    console.log(`✓ FIGMA_ACCESS_TOKEN is set (length: ${token.length} chars)`);
  }

  if (!fileKey) {
    console.log('❌ FIGMA_FILE_KEY not set');
    console.log('   Please add it to your .env file');
    return false;
  } else {
    console.log(`✓ FIGMA_FILE_KEY is set: ${fileKey}`);
  }

  return true;
}

/**
 * Test connection to Figma API.
 * @returns {Promise<boolean>} - True if API connection succeeds
 */
async function testApiConnection() {
  console.log('\nTesting Figma API connection...');

  try {
    const token = process.env.FIGMA_ACCESS_TOKEN;
    const fileKey = process.env.FIGMA_FILE_KEY;

    const client = new FigmaClient(token);
    console.log('✓ FigmaClient initialized');

    console.log(`  Fetching file: ${fileKey}`);
    const fileData = await client.getFile(fileKey);

    const fileName = fileData.name || 'Unknown';
    console.log(`✓ Successfully fetched file: ${fileName}`);

    const document = fileData.document || {};
    const childrenCount = (document.children || []).length;
    console.log(`  File has ${childrenCount} top-level nodes`);

    return true;
  } catch (error) {
    if (error.message.includes('access token')) {
      console.log(`❌ Configuration error: ${error.message}`);
      console.log('   Run: npm install');
    } else if (error.response) {
      console.log(`❌ API error: ${error.response.status} ${error.response.statusText}`);
      console.log('   Check your access token and file key');
    } else {
      console.log(`❌ Error: ${error.message}`);
      console.log('   Check your credentials and network connection');
    }
    return false;
  }
}

/**
 * Main test runner
 */
async function main() {
  console.log('='.repeat(50));
  console.log('Figma to HTML Converter - Setup Test');
  console.log('='.repeat(50));
  console.log();

  if (!testEnvVars()) {
    console.log('\n⚠️  Setup incomplete. Please configure your .env file');
    process.exit(1);
  }

  if (!(await testApiConnection())) {
    console.log('\n⚠️  API test failed. Check your credentials');
    process.exit(1);
  }

  console.log('\n' + '='.repeat(50));
  console.log('✓ All tests passed! You\'re ready to convert Figma files');
  console.log('='.repeat(50));
  console.log('\nRun: node figmaToHtml.js');
}

main();
