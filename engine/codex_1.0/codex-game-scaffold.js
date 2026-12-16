/**
 * Codex 1.0 — File 3/6: 2D Canvas Arcade & 3D Interactive Game Scaffold
 * Membangun game lengkap dengan partikel, WebAudio SFX, kontrol mobile/PC, & highscore.
 */

const CodexGameScaffold = (() => {
  'use strict';

  function buildSpaceShooter(spec) {
    return CodexUIComposer.wrapDocument({
      title: spec.title,
      palette: spec.palette,
      extraCss: `
        canvas { width: 100%; height: auto; background: #030712; border-radius: 12px; border: 1px solid var(--border); touch-action: none; }
        .hud { display: flex; justify-content: space-between; font-weight: 700; font-size: 14px; }
      `,
      bodyHtml: `
        <div class="codex-shell" style="max-width:440px;">
          <div class="codex-header">
            <span class="codex-title">${CodexUIComposer.esc(spec.title)}</span>
            <span class="codex-badge">Codex 1.0 Arcade</span>
          </div>
          <div class="hud">
            <span>Skor: <strong id="sc">0</strong></span>
            <span>Shield: <strong id="hp">100%</strong></span>
            <span>Rekor: <strong id="hi">0</strong></span>
          </div>
          <canvas id="cv" width="380" height="440"></canvas>
          <div class="grid-2">
            <button class="btn btn-ghost" onpointerdown="ship.vx=-5" onpointerup="ship.vx=0">◀ Kiri</button>
            <button class="btn btn-ghost" onpointerdown="ship.vx=5" onpointerup="ship.vx=0">Kanan ▶</button>
          </div>
        </div>
      `,
      scriptCode: `
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        let score = 0, hp = 100, hi = Number(localStorage.getItem('codex_shooter_hi') || 0);
        document.getElementById('hi').textContent = hi;
        const ship = { x: 175, y: 390, w: 30, h: 26, vx: 0 };
        let bullets = [], enemies = [], particles = [], frame = 0;

        function sfx(freq, dur = 0.06) {
          try {
            const ac = new (window.AudioContext || window.webkitAudioContext)();
            const o = ac.createOscillator(), g = ac.createGain();
            o.frequency.value = freq; g.gain.value = 0.08;
            o.connect(g); g.connect(ac.destination);
            o.start(); o.stop(ac.currentTime + dur);
          } catch (_) {}
        }

        window.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowLeft' || e.key === 'a') ship.vx = -5;
          if (e.key === 'ArrowRight' || e.key === 'd') ship.vx = 5;
        });
        window.addEventListener('keyup', (e) => {
          if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) ship.vx = 0;
        });
        cv.addEventListener('pointermove', (e) => {
          if (e.buttons || e.pointerType === 'touch') {
            const r = cv.getBoundingClientRect();
            ship.x = Math.max(0, Math.min(cv.width - ship.w, (e.clientX - r.left) * (cv.width / r.width) - ship.w / 2));
          }
        });

        function boom(x, y, col) {
          for (let i = 0; i < 10; i++) {
            particles.push({ x, y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 22, col });
          }
        }

        function loop() {
          frame++;
          ctx.fillStyle = '#030712';
          ctx.fillRect(0, 0, cv.width, cv.height);

          ship.x = Math.max(0, Math.min(cv.width - ship.w, ship.x + ship.vx));
          if (frame % 14 === 0) {
            bullets.push({ x: ship.x + ship.w / 2 - 2, y: ship.y - 6, vy: -7 });
            sfx(680, 0.03);
          }
          if (frame % 38 === 0) {
            enemies.push({ x: Math.random() * (cv.width - 28), y: -26, s: 26, vy: 2 + Math.min(3, score / 250) });
          }

          // Kapal Pemain
          ctx.fillStyle = '${spec.palette.accent}';
          ctx.beginPath();
          ctx.moveTo(ship.x + ship.w / 2, ship.y);
          ctx.lineTo(ship.x + ship.w, ship.y + ship.h);
          ctx.lineTo(ship.x, ship.y + ship.h);
          ctx.closePath();
          ctx.fill();

          // Peluru
          ctx.fillStyle = '#fde047';
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            b.y += b.vy;
            ctx.fillRect(b.x, b.y, 4, 11);
            if (b.y < -15) bullets.splice(i, 1);
          }

          // Musuh
          for (let i = enemies.length - 1; i >= 0; i--) {
            const en = enemies[i];
            en.y += en.vy;
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(en.x, en.y, en.s, en.s);

            let destroyed = false;
            for (let j = bullets.length - 1; j >= 0; j--) {
              const b = bullets[j];
              if (b.x < en.x + en.s && b.x + 4 > en.x && b.y < en.y + en.s && b.y + 11 > en.y) {
                bullets.splice(j, 1);
                enemies.splice(i, 1);
                score += 10;
                sfx(240, 0.08);
                boom(en.x + 13, en.y + 13, '#fb7185');
                if (score > hi) { hi = score; localStorage.setItem('codex_shooter_hi', hi); }
                document.getElementById('sc').textContent = score;
                document.getElementById('hi').textContent = hi;
                destroyed = true;
                break;
              }
            }
            if (destroyed) continue;

            if (en.y > cv.height) {
              enemies.splice(i, 1);
              hp = Math.max(0, hp - 20);
              document.getElementById('hp').textContent = hp + '%';
              if (hp <= 0) {
                alert('Mission Failed! Skor: ' + score);
                score = 0; hp = 100; enemies = []; bullets = [];
                document.getElementById('sc').textContent = 0;
                document.getElementById('hp').textContent = '100%';
              }
            }
          }

          // Partikel
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.life--;
            ctx.fillStyle = p.col;
            ctx.fillRect(p.x, p.y, 3, 3);
            if (p.life <= 0) particles.splice(i, 1);
          }

          requestAnimationFrame(loop);
        }
        loop();
      `
    });
  }

  function buildFlappyRunner(spec) {
    return CodexUIComposer.wrapDocument({
      title: spec.title,
      palette: spec.palette,
      extraCss: `
        canvas { width: 100%; background: #0c192c; border-radius: 12px; border: 1px solid var(--border); cursor: pointer; }
      `,
      bodyHtml: `
        <div class="codex-shell" style="max-width:420px;">
          <div class="codex-header">
            <span class="codex-title">${CodexUIComposer.esc(spec.title)}</span>
            <span class="codex-badge">Skor: <span id="sc">0</span> · Rekor: <span id="hi">0</span></span>
          </div>
          <canvas id="cv" width="360" height="420"></canvas>
          <button class="btn" onclick="flap()">Terbang / Lompat (Spasi / Tap)</button>
        </div>
      `,
      scriptCode: `
        const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
        let bird = { x: 80, y: 180, vy: 0 }, pipes = [], score = 0, frame = 0;
        let hi = Number(localStorage.getItem('codex_flappy_hi') || 0);
        document.getElementById('hi').textContent = hi;

        function flap() { bird.vy = -5.6; }
        cv.addEventListener('pointerdown', flap);
        window.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.key === 'ArrowUp') flap(); });

        function reset() {
          bird = { x: 80, y: 180, vy: 0 };
          pipes = [];
          score = 0;
          document.getElementById('sc').textContent = 0;
        }

        function loop() {
          frame++;
          ctx.fillStyle = '#0c192c';
          ctx.fillRect(0, 0, cv.width, cv.height);

          bird.vy += 0.28;
          bird.y += bird.vy;

          if (frame % 95 === 0) {
            const topH = 60 + Math.random() * 190;
            pipes.push({ x: cv.width, top: topH, gap: 118, passed: false });
          }

          ctx.fillStyle = '#22c55e';
          for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i];
            p.x -= 2.4;
            ctx.fillRect(p.x, 0, 44, p.top);
            ctx.fillRect(p.x, p.top + p.gap, 44, cv.height - (p.top + p.gap));

            if (!p.passed && p.x + 44 < bird.x) {
              p.passed = true;
              score++;
              document.getElementById('sc').textContent = score;
              if (score > hi) { hi = score; localStorage.setItem('codex_flappy_hi', hi); document.getElementById('hi').textContent = hi; }
            }

            const hitX = bird.x + 12 > p.x && bird.x - 12 < p.x + 44;
            const hitY = bird.y - 12 < p.top || bird.y + 12 > p.top + p.gap;
            if (hitX && hitY) { reset(); break; }
            if (p.x < -50) pipes.splice(i, 1);
          }

          if (bird.y > cv.height || bird.y < 0) reset();

          // Karakter Bebek / Burung
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(bird.x, bird.y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.fillRect(bird.x + 10, bird.y - 3, 8, 6);

          requestAnimationFrame(loop);
        }
        loop();
      `
    });
  }

  function build3DInteractiveScene(spec) {
    return CodexUIComposer.wrapDocument({
      title: spec.title,
      palette: spec.palette,
      extraCss: `
        canvas { width: 100%; height: 320px; border-radius: 12px; border: 1px solid var(--border); display: block; background: #020617; }
      `,
      bodyHtml: `
        <div class="codex-shell" style="max-width:520px;">
          <div class="codex-header">
            <span class="codex-title">${CodexUIComposer.esc(spec.title)}</span>
            <span class="codex-badge">Codex 3D Engine</span>
          </div>
          <canvas id="c3d" width="480" height="320"></canvas>
          <div class="grid-2">
            <button class="btn" onclick="speed += 0.015">Percepat Rotasi</button>
            <button class="btn btn-ghost" onclick="wire = !wire">Toggle Wireframe</button>
          </div>
        </div>
      `,
      scriptCode: `
        // Renderer 3D Proyeksi Perspektif Mandiri (Tanpa CDN eksternal agar selalu jalan offline)
        const cv = document.getElementById('c3d'), ctx = cv.getContext('2d');
        let angle = 0, speed = 0.02, wire = false;

        const verts = [
          [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
          [-1,-1, 1],[1,-1, 1],[1,1, 1],[-1,1, 1]
        ];
        const edges = [
          [0,1],[1,2],[2,3],[3,0],
          [4,5],[5,6],[6,7],[7,4],
          [0,4],[1,5],[2,6],[3,7]
        ];

        function project([x, y, z]) {
          const ca = Math.cos(angle), sa = Math.sin(angle);
          const cb = Math.cos(angle * 0.7), sb = Math.sin(angle * 0.7);
          const rx = x * ca - z * sa;
          const rz = x * sa + z * ca;
          const ry = y * cb - rz * sb;
          const fz = y * sb + rz * cb + 4.2;
          const scale = 230 / fz;
          return [cv.width / 2 + rx * scale, cv.height / 2 + ry * scale];
        }

        function render() {
          angle += speed;
          ctx.fillStyle = '#020617';
          ctx.fillRect(0, 0, cv.width, cv.height);

          const pts = verts.map(project);
          ctx.strokeStyle = '${spec.palette.accent}';
          ctx.lineWidth = wire ? 1.5 : 3;

          for (const [a, b] of edges) {
            ctx.beginPath();
            ctx.moveTo(pts[a][0], pts[a][1]);
            ctx.lineTo(pts[b][0], pts[b][1]);
            ctx.stroke();
          }

          for (const [px, py] of pts) {
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fill();
          }

          requestAnimationFrame(render);
        }
        render();
      `
    });
  }

  return {
    buildSpaceShooter,
    buildFlappyRunner,
    build3DInteractiveScene
  };
})();
