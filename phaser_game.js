var gameConfig = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    },
    parent: 'game-container'
};

// Define constants for the game
var INITIAL_MIN_NUMBER = 1;
var INITIAL_MAX_NUMBER = 100;
var MAX_GUESSES = 7; // log2(100) is approx 6.64, so 7 is a typical max for 1-100 range

var NUMBER_LINE_Y = 450;
var NUMBER_LINE_START_X = 100;
var NUMBER_LINE_END_X = 700;
var NUMBER_LINE_WIDTH = NUMBER_LINE_END_X - NUMBER_LINE_START_X;

// Game state variables
var player;
var cursors;
var spaceKey;

var gameGraphics; // For generating textures
var numberLineGraphics; // For drawing dynamic elements like the number line and range

var targetNumber;
var currentMin;
var currentMax;
var guessCount;
var currentGuess;

var feedbackText;
var guessCountText;
var rangeText;
var currentGuessText;
var statusText; // For Win/Lose messages

var gameState = 'PLAYING'; // 'PLAYING', 'WIN', 'LOSE'

// Helper function to map a number in the game's range to an X coordinate on screen
function numberToX(number) {
    // Ensure number is within the overall game range for calculation
    var clampedNumber = Phaser.Math.Clamp(number, INITIAL_MIN_NUMBER, INITIAL_MAX_NUMBER);
    return Phaser.Math.Linear(
        NUMBER_LINE_START_X,
        NUMBER_LINE_END_X,
        (clampedNumber - INITIAL_MIN_NUMBER) / (INITIAL_MAX_NUMBER - INITIAL_MIN_NUMBER)
    );
}

// Helper function to map an X coordinate on screen to a number in the game's range
function xToNumber(x) {
    // Ensure X is within the number line bounds
    var clampedX = Phaser.Math.Clamp(x, NUMBER_LINE_START_X, NUMBER_LINE_END_X);
    return Math.round(Phaser.Math.Linear(
        INITIAL_MIN_NUMBER,
        INITIAL_MAX_NUMBER,
        (clampedX - NUMBER_LINE_START_X) / NUMBER_LINE_WIDTH
    ));
}

// Game Scene: preload()
function preload() {
    // Create textures using graphics.generateTexture()
    gameGraphics = this.add.graphics();

    // Player texture (red square 32x32)
    gameGraphics.fillStyle(0xff0000, 1);
    gameGraphics.fillRect(0, 0, 32, 32);
    gameGraphics.generateTexture('player_texture', 32, 32);
    gameGraphics.clear(); // Clear graphics for the next texture

    // Dark overlay texture for win/lose screens
    gameGraphics.fillStyle(0x000000, 0.7);
    gameGraphics.fillRect(0, 0, gameConfig.width, gameConfig.height);
    gameGraphics.generateTexture('dark_overlay', gameConfig.width, gameConfig.height);
    gameGraphics.clear(); // Clear graphics
}

// Game Scene: create()
function create() {
    // Initialize game state variables
    targetNumber = Phaser.Math.Between(INITIAL_MIN_NUMBER, INITIAL_MAX_NUMBER);
    currentMin = INITIAL_MIN_NUMBER;
    currentMax = INITIAL_MAX_NUMBER;
    guessCount = 0;
    currentGuess = 0;
    gameState = 'PLAYING';

    // Background color
    this.cameras.main.setBackgroundColor('#2d2d2d');

    // Graphics object for drawing the number line and current valid range
    numberLineGraphics = this.add.graphics();

    // Draw the full initial number line background
    numberLineGraphics.lineStyle(2, 0xaaaaaa, 1);
    numberLineGraphics.beginPath();
    numberLineGraphics.moveTo(NUMBER_LINE_START_X, NUMBER_LINE_Y);
    numberLineGraphics.lineTo(NUMBER_LINE_END_X, NUMBER_LINE_Y);
    numberLineGraphics.strokePath();

    // Player sprite
    // Initial position in the middle of the number line
    player = this.physics.add.sprite(
        numberToX(Math.floor((INITIAL_MIN_NUMBER + INITIAL_MAX_NUMBER) / 2)),
        NUMBER_LINE_Y,
        'player_texture'
    );
    player.setCollideWorldBounds(true);
    player.body.setAllowGravity(false);

    // Input setup
    cursors = this.input.keyboard.createCursorKeys();
    spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // UI Text elements
    var textStyle = { fontSize: '24px', fill: '#ffffff' };
    rangeText = this.add.text(50, 50, 'Range: [' + currentMin + ' - ' + currentMax + ']', textStyle);
    currentGuessText = this.add.text(50, 90, 'Guess: ' + currentGuess, textStyle);
    feedbackText = this.add.text(50, 130, 'Move the player and press SPACE to guess!', { fontSize: '24px', fill: '#ffff00' });
    guessCountText = this.add.text(50, 170, 'Guesses: ' + guessCount + ' / ' + MAX_GUESSES, textStyle);

    // Status text for win/lose
    statusText = this.add.text(gameConfig.width / 2, gameConfig.height / 2, '', { fontSize: '48px', fill: '#00ff00', align: 'center' }).setOrigin(0.5).setDepth(100);
    statusText.setVisible(false); // Hidden initially
}

// Game Scene: update()
function update() {
    if (gameState !== 'PLAYING') {
        // Stop all movement and actions if game is not playing
        player.body.setVelocityX(0);
        return;
    }

    // Player movement
    player.body.setVelocityX(0);
    var playerSpeed = 200;

    if (cursors.left.isDown) {
        player.body.setVelocityX(-playerSpeed);
    } else if (cursors.right.isDown) {
        player.body.setVelocityX(playerSpeed);
    }

    // Clamp player position to the current valid number range on screen
    var minXAllowed = numberToX(currentMin);
    var maxXAllowed = numberToX(currentMax);
    player.x = Phaser.Math.Clamp(player.x, minXAllowed, maxXAllowed);

    // Update current guess based on player's X position
    currentGuess = xToNumber(player.x);
    currentGuessText.setText('Guess: ' + currentGuess);

    // Check for guess input (only on key down, not held)
    if (Phaser.Input.Keyboard.JustDown(spaceKey)) {
        makeGuess(this); // Pass scene reference
    }

    // Update UI text for range and guess count
    rangeText.setText('Range: [' + currentMin + ' - ' + currentMax + ']');
    guessCountText.setText('Guesses: ' + guessCount + ' / ' + MAX_GUESSES);

    // Redraw the current valid range on the number line
    numberLineGraphics.clear();
    // Full line (background)
    numberLineGraphics.lineStyle(2, 0xaaaaaa, 1);
    numberLineGraphics.beginPath();
    numberLineGraphics.moveTo(NUMBER_LINE_START_X, NUMBER_LINE_Y);
    numberLineGraphics.lineTo(NUMBER_LINE_END_X, NUMBER_LINE_Y);
    numberLineGraphics.strokePath();

    // Current active range (thicker green line)
    numberLineGraphics.lineStyle(4, 0x00ff00, 1);
    numberLineGraphics.beginPath();
    numberLineGraphics.moveTo(minXAllowed, NUMBER_LINE_Y);
    numberLineGraphics.lineTo(maxXAllowed, NUMBER_LINE_Y);
    numberLineGraphics.strokePath();
}

function makeGuess(scene) {
    if (gameState !== 'PLAYING') {
        return;
    }

    guessCount++;

    if (currentGuess === targetNumber) {
        feedbackText.setText('Correct! The number was ' + targetNumber + '!');
        feedbackText.setColor('#00ff00'); // Green for correct
        winGame(scene);
    } else if (currentGuess < targetNumber) {
        feedbackText.setText('Too Low! Search higher.');
        feedbackText.setColor('#ff0000'); // Red for incorrect
        currentMin = Math.max(currentMin, currentGuess + 1); // Update min range
        // Move player slightly to the right of the guessed number if it's too low
        player.x = numberToX(currentMin);
    } else { // currentGuess > targetNumber
        feedbackText.setText('Too High! Search lower.');
        feedbackText.setColor('#ff0000'); // Red for incorrect
        currentMax = Math.min(currentMax, currentGuess - 1); // Update max range
        // Move player slightly to the left of the guessed number if it's too high
        player.x = numberToX(currentMax);
    }

    // Check for lose condition (too many guesses)
    if (guessCount >= MAX_GUESSES && gameState === 'PLAYING') {
        if (currentGuess !== targetNumber) { // Only lose if current guess is wrong
            loseGame(scene);
        }
    }

    // Check for an impossible state (player has narrowed the range beyond the target)
    if (currentMin > currentMax && gameState === 'PLAYING') {
        loseGame(scene, "You narrowed the range past the target!");
    }
}

function winGame(scene) {
    gameState = 'WIN';
    player.body.setVelocityX(0); // Stop player
    statusText.setText('YOU WIN!\nThe number was ' + targetNumber + '!');
    statusText.setColor('#00ff00');
    statusText.setVisible(true);
    scene.add.sprite(gameConfig.width / 2, gameConfig.height / 2, 'dark_overlay').setOrigin(0.5).setDepth(99);
    statusText.setDepth(100); // Ensure text is on top of overlay

    // Hide other UI elements
    feedbackText.setVisible(false);
    rangeText.setVisible(false);
    currentGuessText.setVisible(false);
    guessCountText.setVisible(false);

    // Disable further input
    spaceKey.disable();
    cursors.left.enabled = false;
    cursors.right.enabled = false;
}

function loseGame(scene, message) {
    if (message === undefined) {
        message = 'You ran out of guesses!';
    }
    gameState = 'LOSE';
    player.body.setVelocityX(0); // Stop player
    statusText.setText('GAME OVER!\n' + message + '\nThe number was ' + targetNumber + '.');
    statusText.setColor('#ff0000');
    statusText.setVisible(true);
    scene.add.sprite(gameConfig.width / 2, gameConfig.height / 2, 'dark_overlay').setOrigin(0.5).setDepth(99);
    statusText.setDepth(100); // Ensure text is on top of overlay

    // Hide other UI elements
    feedbackText.setVisible(false);
    rangeText.setVisible(false);
    currentGuessText.setVisible(false);
    guessCountText.setVisible(false);

    // Disable further input
    spaceKey.disable();
    cursors.left.enabled = false;
    cursors.right.enabled = false;
}

// Start the game
new Phaser.Game(gameConfig);