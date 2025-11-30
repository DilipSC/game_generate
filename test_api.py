#!/usr/bin/env python3
"""
Test script for the Flask API.
Run the Flask server first with: python3 main.py
Then run this script to test the API.
"""

import requests
import json

BASE_URL = "http://localhost:5000"

def test_health():
    """Test the health endpoint."""
    print("Testing /health endpoint...")
    response = requests.get(f"{BASE_URL}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}\n")

def test_generate_game(game_idea):
    """Test the game generation endpoint."""
    print(f"Testing /api/generate with idea: '{game_idea}'...")
    
    payload = {
        "game_idea": game_idea
    }
    
    response = requests.post(
        f"{BASE_URL}/api/generate",
        json=payload,
        headers={"Content-Type": "application/json"}
    )
    
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        print(f"Success! Received HTML page ({len(response.text)} characters)")
        print(f"Content starts with: {response.text[:100]}...")
        
        # Optionally save the HTML to a file for viewing
        with open("generated_game.html", "w") as f:
            f.write(response.text)
        print(f"Saved to generated_game.html - open this file to play the game!")
    else:
        print(f"Error: {response.text}")
    
    print()

if __name__ == "__main__":
    # Test health endpoint
    test_health()
    
    # Test game generation with educational content
    educational_content = """
    Q: What is the capital of France? A: Paris
    Q: What is 2 + 2? A: 4
    Q: What color is the sky? A: Blue
    Q: How many continents are there? A: 7
    Q: What is H2O? A: Water
    """
    
    test_generate_game(
        game_idea="educational quiz platformer",
        educational_content=educational_content
    )
    
    print("✅ Tests completed!")
    print(f"Open generated_game.html in your browser to play the educational game!")
