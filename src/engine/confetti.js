/**
 * src/engine/confetti.js
 * Physics-based celebratory confetti particle engine.
 */

export class ConfettiCelebration {
    constructor(canvasId = 'confetti-canvas') {
        this.canvasId = canvasId;
        this.canvas = typeof document !== 'undefined' ? document.getElementById(canvasId) : null;
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.particles = [];
        this.animationId = null;
        this.colors = ['#f43f5e', '#3b82f6', '#10b981', '#fbbf24', '#8b5cf6', '#ec4899', '#06b6d4'];
        
        if (this.canvas) {
            this.resize();
            window.addEventListener('resize', () => this.resize());
        }
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    start(duration = 5000) {
        if (!this.canvas && typeof document !== 'undefined') {
            this.canvas = document.getElementById(this.canvasId);
            if (this.canvas) {
                this.ctx = this.canvas.getContext('2d');
                this.resize();
            }
        }
        if (!this.canvas || !this.ctx) return;

        this.stop();
        this.particles = [];
        const count = 160;

        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * (this.canvas.height * 0.4) - 20,
                w: Math.random() * 10 + 6,
                h: Math.random() * 6 + 4,
                color: this.colors[Math.floor(Math.random() * this.colors.length)],
                vx: Math.random() * 4 - 2,
                vy: Math.random() * 3 + 2,
                rotation: Math.random() * 360,
                vRot: Math.random() * 8 - 4,
                opacity: 1
            });
        }

        const startTime = Date.now();

        const render = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed > duration && this.particles.length === 0) {
                this.stop();
                return;
            }

            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.rotation += p.vRot;
                p.vy += 0.05;

                if (elapsed > duration - 1000) {
                    p.opacity -= 0.02;
                }

                if (p.y > this.canvas.height || p.opacity <= 0) {
                    if (elapsed < duration - 1000) {
                        p.y = -10;
                        p.x = Math.random() * this.canvas.width;
                        p.vy = Math.random() * 3 + 2;
                        p.opacity = 1;
                    } else {
                        this.particles.splice(i, 1);
                        continue;
                    }
                }

                this.ctx.save();
                this.ctx.translate(p.x, p.y);
                this.ctx.rotate((p.rotation * Math.PI) / 180);
                this.ctx.globalAlpha = Math.max(0, p.opacity);
                this.ctx.fillStyle = p.color;
                this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                this.ctx.restore();
            }

            this.animationId = requestAnimationFrame(render);
        };

        this.animationId = requestAnimationFrame(render);
    }

    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        if (this.ctx && this.canvas) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
        this.particles = [];
    }
}

export const confettiCelebration = new ConfettiCelebration();

if (typeof window !== 'undefined') {
    window.confettiCelebration = confettiCelebration;
}
