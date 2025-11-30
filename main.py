import os
import textwrap
import google.generativeai as genai

# --------- CONFIG ---------
GEMINI_MODEL_NAME = "gemini-2.5-flash"  # or "gemini-1.5-flash" if needed
OUTPUT_JS_FILE = "phaser_game.js"
OUTPUT_HTML_FILE = "index.html"
# --------------------------


def ask_user():
    """Ask for a single, simple description of the game."""
    print("🎮 Phaser Game Generator\n")
    return input("Describe your Phaser game idea (e.g. simple platformer with coins): ").strip() or "simple platformer collecting coins"


def build_prompt(game_idea: str) -> str:
    """Build a strict prompt for Phaser 3 game code."""
    prompt = f"""
You are an expert Phaser 3 game developer.

TASK:
Generate a FULLY WORKING Phaser 3 JavaScript game based on this idea:
"{game_idea}"

RULES (MUST FOLLOW EXACTLY):

1. Output ONLY pure JavaScript code. No Markdown, no backticks, no explanations.
2. Use Phaser 3 with:
   - config object
   - arcade physics
   - at least one scene with preload(), create(), update().
3. All graphics MUST be placeholder shapes created at runtime using:
   - scene.add.graphics()
   - graphics.generateTexture('key', width, height)
   and those textures MUST be generated in preload() BEFORE using them in sprites.
4. DO NOT load external image files or URLs.
5. DO NOT use this.cache.add() or any invalid APIs.
6. Code must be directly usable like:
   <script src="https://cdn.jsdelivr.net/npm/phaser@3/dist/phaser.js"></script>
   <script src="phaser_game.js"></script>

The game should:
- Match the idea: "{game_idea}"
- Have a player entity that can move.
- Have at least one goal or win condition (e.g. collect all items, reach an area).
- Have a clear lose condition (e.g. fall off world, hit enemy, timer).

Return ONLY the complete JS code for the game.
"""
    return textwrap.dedent(prompt).strip()


def configure_gemini():
    """Configure Gemini client from environment variable."""
    # api_key = ""
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not set.\n"
            "Set it first, e.g.\n"
            "  Windows (PowerShell):  setx GEMINI_API_KEY \"your-key\"\n"
            "  Linux/macOS (bash):    export GEMINI_API_KEY=\"your-key\""
        )
    genai.configure(api_key=api_key)


def clean_output(text: str) -> str:
    """Strip markdown fences if model adds them."""
    if not text:
        return ""
    code = text.strip()
    if code.startswith("```"):
        code = code.replace("```javascript", "").replace("```js", "").replace("```", "")
    return code.strip()


def call_model(prompt: str) -> str:
    """Call Gemini and return JS code."""
    model = genai.GenerativeModel(GEMINI_MODEL_NAME)
    response = model.generate_content(prompt)
    return clean_output(response.text or "")


def save_js(code: str):
    with open(OUTPUT_JS_FILE, "w", encoding="utf-8") as f:
        f.write(code)


def save_html(title: str = "Phaser Game"):
    """Create a minimal index.html that loads Phaser and the generated JS."""
    html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8" />
    <title>{title}</title>
    <script src="https://cdn.jsdelivr.net/npm/phaser@3/dist/phaser.js"></script>
    <script src="{OUTPUT_JS_FILE}"></script>
</head>
<body style="margin:0; padding:0; background:#111;">
</body>
</html>
"""
    with open(OUTPUT_HTML_FILE, "w", encoding="utf-8") as f:
        f.write(html)


def main():
    game_idea = ask_user()
    prompt = build_prompt(game_idea)

    print("\n🧠 Generating Phaser 3 script with Gemini...")
    try:
        configure_gemini()
    except RuntimeError as e:
        print("\n[CONFIG ERROR]")
        print(e)
        return

    try:
        js_code = call_model(prompt)
    except Exception as e:
        print("\n[API ERROR] Failed to call Gemini:")
        print(e)
        return

    if not js_code:
        print("\n[ERROR] Model returned empty code.")
        return

    save_js(js_code)
    save_html(title=game_idea[:40] or "Phaser Game")

    print(f"\n✅ Generated files:")
    print(f"   - {OUTPUT_JS_FILE}")
    print(f"   - {OUTPUT_HTML_FILE}\n")

    print("🔍 Preview of JS (first 30 lines):\n")
    for i, line in enumerate(js_code.splitlines()[:30], start=1):
        print(f"{i:02d}: {line}")


if __name__ == "__main__":
    main()
