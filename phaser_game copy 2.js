// Game Configuration
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const PLAYER_SPEED = 200;
const NUM_BUCKETS = 7; // Prime number often preferred for hashing
const DATA_ITEMS_TO_GENERATE = 10;
const GAME_DURATION_SECONDS = 60; // 1 minute to insert items

// Scene for the Hashing Game
class HashingGameScene extends Phaser.Scene {
    constructor() {
        super('HashingGameScene');
        this.player = null;
        this.cursors = null;
        this.spaceBar = null;
        this.dataItems = null; // Group for all data items
        this.buckets = []; // Array of bucket sprites
        this.bucketContents = Array.from({ length: NUM_BUCKETS }, () => []); // To store actual data item sprites in buckets
        this.currentDataItem = null; // The data item currently being held by the player
        this.score = 0;
        this.gameOver = false;
        this.gameTime = GAME_DURATION_SECONDS;
        this.timerEvent = null;

        // UI Text Objects
        this.scoreText = null;
        this.timerText = null;
        this.instructionsText = null;
        this.hashExplanationText = null;
        this.collisionExplanationText = null;
        this.statusText = null; // Win/Lose message
        this.introScreenBackground = null;
    }

    preload() {
        // Generate player texture
        let graphics = this.add.graphics();
        graphics.fillStyle(0x00ff00, 1); // Green player
        graphics.fillRect(0, 0, 32, 32);
        graphics.generateTexture('playerTexture', 32, 32);
        graphics.clear();

        // Generate data item texture
        graphics.fillStyle(0xffa500, 1); // Orange data item
        graphics.fillRect(0, 0, 24, 24);
        graphics.generateTexture('dataItemTexture', 24, 24);
        graphics.clear();

        // Generate bucket texture
        graphics.lineStyle(2, 0xcccccc, 1); // Light grey border
        graphics.strokeRect(0, 0, 64, 64);
        graphics.fillStyle(0x000088, 0.2); // Dark blue semi-transparent fill
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('bucketTexture', 64, 64);
        graphics.clear();

        // Generate UI background texture for text clarity
        graphics.fillStyle(0x000000, 0.7); // Semi-transparent black
        graphics.fillRect(0, 0, 200, 30); // Adjust size as needed
        graphics.generateTexture('uiBackgroundTexture', 200, 30);
        graphics.clear();

        // Generate larger UI background for instructions/status
        graphics.fillStyle(0x000000, 0.8);
        graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT); // Full screen for intro/game over
        graphics.generateTexture('fullScreenBackgroundTexture', GAME_WIDTH, GAME_HEIGHT);
        graphics.clear();
    }

    create() {
        // Reset game state
        this.score = 0;
        this.gameOver = false;
        this.gameTime = GAME_DURATION_SECONDS;
        this.currentDataItem = null;
        this.bucketContents = Array.from({ length: NUM_BUCKETS }, () => []);

        // Add player
        this.player = this.physics.add.sprite(GAME_WIDTH / 2, GAME_HEIGHT - 100, 'playerTexture');
        this.player.setCollideWorldBounds(true);
        this.player.setDepth(10); // Ensure player is above items

        // Input setup
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceBar = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        // Hash table buckets
        const bucketStartY = 100;
        const bucketSpacing = 80;
        const totalBucketsWidth = NUM_BUCKETS * 64 + (NUM_BUCKETS - 1) * (bucketSpacing - 64);
        const bucketStartX = (GAME_WIDTH - totalBucketsWidth) / 2;

        for (let i = 0; i < NUM_BUCKETS; i++) {
            const x = bucketStartX + i * bucketSpacing + 32; // Center the bucket sprite (width 64)
            const bucket = this.physics.add.sprite(x, bucketStartY, 'bucketTexture');
            bucket.setImmovable(true);
            bucket.setOrigin(0.5); // Ensure origin is center for consistent positioning
            this.buckets.push(bucket);

            // Add bucket index text
            this.add.text(x, bucketStartY - 40, `Bucket ${i}`, { font: '14px Arial', fill: '#ffffff' }).setOrigin(0.5).setDepth(1);
        }

        // Data items
        this.dataItems = this.physics.add.group();
        // Keys chosen to demonstrate collisions and spread
        const availableKeys = [10, 15, 22, 5, 12, 19, 2, 9, 16, 23, 3, 4, 6, 7, 8];
        Phaser.Utils.Array.Shuffle(availableKeys); // Randomize keys

        for (let i = 0; i < DATA_ITEMS_TO_GENERATE; i++) {
            const key = availableKeys[i % availableKeys.length]; // Cycle through keys if more items than keys
            let x = Phaser.Math.Between(50, GAME_WIDTH - 50);
            let y = Phaser.Math.Between(GAME_HEIGHT / 2 + 50, GAME_HEIGHT - 50);

            const dataItem = this.dataItems.create(x, y, 'dataItemTexture');
            dataItem.setCollideWorldBounds(true);
            dataItem.setBounce(0.6);
            dataItem.setData('key', key); // Store the key value
            dataItem.setOrigin(0.5); // Center origin
            dataItem.body.setAllowGravity(false);
            dataItem.body.setImmovable(false); // Can be moved initially
            dataItem.body.drag.set(200); // Friction
            dataItem.setDepth(5); // Below player, above buckets

            // Add key text on top of the data item
            dataItem.keyText = this.add.text(dataItem.x, dataItem.y, key, { font: '12px Arial', fill: '#ffffff' }).setOrigin(0.5).setDepth(6);
        }

        // Overlap for picking up data items
        this.physics.add.overlap(this.player, this.dataItems, this.handlePickup, null, this);

        // UI Elements
        this.add.sprite(100, 30, 'uiBackgroundTexture').setOrigin(0.5).setDepth(99);
        this.scoreText = this.add.text(100, 30, 'Score: 0 / ' + DATA_ITEMS_TO_GENERATE, { font: '16px Arial', fill: '#ffffff' }).setOrigin(0.5).setDepth(100);

        this.add.sprite(GAME_WIDTH - 100, 30, 'uiBackgroundTexture').setOrigin(0.5).setDepth(99);
        this.timerText = this.add.text(GAME_WIDTH - 100, 30, 'Time: ' + this.gameTime, { font: '16px Arial', fill: '#ffffff' }).setOrigin(0.5).setDepth(100);

        this.hashExplanationText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 100, '', { font: '20px Arial', fill: '#ffff00', backgroundColor: '#000000' }).setOrigin(0.5).setDepth(101);
        this.hashExplanationText.setWordWrapWidth(GAME_WIDTH * 0.7);

        this.collisionExplanationText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 50, '', { font: '18px Arial', fill: '#ff69b4', backgroundColor: '#000000' }).setOrigin(0.5).setDepth(101);
        this.collisionExplanationText.setWordWrapWidth(GAME_WIDTH * 0.7);

        // Initial instructions
        this.introScreenBackground = this.add.sprite(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'fullScreenBackgroundTexture').setOrigin(0.5).setDepth(199);

        this.instructionsText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2,
            'Welcome to Hashing Hero!\n\n' +
            'Your goal is to insert data items into the hash table.\n' +
            'Each item has a KEY (number) you need to hash.\n\n' +
            '1. Use ARROW KEYS to move the green player.\n' +
            '2. Walk over an orange data item to PICK IT UP.\n' +
            '3. Move to the upper half of the screen (near the buckets).\n' +
            '4. Press SPACEBAR to INSERT the item.\n' +
            `   The hash function is: KEY % ${NUM_BUCKETS}.\n` +
            '   Collision Resolution: Separate Chaining (items stack within a bucket).\n\n' +
            'Click or press any key to start!',
            { font: '24px Arial', fill: '#ffffff', align: 'center' }
        ).setOrigin(0.5).setDepth(200);

        this.input.keyboard.on('keydown', () => {
            if (this.instructionsText.visible && !this.gameOver) {
                this.introScreenBackground.setVisible(false);
                this.instructionsText.setVisible(false);
                this.startGame();
            }
        });
        this.input.on('pointerdown', () => {
            if (this.instructionsText.visible && !this.gameOver) {
                this.introScreenBackground.setVisible(false);
                this.instructionsText.setVisible(false);
                this.startGame();
            }
        });

        // Game status text (for win/lose)
        this.statusText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '', { font: '48px Arial', fill: '#ffffff', backgroundColor: '#880000' }).setOrigin(0.5).setDepth(200);
        this.statusText.setVisible(false);

        // Hide UI elements initially if game hasn't started
        this.scoreText.setVisible(false);
        this.timerText.setVisible(false);
        this.hashExplanationText.setVisible(false);
        this.collisionExplanationText.setVisible(false);
    }

    startGame() {
        if (!this.timerEvent) {
            this.timerEvent = this.time.addEvent({
                delay: 1000,
                callback: this.updateTimer,
                callbackScope: this,
                loop: true
            });
            this.scoreText.setVisible(true);
            this.timerText.setVisible(true);
        }
    }

    updateTimer() {
        if (this.gameOver) {
            if (this.timerEvent) this.timerEvent.destroy();
            return;
        }

        this.gameTime--;
        this.timerText.setText('Time: ' + this.gameTime);

        if (this.gameTime <= 0) {
            this.endGame(false); // Lose condition
        }
    }

    update() {
        if (this.gameOver || (this.instructionsText && this.instructionsText.visible)) {
            this.player.setVelocity(0);
            return;
        }

        // Player movement
        this.player.body.setVelocity(0);
        if (this.cursors.left.isDown) {
            this.player.body.setVelocityX(-PLAYER_SPEED);
        } else if (this.cursors.right.isDown) {
            this.player.body.setVelocityX(PLAYER_SPEED);
        }
        if (this.cursors.up.isDown) {
            this.player.body.setVelocityY(-PLAYER_SPEED);
        } else if (this.cursors.down.isDown) {
            this.player.body.setVelocityY(PLAYER_SPEED);
        }

        // Update held item position if any
        if (this.currentDataItem && this.currentDataItem.heldSprite) {
            this.currentDataItem.heldSprite.x = this.player.x + (this.player.body.width / 2);
            this.currentDataItem.heldSprite.y = this.player.y - (this.player.body.height / 2);
            this.currentDataItem.heldSprite.keyText.x = this.currentDataItem.heldSprite.x;
            this.currentDataItem.heldSprite.keyText.y = this.currentDataItem.heldSprite.y;
        }

        // Handle insertion (Spacebar press)
        if (Phaser.Input.Keyboard.JustDown(this.spaceBar) && this.currentDataItem) {
            // Check if player is near the hash table (insertion zone)
            if (this.player.y < GAME_HEIGHT / 2) { // Arbitrary zone above half screen
                this.insertDataItem(this.currentDataItem);
                this.currentDataItem = null; // Item is now being processed
            } else {
                this.displayTemporaryMessage('Move closer to the hash table to insert!', 2000, '#ff0000');
            }
        }
    }

    handlePickup(player, dataItem) {
        // Only pick up if not already holding an item and the item is active
        if (!this.currentDataItem && dataItem.active) {
            this.currentDataItem = dataItem;
            dataItem.body.enable = false; // Disable physics for held item
            dataItem.setVisible(false); // Hide the item body
            dataItem.keyText.setVisible(false); // Hide key text

            // Create a temporary visual representation of the held item attached to player
            dataItem.heldSprite = this.add.sprite(player.x, player.y, 'dataItemTexture');
            dataItem.heldSprite.setTint(0x00ff00); // Tint it green to show it's held
            dataItem.heldSprite.setOrigin(0.5).setDepth(11);
            dataItem.heldSprite.keyText = this.add.text(dataItem.heldSprite.x, dataItem.heldSprite.y, dataItem.getData('key'), { font: '12px Arial', fill: '#ffffff' }).setOrigin(0.5).setDepth(12);

            this.currentDataItem.heldSprite.x = this.player.x + (this.player.body.width / 2);
            this.currentDataItem.heldSprite.y = this.player.y - (this.player.body.height / 2);
            this.currentDataItem.heldSprite.keyText.x = this.currentDataItem.heldSprite.x;
            this.currentDataItem.heldSprite.keyText.y = this.currentDataItem.heldSprite.y;
        }
    }

    insertDataItem(item) {
        const key = item.getData('key');
        const hash = key % NUM_BUCKETS;
        const targetBucket = this.buckets[hash];

        // Clear previous explanations
        this.hashExplanationText.setText('');
        this.collisionExplanationText.setText('');
        this.hashExplanationText.setVisible(false);
        this.collisionExplanationText.setVisible(false);

        // Display hash calculation
        this.hashExplanationText.setText(`Inserting Key: ${key}\nHash Function: ${key} % ${NUM_BUCKETS} = ${hash}`);
        this.hashExplanationText.setVisible(true);

        // Remove held visual
        if (item.heldSprite) {
            item.heldSprite.destroy();
            if (item.heldSprite.keyText) {
                item.heldSprite.keyText.destroy();
            }
            item.heldSprite = null; // Clear reference
        }

        // Make original item visible again, but prepare for animation
        item.setVisible(true);
        item.keyText.setVisible(true);
        item.keyText.setText(key); // Ensure text is correct

        // Animate item moving to the target bucket
        this.tweens.add({
            targets: [item, item.keyText],
            x: targetBucket.x,
            y: targetBucket.y - (this.bucketContents[hash].length * 20), // Stack vertically
            duration: 800,
            ease: 'Power2',
            onComplete: () => {
                this.processInsertion(item, hash);
            }
        });
    }

    processInsertion(item, hash) {
        // Handle collision (separate chaining visualization)
        if (this.bucketContents[hash].length > 0) {
            this.collisionExplanationText.setText(`Collision detected at Bucket ${hash}! Handling with Separate Chaining (items are stacked).`);
            this.collisionExplanationText.setVisible(true);
        } else {
            this.collisionExplanationText.setText(''); // Clear collision text if no collision
        }

        this.bucketContents[hash].push(item);
        item.setActive(false); // Mark item as inserted
        item.body.enable = false; // Ensure physics is off for inserted items
        item.setTint(0x888888); // Grey out inserted item
        item.keyText.setTint(0x888888); // Grey out key text

        this.score++;
        this.scoreText.setText('Score: ' + this.score + ' / ' + DATA_ITEMS_TO_GENERATE);

        // Check for win condition
        if (this.score >= DATA_ITEMS_TO_GENERATE) {
            this.endGame(true);
        }

        // Hide explanations after a short delay
        this.time.delayedCall(3000, () => {
            if (this.hashExplanationText) this.hashExplanationText.setVisible(false);
            if (this.collisionExplanationText) this.collisionExplanationText.setVisible(false);
        }, [], this);
    }

    displayTemporaryMessage(message, duration, color = '#ffffff') {
        let tempText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 150, message, { font: '24px Arial', fill: color, backgroundColor: '#000000' }).setOrigin(0.5).setDepth(150);
        this.time.delayedCall(duration, () => {
            if (tempText) tempText.destroy();
        }, [], this);
    }

    endGame(win) {
        this.gameOver = true;
        this.player.setVelocity(0);
        if (this.timerEvent) this.timerEvent.destroy();
        this.timerEvent = null;

        let message = '';
        let bgColor = '';
        if (win) {
            message = 'You successfully hashed all data items!\n\nWINNER!';
            bgColor = '#008800';
        } else {
            message = 'Time ran out! You did not insert all items.\n\nGAME OVER!';
            bgColor = '#880000';
        }

        this.introScreenBackground.setVisible(true);
        this.statusText.setBackgroundColor(bgColor);
        this.statusText.setText(message + '\n\nClick or press any key to restart.');
        this.statusText.setVisible(true);
        if (this.hashExplanationText) this.hashExplanationText.setVisible(false);
        if (this.collisionExplanationText) this.collisionExplanationText.setVisible(false);
        if (this.instructionsText) this.instructionsText.setVisible(false);

        // Remove any previous restart listeners
        this.input.keyboard.off('keydown', this.restartGame, this);
        this.input.off('pointerdown', this.restartGame, this);

        // Add new restart listeners
        this.input.keyboard.once('keydown', this.restartGame, this);
        this.input.once('pointerdown', this.restartGame, this);
    }

    restartGame() {
        // Clear all existing game objects
        this.dataItems.children.entries.forEach(item => {
            if (item.keyText) item.keyText.destroy();
            if (item.heldSprite) {
                if (item.heldSprite.keyText) item.heldSprite.keyText.destroy();
                item.heldSprite.destroy();
            }
        });
        this.dataItems.clear(true, true);

        this.buckets.forEach(bucket => bucket.destroy());
        this.buckets = [];
        
        this.player.destroy();
       
        // Clear UI texts
        this.scoreText.destroy();
        this.timerText.destroy();
        if (this.instructionsText) this.instructionsText.destroy();
        if (this.hashExplanationText) this.hashExplanationText.destroy();
        if (this.collisionExplanationText) this.collisionExplanationText.destroy();
        if (this.statusText) this.statusText.destroy();
        if (this.introScreenBackground) this.introScreenBackground.destroy();


        // Restart the scene
        this.scene.restart();
    }
}

// Phaser Game Configuration
const config = {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }, // No gravity needed for this game
            debug: false // Set to true for debugging physics bodies
        }
    },
    scene: [HashingGameScene],
    parent: 'game-container' // ID of the HTML element to put the game in (optional, but good practice)
};

// Create the Phaser game instance
const game = new Phaser.Game(config);