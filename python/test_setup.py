#!/usr/bin/env python3
"""
Test script to verify the Figma API setup.
"""
import os
from dotenv import load_dotenv

load_dotenv()

def test_env_vars():
    """Check if environment variables are set."""
    print("Checking environment variables...")

    token = os.getenv("FIGMA_ACCESS_TOKEN")
    file_key = os.getenv("FIGMA_FILE_KEY")

    if not token:
        print("❌ FIGMA_ACCESS_TOKEN not set")
        print("   Please add it to your .env file")
        return False
    else:
        print(f"✓ FIGMA_ACCESS_TOKEN is set (length: {len(token)} chars)")

    if not file_key:
        print("❌ FIGMA_FILE_KEY not set")
        print("   Please add it to your .env file")
        return False
    else:
        print(f"✓ FIGMA_FILE_KEY is set: {file_key}")

    return True

def test_api_connection():
    """Test connection to Figma API."""
    print("\nTesting Figma API connection...")

    try:
        from figma_client import FigmaClient

        token = os.getenv("FIGMA_ACCESS_TOKEN")
        file_key = os.getenv("FIGMA_FILE_KEY")

        client = FigmaClient(token)
        print("✓ FigmaClient initialized")

        print(f"  Fetching file: {file_key}")
        file_data = client.get_file(file_key)

        file_name = file_data.get("name", "Unknown")
        print(f"✓ Successfully fetched file: {file_name}")

        document = file_data.get("document", {})
        children_count = len(document.get("children", []))
        print(f"  File has {children_count} top-level nodes")

        return True

    except ImportError as e:
        print(f"❌ Import error: {e}")
        print("   Run: pip install -r requirements.txt")
        return False
    except Exception as e:
        print(f"❌ API error: {e}")
        print("   Check your access token and file key")
        return False

if __name__ == "__main__":
    print("=" * 50)
    print("Figma to HTML Converter - Setup Test")
    print("=" * 50)
    print()

    if not test_env_vars():
        print("\n⚠️  Setup incomplete. Please configure your .env file")
        exit(1)

    if not test_api_connection():
        print("\n⚠️  API test failed. Check your credentials")
        exit(1)

    print("\n" + "=" * 50)
    print("✓ All tests passed! You're ready to convert Figma files")
    print("=" * 50)
    print("\nRun: python figma_to_html.py")
