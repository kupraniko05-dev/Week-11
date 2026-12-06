(() => {
    const canvas = document.getElementById("game");
    const context = canvas.getContext("2d");
    const scoreElement = document.getElementById("score");
    const hpValueElement = document.getElementById("hp-value");
    const hpMaxElement = document.getElementById("hp-max");
    const hpMeterElement = document.getElementById("hp-meter");
    const boostMeter = document.getElementById("boost-meter");
    const boostValue = document.getElementById("boost-value");
    const powerShotsElement = document.getElementById("power-shots");
    const rocketCountElement = document.getElementById("rocket-count");
    const gameover = document.getElementById("gameover");
    const finalScore = document.getElementById("final-score");
    const restartButton = document.getElementById("restart");
    const victory = document.getElementById("victory");
    const replayButton = document.getElementById("replay");
    const creditBalanceElement = document.getElementById("credit-balance");
    const buySkinButton = document.getElementById("buy-skin");
    const skinActionElement = document.getElementById("skin-action");
    const upgradeEngineButton = document.getElementById("upgrade-engine");
    const engineActionElement = document.getElementById("engine-action");
    const engineLevelElement = document.getElementById("engine-level");
    const shopStatus = document.getElementById("shop-status");

    const width = canvas.width;
    const height = canvas.height;
    const keys = new Set();
    const stars = Array.from({ length: 190 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() < 0.08 ? 1.8 + Math.random() * 1.5 : Math.random() * 1.2 + 0.35,
        speed: Math.random() * 24 + 5,
        alpha: Math.random() * 0.65 + 0.2,
        phase: Math.random() * Math.PI * 2,
        twinkle: Math.random() * 1.5 + 0.4,
        color: Math.random() < 0.18 ? "#9fc8ff" : "#f2f7ff"
    }));
    const planets = [
        { name: "MARS", x: 112, y: 145, radius: 32, type: "crater", light: "#ffb17e", base: "#b85443", shade: "#552d47", atmosphere: "#e77563" },
        { name: "VENUS", x: 777, y: 145, radius: 28, type: "cloud", light: "#ffe2a6", base: "#c89a5c", shade: "#705044", atmosphere: "#e7bb78" },
        { name: "SATURN", x: 125, y: 390, radius: 31, type: "ring", light: "#f5d6a0", base: "#bf9a69", shade: "#66516a", atmosphere: "#dbc18a" },
        { name: "JUPITER", x: 754, y: 382, radius: 48, type: "bands", light: "#ffe1bf", base: "#c78368", shade: "#654b69", atmosphere: "#d8a98a" }
    ];

    let player;
    let enemies;
    let bullets;
    let enemyLasers;
    let rocketsInFlight;
    let boss;
    let bossEscorts;
    let finalBossReached;
    let defeatScene;
    let victoryScene;
    let particles;
    let powerShots;
    let rockets;
    let nextRocketScore;
    let nextEscortId;
    let nextBossScore;
    let queuedBosses;
    let powerLaser;
    let score;
    let energy;
    let spawnTimer;
    let shotTimer;
    let elapsed;
    let lastFrame;
    let running;
    let credits = 0;
    let level1RewardGranted = false;
    let hasNebulaSkin = false;
    let shipSkin = "cyan";
    let engineLevel = 0;

    const skinPrice = 350;
    const shipSkins = {
        cyan: { glow: "#48dfff", light: "#b3fff8", mid: "#58dcea", dark: "#567dff", cockpit: "#26a9d2" },
        nebula: { glow: "#cf82ff", light: "#f4d0ff", mid: "#c27cff", dark: "#665cff", cockpit: "#803fb7" }
    };

    function resetGame() {
        keys.clear();
        player = {
            x: width / 2,
            y: height - 79,
            radius: 19,
            hp: 500 + engineLevel * 100,
            maxHp: 500 + engineLevel * 100,
            invulnerable: 0,
            damageCooldown: 0
        };
        enemies = [];
        bullets = [];
        enemyLasers = [];
        rocketsInFlight = [];
        boss = null;
        bossEscorts = [];
        nextEscortId = 1;
        finalBossReached = false;
        defeatScene = null;
        victoryScene = null;
        particles = [];
        score = 0;
        energy = 100;
        powerShots = 0;
        rockets = 4;
        nextRocketScore = 200;
        nextBossScore = 1000;
        queuedBosses = 0;
        powerLaser = null;
        spawnTimer = 0.55;
        shotTimer = 0;
        elapsed = 0;
        running = true;
        canvas.parentElement.classList.remove("defeat-active");
        gameover.hidden = true;
        victory.hidden = true;
        updateHud();
        lastFrame = performance.now();
        requestAnimationFrame(frame);
    }

    function updateHud() {
        scoreElement.textContent = String(score).padStart(4, "0");
        hpValueElement.textContent = player ? player.hp : 500;
        hpMaxElement.textContent = player ? player.maxHp : 500;
        hpMeterElement.style.width = `${player ? (player.hp / player.maxHp) * 100 : 100}%`;
        hpMeterElement.style.background = player && player.hp <= player.maxHp * 0.25
            ? "linear-gradient(90deg, #ff617c, #ff9a79)"
            : "linear-gradient(90deg, #51e4c4, #9affdf)";
        boostMeter.style.width = `${energy}%`;
        boostValue.textContent = `${Math.round(energy)}%`;
        powerShotsElement.textContent = powerShots;
        rocketCountElement.textContent = rockets;
    }

    function updateHangarUI() {
        creditBalanceElement.textContent = credits;
        if (hasNebulaSkin) {
            skinActionElement.textContent = shipSkin === "nebula" ? "საწყისზე" : "აღჭურვა";
            buySkinButton.disabled = false;
        } else {
            skinActionElement.textContent = `${skinPrice} CR`;
            buySkinButton.disabled = credits < skinPrice;
        }

        const engineCost = 500 * (engineLevel + 1);
        engineLevelElement.textContent = `L${engineLevel}`;
        engineActionElement.textContent = engineLevel >= 3 ? "MAX" : `${engineCost} CR`;
        upgradeEngineButton.disabled = engineLevel >= 3 || credits < engineCost;
    }

    function buyOrEquipSkin() {
        if (!hasNebulaSkin) {
            if (credits < skinPrice) {
                shopStatus.textContent = "კრედიტები არ გყოფნის ამ სკინისთვის.";
                return;
            }
            credits -= skinPrice;
            hasNebulaSkin = true;
            shipSkin = "nebula";
            shopStatus.textContent = "ნებულას სკინი შეძენილია და შემდეგ მისიაზე გეცმევა.";
        } else {
            shipSkin = shipSkin === "nebula" ? "cyan" : "nebula";
            shopStatus.textContent = shipSkin === "nebula" ? "ნებულას სკინი აღჭურვილია." : "საწყისი სკინი აღჭურვილია.";
        }
        updateHangarUI();
    }

    function upgradeShip() {
        if (engineLevel >= 3) return;
        const cost = 500 * (engineLevel + 1);
        if (credits < cost) {
            shopStatus.textContent = "კრედიტები არ გყოფნის ძრავის გასაძლიერებლად.";
            return;
        }
        credits -= cost;
        engineLevel += 1;
        shopStatus.textContent = `ძრავა L${engineLevel}-მდე გაძლიერდა: სიჩქარე და მაქსიმალური HP გაიზარდა.`;
        updateHangarUI();
    }

    function spawnEnemy() {
        const size = 17 + Math.random() * 7;
        enemies.push({
            x: 45 + Math.random() * (width - 90),
            y: -35,
            radius: size,
            speed: 105 + Math.random() * 65 + Math.min(elapsed * 1.5, 95),
            drift: (Math.random() - 0.5) * 55,
            phase: Math.random() * Math.PI * 2,
            fireTimer: 1.1 + Math.random() * 1.7,
            color: Math.random() > 0.5 ? "#ff708e" : "#b48aff"
        });
    }

    function burst(x, y, color, count) {
        for (let i = 0; i < count; i += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 35 + Math.random() * 180;
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.35 + Math.random() * 0.45,
                maxLife: 0.8,
                size: 2 + Math.random() * 3,
                color
            });
        }
    }

    function fire() {
        bullets.push({ x: player.x, y: player.y - 25, previousY: player.y - 25, speed: 760, radius: 6 });
    }

    function fireRocket() {
        if (!running || rockets <= 0 || bossEscorts.length === 0) return;
        const target = bossEscorts.reduce((nearest, escort) => {
            if (!nearest) return escort;
            return Math.hypot(escort.x - player.x, escort.y - player.y)
                < Math.hypot(nearest.x - player.x, nearest.y - player.y) ? escort : nearest;
        }, null);
        if (!target) return;

        rockets -= 1;
        rocketsInFlight.push({
            x: player.x,
            y: player.y - 22,
            targetId: target.id,
            speed: 430,
            radius: 6,
            phase: 0
        });
        updateHud();
    }

    function fireEnemyLaser(source, isBoss) {
        const dx = player.x - source.x;
        const dy = player.y - source.y;
        const distance = Math.hypot(dx, dy) || 1;
        const speed = isBoss ? 315 : 255;
        enemyLasers.push({
            x: source.x,
            y: source.y + source.radius * 0.55,
            previousX: source.x,
            previousY: source.y + source.radius * 0.55,
            vx: (dx / distance) * speed,
            vy: (dy / distance) * speed,
            speed,
            radius: isBoss ? 7 : 5,
            color: isBoss ? "#ff668f" : "#ff9c6e"
        });
    }

    function spawnBoss(isFinal) {
        boss = {
            x: width / 2,
            y: -70,
            radius: isFinal ? 64 : 48,
            direction: 1,
            speed: isFinal ? 92 : 125,
            phase: Math.random() * Math.PI * 2,
            fireTimer: isFinal ? 0.9 : 1.5,
            isFinal,
            health: isFinal ? 3 : 1,
            maxHealth: isFinal ? 3 : 1
        };
        bossEscorts = Array.from({ length: 2 }, (_, index) => ({
            id: nextEscortId++,
            x: boss.x + (index === 0 ? -82 : 82),
            y: boss.y + 24,
            radius: 20,
            health: 3,
            maxHealth: 3,
            angle: index === 0 ? 0 : Math.PI,
            phase: index * Math.PI,
            fireTimer: 1.1 + index * 0.6
        }));
    }

    function awardScore(points) {
        const previousScore = score;
        score += points;
        powerShots += Math.floor(score / 50) - Math.floor(previousScore / 50);
        while (score >= nextBossScore) {
            queuedBosses += 1;
            nextBossScore += 1000;
        }
        while (score >= nextRocketScore) {
            rockets = Math.min(12, rockets + 1);
            nextRocketScore += 200;
        }
        updateHud();
        if (score >= 1000 && !finalBossReached) {
            finalBossReached = true;
            boss = null;
            queuedBosses = 0;
            spawnBoss(true);
        } else if (!boss && queuedBosses > 0) {
            queuedBosses -= 1;
            spawnBoss(false);
        }
    }

    function firePowerLaser() {
        if (!running || powerShots <= 0) return;
        powerShots -= 1;
        powerLaser = { x: player.x, timer: 0.32 };
        burst(player.x, player.y - 26, "#ffe18a", 9);

        if (boss && boss.y < player.y && Math.abs(boss.x - player.x) < boss.radius + 22) {
            boss.health -= 1;
            burst(boss.x, boss.y, boss.isFinal ? "#67efff" : "#ffc65e", boss.isFinal ? 20 : 52);
            if (boss.health <= 0) {
                const defeatedBoss = boss;
                boss = null;
                bossEscorts = [];
                rocketsInFlight = [];
                if (defeatedBoss.isFinal) {
                    updateHud();
                    startVictory();
                    return;
                } else {
                    awardScore(100);
                }
            }
        }

        for (let i = enemies.length - 1; i >= 0; i -= 1) {
            const enemy = enemies[i];
            if (enemy.y < player.y - 17 && Math.abs(enemy.x - player.x) < enemy.radius + 18) {
                enemies.splice(i, 1);
                burst(enemy.x, enemy.y, enemy.color, 19);
                awardScore(100);
            }
        }
        updateHud();
    }

    function damagePlayer(amount, isContact) {
        if (isContact && player.damageCooldown > 0) return;
        if (isContact) player.damageCooldown = 0.65;
        player.hp = Math.max(0, player.hp - amount);
        player.invulnerable = 0.16;
        burst(player.x, player.y, "#ff788b", 12);
        updateHud();
        if (player.hp <= 0) endGame();
    }

    function endGame() {
        if (!running || defeatScene) return;
        running = false;
        keys.clear();
        finalScore.textContent = score;
        startDefeat();
    }

    function update(delta) {
        elapsed += delta;
        stars.forEach((star) => {
            star.y += star.speed * delta;
            if (star.y > height) {
                star.y = 0;
                star.x = Math.random() * width;
            }
        });

        const boosting = keys.has("Space") && energy > 0;
        const speed = boosting ? 660 + engineLevel * 90 : 390 + engineLevel * 60;
        if (boosting) {
            energy = Math.max(0, energy - 48 * delta);
        } else {
            energy = Math.min(100, energy + 25 * delta);
        }

        let moveX = 0;
        let moveY = 0;
        if (keys.has("ArrowLeft") || keys.has("KeyA")) moveX -= 1;
        if (keys.has("ArrowRight") || keys.has("KeyD")) moveX += 1;
        if (keys.has("ArrowUp") || keys.has("KeyW")) moveY -= 1;
        if (keys.has("ArrowDown") || keys.has("KeyS")) moveY += 1;
        const magnitude = Math.hypot(moveX, moveY) || 1;
        player.x += (moveX / magnitude) * speed * delta;
        player.y += (moveY / magnitude) * speed * delta;
        player.x = Math.max(25, Math.min(width - 25, player.x));
        player.y = Math.max(45, Math.min(height - 35, player.y));
        player.invulnerable = Math.max(0, player.invulnerable - delta);
        player.damageCooldown = Math.max(0, player.damageCooldown - delta);

        shotTimer -= delta;
        if (keys.has("KeyC") && shotTimer <= 0) {
            fire();
            shotTimer = 0.14;
        }
        if (powerLaser) {
            powerLaser.timer -= delta;
            if (powerLaser.timer <= 0) powerLaser = null;
        }

        spawnTimer -= delta;
        if (spawnTimer <= 0) {
            spawnEnemy();
            spawnTimer = Math.max(0.34, 0.92 - elapsed * 0.006) + Math.random() * 0.27;
        }

        bullets.forEach((bullet) => {
            bullet.previousY = bullet.y;
            bullet.y -= bullet.speed * delta;
        });
        bullets = bullets.filter((bullet) => bullet.y > -12);

        if (boss) {
            boss.y = Math.min(105, boss.y + 95 * delta);
            boss.x += boss.direction * boss.speed * delta;
            const bossEdge = boss.isFinal ? boss.radius * 2 + 5 : 72;
            if (boss.x < bossEdge || boss.x > width - bossEdge) boss.direction *= -1;
            boss.x = Math.max(bossEdge, Math.min(width - bossEdge, boss.x));
            boss.phase += delta * 2;
            boss.fireTimer -= delta;
            if (boss.fireTimer <= 0 && boss.y > 0) {
                fireEnemyLaser(boss, true);
                boss.fireTimer = boss.isFinal ? 0.85 : 1.5;
            }
            bossEscorts.forEach((escort) => {
                escort.phase += delta * 0.9;
                escort.x = boss.x + Math.cos(escort.phase) * (boss.isFinal ? 94 : 78);
                escort.y = boss.y + 26 + Math.sin(escort.phase * 1.35) * 28;
                escort.fireTimer -= delta;
                if (escort.fireTimer <= 0 && escort.y > 0) {
                    fireEnemyLaser(escort, true);
                    escort.fireTimer = 1.7 + Math.random() * 0.6;
                }
            });
            if (Math.hypot(boss.x - player.x, boss.y - player.y) < boss.radius + player.radius) {
                damagePlayer(50, true);
                if (!running) return;
            }
        }

        for (let i = enemies.length - 1; i >= 0; i -= 1) {
            const enemy = enemies[i];
            enemy.y += enemy.speed * delta;
            enemy.x += Math.sin(elapsed * 2 + enemy.phase) * enemy.drift * delta;
            enemy.x = Math.max(enemy.radius, Math.min(width - enemy.radius, enemy.x));
            enemy.fireTimer -= delta;
            if (enemy.fireTimer <= 0 && enemy.y > 10) {
                fireEnemyLaser(enemy, false);
                enemy.fireTimer = 2.2 + Math.random() * 1.3;
            }

            if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < enemy.radius + player.radius) {
                enemies.splice(i, 1);
                if (boosting) {
                    burst(enemy.x, enemy.y, "#62fff0", 26);
                    awardScore(100);
                    continue;
                }
                burst(enemy.x, enemy.y, enemy.color, 16);
                damagePlayer(50, true);
                if (!running) return;
                continue;
            }

            let hit = false;
            for (let j = bullets.length - 1; j >= 0; j -= 1) {
                const bullet = bullets[j];
                const withinLaser = bullet.previousY >= enemy.y - enemy.radius
                    && bullet.y <= enemy.y + enemy.radius;
                if (withinLaser && Math.abs(enemy.x - bullet.x) < enemy.radius + bullet.radius) {
                    bullets.splice(j, 1);
                    hit = true;
                    break;
                }
            }
            if (hit) {
                enemies.splice(i, 1);
                burst(enemy.x, enemy.y, enemy.color, 19);
                awardScore(100);
            } else if (enemy.y > height + enemy.radius) {
                enemies.splice(i, 1);
                damagePlayer(25, true);
                if (!running) return;
            }
        }

        for (let i = rocketsInFlight.length - 1; i >= 0; i -= 1) {
            const rocket = rocketsInFlight[i];
            const target = bossEscorts.find((escort) => escort.id === rocket.targetId);
            if (!target) {
                rocketsInFlight.splice(i, 1);
                continue;
            }

            const dx = target.x - rocket.x;
            const dy = target.y - rocket.y;
            const distance = Math.hypot(dx, dy) || 1;
            const travel = rocket.speed * delta;
            rocket.phase += delta * 18;
            if (distance <= travel + target.radius) {
                rocketsInFlight.splice(i, 1);
                target.health -= 1;
                burst(target.x, target.y, "#ffc66e", 18);
                if (target.health <= 0) {
                    bossEscorts = bossEscorts.filter((escort) => escort.id !== target.id);
                    burst(target.x, target.y, "#ffb94e", 34);
                    awardScore(100);
                }
            } else {
                rocket.x += (dx / distance) * travel;
                rocket.y += (dy / distance) * travel;
            }
        }

        for (let i = enemyLasers.length - 1; i >= 0; i -= 1) {
            const laser = enemyLasers[i];
            laser.previousX = laser.x;
            laser.previousY = laser.y;
            laser.x += laser.vx * delta;
            laser.y += laser.vy * delta;

            const segmentX = laser.x - laser.previousX;
            const segmentY = laser.y - laser.previousY;
            const segmentLength = segmentX * segmentX + segmentY * segmentY;
            const projection = segmentLength === 0 ? 0 : Math.max(0, Math.min(1,
                ((player.x - laser.previousX) * segmentX + (player.y - laser.previousY) * segmentY) / segmentLength
            ));
            const nearestX = laser.previousX + segmentX * projection;
            const nearestY = laser.previousY + segmentY * projection;
            if (Math.hypot(player.x - nearestX, player.y - nearestY) < player.radius + laser.radius) {
                enemyLasers.splice(i, 1);
                burst(laser.x, laser.y, laser.color, 12);
                damagePlayer(10, false);
                if (!running) return;
            } else if (laser.x < -30 || laser.x > width + 30 || laser.y < -30 || laser.y > height + 30) {
                enemyLasers.splice(i, 1);
            }
        }

        particles.forEach((particle) => {
            particle.x += particle.vx * delta;
            particle.y += particle.vy * delta;
            particle.vx *= 0.985;
            particle.vy *= 0.985;
            particle.life -= delta;
        });
        particles = particles.filter((particle) => particle.life > 0);
        updateHud();
    }

    function drawPlayer() {
        if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) return;
        context.save();
        context.translate(player.x, player.y);
        const skin = shipSkins[shipSkin];
        const boosting = keys.has("Space") && energy > 0;
        if (boosting) {
            context.shadowBlur = 30;
            context.shadowColor = skin.glow;
            context.fillStyle = `${skin.glow}88`;
            context.beginPath();
            context.moveTo(-9, 13);
            context.lineTo(0, 54 + Math.random() * 16);
            context.lineTo(9, 13);
            context.closePath();
            context.fill();
        }

        context.shadowBlur = 25;
        context.shadowColor = skin.glow;
        const hull = context.createLinearGradient(-24, -12, 24, 16);
        hull.addColorStop(0, skin.light);
        hull.addColorStop(0.45, skin.mid);
        hull.addColorStop(1, skin.dark);
        context.fillStyle = hull;
        context.beginPath();
        context.moveTo(0, -29);
        context.lineTo(10, -12);
        context.lineTo(30, 5);
        context.lineTo(15, 12);
        context.lineTo(10, 23);
        context.lineTo(0, 17);
        context.lineTo(-10, 23);
        context.lineTo(-15, 12);
        context.lineTo(-30, 5);
        context.lineTo(-10, -12);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;
        context.strokeStyle = skin.light;
        context.lineWidth = 1.5;
        context.stroke();

        context.fillStyle = "#324e91";
        context.beginPath();
        context.moveTo(-21, 5);
        context.lineTo(-12, -3);
        context.lineTo(-9, 10);
        context.lineTo(-17, 11);
        context.closePath();
        context.fill();
        context.beginPath();
        context.moveTo(21, 5);
        context.lineTo(12, -3);
        context.lineTo(9, 10);
        context.lineTo(17, 11);
        context.closePath();
        context.fill();
        context.fillStyle = "#e4ffff";
        context.beginPath();
        context.ellipse(0, -8, 5.5, 11, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = skin.cockpit;
        context.beginPath();
        context.ellipse(0, -8, 2.4, 7, 0, 0, Math.PI * 2);
        context.fill();

        context.strokeStyle = "rgba(234, 255, 255, 0.9)";
        context.lineWidth = 1.3;
        context.beginPath();
        context.moveTo(-13, 4);
        context.lineTo(-5, 11);
        context.moveTo(13, 4);
        context.lineTo(5, 11);
        context.stroke();
        const hpRatio = player.hp / player.maxHp;
        context.textAlign = "center";
        context.font = "700 9px sans-serif";
        context.fillStyle = "#e8fbff";
        context.fillText(`HP ${player.hp}`, 0, -43);
        context.fillStyle = "rgba(151, 185, 210, 0.35)";
        context.fillRect(-24, -38, 48, 3);
        context.fillStyle = hpRatio <= 0.25 ? "#ff7089" : "#79f3d9";
        context.fillRect(-24, -38, 48 * hpRatio, 3);
        context.restore();
    }

    function drawBoss() {
        const color = boss.isFinal ? "#45e8ff" : "#ff587c";
        const highlight = boss.isFinal ? "#b9fbff" : "#ffb2c4";
        context.save();
        context.translate(boss.x, boss.y);
        context.rotate(Math.sin(boss.phase * 0.4) * 0.035);
        context.shadowBlur = boss.isFinal ? 38 : 28;
        context.shadowColor = color;
        context.fillStyle = color;
        context.beginPath();
        context.moveTo(0, -boss.radius);
        context.lineTo(boss.radius * 0.35, -boss.radius * 0.48);
        context.lineTo(boss.radius * 1.28, -boss.radius * 0.12);
        context.lineTo(boss.radius * 0.82, boss.radius * 0.38);
        context.lineTo(boss.radius * 0.44, boss.radius * 0.67);
        context.lineTo(0, boss.radius * 0.48);
        context.lineTo(-boss.radius * 0.44, boss.radius * 0.67);
        context.lineTo(-boss.radius * 0.82, boss.radius * 0.38);
        context.lineTo(-boss.radius * 1.28, -boss.radius * 0.12);
        context.lineTo(-boss.radius * 0.35, -boss.radius * 0.48);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;
        context.strokeStyle = highlight;
        context.lineWidth = 2;
        context.stroke();

        context.strokeStyle = boss.isFinal ? "rgba(133, 250, 255, 0.8)" : "rgba(255, 190, 210, 0.75)";
        context.lineWidth = 2;
        context.beginPath();
        context.ellipse(0, 0, boss.radius * 0.94, boss.radius * 0.31, 0, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = boss.isFinal ? "#eaffff" : "#ffe8f0";
        context.beginPath();
        context.ellipse(0, -3, 13, 18, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = boss.isFinal ? "#087eae" : "#6e285a";
        context.beginPath();
        context.ellipse(0, -3, 7, 11, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#eaffff";
        context.beginPath();
        context.arc(-2, -6, 2, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = highlight;
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(-boss.radius * 0.55, -boss.radius * 0.48);
        context.lineTo(-boss.radius * 0.78, -boss.radius * 0.7 + Math.sin(boss.phase) * 5);
        context.moveTo(boss.radius * 0.55, -boss.radius * 0.48);
        context.lineTo(boss.radius * 0.78, -boss.radius * 0.7 - Math.sin(boss.phase) * 5);
        context.stroke();
        context.restore();

        context.textAlign = "center";
        context.font = "700 12px sans-serif";
        context.fillStyle = highlight;
        context.fillText(boss.isFinal ? "FINAL BOSS // 3000" : "B O S S", boss.x, boss.y - boss.radius - 19);
        context.fillStyle = "rgba(170, 205, 230, 0.24)";
        context.fillRect(boss.x - 45, boss.y + boss.radius + 9, 90, 5);
        context.fillStyle = color;
        context.fillRect(boss.x - 45, boss.y + boss.radius + 9, 90 * (boss.health / boss.maxHealth), 5);
    }

    function drawEnemy(enemy) {
        context.save();
        context.translate(enemy.x, enemy.y);
        context.rotate(Math.PI);
        context.shadowBlur = 17;
        context.shadowColor = enemy.color;
        context.fillStyle = enemy.color;
        context.beginPath();
        context.moveTo(0, -enemy.radius);
        context.lineTo(enemy.radius * 0.36, -enemy.radius * 0.54);
        context.lineTo(enemy.radius * 1.3, 0);
        context.lineTo(enemy.radius * 0.7, enemy.radius * 0.35);
        context.lineTo(enemy.radius * 0.42, enemy.radius * 0.83);
        context.lineTo(0, enemy.radius * 0.62);
        context.lineTo(-enemy.radius * 0.42, enemy.radius * 0.83);
        context.lineTo(-enemy.radius * 0.7, enemy.radius * 0.35);
        context.lineTo(-enemy.radius * 1.3, 0);
        context.lineTo(-enemy.radius * 0.36, -enemy.radius * 0.54);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;
        context.strokeStyle = "rgba(242, 247, 255, 0.8)";
        context.lineWidth = 1.4;
        context.stroke();
        context.fillStyle = "rgba(13, 24, 53, 0.9)";
        context.beginPath();
        context.ellipse(0, 0, enemy.radius * 0.3, enemy.radius * 0.48, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = enemy.color;
        context.lineWidth = 1.5;
        context.beginPath();
        context.ellipse(0, 0, enemy.radius * 0.73, enemy.radius * 0.2, 0, 0, Math.PI * 2);
        context.stroke();
        context.shadowBlur = 12;
        context.shadowColor = enemy.color;
        context.fillStyle = "#f4ffff";
        context.beginPath();
        context.arc(0, 0, enemy.radius * 0.13, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = enemy.color;
        context.fillRect(-enemy.radius * 0.13, enemy.radius * 0.44, enemy.radius * 0.26, enemy.radius * 0.38);
        context.restore();
    }

    function drawEscort(escort) {
        context.save();
        context.translate(escort.x, escort.y);
        context.rotate(Math.PI + Math.sin(escort.phase) * 0.06);
        context.shadowBlur = 22;
        context.shadowColor = "#b786ff";
        context.fillStyle = "#b786ff";
        context.beginPath();
        context.moveTo(0, -escort.radius);
        context.lineTo(escort.radius * 0.45, -escort.radius * 0.48);
        context.lineTo(escort.radius * 1.45, 0);
        context.lineTo(escort.radius * 0.55, escort.radius * 0.38);
        context.lineTo(escort.radius * 0.28, escort.radius * 0.88);
        context.lineTo(0, escort.radius * 0.66);
        context.lineTo(-escort.radius * 0.28, escort.radius * 0.88);
        context.lineTo(-escort.radius * 0.55, escort.radius * 0.38);
        context.lineTo(-escort.radius * 1.45, 0);
        context.lineTo(-escort.radius * 0.45, -escort.radius * 0.48);
        context.closePath();
        context.fill();
        context.shadowBlur = 0;
        context.strokeStyle = "#e9d8ff";
        context.lineWidth = 1.5;
        context.stroke();
        context.fillStyle = "#24194a";
        context.beginPath();
        context.ellipse(0, 0, escort.radius * 0.28, escort.radius * 0.43, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#f4eaff";
        context.shadowBlur = 10;
        context.shadowColor = "#e4caff";
        context.beginPath();
        context.arc(0, 0, 4, 0, Math.PI * 2);
        context.fill();
        context.restore();

        context.fillStyle = "rgba(216, 193, 255, 0.32)";
        context.fillRect(escort.x - 12, escort.y - escort.radius - 9, 24, 3);
        context.fillStyle = "#d9b8ff";
        context.fillRect(escort.x - 12, escort.y - escort.radius - 9, 24 * (escort.health / escort.maxHealth), 3);
    }

    function drawRockets() {
        rocketsInFlight.forEach((rocket) => {
            const target = bossEscorts.find((escort) => escort.id === rocket.targetId);
            if (!target) return;
            const angle = Math.atan2(target.y - rocket.y, target.x - rocket.x);
            context.save();
            context.translate(rocket.x, rocket.y);
            context.rotate(angle + Math.PI / 2);
            context.shadowBlur = 18;
            context.shadowColor = "#ffc66e";
            context.fillStyle = "#ffb94e";
            context.beginPath();
            context.moveTo(0, -12);
            context.lineTo(5, 2);
            context.lineTo(3, 9);
            context.lineTo(0, 6);
            context.lineTo(-3, 9);
            context.lineTo(-5, 2);
            context.closePath();
            context.fill();
            context.fillStyle = "#fff2c7";
            context.fillRect(-1.5, -8, 3, 11);
            context.fillStyle = "rgba(255, 132, 76, 0.8)";
            context.beginPath();
            context.moveTo(-2, 8);
            context.lineTo(0, 18 + Math.sin(rocket.phase) * 3);
            context.lineTo(2, 8);
            context.closePath();
            context.fill();
            context.restore();
        });
    }

    function drawEnemyLasers() {
        enemyLasers.forEach((laser) => {
            context.save();
            context.translate(laser.x, laser.y);
            context.rotate(Math.atan2(laser.vy, laser.vx) - Math.PI / 2);
            context.lineCap = "round";
            context.shadowBlur = 18;
            context.shadowColor = laser.color;
            context.strokeStyle = laser.color;
            context.lineWidth = 7;
            context.beginPath();
            context.moveTo(0, -13);
            context.lineTo(0, 13);
            context.stroke();
            context.shadowBlur = 8;
            context.strokeStyle = "#fff4e8";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(0, -10);
            context.lineTo(0, 10);
            context.stroke();
            context.restore();
        });
    }

    function drawCinematicShip(x, y, scale) {
        context.save();
        context.translate(x, y);
        context.rotate(Math.sin(victoryScene.time * 0.6) * 0.035);
        context.scale(scale, scale);
        context.shadowBlur = 30;
        context.shadowColor = "#62f2ff";
        context.fillStyle = "rgba(86, 242, 255, 0.7)";
        context.beginPath();
        context.moveTo(-7, 11);
        context.lineTo(0, 44);
        context.lineTo(7, 11);
        context.closePath();
        context.fill();
        context.fillStyle = "#75efff";
        context.beginPath();
        context.moveTo(0, -29);
        context.lineTo(10, -12);
        context.lineTo(30, 5);
        context.lineTo(15, 12);
        context.lineTo(10, 23);
        context.lineTo(0, 17);
        context.lineTo(-10, 23);
        context.lineTo(-15, 12);
        context.lineTo(-30, 5);
        context.lineTo(-10, -12);
        context.closePath();
        context.fill();
        context.strokeStyle = "#d2ffff";
        context.lineWidth = 1.5;
        context.stroke();
        context.shadowBlur = 0;
        context.fillStyle = "#ecffff";
        context.beginPath();
        context.ellipse(0, -8, 5.5, 11, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#248bac";
        context.beginPath();
        context.ellipse(0, -8, 2.4, 7, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
    }

    function drawCapturedCrewMember(x, y, scale, suit, time) {
        context.save();
        context.translate(x, y + Math.sin(time * 2.4 + x) * 2);
        context.scale(scale, scale);
        context.lineCap = "round";

        context.strokeStyle = suit;
        context.lineWidth = 6;
        context.beginPath();
        context.moveTo(-7, 7);
        context.lineTo(-15, -4);
        context.lineTo(-19, -15);
        context.moveTo(7, 7);
        context.lineTo(15, -4);
        context.lineTo(19, -15);
        context.moveTo(-5, 24);
        context.lineTo(-8, 39);
        context.moveTo(5, 24);
        context.lineTo(8, 39);
        context.stroke();

        context.fillStyle = suit;
        context.beginPath();
        context.roundRect(-11, 3, 22, 26, 7);
        context.fill();
        context.fillStyle = "#d8efff";
        context.beginPath();
        context.arc(0, -8, 12, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#66e7ff";
        context.beginPath();
        context.ellipse(0, -8, 8, 5, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "rgba(255,255,255,0.65)";
        context.beginPath();
        context.ellipse(-2, -10, 2.5, 1.2, -0.3, 0, Math.PI * 2);
        context.fill();
        context.restore();
    }

    function drawAlienGuard(x, y, scale, time) {
        context.save();
        context.translate(x, y + Math.sin(time * 1.6 + x) * 2);
        context.scale(scale, scale);
        context.lineCap = "round";
        context.shadowBlur = 18;
        context.shadowColor = "#8bff89";

        context.strokeStyle = "#719875";
        context.lineWidth = 7;
        context.beginPath();
        context.moveTo(-7, 19);
        context.lineTo(-11, 39);
        context.moveTo(7, 19);
        context.lineTo(11, 39);
        context.moveTo(-12, -1);
        context.lineTo(-22, 12);
        context.lineTo(-17, 24);
        context.moveTo(12, -1);
        context.lineTo(22, 12);
        context.lineTo(17, 24);
        context.stroke();

        context.fillStyle = "#477a67";
        context.beginPath();
        context.ellipse(0, 13, 14, 20, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#8dcf87";
        context.beginPath();
        context.ellipse(0, -14, 20, 23, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "#a9e99a";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(-7, -32);
        context.lineTo(-12, -43);
        context.moveTo(7, -32);
        context.lineTo(12, -43);
        context.stroke();
        context.fillStyle = "#ff557f";
        context.beginPath();
        context.ellipse(-8, -15, 5, 7, -0.25, 0, Math.PI * 2);
        context.ellipse(8, -15, 5, 7, 0.25, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#f4fff0";
        context.beginPath();
        context.arc(-8, -16, 1.5, 0, Math.PI * 2);
        context.arc(8, -16, 1.5, 0, Math.PI * 2);
        context.fill();
        context.restore();
    }

    function drawDefeatScene(time) {
        const sky = context.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, "#070a1b");
        sky.addColorStop(0.58, "#211b3c");
        sky.addColorStop(1, "#59384f");
        context.fillStyle = sky;
        context.fillRect(0, 0, width, height);

        stars.forEach((star) => {
            context.globalAlpha = star.alpha * (0.65 + Math.sin(time * star.twinkle + star.phase) * 0.35);
            context.fillStyle = star.color;
            context.beginPath();
            context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            context.fill();
        });
        context.globalAlpha = 1;

        context.save();
        context.shadowBlur = 30;
        context.shadowColor = "#a64f91";
        context.fillStyle = "#31264e";
        context.beginPath();
        context.arc(720, 210, 110, 0, Math.PI * 2);
        context.fill();
        context.restore();

        const ground = context.createLinearGradient(0, 420, 0, height);
        ground.addColorStop(0, "#332b48");
        ground.addColorStop(1, "#100f20");
        context.fillStyle = ground;
        context.beginPath();
        context.moveTo(0, 451);
        context.lineTo(142, 428);
        context.lineTo(285, 449);
        context.lineTo(441, 421);
        context.lineTo(618, 447);
        context.lineTo(766, 425);
        context.lineTo(width, 447);
        context.lineTo(width, height);
        context.lineTo(0, height);
        context.closePath();
        context.fill();

        context.save();
        context.translate(126, 452);
        context.rotate(-0.65);
        context.shadowBlur = 18;
        context.shadowColor = "#55eaff";
        context.fillStyle = "#62738c";
        context.beginPath();
        context.moveTo(0, -26);
        context.lineTo(9, -6);
        context.lineTo(31, 8);
        context.lineTo(13, 11);
        context.lineTo(7, 24);
        context.lineTo(0, 17);
        context.lineTo(-10, 22);
        context.lineTo(-14, 10);
        context.lineTo(-31, 2);
        context.lineTo(-10, -8);
        context.closePath();
        context.fill();
        context.shadowColor = "#ff9d55";
        context.fillStyle = "#ffac63";
        context.beginPath();
        context.moveTo(-8, 15);
        context.lineTo(0, 40 + Math.sin(time * 9) * 4);
        context.lineTo(8, 15);
        context.closePath();
        context.fill();
        context.restore();

        const abducting = Math.min(1, time / 3.4);
        const crewY = 438 - abducting * 75;
        const beam = context.createLinearGradient(0, 105, 0, 443);
        beam.addColorStop(0, "rgba(146,255,167,0.03)");
        beam.addColorStop(0.72, `rgba(111,255,162,${0.1 + Math.sin(time * 4) * 0.035})`);
        beam.addColorStop(1, "rgba(124,255,190,0.34)");
        context.fillStyle = beam;
        context.beginPath();
        context.moveTo(423, 105);
        context.lineTo(477, 105);
        context.lineTo(596, 444);
        context.lineTo(304, 444);
        context.closePath();
        context.fill();

        const saucerY = 84 + Math.sin(time * 1.2) * 5;
        context.save();
        context.shadowBlur = 26;
        context.shadowColor = "#9effa6";
        context.fillStyle = "#8297a5";
        context.beginPath();
        context.ellipse(width / 2, saucerY + 10, 78, 20, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#c6d9cd";
        context.beginPath();
        context.ellipse(width / 2, saucerY + 2, 48, 14, 0, Math.PI, Math.PI * 2);
        context.fill();
        context.fillStyle = "#b5ff92";
        for (let light = -2; light <= 2; light += 1) {
            context.beginPath();
            context.arc(width / 2 + light * 25, saucerY + 12, 3, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();

        const cageProgress = Math.max(0, Math.min(1, (time - 2.2) / 1.4));
        if (cageProgress > 0) {
            context.save();
            context.globalAlpha = cageProgress;
            context.shadowBlur = 16;
            context.shadowColor = "#8dffbb";
            context.strokeStyle = "rgba(169,255,205,0.9)";
            context.lineWidth = 2;
            context.strokeRect(304, 294, 292, 143);
            context.fillStyle = "rgba(123,255,178,0.07)";
            context.fillRect(304, 294, 292, 143);
            for (let bar = 1; bar <= 5; bar += 1) {
                const x = 304 + (292 * bar) / 6;
                context.beginPath();
                context.moveTo(x, 294);
                context.lineTo(x, 437);
                context.stroke();
            }
            context.restore();
        }

        drawCapturedCrewMember(365, crewY, 0.82, "#5287b7", time);
        drawCapturedCrewMember(450, crewY - 5, 0.86, "#b88b61", time);
        drawCapturedCrewMember(535, crewY, 0.82, "#655eaa", time);
        drawAlienGuard(244, 439, 1.12, time);
        drawAlienGuard(654, 439, 1.12, time + 1);
        if (time > 3.4) drawAlienGuard(604, 439, 0.82, time + 2);

        context.textAlign = "center";
        context.font = "700 12px sans-serif";
        context.fillStyle = "#b6ffd2";
        context.shadowBlur = 12;
        context.shadowColor = "#78ffad";
        context.fillText("უცხოპლანეტელების პლანეტა", width / 2, 34);
        context.shadowBlur = 0;
        if (time > 3.2) {
            context.font = "600 15px sans-serif";
            context.fillStyle = "#e7f5ff";
            context.fillText("ეკიპაჟი დატყვევებულია", width / 2, height - 23);
        }
        context.textAlign = "left";
    }

    function startDefeat() {
        defeatScene = { time: 0, lastFrame: performance.now() };
        canvas.parentElement.classList.add("defeat-active");
        requestAnimationFrame(defeatFrame);
    }

    function defeatFrame(timestamp) {
        if (!defeatScene) return;
        const delta = Math.min((timestamp - defeatScene.lastFrame) / 1000, 0.04);
        defeatScene.lastFrame = timestamp;
        defeatScene.time += delta;
        drawDefeatScene(defeatScene.time);
        if (defeatScene.time < 7) {
            requestAnimationFrame(defeatFrame);
        } else {
            defeatScene = null;
            gameover.hidden = false;
            restartButton.focus();
        }
    }

    function drawPlanets() {
        planets.forEach((planet) => {
            const y = planet.y + Math.sin(elapsed * 0.12 + planet.x) * 2;
            context.save();
            context.globalAlpha = 0.78;

            if (planet.type === "ring") {
                context.strokeStyle = "rgba(227, 203, 160, 0.58)";
                context.lineWidth = 5;
                context.beginPath();
                context.ellipse(planet.x, y + 3, planet.radius * 1.65, planet.radius * 0.43, -0.18, 0, Math.PI * 2);
                context.stroke();
            }

            context.shadowBlur = 20;
            context.shadowColor = planet.atmosphere;
            const globe = context.createRadialGradient(
                planet.x - planet.radius * 0.36,
                y - planet.radius * 0.42,
                planet.radius * 0.04,
                planet.x,
                y,
                planet.radius * 1.25
            );
            globe.addColorStop(0, planet.light);
            globe.addColorStop(0.58, planet.base);
            globe.addColorStop(1, planet.shade);
            context.fillStyle = globe;
            context.beginPath();
            context.arc(planet.x, y, planet.radius, 0, Math.PI * 2);
            context.fill();
            context.clip();
            context.shadowBlur = 0;

            if (planet.type === "bands" || planet.type === "cloud" || planet.type === "ring") {
                for (let stripe = -2; stripe <= 2; stripe += 1) {
                    context.fillStyle = stripe % 2 === 0
                        ? "rgba(255, 226, 190, 0.20)"
                        : "rgba(68, 43, 62, 0.16)";
                    context.fillRect(
                        planet.x - planet.radius,
                        y + stripe * planet.radius * 0.31,
                        planet.radius * 2,
                        planet.radius * (planet.type === "cloud" ? 0.08 : 0.17)
                    );
                }
                if (planet.type === "cloud") {
                    context.strokeStyle = "rgba(255, 244, 211, 0.32)";
                    context.lineWidth = 2;
                    context.beginPath();
                    context.ellipse(planet.x, y, planet.radius * 0.8, planet.radius * 0.28, 0.16, Math.PI, Math.PI * 2);
                    context.stroke();
                }
            }

            if (planet.type === "crater" || planet.type === "ring") {
                const craterPoints = [
                    [-0.38, -0.12, 0.15],
                    [0.22, -0.34, 0.11],
                    [0.39, 0.23, 0.18],
                    [-0.14, 0.42, 0.1]
                ];
                craterPoints.forEach(([offsetX, offsetY, radius]) => {
                    context.fillStyle = "rgba(53, 38, 55, 0.28)";
                    context.beginPath();
                    context.arc(planet.x + planet.radius * offsetX, y + planet.radius * offsetY, planet.radius * radius, 0, Math.PI * 2);
                    context.fill();
                    context.strokeStyle = "rgba(255, 218, 180, 0.18)";
                    context.lineWidth = 1;
                    context.stroke();
                });
            }
            context.restore();

            context.strokeStyle = `${planet.atmosphere}88`;
            context.lineWidth = 1;
            context.beginPath();
            context.arc(planet.x, y, planet.radius + 2, Math.PI * 1.08, Math.PI * 1.86);
            context.stroke();
            if (planet.type === "ring") {
                context.strokeStyle = "rgba(227, 203, 160, 0.66)";
                context.lineWidth = 2;
                context.beginPath();
                context.ellipse(planet.x, y + 3, planet.radius * 1.65, planet.radius * 0.43, -0.18, Math.PI, Math.PI * 2);
                context.stroke();
            }

            context.globalAlpha = 0.58;
            context.fillStyle = "#b9d1ef";
            context.font = "700 7px monospace";
            context.textAlign = planet.x > width / 2 ? "right" : "left";
            context.fillText(
                planet.name,
                planet.x + (planet.x > width / 2 ? -planet.radius - 6 : planet.radius + 6),
                y + planet.radius + 8
            );
            context.restore();
        });
    }

    function drawVictoryScene(time) {
        const sky = context.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, "#030713");
        sky.addColorStop(0.65, "#101c3a");
        sky.addColorStop(1, "#304a7b");
        context.fillStyle = sky;
        context.fillRect(0, 0, width, height);

        stars.forEach((star) => {
            star.y += star.speed * 0.22;
            if (star.y > height) star.y = 0;
            context.globalAlpha = star.alpha * (0.65 + Math.sin(time * star.twinkle + star.phase) * 0.35);
            context.fillStyle = star.color;
            context.beginPath();
            context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            context.fill();
        });
        context.globalAlpha = 1;

        const earthX = width / 2;
        const earthY = height + 165 - Math.min(time, 8) * 30;
        const earthRadius = 238;
        context.save();
        context.shadowBlur = 42;
        context.shadowColor = "#4aafff";
        context.fillStyle = "#1b9de3";
        context.beginPath();
        context.arc(earthX, earthY, earthRadius, 0, Math.PI * 2);
        context.fill();
        context.clip();

        const ocean = context.createLinearGradient(earthX - 160, earthY - 240, earthX + 190, earthY + 200);
        ocean.addColorStop(0, "#5de1ff");
        ocean.addColorStop(0.5, "#147ac4");
        ocean.addColorStop(1, "#122a70");
        context.fillStyle = ocean;
        context.fillRect(earthX - earthRadius, earthY - earthRadius, earthRadius * 2, earthRadius * 2);

        context.fillStyle = "#43c9a2";
        context.beginPath();
        context.moveTo(earthX - 186, earthY - 70);
        context.lineTo(earthX - 130, earthY - 126);
        context.lineTo(earthX - 74, earthY - 117);
        context.lineTo(earthX - 45, earthY - 72);
        context.lineTo(earthX - 81, earthY - 35);
        context.lineTo(earthX - 105, earthY + 24);
        context.lineTo(earthX - 166, earthY + 6);
        context.closePath();
        context.fill();
        context.beginPath();
        context.moveTo(earthX + 11, earthY - 132);
        context.lineTo(earthX + 88, earthY - 151);
        context.lineTo(earthX + 150, earthY - 106);
        context.lineTo(earthX + 139, earthY - 54);
        context.lineTo(earthX + 74, earthY - 24);
        context.lineTo(earthX + 43, earthY + 32);
        context.lineTo(earthX + 2, earthY - 11);
        context.closePath();
        context.fill();
        context.restore();

        context.strokeStyle = "rgba(124, 224, 255, 0.85)";
        context.lineWidth = 3;
        context.beginPath();
        context.arc(earthX, earthY, earthRadius + 2, Math.PI * 1.08, Math.PI * 1.92);
        context.stroke();
        context.strokeStyle = "rgba(110, 233, 255, 0.4)";
        context.lineWidth = 1;
        context.beginPath();
        context.ellipse(earthX, earthY + 4, earthRadius + 35, 44, -0.08, Math.PI, Math.PI * 2);
        context.stroke();

        const shipY = 62 + Math.min(time, 8) * 31;
        const shipX = earthX + Math.sin(time * 0.55) * 72;
        drawCinematicShip(shipX, shipY, 1 + Math.min(time, 8) * 0.035);

        context.textAlign = "left";
        context.font = "700 11px sans-serif";
        context.fillStyle = "#8ff6ff";
        context.fillText("YEAR 3000  //  RETURN VECTOR LOCKED", 25, 34);
        context.font = "600 10px sans-serif";
        context.fillStyle = "rgba(210, 234, 255, 0.8)";
        context.fillText("EARTH  //  HOME", width - 146, height - 27);
        context.strokeStyle = "rgba(124, 224, 255, 0.35)";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(width - 158, height - 31);
        context.lineTo(width - 175, height - 31);
        context.lineTo(width - 190, earthY - earthRadius + 16);
        context.stroke();
    }

    function startVictory() {
        running = false;
        keys.clear();
        if (!level1RewardGranted) {
            credits += score;
            level1RewardGranted = true;
        }
        shopStatus.textContent = "შეძენილი გაუმჯობესებები შემდეგ გაფრენაზე ამოქმედდება.";
        updateHangarUI();
        victoryScene = { time: 0, lastFrame: performance.now() };
        requestAnimationFrame(victoryFrame);
    }

    function victoryFrame(timestamp) {
        if (!victoryScene) return;
        const delta = Math.min((timestamp - victoryScene.lastFrame) / 1000, 0.04);
        victoryScene.lastFrame = timestamp;
        victoryScene.time += delta;
        drawVictoryScene(victoryScene.time);
        if (victoryScene.time < 8) {
            requestAnimationFrame(victoryFrame);
        } else {
            victory.hidden = false;
            replayButton.focus();
        }
    }

    function draw() {
        const background = context.createLinearGradient(0, 0, 0, height);
        background.addColorStop(0, "#0b1124");
        background.addColorStop(1, "#10152d");
        context.fillStyle = background;
        context.fillRect(0, 0, width, height);

        const glow = context.createRadialGradient(width * 0.5, height * 0.55, 10, width * 0.5, height * 0.55, 390);
        glow.addColorStop(0, "rgba(61, 65, 133, 0.17)");
        glow.addColorStop(1, "rgba(61, 65, 133, 0)");
        context.fillStyle = glow;
        context.fillRect(0, 0, width, height);

        context.strokeStyle = "rgba(135, 152, 205, 0.045)";
        context.lineWidth = 1;
        for (let x = 0; x < width; x += 50) {
            context.beginPath();
            context.moveTo(x, 0);
            context.lineTo(x, height);
            context.stroke();
        }
        for (let y = 0; y < height; y += 50) {
            context.beginPath();
            context.moveTo(0, y);
            context.lineTo(width, y);
            context.stroke();
        }

        drawPlanets();
        stars.forEach((star) => {
            context.globalAlpha = star.alpha * (0.65 + Math.sin(elapsed * star.twinkle + star.phase) * 0.35);
            context.fillStyle = star.color;
            context.beginPath();
            context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            context.fill();
        });
        context.globalAlpha = 1;

        if (powerLaser) {
            context.save();
            context.globalAlpha = Math.min(1, powerLaser.timer / 0.12);
            context.shadowBlur = 28;
            context.shadowColor = "#ffe18a";
            context.fillStyle = "rgba(255, 211, 105, 0.28)";
            context.fillRect(powerLaser.x - 19, 0, 38, player.y - 17);
            context.fillStyle = "#fff4c4";
            context.fillRect(powerLaser.x - 5, 0, 10, player.y - 17);
            context.restore();
        }

        bullets.forEach((bullet) => {
            context.save();
            context.shadowBlur = 18;
            context.shadowColor = "#56fff0";
            context.fillStyle = "#effffb";
            context.beginPath();
            context.roundRect(bullet.x - 3, bullet.y - 13, 6, 22, 3);
            context.fill();
            context.fillStyle = "rgba(84, 230, 209, 0.55)";
            context.fillRect(bullet.x - 1, bullet.y + 6, 2, 8);
            context.restore();
        });
        if (boss) drawBoss();
        bossEscorts.forEach(drawEscort);
        enemies.forEach(drawEnemy);
        drawEnemyLasers();
        particles.forEach((particle) => {
            context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
            context.fillStyle = particle.color;
            context.beginPath();
            context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            context.fill();
        });
        context.globalAlpha = 1;
        drawRockets();
        drawPlayer();
    }

    function frame(timestamp) {
        if (!running) return;
        const delta = Math.min((timestamp - lastFrame) / 1000, 0.04);
        lastFrame = timestamp;
        update(delta);
        draw();
        if (running) requestAnimationFrame(frame);
    }

    window.addEventListener("keydown", (event) => {
        const code = event.code;
        if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(code)) {
            event.preventDefault();
        }
        if (code === "KeyX" && !event.repeat) firePowerLaser();
        if (code === "KeyN" && !event.repeat) fireRocket();
        if (code === "KeyC" && !event.repeat && running) {
            fire();
            shotTimer = 0.14;
        }
        keys.add(code);
    });

    window.addEventListener("keyup", (event) => {
        keys.delete(event.code);
    });

    window.addEventListener("blur", () => keys.clear());
    restartButton.addEventListener("click", resetGame);
    replayButton.addEventListener("click", resetGame);
    buySkinButton.addEventListener("click", buyOrEquipSkin);
    upgradeEngineButton.addEventListener("click", upgradeShip);
    resetGame();
})();
