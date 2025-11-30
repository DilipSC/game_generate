const GameScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function GameScene() {
        Phaser.Scene.call(this, { key: 'GameScene' });
    },

    preload: function() {
        // Helper function for creating placeholder textures at runtime
        this.createPlaceholderTexture = function(key, width, height, color) {
            let graphics = this.add.graphics();
            graphics.fillStyle(color, 1);
            graphics.fillRect(0, 0, width, height);
            graphics.generateTexture(key, width, height);
            graphics.destroy(); // Destroy the graphics object after texture generation to free up memory
        };

        // Player texture (Yellow square)
        this.createPlaceholderTexture('playerTexture', 32, 32, 0xffff00);

        // Node textures (Rectangles)
        this.createPlaceholderTexture('headNodeTexture', 80, 50, 0x00ff00); // Green for Head node
        this.createPlaceholderTexture('dataNodeTexture', 80, 50, 0x0000ff); // Blue for Data nodes
        this.createPlaceholderTexture('nullNodeTexture', 80, 50, 0xff0000); // Red for Null node
    },

    create: function() {
        // Game variables
        this.playerHealth = 3;
        this.targetListSequence = [10, 20, 30, 40, 50]; // The values in the correct linked list order
        this.nodesToFind = []; // Array to store all data nodes (including distractors)
        this.currentInstructionIndex = 0; // Index for targetListSequence to track next node to find
        this.isLinkingToNull = false; // Flag to indicate if the player needs to link to NULL
        this.gameOver = false;
        this.introActive = true; // Flag for the introduction screen

        // UI Text
        this.introText = this.add.text(this.game.config.width / 2, this.game.config.height / 2 - 100,
            "Welcome to Linked List Navigator!\n\nUse arrow keys to move.\nFind the correct nodes to link them in order.\nAvoid linking to incorrect nodes.\n\nPress SPACE to start!",
            { fontSize: '20px', fill: '#fff', align: 'center' }
        ).setOrigin(0.5);

        this.llDefText = this.add.text(this.game.config.width / 2, this.game.config.height / 2 + 50,
            "A Linked List is a sequence of nodes.\nEach node contains data and a 'pointer' to the next node.\n'HEAD' is the first node. 'NULL' signifies the end.",
            { fontSize: '16px', fill: '#eee', align: 'center' }
        ).setOrigin(0.5);

        this.instructionText = this.add.text(10, 10, '', { fontSize: '24px', fill: '#fff' });
        this.healthText = this.add.text(10, 50, '', { fontSize: '20px', fill: '#f00' });
        this.systemMessage = this.add.text(this.game.config.width / 2, 50, '', { fontSize: '20px', fill: '#ff0', align: 'center' }).setOrigin(0.5);

        // Player setup
        this.player = this.physics.add.sprite(100, 300, 'playerTexture');
        this.player.setCollideWorldBounds(true);
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceBar = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        // Nodes Group (for physics overlap)
        this.nodesGroup = this.physics.add.group();

        // Head Node - The starting point of the linked list
        this.headNode = this.nodesGroup.create(100, 100, 'headNodeTexture');
        this.headNode.nodeValue = "HEAD";
        this.headNode.isLinked = true; // Head is considered already linked
        this.headNode.setImmovable(true); // Nodes should not move when touched
        this.add.text(this.headNode.x, this.headNode.y, 'HEAD', { fontSize: '18px', fill: '#000', align: 'center' }).setOrigin(0.5);

        // Define possible positions for data nodes and null node
        const nodePositions = [
            { x: 300, y: 150 }, { x: 500, y: 250 }, { x: 200, y: 400 },
            { x: 650, y: 100 }, { x: 400, y: 500 }, { x: 750, y: 300 },
            { x: 150, y: 250 }, { x: 550, y: 400 }
        ];
        Phaser.Utils.Array.Shuffle(nodePositions); // Randomize positions

        // Create Data Nodes for the target sequence
        for (let i = 0; i < this.targetListSequence.length; i++) {
            let value = this.targetListSequence[i];
            let pos = nodePositions.pop();
            let node = this.nodesGroup.create(pos.x, pos.y, 'dataNodeTexture');
            node.nodeValue = value;
            node.isLinked = false;
            node.setImmovable(true);
            this.add.text(node.x, node.y, value.toString(), { fontSize: '18px', fill: '#000', align: 'center' }).setOrigin(0.5);
            this.nodesToFind.push(node);
        }

        // Add some "distractor" nodes with random values
        const numDistractors = 2;
        for (let i = 0; i < numDistractors; i++) {
            let value = Phaser.Math.Between(1, 99);
            // Ensure distractor values are not in the target sequence
            while (this.targetListSequence.includes(value)) {
                value = Phaser.Math.Between(1, 99);
            }
            let pos = nodePositions.pop();
            if (pos) { // Ensure there are still available positions
                let node = this.nodesGroup.create(pos.x, pos.y, 'dataNodeTexture');
                node.nodeValue = value;
                node.isLinked = false;
                node.setImmovable(true);
                this.add.text(node.x, node.y, value.toString(), { fontSize: '18px', fill: '#000', align: 'center' }).setOrigin(0.5);
                this.nodesToFind.push(node);
            }
        }

        // Null Node - Represents the end of the list
        this.nullNode = this.nodesGroup.create(700, 450, 'nullNodeTexture');
        this.nullNode.nodeValue = "NULL";
        this.nullNode.isLinked = false; // Initially not linked
        this.nullNode.setImmovable(true);
        this.add.text(this.nullNode.x, this.nullNode.y, 'NULL', { fontSize: '18px', fill: '#000', align: 'center' }).setOrigin(0.5);

        // Graphics object for drawing pointer lines
        this.pointerGraphics = this.add.graphics({ lineStyle: { width: 4, color: 0xcccccc } });

        // Current source node for the next link (starts from the head)
        this.currentSourceNode = this.headNode;

        // Setup physics overlap between player and nodes
        this.physics.add.overlap(this.player, this.nodesGroup, this.onNodeOverlap, null, this);

        // Initial UI update and disable player movement during intro
        this.updateUI();
        this.player.body.enable = false;
        this.player.setVisible(false);
    },

    updateUI: function() {
        this.healthText.setText('Health: ' + this.playerHealth);
        if (this.currentInstructionIndex < this.targetListSequence.length) {
            this.instructionText.setText('Task: Find node ' + this.targetListSequence[this.currentInstructionIndex]);
        } else if (this.isLinkingToNull) {
            this.instructionText.setText('Task: Link to NULL');
        } else {
            this.instructionText.setText('All nodes linked!'); // Should only briefly appear before win
        }
    },

    displaySystemMessage: function(message, duration = 2000) {
        this.systemMessage.setText(message);
        this.time.delayedCall(duration, () => {
            if (!this.gameOver) { // Don't clear message if game is over
                this.systemMessage.setText('');
            }
        });
    },

    onNodeOverlap: function(player, node) {
        // Ignore interactions if game is over, intro is active, or node is already linked
        if (this.gameOver || this.introActive || node.isLinked) return;

        // Prevent rapid re-triggering of overlap by temporarily disabling node physics body
        node.body.enable = false;
        this.time.delayedCall(500, () => {
            if (node && !this.gameOver) node.body.enable = true;
        });

        if (this.isLinkingToNull) {
            // Player needs to link to the NULL node
            if (node === this.nullNode) {
                this.linkNodes(this.currentSourceNode, this.nullNode);
                this.winGame();
            } else {
                this.displaySystemMessage("Incorrect! You need to link to NULL now.", 2500);
                this.playerHealth--;
                this.updateUI();
                if (this.playerHealth <= 0) {
                    this.loseGame();
                }
            }
        } else {
            // Player is looking for the next data node in the sequence
            const targetValue = this.targetListSequence[this.currentInstructionIndex];
            if (node.nodeValue === targetValue) {
                this.linkNodes(this.currentSourceNode, node);
                this.displaySystemMessage(`Correct! Linked to ${node.nodeValue}.`, 1500);
                node.isLinked = true; // Mark node as linked
                this.currentSourceNode = node; // Set this node as the source for the next link
                this.currentInstructionIndex++; // Move to the next node in the target sequence
                this.updateUI();

                // Check if all data nodes are linked
                if (this.currentInstructionIndex >= this.targetListSequence.length) {
                    this.isLinkingToNull = true; // Now player needs to link to NULL
                    this.nullNode.isLinked = false; // Make nullNode interactable for the final link
                    this.updateUI();
                }
            } else {
                this.displaySystemMessage(`Incorrect! You need to find node ${targetValue}. This is node ${node.nodeValue}.`, 2500);
                this.playerHealth--;
                this.updateUI();
                if (this.playerHealth <= 0) {
                    this.loseGame();
                }
            }
        }
    },

    linkNodes: function(sourceNode, targetNode) {
        // Draw a line representing the pointer between the source and target nodes
        this.pointerGraphics.lineStyle(4, 0xcccccc); // Grey color for pointer
        this.pointerGraphics.strokeLineShape(new Phaser.Geom.Line(sourceNode.x, sourceNode.y, targetNode.x, targetNode.y));
    },

    winGame: function() {
        this.gameOver = true;
        this.displaySystemMessage("Congratulations! You've successfully built the linked list!", 5000);
        this.instructionText.setText("Game Over - You Win!");
        this.player.body.setVelocity(0); // Stop player movement
        this.player.body.enable = false; // Disable player physics
    },

    loseGame: function() {
        this.gameOver = true;
        this.displaySystemMessage("Game Over! Your health ran out. Try again!", 5000);
        this.instructionText.setText("Game Over - You Lose!");
        this.player.body.setVelocity(0); // Stop player movement
        this.player.body.enable = false; // Disable player physics
    },

    update: function() {
        if (this.introActive) {
            if (Phaser.Input.Keyboard.JustDown(this.spaceBar)) {
                this.introActive = false;
                this.introText.destroy();
                this.llDefText.destroy();
                this.player.body.enable = true;
                this.player.setVisible(true);
                this.updateUI(); // Initial UI update after intro
            }
            return; // Skip update logic during intro
        }

        if (this.gameOver) return; // Skip update logic if game is over

        // Player movement logic
        this.player.setVelocity(0); // Reset velocity each frame

        const playerSpeed = 150;

        if (this.cursors.left.isDown) {
            this.player.setVelocityX(-playerSpeed);
        } else if (this.cursors.right.isDown) {
            this.player.setVelocityX(playerSpeed);
        }

        if (this.cursors.up.isDown) {
            this.player.setVelocityY(-playerSpeed);
        } else if (this.cursors.down.isDown) {
            this.player.setVelocityY(playerSpeed);
        }
    }
});

// Phaser game configuration
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }, // No gravity for top-down movement
            debug: false // Set to true to see physics bodies
        }
    },
    scene: [GameScene] // Add the GameScene to the game
};

// Create a new Phaser game instance
const game = new Phaser.Game(config);