# 📚 Educational Game Generator API

Transform educational content into interactive Phaser 3 games using AI!

## 🚀 Quick Start

### 1. Install Dependencies
```bash
pip3 install -r requirements.txt
```

### 2. Set Up Environment
Create a `.env` file:
```bash
cp .env.example .env
```

Edit `.env` and add your Gemini API key:
```
GEMINI_API_KEY=your-api-key-here
```

Get your key from: https://aistudio.google.com/app/apikey

### 3. Run the Server
```bash
python3 main.py
```

Server will start on `http://localhost:5000`

## 📡 API Usage

### Generate Educational Game

**Endpoint:** `POST /api/generate`

**Request Body:**
```json
{
  "game_idea": "platformer quiz game",
  "educational_content": "Q: What is 5+3? A: 8\nQ: What is 10-4? A: 6\nQ: What is 2*6? A: 12"
}
```

**Response:** Complete HTML page with embedded game

### Parameters

- **game_idea** (required): Type of game to generate
  - Examples: "quiz platformer", "math runner", "vocabulary collector", "science adventure"

- **educational_content** (required): Educational material to integrate
  - Quiz questions and answers
  - Math problems
  - Vocabulary words and definitions
  - Science concepts
  - Any learning content you want to gamify

## 🎮 Example Use Cases

### Math Practice Game
```json
{
  "game_idea": "math platformer",
  "educational_content": "Solve these: 5+7=?, 12-4=?, 3*6=?, 20/4=?"
}
```

### Vocabulary Learning
```json
{
  "game_idea": "word collection game",
  "educational_content": "Word: benevolent (kind and generous)\nWord: ephemeral (lasting for a short time)\nWord: ubiquitous (present everywhere)"
}
```

### Science Quiz
```json
{
  "game_idea": "science quiz adventure",
  "educational_content": "Q: What is photosynthesis? A: Process plants use to make food\nQ: What is gravity? A: Force that attracts objects to each other"
}
```

## 🧪 Testing

Run the test script:
```bash
python3 test_api.py
```

This will generate a sample educational game and save it to `generated_game.html`.

## 🌐 Integration Example

### From Frontend (JavaScript)
```javascript
const response = await fetch('http://localhost:5000/api/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    game_idea: "quiz platformer",
    educational_content: "Q: What is AI? A: Artificial Intelligence"
  })
});

const html = await response.text();
// Display the HTML in an iframe or new window
```

### Redirect from Another App
```html
<form action="http://localhost:5000/api/generate" method="POST">
  <input type="hidden" name="game_idea" value="math game">
  <input type="hidden" name="educational_content" value="Q: 2+2? A: 4">
  <button type="submit">Play Game</button>
</form>
```

## 📂 Project Structure

```
game_generate/
├── main.py              # Flask server and game generation logic
├── requirements.txt     # Python dependencies
├── .env                # Environment variables (create from .env.example)
├── .env.example        # Template for environment variables
├── test_api.py         # API testing script
└── README.md           # This file
```

## 🛠️ How It Works

1. **Receive Request**: API receives game idea and educational content
2. **Generate Prompt**: System creates a detailed prompt for the AI model
3. **AI Generation**: Gemini generates complete Phaser 3 game code
4. **Return HTML**: Complete HTML page with embedded game is returned
5. **Student Plays**: Students interact with educational game directly

## 🎯 Features

- ✅ AI-powered game generation
- ✅ Educational content integration
- ✅ Multiple game types support
- ✅ No external assets needed (procedurally generated graphics)
- ✅ Instant playable games
- ✅ Mobile-friendly output
- ✅ CORS enabled for frontend integration

## 🔧 Configuration

Edit `main.py` to customize:
- `GEMINI_MODEL_NAME`: AI model to use (default: "gemini-2.5-flash")
- Game generation prompts and rules
- Server port and host settings

## 📝 Notes

- Games are generated with placeholder graphics (colored shapes)
- Each generation may take 10-30 seconds depending on complexity
- Educational content should be clear and well-formatted
- The AI will integrate content creatively into game mechanics

## 🏥 Health Check

Check if the API is running:
```bash
curl http://localhost:5000/health
```

## 📄 License

MIT License - Feel free to use for educational purposes!
