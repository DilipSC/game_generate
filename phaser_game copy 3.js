var config = {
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
    scene: [PreloadScene, GameScene],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    }
};

var game = new Phaser.Game(config);

function PreloadScene() {
    Phaser.Scene.call(this, { key: 'PreloadScene' });
}

PreloadScene.prototype = Object.create(Phaser.Scene.prototype);
PreloadScene.prototype.constructor = PreloadScene;

PreloadScene.prototype.preload = function() {
    var graphics = this.add.graphics();

    // Player Texture (Green Square)
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillRect(0, 0, 32, 32);
    graphics.generateTexture('playerTexture', 32, 32);
    graphics.clear();

    // Stock Texture (Blue Square)
    graphics.fillStyle(0x0000ff, 1);
    graphics.fillRect(0, 0, 24, 24);
    graphics.generateTexture('stockTexture', 24, 24);
    graphics.clear();

    // UI Panel Background (Light Gray Transparent Rectangle)
    graphics.fillStyle(0xdddddd, 0.9);
    graphics.fillRect(0, 0, 280, 200);
    graphics.generateTexture('panelBackgroundTexture', 280, 200);
    graphics.clear();

    // Buy Button (Dark Green Rectangle)
    graphics.fillStyle(0x00aa00, 1);
    graphics.fillRect(0, 0, 80, 30);
    graphics.generateTexture('buyButtonTexture', 80, 30);
    graphics.clear();

    // Sell Button (Dark Red Rectangle)
    graphics.fillStyle(0xaa0000, 1);
    graphics.fillRect(0, 0, 80, 30);
    graphics.generateTexture('sellButtonTexture', 80, 30);
    graphics.clear();

    // Close Button (Gray Square)
    graphics.fillStyle(0x888888, 1);
    graphics.fillRect(0, 0, 25, 25);
    graphics.generateTexture('closeButtonTexture', 25, 25);
    graphics.clear();

    // Game Over Panel Background (Dark Gray Transparent Rectangle)
    graphics.fillStyle(0x333333, 0.9);
    graphics.fillRect(0, 0, 400, 200);
    graphics.generateTexture('gameOverPanelTexture', 400, 200);
    graphics.clear();

    graphics.destroy();
};

PreloadScene.prototype.create = function() {
    this.scene.start('GameScene');
};


function GameScene() {
    Phaser.Scene.call(this, { key: 'GameScene' });

    this.playerCash = 1000;
    this.playerPortfolio = {};
    this.targetWealth = 5000;
    this.bankruptcyThreshold = 50;
    this.marketTickInterval = 2000;
    this.playerSpeed = 150;
    this.totalWealth = 0;

    this.player;
    this.cursors;
    this.stocks;
    this.cashDisplay;
    this.portfolioDisplay;

    this.activeStock = null;
    this.interactionPanel;
    this.stockNameDisplay;
    this.priceDisplay;
    this.heldSharesDisplay;
    this.buyButton;
    this.sellButton;
    this.closeButton;

    this.marketUpdateTimer;
    this.gameOverPanel;
    this.gameOverText;
};

GameScene.prototype = Object.create(Phaser.Scene.prototype);
GameScene.prototype.constructor = GameScene;

GameScene.prototype.create = function() {
    var self = this;

    // Player
    this.player = this.physics.add.sprite(100, 300, 'playerTexture');
    this.player.setCollideWorldBounds(true);

    // Cursors for movement
    this.cursors = this.input.keyboard.createCursorKeys();

    // Stocks Group
    this.stocks = this.physics.add.group();

    var stockData = [
        { name: 'Phaser Inc.', x: 200, y: 150, initialPrice: 10, volatility: 0.05 },
        { name: 'Pixel Corp.', x: 400, y: 150, initialPrice: 25, volatility: 0.10 },
        { name: 'Sprite Ltd.', x: 600, y: 150, initialPrice: 50, volatility: 0.03 },
        { name: 'Texture Co.', x: 200, y: 450, initialPrice: 80, volatility: 0.07 },
        { name: 'Arcade Logic', x: 400, y: 450, initialPrice: 30, volatility: 0.06 },
        { name: 'GameDev Group', x: 600, y: 450, initialPrice: 120, volatility: 0.02 }
    ];

    stockData.forEach(function(data) {
        var stock = self.stocks.create(data.x, data.y, 'stockTexture');
        stock.stockName = data.name;
        stock.currentPrice = data.initialPrice;
        stock.volatility = data.volatility;
        stock.setImmovable(true);

        // Initialize portfolio entry
        self.playerPortfolio[data.name] = 0;

        // Display current price above the stock
        stock.priceText = self.add.text(data.x, data.y - 30, '$' + stock.currentPrice.toFixed(2), { fontSize: '14px', fill: '#ffffff', stroke: '#000000', strokeThickness: 2 })
            .setOrigin(0.5);
    });

    // Main UI - Cash and Portfolio
    this.cashDisplay = this.add.text(10, 10, 'Cash: $' + this.playerCash.toFixed(2), { fontSize: '18px', fill: '#ffffff' });
    this.portfolioDisplay = this.add.text(10, 30, 'Portfolio Value: $0.00', { fontSize: '18px', fill: '#ffffff' });

    // Interaction Panel
    this.interactionPanel = this.add.container(this.game.config.width / 2, this.game.config.height / 2);
    this.interactionPanel.setDepth(100);

    var panelBackground = this.add.sprite(0, 0, 'panelBackgroundTexture');
    this.interactionPanel.add(panelBackground);

    this.stockNameDisplay = this.add.text(0, -80, '', { fontSize: '20px', fill: '#000000' }).setOrigin(0.5);
    this.priceDisplay = this.add.text(0, -50, '', { fontSize: '18px', fill: '#000000' }).setOrigin(0.5);
    this.heldSharesDisplay = this.add.text(0, -20, '', { fontSize: '16px', fill: '#000000' }).setOrigin(0.5);

    this.buyButton = this.add.sprite(-50, 40, 'buyButtonTexture').setInteractive({ useHandCursor: true });
    this.interactionPanel.add(this.add.text(-50, 40, 'BUY', { fontSize: '16px', fill: '#ffffff' }).setOrigin(0.5));

    this.sellButton = this.add.sprite(50, 40, 'sellButtonTexture').setInteractive({ useHandCursor: true });
    this.interactionPanel.add(this.add.text(50, 40, 'SELL', { fontSize: '16px', fill: '#ffffff' }).setOrigin(0.5));

    this.closeButton = this.add.sprite(125, -90, 'closeButtonTexture').setInteractive({ useHandCursor: true });
    this.interactionPanel.add(this.add.text(125, -90, 'X', { fontSize: '16px', fill: '#ffffff' }).setOrigin(0.5));

    this.interactionPanel.add([this.stockNameDisplay, this.priceDisplay, this.heldSharesDisplay, this.buyButton, this.sellButton, this.closeButton]);
    this.interactionPanel.setVisible(false);

    this.buyButton.on('pointerdown', this.buyStock, this);
    this.sellButton.on('pointerdown', this.sellStock, this);
    this.closeButton.on('pointerdown', this.hideInteractionPanel, this);

    // Game Over Panel
    this.gameOverPanel = this.add.container(this.game.config.width / 2, this.game.config.height / 2);
    this.gameOverPanel.setDepth(200);
    var gameOverBackground = this.add.sprite(0, 0, 'gameOverPanelTexture');
    this.gameOverPanel.add(gameOverBackground);
    this.gameOverText = this.add.text(0, 0, '', { fontSize: '24px', fill: '#ffffff', align: 'center' }).setOrigin(0.5);
    this.gameOverPanel.add(this.gameOverText);
    this.gameOverPanel.setVisible(false);

    // Physics Overlap
    this.physics.add.overlap(this.player, this.stocks, this.openStockPanel, null, this);

    // Market Update Timer
    this.marketUpdateTimer = this.time.addEvent({
        delay: this.marketTickInterval,
        callback: this.updateMarketPrices,
        callbackScope: this,
        loop: true
    });

    // Initial UI update
    this.updateUI();
};

GameScene.prototype.update = function(time, delta) {
    if (this.gameOverPanel.visible) {
        this.player.setVelocity(0);
        return;
    }

    this.player.body.setVelocity(0);

    if (this.cursors.left.isDown) {
        this.player.body.setVelocityX(-this.playerSpeed);
    } else if (this.cursors.right.isDown) {
        this.player.body.setVelocityX(this.playerSpeed);
    }

    if (this.cursors.up.isDown) {
        this.player.body.setVelocityY(-this.playerSpeed);
    } else if (this.cursors.down.isDown) {
        this.player.body.setVelocityY(this.playerSpeed);
    }

    this.updateUI();

    if (this.interactionPanel.visible && this.activeStock) {
        this.stockNameDisplay.setText(this.activeStock.stockName);
        this.priceDisplay.setText('Price: $' + this.activeStock.currentPrice.toFixed(2));
        this.heldSharesDisplay.setText('Your shares: ' + this.playerPortfolio[this.activeStock.stockName]);
    }
};

GameScene.prototype.updateMarketPrices = function() {
    var self = this;
    var priceMin = 1.00;

    this.stocks.children.each(function(stock) {
        var change = (Math.random() * 2 - 1) * stock.volatility * stock.currentPrice;
        stock.currentPrice += change;
        stock.currentPrice = Math.max(stock.currentPrice, priceMin);

        stock.priceText.setText('$' + stock.currentPrice.toFixed(2));
    });
    this.checkWinLose();
};

GameScene.prototype.updateUI = function() {
    this.cashDisplay.setText('Cash: $' + this.playerCash.toFixed(2));

    var totalPortfolioValue = 0;
    var self = this;
    this.stocks.children.each(function(stock) {
        var shares = self.playerPortfolio[stock.stockName] || 0;
        totalPortfolioValue += shares * stock.currentPrice;
    });
    this.portfolioDisplay.setText('Portfolio Value: $' + totalPortfolioValue.toFixed(2));
    this.totalWealth = this.playerCash + totalPortfolioValue;
};

GameScene.prototype.openStockPanel = function(player, stock) {
    if (!this.interactionPanel.visible) {
        this.activeStock = stock;
        this.interactionPanel.setVisible(true);
        this.stockNameDisplay.setText(this.activeStock.stockName);
        this.priceDisplay.setText('Price: $' + this.activeStock.currentPrice.toFixed(2));
        this.heldSharesDisplay.setText('Your shares: ' + this.playerPortfolio[this.activeStock.stockName]);
    }
};

GameScene.prototype.hideInteractionPanel = function() {
    this.interactionPanel.setVisible(false);
    this.activeStock = null;
};

GameScene.prototype.buyStock = function() {
    if (this.activeStock && this.playerCash >= this.activeStock.currentPrice) {
        this.playerCash -= this.activeStock.currentPrice;
        this.playerPortfolio[this.activeStock.stockName]++;
        this.updateUI();
        this.checkWinLose();
    } else if (this.activeStock) {
        // Not enough cash feedback could be added here
    }
};

GameScene.prototype.sellStock = function() {
    if (this.activeStock && this.playerPortfolio[this.activeStock.stockName] > 0) {
        this.playerCash += this.activeStock.currentPrice;
        this.playerPortfolio[this.activeStock.stockName]--;
        this.updateUI();
        this.checkWinLose();
    } else if (this.activeStock) {
        // No shares to sell feedback could be added here
    }
};

GameScene.prototype.checkWinLose = function() {
    // totalWealth is updated in updateUI, which is called every frame and after market updates.
    if (this.totalWealth >= this.targetWealth) {
        this.gameOver(true);
    } else if (this.totalWealth <= this.bankruptcyThreshold && this.playerCash <= 0) {
        this.gameOver(false);
    }
};

GameScene.prototype.gameOver = function(won) {
    if (this.gameOverPanel.visible) return;

    this.physics.pause();
    this.marketUpdateTimer.destroy();
    this.interactionPanel.setVisible(false);

    if (won) {
        this.gameOverText.setText('CONGRATULATIONS!\nYou reached $' + this.targetWealth.toFixed(2) + ' wealth!');
        this.gameOverText.setColor('#00ff00');
    } else {
        this.gameOverText.setText('GAME OVER\nYou went bankrupt!\nTotal Wealth: $' + this.totalWealth.toFixed(2));
        this.gameOverText.setColor('#ff0000');
    }
    this.gameOverPanel.setVisible(true);
};