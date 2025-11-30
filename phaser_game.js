var config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

var game = new Phaser.Game(config);

var player;
var platforms;
var cursors;
var items;
var popZone;
var popKey;

var currentStack = [];
var targetStack = ['red', 'yellow', 'red', 'green']; // Define the target stack for winning
var stackDisplayGraphics = [];
var MAX_STACK_SIZE = 5;

var currentStackText;
var targetStackText;
var infoText;
var popZoneActive = false;
var gameOver = false;

function preload() {
    // Generate player texture (blue square)
    this.add.graphics()
        .fillStyle(0x0000ff, 1) // Blue
        .fillRect(0, 0, 32, 32)
        .generateTexture('player', 32, 32);

    // Generate ground/platform texture (dark green rectangle)
    this.add.graphics()
        .fillStyle(0x006400, 1) // Dark Green
        .fillRect(0, 0, 64, 32)
        .generateTexture('ground', 64, 32);

    // Generate item textures (colored squares)
    this.add.graphics()
        .fillStyle(0xff0000, 1) // Red
        .fillRect(0, 0, 24, 24)
        .generateTexture('item_red', 24, 24);

    this.add.graphics()
        .fillStyle(0x00ff00, 1) // Green
        .fillRect(0, 0, 24, 24)
        .generateTexture('item_green', 24, 24);

    this.add.graphics()
        .fillStyle(0xffff00, 1) // Yellow
        .fillRect(0, 0, 24, 24)
        .generateTexture('item_yellow', 24, 24);

    // Generate pop zone texture (purple rectangle)
    this.add.graphics()
        .fillStyle(0x800080, 1) // Purple
        .fillRect(0, 0, 96, 32)
        .generateTexture('popzone', 96, 32);
}

function create() {
    // Platforms group
    platforms = this.physics.add.staticGroup();

    // Ground
    platforms.create(400, 580, 'ground').setScale(12, 1).refreshBody();

    // Some ledges
    platforms.create(150, 450, 'ground');
    platforms.create(650, 450, 'ground');
    platforms.create(300, 300, 'ground');
    platforms.create(500, 180, 'ground');

    // Player
    player = this.physics.add.sprite(100, 450, 'player');
    player.setBounce(0.2);
    player.setCollideWorldBounds(true);

    // Pop Zone
    popZone = this.physics.add.staticGroup();
    popZone.create(700, 500, 'popzone').refreshBody();

    // Items to collect
    items = this.physics.add.group({
        collideWorldBounds: true,
        bounceX: 0.2,
        bounceY: 0.2
    });

    items.create(150, 100, 'item_red').setData('itemType', 'red');
    items.create(500, 100, 'item_yellow').setData('itemType', 'yellow');
    items.create(300, 200, 'item_green').setData('itemType', 'green');
    items.create(650, 350, 'item_red').setData('itemType', 'red');
    items.create(100, 350, 'item_yellow').setData('itemType', 'yellow');
    items.create(450, 400, 'item_green').setData('itemType', 'green');
    
    // Physics colliders
    this.physics.add.collider(player, platforms);
    this.physics.add.collider(items, platforms);
    this.physics.add.overlap(player, items, collectItem, null, this);
    this.physics.add.overlap(player, popZone, function() { popZoneActive = true; }, null, this);

    // Input Cursors
    cursors = this.input.keyboard.createCursorKeys();
    popKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);

    // UI Elements
    infoText = this.add.text(10, 10, 'Collect items to push them onto the stack.\nStand on purple and press \'S\' to pop.', { fontSize: '16px', fill: '#fff' });

    this.add.text(600, 10, 'Target Stack:', { fontSize: '16px', fill: '#fff' });
    targetStackText = this.add.text(600, 30, formatStack(targetStack), { fontSize: '16px', fill: '#0f0' });

    this.add.text(600, 100, 'Current Stack:', { fontSize: '16px', fill: '#fff' });
    currentStackText = this.add.text(600, 120, formatStack(currentStack), { fontSize: '16px', fill: '#00f' });

    // Initial visual stack display (empty)
    updateStackDisplay(this);
}

function update() {
    if (gameOver) {
        return;
    }

    // Player movement
    if (cursors.left.isDown) {
        player.setVelocityX(-160);
    } else if (cursors.right.isDown) {
        player.setVelocityX(160);
    } else {
        player.setVelocityX(0);
    }

    if (cursors.up.isDown && player.body.touching.down) {
        player.setVelocityY(-330);
    }

    // Pop action
    if (popZoneActive && Phaser.Input.Keyboard.JustDown(popKey)) {
        popItem(this);
    }
    
    popZoneActive = false; // Reset for next frame, will be set true by overlap if player is in zone

    checkWinLose(this);
}

function collectItem(player, item) {
    if (gameOver) return;

    if (currentStack.length >= MAX_STACK_SIZE) {
        setGameOver(this, 'GAME OVER: Stack Overflow! Max stack size is ' + MAX_STACK_SIZE + '.');
        return;
    }

    item.disableBody(true, true);
    currentStack.push(item.getData('itemType'));
    updateStackDisplay(this);
    currentStackText.setText(formatStack(currentStack));
}

function popItem(scene) {
    if (gameOver) return;

    if (currentStack.length === 0) {
        setGameOver(scene, 'GAME OVER: Stack Underflow! Cannot pop from an empty stack.');
        return;
    }

    currentStack.pop();
    updateStackDisplay(scene);
    currentStackText.setText(formatStack(currentStack));
}

function updateStackDisplay(scene) {
    // Clear previous stack visuals
    stackDisplayGraphics.forEach(graphic => graphic.destroy());
    stackDisplayGraphics = [];

    // Draw current stack from bottom up
    var startX = 650;
    var startY = 550;
    var itemHeight = 30; // Height of stack item visual

    for (var i = 0; i < currentStack.length; i++) {
        var itemType = currentStack[i];
        var itemImage = scene.add.image(startX, startY - (i * itemHeight), 'item_' + itemType);
        itemImage.setOrigin(0.5, 0.5);
        stackDisplayGraphics.push(itemImage);
    }
}

function formatStack(stack) {
    if (stack.length === 0) {
        return '[Empty]';
    }
    // Display stack contents from bottom to top
    return 'Bottom -> ' + stack.join(' -> ') + ' <- Top';
}

function setGameOver(scene, message) {
    gameOver = true;
    scene.physics.pause();
    player.setTint(0xff0000); // Player turns red
    infoText.setText(message + '\nRefresh browser to play again.');
    infoText.setColor('#ff0000');
}

function checkWinLose(scene) {
    if (gameOver) {
        return;
    }

    if (currentStack.length === targetStack.length) {
        var match = true;
        for (var i = 0; i < currentStack.length; i++) {
            if (currentStack[i] !== targetStack[i]) {
                match = false;
                break;
            }
        }
        if (match) {
            // Win condition
            gameOver = true;
            scene.physics.pause();
            player.setTint(0x00ff00); // Player turns green
            infoText.setText('YOU WIN! Stack successfully matched!\nRefresh browser to play again.');
            infoText.setColor('#00ff00');
        }
    }
}